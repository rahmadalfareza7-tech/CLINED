// CLINED · Midtrans Snap & Webhook helper (zero dependencies, Node 22 native fetch + crypto)
import { createHash, timingSafeEqual } from 'node:crypto';

export function getMidtransConfig(env = process.env) {
  const serverKey = String(env.MIDTRANS_SERVER_KEY || '').trim();
  const isProduction = String(env.MIDTRANS_IS_PRODUCTION || '').trim().toLowerCase() === 'true';
  const configured = serverKey.length >= 8;
  return {
    serverKey,
    isProduction,
    configured,
    mode: !configured ? 'unconfigured' : (isProduction ? 'production' : 'sandbox'),
    snapBaseUrl: isProduction ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com',
    apiBaseUrl: isProduction ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'
  };
}

export function midtransAuthHeader(serverKey) {
  return 'Basic ' + Buffer.from(`${String(serverKey || '')}:`, 'utf8').toString('base64');
}

export function computeMidtransSignature({ order_id, status_code, gross_amount }, serverKey) {
  const raw = `${String(order_id ?? '')}${String(status_code ?? '')}${String(gross_amount ?? '')}${String(serverKey ?? '')}`;
  return createHash('sha512').update(raw, 'utf8').digest('hex');
}

export function verifyMidtransSignature(payload, serverKey) {
  if (!payload || typeof payload !== 'object' || !serverKey) return false;
  const given = String(payload.signature_key || '').trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(given)) return false;
  const expected = computeMidtransSignature(payload, serverKey);
  try {
    return timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

export function mapMidtransStatus(transactionStatus, fraudStatus = '') {
  const ts = String(transactionStatus || '').trim().toLowerCase();
  const fs = String(fraudStatus || '').trim().toLowerCase();
  if (ts === 'settlement') return 'paid';
  if (ts === 'capture') {
    if (fs === 'challenge') return 'pending';
    if (!fs || fs === 'accept') return 'paid';
    return 'failed';
  }
  if (ts === 'pending') return 'pending';
  if (ts === 'expire') return 'expired';
  if (ts === 'cancel') return 'cancelled';
  if (ts === 'deny' || ts === 'failure') return 'failed';
  if (ts === 'refund' || ts === 'partial_refund' || ts === 'chargeback' || ts === 'partial_chargeback') return 'refunded';
  return 'pending';
}

export async function createSnapTransaction({
  orderId,
  grossAmount,
  itemId,
  itemName,
  customer = {},
  finishUrl = '',
  env = process.env,
  fetchImpl = fetch
}) {
  const cfg = getMidtransConfig(env);
  if (!cfg.configured) {
    throw Object.assign(new Error('Pembayaran Midtrans belum dikonfigurasi oleh admin (MIDTRANS_SERVER_KEY kosong).'), { status: 503 });
  }
  const amount = Math.round(Number(grossAmount));
  if (!Number.isFinite(amount) || amount < 1000) {
    throw Object.assign(new Error('Nominal pembayaran minimal Rp 1.000.'), { status: 400 });
  }

  const safeName = String(itemName || 'Akses Textbook CLINED').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 50) || 'Textbook CLINED';
  const payload = {
    transaction_details: {
      order_id: String(orderId),
      gross_amount: amount
    },
    item_details: [
      {
        id: String(itemId || 'textbook').slice(0, 50),
        price: amount,
        quantity: 1,
        name: safeName
      }
    ],
    customer_details: {
      first_name: String(customer.name || customer.username || 'Pengguna CLINED').slice(0, 40),
      ...(customer.email ? { email: String(customer.email).slice(0, 120) } : {})
    },
    expiry: {
      unit: 'hours',
      duration: 24
    }
  };
  if (finishUrl) {
    payload.callbacks = { finish: finishUrl };
  }

  const res = await fetchImpl(`${cfg.snapBaseUrl}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: midtransAuthHeader(cfg.serverKey)
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.redirect_url) {
    const errMsg = Array.isArray(data?.error_messages) && data.error_messages.length
      ? data.error_messages.join('; ')
      : (data?.status_message || `Midtrans Snap gagal (HTTP ${res.status}).`);
    throw Object.assign(new Error(errMsg), { status: 502 });
  }

  return {
    token: String(data.token || ''),
    redirectUrl: String(data.redirect_url || ''),
    mode: cfg.mode
  };
}

export async function fetchMidtransStatus(orderId, { env = process.env, fetchImpl = fetch } = {}) {
  const cfg = getMidtransConfig(env);
  if (!cfg.configured) {
    throw Object.assign(new Error('Midtrans belum dikonfigurasi.'), { status: 503 });
  }
  const res = await fetchImpl(`${cfg.apiBaseUrl}/v2/${encodeURIComponent(String(orderId))}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: midtransAuthHeader(cfg.serverKey)
    }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 404 || String(data?.status_code) === '404') {
    return { notFound: true, raw: data };
  }
  if (!res.ok && !data?.transaction_status) {
    throw Object.assign(new Error(data?.status_message || `Gagal memeriksa status Midtrans (HTTP ${res.status}).`), { status: 502 });
  }
  return {
    notFound: false,
    transactionStatus: String(data.transaction_status || ''),
    fraudStatus: String(data.fraud_status || ''),
    paymentType: String(data.payment_type || ''),
    transactionId: String(data.transaction_id || ''),
    grossAmount: Number(data.gross_amount || 0),
    mappedStatus: mapMidtransStatus(data.transaction_status, data.fraud_status),
    raw: data
  };
}
