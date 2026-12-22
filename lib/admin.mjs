import { randomUUID } from 'node:crypto';
import { getPool, json, fail, origin, body, publicUser } from './http.mjs';
import { cleanDataset, cleanItemKey, cleanPatch, canEditResep } from './resep-logic.mjs';
import { dropUser, isOnline, onlineUserIds, push, broadcast } from './stream.mjs';
import { pushToUsers } from './notify.mjs';
import { generateResetCode, hashResetCode, RESET_CODE_TTL_MINUTES } from './reset-code.mjs';
import { ensureCardStatesTable } from './cards.mjs';
import { parseDiamondGrantAmount, cleanDiamondGrantNote, MAX_DIAMOND_BALANCE, MAX_DIAMOND_GRANT } from './diamond-grant.mjs';
import { cleanChampionBlocks, ensureChampionColumn } from './champion-tags.mjs';
import { buildAllTimeXpSql } from './xp-milestone.mjs';
import { cleanBankOrderBlock, cleanBankOrderIds } from './bank-order.mjs';

const publicBankCache = new Map();
const PUBLIC_BANK_CACHE_MS = 5 * 60 * 1000;
const PUBLIC_BANK_CACHE_MAX = 20;
export function invalidatePublicBankCache(id) { publicBankCache.delete(String(id || '')); }

