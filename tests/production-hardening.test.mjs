import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkPersistentLimit } from '../lib/rate-limit.mjs';
import { sanitizeClientError } from '../lib/telemetry.mjs';

const ROOT = new URL('..', import.meta.url);
const readRel = p => fs.readFileSync(new URL(p, ROOT), 'utf8');

test('Online-only revision: zero offline availability claims & graceful online-only guard wired', () => {
  const indexHtml = readRel('index.html');
  const appHtml = readRel('app.html');
  const swJs = readRel('sw.js');
  const materiJs = readRel('js/latihan-materi.js');
  const guardJs = readRel('js/online-guard.js');

  assert.doesNotMatch(indexHtml, /bisa dipakai offline|tetap jalan saat offline|mode gelap dan offline|saat sinyal hilang/i);
  assert.doesNotMatch(appHtml, /OFFLINE SAFE/);
  assert.doesNotMatch(materiJs, /Mode offline/);

  assert.match(appHtml, /js\/online-guard\.js\?v=5/);
  assert.match(indexHtml, /js\/online-guard\.js\?v=1/);
  assert.match(guardJs, /CLINED membutuhkan koneksi online/);
  assert.match(swJs, /ONLINE_REQUIRED_HTML/);
  assert.match(swJs, /CLINED membutuhkan koneksi internet/);
  assert.doesNotMatch(swJs, /API_CACHEABLE/, 'sw.js must not serve stale cached API responses offline');
});

