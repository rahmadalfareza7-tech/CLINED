import { getPool, json, fail, origin, body, limit } from './http.mjs';
import { ensureCardStatesTable } from './cards.mjs';
import { buildAllTimeXpSql } from './xp-milestone.mjs';
import { onlineUserIds, push } from './stream.mjs';
import { pushToUsers } from './notify.mjs';
import {
  cleanItemKeyList,
  deterministicDefaultPresetForUser,
  enforceUnlockedConfig,
  getCatalogItem,
  sanitizeCharacterConfig,
  validateCharacterPurchase,
} from './character-logic.mjs';

let ensured = false;
export async function ensureUserCharactersTable() {
  if (ensured) return;
  await getPool().query(`CREATE TABLE IF NOT EXISTS user_characters (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    owned_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    granted_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  ensured = true;
}

function parseStreakCount(stateJson) {
  try {
    const raw = stateJson?.gaster_daily_streak_v1?.value;
    if (!raw) return 0;
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const direct = Number(obj?.streak ?? obj?.current ?? obj?.best ?? 0);
    if (Number.isFinite(direct) && direct > 0) return Math.floor(direct);
    if (obj && typeof obj.counts === 'object') {
      return Object.values(obj.counts).filter(n => Number(n) >= 5).length;
    }
    return 0;
  } catch {
    return 0;
  }
}

async function loadUserProgression(q, userId) {
  let xp = 0;
  let streak = 0;
  let diamonds = 0;
  try {
    const xpSql = buildAllTimeXpSql({ userCol: 'u.id' });
    const r = await q.query(
      `SELECT ${xpSql.expr} AS xp, x.state AS learning_state, COALESCE(cs.diamonds, 0) AS diamonds
         FROM users u
         ${xpSql.joins}
         LEFT JOIN user_card_states cs ON cs.user_id = u.id
        WHERE u.id = $1`,
      [userId]
    );
    if (r.rowCount) {
      xp = Math.max(0, Number(r.rows[0].xp) || 0);
      streak = parseStreakCount(r.rows[0].learning_state);
      diamonds = Math.max(0, Number(r.rows[0].diamonds) || 0);
    }
  } catch {
    // Graceful fallback if optional tables are empty in minimal DB setups
    try {
      const r = await q.query('SELECT diamonds FROM user_card_states WHERE user_id=$1', [userId]);
      if (r.rowCount) diamonds = Math.max(0, Number(r.rows[0].diamonds) || 0);
    } catch {}
  }
  return { xp, streak, diamonds };
}

export async function characterApi(req, res, u, sub = '') {
  if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
  await ensureUserCharactersTable();
  await ensureCardStatesTable();
  const db = getPool();
  const isAdmin = u.role === 'admin' || u.role === 'developer';

  // GET /api/character/member?username=... — public display of another member's equipped character
  if (sub === '/member' && req.method === 'GET') {
    if (!limit(req, res, 120)) return;
    let username = '';
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      username = String(parsed.searchParams.get('username') || '').trim().replace(/^@+/, '').toLowerCase();
    } catch {}
    if (!username) return fail(res, 400, 'Username wajib diisi.');
    const r = await db.query(
      `SELECT u.id, u.name, u.username, u.role, uc.config
         FROM users u
         LEFT JOIN user_characters uc ON uc.user_id = u.id
        WHERE LOWER(u.username) = $1
        LIMIT 1`,
      [username]
    );
    if (!r.rowCount) return fail(res, 404, 'Member tidak ditemukan.');
    const row = r.rows[0];
    const rowIsAdmin = row.role === 'admin' || row.role === 'developer';
    const rawCfg = row.config && typeof row.config === 'object' && Object.keys(row.config).length
      ? row.config
      : deterministicDefaultPresetForUser(row.id || row.username);
    const safeCfg = sanitizeCharacterConfig(rawCfg);
    let skinItem = getCatalogItem(`skin:${safeCfg.skin}`);
    if (!skinItem || (skinItem.adminOnly && !rowIsAdmin)) {
      const fallbackCfg = deterministicDefaultPresetForUser(row.id || row.username);
      skinItem = getCatalogItem(`skin:${fallbackCfg.skin}`);
    }
    const bdItem = getCatalogItem(`backdrop:${safeCfg.backdrop}`);
    return json(res, 200, {
      ok: true,
      username: row.username,
      character: skinItem?.character || 'tobi',
      skin: skinItem?.id || 'tobi_00_default',
      skinName: skinItem?.name || 'Default',
      image: skinItem?.image || 'assets/characters/skins/01_tobi_anak_laki_laki/tobi_00_default.png',
      backdropBg: bdItem?.bg || '#FFF8EE',
      exclusive: Boolean(skinItem?.exclusive),
      adminOnly: Boolean(skinItem?.adminOnly),
      donorOnly: Boolean(skinItem?.donorOnly),
    });
  }

  // GET /api/character/online — live online users + their equipped character skins for BLOK River walkers
  if (sub === '/online' && req.method === 'GET') {
    if (!limit(req, res, 60)) return;
    const rawIds = onlineUserIds();
    const idSet = new Set(rawIds.filter(Boolean));
    idSet.add(u.id);
    const ids = [...idSet].slice(0, 60);

    const r = await db.query(
      `SELECT u.id, u.name, u.username, u.role, uc.config
         FROM users u
         LEFT JOIN user_characters uc ON uc.user_id = u.id
        WHERE u.id = ANY($1::uuid[])
        LIMIT 60`,
      [ids]
    );

    const walkers = r.rows.map(row => {
      const rowIsAdmin = row.role === 'admin' || row.role === 'developer';
      const rawCfg = row.config && typeof row.config === 'object' && Object.keys(row.config).length
        ? row.config
        : deterministicDefaultPresetForUser(row.id || row.username);
      const safeCfg = sanitizeCharacterConfig(rawCfg);
      let skinItem = getCatalogItem(`skin:${safeCfg.skin}`);
      if (!skinItem || (skinItem.adminOnly && !rowIsAdmin)) {
        const fallbackCfg = deterministicDefaultPresetForUser(row.id || row.username);
        skinItem = getCatalogItem(`skin:${fallbackCfg.skin}`);
      }
      return {
        id: row.id,
        name: String(row.name || row.username || 'Member').trim().slice(0, 32),
        username: String(row.username || '').trim().slice(0, 24),
        isAdmin: rowIsAdmin,
        isSelf: row.id === u.id,
        skin: skinItem?.id || 'tobi_00_default',
        image: skinItem?.image || 'assets/characters/skins/01_tobi_anak_laki_laki/tobi_00_default.png',
        aura: safeCfg.aura || 'none',
      };
    });

    // Prioritize self first, then admins, then others; cap at 16 for clean visual density
    walkers.sort((a, b) => {
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
      return a.name.localeCompare(b.name, 'id');
    });

    return json(res, 200, {
      ok: true,
      totalOnline: idSet.size,
      walkers: walkers.slice(0, 16),
    });
  }

  // GET /api/character
  if ((sub === '' || sub === '/') && req.method === 'GET') {
    const [charRes, prog] = await Promise.all([
      db.query('SELECT config, owned_items, granted_items, updated_at FROM user_characters WHERE user_id=$1', [u.id]),
      loadUserProgression(db, u.id),
    ]);
    const row = charRes.rows[0];
    const ownedItems = cleanItemKeyList(row?.owned_items);
    const grantedItems = cleanItemKeyList(row?.granted_items);
    const rawCfg = row?.config && Object.keys(row.config).length
      ? row.config
      : deterministicDefaultPresetForUser(u.id || u.username);
    const { config } = enforceUnlockedConfig(rawCfg, { ownedItems, grantedItems, xp: prog.xp, streak: prog.streak, isAdmin });
    return json(res, 200, {
      ok: true,
      config,
      ownedItems,
      grantedItems,
      diamonds: prog.diamonds,
      xp: prog.xp,
      streak: prog.streak,
      isAdmin,
      updatedAt: row?.updated_at || null,
    });
  }

  // PUT /api/character — save customized character config (server-verified unlocks)
  if ((sub === '' || sub === '/') && (req.method === 'PUT' || req.method === 'POST')) {
    origin(req);
    if (!limit(req, res, 60)) return;
    const input = await body(req, 16_000);
    const clientXp = Math.max(0, Number(input?.clientXp) || 0);
    const clientStreak = Math.max(0, Number(input?.clientStreak) || 0);

    const [charRes, prog] = await Promise.all([
      db.query('SELECT owned_items, granted_items FROM user_characters WHERE user_id=$1', [u.id]),
      loadUserProgression(db, u.id),
    ]);
    const ownedItems = cleanItemKeyList(charRes.rows[0]?.owned_items);
    const grantedItems = cleanItemKeyList(charRes.rows[0]?.granted_items);
    // Trust server XP/streak primarily, with tiny guard for unsynced local streak/xp only if server had 0
    const effectiveXp = Math.max(prog.xp, Math.min(clientXp, prog.xp + 250));
    const effectiveStreak = Math.max(prog.streak, Math.min(clientStreak, prog.streak + 1));

    const { config, lockedReasons } = enforceUnlockedConfig(input?.config || input, {
      ownedItems,
      grantedItems,
      xp: effectiveXp,
      streak: effectiveStreak,
      isAdmin,
    });

    if (lockedReasons.length > 0) {
      return fail(res, 403, 'Beberapa kostum/aksesoris masih terkunci. Buka dulu dengan Diamond atau capai target XP/Streak.');
    }

    const saved = await db.query(
      `INSERT INTO user_characters (user_id, config, owned_items, granted_items, updated_at)
       VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET
         config = EXCLUDED.config,
         updated_at = now()
       RETURNING config, owned_items, granted_items, updated_at`,
      [u.id, JSON.stringify(config), JSON.stringify(ownedItems), JSON.stringify(grantedItems)]
    );

    try { push(u.id, 'character_updated', { skin: saved.rows[0]?.config?.skin || '', reason: 'equip', at: Date.now() }); } catch {}

    return json(res, 200, {
      ok: true,
      config: saved.rows[0].config,
      ownedItems: cleanItemKeyList(saved.rows[0].owned_items),
      grantedItems: cleanItemKeyList(saved.rows[0].granted_items),
      diamonds: prog.diamonds,
      updatedAt: saved.rows[0].updated_at,
    });
  }

  // POST /api/character/buy — atomic Diamond deduction + unlock
  if (sub === '/buy' && req.method === 'POST') {
    origin(req);
    if (!limit(req, res, 30)) return;
    const input = await body(req, 8_000);
    const itemKey = String(input?.itemKey || '').trim();
    if (!getCatalogItem(itemKey)) return fail(res, 400, 'Item kostum tidak valid.');

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const csRes = await client.query('SELECT diamonds FROM user_card_states WHERE user_id=$1 FOR UPDATE', [u.id]);
      const curDiamonds = csRes.rowCount ? Math.max(0, Number(csRes.rows[0].diamonds) || 0) : 0;

      const chRes = await client.query('SELECT config, owned_items, granted_items FROM user_characters WHERE user_id=$1 FOR UPDATE', [u.id]);
      const ownedItems = cleanItemKeyList(chRes.rows[0]?.owned_items);
      const grantedItems = cleanItemKeyList(chRes.rows[0]?.granted_items);
      const prog = await loadUserProgression(client, u.id);

      const check = validateCharacterPurchase(itemKey, {
        diamonds: curDiamonds,
        ownedItems,
        grantedItems,
        xp: prog.xp,
        streak: prog.streak,
        isAdmin,
      });
      if (!check.ok) {
        await client.query('ROLLBACK');
        return fail(res, 400, check.error);
      }

      const nextOwned = [...ownedItems, check.item.itemKey];
      await client.query(
        `UPDATE user_card_states SET diamonds=$1, updated_at=now() WHERE user_id=$2`,
        [check.nextDiamonds, u.id]
      );

      const baseCfg = chRes.rows[0]?.config && Object.keys(chRes.rows[0].config).length
        ? chRes.rows[0].config
        : deterministicDefaultPresetForUser(u.id || u.username);

      await client.query(
        `INSERT INTO user_characters (user_id, config, owned_items, granted_items, updated_at)
         VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, now())
         ON CONFLICT (user_id) DO UPDATE SET
           owned_items = EXCLUDED.owned_items,
           updated_at = now()`,
        [u.id, JSON.stringify(baseCfg), JSON.stringify(nextOwned), JSON.stringify(grantedItems)]
      );
      await client.query('COMMIT');

      try { push(u.id, 'cards_updated', { diamonds: check.nextDiamonds, reason: 'character-buy', at: Date.now() }); } catch {}
      try { push(u.id, 'character_updated', { itemKey: check.item.itemKey, reason: 'buy', at: Date.now() }); } catch {}
      return json(res, 200, {
        ok: true,
        itemKey: check.item.itemKey,
        diamonds: check.nextDiamonds,
        ownedItems: nextOwned,
        grantedItems,
      });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  return fail(res, 405, 'Method atau endpoint tidak didukung.');
}

export async function adminCharacterApi(req, res, u, sub = '') {
  if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
  if (u.role !== 'admin' && u.role !== 'developer') return fail(res, 403, 'Akses admin diperlukan.');
  await ensureUserCharactersTable();
  const db = getPool();

  // GET /api/admin/character/grants — list users who have admin-granted costumes
  if ((sub === '/grants' || sub === '' || sub === '/') && req.method === 'GET') {
    const r = await db.query(
      `SELECT u.username, u.name, uc.granted_items, uc.updated_at
         FROM user_characters uc
         JOIN users u ON u.id = uc.user_id
        WHERE jsonb_array_length(COALESCE(uc.granted_items, '[]'::jsonb)) > 0
        ORDER BY uc.updated_at DESC
        LIMIT 100`
    );
    return json(res, 200, {
      ok: true,
      grants: r.rows.map(row => ({
        username: row.username,
        name: row.name,
        grantedItems: cleanItemKeyList(row.granted_items),
        updatedAt: row.updated_at,
      })),
    });
  }

  // POST /api/admin/character/grant — grant or revoke a costume item to a specific username
  if (sub === '/grant' && req.method === 'POST') {
    origin(req);
    if (!limit(req, res, 40)) return;
    const input = await body(req, 8_000);
    const username = String(input?.username || '').trim().replace(/^@+/, '').toLowerCase();
    const itemKey = String(input?.itemKey || '').trim();
    const action = input?.action === 'revoke' ? 'revoke' : 'grant';

    if (!username) return fail(res, 400, 'Username tujuan wajib diisi.');
    const item = getCatalogItem(itemKey);
    if (!item) return fail(res, 400, 'Item kostum tidak ditemukan.');
    if (item.adminOnly) return fail(res, 400, 'Karakter eksklusif ini khusus Admin dan tidak dapat diberikan ke user lain.');

    const target = await db.query('SELECT id, username, name FROM users WHERE LOWER(username)=$1 LIMIT 1', [username]);
    if (!target.rowCount) return fail(res, 404, `User @${username} tidak ditemukan.`);
    const tu = target.rows[0];

    const cur = await db.query('SELECT config, owned_items, granted_items FROM user_characters WHERE user_id=$1', [tu.id]);
    const existingGranted = cleanItemKeyList(cur.rows[0]?.granted_items);
    const existingOwned = cleanItemKeyList(cur.rows[0]?.owned_items);
    const baseCfg = cur.rows[0]?.config && Object.keys(cur.rows[0].config).length
      ? cur.rows[0].config
      : deterministicDefaultPresetForUser(tu.id || tu.username);

    const nextGranted = action === 'revoke'
      ? existingGranted.filter(k => k !== item.itemKey)
      : [...new Set([...existingGranted, item.itemKey])];

    await db.query(
      `INSERT INTO user_characters (user_id, config, owned_items, granted_items, updated_at)
       VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET
         granted_items = EXCLUDED.granted_items,
         updated_at = now()`,
      [tu.id, JSON.stringify(baseCfg), JSON.stringify(existingOwned), JSON.stringify(nextGranted)]
    );

    if (action === 'grant') {
      pushToUsers(tu.id, {
        title: '🎁 Hadiah Karakter/Kostum Baru!',
        body: `Admin memberikan "${item.name}" ke akun kamu. Cek Studio Karakter sekarang!`,
        tag: `clined-char-grant-${item.itemKey}`,
        url: './app.html',
      }).catch(() => {});
    }
    try { push(tu.id, 'character_updated', { itemKey: item.itemKey, action, reason: 'admin-grant', at: Date.now() }); } catch {}

    return json(res, 200, {
      ok: true,
      action,
      username: tu.username,
      name: tu.name,
      itemKey: item.itemKey,
      itemName: item.name,
      grantedItems: nextGranted,
    });
  }

  return fail(res, 405, 'Method tidak diizinkan.');
}
