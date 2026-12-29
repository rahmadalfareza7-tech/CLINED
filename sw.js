const SW_VERSION = 'v430-web-hardening';
const CACHE = 'clined-web-' + SW_VERSION;
const ASSET_CACHE = 'clined-assets-v2';
const MAX_ASSET_ENTRIES = 260;

const CORE = [
  './app.html',
  './index.html',
  './legal.html',
  './404.html',
  './css/landing.css',
  './css/legal.css',
  './css/polish.css',
  './css/design-system.css',
  './css/desktop.css',
  './css/clined-ui-fixes.css',
  './css/clined-inline-extracted.css',
  './css/duel-native.css',
  './css/home-ergonomic.css',
  './css/latihan-materi.css',
  './css/style.css',
  './css/motion.css',
  './css/meja-jaga-igd.css',
  './css/rujuk-langka.css',
  './css/blok-lysis.css',
  './css/cbt-tryout.css',
  './css/exam-toolkit.css',
  './css/uab-river.css',
  './css/coass-pill.css',
  './css/coass.css',
  './js/error-monitor.js',
  './js/online-guard.js',
  './js/floating-nav.js',
  './js/update-notice.js',
  './js/online-sync.js',
  './js/ability-classifier.js',
  './js/champion-tags.js',
  './js/kedkel-2026-materi.js',
  './js/landing.js',
  './js/pwa-install.js',
  './js/app.js',
  './js/inline-boot.js',
  './js/content-manager.js',
  './js/auth-gate.js',
  './js/lazy-loader.js',
  './js/meja-jaga-igd-data.js',
  './js/meja-jaga-igd-gen.js',
  './js/meja-jaga-igd.js',
  './js/rujuk-langka-data.js',
  './js/rujuk-langka.js',
  './js/blok-lysis.js',
  './js/cbt-tryout.js',
  './js/exam-toolkit.js',
  './js/global-search.js',
  './js/uab-river.js',
  './js/coass-data.js',
  './js/coass-skdi-2026.js',
  './js/coass-guidelines-data.js',
  './js/coass-data-clinical.js',
  './js/coass-store.js',
  './js/coass-rotation.js',
  './js/coass-auscultation.js',
  './js/coass-bedside.js',
  './js/coass-calculators.js',
  './js/coass-diagnostics.js',
  './js/coass-status-gen.js',
  './js/coass-resep-buku.js',
  './js/coass-ward-tools.js',
  './js/coass-visual-planner.js',
  './js/coass-ecg-guide.js',
  './js/coass-learning.js',
  './js/coass-clinical.js',
  './js/coass-app.js',
  './js/latihan-materi.js',
  './js/onboarding.js',
  './js/userbank-parser.js',
  './js/userbank.js',
  './js/usage.js',
  './js/social.js',
  './js/xp-sync.js',
  './js/photo-compress.js',
  './js/photo-store.js',
  './js/question-bank-engine.js',
  './assets/fonts/igd/nunito-600.woff2',
  './assets/fonts/igd/caveat-700.woff2',
  './apple-touch-icon.png',
  './assets/clined-logo.png',
  './assets/flashcards/brain.svg',
  './assets/flashcards/ecg.svg',
  './assets/flashcards/eye.svg',
  './assets/flashcards/heart.svg',
  './assets/flashcards/kidney.svg',
  './assets/flashcards/liver.svg',
  './assets/flashcards/lung.svg',
  './assets/flashcards/skin.svg',
  './assets/normal-values.jpeg',
  './favicon-32.png',
  './icon-192.png',
  './icon-512.png',
  './icon.svg',
  './manifest.webmanifest'
];

