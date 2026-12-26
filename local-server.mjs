// Entrypoint untuk self-host/Render/Docker (proses Node persisten). TIDAK dipakai
// oleh Vercel (lihat api/[...path].mjs) — Vercel jalanin serverless function, bukan
// server yang nyala terus, jadi createServer(...).listen(...) di sini diabaikan di sana.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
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
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'};
const compressibleExt = new Set(['.html','.js','.mjs','.css','.json','.txt','.xml','.svg','.webmanifest']);
const privateFiles = new Set(['server.mjs','package.json','package-lock.json','dockerfile','readme.md','.env','.env.example','deploy.sh']);

async function staticFile(req,res){
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
  const wanted=decodeURIComponent(new URL(req.url,`http://${req.headers.host||'localhost'}`).pathname);
  let rel=wanted==='/'?'index.html':wanted==='/app'?'app.html':wanted.replace(/^\/+/, '');
  if(rel.includes('..')||rel.startsWith('.')||privateFiles.has(rel.toLowerCase())||rel.startsWith('data/')||rel.startsWith('seed-data/')||rel.startsWith('banks/')||rel.startsWith('lib/')||rel.startsWith('api/')||rel.startsWith('storage/')||rel.endsWith('.bak'))return res.writeHead(404).end();
  let file=resolve(root,rel);
  if(!file.startsWith(root+sep))return res.writeHead(404).end();
  const ext=extname(file).toLowerCase();
  const isVersionedDist=(rel.startsWith('dist/')||rel.startsWith('vendor/')) && ['.js','.mjs','.css'].includes(ext);
  const isLongStatic=rel.startsWith('assets/')||['.png','.jpg','.jpeg','.webp','.woff2','.woff','.svg'].includes(ext);
  const noCache=!isVersionedDist && !isLongStatic && ['.html','.js','.mjs','.css','.webmanifest'].includes(ext);
  try{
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
  catch{res.writeHead(404).end();}
}

const server = createServer(async(req,res)=>{
  if(new URL(req.url,'http://x').pathname.startsWith('/api/'))return handleRequest(req,res);
  return staticFile(req,res);
});
server.keepAliveTimeout = 65_000;
server.headersTimeout = 70_000;
server.listen(port,host,()=>console.log(`CLINED Online berjalan di ${host}:${port}`));
