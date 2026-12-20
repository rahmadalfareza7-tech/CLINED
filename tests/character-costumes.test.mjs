import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHARACTER_BASES,
  CHARACTER_HAIRS,
  CHARACTER_TOPS,
  CHARACTER_BOTTOMS,
  CHARACTER_SHOES,
  CHARACTER_GLASSES,
  CHARACTER_HATS,
  CHARACTER_PRESETS,
  CHARACTER_AURAS,
  CHARACTER_BACKDROPS,
  sanitizeCharacterConfig,
  isCharacterItemUnlocked,
  enforceUnlockedConfig,
  validateCharacterPurchase,
  deterministicDefaultPresetForUser,
} from '../lib/character-logic.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const readRel = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('Character Costumes: all 62 modular 500x500 SVG assets exist and presets validate cleanly', () => {
  assert.equal(CHARACTER_PRESETS.length, 6, 'Must have all 6 official default character presets');
  assert.equal(CHARACTER_BASES.length, 6, 'Must have 6 modular base bodies');

  const allModular = [
    ...CHARACTER_BASES,
    ...CHARACTER_HAIRS.filter(x => x.svg),
    ...CHARACTER_TOPS.filter(x => x.svg),
    ...CHARACTER_BOTTOMS.filter(x => x.svg),
    ...CHARACTER_SHOES.filter(x => x.svg),
    ...CHARACTER_GLASSES.filter(x => x.svg),
    ...CHARACTER_HATS.filter(x => x.svg),
  ];
  assert.equal(allModular.length, 62, 'Must expose all 62 traced modular SVG assets');
  for (const item of allModular) {
    const abs = path.join(ROOT, item.svg);
    assert.ok(fs.existsSync(abs), `Missing modular SVG asset: ${item.svg}`);
    const content = fs.readFileSync(abs, 'utf8');
    assert.match(content, /viewBox="0 0 500 500"/, `SVG must be 500x500 uniform frame: ${item.svg}`);
  }

  for (const p of CHARACTER_PRESETS) {
    assert.ok(fs.existsSync(path.join(ROOT, p.image)), `Missing official PNG asset: ${p.image}`);
    const enforced = enforceUnlockedConfig(p.config, { xp: 0, streak: 0, ownedItems: [], grantedItems: [] });
    assert.equal(enforced.lockedReasons.length, 0, `Default preset ${p.id} must be 100% free`);
  }

  assert.ok(CHARACTER_AURAS.length >= 6);
  assert.ok(CHARACTER_BACKDROPS.length >= 7);

  const p1 = deterministicDefaultPresetForUser('reza');
  const p2 = deterministicDefaultPresetForUser('reza');
  assert.deepEqual(p1, p2);
  assert.ok(CHARACTER_PRESETS.some(p => p.id === p1.preset));

  // Invalid values sanitize safely
  const bad = sanitizeCharacterConfig({
    preset: 'unknown',
    base: 'hacked',
    hair: 'hacked',
    top: 'hacked',
    bottom: 'hacked',
    shoe: 'hacked',
    glasses: 'hacked',
    hat: 'hacked',
    aura: 'x',
    backdrop: 'y',
  });
  assert.equal(bad.preset, 'preset-budi');
  assert.equal(bad.base, 'base-1');
  assert.equal(bad.hair, 'none');
  assert.equal(bad.top, 'none');
  assert.equal(bad.bottom, 'none');
  assert.equal(bad.shoe, 'none');
  assert.equal(bad.glasses, 'none');
  assert.equal(bad.hat, 'none');
  assert.equal(bad.aura, 'none');
  assert.equal(bad.backdrop, 'cream');

  // Legacy v309 config auto-hydrates into modular slots
  const legacy = sanitizeCharacterConfig({ preset: 'preset-sari', accessory: 'sunglasses', aura: 'mint-pulse', backdrop: 'duo-river' });
  assert.equal(legacy.base, 'base-2');
  assert.equal(legacy.hair, 'hair-bob-navy');
  assert.equal(legacy.top, 'top-tee-coral');
  assert.equal(legacy.bottom, 'bot-skirt-teal');
  assert.equal(legacy.shoe, 'shoe-pink-flat');
  assert.equal(legacy.glasses, 'glasses-sun');
  assert.equal(legacy.aura, 'mint-pulse');
  assert.equal(legacy.backdrop, 'duo-river');
});