test('Strict CSP hardening: zero inline scripts/styles/handlers in HTML and script-src self without unsafe-inline', () => {
  for (const file of ['app.html', 'index.html', 'legal.html']) {
    const html = readRel(file);
    assert.equal([...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/ld\+json["'])[^>]*>/gi)].length, 0, `${file} must have zero executable inline <script>`);
    assert.equal([...html.matchAll(/<style\b[^>]*>/gi)].length, 0, `${file} must have zero inline <style>`);
    assert.equal([...html.matchAll(/\son(?:click|change|input|submit|keydown|keyup|load|error)\s*=/gi)].length, 0, `${file} must have zero inline on*= handlers`);
  }

  const httpSrc = readRel('lib/http.mjs');
  const cspMatch = httpSrc.match(/export const CSP_HEADER = "([^"]+)"/);
  assert.ok(cspMatch?.[1], 'lib/http.mjs must export CSP_HEADER');
  const CSP_HEADER = cspMatch[1];
  assert.match(CSP_HEADER, /script-src 'self'(?:;| )/);
  assert.doesNotMatch(CSP_HEADER, /script-src[^;]*'unsafe-inline'/);
  assert.match(CSP_HEADER, /object-src 'none'/);
  assert.match(CSP_HEADER, /form-action 'self'/);

  const vercel = JSON.parse(readRel('vercel.json'));
  const cspRule = vercel.headers?.flatMap(h => h.headers || []).find(h => h.key === 'Content-Security-Policy');
  assert.ok(cspRule?.value, 'vercel.json must configure Content-Security-Policy');
  assert.match(cspRule.value, /script-src 'self'(?:;| )/);
  assert.doesNotMatch(cspRule.value, /script-src[^;]*'unsafe-inline'/);

  const appHtml = readRel('app.html');
  assert.match(appHtml, /js\/floating-nav\.js\?v=\d+/);
  assert.match(appHtml, /js\/error-monitor\.js\?v=1/);
});

test('Persistent PostgreSQL rate limiter increments atomically, blocks over limit, and degrades gracefully if DB fails', async () => {
  let count = 0;
  const mockPool = {
    async query(sql) {
      if (sql.includes('INSERT INTO rate_limit_buckets')) {
        count++;
        return { rows: [{ count, remaining_sec: 42 }] };
      }
      return { rows: [] };
    }
  };

  const r1 = await checkPersistentLimit(mockPool, 'ip:1.2.3.4:/api/auth/login', 2, 60_000);
  assert.deepEqual(r1, { allowed: true, count: 1, retryAfterSec: 42 });

  const r2 = await checkPersistentLimit(mockPool, 'ip:1.2.3.4:/api/auth/login', 2, 60_000);
  assert.deepEqual(r2, { allowed: true, count: 2, retryAfterSec: 42 });

  const r3 = await checkPersistentLimit(mockPool, 'ip:1.2.3.4:/api/auth/login', 2, 60_000);
  assert.deepEqual(r3, { allowed: false, count: 3, retryAfterSec: 42 });

  // Graceful null fallback when DB is unavailable
  const brokenPool = { async query() { throw new Error('db down'); } };
  const fallback = await checkPersistentLimit(brokenPool, 'ip:1.2.3.4:/api/auth/login', 2, 60_000);
  assert.equal(fallback, null);

  const authMjs = readRel('lib/auth.mjs');
  assert.match(authMjs, /limitStrict\(req, res, 10\)/);
});

test('Client error telemetry sanitizes secrets/tokens and rejects empty payloads', () => {
  assert.equal(sanitizeClientError(null), null);
  assert.equal(sanitizeClientError({ message: '   ' }), null);

  const clean = sanitizeClientError({
    kind: 'unhandledrejection',
    message: 'Failed with clined_session=abc-123 and Bearer secret.jwt.token password="myPassword123"',
    source: 'https://clined.id/js/app.js',
    line: 42.9,
    col: -5,
    stack: 'Error\n at clined_session=xyz-999',
    viewId: 'blokLysisPage',
    appVersion: 'v29-unified-design'
  }, 'Mozilla/5.0 iPhone Safari');

  assert.ok(clean);
  assert.equal(clean.kind, 'unhandledrejection');
  assert.doesNotMatch(clean.message, /abc-123|secret\.jwt\.token|myPassword123/);
  assert.match(clean.message, /\[redacted\]/);
  assert.doesNotMatch(clean.stack, /xyz-999/);
  assert.equal(clean.line, 42);
  assert.equal(clean.col, 0);

  const appMjs = readRel('lib/app.mjs');
  assert.match(appMjs, /\/api\/client-errors/);
  assert.match(appMjs, /\/api\/admin\/client-errors/);
  assert.match(readRel('db/migrations/050_ops_hardening.sql'), /CREATE TABLE IF NOT EXISTS client_error_logs/);
  assert.match(readRel('db/migrations/050_ops_hardening.sql'), /CREATE TABLE IF NOT EXISTS rate_limit_buckets/);
});

test('CI workflow, PWA manifest maskable icon, and OpenGraph metadata are configured', () => {
  const ciYml = readRel('.github/workflows/ci.yml');
  const deployYml = readRel('.github/workflows/deploy.yml');
  const manifest = JSON.parse(readRel('manifest.webmanifest'));

  assert.match(ciYml, /npm run check:all/);
  assert.match(ciYml, /npm run validate:banks/);
  assert.match(ciYml, /npm test/);
  assert.match(deployYml, /npm run check:all/);

  assert.ok(manifest.icons.some(ic => ic.purpose === 'maskable'), 'manifest.webmanifest must include a maskable icon');
  assert.match(readRel('index.html'), /property="og:title"/);
  assert.match(readRel('app.html'), /property="og:title"/);
});

test('Fast app update: SW install is non-blocking, preserves versioned ASSET_CACHE, and update-notice never sticks on cooldown', () => {
  const swJs = readRel('sw.js');
  const updJs = readRel('js/update-notice.js');

  assert.match(swJs, /const ASSET_CACHE = 'clined-assets-v\d+'/);
  assert.doesNotMatch(swJs, /CORE\.map\([\s\S]*cache:\s*'reload'/, 'SW install must NOT block on downloading all CORE files with cache:reload');
  assert.match(swJs, /k !== CACHE && k !== ASSET_CACHE/, 'SW activate must preserve persistent ASSET_CACHE across upgrades');
  assert.match(swJs, /url\.searchParams\.has\('v'\)/, 'SW must serve versioned ?v= assets cache-first from ASSET_CACHE');

  assert.match(updJs, /DOMContentLoaded/, 'update-notice should start checking at DOMContentLoaded instead of waiting for slow window.load iframes');
  assert.match(updJs, /cooldownRemainingMs/, 'update-notice must handle cooldown cleanly without sticking on Memperbarui aplikasi');
  assert.match(updJs, /data-upd-now>Sekarang</, 'auto-update banner should include an instant clickable Sekarang button');
  assert.match(swJs, /fetchLiveWithRetry/, 'SW must retry transient HTML navigation failures (e.g. iOS/iPadOS PWA wake-from-sleep)');
  assert.match(swJs, /req\.mode === 'navigate'/, 'SW fetchWithTimeout must handle navigate Request safely for Safari/WebKit');
  assert.match(swJs, /oldShell/, 'SW activate must carry over cached ./app.html shell if install precache failed');
  assert.match(updJs, /k\.startsWith\('clined-web-'\) && k !== keepCache/, 'update-notice must not wipe persistent ASSET_CACHE or active shell cache before reload');
});

test('Bandwidth saver: http.mjs gzips JSON >= 1KB, local-server gzips static assets, and online-sync throttles full dumps', async () => {
  const httpMjs = readRel('lib/http.mjs');
  const appMjs = readRel('lib/app.mjs');
  const localSrv = readRel('local-server.mjs');
  const syncJs = readRel('js/online-sync.js');

  assert.match(httpMjs, /gzipSync/);
  assert.match(httpMjs, /export function setResponseEncoding/);
  assert.match(httpMjs, /'Content-Encoding': 'gzip'/);
  assert.match(appMjs, /setResponseEncoding\(req, res\)/);
  assert.match(localSrv, /gzipSync/);
  assert.match(localSrv, /'Content-Encoding':'gzip'/);
  assert.match(syncJs, /PERIODIC_PULL_MS\s*=\s*120_000/);
  assert.match(syncJs, /FULL_RECONCILE_MS\s*=\s*1_800_000/);
});

test('VPS OOM & pool hardening: pg pool timeouts, error listener, bounded caches, and seed skip', async () => {
  const httpMjs = readRel('lib/http.mjs');
  const appMjs = readRel('lib/app.mjs');
  const adminMjs = readRel('lib/admin.mjs');
  const deploySh = readRel('deploy.sh');

  assert.match(httpMjs, /connectionTimeoutMillis/);
  assert.match(httpMjs, /idleTimeoutMillis/);
  assert.match(httpMjs, /statement_timeout/);
  assert.match(httpMjs, /pool\.on\('error'/);
  assert.match(httpMjs, /MAX_RATE_BUCKETS/);
  assert.match(appMjs, /readySeedIds/);
  assert.match(adminMjs, /PUBLIC_BANK_CACHE_MAX/);
  assert.match(deploySh, /--max-old-space-size=384/);
  assert.match(deploySh, /--max-memory-restart 450M/);
});

test('Web hardening v421: local-server blocklist, HSTS, .vercelignore, branded 404, OG 1200x630, Co-Ass landing/shortcuts & deferred bundle', () => {
  const localSrv = readRel('local-server.mjs');
  const httpMjs = readRel('lib/http.mjs');
  const vercelJson = readRel('vercel.json');
  const vercelIgnore = readRel('.vercelignore');
  const html404 = readRel('404.html');
  const idxHtml = readRel('index.html');
  const appHtml = readRel('app.html');
  const manifest = JSON.parse(readRel('manifest.webmanifest'));
  const pillCss = readRel('css/coass-pill.css');
  const bundler = readRel('tools/build-bundles.mjs');

  // 1. Server static exposure hardening + URIError guard + friendly redirects + branded 404
  assert.match(localSrv, /'db\/'/);
  assert.match(localSrv, /'tools\/'/);
  assert.match(localSrv, /'scripts\/'/);
  assert.match(localSrv, /'tests\/'/);
  assert.match(localSrv, /'local-server\.mjs'/);
  assert.match(localSrv, /lower\.endsWith\('\.json'\)/);
  assert.match(localSrv, /try\s*\{\s*wanted\s*=\s*decodeURIComponent/);
  assert.match(localSrv, /'\/coass',\s*'\/app\.html\?mode=coass'/);
  assert.match(localSrv, /send404\(req,\s*res\)/);

  // 2. HSTS + .vercelignore + strict-CSP 404.html
  assert.match(httpMjs, /Strict-Transport-Security/);
  assert.match(vercelJson, /Strict-Transport-Security/);
  assert.match(vercelIgnore, /local-server\.mjs/);
  assert.match(vercelIgnore, /ginjal-\*\.json/);
  assert.equal([...html404.matchAll(/<script\b[^>]*>/gi)].length, 0, '404.html must have zero inline scripts');
  assert.equal([...html404.matchAll(/<style\b[^>]*>/gi)].length, 0, '404.html must have zero inline styles');
  assert.match(html404, /ERROR 404/);

  // 3. OG 1200x630 banner, Twitter Card, skip-links, Co-Ass landing showcase & PWA shortcuts
  assert.ok(fs.existsSync(new URL('../assets/og-banner.png', import.meta.url)), 'assets/og-banner.png must exist');
  assert.match(idxHtml, /og-banner\.png/);
  assert.match(idxHtml, /twitter:card" content="summary_large_image"/);
  assert.match(idxHtml, /class="skip-link"/);
  assert.match(idxHtml, /Mode Co-Ass: pendamping Jaga IGD/);
  assert.match(appHtml, /og-banner\.png/);
  assert.match(appHtml, /class="skip-link"/);
  assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.some(s => s.url === './app.html?mode=coass'));

  // 4. Core bundle deduplication & deferred script loading
  assert.equal((pillCss.match(/!important/g) || []).length, 0, 'css/coass-pill.css must contain 0 !important');
  assert.match(appHtml, /css\/coass-pill\.css\?v=1/);
  assert.doesNotMatch(appHtml, /href="css\/coass\.css/, 'app.html must not eagerly duplicate 135 KB css/coass.css');
  assert.match(bundler, /dist\/clined-core\.min\.js\?v=\$\{jsHash\}" defer/);
});

test('v431 zero-fail lazy module loader, single-file dist bundles, 502-proof SW & recovery UI', () => {
  const lazyJs = readRel('js/lazy-loader.js');
  const swJs = readRel('sw.js');
  const updJs = readRel('js/update-notice.js');
  const bundler = readRel('tools/build-bundles.mjs');

  // 1. Version parity (single exact pin lives in meja-jaga-igd.test.mjs)
  const swVer = swJs.match(/const SW_VERSION = '([^']+)'/)?.[1];
  const updVer = updJs.match(/const APP_SW_VERSION = '([^']+)'/)?.[1];
  assert.ok(swVer && updVer && swVer === updVer, `SW_VERSION (${swVer}) must match APP_SW_VERSION (${updVer})`);

  // 2. Single-file lazy bundle emission in build-bundles.mjs (Strict-CSP <meta>, no inline script)
  assert.match(bundler, /function extractLazyBundles\(/);
  assert.match(bundler, /meta name="clined-lazy-bundles"/);
  assert.match(bundler, /lazy-\$\{name\}\.min\.js/);

  // 3. Self-healing script loader: DOM cleanup on fail/timeout, 4x retry with bare-URL fallback, stub verification
  assert.match(lazyJs, /function loadScriptOnce\(/);
  assert.match(lazyJs, /try \{ s\.remove\(\); \} catch \{\}/);
  assert.match(lazyJs, /_r=1/);
  assert.match(lazyJs, /_r=2/);
  assert.match(lazyJs, /function isBundleReadyInWindow\(/);
  assert.match(lazyJs, /_isStub:\s*true/);
  assert.match(lazyJs, /warmupScriptsParallel\(/);
  assert.match(lazyJs, /async function hardRefreshApp\(/);

  // 4. Zero dead-end error screens across Co-Ass, IGD, Rujuk Langka, Blok Lysis, and CBT Tryout
  for (const id of [
    'coassRetryLoadBtn', 'coassRefreshAppBtn', 'coassFailHomeBtn',
    'igdRetryLoadBtn', 'igdRefreshAppBtn', 'igdFailHomeBtn',
    'rlRetryLoadBtn', 'rlRefreshAppBtn', 'rlFailBackBtn',
    'blRetryLoadBtn', 'blRefreshAppBtn', 'blFailBackBtn',
    'cbtRetryBtn', 'cbtRefreshBtn', 'cbtHomeBtn'
  ]) {
    assert.ok(lazyJs.includes(id), `lazy-loader.js must include recovery button #${id}`);
  }
  assert.doesNotMatch(lazyJs, /\bonclick=/i, 'lazy-loader.js must remain Strict-CSP compliant (no inline onclick)');

  // 5. Silent background idle pre-warm via Service Worker
  assert.match(lazyJs, /function scheduleIdlePrewarm\(/);
  assert.match(lazyJs, /type:\s*'WARM_LAZY_BUNDLES'/);

  // 6. Service Worker 502/HTML guard, retry, ignoreSearch fallback, and complete CORE lazy coverage
  assert.match(swJs, /function isValidCodeResponse\(/);
  assert.match(swJs, /text\/html/);
  assert.match(swJs, /WARM_LAZY_BUNDLES/);
  assert.match(swJs, /fetchLiveWithRetry/);
  assert.match(swJs, /ignoreSearch:\s*true/);
  for (const asset of [
    './js/coass-app.js',
    './js/med-calc.js',
    './js/resep.js',
    './js/kedkel-summary.js',
    './js/admin-people.js',
    './js/question-editor.js'
  ]) {
    assert.ok(swJs.includes(`'${asset}'`), `sw.js CORE must pre-cache ${asset}`);
  }

  // 7. Built dist artifacts (when present) must include all 9 pre-built lazy bundles and meta tag
  const manifestPath = new URL('../dist/bundle-manifest.json', import.meta.url);
  if (fs.existsSync(manifestPath)) {
    const bm = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.ok(bm.lazy && typeof bm.lazy === 'object', 'bundle-manifest.json must record lazy bundles');
    for (const key of ['coass', 'igd', 'rujukLangka', 'blokLysis', 'cbtTryout', 'medcalc', 'resep', 'ringkasanKedkel', 'admin']) {
      assert.ok(bm.lazy[key]?.file, `bundle-manifest.json must include dist lazy bundle for ${key}`);
      assert.ok(fs.existsSync(new URL(`../${bm.lazy[key].file}`, import.meta.url)), `dist file ${bm.lazy[key].file} must exist`);
    }
    const bundleHtml = readRel('dist/app.bundle.html');
    assert.match(bundleHtml, /<meta name="clined-lazy-bundles" content='/);
  }
});



