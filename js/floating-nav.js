/* CLINED · Floating Dashboard Navigation (extracted from app.html for strict CSP script-src 'self') */
(() => {
  'use strict';

  function boot() {
    const nav = document.getElementById('floatingDashboardNav');
    if (!nav || nav.dataset.finalNavBound === '1') return;
    nav.dataset.finalNavBound = '1';

    function setActive(key) {
      nav.querySelectorAll('[data-floating-nav]').forEach(b => {
        b.classList.toggle('active', b.dataset.floatingNav === key);
      });
      const items = [...nav.querySelectorAll('[data-floating-nav]')];
      const i = items.findIndex(b => b.dataset.floatingNav === key);
      nav.style.setProperty('--floating-index', String(Math.max(0, i)));
    }

    let lastNavKey = '';
    let lastNavAt = 0;
    function route(key) {
      const now = Date.now();
      if (key === lastNavKey && now - lastNavAt < 220) return;
      lastNavKey = key;
      lastNavAt = now;

      if (key === 'chat' && window.CLINED_SOCIAL && window.CLINED_SOCIAL.openChat) {
        setActive(key);
        try { window.CLINED_SOCIAL.openChat(); } catch (e) { console.warn(e); }
        window.scrollTo(0, 0);
        return;
      }

      const target = {
        home: 'home',
        dashboard: 'clinicalDashboard',
        uab: 'uabPage',
        chat: 'hubPage',
        account: 'accountPage'
      }[key];
      if (!target || !document.getElementById(target)) return;

      if (typeof window.show === 'function') {
        window.show(target);
      } else {
        document.querySelectorAll('.view.active').forEach(v => v.classList.remove('active'));
        document.getElementById(target).classList.add('active');
      }
      setActive(key);
      if (key === 'dashboard' && typeof window.renderClinicalDashboard === 'function') {
        try { window.renderClinicalDashboard(); } catch (e) { console.warn(e); }
      }
      if (key === 'uab' && typeof window.syncUabStats === 'function') {
        try { window.syncUabStats(); } catch (e) { console.warn(e); }
      }
      if (key === 'account' && typeof window.renderAccount === 'function') {
        try { window.renderAccount(); } catch (e) { console.warn(e); }
      }
      window.scrollTo(0, 0);
    }

    nav.addEventListener('click', e => {
      const btn = e.target.closest('[data-floating-nav]');
      if (!btn || !nav.contains(btn)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      route(btn.dataset.floatingNav);
    }, true);

    nav.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const btn = e.target.closest('[data-floating-nav]');
      if (!btn || !nav.contains(btn)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      route(btn.dataset.floatingNav);
    }, true);

    // Keep the selected item synchronized whenever the SPA router changes page.
    window.addEventListener('clined:view-change', e => {
      const map = {
        home: 'home',
        clinicalDashboard: 'dashboard',
        uabPage: 'uab',
        hubPage: 'chat',
        accountPage: 'account'
      };
      if (map[e.detail]) setActive(map[e.detail]);
    });
    // Automatically hide the floating dashboard nav whenever a popup/modal feature is open
    // (works together with CSS :has() in style.css and serves as a fallback for older browsers).
    const OVERLAY_SEL = [
      '.tb-modal-layer',
      '.tb-reader-layer',
      '.char-studio-layer',
      '.aff-modal-layer',
      '.cdlg-layer',
      '.ms-pop-layer',
      '.medcalc-modal.open',
      '.card-shop-modal.open',
      '.cbt-modal-backdrop',
      '.coass-modal-backdrop',
      '.modal-backdrop:not([hidden])',
      '.account-modal:not([hidden])'
    ].join(',');
    let syncQueued = false;
    function syncOverlayVisibility() {
      syncQueued = false;
      const hasOpenOverlay = Boolean(document.querySelector(OVERLAY_SEL));
      nav.classList.toggle('modal-overlay-open', hasOpenOverlay);
    }
    function scheduleOverlaySync() {
      if (syncQueued) return;
      syncQueued = true;
      queueMicrotask(syncOverlayVisibility);
    }
    if (typeof MutationObserver === 'function' && document.body) {
      const obs = new MutationObserver(muts => {
        for (const m of muts) {
          if (m.type === 'childList') { scheduleOverlaySync(); return; }
          if (m.type === 'attributes' && m.target instanceof Element) {
            const cl = m.target.classList;
            if (cl.contains('modal-backdrop') || cl.contains('account-modal') || cl.contains('medcalc-modal') || cl.contains('card-shop-modal')) {
              scheduleOverlaySync();
              return;
            }
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    }
    syncOverlayVisibility();

    setActive('home');
  }

  /* ── Universal Horizontal Scroll Support (Mouse Wheel + Click-Drag Panning) ─ */
  function initHorizontalScrollAssist() {
    if (window.__clinedHScrollBound) return;
    window.__clinedHScrollBound = true;

    const SKIP_TARGET = 'INPUT, TEXTAREA, SELECT, OPTION, .hbs-track, .hbs-track *';
    function findHScroller(node) {
      let cur = node instanceof Element ? node : node?.parentElement;
      if (!cur || cur.closest(SKIP_TARGET)) return null;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.scrollWidth > cur.clientWidth + 2) {
          const cs = window.getComputedStyle(cur);
          if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll')) {
            return cur;
          }
        }
        cur = cur.parentElement;
      }
      return null;
    }

    // 1. Vertical mouse wheel smoothly scrolls horizontal strips left/right when hovering
    document.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const el = findHScroller(e.target);
      if (!el) return;
      // Don't hijack containers that are also vertically scrollable
      if (el.scrollHeight > el.clientHeight + 4) return;
      const maxLeft = el.scrollWidth - el.clientWidth;
      const canForward = e.deltaY > 0 && el.scrollLeft < maxLeft - 1;
      const canBack = e.deltaY < 0 && el.scrollLeft > 1;
      if (!canForward && !canBack) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }, { passive: false });

    // 2. Left-button mouse drag smoothly pans horizontal strips without breaking normal clicks
    let drag = null;
    let suppressClickUntil = 0;

    document.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      const el = findHScroller(e.target);
      if (!el) return;
      drag = { el, startX: e.clientX, startLeft: el.scrollLeft, moved: false };
    });

    window.addEventListener('mousemove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        drag.el.classList.add('clined-hscroll-dragging');
      }
      if (drag.moved) {
        drag.el.scrollLeft = drag.startLeft - dx;
      }
    });

    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) {
        drag.el.classList.remove('clined-hscroll-dragging');
        suppressClickUntil = Date.now() + 90;
      }
      drag = null;
    };
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('blur', endDrag);

    document.addEventListener('click', e => {
      if (suppressClickUntil && Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        suppressClickUntil = 0;
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { boot(); initHorizontalScrollAssist(); }, { once: true });
  } else {
    boot();
    initHorizontalScrollAssist();
  }
  window.addEventListener('load', () => { boot(); initHorizontalScrollAssist(); }, { once: true });
})();
