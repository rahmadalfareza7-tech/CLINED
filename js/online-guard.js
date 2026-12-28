/* CLINED · Online-Only Connection Guard + Offline-Safe Jaga IGD Mode
   Menampilkan banner status koneksi saat internet terputus, mengecualikan alat bedside
   Tab Jaga IGD (Mode Co-Ass) agar tetap bisa dipakai di basement/bangsal RS tanpa sinyal,
   dan otomatis menyinkronkan ulang saat koneksi kembali aktif. */
(() => {
  'use strict';

  const STYLE_ID = 'clined-online-guard-style';
  const BANNER_ID = 'clinedOnlineGuardBanner';
  const JAGA_PILL_ID = 'clinedJagaOfflinePill';
  const OFFLINE_SAFE_COASS_VIEWS = new Set([
    'home', 'mod01', 'mod02', 'mod03', 'mod04', 'mod05', 'mod06', 'mod07', 'mod08', 'mod09', 'mod11',
    'code-cards', 'lab-interp', 'dx-reader', 'status-gen', 'resep-buku',
    'ward-visite', 'iv-guide', 'skills-log', 'spot-atlas', 'ukmppd-planner', 'ecg-guide',
    'auscultation', 'exam-atlas', 'normal-values', 'drill', 'guidelines'
  ]);

  let banner = null;
  let jagaPill = null;
  let wasOffline = false;
  let checking = false;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#clinedOnlineGuardBanner{position:fixed;left:12px;right:12px;top:max(10px,env(safe-area-inset-top));z-index:2147483500;margin:0 auto;max-width:560px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:14px;background:#7f1d1d;color:#fef2f2;border:1.5px solid rgba(254,202,202,.45);box-shadow:0 10px 28px rgba(0,0,0,.32);font:700 13px/1.35 "Plus Jakarta Sans",system-ui,-apple-system,sans-serif}',
      '#clinedOnlineGuardBanner[hidden],#clinedJagaOfflinePill[hidden]{display:none!important}',
      '#clinedOnlineGuardBanner .og-text{flex:1;min-width:0}',
      '#clinedOnlineGuardBanner .og-retry{flex:none;height:32px;padding:0 12px;border-radius:999px;border:0;background:#fef2f2;color:#7f1d1d;font:800 12px/1 inherit;cursor:pointer;white-space:nowrap}',
      '#clinedOnlineGuardBanner .og-retry:disabled{opacity:.65;cursor:default}',
      '#clinedJagaOfflinePill{position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:2147483400;margin:0 auto;max-width:540px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 13px;border-radius:13px;background:#78350f;color:#fef3c7;border:1.5px solid rgba(251,191,36,.5);box-shadow:0 8px 22px rgba(0,0,0,.22);font:700 12px/1.35 "Plus Jakarta Sans",system-ui,-apple-system,sans-serif}',
      '#clinedJagaOfflinePill .og-retry{flex:none;height:28px;padding:0 10px;border-radius:999px;border:0;background:#fef3c7;color:#78350f;font:800 11px/1 inherit;cursor:pointer;white-space:nowrap}'
    ].join('');
    document.head.appendChild(style);
  }

  function ensureBanner() {
    if (banner && document.body?.contains(banner)) return banner;
    ensureStyles();
    banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'assertive');
    banner.hidden = true;
    banner.innerHTML =
      '<span class="og-text">Tidak ada koneksi internet — CLINED membutuhkan koneksi online agar soal, progres, &amp; leaderboard tetap tersinkronisasi.</span>' +
      '<button type="button" class="og-retry">Coba Sambungkan</button>';
    const retryBtn = banner.querySelector('.og-retry');
    retryBtn.addEventListener('click', () => verifyConnection(true));
    document.body.appendChild(banner);
    return banner;
  }

  function ensureJagaPill() {
    if (jagaPill && document.body?.contains(jagaPill)) return jagaPill;
    ensureStyles();
    jagaPill = document.createElement('div');
    jagaPill.id = JAGA_PILL_ID;
    jagaPill.setAttribute('role', 'status');
    jagaPill.setAttribute('aria-live', 'polite');
    jagaPill.hidden = true;
    jagaPill.innerHTML =
      '<span class="og-text">Mode Offline Jaga IGD Aktif — alat jaga tetap berjalan; data sinkron otomatis saat sinyal kembali.</span>' +
      '<button type="button" class="og-retry">Cek Sinyal</button>';
    jagaPill.querySelector('.og-retry').addEventListener('click', () => verifyConnection(true));
    document.body.appendChild(jagaPill);
    return jagaPill;
  }

  function isCoassOfflineSafe(viewOverride) {
    const inCoass = Boolean(document.getElementById('coassPage')?.classList.contains('active'));
    if (!inCoass) return false;
    const view = String(viewOverride || window.CLINED_COASS_ACTIVE_VIEW || 'home');
    return OFFLINE_SAFE_COASS_VIEWS.has(view);
  }

  function showOfflineBanner() {
    if (!document.body) return;
    wasOffline = true;
    if (isCoassOfflineSafe()) {
      if (banner) banner.hidden = true;
      const pill = ensureJagaPill();
      pill.hidden = false;
      return;
    }
    if (jagaPill) jagaPill.hidden = true;
    const el = ensureBanner();
    el.hidden = false;
  }

  function hideOfflineBanner(notifyReconnected = false) {
    if (banner) banner.hidden = true;
    if (jagaPill) jagaPill.hidden = true;
    if (notifyReconnected && wasOffline) {
      wasOffline = false;
      try { window.showToast?.('Koneksi internet kembali terhubung! Menyinkronkan data…'); } catch {}
      try { window.CLINED_ONLINE_SYNC?.sync?.({ force: true }); } catch {}
      try { window.CLINED_COASS_STORE?.syncAll?.(); } catch {}
    }
  }

  async function verifyConnection(manual = false) {
    if (checking) return false;
    checking = true;
    const btn = banner?.querySelector('.og-retry');
    if (btn && manual) {
      btn.disabled = true;
      btn.textContent = 'Memeriksa…';
    }
    try {
      const r = await fetch('/api/health', { method: 'GET', cache: 'no-store', credentials: 'same-origin' });
      if (r.ok || r.status < 500) {
        hideOfflineBanner(true);
        return true;
      }
      showOfflineBanner();
      return false;
    } catch {
      showOfflineBanner();
      return false;
    } finally {
      checking = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Coba Sambungkan';
      }
    }
  }

  function syncState() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showOfflineBanner();
    } else if (wasOffline) {
      verifyConnection(false);
    }
  }

  window.addEventListener('offline', showOfflineBanner);
  window.addEventListener('online', () => verifyConnection(false));

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncState, { once: true });
  } else {
    syncState();
  }

  window.CLINED_ONLINE_GUARD = {
    OFFLINE_SAFE_COASS_VIEWS,
    isCoassOfflineSafe,
    isOnline: () => typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    check: () => verifyConnection(true),
    refreshForMode: () => {
      const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || wasOffline;
      if (!offline) {
        if (banner) banner.hidden = true;
        if (jagaPill) jagaPill.hidden = true;
        return;
      }
      showOfflineBanner();
    }
  };
})();
