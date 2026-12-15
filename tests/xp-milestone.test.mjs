import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { XP_100K_THRESHOLD, XP_100K_DIAMOND_BONUS, parseXpValue, maybeUnlock100kBadge, canUse100kBadge, is100kBadgeVisible, isUserShownInLeaderboard, buildAllTimeXpSql, xpLedgerFilter } from '../lib/xp-milestone.mjs';

const ROOT = new URL('..', import.meta.url);
const readRel = p => fs.readFileSync(new URL(p, ROOT), 'utf8');

test('xp-milestone constants match 100K requirement and +50 diamond reward', () => {
  assert.equal(XP_100K_THRESHOLD, 100_000);
  assert.equal(XP_100K_DIAMOND_BONUS, 50);
});

test('parseXpValue parses JSON strings, plain numbers, and invalid values safely', () => {
  assert.equal(parseXpValue('105250'), 105250);
  assert.equal(parseXpValue(JSON.stringify(100000)), 100000);
  assert.equal(parseXpValue(99999), 99999);
  assert.equal(parseXpValue('invalid'), 0);
  assert.equal(parseXpValue(null), 0);
});

test('canUse100kBadge and is100kBadgeVisible support ON/OFF toggle and Admin access', () => {
  const lockedStudent = { role: 'student', badge_100k_at: null, badge_100k_visible: null };
  assert.equal(canUse100kBadge(lockedStudent), false);
  assert.equal(is100kBadgeVisible(lockedStudent), false);
  assert.equal(is100kBadgeVisible({ role: 'student', badge_100k_at: null, badge_100k_visible: true }), false);

  const unlockedStudent = { role: 'student', badge_100k_at: '2026-11-22T00:00:00Z', badge_100k_visible: null };
  assert.equal(canUse100kBadge(unlockedStudent), true);
  assert.equal(is100kBadgeVisible(unlockedStudent), true);
  assert.equal(is100kBadgeVisible({ ...unlockedStudent, badge_100k_visible: false }), false);
  assert.equal(is100kBadgeVisible({ ...unlockedStudent, badge_100k_visible: true }), true);

  const adminNoXp = { role: 'admin', badge_100k_at: null, badge_100k_visible: null };
  assert.equal(canUse100kBadge(adminNoXp), true);
  assert.equal(is100kBadgeVisible(adminNoXp), false);
  assert.equal(is100kBadgeVisible({ ...adminNoXp, badge_100k_visible: true }), true);
  assert.equal(is100kBadgeVisible({ ...adminNoXp, badge_100k_visible: false }), false);
});

test('isUserShownInLeaderboard always includes students/helpers and toggles admin ON/OFF', () => {
  assert.equal(isUserShownInLeaderboard({ role: 'student' }), true);
  assert.equal(isUserShownInLeaderboard({ role: 'helper' }), true);
  assert.equal(isUserShownInLeaderboard({ role: 'admin', show_in_leaderboard: false }), false);
  assert.equal(isUserShownInLeaderboard({ role: 'admin' }), false);
  assert.equal(isUserShownInLeaderboard({ role: 'admin', show_in_leaderboard: true }), true);
  assert.equal(isUserShownInLeaderboard(null), false);
});

test('maybeUnlock100kBadge ignores null pool, empty userId, or sub-threshold XP cleanly', async () => {
  assert.deepEqual(await maybeUnlock100kBadge(null, 'u1', 120000), { unlocked: false });
  assert.deepEqual(await maybeUnlock100kBadge({ async query() {}, async connect() {} }, '', 120000), { unlocked: false });
  assert.deepEqual(
    await maybeUnlock100kBadge({ async query() { return { rows: [] }; }, async connect() { throw new Error('should not connect'); } }, 'u1', 99_999),
    { unlocked: false }
  );
});

