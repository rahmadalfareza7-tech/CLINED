import { randomUUID } from 'node:crypto';

export const XP_100K_THRESHOLD = 100_000;
export const XP_100K_DIAMOND_BONUS = 50;
const MAX_DIAMOND_BALANCE = 1_000_000_000;

export function parseXpValue(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
  if (typeof raw !== 'string') return 0;
  try {
    const parsed = JSON.parse(raw || '0');
    const n = Number(parsed);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  } catch {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  }
}

export function canUse100kBadge(u) {
  if (!u) return false;
  return Boolean(u.badge_100k_at || u.role === 'admin' || u.role === 'developer');
}

export function is100kBadgeVisible(u) {
  if (!canUse100kBadge(u)) return false;
  if (u.badge_100k_visible === false) return false;
  if (u.badge_100k_visible === true) return true;
  return Boolean(u.badge_100k_at);
}

export function isUserShownInLeaderboard(u) {
  if (!u) return false;
  if (u.role === 'admin' || u.role === 'developer') return Boolean(u.show_in_leaderboard);
  return u.role === 'student' || u.role === 'helper' || u.role === 'donator';
}

let badgeColReady = false;
export async function ensure100kBadgeColumn(q) {
  if (badgeColReady) return;
  await q.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS badge_100k_at TIMESTAMPTZ');
  await q.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS badge_100k_visible BOOLEAN');
  await q.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS show_in_leaderboard BOOLEAN NOT NULL DEFAULT false');
  await q.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS champion_blocks TEXT[] NOT NULL DEFAULT ARRAY[]::text[]`);
  badgeColReady = true;
}

export function xpLedgerFilter(alias = '') {
  const p = alias ? `${alias}.` : '';
  return `${p}kind <> 'userbank' AND LOWER(${p}ref) NOT LIKE 'duel-local:%'`;
}

export function buildAllTimeXpSql({
  userCol = 'u.id',
  stateAlias = 'x',
  entryAlias = 'lse_xp',
  ledgerAlias = 't',
  baselineAlias = 'b',
  afterAlias = 'n',
  snapshotAlias = 's_xp',
  includeStateJoin = true
} = {}) {
  const stateNum = `CASE WHEN btrim(COALESCE(${stateAlias}.state->'gaster_v11_xp'->>'value', ''), ' "') ~ '^[0-9]+(\\.[0-9]+)?$' THEN ROUND(btrim(${stateAlias}.state->'gaster_v11_xp'->>'value', ' "')::numeric)::bigint ELSE 0 END`;
  const entryNum = `CASE WHEN ${entryAlias}.deleted IS NOT TRUE AND btrim(COALESCE(${entryAlias}.value, ''), ' "') ~ '^[0-9]+(\\.[0-9]+)?$' THEN ROUND(btrim(${entryAlias}.value, ' "')::numeric)::bigint ELSE 0 END`;
  const baselineValRaw = `btrim(COALESCE(to_jsonb(${baselineAlias})->>'base_xp', to_jsonb(${baselineAlias})->>'baseline_xp', to_jsonb(${baselineAlias})->>'xp', ''), ' "')`;
  const baselineNum = `CASE WHEN ${baselineAlias}.user_id IS NOT NULL THEN (CASE WHEN ${baselineValRaw} ~ '^[0-9]+(\\.[0-9]+)?$' THEN ROUND((${baselineValRaw})::numeric)::bigint ELSE 0 END) + COALESCE(${afterAlias}.xp, 0)::bigint ELSE 0 END`;
  const expr = `GREATEST(${stateNum}, ${entryNum}, COALESCE(${ledgerAlias}.xp, 0)::bigint, ${baselineNum}, COALESCE(${snapshotAlias}.xp, 0)::bigint)`;
  const joins = [
    includeStateJoin ? `LEFT JOIN learning_states ${stateAlias} ON ${stateAlias}.user_id=${userCol}` : '',
    `LEFT JOIN learning_state_entries ${entryAlias} ON ${entryAlias}.user_id=${userCol} AND ${entryAlias}.key='gaster_v11_xp' AND COALESCE(${entryAlias}.deleted, false)=false`,
    `LEFT JOIN (
      SELECT user_id, SUM(amount)::bigint AS xp
        FROM xp_events
       WHERE ${xpLedgerFilter()}
       GROUP BY user_id
    ) ${ledgerAlias} ON ${ledgerAlias}.user_id=${userCol}`,
    `LEFT JOIN xp_baselines ${baselineAlias} ON ${baselineAlias}.user_id=${userCol}`,
    `LEFT JOIN (
      SELECT b0.user_id, SUM(e.amount)::bigint AS xp
        FROM xp_baselines b0
        JOIN xp_events e
          ON e.user_id=b0.user_id AND e.created_at > b0.baseline_at
       WHERE ${xpLedgerFilter('e')}
       GROUP BY b0.user_id
    ) ${afterAlias} ON ${afterAlias}.user_id=${userCol}`,
    `LEFT JOIN (
      SELECT user_id, MAX(xp_total)::bigint AS xp
        FROM xp_snapshots
       GROUP BY user_id
    ) ${snapshotAlias} ON ${snapshotAlias}.user_id=${userCol}`
  ].filter(Boolean).join('\n');
  return { expr, joins, stateNum, entryNum, baselineNum };
}

export async function getUserAllTimeXp(q, userId) {
  const bRaw = `btrim(COALESCE(to_jsonb(b)->>'base_xp', to_jsonb(b)->>'baseline_xp', to_jsonb(b)->>'xp', ''), ' "')`;
  const r = await q.query(
    `SELECT GREATEST(
       COALESCE((
         SELECT CASE WHEN btrim(COALESCE(ls.state->'gaster_v11_xp'->>'value', ''), ' "') ~ '^[0-9]+(\\.[0-9]+)?$'
                     THEN ROUND(btrim(ls.state->'gaster_v11_xp'->>'value', ' "')::numeric)::bigint ELSE 0 END
           FROM learning_states ls WHERE ls.user_id = $1
       ), 0),
       COALESCE((
         SELECT CASE WHEN lse.deleted IS NOT TRUE AND btrim(COALESCE(lse.value, ''), ' "') ~ '^[0-9]+(\\.[0-9]+)?$'
                     THEN ROUND(btrim(lse.value, ' "')::numeric)::bigint ELSE 0 END
           FROM learning_state_entries lse WHERE lse.user_id = $1 AND lse.key = 'gaster_v11_xp'
       ), 0),
       COALESCE((
         SELECT SUM(e.amount)::bigint
           FROM xp_events e
          WHERE e.user_id = $1 AND ${xpLedgerFilter('e')}
       ), 0),
       COALESCE((
         SELECT (CASE WHEN ${bRaw} ~ '^[0-9]+(\\.[0-9]+)?$' THEN ROUND((${bRaw})::numeric)::bigint ELSE 0 END) + COALESCE((
           SELECT SUM(e2.amount)::bigint
             FROM xp_events e2
            WHERE e2.user_id = $1 AND e2.created_at > b.baseline_at AND ${xpLedgerFilter('e2')}
         ), 0)::bigint
           FROM xp_baselines b WHERE b.user_id = $1
       ), 0),
       COALESCE((
         SELECT MAX(s.xp_total)::bigint
           FROM xp_snapshots s WHERE s.user_id = $1
       ), 0)
     )::bigint AS xp_all`,
    [userId]
  );
  return Number(r.rows[0]?.xp_all || 0);
}

export async function maybeUnlock100kBadge(pool, userId, candidateXp = null, { pushFn = null, ensureCardStatesFn = null } = {}) {
  if (!pool || !userId || typeof pool.connect !== 'function') return { unlocked: false };
  await ensure100kBadgeColumn(pool);

  let effectiveXp = candidateXp == null ? null : Math.round(Number(candidateXp) || 0);
  if (effectiveXp !== null && effectiveXp < XP_100K_THRESHOLD) {
    return { unlocked: false };
  }
  if (effectiveXp === null) {
    effectiveXp = await getUserAllTimeXp(pool, userId);
    if (effectiveXp < XP_100K_THRESHOLD) return { unlocked: false };
  }

  if (typeof ensureCardStatesFn === 'function') {
    await ensureCardStatesFn();
  } else {
    const { ensureCardStatesTable } = await import('./cards.mjs');
    await ensureCardStatesTable();
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const uRes = await client.query(
      `UPDATE users SET badge_100k_at = now()
        WHERE id = $1 AND badge_100k_at IS NULL
        RETURNING badge_100k_at`,
      [userId]
    );
    if (!uRes.rowCount) {
      await client.query('COMMIT');
      return { unlocked: false, alreadyUnlocked: true };
    }
    const cRes = await client.query(
      `INSERT INTO user_card_states (user_id, diamonds, updated_at)
       VALUES ($1, $2, now())
       ON CONFLICT (user_id) DO UPDATE SET
         diamonds = LEAST($3::int, user_card_states.diamonds + EXCLUDED.diamonds),
         updated_at = now()
       RETURNING diamonds`,
      [userId, XP_100K_DIAMOND_BONUS, MAX_DIAMOND_BALANCE]
    );
    const totalDiamonds = Number(cRes.rows[0]?.diamonds) || XP_100K_DIAMOND_BONUS;
    await client.query(
      `INSERT INTO activity_logs (id, user_id, action, metadata) VALUES ($1, $2, $3, $4::jsonb)`,
      [randomUUID(), userId, 'xp_100k_unlock', JSON.stringify({ xpAllTime: effectiveXp, diamondBonus: XP_100K_DIAMOND_BONUS })]
    ).catch(() => {});
    await client.query('COMMIT');

    const payload = {
      badge: '100K Legend',
      xpThreshold: XP_100K_THRESHOLD,
      xpAllTime: effectiveXp,
      xpTotal: effectiveXp,
      diamondBonus: XP_100K_DIAMOND_BONUS,
      diamonds: totalDiamonds,
      unlockedAt: uRes.rows[0].badge_100k_at,
      at: Date.now()
    };
    if (typeof pushFn === 'function') {
      try { pushFn(userId, 'xp_100k_unlock', payload); } catch {}
    }
    return { unlocked: true, ...payload };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
