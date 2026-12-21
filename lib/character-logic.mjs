/* ============================================================================
   CLINED · Character & Costume System — 6 Characters × 21 Variations (126 Skins)
   - Reads assets/characters/skins/manifest.json as single source of truth
   - 6 Characters (Tobi, Flora, Opa, Zoe, Kai, Maya), each with:
       • 1 Default + 2 Starter Casual skins FREE (18 free skins total)
       • 8 Casual skins + 10 Profession/Season/Activity skins via Diamond OR XP/Streak
   - Plus 6 Auras (incl. Admin-exclusive Royal Crimson) & 7 Backdrops
   ============================================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MANIFEST_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../assets/characters/skins/manifest.json'
);

const CHAR_META = Object.freeze({
  tobi:  { shortName: 'Tobi',  subtitle: 'Rambut Spiky',   legacyPreset: 'preset-budi',  legacyBase: 'base-1', accent: '#F59E0B' },
  flora: { shortName: 'Flora', subtitle: 'Bob Navy',       legacyPreset: 'preset-sari',  legacyBase: 'base-2', accent: '#14B8A6' },
  opa:   { shortName: 'Opa',   subtitle: 'Kakek Berkumis', legacyPreset: 'preset-hadi',  legacyBase: 'base-3', accent: '#6366F1' },
  zoe:   { shortName: 'Zoe',   subtitle: 'Cepol Ganda',    legacyPreset: 'preset-nadia', legacyBase: 'base-4', accent: '#EC4899' },
  kai:   { shortName: 'Kai',   subtitle: 'Flat-Top',       legacyPreset: 'preset-raka',  legacyBase: 'base-5', accent: '#EF4444' },
  maya:  { shortName: 'Maya',  subtitle: 'Belah Samping',  legacyPreset: 'preset-ayu',   legacyBase: 'base-6', accent: '#84CC16' },
});

const SKIN_TIERS = Object.freeze({
  0:  { free: true,  price: 0,   reqXp: 0,    reqStreak: 0 },
  1:  { free: true,  price: 0,   reqXp: 0,    reqStreak: 0 },
  2:  { free: true,  price: 0,   reqXp: 0,    reqStreak: 0 },
  3:  { free: false, price: 20,  reqXp: 250,  reqStreak: 0 },
  4:  { free: false, price: 25,  reqXp: 450,  reqStreak: 0 },
  5:  { free: false, price: 30,  reqXp: 0,    reqStreak: 2 },
  6:  { free: false, price: 35,  reqXp: 750,  reqStreak: 0 },
  7:  { free: false, price: 40,  reqXp: 1100, reqStreak: 0 },
  8:  { free: false, price: 45,  reqXp: 0,    reqStreak: 3 },
  9:  { free: false, price: 50,  reqXp: 1600, reqStreak: 0 },
  10: { free: false, price: 55,  reqXp: 2200, reqStreak: 0 },
  11: { free: false, price: 45,  reqXp: 1200, reqStreak: 0 },
  12: { free: false, price: 50,  reqXp: 0,    reqStreak: 4 },
  13: { free: false, price: 55,  reqXp: 2000, reqStreak: 0 },
  14: { free: false, price: 60,  reqXp: 2800, reqStreak: 0 },
  15: { free: false, price: 65,  reqXp: 0,    reqStreak: 5 },
  16: { free: false, price: 70,  reqXp: 3600, reqStreak: 0 },
  17: { free: false, price: 80,  reqXp: 4800, reqStreak: 0 },
  18: { free: false, price: 90,  reqXp: 0,    reqStreak: 7 },
  19: { free: false, price: 100, reqXp: 6500, reqStreak: 0 },
  20: { free: false, price: 120, reqXp: 9000, reqStreak: 0 },
});

function formatSlugLabel(slug) {
  return String(slug || '')
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function buildCharacterRoster() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  return Object.freeze(
    manifest.characters.map(ch => {
      const meta = CHAR_META[ch.id] || { shortName: ch.id, subtitle: '', accent: '#1CB0F6', legacyPreset: '', legacyBase: '' };
      const defaultId = `${ch.id}_00_default`;
      const skins = Object.freeze([
        Object.freeze({
          id: defaultId,
          character: ch.id,
          index: 0,
          set: 0,
          name: 'Default',
          image: `assets/characters/skins/${ch.default}`,
          ...SKIN_TIERS[0],
          exclusive: false,
        }),
        ...ch.variations.map(v => {
          const idx = Number(v.index);
          const tier = SKIN_TIERS[idx] || SKIN_TIERS[10];
          const skinId = path.basename(v.file, '.png');
          return Object.freeze({
            id: skinId,
            character: ch.id,
            index: idx,
            set: Number(v.set) || 1,
            name: formatSlugLabel(v.slug),
            image: `assets/characters/skins/${v.file}`,
            ...tier,
            exclusive: false,
          });
        }),
      ]);
      return Object.freeze({
        id: ch.id,
        name: meta.shortName,
        fullName: ch.name,
        subtitle: meta.subtitle,
        accent: meta.accent,
        legacyPreset: meta.legacyPreset,
        legacyBase: meta.legacyBase,
        defaultSkin: defaultId,
        defaultImage: `assets/characters/skins/${ch.default}`,
        skins,
      });
    })
  );
}

export const CHARACTER_ROSTER = buildCharacterRoster();
export const CHARACTER_SKINS = Object.freeze(CHARACTER_ROSTER.flatMap(c => c.skins));

export const EXCLUSIVE_SKINS = Object.freeze([
  Object.freeze({ id: 'exc_pete_farmer',     character: 'exclusive', index: 1,  set: 98, name: 'Pete',              image: 'assets/characters/skins/08_exclusive/exc_pete_farmer.png',     free: false, price: 250, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_dr_yulje',        character: 'exclusive', index: 2,  set: 98, name: 'Oh Yi-young',       image: 'assets/characters/skins/08_exclusive/exc_dr_yulje.png',        free: false, price: 260, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_karina',          character: 'exclusive', index: 3,  set: 98, name: 'Karina',            image: 'assets/characters/skins/08_exclusive/exc_karina.png',          free: false, price: 280, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_lewis_hamilton',  character: 'exclusive', index: 4,  set: 98, name: 'Lewis Hamilton',    image: 'assets/characters/skins/08_exclusive/exc_lewis_hamilton.png',  free: false, price: 380, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_max_verstappen',  character: 'exclusive', index: 5,  set: 98, name: 'Max Verstappen',    image: 'assets/characters/skins/08_exclusive/exc_max_verstappen.png',  free: false, price: 380, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_charles_leclerc', character: 'exclusive', index: 6,  set: 98, name: 'Charles Leclerc',   image: 'assets/characters/skins/08_exclusive/exc_charles_leclerc.png', free: false, price: 380, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_minato',          character: 'exclusive', index: 7,  set: 98, name: 'Minato',            image: 'assets/characters/skins/08_exclusive/exc_minato.png',          free: false, price: 400, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_luffy',           character: 'exclusive', index: 8,  set: 98, name: 'Luffy',             image: 'assets/characters/skins/08_exclusive/exc_luffy.png',           free: false, price: 420, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_dante',           character: 'exclusive', index: 9,  set: 98, name: 'Dante',             image: 'assets/characters/skins/08_exclusive/exc_dante.png',           free: false, price: 420, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_itachi',          character: 'exclusive', index: 10, set: 98, name: 'Itachi',            image: 'assets/characters/skins/08_exclusive/exc_itachi.png',          free: false, price: 450, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_kratos',          character: 'exclusive', index: 11, set: 98, name: 'Kratos',            image: 'assets/characters/skins/08_exclusive/exc_kratos.png',          free: false, price: 480, reqXp: 0, reqStreak: 0, exclusive: true }),
  Object.freeze({ id: 'exc_naruto_sixpaths', character: 'exclusive', index: 12, set: 98, name: 'Naruto Six Paths',  image: 'assets/characters/skins/08_exclusive/exc_naruto_sixpaths.png', free: false, price: 500, reqXp: 0, reqStreak: 0, exclusive: true }),
]);

export const EXCLUSIVE_CHARACTER_GROUP = Object.freeze({
  id: 'exclusive',
  name: 'Eksklusif',
  fullName: 'Koleksi Karakter Eksklusif',
  subtitle: 'Premium · 12',
  accent: '#D97706',
  defaultSkin: 'exc_naruto_sixpaths',
  defaultImage: 'assets/characters/skins/08_exclusive/exc_naruto_sixpaths.png',
  skins: EXCLUSIVE_SKINS,
});

export const DONATOR_SKINS = Object.freeze([
  Object.freeze({ id: 'don_lamine_yamal', character: 'donator', index: 1, set: 97, name: 'Lamine Yamal', image: 'assets/characters/skins/09_donator/don_lamine_yamal.png', free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, donorOnly: true }),
  Object.freeze({ id: 'don_invincible',   character: 'donator', index: 2, set: 97, name: 'Invincible',   image: 'assets/characters/skins/09_donator/don_invincible.png',   free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, donorOnly: true }),
]);

export const DONATOR_CHARACTER_GROUP = Object.freeze({
  id: 'donator',
  name: 'Donator',
  fullName: 'Karakter Khusus Donator',
  subtitle: 'Khusus Donator',
  accent: '#7C3AED',
  donorOnly: true,
  defaultSkin: 'don_lamine_yamal',
  defaultImage: 'assets/characters/skins/09_donator/don_lamine_yamal.png',
  skins: DONATOR_SKINS,
});

export const ADMIN_EXCLUSIVE_SKINS = Object.freeze([
  Object.freeze({ id: 'admin_jason_duval',   character: 'admin', index: 1, set: 99, name: 'Jason Duval',   image: 'assets/characters/skins/07_admin_exclusive/admin_jason_duval.png',   free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true }),
  Object.freeze({ id: 'admin_arthur_morgan', character: 'admin', index: 2, set: 99, name: 'Arthur Morgan', image: 'assets/characters/skins/07_admin_exclusive/admin_arthur_morgan.png', free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true }),
  Object.freeze({ id: 'admin_jimmy_hopkins', character: 'admin', index: 3, set: 99, name: 'Jimmy Hopkins', image: 'assets/characters/skins/07_admin_exclusive/admin_jimmy_hopkins.png', free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true }),
  Object.freeze({ id: 'admin_carl_johnson',  character: 'admin', index: 4, set: 99, name: 'Carl Johnson',  image: 'assets/characters/skins/07_admin_exclusive/admin_carl_johnson.png',  free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true }),
  Object.freeze({ id: 'admin_heisenberg',    character: 'admin', index: 5, set: 99, name: 'Heisenberg',    image: 'assets/characters/skins/07_admin_exclusive/admin_heisenberg.png',    free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true }),
]);

export const ADMIN_CHARACTER_GROUP = Object.freeze({
  id: 'admin',
  name: 'Admin',
  fullName: 'Karakter Eksklusif Admin',
  subtitle: 'Khusus Admin',
  accent: '#DC2626',
  adminOnly: true,
  defaultSkin: 'admin_jason_duval',
  defaultImage: 'assets/characters/skins/07_admin_exclusive/admin_jason_duval.png',
  skins: ADMIN_EXCLUSIVE_SKINS,
});

export const ALL_CHARACTER_SKINS = Object.freeze([...CHARACTER_SKINS, ...EXCLUSIVE_SKINS, ...DONATOR_SKINS, ...ADMIN_EXCLUSIVE_SKINS]);

export const CHARACTER_AURAS = Object.freeze([
  { id: 'none',          name: 'Tanpa Aura',         tier: 'default',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false },
  { id: 'mint-pulse',    name: 'Aura Klinik Mint',   tier: 'rare',      free: false, price: 40,  reqXp: 500,   reqStreak: 0, exclusive: false },
  { id: 'streak-flame',  name: 'Aura Api Streak',    tier: 'rare',      free: false, price: 60,  reqXp: 0,     reqStreak: 3, exclusive: false },
  { id: 'star-sparkle',  name: 'Bintang Prestasi',   tier: 'epic',      free: false, price: 95,  reqXp: 3000,  reqStreak: 0, exclusive: false },
  { id: 'chief-gold',    name: 'Cincin Chief Emas',  tier: 'legend',    free: false, price: 180, reqXp: 20000, reqStreak: 0, exclusive: false },
  { id: 'royal-crimson', name: 'Royal Crimson Aura', tier: 'exclusive', free: false, price: 0,   reqXp: 0,     reqStreak: 0, exclusive: true  },
]);

export const CHARACTER_BACKDROPS = Object.freeze([
  { id: 'cream',         name: 'Krem Hangat',    tier: 'default', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#FFF8EE', accent: '#F2E7D5' },
  { id: 'clinic-mint',   name: 'Klinik Cerah',   tier: 'default', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#E8FBF5', accent: '#C6F1E3' },
  { id: 'sky-blue',      name: 'Langit Biru',    tier: 'default', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#E3F5FF', accent: '#BDE4FC' },
  { id: 'or-teal',       name: 'Ruang Operasi',  tier: 'rare',    free: false, price: 35,  reqXp: 800,   reqStreak: 0, exclusive: false, bg: '#D6F4F0', accent: '#99E0D7' },
  { id: 'duo-river',     name: 'Sungai BLOK',    tier: 'rare',    free: false, price: 55,  reqXp: 0,     reqStreak: 4, exclusive: false, bg: '#DCF7C7', accent: '#8CE052' },
  { id: 'night-shift',   name: 'Jaga Malam',     tier: 'epic',    free: false, price: 70,  reqXp: 0,     reqStreak: 7, exclusive: false, bg: '#112A42', accent: '#1F4B6E' },
  { id: 'champion-gold', name: 'Podium Emas',    tier: 'legend',  free: false, price: 120, reqXp: 20000, reqStreak: 0, exclusive: false, bg: '#FFF3C4', accent: '#F7C648' },
]);

export const DEFAULT_CHARACTER_CONFIG = Object.freeze({
  character: CHARACTER_ROSTER[0].id,
  skin: CHARACTER_ROSTER[0].defaultSkin,
  aura: 'none',
  backdrop: 'cream',
});

const CHAR_MAP = new Map([...CHARACTER_ROSTER, EXCLUSIVE_CHARACTER_GROUP, DONATOR_CHARACTER_GROUP, ADMIN_CHARACTER_GROUP].map(c => [c.id, c]));
const SKIN_MAP = new Map(ALL_CHARACTER_SKINS.map(s => [s.id, s]));
const AURA_MAP = new Map(CHARACTER_AURAS.map(x => [x.id, x]));
const BACKDROP_MAP = new Map(CHARACTER_BACKDROPS.map(x => [x.id, x]));

const LEGACY_TO_CHAR = new Map();
for (const c of CHARACTER_ROSTER) {
  if (c.legacyPreset) LEGACY_TO_CHAR.set(c.legacyPreset, c.id);
  if (c.legacyBase) LEGACY_TO_CHAR.set(c.legacyBase, c.id);
}

export const ALL_LOCKABLE_ITEMS = new Map([
  ...ALL_CHARACTER_SKINS.map(s => [`skin:${s.id}`, { ...s, category: 'skin', itemKey: `skin:${s.id}` }]),
  ...CHARACTER_AURAS.map(x => [`aura:${x.id}`, { ...x, category: 'aura', itemKey: `aura:${x.id}` }]),
  ...CHARACTER_BACKDROPS.map(x => [`backdrop:${x.id}`, { ...x, category: 'backdrop', itemKey: `backdrop:${x.id}` }]),
]);

export function getCatalogItem(itemKey) {
  return ALL_LOCKABLE_ITEMS.get(String(itemKey || '')) || null;
}

export function cleanItemKeyList(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const k = String(raw || '').trim();
    if (!ALL_LOCKABLE_ITEMS.has(k) || seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}

export function sanitizeCharacterConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  let charId = CHAR_MAP.has(src.character) ? src.character : null;
  if (!charId && src.base && LEGACY_TO_CHAR.has(src.base)) charId = LEGACY_TO_CHAR.get(src.base);
  if (!charId && src.preset && LEGACY_TO_CHAR.has(src.preset)) charId = LEGACY_TO_CHAR.get(src.preset);

  let skinObj = SKIN_MAP.get(src.skin) || null;
  if (skinObj) {
    charId = skinObj.character;
  } else {
    const ch = CHAR_MAP.get(charId) || CHARACTER_ROSTER[0];
    charId = ch.id;
    skinObj = SKIN_MAP.get(ch.defaultSkin);
  }

  return {
    character: charId,
    skin: skinObj.id,
    aura: AURA_MAP.has(src.aura) ? src.aura : 'none',
    backdrop: BACKDROP_MAP.has(src.backdrop) ? src.backdrop : 'cream',
  };
}

export function isCharacterItemUnlocked(itemKey, ctx = {}) {
  const item = getCatalogItem(itemKey);
  if (!item) return false;
  if (item.adminOnly) return Boolean(ctx.isAdmin);
  if (item.free) return true;
  if (ctx.isAdmin) return true;

  const owned = new Set(cleanItemKeyList(ctx.ownedItems));
  const granted = new Set(cleanItemKeyList(ctx.grantedItems));
  if (owned.has(item.itemKey) || granted.has(item.itemKey)) return true;

  const xp = Math.max(0, Number(ctx.xp) || 0);
  const streak = Math.max(0, Number(ctx.streak) || 0);
  if (item.reqXp > 0 && xp >= item.reqXp) return true;
  if (item.reqStreak > 0 && streak >= item.reqStreak) return true;
  return false;
}

export function enforceUnlockedConfig(rawConfig, ctx = {}) {
  const cfg = sanitizeCharacterConfig(rawConfig);
  const lockedReasons = [];

  if (!isCharacterItemUnlocked(`skin:${cfg.skin}`, ctx)) {
    lockedReasons.push(`skin:${cfg.skin}`);
    const ch = (cfg.character === 'admin' && !ctx.isAdmin)
      ? CHARACTER_ROSTER[0]
      : (CHAR_MAP.get(cfg.character) || CHARACTER_ROSTER[0]);
    cfg.character = ch.id;
    cfg.skin = ch.defaultSkin;
  }
  if (!isCharacterItemUnlocked(`aura:${cfg.aura}`, ctx)) {
    lockedReasons.push(`aura:${cfg.aura}`);
    cfg.aura = 'none';
  }
  if (!isCharacterItemUnlocked(`backdrop:${cfg.backdrop}`, ctx)) {
    lockedReasons.push(`backdrop:${cfg.backdrop}`);
    cfg.backdrop = 'cream';
  }
  return { config: cfg, lockedReasons };
}

export function validateCharacterPurchase(itemKey, ctx = {}) {
  const item = getCatalogItem(itemKey);
  if (!item) return { ok: false, error: 'Item tidak ditemukan.' };
  if (item.adminOnly) return { ok: false, error: 'Karakter eksklusif ini hanya bisa diakses oleh Admin.' };
  if (item.free) return { ok: false, error: 'Item ini sudah gratis dan langsung terbuka.' };
  if (isCharacterItemUnlocked(item.itemKey, ctx)) return { ok: false, error: 'Item ini sudah kamu miliki.' };
  if (!(item.price > 0)) {
    return { ok: false, error: 'Item eksklusif ini tidak dijual dengan Diamond.' };
  }
  const diamonds = Math.max(0, Math.floor(Number(ctx.diamonds) || 0));
  if (diamonds < item.price) {
    return { ok: false, error: `Diamond kurang (butuh ${item.price} 💎, kamu punya ${diamonds} 💎).` };
  }
  return { ok: true, item, nextDiamonds: diamonds - item.price };
}

export function deterministicDefaultPresetForUser(seedStr) {
  const s = String(seedStr || '');
  if (!s) return { ...DEFAULT_CHARACTER_CONFIG };
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  }
  const ch = CHARACTER_ROSTER[Math.abs(hash) % CHARACTER_ROSTER.length];
  return {
    character: ch.id,
    skin: ch.defaultSkin,
    aura: 'none',
    backdrop: 'cream',
  };
}
