import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHARACTER_PRESETS,
  CHARACTER_OUTFITS,
  CHARACTER_ACCESSORIES,
  CHARACTER_BACKDROPS,
  sanitizeCharacterConfig,
  isCharacterItemUnlocked,
  enforceUnlockedConfig,
  validateCharacterPurchase,
  deterministicDefaultPresetForUser,
} from '../lib/character-logic.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const readRel = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('Character Costumes: 6 exact default presets + deterministic assignment', () => {
  assert.equal(CHARACTER_PRESETS.length, 6, 'Must have all 6 default character presets');
  assert.ok(CHARACTER_OUTFITS.length >= 15, 'Must include 6 defaults + free Koas + rare + exclusive outfits');
  assert.ok(CHARACTER_ACCESSORIES.length >= 9);
  assert.ok(CHARACTER_BACKDROPS.length >= 7);

  const p1 = deterministicDefaultPresetForUser('reza');
  const p2 = deterministicDefaultPresetForUser('reza');
  assert.deepEqual(p1, p2, 'Same user seed should deterministically pick same default preset');
  assert.ok(CHARACTER_PRESETS.some(p => p.id === p1.preset));

  const bad = sanitizeCharacterConfig({ preset: 'unknown', skin: 'neon', outfit: 'hacked', hair: 'x' });
  assert.equal(bad.preset, 'preset-budi');
  assert.equal(bad.outfit, 'sweater-yellow');
});

test('Character Costumes: hybrid unlock rules (Free, Diamond, XP/Streak, Admin Grant)', () => {
  // Free items always unlocked
  assert.equal(isCharacterItemUnlocked('outfit:sweater-yellow', {}), true);
  assert.equal(isCharacterItemUnlocked('outfit:koas-white', {}), true);
  assert.equal(isCharacterItemUnlocked('accessory:stethoscope', {}), true);

  // Locked by default for fresh user
  assert.equal(isCharacterItemUnlocked('outfit:scrub-bedah', { xp: 100, streak: 0 }), false);
  assert.equal(isCharacterItemUnlocked('outfit:scrub-igd', { xp: 100, streak: 1 }), false);
  assert.equal(isCharacterItemUnlocked('outfit:royal-crimson', { xp: 999999, streak: 365 }), false);

  // Unlocked via XP milestone (Scrub Bedah = 500 XP)
  assert.equal(isCharacterItemUnlocked('outfit:scrub-bedah', { xp: 500 }), true);

  // Unlocked via Streak milestone (Scrub IGD = 3 days)
  assert.equal(isCharacterItemUnlocked('outfit:scrub-igd', { streak: 3 }), true);

  // Unlocked via Diamond ownership
  assert.equal(isCharacterItemUnlocked('outfit:chief-gold', { ownedItems: ['outfit:chief-gold'] }), true);

  // Exclusive item unlocked via Admin role OR explicit Admin grant
  assert.equal(isCharacterItemUnlocked('outfit:royal-crimson', { isAdmin: true }), true);
  assert.equal(isCharacterItemUnlocked('outfit:royal-crimson', { grantedItems: ['outfit:royal-crimson'] }), true);

  // Enforce strips locked items safely
  const enforced = enforceUnlockedConfig(
    { outfit: 'chief-gold', accessory: 'crown-champ', backdrop: 'champion-gold' },
    { xp: 0, streak: 0, ownedItems: [], grantedItems: [], isAdmin: false }
  );
  assert.equal(enforced.lockedReasons.length, 3);
  assert.equal(enforced.config.outfit, 'sweater-yellow');
  assert.equal(enforced.config.accessory, 'none');
  assert.equal(enforced.config.backdrop, 'cream');
});

test('Character Costumes: atomic Diamond purchase validation', () => {
  const okBuy = validateCharacterPurchase('outfit:scrub-bedah', { diamonds: 100, ownedItems: [], xp: 0 });
  assert.equal(okBuy.ok, true);
  assert.equal(okBuy.nextDiamonds, 60);

  const lowDia = validateCharacterPurchase('outfit:chief-gold', { diamonds: 50, ownedItems: [], xp: 0 });
  assert.equal(lowDia.ok, false);
  assert.match(lowDia.error, /Diamond kurang/);

  const excl = validateCharacterPurchase('outfit:royal-crimson', { diamonds: 9999, ownedItems: [], xp: 0 });
  assert.equal(excl.ok, false);
  assert.match(excl.error, /eksklusif/i);

  const dup = validateCharacterPurchase('outfit:scrub-bedah', { diamonds: 500, ownedItems: ['outfit:scrub-bedah'] });
  assert.equal(dup.ok, false);
});

test('Character Costumes: zero !important CSS and complete app/server/DB wiring', () => {
  const css = readRel('css/character-studio.css');
  const html = readRel('app.html');
  const appMjs = readRel('lib/app.mjs');
  const navJs = readRel('js/floating-nav.js');
  const sql = readRel('db/migrations/061_user_character_costumes.sql');

  assert.equal((css.match(/!important/gi) || []).length, 0, 'character-studio.css must use zero !important');
  assert.match(html, /css\/character-studio\.css/);
  assert.match(html, /js\/character-studio\.js/);
  assert.match(html, /id="homeCharacterCard"/);
  assert.match(html, /id="profileCharacterCard"/);
  assert.match(appMjs, /\/api\/character/);
  assert.match(appMjs, /\/api\/admin\/character/);
  assert.match(navJs, /\.char-studio-layer/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS user_characters/);
});