const ONLINE_REQUIRED_HTML = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CLINED — Koneksi Internet Diperlukan</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#0f172a;color:#f8fafc;font:600 15px/1.55 system-ui,-apple-system,sans-serif;text-align:center}.card{max-width:420px;background:#1e293b;border:1px solid rgba(148,163,184,.28);border-radius:20px;padding:26px 22px;box-shadow:0 18px 40px rgba(0,0,0,.35)}h1{margin:0 0 8px;font-size:21px;color:#38bdf8}p{margin:0 0 18px;color:#cbd5e1;font-size:14px}a{display:inline-block;padding:11px 20px;border-radius:12px;background:#22c55e;color:#052e16;font-weight:800;text-decoration:none}</style>
</head><body><main class="card"><h1>Koneksi Internet Diperlukan</h1><p>CLINED adalah aplikasi belajar online dan tidak tersedia dalam mode offline. Sambungkan internet untuk membuka soal, progres akun, dan leaderboard.</p><a href="./app.html">Coba Muat Ulang</a></main></body></html>`;

function fetchWithTimeout(req, opts, timeoutMs = 10000) {
  const isNav = typeof req === 'object' && req !== null && req.mode === 'navigate';
  const target = isNav ? req.url : req;
  const baseOpts = isNav
    ? { method: 'GET', cache: opts?.cache || 'no-cache', credentials: 'same-origin', redirect: 'follow' }
    : opts;
  if (typeof AbortController === 'undefined') return fetch(target, baseOpts);
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(target, { ...baseOpts, signal: ctrl.signal }).finally(() => clearTimeout(id));
}

async function fetchLiveWithRetry(req, opts, timeoutMs = 10000, retryTimeoutMs = 8000) {
  try {
    return await fetchWithTimeout(req, opts, timeoutMs);
  } catch (err) {
    if (typeof self.navigator !== 'undefined' && self.navigator.onLine === false) throw err;
    await new Promise(r => setTimeout(r, 350));
    return fetchWithTimeout(req, opts, retryTimeoutMs);
  }
}

async function trimAssetCache() {
  try {
    const c = await caches.open(ASSET_CACHE);
    const keys = await c.keys();
    if (keys.length <= MAX_ASSET_ENTRIES) return;
    const extra = keys.slice(0, keys.length - MAX_ASSET_ENTRIES);
    await Promise.all(extra.map(k => c.delete(k)));
  } catch {}
}

// Fast install: ONLY fetch the tiny entry shell (app.html) with a reasonable timeout
// and immediately skipWaiting() so updates activate quickly without blocking
// on 70+ files (~2.5 MB) over mobile networks.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try {
      const c = await caches.open(CACHE);
      const res = await fetchWithTimeout(new Request('./app.html', { cache: 'no-cache' }), undefined, 6000);
      if (res && res.ok) await c.put('./app.html', res);
    } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // Keep persistent versioned asset cache (ASSET_CACHE) across SW upgrades
    // so unchanged ?v=... JS/CSS, fonts, and icons load in 0ms right after reload.
    const keys = await caches.keys();
    // If install couldn't precache ./app.html (slow/transient network), carry over
    // the previous shell before deleting old caches to avoid false offline screens.
    try {
      const cur = await caches.open(CACHE);
      const hasShell = await cur.match('./app.html');
      if (!hasShell) {
        for (const k of keys) {
          if (k === CACHE || k === ASSET_CACHE || !k.startsWith('clined-web-')) continue;
          const old = await caches.open(k);
          const oldShell = await old.match('./app.html');
          if (oldShell) {
            await cur.put('./app.html', oldShell.clone());
            break;
          }
        }
      }
    } catch {}
    await Promise.all(keys.filter(k => k !== CACHE && k !== ASSET_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      try { w.postMessage({ type: 'SW_ACTIVATED', version: SW_VERSION }); } catch {}
    }
    trimAssetCache();
  })());
});

const COASS_OFFLINE_MEDIA = [
  './assets/audio/auscultation/h_normal.mp3',
  './assets/audio/auscultation/h_s3.mp3',
  './assets/audio/auscultation/h_s4.mp3',
  './assets/audio/auscultation/h_as.mp3',
  './assets/audio/auscultation/h_mr.mp3',
  './assets/audio/auscultation/h_ar.mp3',
  './assets/audio/auscultation/h_ms.mp3',
  './assets/audio/auscultation/h_pda.mp3',
  './assets/audio/auscultation/h_af.mp3',
  './assets/audio/auscultation/l_vesicular.mp3',
  './assets/audio/auscultation/l_bronchial.mp3',
  './assets/audio/auscultation/l_wheeze.mp3',
  './assets/audio/auscultation/l_fine_crackle.mp3',
  './assets/audio/auscultation/l_coarse_crackle.mp3',
  './assets/audio/auscultation/l_rhonchi.mp3',
  './assets/audio/auscultation/l_stridor.mp3',
  './assets/audio/auscultation/l_pleural_rub.mp3',
  './assets/audio/auscultation/l_diminished.mp3',
  './assets/flashcards/ekg_pro_afib.jpg',
  './assets/flashcards/ekg_pro_avb_3rd.jpg',
  './assets/flashcards/ekg_pro_hyperk.jpg',
  './assets/flashcards/ekg_pro_hypok.jpg',
  './assets/flashcards/ekg_pro_rbbb.jpg',
  './assets/flashcards/ekg_pro_tdp.jpg',
  './assets/flashcards/ekg_pro_vf.jpg',
  './assets/flashcards/ekg_pro_vt_mono.jpg',
  './assets/flashcards/ekg_pro_wpw.jpg',
  './assets/coass/dl-card-bg.jpg'
];

async function warmCoassOfflineMedia() {
  try {
    if (typeof self.navigator !== 'undefined' && self.navigator.onLine === false) return;
    const c = await caches.open(ASSET_CACHE);
    for (const rel of COASS_OFFLINE_MEDIA) {
      try {
        const hit = await c.match(rel, { ignoreSearch: true });
        if (hit) continue;
        const res = await fetchWithTimeout(rel, { credentials: 'same-origin' }, 8000);
        if (res && res.ok) await c.put(rel, res);
      } catch {}
    }
  } catch {}
}

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING' || e.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (e.data?.type === 'GET_SW_VERSION') {
    try { e.source?.postMessage?.({ type: 'SW_VERSION', version: SW_VERSION }); } catch {}
    return;
  }
  if (e.data?.type === 'WARM_COASS_MEDIA') {
    e.waitUntil(warmCoassOfflineMedia());
    return;
  }
  if (e.data?.type === 'WARM_COASS_OFFLINE' && Array.isArray(e.data.urls)) {
    const urls = e.data.urls.slice(0, 32).filter(u => typeof u === 'string' && u.length < 220);
    e.waitUntil((async () => {
      try {
        const assetCache = await caches.open(ASSET_CACHE);
        const shellCache = await caches.open(CACHE);
        const hasShell = await shellCache.match('./app.html');
        if (!hasShell) {
          const r = await fetchWithTimeout(new Request('./app.html', { cache: 'no-cache' }), undefined, 6000).catch(() => null);
          if (r && r.ok) await shellCache.put('./app.html', r);
        }
        for (const u of urls) {
          try {
            const req = new Request(u, { credentials: 'same-origin' });
            if (await assetCache.match(req)) continue;
            const res = await fetchWithTimeout(req, { cache: 'default' }, 8000);
            if (res && res.ok) await assetCache.put(req, res);
          } catch {}
        }
      } catch {}
    })());
  }
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // CLINED adalah aplikasi online: endpoint /api/ selalu jaringan langsung (tidak pernah disajikan dari cache offline).
  if (url.pathname.startsWith('/api/')) {
    // Biarkan browser menangani langsung SSE (/api/stream), streaming PDF, & HTTP 206 Range tanpa overhead/suspensi thread Service Worker (krusial di iOS/iPadOS WebKit)
    if (
      url.pathname === '/api/stream' ||
      url.pathname.startsWith('/api/stream/') ||
      req.headers.has('range') ||
      /^\/api\/textbooks\/[^/]+\/(?:file|preview)$/.test(url.pathname)
    ) {
      return;
    }
    e.respondWith(
      fetch(req).catch(() =>
        new Response(JSON.stringify({ error: 'CLINED membutuhkan koneksi internet. Periksa jaringanmu lalu coba lagi.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        })
      )
    );
    return;
  }

  const isHtmlNav = req.mode === 'navigate' || /\.html$/i.test(url.pathname) || url.pathname === '/';
  const isCodeAsset = /\.(?:css|js|mjs)$/i.test(url.pathname);
  const hasVersionQuery = isCodeAsset && url.searchParams.has('v');

  // Versioned code assets (?v=...): cache-first in persistent ASSET_CACHE!
  // On app update, only files whose ?v= actually changed hit the network —
  // all unchanged CSS/JS load instantaneously (0ms) after reload.
  if (hasVersionQuery && url.pathname !== '/sw.js') {
    e.respondWith(
      caches.open(ASSET_CACHE).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const timeoutMs = url.pathname.startsWith('/vendor/') ? 20000 : 10000;
          const res = await fetchWithTimeout(req, { cache: 'default' }, timeoutMs);
          if (res.ok) c.put(req, res.clone()).catch(() => {});
          return res;
        } catch {
          const fallback = await caches.match(req, { ignoreSearch: true });
          return fallback || new Response('Koneksi internet diperlukan.', { status: 503 });
        }
      })
    );
    return;
  }

  // HTML, manifest, sw.js, and unversioned code: network-first (with conditional ETag revalidation).
  const liveAsset = isHtmlNav || isCodeAsset || /\.webmanifest$/i.test(url.pathname) || url.pathname === '/sw.js';
  if (liveAsset) {
    e.respondWith(
      (isHtmlNav
        ? fetchLiveWithRetry(req, { cache: 'no-cache' }, 10000, 8000)
        : fetchWithTimeout(req, { cache: 'no-cache' }, 8000)
      ).then(res => {
        if (res.ok && url.pathname !== '/sw.js') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(async () => {
        const exact = await caches.match(req);
        if (exact) return exact;
        const ignored = await caches.match(req, { ignoreSearch: true });
        if (ignored) return ignored;
        if (isHtmlNav) {
          const shell = await caches.match('./app.html');
          if (shell && (url.pathname === '/' || url.pathname === '/app.html')) return shell;
          return new Response(ONLINE_REQUIRED_HTML, {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
          });
        }
        return new Response('Koneksi internet diperlukan.', { status: 503 });
      })
    );
    return;
  }

  // Gambar, font, dan aset statis memakai persistent ASSET_CACHE cache-first agar muat halaman instan.
  e.respondWith(
    caches.open(ASSET_CACHE).then(async c => {
      const cached = await c.match(req) || await caches.match(req);
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone()).catch(() => {});
        return res;
      } catch {
        return new Response('', { status: 503 });
      }
    })
  );
});

// ───── Web Push (notifikasi chat) ─────
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch {}
  const title = d.title || 'CLINED';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!d.alwaysShow && wins.some(c => c.visibilityState === 'visible' && c.focused)) return;
    await self.registration.showNotification(title, {
      body: d.body || 'Pesan baru',
      tag: d.tag || 'chat',
      renotify: true,
      icon: './icon-192.png',
      badge: './favicon-32.png',
      data: { url: d.url || './app.html' },
      timestamp: Date.now()
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './app.html', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const id = new URL(url).searchParams.get('chat');
    for (const c of wins) {
      if (c.url.startsWith(self.registration.scope)) {
        try { await c.focus(); } catch {}
        if (id) c.postMessage({ type: 'open-chat', id });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
