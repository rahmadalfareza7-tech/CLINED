import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanBankOrderBlock, cleanBankOrderIds, sortBankEntriesByOrder } from '../lib/bank-order.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Admin global bank reorder: block & bankIds sanitization works strictly', () => {
  assert.equal(cleanBankOrderBlock('  blok mulsis '), 'MULSIS');
  assert.equal(cleanBankOrderBlock('panca_indra'), 'PANCA INDRA');
  assert.equal(cleanBankOrderBlock(''), '');
  assert.equal(cleanBankOrderBlock('DROP TABLE;'), '');

  assert.equal(cleanBankOrderIds('not-an-array'), null);
  assert.deepEqual(
    cleanBankOrderIds(['server-uab-123', 'mulsis-2022', 'server-uab-123', '', 'bad id with space', 'mulsis-2021']),
    ['server-uab-123', 'mulsis-2022', 'mulsis-2021']
  );
  assert.deepEqual(cleanBankOrderIds([]), []);
});

test('Admin global bank reorder: sortBankEntriesByOrder prioritizes custom order and keeps new banks appended cleanly', () => {
  const entries = [
    ['mulsis-2019', { name: 'MULSIS 2019' }],
    ['mulsis-2022', { name: 'MULSIS 2022' }],
    ['server-uab-utap1', { name: 'LATSOL UTAP 1' }],
    ['server-uab-new', { name: 'BANK BARU' }]
  ];
  const sorted = sortBankEntriesByOrder(entries, ['mulsis-2019', 'server-uab-utap1']);
  assert.deepEqual(sorted.map(x => x[0]), ['mulsis-2019', 'server-uab-utap1', 'mulsis-2022', 'server-uab-new']);

  const reset = sortBankEntriesByOrder(entries, []);
  assert.deepEqual(reset.map(x => x[0]), ['mulsis-2022', 'mulsis-2019', 'server-uab-new', 'server-uab-utap1']);
});

test('Admin global bank reorder: migration 062, admin-only API, SSE broadcast, UI, and CSS are wired cleanly', () => {
  const mig = fs.readFileSync(path.join(ROOT, 'db/migrations/062_block_bank_orders.sql'), 'utf8');
  const adminMjs = fs.readFileSync(path.join(ROOT, 'lib/admin.mjs'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  const cmJs = fs.readFileSync(path.join(ROOT, 'js/content-manager.js'), 'utf8');
  const socialJs = fs.readFileSync(path.join(ROOT, 'js/social.js'), 'utf8');
  const fixesCss = fs.readFileSync(path.join(ROOT, 'css/clined-ui-fixes.css'), 'utf8');

  assert.match(mig, /CREATE TABLE IF NOT EXISTS block_bank_orders/);
  assert.match(adminMjs, /if \(u\.role !== 'admin'\)/);
  assert.match(adminMjs, /broadcast\('bank_order_updated'/);
  assert.match(adminMjs, /bankOrders/);
  assert.match(appJs, /sortBlockBankEntries/);
  assert.match(appJs, /\/api\/admin\/banks\/order/);
  assert.match(appJs, /data-admin-reorder-start/);
  assert.match(appJs, /CLINED_APPLY_REMOTE_BANK_ORDER/);
  assert.match(cmJs, /CLINED_SET_BANK_ORDERS/);
  assert.match(socialJs, /bank_order_updated/);
  assert.match(fixesCss, /\.bank-reorder-toggle/);
  assert.match(fixesCss, /\.bank-drag-handle/);
});

test('Clinical Case Bank cards: full-width rectangular layout without left-column icon squeeze', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  const styleCss = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  const fixesCss = fs.readFileSync(path.join(ROOT, 'css/clined-ui-fixes.css'), 'utf8');

  assert.match(appJs, /inline\.classList\.add\('has-bank-picker'\)/);
  assert.match(appJs, /<div class="bank-picker-title"><span class="empty-bank-icon">🩺<\/span>/);
  assert.match(fixesCss, /\.empty-bank-inline\.has-bank-picker\s*\{[^}]*flex-direction:\s*column;/);
  assert.match(styleCss, /\.clinical-bank-row\s*>\s*\.bank-choice\s*\{[^}]*min-height:\s*46px;[^}]*padding:\s*10px 12px;/);
});

