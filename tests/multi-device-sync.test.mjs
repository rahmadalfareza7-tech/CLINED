import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isValidSyncKey,
  mergeJsonKey,
  reconcileMateriResumeWithHistory,
  reconcileBankSessionsWithHistory,
  reconcileBookmarksWithMeta,
} from '../lib/sync-merge.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ONLINE_SYNC_CODE = fs.readFileSync(path.join(__dirname, '..', 'js', 'online-sync.js'), 'utf8');
const UPDATE_NOTICE_CODE = fs.readFileSync(path.join(__dirname, '..', 'js', 'update-notice.js'), 'utf8');

function createMockServer() {
  let clock = 1_700_000_000_000;
  const state = {}; // key -> { value?, deleted?, updatedAt, serverUpdatedMs }
  const seenOps = new Set();
  const postLog = [];
  let failMultiOpPost = false;

  function reconcileServer() {
    const nowIso = new Date(++clock).toISOString();
    const valOf = k => (state[k] && !state[k].deleted && typeof state[k].value === 'string') ? state[k].value : null;
    const touched = [];

    const mat = reconcileMateriResumeWithHistory(
      valOf('clined_materi_resume_v2'),
      valOf('clined_materi_best_v1'),
      valOf('clined_materi_last_v1')
    );
    if (mat.changed && typeof mat.value === 'string') {
      state['clined_materi_resume_v2'] = { value: mat.value, updatedAt: nowIso, serverUpdatedMs: clock };
      touched.push('clined_materi_resume_v2');
    }

    const bank = reconcileBankSessionsWithHistory(
      valOf('clined_bank_sessions_v1'),
      valOf('gaster_v8_quiz_session'),
      valOf('clined_bank_best_v1'),
      valOf('gaster_v8_history')
    );
    if (bank.bankSessionsChanged && typeof bank.bankSessionsValue === 'string') {
      state['clined_bank_sessions_v1'] = { value: bank.bankSessionsValue, updatedAt: nowIso, serverUpdatedMs: clock };
      touched.push('clined_bank_sessions_v1');
    }
    if (bank.quizSessionChanged && typeof bank.quizSessionValue === 'string') {
      state['gaster_v8_quiz_session'] = { value: bank.quizSessionValue, updatedAt: nowIso, serverUpdatedMs: clock };
      touched.push('gaster_v8_quiz_session');
    }

    const book = reconcileBookmarksWithMeta(
      valOf('gaster_v8_bookmarks'),
      valOf('clined_bookmarks_meta_v1')
    );
    if (book.changed && typeof book.value === 'string') {
      state['gaster_v8_bookmarks'] = { value: book.value, updatedAt: nowIso, serverUpdatedMs: clock };
      touched.push('gaster_v8_bookmarks');
    }

    return touched;
  }

  async function handleFetch(urlStr, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const u = new URL(urlStr, 'http://localhost');

    if (method === 'GET' && u.pathname === '/api/sync') {
      const since = u.searchParams.get('since');
      if (!since) {
        reconcileServer();
        const out = {};
        for (const [k, v] of Object.entries(state)) {
          if (!isValidSyncKey(k)) continue;
          out[k] = v.deleted ? { deleted: true, updatedAt: v.updatedAt } : { value: v.value, updatedAt: v.updatedAt };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ mode: 'full', state: out, updatedAt: new Date(++clock).toISOString() })
        };
      }
      const sinceMs = Date.parse(since) || 0;
      const changes = {};
      let maxMs = sinceMs;
      for (const [k, v] of Object.entries(state)) {
        if (!isValidSyncKey(k)) continue;
        if (v.serverUpdatedMs > sinceMs) {
          changes[k] = v.deleted ? { deleted: true, updatedAt: v.updatedAt } : { value: v.value, updatedAt: v.updatedAt };
          if (v.serverUpdatedMs > maxMs) maxMs = v.serverUpdatedMs;
        }
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ mode: 'delta', changes, updatedAt: new Date(maxMs).toISOString(), hasMore: false })
      };
    }

    if (method === 'POST' && u.pathname === '/api/sync') {
      const payload = JSON.parse(opts.body || '{}');
      const ops = payload.operations || [];
      postLog.push(ops);

      if (failMultiOpPost && ops.length > 1) {
        return {
          ok: false,
          status: 413,
          json: async () => ({ error: 'Simulated batch rejection requiring per-key fallback' })
        };
      }

      const accepted = {};
      for (const op of ops) {
        const key = String(op?.key || '');
        if (!op || !isValidSyncKey(key) || !['set', 'delete'].includes(op.type)) continue;
        if (op.type === 'set' && (typeof op.value !== 'string' || Buffer.byteLength(op.value) > 500_000)) continue;

        if (seenOps.has(op.id)) {
          if (state[key]) {
            accepted[key] = state[key].deleted
              ? { deleted: true, updatedAt: state[key].updatedAt }
              : { value: state[key].value, updatedAt: state[key].updatedAt };
          }
          continue;
        }
        seenOps.add(op.id);

        const tsMs = ++clock;
        const nowIso = new Date(Math.max(Date.parse(op.updatedAt) || 0, tsMs)).toISOString();

        if (key === 'gaster_v11_xp' && op.type === 'set') {
          const prevXp = state[key] && !state[key].deleted ? Number(state[key].value) || 0 : 0;
          const bestXp = Math.max(prevXp, Number(op.value) || 0);
          state[key] = { value: String(bestXp), updatedAt: nowIso, serverUpdatedMs: tsMs };
          accepted[key] = { value: state[key].value, updatedAt: nowIso };
          continue;
        }

        if (op.type === 'set' && state[key] && !state[key].deleted && typeof state[key].value === 'string') {
          const merged = mergeJsonKey(key, op.value, state[key].value);
          if (merged) {
            if (merged.dirty) {
              state[key] = { value: merged.value, updatedAt: nowIso, serverUpdatedMs: tsMs };
            }
            accepted[key] = { value: state[key].value, updatedAt: state[key].updatedAt };
            continue;
          }
        }

        if (op.type === 'delete') {
          state[key] = { deleted: true, updatedAt: nowIso, serverUpdatedMs: tsMs };
          accepted[key] = { deleted: true, updatedAt: nowIso };
        } else {
          state[key] = { value: op.value, updatedAt: nowIso, serverUpdatedMs: tsMs };
          accepted[key] = { value: op.value, updatedAt: nowIso };
        }
      }

      const healed = reconcileServer();
      for (const hk of healed) {
        accepted[hk] = { value: state[hk].value, updatedAt: state[hk].updatedAt };
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({ mode: 'delta', changes: accepted })
      };
    }

    throw new Error(`Unhandled mock fetch: ${method} ${urlStr}`);
  }

  return {
    state,
    postLog,
    handleFetch,
    setFailMultiOpPost(v) { failMultiOpPost = v; },
    directWrite(key, value) {
      const tsMs = ++clock;
      state[key] = { value, updatedAt: new Date(tsMs).toISOString(), serverUpdatedMs: tsMs };
    }
  };
}

