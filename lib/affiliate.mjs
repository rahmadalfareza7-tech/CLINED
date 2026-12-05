// CLINED · Affiliate Produk Anak FK (Shopee / Tokopedia) — katalog publik + kelola Admin + klik tracker.
import { randomUUID } from 'node:crypto';

export const AFFILIATE_CATEGORIES = ['alat', 'buku', 'scrubs', 'gadget', 'lainnya'];

const ALLOWED_HOST_SUFFIXES = [
  'shopee.co.id',
  'shp.ee',
  'shope.ee',
  'collshp.com',
  'mycollection.shop',
  'tokopedia.com',
  'tokopedia.link',
  'lazada.co.id',
  'tiktok.com',
  'lynk.id',
  'tako.id'
];

export function detectAffiliatePlatform(urlStr) {
  try {
    const u = new URL(String(urlStr || '').trim());
    const h = u.hostname.toLowerCase();
    if (h.includes('shopee') || h === 'shp.ee' || h.endsWith('.shp.ee') || h === 'shope.ee' || h.endsWith('.shope.ee') || h.includes('collshp') || h.includes('mycollection')) return 'shopee';
    if (h.includes('tokopedia')) return 'tokopedia';
    if (h.includes('tiktok')) return 'tiktok';
    if (h.includes('lazada')) return 'lazada';
    return 'other';
  } catch {
    return 'other';
  }
}

export function isAllowedAffiliateUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some(sfx => h === sfx || h.endsWith('.' + sfx));
  } catch {
    return false;
  }
}

export function sanitizeImageUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.length > 500) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return '';
    return u.toString();
  } catch {
    return '';
  }
}

export function sanitizeAffiliateProduct(input = {}) {
  if (!input || typeof input !== 'object') return { error: 'Data produk tidak valid.' };
  const title = String(input.title || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120);
  if (title.length < 2) return { error: 'Nama produk minimal 2 karakter.' };

  const affiliateUrl = String(input.affiliateUrl ?? input.affiliate_url ?? '').trim();
  if (!isAllowedAffiliateUrl(affiliateUrl)) {
    return { error: 'Link harus berupa URL https:// resmi Shopee, Tokopedia, TikTok Shop, Lazada, Lynk, atau Tako.' };
  }

  const rawCat = String(input.category || 'alat').trim().toLowerCase();
  const category = AFFILIATE_CATEGORIES.includes(rawCat) ? rawCat : 'alat';
  const subtitle = String(input.subtitle || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 180);
  const priceLabel = String(input.priceLabel ?? input.price_label ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40);
  const badge = String(input.badge || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 32);
  const icon = String(input.icon || '🩺').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 12) || '🩺';
  const imageUrl = sanitizeImageUrl(input.imageUrl ?? input.image_url ?? '');
  const sortOrder = Math.max(-999, Math.min(9999, Math.round(Number(input.sortOrder ?? input.sort_order ?? 0)) || 0));
  const active = input.active === undefined ? true : Boolean(input.active);
  const platform = detectAffiliatePlatform(affiliateUrl);

  return {
    data: {
      title,
      subtitle,
      category,
      platform,
      priceLabel,
      badge,
      icon,
      imageUrl,
      affiliateUrl,
      sortOrder,
      active
    }
  };
}

function rowToDto(r, includeAdmin = false) {
  const base = {
    id: r.id,
    title: r.title,
    subtitle: r.subtitle || '',
    category: r.category || 'alat',
    platform: r.platform || 'shopee',
    priceLabel: r.price_label || '',
    badge: r.badge || '',
    icon: r.icon || '🩺',
    imageUrl: r.image_url || '',
    affiliateUrl: r.affiliate_url,
    sortOrder: Number(r.sort_order) || 0,
    active: Boolean(r.active)
  };
  if (includeAdmin) {
    base.clicks = Number(r.clicks) || 0;
    base.createdAt = r.created_at;
    base.updatedAt = r.updated_at;
  }
  return base;
}

