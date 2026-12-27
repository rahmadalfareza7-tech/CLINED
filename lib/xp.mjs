// XP di server (buku besar) + peringkat. Dipasang dari app.mjs lewat createXp(helpers).
import { cleanEvents, applyCap, BLOCK_ALIASES, BLOCK_PATTERNS, canonicalizeBlock, inferBlockFromRefPattern, isNonBlockXpEvent } from './xp-logic.mjs';
import { userAvatarUrl, userDecoUrl, userBannerUrl, userNameColor } from './http.mjs';
import { push } from './stream.mjs';
import { maybeUnlock100kBadge, is100kBadgeVisible, ensure100kBadgeColumn, XP_100K_THRESHOLD, buildAllTimeXpSql, xpLedgerFilter } from './xp-milestone.mjs';
import { cleanChampionBlocks } from './champion-tags.mjs';
import { bumpSyncedXp } from './sync.mjs';

const TZ = 'Asia/Jakarta';
const DAY = `(now() AT TIME ZONE '${TZ}')::date`;
const WEEK = `date_trunc('week', now() AT TIME ZONE '${TZ}')::date`;

export function createXp({ getPool, json, fail, body, origin, limit }) {
  const db = () => getPool();
  let blockColReady = false;
  async function ensureBlockColumn() {
    if (blockColReady) return;
    await db().query('ALTER TABLE xp_events ADD COLUMN IF NOT EXISTS block VARCHAR(80)');
    blockColReady = true;
  }

  async function syncLedgerXpToState(userId, clientId = '', deltaXp = 0, minXp = 0) {
    try {
      return await bumpSyncedXp(db(), userId, minXp, { clientId, deltaXp });
    } catch {
      return 0;
    }
  }

  let refIndexCache = null;
  let refIndexAt = 0;
  async function getRefBlockIndex() {
    const now = Date.now();
    if (refIndexCache && now - refIndexAt < 300_000) return refIndexCache;
    const byExact = new Map();
    const byMatPkg = new Map();
    const byUpiPkg = new Map();
    const [qbRes, cpRes] = await Promise.all([
      db().query(`SELECT id, block, questions FROM question_banks`).catch(() => ({ rows: [] })),
      db().query(`SELECT id, block, module, questions FROM content_packages`).catch(() => ({ rows: [] }))
    ]);
    for (const row of qbRes.rows) {
      const blk = canonicalizeBlock(row.block);
      if (!blk) continue;
      for (const q of (Array.isArray(row.questions) ? row.questions : [])) {
        const id = String(q?.id || '').trim().toLowerCase();
        if (id && !byExact.has(id)) byExact.set(id, blk);
      }
    }
    for (const pkg of cpRes.rows) {
      const blk = canonicalizeBlock(pkg.block);
      if (!blk) continue;
      const pid = String(pkg.id || '').trim().toLowerCase();
      const mod = String(pkg.module || '').toUpperCase();
      if (mod === 'MAT' && pid) byMatPkg.set(pid, blk);
      if (mod === 'UPI' && pid) byUpiPkg.set(pid, blk);
      for (const q of (Array.isArray(pkg.questions) ? pkg.questions : [])) {
        const id = String(q?.id || '').trim().toLowerCase();
        if (!id) continue;
        if (mod === 'UPI') {
          if (!byExact.has(`upi:${id}`)) byExact.set(`upi:${id}`, blk);
        } else if (mod === 'MAT') {
          const mk = `mat:${pid}:${id}`.slice(0, 80);
          if (!byExact.has(mk)) byExact.set(mk, blk);
        } else if (!byExact.has(id)) {
          byExact.set(id, blk);
        }
      }
    }
    refIndexCache = { byExact, byMatPkg, byUpiPkg };
    refIndexAt = now;
    return refIndexCache;
  }

  async function resolveEventBlock(kind, ref, rawBlock) {
    if (isNonBlockXpEvent(kind, ref)) return null;
    const rl = String(ref || '').trim().toLowerCase();
    // 1. Strong deterministic ref match takes priority when ref unambiguously belongs to a block
    const patBlk = inferBlockFromRefPattern(rl);
    if (patBlk) return patBlk;
    const given = canonicalizeBlock(rawBlock);
    if (given) return given;
    // 2. Fallback to DB package/question ref index when client omitted block
    try {
      const idx = await getRefBlockIndex();
      if (idx.byExact.has(rl)) return idx.byExact.get(rl);
      if (rl.startsWith('mat:')) {
        const parts = rl.split(':');
        const pid = parts[1] === 'srv' ? parts[2] : parts[1];
        if (pid && idx.byMatPkg.has(pid)) return idx.byMatPkg.get(pid);
      }
      if (rl.startsWith('upi:server-upi-')) {
        const m = rl.match(/^upi:server-upi-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
        if (m && idx.byUpiPkg.has(m[1].toLowerCase())) return idx.byUpiPkg.get(m[1].toLowerCase());
      }
    } catch {}
    return null;
  }

  // Dipakai juga oleh duel (server) — idempoten per (user, kind, ref, hari), dengan upgrade jika nilai lebih tinggi (misal salah +5 -> benar +20).
  async function award(userId, kind, ref, amount, block = null) {
    await ensureBlockColumn();
    const a = cleanEvents([{ kind, ref, amount, block }]); if (!a.length) return 0;
    const used = (await db().query(`SELECT COALESCE(SUM(amount),0)::int AS n FROM xp_events WHERE user_id=$1 AND day=${DAY}`, [userId])).rows[0].n;
    const [e] = applyCap(a, used); if (!e) return 0;
    const resolvedBlock = await resolveEventBlock(e.kind, e.ref, e.block);
    const prevRow = await db().query(
      `SELECT amount FROM xp_events WHERE user_id=$1 AND kind=$2 AND ref=$3 AND day=${DAY}`,
      [userId, e.kind, e.ref]
    ).catch(() => ({ rows: [] }));
    const prevAmt = Number(prevRow.rows[0]?.amount) || 0;
    const r = await db().query(
      `INSERT INTO xp_events (user_id,kind,ref,amount,day,block) VALUES ($1,$2,$3,$4,${DAY},$5)
       ON CONFLICT (user_id,kind,ref,day) DO UPDATE
       SET amount = GREATEST(xp_events.amount, EXCLUDED.amount),
           block = COALESCE(NULLIF(xp_events.block, ''), EXCLUDED.block)
       WHERE EXCLUDED.amount > xp_events.amount
          OR (COALESCE(xp_events.block, '') = '' AND COALESCE(EXCLUDED.block, '') <> '')
       RETURNING amount`,
      [userId, e.kind, e.ref, e.amount, resolvedBlock]
    );
    if (r.rowCount) {
      const nextAmt = Number(r.rows[0].amount) || 0;
      const netDelta = Math.max(0, nextAmt - prevAmt);
      // 1v1 duel win/wager is also mirrored locally via claimDuelReward(); only add netDelta for server-only grants (e.g. per-question duel answers & multiplayer).
      const isClientMirroredDuelWin = e.kind === 'duel' && /:(win|wager)$/i.test(e.ref);
      const syncDelta = isClientMirroredDuelWin ? 0 : netDelta;
      syncLedgerXpToState(userId, '', syncDelta, 0).catch(() => {});
      maybeUnlock100kBadge(db(), userId, null, { pushFn: push }).catch(() => {});
    }
    return r.rowCount ? r.rows[0].amount : 0;
  }

  async function xp(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req); if (!limit(req, res, 60)) return;
    await ensureBlockColumn();
    const input = await body(req, 20000);
    const clientId = String(input.clientId || '').slice(0, 64);
    const events = cleanEvents(input.events);
    const used = (await db().query(`SELECT COALESCE(SUM(amount),0)::int AS n FROM xp_events WHERE user_id=$1 AND day=${DAY}`, [u.id])).rows[0].n;
    const capped = applyCap(events, used);
    let accepted = 0, gained = 0;
    for (const e of capped) {
      const resolvedBlock = await resolveEventBlock(e.kind, e.ref, e.block);
      const r = await db().query(
        `INSERT INTO xp_events (user_id,kind,ref,amount,day,block) VALUES ($1,$2,$3,$4,${DAY},$5)
         ON CONFLICT (user_id,kind,ref,day) DO UPDATE
         SET amount = GREATEST(xp_events.amount, EXCLUDED.amount),
             block = COALESCE(NULLIF(xp_events.block, ''), EXCLUDED.block)
         WHERE EXCLUDED.amount > xp_events.amount
            OR (COALESCE(xp_events.block, '') = '' AND COALESCE(EXCLUDED.block, '') <> '')
         RETURNING amount`,
        [u.id, e.kind, e.ref, e.amount, resolvedBlock]
      );
      if (r.rowCount) { accepted++; gained += r.rows[0].amount; }
    }
    const [w, xpAllTime] = await Promise.all([
      db().query(`SELECT COALESCE(SUM(e.amount),0)::int AS n
        FROM xp_events e
        WHERE e.user_id=$1 AND e.day >= ${WEEK}
          AND e.created_at > COALESCE(
            (SELECT b.baseline_at FROM xp_baselines b WHERE b.user_id=$1),
            '-infinity'::timestamptz
          )`, [u.id]),
      syncLedgerXpToState(u.id, clientId)
    ]);
    let unlocked100k = null;
    if (gained > 0 && !u.badge_100k_at) {
      try {
        const res100k = await maybeUnlock100kBadge(db(), u.id, xpAllTime || null, { pushFn: push });
        if (res100k.unlocked) unlocked100k = res100k;
      } catch {}
    }
    return json(res, 200, { ok: true, received: events.length, accepted, gained, weekly: w.rows[0].n, xpAllTime, ...(unlocked100k ? { unlocked100k } : {}) });
  }

  async function resolveBlockRefsAndPatterns(blockParam) {
    const aliases = BLOCK_ALIASES[blockParam] || [blockParam];
    const patterns = new Set(BLOCK_PATTERNS[aliases[0]] || BLOCK_PATTERNS[blockParam] || [blockParam.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-%']);
    const exactRefs = new Set();
    const bankIds = new Set();

    const [qbRes, cpRes] = await Promise.all([
      db().query(
        `SELECT id, questions FROM question_banks
          WHERE UPPER(REGEXP_REPLACE(REPLACE(COALESCE(block,''), '_', ' '), '^BLOK\\s+', '', 'i')) = ANY($1::text[])`,
        [aliases]
      ).catch(() => ({ rows: [] })),
      db().query(
        `SELECT id, module, title, questions FROM content_packages
          WHERE UPPER(REGEXP_REPLACE(REPLACE(COALESCE(block,''), '_', ' '), '^BLOK\\s+', '', 'i')) = ANY($1::text[])`,
        [aliases]
      ).catch(() => ({ rows: [] }))
    ]);

    for (const row of qbRes.rows) {
      if (row.id) bankIds.add(String(row.id).trim().toLowerCase());
      const qs = Array.isArray(row.questions) ? row.questions : [];
      for (const q of qs) {
        const id = String(q?.id || '').trim().toLowerCase();
        if (id) exactRefs.add(id);
      }
    }
    for (const pkg of cpRes.rows) {
      const pid = String(pkg.id || '').trim();
      const mod = String(pkg.module || '').toUpperCase();
      const titleLow = String(pkg.title || '').trim().toLowerCase();
      if (mod === 'UAB' && pid) {
        bankIds.add(`server-uab-${pid.toLowerCase()}`);
        patterns.add(`server-uab-${pid.toLowerCase()}-%`);
      }
      if (mod === 'UPI' && pid) {
        patterns.add(`upi:server-upi-${pid.toLowerCase()}-%`);
        patterns.add(`upi:${pid.toLowerCase()}:%`);
      }
      if (mod === 'MAT' && pid) {
        patterns.add(`mat:${pid.toLowerCase()}:%`);
        patterns.add(`mat:srv:${pid.toLowerCase()}:%`);
        if (titleLow) patterns.add(`mat:${titleLow.slice(0, 40)}:%`);
      }
      const qs = Array.isArray(pkg.questions) ? pkg.questions : [];
      for (const q of qs) {
        const id = String(q?.id || '').trim().toLowerCase();
        if (!id) continue;
        if (mod === 'UPI') exactRefs.add(`upi:${id}`);
        else if (mod === 'MAT') exactRefs.add(`mat:${pid.toLowerCase()}:${id}`.slice(0, 80));
        else exactRefs.add(id);
      }
    }

    return { aliases, bankIds, exactRefSet: exactRefs, exactRefs: [...exactRefs], patterns: [...patterns] };
  }

  function compileLikeRegex(patterns) {
    return patterns.map(p => {
      const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*');
      return new RegExp(`^${esc}$`, 'i');
    });
  }

  async function leaderboard(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureBlockColumn();
    await ensure100kBadgeColumn(db());
    const LB_ROLE_FILTER = `(u.role IN ('student','helper','donator') OR (u.role='admin' AND COALESCE(u.show_in_leaderboard, false)=true))`;
    const LB_ROLE_FILTER_U2 = `(u2.role IN ('student','helper','donator') OR (u2.role='admin' AND COALESCE(u2.show_in_leaderboard, false)=true))`;
    const reqUrl = new URL(req.url, 'https://x');
    const blockParam = String(reqUrl.searchParams.get('block') || '').trim().replace(/_/g, ' ').replace(/^BLOK\s+/i, '').toUpperCase();
    if (blockParam) {
      const { aliases, bankIds, exactRefSet, exactRefs, patterns } = await resolveBlockRefsAndPatterns(blockParam);
      const regexes = compileLikeRegex(patterns);

      const [evRes, qsRes, attRes] = await Promise.all([
        db().query(
          `SELECT u.id, u.name, u.username, u.role, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, (u.avatar_url IS NOT NULL) AS avatar_url, u.chat_avatar_deco, CASE WHEN u.chat_banner_url LIKE 'preset:%' THEN u.chat_banner_url WHEN u.chat_banner_url IS NOT NULL THEN 'custom' ELSE NULL END AS chat_banner_url, u.chat_name_color, u.updated_at, SUM(e.amount)::int AS xp_block
             FROM xp_events e
             JOIN users u ON u.id=e.user_id
            WHERE ${LB_ROLE_FILTER}
              AND e.kind NOT IN ('userbank','duel','quest')
              AND LOWER(e.ref) NOT LIKE 'duel-local:%'
              AND LOWER(e.ref) NOT LIKE 'bl:%'
              AND LOWER(e.ref) NOT LIKE 'igd2:%'
              AND LOWER(e.ref) NOT LIKE 'rl:%'
              AND LOWER(e.ref) NOT LIKE 'quest:%'
              AND (
                UPPER(REGEXP_REPLACE(REPLACE(COALESCE(e.block,''), '_', ' '), '^BLOK\\s+', '', 'i')) = ANY($1::text[])
                OR (
                  COALESCE(e.block,'') = ''
                  AND (
                    (cardinality($2::text[]) > 0 AND LOWER(e.ref) = ANY($2::text[]))
                    OR LOWER(e.ref) LIKE ANY($3::text[])
                  )
                )
              )
            GROUP BY u.id, u.name, u.username, u.role, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, u.avatar_url, u.chat_avatar_deco, u.chat_banner_url, u.chat_name_color, u.updated_at
            HAVING SUM(e.amount) > 0`,
          [aliases, exactRefs, patterns]
        ),
        db().query(
          `SELECT u.id, u.name, u.username, u.role, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, (u.avatar_url IS NOT NULL) AS avatar_url, u.chat_avatar_deco, CASE WHEN u.chat_banner_url LIKE 'preset:%' THEN u.chat_banner_url WHEN u.chat_banner_url IS NOT NULL THEN 'custom' ELSE NULL END AS chat_banner_url, u.chat_name_color, u.updated_at, x.state->'gaster_v22_question_performance'->>'value' AS qstats
             FROM users u
             JOIN learning_states x ON x.user_id=u.id
            WHERE ${LB_ROLE_FILTER}
              AND x.state ? 'gaster_v22_question_performance'`
        ).catch(() => ({ rows: [] })),
        db().query(
          `SELECT u.id, u.name, u.username, u.role, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, (u.avatar_url IS NOT NULL) AS avatar_url, u.chat_avatar_deco, CASE WHEN u.chat_banner_url LIKE 'preset:%' THEN u.chat_banner_url WHEN u.chat_banner_url IS NOT NULL THEN 'custom' ELSE NULL END AS chat_banner_url, u.chat_name_color, u.updated_at,
                  SUM(a.score * 20 + GREATEST(0, a.total - a.score) * 5)::int AS xp_att
             FROM quiz_attempts a
             JOIN users u ON u.id=a.user_id
            WHERE ${LB_ROLE_FILTER}
              AND UPPER(REGEXP_REPLACE(REPLACE(COALESCE(a.block,''), '_', ' '), '^BLOK\\s+', '', 'i')) = ANY($1::text[])
            GROUP BY u.id, u.name, u.username, u.role, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, u.avatar_url, u.chat_avatar_deco, u.chat_banner_url, u.chat_name_color, u.updated_at
            HAVING SUM(a.total) > 0`,
          [aliases]
        ).catch(() => ({ rows: [] }))
      ]);

      const byUser = new Map();
      const ensureUser = r => {
        if (!byUser.has(r.id)) byUser.set(r.id, { id: r.id, name: r.name, username: r.username, xp100k: is100kBadgeVisible(r), championBlocks: cleanChampionBlocks(r.champion_blocks), avatarUrl: userAvatarUrl(r), avatarDeco: userDecoUrl(r), bannerUrl: userBannerUrl(r), nameColor: userNameColor(r), ev: 0, qs: 0, att: 0 });
        return byUser.get(r.id);
      };
      for (const r of evRes.rows) ensureUser(r).ev = Number(r.xp_block) || 0;
      for (const r of attRes.rows) ensureUser(r).att = Number(r.xp_att) || 0;
      for (const r of qsRes.rows) {
        if (!r.qstats) continue;
        let parsed;
        try { parsed = JSON.parse(r.qstats); } catch { continue; }
        if (!parsed || typeof parsed !== 'object') continue;
        let sum = 0;
        for (const [qid, st] of Object.entries(parsed)) {
          if (!st || typeof st !== 'object') continue;
          const b = String(st.bank || '').trim().toLowerCase();
          const ql = String(qid || '').trim().toLowerCase();
          const match = (b && bankIds.has(b)) || exactRefSet.has(ql) || regexes.some(rx => rx.test(ql));
          if (!match) continue;
          const cor = Math.max(0, Number(st.correct) || 0);
          const wrg = Math.max(0, Number(st.wrong) || 0);
          sum += cor * 20 + wrg * 5;
        }
        if (sum > 0) ensureUser(r).qs = sum;
      }

      const rankings = [...byUser.values()]
        .map(x => ({ id: x.id, name: x.name, username: x.username, xp100k: Boolean(x.xp100k), championBlocks: x.championBlocks || [], avatarUrl: x.avatarUrl, avatarDeco: x.avatarDeco, bannerUrl: x.bannerUrl, nameColor: x.nameColor, xpBlock: Math.max(x.ev, x.qs, x.att) }))
        .filter(x => x.xpBlock > 0)
        .sort((a, b) => (b.xpBlock - a.xpBlock) || a.name.localeCompare(b.name, 'id'))
        .slice(0, 20)
        .map((row, i) => ({ rank: i + 1, ...row }));

      return json(res, 200, { block: blockParam, me: u.id, rankings });
    }
    const weekly = `COALESCE(w.xp,0)`;
    const allTimeSql = buildAllTimeXpSql({ userCol: 'u.id' });
    const allTime = allTimeSql.expr;
    const weeklyJoinU = `LEFT JOIN (
           SELECT e.user_id, SUM(e.amount) AS xp
             FROM xp_events e
            WHERE e.day >= ${WEEK}
              AND ${xpLedgerFilter('e')}
              AND e.created_at > COALESCE(
                (SELECT b1.baseline_at FROM xp_baselines b1 WHERE b1.user_id=e.user_id),
                '-infinity'::timestamptz
              )
            GROUP BY e.user_id
         ) w ON w.user_id=u.id`;
    const [r, rAll] = await Promise.all([
      db().query(
        `SELECT u.id, u.name, u.username, u.role, (u.avatar_url IS NOT NULL) AS avatar_url, u.chat_avatar_deco, CASE WHEN u.chat_banner_url LIKE 'preset:%' THEN u.chat_banner_url WHEN u.chat_banner_url IS NOT NULL THEN 'custom' ELSE NULL END AS chat_banner_url, u.chat_name_color, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, u.updated_at,
                (${weekly})::int AS xp_weekly,
                ${allTime}::int AS xp_all,
                ${allTimeSql.stateNum}::int AS xp_state,
                ${WEEK}::text AS week
           FROM users u
           ${weeklyJoinU}
           ${allTimeSql.joins}
          WHERE ${LB_ROLE_FILTER}
          ORDER BY xp_weekly DESC, xp_all DESC, u.name ASC LIMIT 20`
      ),
      db().query(
        `SELECT u.id, u.name, u.username, u.role, (u.avatar_url IS NOT NULL) AS avatar_url, u.chat_avatar_deco, CASE WHEN u.chat_banner_url LIKE 'preset:%' THEN u.chat_banner_url WHEN u.chat_banner_url IS NOT NULL THEN 'custom' ELSE NULL END AS chat_banner_url, u.chat_name_color, u.badge_100k_at, u.badge_100k_visible, u.champion_blocks, u.updated_at,
                (${weekly})::int AS xp_weekly,
                ${allTime}::int AS xp_all,
                ${allTimeSql.stateNum}::int AS xp_state
           FROM users u
           ${weeklyJoinU}
           ${allTimeSql.joins}
          WHERE ${LB_ROLE_FILTER}
          ORDER BY xp_all DESC, xp_weekly DESC, u.name ASC LIMIT 20`
      )
    ]);
    const meRow = r.rows.findIndex(x => x.id === u.id);
    const meAllRow = rAll.rows.findIndex(x => x.id === u.id);
    let myRank = meRow >= 0 ? meRow + 1 : null;
    let myRankAllTime = meAllRow >= 0 ? meAllRow + 1 : null;
    let myWeekly = meRow >= 0 ? Number(r.rows[meRow].xp_weekly) || 0 : (meAllRow >= 0 ? Number(rAll.rows[meAllRow].xp_weekly) || 0 : 0);
    let myAllTime = meAllRow >= 0 ? Number(rAll.rows[meAllRow].xp_all) || 0 : (meRow >= 0 ? Number(r.rows[meRow].xp_all) || 0 : 0);
    let myStateXp = meAllRow >= 0 ? Number(rAll.rows[meAllRow].xp_state) || 0 : (meRow >= 0 ? Number(r.rows[meRow].xp_state) || 0 : 0);
    const meIncluded = u.role === 'student' || u.role === 'helper' || u.role === 'donator' || (u.role === 'admin' && Boolean(u.show_in_leaderboard));
    if (meRow < 0 || meAllRow < 0) {
      const allTimeU2 = buildAllTimeXpSql({ userCol: 'u2.id' });
      const m = await db().query(
        `WITH scores AS (
           SELECT u2.id,
             COALESCE(w.xp,0)::int AS xp_weekly,
             ${allTimeU2.expr}::int AS xp_all,
             ${allTimeU2.stateNum}::int AS xp_state,
             (${LB_ROLE_FILTER_U2}) AS in_lb
           FROM users u2
           LEFT JOIN (
             SELECT e.user_id, SUM(e.amount) AS xp
             FROM xp_events e
             WHERE e.day >= ${WEEK}
               AND ${xpLedgerFilter('e')}
               AND e.created_at > COALESCE(
                 (SELECT b1.baseline_at FROM xp_baselines b1 WHERE b1.user_id=e.user_id),
                 '-infinity'::timestamptz
               )
             GROUP BY e.user_id
           ) w ON w.user_id=u2.id
           ${allTimeU2.joins}
           WHERE (${LB_ROLE_FILTER_U2}) OR u2.id = $1
         )
         SELECT COALESCE((SELECT xp_weekly FROM scores WHERE id=$1),0)::int AS xp_weekly,
                COALESCE((SELECT xp_all FROM scores WHERE id=$1),0)::int AS xp_all,
                COALESCE((SELECT xp_state FROM scores WHERE id=$1),0)::int AS xp_state,
                (SELECT COUNT(*)::int FROM scores s
                  WHERE s.in_lb
                    AND (s.xp_weekly > COALESCE((SELECT xp_weekly FROM scores WHERE id=$1),0)
                     OR (s.xp_weekly = COALESCE((SELECT xp_weekly FROM scores WHERE id=$1),0)
                         AND s.xp_all > COALESCE((SELECT xp_all FROM scores WHERE id=$1),0)))) AS ahead_weekly,
                (SELECT COUNT(*)::int FROM scores s
                  WHERE s.in_lb
                    AND (s.xp_all > COALESCE((SELECT xp_all FROM scores WHERE id=$1),0)
                     OR (s.xp_all = COALESCE((SELECT xp_all FROM scores WHERE id=$1),0)
                         AND s.xp_weekly > COALESCE((SELECT xp_weekly FROM scores WHERE id=$1),0)))) AS ahead_all`,
        [u.id]
      );
      const mr = m.rows[0] || {};
      myWeekly = Number(mr.xp_weekly) || 0;
      myAllTime = Number(mr.xp_all) || 0;
      myStateXp = Number(mr.xp_state) || 0;
      if (meIncluded) {
        if (meRow < 0) myRank = (Number(mr.ahead_weekly) || 0) + 1;
        if (meAllRow < 0) myRankAllTime = (Number(mr.ahead_all) || 0) + 1;
      }
    }
    if (myAllTime > myStateXp) {
      syncLedgerXpToState(u.id, '', 0, myAllTime).catch(() => {});
    }
    const rowBadgeVisible = row => is100kBadgeVisible({
      role: row.role,
      badge_100k_at: row.badge_100k_at || (row.xp_all >= XP_100K_THRESHOLD ? true : null),
      badge_100k_visible: row.badge_100k_visible
    });
    return json(res, 200, {
      week: r.rows[0]?.week || '', me: u.id, myRank, myRankAllTime,
      myWeekly, myAllTime,
      rankings: r.rows.map((row, i) => ({
        rank: i + 1, id: row.id, name: row.name, username: row.username, avatarUrl: userAvatarUrl(row), avatarDeco: userDecoUrl(row), bannerUrl: userBannerUrl(row), nameColor: userNameColor(row),
        xp100k: rowBadgeVisible(row),
        championBlocks: cleanChampionBlocks(row.champion_blocks),
        xpWeekly: row.xp_weekly, xpAllTime: row.xp_all
      })),
      rankingsAllTime: rAll.rows.map((row, i) => ({
        rank: i + 1, id: row.id, name: row.name, username: row.username, avatarUrl: userAvatarUrl(row), avatarDeco: userDecoUrl(row), bannerUrl: userBannerUrl(row), nameColor: userNameColor(row),
        xp100k: rowBadgeVisible(row),
        championBlocks: cleanChampionBlocks(row.champion_blocks),
        xpWeekly: row.xp_weekly, xpAllTime: row.xp_all
      }))
    });
  }
  return { xp, leaderboard, award };
}
