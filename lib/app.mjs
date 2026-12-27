import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { contentApi } from '../content-api.mjs';
import { getPool, cors, headers, json, fail, limit, origin, body, user, setResponseEncoding } from './http.mjs';
import { auth, ensureAdmin } from './auth.mjs';
import { sync, photos } from './sync.mjs';
import { cardsApi } from './cards.mjs';
import { characterApi, adminCharacterApi } from './character.mjs';
import {
  adminBanks, adminLogins, adminMaterials, publicMaterials,
  adminResepOverrides, publicResepOverrides, adminYoutube, publicYoutube,
  adminActivity, adminUsers, adminDiamonds, publicBanksApi
} from './admin.mjs';
import {
  questionReports, adminQuestionReports, glossary,
  itemStatsPublic, itemStats, adminItemStats,
  publicAnnouncements, adminAnnouncements, questionNotes
} from './features.mjs';
import { createSocial } from './social.mjs';
import { onlineStats } from './stream.mjs';
import { createChat } from './chat.mjs';
import { createQComments } from './qcomments.mjs';
import { createXp } from './xp.mjs';
import { createUsage } from './usage.mjs';
import { createBlokLysis } from './blok-lysis.mjs';
import { createMiniGamesLeaderboard } from './minigames-leaderboard.mjs';
import { createTelemetry } from './telemetry.mjs';
import { createAffiliate } from './affiliate.mjs';
import { createTextbooks } from './textbooks.mjs';
import { createCoass } from './coass.mjs';