test('maybeUnlock100kBadge grants +50 diamonds once and pushes SSE event on unlock', async () => {
  const pushed = [];
  let alreadySet = false;
  const fakeClient = {
    async query(sql) {
      if (sql.includes('UPDATE users SET badge_100k_at')) {
        if (alreadySet) return { rowCount: 0, rows: [] };
        alreadySet = true;
        return { rowCount: 1, rows: [{ badge_100k_at: '2026-11-22T00:00:00Z' }] };
      }
      if (sql.includes('INSERT INTO user_card_states')) {
        return { rowCount: 1, rows: [{ diamonds: 125 }] };
      }
      return { rowCount: 0, rows: [] };
    },
    release() {}
  };
  const fakePool = {
    async query() { return { rows: [] }; },
    async connect() { return fakeClient; }
  };

  const result = await maybeUnlock100kBadge(fakePool, 'u1', 100_000, {
    ensureCardStatesFn: async () => {},
    pushFn: (uid, event, payload) => pushed.push({ uid, event, payload })
  });

  assert.equal(result.unlocked, true);
  assert.equal(result.badge, '100K Legend');
  assert.equal(result.diamondBonus, 50);
  assert.equal(result.diamonds, 125);
  assert.equal(pushed.length, 1);
  assert.equal(pushed[0].uid, 'u1');
  assert.equal(pushed[0].event, 'xp_100k_unlock');
  assert.equal(pushed[0].payload.diamondBonus, 50);
  assert.equal(pushed[0].payload.diamonds, 125);

  const second = await maybeUnlock100kBadge(fakePool, 'u1', 105_000, {
    ensureCardStatesFn: async () => {},
    pushFn: (uid, event, payload) => pushed.push({ uid, event, payload })
  });
  assert.equal(second.unlocked, false);
  assert.equal(second.alreadyUnlocked, true);
  assert.equal(pushed.length, 1);
});

test('buildAllTimeXpSql unifies all 5 authoritative XP sources and excludes userbank/duel-local across leaderboard, admin, sync & frontend', () => {
  assert.equal(xpLedgerFilter(), "kind <> 'userbank' AND LOWER(ref) NOT LIKE 'duel-local:%'");
  assert.equal(xpLedgerFilter('e'), "e.kind <> 'userbank' AND LOWER(e.ref) NOT LIKE 'duel-local:%'");

  const sql = buildAllTimeXpSql({ userCol: 'u.id' });
  assert.match(sql.expr, /GREATEST\(/);
  assert.match(sql.expr, /btrim\(COALESCE\(x\.state->'gaster_v11_xp'->>'value'/);
  assert.match(sql.expr, /lse_xp\.value/);
  assert.match(sql.expr, /COALESCE\(t\.xp,\s*0\)/);
  assert.match(sql.expr, /to_jsonb\(b\)->>'base_xp'/);
  assert.match(sql.expr, /to_jsonb\(b\)->>'baseline_xp'/);
  assert.doesNotMatch(sql.expr, /\bb\.base_xp\b/);
  assert.match(sql.expr, /COALESCE\(n\.xp,\s*0\)::bigint/);
  assert.match(sql.expr, /COALESCE\(s_xp\.xp,\s*0\)/);
  assert.match(sql.joins, /LEFT JOIN learning_states x/);
  assert.match(sql.joins, /LEFT JOIN learning_state_entries lse_xp/);
  assert.match(sql.joins, /FROM xp_events[\s\S]*kind <> 'userbank' AND LOWER\(ref\) NOT LIKE 'duel-local:%'/);
  assert.match(sql.joins, /LEFT JOIN xp_baselines b/);
  assert.match(sql.joins, /FROM xp_snapshots/);

  // Verify leaderboard, admin users, sync, and frontend all share the exact canonical contract
  const xpMjs = readRel('lib/xp.mjs');
  const adminMjs = readRel('lib/admin.mjs');
  const syncMjs = readRel('lib/sync.mjs');
  const nfJs = readRel('js/new-features.js');
  const mig58 = readRel('db/migrations/058_xp_baselines_ensure.sql');

  assert.match(xpMjs, /buildAllTimeXpSql\(\{\s*userCol:\s*'u\.id'\s*\}\)/);
  assert.match(xpMjs, /buildAllTimeXpSql\(\{\s*userCol:\s*'u2\.id'\s*\}\)/);
  assert.match(xpMjs, /myAllTime/);
  assert.match(xpMjs, /myRankAllTime/);
  assert.match(adminMjs, /buildAllTimeXpSql\(\{\s*userCol:\s*'u\.id'\s*\}\)/);
  assert.match(syncMjs, /learning_state_entries lse[\s\S]*key = 'gaster_v11_xp'/);
  assert.match(syncMjs, /deltaXp\s*=\s*0/);
  assert.match(nfJs, /applyServerAllTimeXpLocally/);
  assert.match(nfJs, /extractServerMyAllTime/);
  assert.match(mig58, /CREATE TABLE IF NOT EXISTS xp_baselines/);
});

