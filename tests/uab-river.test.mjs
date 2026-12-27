import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const readRel = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function loadRiverApi() {
  const code = readRel('js/uab-river.js');
  const ctx = { window: {}, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.window.CLINED_UAB_RIVER;
}

test('UAB River: 3-tier responsive breakpoint config & single-source-of-truth curve math', () => {
  const api = loadRiverApi();
  assert.ok(api, 'CLINED_UAB_RIVER should be exposed');
  assert.equal(api.THEMES.length, 4);

  // Mobile (<640px)
  const mob = api.getRiverConfig(390);
  assert.equal(mob.tier, 'mobile');
  assert.ok(mob.riverWidth >= 210 && mob.riverWidth <= 250);
  assert.ok(mob.amplitude >= 36 && mob.amplitude <= 50);
  assert.equal(mob.discW, 76);
  assert.equal(mob.discH, 54);

  // iPad / Tablet (640-1023px)
  const tab = api.getRiverConfig(768);
  assert.equal(tab.tier, 'tablet');
  assert.ok(tab.riverWidth >= 280 && tab.riverWidth <= 340);
  assert.ok(tab.amplitude >= 64 && tab.amplitude <= 84);
  assert.equal(tab.discW, 84);
  assert.equal(tab.discH, 60);

  // Desktop (>=1024px)
  const desk = api.getRiverConfig(1440);
  assert.equal(desk.tier, 'desktop');
  assert.ok(desk.riverWidth >= 360 && desk.riverWidth <= 420);
  assert.ok(desk.amplitude >= 90 && desk.amplitude <= 110);
  assert.equal(desk.discW, 88);
  assert.equal(desk.discH, 64);

  // Periodic seamless curve continuity: offset(y) === offset(y + wavelength)
  const phase = 0.82 * Math.PI;
  const x0 = api.getRiverOffsetX(200, desk.amplitude, desk.wavelength, phase);
  const x1 = api.getRiverOffsetX(200 + desk.wavelength, desk.amplitude, desk.wavelength, phase);
  assert.ok(Math.abs(x0 - x1) < 1e-9, 'River curve must tile seamlessly per wavelength');
});

test('UAB River: pure 2D flat-vector SVG (no blur, no radial gradient, no stretch distortion)', () => {
  const api = loadRiverApi();
  const cfg = api.getRiverConfig(1440);
  const svg = api.buildRiverSvg({ width: 1440, height: 2400, cfg, phase: 0.4 });
  assert.match(svg, /^<svg\b[^>]*viewBox="0 0 1440 2400"/);
  assert.match(svg, /preserveAspectRatio="xMidYMin slice"/);
  assert.ok(!/preserveAspectRatio="none"/i.test(svg), 'Must never use preserveAspectRatio="none"');
  assert.ok(!/<filter\b/i.test(svg), 'Pure flat-vector must not use SVG blur filters');
  assert.ok(!/<radialGradient\b/i.test(svg), 'Pure flat-vector must not use radial gradients');
  assert.ok(svg.includes('rv-only-snow'), 'Must include Snow theme layer (snow caps + red sheep scarves)');
  assert.ok(svg.includes('rv-only-night'), 'Must include Night theme fireflies layer');
  assert.ok(svg.includes('rv-only-autumn'), 'Must include Autumn theme fallen leaves layer');
});

test('UAB River: 4 theme palettes, 0 !important CSS, and all 20 BLOK nodes preserved in app.html', () => {
  const css = readRel('css/uab-river.css');
  const html = readRel('app.html');
  assert.equal((css.match(/!important/gi) || []).length, 0, 'uab-river.css must have zero !important');

  // Verify required hex palette tokens for all 4 themes
  for (const hex of ['#8CE052', '#54C6F2', '#F5E6B8', '#16424B', '#0C2340', '#FDE047', '#F8FCFF', '#4FC3F7', '#EF4444', '#E8B43C', '#48A9B8', '#D95D39']) {
    assert.ok(css.includes(hex), `Expected theme token color ${hex} in css/uab-river.css`);
  }

  // Verify all 20 block buttons & 7 semester dividers stay intact
  const nodeMatches = html.match(/class="uab-node\s/g) || [];
  const divMatches = html.match(/class="semester-divider"/g) || [];
  assert.equal(nodeMatches.length, 20, 'All 20 block buttons must remain intact');
  assert.equal(divMatches.length, 7, 'All 7 semester dividers must remain intact');
  assert.match(html, /css\/uab-river\.css/);
  assert.match(html, /js\/uab-river\.js/);

  // Anti-regression: .uab-node positions via left: var(--river-x) and is excluded from global button:hover/active transform overrides
  assert.match(css, /left:\s*var\(--river-x/);
  assert.match(css, /@keyframes\s+uabWaterRipple/);
  assert.match(css, /animation:\s*uabWaterRipple/);
  const styleCss = readRel('css/style.css');
  const motionCss = readRel('css/motion.css');
  const uiFixesCss = readRel('css/clined-ui-fixes.css');
  assert.match(styleCss, /button:not\(:disabled\):not\(\.uab-node\):not\(\.uab-walker\):active/);
  assert.match(styleCss, /\.motion-pressed:not\(\.uab-node\):not\(\.uab-walker\)/);
  assert.match(motionCss, /:not\(\[disabled\]\):not\(\.uab-node\):not\(\.uab-walker\):active/);
  assert.match(motionCss, /\.motion-pressed:not\(\.uab-node\):not\(\.uab-walker\)/);
  assert.match(motionCss, /:not\(\[disabled\]\):not\(\.uab-node\):not\(\.uab-walker\):hover/);
  assert.match(uiFixesCss, /\*:not\(\.tb-fc-inner\):not\(\.uab-walker-sprite\)(?::not\(\.[^)]+\))*,\*:not\(\.uab-node\)::before,\*:not\(\.uab-node\)::after/);
});

test('UAB River: online walking characters stay outside riverbanks & /api/character/online is wired', () => {
  const api = loadRiverApi();
  for (const w of [360, 768, 1440]) {
    const cfg = api.getRiverConfig(w);
    const layout = { width: w, height: 1800, cfg, phase: 0.4 };
    const halfBank = cfg.riverWidth / 2 + cfg.bankWidth;
    for (const y of [220, 480, 760, 1100]) {
      const rcx = w / 2 + api.getRiverOffsetX(y, cfg.amplitude, cfg.wavelength, layout.phase);
      const lp = api.pickWalkerPoint('left', y, layout, 0.9);
      const rp = api.pickWalkerPoint('right', y, layout, 0.1);
      assert.ok(lp.x < rcx - halfBank, `Left walker (${lp.x}) must stay left of riverbank (${rcx - halfBank}) at w=${w}, y=${y}`);
      assert.ok(rp.x > rcx + halfBank, `Right walker (${rp.x}) must stay right of riverbank (${rcx + halfBank}) at w=${w}, y=${y}`);
      assert.ok(lp.x >= 0 && rp.x <= w, `Walkers must stay within viewport at w=${w}`);
    }
  }
  const charMjs = readRel('lib/character.mjs');
  assert.match(charMjs, /sub === '\/online'/);
  assert.match(charMjs, /onlineUserIds/);
  const riverCss = readRel('css/uab-river.css');
  assert.match(riverCss, /@keyframes\s+uabWalkBob/);
  assert.match(riverCss, /\.uab-river-walkers/);
});
