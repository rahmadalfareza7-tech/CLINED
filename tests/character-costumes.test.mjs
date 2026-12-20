import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHARACTER_PRESETS,
  CHARACTER_ACCESSORIES,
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

test('Character Costumes: all 6 official default PNG assets exist and presets validate cleanly', () => {
  assert.equal(CHARACTER_PRESETS.length, 6, 'Must have all 6 official default character presets');
  for (const p of CHARACTER_PRESETS) {
    assert.ok(fs.existsSync(path.join(ROOT, p.image)), `Missing official PNG asset: ${p.image}`);
    assert.ok(p.anchors && p.anchors.eyeCy > 0 && p.anchors.neckY > 0);
  }
  assert.ok(CHARACTER_ACCESSORIES.length >= 9);
  assert.ok(CHARACTER_AURAS.length >= 6);
  assert.ok(CHARACTER_BACKDROPS.length >= 7);

  const p1 = deterministicDefaultPresetForUser('reza');
  const p2 = deterministicDefaultPresetForUser('reza');
  assert.deepEqual(p1, p2);
  assert.ok(CHARACTER_PRESETS.some(p => p.id === p1.preset));

  const bad = sanitizeCharacterConfig({ preset: 'unknown', accessory: 'hacked', aura: 'x', backdrop: 'y' });
  assert.equal(bad.preset, 'preset-budi');
  assert.equal(bad.accessory, 'none');
  assert.equal(bad.aura, 'none');
  assert.equal(bad.backdrop, 'cream');
});

test('Character Costumes: hybrid unlock rules (Free, Diamond, XP/Streak, Admin Grant)', () => {
  assert.equal(isCharacterItemUnlocked('accessory:stethoscope', {}), true);
  assert.equal(isCharacterItemUnlocked('aura:none', {}), true);

  assert.equal(isCharacterItemUnlocked('aura:mint-pulse', { xp: 100, streak: 0 }), false);
  assert.equal(isCharacterItemUnlocked('aura:streak-flame', { xp: 100, streak: 1 }), false);
  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { xp: 999999, streak: 365 }), false);

  assert.equal(isCharacterItemUnlocked('aura:mint-pulse', { xp: 500 }), true);
  assert.equal(isCharacterItemUnlocked('aura:streak-flame', { streak: 3 }), true);
  assert.equal(isCharacterItemUnlocked('aura:chief-gold', { ownedItems: ['aura:chief-gold'] }), true);

  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { isAdmin: true }), true);
  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { grantedItems: ['aura:royal-crimson'] }), true);

  const enforced = enforceUnlockedConfig(
    { preset: 'preset-sari', accessory: 'crown-champ', aura: 'royal-crimson', backdrop: 'champion-gold' },
    { xp: 0, streak: 0, ownedItems: [], grantedItems: [], isAdmin: false }
  );
  assert.equal(enforced.lockedReasons.length, 3);
  assert.equal(enforced.config.preset, 'preset-sari');
  assert.equal(enforced.config.accessory, 'none');
  assert.equal(enforced.config.aura, 'none');
  assert.equal(enforced.config.backdrop, 'cream');
});

test('Character Costumes: atomic Diamond purchase validation', () => {
  const okBuy = validateCharacterPurchase('aura:mint-pulse', { diamonds: 100, ownedItems: [], xp: 0 });
  assert.equal(okBuy.ok, true);
  assert.equal(okBuy.nextDiamonds, 60);

  const lowDia = validateCharacterPurchase('aura:chief-gold', { diamonds: 50, ownedItems: [], xp: 0 });
  assert.equal(lowDia.ok, false);
  assert.match(lowDia.error, /Diamond kurang/);

  const excl = validateCharacterPurchase('aura:royal-crimson', { diamonds: 9999, ownedItems: [], xp: 0 });
  assert.equal(excl.ok, false);
  assert.match(excl.error, /eksklusif/i);

  const dup = validateCharacterPurchase('aura:mint-pulse', { diamonds: 500, ownedItems: ['aura:mint-pulse'] });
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