test('Character Costumes: hybrid unlock rules (Free, Diamond, XP/Streak, Admin Grant)', () => {
  assert.equal(isCharacterItemUnlocked('hair:hair-spiky', {}), true);
  assert.equal(isCharacterItemUnlocked('glasses:glasses-black', {}), true);
  assert.equal(isCharacterItemUnlocked('hat:hat-headband', {}), true);
  assert.equal(isCharacterItemUnlocked('aura:none', {}), true);

  assert.equal(isCharacterItemUnlocked('top:top-hoodie-orange', { xp: 100, streak: 0 }), false);
  assert.equal(isCharacterItemUnlocked('hat:hat-visor-coral', { xp: 100, streak: 1 }), false);
  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { xp: 999999, streak: 365 }), false);

  assert.equal(isCharacterItemUnlocked('top:top-hoodie-orange', { xp: 4000 }), true);
  assert.equal(isCharacterItemUnlocked('hat:hat-visor-coral', { streak: 3 }), true);
  assert.equal(isCharacterItemUnlocked('shoe:shoe-boots', { ownedItems: ['shoe:shoe-boots'] }), true);

  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { isAdmin: true }), true);
  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { grantedItems: ['aura:royal-crimson'] }), true);

  const enforced = enforceUnlockedConfig(
    {
      preset: 'preset-sari',
      base: 'base-2',
      hair: 'hair-ponytail',
      top: 'top-hoodie-orange',
      bottom: 'bot-skirt-teal',
      shoe: 'shoe-boots',
      glasses: 'glasses-sun',
      hat: 'hat-beret-purple',
      aura: 'royal-crimson',
      backdrop: 'champion-gold',
    },
    { xp: 0, streak: 0, ownedItems: [], grantedItems: [], isAdmin: false }
  );
  assert.equal(enforced.lockedReasons.length, 7);
  assert.equal(enforced.config.base, 'base-2');
  assert.equal(enforced.config.bottom, 'bot-skirt-teal');
  assert.equal(enforced.config.hair, 'none');
  assert.equal(enforced.config.top, 'none');
  assert.equal(enforced.config.shoe, 'none');
  assert.equal(enforced.config.glasses, 'none');
  assert.equal(enforced.config.hat, 'none');
  assert.equal(enforced.config.aura, 'none');
  assert.equal(enforced.config.backdrop, 'cream');
});

test('Character Costumes: atomic Diamond purchase validation', () => {
  const okBuy = validateCharacterPurchase('top:top-hoodie-orange', { diamonds: 100, ownedItems: [], xp: 0 });
  assert.equal(okBuy.ok, true);
  assert.equal(okBuy.nextDiamonds, 20);

  const lowDia = validateCharacterPurchase('aura:chief-gold', { diamonds: 50, ownedItems: [], xp: 0 });
  assert.equal(lowDia.ok, false);
  assert.match(lowDia.error, /Diamond kurang/);

  const excl = validateCharacterPurchase('aura:royal-crimson', { diamonds: 9999, ownedItems: [], xp: 0 });
  assert.equal(excl.ok, false);
  assert.match(excl.error, /eksklusif/i);

  const dup = validateCharacterPurchase('top:top-hoodie-orange', { diamonds: 500, ownedItems: ['top:top-hoodie-orange'] });
  assert.equal(dup.ok, false);
});

test('Character Costumes: zero !important CSS and complete app/server/DB wiring', () => {
  const css = readRel('css/character-studio.css');
  const html = readRel('app.html');
  const appMjs = readRel('lib/app.mjs');
  const navJs = readRel('js/floating-nav.js');
  const sql = readRel('db/migrations/061_user_character_costumes.sql');

  assert.equal((css.match(/!important/gi) || []).length, 0, 'character-studio.css must use zero !important');
  assert.match(css, /\.char-mod-base\s*\{\s*z-index:\s*2/);
  assert.match(css, /\.char-mod-hat\s*\{\s*z-index:\s*8/);
  assert.match(html, /css\/character-studio\.css/);
  assert.match(html, /js\/character-studio\.js/);
  assert.match(html, /id="homeCharacterCard"/);
  assert.match(html, /id="profileCharacterCard"/);
  assert.match(appMjs, /\/api\/character/);
  assert.match(appMjs, /\/api\/admin\/character/);
  assert.match(navJs, /\.char-studio-layer/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS user_characters/);
});
