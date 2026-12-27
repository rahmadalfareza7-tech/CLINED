import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { isValidSyncKey } from '../lib/sync-merge.mjs';

const xpSyncSrc = fs.readFileSync(new URL('../js/xp-sync.js', import.meta.url), 'utf8');
const onlineSyncSrc = fs.readFileSync(new URL('../js/online-sync.js', import.meta.url), 'utf8');

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial).map(([k, v]) => [k, String(v)]));
  return {
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(String(k)); },
    clear() { map.clear(); },
    _map: map
  };
}

function todayWib() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function bootXpSync({ initialStorage = {}, loggedIn = true, fetchImpl = null } = {}) {
  const localStorage = createStorage(initialStorage);
  const listeners = new Map();
  const pushedXp = [];
  let renderCalls = 0;

  const sandbox = {
    localStorage,
    navigator: { onLine: true },
    document: {
      visibilityState: 'visible',
      addEventListener() {}
    },
    window: null,
    authCurrentUser: () => (loggedIn ? { id: 'u1', username: 'reza' } : null),
    fetch: fetchImpl || (async () => ({ ok: true, status: 200, json: async () => ({ ok: true, xpAllTime: 0 }) })),
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    console
  };
  sandbox.window = {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    CLINED_ONLINE_SYNC: {
      clientId: 'test-client',
      pushXp: v => pushedXp.push(v),
      markDirty: () => {},
      sync: () => {}
    },
    renderXP: () => { renderCalls++; },
    syncUabStats: () => {},
    renderHomeProfileCard: () => {}
  };

  vm.runInNewContext(xpSyncSrc, sandbox, { filename: 'js/xp-sync.js' });
  return {
    api: sandbox.window.CLINED_XP,
    localStorage,
    pushedXp,
    getRenderCalls: () => renderCalls,
    emit(type) {
      for (const fn of listeners.get(type) || []) fn();
    }
  };
}

test('recover() pulls higher legacy XP keys into gaster_v11_xp without double-counting and cleans old keys', () => {
  const env = bootXpSync({
    initialStorage: {
      gaster_v11_xp: '450',
      clined_xp: '1280',
      xp: '900',
      gaster_v9_xp: '{"xp":700}'
    }
  });

  const res = env.api.recover();
  assert.equal(res.localXp, 1280);
  assert.equal(res.recoveredLegacyXp, 830);
  assert.equal(env.localStorage.getItem('gaster_v11_xp'), '1280');
  assert.equal(env.localStorage.getItem('clined_xp'), null);
  assert.equal(env.localStorage.getItem('xp'), null);
  assert.equal(env.localStorage.getItem('gaster_v9_xp'), null);
  assert.deepEqual(env.pushedXp, [1280]);
  assert.ok(env.getRenderCalls() >= 1);

  // Calling recover again must be idempotent and never add XP again
  const res2 = env.api.recover();
  assert.equal(res2.localXp, 1280);
  assert.equal(res2.recoveredLegacyXp, 0);
});

test('recover() replays unsent today daily refs into /api/xp while skipping userbank, rnd, and v1 sentinel values', async () => {
  const day = todayWib();
  const sentPayloads = [];
  const env = bootXpSync({
    initialStorage: {
      gaster_v11_xp: '2500',
      clined_xp_daily_refs_v1: JSON.stringify({
        v: 2,
        day,
        refs: {
          'quiz|q-kardio-1': 20,
          'materi|bm1-p1': 15,
          'userbank|ub-1': 20,
          'quiz|rnd:abc123': 10,
          'quiz|legacy-v1': 9999
        }
      })
    },
    fetchImpl: async (_url, init) => {
      const body = JSON.parse(init.body);
      sentPayloads.push(body);
      return { ok: true, status: 200, json: async () => ({ ok: true, xpAllTime: 2000 }) };
    }
  });

  const res = env.api.recover();
  assert.equal(res.recoveredEvents, 2);

  // Allow microtasks from flush() to settle
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));

  assert.equal(sentPayloads.length, 1);
  assert.deepEqual(sentPayloads[0].events, [
    { kind: 'quiz', ref: 'q-kardio-1', amount: 20 },
    { kind: 'materi', ref: 'bm1-p1', amount: 15 }
  ]);

  // Queue is cleared and localXp > srvXp (2500 > 2000) triggered pushXp(2500)
  assert.equal(env.localStorage.getItem('clined_xp_queue_v1'), '[]');
  assert.ok(env.pushedXp.includes(2500));

  // Running recover again should NOT re-send already flushed refs
  const res2 = env.api.recover();
  assert.equal(res2.recoveredEvents, 0);

  // Upgrading a ref (e.g. wrong +5 -> right +20) SHOULD be re-queued once
  env.localStorage.setItem('clined_xp_daily_refs_v1', JSON.stringify({
    v: 2,
    day,
    refs: { 'quiz|q-kardio-1': 20, 'materi|bm1-p1': 25 }
  }));
  const res3 = env.api.recover();
  assert.equal(res3.recoveredEvents, 1);
});

test('clined_xp_daily_flushed_v1 and clined_xp_daily_blocks_v1 are excluded from server sync and cleared on account switch', () => {
  assert.equal(isValidSyncKey('clined_xp_daily_flushed_v1'), false);
  assert.equal(isValidSyncKey('clined_xp_daily_blocks_v1'), false);
  assert.match(onlineSyncSrc, /xp_daily_flushed/);
  assert.match(onlineSyncSrc, /xp_daily_blocks/);
  assert.match(onlineSyncSrc, /'clined_xp_queue_v1',\s*'clined_xp_daily_flushed_v1',\s*'clined_xp_daily_blocks_v1'/);
  assert.match(onlineSyncSrc, /pushXp:\s*xpVal\s*=>/);
});

test('recover() preserves block metadata remembered via enqueue() so per-block leaderboard never loses XP on reload', async () => {
  const day = todayWib();
  const sentPayloads = [];
  const env = bootXpSync({
    initialStorage: {
      gaster_v11_xp: '100',
      clined_xp_daily_refs_v1: JSON.stringify({
        v: 2,
        day,
        refs: { 'quiz|Bank Soal Mulsis-006': 20 }
      })
    },
    fetchImpl: async (_url, init) => {
      sentPayloads.push(JSON.parse(init.body));
      return { ok: true, status: 200, json: async () => ({ ok: true, xpAllTime: 100 }) };
    }
  });

  // Simulate enqueue recording block, then queue being cleared before flush (e.g. crash/reload)
  env.api.enqueue('quiz', 'Bank Soal Mulsis-006', 20, 'MULSIS');
  env.localStorage.setItem('clined_xp_queue_v1', '[]');

  const res = env.api.recover();
  assert.equal(res.recoveredEvents, 1);
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));

  assert.equal(sentPayloads.length, 1);
  assert.deepEqual(sentPayloads[0].events, [
    { kind: 'quiz', ref: 'Bank Soal Mulsis-006', amount: 20, block: 'MULSIS' }
  ]);
});
