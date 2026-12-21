import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable, Writable } from 'node:stream';
import { isPdfLinearized, tryLinearizePdf } from '../lib/pdf-linearize.mjs';
import { isValidSyncKey, mergeJsonKey } from '../lib/sync-merge.mjs';
import { parseFlashcardDeck, sanitizeFlashcardHtml } from '../lib/flashcard-tsv.mjs';
import { buildBackupFilename, pruneLocalBackups, uploadToGoogleDrive } from '../tools/backup-db.mjs';
import {
  computeMidtransSignature,
  createSnapTransaction,
  fetchMidtransStatus,
  getMidtransConfig,
  mapMidtransStatus,
  verifyMidtransSignature
} from '../lib/midtrans.mjs';
import {
  createMayarPayment,
  fetchMayarPaymentStatus,
  getMayarConfig,
  mapMayarStatus,
  verifyMayarWebhookToken
} from '../lib/mayar.mjs';
import {
  createTextbooks,
  detectCoverImage,
  getActivePaymentInfo,
  isPdfHeader,
  normalizeBlockCode,
  parseByteRange,
  sanitizePlan,
  sanitizeTextbook,
  summarizeEntitlements,
  TEXTBOOK_BLOCK_CODES
} from '../lib/textbooks.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('Midtrans config detects unconfigured, sandbox, and production modes', () => {
  assert.equal(getMidtransConfig({}).configured, false);
  assert.equal(getMidtransConfig({}).mode, 'unconfigured');

  const sb = getMidtransConfig({ MIDTRANS_SERVER_KEY: 'SB-Mid-server-123456', MIDTRANS_IS_PRODUCTION: 'false' });
  assert.equal(sb.configured, true);
  assert.equal(sb.mode, 'sandbox');
  assert.match(sb.snapBaseUrl, /app\.sandbox\.midtrans\.com/);

  const prod = getMidtransConfig({ MIDTRANS_SERVER_KEY: 'Mid-server-abcdef12', MIDTRANS_IS_PRODUCTION: 'true' });
  assert.equal(prod.configured, true);
  assert.equal(prod.mode, 'production');
  assert.match(prod.snapBaseUrl, /https:\/\/app\.midtrans\.com$/);
});

test('Midtrans SHA-512 webhook signature verification blocks tampering', () => {
  const key = 'SB-Mid-server-secret-test-key';
  const payload = { order_id: 'CLTB-001', status_code: '200', gross_amount: '39000.00' };
  const sig = computeMidtransSignature(payload, key);
  assert.equal(sig.length, 128);
  assert.equal(verifyMidtransSignature({ ...payload, signature_key: sig }, key), true);
  assert.equal(verifyMidtransSignature({ ...payload, gross_amount: '1000.00', signature_key: sig }, key), false);
  assert.equal(verifyMidtransSignature({ ...payload, signature_key: sig }, 'wrong-key'), false);
  assert.equal(verifyMidtransSignature({ ...payload, signature_key: 'not-hex' }, key), false);
});

test('Midtrans transaction status mapping covers settlement, capture, pending, expire, refund', () => {
  assert.equal(mapMidtransStatus('settlement'), 'paid');
  assert.equal(mapMidtransStatus('capture', 'accept'), 'paid');
  assert.equal(mapMidtransStatus('capture', 'challenge'), 'pending');
  assert.equal(mapMidtransStatus('capture', 'deny'), 'failed');
  assert.equal(mapMidtransStatus('pending'), 'pending');
  assert.equal(mapMidtransStatus('expire'), 'expired');
  assert.equal(mapMidtransStatus('cancel'), 'cancelled');
  assert.equal(mapMidtransStatus('deny'), 'failed');
  assert.equal(mapMidtransStatus('refund'), 'refunded');
  assert.equal(mapMidtransStatus('chargeback'), 'refunded');
});

test('createSnapTransaction sends proper Basic Auth & truncates long item names to 50 chars', async () => {
  let seen = null;
  const mockFetch = async (url, init) => {
    seen = { url, init, body: JSON.parse(init.body) };
    return {
      ok: true,
      status: 201,
      async json() {
        return { token: 'snap-tok-1', redirect_url: 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-tok-1' };
      }
    };
  };
  const res = await createSnapTransaction({
    orderId: 'CLTB-TEST-1',
    grossAmount: 149000,
    itemId: 'plan_6m',
    itemName: 'A'.repeat(90),
    customer: { name: 'Rahmad', email: 'rahmad@example.com' },
    finishUrl: 'https://www.clined.web.id/app.html?tb_order=CLTB-TEST-1',
    env: { MIDTRANS_SERVER_KEY: 'SB-Mid-server-xyz123', MIDTRANS_IS_PRODUCTION: 'false' },
    fetchImpl: mockFetch
  });
  assert.equal(res.token, 'snap-tok-1');
  assert.match(seen.url, /app\.sandbox\.midtrans\.com\/snap\/v1\/transactions/);
  assert.match(seen.init.headers.Authorization, /^Basic /);
  assert.equal(seen.body.item_details[0].name.length, 50);
  assert.equal(seen.body.transaction_details.gross_amount, 149000);
});

test('fetchMidtransStatus parses settlement response cleanly', async () => {
  const res = await fetchMidtransStatus('CLTB-TEST-2', {
    env: { MIDTRANS_SERVER_KEY: 'SB-Mid-server-xyz123', MIDTRANS_IS_PRODUCTION: 'false' },
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          status_code: '200',
          transaction_status: 'settlement',
          fraud_status: 'accept',
          payment_type: 'qris',
          transaction_id: 'tx-999',
          gross_amount: '39000.00'
        };
      }
    })
  });
  assert.equal(res.notFound, false);
  assert.equal(res.mappedStatus, 'paid');
  assert.equal(res.paymentType, 'qris');
  assert.equal(res.grossAmount, 39000);
});

test('Textbook & Plan sanitization and binary header validators work accurately', () => {
  assert.ok(sanitizeTextbook({ title: 'A' }).error);
  assert.ok(sanitizeTextbook({ title: 'Guyton', priceIdr: 500 }).error);
  const okBook = sanitizeTextbook({ title: 'Guyton & Hall', author: 'John Hall', priceIdr: 25000, category: 'klinik' });
  assert.equal(okBook.data.title, 'Guyton & Hall');
  assert.equal(okBook.data.priceIdr, 25000);
  assert.equal(okBook.data.category, 'klinik');

  assert.ok(sanitizePlan({ name: 'P', priceIdr: 10000 }).error);
  assert.ok(sanitizePlan({ name: 'Bulanan', priceIdr: 500 }).error);
  const okPlan = sanitizePlan({ name: 'Akses 1 Bulan', priceIdr: 39000, durationDays: 30 });
  assert.equal(okPlan.data.durationDays, 30);

  assert.equal(isPdfHeader(Buffer.from('%PDF-1.7\n')), true);
  assert.equal(isPdfHeader(Buffer.from('<html>not pdf</html>')), false);

  assert.deepEqual(detectCoverImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), { ext: 'jpg', mime: 'image/jpeg' });
  assert.deepEqual(detectCoverImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])), { ext: 'png', mime: 'image/png' });
  assert.deepEqual(detectCoverImage(Buffer.from('RIFF1234WEBP')), { ext: 'webp', mime: 'image/webp' });
  assert.equal(detectCoverImage(Buffer.from('plain text buffer')), null);

  assert.deepEqual(parseByteRange('bytes=0-99', 500), { start: 0, end: 99, invalid: false });
  assert.deepEqual(parseByteRange('bytes=400-', 500), { start: 400, end: 499, invalid: false });
  assert.deepEqual(parseByteRange('bytes=-50', 500), { start: 450, end: 499, invalid: false });
  assert.equal(parseByteRange('bytes=600-700', 500).invalid, true);
});

test('summarizeEntitlements handles lifetime, active expiry, expired, revoked, and book unlocks', () => {
  const now = Date.parse('2026-12-13T00:00:00Z');
  const sum = summarizeEntitlements([
    { scope: 'all', expires_at: '2026-12-01T00:00:00Z', revoked_at: null }, // expired
    { scope: 'all', expires_at: '2027-01-15T00:00:00Z', revoked_at: '2026-12-10T00:00:00Z' }, // revoked
    { scope: 'book', textbook_id: 'tb_1', expires_at: null, revoked_at: null }
  ], now, false);
  assert.equal(sum.hasAllAccess, false);
  assert.deepEqual(sum.unlockedBookIds, ['tb_1']);

  const activePass = summarizeEntitlements([
    { scope: 'all', expires_at: '2027-02-01T00:00:00Z', revoked_at: null }
  ], now, false);
  assert.equal(activePass.hasAllAccess, true);
  assert.equal(activePass.isLifetime, false);
  assert.equal(activePass.expiresAt, '2027-02-01T00:00:00.000Z');

  const lifePass = summarizeEntitlements([
    { scope: 'all', expires_at: null, revoked_at: null }
  ], now, false);
  assert.equal(lifePass.hasAllAccess, true);
  assert.equal(lifePass.isLifetime, true);
});

