// Entrypoint untuk self-host/Render/Docker (proses Node persisten). TIDAK dipakai
// oleh Vercel (lihat api/[...path].mjs) — Vercel jalanin serverless function, bukan
// server yang nyala terus, jadi createServer(...).listen(...) di sini diabaikan di sana.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { handleRequest } from './lib/app.mjs';
import { headers as securityHeaders } from './lib/http.mjs';
import { buildBundles } from './tools/build-bundles.mjs';

const root = resolve(process.env.PUBLIC_DIR || '.'), port = Number(process.env.PORT || 3000), host = process.env.HOST || '0.0.0.0';
const gzCache = new Map();
let gzCacheBytes = 0;
const GZ_CACHE_MAX_BYTES = 12 * 1024 * 1024;
process.on('unhandledRejection', err => {
  console.error('Unhandled rejection:', err?.message || err);
});
try {
  const m = buildBundles({ root, dist: resolve(root, 'dist'), verifySyntax: false });
  console.log(`Bundle siap: CSS ${m.css.sha256}, JS ${m.js.sha256}`);
} catch (err) {
  console.warn('Auto-build bundle dilewati:', err?.message || err);
}
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.pdf':'application/pdf','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'};
const compressibleExt = new Set(['.html','.js','.mjs','.css','.json','.txt','.xml','.svg','.webmanifest']);
const privateFiles = new Set(['server.mjs','local-server.mjs','seed-question-banks.mjs','vercel.json','package.json','package-lock.json','dockerfile','readme.md','.env','.env.example','deploy.sh','manifest.json']);
const privateDirs = ['data/','seed-data/','banks/','lib/','api/','storage/','db/','tools/','scripts/','tests/','json/','node_modules/'];
const friendlyRedirects = new Map([
  ['/coass', '/app.html?mode=coass'],
  ['/login', '/app.html'],
  ['/daftar', '/app.html'],
  ['/privasi', '/legal.html#privasi'],
  ['/privacy', '/legal.html#privasi'],
  ['/syarat', '/legal.html#syarat'],
  ['/terms', '/legal.html#syarat'],
  ['/disclaimer', '/legal.html#disclaimer']
]);

let cached404 = null;
async function send404(req, res) {
  securityHeaders(res);
  if (cached404 === null) {
    try { cached404 = await readFile(resolve(root, '404.html')); }
    catch { cached404 = Buffer.from('<!doctype html><html lang="id"><meta charset="utf-8"><title>404 — CLINED</title><body style="font-family:system-ui;text-align:center;padding:48px"><h1>404 · Halaman tidak ditemukan</h1><p><a href="/">Kembali ke Beranda CLINED</a></p></body></html>'); }
  }
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': cached404.length });
  return res.end(req.method === 'HEAD' ? undefined : cached404);
}

function isBlockedStaticPath(rel) {
  const lower = String(rel || '').toLowerCase();
  if (!lower || lower.includes('..') || lower.includes('\\') || lower.includes('\0')) return true;
  if (lower.split('/').some(seg => seg.startsWith('.'))) return true;
  if (privateFiles.has(lower)) return true;
  if (privateDirs.some(dir => lower.startsWith(dir))) return true;
  // Block any root-level seed bank *.json dumps and backup files
  if (!lower.includes('/') && lower.endsWith('.json')) return true;
  if (lower.endsWith('.bak') || lower.endsWith('.sql') || lower.endsWith('.sh')) return true;
  return false;
}

