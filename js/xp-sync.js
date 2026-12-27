/* CLINED — setoran XP ke server (buku besar) & pemulihan otomatis XP tertunda di localStorage. */
(() => {
  'use strict';
  const QK = 'clined_xp_queue_v1';
  const DAILY_REFS_KEY = 'clined_xp_daily_refs_v1';
  const DAILY_FLUSHED_KEY = 'clined_xp_daily_flushed_v1';
  const DAILY_BLOCKS_KEY = 'clined_xp_daily_blocks_v1';
  const XP_KEY = 'gaster_v11_xp';
  const LEGACY_XP_KEYS = ['clined_xp', 'xp', 'gaster_v10_xp', 'gaster_v9_xp', 'gaster_v8_xp', 'medical_rpg_xp'];
  const MAX_Q = 400;
  const MAX_EVENT_XP = 60;
  const MAX_SANE_XP = 10_000_000;

  const rd = () => { try { const v = JSON.parse(localStorage.getItem(QK) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const wr = v => { try { localStorage.setItem(QK, JSON.stringify(v.slice(-MAX_Q))); } catch {} };
  let busy = false, timer = null, firstQueuedAt = 0, lastRecoverAt = 0;

  const loggedIn = () => { try { return typeof authCurrentUser === 'function' && !!authCurrentUser(); } catch { return false; } };

  function todayWibKey() {
    try {
      const d = new Date(Date.now() + 7 * 3600 * 1000);
      return d.toISOString().slice(0, 10);
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function parseLocalXp(raw) {
    if (raw === null || raw === undefined || raw === '') return 0;
    let val = raw;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) return 0;
      try { val = JSON.parse(trimmed); } catch { val = Number(trimmed); }
    }
    if (val && typeof val === 'object') {
      val = val.xp ?? val.total ?? val.value ?? 0;
    }
    const n = Math.round(Number(val));
    if (!Number.isFinite(n) || n <= 0 || n > MAX_SANE_XP) return 0;
    return n;
  }

  function readDailyFlushed(day) {
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_FLUSHED_KEY) || '{}');
      if (raw && raw.day === day && raw.refs && typeof raw.refs === 'object') {
        return { day, refs: { ...raw.refs } };
      }
    } catch {}
    return { day, refs: {} };
  }

  function writeDailyFlushed(state) {
    try { localStorage.setItem(DAILY_FLUSHED_KEY, JSON.stringify(state)); } catch {}
  }

  function readDailyBlocks(day) {
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_BLOCKS_KEY) || '{}');
      if (raw && raw.day === day && raw.blocks && typeof raw.blocks === 'object') {
        return { day, blocks: { ...raw.blocks } };
      }
    } catch {}
    return { day, blocks: {} };
  }

  function rememberDailyBlock(kind, ref, block) {
    const blk = String(block || '').trim().slice(0, 60);
    if (!blk || !ref) return;
    try {
      const day = todayWibKey();
      const state = readDailyBlocks(day);
      const token = `${kind || 'quiz'}|${String(ref).slice(0, 80)}`;
      if (state.blocks[token] !== blk) {
        state.blocks[token] = blk;
        localStorage.setItem(DAILY_BLOCKS_KEY, JSON.stringify(state));
      }
    } catch {}
  }

  function recordFlushedBatch(batch) {
    if (!Array.isArray(batch) || !batch.length) return;
    const day = todayWibKey();
    const state = readDailyFlushed(day);
    let changed = false;
    for (const item of batch) {
      if (!item || !item.ref) continue;
      const amt = Math.round(Number(item.amount) || 0);
      if (amt <= 0) continue;
      const token = `${item.kind || 'quiz'}|${String(item.ref).slice(0, 80)}`;
      const prev = Math.round(Number(state.refs[token]) || 0);
      if (amt > prev) {
        state.refs[token] = amt;
        changed = true;
      }
    }
    if (changed) writeDailyFlushed(state);
  }

  function refreshXpUi() {
    try { window.renderXP?.(); } catch {}
    try { window.syncUabStats?.(); } catch {}
    try { window.renderHomeProfileCard?.(); } catch {}
  }

  function pushLocalXpToServer(xpVal) {
    const n = Math.round(Number(xpVal) || 0);
    if (n <= 0) return;
    try {
      if (typeof window.CLINED_ONLINE_SYNC?.pushXp === 'function') {
        window.CLINED_ONLINE_SYNC.pushXp(n);
      } else {
        window.CLINED_ONLINE_SYNC?.markDirty?.();
        window.CLINED_ONLINE_SYNC?.sync?.({ force: true });
      }
    } catch {}
  }

  function recoverLocalXp(opts = {}) {
    if (!opts.allowLoggedOut && !loggedIn()) {
      return { recoveredLegacyXp: 0, recoveredEvents: 0, localXp: 0, queued: rd().length };
    }
    const now = Date.now();
    if (!opts.force && now - lastRecoverAt < 1500) {
      return { recoveredLegacyXp: 0, recoveredEvents: 0, localXp: parseLocalXp(localStorage.getItem(XP_KEY)), queued: rd().length };
    }
    lastRecoverAt = now;

    // 1. Gabungkan key XP lama / belum terpanggil ke gaster_v11_xp tanpa menggandakan.
    const currentRaw = localStorage.getItem(XP_KEY);
    const currentXp = parseLocalXp(currentRaw);
    let bestXp = currentXp;
    let legacyTouched = false;

    for (const lk of LEGACY_XP_KEYS) {
      let raw = null;
      try { raw = localStorage.getItem(lk); } catch {}
      if (raw === null) continue;
      const legacyXp = parseLocalXp(raw);
      if (legacyXp > bestXp) bestXp = legacyXp;
      try { localStorage.removeItem(lk); } catch {}
      legacyTouched = true;
    }

    const recoveredLegacyXp = Math.max(0, bestXp - currentXp);
    const needsNormalize = bestXp > 0 && currentRaw !== String(bestXp);
    if (recoveredLegacyXp > 0 || needsNormalize) {
      try { localStorage.setItem(XP_KEY, String(bestXp)); } catch {}
      refreshXpUi();
      pushLocalXpToServer(bestXp);
    } else if (legacyTouched && bestXp > 0) {
      pushLocalXpToServer(bestXp);
    }

    // 2. Pulihkan event XP hari ini dari clined_xp_daily_refs_v1 yang belum tercatat masuk ke server.
    //    Endpoint /api/xp bersifat idempoten per (user_id, kind, ref, day), sehingga aman dari duplikasi.
    let recoveredEvents = 0;
    try {
      const day = todayWibKey();
      const rawDaily = JSON.parse(localStorage.getItem(DAILY_REFS_KEY) || '{}');
      if (rawDaily && rawDaily.day === day && rawDaily.refs && typeof rawDaily.refs === 'object') {
        const flushed = readDailyFlushed(day);
        const dailyBlocks = readDailyBlocks(day);
        const queue = rd();
        const queuedMax = new Map();
        for (const item of queue) {
          if (!item || !item.ref) continue;
          const tok = `${item.kind || 'quiz'}|${String(item.ref).slice(0, 80)}`;
          const prev = queuedMax.get(tok) || 0;
          const amt = Math.round(Number(item.amount) || 0);
          if (amt > prev) queuedMax.set(tok, amt);
        }

        const toAdd = [];
        for (const [token, rawAmt] of Object.entries(rawDaily.refs)) {
          const sep = token.indexOf('|');
          if (sep <= 0) continue;
          const kind = token.slice(0, sep).trim() || 'quiz';
          const ref = token.slice(sep + 1).trim().slice(0, 80);
          if (!ref || kind === 'userbank' || /^rnd:/i.test(ref)) continue;
          const amt = Math.round(Number(rawAmt));
          // Abaikan nilai sentinel legacy v1 (9999) atau angka tidak valid.
          if (!Number.isFinite(amt) || amt <= 0 || amt > MAX_EVENT_XP) continue;
          const alreadyFlushed = Math.round(Number(flushed.refs[token]) || 0);
          const alreadyQueued = queuedMax.get(token) || 0;
          if (amt > alreadyFlushed && amt > alreadyQueued) {
            const ev = { kind, ref, amount: amt };
            const blk = String(dailyBlocks.blocks[token] || '').trim().slice(0, 60);
            if (blk) ev.block = blk;
            toAdd.push(ev);
            queuedMax.set(token, amt);
          }
        }

        if (toAdd.length) {
          wr(queue.concat(toAdd));
          recoveredEvents = toAdd.length;
        }
      }
    } catch {}

    const qLen = rd().length;
    if (qLen > 0) flush();

    return { recoveredLegacyXp, recoveredEvents, localXp: bestXp, queued: qLen };
  }

  function enqueue(kind, ref, amount, block) {
    const a = Math.round(Number(amount));
    if (!ref || !(a > 0)) return;
    const item = { kind: kind || 'quiz', ref: String(ref).slice(0, 80), amount: a };
    if (block) {
      item.block = String(block).trim().slice(0, 60);
      rememberDailyBlock(item.kind, item.ref, item.block);
    }
    const q = rd(); q.push(item); wr(q);
    if (!firstQueuedAt) firstQueuedAt = Date.now();
    // Jangan biarkan timer terus ter-reset saat user menjawab soal berturut-turut:
    // flush segera jika sudah >= 8 event atau melewati batas tunggu 2.5 detik.
    if (q.length >= 8 || (Date.now() - firstQueuedAt) >= 2500) {
      clearTimeout(timer); timer = null;
      flush();
    } else if (!timer) {
      timer = setTimeout(() => { timer = null; flush(); }, 900);
    }
  }

  async function flush() {
    if (busy || !loggedIn()) return;
    const q = rd(); if (!q.length) { firstQueuedAt = 0; return; }
    busy = true;
    try {
      const batch = q.slice(0, 50);
      const clientId = window.CLINED_ONLINE_SYNC?.clientId || '';
      const r = await fetch('/api/xp', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId, events: batch }) });
      if (r.ok) {
        const d = await r.json().catch(() => ({}));
        recordFlushedBatch(batch);
        if (d?.unlocked100k?.unlocked) window.CLINED_XP_100K?.onUnlock?.(d.unlocked100k);
        const srvXp = Math.round(Number(d?.xpAllTime) || 0);
        const locXp = parseLocalXp(localStorage.getItem(XP_KEY));
        if (srvXp > locXp) {
          try {
            localStorage.setItem(XP_KEY, String(srvXp));
            refreshXpUi();
          } catch {}
        } else if (locXp > srvXp) {
          // XP di localStorage lebih tinggi dari server -> dorong segera agar masuk DB & profil.
          pushLocalXpToServer(locXp);
        }
        const rest = rd().slice(batch.length);
        wr(rest);
        if (rest.length) { busy = false; return flush(); }
        firstQueuedAt = 0;
      }
      else if (r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 429) {
        wr(rd().slice(batch.length)); // data ditolak, buang agar tidak macet
      }
    } catch {} finally { busy = false; }
  }

  function flushBeacon() {
    try {
      if (!navigator.onLine || !loggedIn()) return;
      const batch = rd().slice(0, 50);
      if (!batch.length) return;
      const clientId = window.CLINED_ONLINE_SYNC?.clientId || '';
      const payload = JSON.stringify({ clientId, events: batch });
      let sent = false;
      if (typeof navigator.sendBeacon === 'function') {
        try { sent = navigator.sendBeacon('/api/xp', new Blob([payload], { type: 'application/json' })); } catch { sent = false; }
      }
      if (!sent) {
        fetch('/api/xp', {
          method: 'POST',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: payload
        }).catch(() => {});
      }
    } catch {}
  }

  setInterval(flush, 30000);
  window.addEventListener('online', () => recoverLocalXp());
  window.addEventListener('clined:auth-ready', () => recoverLocalXp({ force: true }));
  window.addEventListener('clined:stream-open', () => recoverLocalXp());
  window.addEventListener('clined:sync-applied', () => recoverLocalXp());
  window.addEventListener('pagehide', flushBeacon);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushBeacon();
    else recoverLocalXp();
  });
  setTimeout(() => recoverLocalXp(), 2000);
  window.CLINED_XP = { enqueue, flush, recover: () => recoverLocalXp({ force: true }) };
})();
