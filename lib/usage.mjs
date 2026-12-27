// Statistik pemakaian: catat (siswa) dan laporan (admin).
import { randomBytes } from 'node:crypto';
import { cleanUsage, wibDay, weekStartOf, actorFor } from './usage-logic.mjs';

export function createUsage({ getPool, json, fail, body, origin, limit, onlineStats }) {
  let secretCache = null;
  async function getSecret(db) {
    if (secretCache) return secretCache;
    await db.query('INSERT INTO usage_secret (id, secret) VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [randomBytes(32).toString('hex')]);
    secretCache = (await db.query('SELECT secret FROM usage_secret WHERE id = 1')).rows[0].secret;
    return secretCache;
  }
  async function safeQuery(db, sql, params = []) {
    try {
      const r = await db.query(sql, params);
      return Array.isArray(r?.rows) ? r.rows : [];
    } catch {
      return [];
    }
  }
  async function record(req, res, u) {
    if (req.method !== 'POST') return fail(res, 405, 'Method tidak diizinkan.');
    if (!u || u.role === 'admin') return json(res, 200, { ok: true });          // admin tidak dihitung
    origin(req); if (!limit(req, res, 30)) return;
    const c = cleanUsage(await body(req, 4000));
    const db = getPool(), day = wibDay(), actor = actorFor(await getSecret(db), weekStartOf(day), u.id);
    await db.query('INSERT INTO usage_active (day, actor) VALUES ($1::date, $2) ON CONFLICT DO NOTHING', [day, actor]);
    if (c.events.size) {
      await db.query(
        `INSERT INTO usage_events (day, event, n) SELECT $1::date, t.e, t.c FROM unnest($2::text[], $3::int[]) AS t(e, c)
         ON CONFLICT (day, event) DO UPDATE SET n = usage_events.n + EXCLUDED.n`, [day, [...c.events.keys()], [...c.events.values()]]);
    }
    if (Math.random() < 0.02) {                                                     // bersih-bersih berkala
      await db.query(`DELETE FROM usage_active WHERE day < (current_date - 200)`);
      await db.query(`DELETE FROM usage_events WHERE day < (current_date - 200)`);
    }
    return json(res, 200, { ok: true });
  }
  async function admin(req, res, u) {
    if (!u || u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
    if (req.method !== 'GET') return fail(res, 405, 'Method tidak diizinkan.');
    const days = Math.min(90, Math.max(7, Number(new URL(req.url, 'https://x').searchParams.get('days')) || 28));
    const db = getPool(), since = wibDay(Date.now() - (days - 1) * 86400e3), since8w = wibDay(Date.now() - 55 * 86400e3);
    const [
      dau, wau, ev,
      userRows, orderRows, topProdRows, entRows,
      coassRows, accessRows, healthRows
    ] = await Promise.all([
      db.query(`SELECT day::text AS day, COUNT(*)::int AS n FROM usage_active WHERE day >= $1::date GROUP BY day ORDER BY day`, [since]),
      db.query(`SELECT date_trunc('week', day)::date::text AS week, COUNT(DISTINCT actor)::int AS n FROM usage_active WHERE day >= $1::date GROUP BY 1 ORDER BY 1`, [since8w]),
      db.query(`SELECT event, SUM(n)::int AS n FROM usage_events WHERE day >= $1::date GROUP BY event ORDER BY n DESC LIMIT 300`, [since]),
      safeQuery(db, `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days')::int AS new_7d,
        COUNT(*) FILTER (WHERE created_at >= now() - interval '30 days')::int AS new_30d,
        COUNT(*) FILTER (WHERE COALESCE(is_coass_verified, false) = true)::int AS coass_verified,
        COUNT(*) FILTER (WHERE role = 'member')::int AS role_member,
        COUNT(*) FILTER (WHERE role = 'donator')::int AS role_donator,
        COUNT(*) FILTER (WHERE role = 'helper')::int AS role_helper,
        COUNT(*) FILTER (WHERE role = 'admin')::int AS role_admin
        FROM users`),
      safeQuery(db, `SELECT
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE status = 'paid')::int AS paid_orders,
        COUNT(*) FILTER (WHERE status IN ('pending', 'qris_pending'))::int AS pending_orders,
        COUNT(*) FILTER (WHERE status IN ('failed', 'cancelled', 'expired', 'refunded'))::int AS failed_orders,
        COALESCE(SUM(gross_amount) FILTER (WHERE status = 'paid'), 0)::bigint AS revenue_idr,
        COALESCE(SUM(gross_amount) FILTER (WHERE status = 'paid' AND COALESCE(paid_at, created_at) >= $1::date), 0)::bigint AS revenue_period_idr,
        COUNT(DISTINCT user_id) FILTER (WHERE status = 'paid')::int AS unique_buyers
        FROM textbook_orders`, [since]),
      safeQuery(db, `SELECT
        item_title AS title,
        COUNT(*)::int AS paid_count,
        COALESCE(SUM(gross_amount), 0)::bigint AS revenue_idr
        FROM textbook_orders
        WHERE status = 'paid'
        GROUP BY item_title
        ORDER BY revenue_idr DESC, paid_count DESC
        LIMIT 6`),
      safeQuery(db, `SELECT
        COUNT(*) FILTER (WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now()))::int AS active_entitlements,
        COUNT(DISTINCT user_id) FILTER (WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now()))::int AS active_holders
        FROM textbook_entitlements`),
      safeQuery(db, `SELECT
        (SELECT COUNT(*)::int FROM stase_rooms WHERE COALESCE(status, 'active') = 'active') AS active_rooms,
        (SELECT COUNT(*)::int FROM skdi_logs WHERE deleted_at IS NULL) AS skdi_logs,
        (SELECT COUNT(*)::int FROM lapjag_entries) AS lapjag_entries,
        (SELECT COUNT(*)::int FROM coass_clinical_pearls) AS pearls`),
      safeQuery(db, `SELECT value FROM app_settings WHERE key = 'coass_access_mode' LIMIT 1`),
      safeQuery(db, `SELECT
        (SELECT COUNT(*)::int FROM question_reports WHERE status IN ('new', 'checked')) AS open_reports,
        (SELECT COUNT(*)::int FROM client_error_logs WHERE created_at >= now() - interval '7 days') AS client_errors_7d`)
    ]);

    const usr = userRows[0] || {};
    const ord = orderRows[0] || {};
    const ent = entRows[0] || {};
    const co = coassRows[0] || {};
    const hl = healthRows[0] || {};
    const on = typeof onlineStats === 'function' ? (onlineStats() || {}) : {};
    const totalNonAdmin = Math.max(0, Number(usr.total || 0) - Number(usr.role_admin || 0));
    const uniqueBuyers = Number(ord.unique_buyers || 0);
    const activeHolders = Number(ent.active_holders || 0);
    const conversionPct = totalNonAdmin > 0 ? +((Math.max(uniqueBuyers, activeHolders) / totalNonAdmin) * 100).toFixed(1) : 0;

    return json(res, 200, {
      days,
      today: wibDay(),
      dau: dau.rows,
      wau: wau.rows,
      events: ev.rows,
      overview: {
        online: {
          users: Number(on.onlineUsers || on.users || 0),
          connections: Number(on.connections || 0),
          maxConnections: Number(on.maxConnections || 0)
        },
        users: {
          total: Number(usr.total || 0),
          new7d: Number(usr.new_7d || 0),
          new30d: Number(usr.new_30d || 0),
          coassVerified: Number(usr.coass_verified || 0),
          byRole: {
            member: Number(usr.role_member || 0),
            donator: Number(usr.role_donator || 0),
            helper: Number(usr.role_helper || 0),
            admin: Number(usr.role_admin || 0)
          }
        },
        commerce: {
          totalOrders: Number(ord.total_orders || 0),
          paidOrders: Number(ord.paid_orders || 0),
          pendingOrders: Number(ord.pending_orders || 0),
          failedOrders: Number(ord.failed_orders || 0),
          revenueIdr: Number(ord.revenue_idr || 0),
          revenuePeriodIdr: Number(ord.revenue_period_idr || 0),
          uniqueBuyers,
          activeEntitlements: Number(ent.active_entitlements || 0),
          activeHolders,
          conversionPct,
          topProducts: topProdRows.map(r => ({
            title: String(r.title || 'Produk'),
            paidCount: Number(r.paid_count || 0),
            revenueIdr: Number(r.revenue_idr || 0)
          }))
        },
        coass: {
          accessMode: String(accessRows[0]?.value || 'admin'),
          activeRooms: Number(co.active_rooms || 0),
          skdiLogs: Number(co.skdi_logs || 0),
          lapjagEntries: Number(co.lapjag_entries || 0),
          pearls: Number(co.pearls || 0)
        },
        health: {
          openReports: Number(hl.open_reports || 0),
          clientErrors7d: Number(hl.client_errors_7d || 0)
        }
      }
    });
  }
  return { record, admin };
}
