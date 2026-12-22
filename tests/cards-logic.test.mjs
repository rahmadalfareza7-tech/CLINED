import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cleanCardId, cleanCardList, cleanStars, cleanDiamonds, mergeCardStates, canUseBanner, exclusiveBannersForUser, canUseDeco, exclusiveDecosForUser } from '../lib/cards-logic.mjs';

test('cleanCardId accepts valid lowercase card IDs and rejects invalid', () => {
  assert.equal(cleanCardId('Cor'), 'cor');
  assert.equal(cleanCardId(' pulmo_2 '), 'pulmo_2');
  assert.equal(cleanCardId('bad id!'), '');
  assert.equal(cleanCardId(''), '');
});

test('cleanCardList preserves copy counts while deduping identical (id, at) pulls', () => {
  const list = cleanCardList([
    { id: 'cor', at: 1000 },
    { id: 'cor', at: 1000 },
    { id: 'cor', at: 2000 },
    { id: 'bad!', at: 3000 }
  ]);
  assert.deepEqual(list, [
    { id: 'cor', at: 1000 },
    { id: 'cor', at: 2000 }
  ]);
});

test('cleanStars caps star levels between 1 and 5', () => {
  assert.deepEqual(cleanStars({ cor: 9, hepar: 3, pulmo: 0, 'bad!': 4 }), { cor: 5, hepar: 3 });
});

test('cleanDiamonds bounds values to non-negative integers', () => {
  assert.equal(cleanDiamonds(-5), 0);
  assert.equal(cleanDiamonds(42.9), 42);
});

test('mergeCardStates unions cards, takes max stars, and respects merge vs save diamonds', () => {
  const server = {
    diamonds: 10,
    cards: [{ id: 'cor', at: 100 }, { id: 'pulmo', at: 200 }],
    stars: { cor: 3, pulmo: 1 },
    equippedId: 'cor'
  };
  const incoming = {
    diamonds: 4,
    cards: [{ id: 'cor', at: 100 }, { id: 'cor', at: 300 }, { id: 'hepar', at: 400 }],
    stars: { cor: 2, hepar: 4 },
    equippedId: 'hepar'
  };

  const saved = mergeCardStates(server, incoming, 'save');
  assert.equal(saved.diamonds, 4);
  assert.equal(saved.cards.length, 4);
  assert.deepEqual(saved.stars, { cor: 3, pulmo: 1, hepar: 4 });
  assert.equal(saved.equippedId, 'hepar');

  const merged = mergeCardStates(server, incoming, 'merge');
  assert.equal(merged.diamonds, 10);
});

test('mergeCardStates preserves one-time free claim and cosmetic tutorial flags', () => {
  const claimed = mergeCardStates(
    { freeBannerClaimed: true, freeDecoClaimed: false, cosmeticTutorialDone: true },
    { freeBannerClaimed: false, freeDecoClaimed: true, cosmeticTutorialDone: false },
    'save'
  );
  assert.equal(claimed.freeBannerClaimed, true);
  assert.equal(claimed.freeDecoClaimed, true);
  assert.equal(claimed.cosmeticTutorialDone, true);
});

test('personal exclusive banner luuk-helix-nameplate is restricted strictly to @thelazyraccoon', () => {
  assert.equal(canUseBanner('luuk-helix-nameplate', { username: 'thelazyraccoon' }), true);
  assert.equal(canUseBanner('luuk-helix-nameplate', { username: '@TheLazyRaccoon' }), true);
  assert.equal(canUseBanner('luuk-helix-nameplate', { username: 'otheruser', isAdmin: false }), false);
  assert.equal(canUseBanner('luuk-helix-nameplate', { username: 'adminuser', isAdmin: true }), false);
  assert.deepEqual(exclusiveBannersForUser('thelazyraccoon'), ['luuk-helix-nameplate']);
  assert.deepEqual(exclusiveBannersForUser('someoneelse'), []);

  // Other users (even admin) cannot sneak it in via PUT /api/cards
  const blocked = mergeCardStates(
    null,
    { ownedBanners: ['luuk-helix-nameplate', '01-blood-eclipse'], equippedBanner: 'luuk-helix-nameplate' },
    'save',
    { isAdmin: true, username: 'adminuser' }
  );
  assert.deepEqual(blocked.ownedBanners, ['01-blood-eclipse']);
  assert.equal(blocked.equippedBanner, '');

  // Stale offline device merge does not unequip @thelazyraccoon's exclusive banner
  const keptOnMerge = mergeCardStates(
    { ownedBanners: ['luuk-helix-nameplate', '01-blood-eclipse'], equippedBanner: 'luuk-helix-nameplate' },
    { ownedBanners: ['01-blood-eclipse'], equippedBanner: '01-blood-eclipse' },
    'merge',
    { isAdmin: false, username: 'thelazyraccoon' }
  );
  assert.equal(keptOnMerge.equippedBanner, 'luuk-helix-nameplate');
  assert.ok(keptOnMerge.ownedBanners.includes('luuk-helix-nameplate'));

  // Explicit save lets @thelazyraccoon unequip or re-equip freely
  const explicitSave = mergeCardStates(
    { ownedBanners: ['luuk-helix-nameplate', '01-blood-eclipse'], equippedBanner: 'luuk-helix-nameplate' },
    { ownedBanners: ['luuk-helix-nameplate', '01-blood-eclipse'], equippedBanner: '' },
    'save',
    { isAdmin: false, username: 'thelazyraccoon' }
  );
  assert.equal(explicitSave.equippedBanner, '');
  assert.ok(explicitSave.ownedBanners.includes('luuk-helix-nameplate'));
});