async function ensureDeletedSeedBanksTable() {
  await getPool().query(`CREATE TABLE IF NOT EXISTS deleted_seed_banks (
    id TEXT PRIMARY KEY,
    deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
}

let blockBankOrdersEnsured = false;
async function ensureBlockBankOrdersTable() {
  if (blockBankOrdersEnsured) return;
  await getPool().query(`CREATE TABLE IF NOT EXISTS block_bank_orders (
    block TEXT PRIMARY KEY,
    bank_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  blockBankOrdersEnsured = true;
}

async function getAllBlockBankOrders() {
  await ensureBlockBankOrdersTable();
  const r = await getPool().query('SELECT block, bank_ids FROM block_bank_orders');
  const map = {};
  for (const row of r.rows) {
    const blk = cleanBankOrderBlock(row.block);
    const ids = cleanBankOrderIds(row.bank_ids);
    if (blk && ids && ids.length) map[blk] = ids;
  }
  return map;
}

export async function adminBanks(req, res, path, u) {
  if (!u || !['admin', 'helper'].includes(u.role)) return fail(res, 403, 'Akses admin diperlukan.');
  if (path === '/order') {
    if (req.method === 'GET') {
      const orders = await getAllBlockBankOrders();
      return json(res, 200, { ok: true, orders });
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      if (u.role !== 'admin') return fail(res, 403, 'Hanya admin yang dapat mengubah urutan bank soal.');
      origin(req);
      const input = await body(req, 64_000);
      const block = cleanBankOrderBlock(input?.block);
      if (!block) return fail(res, 400, 'Kode blok tidak valid.');
      const bankIds = cleanBankOrderIds(input?.bankIds);
      if (bankIds === null) return fail(res, 400, 'Daftar urutan bankIds harus berupa array.');
      await ensureBlockBankOrdersTable();
      if (!bankIds.length) {
        await getPool().query('DELETE FROM block_bank_orders WHERE block = $1', [block]);
      } else {
        await getPool().query(
          `INSERT INTO block_bank_orders (block, bank_ids, updated_by, updated_at)
           VALUES ($1, $2::jsonb, $3, now())
           ON CONFLICT (block) DO UPDATE SET
             bank_ids = EXCLUDED.bank_ids,
             updated_by = EXCLUDED.updated_by,
             updated_at = now()`,
          [block, JSON.stringify(bankIds), u.id]
        );
      }
      await getPool().query(
        'INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)',
        [randomUUID(), u.id, 'admin_reorder_banks', JSON.stringify({ block, count: bankIds.length })]
      ).catch(() => {});
      try {
        broadcast('bank_order_updated', { block, bankIds, at: Date.now() });
      } catch {}
      return json(res, 200, {
        ok: true,
        block,
        bankIds,
        message: bankIds.length
          ? `Urutan ${bankIds.length} bank soal blok ${block} berhasil disimpan untuk semua pengguna.`
          : `Urutan bank soal blok ${block} dikembalikan ke default.`
      });
    }
    return fail(res, 405, 'Method tidak diizinkan.');
  }
  const urlObj = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && path === '') {
    const metaOnly = urlObj.searchParams.get('meta') === '1';
    if (metaOnly) {
      const r = await getPool().query(`SELECT id,name,block,version,schema_version,published,
        jsonb_array_length(CASE WHEN jsonb_typeof(questions)='array' THEN questions ELSE '[]'::jsonb END) AS question_count,
        updated_at
        FROM question_banks ORDER BY block, name, id`);
      return json(res, 200, { banks: r.rows });
    }
    const r = await getPool().query('SELECT id,name,block,version,schema_version,published,questions,updated_at FROM question_banks ORDER BY id');
    return json(res, 200, { banks: r.rows });
  }
  const one = path.match(/^\/([^/]+)\/questions\/([^/]+)$/);
  if (one && req.method === 'PATCH') {
    origin(req);
    const bankId = decodeURIComponent(one[1]), qid = decodeURIComponent(one[2]);
    const input = await body(req, 60_000);
    const cur = await getPool().query('SELECT questions,version FROM question_banks WHERE id=$1', [bankId]);
    if (!cur.rowCount) return fail(res, 404, 'Bank soal tidak ditemukan.');
    const list = Array.isArray(cur.rows[0].questions) ? cur.rows[0].questions : [];
    const idx = list.findIndex(x => String(x?.id) === qid);
    if (idx < 0) return fail(res, 404, 'Soal tidak ditemukan di bank ini.');
    const soal = String(input.soal ?? '').trim();
    const opsi = Array.isArray(input.opsi) ? input.opsi.map(x => String(x ?? '').trim()) : [];
    const key = Number(input.jawabanBenar);
    if (!soal || opsi.length < 2 || opsi.length > 6 || opsi.some(x => !x)) return fail(res, 400, 'Soal dan semua opsi harus diisi.');
    if (!Number.isInteger(key) || key < 0 || key >= opsi.length) return fail(res, 400, 'Kunci jawaban tidak valid.');
    const next = { ...list[idx], soal, opsi, jawabanBenar: key };
    if (typeof input.pembahasan === 'string') next.pembahasan = input.pembahasan.trim().slice(0, 4000);
    if (typeof input.catatanKlinis === 'string') next.catatanKlinis = input.catatanKlinis.trim().slice(0, 2000);
    if (Array.isArray(input.pembahasanPilihan)) {
      const per = opsi.map((_, i) => String(input.pembahasanPilihan[i] ?? '').trim().slice(0, 2000));
      next.pembahasanPilihan = per;
      if (next.pembahasan_klinis && typeof next.pembahasan_klinis === 'object') next.pembahasan_klinis = Object.fromEntries(per.map((t, i) => [String.fromCharCode(65 + i), t]));
    }
    await getPool().query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [randomUUID(), u.id, 'question_edited', JSON.stringify({ source: 'bank', bank: bankId, questionId: qid })]).catch(() => {});
    list[idx] = next;
    const version = Number(cur.rows[0].version || 1) + 1;
    await getPool().query('UPDATE question_banks SET questions=$1::jsonb,version=$2,updated_at=now() WHERE id=$3', [JSON.stringify(list), version, bankId]);
    invalidatePublicBankCache(bankId);
    return json(res, 200, { ok: true, version, question: next });
  }
  if (one && req.method === 'DELETE') {
    origin(req);
    const bankId = decodeURIComponent(one[1]), qid = decodeURIComponent(one[2]);
    const cur = await getPool().query('SELECT id,name,questions,version FROM question_banks WHERE id=$1', [bankId]);
    if (!cur.rowCount) return fail(res, 404, 'Bank soal tidak ditemukan.');
    const list = Array.isArray(cur.rows[0].questions) ? cur.rows[0].questions : [];
    const next = list.filter(x => String(x?.id) !== qid);
    if (next.length === list.length) return fail(res, 404, 'Soal tidak ditemukan di bank ini.');
    await getPool().query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
      randomUUID(), u.id, 'question_deleted', JSON.stringify({ source: 'bank', bank: bankId, questionId: qid })
    ]).catch(() => {});
    if (!next.length) {
      await ensureDeletedSeedBanksTable();
      await getPool().query('DELETE FROM question_banks WHERE id=$1', [bankId]);
      await getPool().query('INSERT INTO deleted_seed_banks (id,deleted_by) VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET deleted_by=EXCLUDED.deleted_by,deleted_at=now()', [bankId, u.id]);
      invalidatePublicBankCache(bankId);
      return json(res, 200, { ok: true, deletedQuestion: true, bankDeleted: true, message: 'Soal terakhir dihapus; bank soal juga dihapus.' });
    }
    const version = Number(cur.rows[0].version || 1) + 1;
    await getPool().query('UPDATE question_banks SET questions=$1::jsonb,version=$2,updated_at=now() WHERE id=$3', [JSON.stringify(next), version, bankId]);
    invalidatePublicBankCache(bankId);
    return json(res, 200, { ok: true, deletedQuestion: true, bankDeleted: false, remaining: next.length, version, message: 'Soal berhasil dihapus dari bank.' });
  }
  if (one && req.method === 'GET') {
    const bankId = decodeURIComponent(one[1]), qid = decodeURIComponent(one[2]);
    const cur = await getPool().query('SELECT questions FROM question_banks WHERE id=$1', [bankId]);
    const q = (cur.rows[0]?.questions || []).find(x => String(x?.id) === qid);
    return q ? json(res, 200, { question: q }) : fail(res, 404, 'Soal tidak ditemukan.');
  }
  const match = path.match(/^\/([^/]+)$/);
  if (!match) return fail(res, 404, 'Bank admin tidak ditemukan.');
  const id = decodeURIComponent(match[1]);
  if (req.method === 'GET') {
    const r = await getPool().query('SELECT id,name,block,version,schema_version,published,questions,updated_at FROM question_banks WHERE id=$1', [id]);
    if (!r.rowCount) return fail(res, 404, 'Bank soal tidak ditemukan.');
    return json(res, 200, { bank: r.rows[0] });
  }
  if (req.method === 'DELETE') {
    origin(req);
    await ensureDeletedSeedBanksTable();
    const r = await getPool().query('DELETE FROM question_banks WHERE id=$1 RETURNING id,name,block', [id]);
    if (!r.rowCount) return fail(res, 404, 'Bank soal tidak ditemukan.');
    await getPool().query('INSERT INTO deleted_seed_banks (id,deleted_by) VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET deleted_by=EXCLUDED.deleted_by,deleted_at=now()', [id, u.id]);
    await getPool().query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
      randomUUID(), u.id, 'bank_deleted', JSON.stringify({ source: 'bank', bank: id, name: r.rows[0].name, block: r.rows[0].block })
    ]).catch(() => {});
    invalidatePublicBankCache(id);
    return json(res, 200, { ok: true, bankDeleted: true, message: `Bank "${r.rows[0].name}" berhasil dihapus.` });
  }
  if (req.method === 'PATCH') {
    origin(req);
    const input = await body(req, 2_000_000);
    const existing = await getPool().query('SELECT id,name,block,version,schema_version,published FROM question_banks WHERE id=$1', [id]);
    if (!existing.rowCount) return fail(res, 404, 'Bank soal tidak ditemukan.');
    const cur = existing.rows[0];

    const hasQuestions = Object.prototype.hasOwnProperty.call(input, 'questions');
    const hasName = Object.prototype.hasOwnProperty.call(input, 'name');
    const hasBlock = Object.prototype.hasOwnProperty.call(input, 'block');
    const hasPublished = Object.prototype.hasOwnProperty.call(input, 'published');
    if (!hasQuestions && !hasName && !hasBlock && !hasPublished) {
      return fail(res, 400, 'Tidak ada perubahan yang dikirim.');
    }

    let nextName = cur.name;
    if (hasName) {
      nextName = String(input.name || '').trim();
      if (!nextName || nextName.length > 160) return fail(res, 400, 'Nama bank soal harus 1–160 karakter.');
    }
    let nextBlock = cur.block;
    if (hasBlock) {
      nextBlock = String(input.block || '').trim().toUpperCase().slice(0, 80);
      if (!nextBlock) return fail(res, 400, 'Blok tujuan tidak valid.');
    }
    const nextPublished = hasPublished ? Boolean(input.published) : Boolean(cur.published);
    const version = Math.max(Number(cur.version || 1) + 1, Number(input.version || 0));

    let r;
    if (hasQuestions) {
      if (u.role !== 'admin') return fail(res, 403, 'Hanya admin yang dapat mengganti seluruh daftar soal bank global.');
      const questions = Array.isArray(input.questions) ? input.questions : null;
      if (!questions || !questions.length || questions.length > 50000) return fail(res, 400, 'Daftar soal tidak valid.');
      const seen = new Set();
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q || typeof q !== 'object' || !String(q.id || '').trim() || !String(q.soal || '').trim() || !Array.isArray(q.opsi) || q.opsi.length < 2 || !Number.isInteger(q.jawabanBenar) || q.jawabanBenar < 0 || q.jawabanBenar >= q.opsi.length) return fail(res, 400, `Format soal #${i + 1} tidak valid.`);
        const qid = String(q.id).trim(); if (seen.has(qid)) return fail(res, 400, `ID soal duplikat: ${qid}`); seen.add(qid);
      }
      r = await getPool().query(
        `UPDATE question_banks SET name=$1,block=$2,questions=$3::jsonb,version=$4,published=$5,updated_at=now() WHERE id=$6
         RETURNING id,name,block,version,schema_version,published,jsonb_array_length(questions) AS question_count,updated_at`,
        [nextName, nextBlock, JSON.stringify(questions), version, nextPublished, id]
      );
    } else {
      r = await getPool().query(
        `UPDATE question_banks SET name=$1,block=$2,version=$3,published=$4,updated_at=now() WHERE id=$5
         RETURNING id,name,block,version,schema_version,published,jsonb_array_length(questions) AS question_count,updated_at`,
        [nextName, nextBlock, version, nextPublished, id]
      );
    }
    await getPool().query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
      randomUUID(), u.id, 'bank_updated', JSON.stringify({ source: 'bank', bank: id, name: nextName, block: nextBlock, published: nextPublished })
    ]).catch(() => {});
    invalidatePublicBankCache(id);
    return json(res, 200, { ok: true, bank: r.rows[0], message: `Bank "${nextName}" berhasil diperbarui.` });
  }
  return fail(res, 405, 'Method tidak diizinkan.');
}

