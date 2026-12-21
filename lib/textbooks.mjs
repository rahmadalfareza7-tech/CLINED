// CLINED · Perpustakaan Textbook Berbayar (PDF Storage + Mayar.id V2 / Midtrans + Manual Admin Grant)
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import {
  createSnapTransaction,
  fetchMidtransStatus,
  getMidtransConfig,
  mapMidtransStatus,
  verifyMidtransSignature
} from './midtrans.mjs';
import {
  createMayarPayment,
  fetchMayarPaymentStatus,
  getMayarConfig,
  verifyMayarWebhookToken
} from './mayar.mjs';
import { tryLinearizePdf } from './pdf-linearize.mjs';
import { parseFlashcardDeck } from './flashcard-tsv.mjs';
import { push as defaultSsePush } from './stream.mjs';
import { sendPush as defaultSendWebPush, vapidFromEnv } from './webpush.mjs';

export function getActivePaymentInfo(env = process.env) {
  const pref = String(env.PAYMENT_PROVIDER || '').trim().toLowerCase();
  const mayar = getMayarConfig(env);
  const midtrans = getMidtransConfig(env);
  const waNum = String(env.QRIS_WHATSAPP_NUMBER || '').replace(/\D+/g, '').slice(0, 20);

  let provider = 'qris_manual';
  if (pref === 'qris' || pref === 'qris_manual') provider = 'qris_manual';
  else if (pref === 'midtrans') provider = 'midtrans';
  else if (pref === 'mayar') provider = 'mayar';
  else if (mayar.configured) provider = 'mayar';
  else if (midtrans.configured) provider = 'midtrans';
  else provider = 'qris_manual';

  if (provider === 'qris_manual') {
    return {
      provider: 'qris_manual',
      providerLabel: 'QRIS CLINED',
      configured: true,
      mode: 'manual',
      webhookPath: '/api/textbooks/mayar/webhook',
      webhookHasToken: Boolean(mayar.webhookToken),
      qrisImageUrl: '/assets/qris-clined.png',
      merchantName: 'CLINED - BOOK & STATIONERY',
      nmid: 'ID1026662031123',
      whatsappNumber: waNum
    };
  }
  if (provider === 'midtrans') {
    return {
      provider: 'midtrans',
      providerLabel: 'Midtrans',
      configured: midtrans.configured,
      mode: midtrans.mode,
      webhookPath: '/api/textbooks/midtrans/webhook',
      webhookHasToken: false
    };
  }
  return {
    provider: 'mayar',
    providerLabel: 'Mayar.id',
    configured: mayar.configured,
    mode: mayar.mode,
    webhookPath: '/api/textbooks/mayar/webhook',
    webhookHasToken: Boolean(mayar.webhookToken)
  };
}

export const TEXTBOOK_CATEGORIES = [
  'catatan_blok',
  'flashcard_blok',
  'kedokteran_dasar',
  'klinik',
  'osce_ukmppd',
  'atlas',
  'farmakologi',
  'lainnya'
];

export const TEXTBOOK_BLOCK_CODES = [
  'BM1', 'BM2', 'HNC', 'MP1', 'MP2', 'MPT',
  'MUSKULOSKELETAL', 'RESPIRATORY', 'KARDIOLOGI', 'HEMATOLOGI',
  'GIT', 'GINJAL', 'SSP', 'PANCA INDRA', 'ENDOKRINE',
  'REPRODUKSI', 'FORENSIK', 'KEDKOM', 'KEDKEL', 'MULSIS'
];

export function normalizeBlockCode(raw) {
  const norm = String(raw ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
  return TEXTBOOK_BLOCK_CODES.includes(norm) ? norm : '';
}

const SAFE_STORAGE_KEY_RE = /^[a-zA-Z0-9_-]+\.(?:pdf|jpg|jpeg|png|webp|json)$/;
const DEFAULT_MAX_PDF_BYTES = 150 * 1024 * 1024; // 150 MB
const MAX_COVER_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_PROOF_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DECK_BYTES = 15 * 1024 * 1024; // 15 MB Anki TSV/JSON deck

function cleanStr(v, maxLen) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

export function isPdfHeader(buf) {
  if (!buf || buf.length < 5) return false;
  return buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d; // %PDF-
}

export function detectCoverImage(buf) {
  if (!buf || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: 'png', mime: 'image/png' };
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export function parseByteRange(rangeHeader, totalSize) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  const m = rangeHeader.trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!m) return { invalid: true };
  const [, startStr, endStr] = m;
  if (!startStr && !endStr) return { invalid: true };
  let start, end;
  if (!startStr) {
    const suffix = Number(endStr);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = Number(startStr);
    end = endStr ? Math.min(Number(endStr), totalSize - 1) : totalSize - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || start > end) {
    return { invalid: true };
  }
  return { start, end, invalid: false };
}

export function sanitizeTextbook(input = {}) {
  if (!input || typeof input !== 'object') return { error: 'Data textbook tidak valid.' };
  const title = cleanStr(input.title, 140);
  if (title.length < 2) return { error: 'Judul textbook minimal 2 karakter.' };
  const author = cleanStr(input.author, 120);
  const edition = cleanStr(input.edition, 40);
  const catRaw = cleanStr(input.category, 40).toLowerCase();
  const category = TEXTBOOK_CATEGORIES.includes(catRaw) ? catRaw : 'kedokteran_dasar';
  const blockCode = normalizeBlockCode(input.blockCode ?? input.block_code);
  const description = cleanStr(input.description, 500);
  const priceIdr = Math.max(0, Math.min(50_000_000, Math.round(Number(input.priceIdr ?? input.price_idr) || 0)));
  if (priceIdr > 0 && priceIdr < 1000) return { error: 'Harga buku berbayar minimal Rp 1.000 (atau 0 untuk gratis).' };
  const pageCount = Math.max(0, Math.min(50000, Math.round(Number(input.pageCount ?? input.page_count) || 0)));
  const rawPreviewCnt = input.deckPreviewCount ?? input.deck_preview_count;
  const deckPreviewCount = rawPreviewCnt === undefined || rawPreviewCnt === ''
    ? 5
    : Math.max(0, Math.min(30, Math.trunc(Number(rawPreviewCnt) || 0)));
  const badge = cleanStr(input.badge, 32);
  const sortOrder = Math.max(-9999, Math.min(9999, Math.trunc(Number(input.sortOrder ?? input.sort_order) || 0)));
  const active = input.active === undefined ? true : Boolean(input.active);
  return {
    data: { title, author, edition, category, blockCode, description, priceIdr, pageCount, deckPreviewCount, badge, sortOrder, active }
  };
}

export function sanitizePlan(input = {}) {
  if (!input || typeof input !== 'object') return { error: 'Data paket tidak valid.' };
  const name = cleanStr(input.name, 80);
  if (name.length < 2) return { error: 'Nama paket minimal 2 karakter.' };
  const subtitle = cleanStr(input.subtitle, 180);
  const durationDays = Math.max(0, Math.min(3650, Math.trunc(Number(input.durationDays ?? input.duration_days) || 0)));
  const priceIdr = Math.round(Number(input.priceIdr ?? input.price_idr) || 0);
  if (!Number.isFinite(priceIdr) || priceIdr < 1000 || priceIdr > 50_000_000) {
    return { error: 'Harga paket harus antara Rp 1.000 sampai Rp 50.000.000.' };
  }
  const badge = cleanStr(input.badge, 32);
  const sortOrder = Math.max(-9999, Math.min(9999, Math.trunc(Number(input.sortOrder ?? input.sort_order) || 0)));
  const active = input.active === undefined ? true : Boolean(input.active);
  return {
    data: { name, subtitle, durationDays, priceIdr, badge, sortOrder, active }
  };
}

export function summarizeEntitlements(rows = [], nowMs = Date.now(), isAdmin = false) {
  let hasAllAccess = Boolean(isAdmin);
  let isLifetime = Boolean(isAdmin);
  let maxExpiresMs = 0;
  const unlockedBookIds = new Set();

  for (const r of rows) {
    if (r.revoked_at) continue;
    const expMs = r.expires_at ? new Date(r.expires_at).getTime() : null;
    if (expMs !== null && expMs <= nowMs) continue;
    if (r.scope === 'all') {
      hasAllAccess = true;
      if (expMs === null) {
        isLifetime = true;
      } else if (expMs > maxExpiresMs) {
        maxExpiresMs = expMs;
      }
    } else if (r.scope === 'book' && r.textbook_id) {
      unlockedBookIds.add(String(r.textbook_id));
    }
  }

  return {
    isAdmin: Boolean(isAdmin),
    hasAllAccess,
    isLifetime,
    expiresAt: !isLifetime && maxExpiresMs > 0 ? new Date(maxExpiresMs).toISOString() : null,
    unlockedBookIds: [...unlockedBookIds]
  };
}

function bookRowToDto(r, access, includeAdmin = false) {
  const hasPdf = Boolean(r.pdf_storage_key);
  const hasDeck = Boolean(r.deck_storage_key);
  const deckCardCount = Number(r.deck_card_count || 0);
  const deckPreviewCount = Number(r.deck_preview_count ?? 5);
  const unlocked = Boolean(
    access?.hasAllAccess ||
    Number(r.price_idr) === 0 ||
    (access?.unlockedBookIds || []).includes(r.id)
  );
  const dto = {
    id: r.id,
    title: r.title,
    author: r.author || '',
    edition: r.edition || '',
    category: r.category || 'kedokteran_dasar',
    description: r.description || '',
    blockCode: r.block_code || '',
    priceIdr: Number(r.price_idr || 0),
    pageCount: Number(r.page_count || 0),
    hasPdf,
    pdfSizeBytes: Number(r.pdf_size_bytes || 0),
    hasPreview: Boolean(r.preview_storage_key),
    previewSizeBytes: Number(r.preview_size_bytes || 0),
    hasDeck,
    deckCardCount,
    deckPreviewCount,
    coverUrl: r.cover_storage_key ? `/api/textbooks/${encodeURIComponent(r.id)}/cover?v=${encodeURIComponent(r.cover_storage_key)}` : '',
    badge: r.badge || '',
    sortOrder: Number(r.sort_order || 0),
    active: Boolean(r.active),
    unlocked
  };
  if (includeAdmin) {
    dto.views = Number(r.views || 0);
    dto.pdfStorageKey = r.pdf_storage_key || '';
    dto.previewStorageKey = r.preview_storage_key || '';
    dto.deckStorageKey = r.deck_storage_key || '';
    dto.createdAt = r.created_at;
    dto.updatedAt = r.updated_at;
  }
  return dto;
}

function planRowToDto(r) {
  return {
    id: r.id,
    name: r.name,
    subtitle: r.subtitle || '',
    durationDays: Number(r.duration_days || 0),
    priceIdr: Number(r.price_idr || 0),
    badge: r.badge || '',
    sortOrder: Number(r.sort_order || 0),
    active: Boolean(r.active)
  };
}

function orderRowToDto(r, includeAdmin = false) {
  const hasProof = Boolean(r.proof_storage_key);
  const dto = {
    orderId: r.order_id,
    userId: r.user_id,
    userName: r.user_name || undefined,
    userUsername: r.user_username || undefined,
    provider: r.provider || 'qris_manual',
    itemType: r.item_type,
    planId: r.plan_id || null,
    textbookId: r.textbook_id || null,
    itemTitle: r.item_title,
    durationDays: Number(r.duration_days || 0),
    grossAmount: Number(r.gross_amount || 0),
    status: r.status,
    paymentType: r.payment_type || '',
    redirectUrl: r.status === 'pending' ? (r.midtrans_redirect_url || '') : '',
    hasProof,
    proofNote: r.proof_note || '',
    proofUploadedAt: r.proof_uploaded_at || null,
    paidAt: r.paid_at || null,
    createdAt: r.created_at
  };
  if (includeAdmin && hasProof) {
    dto.proofUrl = `/api/admin/textbooks/orders/${encodeURIComponent(r.order_id)}/proof`;
  }
  return dto;
}