test('personal exclusive avatar border crimson-aura-mc is restricted strictly to @lintengbantaibantai and admin', () => {
  assert.equal(canUseDeco('crimson-aura-mc', { username: 'lintengbantaibantai' }), true);
  assert.equal(canUseDeco('crimson-aura-mc', { username: '@LintengBantaiBantai' }), true);
  assert.equal(canUseDeco('crimson-aura-mc', { username: 'adminuser', isAdmin: true }), true);
  assert.equal(canUseDeco('crimson-aura-mc', { username: 'otheruser', isAdmin: false }), false);
  assert.deepEqual(exclusiveDecosForUser('lintengbantaibantai'), ['crimson-aura-mc']);
  assert.deepEqual(exclusiveDecosForUser('adminuser', { isAdmin: true }), ['crimson-aura-mc']);
  assert.deepEqual(exclusiveDecosForUser('someoneelse'), []);

  // Regular non-admin users cannot sneak it in via PUT /api/cards
  const blocked = mergeCardStates(
    null,
    { ownedDecos: ['crimson-aura-mc', '01-cat-ears'], equippedDeco: 'crimson-aura-mc' },
    'save',
    { isAdmin: false, username: 'otheruser' }
  );
  assert.deepEqual(blocked.ownedDecos, ['01-cat-ears']);
  assert.equal(blocked.equippedDeco, '');

  // Admin can access and equip crimson-aura-mc via PUT /api/cards
  const adminAllowed = mergeCardStates(
    null,
    { ownedDecos: ['01-cat-ears'], equippedDeco: 'crimson-aura-mc' },
    'save',
    { isAdmin: true, username: 'adminuser' }
  );
  assert.ok(adminAllowed.ownedDecos.includes('crimson-aura-mc'));
  assert.equal(adminAllowed.equippedDeco, 'crimson-aura-mc');

  // Stale offline device merge does not unequip @lintengbantaibantai's exclusive avatar border
  const keptOnMerge = mergeCardStates(
    { ownedDecos: ['crimson-aura-mc', '01-cat-ears'], equippedDeco: 'crimson-aura-mc' },
    { ownedDecos: ['01-cat-ears'], equippedDeco: '01-cat-ears' },
    'merge',
    { isAdmin: false, username: 'lintengbantaibantai' }
  );
  assert.equal(keptOnMerge.equippedDeco, 'crimson-aura-mc');
  assert.ok(keptOnMerge.ownedDecos.includes('crimson-aura-mc'));

  // Explicit save lets @lintengbantaibantai unequip or re-equip freely
  const explicitSave = mergeCardStates(
    { ownedDecos: ['crimson-aura-mc', '01-cat-ears'], equippedDeco: 'crimson-aura-mc' },
    { ownedDecos: ['crimson-aura-mc', '01-cat-ears'], equippedDeco: '' },
    'save',
    { isAdmin: false, username: 'lintengbantaibantai' }
  );
  assert.equal(explicitSave.equippedDeco, '');
  assert.ok(explicitSave.ownedDecos.includes('crimson-aura-mc'));

  // SVG asset & DB migration exist
  const root = path.resolve(import.meta.dirname, '..');
  assert.ok(fs.existsSync(path.join(root, 'assets/decorations/crimson-aura-mc.svg')));
  assert.ok(fs.existsSync(path.join(root, 'db/migrations/060_exclusive_deco_lintengbantaibantai.sql')));
});

test('mergeCardStates allows admin to equip any valid card while restricting non-admin to owned cards', () => {
  const existing = { cards: [{ id: 'pulmo', at: 100 }], equippedId: 'pulmo' };

  // Admin can equip an unowned card (all catalog cards are unlocked for admin)
  const adminSaved = mergeCardStates(existing, { cards: [{ id: 'pulmo', at: 100 }], equippedId: 'skull' }, 'save', { isAdmin: true });
  assert.equal(adminSaved.equippedId, 'skull');

  // Admin equipped card persists across subsequent saves without equippedId override
  const adminKept = mergeCardStates(adminSaved, { diamonds: 0 }, 'save', { isAdmin: true });
  assert.equal(adminKept.equippedId, 'skull');

  // Regular user cannot equip an unowned card
  const userBlocked = mergeCardStates(existing, { cards: [{ id: 'pulmo', at: 100 }], equippedId: 'skull' }, 'save', { isAdmin: false });
  assert.equal(userBlocked.equippedId, 'pulmo');
});

test('mergeCardStates applies atomic diamondDelta without stale-device overwrites and excludes clined_diamonds_v1 from LWW sync', async () => {
  const { isValidSyncKey } = await import('../lib/sync-merge.mjs');
  assert.equal(isValidSyncKey('clined_diamonds_v1'), false);

  const server = { diamonds: 290, cards: [{ id: 'skull', at: 100 }], stars: { skull: 2 }, equippedId: 'skull' };

  // Stale second device had 12 locally and earned +7 -> sends mode='merge', diamondDelta=+7 -> server becomes 297 (NOT 19!)
  const earned = mergeCardStates(server, { diamonds: 19, diamondDelta: 7, cards: [] }, 'merge');
  assert.equal(earned.diamonds, 297);

  // Stale second device equips a card without spending -> mode='merge', no delta -> keeps server 297
  const equipped = mergeCardStates(earned, { diamonds: 12, equippedId: 'skull' }, 'merge');
  assert.equal(equipped.diamonds, 297);

  // Explicit spend of 25 diamonds -> diamondDelta=-25 -> 297 - 25 = 272 (clamped >= 0)
  const spent = mergeCardStates(equipped, { diamonds: 0, diamondDelta: -25 }, 'merge');
  assert.equal(spent.diamonds, 272);
});