test('serveFile enforces paywall (403 for unpaid) and supports 206 Range streaming for paid users', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-tb-test-'));
  try {
    const samplePdf = Buffer.from('%PDF-1.7\n1 0 obj <<>> endobj\n% Sample textbook bytes for range streaming test');
    fs.writeFileSync(path.join(tmpDir, 'tb_demo.pdf'), samplePdf);

    let entitlements = [];
    const bookRow = {
      id: 'tb_demo',
      title: 'Guyton Demo',
      price_idr: 25000,
      pdf_storage_key: 'tb_demo.pdf',
      pdf_size_bytes: samplePdf.length,
      active: true
    };
    const fakePool = {
      async query(sql) {
        if (/CREATE TABLE/i.test(sql)) return { rows: [] };
        if (/FROM textbooks WHERE id/i.test(sql)) return { rows: [bookRow] };
        if (/FROM textbook_entitlements/i.test(sql)) return { rows: entitlements };
        return { rows: [] };
      }
    };
    const json = (res, status, data) => { res.statusCode = status; res.jsonBody = data; };
    const fail = (res, status, error) => json(res, status, { error });
    const mod = createTextbooks({
      getPool: () => fakePool,
      body: async () => ({}),
      json,
      fail,
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir }
    });

    // 1. Unpaid student -> 403
    const res403 = {};
    await mod.serveFile({ method: 'GET', headers: {} }, res403, { id: 'u-1', role: 'student' }, 'tb_demo');
    assert.equal(res403.statusCode, 403);
    assert.equal(res403.jsonBody.needsPayment, true);

    // 2. Paid student -> 206 Partial Content on Range request
    entitlements = [{ id: 'tbe_1', scope: 'book', textbook_id: 'tb_demo', expires_at: null, revoked_at: null }];
    const chunks = [];
    const res206 = new Writable({
      write(c, _enc, cb) { chunks.push(c); cb(); }
    });
    res206.writeHead = (code, hdrs) => { res206.statusCode = code; res206.headers = hdrs; };
    await new Promise(resolve => {
      res206.on('finish', resolve);
      mod.serveFile({ method: 'GET', headers: { range: 'bytes=0-15' } }, res206, { id: 'u-1', role: 'student' }, 'tb_demo');
    });
    assert.equal(res206.statusCode, 206);
    assert.equal(res206.headers['Content-Type'], 'application/pdf');
    assert.equal(res206.headers['Content-Range'], `bytes 0-15/${samplePdf.length}`);
    assert.deepEqual(Buffer.concat(chunks), samplePdf.subarray(0, 16));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Mayar.id V2 config, token verification, payment creation, and status parsing work accurately', async () => {
  assert.equal(getMayarConfig({}).configured, false);
  const sb = getMayarConfig({ MAYAR_API_KEY: 'myr_sandbox_key_1234', MAYAR_IS_PRODUCTION: 'false' });
  assert.equal(sb.configured, true);
  assert.equal(sb.mode, 'sandbox');
  assert.equal(sb.baseUrl, 'https://api.mayar.io/hl/v2');

  const prod = getMayarConfig({ MAYAR_API_KEY: 'myr_prod_key_1234', MAYAR_IS_PRODUCTION: 'true' });
  assert.equal(prod.mode, 'production');
  assert.equal(prod.baseUrl, 'https://api.mayar.id/hl/v2');

  assert.equal(getActivePaymentInfo({ MAYAR_API_KEY: 'myr_key_123456' }).provider, 'mayar');
  assert.equal(getActivePaymentInfo({ MIDTRANS_SERVER_KEY: 'SB-Mid-server-1234' }).provider, 'midtrans');
  const qrisDef = getActivePaymentInfo({});
  assert.equal(qrisDef.provider, 'qris_manual');
  assert.equal(qrisDef.configured, true);
  assert.equal(qrisDef.qrisImageUrl, '/assets/qris-clined.png');

  assert.equal(verifyMayarWebhookToken('secret123', 'secret123'), true);
  assert.equal(verifyMayarWebhookToken('wrong', 'secret123'), false);
  assert.equal(verifyMayarWebhookToken('', ''), true);

  assert.equal(mapMayarStatus('paid'), 'paid');
  assert.equal(mapMayarStatus('unpaid', [{ status: 'settled' }]), 'paid');
  assert.equal(mapMayarStatus('closed'), 'cancelled');
  assert.equal(mapMayarStatus('expired'), 'expired');

  let seen = null;
  const created = await createMayarPayment({
    orderId: 'CLTB-MYR-1',
    grossAmount: 39000,
    itemId: 'plan_1m',
    itemName: 'Akses 1 Bulan',
    customer: { name: 'Rahmad', email: 'rahmad@example.com' },
    redirectUrl: 'https://www.clined.web.id/app.html?tb_order=CLTB-MYR-1',
    env: { MAYAR_API_KEY: 'myr_sandbox_key_1234', MAYAR_IS_PRODUCTION: 'false' },
    fetchImpl: async (url, init) => {
      seen = { url, init, body: JSON.parse(init.body) };
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            statusCode: 200,
            messages: 'success',
            data: { id: 'pay-uuid-1', transactionId: 'tx-uuid-1', link: 'https://clined.myr.id/pl/abc123' }
          };
        }
      };
    }
  });
  assert.equal(seen.url, 'https://api.mayar.io/hl/v2/payments/create');
  assert.equal(seen.init.headers.Authorization, 'Bearer myr_sandbox_key_1234');
  assert.equal(seen.body.extraData.orderId, 'CLTB-MYR-1');
  assert.equal(created.paymentId, 'pay-uuid-1');
  assert.equal(created.transactionId, 'tx-uuid-1');
  assert.equal(created.redirectUrl, 'https://clined.myr.id/pl/abc123');

  const st = await fetchMayarPaymentStatus('pay-uuid-1', {
    env: { MAYAR_API_KEY: 'myr_sandbox_key_1234', MAYAR_IS_PRODUCTION: 'false' },
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          statusCode: 200,
          data: { id: 'pay-uuid-1', status: 'paid', amount: 39000, transactions: [{ id: 'tx-1', status: 'settled', paymentMethod: 'QRIS' }] }
        };
      }
    })
  });
  assert.equal(st.mappedStatus, 'paid');
  assert.equal(st.paymentType, 'QRIS');
});

test('Mayar webhook rejects invalid token, passes Test URL ping, and re-verifies payment status live', async () => {
  let liveStatus = 'unpaid';
  let appliedUpdates = [];
  const ordRow = {
    order_id: 'CLTB-MYR-9',
    user_id: 'u-9',
    provider: 'mayar',
    item_type: 'plan',
    duration_days: 30,
    item_title: 'Akses 1 Bulan',
    gross_amount: 39000,
    status: 'pending',
    midtrans_token: 'pay-uuid-9',
    midtrans_transaction_id: 'tx-uuid-9',
    paid_at: null
  };

  const fakeClient = {
    async query(sql, params) {
      if (/^BEGIN|^COMMIT|^ROLLBACK/i.test(sql)) return { rows: [] };
      if (/SELECT \* FROM textbook_orders WHERE order_id/i.test(sql)) return { rows: [ordRow] };
      if (/UPDATE textbook_orders/i.test(sql)) {
        appliedUpdates.push({ status: params[1] });
        ordRow.status = params[1];
        return { rows: [ordRow] };
      }
      if (/SELECT id FROM textbook_entitlements/i.test(sql)) return { rows: [] };
      if (/SELECT MAX\(expires_at\)/i.test(sql)) return { rows: [{ max_exp: null }] };
      if (/INSERT INTO textbook_entitlements/i.test(sql)) return { rows: [] };
      return { rows: [] };
    },
    release() {}
  };
  const fakePool = {
    async query(sql) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
      if (/FROM textbook_orders/i.test(sql)) return { rows: [ordRow] };
      return { rows: [] };
    },
    async connect() { return fakeClient; }
  };

  let nextBody = {};
  const json = (res, status, data) => { res.statusCode = status; res.jsonBody = data; };
  const fail = (res, status, error) => json(res, status, { error });
  const mod = createTextbooks({
    getPool: () => fakePool,
    body: async () => nextBody,
    json,
    fail,
    origin: () => {},
    env: { MAYAR_API_KEY: 'myr_sandbox_key_1234', MAYAR_WEBHOOK_TOKEN: 'supersecret' },
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return { statusCode: 200, data: { id: 'pay-uuid-9', status: liveStatus, amount: 39000 } };
      }
    })
  });

  // 1. Bad token -> 401
  const res401 = {};
  await mod.mayarWebhook({ method: 'POST', url: '/api/textbooks/mayar/webhook?token=bad', headers: {} }, res401);
  assert.equal(res401.statusCode, 401);

  // 2. Test URL ping -> 200 ok
  nextBody = { event: 'testing', data: {} };
  const resPing = {};
  await mod.mayarWebhook({ method: 'POST', url: '/api/textbooks/mayar/webhook?token=supersecret', headers: {} }, resPing);
  assert.equal(resPing.statusCode, 200);
  assert.equal(resPing.jsonBody.ok, true);

  // 3. Forged payment.received while Mayar live API still says unpaid -> stays pending!
  nextBody = { event: 'payment.received', data: { status: 'SUCCESS', transactionId: 'tx-uuid-9', extraData: { orderId: 'CLTB-MYR-9' } } };
  const resForged = {};
  await mod.mayarWebhook({ method: 'POST', url: '/api/textbooks/mayar/webhook?token=supersecret', headers: {} }, resForged);
  assert.equal(resForged.statusCode, 200);
  assert.equal(resForged.jsonBody.status, 'pending');

  // 4. Genuine payment.received when Mayar live API confirms paid -> unlocks!
  liveStatus = 'paid';
  const resPaid = {};
  await mod.mayarWebhook({ method: 'POST', url: '/api/textbooks/mayar/webhook?token=supersecret', headers: {} }, resPaid);
  assert.equal(resPaid.statusCode, 200);
  assert.equal(resPaid.jsonBody.status, 'paid');
  assert.equal(appliedUpdates.at(-1).status, 'paid');
});

