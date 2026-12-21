import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHARACTER_ROSTER,
  CHARACTER_SKINS,
  EXCLUSIVE_SKINS,
  DONATOR_SKINS,
  ADMIN_EXCLUSIVE_SKINS,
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

test('Character Costumes: 6 characters × 21 variations (126 transparent PNGs) exist and validate cleanly', () => {
  assert.equal(CHARACTER_ROSTER.length, 6, 'Must have exactly 6 characters');
  assert.equal(CHARACTER_SKINS.length, 126, 'Must have all 126 character variation PNGs');

  for (const ch of CHARACTER_ROSTER) {
    assert.equal(ch.skins.length, 21, `Character ${ch.id} must have 1 default + 20 variations`);
    const freeCount = ch.skins.filter(s => s.free).length;
    assert.equal(freeCount, 3, `Character ${ch.id} must include 3 free starter skins (default + 2 casual)`);
    for (const skin of ch.skins) {
      const abs = path.join(ROOT, skin.image);
      assert.ok(fs.existsSync(abs), `Missing transparent PNG: ${skin.image}`);
      const hdr = fs.readFileSync(abs).subarray(0, 8);
      assert.deepEqual([...hdr], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `Invalid PNG header: ${skin.image}`);
    }
  }

  assert.ok(CHARACTER_AURAS.length >= 6);
  assert.ok(CHARACTER_BACKDROPS.length >= 7);

  const p1 = deterministicDefaultPresetForUser('reza');
  const p2 = deterministicDefaultPresetForUser('reza');
  assert.deepEqual(p1, p2);
  assert.ok(CHARACTER_ROSTER.some(c => c.id === p1.character));

  // Invalid values sanitize safely
  const bad = sanitizeCharacterConfig({ character: 'unknown', skin: 'hacked', aura: 'x', backdrop: 'y' });
  assert.equal(bad.character, 'tobi');
  assert.equal(bad.skin, 'tobi_00_default');
  assert.equal(bad.aura, 'none');
  assert.equal(bad.backdrop, 'cream');

  // Legacy v309 / v310 configs auto-migrate to matching character
  const legacyV309 = sanitizeCharacterConfig({ preset: 'preset-sari', aura: 'mint-pulse', backdrop: 'duo-river' });
  assert.equal(legacyV309.character, 'flora');
  assert.equal(legacyV309.skin, 'flora_00_default');
  assert.equal(legacyV309.aura, 'mint-pulse');
  assert.equal(legacyV309.backdrop, 'duo-river');

  const legacyV310 = sanitizeCharacterConfig({ base: 'base-4', backdrop: 'sky-blue' });
  assert.equal(legacyV310.character, 'zoe');
  assert.equal(legacyV310.skin, 'zoe_00_default');
  assert.equal(legacyV310.backdrop, 'sky-blue');
});

test('Character Costumes: hybrid unlock rules (Free, Diamond, XP/Streak, Admin Grant)', () => {
  assert.equal(isCharacterItemUnlocked('skin:tobi_00_default', {}), true);
  assert.equal(isCharacterItemUnlocked('skin:flora_01_kacamata_teal_rok_teal', {}), true);
  assert.equal(isCharacterItemUnlocked('aura:none', {}), true);

  assert.equal(isCharacterItemUnlocked('skin:tobi_13_detektif_trench_coat', { xp: 100, streak: 0 }), false);
  assert.equal(isCharacterItemUnlocked('skin:flora_12_parka_musim_dingin_teal', { xp: 100, streak: 1 }), false);
  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { xp: 999999, streak: 365 }), false);

  assert.equal(isCharacterItemUnlocked('skin:tobi_13_detektif_trench_coat', { xp: 2000 }), true);
  assert.equal(isCharacterItemUnlocked('skin:flora_12_parka_musim_dingin_teal', { streak: 4 }), true);
  assert.equal(isCharacterItemUnlocked('skin:zoe_19_piyama_ungu_awan', { ownedItems: ['skin:zoe_19_piyama_ungu_awan'] }), true);

  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { isAdmin: true }), true);
  assert.equal(isCharacterItemUnlocked('aura:royal-crimson', { grantedItems: ['aura:royal-crimson'] }), true);

  const enforced = enforceUnlockedConfig(
    {
      character: 'tobi',
      skin: 'tobi_13_detektif_trench_coat',
      aura: 'royal-crimson',
      backdrop: 'champion-gold',
    },
    { xp: 0, streak: 0, ownedItems: [], grantedItems: [], isAdmin: false }
  );
  assert.equal(enforced.lockedReasons.length, 3);
  assert.equal(enforced.config.character, 'tobi');
  assert.equal(enforced.config.skin, 'tobi_00_default');
  assert.equal(enforced.config.aura, 'none');
  assert.equal(enforced.config.backdrop, 'cream');
});