function createEventTarget() {
  const listeners = new Map(); // type -> [{ fn, capture }]
  return {
    addEventListener(type, fn, opts) {
      const capture = typeof opts === 'boolean' ? opts : Boolean(opts?.capture);
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ fn, capture, once: Boolean(opts?.once) });
    },
    dispatchEvent(ev) {
      const list = (listeners.get(ev.type) || []).slice();
      const ordered = [
        ...list.filter(x => x.capture),
        ...list.filter(x => !x.capture),
      ];
      for (const item of ordered) {
        if (item.once) {
          const arr = listeners.get(ev.type) || [];
          const idx = arr.indexOf(item);
          if (idx >= 0) arr.splice(idx, 1);
        }
        item.fn.call(this, ev);
      }
      return true;
    }
  };
}

function createDeviceEnv(server, initialStorage = {}) {
  const store = new Map(Object.entries(initialStorage));
  const localStorage = {
    get length() { return store.size; },
    key(i) { return [...store.keys()][i] ?? null; },
    getItem(k) { return store.has(String(k)) ? store.get(String(k)) : null; },
    setItem(k, v) { store.set(String(k), String(v)); },
    removeItem(k) { store.delete(String(k)); },
    clear() { store.clear(); }
  };

  const winTarget = createEventTarget();
  const docTarget = createEventTarget();
  const beacons = [];
  const timers = new Set();

  const document = {
    visibilityState: 'visible',
    readyState: 'loading',
    addEventListener: docTarget.addEventListener.bind(docTarget),
    dispatchEvent: docTarget.dispatchEvent.bind(docTarget),
  };

  const navigator = {
    onLine: true,
    sendBeacon(url, blob) {
      beacons.push({ url, blob });
      return true;
    }
  };

  class CustomEventMock {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }
  class EventMock {
    constructor(type) {
      this.type = type;
    }
  }

  const windowObj = {
    localStorage,
    document,
    navigator,
    CustomEvent: CustomEventMock,
    Event: EventMock,
    TextEncoder,
    Blob,
    URL,
    crypto: globalThis.crypto,
    console,
    fetch: (url, opts) => server.handleFetch(url, opts),
    addEventListener: winTarget.addEventListener.bind(winTarget),
    dispatchEvent: winTarget.dispatchEvent.bind(winTarget),
    setTimeout: (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, Math.min(Number(ms) || 0, 50));
      timers.add(id);
      return id;
    },
    clearTimeout: id => { timers.delete(id); clearTimeout(id); },
    setInterval: () => 0,
    clearInterval: () => {},
  };
  windowObj.window = windowObj;
  windowObj.globalThis = windowObj;

  vm.runInNewContext(ONLINE_SYNC_CODE, windowObj, { filename: 'online-sync.js' });

  return {
    window: windowObj,
    document,
    localStorage,
    store,
    beacons,
    syncApi: windowObj.CLINED_ONLINE_SYNC,
    cleanup() {
      for (const id of timers) clearTimeout(id);
      timers.clear();
    }
  };
}