test('Paid textbooks wiring exists in app.html, lib/app.mjs, local-server.mjs, vendor/pdfjs, and migrations 053-054', () => {
  const appHtml = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
  const appMjs = fs.readFileSync(path.join(ROOT, 'lib/app.mjs'), 'utf8');
  const localSrv = fs.readFileSync(path.join(ROOT, 'local-server.mjs'), 'utf8');
  const mig53 = fs.readFileSync(path.join(ROOT, 'db/migrations/053_textbooks_payments.sql'), 'utf8');
  const mig54 = fs.readFileSync(path.join(ROOT, 'db/migrations/054_textbooks_mayar.sql'), 'utf8');
  const mig55 = fs.readFileSync(path.join(ROOT, 'db/migrations/055_textbooks_qris_manual.sql'), 'utf8');

  assert.match(appHtml, /id="homeTextbookBanner"/);
  assert.match(appHtml, /id="textbooksMenuBtn"/);
  assert.match(appHtml, /css\/textbooks\.css\?v=\d+/);
  assert.match(appHtml, /js\/textbooks\.js\?v=\d+/);
  assert.match(appMjs, /\/api\/textbooks\/catalog/);
  assert.match(appMjs, /\/api\/textbooks\/mayar\/webhook/);
  assert.match(appMjs, /\/api\/textbooks\/midtrans\/webhook/);
  assert.match(appMjs, /uploadOrderProof/);
  assert.match(appMjs, /\/api\/admin\/textbooks/);
  assert.match(localSrv, /rel\.startsWith\('storage\/'\)/);
  assert.match(mig53, /CREATE TABLE IF NOT EXISTS textbooks/);
  assert.match(mig53, /CREATE TABLE IF NOT EXISTS textbook_plans/);
  assert.match(mig53, /CREATE TABLE IF NOT EXISTS textbook_orders/);
  assert.match(mig53, /CREATE TABLE IF NOT EXISTS textbook_entitlements/);
  assert.match(mig54, /ADD COLUMN IF NOT EXISTS provider/);
  assert.match(mig54, /'mayar'/);
  assert.match(mig55, /proof_storage_key/);
  assert.match(mig55, /'qris_manual'/);
  assert.equal(fs.existsSync(path.join(ROOT, 'assets/qris-clined.png')), true);
  assert.equal(fs.existsSync(path.join(ROOT, 'vendor/pdfjs/pdf.min.mjs')), true);
  assert.equal(fs.existsSync(path.join(ROOT, 'vendor/pdfjs/pdf.worker.min.mjs')), true);

  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
  assert.match(tbJs, /tb-privacy-shield/);
  assert.match(tbJs, /isScreenshotShortcut/);
  assert.match(tbJs, /PrintScreen/);
  assert.match(tbJs, /visibilitychange/);
  assert.match(tbJs, /beforeprint/);
  assert.match(tbCss, /\.tb-privacy-shield/);
  assert.match(tbCss, /background: #000000/);

  // Clean watermark-free continuous scrollable & 4-way pannable PDF reader
  assert.doesNotMatch(tbJs, /drawCanvasWatermark|tb-wm-overlay/);
  assert.doesNotMatch(tbCss, /\.tb-wm-overlay/);
  assert.match(tbJs, /tb-pages-col/);
  assert.match(tbJs, /tb-page-slot/);
  assert.match(tbJs, /IntersectionObserver/);
  assert.match(tbJs, /is-grabbing/);
  assert.match(tbCss, /\.tb-pages-col/);
  assert.match(tbCss, /\.tb-page-slot/);
  assert.match(tbCss, /touch-action:\s*pan-x pan-y pinch-zoom/);
  assert.match(tbCss, /env\(safe-area-inset-top/);
  assert.match(tbCss, /env\(safe-area-inset-bottom/);

  // Safari/iOS WebKit Luminosity SMask CPU fallback & alpha-enabled 2D canvas
  const pdfJsMin = fs.readFileSync(path.join(ROOT, 'vendor/pdfjs/pdf.min.mjs'), 'utf8');
  assert.match(pdfJsMin, /_clinedPdfSvgFilterOk/);
  assert.match(pdfJsMin, /maskFallback/);
  assert.doesNotMatch(tbJs, /getContext\('2d',\s*\{\s*alpha:\s*false\s*\}\)/);

  // Immersive full-screen reader: auto-hiding glass header, floating page pill, no bulky bottom bar
  assert.doesNotMatch(tbJs, /tb-reader-foot/);
  assert.doesNotMatch(tbCss, /\.tb-reader-foot/);
  assert.match(tbJs, /chrome-hidden/);
  assert.match(tbJs, /tb-page-pill/);
  assert.match(tbCss, /\.tb-page-pill/);

  // In-PDF Word Search (Cari Kata) with text indexing & yellow/orange highlight overlay
  assert.match(tbJs, /data-tbr-search-toggle/);
  assert.match(tbJs, /data-tbr-search-in/);
  assert.match(tbJs, /getTextContent/);
  assert.match(tbJs, /tb-hl-layer/);
  assert.match(tbCss, /\.tb-search-bar/);
  assert.match(tbCss, /\.tb-hl\.is-active/);
});

test('BLOK Ebook Catatan integration: blockCode normalization, catatan_blok category, migration 056, and frontend wiring', () => {
  assert.equal(TEXTBOOK_BLOCK_CODES.length, 20);
  assert.equal(normalizeBlockCode('kardiologi'), 'KARDIOLOGI');
  assert.equal(normalizeBlockCode('  panca   indra '), 'PANCA INDRA');
  assert.equal(normalizeBlockCode('bm1'), 'BM1');
  assert.equal(normalizeBlockCode('unknown_block'), '');
  assert.equal(normalizeBlockCode(''), '');

  const ok = sanitizeTextbook({
    title: 'Ebook Catatan Blok Kardiologi',
    category: 'catatan_blok',
    blockCode: 'kardiologi',
    priceIdr: 25000
  });
  assert.equal(ok.error, undefined);
  assert.equal(ok.data.category, 'catatan_blok');
  assert.equal(ok.data.blockCode, 'KARDIOLOGI');

  const mig56 = fs.readFileSync(path.join(ROOT, 'db/migrations/056_textbooks_block_code.sql'), 'utf8');
  assert.match(mig56, /ADD COLUMN IF NOT EXISTS block_code/);

  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
  assert.match(tbJs, /BLOCK_PAGE_MAP/);
  assert.match(tbJs, /renderBlockEbookBanner/);
  assert.match(tbJs, /EBOOK CATATAN BLOK/);
  assert.match(tbJs, /data-open-block-ebook/);
  assert.match(tbJs, /openForBlock/);
  assert.match(tbJs, /name="blockCode"/);
  assert.match(tbCss, /\.block-ebook-banner/);
  assert.match(tbCss, /\.tb-block-filter-bar/);
});

test('Separate Preview PDF: unpaid user can stream preview via 206 Range while full PDF stays 403 paywalled', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-tb-prev-'));
  const prevDir = path.join(tmpDir, 'previews');
  fs.mkdirSync(prevDir, { recursive: true });
  const fullPdf = Buffer.from('%PDF-1.7\n%FULL PAID TEXTBOOK SECRET CONTENT 0123456789ABCDEF\n%%EOF\n');
  const prevPdf = Buffer.from('%PDF-1.7\n%SAMPLE 3-PAGE PREVIEW CONTENT 0123456789\n%%EOF\n');
  fs.writeFileSync(path.join(tmpDir, 'tb_prev_full.pdf'), fullPdf);
  fs.writeFileSync(path.join(prevDir, 'prev_tb_prev_sample.pdf'), prevPdf);

  const bookRow = {
    id: 'tb_prev',
    title: 'Catatan Blok Kardiologi',
    price_idr: 25000,
    active: true,
    pdf_storage_key: 'tb_prev_full.pdf',
    preview_storage_key: 'prev_tb_prev_sample.pdf'
  };

  try {
    const mod = createTextbooks({
      getPool: () => ({
        async query(sql) {
          if (sql.includes('CREATE TABLE') || sql.includes('ALTER TABLE')) return { rows: [] };
          if (sql.includes('FROM textbooks WHERE id')) return { rows: [bookRow] };
          if (sql.includes('FROM textbook_entitlements')) return { rows: [] };
          return { rows: [] };
        }
      }),
      body: async () => ({}),
      json: (res, code, data) => { res.statusCode = code; res.jsonBody = data; },
      fail: (res, code, msg) => { res.statusCode = code; res.jsonBody = { error: msg }; },
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir }
    });

    // Unpaid user gets 403 on full PDF
    const resFull = {};
    await mod.serveFile({ method: 'GET', headers: {} }, resFull, { id: 'u-unpaid', role: 'student' }, 'tb_prev');
    assert.equal(resFull.statusCode, 403);

    // Same unpaid user CAN stream separate 3-page preview PDF via 206 Range
    const chunks = [];
    const resPrev = new Writable({ write(c, _enc, cb) { chunks.push(c); cb(); } });
    resPrev.writeHead = (code, hdrs) => { resPrev.statusCode = code; resPrev.headers = hdrs; };
    await new Promise(resolve => {
      resPrev.on('finish', resolve);
      mod.servePreview({ method: 'GET', headers: { range: 'bytes=0-19' } }, resPrev, { id: 'u-unpaid', role: 'student' }, 'tb_prev');
    });
    assert.equal(resPrev.statusCode, 206);
    assert.equal(resPrev.headers['Content-Type'], 'application/pdf');
    assert.equal(resPrev.headers['Content-Range'], `bytes 0-19/${prevPdf.length}`);
    assert.deepEqual(Buffer.concat(chunks), prevPdf.subarray(0, 20));

    // Migration 057, route, and UI wiring exist
    const mig57 = fs.readFileSync(path.join(ROOT, 'db/migrations/057_textbooks_preview_pdf.sql'), 'utf8');
    const appMjs = fs.readFileSync(path.join(ROOT, 'lib/app.mjs'), 'utf8');
    const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
    assert.match(mig57, /preview_storage_key/);
    assert.match(appMjs, /servePreview/);
    assert.match(tbJs, /data-tb-preview/);
    assert.match(tbJs, /data-tba-up-preview/);
    assert.match(tbJs, /tb-preview-end-cta/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Fast PDF loading: linearization helper, burst Range caching/headers, priority queue, and SW Range bypass', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-tb-fast-'));
  try {
    const plainPdfPath = path.join(tmpDir, 'plain.pdf');
    const linPdfPath = path.join(tmpDir, 'linearized.pdf');
    const plainBytes = Buffer.from('%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n% padding bytes 0123456789ABCDEF0123456789ABCDEF\n%%EOF\n');
    const linBytes = Buffer.from('%PDF-1.7\n1 0 obj << /Linearized 1 /L 120 /O 3 >> endobj\n% padding bytes 0123456789ABCDEF0123456789ABCDEF\n%%EOF\n');
    fs.writeFileSync(plainPdfPath, plainBytes);
    fs.writeFileSync(linPdfPath, linBytes);

    assert.equal(await isPdfLinearized(plainPdfPath), false);
    assert.equal(await isPdfLinearized(linPdfPath), true);

    // Already linearized -> skips qpdf
    const already = await tryLinearizePdf(linPdfPath, {
      execFileImpl: async () => { throw new Error('should not execute qpdf'); }
    });
    assert.equal(already.alreadyLinearized, true);
    assert.equal(already.linearized, false);

    // Missing qpdf -> graceful no-op, original intact
    const noQpdf = await tryLinearizePdf(plainPdfPath, {
      execFileImpl: async () => { throw Object.assign(new Error('not found'), { code: 'ENOENT' }); }
    });
    assert.equal(noQpdf.linearized, false);
    assert.equal(noQpdf.skipped, 'no_qpdf');
    assert.deepEqual(fs.readFileSync(plainPdfPath), plainBytes);

    // Working qpdf -> atomically linearizes file
    const okLin = await tryLinearizePdf(plainPdfPath, {
      execFileImpl: async (_cmd, args) => {
        const outPath = args[2];
        fs.writeFileSync(outPath, linBytes);
      }
    });
    assert.equal(okLin.linearized, true);
    assert.equal(await isPdfLinearized(plainPdfPath), true);

    // Burst Range caching avoids repeated DB queries & emits fast streaming headers
    let bookQueries = 0;
    let entQueries = 0;
    const bookRow = {
      id: 'tb_fast',
      title: 'Catatan Cepat',
      price_idr: 25000,
      active: true,
      pdf_storage_key: 'linearized.pdf'
    };
    const mod = createTextbooks({
      getPool: () => ({
        async query(sql) {
          if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
          if (/FROM textbooks WHERE id/i.test(sql)) { bookQueries++; return { rows: [bookRow] }; }
          if (/FROM textbook_entitlements/i.test(sql)) { entQueries++; return { rows: [{ id: 'e1', scope: 'all', expires_at: null, revoked_at: null }] }; }
          return { rows: [] };
        }
      }),
      body: async () => ({}),
      json: (res, c, d) => { res.statusCode = c; res.jsonBody = d; },
      fail: (res, c, m) => { res.statusCode = c; res.jsonBody = { error: m }; },
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir }
    });

    async function fetchRange(range) {
      const bufs = [];
      const res = new Writable({ write(c, _e, cb) { bufs.push(c); cb(); } });
      res.writeHead = (code, hdrs) => { res.statusCode = code; res.headers = hdrs; };
      await new Promise(resolve => {
        res.on('finish', resolve);
        mod.serveFile({ method: 'GET', headers: { range } }, res, { id: 'u-fast', role: 'student' }, 'tb_fast');
      });
      return { res, body: Buffer.concat(bufs) };
    }

    const r1 = await fetchRange('bytes=0-15');
    const r2 = await fetchRange('bytes=16-31');
    const r3 = await fetchRange('bytes=32-47');
    assert.equal(r1.res.statusCode, 206);
    assert.equal(r2.res.statusCode, 206);
    assert.equal(r3.res.statusCode, 206);
    assert.equal(r1.res.headers['X-Accel-Buffering'], 'no');
    assert.match(r1.res.headers['Cache-Control'], /private/);
    assert.match(r1.res.headers['Cache-Control'], /no-transform/);
    assert.ok(r1.res.headers['ETag']);
    assert.equal(bookQueries, 1);
    assert.equal(entQueries, 1);

    // Frontend reader, pdf.min.mjs SMask fast canvas, and SW bypass wiring
    const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
    const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const pdfMin = fs.readFileSync(path.join(ROOT, 'vendor/pdfjs/pdf.min.mjs'), 'utf8');
    assert.match(tbJs, /disableStream:\s*true/);
    assert.match(tbJs, /rangeChunkSize/);
    assert.match(tbJs, /pickNextQueuedPage/);
    assert.match(tbJs, /cancelOffscreenRender/);
    assert.match(tbJs, /prefetchPage/);
    assert.match(swJs, /req\.headers\.has\('range'\)/);
    assert.match(pdfMin, /_clinedMaskFb/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Interactive Daftar Isi (TOC): on-page PDF links, smart text TOC parser, heading matcher, and TOC drawer wiring', async () => {
  const vm = await import('node:vm');
  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');

  // Verify DOM & CSS wiring for on-page links, TOC drawer, and jump-back chip
  assert.match(tbJs, /getAnnotations/);
  assert.match(tbJs, /getOutline/);
  assert.match(tbJs, /getPageLabels/);
  assert.match(tbJs, /data-tbr-toc-toggle/);
  assert.match(tbJs, /data-tbr-toc-drawer/);
  assert.match(tbJs, /data-tbr-jump-back/);
  assert.match(tbJs, /tb-link-layer/);
  assert.match(tbJs, /tb-toc-hotspot/);
  assert.match(tbJs, /function jumpToDestination\(/);
  assert.match(tbJs, /computeImmediateTocPage/);
  assert.match(tbJs, /preCalibrateTocOffset/);
  assert.match(tbJs, /verifyAfterInstantJump/);
  assert.match(tbCss, /\.tb-link-layer/);
  assert.match(tbCss, /\.tb-pdf-link\.tb-toc-hotspot/);
  assert.doesNotMatch(tbCss, /border-bottom:\s*1px dashed/);
  assert.match(tbCss, /\.tb-toc-drawer/);
  assert.match(tbCss, /\.tb-jump-back/);

  // Execute js/textbooks.js in a minimal sandbox to test the exact production TOC helpers
  const sandbox = {
    window: {
      addEventListener() {},
      location: { origin: 'https://www.clined.web.id', search: '', pathname: '/app.html', hash: '' },
      history: { replaceState() {} },
      matchMedia: () => ({ matches: true })
    },
    document: {
      readyState: 'loading',
      addEventListener() {},
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => []
    },
    navigator: { userAgent: 'NodeTest', platform: 'Linux', maxTouchPoints: 0 },
    console,
    setTimeout: () => 0,
    clearTimeout() {},
    URLSearchParams
  };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(tbJs, sandbox);
  const H = sandbox.window.CLINED_TEXTBOOKS?._tocHelpers;
  assert.ok(H, 'CLINED_TEXTBOOKS._tocHelpers must be exposed');

  // 1. normalizePdfRectToPct converts PDF bottom-left coords to top-left %
  const vp1 = {
    width: 600,
    height: 800,
    convertToViewportRectangle: ([x1, y1, x2, y2]) => [x1, 800 - y2, x2, 800 - y1]
  };
  const rc = H.normalizePdfRectToPct([60, 680, 540, 720], vp1);
  assert.equal(Math.round(rc.leftPct), 10);
  assert.equal(Math.round(rc.topPct), 10);
  assert.equal(Math.round(rc.widthPct), 80);
  assert.equal(Math.round(rc.heightPct), 5);

  // 2. isTocHeadingText detects Indonesian, English, and Canva spaced headings
  assert.equal(H.isTocHeadingText('DAFTAR ISI'), true);
  assert.equal(H.isTocHeadingText('D A F T A R   I S I'), true);
  assert.equal(H.isTocHeadingText('Table of Contents'), true);
  assert.equal(H.isTocHeadingText('Daftar Materi Blok Kardiologi'), true);
  assert.equal(H.isTocHeadingText('Bab 1 Anatomi Jantung'), false);

  // 3. groupTextItemsToLines + parseTocLinesFromPage handles dotted leaders, sub-indentation, wrapped titles & does NOT merge section headers
  const makeItem = (str, x, yTop, w, fontH = 12) => ({
    str,
    width: w,
    height: fontH,
    transform: [fontH, 0, 0, fontH, x, 800 - yTop]
  });
  const tocItems = [
    makeItem('DAFTAR ISI', 220, 70, 140, 18),
    makeItem('BAGIAN I: KARDIOLOGI', 60, 108, 190, 13),
    makeItem('Bab 1 Anatomi Sistem Kardiovaskular ................', 60, 130, 390, 12),
    makeItem('4', 510, 130, 14, 12),
    makeItem('1.1 Katup & Ruang Jantung ....................', 96, 155, 340, 11),
    makeItem('7', 510, 155, 14, 11),
    makeItem('Bab 2 Tatalaksana Kegawatdaruratan', 60, 185, 290, 12),
    makeItem('Kardiovaskular di IGD ........................', 60, 200, 360, 12),
    makeItem('18', 506, 200, 18, 12),
    makeItem('Bab 3 Hipertensi Krisis', 60, 232, 180, 12),
    makeItem('31', 506, 232, 18, 12)
  ];
  const grouped = H.groupTextItemsToLines(tocItems, { width: 600, height: 800 }, null);
  const parsed = H.parseTocLinesFromPage(grouped.lines, 600, 800, 60, { hasHeading: true });
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].title, 'Bab 1 Anatomi Sistem Kardiovaskular');
  assert.equal(parsed[0].printedPage, 4);
  assert.equal(parsed[0].level, 0);
  assert.equal(parsed[1].title, '1.1 Katup & Ruang Jantung');
  assert.equal(parsed[1].printedPage, 7);
  assert.equal(parsed[1].level, 1);
  assert.match(parsed[2].title, /Tatalaksana Kegawatdaruratan Kardiovaskular di IGD/);
  assert.equal(parsed[2].printedPage, 18);
  assert.equal(parsed[3].title, 'Bab 3 Hipertensi Krisis');
  assert.equal(parsed[3].printedPage, 31);
  // Zero vertical overlap guaranteed between consecutive hotspots
  for (let i = 1; i < parsed.length; i++) {
    assert.ok(parsed[i - 1].topPct + parsed[i - 1].heightPct <= parsed[i].topPct + 1e-6);
  }

  // 4. Two-column TOC splitting
  const twoColItems = [
    makeItem('DAFTAR ISI', 220, 60, 140, 18),
    makeItem('1. Anatomi Jantung ...', 40, 130, 170, 11),
    makeItem('4', 240, 130, 12, 11),
    makeItem('4. Hipertensi ........', 320, 130, 170, 11),
    makeItem('24', 520, 130, 16, 11)
  ];
  const twoColGrp = H.groupTextItemsToLines(twoColItems, { width: 600, height: 800 }, null);
  const twoColParsed = H.parseTocLinesFromPage(twoColGrp.lines, 600, 800, 60, { hasHeading: true });
  assert.equal(twoColParsed.length, 2);
  assert.equal(twoColParsed[0].printedPage, 4);
  assert.equal(twoColParsed[1].printedPage, 24);
  assert.ok(twoColParsed[0].leftPct < twoColParsed[1].leftPct);

  // 5. Canva Daftar Isi WITHOUT page numbers falls back to searchOnly entries
  const noNumItems = [
    makeItem('DAFTAR ISI', 220, 60, 140, 18),
    makeItem('1. Anatomi Sistem Respirasi', 70, 130, 220, 12),
    makeItem('2. Fisiologi Ventilasi Paru', 70, 160, 220, 12),
    makeItem('3. Penyakit Paru Obstruktif Kronis', 70, 190, 260, 12)
  ];
  const noNumGrp = H.groupTextItemsToLines(noNumItems, { width: 600, height: 800 }, null);
  const noNumParsed = H.parseTocLinesFromPage(noNumGrp.lines, 600, 800, 50, { hasHeading: true });
  assert.equal(noNumParsed.length, 3);
  assert.equal(noNumParsed[0].searchOnly, true);
  assert.equal(noNumParsed[0].printedPage, null);

  // 6. Normal body page with "Bab 1" & clinical text MUST NOT falsely trigger TOC hotspots
  const normalItems = [
    makeItem('Bab 1', 60, 80, 50, 16),
    makeItem('Tekanan darah normal dewasa adalah 120/80 mmHg pada edisi 2026', 60, 140, 400, 11),
    makeItem('Pertemuan 2 membahas pemeriksaan fisik toraks dan auskultasi', 60, 170, 390, 11)
  ];
  const normalGrp = H.groupTextItemsToLines(normalItems, { width: 600, height: 800 }, null);
  const normalParsed = H.parseTocLinesFromPage(normalGrp.lines, 600, 800, 80, { hasHeading: false });
  assert.equal(normalParsed.length, 0);

  // 7. Printed page-number extraction, mid-page heading locator, heading scorer & page label map
  assert.equal(H.extractPrintedPageNumber({ ph: 800, items: [{ str: '- 19 -', tx: 290, ty: 760, fontH: 10 }] }, 200), 19);
  assert.equal(H.extractPrintedPageNumber({ ph: 800, items: [{ str: 'Hal. 42 / 120', tx: 480, ty: 765, fontH: 10 }] }, 200), 42);
  assert.equal(H.extractPrintedPageNumber({ ph: 800, items: [{ str: 'Blok Kardiologi | 14', tx: 420, ty: 45, fontH: 10 }] }, 200), 14);
  assert.equal(H.extractPrintedPageNumber({ ph: 800, items: [{ str: '2026', tx: 290, ty: 765, fontH: 10 }] }, 200), null);

  const midPageEntry = {
    ph: 800,
    lower: 'ringkasan sebelumnya ... bab 3 hipertensi krisis tatalaksana emergensi',
    items: [
      { str: 'Ringkasan sebelumnya', tx: 60, ty: 120, fontH: 11 },
      { str: 'Bab 3 Hipertensi Krisis', tx: 60, ty: 420, fontH: 15 },
      { str: 'Tatalaksana emergensi', tx: 60, ty: 450, fontH: 11 }
    ]
  };
  const topPct = H.findHeadingTopPctOnPage(midPageEntry, 'Bab 3 Hipertensi Krisis');
  assert.ok(topPct > 40 && topPct < 55, `Expected mid-page topPct near ~48%, got ${topPct}`);

  const pageMatch = {
    lower: 'bab 2 gagal jantung kongestif definisi dan patofisiologi gagal jantung...',
    ph: 800,
    items: [{ str: '15', tx: 290, ty: 760, fontH: 10 }]
  };
  const pageMiss = {
    lower: 'daftar pustaka dan indeks lampiran klinis...',
    ph: 800,
    items: [{ str: '99', tx: 290, ty: 760, fontH: 10 }]
  };
  assert.ok(H.scoreTextMatchForHeading(pageMatch, 'Bab 2 Gagal Jantung Kongestif', 15) > 70);
  assert.equal(H.scoreTextMatchForHeading(pageMiss, 'Bab 2 Gagal Jantung Kongestif', 15), 0);

  const lblMap = H.buildPageLabelMap(['Cover', 'i', 'ii', '1', '2', '3']);
  assert.deepEqual(Array.from(lblMap.get('1')), [4]);
  assert.deepEqual(Array.from(lblMap.get('ii')), [3]);

  // 8. 3-column CLINED Indeks Cepat layout ("Indeks Lengkap 175 Halaman Materi + Bonus")
  assert.equal(H.isTocHeadingText('Indeks Lengkap 175 Halaman Materi + Bonus'), true);
  assert.equal(H.isTocHeadingText('CLINED INDEKS CEPAT'), true);
  const make3Col = (str, x, yTop, w, fontH = 7) => ({
    str,
    width: w,
    height: fontH,
    transform: [fontH, 0, 0, fontH, x, 850 - yTop]
  });
  const threeColItems = [
    make3Col('CLINED INDEKS CEPAT', 40, 45, 90, 9),
    make3Col('Indeks Lengkap 175 Halaman Materi + Bonus', 175, 50, 260, 15),
    // Column 1 (x: 34..204)
    make3Col('01. IPD', 34, 120, 40, 8),
    make3Col('Evaluasi & Skor Perdarahan GI Akut', 34, 134, 140, 6.8), make3Col('8', 198, 134, 6, 6.8),
    make3Col('PSCA Non-Variseal (Ulkus Peptikum)', 34, 146, 145, 6.8), make3Col('9', 198, 146, 6, 6.8),
    make3Col('PSCA Variseal (Varises Gastroesofageal)', 34, 158, 150, 6.8), make3Col('10', 194, 158, 10, 6.8),
    make3Col('Pankreatitis Akut', 34, 170, 80, 6.8), make3Col('13', 194, 170, 10, 6.8),
    make3Col('Acute Kidney Injury (AKI)', 34, 182, 100, 6.8), make3Col('16', 194, 182, 10, 6.8),
    // Column 2 (x: 216..386)
    make3Col('04. ANESTESI', 216, 120, 62, 8),
    make3Col('Manajemen Airway Dasar & Terapi Oksigen', 216, 134, 152, 6.8), make3Col('87', 376, 134, 10, 6.8),
    make3Col('Intubasi Endotrakeal & Protokol RSI (7P)', 216, 146, 152, 6.8), make3Col('88', 376, 146, 10, 6.8),
    make3Col('Perawakan Pendek (Short Stature): Baca K...', 216, 158, 157, 6.8), make3Col('89', 376, 158, 10, 6.8),
    make3Col('Gagal Napas Akut & Ventilasi Mekanik ARDS', 216, 170, 154, 6.8), make3Col('90', 376, 170, 10, 6.8),
    make3Col('Manajemen COVID-19 Kritis ICU & Post-COVID', 216, 182, 154, 6.8), make3Col('94', 376, 182, 10, 6.8),
    // Column 3 (x: 398..568)
    make3Col('10. NEUROLOGI', 398, 120, 68, 8),
    make3Col('Ensefalopati Hepatikum', 398, 134, 110, 6.8), make3Col('145', 553, 134, 15, 6.8),
    make3Col('Ensefalopati Uremikum', 398, 146, 105, 6.8), make3Col('146', 553, 146, 15, 6.8),
    make3Col('Ensefalopati Wernicke - Korsakoff', 398, 158, 135, 6.8), make3Col('147', 553, 158, 15, 6.8),
    make3Col('Guillain-Barre Syndrome (GBS), Polineuropati...', 398, 170, 152, 6.8), make3Col('169', 553, 170, 15, 6.8),
    make3Col('Master Antimikroba: Target Kerja & Kehamilan', 398, 182, 152, 6.8), make3Col('190', 553, 182, 15, 6.8)
  ];
  const threeRes = H.parseTocFromTextItems(threeColItems, { width: 600, height: 850 }, null, 200);
  assert.equal(threeRes.entries.length, 15, `Expected all 15 entries across 3 columns, got ${threeRes.entries.length}`);
  assert.deepEqual(
    Array.from(threeRes.entries.map(e => e.printedPage)),
    [8, 9, 10, 13, 16, 87, 88, 89, 90, 94, 145, 146, 147, 169, 190]
  );
  assert.equal(threeRes.entries[0].sectionTitle, '01. IPD');
  assert.equal(threeRes.entries[5].sectionTitle, '04. ANESTESI');
  assert.equal(threeRes.entries[10].sectionTitle, '10. NEUROLOGI');
  // Verify clean non-overlapping column bounding boxes
  assert.ok(threeRes.entries[0].leftPct + threeRes.entries[0].widthPct < threeRes.entries[5].leftPct);
  assert.ok(threeRes.entries[5].leftPct + threeRes.entries[5].widthPct < threeRes.entries[10].leftPct);
});

test('Textbook Home & Modal UI aligns with CLINED Unified Design System (tokens, tactile depth, spotlight card, zero !important)', () => {
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');

  // Must keep 0 !important and zero hardcoded off-theme dark overrides
  const tbCssRules = tbCss.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(tbCssRules, /!important/i);
  assert.doesNotMatch(tbCssRules, /#141c22|#1c1c1e|#1a242c/i);

  // Must use CLINED design-system tokens for modal shell, buttons, chips, and spotlight layout
  assert.match(tbCss, /\.tb-modal-card\s*\{[^}]*var\(--bg/);
  assert.match(tbCss, /\.tb-act\.tb-main\s*\{[^}]*var\(--brand/);
  assert.match(tbCss, /\.tb-act\.tb-buy\s*\{[^}]*var\(--sky/);
  assert.match(tbCss, /\.tb-cat-chip\.active\s*\{[^}]*var\(--sky/);
  assert.match(tbCss, /\.tb-books-grid\.is-single/);
  assert.match(tbJs, /tb-modal-head-lead/);
  assert.match(tbJs, /is-single/);
  assert.match(tbJs, /tb-book-tags/);
});

test('Textbook Admin Tools: summary metrics, delete/purge orders + proof cleanup, grant extend/lifetime, and UI/CSS wiring', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-tb-adm-'));
  const proofsDir = path.join(tmpDir, 'proofs');
  fs.mkdirSync(proofsDir, { recursive: true });
  const proof1 = path.join(proofsDir, 'proof_ord1.jpg');
  const proof2 = path.join(proofsDir, 'proof_ord2.jpg');
  fs.writeFileSync(proof1, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
  fs.writeFileSync(proof2, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));

  let orders = [
    { order_id: 'CLTB-PAID-1', user_id: 'u-1', status: 'paid', gross_amount: 49000, proof_storage_key: null, item_title: 'Ebook Kardio', provider: 'qris_manual', created_at: '2026-12-10T00:00:00Z' },
    { order_id: 'CLTB-CANC-1', user_id: 'u-2', status: 'cancelled', gross_amount: 49000, proof_storage_key: 'proof_ord1.jpg', item_title: 'Ebook Kardio', provider: 'qris_manual', created_at: '2026-12-11T00:00:00Z' },
    { order_id: 'CLTB-FAIL-1', user_id: 'u-3', status: 'failed', gross_amount: 39000, proof_storage_key: 'proof_ord2.jpg', item_title: 'Paket 1 Bulan', provider: 'mayar', created_at: '2026-12-12T00:00:00Z' }
  ];
  const grants = [
    { id: 'tbe_ext_1', user_id: 'u-1', scope: 'all', textbook_id: null, expires_at: '2026-12-01T00:00:00Z', revoked_at: '2026-12-05T00:00:00Z' }
  ];

  let nextBody = {};
  const fakePool = {
    async query(sql, params = []) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
      if (/FROM textbooks ORDER BY/i.test(sql)) return { rows: [] };
      if (/FROM textbook_plans ORDER BY/i.test(sql)) return { rows: [] };
      if (/FROM textbook_orders o/i.test(sql)) return { rows: orders };
      if (/FROM textbook_entitlements e/i.test(sql)) return { rows: [] };
      if (/AS total_revenue_idr/i.test(sql)) {
        return {
          rows: [{
            total_revenue_idr: '147000',
            paid_orders_count: 3,
            pending_orders_count: 2,
            pending_proof_count: 1,
            inactive_orders_count: 2,
            purgeable_orders_count: 2,
            unique_buyers_count: 2
          }]
        };
      }
      if (/AS active_grants_count/i.test(sql)) return { rows: [{ active_grants_count: 4 }] };
      if (/DELETE FROM textbook_orders\s+WHERE order_id = \$1/i.test(sql)) {
        const idx = orders.findIndex(o => o.order_id === params[0]);
        if (idx === -1) return { rows: [] };
        const [removed] = orders.splice(idx, 1);
        return { rows: [{ order_id: removed.order_id, proof_storage_key: removed.proof_storage_key }] };
      }
      if (/DELETE FROM textbook_orders\s+WHERE status IN/i.test(sql)) {
        const gone = orders.filter(o => ['cancelled', 'expired', 'failed'].includes(o.status));
        orders = orders.filter(o => !['cancelled', 'expired', 'failed'].includes(o.status));
        return { rows: gone.map(o => ({ order_id: o.order_id, proof_storage_key: o.proof_storage_key })) };
      }
      if (/SELECT id, user_id, expires_at FROM textbook_entitlements WHERE id = \$1/i.test(sql)) {
        const g = grants.find(x => x.id === params[0]);
        return { rows: g ? [g] : [] };
      }
      if (/UPDATE textbook_entitlements\s+SET expires_at = \$2/i.test(sql)) {
        const g = grants.find(x => x.id === params[0]);
        if (g) { g.expires_at = params[1]; g.revoked_at = null; }
        return { rows: [] };
      }
      return { rows: [] };
    }
  };

  const json = (res, code, data) => { res.statusCode = code; res.jsonBody = data; };
  const fail = (res, code, msg) => json(res, code, { error: msg });
  const adminUser = { id: 'adm-1', role: 'admin' };

  try {
    const mod = createTextbooks({
      getPool: () => fakePool,
      body: async () => nextBody,
      json,
      fail,
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir }
    });

    // 1. GET /api/admin/textbooks returns full summary block
    const resList = {};
    await mod.admin({ method: 'GET', headers: {} }, resList, adminUser, '', new URL('http://localhost/api/admin/textbooks'));
    assert.equal(resList.statusCode, 200);
    assert.deepEqual(resList.jsonBody.summary, {
      totalRevenueIdr: 147000,
      paidOrdersCount: 3,
      pendingOrdersCount: 2,
      pendingProofCount: 1,
      inactiveOrdersCount: 2,
      purgeableOrdersCount: 2,
      uniqueBuyersCount: 2,
      activeGrantsCount: 4
    });

    // 2. DELETE single order removes row and proof file on disk
    const resDel = {};
    await mod.admin({ method: 'DELETE', headers: {} }, resDel, adminUser, '/orders/CLTB-CANC-1');
    assert.equal(resDel.statusCode, 200);
    assert.equal(resDel.jsonBody.deleted, 'CLTB-CANC-1');
    assert.equal(fs.existsSync(proof1), false);

    // Deleting unknown order -> 404
    const resDel404 = {};
    await mod.admin({ method: 'DELETE', headers: {} }, resDel404, adminUser, '/orders/CLTB-NOPE');
    assert.equal(resDel404.statusCode, 404);

    // 3. POST purge-inactive removes remaining failed order + its proof, keeps paid order intact
    const resPurge = {};
    await mod.admin({ method: 'POST', headers: {} }, resPurge, adminUser, '/orders/purge-inactive');
    assert.equal(resPurge.statusCode, 200);
    assert.equal(resPurge.jsonBody.deletedCount, 1);
    assert.equal(fs.existsSync(proof2), false);
    assert.deepEqual(orders.map(o => o.order_id), ['CLTB-PAID-1']);

    // 4. POST grants/:id/extend (+30 days) reactivates revoked/expired grant from now()
    const beforeMs = Date.now();
    nextBody = { addDays: 30, lifetime: false };
    const resExt = {};
    await mod.admin({ method: 'POST', headers: {} }, resExt, adminUser, '/grants/tbe_ext_1/extend');
    assert.equal(resExt.statusCode, 200);
    assert.equal(grants[0].revoked_at, null);
    const expMs = Date.parse(resExt.jsonBody.expiresAt);
    assert.ok(expMs >= beforeMs + 29 * 86_400_000, 'Extended expiry should be ~30 days from now');

    // 5. POST grants/:id/extend (lifetime) sets expires_at to null
    nextBody = { addDays: 0, lifetime: true };
    const resLife = {};
    await mod.admin({ method: 'POST', headers: {} }, resLife, adminUser, '/grants/tbe_ext_1/extend');
    assert.equal(resLife.statusCode, 200);
    assert.equal(resLife.jsonBody.expiresAt, null);
    assert.equal(grants[0].expires_at, null);

    // 6. Frontend & CSS wiring assertions
    const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
    const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
    assert.match(tbJs, /data-tba-pending-badge/);
    assert.match(tbJs, /tb-admin-stats/);
    assert.match(tbJs, /data-tba-export-csv/);
    assert.match(tbJs, /exportOrdersCsv/);
    assert.match(tbJs, /data-tba-purge-inactive/);
    assert.match(tbJs, /data-tba-del-order/);
    assert.match(tbJs, /data-tba-order-filter/);
    assert.match(tbJs, /data-tba-order-search/);
    assert.match(tbJs, /data-tba-grant-filter/);
    assert.match(tbJs, /data-tba-grant-search/);
    assert.match(tbJs, /data-tba-extend-toggle/);
    assert.match(tbJs, /data-tba-extend-apply/);
    assert.match(tbCss, /\.tb-tab-badge/);
    assert.match(tbCss, /\.tb-admin-stats/);
    assert.match(tbCss, /\.tb-stat-card/);
    assert.match(tbCss, /\.tb-extend-bar/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('QRIS Manual Checkout requires payment proof before creating order (no ghost pending orders)', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-tb-qris-req-'));
  const insertedOrders = [];
  const sampleBook = { id: 'tb_kardio', title: 'Ebook Kardiologi', price_idr: 35000, active: true };

  const fakePool = {
    async query(sql, params = []) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
      if (/FROM textbook_entitlements/i.test(sql)) return { rows: [] };
      if (/FROM textbooks WHERE id = \$1/i.test(sql)) return { rows: params[0] === 'tb_kardio' ? [sampleBook] : [] };
      if (/INSERT INTO textbook_orders/i.test(sql)) {
        const row = {
          order_id: params[0],
          user_id: params[1],
          provider: 'qris_manual',
          item_type: params[2],
          plan_id: params[3],
          textbook_id: params[4],
          item_title: params[5],
          duration_days: params[6],
          gross_amount: params[7],
          status: 'pending',
          payment_type: 'qris_submitted',
          proof_storage_key: params[8],
          proof_mime: params[9],
          proof_note: params[10],
          proof_uploaded_at: new Date().toISOString(),
          created_at: new Date().toISOString()
        };
        insertedOrders.push(row);
        return { rows: [row] };
      }
      return { rows: [] };
    }
  };

  const json = (res, code, data) => { res.statusCode = code; res.jsonBody = data; };
  const fail = (res, code, msg) => json(res, code, { error: msg });
  const buyer = { id: 'u-buyer-1', role: 'student', name: 'Budi', username: 'budi', email: 'budi@example.com' };

  try {
    const mod = createTextbooks({
      getPool: () => fakePool,
      body: async () => ({ itemType: 'book', textbookId: 'tb_kardio' }),
      json,
      fail,
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir }
    });

    // 1. POST /api/textbooks/checkout for qris_manual validates item & returns requiresProof WITHOUT creating any DB row
    const resChk = {};
    await mod.checkout({ method: 'POST', headers: {} }, resChk, buyer);
    assert.equal(resChk.statusCode, 200);
    assert.equal(resChk.jsonBody.requiresProof, true);
    assert.equal(resChk.jsonBody.provider, 'qris_manual');
    assert.equal(resChk.jsonBody.orderId, undefined);
    assert.equal(insertedOrders.length, 0);

    // 2. POST /api/textbooks/qris/submit with empty body -> 400 and 0 DB rows created
    const emptyReq = Readable.from([]);
    emptyReq.method = 'POST';
    emptyReq.headers = {};
    emptyReq.url = '/api/textbooks/qris/submit?itemType=book&textbookId=tb_kardio';
    const resEmpty = {};
    await mod.submitQrisOrder(emptyReq, resEmpty, buyer, new URL('http://localhost' + emptyReq.url));
    assert.equal(resEmpty.statusCode, 400);
    assert.equal(insertedOrders.length, 0);

    // 3. POST /api/textbooks/qris/submit with non-image body -> 400 and 0 DB rows created
    const badReq = Readable.from([Buffer.from('not an image file')]);
    badReq.method = 'POST';
    badReq.headers = {};
    badReq.url = '/api/textbooks/qris/submit?itemType=book&textbookId=tb_kardio';
    const resBad = {};
    await mod.submitQrisOrder(badReq, resBad, buyer, new URL('http://localhost' + badReq.url));
    assert.equal(resBad.statusCode, 400);
    assert.equal(insertedOrders.length, 0);

    // 4. POST /api/textbooks/qris/submit with valid JPEG image -> 201, writes proof file & inserts order with proof attached
    const jpgBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
    const okReq = Readable.from([jpgBytes]);
    okReq.method = 'POST';
    okReq.headers = {};
    okReq.url = '/api/textbooks/qris/submit?itemType=book&textbookId=tb_kardio&note=BCA%20Budi';
    const resOk = {};
    await mod.submitQrisOrder(okReq, resOk, buyer, new URL('http://localhost' + okReq.url));
    assert.equal(resOk.statusCode, 201);
    assert.equal(insertedOrders.length, 1);
    assert.equal(resOk.jsonBody.order.hasProof, true);
    assert.equal(resOk.jsonBody.order.proofNote, 'BCA Budi');
    assert.equal(fs.existsSync(path.join(tmpDir, 'proofs', insertedOrders[0].proof_storage_key)), true);

    // 5. Frontend & route wiring: submit button starts disabled, routes to /api/textbooks/qris/submit, preview & required badge exist
    const appMjs = fs.readFileSync(path.join(ROOT, 'lib/app.mjs'), 'utf8');
    const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
    const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
    assert.match(appMjs, /\/api\/textbooks\/qris\/submit/);
    assert.match(tbJs, /\/api\/textbooks\/qris\/submit/);
    assert.match(tbJs, /data-tbq-submit\s+disabled/);
    assert.match(tbJs, /data-tbq-preview/);
    assert.match(tbCss, /\.tb-req-badge/);
    assert.match(tbCss, /\.tb-proof-preview/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('PDF Reader page bookmarks and cross-device CRDT sync (clined_tb_reader_v1)', () => {
  assert.equal(isValidSyncKey('clined_tb_reader_v1'), true);

  const serverState = {
    pages: {
      tb_1: { page: 42, updatedAt: 1000 },
      tb_2: { page: 88, updatedAt: 5000 }
    },
    bookmarks: {
      tb_1: {
        '10': { label: 'Bab 1', at: 1000, deleted: false },
        '25': { label: 'Bab 2', at: 2000, deleted: false }
      }
    }
  };
  const localState = {
    pages: {
      tb_1: { page: 65, updatedAt: 3000 },
      tb_2: { page: 12, updatedAt: 2000 },
      tb_3: { page: 9, updatedAt: 4000 }
    },
    bookmarks: {
      tb_1: {
        '25': { at: 4500, deleted: true },
        '65': { label: 'KAD & SHH', at: 4600, deleted: false }
      }
    }
  };

  const merged = mergeJsonKey('clined_tb_reader_v1', JSON.stringify(localState), JSON.stringify(serverState));
  assert.ok(merged && merged.dirty === true);
  const out = JSON.parse(merged.value);

  assert.equal(out.pages.tb_1.page, 65);
  assert.equal(out.pages.tb_2.page, 88);
  assert.equal(out.pages.tb_3.page, 9);
  assert.equal(out.bookmarks.tb_1['10'].deleted, false);
  assert.equal(out.bookmarks.tb_1['10'].label, 'Bab 1');
  assert.equal(out.bookmarks.tb_1['25'].deleted, true);
  assert.equal(out.bookmarks.tb_1['65'].deleted, false);
  assert.equal(out.bookmarks.tb_1['65'].label, 'KAD & SHH');

  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
  const syncJs = fs.readFileSync(path.join(ROOT, 'js/online-sync.js'), 'utf8');
  assert.match(tbJs, /clined_tb_reader_v1/);
  assert.match(tbJs, /data-tbr-bm-toggle/);
  assert.match(tbJs, /data-tbr-toc-tab="bookmarks"/);
  assert.match(tbCss, /\.tb-r-bm-btn\.is-bookmarked/);
  assert.match(tbCss, /\.tb-bm-row/);
  assert.match(syncJs, /clined_tb_reader_v1/);
});

test('Paid Flashcard per Blok: Anki TSV parser/sanitizer, 148-card Mulsis seed, paywall + preview API, CRDT mastery sync, and UI wiring', async () => {
  // 1. HTML sanitizer blocks XSS vectors while preserving safe clinical formatting
  const dirty = '<div onclick="alert(1)" style="color:#0F766E;background:url(javascript:evil)"><script>alert(2)</script><strong>KAD</strong><a href="javascript:alert(3)">x</a></div>';
  const clean = sanitizeFlashcardHtml(dirty);
  assert.doesNotMatch(clean, /<script|onclick=|javascript:|url\(/i);
  assert.match(clean, /<strong>KAD<\/strong>/);

  // 2. Real 148-card Blok Multisistem Anki TSV parses cleanly across 13 departments
  const seedTsv = fs.readFileSync(path.join(ROOT, 'seed-data/flashcard-decks/blok-multisistem-148.tsv'), 'utf8');
  const parsed = parseFlashcardDeck(seedTsv);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.cardCount, 148);
  assert.equal(parsed.departments.length, 13);
  assert.equal(parsed.cards[0].deptLabel, 'IPD');
  assert.equal(parsed.cards[0].skdi, 'SKDI 3B');

  // 3. Paywall: unpaid user gets 403 on full deck, 200 with ONLY deck_preview_count cards on preview; paid user gets full deck
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-fc-test-'));
  try {
    const decksDir = path.join(tmpDir, 'decks');
    fs.mkdirSync(decksDir, { recursive: true });
    fs.writeFileSync(path.join(decksDir, 'deck_mulsis.json'), JSON.stringify({
      version: 1,
      cardCount: parsed.cardCount,
      departments: parsed.departments,
      cards: parsed.cards
    }), 'utf8');

    let entitlements = [];
    const deckRow = {
      id: 'tb_fc_mulsis_140',
      title: 'Flashcard Blok Multisistem',
      category: 'flashcard_blok',
      block_code: 'MULSIS',
      price_idr: 25000,
      active: true,
      deck_storage_key: 'deck_mulsis.json',
      deck_card_count: 148,
      deck_preview_count: 5
    };
    const mod = createTextbooks({
      getPool: () => ({
        async query(sql) {
          if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
          if (/FROM textbooks WHERE id/i.test(sql)) return { rows: [deckRow] };
          if (/FROM textbook_entitlements/i.test(sql)) return { rows: entitlements };
          return { rows: [] };
        }
      }),
      body: async () => ({}),
      json: (res, code, data) => { res.statusCode = code; res.jsonBody = data; },
      fail: (res, code, msg) => { res.statusCode = code; res.jsonBody = { error: msg }; },
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir }
    });

    // Unpaid -> 403 on full deck
    const res403 = {};
    await mod.serveDeck({ method: 'GET', headers: {} }, res403, { id: 'u-stu', role: 'student' }, 'tb_fc_mulsis_140');
    assert.equal(res403.statusCode, 403);
    assert.equal(res403.jsonBody.needsPayment, true);

    // Unpaid -> 200 on preview, strictly capped at 5 cards (never leaks 148)
    const resPrev = {};
    await mod.serveDeckPreview({ method: 'GET', headers: {} }, resPrev, { id: 'u-stu', role: 'student' }, 'tb_fc_mulsis_140');
    assert.equal(resPrev.statusCode, 200);
    assert.equal(resPrev.jsonBody.preview, true);
    assert.equal(resPrev.jsonBody.deck.cards.length, 5);
    assert.equal(resPrev.jsonBody.deck.totalCards, 148);

    // Paid -> 200 with all 148 cards
    entitlements = [{ id: 'e1', scope: 'book', textbook_id: 'tb_fc_mulsis_140', expires_at: null, revoked_at: null }];
    const resFull = {};
    await mod.serveDeck({ method: 'GET', headers: {} }, resFull, { id: 'u-stu', role: 'student' }, 'tb_fc_mulsis_140');
    assert.equal(resFull.statusCode, 200);
    assert.equal(resFull.jsonBody.preview, false);
    assert.equal(resFull.jsonBody.deck.cards.length, 148);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 4. CRDT cross-device mastery merge (clined_tb_fc_v1)
  assert.equal(isValidSyncKey('clined_tb_fc_v1'), true);
  const merged = mergeJsonKey(
    'clined_tb_fc_v1',
    JSON.stringify({ tb_fc_mulsis_140: { '1': { status: 'mastered', at: 5000 }, '2': { status: 'again', at: 1000 } } }),
    JSON.stringify({ tb_fc_mulsis_140: { '1': { status: 'hard', at: 2000 }, '2': { status: 'mastered', at: 4000 }, '3': { status: 'hard', at: 3000 } } })
  );
  assert.ok(merged && merged.dirty === true);
  const out = JSON.parse(merged.value);
  assert.equal(out.tb_fc_mulsis_140['1'].status, 'mastered');
  assert.equal(out.tb_fc_mulsis_140['2'].status, 'mastered');
  assert.equal(out.tb_fc_mulsis_140['3'].status, 'hard');

  // 5. Migration 059, routing, and frontend wiring
  const mig59 = fs.readFileSync(path.join(ROOT, 'db/migrations/059_textbooks_flashcard_decks.sql'), 'utf8');
  const appMjs = fs.readFileSync(path.join(ROOT, 'lib/app.mjs'), 'utf8');
  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
  assert.match(mig59, /deck_storage_key/);
  assert.match(appMjs, /serveDeckPreview/);
  assert.match(appMjs, /serveDeck/);
  assert.match(tbJs, /flashcard_blok/);
  assert.match(tbJs, /openFlashcardModal/);
  assert.match(tbJs, /data-open-shop-flashcards/);
  assert.match(tbJs, /data-tba-up-deck/);
  assert.match(tbJs, /toggleFlip/);
  assert.match(tbJs, /tb-fc-inner/);
  assert.match(tbCss, /\.tb-fc-card/);
  assert.match(tbCss, /aspect-ratio:\s*1425\s*\/\s*990/);
  assert.match(tbCss, /rotateY\(180deg\)/);
  assert.match(tbCss, /\.tb-book-cover\.is-flashcard/);
  assert.match(tbCss, /\.tb-upi-fc-banner-wrap/);
  assert.equal(fs.existsSync(path.join(ROOT, 'seed-data/flashcard-decks/cover-blok-multisistem-148.jpg')), true);
});

test('Flashcard web visuals: all 148 Mulsis cards include verified clinical photos, ECGs, or diagrams with lightbox zoom', () => {
  const tsv = fs.readFileSync(path.join(ROOT, 'seed-data/flashcard-decks/blok-multisistem-148.tsv'), 'utf8');
  const parsed = parseFlashcardDeck(tsv);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.cardCount, 148);

  let withVisual = 0;
  let missingFiles = 0;
  for (const card of parsed.cards) {
    const imgs = [...card.backHtml.matchAll(/src="(assets\/flashcards\/[^"]+)"/g)].map(m => m[1]);
    if (imgs.length > 0) withVisual++;
    for (const rel of imgs) {
      if (!fs.existsSync(path.join(ROOT, rel))) missingFiles++;
    }
  }
  assert.equal(withVisual, 148);
  assert.equal(missingFiles, 0);

  // Sanitizer keeps safe local visual <img> while stripping XSS vectors
  const safe = sanitizeFlashcardHtml('<div class="tb-fc-visual"><img src="assets/flashcards/ekg_pro_afib.jpg" onerror="alert(1)" data-tbfc-zoom="assets/flashcards/ekg_pro_afib.jpg"><script>evil()</script></div>');
  assert.match(safe, /assets\/flashcards\/ekg_pro_afib\.jpg/);
  assert.doesNotMatch(safe, /onerror|script|alert/i);

  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  const tbCss = fs.readFileSync(path.join(ROOT, 'css/textbooks.css'), 'utf8');
  assert.match(tbJs, /data-tbfc-zoom/);
  assert.match(tbJs, /tb-fc-zoom-layer/);
  assert.match(tbCss, /\.tb-fc-visual/);
  assert.match(tbCss, /\.tb-fc-zoom-layer/);
});

test('Real-time SSE + Web Push notifications fire when Admin approves QRIS order', async () => {
  const sseEvents = [];
  const pushCalls = [];
  const deletedEndpoints = [];
  const ordRow = {
    order_id: 'CLTB-QRIS-77',
    user_id: 'u-buyer-77',
    provider: 'qris_manual',
    item_type: 'book',
    plan_id: null,
    textbook_id: 'tb_fc_mulsis_140',
    item_title: 'Flashcard Active Recall · Blok Multisistem',
    duration_days: 0,
    gross_amount: 25000,
    status: 'pending',
    paid_at: null
  };

  const fakeClient = {
    async query(sql) {
      if (/^BEGIN|^COMMIT|^ROLLBACK/i.test(sql)) return { rows: [] };
      if (/SELECT \* FROM textbook_orders WHERE order_id/i.test(sql)) return { rows: [ordRow] };
      if (/UPDATE textbook_orders/i.test(sql)) return { rows: [{ ...ordRow, status: 'paid' }] };
      if (/SELECT id FROM textbook_entitlements/i.test(sql)) return { rows: [] };
      if (/INSERT INTO textbook_entitlements/i.test(sql)) return { rows: [] };
      return { rows: [] };
    },
    release() {}
  };
  const fakePool = {
    async query(sql, params) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
      if (/FROM push_subscriptions WHERE user_id/i.test(sql)) {
        return { rows: [
          { endpoint: 'https://push.example/ok', p256dh: 'k1', auth: 'a1' },
          { endpoint: 'https://push.example/gone', p256dh: 'k2', auth: 'a2' }
        ] };
      }
      if (/DELETE FROM push_subscriptions/i.test(sql)) {
        deletedEndpoints.push(params[0]);
        return { rows: [] };
      }
      return { rows: [] };
    },
    async connect() { return fakeClient; }
  };

  const mod = createTextbooks({
    getPool: () => fakePool,
    body: async () => ({}),
    json: (res, code, data) => { res.statusCode = code; res.jsonBody = data; },
    fail: (res, code, msg) => { res.statusCode = code; res.jsonBody = { error: msg }; },
    origin: () => {},
    env: { VAPID_PUBLIC_KEY: 'pub_test', VAPID_PRIVATE_KEY: 'priv_test', VAPID_SUBJECT: 'mailto:test@clined.web.id' },
    pushEvent: (uid, ev, data) => sseEvents.push({ uid, ev, data }),
    sendWebPush: async (sub, payload) => {
      pushCalls.push({ endpoint: sub.endpoint, payload });
      return sub.endpoint.endsWith('/gone') ? { ok: false, gone: true, status: 410 } : { ok: true, gone: false, status: 201 };
    }
  });

  const res = {};
  await mod.admin(
    { method: 'POST', url: '/api/admin/textbooks/orders/CLTB-QRIS-77/approve', headers: {} },
    res,
    { id: 'u-admin', role: 'admin' },
    '/orders/CLTB-QRIS-77/approve'
  );
  // Allow async fire-and-forget Web Push promise to settle
  await new Promise(r => setTimeout(r, 25));

  assert.equal(res.statusCode, 200);
  assert.equal(sseEvents.length, 1);
  assert.equal(sseEvents[0].uid, 'u-buyer-77');
  assert.equal(sseEvents[0].ev, 'textbook_unlocked');
  assert.equal(sseEvents[0].data.orderId, 'CLTB-QRIS-77');
  assert.equal(pushCalls.length, 2);
  assert.match(pushCalls[0].payload.title, /Pembayaran Disetujui/);
  assert.deepEqual(deletedEndpoints, ['https://push.example/gone']);

  // Client wiring in js/social.js & js/textbooks.js
  const socJs = fs.readFileSync(path.join(ROOT, 'js/social.js'), 'utf8');
  const tbJs = fs.readFileSync(path.join(ROOT, 'js/textbooks.js'), 'utf8');
  assert.match(socJs, /addEventListener\('textbook_unlocked'/);
  assert.match(tbJs, /async function onUnlocked/);
});

test('Daily DB backup utility: filename format, 7-day local rotation, and Google Drive upload (rclone + OAuth2)', async () => {
  const name = buildBackupFilename('clined-db', new Date('2026-12-17T02:00:05Z'));
  assert.equal(name, 'clined-db-20261217-020005.sql.gz');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-bkp-'));
  try {
    const nowMs = Date.now();
    const mk = (fn, ageDays) => {
      const p = path.join(tmpDir, fn);
      fs.writeFileSync(p, 'gzdata');
      const t = new Date(nowMs - ageDays * 86_400_000);
      fs.utimesSync(p, t, t);
      return p;
    };
    const newest = mk('clined-db-20261217-020000.sql.gz', 0);
    mk('clined-db-20261216-020000.sql.gz', 1);
    mk('clined-db-20261215-020000.sql.gz', 2);
    mk('clined-db-20261201-020000.sql.gz', 16);
    mk('clined-db-20261125-020000.sql.gz', 22);
    mk('other-note.txt', 30);

    const pruned = await pruneLocalBackups(tmpDir, { retentionDays: 7, keepMin: 3, nowMs });
    assert.equal(pruned.kept, 3);
    assert.equal(pruned.removed.length, 2);
    assert.equal(fs.existsSync(path.join(tmpDir, 'other-note.txt')), true);

    // rclone upload mock
    const calls = [];
    const upRclone = await uploadToGoogleDrive(newest, 'clined-db-20261217-020000.sql.gz', {
      BACKUP_GDRIVE_REMOTE: 'gdrive:CLINED-Backups',
      BACKUP_GDRIVE_RETENTION_DAYS: '14'
    }, {
      execImpl: async (cmd, args) => {
        calls.push([cmd, ...args]);
        if (args[0] === 'listremotes') return { stdout: 'gdrive:\n' };
        return { stdout: '' };
      }
    });
    assert.equal(upRclone.uploaded, true);
    assert.equal(upRclone.method, 'rclone');
    assert.equal(calls.some(c => c[0] === 'rclone' && c[1] === 'copy'), true);

    // OAuth2 Drive API v3 mock
    const upApi = await uploadToGoogleDrive(newest, 'clined-db-20261217-020000.sql.gz', {
      BACKUP_GDRIVE_CLIENT_ID: 'cid',
      BACKUP_GDRIVE_CLIENT_SECRET: 'csec',
      BACKUP_GDRIVE_REFRESH_TOKEN: 'rtok',
      BACKUP_GDRIVE_FOLDER_ID: 'folder123'
    }, {
      fetchImpl: async (url) => {
        if (String(url).includes('oauth2.googleapis.com')) {
          return { ok: true, status: 200, async json() { return { access_token: 'tok_abc' }; } };
        }
        return { ok: true, status: 200, async json() { return { id: 'drive_file_1', name: 'clined-db-20261217-020000.sql.gz' }; } };
      }
    });
    assert.equal(upApi.uploaded, true);
    assert.equal(upApi.method, 'gdrive_api');
    assert.equal(upApi.id, 'drive_file_1');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  assert.equal(fs.existsSync(path.join(ROOT, 'scripts/setup-backup-cron.sh')), true);
  assert.match(fs.readFileSync(path.join(ROOT, 'deploy.sh'), 'utf8'), /setup-backup-cron\.sh/);
});

test('QRIS instant access: migration 063 allows qris_pending, submitQrisOrder is atomic & rolls back on DB failure', async () => {
  const mig63 = fs.readFileSync(path.join(ROOT, 'db/migrations/063_textbooks_qris_pending_source.sql'), 'utf8');
  assert.match(mig63, /textbook_entitlements_source_check/);
  assert.match(mig63, /'qris_pending'/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-tb-qris-'));
  const sampleJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
  try {
    let failEnt = false;
    let rolledBack = false;
    let committed = false;
    const savedOrders = [];
    const savedEnts = [];
    const sseEvents = [];

    const makeClient = () => {
      const stagedOrders = [];
      const stagedEnts = [];
      return {
        async query(sql, params) {
          if (/^BEGIN/i.test(sql)) return { rows: [] };
          if (/^COMMIT/i.test(sql)) {
            committed = true;
            savedOrders.push(...stagedOrders);
            savedEnts.push(...stagedEnts);
            return { rows: [] };
          }
          if (/^ROLLBACK/i.test(sql)) {
            rolledBack = true;
            stagedOrders.length = 0;
            stagedEnts.length = 0;
            return { rows: [] };
          }
          if (/INSERT INTO textbook_orders/i.test(sql)) {
            const row = {
              order_id: params[0],
              user_id: params[1],
              provider: 'qris_manual',
              item_type: params[2],
              plan_id: params[3],
              textbook_id: params[4],
              item_title: params[5],
              duration_days: params[6],
              gross_amount: params[7],
              status: 'pending',
              payment_type: 'qris_submitted',
              proof_storage_key: params[8],
              proof_mime: params[9],
              proof_note: params[10]
            };
            stagedOrders.push(row);
            return { rows: [row] };
          }
          if (/SELECT id, source FROM textbook_entitlements/i.test(sql)) return { rows: [] };
          if (/INSERT INTO textbook_entitlements/i.test(sql)) {
            if (failEnt) {
              const e = new Error('violates check constraint "textbook_entitlements_source_check"');
              e.code = '23514';
              throw e;
            }
            stagedEnts.push({ id: params[0], user_id: params[1], textbook_id: params[2], source: params[3], order_id: params[4] });
            return { rows: [] };
          }
          if (/SELECT \* FROM textbook_orders WHERE order_id/i.test(sql)) {
            const ord = savedOrders.find(o => o.order_id === params[0]);
            return { rows: ord ? [ord] : [] };
          }
          if (/UPDATE textbook_orders/i.test(sql)) {
            const ord = savedOrders.find(o => o.order_id === params[0]);
            if (ord) ord.status = params[1];
            return { rows: ord ? [ord] : [] };
          }
          if (/UPDATE textbook_entitlements SET revoked_at/i.test(sql)) {
            for (const e of savedEnts) {
              if (e.order_id === params[0]) e.revoked_at = new Date().toISOString();
            }
            return { rows: [] };
          }
          return { rows: [] };
        },
        release() {}
      };
    };

    const fakePool = {
      async query(sql, params) {
        if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [] };
        if (/FROM textbooks WHERE id/i.test(sql)) {
          return { rows: [{ id: 'tb_mulsis', title: 'Ebook Mulsis v12.28', price_idr: 25000, active: true }] };
        }
        if (/FROM textbook_entitlements/i.test(sql)) {
          return { rows: savedEnts.filter(e => !e.revoked_at) };
        }
        if (/UPDATE textbook_orders/i.test(sql)) {
          const ord = savedOrders.find(o => o.order_id === params[0] && o.status === 'pending');
          if (!ord) return { rows: [] };
          ord.status = 'cancelled';
          return { rows: [ord] };
        }
        if (/UPDATE textbook_entitlements/i.test(sql)) {
          for (const e of savedEnts) {
            if (e.order_id === params[0]) e.revoked_at = new Date().toISOString();
          }
          return { rows: [] };
        }
        return { rows: [] };
      },
      async connect() { return makeClient(); }
    };

    const mod = createTextbooks({
      getPool: () => fakePool,
      body: async () => ({ reason: 'Nominal tidak cocok' }),
      json: (res, code, data) => { res.statusCode = code; res.jsonBody = data; },
      fail: (res, code, msg) => { res.statusCode = code; res.jsonBody = { error: msg }; },
      origin: () => {},
      env: { TEXTBOOK_STORAGE_DIR: tmpDir },
      pushEvent: (uid, ev, data) => sseEvents.push({ uid, ev, data })
    });

    const mkReq = () => {
      const r = Readable.from([sampleJpg]);
      r.method = 'POST';
      r.url = '/api/textbooks/qris/submit?itemType=book&textbookId=tb_mulsis&note=hanna';
      r.headers = {};
      return r;
    };

    // 1. If entitlement insert throws, transaction rolls back AND proof file is cleaned up (no ghost order!)
    failEnt = true;
    await assert.rejects(
      () => mod.submitQrisOrder(mkReq(), {}, { id: 'u-qila', role: 'student', username: 'qila', name: 'hanna' }),
      /textbook_entitlements_source_check/
    );
    assert.equal(rolledBack, true);
    assert.equal(savedOrders.length, 0);
    assert.equal(fs.readdirSync(path.join(tmpDir, 'proofs')).length, 0);

    // 2. Normal submit commits order + qris_pending entitlement & keeps proof file intact
    failEnt = false;
    const resOk = {};
    await mod.submitQrisOrder(mkReq(), resOk, { id: 'u-qila', role: 'student', username: 'qila', name: 'hanna' });
    assert.equal(resOk.statusCode, 201);
    assert.equal(resOk.jsonBody.unlocked, true);
    assert.equal(committed, true);
    assert.equal(savedOrders.length, 1);
    assert.equal(savedEnts.length, 1);
    assert.equal(savedEnts[0].source, 'qris_pending');
    assert.equal(fs.existsSync(path.join(tmpDir, 'proofs', savedOrders[0].proof_storage_key)), true);

    // 3. Admin reject cancels order, revokes qris_pending entitlement, and emits textbook_revoked SSE
    const ordId = savedOrders[0].order_id;
    const resRej = {};
    await mod.admin(
      { method: 'POST', url: `/api/admin/textbooks/orders/${ordId}/reject`, headers: {} },
      resRej,
      { id: 'u-admin', role: 'admin' },
      `/orders/${ordId}/reject`
    );
    assert.equal(resRej.statusCode, 200);
    assert.equal(savedOrders[0].status, 'cancelled');
    assert.ok(savedEnts[0].revoked_at);
    assert.equal(sseEvents.some(e => e.uid === 'u-qila' && e.ev === 'textbook_revoked'), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});




