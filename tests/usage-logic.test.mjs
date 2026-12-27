import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { wibDay, weekStartOf, actorFor, cleanUsage, MAX_KEYS, MAX_COUNT } from '../lib/usage-logic.mjs';
import { createUsage } from '../lib/usage.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

test('hari WIB: lewat tengah malam UTC+7 berganti hari', () => {
  assert.equal(wibDay(Date.parse('2026-10-07T16:59:59Z')), '2026-10-07');
  assert.equal(wibDay(Date.parse('2026-10-07T17:00:00Z')), '2026-10-08');
});
test('awal minggu = Senin (termasuk Minggu dan Senin sendiri)', () => {
  assert.equal(weekStartOf('2026-10-05'), '2026-10-05');   // Senin
  assert.equal(weekStartOf('2026-10-11'), '2026-10-05');   // Minggu
  assert.equal(weekStartOf('2026-10-12'), '2026-10-12');   // Senin berikutnya
  assert.equal(weekStartOf('2026-01-01'), '2025-12-29');   // lintas tahun
});
test('actor: stabil dalam seminggu, berbeda antar minggu/pengguna/rahasia, tidak memuat ID', () => {
  const a = actorFor('rahasia', '2026-10-05', 'user-1');
  assert.equal(a, actorFor('rahasia', '2026-10-05', 'user-1'));
  assert.notEqual(a, actorFor('rahasia', '2026-10-12', 'user-1'));
  assert.notEqual(a, actorFor('rahasia', '2026-10-05', 'user-2'));
  assert.notEqual(a, actorFor('rahasia2', '2026-10-05', 'user-1'));
  assert.match(a, /^[0-9a-f]{24}$/); assert.ok(!a.includes('user-1'));
});
test('cleanUsage: hanya kunci berpola, jumlah dibatasi, last hanya saat hide', () => {
  const r = cleanUsage({ events: { 'view:home': 3, 'act:quiz_start': 500, 'view:bad key': 1, 'x:y': 1, 'act:nol': 0, 'act:neg': -2, 'view:abc': 'banyak', 'view:ok': 2.9 }, last: 'quiz', hide: true });
  assert.deepEqual([...r.events], [['view:home', 3], ['act:quiz_start', MAX_COUNT], ['view:ok', 2], ['last:quiz', 1]]);
  assert.equal(cleanUsage({ events: { 'view:home': 1 }, last: 'quiz' }).events.has('last:quiz'), false);
  assert.equal(cleanUsage({ events: {}, last: '../../etc', hide: true }).events.size, 0);
});
test('cleanUsage: masukan aneh tidak error, dan jumlah kunci dibatasi', () => {
  for (const x of [null, undefined, 5, 'x', [], { events: [] }, { events: 'a' }]) assert.equal(cleanUsage(x).events.size, 0);
  const many = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`view:v${i}`, 1]));
  assert.equal(cleanUsage({ events: many }).events.size, MAX_KEYS);
});

test('Admin Analytics API (/api/admin/usage) aggregates DAU/WAU, commerce funnel, Co-Ass adoption & health safely', async () => {
  const mockDb = {
    async query(sql) {
      if (/FROM usage_active.*GROUP BY day/i.test(sql)) return { rows: [{ day: '2026-12-27', n: 18 }] };
      if (/FROM usage_active.*GROUP BY 1/i.test(sql)) return { rows: [{ week: '2026-12-14', n: 40 }, { week: '2026-12-21', n: 52 }] };
      if (/FROM usage_events/i.test(sql)) return { rows: [{ event: 'view:home', n: 120 }, { event: 'act:toko_preview', n: 35 }, { event: 'act:toko_checkout', n: 12 }] };
      if (/FROM users/i.test(sql)) return { rows: [{ total: 102, new_7d: 14, new_30d: 48, coass_verified: 9, role_member: 90, role_donator: 4, role_helper: 6, role_admin: 2 }] };
      if (/GROUP BY item_title/i.test(sql)) return { rows: [{ title: 'Catatan Blok Multisistem', paid_count: 8, revenue_idr: 392000 }] };
      if (/FROM textbook_orders/i.test(sql)) return { rows: [{ total_orders: 15, paid_orders: 10, pending_orders: 2, failed_orders: 3, revenue_idr: 490000, revenue_period_idr: 294000, unique_buyers: 10 }] };
      if (/FROM textbook_entitlements/i.test(sql)) return { rows: [{ active_entitlements: 12, active_holders: 10 }] };
      if (/FROM stase_rooms/i.test(sql)) return { rows: [{ active_rooms: 4, skdi_logs: 27, lapjag_entries: 11, pearls: 19 }] };
      if (/FROM app_settings/i.test(sql)) return { rows: [{ value: 'verified' }] };
      if (/FROM question_reports/i.test(sql)) return { rows: [{ open_reports: 3, client_errors_7d: 1 }] };
      return { rows: [] };
    }
  };
  let statusOut = 0, bodyOut = null;
  const usageMod = createUsage({
    getPool: () => mockDb,
    json: (_res, code, data) => { statusOut = code; bodyOut = data; },
    fail: (_res, code, error) => { statusOut = code; bodyOut = { error }; },
    body: async () => ({}),
    origin: () => {},
    limit: () => true,
    onlineStats: () => ({ onlineUsers: 7, connections: 9, maxConnections: 500 })
  });

  // Non-admin rejected with 403
  await usageMod.admin({ method: 'GET', url: '/api/admin/usage?days=28' }, {}, { id: 'u1', role: 'member' });
  assert.equal(statusOut, 403);

  // Admin receives complete analytics overview
  await usageMod.admin({ method: 'GET', url: '/api/admin/usage?days=28' }, {}, { id: 'adm', role: 'admin' });
  assert.equal(statusOut, 200);
  assert.equal(bodyOut.overview.online.users, 7);
  assert.equal(bodyOut.overview.users.total, 102);
  assert.equal(bodyOut.overview.commerce.revenueIdr, 490000);
  assert.equal(bodyOut.overview.commerce.conversionPct, 10);
  assert.equal(bodyOut.overview.commerce.topProducts[0].title, 'Catatan Blok Multisistem');
  assert.equal(bodyOut.overview.coass.accessMode, 'verified');
  assert.equal(bodyOut.overview.coass.activeRooms, 4);
  assert.equal(bodyOut.overview.health.openReports, 3);

  // Frontend render produces executive dashboard with zero inline handlers
  const win = { addEventListener() {} };
  const doc = { addEventListener() {}, querySelector: () => null, getElementById: () => null };
  const ctx = vm.createContext({ window: win, document: doc, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, setInterval: () => 0, setTimeout: () => 0, Date, Number, Math, Array, Map, Object, String });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/usage.js'), 'utf8'), ctx);
  const html = ctx.window.CLINED_USAGE.render(bodyOut);
  assert.match(html, /Dashboard Analitik &amp; Bisnis CLINED/);
  assert.match(html, /Funnel Toko/);
  assert.match(html, /Catatan Blok Multisistem/);
  assert.match(html, /data-us-days="90"/);
  assert.doesNotMatch(html, /\sonclick=/i);
});