test('End-to-end two-device (iPad <-> Server <-> PC) sync achieves 100% state parity across all features', async () => {
  const server = createMockServer();
  const sharedSeq = [
    { id: 'q1', order: [0, 1, 2, 3] },
    { id: 'q2', order: [1, 0, 2, 3] },
    { id: 'q3', order: [2, 1, 0, 3] },
    { id: 'q4', order: [3, 2, 1, 0] },
    { id: 'q5', order: [0, 2, 1, 3] },
  ];

  // iPad starts with existing legacy cursor, stale completed materi resume, partial m2 answers (clock ahead),
  // flags, bank session, bookmarks, Day 2 streak, XP 1250, plus huge derived ability map cache & auth session.
  const ipad = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-same-account',
    clined_sync_cursor_v3: '2026-11-24T00:00:00.000Z',
    clined_auth_session_v1: 'secret-session-cookie-mirror',
    gaster_v22_question_ability_map: JSON.stringify({ huge: 'x'.repeat(20_000) }),
    clined_materi_resume_v2: JSON.stringify({
      'KEDKEL|m1': { pos: 3, ans: [0, 1, 2, null], seq: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], updated: 2000 },
      'KEDKEL|m2': { sessionId: 'm2-run-1', startedAt: 1000, pos: 1, ans: [1, null, null, null, 3], seq: sharedSeq, updated: 99_000 },
    }),
    clined_materi_flags_v1: JSON.stringify({
      'KEDKEL|m1|q1': { block: 'KEDKEL', pk: 'm1', rid: 'q1', at: 5000 },
      'KEDKEL|m1|q2': { deleted: true, at: 6000 },
    }),
    clined_bank_sessions_v1: JSON.stringify({
      'ginjal-2023': { sessionId: 'bs-ginjal', bankId: 'ginjal-2023', pos: 4, doneCount: 5, total: 20, items: [{ id: 'g1', a: 0 }], savedAt: '2026-11-24T10:00:00Z' }
    }),
    'clined_timer_sessions_Tue Nov 24 2026': '3',
    gaster_v8_bookmarks: JSON.stringify(['q-book-1', 'q-book-2']),
    clined_bookmarks_meta_v1: JSON.stringify({
      'q-book-1': { at: 1000 },
      'q-book-2': { at: 1000 },
    }),
    gaster_daily_streak_v1: JSON.stringify({ counts: { '2026-11-24': 5 }, streak: 1 }),
    gaster_v11_xp: '1250',
  });

  // PC has existing cursor, finished KEDKEL|m1 (at: 3500 > 2000), answered 4 questions on KEDKEL|m2 (clock behind: updated 5000),
  // unbookmarked q-book-2 and bookmarked q-book-3, active custom quiz session, bankBest, Day 1 streak, XP 1800.
  const pc = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-same-account',
    clined_sync_cursor_v3: '2026-11-24T00:00:00.000Z',
    gaster_v22_question_ability_map: JSON.stringify({ huge: 'y'.repeat(20_000) }),
    clined_materi_best_v1: JSON.stringify({
      'KEDKEL|m1': { pct: 95, score: 19, total: 20, at: 3500 },
    }),
    clined_materi_last_v1: JSON.stringify({
      'KEDKEL|m1': { pct: 95, score: 19, total: 20, at: 3500, seq: [{ id: 'a' }] },
    }),
    clined_materi_resume_v2: JSON.stringify({
      'KEDKEL|m2': { sessionId: 'm2-run-1', startedAt: 1000, pos: 4, ans: [1, 2, 0, 1, null], seq: sharedSeq, updated: 5000 },
    }),
    clined_materi_flags_v1: JSON.stringify({
      'KEDKEL|m1|q2': { block: 'KEDKEL', pk: 'm1', rid: 'q2', at: 2000 },
      'KEDKEL|m1|q3': { block: 'KEDKEL', pk: 'm1', rid: 'q3', at: 7000 },
    }),
    clined_bank_best_v1: JSON.stringify({
      'kedkel-2022': { bestPct: 94, bestScore: 47, bestTotal: 50, lastPct: 94, attempts: 2, lastAt: '2026-11-24T11:00:00Z' }
    }),
    gaster_v8_quiz_session: JSON.stringify({
      sessionId: 'custom-qs-1',
      isCustom: true,
      selectedBank: 'kedkel-2022',
      pos: 3,
      score: 3,
      quiz: [{ id: 'c1', selectedAnswer: 0 }, { id: 'c2', selectedAnswer: 1 }, { id: 'c3', selectedAnswer: 2 }, { id: 'c4', selectedAnswer: null }],
      savedAt: '2026-11-24T11:05:00Z'
    }),
    'clined_timer_sessions_Tue Nov 24 2026': '5',
    gaster_v8_bookmarks: JSON.stringify(['q-book-3']),
    clined_bookmarks_meta_v1: JSON.stringify({
      'q-book-2': { deleted: true, at: 4000 },
      'q-book-3': { at: 4500 },
    }),
    gaster_daily_streak_v1: JSON.stringify({ counts: { '2026-11-23': 6 }, streak: 1 }),
    gaster_v11_xp: '1800',
  });

  try {
    // Sync roundtrip across both devices
    await ipad.syncApi.sync({ force: true });
    await pc.syncApi.sync({ force: true });
    await ipad.syncApi.sync({ force: true });
    await pc.syncApi.sync({ force: true });

    // Excluded keys never uploaded to server
    assert.equal('gaster_v22_question_ability_map' in server.state, false);
    assert.equal('clined_auth_session_v1' in server.state, false);

    // Client safe(key) matches server isValidSyncKey
    assert.equal(ipad.syncApi.isSafeKey('clined_bank_sessions_v1'), true);
    assert.equal(ipad.syncApi.isSafeKey('gaster_v8_quiz_session'), true);
    assert.equal(ipad.syncApi.isSafeKey('clined_timer_sessions_Tue Nov 24 2026'), true);
    assert.equal(ipad.syncApi.isSafeKey('gaster_v22_question_ability_map'), false);
    assert.equal(ipad.syncApi.isSafeKey('clined_auth_session_v1'), false);

    // Verify every synced key on Server is 100% identical between iPad and PC
    const syncedKeys = Object.keys(server.state);
    assert.ok(syncedKeys.includes('clined_bank_sessions_v1'));
    assert.ok(syncedKeys.includes('gaster_v8_quiz_session'));
    assert.ok(syncedKeys.includes('clined_timer_sessions_Tue Nov 24 2026'));

    for (const key of syncedKeys) {
      const iVal = ipad.localStorage.getItem(key);
      const pVal = pc.localStorage.getItem(key);
      assert.notEqual(iVal, null, `iPad missing key ${key}`);
      assert.notEqual(pVal, null, `PC missing key ${key}`);
      let iParsed, pParsed, isJson = false;
      try {
        iParsed = JSON.parse(iVal);
        pParsed = JSON.parse(pVal);
        isJson = true;
      } catch {}
      if (isJson) assert.deepEqual(iParsed, pParsed, `Mismatch on JSON key ${key}`);
      else assert.equal(iVal, pVal, `Mismatch on scalar key ${key}`);
    }

    // Specific domain assertions
    const matResume = JSON.parse(ipad.localStorage.getItem('clined_materi_resume_v2'));
    assert.equal(matResume['KEDKEL|m1'].deleted, true, 'Finished materi m1 must be tombstoned on iPad');
    assert.equal(matResume['KEDKEL|m2'].pos, 4, 'Same session m2 must keep furthest pos despite clock skew');
    assert.deepEqual(matResume['KEDKEL|m2'].ans, [1, 2, 0, 1, 3], 'Same session m2 must merge all answered questions');

    const flags = JSON.parse(ipad.localStorage.getItem('clined_materi_flags_v1'));
    assert.equal(flags['KEDKEL|m1|q1'].rid, 'q1');
    assert.equal(flags['KEDKEL|m1|q2'].deleted, true);
    assert.equal(flags['KEDKEL|m1|q3'].rid, 'q3');

    const bookmarks = JSON.parse(ipad.localStorage.getItem('gaster_v8_bookmarks')).sort();
    assert.deepEqual(bookmarks, ['q-book-1', 'q-book-3']);

    const streak = JSON.parse(ipad.localStorage.getItem('gaster_daily_streak_v1'));
    assert.deepEqual(streak, { counts: { '2026-11-23': 6, '2026-11-24': 5 }, streak: 2 });

    assert.equal(ipad.localStorage.getItem('gaster_v11_xp'), '1800');
    assert.equal(ipad.localStorage.getItem('clined_timer_sessions_Tue Nov 24 2026'), '5');
  } finally {
    ipad.cleanup();
    pc.cleanup();
  }
});

test('online-sync never silently skips batches: falls back per-key on batch failure and isolates >500KB entries', async () => {
  const server = createMockServer();
  server.setFailMultiOpPost(true);

  const dev = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-fallback',
  });

  try {
    await dev.syncApi.sync({ force: true });

    // Enqueue 3 valid keys + 1 oversized (>500KB) entry directly in queue
    dev.localStorage.setItem('gaster_v11_xp', '2400');
    dev.localStorage.setItem('clined_materi_best_v1', JSON.stringify({ 'KEDKEL|m1': { pct: 88, score: 22, total: 25, at: 5000 } }));
    dev.localStorage.setItem('clined_bank_sessions_v1', JSON.stringify({ 'endo-2023': { pos: 7, doneCount: 8, total: 40, savedAt: '2026-11-24T12:00:00Z' } }));

    // Verify synchronous queue persistence for critical progress keys (0ms, before timer)
    const persistedQueue = JSON.parse(dev.localStorage.getItem('clined_online_sync_queue_v3') || '[]');
    assert.equal(persistedQueue.length, 3);

    // Inject an un-syncable >500KB op into queue to ensure it doesn't block valid neighbor keys
    dev.localStorage.setItem('clined_notes_v1', JSON.stringify({ giant: 'z'.repeat(520_000) }));

    await dev.syncApi.sync({ force: true });

    assert.equal(server.state['gaster_v11_xp']?.value, '2400');
    assert.equal(JSON.parse(server.state['clined_materi_best_v1'].value)['KEDKEL|m1'].pct, 88);
    assert.equal(JSON.parse(server.state['clined_bank_sessions_v1'].value)['endo-2023'].doneCount, 8);
    assert.equal('clined_notes_v1' in server.state, false);

    const remainingQueue = JSON.parse(dev.localStorage.getItem('clined_online_sync_queue_v3') || '[]');
    assert.equal(remainingQueue.length, 0);
  } finally {
    dev.cleanup();
  }
});