async function ensureDatabase() {
  const db = getPool();
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
  const migrationDir = new URL('../db/migrations/', import.meta.url);
  const files = (await readdir(migrationDir)).filter(name => name.endsWith('.sql')).sort();
  const applied = new Set((await db.query('SELECT id FROM schema_migrations')).rows.map(row => row.id));
  for (const file of files) {
    if (applied.has(file)) continue;
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(await readFile(join(migrationDir.pathname, file), 'utf8'));
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  await db.query(`CREATE TABLE IF NOT EXISTS deleted_seed_banks (
    id TEXT PRIMARY KEY,
    deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  const deletedSeedIds = new Set((await db.query('SELECT id FROM deleted_seed_banks')).rows.map(r => String(r.id)));
  const readySeedIds = new Set(
    (await db.query(
      "SELECT id FROM question_banks WHERE COALESCE(jsonb_array_length(questions), 0) > 0 AND NULLIF(BTRIM(name), '') IS NOT NULL AND NULLIF(BTRIM(block), '') IS NOT NULL"
    )).rows.map(r => String(r.id))
  );
  const manifestUrl = new URL('../seed-data/manifest.json', import.meta.url);
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));
  for (const bank of manifest.banks || []) {
    const bankId = String(bank.id);
    if (deletedSeedIds.has(bankId) || readySeedIds.has(bankId)) continue;
    const fileUrl = new URL(`../seed-data/${String(bank.dataUrl).replace('./seed-data/', '')}`, import.meta.url);
    const questions = JSON.parse(await readFile(fileUrl, 'utf8'));
    await db.query(`
      INSERT INTO question_banks (id,name,block,version,schema_version,published,questions)
      VALUES ($1,$2,$3,$4,$5,true,$6::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        name=COALESCE(NULLIF(BTRIM(question_banks.name), ''), EXCLUDED.name),
        block=COALESCE(NULLIF(BTRIM(question_banks.block), ''), EXCLUDED.block),
        schema_version=EXCLUDED.schema_version,
        published=CASE
          WHEN COALESCE(jsonb_array_length(question_banks.questions),0)=0 THEN true
          ELSE question_banks.published
        END,
        questions=CASE
          WHEN COALESCE(jsonb_array_length(question_banks.questions),0)=0 THEN EXCLUDED.questions
          ELSE question_banks.questions
        END,
        version=CASE
          WHEN COALESCE(jsonb_array_length(question_banks.questions),0)=0 THEN EXCLUDED.version
          ELSE question_banks.version
        END`,
      [bank.id, bank.name, bank.block, bank.version, bank.schema, JSON.stringify(questions)]);
  }
}

let adminReady = null;
function initializeDatabase() {
  if (!adminReady) adminReady = ensureDatabase().then(ensureAdmin).catch(error => {
    adminReady = null;
    throw error;
  });
  return adminReady;
}

const xpMod = createXp({ getPool, json, fail, body, origin, limit });
const social = createSocial({ getPool, json, fail, body, origin, limit, awardXp: xpMod.award });
const chat = createChat({ getPool, json, fail, body, origin, limit });
const qcomments = createQComments({ getPool, json, fail, body, origin, limit });
const usage = createUsage({ getPool, json, fail, body, origin, limit, onlineStats });
const blokLysis = createBlokLysis({ getPool, json, fail, body, origin, limit });
const mgLb = createMiniGamesLeaderboard({ getPool, json, fail, body, origin, limit });
const telemetry = createTelemetry({ getPool, json, fail, body, origin, limit });
const affiliate = createAffiliate({ getPool, json, fail, body, origin, limit });
const textbooks = createTextbooks({ getPool, json, fail, body, origin, limit });
const coass = createCoass({ getPool, json, fail, body, origin, limit });

/** Handler API murni (tanpa static file) — dipakai local-server.mjs & api/[...path].mjs. */
export async function handleRequest(req, res) {
  setResponseEncoding(req, res);
  headers(res); cors(req, res);
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (req.method === 'GET' && new URL(req.url, `https://${req.headers.host || 'localhost'}`).pathname === '/api/health') {
    try {
      await initializeDatabase();
      const r = await getPool().query("SELECT to_regclass('public.users') AS users_table, to_regclass('public.learning_states') AS learning_states_table");
      const ready = Boolean(r.rows[0]?.users_table && r.rows[0]?.learning_states_table);
      const adminConfigured = String(process.env.ADMIN_PASSWORD || '').length >= 12;
      return json(res, ready ? 200 : 503, { ok: ready, database: true, schema: ready ? 'ready' : 'missing_tables', admin: { configured: adminConfigured, username: adminConfigured ? String(process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase() : null, resetPending: process.env.ADMIN_RESET_PASSWORD === 'true' } });
    } catch (error) {
      console.error('Health check gagal:', error?.message || error);
      return json(res, 503, { ok: false, database: false, error: error?.message || 'Database tidak dapat diakses.' });
    }
  }
  try {
    await initializeDatabase();
    const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`), path = url.pathname;
    if (path.startsWith('/api/auth/')) return await auth(req, res, path.slice(9));
    if (path === '/api/sync') return await sync(req, res);
    if (path === '/api/cards') return await cardsApi(req, res, await user(req));
    if (path === '/api/character' || path.startsWith('/api/character/')) return await characterApi(req, res, await user(req), path.slice('/api/character'.length));
    if (path === '/api/admin/character' || path.startsWith('/api/admin/character/')) return await adminCharacterApi(req, res, await user(req), path.slice('/api/admin/character'.length));
    if (path.startsWith('/api/photos')) return await photos(req, res, path.slice(11));
    if (path === '/api/banks' || path.startsWith('/api/banks/')) return await publicBanksApi(req, res, path.slice(4));
    if (path === '/api/materials') return await publicMaterials(req, res);
    if (path === '/api/youtube') return await publicYoutube(req, res);
    if (path === '/api/admin/materials' || path.startsWith('/api/admin/materials/')) return await adminMaterials(req, res, await user(req));
    if (path === '/api/admin/youtube' || path.startsWith('/api/admin/youtube/')) return await adminYoutube(req, res, await user(req));
    if (path.startsWith('/api/content/')) return await contentApi({ request: req, response: res, url, user: await user(req), pool: getPool(), body, json, fail, origin });
    if (path.startsWith('/api/admin/banks')) return await adminBanks(req, res, path.slice('/api/admin/banks'.length), await user(req));
    if (path === '/api/admin/logins') return await adminLogins(req, res, await user(req));
    if (path === '/api/admin/activity') return await adminActivity(req, res, await user(req));
    if (path === '/api/admin/users' || path.startsWith('/api/admin/users/')) return await adminUsers(req, res, await user(req));
    if (path === '/api/admin/diamonds/give-all') return await adminDiamonds(req, res, await user(req));
    if (path === '/api/resep-overrides') return await publicResepOverrides(req, res);
    if (path.startsWith('/api/admin/resep-overrides')) return await adminResepOverrides(req, res, await user(req), path.slice('/api/admin/resep-overrides'.length));
    if (path === '/api/announcements') return await publicAnnouncements(req, res);
    if (path === '/api/admin/online-stats') {
      if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
      const u = await user(req);
      if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
      if (u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
      const s = onlineStats();
      return json(res, 200, { ok: true, ...s, capacityPercent: Number((s.connections / s.maxConnections * 100).toFixed(2)) });
    }
    if (path === '/api/client-errors') return await telemetry.ingest(req, res, await user(req));
    if (path === '/api/admin/client-errors') return await telemetry.adminList(req, res, await user(req));
    if (path === '/api/minigames/blok-lysis/leaderboard') return await blokLysis.leaderboard(req, res, await user(req));
    if (path === '/api/minigames/blok-lysis/score') return await blokLysis.submitScore(req, res, await user(req));
    if (path === '/api/minigames/igd/leaderboard') return await mgLb.igdLeaderboard(req, res, await user(req));
    if (path === '/api/minigames/igd/score') return await mgLb.submitIgdScore(req, res, await user(req));
    if (path === '/api/minigames/rujuk-langka/leaderboard') return await mgLb.rujukLeaderboard(req, res, await user(req));
    if (path === '/api/minigames/rujuk-langka/score') return await mgLb.submitRujukScore(req, res, await user(req));
    if (path === '/api/leaderboard' && url.searchParams.get('game') === 'blok_lysis') return await blokLysis.leaderboard(req, res, await user(req));
    if (path === '/api/leaderboard' && url.searchParams.get('game') === 'igd') return await mgLb.igdLeaderboard(req, res, await user(req));
    if (path === '/api/leaderboard' && url.searchParams.get('game') === 'rujuk_langka') return await mgLb.rujukLeaderboard(req, res, await user(req));
    if (path === '/api/leaderboard') return await xpMod.leaderboard(req, res, await user(req));
    if (path === '/api/xp') return await xpMod.xp(req, res, await user(req));
    if (path === '/api/status' || path.startsWith('/api/status/')) return await social.status(req, res, await user(req), path.slice('/api/status'.length));
    if (path === '/api/glossary' || path.startsWith('/api/glossary/')) return await glossary(req, res, await user(req), path.slice('/api/glossary'.length));
    if (path === '/api/usage') return await usage.record(req, res, await user(req));
    if (path === '/api/admin/usage') return await usage.admin(req, res, await user(req));
    if (path === '/api/qcomments' || path === '/api/qcomments/vote') return await qcomments.handle(req, res, await user(req));
    if (path === '/api/chat' || path.startsWith('/api/chat/')) return await chat.chat(req, res, await user(req), path.slice('/api/chat'.length));
    if (path === '/api/stream' || path.startsWith('/api/stream/')) return await social.stream(req, res, await user(req), path.slice('/api/stream'.length));
    if (path === '/api/friends' || path.startsWith('/api/friends/')) return await social.friends(req, res, await user(req), path.slice('/api/friends'.length));
    if (path === '/api/duels' || path.startsWith('/api/duels/')) return await social.duels(req, res, await user(req), path.slice('/api/duels'.length));
    if (path === '/api/question-reports') return await questionReports(req, res, await user(req));
    if (path === '/api/admin/question-reports' || path.startsWith('/api/admin/question-reports/')) return await adminQuestionReports(req, res, await user(req), path.slice('/api/admin/question-reports'.length));
    if (path === '/api/item-stats/public') return await itemStatsPublic(req, res, await user(req));
    if (path === '/api/item-stats') return await itemStats(req, res, await user(req));
    if (path === '/api/admin/item-stats') return await adminItemStats(req, res, await user(req));
    if (path === '/api/notes' || path.startsWith('/api/notes')) return await questionNotes(req, res);
    if (path === '/api/affiliate/products') return await affiliate.publicList(req, res, await user(req));
    if (path === '/api/affiliate/click') return await affiliate.recordClick(req, res, await user(req));
    if (path === '/api/admin/affiliate' || path.startsWith('/api/admin/affiliate/')) return await affiliate.admin(req, res, await user(req), path.slice('/api/admin/affiliate'.length));
    if (path === '/api/textbooks/catalog') return await textbooks.catalog(req, res, await user(req));
    if (path === '/api/textbooks/checkout') return await textbooks.checkout(req, res, await user(req));
    if (path === '/api/textbooks/qris/submit') return await textbooks.submitQrisOrder(req, res, await user(req), url);
    if (path === '/api/textbooks/orders') return await textbooks.listMyOrders(req, res, await user(req));
    if (path === '/api/textbooks/mayar/webhook') return await textbooks.mayarWebhook(req, res, url);
    if (path === '/api/textbooks/midtrans/webhook') return await textbooks.midtransWebhook(req, res);
    const tbSyncMatch = path.match(/^\/api\/textbooks\/orders\/([A-Za-z0-9_-]{4,64})\/sync$/);
    if (tbSyncMatch) return await textbooks.syncOrder(req, res, await user(req), tbSyncMatch[1]);
    const tbProofMatch = path.match(/^\/api\/textbooks\/orders\/([A-Za-z0-9_-]{4,64})\/proof$/);
    if (tbProofMatch) return await textbooks.uploadOrderProof(req, res, await user(req), tbProofMatch[1], url);
    const tbCoverMatch = path.match(/^\/api\/textbooks\/([A-Za-z0-9_-]{4,64})\/cover$/);
    if (tbCoverMatch) return await textbooks.serveCover(req, res, tbCoverMatch[1]);
    const tbPreviewMatch = path.match(/^\/api\/textbooks\/([A-Za-z0-9_-]{4,64})\/preview$/);
    if (tbPreviewMatch) return await textbooks.servePreview(req, res, await user(req), tbPreviewMatch[1]);
    const tbFileMatch = path.match(/^\/api\/textbooks\/([A-Za-z0-9_-]{4,64})\/file$/);
    if (tbFileMatch) return await textbooks.serveFile(req, res, await user(req), tbFileMatch[1]);
    const tbDeckPrevMatch = path.match(/^\/api\/textbooks\/([A-Za-z0-9_-]{4,64})\/deck-preview$/);
    if (tbDeckPrevMatch) return await textbooks.serveDeckPreview(req, res, await user(req), tbDeckPrevMatch[1]);
    const tbDeckMatch = path.match(/^\/api\/textbooks\/([A-Za-z0-9_-]{4,64})\/deck$/);
    if (tbDeckMatch) return await textbooks.serveDeck(req, res, await user(req), tbDeckMatch[1]);
    if (path === '/api/admin/textbooks' || path.startsWith('/api/admin/textbooks/')) return await textbooks.admin(req, res, await user(req), path.slice('/api/admin/textbooks'.length), url);
    if (path === '/api/coass' || path.startsWith('/api/coass/')) return await coass.handle(req, res, await user(req), path.slice('/api/coass'.length) || '/profile', url);
    if (path === '/api/admin/announcements' || path.startsWith('/api/admin/announcements/')) return await adminAnnouncements(req, res, await user(req));
    if (path === '/api/health') return await publicBanksApi(req, res, path.slice(4));
    if (path.startsWith('/api/')) { if (!await user(req)) return fail(res, 401, 'Silakan masuk terlebih dahulu.'); return await publicBanksApi(req, res, path.slice(4)); }
    return fail(res, 404, 'Bukan endpoint API. File statis dilayani otomatis oleh Vercel/CDN.');
  } catch (e) { console.error(e); fail(res, e.status || 500, e.status ? e.message : 'Terjadi gangguan pada server.'); }
}
