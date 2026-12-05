/* CLINED — Google AdSense (Beranda pasca-login) & Google H5 Games Rewarded Ads (Blok Lysis Try Again). */
(() => {
  'use strict';

  const CONFIG = {
    client: 'ca-pub-8813519618890548',
    // Isi dengan 10-digit Ad Unit Slot ID (Display Ads) dari dashboard AdSense setelah situs disetujui.
    // Selama masih kosong, kartu iklan di Home otomatis tersembunyi agar tidak ada kotak kosong.
    homeAdSlot: '',
    rewardTimeoutMs: 5500
  };

  const HOME_DISMISS_KEY = 'clined_home_ad_dismissed_v1';
  let adConfigReady = false;
  let homeAdMounted = false;
  let rewardBusy = false;

  function ensureAdBreakStub() {
    window.adsbygoogle = window.adsbygoogle || [];
    if (typeof window.adBreak !== 'function') {
      window.adBreak = function (o) { window.adsbygoogle.push(o); };
    }
    if (typeof window.adConfig !== 'function') {
      window.adConfig = function (o) { window.adsbygoogle.push(o); };
    }
  }

  function initAdConfig() {
    ensureAdBreakStub();
    if (adConfigReady) return;
    adConfigReady = true;
    try {
      window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    } catch {}
  }

  function isLoggedIn() {
    try { return typeof window.authCurrentUser === 'function' && !!window.authCurrentUser(); }
    catch { return false; }
  }

  function isHomeAdDismissed() {
    try { return sessionStorage.getItem(HOME_DISMISS_KEY) === '1'; } catch { return false; }
  }

  function dismissHomeAd() {
    try { sessionStorage.setItem(HOME_DISMISS_KEY, '1'); } catch {}
    const card = document.getElementById('homeAdCard');
    if (card) card.hidden = true;
  }

  function mountHomeAd() {
    if (homeAdMounted || !isLoggedIn() || isHomeAdDismissed()) return false;
    const slot = String(CONFIG.homeAdSlot || '').trim();
    const card = document.getElementById('homeAdCard');
    const host = document.getElementById('homeAdSlotHost');
    if (!card || !host || !slot) {
      if (card) card.hidden = true;
      return false;
    }

    homeAdMounted = true;
    host.innerHTML = '';
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle clined-home-ad-ins';
    ins.setAttribute('data-ad-client', CONFIG.client);
    ins.setAttribute('data-ad-slot', slot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    host.appendChild(ins);
    card.hidden = false;

    const closeBtn = card.querySelector('[data-home-ad-close]');
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = '1';
      closeBtn.addEventListener('click', dismissHomeAd);
    }

    if (typeof MutationObserver === 'function') {
      const obs = new MutationObserver(() => {
        const st = ins.getAttribute('data-ad-status');
        if (st === 'unfilled') {
          card.hidden = true;
          obs.disconnect();
        } else if (st === 'filled') {
          card.hidden = false;
          obs.disconnect();
        }
      });
      obs.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    }

    try {
      ensureAdBreakStub();
      window.adsbygoogle.push({});
    } catch {
      card.hidden = true;
      return false;
    }
    return true;
  }

  /**
   * Meminta iklan Rewarded Google H5 Games (adBreak type: 'reward').
   * Hanya mengembalikan { status: 'viewed' } jika pengguna selesai menonton iklan.
   */
  function requestRewardedAd({ name = 'blok_lysis_revive', onMute = null, onUnmute = null } = {}) {
    if (rewardBusy) return Promise.resolve({ status: 'unavailable', reason: 'busy' });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.resolve({ status: 'unavailable', reason: 'offline' });
    }

    initAdConfig();
    rewardBusy = true;

    return new Promise(resolve => {
      let settled = false;
      let rewardShown = false;
      let timer = 0;

      const finish = result => {
        if (settled) return;
        settled = true;
        rewardBusy = false;
        clearTimeout(timer);
        try { if (typeof onUnmute === 'function') onUnmute(); } catch {}
        resolve(result);
      };

      timer = setTimeout(() => {
        if (!rewardShown) finish({ status: 'unavailable', reason: 'timeout' });
      }, CONFIG.rewardTimeoutMs);

      try {
        window.adBreak({
          type: 'reward',
          name: String(name || 'blok_lysis_revive').slice(0, 48),
          beforeAd: () => {
            try { if (typeof onMute === 'function') onMute(); } catch {}
          },
          afterAd: () => {
            try { if (typeof onUnmute === 'function') onUnmute(); } catch {}
          },
          beforeReward: showAdFn => {
            if (settled) return;
            rewardShown = true;
            clearTimeout(timer);
            try { showAdFn(); }
            catch { finish({ status: 'unavailable', reason: 'show_failed' }); }
          },
          adDismissed: () => {
            finish({ status: 'dismissed' });
          },
          adViewed: () => {
            finish({ status: 'viewed' });
          },
          adBreakDone: placementInfo => {
            if (!settled) {
              const status = placementInfo?.breakStatus || 'not_ready';
              if (status === 'viewed') finish({ status: 'viewed' });
              else if (status === 'dismissed') finish({ status: 'dismissed' });
              else finish({ status: 'unavailable', reason: status });
            }
          }
        });
      } catch {
        finish({ status: 'unavailable', reason: 'error' });
      }
    });
  }

  initAdConfig();
  window.addEventListener('clined:auth-ready', () => {
    setTimeout(mountHomeAd, 400);
  });
  if (document.readyState === 'complete') {
    setTimeout(mountHomeAd, 600);
  } else {
    window.addEventListener('load', () => setTimeout(mountHomeAd, 600), { once: true });
  }

  window.CLINED_ADS = {
    client: CONFIG.client,
    get homeAdSlot() { return CONFIG.homeAdSlot; },
    setHomeAdSlot: slot => { CONFIG.homeAdSlot = String(slot || '').trim(); },
    mountHomeAd,
    dismissHomeAd,
    requestRewardedAd
  };
})();