test('Character Costumes: atomic Diamond purchase validation', () => {
  const okBuy = validateCharacterPurchase('skin:tobi_13_detektif_trench_coat', { diamonds: 100, ownedItems: [], xp: 0 });
  assert.equal(okBuy.ok, true);
  assert.equal(okBuy.nextDiamonds, 45);

  const lowDia = validateCharacterPurchase('skin:zoe_19_piyama_ungu_awan', { diamonds: 50, ownedItems: [], xp: 0 });
  assert.equal(lowDia.ok, false);
  assert.match(lowDia.error, /Diamond kurang/);

  const excl = validateCharacterPurchase('aura:royal-crimson', { diamonds: 9999, ownedItems: [], xp: 0 });
  assert.equal(excl.ok, false);
  assert.match(excl.error, /eksklusif/i);

  const dup = validateCharacterPurchase('skin:tobi_13_detektif_trench_coat', { diamonds: 500, ownedItems: ['skin:tobi_13_detektif_trench_coat'] });
  assert.equal(dup.ok, false);
});

test('Character Costumes: 5 Admin-Exclusive characters are strictly restricted to Admin only', () => {
  assert.equal(ADMIN_EXCLUSIVE_SKINS.length, 5, 'Must have all 5 Admin-Exclusive characters');
  const expectedNames = ['Jason Duval', 'Arthur Morgan', 'Jimmy Hopkins', 'Carl Johnson', 'Heisenberg'];
  assert.deepEqual(ADMIN_EXCLUSIVE_SKINS.map(s => s.name), expectedNames);

  for (const s of ADMIN_EXCLUSIVE_SKINS) {
    const abs = path.join(ROOT, s.image);
    assert.ok(fs.existsSync(abs), `Missing admin-exclusive PNG: ${s.image}`);
    const hdr = fs.readFileSync(abs).subarray(0, 8);
    assert.deepEqual([...hdr], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `Invalid PNG header: ${s.image}`);

    const key = `skin:${s.id}`;
    // Non-admin blocked even with max XP, streak, owned, and granted
    assert.equal(
      isCharacterItemUnlocked(key, { isAdmin: false, xp: 9999999, streak: 999, ownedItems: [key], grantedItems: [key] }),
      false,
      `${s.name} must stay strictly locked for non-admin`
    );
    // Purchase blocked for everyone
    const buyCheck = validateCharacterPurchase(key, { isAdmin: false, diamonds: 999999 });
    assert.equal(buyCheck.ok, false);
    assert.match(buyCheck.error, /Admin/i);

    // Enforcer resets non-admin attempt back to public default
    const enfNonAdmin = enforceUnlockedConfig(
      { character: 'admin', skin: s.id, aura: 'none', backdrop: 'cream' },
      { isAdmin: false, xp: 9999999, streak: 999, ownedItems: [key], grantedItems: [key] }
    );
    assert.equal(enfNonAdmin.lockedReasons.includes(key), true);
    assert.equal(enfNonAdmin.config.character, 'tobi');
    assert.equal(enfNonAdmin.config.skin, 'tobi_00_default');

    // Admin has full access
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: true }), true);
    const enfAdmin = enforceUnlockedConfig(
      { character: 'admin', skin: s.id, aura: 'royal-crimson', backdrop: 'night-shift' },
      { isAdmin: true }
    );
    assert.equal(enfAdmin.lockedReasons.length, 0);
    assert.equal(enfAdmin.config.character, 'admin');
    assert.equal(enfAdmin.config.skin, s.id);
  }
});

