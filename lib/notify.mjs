/* Unified Web Push notification helper — mirrors in-app events to user devices (iOS/Android/Desktop). */
import { getPool } from './http.mjs';
import { sendPush, vapidFromEnv } from './webpush.mjs';

/**
 * Send a Web Push notification to one or more user UUIDs.
 * Automatically removes expired/gone subscriptions and never throws into callers.
 */
export async function pushToUsers(userIds, payload = {}, opts = {}) {
  const ids = [...new Set((Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean).map(String))];
  if (!ids.length) return 0;
  const env = opts.env || process.env;
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const sendImpl = opts.sendImpl || sendPush;
  const vapid = vapidFromEnv(env);
  if (!vapid) return 0;

  let subs = [];
  try {
    const r = await getPool().query(
      'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ANY($1::uuid[]) LIMIT 500',
      [ids]
    );
    subs = Array.isArray(r?.rows) ? r.rows : [];
  } catch {
    return 0;
  }
  if (!subs.length) return 0;

  const pushBody = {
    title: String(payload.title || 'CLINED').slice(0, 120),
    body: String(payload.body || 'Ada pembaruan baru di CLINED.').slice(0, 240),
    tag: String(payload.tag || 'clined-notif').slice(0, 80),
    url: String(payload.url || './app.html').slice(0, 200),
    ...(payload.alwaysShow ? { alwaysShow: true } : {}),
  };

  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      const res = await sendImpl(s, pushBody, vapid, { fetchImpl });
      if (res?.gone) {
        await getPool().query('DELETE FROM push_subscriptions WHERE endpoint = $1', [s.endpoint]).catch(() => {});
      } else if (res?.ok !== false) {
        sent++;
      }
    } catch {}
  }));
  return sent;
}

/**
 * Broadcast a Web Push notification to all subscribed devices (e.g. new Admin Announcement).
 */
export async function pushToAll(payload = {}, opts = {}) {
  const env = opts.env || process.env;
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const sendImpl = opts.sendImpl || sendPush;
  const vapid = vapidFromEnv(env);
  if (!vapid) return 0;

  let subs = [];
  try {
    const r = await getPool().query(
      'SELECT endpoint, p256dh, auth FROM push_subscriptions ORDER BY id DESC LIMIT 1000'
    );
    subs = Array.isArray(r?.rows) ? r.rows : [];
  } catch {
    return 0;
  }
  if (!subs.length) return 0;

  const pushBody = {
    title: String(payload.title || 'CLINED').slice(0, 120),
    body: String(payload.body || 'Ada pengumuman baru di CLINED.').slice(0, 240),
    tag: String(payload.tag || 'clined-broadcast').slice(0, 80),
    url: String(payload.url || './app.html').slice(0, 200),
    ...(payload.alwaysShow ? { alwaysShow: true } : {}),
  };

  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      const res = await sendImpl(s, pushBody, vapid, { fetchImpl });
      if (res?.gone) {
        await getPool().query('DELETE FROM push_subscriptions WHERE endpoint = $1', [s.endpoint]).catch(() => {});
      } else if (res?.ok !== false) {
        sent++;
      }
    } catch {}
  }));
  return sent;
}
