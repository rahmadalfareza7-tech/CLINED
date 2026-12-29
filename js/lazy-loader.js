/* CLINED Lazy Module Loader: resilient 1-file pre-bundled + multi-retry loader for all secondary features. */
(() => {
  'use strict';
  const pending = new Map();
  const loaded = new Set();
  const loadedScripts = new Set();
  const loadedStyles = new Set();

  function getPrebuiltLazyMap() {
    try {
      const meta = document.querySelector('meta[name="clined-lazy-bundles"]');
      if (!meta || !meta.content) return {};
      const parsed = JSON.parse(meta.content);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function loadStyle(href, appendEnd) {
    if (loadedStyles.has(href)) return Promise.resolve();
    return new Promise(resolve => {
      if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
        loadedStyles.add(href);
        return resolve();
      }
      let done = false;
      const finish = (ok = true) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (ok) loadedStyles.add(href);
        resolve();
      };
      // iOS/iPadOS WebKit PWA kadang tidak memicu link.onload saat cache SW aktif;
      // batas 2,5 detik memastikan loader tidak pernah macet di layar putih.
      const timer = setTimeout(finish, 2500);
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = () => finish(true);
      l.onerror = () => {
        try { l.remove(); } catch {}
        // Retry once with bare path (hits SW CORE / ignoreSearch cache)
        const bare = String(href).split('?')[0];
        if (bare && bare !== href) {
          const l2 = document.createElement('link');
          l2.rel = 'stylesheet';
          l2.href = bare;
          l2.onload = () => finish(true);
          l2.onerror = () => finish(false);
          const a2 = appendEnd ? null : document.getElementById('clinedDesignSystemCss');
          if (a2 && a2.parentNode) a2.parentNode.insertBefore(l2, a2);
          else document.head.appendChild(l2);
        } else {
          finish(false);
        }
      };
      const anchor = appendEnd ? null : document.getElementById('clinedDesignSystemCss');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(l, anchor);
      else document.head.appendChild(l);
    });
  }

  function loadScriptOnce(url, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      let settled = false;
      const cleanup = () => { clearTimeout(timer); s.onload = null; s.onerror = null; };
      const fail = reason => {
        if (settled) return;
        settled = true;
        cleanup();
        try { s.remove(); } catch {}
        reject(new Error(reason));
      };
      const timer = setTimeout(() => fail(`Waktu habis saat memuat ${url}`), timeoutMs);
      s.src = url;
      s.async = false;
      s.onload = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      };
      s.onerror = () => fail(`Gagal memuat modul ${url}`);
      document.body.appendChild(s);
    });
  }

  async function loadScript(src) {
    if (loadedScripts.has(src)) return;
    const sep = src.includes('?') ? '&' : '?';
    const bare = src.split('?')[0];
    const attempts = [
      { url: src, delay: 0, timeout: 14000 },
      { url: `${src}${sep}_r=1`, delay: 350, timeout: 14000 },
      { url: `${src}${sep}_r=2`, delay: 850, timeout: 16000 }
    ];
    if (bare && bare !== src) attempts.push({ url: bare, delay: 1100, timeout: 12000 });
    let lastErr = null;
    for (const att of attempts) {
      if (att.delay > 0) await new Promise(r => setTimeout(r, att.delay));
      try {
        await loadScriptOnce(att.url, att.timeout);
        loadedScripts.add(src);
        return;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`Gagal memuat modul ${src}`);
  }

  function warmupScriptsParallel(urls) {
    if (typeof fetch !== 'function' || !Array.isArray(urls) || urls.length < 2) return Promise.resolve();
    return Promise.allSettled(
      urls.slice(0, 20).map(u => fetch(u, { credentials: 'same-origin', cache: 'default' }).catch(() => null))
    );
  }

  function isBundleReadyInWindow(name) {
    const map = {
      coass: () => Boolean(window.CLINED_COASS && typeof window.CLINED_COASS.open === 'function'),
      igd: () => Boolean(window.CLINED_IGD && !window.CLINED_IGD._isStub),
      rujukLangka: () => Boolean(window.CLINED_RUJUK_LANGKA && !window.CLINED_RUJUK_LANGKA._isStub),
      blokLysis: () => Boolean(window.CLINED_BLOK_LYSIS && !window.CLINED_BLOK_LYSIS._isStub),
      cbtTryout: () => Boolean(window.CLINED_CBT_TRYOUT && !window.CLINED_CBT_TRYOUT._isStub),
      medcalc: () => Boolean(window.CLINED_MEDCALC && !window.CLINED_MEDCALC._isStub),
      resep: () => Boolean(window.CLINED_RESEP && !window.CLINED_RESEP._isStub),
      ringkasanKedkel: () => Boolean(window.CLINED_KEDKEL_SUMMARY && !window.CLINED_KEDKEL_SUMMARY._isStub),
      admin: () => Boolean(window.CLINED_ADMIN_PEOPLE && !window.CLINED_ADMIN_PEOPLE._isStub)
    };
    return map[name] ? map[name]() : true;
  }

  async function hardRefreshApp() {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k).catch(() => {})));
      }
    } catch {}
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.();
      await reg?.update?.();
    } catch {}
    location.reload();
  }

  const BUNDLES = {
    medcalc: {
      styles: ['css/med-calc.css?v=4'],
      scripts: ['js/med-calc.js?v=4']
    },
    resep: {
      styles: [],
      scripts: ['js/resep-data.js?v=7', 'js/resep-core.js?v=9', 'js/resep-editor.js?v=1', 'js/resep.js?v=18']
    },
    ringkasanKedkel: {
      styles: ['css/kedkel-summary.css?v=5'],
      scripts: ['js/kedkel-summary-data.js?v=4', 'js/kedkel-summary.js?v=8']
    },
    igd: {
      appendEnd: true,
      styles: ['css/meja-jaga-igd.css?v=14'],
      scripts: ['js/meja-jaga-igd-data.js?v=3', 'js/meja-jaga-igd-gen.js?v=1', 'js/meja-jaga-igd.js?v=16']
    },
    rujukLangka: {
      appendEnd: true,
      styles: ['css/rujuk-langka.css?v=3'],
      scripts: ['js/rujuk-langka-data.js?v=2', 'js/rujuk-langka.js?v=6']
    },
    blokLysis: {
      appendEnd: true,
      styles: ['css/blok-lysis.css?v=4'],
      scripts: ['js/blok-lysis.js?v=4']
    },
    cbtTryout: {
      appendEnd: true,
      styles: ['css/cbt-tryout.css?v=2'],
      scripts: ['js/cbt-tryout.js?v=2']
    },
    coass: {
      appendEnd: true,
      styles: ['css/coass.css?v=54'],
      scripts: [
        'js/coass-data.js?v=9',
        'js/coass-skdi-2026.js?v=2',
        'js/coass-guidelines-data.js?v=5',
        'js/coass-data-clinical.js?v=3',
        'js/coass-store.js?v=4',
        'js/coass-rotation.js?v=9',
        'js/coass-auscultation.js?v=8',
        'js/coass-bedside.js?v=10',
        'js/coass-calculators.js?v=6',
        'js/coass-diagnostics.js?v=5',
        'js/coass-status-gen.js?v=7',
        'js/coass-resep-buku.js?v=6',
        'js/coass-ward-tools.js?v=2',
        'js/coass-visual-planner.js?v=3',
        'js/coass-ecg-guide.js?v=6',
        'js/coass-slide-decks.js?v=1',
        'js/coass-learning.js?v=15',
        'js/coass-clinical.js?v=24',
        'js/coass-app.js?v=57'
      ]
    },
    admin: {
      styles: ['css/admin-people.css?v=6'],
      scripts: ['js/admin-people.js?v=11', 'js/question-editor.js?v=1']
    }
  };

  function load(name) {
    if (loaded.has(name) && isBundleReadyInWindow(name)) return Promise.resolve();
    if (pending.has(name)) return pending.get(name);
    const b = BUNDLES[name];
    if (!b) return Promise.resolve();
    const p = (async () => {
      await Promise.all((b.styles || []).map(href => loadStyle(href, !!b.appendEnd)));
      const prebuiltUrl = getPrebuiltLazyMap()[name];
      let loadedViaPrebuilt = false;
      if (prebuiltUrl) {
        try {
          await loadScript(prebuiltUrl);
          if (isBundleReadyInWindow(name)) {
            loadedViaPrebuilt = true;
            for (const s of (b.scripts || [])) loadedScripts.add(s);
          } else {
            loadedScripts.delete(prebuiltUrl);
          }
        } catch {
          loadedScripts.delete(prebuiltUrl);
        }
      }
      if (!loadedViaPrebuilt) {
        const list = b.scripts || [];
        // Warm all scripts in parallel into HTTP/SW cache so sequential execution finishes rapidly
        warmupScriptsParallel(list.filter(s => !loadedScripts.has(s))).catch(() => {});
        for (const src of list) await loadScript(src);
        if (!isBundleReadyInWindow(name)) {
          // One clean final pass if a proxy returned empty/HTML on an earlier script
          for (const src of list) loadedScripts.delete(src);
          for (const src of list) await loadScript(src);
        }
      }
      if (!isBundleReadyInWindow(name)) {
        throw new Error(`Modul ${name} belum siap setelah pemuatan ulang`);
      }
      loaded.add(name);
    })().catch(err => {
      pending.delete(name);
      throw err;
    });
    pending.set(name, p);
    return p;
  }

  function showIgdLoadingUI() {
    try {
      const page = document.getElementById('mejaJagaIgdPage');
      page?.classList.remove('motion-page-enter');
      if (page && !page.classList.contains('active')) {
        window.show?.('mejaJagaIgdPage', { force: true });
        window.scrollTo(0, 0);
      }
      const host = document.getElementById('mejaJagaIgdHost');
      if (host && !host.querySelector('#igd')) {
        host.innerHTML = `<div style="min-height:360px;border-radius:22px;padding:36px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:radial-gradient(ellipse at 50% 25%,#0f1d36 0%,#060a12 100%);color:#f1f5f9;border:2px solid #1e3352;box-shadow:0 16px 40px rgba(0,0,0,.55)">
          <img class="duo-ico duo-ico-xl" src="assets/icons/duo/ambulance-igd.svg" alt="" width="48" height="48">
          <div style="font-weight:900;font-size:1.15rem;letter-spacing:.04em">MEMBUKA MEJA JAGA IGD…</div>
          <div style="font-size:.86rem;color:#94a3b8;max-width:340px">Menyiapkan berkas pasien, loket triase, dan panduan klinis.</div>
        </div>`;
      }
    } catch {}
  }

  function showIgdErrorUI(err) {
    try {
      const host = document.getElementById('mejaJagaIgdHost');
      if (host && !host.querySelector('#igd')) {
        const msg = (err && err.message) ? String(err.message) : 'Koneksi terputus saat memuat Meja Jaga IGD.';
        host.innerHTML = `<div style="min-height:360px;border-radius:22px;padding:32px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:radial-gradient(ellipse at 50% 25%,#1a1024 0%,#060a12 100%);color:#f1f5f9;border:2px solid #7f1d1d">
          <img class="duo-ico duo-ico-xl" src="assets/icons/duo/warning-triangle.svg" alt="" width="44" height="44">
          <div style="font-weight:900;font-size:1.1rem">Gagal memuat Meja Jaga IGD</div>
          <div style="font-size:.84rem;color:#cbd5e1;max-width:360px">${msg.replace(/[<>&]/g, '')}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button type="button" id="igdRetryLoadBtn" style="padding:10px 18px;border-radius:12px;border:0;background:#10b981;color:#fff;font-weight:900;cursor:pointer">Coba Lagi</button>
            <button type="button" id="igdRefreshAppBtn" style="padding:10px 18px;border-radius:12px;border:1.5px solid #475569;background:#1e293b;color:#f8fafc;font-weight:800;cursor:pointer">Segarkan Aplikasi</button>
            <button type="button" id="igdFailHomeBtn" style="padding:10px 18px;border-radius:12px;border:1.5px solid #334155;background:#0f172a;color:#e2e8f0;font-weight:800;cursor:pointer">‹ Beranda CLINED</button>
          </div>
        </div>`;
        host.querySelector('#igdRetryLoadBtn')?.addEventListener('click', () => window.CLINED_IGD.open());
        host.querySelector('#igdRefreshAppBtn')?.addEventListener('click', () => hardRefreshApp());
        host.querySelector('#igdFailHomeBtn')?.addEventListener('click', () => window.show?.('home', { force: true }));
      }
    } catch {}
  }

  function showRujukLangkaLoadingUI() {
    try {
      const page = document.getElementById('rujukLangkaPage');
      page?.classList.remove('motion-page-enter');
      if (page && !page.classList.contains('active')) {
        window.show?.('rujukLangkaPage', { force: true });
        window.scrollTo(0, 0);
      }
      const host = document.getElementById('rujukLangkaHost');
      if (host && !host.querySelector('#rl-root')) {
        host.innerHTML = `<div style="min-height:360px;border-radius:22px;padding:36px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:radial-gradient(ellipse at 50% 20%,#e9f7f1 0%,#f7faf9 100%);color:#1e293b;border:2px solid #cbe5d8;box-shadow:0 16px 36px rgba(15,23,42,.08)">
          <img class="duo-ico duo-ico-xl" src="assets/icons/duo/hospital.svg" alt="" width="48" height="48">
          <div style="font-weight:900;font-size:1.15rem;letter-spacing:.03em;color:#0f5132">MEMBUKA RUJUK LANGKA…</div>
          <div style="font-size:.86rem;color:#475569;max-width:340px">Menyiapkan 42 topik klinis &amp; 4.850+ kosakata medis berbasis popularitas Google Search.</div>
        </div>`;
      }
    } catch {}
  }

  function showRujukLangkaErrorUI(err) {
    try {
      const host = document.getElementById('rujukLangkaHost');
      if (host && !host.querySelector('#rl-root')) {
        const msg = (err && err.message) ? String(err.message) : 'Koneksi terputus saat memuat Rujuk Langka.';
        host.innerHTML = `<div style="min-height:360px;border-radius:22px;padding:32px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:#fff5f5;color:#1e293b;border:2px solid #fecaca">
          <img class="duo-ico duo-ico-xl" src="assets/icons/duo/warning-triangle.svg" alt="" width="44" height="44">
          <div style="font-weight:900;font-size:1.1rem;color:#991b1b">Gagal memuat Rujuk Langka</div>
          <div style="font-size:.84rem;color:#475569;max-width:360px">${msg.replace(/[<>&]/g, '')}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button type="button" id="rlRetryLoadBtn" style="padding:10px 18px;border-radius:12px;border:0;background:#46c45a;color:#fff;font-weight:900;cursor:pointer">Coba Lagi</button>
            <button type="button" id="rlRefreshAppBtn" style="padding:10px 18px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:800;cursor:pointer">Segarkan Aplikasi</button>
            <button type="button" id="rlFailBackBtn" style="padding:10px 18px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;color:#334155;font-weight:800;cursor:pointer">‹ Mini Games</button>
          </div>
        </div>`;
        host.querySelector('#rlRetryLoadBtn')?.addEventListener('click', () => window.CLINED_RUJUK_LANGKA.open());
        host.querySelector('#rlRefreshAppBtn')?.addEventListener('click', () => hardRefreshApp());
        host.querySelector('#rlFailBackBtn')?.addEventListener('click', () => window.show?.('miniGamesPage', { force: true }));
      }
    } catch {}
  }

  function showBlokLysisLoadingUI() {
    try {
      const page = document.getElementById('blokLysisPage');
      page?.classList.remove('motion-page-enter');
      if (page && !page.classList.contains('active')) {
        window.show?.('blokLysisPage', { force: true });
        window.scrollTo(0, 0);
      }
      const host = document.getElementById('blokLysisHost');
      if (host && !host.querySelector('#bl-root')) {
        host.innerHTML = `<div style="min-height:360px;border-radius:22px;padding:36px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:radial-gradient(ellipse at 50% 20%,#263f8c 0%,#1b285c 100%);color:#f8fafc;border:2px solid rgba(140,180,255,.3);box-shadow:0 16px 40px rgba(10,18,46,.5)">
          <img class="duo-ico duo-ico-xl" src="assets/icons/duo/block-dna.svg" alt="" width="48" height="48">
          <div style="font-weight:900;font-size:1.15rem;letter-spacing:.04em;color:#fde047">MEMBUKA BLOK LYSIS…</div>
          <div style="font-size:.86rem;color:#cbd5e1;max-width:340px">Menyiapkan preparat Wright-Giemsa 8×8, monitor ECG, dan papan peringkat tersinkron.</div>
        </div>`;
      }
    } catch {}
  }

  function showBlokLysisErrorUI(err) {
    try {
      const host = document.getElementById('blokLysisHost');
      if (host && !host.querySelector('#bl-root')) {
        const msg = (err && err.message) ? String(err.message) : 'Koneksi terputus saat memuat Blok Lysis.';
        host.innerHTML = `<div style="min-height:360px;border-radius:22px;padding:32px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:radial-gradient(ellipse at 50% 25%,#2b1736 0%,#151a36 100%);color:#f8fafc;border:2px solid #991b1b">
          <img class="duo-ico duo-ico-xl" src="assets/icons/duo/warning-triangle.svg" alt="" width="44" height="44">
          <div style="font-weight:900;font-size:1.1rem">Gagal memuat Blok Lysis</div>
          <div style="font-size:.84rem;color:#cbd5e1;max-width:360px">${msg.replace(/[<>&]/g, '')}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button type="button" id="blRetryLoadBtn" style="padding:10px 18px;border-radius:12px;border:0;background:#38bdf8;color:#0f172a;font-weight:900;cursor:pointer">Coba Lagi</button>
            <button type="button" id="blRefreshAppBtn" style="padding:10px 18px;border-radius:12px;border:1.5px solid #64748b;background:#0f172a;color:#f8fafc;font-weight:800;cursor:pointer">Segarkan Aplikasi</button>
            <button type="button" id="blFailBackBtn" style="padding:10px 18px;border-radius:12px;border:1.5px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:800;cursor:pointer">‹ Mini Games</button>
          </div>
        </div>`;
        host.querySelector('#blRetryLoadBtn')?.addEventListener('click', () => window.CLINED_BLOK_LYSIS.open());
        host.querySelector('#blRefreshAppBtn')?.addEventListener('click', () => hardRefreshApp());
        host.querySelector('#blFailBackBtn')?.addEventListener('click', () => window.show?.('miniGamesPage', { force: true }));
      }
    } catch {}
  }

  function injectMedCalcPlaceholders() {
    const nvBtn = document.getElementById('normalValuesHeaderBtn');
    if (nvBtn && nvBtn.parentNode && !document.getElementById('medCalcHeaderBtn')) {
      const btn = document.createElement('button');
      btn.id = 'medCalcHeaderBtn';
      btn.className = 'icon-btn duo-icon-btn';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Kalkulator Medis & Dosis Anak');
      btn.setAttribute('title', 'Kalkulator Medis & Dosis Anak');
      btn.innerHTML = '<img class="duo-ico duo-ico-hdr" src="assets/icons/duo/calculator.svg" alt="" width="22" height="22">';
      nvBtn.parentNode.insertBefore(btn, nvBtn);
    }
    const grid = document.querySelector('#studyTools .study-tool-grid');
    if (grid && !document.getElementById('medCalcStudyToolBtn')) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'study-tool';
      tile.id = 'medCalcStudyToolBtn';
      tile.innerHTML = '<span><img class="duo-ico duo-ico-study" src="assets/icons/duo/calculator.svg" alt="" width="32" height="32"></span><b>Kalkulator Medis</b><small>Dosis Anak, Infus, eGFR &amp; GCS</small>';
      grid.appendChild(tile);
    }
  }

  function injectIgdPlaceholders() {
    const grid = document.querySelector('#studyTools .study-tool-grid');
    if (grid && !document.getElementById('igdStudyToolBtn')) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'study-tool';
      tile.id = 'igdStudyToolBtn';
      tile.innerHTML = '<span><img class="duo-ico duo-ico-study" src="assets/icons/duo/ambulance-igd.svg" alt="" width="32" height="32"></span><b>Meja Jaga IGD</b><small>Game: temukan kesalahan fatal di resep</small>';
      grid.insertBefore(tile, grid.firstChild);
    }
  }

  // Stubs so callers work seamlessly before or after bundle loads
  if (!window.CLINED_IGD) {
    window.CLINED_IGD = {
      _isStub: true,
      open: () => {
        showIgdLoadingUI();
        return load('igd')
          .then(() => window.CLINED_IGD?.open?.())
          .catch(e => {
            showIgdErrorUI(e);
            window.showToast?.(e.message, true);
          });
      }
    };
  }
  if (!window.CLINED_RUJUK_LANGKA) {
    window.CLINED_RUJUK_LANGKA = {
      _isStub: true,
      open: () => {
        showRujukLangkaLoadingUI();
        return load('rujukLangka')
          .then(() => window.CLINED_RUJUK_LANGKA?.open?.())
          .catch(e => {
            showRujukLangkaErrorUI(e);
            window.showToast?.(e.message, true);
          });
      }
    };
  }
  if (!window.CLINED_BLOK_LYSIS) {
    window.CLINED_BLOK_LYSIS = {
      _isStub: true,
      open: () => {
        showBlokLysisLoadingUI();
        return load('blokLysis')
          .then(() => window.CLINED_BLOK_LYSIS?.open?.())
          .catch(e => {
            showBlokLysisErrorUI(e);
            window.showToast?.(e.message, true);
          });
      }
    };
  }
  if (!window.CLINED_CBT_TRYOUT) {
    window.CLINED_CBT_TRYOUT = {
      _isStub: true,
      open: () => {
        try {
          const page = document.getElementById('cbtTryoutPage');
          if (page && !page.classList.contains('active')) {
            window.show?.('cbtTryoutPage', { force: true });
            window.scrollTo(0, 0);
          }
          const host = document.getElementById('cbtTryoutHost');
          if (host && !host.querySelector('.cbt-root')) {
            host.innerHTML = '<div class="card" style="text-align:center;padding:34px 20px"><img class="duo-ico duo-ico-xl" src="assets/icons/duo/cbt-stethoscope.svg" alt="" width="42" height="42" style="margin:0 auto 8px"><b>Membuka Simulasi CBT Berwaktu Ketat…</b></div>';
          }
        } catch {}
        return load('cbtTryout')
          .then(() => window.CLINED_CBT_TRYOUT?.open?.())
          .catch(e => {
            const host = document.getElementById('cbtTryoutHost');
            if (host && !host.querySelector('.cbt-root')) {
              const msg = String(e?.message || 'Koneksi tidak stabil saat memuat Simulasi CBT.').replace(/[<>&]/g, '');
              host.innerHTML = `<div class="card" style="text-align:center;padding:28px 18px"><img class="duo-ico duo-ico-xl" src="assets/icons/duo/warning-triangle.svg" alt="" width="42" height="42" style="margin:0 auto 8px;display:block"><b>Gagal memuat Simulasi CBT</b><div style="font-size:12.5px;color:var(--muted);margin:6px 0 14px">${msg}</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" class="btn primary" id="cbtRetryBtn">Coba Lagi</button><button type="button" class="btn ghost" id="cbtRefreshBtn">Segarkan Aplikasi</button><button type="button" class="btn ghost" id="cbtHomeBtn">‹ Beranda</button></div></div>`;
              host.querySelector('#cbtRetryBtn')?.addEventListener('click', () => window.CLINED_CBT_TRYOUT?.open?.());
              host.querySelector('#cbtRefreshBtn')?.addEventListener('click', () => hardRefreshApp());
              host.querySelector('#cbtHomeBtn')?.addEventListener('click', () => window.show?.('home', { force: true }));
            }
            window.showToast?.(e?.message || 'Gagal memuat Simulasi CBT.', true);
          });
      }
    };
  }
  if (!window.CLINED_MEDCALC) {
    window.CLINED_MEDCALC = {
      _isStub: true,
      open: (tab = 'peds') => load('medcalc').then(() => window.CLINED_MEDCALC?.open?.(tab)).catch(e => window.showToast?.(e.message, true)),
      close: () => {}
    };
  }
  if (!window.CLINED_RESEP) {
    window.CLINED_RESEP = {
      _isStub: true,
      open: () => load('resep').then(() => window.CLINED_RESEP?.open?.()).catch(e => window.showToast?.(e.message, true))
    };
  }
  if (!window.CLINED_KEDKEL_SUMMARY) {
    window.CLINED_KEDKEL_SUMMARY = {
      _isStub: true,
      open: no => load('ringkasanKedkel').then(() => window.CLINED_KEDKEL_SUMMARY?.open?.(no)).catch(e => window.showToast?.(e.message, true))
    };
  }
  if (!window.CLINED_ADMIN_PEOPLE) {
    window.CLINED_ADMIN_PEOPLE = {
      _isStub: true,
      mount: (host, opts) => load('admin').then(() => window.CLINED_ADMIN_PEOPLE?.mount?.(host, opts)).catch(() => {})
    };
  }
  if (!window.clinedEditQuestion) {
    window.clinedEditQuestion = t => load('admin').then(() => window.clinedEditQuestion?.(t)).catch(e => window.showToast?.(e.message, true));
  }
  if (!window.clinedCanEditQuestions) {
    window.clinedCanEditQuestions = () => {
      try { const r = window.authCurrentUser?.()?.role; return r === 'admin' || r === 'helper'; } catch { return false; }
    };
  }

  function syncMiniGamesHub() {
    const st = document.getElementById('mgIgdStatus');
    if (st) {
      try {
        const svRaw = localStorage.getItem('clined_igd_session_v1');
        let setDone = false;
        if (svRaw) {
          const sv = JSON.parse(svRaw);
          if (sv && !sv.clearedAt && Array.isArray(sv.queue) && sv.queue.length && sv.i < sv.queue.length) {
            st.textContent = `● Shift aktif · Berkas ${sv.i + 1}/${sv.queue.length}`;
            st.classList.add('active-shift');
            setDone = true;
          }
        }
        if (!setDone) {
          st.classList.remove('active-shift');
          const pRaw = localStorage.getItem('clined_igd_v2');
          if (pRaw) {
            const p = JSON.parse(pRaw);
            const cleared = [1, 2, 3, 4, 5].filter(n => p?.done?.[n]).length;
            const bestVals = Object.values(p?.best || {}).filter(Boolean);
            const top = bestVals.length ? Math.max(...bestVals) : 0;
            if (cleared > 0 || top > 0) {
              st.textContent = `${cleared}/5 Malam · Rekor ${top}`;
              setDone = true;
            }
          }
          if (!setDone) st.textContent = 'Siap dimainkan';
        }
      } catch {
        st.textContent = 'Siap dimainkan';
      }
    }

    const rl = document.getElementById('mgRlStatus');
    if (rl) {
      try {
        const raw = localStorage.getItem('clined_rujuk_langka_v1') || localStorage.getItem('rujuklangka:v2');
        if (raw) {
          const d = JSON.parse(raw);
          const wibToday = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
          const todayRec = d?.scored?.[wibToday];
          const allRecs = [...Object.values(d?.scored || {}), ...Object.values(d?.archive || {})].filter(r => r && r.done);
          if (todayRec && todayRec.done) {
            rl.textContent = `✓ Hari ini · ${Number(todayRec.score ?? todayRec.total) || 0} poin`;
            rl.classList.add('active-shift');
          } else if (allRecs.length) {
            const best = Math.max(...allRecs.map(r => Number(r.score ?? r.total) || 0));
            rl.textContent = `${allRecs.length} ronde · Rekor ${best}`;
            rl.classList.remove('active-shift');
          } else {
            rl.textContent = 'Siap dimainkan';
            rl.classList.remove('active-shift');
          }
        } else {
          rl.textContent = 'Siap dimainkan';
          rl.classList.remove('active-shift');
        }
      } catch {
        rl.textContent = 'Siap dimainkan';
        rl.classList.remove('active-shift');
      }
    }

    const bl = document.getElementById('mgBlStatus');
    if (bl) {
      try {
        let activeText = '';
        const sessRaw = localStorage.getItem('clined_blok_lysis_session_v1');
        if (sessRaw) {
          const sv = JSON.parse(sessRaw);
          if (sv && !sv.over && !sv.clearedAt && Array.isArray(sv.board) && sv.board.length === 8 && (Number(sv.score) > 0 || Number(sv.moves) > 0)) {
            activeText = `● Permainan aktif · ${(Number(sv.score) || 0).toLocaleString('id')}`;
          }
        }
        if (activeText) {
          bl.textContent = activeText;
          bl.classList.add('active-shift');
        } else {
          bl.classList.remove('active-shift');
          const stRaw = localStorage.getItem('clined_blok_lysis_v1');
          const stData = stRaw ? JSON.parse(stRaw) : null;
          const best = Math.max(0, Math.floor(Number(stData?.best) || 0));
          const games = Math.max(0, Math.floor(Number(stData?.games) || 0));
          if (best > 0) {
            bl.textContent = `♛ Rekor ${best.toLocaleString('id')}${games > 0 ? ` · ${games} main` : ''}`;
          } else {
            bl.textContent = 'Siap dimainkan';
          }
        }
      } catch {
        bl.textContent = 'Siap dimainkan';
        bl.classList.remove('active-shift');
      }
    }
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest?.('button, [data-open-medcalc], [data-open-igd], [data-open-rujuk-langka], [data-open-blok-lysis], [data-open-cbt-tryout], [data-open-minigames]');
    if (!btn) return;
    if (btn.id === 'miniGamesBtn' || btn.dataset.openMinigames != null) {
      e.preventDefault();
      syncMiniGamesHub();
      try { window.show?.('miniGamesPage'); window.scrollTo(0, 0); } catch {}
      return;
    }
    if (btn.id === 'cbtMenuBtn' || btn.id === 'openCbtTryoutBtn' || btn.dataset.openCbtTryout != null) {
      e.preventDefault();
      window.CLINED_CBT_TRYOUT.open();
      return;
    }
    if (btn.id === 'igdMenuBtn' || btn.id === 'igdStudyToolBtn' || btn.dataset.openIgd != null) {
      e.preventDefault();
      if (!loaded.has('igd')) window.showToast?.('Membuka Meja Jaga IGD…');
      window.CLINED_IGD.open();
      return;
    }
    if (btn.id === 'mgCardRujukLangka' || btn.dataset.openRujukLangka != null) {
      e.preventDefault();
      if (!loaded.has('rujukLangka')) window.showToast?.('Membuka Rujuk Langka…');
      window.CLINED_RUJUK_LANGKA.open();
      return;
    }
    if (btn.id === 'mgCardBlokLysis' || btn.dataset.openBlokLysis != null) {
      e.preventDefault();
      window.CLINED_BLOK_LYSIS.open();
      return;
    }
    if ((btn.id === 'medCalcHeaderBtn' || btn.id === 'medCalcStudyToolBtn' || btn.dataset.openMedcalc != null) && !loaded.has('medcalc')) {
      e.preventDefault();
      window.CLINED_MEDCALC.open(btn.dataset.openMedcalc || 'peds');
      return;
    }
    if (btn.id === 'openResepKedkel' && !loaded.has('resep')) {
      e.preventDefault();
      window.showToast?.('Membuka Latihan Resep…');
      window.CLINED_RESEP.open();
      return;
    }
    if (btn.id === 'openRingkasanKedkel' && !loaded.has('ringkasanKedkel')) {
      e.preventDefault();
      window.showToast?.('Membuka Ringkasan Full Blok KEDKEL…');
      window.CLINED_KEDKEL_SUMMARY.open();
    }
  });

  function maybePreloadAdmin() {
    try {
      const r = window.authCurrentUser?.()?.role;
      if (r === 'admin' || r === 'helper') load('admin').catch(() => {});
    } catch {}
  }

  const SECONDARY_STYLES = [
    'css/userbank.css?v=3',
    'css/chat.css?v=6',
    'css/qcomments.css?v=2',
    'css/insights.css?v=7',
    'css/content-ergonomic.css?v=9'
  ];

  function isCoassAdmin() {
    try {
      const u = typeof window.authCurrentUser === 'function' ? window.authCurrentUser() : null;
      return Boolean(u && String(u.role || '').toLowerCase() === 'admin');
    } catch { return false; }
  }

  const coassAccess = { mode: 'admin', canAccess: false, fetched: false, inflight: null };

  function canAccessCoass() {
    if (isCoassAdmin()) return true;
    const u = typeof window.authCurrentUser === 'function' ? window.authCurrentUser() : null;
    if (!u) return false;
    if (coassAccess.mode === 'all') return true;
    if (coassAccess.mode === 'verified') return Boolean(u.isCoassVerified || coassAccess.canAccess);
    return false;
  }

  async function refreshCoassAccess(force = false) {
    const u = typeof window.authCurrentUser === 'function' ? window.authCurrentUser() : null;
    if (!u) {
      coassAccess.mode = 'admin';
      coassAccess.canAccess = false;
      coassAccess.fetched = false;
      syncCoassModeLockUI();
      return coassAccess;
    }
    if (!force && coassAccess.inflight) return coassAccess.inflight;
    coassAccess.inflight = fetch('/api/coass/access', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && data.ok) {
          coassAccess.mode = ['admin', 'verified', 'all'].includes(data.mode) ? data.mode : 'admin';
          coassAccess.canAccess = Boolean(data.canAccess);
          coassAccess.fetched = true;
          syncCoassModeLockUI();
          if (coassAccess.canAccess) maybeAutoOpenCoass();
        }
        return coassAccess;
      })
      .catch(() => coassAccess)
      .finally(() => { coassAccess.inflight = null; });
    return coassAccess.inflight;
  }

  function setCoassAccessModeLocal(mode) {
    if (['admin', 'verified', 'all'].includes(mode)) {
      coassAccess.mode = mode;
      coassAccess.canAccess = canAccessCoass();
      coassAccess.fetched = true;
      syncCoassModeLockUI();
    }
  }

  window.CLINED_COASS_ACCESS = {
    getMode: () => coassAccess.mode,
    canAccess: canAccessCoass,
    setModeLocal: setCoassAccessModeLocal,
    refresh: refreshCoassAccess
  };

  function openCoassRedeemModal() {
    const existing = document.getElementById('coassRedeemAccessModal');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = 'coassRedeemAccessModal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.55);display:grid;place-items:center;padding:16px';
    wrap.innerHTML = `<div style="width:100%;max-width:410px;background:var(--card,#fff);color:var(--text,#182429);border:2px solid var(--line,#dfe6e2);border-radius:20px;padding:18px;box-shadow:0 20px 50px rgba(15,23,42,.24)">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px">
        <div>
          <div style="font-weight:900;font-size:16px">Buka Akses Mode Co-Ass</div>
          <div style="font-size:12.5px;color:var(--muted,#64748b);margin-top:2px">Mode Co-Ass aktif untuk angkatan terverifikasi. Masukkan kode angkatan dari Admin / Chief Stase.</div>
        </div>
        <button type="button" id="coassRedeemCloseBtn" style="border:1.5px solid var(--line,#dfe6e2);background:transparent;border-radius:10px;padding:4px 9px;font-weight:800;cursor:pointer;color:inherit">✕</button>
      </div>
      <form id="coassRedeemForm" style="display:flex;flex-direction:column;gap:10px">
        <input id="coassRedeemInput" type="text" required minlength="4" maxlength="32" autocomplete="off" placeholder="Contoh: COASS2023" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line,#cbd5e1);background:var(--bg,#f8fafc);color:inherit;font-weight:800;letter-spacing:.06em;text-transform:uppercase">
        <div id="coassRedeemMsg" style="font-size:12px;color:#b91c1c;min-height:16px"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" id="coassRedeemCancelBtn" style="padding:9px 14px;border-radius:12px;border:1.5px solid var(--line,#cbd5e1);background:transparent;color:inherit;font-weight:800;cursor:pointer">Batal</button>
          <button type="submit" id="coassRedeemSubmitBtn" style="padding:9px 16px;border-radius:12px;border:0;background:#1cb0f6;color:#fff;font-weight:900;cursor:pointer">Verifikasi &amp; Masuk ›</button>
        </div>
      </form>
    </div>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.addEventListener('click', ev => { if (ev.target === wrap) close(); });
    wrap.querySelector('#coassRedeemCloseBtn')?.addEventListener('click', close);
    wrap.querySelector('#coassRedeemCancelBtn')?.addEventListener('click', close);
    const inp = wrap.querySelector('#coassRedeemInput');
    inp?.focus();
    wrap.querySelector('#coassRedeemForm')?.addEventListener('submit', async ev => {
      ev.preventDefault();
      const code = String(inp?.value || '').trim().toUpperCase();
      const msgEl = wrap.querySelector('#coassRedeemMsg');
      const btn = wrap.querySelector('#coassRedeemSubmitBtn');
      if (btn) btn.disabled = true;
      if (msgEl) msgEl.textContent = '';
      try {
        const res = await fetch('/api/coass/access/redeem', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cohortCode: code })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        coassAccess.canAccess = true;
        syncCoassModeLockUI();
        close();
        window.showToast?.(data.message || 'Mode Co-Ass berhasil dibuka!');
        openCoassMode();
      } catch (err) {
        if (msgEl) msgEl.textContent = err?.message || 'Kode tidak valid.';
        if (btn) btn.disabled = false;
      }
    });
  }

  function syncCoassModeLockUI() {
    const btn = document.getElementById('coassModeSwitchBtn');
    const allowed = canAccessCoass();
    const canRedeem = !allowed && coassAccess.mode === 'verified';
    if (btn) {
      btn.classList.toggle('is-locked', !allowed);
      btn.setAttribute('aria-disabled', (!allowed && !canRedeem) ? 'true' : 'false');
      btn.title = allowed
        ? 'Buka Mode Co-Ass (Preklinik ⇄ Co-Ass)'
        : (canRedeem
          ? 'Klik untuk memasukkan kode angkatan & membuka Mode Co-Ass'
          : 'Mode Co-Ass sedang dikunci khusus Admin');
      const arrows = btn.querySelector('.coass-mode-arrows');
      if (arrows) arrows.innerHTML = allowed ? '⇄' : '<img class="coass-lock-ico" src="assets/icons/duo/lock.svg" alt="" width="14" height="14">';
      if (!allowed) {
        btn.classList.remove('is-coass');
        btn.setAttribute('aria-pressed', 'false');
        const lbl = btn.querySelector('.coass-mode-pill-label');
        if (lbl) lbl.textContent = 'Co-Ass';
      }
    }
    if (!allowed) {
      try {
        if (localStorage.getItem('clined_mode_preference_v1') === 'coass') {
          localStorage.setItem('clined_mode_preference_v1', 'preklinik');
        }
      } catch {}
      if (document.getElementById('coassPage')?.classList.contains('active')) {
        window.show?.('home', { force: true });
      }
    }
  }

  let modeFlipBusy = false;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function getTransitionCardData() {
    const u = typeof window.authCurrentUser === 'function' ? (window.authCurrentUser() || {}) : {};
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem('clined_coass_card_meta_v1') || 'null'); } catch {}
    const coassMeta = window.CLINED_COASS?.getCardMeta?.() || cached || {};
    const domChar = document.querySelector('#homeCharacterCard img.char-skin-img')?.getAttribute('src')
      || document.querySelector('.coass-id-photo img.is-avatar')?.getAttribute('src')
      || '';
    const charSrc = coassMeta.charSrc || domChar || '';
    const customPhotoUrl = String(coassMeta.coassPhotoUrl || cached?.coassPhotoUrl || '').trim();
    const photoFilter = String(coassMeta.coassPhotoFilter || cached?.coassPhotoFilter || 'dmv').trim().toLowerCase();
    const displayName = coassMeta.name || u.name || u.username || 'Dokter Muda';
    const sigImg = String(coassMeta.coassSignatureImg || cached?.coassSignatureImg || '').trim();
    const sigText = String(coassMeta.coassSignature || cached?.coassSignature || '').trim() || displayName;
    const nameParts = String(displayName).trim().split(/\s+/).filter(Boolean);
    const nameLast = String(coassMeta.coassLastName || cached?.coassLastName || (nameParts.length >= 2 ? nameParts[nameParts.length - 1] : (nameParts[0] || 'DOKTER MUDA'))).trim().toUpperCase();
    const nameFirst = String(coassMeta.coassFirstName || cached?.coassFirstName || (nameParts.length >= 2 ? nameParts.slice(0, -1).join(' ') : 'DOKTER MUDA')).trim().toUpperCase();
    const genderCode = String(coassMeta.coassGender || cached?.coassGender || '').trim().toUpperCase() || '-';
    const rawJoined = coassMeta.joinedAt || cached?.joinedAt || u.createdAt || u.created_at || '';
    let joinDate = '—';
    if (rawJoined) {
      const jd = new Date(rawJoined);
      if (!Number.isNaN(jd.getTime())) {
        joinDate = `${String(jd.getDate()).padStart(2, '0')}/${String(jd.getMonth() + 1).padStart(2, '0')}/${jd.getFullYear()}`;
      }
    }
    const levelTxt = document.getElementById('levelBadge')?.textContent?.trim() || 'Lv. 1';
    const xpTxt = document.getElementById('xpTotal')?.textContent?.trim() || 'Pre-Klinik';
    const npmVal = String(coassMeta.npm || '').trim();
    const angkatanVal = String(coassMeta.angkatan || '').trim();
    const expYear = /^\d{4}$/.test(angkatanVal) ? String(Number(angkatanVal) + 5) : '2028';
    const staseName = String(coassMeta.staseName || 'PROGRAM PROFESI DOKTER').toUpperCase();
    const hospitalName = String(coassMeta.hospitalName || 'CLINED CLINICAL EDUCATION').toUpperCase();
    const staseLine = coassMeta.staseLine || 'Program Profesi Dokter · CLINED';
    const serial = npmVal
      ? `CLN-${npmVal.slice(-8).toUpperCase()}`
      : `CLN-${String(u.username || 'DM').replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase()}`;
    const dlnDisplay = npmVal ? npmVal.toUpperCase() : serial.replace(/^CLN-/, 'DM');
    const microCode = (npmVal ? npmVal.slice(-4) : 'CL26').toUpperCase();
    return {
      displayName, nameLast, nameFirst, genderCode, joinDate, sigText, sigImg, charSrc, customPhotoUrl, photoFilter,
      levelTxt, xpTxt, npmVal, angkatanVal, expYear, staseName, hospitalName, staseLine,
      serial, dlnDisplay, microCode, isVerified: Boolean(coassMeta.isVerified)
    };
  }

  const CMF_CREST_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5L4.5 5.5V11.8C4.5 16.6 7.7 20.6 12 22C16.3 20.6 19.5 16.6 19.5 11.8V5.5L12 2.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8V15M8.5 11.5H15.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const CMF_SEAL_SVG = '<svg class="cmf-seal-bg" viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="45" stroke="currentColor" stroke-width="2.6" stroke-dasharray="3.2 2.2"/><circle cx="50" cy="50" r="36" stroke="currentColor" stroke-width="1.6"/><path d="M50 31V69M31 50H69" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>';
  const CMF_BEAR_SVG = '<svg class="cmf-dl-bear" viewBox="0 0 92 52" fill="none" aria-hidden="true"><path d="M14 44C12 44 10 42 10.5 38.5L13 27C10.5 26 8.5 23.5 9.5 20.5C10.5 17.5 14 15.5 18 14.5C22 10.5 29 7.5 37.5 7.5C45 7.5 51.5 9.5 57.5 12.2C61.5 11.5 66 12 69.5 14C72 12 75.5 12.5 76.5 15.2C79 16 82 17.8 83 20.5C84 22.8 82.8 25.2 80.5 26.2L77.5 27.2C76.2 29.8 74.2 31.8 71.5 33L73.5 42.5C73.8 44 72.5 45.2 70.8 45.2H65.5C63.8 45.2 62.6 44 62.2 42.2L60.2 34.5C56.8 35.5 52.8 36 48.5 35.8L47 42.5C46.6 44 45.4 45.2 43.8 45.2H38.5C36.8 45.2 35.6 43.8 36 42L37.4 34.2C34 33.8 31 32.8 28.5 31.4L26.2 42.5C25.8 44 24.6 45.2 23 45.2H17.5C16 45.2 14.8 44.5 14 44Z" fill="#BE8A24"/><path d="M51 14.8L53.4 20.1L59.2 20.8L54.8 24.7L56 30.4L51 27.5L46 30.4L47.2 24.7L42.8 20.8L48.6 20.1L51 14.8Z" fill="#FFFDF7" fill-opacity="0.92"/></svg>';
  const CMF_CHIP_SVG = '<svg class="cmf-chip-svg" viewBox="0 0 38 26" fill="none" aria-hidden="true"><rect x="0.75" y="0.75" width="36.5" height="24.5" rx="5" fill="#F2CB61" stroke="#B5831D" stroke-width="1.5"/><path d="M13 1V25M25 1V25M1 9H13M25 9H37M1 17H13M25 17H37M13 13H25" stroke="#9A6D14" stroke-width="1.1"/></svg>';
  const CMF_BARCODE_SVG = '<svg class="cmf-barcode" viewBox="0 0 88 18" fill="currentColor" aria-hidden="true"><rect x="0" y="0" width="2" height="18"/><rect x="4" y="0" width="1" height="18"/><rect x="7" y="0" width="3" height="18"/><rect x="12" y="0" width="1.5" height="18"/><rect x="16" y="0" width="2" height="18"/><rect x="20" y="0" width="3.5" height="18"/><rect x="26" y="0" width="1" height="18"/><rect x="29" y="0" width="2" height="18"/><rect x="33" y="0" width="1" height="18"/><rect x="36" y="0" width="3" height="18"/><rect x="41" y="0" width="1.5" height="18"/><rect x="45" y="0" width="2.5" height="18"/><rect x="50" y="0" width="1" height="18"/><rect x="53" y="0" width="2" height="18"/><rect x="57" y="0" width="3" height="18"/><rect x="62" y="0" width="1" height="18"/><rect x="65" y="0" width="2" height="18"/><rect x="69" y="0" width="1.5" height="18"/><rect x="73" y="0" width="3" height="18"/><rect x="78" y="0" width="1" height="18"/><rect x="81" y="0" width="2.5" height="18"/><rect x="86" y="0" width="2" height="18"/></svg>';

  function playModeFlipTransition(toMode, onMidpoint) {
    const runMid = () => { try { return onMidpoint?.(); } catch { return null; } };
    if (modeFlipBusy) {
      return Promise.resolve(runMid());
    }
    modeFlipBusy = true;
    const isToCoass = toMode === 'coass';
    const d = getTransitionCardData();
    const avatarHtml = d.charSrc
      ? `<img class="is-char" src="${escHtml(d.charSrc)}" alt="">`
      : '<img class="is-ico" src="assets/icons/duo/cbt-stethoscope.svg" alt="">';
    const coassPhotoSrc = d.customPhotoUrl || d.charSrc;
    const coassIsCustom = Boolean(d.customPhotoUrl);
    const coassPhotoHtml = coassPhotoSrc
      ? `<img class="cmf-dl-img ${coassIsCustom ? 'is-custom' : 'is-char'}" src="${escHtml(coassPhotoSrc)}" alt="">`
      : '<img class="is-ico" src="assets/icons/duo/cbt-stethoscope.svg" alt="">';

    const existing = document.getElementById('clinedModeFlipOverlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'clinedModeFlipOverlay';
    overlay.className = `cmf-overlay cmf-anim ${isToCoass ? 'to-coass' : 'to-preklinik'}`;
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.innerHTML = `
      <div class="cmf-camera cmf-anim">
        <div class="cmf-stage cmf-anim">
          <div class="cmf-card cmf-anim">
            <div class="cmf-core" aria-hidden="true"></div>
            <div class="cmf-face cmf-face-pre">
              <div class="cmf-band cmf-band-pre">
                <div class="cmf-band-left">
                  <span class="cmf-crest">${CMF_CREST_SVG}</span>
                  <div class="cmf-band-title">
                    <b>Kartu Mahasiswa Pre-Klinik</b>
                    <small>CLINED · Clinical Education</small>
                  </div>
                </div>
                <span class="cmf-pill">Pre-Klinik</span>
              </div>
              <div class="cmf-body">
                <div class="cmf-avatar-col">
                  <div class="cmf-avatar-frame">${avatarHtml}</div>
                  <span class="cmf-role-micro">Pre-Klinik</span>
                </div>
                <div class="cmf-fields">
                  <div class="cmf-fields-top">
                    <span class="cmf-meta-chip">${escHtml(d.levelTxt)} · ${escHtml(d.xpTxt)}</span>
                    ${CMF_CHIP_SVG}
                  </div>
                  <div>
                    <span class="cmf-lbl">Nama Mahasiswa</span>
                    <span class="cmf-name">${escHtml(d.displayName)}</span>
                  </div>
                  <div>
                    <span class="cmf-lbl">Jalur Belajar</span>
                    <span class="cmf-sub">Blok Pre-Klinik · Bank Soal &amp; UAB</span>
                  </div>
                </div>
              </div>
              <div class="cmf-foot">
                <span class="cmf-foot-left">${CMF_BARCODE_SVG}<span>${escHtml(d.serial)}</span></span>
                <span>CLINED ID</span>
              </div>
              <div class="cmf-sheen cmf-anim" aria-hidden="true"></div>
            </div>

            <div class="cmf-face cmf-face-coass cmf-dl-face">
              <div class="cmf-dl-holo" aria-hidden="true"></div>
              <div class="cmf-dl-holo-gloss" aria-hidden="true"></div>
              <div class="cmf-dl-head">
                <div class="cmf-dl-head-left">
                  <div class="cmf-dl-head-top">
                    <div class="cmf-dl-brand">
                      <b>CLINED</b>
                      <small>IDN</small>
                    </div>
                    <span class="cmf-dl-doc">DOKTER MUDA LICENSE</span>
                  </div>
                  <div class="cmf-dl-gold-rules" aria-hidden="true">
                    <span class="cmf-dl-gold-top"></span>
                    <span class="cmf-dl-gold-bot"></span>
                  </div>
                </div>
                ${CMF_BEAR_SVG}
              </div>
              <div class="cmf-dl-body">
                <div class="cmf-dl-left">
                  <div class="cmf-dl-photo is-filter-${escHtml(d.photoFilter)}">
                    ${coassPhotoHtml}
                    <span class="cmf-dl-grain" aria-hidden="true"></span>
                    <span class="cmf-dl-holo-dm" aria-hidden="true">DM</span>
                    <span class="cmf-dl-pseal" aria-hidden="true">${CMF_SEAL_SVG}</span>
                  </div>
                  <span class="cmf-dl-sig">${d.sigImg ? `<img class="cmf-dl-sig-img" src="${escHtml(d.sigImg)}" alt="">` : escHtml(d.sigText)}</span>
                </div>
                <div class="cmf-dl-info">
                  <div class="cmf-dl-reds">
                    <span><em>NPM</em><b>${escHtml(d.dlnDisplay)}</b></span>
                    <span><em>EXP</em><b>${escHtml(d.expYear)}</b></span>
                  </div>
                  <div class="cmf-dl-line"><em>LAST</em><b>${escHtml(d.nameLast)}</b></div>
                  <div class="cmf-dl-line"><em>FIRST</em><b>${escHtml(d.nameFirst)}</b></div>
                  <div class="cmf-dl-addr"><em>STASE</em><span>${escHtml(d.staseName)}<br>${escHtml(d.hospitalName)}</span></div>
                  <div class="cmf-dl-tags">
                    <span><em>JOIN</em><b>${escHtml(d.joinDate)}</b></span>
                    <span><em>GENDER</em><b>${escHtml(d.genderCode)}</b></span>
                  </div>
                </div>
                <div class="cmf-dl-right" aria-hidden="true">
                  <span class="cmf-dl-laser">${escHtml(d.microCode)}</span>
                  <div class="cmf-dl-ghost">${coassPhotoHtml}</div>
                </div>
              </div>
              <div class="cmf-foot cmf-dl-foot">
                <span class="cmf-foot-left">${CMF_BARCODE_SVG}<span>${escHtml(d.serial)}</span></span>
                <span>DOKTER MUDA</span>
              </div>
              <div class="cmf-sheen cmf-anim" aria-hidden="true"></div>
            </div>
          </div>
        </div>
        <div class="cmf-shadow cmf-anim" aria-hidden="true"></div>
      </div>
      <div class="cmf-caption cmf-anim">
        <span class="cmf-caption-dot" aria-hidden="true"></span>
        <span>${isToCoass ? 'Memasuki Mode Co-Ass · Dokter Muda' : 'Kembali ke Mode Pre-Klinik'}</span>
      </div>
      <div class="cmf-skip-hint">Ketuk layar untuk lewati</div>
    `;

    document.body.appendChild(overlay);

    return new Promise(resolve => {
      let midDone = false;
      let finished = false;
      let midPromise = null;
      const timers = [];

      const triggerMid = () => {
        if (midDone) return;
        midDone = true;
        midPromise = Promise.resolve(runMid()).catch(() => {});
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        timers.forEach(clearTimeout);
        triggerMid();
        overlay.classList.add('is-exiting');
        setTimeout(() => {
          overlay.remove();
          modeFlipBusy = false;
          Promise.resolve(midPromise).finally(resolve);
        }, 260);
      };

      overlay.addEventListener('click', finish, { once: true });

      requestAnimationFrame(() => {
        overlay.classList.add('is-visible');
        timers.push(setTimeout(() => overlay.classList.add('is-playing'), 60));
        timers.push(setTimeout(triggerMid, 540));
        timers.push(setTimeout(finish, 2320));
      });
    });
  }

  window.CLINED_MODE_TRANSITION = { play: playModeFlipTransition };

  async function openCoassMode(opts = {}) {
    if (typeof window.authCurrentUser === 'function' && !window.authCurrentUser()) {
      return;
    }
    if (!canAccessCoass()) {
      await refreshCoassAccess();
    }
    if (!canAccessCoass()) {
      syncCoassModeLockUI();
      if (coassAccess.mode === 'verified') {
        openCoassRedeemModal();
      } else {
        window.showToast?.('Mode Co-Ass saat ini dikunci khusus Admin.');
      }
      return;
    }
    const doSwitch = async () => {
      try {
        const page = document.getElementById('coassPage');
        if (page && !page.classList.contains('active')) {
          window.show?.('coassPage', { force: true });
          window.scrollTo(0, 0);
        }
        const host = document.getElementById('coassHost');
        if (host && !host.querySelector('.coass-shell')) {
          host.innerHTML = '<div class="coass-card" style="text-align:center;padding:34px 18px"><img src="assets/icons/duo/cbt-stethoscope.svg" alt="" width="40" height="40" style="margin:0 auto 8px;display:block"><div style="font-weight:900;font-size:17px">Membuka Mode Co-Ass…</div><div style="font-size:13px;color:var(--muted);margin-top:4px">Menyiapkan kalkulator jaga, kasus klinis, &amp; penyimpanan offline.</div></div>';
        }
        await load('coass');
        await window.CLINED_COASS?.open?.(opts);
      } catch (err) {
        const host = document.getElementById('coassHost');
        if (host) {
          const msg = String(err?.message || 'Koneksi terputus saat memuat Mode Co-Ass.').replace(/[<>&]/g, '');
          host.innerHTML = `<div class="coass-card" style="text-align:center;padding:30px 18px;max-width:440px;margin:20px auto">
            <img class="duo-ico duo-ico-xl" src="assets/icons/duo/warning-triangle.svg" alt="" width="44" height="44" style="margin:0 auto 10px;display:block">
            <div style="font-weight:900;font-size:17px">Gagal memuat Mode Co-Ass</div>
            <div style="font-size:12.5px;color:var(--muted);margin:6px auto 16px;max-width:340px">${msg}</div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button type="button" class="btn primary" id="coassRetryLoadBtn">Coba Lagi</button>
              <button type="button" class="btn ghost" id="coassRefreshAppBtn">Segarkan Aplikasi</button>
              <button type="button" class="btn ghost" id="coassFailHomeBtn">‹ Beranda</button>
            </div>
          </div>`;
          host.querySelector('#coassRetryLoadBtn')?.addEventListener('click', () => openCoassMode({ ...opts, silent: true }));
          host.querySelector('#coassRefreshAppBtn')?.addEventListener('click', () => hardRefreshApp());
          host.querySelector('#coassFailHomeBtn')?.addEventListener('click', () => window.show?.('home', { force: true }));
        }
      }
    };

    if (opts.silent) {
      await doSwitch();
      return;
    }
    // Pre-start loading the coass bundle in parallel while the 3D ID card flips
    load('coass').catch(() => {});
    await playModeFlipTransition('coass', doSwitch);
  }

  let idlePrewarmDone = false;
  function collectPrewarmUrls() {
    const urls = [];
    const seen = new Set();
    const add = u => {
      if (!u || typeof u !== 'string' || seen.has(u)) return;
      seen.add(u);
      urls.push(u);
    };
    const isAdmin = Boolean(window.authCurrentUser?.()?.role === 'admin');
    const prebuilt = getPrebuiltLazyMap();
    const priority = ['coass', 'igd', 'cbtTryout', 'medcalc', 'resep', 'ringkasanKedkel', 'rujukLangka', 'blokLysis'];
    if (isAdmin) priority.push('admin');
    for (const key of priority) {
      if (prebuilt[key]) {
        add(prebuilt[key]);
      } else if (Array.isArray(BUNDLES[key]?.scripts) && BUNDLES[key].scripts.length <= 4) {
        for (const s of BUNDLES[key].scripts) add(s);
      }
      for (const css of (BUNDLES[key]?.styles || [])) add(css);
    }
    return urls;
  }

  function scheduleIdlePrewarm() {
    if (idlePrewarmDone) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      if (navigator.connection?.saveData) return;
    } catch {}
    idlePrewarmDone = true;
    const run = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const urls = collectPrewarmUrls();
      if (!urls.length) return;
      const ctrl = navigator.serviceWorker?.controller;
      if (ctrl && typeof ctrl.postMessage === 'function') {
        try { ctrl.postMessage({ type: 'WARM_LAZY_BUNDLES', urls }); } catch {}
        return;
      }
      // Fallback before SW takes control: warm only the top pre-built single-file bundles quietly
      const prebuilt = getPrebuiltLazyMap();
      const top = ['coass', 'igd', 'cbtTryout'].map(k => prebuilt[k]).filter(Boolean);
      if (top.length) warmupScriptsParallel(top).catch(() => {});
    };
    setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 6000 });
      } else {
        run();
      }
    }, 3500);
  }

  function wireCoassModeButton() {
    const btn = document.getElementById('coassModeSwitchBtn');
    if (!btn || btn.dataset.coassWired === '1') return;
    btn.dataset.coassWired = '1';
    syncCoassModeLockUI();
    btn.addEventListener('click', async () => {
      if (!canAccessCoass()) {
        await refreshCoassAccess();
      }
      if (!canAccessCoass()) {
        syncCoassModeLockUI();
        if (coassAccess.mode === 'verified') {
          openCoassRedeemModal();
        } else {
          window.showToast?.('Mode Co-Ass saat ini dikunci khusus Admin.');
        }
        return;
      }
      const onCoass = document.getElementById('coassPage')?.classList.contains('active');
      if (onCoass) {
        if (window.CLINED_COASS?.setMode) window.CLINED_COASS.setMode('preklinik');
        else {
          try { localStorage.setItem('clined_mode_preference_v1', 'preklinik'); } catch {}
          btn.classList.remove('is-coass');
          const lbl = btn.querySelector('.coass-mode-pill-label');
          if (lbl) lbl.textContent = 'Co-Ass';
          window.show?.('home', { force: true });
        }
      } else {
        openCoassMode();
      }
    });
  }

  function maybeAutoOpenCoass() {
    if (typeof window.authCurrentUser === 'function' && !window.authCurrentUser()) return;
    syncCoassModeLockUI();
    if (!canAccessCoass()) return;
    try {
      const params = new URLSearchParams(location.search);
      const roomCode = params.get('coass_room') || undefined;
      const pref = window.authCurrentUser?.()?.modePreference;
      const localPref = localStorage.getItem('clined_mode_preference_v1');
      const wantsCoass = Boolean(roomCode || params.get('mode') === 'coass' || localPref === 'coass' || (pref === 'coass' && localPref !== 'preklinik'));
      if (wantsCoass && !document.getElementById('coassPage')?.classList.contains('active')) {
        openCoassMode({ roomCode, silent: true });
      }
    } catch {}
  }

  function boot() {
    injectMedCalcPlaceholders();
    injectIgdPlaceholders();
    syncMiniGamesHub();
    maybePreloadAdmin();
    wireCoassModeButton();
    maybeAutoOpenCoass();
    requestAnimationFrame(() => { SECONDARY_STYLES.forEach(loadStyle); });
    scheduleIdlePrewarm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('clined:auth-ready', () => {
    maybePreloadAdmin();
    syncMiniGamesHub();
    syncCoassModeLockUI();
    refreshCoassAccess(true);
    maybeAutoOpenCoass();
    scheduleIdlePrewarm();
  });
  window.addEventListener('clined:sync-applied', () => {
    syncMiniGamesHub();
    syncCoassModeLockUI();
  });
  window.addEventListener('clined:view-change', e => {
    if (e.detail === 'miniGamesPage') syncMiniGamesHub();
    if (e.detail === 'coassPage') {
      if (!canAccessCoass()) {
        syncCoassModeLockUI();
        if (coassAccess.mode === 'verified') openCoassRedeemModal();
        else window.showToast?.('Mode Co-Ass saat ini dikunci khusus Admin.');
        return;
      }
      if (!loaded.has('coass') && !pending.has('coass')) {
        openCoassMode();
      }
    }
    if (e.detail !== 'coassPage') {
      const btn = document.getElementById('coassModeSwitchBtn');
      if (btn) {
        btn.classList.remove('is-coass');
        btn.setAttribute('aria-pressed', 'false');
        const lbl = btn.querySelector('.coass-mode-pill-label');
        if (lbl) lbl.textContent = 'Co-Ass';
      }
    }
    window.CLINED_ONLINE_GUARD?.refreshForMode?.();
    if (e.detail === 'mejaJagaIgdPage' && !loaded.has('igd') && !pending.has('igd')) {
      window.CLINED_IGD.open(); // mis. dibuka ulang dari hash/riwayat: muat bundle lalu pasang game
    }
    if (e.detail === 'rujukLangkaPage' && !loaded.has('rujukLangka') && !pending.has('rujukLangka')) {
      window.CLINED_RUJUK_LANGKA.open();
    }
    if (e.detail === 'blokLysisPage' && !loaded.has('blokLysis') && !pending.has('blokLysis')) {
      window.CLINED_BLOK_LYSIS.open();
    }
    if (e.detail === 'cbtTryoutPage' && !loaded.has('cbtTryout') && !pending.has('cbtTryout')) {
      window.CLINED_CBT_TRYOUT.open();
    }
    if (e.detail === 'blokKedkelPage') {
      load('resep').catch(() => {});
      load('ringkasanKedkel').catch(() => {});
    }
  });

  window.CLINED_LAZY = { load, isLoaded: n => loaded.has(n), hardRefreshApp, scheduleIdlePrewarm };
})();