export async function adminLogins(req, res, u) {
  if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
  if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
  const r = await getPool().query(`
    SELECT id,name,username,role,last_login_at
    FROM users
    WHERE last_login_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta')
      AND role <> 'admin'
    ORDER BY last_login_at DESC`);
  return json(res, 200, { date: new Date().toISOString().slice(0, 10), count: r.rowCount, logins: r.rows.map(row => ({ id: row.id, name: row.name, username: row.username, role: row.role, lastLoginAt: row.last_login_at })) });
}

async function ensureBlockMaterialsTable() {
  await getPool().query(`CREATE TABLE IF NOT EXISTS block_materials (
    block VARCHAR(80) PRIMARY KEY,
    url TEXT NOT NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
}

export async function adminMaterials(req, res, u) {
  if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
  await ensureBlockMaterialsTable();
  const pathname = new URL(req.url, `https://${req.headers.host || 'localhost'}`).pathname;
  if (req.method === 'GET' && pathname === '/api/admin/materials') {
    const r = await getPool().query('SELECT block,url,updated_at FROM block_materials ORDER BY block');
    return json(res, 200, { materials: r.rows.map(x => ({ block: x.block, url: x.url, updatedAt: x.updated_at })) });
  }
  const match = pathname.match(/^\/api\/admin\/materials\/([^/]+)$/);
  if (!match) return fail(res, 404, 'Endpoint materi tidak ditemukan.');
  const block = decodeURIComponent(match[1]).trim().slice(0, 80);
  if (req.method === 'DELETE') {
    await getPool().query('DELETE FROM block_materials WHERE block=$1', [block]);
    return json(res, 200, { ok: true, message: `Link materi ${block} dihapus.` });
  }
  if (req.method !== 'PUT') return fail(res, 405, 'Method tidak diizinkan.');
  origin(req);
  const input = await body(req), urlValue = String(input.url || '').trim();
  if (!/^https?:\/\//i.test(urlValue) || urlValue.length > 2000) return fail(res, 400, 'Link materi harus berupa URL http/https yang valid.');
  const r = await getPool().query(`INSERT INTO block_materials (block,url,updated_by,updated_at) VALUES ($1,$2,$3,now()) ON CONFLICT (block) DO UPDATE SET url=EXCLUDED.url,updated_by=EXCLUDED.updated_by,updated_at=now() RETURNING block,url,updated_at`, [block, urlValue, u.id]);
  return json(res, 200, { material: { block: r.rows[0].block, url: r.rows[0].url, updatedAt: r.rows[0].updated_at }, message: `Link materi ${block} berhasil disimpan.` });
}

export async function publicMaterials(req, res) {
  await ensureBlockMaterialsTable();
  if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
  const r = await getPool().query('SELECT block,url FROM block_materials ORDER BY block');
  return json(res, 200, { materials: r.rows });
}

async function ensureResepOverridesTable() {
  await getPool().query(`CREATE TABLE IF NOT EXISTS resep_overrides (
    dataset VARCHAR(20) NOT NULL,
    item_key VARCHAR(200) NOT NULL,
    data JSONB NOT NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (dataset, item_key)
  )`);
}

export async function publicResepOverrides(req, res) {
  if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
  await ensureResepOverridesTable();
  const r = await getPool().query('SELECT dataset,item_key,data FROM resep_overrides ORDER BY dataset,item_key');
  return json(res, 200, { overrides: r.rows.map(x => ({ dataset: x.dataset, key: x.item_key, data: x.data })) });
}

export async function adminResepOverrides(req, res, u, sub) {
  if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
  if (!canEditResep(u)) return fail(res, 403, 'Akses admin atau helper diperlukan.');
  await ensureResepOverridesTable();
  const m = String(sub || '').match(/^\/([a-z]+)\/([^/]+)$/);
  if (!m) return fail(res, 404, 'Endpoint tidak ditemukan.');
  const dataset = cleanDataset(m[1]), key = cleanItemKey(decodeURIComponent(m[2]));
  if (!dataset || !key) return fail(res, 400, 'Dataset atau item tidak valid.');
  if (req.method === 'DELETE') {
    origin(req);
    await getPool().query('DELETE FROM resep_overrides WHERE dataset=$1 AND item_key=$2', [dataset, key]);
    return json(res, 200, { ok: true, message: 'Dikembalikan ke versi bawaan.' });
  }
  if (req.method !== 'PUT') return fail(res, 405, 'Method tidak diizinkan.');
  origin(req);
  const input = await body(req, 120_000), patch = cleanPatch(dataset, input?.data);
  if (!patch) return fail(res, 400, 'Data perubahan tidak valid atau terlalu besar.');
  await getPool().query(`INSERT INTO resep_overrides (dataset,item_key,data,updated_by,updated_at) VALUES ($1,$2,$3::jsonb,$4,now())
    ON CONFLICT (dataset,item_key) DO UPDATE SET data=EXCLUDED.data,updated_by=EXCLUDED.updated_by,updated_at=now()`, [dataset, key, JSON.stringify(patch), u.id]);
  return json(res, 200, { ok: true, message: 'Perubahan disimpan untuk semua pengguna.', data: patch });
}

async function ensureBlockYoutubeTable() {
  await getPool().query(`CREATE TABLE IF NOT EXISTS block_youtube_links (
    block VARCHAR(80) PRIMARY KEY, url TEXT NOT NULL, updated_by UUID REFERENCES users(id) ON DELETE SET NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
}

export async function adminYoutube(req, res, u) {
  if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
  await ensureBlockYoutubeTable();
  const pathname = new URL(req.url, `https://${req.headers.host || 'localhost'}`).pathname;
  if (req.method === 'GET' && pathname === '/api/admin/youtube') {
    const r = await getPool().query('SELECT block,url,updated_at FROM block_youtube_links ORDER BY block');
    return json(res, 200, { links: r.rows.map(x => ({ block: x.block, url: x.url, updatedAt: x.updated_at })) });
  }
  const match = pathname.match(/^\/api\/admin\/youtube\/([^/]+)$/);
  if (!match) return fail(res, 404, 'Endpoint YouTube tidak ditemukan.');
  const block = decodeURIComponent(match[1]).trim().slice(0, 80);
  if (req.method === 'DELETE') {
    await getPool().query('DELETE FROM block_youtube_links WHERE block=$1', [block]);
    return json(res, 200, { ok: true, message: `Link Ninja Nerd ${block} dihapus.` });
  }
  if (req.method !== 'PUT') return fail(res, 405, 'Method tidak diizinkan.');
  origin(req);
  const input = await body(req), urlValue = String(input.url || '').trim();
  if (!/^https?:\/\//i.test(urlValue) || urlValue.length > 2000) return fail(res, 400, 'Link YouTube harus berupa URL http/https yang valid.');
  const r = await getPool().query(`INSERT INTO block_youtube_links (block,url,updated_by,updated_at) VALUES ($1,$2,$3,now()) ON CONFLICT (block) DO UPDATE SET url=EXCLUDED.url,updated_by=EXCLUDED.updated_by,updated_at=now() RETURNING block,url,updated_at`, [block, urlValue, u.id]);
  return json(res, 200, { link: { block: r.rows[0].block, url: r.rows[0].url, updatedAt: r.rows[0].updated_at }, message: `Link Ninja Nerd ${block} berhasil disimpan.` });
}

export async function publicYoutube(req, res) {
  await ensureBlockYoutubeTable();
  if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
  const r = await getPool().query('SELECT block,url FROM block_youtube_links ORDER BY block');
  return json(res, 200, { links: r.rows });
}

async function ensureActivityTables() {
  const db = getPool();
  await db.query(`CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(60) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await db.query('CREATE INDEX IF NOT EXISTS activity_logs_created_idx ON activity_logs(created_at DESC)');
  await db.query('CREATE INDEX IF NOT EXISTS activity_logs_user_idx ON activity_logs(user_id, created_at DESC)');
}

export async function adminActivity(req, res, u) {
  if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
  await ensureActivityTables();
  if (req.method === 'GET') {
    const countResult = await getPool().query('SELECT COUNT(*)::int AS count FROM users');
    const userCount = countResult.rows[0]?.count || 0;
    const r = await getPool().query(`
      SELECT a.id,a.action,a.metadata,a.created_at,u.id AS user_id,u.name,u.username,u.role
      FROM activity_logs a
      LEFT JOIN users u ON u.id=a.user_id
      WHERE NOT (a.action IN ('login','logout') AND COALESCE(u.role, '')='admin')
      ORDER BY a.created_at DESC
      LIMIT 200`);
    return json(res, 200, {
      userCount,
      activities: r.rows.map(x => ({
        id: x.id, action: x.action, metadata: x.metadata || {}, createdAt: x.created_at,
        user: x.user_id ? { id: x.user_id, name: x.name, username: x.username, role: x.role } : null
      }))
    });
  }
  if (req.method === 'DELETE') {
    origin(req);
    const input = await body(req);
    const id = String(input.id || '').trim();
    if (id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(res, 400, 'ID aktivitas tidak valid.');
      const r = await getPool().query(`DELETE FROM activity_logs WHERE id=$1 AND action IN ('login','logout') RETURNING id`, [id]);
      if (!r.rowCount) return fail(res, 404, 'Aktivitas login/logout tidak ditemukan.');
      return json(res, 200, { ok: true, message: 'Aktivitas login/logout dihapus.' });
    }
    const r = await getPool().query(`DELETE FROM activity_logs WHERE action IN ('login','logout')`);
    return json(res, 200, { ok: true, deleted: r.rowCount, message: `Aktivitas login/logout berhasil direset (${r.rowCount} aktivitas).` });
  }
  return fail(res, 405, 'Method tidak diizinkan.');
}

export async function adminUsers(req, res, u) {
  if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
  await ensureActivityTables();
  await ensureChampionColumn(getPool());
  const pathname = new URL(req.url, `https://${req.headers.host || 'localhost'}`).pathname;
  if (req.method === 'GET' && pathname === '/api/admin/users') {
    const allTimeSql = buildAllTimeXpSql({ userCol: 'u.id' });
    const r = await getPool().query(`
      SELECT u.id, u.name, u.username, u.role, u.is_mentor, u.champion_blocks, (u.avatar_url IS NOT NULL) AS avatar_url, u.chat_avatar_deco, u.chat_name_color, u.updated_at, u.created_at, u.last_login_at,
        ${allTimeSql.expr}::int AS xp_total
      FROM users u
      ${allTimeSql.joins}
      ORDER BY CASE WHEN u.role='admin' THEN 0 WHEN u.role='helper' THEN 1 WHEN u.role='donator' THEN 2 ELSE 3 END, u.name`);
    return json(res, 200, { users: r.rows.map(row => ({ ...publicUser(row), online: isOnline(row.id), lastLoginAt: row.last_login_at, xpTotal: Number(row.xp_total) || 0 })) });
  }
  const champMatch = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/champions$/i);
  if (champMatch) {
    if (req.method !== 'PATCH') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    const targetId = champMatch[1];
    const input = await body(req, 4000);
    const nextBlocks = cleanChampionBlocks(input.championBlocks ?? input.blocks);
    const target = (await getPool().query('SELECT id,name,username,role,is_mentor,champion_blocks FROM users WHERE id=$1', [targetId])).rows[0];
    if (!target) return fail(res, 404, 'Pengguna tidak ditemukan.');
    const prevBlocks = cleanChampionBlocks(target.champion_blocks);
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const r = await client.query(
        'UPDATE users SET champion_blocks=$1::text[], updated_at=now() WHERE id=$2 RETURNING id,name,username,role,is_mentor,champion_blocks,created_at,last_login_at',
        [nextBlocks, targetId]
      );
      await client.query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
        randomUUID(), u.id, 'champion_tags_changed', JSON.stringify({ targetUserId: target.id, targetUsername: target.username, from: prevBlocks, to: nextBlocks })
      ]);
      await client.query('COMMIT');
      push(target.id, 'champion_tags', { championBlocks: nextBlocks, by: u.name || 'Admin', byUsername: u.username || '', at: Date.now() });
      if (nextBlocks.length) {
        pushToUsers(target.id, {
          title: '🏆 Badge Juara Blok Diperbarui!',
          body: `Admin memperbarui ${nextBlocks.length} badge Champion di profil kamu.`,
          tag: 'clined-champion',
          url: './app.html',
        }).catch(() => {});
      }
      const msgTxt = nextBlocks.length
        ? `Tag Champion @${target.username} diperbarui (${nextBlocks.length} blok).`
        : `Semua Tag Champion @${target.username} dihapus.`;
      return json(res, 200, { ok: true, user: publicUser(r.rows[0]), championBlocks: nextBlocks, message: msgTxt });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  }
  const deleteMatch = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})$/i);
  if (deleteMatch) {
    if (req.method !== 'DELETE') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    const targetId = deleteMatch[1];
    if (targetId === u.id) return fail(res, 400, 'Akun admin yang sedang digunakan tidak dapat dihapus.');
    const target = (await getPool().query('SELECT id,name,username,role FROM users WHERE id=$1', [targetId])).rows[0];
    if (!target) return fail(res, 404, 'Pengguna tidak ditemukan.');
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE content_packages SET created_by=NULL WHERE created_by=$1', [targetId]);
      await client.query('DELETE FROM users WHERE id=$1', [targetId]);
      await client.query('COMMIT');
      dropUser(targetId);
      return json(res, 200, { ok: true, message: `Pengguna @${target.username} berhasil dihapus.` });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  }
  const resetMatch = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/reset-code$/i);
  if (resetMatch) {
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    const targetId = resetMatch[1];
    if (targetId === u.id) return fail(res, 400, 'Untuk akun sendiri, gunakan menu Ganti Password di Profil.');
    const target = (await getPool().query('SELECT id,name,username,role FROM users WHERE id=$1', [targetId])).rows[0];
    if (!target) return fail(res, 404, 'Pengguna tidak ditemukan.');
    const code = generateResetCode();
    const hashed = await hashResetCode(code);
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO password_reset_codes (user_id, code_hash, code_salt, created_by, expires_at, attempts, used_at, created_at)
         VALUES ($1, $2, $3, $4, now() + ($5 * interval '1 minute'), 0, NULL, now())
         ON CONFLICT (user_id) DO UPDATE SET
           code_hash = EXCLUDED.code_hash,
           code_salt = EXCLUDED.code_salt,
           created_by = EXCLUDED.created_by,
           expires_at = EXCLUDED.expires_at,
           attempts = 0,
           used_at = NULL,
           created_at = now()`,
        [target.id, hashed.hash, hashed.salt, u.id, RESET_CODE_TTL_MINUTES]
      );
      await client.query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
        randomUUID(), u.id, 'admin_reset_code', JSON.stringify({ targetUserId: target.id, targetUsername: target.username, expiresMinutes: RESET_CODE_TTL_MINUTES })
      ]);
      await client.query('COMMIT');
      return json(res, 200, { ok: true, code, expiresMinutes: RESET_CODE_TTL_MINUTES, username: target.username, name: target.name });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  }
  const diaMatch = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/diamonds$/i);
  if (diaMatch) {
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    const targetId = diaMatch[1];
    const input = await body(req, 2000);
    const amount = parseDiamondGrantAmount(input.amount);
    if (!amount) return fail(res, 400, `Nominal diamond harus angka bulat 1–${MAX_DIAMOND_GRANT.toLocaleString('id-ID')}.`);
    const target = (await getPool().query('SELECT id,name,username,role FROM users WHERE id=$1', [targetId])).rows[0];
    if (!target) return fail(res, 404, 'Pengguna tidak ditemukan.');
    await ensureCardStatesTable();
    const grantId = randomUUID();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const r = await client.query(
        `INSERT INTO user_card_states (user_id, diamonds, updated_at)
         VALUES ($1, $2, now())
         ON CONFLICT (user_id) DO UPDATE SET
           diamonds = LEAST($3::int, user_card_states.diamonds + EXCLUDED.diamonds),
           updated_at = now()
         RETURNING diamonds`,
        [target.id, amount, MAX_DIAMOND_BALANCE]
      );
      const newTotal = Number(r.rows[0]?.diamonds) || amount;
      await client.query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
        randomUUID(), u.id, 'admin_give_diamond', JSON.stringify({ targetUserId: target.id, targetUsername: target.username, amount, diamonds: newTotal })
      ]);
      await client.query('COMMIT');
      const adminLabel = u.username ? `Admin @${u.username}` : 'Admin';
      push(target.id, 'diamonds_grant', { id: grantId, scope: 'user', amount, diamonds: newTotal, by: u.name || 'Admin', byUsername: u.username || '', at: Date.now() });
      pushToUsers(target.id, {
        title: `💎 +${amount.toLocaleString('id-ID')} Diamond dari Admin!`,
        body: `Saldo Diamond kamu sekarang ${newTotal.toLocaleString('id-ID')} 💎.`,
        tag: `clined-dia-${grantId}`,
        url: './app.html',
      }).catch(() => {});
      return json(res, 200, {
        ok: true, id: grantId, amount, diamonds: newTotal, username: target.username, name: target.name, byUsername: u.username || '',
        message: `${adminLabel} telah menambahkan +${amount.toLocaleString('id-ID')} 💎 untuk @${target.username} (total: ${newTotal.toLocaleString('id-ID')} 💎).`
      });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  }
  const match = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/role$/i);
  if (!match) return fail(res, 404, 'Pengguna tidak ditemukan.');
  if (req.method !== 'PATCH') return fail(res, 405, 'Method tidak diizinkan.');
  origin(req);
  const targetId = match[1];
  const input = await body(req);
  const hasRole = input.role !== undefined, hasMentor = input.mentor !== undefined;
  if (!hasRole && !hasMentor) return fail(res, 400, 'Tidak ada perubahan.');
  const role = hasRole ? String(input.role || '').trim().toLowerCase() : null;
  if (hasRole && !['student', 'admin', 'helper', 'donator'].includes(role)) return fail(res, 400, 'Role tidak valid.');
  if (hasRole && targetId === u.id && role !== 'admin') return fail(res, 400, 'Kamu tidak dapat menurunkan role akun admin yang sedang dipakai.');
  const target = (await getPool().query('SELECT id,name,username,role,is_mentor FROM users WHERE id=$1', [targetId])).rows[0];
  if (!target) return fail(res, 404, 'Pengguna tidak ditemukan.');
  const nextRole = hasRole ? role : target.role, nextMentor = hasMentor ? !!input.mentor : !!target.is_mentor;
  if (nextRole === target.role && nextMentor === !!target.is_mentor) return json(res, 200, { user: publicUser(target), message: `Tidak ada perubahan untuk @${target.username}.` });
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const r = await client.query('UPDATE users SET role=$1,is_mentor=$2,updated_at=now() WHERE id=$3 RETURNING id,name,username,role,is_mentor,created_at,last_login_at', [nextRole, nextMentor, targetId]);
    if (!r.rowCount) { await client.query('ROLLBACK'); return fail(res, 404, 'Pengguna tidak ditemukan.'); }
    await client.query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
      randomUUID(), u.id, 'role_changed', JSON.stringify({ targetUserId: target.id, targetUsername: target.username, from: target.role, to: nextRole, mentorFrom: !!target.is_mentor, mentorTo: nextMentor })
    ]);
    await client.query('COMMIT');
    return json(res, 200, { user: publicUser(r.rows[0]), message: `@${target.username}: role ${nextRole}${nextMentor ? ' + tempat bertanya' : ''}.` });
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}

export async function adminDiamonds(req, res, u) {
  if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
  if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
  origin(req);
  const input = await body(req, 4000);
  const amount = parseDiamondGrantAmount(input.amount);
  if (!amount) return fail(res, 400, `Nominal diamond harus angka bulat 1–${MAX_DIAMOND_GRANT.toLocaleString('id-ID')}.`);
  const note = cleanDiamondGrantNote(input.note ?? input.message ?? '');
  const onlineIds = onlineUserIds();
  if (!onlineIds.length) return fail(res, 400, 'Tidak ada member yang sedang online saat ini.');
  await ensureCardStatesTable();
  await ensureActivityTables();
  const grantId = randomUUID();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const r = await client.query(
      `INSERT INTO user_card_states (user_id, diamonds, updated_at)
       SELECT id, $1::int, now() FROM users WHERE id = ANY($3::uuid[])
       ON CONFLICT (user_id) DO UPDATE SET
         diamonds = LEAST($2::int, user_card_states.diamonds + EXCLUDED.diamonds),
         updated_at = now()
       RETURNING user_id, diamonds`,
      [amount, MAX_DIAMOND_BALANCE, onlineIds]
    );
    const recipients = r.rowCount || 0;
    await client.query('INSERT INTO activity_logs (id,user_id,action,metadata) VALUES ($1,$2,$3,$4::jsonb)', [
      randomUUID(), u.id, 'admin_give_diamond_all', JSON.stringify({ amount, recipients, onlineOnly: true, ...(note ? { note } : {}) })
    ]);
    await client.query('COMMIT');
    const now = Date.now();
    const adminLabel = u.username ? `Admin @${u.username}` : 'Admin';
    for (const row of r.rows) {
      push(row.user_id, 'diamonds_grant', {
        id: grantId, scope: 'all', amount, diamonds: Number(row.diamonds) || amount,
        recipients, by: u.name || 'Admin', byUsername: u.username || '', note, at: now
      });
    }
    pushToUsers(r.rows.map(x => x.user_id), {
      title: `💎 Bonus +${amount.toLocaleString('id-ID')} Diamond!`,
      body: note ? `${adminLabel}: ${note}` : `${adminLabel} membagikan Diamond untuk member yang sedang online.`,
      tag: `clined-dia-all-${grantId}`,
      url: './app.html',
    }).catch(() => {});
    return json(res, 200, {
      ok: true, id: grantId, amount, recipients, onlineOnly: true, note, byUsername: u.username || '',
      message: `${adminLabel} telah memberikan semua orang yang sedang online tambahan diamond sebanyak ${amount.toLocaleString('id-ID')} 💎 (${recipients} member online).`
    });
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}

export async function publicBanksApi(req, res, path) {
  if (path === '/health' && req.method === 'GET') { await getPool().query('SELECT 1'); return json(res, 200, { ok: true }); }
  if (path === '/banks/order' && req.method === 'GET') {
    const orders = await getAllBlockBankOrders().catch(() => ({}));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache, must-revalidate' });
    return res.end(JSON.stringify({ ok: true, orders }));
  }
  if (path === '/banks' && req.method === 'GET') {
    const [r, bankOrders] = await Promise.all([
      getPool().query('SELECT id,name,block,version,schema_version,jsonb_array_length(questions) AS count,updated_at FROM question_banks WHERE published=true ORDER BY id'),
      getAllBlockBankOrders().catch(() => ({}))
    ]);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache, must-revalidate' });
    return res.end(JSON.stringify({ banks: r.rows, bankOrders }));
  }
  const match = path.match(/^\/banks\/([a-z0-9_-]+)$/i);
  if (match && req.method === 'GET') {
    const id = match[1], now = Date.now(), cached = publicBankCache.get(id);
    if (cached && cached.expiresAt > now) {
      if (req.headers['if-none-match'] === cached.etag) { res.writeHead(304, { 'ETag': cached.etag, 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' }); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400', 'ETag': cached.etag });
      return res.end(cached.body);
    }
    const r = await getPool().query('SELECT id,name,block,version,schema_version,questions,updated_at FROM question_banks WHERE id=$1 AND published=true', [id]);
    if (!r.rowCount) return fail(res, 404, 'Bank soal tidak ditemukan.');
    const b = r.rows[0], etag = `"${b.id}-v${b.version}"`, payload = JSON.stringify({ bank: b });
    for (const [k, v] of publicBankCache) {
      if (v.expiresAt <= now) publicBankCache.delete(k);
    }
    while (publicBankCache.size >= PUBLIC_BANK_CACHE_MAX) {
      const oldest = publicBankCache.keys().next().value;
      if (oldest === undefined) break;
      publicBankCache.delete(oldest);
    }
    publicBankCache.set(id, { etag, body: payload, expiresAt: now + PUBLIC_BANK_CACHE_MS });
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, { 'ETag': etag, 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' }); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400', 'ETag': etag });
    return res.end(payload);
  }
  return fail(res, 404, 'Endpoint tidak ditemukan.');
}
