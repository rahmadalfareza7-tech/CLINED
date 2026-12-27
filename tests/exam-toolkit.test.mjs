import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const readRel = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Duolingo Figma SVG icon pack: all 75 icons exist, are valid 48x48 SVGs, plus editable Figma sheet', () => {
  const dir = path.join(ROOT, 'assets', 'icons', 'duo');
  const expected = [
    'streak-flame', 'xp-bolt', 'calendar-exam', 'energy-heart',
    'shop-bag', 'cbt-stethoscope', 'materials-books', 'minigames-pad',
    'leaderboard-trophy', 'study-lab-brain', 'sound', 'sound-muted',
    'lab-flask', 'moon', 'sun', 'nav-grid', 'highlighter', 'strikethrough',
    'bookmark-ribbon', 'wrong-target', 'analytics-chart', 'medal-badge',
    'ambulance-igd', 'timer-clock', 'block-dna', 'block-eye',
    'block-endocrine', 'block-family',
    'hospital', 'lock', 'alert-siren', 'warning-triangle', 'check-circle',
    'x-circle', 'shield-safe', 'clipboard', 'trash', 'save-disk', 'pin',
    'refresh-sync', 'document-pdf', 'phone-wa', 'heart-organ', 'lungs-organ',
    'thermometer', 'head-ache', 'blood-drop', 'bone-joint', 'ear-ent',
    'pill-capsule', 'search-lens', 'diamond-gem', 'crown-gold', 'calculator',
    'compass-radar', 'doctor-mascot', 'lightbulb', 'iv-drop', 'tomato-pomo',
    'swords-duel', 'kidney-organ', 'puzzle-piece', 'gear-settings',
    'flag-report', 'stomach-gi', 'people-group', 'scale-balance', 'pen-write',
    'flashcards-deck', 'snowflake', 'autumn-leaf', 'sparkles', 'star-gold',
    'palette', 'landscape-frame',
  ];
  assert.equal(expected.length, 75);
  for (const slug of expected) {
    const fp = path.join(dir, `${slug}.svg`);
    assert.ok(fs.existsSync(fp), `Missing Duolingo SVG icon: ${slug}.svg`);
    const content = fs.readFileSync(fp, 'utf8');
    assert.match(content, /^<svg\s[^>]*viewBox="0 0 48 48"/, `${slug}.svg must have 48x48 viewBox`);
    assert.match(content, /<\/svg>\s*$/, `${slug}.svg must close cleanly`);
    assert.ok(!/<script/i.test(content), `${slug}.svg must be pure vector without script tags`);
  }
  const sheet = path.join(dir, '_figma-duolingo-icon-pack.svg');
  assert.ok(fs.existsSync(sheet), 'Missing editable Figma vector icon sheet _figma-duolingo-icon-pack.svg');
});

test('Decluttered Home & Uniform Duolingo Icons wired cleanly in app.html & CSS', () => {
  const html = readRel('app.html');
  const css = readRel('css/exam-toolkit.css');
  // No broken empty-bank-block" attribute typo
  assert.ok(!html.includes('" empty-bank-block">'), 'Typo attribute empty-bank-block" should be fixed');
  // Decluttered Home elements present
  assert.match(html, /class="stats home-stats-compact"/);
  assert.match(html, /id="menuMoreToggle"/);
  assert.match(html, /class="secondary menu-item menu-item-secondary"[^>]*id="cbtMenuBtn"[^>]*hidden/);
  // Interactive Normal Values host present alongside classic image fallback
  assert.match(html, /id="nvInteractiveHost"/);
  assert.match(html, /id="nvClassicImageWrap"/);
  // Duolingo SVGs linked in header & home
  assert.match(html, /assets\/icons\/duo\/lab-flask\.svg/);
  assert.match(html, /assets\/icons\/duo\/shop-bag\.svg/);
  assert.match(html, /assets\/icons\/duo\/streak-flame\.svg/);
  assert.match(html, /assets\/icons\/duo\/block-dna\.svg/);
  // Zero !important added in exam-toolkit.css
  const impCount = (css.match(/!important/gi) || []).length;
  assert.equal(impCount, 0, `exam-toolkit.css must have 0 !important (found ${impCount})`);
});

test('Exam Toolkit: interactive Normal Values Lab search & category filter', () => {
  const code = readRel('js/exam-toolkit.js');
  const ctx = { window: {}, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.window.CLINED_EXAM_TOOLKIT;
  assert.ok(api, 'CLINED_EXAM_TOOLKIT should be exposed on window');
  assert.ok(api.LAB_DATA.length >= 55, `Expected >=55 lab params, got ${api.LAB_DATA.length}`);
  assert.equal(api.LAB_CATEGORIES.length, 7);

  // Search by Indonesian name & alias
  const kRes = api.filterLabItems('kalium', 'all');
  assert.ok(kRes.some(x => /Kalium/i.test(x.name)), 'Should find Kalium');

  const phAgd = api.filterLabItems('pH', 'agd');
  assert.ok(phAgd.some(x => /pH Darah Arteri/i.test(x.name)), 'Should find pH in AGD');
  assert.ok(phAgd.every(x => x.cat === 'agd'), 'Category filter must restrict results');

  const saag = api.filterLabItems('saag', 'all');
  assert.ok(saag.some(x => /SAAG/i.test(x.name)), 'Should find SAAG asites');

  const trop = api.filterLabItems('stemi', 'all');
  assert.ok(trop.some(x => /Troponin/i.test(x.name)), 'Should find Troponin via alias stemi');

  const empty = api.filterLabItems('xyz_tidak_ada_123', 'all');
  assert.equal(empty.length, 0);

  // Population filters (Dewasa / Anak / Ibu Hamil) & SI Unit Converter
  assert.ok(api.LAB_DATA.length >= 70, `Expected >=70 lab params with pediatric & pregnancy ranges, got ${api.LAB_DATA.length}`);
  assert.equal(api.LAB_POPULATIONS.length, 4);
  const anakRows = api.filterLabItems('', 'all', 'anak');
  assert.ok(anakRows.length >= 6 && anakRows.every(x => x.pop === 'anak'));
  const hbAnak = api.filterLabItems('hb anak', 'all', 'all');
  assert.ok(hbAnak.some(x => /Hemoglobin \(Hb\) Anak/i.test(x.name)));
  const bumilRows = api.filterLabItems('', 'all', 'bumil');
  assert.ok(bumilRows.length >= 6 && bumilRows.every(x => x.pop === 'bumil'));

  const gluSi = api.convertLabUnit('glu', 180, 'toSi');
  assert.ok(gluSi && Math.abs(gluSi.value - 9.99) < 0.05 && gluSi.unit === 'mmol/L');
  const crSi = api.convertLabUnit('cr', 1.0, 'toSi');
  assert.equal(crSi.value, 88.4);
  assert.equal(crSi.unit, 'µmol/L');
  const crBack = api.convertLabUnit('cr', 88.4, 'toConv');
  assert.equal(crBack.value, 1);
  assert.equal(crBack.unit, 'mg/dL');
});
