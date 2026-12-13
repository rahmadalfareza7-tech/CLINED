// CLINED · Mayar.id Headless API V2 helper (zero dependencies, Node 22 native fetch + crypto)
import { timingSafeEqual } from 'node:crypto';

export function getMayarConfig(env = process.env) {
  const apiKey = String(env.MAYAR_API_KEY || '').trim();
  const isProduction = String(env.MAYAR_IS_PRODUCTION || '').trim().toLowerCase() === 'true';
  const configured = apiKey.length >= 8;
  const customBase = String(env.MAYAR_API_BASE || '').trim().replace(/\/+$/, '');
  const baseUrl = customBase || (isProduction ? 'https://api.mayar.id/hl/v2' : 'https://api.mayar.io/hl/v2');
  const webhookToken = String(env.MAYAR_WEBHOOK_TOKEN || '').trim();
  return {
    apiKey,
    isProduction,
    configured,
    mode: !configured ? 'unconfigured' : (isProduction ? 'production' : 'sandbox'),
    baseUrl,
    webhookToken
  };
}

export function verifyMayarWebhookToken(givenToken, expectedToken) {
  const expected = String(expectedToken || '').trim();
  if (!expected) return true; // Token opsional; webhook tetap diverifikasi ulang via live GET /payments/{id}
  const given = String(givenToken || '').trim();
  if (!given || given.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(given, 'utf8'), Buffer.from(expected, 'utf8'));
  } catch {
    return false;
  }
}

export function mapMayarStatus(rawStatus, transactions = []) {
  const s = String(rawStatus || '').trim().toLowerCase();
  const txList = Array.isArray(transactions) ? transactions : [];
  const hasPaidTx = txList.some(t => ['paid', 'settled', 'success', 'completed'].includes(String(t?.status || '').trim().toLowerCase()));
  if (hasPaidTx || ['paid', 'settled', 'success', 'completed'].includes(s)) return 'paid';
  if (['refund', 'refunded'].includes(s)) return 'refunded';
  if (['expired'].includes(s)) return 'expired';
  if (['closed', 'cancelled', 'canceled'].includes(s)) return 'cancelled';
  if (['failed', 'denied'].includes(s)) return 'failed';
  return 'pending';
}

function extractMayarError(body, fallback) {
  if (Array.isArray(body?.data) && body.data.length) {
    const msgs = body.data.map(d => d?.message || d?.msg || '').filter(Boolean);
    if (msgs.length) return msgs.join('; ');
  }
  return body?.messages || body?.message || fallback;
}

export async function createMayarPayment({
  orderId,
  grossAmount,
  itemId,
  itemName,
  customer = {},
  redirectUrl = '',
  expiresInHours = 24,
  env = process.env,
  fetchImpl = fetch
}) {
  const cfg = getMayarConfig(env);
  if (!cfg.configured) {
    throw Object.assign(new Error('Pembayaran Mayar.id belum dikonfigurasi oleh admin (MAYAR_API_KEY kosong).'), { status: 503 });
  }
  const amount = Math.round(Number(grossAmount));
  if (!Number.isFinite(amount) || amount < 1000) {
    throw Object.assign(new Error('Nominal pembayaran minimal Rp 1.000.'), { status: 400 });
  }

  const safeTitle = String(itemName || 'Akses Textbook CLINED').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120) || 'Textbook CLINED';
  const expiredAt = new Date(Date.now() + Math.max(1, Number(expiresInHours) || 24) * 3_600_000).toISOString();

  const payload = {
    name: String(customer.name || customer.username || 'Pengguna CLINED').trim().slice(0, 60),
    amount,
    description: `${safeTitle} (${orderId})`,
    expiredAt,
    extraData: {
      orderId: String(orderId),
      itemId: String(itemId || 'textbook')
    }
  };
  if (customer.email) payload.email = String(customer.email).trim().slice(0, 120);
  if (redirectUrl) payload.redirectUrl = String(redirectUrl);

  const res = await fetchImpl(`${cfg.baseUrl}/payments/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  const bodyCode = Number(data?.statusCode || res.status);
  const item = Array.isArray(data?.data) ? data.data[0] : data?.data;
  const link = String(item?.link || '');

  if (!res.ok || bodyCode >= 400 || !link) {
    throw Object.assign(new Error(extractMayarError(data, `Mayar.id gagal membuat tagihan (HTTP ${res.status}).`)), { status: 502 });
  }

  return {
    paymentId: String(item.id || ''),
    transactionId: String(item.transactionId || item.transaction_id || ''),
    redirectUrl: link,
    mode: cfg.mode
  };
}

export async function fetchMayarPaymentStatus(paymentId, { env = process.env, fetchImpl = fetch } = {}) {
  const cfg = getMayarConfig(env);
  if (!cfg.configured) {
    throw Object.assign(new Error('Mayar.id belum dikonfigurasi.'), { status: 503 });
  }
  const res = await fetchImpl(`${cfg.baseUrl}/payments/${encodeURIComponent(String(paymentId))}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`
    }
  });
  const data = await res.json().catch(() => ({}));
  const bodyCode = Number(data?.statusCode || res.status);
  if (res.status === 404 || bodyCode === 404) {
    return { notFound: true, raw: data };
  }
  if (!res.ok || bodyCode >= 400) {
    throw Object.assign(new Error(extractMayarError(data, `Gagal memeriksa status Mayar.id (HTTP ${res.status}).`)), { status: 502 });
  }
  const item = Array.isArray(data?.data) ? data.data[0] : (data?.data || {});
  const transactions = Array.isArray(item.transactions) ? item.transactions : [];
  const paidTx = transactions.find(t => ['paid', 'settled', 'success', 'completed'].includes(String(t?.status || '').toLowerCase()));
  const mappedStatus = mapMayarStatus(item.status, transactions);
  return {
    notFound: false,
    rawStatus: String(item.status || ''),
    mappedStatus,
    amount: Number(item.amount ?? paidTx?.amount ?? paidTx?.credit ?? 0),
    paymentType: String(paidTx?.paymentMethod || item.paymentMethod || 'mayar'),
    transactionId: String(item.transactionId || item.transaction_id || paidTx?.id || ''),
    raw: data
  };
}