test('flushBeacon runs pre-flush hooks first and prioritizes critical progress keys within beacon byte budget', async () => {
  const server = createMockServer();
  const dev = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-beacon',
  });

  try {
    await dev.syncApi.sync({ force: true });

    // Queue a bulky 50KB low-priority key first
    dev.localStorage.setItem('clined_upi_custom_cards_v1', JSON.stringify([{ id: 'c1', back: 'x'.repeat(50_000) }]));
    dev.localStorage.setItem('gaster_v11_xp', '999');

    // Register pre-flush hook simulating latihan-materi.js saving active run right as iPad hides
    let preFlushCalled = false;
    dev.window.addEventListener('clined:before-sync-flush', () => {
      preFlushCalled = true;
      dev.localStorage.setItem('clined_materi_resume_v2', JSON.stringify({
        'KEDKEL|m9': { sessionId: 's9', startedAt: 1000, pos: 6, ans: [0, 1, 2, 0, 1, 2, null], seq: [{ id: '1' }], updated: 2000 }
      }));
    });

    dev.document.visibilityState = 'hidden';
    dev.document.dispatchEvent(new dev.window.Event('visibilitychange'));

    assert.equal(preFlushCalled, true);
    assert.equal(dev.beacons.length, 1);
    const beaconText = await dev.beacons[0].blob.text();
    const parsed = JSON.parse(beaconText);
    const sentKeys = parsed.operations.map(op => op.key);

    // Critical progress keys MUST be packed first even when bulky low-priority op is 50KB!
    assert.ok(sentKeys.includes('clined_materi_resume_v2'));
    assert.ok(sentKeys.includes('gaster_v11_xp'));
  } finally {
    dev.cleanup();
  }
});

test('SSE stream reconnect (clined:stream-open) immediately pulls updates missed during iPad sleep', async () => {
  const server = createMockServer();
  const ipad = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-sse',
  });

  try {
    await ipad.syncApi.sync({ force: true });

    // Simulate PC updating XP & Materi Best on server while iPad was asleep
    server.directWrite('gaster_v11_xp', '4200');
    server.directWrite('clined_materi_best_v1', JSON.stringify({ 'KEDKEL|m5': { pct: 100, score: 15, total: 15, at: 8000 } }));

    // SSE reconnects and dispatches clined:stream-open
    ipad.window.dispatchEvent(new ipad.window.Event('clined:stream-open'));
    await new Promise(r => setTimeout(r, 80));

    assert.equal(ipad.localStorage.getItem('gaster_v11_xp'), '4200');
    assert.equal(JSON.parse(ipad.localStorage.getItem('clined_materi_best_v1'))['KEDKEL|m5'].pct, 100);
  } finally {
    ipad.cleanup();
  }
});

test('update-notice.js defers reload during active quiz/ml-running and auto-reloads on idle Materi list or Home', async () => {
  const swTarget = createEventTarget();
  swTarget.controller = { postMessage() {} };
  swTarget.register = async () => ({
    waiting: null,
    installing: null,
    addEventListener() {},
    update: async () => {}
  });
  swTarget.getRegistration = swTarget.register;

  let activeId = 'materiLatihanPage';
  let mlRunning = true;
  let reloaded = 0;
  let flushedBeforeReload = 0;
  const sessionStore = new Map();
  const winTarget = createEventTarget();
  const docTarget = createEventTarget();
  const bodyChildren = [];

  const mockMateriEl = {
    id: 'materiLatihanPage',
    classList: { contains: cls => (cls === 'ml-running' ? mlRunning : cls === 'active' ? activeId === 'materiLatihanPage' : false) }
  };

  const document = {
    visibilityState: 'visible',
    readyState: 'complete',
    body: { appendChild(el) { bodyChildren.push(el); } },
    createElement() {
      const elTarget = createEventTarget();
      return {
        className: '',
        innerHTML: '',
        setAttribute() {},
        classList: { add() {}, remove() {} },
        remove() {},
        querySelector: () => null,
        addEventListener: elTarget.addEventListener.bind(elTarget)
      };
    },
    getElementById: id => (id === 'materiLatihanPage' ? mockMateriEl : null),
    querySelector: sel => {
      if (sel === '.view.active') return { id: activeId };
      return null;
    },
    querySelectorAll: () => [],
    addEventListener: docTarget.addEventListener.bind(docTarget),
  };

  const ctx = {
    navigator: { serviceWorker: swTarget },
    document,
    sessionStorage: {
      getItem: k => sessionStore.get(k) ?? null,
      setItem: (k, v) => sessionStore.set(k, String(v))
    },
    location: { reload() { reloaded++; } },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
    Event: class { constructor(type) { this.type = type; } },
    requestAnimationFrame: fn => fn(),
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(Number(ms) || 0, 20)),
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    addEventListener: winTarget.addEventListener.bind(winTarget),
    dispatchEvent: winTarget.dispatchEvent.bind(winTarget),
  };
  ctx.window = ctx;

  ctx.addEventListener('clined:before-sync-flush', () => { flushedBeforeReload++; });

  vm.runInNewContext(UPDATE_NOTICE_CODE, ctx, { filename: 'update-notice.js' });

  // Broadcast newer SW version while user is actively answering Latihan Materi (.ml-running = true)
  swTarget.dispatchEvent({ type: 'message', data: { type: 'SW_ACTIVATED', version: 'v999-next-release' } });
  await new Promise(r => setTimeout(r, 50));
  assert.equal(reloaded, 0, 'Must NOT interrupt active Latihan Materi run');
  assert.equal(bodyChildren.length, 1, 'Should render gentle busy update banner');

  // User exits run back to idle Materi list (.ml-running = false) -> safe to auto-reload!
  mlRunning = false;
  ctx.dispatchEvent(new ctx.CustomEvent('clined:view-change', { detail: 'materiLatihanPage' }));
  await new Promise(r => setTimeout(r, 50));
  assert.equal(flushedBeforeReload, 1, 'Must flush pending sync state before reload');
  assert.equal(reloaded, 1, 'Must auto-reload once user returns to idle Materi list');
});