export function createAffiliate({ getPool, json, fail, body, origin, limit }) {
  let tableReady = false;
  async function ensureTable() {
    if (tableReady) return;
    await getPool().query(`
      CREATE TABLE IF NOT EXISTS affiliate_products (
        id TEXT PRIMARY KEY,
        title VARCHAR(120) NOT NULL,
        subtitle VARCHAR(180) NOT NULL DEFAULT '',
        category VARCHAR(32) NOT NULL DEFAULT 'alat',
        platform VARCHAR(20) NOT NULL DEFAULT 'shopee',
        price_label VARCHAR(40) NOT NULL DEFAULT '',
        badge VARCHAR(32) NOT NULL DEFAULT '',
        icon VARCHAR(12) NOT NULL DEFAULT '🩺',
        image_url TEXT NOT NULL DEFAULT '',
        affiliate_url TEXT NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        active BOOLEAN NOT NULL DEFAULT true,
        clicks INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    tableReady = true;
  }

  async function publicList(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    await ensureTable();
    const { rows } = await getPool().query(
      `SELECT id, title, subtitle, category, platform, price_label, badge, icon, image_url, affiliate_url, sort_order, active
         FROM affiliate_products
        WHERE active = true
        ORDER BY sort_order ASC, created_at DESC
        LIMIT 80`
    );
    return json(res, 200, { ok: true, products: rows.map(r => rowToDto(r, false)) });
  }

  async function recordClick(req, res, u) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    origin(req);
    if (!limit(req, res, 60)) return;
    await ensureTable();
    const input = await body(req, 4000);
    const id = String(input?.id || '').trim().slice(0, 64);
    if (!id) return fail(res, 400, 'ID produk wajib diisi.');
    await getPool().query(
      `UPDATE affiliate_products SET clicks = clicks + 1 WHERE id = $1 AND active = true`,
      [id]
    );
    return json(res, 200, { ok: true });
  }

  async function admin(req, res, u, tail = '') {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (u.role !== 'admin') return fail(res, 403, 'Hanya Admin yang dapat mengelola katalog affiliate.');
    await ensureTable();

    const cleanTail = String(tail || '').replace(/^\/+/, '');
    if (req.method === 'GET' && !cleanTail) {
      const { rows } = await getPool().query(
        `SELECT * FROM affiliate_products ORDER BY sort_order ASC, created_at DESC LIMIT 200`
      );
      return json(res, 200, { ok: true, products: rows.map(r => rowToDto(r, true)) });
    }

    if (req.method === 'POST' && !cleanTail) {
      origin(req);
      const input = await body(req, 12000);
      const parsed = sanitizeAffiliateProduct(input);
      if (parsed.error) return fail(res, 400, parsed.error);
      const d = parsed.data;
      const id = 'aff-' + randomUUID().slice(0, 12);
      const { rows } = await getPool().query(
        `INSERT INTO affiliate_products (id, title, subtitle, category, platform, price_label, badge, icon, image_url, affiliate_url, sort_order, active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING *`,
        [id, d.title, d.subtitle, d.category, d.platform, d.priceLabel, d.badge, d.icon, d.imageUrl, d.affiliateUrl, d.sortOrder, d.active]
      );
      return json(res, 201, { ok: true, product: rowToDto(rows[0], true) });
    }

    if ((req.method === 'PUT' || req.method === 'PATCH') && cleanTail) {
      origin(req);
      const id = decodeURIComponent(cleanTail).slice(0, 64);
      const existing = await getPool().query(`SELECT * FROM affiliate_products WHERE id = $1`, [id]);
      if (!existing.rowCount) return fail(res, 404, 'Produk tidak ditemukan.');
      const cur = rowToDto(existing.rows[0], true);
      const input = await body(req, 12000);
      const mergedInput = {
        title: input.title !== undefined ? input.title : cur.title,
        subtitle: input.subtitle !== undefined ? input.subtitle : cur.subtitle,
        category: input.category !== undefined ? input.category : cur.category,
        priceLabel: input.priceLabel !== undefined ? input.priceLabel : cur.priceLabel,
        badge: input.badge !== undefined ? input.badge : cur.badge,
        icon: input.icon !== undefined ? input.icon : cur.icon,
        imageUrl: input.imageUrl !== undefined ? input.imageUrl : cur.imageUrl,
        affiliateUrl: input.affiliateUrl !== undefined ? input.affiliateUrl : cur.affiliateUrl,
        sortOrder: input.sortOrder !== undefined ? input.sortOrder : cur.sortOrder,
        active: input.active !== undefined ? input.active : cur.active
      };
      const parsed = sanitizeAffiliateProduct(mergedInput);
      if (parsed.error) return fail(res, 400, parsed.error);
      const d = parsed.data;
      const { rows } = await getPool().query(
        `UPDATE affiliate_products
            SET title=$2, subtitle=$3, category=$4, platform=$5, price_label=$6, badge=$7, icon=$8,
                image_url=$9, affiliate_url=$10, sort_order=$11, active=$12, updated_at=now()
          WHERE id=$1
          RETURNING *`,
        [id, d.title, d.subtitle, d.category, d.platform, d.priceLabel, d.badge, d.icon, d.imageUrl, d.affiliateUrl, d.sortOrder, d.active]
      );
      return json(res, 200, { ok: true, product: rowToDto(rows[0], true) });
    }

    if (req.method === 'DELETE' && cleanTail) {
      origin(req);
      const id = decodeURIComponent(cleanTail).slice(0, 64);
      const del = await getPool().query(`DELETE FROM affiliate_products WHERE id = $1 RETURNING id`, [id]);
      if (!del.rowCount) return fail(res, 404, 'Produk tidak ditemukan.');
      return json(res, 200, { ok: true, id });
    }

    return fail(res, 405, 'Method tidak diizinkan.');
  }

  return { publicList, recordClick, admin };
}