export function createTextbooks({
  getPool,
  body,
  json,
  fail,
  origin,
  limit,
  env = process.env,
  fetchImpl = fetch,
  pushEvent = defaultSsePush,
  sendWebPush = defaultSendWebPush
}) {
  let tablesReady = false;
  const rootDir = resolve(env.TEXTBOOK_STORAGE_DIR || join(process.cwd(), 'storage', 'textbooks'));
  const previewsDir = join(rootDir, 'previews');
  const coversDir = join(rootDir, 'covers');
  const proofsDir = join(rootDir, 'proofs');
  const decksDir = join(rootDir, 'decks');
  const maxPdfBytes = Number(env.MAX_TEXTBOOK_PDF_BYTES || DEFAULT_MAX_PDF_BYTES);

  // Cache singkat in-memory untuk mempercepat burst HTTP 206 Range chunks PDF (tanpa query DB & fs.stat berulang)
  const STREAM_CACHE_TTL_MS = 20_000;
  const bookMetaCache = new Map();
  const fileStatCache = new Map();
  const allowedAccessCache = new Map();

  function invalidateBookCache(bookId) {
    if (bookId) bookMetaCache.delete(bookId);
    else bookMetaCache.clear();
    fileStatCache.clear();
  }

  function invalidateAccessCache(userId) {
    if (!userId) {
      allowedAccessCache.clear();
      return;
    }
    const prefix = `${userId}:`;
    for (const key of allowedAccessCache.keys()) {
      if (key.startsWith(prefix)) allowedAccessCache.delete(key);
    }
  }

  /** Kirim notifikasi real-time (SSE + Web Push) saat akses Shop/QRIS pengguna aktif. */
  async function notifyUserUnlocked(userId, { orderId = '', itemTitle = '', itemType = 'book', textbookId = '', source = 'qris_manual' } = {}) {
    if (!userId) return;
    const titleStr = cleanStr(itemTitle || 'Shop CLINED', 140) || 'Shop CLINED';
    const payload = {
      orderId: String(orderId || ''),
      itemTitle: titleStr,
      itemType: String(itemType || 'book'),
      textbookId: String(textbookId || ''),
      source: String(source || 'qris_manual'),
      at: Date.now()
    };
    try {
      pushEvent(userId, 'textbook_unlocked', payload);
    } catch {}

    const vapid = vapidFromEnv(env);
    if (!vapid) return;
    try {
      const subRes = await getPool().query(
        'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1 LIMIT 10',
        [userId]
      );
      const subs = Array.isArray(subRes?.rows) ? subRes.rows : [];
      if (!subs.length) return;
      const pushBody = {
        title: '🎉 Pembayaran Disetujui!',
        body: `Akses "${titleStr}" sekarang sudah terbuka di Shop CLINED.`,
        tag: 'clined-shop-unlock',
        url: '/app.html',
        alwaysShow: true
      };
      await Promise.all(subs.map(async s => {
        try {
          const r = await sendWebPush(s, pushBody, vapid, { fetchImpl });
          if (r?.gone) {
            await getPool().query('DELETE FROM push_subscriptions WHERE endpoint = $1', [s.endpoint]).catch(() => {});
          }
        } catch {}
      }));
    } catch {}
  }

  /** Kirim notifikasi real-time (SSE + Web Push) saat akses sementara dicabut oleh Admin. */
  async function notifyUserRevoked(userId, { orderId = '', itemTitle = '', reason = '' } = {}) {
    if (!userId) return;
    const titleStr = cleanStr(itemTitle || 'Shop CLINED', 140) || 'Shop CLINED';
    const reasonStr = cleanStr(reason || 'Bukti pembayaran belum terverifikasi.', 180);
    const payload = {
      orderId: String(orderId || ''),
      itemTitle: titleStr,
      reason: reasonStr,
      at: Date.now()
    };
    try {
      pushEvent(userId, 'textbook_revoked', payload);
    } catch {}

    const vapid = vapidFromEnv(env);
    if (!vapid) return;
    try {
      const subRes = await getPool().query(
        'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1 LIMIT 10',
        [userId]
      );
      const subs = Array.isArray(subRes?.rows) ? subRes.rows : [];
      if (!subs.length) return;
      const pushBody = {
        title: '⚠️ Akses Sementara Dicabut',
        body: `Akses "${titleStr}" dicabut: ${reasonStr}`,
        tag: `clined-shop-revoke-${String(orderId || Date.now())}`,
        url: '/app.html',
        alwaysShow: true
      };
      await Promise.all(subs.map(async s => {
        try {
          const r = await sendWebPush(s, pushBody, vapid, { fetchImpl });
          if (r?.gone) {
            await getPool().query('DELETE FROM push_subscriptions WHERE endpoint = $1', [s.endpoint]).catch(() => {});
          }
        } catch {}
      }));
    } catch {}
  }

  /** Kirim notifikasi real-time (SSE + Web Push) ke semua Admin saat ada pesanan/pembelian baru. */
  async function notifyAdminsNewOrder({ orderId = '', itemTitle = '', itemType = 'book', grossAmount = 0, buyerName = '', buyerUsername = '', provider = 'qris_manual', status = 'pending' } = {}) {
    let adminIds = [];
    try {
      const ar = await getPool().query("SELECT id FROM users WHERE role IN ('admin', 'developer') LIMIT 20");
      adminIds = (ar?.rows || []).map(r => r.id).filter(Boolean);
    } catch {}
    if (!adminIds.length) return;

    const titleStr = cleanStr(itemTitle || 'Shop CLINED', 140) || 'Shop CLINED';
    const buyerLabel = buyerUsername ? `@${cleanStr(buyerUsername, 32)}` : (cleanStr(buyerName, 40) || 'Member');
    const amountNum = Math.max(0, Math.round(Number(grossAmount) || 0));
    const amountStr = amountNum > 0 ? `Rp ${amountNum.toLocaleString('id-ID')}` : 'Gratis';
    const payload = {
      orderId: String(orderId || ''),
      itemTitle: titleStr,
      itemType: String(itemType || 'book'),
      grossAmount: amountNum,
      buyerName: cleanStr(buyerName, 60),
      buyerUsername: cleanStr(buyerUsername, 40),
      provider: String(provider || 'qris_manual'),
      status: String(status || 'pending'),
      at: Date.now()
    };

    for (const adminId of adminIds) {
      try { pushEvent(adminId, 'admin_new_order', payload); } catch {}
    }

    const vapid = vapidFromEnv(env);
    if (!vapid) return;
    try {
      const subRes = await getPool().query(
        'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ANY($1::uuid[]) LIMIT 40',
        [adminIds]
      );
      const subs = Array.isArray(subRes?.rows) ? subRes.rows : [];
      if (!subs.length) return;
      const pushBody = {
        title: status === 'paid' ? '💰 Pembelian Baru Masuk!' : '🛒 Bukti Bayar Masuk (Akses Terbuka)',
        body: status === 'paid'
          ? `${buyerLabel} membeli "${titleStr}" (${amountStr}).`
          : `${buyerLabel} kirim bukti "${titleStr}" (${amountStr}) — cek & cabut bila tidak valid.`,
        tag: `clined-admin-order-${String(orderId || Date.now())}`,
        url: '/app.html',
        alwaysShow: true
      };
      await Promise.all(subs.map(async s => {
        try {
          const r = await sendWebPush(s, pushBody, vapid, { fetchImpl });
          if (r?.gone) {
            await getPool().query('DELETE FROM push_subscriptions WHERE endpoint = $1', [s.endpoint]).catch(() => {});
          }
        } catch {}
      }));
    } catch {}
  }

  async function getBookCached(bookId) {
    const now = Date.now();
    const hit = bookMetaCache.get(bookId);
    if (hit && hit.expiresAt > now) return hit.row;
    const r = await getPool().query(
      'SELECT id, title, active, price_idr, block_code, pdf_storage_key, preview_storage_key, deck_storage_key, deck_card_count, deck_preview_count FROM textbooks WHERE id = $1',
      [bookId]
    );
    const row = r.rows[0] || null;
    if (row) {
      if (bookMetaCache.size > 300) bookMetaCache.clear();
      bookMetaCache.set(bookId, { row, expiresAt: now + STREAM_CACHE_TTL_MS });
    }
    return row;
  }

  async function getFileStatCached(fullPath) {
    const now = Date.now();
    const hit = fileStatCache.get(fullPath);
    if (hit && hit.expiresAt > now) return hit.info;
    const st = await stat(fullPath);
    const info = {
      size: st.size,
      mtimeMs: st.mtimeMs,
      etag: `"${st.size.toString(16)}-${Math.trunc(st.mtimeMs).toString(16)}"`,
      lastModified: new Date(st.mtimeMs).toUTCString()
    };
    if (fileStatCache.size > 300) fileStatCache.clear();
    fileStatCache.set(fullPath, { info, expiresAt: now + STREAM_CACHE_TTL_MS });
    return info;
  }

  async function ensureDirs() {
    await mkdir(rootDir, { recursive: true });
    await mkdir(previewsDir, { recursive: true });
    await mkdir(coversDir, { recursive: true });
    await mkdir(proofsDir, { recursive: true });
    await mkdir(decksDir, { recursive: true });
  }

  function resolveSafeFile(baseDir, key) {
    if (!key || !SAFE_STORAGE_KEY_RE.test(key)) return null;
    const full = resolve(baseDir, key);
    if (!full.startsWith(baseDir + sep)) return null;
    return full;
  }

  async function removeFileQuiet(baseDir, key) {
    const full = resolveSafeFile(baseDir, key);
    if (!full) return;
    try { await unlink(full); } catch {}
  }

  async function ensureTables() {
    if (tablesReady) return;
    const db = getPool();
    await db.query(`
      CREATE TABLE IF NOT EXISTS textbooks (
        id TEXT PRIMARY KEY,
        title VARCHAR(140) NOT NULL,
        author VARCHAR(120) NOT NULL DEFAULT '',
        edition VARCHAR(40) NOT NULL DEFAULT '',
        category VARCHAR(40) NOT NULL DEFAULT 'kedokteran_dasar',
        block_code VARCHAR(32) NOT NULL DEFAULT '',
        description VARCHAR(500) NOT NULL DEFAULT '',
        price_idr INT NOT NULL DEFAULT 0,
        page_count INT NOT NULL DEFAULT 0,
        pdf_storage_key TEXT NOT NULL DEFAULT '',
        pdf_size_bytes BIGINT NOT NULL DEFAULT 0,
        preview_storage_key TEXT NOT NULL DEFAULT '',
        preview_size_bytes BIGINT NOT NULL DEFAULT 0,
        cover_storage_key TEXT NOT NULL DEFAULT '',
        cover_mime VARCHAR(40) NOT NULL DEFAULT '',
        badge VARCHAR(32) NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0,
        active BOOLEAN NOT NULL DEFAULT true,
        views INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await db.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS block_code VARCHAR(32) NOT NULL DEFAULT ''`).catch(() => {});
    await db.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS preview_storage_key TEXT NOT NULL DEFAULT ''`).catch(() => {});
    await db.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS preview_size_bytes BIGINT NOT NULL DEFAULT 0`).catch(() => {});
    await db.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_storage_key TEXT NOT NULL DEFAULT ''`).catch(() => {});
    await db.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_card_count INT NOT NULL DEFAULT 0`).catch(() => {});
    await db.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_preview_count INT NOT NULL DEFAULT 5`).catch(() => {});
    await db.query(`
      CREATE TABLE IF NOT EXISTS textbook_plans (
        id TEXT PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        subtitle VARCHAR(180) NOT NULL DEFAULT '',
        duration_days INT NOT NULL DEFAULT 30,
        price_idr INT NOT NULL DEFAULT 39000,
        badge VARCHAR(32) NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0,
        active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS textbook_orders (
        order_id TEXT PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider VARCHAR(24) NOT NULL DEFAULT 'qris_manual',
        item_type VARCHAR(16) NOT NULL,
        plan_id TEXT REFERENCES textbook_plans(id) ON DELETE SET NULL,
        textbook_id TEXT REFERENCES textbooks(id) ON DELETE SET NULL,
        item_title VARCHAR(140) NOT NULL,
        duration_days INT NOT NULL DEFAULT 0,
        gross_amount INT NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'pending',
        payment_type VARCHAR(40) NOT NULL DEFAULT '',
        midtrans_token TEXT NOT NULL DEFAULT '',
        midtrans_redirect_url TEXT NOT NULL DEFAULT '',
        midtrans_transaction_id TEXT NOT NULL DEFAULT '',
        proof_storage_key TEXT NOT NULL DEFAULT '',
        proof_mime VARCHAR(40) NOT NULL DEFAULT '',
        proof_note VARCHAR(200) NOT NULL DEFAULT '',
        proof_uploaded_at TIMESTAMPTZ,
        raw_notification JSONB,
        paid_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await db.query(`ALTER TABLE textbook_orders ADD COLUMN IF NOT EXISTS provider VARCHAR(24) NOT NULL DEFAULT 'qris_manual'`).catch(() => {});
    await db.query(`ALTER TABLE textbook_orders ADD COLUMN IF NOT EXISTS proof_storage_key TEXT NOT NULL DEFAULT ''`).catch(() => {});
    await db.query(`ALTER TABLE textbook_orders ADD COLUMN IF NOT EXISTS proof_mime VARCHAR(40) NOT NULL DEFAULT ''`).catch(() => {});
    await db.query(`ALTER TABLE textbook_orders ADD COLUMN IF NOT EXISTS proof_note VARCHAR(200) NOT NULL DEFAULT ''`).catch(() => {});
    await db.query(`ALTER TABLE textbook_orders ADD COLUMN IF NOT EXISTS proof_uploaded_at TIMESTAMPTZ`).catch(() => {});
    await db.query(`
      CREATE TABLE IF NOT EXISTS textbook_entitlements (
        id TEXT PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        scope VARCHAR(16) NOT NULL,
        textbook_id TEXT REFERENCES textbooks(id) ON DELETE CASCADE,
        source VARCHAR(24) NOT NULL DEFAULT 'qris_manual',
        order_id TEXT REFERENCES textbook_orders(order_id) ON DELETE SET NULL,
        note VARCHAR(180) NOT NULL DEFAULT '',
        granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
        expires_at TIMESTAMPTZ,
        revoked_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await db.query(`ALTER TABLE textbook_entitlements DROP CONSTRAINT IF EXISTS textbook_entitlements_source_check`).catch(() => {});
    await db.query(`ALTER TABLE textbook_entitlements ADD CONSTRAINT textbook_entitlements_source_check CHECK (source IN ('qris_pending', 'qris_manual', 'mayar', 'midtrans', 'admin_grant'))`).catch(() => {});
    tablesReady = true;
  }

  async function getUserAccess(u) {
    const isAdmin = u?.role === 'admin' || u?.role === 'developer';
    const { rows } = await getPool().query(
      `SELECT id, scope, textbook_id, expires_at, revoked_at
         FROM textbook_entitlements
        WHERE user_id = $1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())`,
      [u.id]
    );
    return summarizeEntitlements(rows, Date.now(), isAdmin);
  }

  function resolvePublicOrigin(req) {
    const configured = String(env.APP_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    if (configured) return configured;
    const hOrigin = String(req.headers?.origin || '').trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(hOrigin)) return hOrigin;
    const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || 'www.clined.web.id').split(',')[0].trim();
    const proto = String(req.headers?.['x-forwarded-proto'] || 'https').split(',')[0].trim();
    return `${proto}://${host}`;
  }

  /** Pastikan entitlement untuk order sudah ada (dipakai saat akses instan QRIS maupun approval). */
  async function ensureOrderEntitlement(dbClient, ord, entSource) {
    const existingEnt = await dbClient.query(
      'SELECT id, source FROM textbook_entitlements WHERE order_id = $1 LIMIT 1',
      [ord.order_id]
    );
    if (existingEnt.rows.length) {
      if (entSource !== 'qris_pending') {
        await dbClient.query(
          'UPDATE textbook_entitlements SET source = $2, revoked_at = NULL WHERE id = $1',
          [existingEnt.rows[0].id, entSource]
        );
      }
      return { created: false, id: existingEnt.rows[0].id };
    }
    const entId = 'tbe_' + randomBytes(8).toString('hex');
    if (ord.item_type === 'plan') {
      let expiresAt = null;
      const days = Number(ord.duration_days || 0);
      if (days > 0) {
        const cur = await dbClient.query(
          `SELECT MAX(expires_at) AS max_exp
             FROM textbook_entitlements
            WHERE user_id = $1 AND scope = 'all' AND revoked_at IS NULL AND expires_at > now()`,
          [ord.user_id]
        );
        const baseMs = cur.rows[0]?.max_exp ? Math.max(Date.now(), new Date(cur.rows[0].max_exp).getTime()) : Date.now();
        expiresAt = new Date(baseMs + days * 86_400_000).toISOString();
      }
      await dbClient.query(
        `INSERT INTO textbook_entitlements (id, user_id, scope, textbook_id, source, order_id, note, expires_at)
         VALUES ($1, $2, 'all', NULL, $3, $4, $5, $6)`,
        [entId, ord.user_id, entSource, ord.order_id, ord.item_title, expiresAt]
      );
      return { created: true, id: entId };
    }
    if (ord.item_type === 'book' && ord.textbook_id) {
      await dbClient.query(
        `INSERT INTO textbook_entitlements (id, user_id, scope, textbook_id, source, order_id, note, expires_at)
         VALUES ($1, $2, 'book', $3, $4, $5, $6, NULL)`,
        [entId, ord.user_id, ord.textbook_id, entSource, ord.order_id, ord.item_title]
      );
      return { created: true, id: entId };
    }
    return { created: false, id: '' };
  }

  /** Update order status & atomically grant (or revoke on refund) entitlement. Idempotent! */
  async function applyOrderStatus(orderId, { newStatus, paymentType = '', transactionId = '', rawNotification = null }) {
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const ordRes = await client.query('SELECT * FROM textbook_orders WHERE order_id = $1 FOR UPDATE', [orderId]);
      const ord = ordRes.rows[0];
      if (!ord) {
        await client.query('ROLLBACK');
        return null;
      }

      // Jangan turunkan status paid menjadi pending/expired kalau ada webhook telat
      const effectiveStatus = (ord.status === 'paid' && newStatus !== 'refunded') ? 'paid' : newStatus;
      const paidAtSql = effectiveStatus === 'paid' && !ord.paid_at ? 'now()' : 'paid_at';

      const updRes = await client.query(
        `UPDATE textbook_orders
            SET status = $2,
                payment_type = CASE WHEN $3 <> '' THEN $3 ELSE payment_type END,
                midtrans_transaction_id = CASE WHEN $4 <> '' THEN $4 ELSE midtrans_transaction_id END,
                raw_notification = COALESCE($5::jsonb, raw_notification),
                paid_at = ${paidAtSql},
                updated_at = now()
          WHERE order_id = $1
          RETURNING *`,
        [orderId, effectiveStatus, paymentType, transactionId, rawNotification ? JSON.stringify(rawNotification) : null]
      );
      const updated = updRes.rows[0];

      if (effectiveStatus === 'paid') {
        const entSource = ord.provider === 'midtrans' ? 'midtrans' : (ord.provider === 'qris_manual' ? 'qris_manual' : 'mayar');
        await ensureOrderEntitlement(client, ord, entSource);
      } else if (effectiveStatus === 'refunded') {
        await client.query(
          `UPDATE textbook_entitlements
              SET revoked_at = COALESCE(revoked_at, now())
            WHERE order_id = $1`,
          [orderId]
        );
      }

      await client.query('COMMIT');
      invalidateAccessCache(ord.user_id);
      if (ord.status !== 'paid' && effectiveStatus === 'paid') {
        notifyUserUnlocked(ord.user_id, {
          orderId,
          itemTitle: ord.item_title,
          itemType: ord.item_type,
          textbookId: ord.textbook_id || '',
          source: paymentType || ord.provider || 'qris_manual'
        }).catch(() => {});
        if (ord.provider && ord.provider !== 'qris_manual') {
          notifyAdminsNewOrder({
            orderId,
            itemTitle: ord.item_title,
            itemType: ord.item_type,
            grossAmount: ord.gross_amount,
            buyerName: '',
            buyerUsername: '',
            provider: ord.provider,
            status: 'paid'
          }).catch(() => {});
        }
      }
      return updated;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── Public / Student Endpoints ────────────────────────────────────────────

  async function catalog(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const access = await getUserAccess(u);
    const [booksRes, plansRes] = await Promise.all([
      getPool().query(
        `SELECT * FROM textbooks
          WHERE active = true
          ORDER BY sort_order ASC, created_at DESC
          LIMIT 200`
      ),
      getPool().query(
        `SELECT * FROM textbook_plans
          WHERE active = true
          ORDER BY sort_order ASC, price_idr ASC
          LIMIT 20`
      )
    ]);
    const pay = getActivePaymentInfo(env);
    return json(res, 200, {
      ok: true,
      access,
      payment: {
        provider: pay.provider,
        providerLabel: pay.providerLabel,
        configured: pay.configured,
        mode: pay.mode,
        ...(pay.qrisImageUrl ? { qrisImageUrl: pay.qrisImageUrl, merchantName: pay.merchantName, nmid: pay.nmid, whatsappNumber: pay.whatsappNumber || '' } : {})
      },
      midtrans: { configured: pay.configured, mode: pay.mode },
      plans: plansRes.rows.map(planRowToDto),
      textbooks: booksRes.rows.map(r => bookRowToDto(r, access, false))
    });
  }

  async function serveCover(req, res, bookId) {
    if (!['GET', 'HEAD'].includes(req.method)) return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const r = await getPool().query('SELECT cover_storage_key, cover_mime FROM textbooks WHERE id = $1', [bookId]);
    const row = r.rows[0];
    if (!row?.cover_storage_key) return fail(res, 404, 'Sampul tidak ditemukan.');
    const fullPath = resolveSafeFile(coversDir, row.cover_storage_key);
    if (!fullPath) return fail(res, 404, 'Sampul tidak ditemukan.');
    let st;
    try { st = await stat(fullPath); } catch { return fail(res, 404, 'File sampul tidak ditemukan.'); }
    res.writeHead(200, {
      'Content-Type': row.cover_mime || 'image/jpeg',
      'Content-Length': st.size,
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(fullPath).pipe(res);
  }

  async function streamPdfWithRange(req, res, fullPath, onRead, opts = {}) {
    let st;
    try { st = await getFileStatCached(fullPath); } catch { return fail(res, 404, 'File PDF tidak ditemukan di server.'); }

    const total = st.size;
    const isDownload = Boolean(opts.download);
    const safeName = String(opts.filename || 'CLINED-Ebook.pdf')
      .replace(/[^a-zA-Z0-9._\- ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'CLINED-Ebook.pdf';
    const finalName = /\.pdf$/i.test(safeName) ? safeName : `${safeName}.pdf`;
    const disposition = isDownload
      ? `attachment; filename="${finalName}"`
      : 'inline';
    const rangeHeader = isDownload ? null : req.headers?.range;
    const baseHeaders = {
      'Content-Type': 'application/pdf',
      'Content-Disposition': disposition,
      'Accept-Ranges': 'bytes',
      'Cache-Control': isDownload ? 'private, no-store, no-transform' : 'private, max-age=300, no-transform',
      'ETag': st.etag,
      'Last-Modified': st.lastModified,
      'X-Accel-Buffering': 'no',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff'
    };

    const pipeStream = stream => {
      stream.on('error', () => { try { res.end(); } catch {} });
      if (typeof req.on === 'function') {
        req.on('close', () => {
          if (!res.writableEnded) {
            try { stream.destroy(); } catch {}
          }
        });
      }
      stream.pipe(res);
    };

    if (rangeHeader) {
      const parsed = parseByteRange(rangeHeader, total);
      if (!parsed || parsed.invalid) {
        res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${total}` });
        return res.end();
      }
      if (parsed.start === 0 && req.method === 'GET' && typeof onRead === 'function') onRead();
      const chunkLen = parsed.end - parsed.start + 1;
      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${parsed.start}-${parsed.end}/${total}`,
        'Content-Length': chunkLen
      });
      if (req.method === 'HEAD') return res.end();
      const stream = createReadStream(fullPath, { start: parsed.start, end: parsed.end, highWaterMark: 256 * 1024 });
      pipeStream(stream);
      return;
    }

    if (req.method === 'GET' && typeof onRead === 'function') onRead();
    res.writeHead(200, { ...baseHeaders, 'Content-Length': total });
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(fullPath, { highWaterMark: 256 * 1024 });
    pipeStream(stream);
  }

  async function servePreview(req, res, u, bookId) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (!['GET', 'HEAD'].includes(req.method)) return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const book = await getBookCached(bookId);
    if (!book || (!book.active && u.role !== 'admin' && u.role !== 'developer')) {
      return fail(res, 404, 'Textbook tidak ditemukan.');
    }
    if (!book.preview_storage_key) return fail(res, 404, 'Preview belum tersedia untuk textbook ini.');
    const fullPath = resolveSafeFile(previewsDir, book.preview_storage_key);
    if (!fullPath) return fail(res, 404, 'File preview tidak valid.');
    return await streamPdfWithRange(req, res, fullPath, null);
  }

  async function serveFile(req, res, u, bookId) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (!['GET', 'HEAD'].includes(req.method)) return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const book = await getBookCached(bookId);
    if (!book || (!book.active && u.role !== 'admin' && u.role !== 'developer')) {
      return fail(res, 404, 'Textbook tidak ditemukan.');
    }
    if (!book.pdf_storage_key) return fail(res, 404, 'File PDF belum diunggah oleh admin.');

    const cacheKey = `${u.id}:${u.role}:${book.id}`;
    const now = Date.now();
    let allowed = Number(book.price_idr) === 0 || u.role === 'admin' || u.role === 'developer';
    if (!allowed) {
      const hit = allowedAccessCache.get(cacheKey);
      if (hit && hit > now) {
        allowed = true;
      } else {
        const access = await getUserAccess(u);
        allowed = access.hasAllAccess || access.unlockedBookIds.includes(book.id);
        if (allowed) {
          if (allowedAccessCache.size > 1000) allowedAccessCache.clear();
          allowedAccessCache.set(cacheKey, now + STREAM_CACHE_TTL_MS);
        }
      }
    }
    if (!allowed) {
      return json(res, 403, { error: 'Akses berbayar diperlukan untuk membaca textbook ini.', needsPayment: true });
    }

    const fullPath = resolveSafeFile(rootDir, book.pdf_storage_key);
    if (!fullPath) return fail(res, 404, 'File PDF tidak valid.');
    let wantsDownload = false;
    try {
      const parsedUrl = new URL(req.url || '/', 'http://localhost');
      wantsDownload = parsedUrl.searchParams.get('download') === '1';
    } catch {}
    return await streamPdfWithRange(req, res, fullPath, () => {
      getPool().query('UPDATE textbooks SET views = views + 1 WHERE id = $1', [book.id]).catch(() => {});
    }, {
      download: wantsDownload,
      filename: `${book.title || 'CLINED-Ebook'}.pdf`,
    });
  }

  async function isUserAllowedBook(u, book) {
    if (Number(book.price_idr) === 0 || u.role === 'admin' || u.role === 'developer') return true;
    const cacheKey = `${u.id}:${u.role}:${book.id}`;
    const now = Date.now();
    const hit = allowedAccessCache.get(cacheKey);
    if (hit && hit > now) return true;
    const access = await getUserAccess(u);
    const allowed = access.hasAllAccess || access.unlockedBookIds.includes(book.id);
    if (allowed) {
      if (allowedAccessCache.size > 1000) allowedAccessCache.clear();
      allowedAccessCache.set(cacheKey, now + STREAM_CACHE_TTL_MS);
    }
    return allowed;
  }

  async function loadDeckPayload(book) {
    const fullPath = resolveSafeFile(decksDir, book.deck_storage_key);
    if (!fullPath) return null;
    try {
      const raw = await readFile(fullPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.cards)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  async function serveDeckPreview(req, res, u, bookId) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const book = await getBookCached(bookId);
    if (!book || (!book.active && u.role !== 'admin' && u.role !== 'developer')) {
      return fail(res, 404, 'Deck flashcard tidak ditemukan.');
    }
    if (!book.deck_storage_key) return fail(res, 404, 'Deck flashcard belum diunggah oleh admin.');
    const previewLimit = Math.max(0, Math.min(30, Number(book.deck_preview_count ?? 5)));
    if (previewLimit <= 0) {
      return fail(res, 404, 'Preview flashcard tidak diaktifkan untuk deck ini.');
    }
    const payload = await loadDeckPayload(book);
    if (!payload) return fail(res, 404, 'File deck flashcard tidak ditemukan di server.');
    const sampleCards = payload.cards.slice(0, previewLimit);
    return json(res, 200, {
      ok: true,
      preview: true,
      deck: {
        id: book.id,
        title: book.title || '',
        blockCode: book.block_code || '',
        totalCards: payload.cards.length,
        previewCount: sampleCards.length,
        departments: Array.isArray(payload.departments) ? payload.departments : [],
        cards: sampleCards
      }
    });
  }

  async function serveDeck(req, res, u, bookId) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const book = await getBookCached(bookId);
    if (!book || (!book.active && u.role !== 'admin' && u.role !== 'developer')) {
      return fail(res, 404, 'Deck flashcard tidak ditemukan.');
    }
    if (!book.deck_storage_key) return fail(res, 404, 'Deck flashcard belum diunggah oleh admin.');

    const allowed = await isUserAllowedBook(u, book);
    if (!allowed) {
      return json(res, 403, { error: 'Akses berbayar diperlukan untuk membuka seluruh flashcard ini.', needsPayment: true });
    }

    const payload = await loadDeckPayload(book);
    if (!payload) return fail(res, 404, 'File deck flashcard tidak ditemukan di server.');
    getPool().query('UPDATE textbooks SET views = views + 1 WHERE id = $1', [book.id]).catch(() => {});
    return json(res, 200, {
      ok: true,
      preview: false,
      deck: {
        id: book.id,
        title: book.title || '',
        blockCode: book.block_code || '',
        totalCards: payload.cards.length,
        previewCount: Number(book.deck_preview_count ?? 5),
        departments: Array.isArray(payload.departments) ? payload.departments : [],
        cards: payload.cards
      }
    });
  }

  async function resolveCheckoutTarget(u, { itemType, planId: rawPlanId, textbookId: rawBookId }) {
    const type = String(itemType || '').trim();
    if (type !== 'plan' && type !== 'book') {
      return { error: { status: 400, msg: 'Tipe pembelian harus "plan" atau "book".' } };
    }

    const access = await getUserAccess(u);
    let itemId = '';
    let itemTitle = '';
    let grossAmount = 0;
    let durationDays = 0;
    let planId = null;
    let textbookId = null;

    if (type === 'plan') {
      if (access.isLifetime && !access.isAdmin) {
        return { error: { status: 409, msg: 'Kamu sudah memiliki Akses Seumur Hidup untuk seluruh textbook.' } };
      }
      const pid = cleanStr(rawPlanId, 64);
      const pr = await getPool().query('SELECT * FROM textbook_plans WHERE id = $1 AND active = true', [pid]);
      const plan = pr.rows[0];
      if (!plan) return { error: { status: 404, msg: 'Paket langganan tidak ditemukan atau tidak aktif.' } };
      planId = plan.id;
      itemId = plan.id;
      itemTitle = plan.name;
      grossAmount = Number(plan.price_idr);
      durationDays = Number(plan.duration_days || 0);
    } else {
      const bid = cleanStr(rawBookId, 64);
      const br = await getPool().query('SELECT * FROM textbooks WHERE id = $1 AND active = true', [bid]);
      const book = br.rows[0];
      if (!book) return { error: { status: 404, msg: 'Textbook tidak ditemukan.' } };
      if (Number(book.price_idr) <= 0) return { error: { status: 400, msg: 'Textbook ini gratis, langsung bisa dibaca.' } };
      if (!access.isAdmin && (access.isLifetime || access.unlockedBookIds.includes(book.id))) {
        return { error: { status: 409, msg: 'Textbook ini sudah terbuka di akun kamu.' } };
      }
      textbookId = book.id;
      itemId = book.id;
      itemTitle = book.title;
      grossAmount = Number(book.price_idr);
    }

    return { itemType: type, itemId, itemTitle, grossAmount, durationDays, planId, textbookId };
  }

  async function checkout(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    if (limit && !limit(req, res, 15)) return;
    await ensureTables();

    const data = await body(req, 16_000);
    const target = await resolveCheckoutTarget(u, {
      itemType: data?.itemType,
      planId: data?.planId,
      textbookId: data?.textbookId
    });
    if (target.error) return fail(res, target.error.status, target.error.msg);

    const { itemType, itemId, itemTitle, grossAmount, durationDays, planId, textbookId } = target;
    const pay = getActivePaymentInfo(env);

    // For QRIS Manual, do NOT insert a pending order yet — require proof image on /api/textbooks/qris/submit
    if (pay.provider === 'qris_manual') {
      return json(res, 200, {
        ok: true,
        requiresProof: true,
        provider: 'qris_manual',
        providerLabel: pay.providerLabel,
        mode: 'manual',
        itemType,
        planId,
        textbookId,
        itemTitle,
        grossAmount,
        durationDays,
        qris: {
          imageUrl: pay.qrisImageUrl,
          merchantName: pay.merchantName,
          nmid: pay.nmid,
          whatsappNumber: pay.whatsappNumber || ''
        }
      });
    }

    const orderId = `CLTB-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    const finishUrl = `${resolvePublicOrigin(req)}/app.html?tb_order=${encodeURIComponent(orderId)}`;

    let token = '';
    let txId = '';
    let redirectUrl = '';
    let mode = pay.mode;

    if (pay.provider === 'midtrans') {
      const snap = await createSnapTransaction({
        orderId,
        grossAmount,
        itemId,
        itemName: itemTitle,
        customer: { name: u.name, username: u.username, email: u.email },
        finishUrl,
        env,
        fetchImpl
      });
      token = snap.token;
      redirectUrl = snap.redirectUrl;
      mode = snap.mode;
    } else {
      const mayarRes = await createMayarPayment({
        orderId,
        grossAmount,
        itemId,
        itemName: itemTitle,
        customer: { name: u.name, username: u.username, email: u.email },
        redirectUrl: finishUrl,
        env,
        fetchImpl
      });
      token = mayarRes.paymentId;
      txId = mayarRes.transactionId;
      redirectUrl = mayarRes.redirectUrl;
      mode = mayarRes.mode;
    }

    await getPool().query(
      `INSERT INTO textbook_orders
         (order_id, user_id, provider, item_type, plan_id, textbook_id, item_title, duration_days, gross_amount, status, midtrans_token, midtrans_redirect_url, midtrans_transaction_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10, $11, $12)`,
      [orderId, u.id, pay.provider, itemType, planId, textbookId, itemTitle, durationDays, grossAmount, token, redirectUrl, txId]
    );

    return json(res, 200, {
      ok: true,
      orderId,
      provider: pay.provider,
      providerLabel: pay.providerLabel,
      token,
      redirectUrl,
      mode
    });
  }

  async function submitQrisOrder(req, res, u, urlObj = null) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    if (limit && !limit(req, res, 15)) return;
    await ensureTables();
    await ensureDirs();

    const parsedUrl = urlObj || new URL(req.url, 'http://localhost');
    const target = await resolveCheckoutTarget(u, {
      itemType: parsedUrl.searchParams.get('itemType') || '',
      planId: parsedUrl.searchParams.get('planId') || '',
      textbookId: parsedUrl.searchParams.get('textbookId') || ''
    });
    if (target.error) return fail(res, target.error.status, target.error.msg);

    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_PROOF_BYTES) return fail(res, 413, 'Ukuran bukti transfer maksimal 10 MB.');
      chunks.push(buf);
    }
    const full = Buffer.concat(chunks);
    const info = full.length > 0 ? detectCoverImage(full) : null;
    if (!info) {
      return fail(res, 400, 'Wajib melampirkan screenshot bukti pembayaran (JPG, PNG, atau WebP) sebelum mengirim pesanan.');
    }

    const note = cleanStr(parsedUrl.searchParams.get('note') || '', 180);
    const orderId = `CLTB-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    const safeOrder = orderId.replace(/[^a-zA-Z0-9_-]/g, '');
    const storageKey = `${safeOrder}_${randomBytes(4).toString('hex')}.${info.ext}`;
    const finalPath = resolveSafeFile(proofsDir, storageKey);
    if (!finalPath) return fail(res, 400, 'ID pesanan tidak valid.');

    await writeFile(finalPath, full);
    const db = getPool();
    let insertedOrder = null;
    try {
      if (typeof db.connect === 'function') {
        const client = await db.connect();
        try {
          await client.query('BEGIN');
          const { rows } = await client.query(
            `INSERT INTO textbook_orders
               (order_id, user_id, provider, item_type, plan_id, textbook_id, item_title, duration_days, gross_amount, status, payment_type, proof_storage_key, proof_mime, proof_note, proof_uploaded_at)
             VALUES ($1, $2, 'qris_manual', $3, $4, $5, $6, $7, $8, 'pending', 'qris_submitted', $9, $10, $11, now())
             RETURNING *`,
            [orderId, u.id, target.itemType, target.planId, target.textbookId, target.itemTitle, target.durationDays, target.grossAmount, storageKey, info.mime, note]
          );
          insertedOrder = rows[0];
          await ensureOrderEntitlement(client, insertedOrder, 'qris_pending');
          await client.query('COMMIT');
        } catch (txErr) {
          await client.query('ROLLBACK').catch(() => {});
          throw txErr;
        } finally {
          client.release();
        }
      } else {
        const { rows } = await db.query(
          `INSERT INTO textbook_orders
             (order_id, user_id, provider, item_type, plan_id, textbook_id, item_title, duration_days, gross_amount, status, payment_type, proof_storage_key, proof_mime, proof_note, proof_uploaded_at)
           VALUES ($1, $2, 'qris_manual', $3, $4, $5, $6, $7, $8, 'pending', 'qris_submitted', $9, $10, $11, now())
           RETURNING *`,
          [orderId, u.id, target.itemType, target.planId, target.textbookId, target.itemTitle, target.durationDays, target.grossAmount, storageKey, info.mime, note]
        );
        insertedOrder = rows[0];
        try {
          await ensureOrderEntitlement(db, insertedOrder, 'qris_pending');
        } catch (entErr) {
          await db.query('DELETE FROM textbook_orders WHERE order_id = $1', [orderId]).catch(() => {});
          throw entErr;
        }
      }
      invalidateAccessCache(u.id);
      notifyAdminsNewOrder({
        orderId,
        itemTitle: target.itemTitle,
        itemType: target.itemType,
        grossAmount: target.grossAmount,
        buyerName: u.name || '',
        buyerUsername: u.username || '',
        provider: 'qris_manual',
        status: 'pending'
      }).catch(() => {});
      return json(res, 201, {
        ok: true,
        unlocked: true,
        order: orderRowToDto(insertedOrder),
        message: 'Bukti pembayaran terkirim & akses langsung terbuka! Admin tetap melakukan crosscheck bukti transfermu.'
      });
    } catch (err) {
      await removeFileQuiet(proofsDir, storageKey);
      throw err;
    }
  }

  async function uploadOrderProof(req, res, u, orderId, urlObj = null) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    if (limit && !limit(req, res, 15)) return;
    await ensureTables();
    await ensureDirs();

    const r = await getPool().query('SELECT * FROM textbook_orders WHERE order_id = $1', [orderId]);
    const ord = r.rows[0];
    if (!ord) return fail(res, 404, 'Pesanan tidak ditemukan.');
    if (ord.user_id !== u.id && u.role !== 'admin') return fail(res, 403, 'Akses ditolak.');
    if (ord.status !== 'pending') return fail(res, 409, 'Pesanan ini sudah diproses.');

    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_PROOF_BYTES) return fail(res, 413, 'Ukuran bukti transfer maksimal 10 MB.');
      chunks.push(buf);
    }
    const full = Buffer.concat(chunks);
    const info = detectCoverImage(full);
    if (!info) return fail(res, 400, 'Bukti pembayaran harus berupa gambar JPG, PNG, atau WebP.');

    const parsedUrl = urlObj || new URL(req.url, 'http://localhost');
    const note = cleanStr(parsedUrl.searchParams.get('note') || '', 180);
    const safeOrder = orderId.replace(/[^a-zA-Z0-9_-]/g, '');
    const storageKey = `${safeOrder}_${randomBytes(4).toString('hex')}.${info.ext}`;
    const finalPath = resolveSafeFile(proofsDir, storageKey);
    if (!finalPath) return fail(res, 400, 'ID pesanan tidak valid.');

    await writeFile(finalPath, full);
    const oldKey = ord.proof_storage_key;
    const db = getPool();
    let updatedOrder = null;
    try {
      if (typeof db.connect === 'function') {
        const client = await db.connect();
        try {
          await client.query('BEGIN');
          const { rows } = await client.query(
            `UPDATE textbook_orders
                SET proof_storage_key = $2,
                    proof_mime = $3,
                    proof_note = $4,
                    proof_uploaded_at = now(),
                    payment_type = 'qris_submitted',
                    updated_at = now()
              WHERE order_id = $1
              RETURNING *`,
            [orderId, storageKey, info.mime, note]
          );
          updatedOrder = rows[0];
          await ensureOrderEntitlement(client, updatedOrder, 'qris_pending');
          await client.query('COMMIT');
        } catch (txErr) {
          await client.query('ROLLBACK').catch(() => {});
          throw txErr;
        } finally {
          client.release();
        }
      } else {
        const { rows } = await db.query(
          `UPDATE textbook_orders
              SET proof_storage_key = $2,
                  proof_mime = $3,
                  proof_note = $4,
                  proof_uploaded_at = now(),
                  payment_type = 'qris_submitted',
                  updated_at = now()
            WHERE order_id = $1
            RETURNING *`,
          [orderId, storageKey, info.mime, note]
        );
        updatedOrder = rows[0];
        await ensureOrderEntitlement(db, updatedOrder, 'qris_pending');
      }
      if (oldKey && oldKey !== storageKey) await removeFileQuiet(proofsDir, oldKey);
      invalidateAccessCache(ord.user_id);

      return json(res, 200, {
        ok: true,
        unlocked: true,
        order: orderRowToDto(updatedOrder),
        message: 'Bukti pembayaran terkirim & akses langsung terbuka! Admin tetap melakukan crosscheck bukti transfermu.'
      });
    } catch (err) {
      await removeFileQuiet(proofsDir, storageKey);
      throw err;
    }
  }

  async function listMyOrders(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const { rows } = await getPool().query(
      `SELECT * FROM textbook_orders
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 30`,
      [u.id]
    );
    return json(res, 200, { ok: true, orders: rows.map(r => orderRowToDto(r, false)) });
  }

  async function syncOrder(req, res, u, orderId) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    await ensureTables();

    const r = await getPool().query('SELECT * FROM textbook_orders WHERE order_id = $1', [orderId]);
    const ord = r.rows[0];
    if (!ord) return fail(res, 404, 'Transaksi tidak ditemukan.');
    if (ord.user_id !== u.id && u.role !== 'admin') return fail(res, 403, 'Akses ditolak.');

    let updated = ord;
    const provider = ord.provider || 'mayar';
    if (ord.status === 'pending') {
      if (provider === 'mayar' && ord.midtrans_token && getMayarConfig(env).configured) {
        const my = await fetchMayarPaymentStatus(ord.midtrans_token, { env, fetchImpl });
        if (!my.notFound) {
          if (my.amount > 0 && Math.round(my.amount) !== Number(ord.gross_amount)) {
            return fail(res, 409, 'Nominal transaksi Mayar.id tidak cocok dengan pesanan.');
          }
          updated = await applyOrderStatus(orderId, {
            newStatus: my.mappedStatus,
            paymentType: my.paymentType,
            transactionId: my.transactionId,
            rawNotification: my.raw
          }) || ord;
        }
      } else if (provider === 'midtrans' && getMidtransConfig(env).configured) {
        const mt = await fetchMidtransStatus(orderId, { env, fetchImpl });
        if (!mt.notFound) {
          if (mt.grossAmount > 0 && Math.round(mt.grossAmount) !== Number(ord.gross_amount)) {
            return fail(res, 409, 'Nominal transaksi Midtrans tidak cocok dengan pesanan.');
          }
          updated = await applyOrderStatus(orderId, {
            newStatus: mt.mappedStatus,
            paymentType: mt.paymentType,
            transactionId: mt.transactionId,
            rawNotification: mt.raw
          }) || ord;
        }
      }
    }

    const access = await getUserAccess(u);
    return json(res, 200, { ok: true, order: orderRowToDto(updated), access });
  }

  // ── Mayar.id Webhook (Token + Verifikasi Ulang ke Live API Mayar V2) ─────

  async function mayarWebhook(req, res, urlObj = null) {
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const cfg = getMayarConfig(env);
    if (!cfg.configured) return fail(res, 503, 'Mayar.id belum dikonfigurasi.');

    const parsedUrl = urlObj || new URL(req.url, 'http://localhost');
    const givenToken = parsedUrl.searchParams.get('token') || String(req.headers?.['x-mayar-webhook-token'] || '');
    if (!verifyMayarWebhookToken(givenToken, cfg.webhookToken)) {
      return fail(res, 401, 'Token webhook Mayar.id tidak valid.');
    }

    const payload = await body(req, 64_000);
    const eventName = String(payload?.event || '').trim().toLowerCase();
    const d = payload?.data && typeof payload.data === 'object' ? payload.data : {};

    // Event tes atau non-pembayaran (mis. payment.reminder / test ping dari dashboard Mayar)
    if (!eventName || (eventName !== 'payment.received' && !eventName.startsWith('payment.'))) {
      return json(res, 200, { ok: true, ignored: true, event: eventName || 'test' });
    }
    if (eventName === 'payment.reminder') {
      return json(res, 200, { ok: true, ignored: true, event: eventName });
    }

    const extraOrderId = cleanStr(d?.extraData?.orderId || d?.extra_data?.orderId || '', 64);
    const txId = cleanStr(d?.transactionId || d?.transaction_id || '', 80);
    const prodId = cleanStr(d?.productId || d?.product_id || d?.id || '', 80);

    let ord = null;
    if (extraOrderId) {
      const r = await getPool().query('SELECT * FROM textbook_orders WHERE order_id = $1 LIMIT 1', [extraOrderId]);
      ord = r.rows[0] || null;
    }
    if (!ord && txId) {
      const r = await getPool().query('SELECT * FROM textbook_orders WHERE midtrans_transaction_id = $1 LIMIT 1', [txId]);
      ord = r.rows[0] || null;
    }
    if (!ord && prodId) {
      const r = await getPool().query('SELECT * FROM textbook_orders WHERE midtrans_token = $1 LIMIT 1', [prodId]);
      ord = r.rows[0] || null;
    }

    if (!ord) {
      // Test URL dari Dashboard Mayar atau produk lain di akun Mayar yang sama → balas 200
      return json(res, 200, { ok: true, ignored: true });
    }

    // Verifikasi ulang langsung ke API Mayar agar webhook palsu tidak bisa membuka akses gratis
    if (!ord.midtrans_token) return json(res, 200, { ok: true, ignored: true });
    const live = await fetchMayarPaymentStatus(ord.midtrans_token, { env, fetchImpl });
    if (live.notFound) {
      return json(res, 200, { ok: true, ignored: true });
    }
    if (live.amount > 0 && Math.round(live.amount) !== Number(ord.gross_amount)) {
      return fail(res, 400, 'Nominal transaksi Mayar.id tidak sesuai.');
    }

    await applyOrderStatus(ord.order_id, {
      newStatus: live.mappedStatus,
      paymentType: live.paymentType || String(d?.paymentMethod || 'mayar'),
      transactionId: live.transactionId || txId,
      rawNotification: payload
    });

    return json(res, 200, { ok: true, orderId: ord.order_id, status: live.mappedStatus });
  }

  // ── Midtrans Webhook (Server-to-Server, SHA-512 verified) ────────────────

  async function midtransWebhook(req, res) {
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTables();
    const cfg = getMidtransConfig(env);
    if (!cfg.configured) return fail(res, 503, 'Midtrans belum dikonfigurasi.');

    const payload = await body(req, 64_000);
    if (!verifyMidtransSignature(payload, cfg.serverKey)) {
      return fail(res, 401, 'Signature Midtrans tidak valid.');
    }

    const orderId = String(payload.order_id || '').trim();
    if (!orderId) return fail(res, 400, 'order_id kosong.');

    const existing = await getPool().query('SELECT * FROM textbook_orders WHERE order_id = $1', [orderId]);
    const ord = existing.rows[0];
    if (!ord) {
      // Midtrans test notification atau order dari sistem lain — balas 200 agar tidak terus retry
      return json(res, 200, { ok: true, ignored: true });
    }

    const gross = Math.round(Number(payload.gross_amount));
    if (!Number.isFinite(gross) || gross !== Number(ord.gross_amount)) {
      return fail(res, 400, 'Nominal gross_amount tidak sesuai.');
    }

    const newStatus = mapMidtransStatus(payload.transaction_status, payload.fraud_status);
    await applyOrderStatus(orderId, {
      newStatus,
      paymentType: String(payload.payment_type || ''),
      transactionId: String(payload.transaction_id || ''),
      rawNotification: payload
    });

    return json(res, 200, { ok: true, orderId, status: newStatus });
  }

  // ── Admin Endpoints ───────────────────────────────────────────────────────

  async function uploadPdfStream(req, res, bookId, { isPreview = false } = {}) {
    await ensureDirs();
    const existing = await getPool().query('SELECT id, pdf_storage_key, preview_storage_key FROM textbooks WHERE id = $1', [bookId]);
    if (!existing.rows.length) return fail(res, 404, 'Textbook tidak ditemukan.');

    const maxLimit = isPreview ? Math.min(maxPdfBytes, 30 * 1024 * 1024) : maxPdfBytes;
    const contentLen = Number(req.headers?.['content-length'] || 0);
    if (contentLen > maxLimit) {
      return fail(res, 413, `Ukuran PDF melebihi batas maksimal ${Math.round(maxLimit / (1024 * 1024))} MB.`);
    }

    const targetDir = isPreview ? previewsDir : rootDir;
    const prefix = isPreview ? 'prev_' : '';
    const storageKey = `${prefix}${bookId.replace(/[^a-zA-Z0-9_-]/g, '')}_${randomBytes(4).toString('hex')}.pdf`;
    const tmpPath = join(targetDir, `${storageKey}.tmp`);
    const finalPath = resolveSafeFile(targetDir, storageKey);
    if (!finalPath) return fail(res, 400, 'ID textbook tidak valid.');

    let totalBytes = 0;
    let headerChecked = false;
    let headerBuf = Buffer.alloc(0);
    const ws = createWriteStream(tmpPath);

    try {
      for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buf.length;
        if (totalBytes > maxLimit) {
          ws.destroy();
          await unlink(tmpPath).catch(() => {});
          return fail(res, 413, `Ukuran PDF melebihi batas maksimal ${Math.round(maxLimit / (1024 * 1024))} MB.`);
        }
        if (!headerChecked) {
          headerBuf = Buffer.concat([headerBuf, buf]);
          if (headerBuf.length >= 5) {
            if (!isPdfHeader(headerBuf)) {
              ws.destroy();
              await unlink(tmpPath).catch(() => {});
              return fail(res, 400, 'File harus berformat PDF asli (%PDF-).');
            }
            headerChecked = true;
          }
        }
        if (!ws.write(buf)) {
          await new Promise(resolveDrain => ws.once('drain', resolveDrain));
        }
      }
      await new Promise((resEnd, rejEnd) => { ws.on('error', rejEnd); ws.end(resEnd); });

      if (!headerChecked || totalBytes < 64) {
        await unlink(tmpPath).catch(() => {});
        return fail(res, 400, 'File PDF kosong atau rusak.');
      }

      await rename(tmpPath, finalPath);
      const lin = await tryLinearizePdf(finalPath);
      const finalBytes = lin.size > 0 ? lin.size : totalBytes;
      const oldKey = isPreview ? existing.rows[0].preview_storage_key : existing.rows[0].pdf_storage_key;
      const updateSql = isPreview
        ? `UPDATE textbooks SET preview_storage_key = $2, preview_size_bytes = $3, updated_at = now() WHERE id = $1 RETURNING *`
        : `UPDATE textbooks SET pdf_storage_key = $2, pdf_size_bytes = $3, updated_at = now() WHERE id = $1 RETURNING *`;
      const { rows } = await getPool().query(updateSql, [bookId, storageKey, finalBytes]);
      invalidateBookCache(bookId);
      if (oldKey && oldKey !== storageKey) await removeFileQuiet(targetDir, oldKey);

      return json(res, 200, {
        ok: true,
        linearized: Boolean(lin.linearized || lin.alreadyLinearized),
        textbook: bookRowToDto(rows[0], { hasAllAccess: true, unlockedBookIds: [] }, true),
        message: isPreview ? 'PDF Preview berhasil diunggah.' : 'PDF berhasil diunggah.'
      });
    } catch (err) {
      try { ws.destroy(); } catch {}
      await unlink(tmpPath).catch(() => {});
      throw err;
    }
  }

  async function uploadCoverBinary(req, res, bookId) {
    await ensureDirs();
    const existing = await getPool().query('SELECT id, cover_storage_key FROM textbooks WHERE id = $1', [bookId]);
    if (!existing.rows.length) return fail(res, 404, 'Textbook tidak ditemukan.');

    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_COVER_BYTES) return fail(res, 413, 'Ukuran gambar sampul maksimal 8 MB.');
      chunks.push(buf);
    }
    const full = Buffer.concat(chunks);
    const info = detectCoverImage(full);
    if (!info) return fail(res, 400, 'Sampul harus berupa file gambar JPG, PNG, atau WebP.');

    const storageKey = `${bookId.replace(/[^a-zA-Z0-9_-]/g, '')}_${randomBytes(4).toString('hex')}.${info.ext}`;
    const finalPath = resolveSafeFile(coversDir, storageKey);
    if (!finalPath) return fail(res, 400, 'ID textbook tidak valid.');

    await writeFile(finalPath, full);
    const oldKey = existing.rows[0].cover_storage_key;
    const { rows } = await getPool().query(
      `UPDATE textbooks
          SET cover_storage_key = $2, cover_mime = $3, updated_at = now()
        WHERE id = $1
        RETURNING *`,
      [bookId, storageKey, info.mime]
    );
    if (oldKey && oldKey !== storageKey) await removeFileQuiet(coversDir, oldKey);

    return json(res, 200, {
      ok: true,
      textbook: bookRowToDto(rows[0], { hasAllAccess: true, unlockedBookIds: [] }, true),
      message: 'Sampul buku berhasil diunggah.'
    });
  }

  async function admin(req, res, u, subPath = '', urlObj = null) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
    await ensureTables();

    const sub = String(subPath || '').replace(/\/+$/, '');

    // GET /api/admin/textbooks
    if (req.method === 'GET' && !sub) {
      const [booksRes, plansRes, ordersRes, grantsRes, summaryRes, activeGrantsRes] = await Promise.all([
        getPool().query('SELECT * FROM textbooks ORDER BY sort_order ASC, created_at DESC LIMIT 300'),
        getPool().query('SELECT * FROM textbook_plans ORDER BY sort_order ASC, price_idr ASC LIMIT 50'),
        getPool().query(
          `SELECT o.*, usr.name AS user_name, usr.username AS user_username
             FROM textbook_orders o
             LEFT JOIN users usr ON usr.id = o.user_id
            ORDER BY o.created_at DESC
            LIMIT 300`
        ),
        getPool().query(
          `SELECT e.*, usr.name AS user_name, usr.username AS user_username, usr.email AS user_email,
                  tb.title AS textbook_title
             FROM textbook_entitlements e
             JOIN users usr ON usr.id = e.user_id
             LEFT JOIN textbooks tb ON tb.id = e.textbook_id
            ORDER BY e.created_at DESC
            LIMIT 300`
        ),
        getPool().query(
          `SELECT
             COALESCE(SUM(CASE WHEN status = 'paid' THEN gross_amount ELSE 0 END), 0)::bigint AS total_revenue_idr,
             COUNT(*) FILTER (WHERE status = 'paid')::int AS paid_orders_count,
             COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_orders_count,
             COUNT(*) FILTER (WHERE status = 'pending' AND COALESCE(proof_storage_key, '') <> '')::int AS pending_proof_count,
             COUNT(*) FILTER (WHERE status IN ('cancelled', 'expired', 'failed', 'refunded'))::int AS inactive_orders_count,
             COUNT(*) FILTER (WHERE status IN ('cancelled', 'expired', 'failed'))::int AS purgeable_orders_count,
             COUNT(DISTINCT CASE WHEN status = 'paid' THEN user_id END)::int AS unique_buyers_count
           FROM textbook_orders`
        ).catch(() => ({ rows: [{}] })),
        getPool().query(
          `SELECT COUNT(*)::int AS active_grants_count
             FROM textbook_entitlements
            WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())`
        ).catch(() => ({ rows: [{}] }))
      ]);
      const sumRow = summaryRes.rows[0] || {};
      const actRow = activeGrantsRes.rows[0] || {};
      const ordersList = ordersRes.rows.map(r => orderRowToDto(r, true));
      const grantsList = grantsRes.rows.map(g => ({
        id: g.id,
        userId: g.user_id,
        userName: g.user_name,
        userUsername: g.user_username,
        userEmail: g.user_email,
        scope: g.scope,
        textbookId: g.textbook_id || null,
        textbookTitle: g.textbook_title || '',
        source: g.source,
        orderId: g.order_id || null,
        note: g.note || '',
        expiresAt: g.expires_at || null,
        revokedAt: g.revoked_at || null,
        createdAt: g.created_at
      }));
      const pay = getActivePaymentInfo(env);
      const adminAccess = { hasAllAccess: true, unlockedBookIds: [] };
      return json(res, 200, {
        ok: true,
        payment: pay,
        summary: {
          totalRevenueIdr: Number(sumRow.total_revenue_idr) || 0,
          paidOrdersCount: Number(sumRow.paid_orders_count) || 0,
          pendingOrdersCount: Number(sumRow.pending_orders_count) || 0,
          pendingProofCount: Number(sumRow.pending_proof_count) || 0,
          inactiveOrdersCount: Number(sumRow.inactive_orders_count) || 0,
          purgeableOrdersCount: Number(sumRow.purgeable_orders_count) || 0,
          uniqueBuyersCount: Number(sumRow.unique_buyers_count) || 0,
          activeGrantsCount: Number(actRow.active_grants_count) || 0
        },
        midtrans: {
          configured: pay.configured,
          mode: pay.mode,
          webhookPath: pay.webhookPath
        },
        textbooks: booksRes.rows.map(r => bookRowToDto(r, adminAccess, true)),
        plans: plansRes.rows.map(planRowToDto),
        orders: ordersList,
        grants: grantsList
      });
    }

    // Admin QRIS order proof view & 1-click approve / reject / delete / bulk purge
    const ordProofMatch = sub.match(/^\/orders\/([A-Za-z0-9_-]{4,64})\/proof$/);
    if (ordProofMatch && ['GET', 'HEAD'].includes(req.method)) {
      const r = await getPool().query('SELECT proof_storage_key, proof_mime FROM textbook_orders WHERE order_id = $1', [ordProofMatch[1]]);
      const row = r.rows[0];
      if (!row?.proof_storage_key) return fail(res, 404, 'Bukti pembayaran tidak ditemukan.');
      const fullPath = resolveSafeFile(proofsDir, row.proof_storage_key);
      if (!fullPath) return fail(res, 404, 'Bukti pembayaran tidak valid.');
      let st;
      try { st = await stat(fullPath); } catch { return fail(res, 404, 'File bukti pembayaran tidak ditemukan.'); }
      res.writeHead(200, {
        'Content-Type': row.proof_mime || 'image/jpeg',
        'Content-Length': st.size,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      if (req.method === 'HEAD') return res.end();
      createReadStream(fullPath).pipe(res);
      return;
    }

    const ordApproveMatch = sub.match(/^\/orders\/([A-Za-z0-9_-]{4,64})\/approve$/);
    if (ordApproveMatch && req.method === 'POST') {
      origin(req);
      const updated = await applyOrderStatus(ordApproveMatch[1], {
        newStatus: 'paid',
        paymentType: 'qris_manual'
      });
      if (!updated) return fail(res, 404, 'Pesanan tidak ditemukan.');
      return json(res, 200, {
        ok: true,
        order: orderRowToDto(updated, true),
        message: 'Pembayaran disetujui & akses textbook pengguna langsung aktif!'
      });
    }

    const ordRejectMatch = sub.match(/^\/orders\/([A-Za-z0-9_-]{4,64})\/reject$/);
    if (ordRejectMatch && req.method === 'POST') {
      origin(req);
      const r = await getPool().query(
        `UPDATE textbook_orders
            SET status = 'cancelled', updated_at = now()
          WHERE order_id = $1 AND status = 'pending'
          RETURNING *`,
        [ordRejectMatch[1]]
      );
      if (!r.rows.length) return fail(res, 404, 'Pesanan pending tidak ditemukan.');
      const ord = r.rows[0];
      await getPool().query(
        `UPDATE textbook_entitlements
            SET revoked_at = COALESCE(revoked_at, now())
          WHERE order_id = $1`,
        [ordRejectMatch[1]]
      );
      invalidateAccessCache(ord.user_id);
      notifyUserRevoked(ord.user_id, {
        orderId: ord.order_id,
        itemTitle: ord.item_title,
        reason: 'Bukti pembayaran belum terverifikasi oleh Admin.'
      }).catch(() => {});
      return json(res, 200, {
        ok: true,
        revoked: true,
        order: orderRowToDto(ord, true),
        message: 'Pesanan dibatalkan & akses pengguna langsung dicabut.'
      });
    }

    if (sub === '/orders/purge-inactive' && req.method === 'POST') {
      origin(req);
      const r = await getPool().query(
        `DELETE FROM textbook_orders
          WHERE status IN ('cancelled', 'expired', 'failed')
         RETURNING order_id, proof_storage_key`
      );
      for (const row of r.rows) {
        if (row.proof_storage_key) {
          const p = resolveSafeFile(proofsDir, row.proof_storage_key);
          if (p) await unlink(p).catch(() => {});
        }
      }
      return json(res, 200, {
        ok: true,
        deletedCount: r.rows.length,
        message: r.rows.length
          ? `${r.rows.length} riwayat pesanan dibatalkan/gagal berhasil dibersihkan.`
          : 'Tidak ada pesanan dibatalkan untuk dibersihkan.'
      });
    }

    const ordDelMatch = sub.match(/^\/orders\/([A-Za-z0-9_-]{4,64})$/);
    if (ordDelMatch && req.method === 'DELETE') {
      origin(req);
      const r = await getPool().query(
        `DELETE FROM textbook_orders
          WHERE order_id = $1
         RETURNING order_id, user_id, status, proof_storage_key`,
        [ordDelMatch[1]]
      );
      if (!r.rows.length) return fail(res, 404, 'Pesanan tidak ditemukan.');
      if (r.rows[0].status === 'pending') {
        await getPool().query(
          `UPDATE textbook_entitlements
              SET revoked_at = COALESCE(revoked_at, now())
            WHERE order_id = $1 AND source = 'qris_pending'`,
          [ordDelMatch[1]]
        ).catch(() => {});
        invalidateAccessCache(r.rows[0].user_id);
      }
      const key = r.rows[0].proof_storage_key;
      if (key) {
        const p = resolveSafeFile(proofsDir, key);
        if (p) await unlink(p).catch(() => {});
      }
      return json(res, 200, {
        ok: true,
        deleted: ordDelMatch[1],
        message: `Pesanan ${ordDelMatch[1]} dihapus.`
      });
    }

    // GET /api/admin/textbooks/users?q=...
    if (req.method === 'GET' && sub === '/users') {
      const q = cleanStr(urlObj?.searchParams?.get('q') || '', 80);
      const like = `%${q.toLowerCase()}%`;
      const { rows } = q
        ? await getPool().query(
            `SELECT id, name, username, email, role
               FROM users
              WHERE LOWER(username) LIKE $1 OR LOWER(email) LIKE $1 OR LOWER(name) LIKE $1
              ORDER BY created_at DESC
              LIMIT 15`,
            [like]
          )
        : await getPool().query(
            `SELECT id, name, username, email, role
               FROM users
              ORDER BY created_at DESC
              LIMIT 15`
          );
      return json(res, 200, { ok: true, users: rows });
    }

    // Plans CRUD: /plans, /plans/:id
    if (sub === '/plans' && req.method === 'POST') {
      origin(req);
      const v = sanitizePlan(await body(req, 16_000));
      if (v.error) return fail(res, 400, v.error);
      const d = v.data;
      const id = 'plan_' + randomBytes(6).toString('hex');
      const { rows } = await getPool().query(
        `INSERT INTO textbook_plans (id, name, subtitle, duration_days, price_idr, badge, sort_order, active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [id, d.name, d.subtitle, d.durationDays, d.priceIdr, d.badge, d.sortOrder, d.active]
      );
      return json(res, 201, { ok: true, plan: planRowToDto(rows[0]) });
    }

    const planMatch = sub.match(/^\/plans\/([a-zA-Z0-9_-]{2,64})$/);
    if (planMatch) {
      const pid = planMatch[1];
      if (req.method === 'PUT') {
        origin(req);
        const v = sanitizePlan(await body(req, 16_000));
        if (v.error) return fail(res, 400, v.error);
        const d = v.data;
        const { rows } = await getPool().query(
          `UPDATE textbook_plans
              SET name=$2, subtitle=$3, duration_days=$4, price_idr=$5, badge=$6, sort_order=$7, active=$8, updated_at=now()
            WHERE id=$1
            RETURNING *`,
          [pid, d.name, d.subtitle, d.durationDays, d.priceIdr, d.badge, d.sortOrder, d.active]
        );
        if (!rows.length) return fail(res, 404, 'Paket tidak ditemukan.');
        return json(res, 200, { ok: true, plan: planRowToDto(rows[0]) });
      }
      if (req.method === 'DELETE') {
        origin(req);
        const r = await getPool().query('DELETE FROM textbook_plans WHERE id = $1 RETURNING id', [pid]);
        if (!r.rows.length) return fail(res, 404, 'Paket tidak ditemukan.');
        return json(res, 200, { ok: true, deleted: pid });
      }
      return fail(res, 405, 'Method tidak diizinkan.');
    }

    // Manual Grants: POST /grants, POST /grants/:id/revoke
    if (sub === '/grants' && req.method === 'POST') {
      origin(req);
      const data = await body(req, 16_000);
      const identifier = cleanStr(data?.userIdentifier || data?.userId || '', 254);
      if (!identifier) return fail(res, 400, 'Pilih pengguna atau masukkan username/email pengguna.');

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
      const uRes = isUuid
        ? await getPool().query('SELECT id, name, username, email FROM users WHERE id = $1', [identifier])
        : await getPool().query('SELECT id, name, username, email FROM users WHERE LOWER(username) = $1 OR LOWER(email) = $1 LIMIT 1', [identifier.toLowerCase()]);
      const targetUser = uRes.rows[0];
      if (!targetUser) return fail(res, 404, `Pengguna "${identifier}" tidak ditemukan.`);

      const scope = String(data?.scope || 'all').trim();
      if (scope !== 'all' && scope !== 'book') return fail(res, 400, 'Scope akses harus "all" atau "book".');

      let textbookId = null;
      if (scope === 'book') {
        textbookId = cleanStr(data?.textbookId, 64);
        const br = await getPool().query('SELECT id FROM textbooks WHERE id = $1', [textbookId]);
        if (!br.rows.length) return fail(res, 404, 'Textbook yang dipilih tidak ditemukan.');
      }

      const durationDays = Math.max(0, Math.min(3650, Math.trunc(Number(data?.durationDays || 0))));
      const expiresAt = durationDays > 0 ? new Date(Date.now() + durationDays * 86_400_000).toISOString() : null;
      const note = cleanStr(data?.note || 'Akses manual oleh Admin', 180);
      const id = 'tbe_' + randomBytes(8).toString('hex');

      await getPool().query(
        `INSERT INTO textbook_entitlements (id, user_id, scope, textbook_id, source, note, granted_by, expires_at)
         VALUES ($1, $2, $3, $4, 'admin_grant', $5, $6, $7)`,
        [id, targetUser.id, scope, textbookId, note, u.id, expiresAt]
      );
      invalidateAccessCache(targetUser.id);
      notifyUserUnlocked(targetUser.id, {
        itemTitle: note || (scope === 'all' ? 'Akses Penuh Shop CLINED' : 'Produk Shop CLINED'),
        itemType: scope === 'all' ? 'plan' : 'book',
        textbookId: textbookId || '',
        source: 'admin_grant'
      }).catch(() => {});
      return json(res, 201, { ok: true, id, message: `Akses untuk @${targetUser.username} berhasil diaktifkan.` });
    }

    const revokeMatch = sub.match(/^\/grants\/([a-zA-Z0-9_-]{4,64})\/revoke$/);
    if (revokeMatch && req.method === 'POST') {
      origin(req);
      const r = await getPool().query(
        'UPDATE textbook_entitlements SET revoked_at = COALESCE(revoked_at, now()) WHERE id = $1 RETURNING id, user_id',
        [revokeMatch[1]]
      );
      if (!r.rows.length) return fail(res, 404, 'Data akses tidak ditemukan.');
      invalidateAccessCache(r.rows[0].user_id);
      return json(res, 200, { ok: true, revoked: revokeMatch[1] });
    }

    const extendMatch = sub.match(/^\/grants\/([a-zA-Z0-9_-]{4,64})\/extend$/);
    if (extendMatch && req.method === 'POST') {
      origin(req);
      const data = await body(req, 8_000);
      const lifetime = Boolean(data?.lifetime) || Number(data?.addDays) === 0;
      const addDays = Math.max(0, Math.min(3650, Math.trunc(Number(data?.addDays || 0))));
      if (!lifetime && addDays <= 0) {
        return fail(res, 400, 'Durasi perpanjangan tidak valid.');
      }
      const cur = await getPool().query(
        'SELECT id, user_id, expires_at FROM textbook_entitlements WHERE id = $1',
        [extendMatch[1]]
      );
      const row = cur.rows[0];
      if (!row) return fail(res, 404, 'Data akses tidak ditemukan.');
      let nextExpires = null;
      if (!lifetime) {
        const baseMs = row.expires_at ? Math.max(Date.now(), new Date(row.expires_at).getTime()) : Date.now();
        nextExpires = new Date(baseMs + addDays * 86_400_000).toISOString();
      }
      await getPool().query(
        `UPDATE textbook_entitlements
            SET expires_at = $2,
                revoked_at = NULL
          WHERE id = $1`,
        [extendMatch[1], nextExpires]
      );
      invalidateAccessCache(row.user_id);
      return json(res, 200, {
        ok: true,
        id: extendMatch[1],
        expiresAt: nextExpires,
        message: lifetime
          ? 'Akses diubah menjadi Seumur Hidup!'
          : `Akses diperpanjang +${addDays} hari.`
      });
    }

    // Create textbook: POST /api/admin/textbooks
    if (req.method === 'POST' && !sub) {
      origin(req);
      const v = sanitizeTextbook(await body(req, 32_000));
      if (v.error) return fail(res, 400, v.error);
      const d = v.data;
      const id = 'tb_' + randomBytes(6).toString('hex');
      const { rows } = await getPool().query(
        `INSERT INTO textbooks (id, title, author, edition, category, block_code, description, price_idr, page_count, deck_preview_count, badge, sort_order, active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [id, d.title, d.author, d.edition, d.category, d.blockCode, d.description, d.priceIdr, d.pageCount, d.deckPreviewCount, d.badge, d.sortOrder, d.active]
      );
      return json(res, 201, { ok: true, textbook: bookRowToDto(rows[0], { hasAllAccess: true, unlockedBookIds: [] }, true) });
    }

    // Upload/Delete Flashcard Deck (Anki .tsv / .txt / .json): /api/admin/textbooks/:id/deck
    const deckMatch = sub.match(/^\/([a-zA-Z0-9_-]{4,64})\/deck$/);
    if (deckMatch) {
      const bid = deckMatch[1];
      if (req.method === 'POST') {
        origin(req);
        await ensureDirs();
        const existing = await getPool().query('SELECT id, deck_storage_key, page_count FROM textbooks WHERE id = $1', [bid]);
        if (!existing.rows.length) return fail(res, 404, 'Item tidak ditemukan.');
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          size += buf.length;
          if (size > MAX_DECK_BYTES) return fail(res, 413, 'Ukuran file deck flashcard maksimal 15 MB.');
          chunks.push(buf);
        }
        const rawText = Buffer.concat(chunks).toString('utf8');
        const parsed = parseFlashcardDeck(rawText);
        if (parsed.error) return fail(res, 400, parsed.error);

        const storageKey = `deck_${bid.replace(/[^a-zA-Z0-9_-]/g, '')}_${randomBytes(4).toString('hex')}.json`;
        const finalPath = resolveSafeFile(decksDir, storageKey);
        if (!finalPath) return fail(res, 400, 'ID item tidak valid.');
        await writeFile(finalPath, JSON.stringify({
          version: 1,
          cardCount: parsed.cardCount,
          departments: parsed.departments,
          cards: parsed.cards
        }), 'utf8');

        const oldKey = existing.rows[0].deck_storage_key;
        const nextPageCount = Number(existing.rows[0].page_count || 0) || parsed.cardCount;
        const { rows } = await getPool().query(
          `UPDATE textbooks
              SET deck_storage_key = $2,
                  deck_card_count = $3,
                  page_count = $4,
                  updated_at = now()
            WHERE id = $1
            RETURNING *`,
          [bid, storageKey, parsed.cardCount, nextPageCount]
        );
        invalidateBookCache(bid);
        if (oldKey && oldKey !== storageKey) await removeFileQuiet(decksDir, oldKey);
        return json(res, 200, {
          ok: true,
          cardCount: parsed.cardCount,
          departments: parsed.departments,
          textbook: bookRowToDto(rows[0], { hasAllAccess: true, unlockedBookIds: [] }, true),
          message: `Deck flashcard berhasil diunggah (${parsed.cardCount} kartu · ${parsed.departments.length} departemen).`
        });
      }
      if (req.method === 'DELETE') {
        origin(req);
        const cur = await getPool().query('SELECT deck_storage_key FROM textbooks WHERE id = $1', [bid]);
        if (!cur.rows.length) return fail(res, 404, 'Item tidak ditemukan.');
        await removeFileQuiet(decksDir, cur.rows[0].deck_storage_key);
        await getPool().query("UPDATE textbooks SET deck_storage_key = '', deck_card_count = 0, updated_at = now() WHERE id = $1", [bid]);
        invalidateBookCache(bid);
        return json(res, 200, { ok: true, removed: true });
      }
      return fail(res, 405, 'Method tidak diizinkan.');
    }

    // Upload/Delete PDF: /api/admin/textbooks/:id/pdf
    const pdfMatch = sub.match(/^\/([a-zA-Z0-9_-]{4,64})\/pdf$/);
    if (pdfMatch) {
      const bid = pdfMatch[1];
      if (req.method === 'POST') {
        origin(req);
        return await uploadPdfStream(req, res, bid, { isPreview: false });
      }
      if (req.method === 'DELETE') {
        origin(req);
        const cur = await getPool().query('SELECT pdf_storage_key FROM textbooks WHERE id = $1', [bid]);
        if (!cur.rows.length) return fail(res, 404, 'Textbook tidak ditemukan.');
        await removeFileQuiet(rootDir, cur.rows[0].pdf_storage_key);
        await getPool().query("UPDATE textbooks SET pdf_storage_key = '', pdf_size_bytes = 0, updated_at = now() WHERE id = $1", [bid]);
        invalidateBookCache(bid);
        return json(res, 200, { ok: true, removed: true });
      }
      return fail(res, 405, 'Method tidak diizinkan.');
    }

    // Upload/Delete Preview PDF (separate sample file, e.g. 3 pages): /api/admin/textbooks/:id/preview
    const previewMatch = sub.match(/^\/([a-zA-Z0-9_-]{4,64})\/preview$/);
    if (previewMatch) {
      const bid = previewMatch[1];
      if (req.method === 'POST') {
        origin(req);
        return await uploadPdfStream(req, res, bid, { isPreview: true });
      }
      if (req.method === 'DELETE') {
        origin(req);
        const cur = await getPool().query('SELECT preview_storage_key FROM textbooks WHERE id = $1', [bid]);
        if (!cur.rows.length) return fail(res, 404, 'Textbook tidak ditemukan.');
        await removeFileQuiet(previewsDir, cur.rows[0].preview_storage_key);
        await getPool().query("UPDATE textbooks SET preview_storage_key = '', preview_size_bytes = 0, updated_at = now() WHERE id = $1", [bid]);
        invalidateBookCache(bid);
        return json(res, 200, { ok: true, removed: true });
      }
      return fail(res, 405, 'Method tidak diizinkan.');
    }

    // Upload Cover: /api/admin/textbooks/:id/cover
    const coverMatch = sub.match(/^\/([a-zA-Z0-9_-]{4,64})\/cover$/);
    if (coverMatch && req.method === 'POST') {
      origin(req);
      return await uploadCoverBinary(req, res, coverMatch[1]);
    }

    // Update/Delete textbook: /api/admin/textbooks/:id
    const bookMatch = sub.match(/^\/([a-zA-Z0-9_-]{4,64})$/);
    if (bookMatch) {
      const bid = bookMatch[1];
      if (req.method === 'PUT') {
        origin(req);
        const v = sanitizeTextbook(await body(req, 32_000));
        if (v.error) return fail(res, 400, v.error);
        const d = v.data;
        const { rows } = await getPool().query(
          `UPDATE textbooks
              SET title=$2, author=$3, edition=$4, category=$5, block_code=$6, description=$7,
                  price_idr=$8, page_count=$9, deck_preview_count=$10, badge=$11, sort_order=$12, active=$13, updated_at=now()
            WHERE id=$1
            RETURNING *`,
          [bid, d.title, d.author, d.edition, d.category, d.blockCode, d.description, d.priceIdr, d.pageCount, d.deckPreviewCount, d.badge, d.sortOrder, d.active]
        );
        if (!rows.length) return fail(res, 404, 'Textbook tidak ditemukan.');
        invalidateBookCache(bid);
        return json(res, 200, { ok: true, textbook: bookRowToDto(rows[0], { hasAllAccess: true, unlockedBookIds: [] }, true) });
      }
      if (req.method === 'DELETE') {
        origin(req);
        const cur = await getPool().query('DELETE FROM textbooks WHERE id = $1 RETURNING pdf_storage_key, preview_storage_key, cover_storage_key, deck_storage_key', [bid]);
        if (!cur.rows.length) return fail(res, 404, 'Textbook tidak ditemukan.');
        invalidateBookCache(bid);
        await removeFileQuiet(rootDir, cur.rows[0].pdf_storage_key);
        await removeFileQuiet(previewsDir, cur.rows[0].preview_storage_key);
        await removeFileQuiet(coversDir, cur.rows[0].cover_storage_key);
        await removeFileQuiet(decksDir, cur.rows[0].deck_storage_key);
        return json(res, 200, { ok: true, deleted: bid });
      }
      return fail(res, 405, 'Method tidak diizinkan.');
    }

    return fail(res, 404, 'Endpoint admin textbook tidak ditemukan.');
  }

  return {
    catalog,
    serveCover,
    servePreview,
    serveFile,
    serveDeckPreview,
    serveDeck,
    checkout,
    submitQrisOrder,
    uploadOrderProof,
    listMyOrders,
    syncOrder,
    mayarWebhook,
    midtransWebhook,
    admin
  };
}