async function staticFile(req,res){
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
  let wanted;
  try {
    wanted = decodeURIComponent(new URL(req.url,`http://${req.headers.host||'localhost'}`).pathname);
  } catch {
    securityHeaders(res);
    return res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad Request');
  }
  const cleanPath = wanted.length > 1 ? wanted.replace(/\/+$/, '') : wanted;
  const redir = friendlyRedirects.get(cleanPath.toLowerCase());
  if (redir) {
    securityHeaders(res);
    res.writeHead(302, { Location: redir, 'Cache-Control': 'no-cache' });
    return res.end();
  }
  let rel=wanted==='/'?'index.html':wanted==='/app'?'app.html':wanted.replace(/^\/+/, '');
  if(rel.startsWith('storage/')||isBlockedStaticPath(rel))return send404(req,res);
  let file=resolve(root,rel);
  if(!file.startsWith(root+sep))return send404(req,res);
  const ext=extname(file).toLowerCase();
  const isVersionedDist=(rel.startsWith('dist/')||rel.startsWith('vendor/')) && ['.js','.mjs','.css'].includes(ext);
  const isLongStatic=rel.startsWith('assets/')||['.png','.jpg','.jpeg','.webp','.woff2','.woff','.svg'].includes(ext);
  const noCache=!isVersionedDist && !isLongStatic && ['.html','.js','.mjs','.css','.webmanifest'].includes(ext);
  try{
    if(ext==='.pdf'){
      const st=await stat(file);
      if(!st.isFile())return send404(req,res);
      const total=st.size;
      const cacheCtl=isLongStatic?'public, max-age=604800':'public, max-age=3600';
      securityHeaders(res);
      const range=String(req.headers.range||'');
      if(range && range.startsWith('bytes=')){
        const m=range.match(/^bytes=(\d*)-(\d*)$/);
        if(!m){
          res.writeHead(416,{'Content-Range':`bytes */${total}`});
          return res.end();
        }
        let start=m[1]===''?Math.max(0,total-Number(m[2])):Number(m[1]);
        let end=m[2]===''?total-1:Number(m[2]);
        if(Number.isNaN(start)||Number.isNaN(end)||start>end||start>=total){
          res.writeHead(416,{'Content-Range':`bytes */${total}`});
          return res.end();
        }
        end=Math.min(end,total-1);
        res.writeHead(206,{
          'Content-Type':'application/pdf',
          'Accept-Ranges':'bytes',
          'Content-Range':`bytes ${start}-${end}/${total}`,
          'Content-Length':end-start+1,
          'Cache-Control':cacheCtl
        });
        if(req.method==='HEAD')return res.end();
        const stream=createReadStream(file,{start,end});
        stream.on('error',()=>{try{res.destroy();}catch{}});
        return stream.pipe(res);
      }
      res.writeHead(200,{
        'Content-Type':'application/pdf',
        'Accept-Ranges':'bytes',
        'Content-Length':total,
        'Cache-Control':cacheCtl
      });
      if(req.method==='HEAD')return res.end();
      const stream=createReadStream(file);
      stream.on('error',()=>{try{res.destroy();}catch{}});
      return stream.pipe(res);
    }
    let content;
    if(rel==='app.html'){
      try{ content=await readFile(resolve(root,'dist/app.bundle.html')); }
      catch{ content=await readFile(file); }
    }else{
      content=await readFile(file);
    }
    const cacheCtl=isVersionedDist?'public, max-age=31536000, immutable':isLongStatic?'public, max-age=604800':noCache?'no-store, no-cache, must-revalidate':'public, max-age=3600';
    const acceptGz=/\bgzip\b/i.test(String(req.headers['accept-encoding']||''));
    securityHeaders(res);
    if(acceptGz && compressibleExt.has(ext) && content.length>=1024 && (isVersionedDist || content.length<=2*1024*1024)){
      let gz;
      if(isVersionedDist && gzCache.has(rel)){
        gz=gzCache.get(rel);
      }else{
        gz=gzipSync(content,{level:6});
        if(isVersionedDist && gzCache.size<20 && gzCacheBytes+gz.length<=GZ_CACHE_MAX_BYTES){
          gzCache.set(rel,gz);
          gzCacheBytes+=gz.length;
        }
      }
      res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':cacheCtl,'Content-Encoding':'gzip','Content-Length':gz.length,'Vary':'Accept-Encoding'});
      return res.end(req.method==='GET'?gz:undefined);
    }
    res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':cacheCtl,'Content-Length':content.length});
    res.end(req.method==='GET'?content:undefined);
  }
  catch{return send404(req,res);}
}

const server = createServer(async(req,res)=>{
  let pathname = '/';
  try { pathname = new URL(req.url,'http://x').pathname; } catch {
    securityHeaders(res);
    return res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad Request');
  }
  if(pathname.startsWith('/api/'))return handleRequest(req,res);
  return staticFile(req,res);
});
server.keepAliveTimeout = 65_000;
server.headersTimeout = 70_000;
server.listen(port,host,()=>console.log(`CLINED Online berjalan di ${host}:${port}`));