test('Character Costumes: 12 Exclusive premium characters are Diamond-only (no XP/Streak bypass)', () => {
  assert.equal(EXCLUSIVE_SKINS.length, 12, 'Must have all 12 exclusive characters');
  for (const s of EXCLUSIVE_SKINS) {
    const abs = path.join(ROOT, s.image);
    assert.ok(fs.existsSync(abs), `Missing exclusive PNG: ${s.image}`);
    const hdr = fs.readFileSync(abs).subarray(0, 8);
    assert.deepEqual([...hdr], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `Invalid PNG header: ${s.image}`);
    assert.ok(s.price >= 250 && s.price <= 500, `Exclusive skin ${s.name} price ${s.price} should be premium (250-500)`);
    assert.equal(s.reqXp, 0);
    assert.equal(s.reqStreak, 0);

    const key = `skin:${s.id}`;
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: false, xp: 999999, streak: 999, ownedItems: [] }), false);
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: false, ownedItems: [key] }), true);
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: true }), true);

    const lowBuy = validateCharacterPurchase(key, { isAdmin: false, diamonds: s.price - 1 });
    assert.equal(lowBuy.ok, false);
    assert.match(lowBuy.error, /Diamond kurang/);

    const okBuy = validateCharacterPurchase(key, { isAdmin: false, diamonds: s.price + 50 });
    assert.equal(okBuy.ok, true);
    assert.equal(okBuy.nextDiamonds, 50);
  }
});

test('Character Costumes: Donator skins (Lamine Yamal, Invincible) are Grant-only (not buyable, not XP/Streak bypass)', () => {
  assert.equal(DONATOR_SKINS.length, 2);
  assert.deepEqual(DONATOR_SKINS.map(s => s.id), ['don_lamine_yamal', 'don_invincible']);
  assert.deepEqual(DONATOR_SKINS.map(s => s.name), ['Lamine Yamal', 'Invincible']);
  for (const s of DONATOR_SKINS) {
    const abs = path.join(ROOT, s.image);
    assert.ok(fs.existsSync(abs), `Missing donator PNG: ${s.image}`);
    const hdr = fs.readFileSync(abs).subarray(0, 8);
    assert.deepEqual([...hdr], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `Invalid PNG header: ${s.image}`);
    const key = `skin:${s.id}`;
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: false, xp: 999999, streak: 999, ownedItems: [], grantedItems: [] }), false);
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: false, grantedItems: [key] }), true);
    assert.equal(isCharacterItemUnlocked(key, { isAdmin: true }), true);
    const buy = validateCharacterPurchase(key, { isAdmin: false, diamonds: 999999 });
    assert.equal(buy.ok, false);
  }
});

test('Character Costumes: zero !important CSS and complete app/server/DB wiring', () => {
  const css = readRel('css/character-studio.css');
  const html = readRel('app.html');
  const appMjs = readRel('lib/app.mjs');
  const navJs = readRel('js/floating-nav.js');
  const sql = readRel('db/migrations/061_user_character_costumes.sql');

  assert.equal((css.match(/!important/gi) || []).length, 0, 'character-studio.css must use zero !important');
  assert.match(css, /\.char-roster-strip/);
  assert.match(css, /\.char-skin-img/);
  assert.match(html, /css\/character-studio\.css/);
  assert.match(html, /js\/character-studio\.js/);
  assert.match(html, /id="homeCharacterCard"/);
  assert.match(html, /id="profileCharacterCard"/);
  assert.match(appMjs, /\/api\/character/);
  assert.match(appMjs, /\/api\/admin\/character/);
  assert.match(navJs, /\.char-studio-layer/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS user_characters/);
});