test('latihan-materi.js triggers sync on openList() and flushes pendingPostPick + save(R) before online-sync flushBeacon on pagehide', async () => {
  const LATIHAN_MATERI_CODE = fs.readFileSync(path.join(__dirname, '..', 'js', 'latihan-materi.js'), 'utf8');
  const server = createMockServer();
  server.directWrite('clined_materi_best_v1', JSON.stringify({
    'KEDKEL|pack-1': { pct: 100, score: 2, total: 2, at: 50_000 }
  }));

  const store = new Map([
    ['clined_active_user_id_v3', 'user-lm'],
    ['clined_materi_resume_v2', JSON.stringify({
      'KEDKEL|pack-1': { pos: 0, ans: [0, null], seq: [{ id: 'q1' }, { id: 'q2' }], updated: 10_000 }
    })],
  ]);

  const localStorage = {
    get length() { return store.size; },
    key(i) { return [...store.keys()][i] ?? null; },
    getItem(k) { return store.has(String(k)) ? store.get(String(k)) : null; },
    setItem(k, v) { store.set(String(k), String(v)); },
    removeItem(k) { store.delete(String(k)); },
  };

  const winTarget = createEventTarget();
  const docTarget = createEventTarget();
  const beacons = [];
  const timers = new Set();

  const makeEl = (id = '') => ({
    id,
    textContent: '',
    innerHTML: '',
    hidden: false,
    dataset: {},
    style: {},
    scrollLeft: 0,
    clientWidth: 100,
    offsetLeft: 0,
    classList: {
      _s: new Set(['active']),
      toggle(c, on) { if (on === undefined) { if (this._s.has(c)) this._s.delete(c); else this._s.add(c); } else if (on) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); },
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    setAttribute() {},
  });

  const els = {
    materiLatihanBody: makeEl('materiLatihanBody'),
    materiLatihanPage: makeEl('materiLatihanPage'),
    materiLatihanEyebrow: makeEl('materiLatihanEyebrow'),
    materiLatihanTitle: makeEl('materiLatihanTitle'),
    backFromMateriLatihan: makeEl('backFromMateriLatihan'),
    home: makeEl('home'),
  };

  const document = {
    visibilityState: 'visible',
    readyState: 'loading',
    activeElement: null,
    body: makeEl('body'),
    getElementById: id => els[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: docTarget.addEventListener.bind(docTarget),
    dispatchEvent: docTarget.dispatchEvent.bind(docTarget),
  };

  const packsPayload = {
    packages: [
      {
        id: 'pack-1',
        block: 'KEDKEL',
        materiNo: 1,
        title: 'Materi 1',
        questions: [
          { id: 'q1', soal: 'Soal 1?', opsi: ['A', 'B'], jawabanBenar: 0 },
          { id: 'q2', soal: 'Soal 2?', opsi: ['A', 'B'], jawabanBenar: 1 },
        ]
      },
      {
        id: 'pack-2',
        block: 'KEDKEL',
        materiNo: 2,
        title: 'Materi 2',
        questions: [
          { id: 'q21', soal: 'Soal 21?', opsi: ['A', 'B'], jawabanBenar: 1 },
          { id: 'q22', soal: 'Soal 22?', opsi: ['A', 'B'], jawabanBenar: 0 },
        ]
      }
    ]
  };

  const navigator = {
    onLine: true,
    vibrate() {},
    sendBeacon(url, blob) { beacons.push({ url, blob }); return true; },
  };

  let syncForceCount = 0;
  const ctx = {
    localStorage,
    document,
    navigator,
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
    Event: class { constructor(type) { this.type = type; } },
    TextEncoder,
    Blob,
    URL,
    crypto: globalThis.crypto,
    console,
    scrollTo() {},
    show() {},
    fetch: async (url, opts) => {
      if (String(url).startsWith('/api/content/packages')) {
        return { ok: true, status: 200, json: async () => packsPayload };
      }
      return server.handleFetch(url, opts);
    },
    addEventListener: winTarget.addEventListener.bind(winTarget),
    dispatchEvent: winTarget.dispatchEvent.bind(winTarget),
    // Keep 32ms postPickTimer slow enough that pagehide fires BEFORE the timer!
    setTimeout: (fn, ms) => {
      const delay = Number(ms) === 32 ? 500 : Math.min(Number(ms) || 0, 30);
      const id = setTimeout(() => { timers.delete(id); fn(); }, delay);
      timers.add(id);
      return id;
    },
    clearTimeout: id => { timers.delete(id); clearTimeout(id); },
    setInterval: () => 0,
    clearInterval: () => {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  // Load online-sync.js FIRST (just like app.html) and latihan-materi.js SECOND!
  vm.runInNewContext(ONLINE_SYNC_CODE, ctx, { filename: 'online-sync.js' });
  const origSync = ctx.CLINED_ONLINE_SYNC.sync;
  ctx.CLINED_ONLINE_SYNC.sync = opts => {
    if (opts?.force) syncForceCount++;
    return origSync(opts);
  };
  vm.runInNewContext(LATIHAN_MATERI_CODE, ctx, { filename: 'latihan-materi.js' });

  try {
    // 1. openList() calls CLINED_ONLINE_SYNC.sync({ force: true }), pulls pack-1 best, tombstones stale pack-1 resume, and starts Materi 2
    await ctx.CLINED_LATIHAN_MATERI.open('KEDKEL', 'KEDKEL', 'blokKedkelPage', 2);
    assert.ok(syncForceCount >= 1, 'openList() must trigger CLINED_ONLINE_SYNC.sync({ force: true })');

    const resumeAfterOpen = JSON.parse(localStorage.getItem('clined_materi_resume_v2'));
    assert.equal(resumeAfterOpen['KEDKEL|pack-1'].deleted, true, 'Stale pack-1 resume must be tombstoned on openList()');

    // 2. Pick answer 'B' via keyboard shortcut while 32ms postPickTimer has NOT fired yet, then immediately fire pagehide!
    document.dispatchEvent({
      type: 'keydown',
      key: 'b',
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      target: { id: '', tagName: 'DIV' },
      preventDefault() {},
    });

    ctx.dispatchEvent(new ctx.Event('pagehide'));

    assert.equal(beacons.length, 1, 'flushBeacon must send beacon on pagehide');
    const beaconBody = JSON.parse(await beacons[0].blob.text());
    const resumeOp = beaconBody.operations.find(op => op.key === 'clined_materi_resume_v2');
    assert.ok(resumeOp, 'pagehide beacon must include freshly flushed clined_materi_resume_v2 saved BEFORE flushBeacon');
    const sentResume = JSON.parse(resumeOp.value);
    const ansCount = sentResume['KEDKEL|pack-2'].ans.filter(a => a !== null).length;
    assert.equal(ansCount, 1, 'Picked answer must be saved in clined_materi_resume_v2 before beacon fires');
  } finally {
    for (const id of timers) clearTimeout(id);
  }
});

test('Safari/WebKit sync fix: online-sync patches Storage.prototype.setItem, ignores sessionStorage, and lib/sync.mjs uses 2s overlap + non-aborting pool XP query', async () => {
  // 1. Verify Storage.prototype interception in a Safari/WebKit-like Storage where direct assignment on localStorage is not used
  class FakeStorage {
    constructor() { this._m = new Map(); }
    get length() { return this._m.size; }
    key(i) { return [...this._m.keys()][i] ?? null; }
    getItem(k) { return this._m.has(String(k)) ? this._m.get(String(k)) : null; }
    setItem(k, v) { this._m.set(String(k), String(v)); }
    removeItem(k) { this._m.delete(String(k)); }
  }
  const ls = new FakeStorage();
  const ss = new FakeStorage();
  ls.setItem('clined_active_user_id_v3', 'user-safari-1');
  const timers = new Set();
  const ctx = {
    Storage: FakeStorage,
    localStorage: ls,
    sessionStorage: ss,
    navigator: { onLine: false },
    document: { readyState: 'loading', visibilityState: 'visible', addEventListener() {} },
    window: null,
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Event: class Event { constructor(t) { this.type = t; } },
    setTimeout(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.min(ms, 5)); timers.add(id); return id; },
    clearTimeout(id) { timers.delete(id); clearTimeout(id); },
    setInterval() { return 0; },
    clearInterval() {},
    addEventListener() {},
    dispatchEvent() {},
    fetch: async () => ({ ok: true, status: 200, async json() { return { mode: 'delta', changes: {} }; } }),
    TextEncoder,
    Blob,
    console,
  };
  ctx.window = ctx;
  try {
    vm.runInNewContext(ONLINE_SYNC_CODE, ctx);
    // Calling prototype-inherited localStorage.setItem must queue clined_materi_best_v1
    ls.setItem('clined_materi_best_v1', JSON.stringify({ 'MULSIS|p1': { pct: 90, score: 9, total: 10, at: 1700000000000 } }));
    // Calling sessionStorage.setItem must NOT queue into localStorage sync queue
    ss.setItem('clined_materi_last_v1', JSON.stringify({ 'MULSIS|p1': { pct: 10, at: 1700000000000 } }));

    const q = JSON.parse(ls.getItem('clined_online_sync_queue_v3') || '[]');
    assert.equal(q.some(op => op.key === 'clined_materi_best_v1'), true, 'Storage.prototype.setItem hook must enqueue localStorage Latihan Materi updates');
    assert.equal(q.some(op => op.key === 'clined_materi_last_v1'), false, 'Storage.prototype.setItem hook must ignore sessionStorage writes');
  } finally {
    for (const id of timers) clearTimeout(id);
  }

  // 2. Verify lib/sync.mjs never calls getAuthoritativeServerXp(client, ...) inside a transaction and uses 2-second delta overlap
  const syncMjs = fs.readFileSync(new URL('../lib/sync.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(syncMjs, /getAuthoritativeServerXp\(\s*client\b/);
  assert.match(syncMjs, /interval '2 seconds'/);

  // 3. Verify pool self-deadlock fix: neither bumpSyncedXp nor POST /api/sync queries getPool() while holding a checked-out client
  const txBlocks = [...syncMjs.matchAll(/\.connect\(\)[\s\S]*?finally\s*\{\s*client\.release\(\);\s*\}/g)].map(m => m[0]);
  assert.ok(txBlocks.length >= 2, 'Expected transaction blocks in lib/sync.mjs');
  for (const blk of txBlocks) {
    assert.doesNotMatch(blk, /getAuthoritativeServerXp\(/, 'getAuthoritativeServerXp must run BEFORE pool.connect() to avoid pool self-deadlock');
    assert.doesNotMatch(blk, /upsertBlokLysisFromState\(/, 'Post-commit leaderboard mirror must run AFTER client.release()');
    assert.doesNotMatch(blk, /maybeUnlock100kBadge\(/, 'Post-commit badge check must run AFTER client.release()');
  }
});

test('VPS stability: online-sync backs off exponentially on server 5xx/429 instead of hammering every 280ms', async () => {
  const scheduledDelays = [];
  const lsMap = new Map([['clined_active_user_id_v3', 'user-backoff-1']]);
  const ls = {
    get length() { return lsMap.size; },
    key(i) { return [...lsMap.keys()][i] ?? null; },
    getItem(k) { return lsMap.has(String(k)) ? lsMap.get(String(k)) : null; },
    setItem(k, v) { lsMap.set(String(k), String(v)); },
    removeItem(k) { lsMap.delete(String(k)); },
  };
  const ctx = {
    localStorage: ls,
    navigator: { onLine: true },
    document: { readyState: 'loading', visibilityState: 'visible', addEventListener() {} },
    window: null,
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Event: class Event { constructor(t) { this.type = t; } },
    setTimeout(fn, ms) { scheduledDelays.push(ms); return scheduledDelays.length; },
    clearTimeout() {},
    setInterval() { return 0; },
    clearInterval() {},
    addEventListener() {},
    dispatchEvent() {},
    fetch: async () => ({
      ok: false,
      status: 503,
      headers: { get: () => null },
      async json() { return { error: 'busy' }; }
    }),
    TextEncoder,
    Blob,
    console,
  };
  ctx.window = ctx;
  vm.runInNewContext(ONLINE_SYNC_CODE, ctx);
  await ctx.window.CLINED_ONLINE_SYNC.sync({ force: true, full: true });
  assert.ok(scheduledDelays.length >= 1, 'Failed sync should schedule a retry');
  const firstDelay = scheduledDelays[scheduledDelays.length - 1];
  assert.ok(firstDelay >= 2000, `Expected exponential backoff >= 2000ms on 503 failure, got ${firstDelay}ms`);
});

test('Multi-device Latihan Materi convergence: unqueued local progress on Phone (#5-#9) & Laptop (#10 + stuck 15/15) merge bidirectionally without losing either side', async () => {
  const server = createMockServer();
  const seq15 = Array.from({ length: 15 }, (_, idx) => ({ id: `q${idx + 1}`, order: [0, 1, 2, 3, 4] }));
  const ans15 = Array.from({ length: 15 }, () => 0);

  // Device A (Phone): already finished packs #5..#9 locally (NOT in queue, simulating pre-v343 Safari or outage)
  const phone = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-converge-1',
    clined_materi_best_v1: JSON.stringify({
      'MULSIS|p5': { pct: 100, score: 15, total: 15, at: 1700000100000 },
      'MULSIS|p6': { pct: 100, score: 15, total: 15, at: 1700000200000 },
      'MULSIS|p7': { pct: 100, score: 15, total: 15, at: 1700000300000 },
      'MULSIS|p8': { pct: 100, score: 15, total: 15, at: 1700000400000 },
      'MULSIS|p9': { pct: 100, score: 15, total: 15, at: 1700000500000 },
    }),
  });

  // Device B (Laptop): has #5 stuck at 15/15 with clock 2 minutes AHEAD of Phone, plus finished #10 locally
  const laptop = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-converge-1',
    clined_materi_resume_v2: JSON.stringify({
      'MULSIS|p5': { sessionId: 'lap-sid', startedAt: 1700000220000, pos: 14, ans: ans15, seq: seq15, updated: 1700000250000 }
    }),
    clined_materi_best_v1: JSON.stringify({
      'MULSIS|p10': { pct: 100, score: 15, total: 15, at: 1700000600000 },
    }),
  });

  try {
    // One-time upgrade full reconcile runs automatically on first sync on both devices
    await phone.syncApi.sync({ force: true });
    await laptop.syncApi.sync({ force: true });
    // Phone pulls Laptop's #10 (via full or delta sync)
    await phone.syncApi.sync({ force: true, full: true, bypassFullThrottle: true });

    const phoneBest = JSON.parse(phone.localStorage.getItem('clined_materi_best_v1') || '{}');
    const laptopBest = JSON.parse(laptop.localStorage.getItem('clined_materi_best_v1') || '{}');
    const laptopResume = JSON.parse(laptop.localStorage.getItem('clined_materi_resume_v2') || '{}');

    for (const k of ['MULSIS|p5', 'MULSIS|p6', 'MULSIS|p7', 'MULSIS|p8', 'MULSIS|p9', 'MULSIS|p10']) {
      assert.equal(phoneBest[k]?.pct, 100, `Phone must have ${k} = 100%`);
      assert.equal(laptopBest[k]?.pct, 100, `Laptop must have ${k} = 100%`);
    }
    assert.equal(laptopResume['MULSIS|p5']?.deleted, true, 'Stale 15/15 resume with clock skew must be healed to deleted once p5 is finished');

    // Verify commit-boundary timestamp stamp exists in lib/sync.mjs & iOS/iPadOS SW SSE bypass + fetch timeout exist
    const syncMjs = fs.readFileSync(new URL('../lib/sync.mjs', import.meta.url), 'utf8');
    assert.match(syncMjs, /UPDATE learning_state_entries SET updated_at = clock_timestamp\(\)/);
    const swJs = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
    assert.match(swJs, /url\.pathname === '\/api\/stream'/);
    assert.match(ONLINE_SYNC_CODE, /AbortController/);

    // Verify manual sync trigger API & UI wiring
    const res = await phone.syncApi.forceSyncNow();
    assert.equal(res.ok, true, 'forceSyncNow() must return ok: true when online and authenticated');
    const appHtml = fs.readFileSync(new URL('../app.html', import.meta.url), 'utf8');
    const matJs = fs.readFileSync(new URL('../js/latihan-materi.js', import.meta.url), 'utf8');
    assert.match(appHtml, /id="manualSyncNowBtn"[^>]*data-sync-now="1"/);
    assert.match(matJs, /class="ml-sync-btn" data-sync-now="1"/);
  } finally {
    phone.cleanup();
    laptop.cleanup();
  }
});

test('v379: concurrent sync({ force: true, full: true }) awaits in-flight sync and follow-up full pull instead of returning undefined early', async () => {
  const server = createMockServer();
  const phone = createDeviceEnv(server, { clined_active_user_id_v3: 'user-conc-1' });
  const laptop = createDeviceEnv(server, { clined_active_user_id_v3: 'user-conc-1' });
  try {
    // Initial sync on both
    await phone.syncApi.sync({ force: true, full: true, bypassFullThrottle: true });
    await laptop.syncApi.sync({ force: true, full: true, bypassFullThrottle: true });

    // Start a slow delta sync on laptop while phone pushes a new finished materi
    let releaseFirstFetch = null;
    const origFetch = laptop.window.fetch;
    let slowedOnce = false;
    laptop.window.fetch = async (url, opts) => {
      if (!slowedOnce && (!opts?.method || opts.method === 'GET')) {
        slowedOnce = true;
        await new Promise(res => { releaseFirstFetch = res; });
      }
      return origFetch(url, opts);
    };

    const firstSync = laptop.syncApi.sync({ force: true });
    // Phone finishes materi p99 and pushes to server while laptop's first sync is paused
    phone.localStorage.setItem('clined_materi_best_v1', JSON.stringify({
      'MULSIS|p99': { pct: 100, score: 15, total: 15, at: 1700009999000 }
    }));
    await phone.syncApi.sync({ force: true });

    // Laptop opens Latihan Materi and awaits full sync WHILE firstSync is still in-flight!
    let secondResolved = false;
    const secondSync = laptop.syncApi.sync({ force: true, full: true, bypassFullThrottle: true }).then(() => {
      secondResolved = true;
    });
    await new Promise(res => setTimeout(res, 15));
    assert.equal(secondResolved, false, 'Concurrent sync() must NOT resolve early while in-flight sync is running');

    releaseFirstFetch();
    await Promise.all([firstSync, secondSync]);

    const laptopBest = JSON.parse(laptop.localStorage.getItem('clined_materi_best_v1') || '{}');
    assert.equal(laptopBest['MULSIS|p99']?.pct, 100, 'Chained full pull after concurrent sync must converge Phone progress immediately');
  } finally {
    phone.cleanup();
    laptop.cleanup();
  }
});

test('v379: multi-chunk flushBeacon delivers >58KB combined materi best/resume/last across sequential beacons without dropping keys', async () => {
  const server = createMockServer();
  const phone = createDeviceEnv(server, { clined_active_user_id_v3: 'user-beacon-1' });
  try {
    const bigResume = JSON.stringify({ 'MULSIS|p2': { sessionId: 's2', pad: 'R'.repeat(30_000), updated: 1000 } });
    const bigLast = JSON.stringify({ 'MULSIS|p1': { pct: 100, pad: 'L'.repeat(40_000), at: 2000 } });
    const best = JSON.stringify({ 'MULSIS|p1': { pct: 100, score: 15, total: 15, at: 2000 } });
    phone.localStorage.setItem('clined_materi_best_v1', best);
    phone.localStorage.setItem('clined_materi_resume_v2', bigResume);
    phone.localStorage.setItem('clined_materi_last_v1', bigLast);

    phone.syncApi.flushBeacon();
    assert.ok(phone.beacons.length >= 2, `Expected >=2 beacon chunks for >72KB total queue, got ${phone.beacons.length}`);
    const sentKeys = new Set();
    for (const b of phone.beacons) {
      const txt = await b.blob.text();
      assert.ok(Buffer.byteLength(txt, 'utf8') <= 56_000, 'Each beacon chunk must fit <= 56KB');
      const parsed = JSON.parse(txt);
      for (const op of parsed.operations || []) sentKeys.add(op.key);
    }
    assert.ok(sentKeys.has('clined_materi_best_v1'), 'best must be sent');
    assert.ok(sentKeys.has('clined_materi_resume_v2'), 'resume must be sent');
    assert.ok(sentKeys.has('clined_materi_last_v1'), 'last (40KB) must NOT be dropped');
  } finally {
    phone.cleanup();
  }
});

test('v379: scanUnsyncedLocalKeys detects brand-new keys after initial full pull and syncs Co-Ass mastery + compacted 600KB wrong_stats across devices', async () => {
  const server = createMockServer();
  const phone = createDeviceEnv(server, { clined_active_user_id_v3: 'user-scan-1' });
  const laptop = createDeviceEnv(server, { clined_active_user_id_v3: 'user-scan-1' });
  try {
    await phone.syncApi.sync({ force: true, full: true, bypassFullThrottle: true });
    await laptop.syncApi.sync({ force: true, full: true, bypassFullThrottle: true });

    // Simulate a brand-new key written directly to backing store bypassing Storage hook (Safari edge case)
    phone.store.set('clined_coass_study_mastery_v1', JSON.stringify({ cases: { kad: 1 }, gl: { kdigo: 1 }, at: { cases: { kad: 1000 }, gl: { kdigo: 1000 } } }));
    const bloatedWrong = Array.from({ length: 420 }, (_, i) => ({
      id: `w-${i}`,
      bank: 'mulsis',
      wrong: 2,
      lastWrong: new Date(1700000000000 + i * 1000).toISOString(),
      soal: 'S'.repeat(300),
      opsi: ['A', 'B', 'C', 'D', 'E'],
      jawabanBenar: 0,
      pembahasan: 'P'.repeat(700),
      pembahasanPilihan: ['1'.repeat(220), '2'.repeat(220), '3'.repeat(220), '4'.repeat(220), '5'.repeat(220)]
    }));
    phone.localStorage.setItem('gaster_v8_wrong_stats', JSON.stringify(bloatedWrong));
    phone.localStorage.setItem('clined_coass_ukmppd_daily_v1', JSON.stringify({ date: '2026-12-27', doneIds: ['uk1'], correctIds: ['uk1'] }));

    await phone.syncApi.sync({ force: true });
    await laptop.syncApi.sync({ force: true, full: true, bypassFullThrottle: true });

    const lapWrongRaw = laptop.localStorage.getItem('gaster_v8_wrong_stats') || '[]';
    assert.ok(Buffer.byteLength(lapWrongRaw, 'utf8') <= 380_000, 'Synced wrong_stats must stay compacted <= 380KB');
    const lapWrong = JSON.parse(lapWrongRaw);
    assert.equal(lapWrong.length, 400, 'All 400 recent wrong_stats items must arrive on Laptop instead of being dropped');
    const lapMastery = JSON.parse(laptop.localStorage.getItem('clined_coass_study_mastery_v1') || '{}');
    assert.equal(lapMastery.cases?.kad, 1, 'Unqueued brand-new key after initial full pull must be detected by scanUnsyncedLocalKeys and synced to Laptop');
    assert.equal(lapMastery.gl?.kdigo, 1);
    const lapUk = JSON.parse(laptop.localStorage.getItem('clined_coass_ukmppd_daily_v1') || '{}');
    assert.deepEqual(lapUk.doneIds, ['uk1']);
  } finally {
    phone.cleanup();
    laptop.cleanup();
  }
});

test('v432: prepareForLogout auto-migrates legacy v2 queue, cleans non-UUID/corrupt entries, drains cleanly, and breaks 401 & offline deadlocks', async () => {
  const server = createMockServer();
  const phone = createDeviceEnv(server, {
    clined_active_user_id_v3: 'user-logout-1',
    // Simulate a leftover legacy v2 queue entry + a non-UUID op in v3 that previously blocked logout forever
    clined_online_sync_queue_v2: JSON.stringify([
      { id: 'legacy-non-uuid', type: 'set', key: 'gaster_v11_xp', value: '3100', updatedAt: '2026-12-28T10:00:00Z' }
    ]),
    clined_online_sync_queue_v3: JSON.stringify([
      { id: 'bad-id-123', type: 'set', key: 'clined_materi_best_v1', value: JSON.stringify({ 'KEDKEL|m2': { pct: 95, score: 19, total: 20, at: 9000 } }), updatedAt: '2026-12-28T10:01:00Z' }
    ])
  });

  try {
    const res = await phone.syncApi.prepareForLogout({ timeoutMs: 4000 });
    assert.equal(res.ok, true, 'prepareForLogout must succeed after migrating v2 and normalizing non-UUID v3 ops');
    assert.equal(res.pendingCount, 0);
    assert.equal(phone.localStorage.getItem('clined_online_sync_queue_v2'), null, 'Legacy v2 queue must be removed so it can never block logout again');
    assert.deepEqual(JSON.parse(phone.localStorage.getItem('clined_online_sync_queue_v3') || '[]'), [], 'v3 queue in localStorage must be synchronously flushed empty');
    assert.equal(server.state['gaster_v11_xp']?.value, '3100', 'Migrated v2 XP must land on server');
    assert.equal(JSON.parse(server.state['clined_materi_best_v1']?.value || '{}')['KEDKEL|m2']?.pct, 95);

    // Offline scenario: must return structured failure immediately (0ms hang) so authLogout can offer "Tetap Keluar"
    phone.localStorage.setItem('gaster_v11_xp', '3200');
    phone.window.navigator.onLine = false;
    const offRes = await phone.syncApi.prepareForLogout({ timeoutMs: 4000 });
    assert.equal(offRes.ok, false);
    assert.equal(offRes.offline, true);
    assert.ok(offRes.pendingCount >= 1);

    // 401 Expired session scenario: must NOT deadlock user inside expired account!
    phone.window.navigator.onLine = true;
    phone.window.fetch = async () => ({
      ok: false,
      status: 401,
      headers: { get: () => null },
      json: async () => ({ error: 'Sesi habis.' })
    });
    const unauthRes = await phone.syncApi.prepareForLogout({ timeoutMs: 4000 });
    assert.equal(unauthRes.ok, true, 'Expired session (401) must unblock logout instead of trapping user in Catch-22');
    assert.equal(unauthRes.reason, 'session_expired');
  } finally {
    phone.cleanup();
  }
});

test('v432: server /api/sync returns ackedIds and app.js authLogout provides Tetap Keluar escape hatch', () => {
  const syncSrv = fs.readFileSync(new URL('../lib/sync.mjs', import.meta.url), 'utf8');
  const appJs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(syncSrv, /const ackedIds = \[\]/);
  assert.match(syncSrv, /ackedIds\.push\(opId\)/);
  assert.match(syncSrv, /changes: accepted, ackedIds,/);
  assert.match(appJs, /sync\.prepareForLogout\(\{timeoutMs:10000\}\)/);
  assert.match(appJs, /Tetap Keluar/);
  assert.match(appJs, /authLogout\(\{silent:true\}\)/);
});

