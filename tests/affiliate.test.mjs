import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isAllowedAffiliateUrl,
  detectAffiliatePlatform,
  sanitizeAffiliateProduct
} from '../lib/affiliate.mjs';

const ROOT = new URL('..', import.meta.url);
const readRel = p => fs.readFileSync(new URL(p, ROOT), 'utf8');

test('isAllowedAffiliateUrl allows trusted Shopee/Tokopedia HTTPS links and blocks unsafe or untrusted URLs', () => {
  assert.equal(isAllowedAffiliateUrl('https://s.shopee.co.id/7zX1abc23'), true);
  assert.equal(isAllowedAffiliateUrl('https://shopee.co.id/Stetoskop-Littmann-i.123.456'), true);
  assert.equal(isAllowedAffiliateUrl('https://shp.ee/abcd123'), true);
  assert.equal(isAllowedAffiliateUrl('https://tokopedia.link/xyz987'), true);
  assert.equal(isAllowedAffiliateUrl('https://www.tokopedia.com/medstore/penlight'), true);
  assert.equal(isAllowedAffiliateUrl('https://tako.id/clined'), true);

  assert.equal(isAllowedAffiliateUrl('http://shopee.co.id/insecure'), false);
  assert.equal(isAllowedAffiliateUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedAffiliateUrl('https://evil-phishing.example/shopee.co.id'), false);
  assert.equal(isAllowedAffiliateUrl('not-a-url'), false);
});

test('detectAffiliatePlatform and sanitizeAffiliateProduct normalize fields safely', () => {
  assert.equal(detectAffiliatePlatform('https://s.shopee.co.id/abc'), 'shopee');
  assert.equal(detectAffiliatePlatform('https://tokopedia.link/abc'), 'tokopedia');

  const ok = sanitizeAffiliateProduct({
    title: '  Stetoskop Littmann Classic III  ',
    subtitle: 'Akustik jernih buat OSCE',
    category: 'alat',
    priceLabel: 'Rp 1.450.000',
    badge: 'Wajib Koas',
    icon: '🩺',
    affiliateUrl: 'https://s.shopee.co.id/7zX1abc23',
    sortOrder: 1
  });
  assert.ok(ok.data);
  assert.equal(ok.data.title, 'Stetoskop Littmann Classic III');
  assert.equal(ok.data.platform, 'shopee');
  assert.equal(ok.data.category, 'alat');
  assert.equal(ok.data.active, true);

  const badTitle = sanitizeAffiliateProduct({ title: 'A', affiliateUrl: 'https://s.shopee.co.id/abc' });
  assert.ok(badTitle.error);

  const badUrl = sanitizeAffiliateProduct({ title: 'Stetoskop', affiliateUrl: 'https://random-site.org/item' });
  assert.ok(badUrl.error);
});

test('Affiliate catalog is wired in app.html, lib/app.mjs, legal.html, and DB migration 052', () => {
  const appHtml = readRel('app.html');
  const appMjs = readRel('lib/app.mjs');
  const mig = readRel('db/migrations/052_affiliate_products.sql');
  const legal = readRel('legal.html');

  assert.match(appHtml, /id="homeAffiliateCard"/);
  assert.match(appHtml, /js\/affiliate\.js\?v=\d+/);
  assert.match(appMjs, /\/api\/affiliate\/products/);
  assert.match(appMjs, /\/api\/affiliate\/click/);
  assert.match(appMjs, /\/api\/admin\/affiliate/);
  assert.match(mig, /CREATE TABLE IF NOT EXISTS affiliate_products/);
  assert.match(legal, /Link Affiliate/i);
});

test('Affiliate modal uses Safari-safe scroll container and CLINED tactile design system', () => {
  const affJs = readRel('js/affiliate.js');
  const homeCss = readRel('css/home-ergonomic.css');

  // Dedicated scroll wrapper prevents WebKit grid-row collapse from clipping titles & prices
  assert.match(affJs, /class="aff-catalog-scroll"/);
  assert.match(affJs, /class="aff-card-tags"/);
  assert.match(affJs, /class="aff-card-foot"/);
  assert.match(homeCss, /\.aff-catalog-scroll\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(homeCss, /\.aff-modal-card\s*\{[^}]*var\(--bg/);
  assert.match(homeCss, /\.aff-cat-tab\.active\s*\{[^}]*var\(--sky/);
  assert.match(homeCss, /\.aff-media img\s*\{[^}]*object-fit:\s*contain/);
});

