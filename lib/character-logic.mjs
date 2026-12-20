/* ============================================================================
   CLINED · Character & Costume System — Shared Catalog & Validation Logic
   - 6 Official Default Characters (Real Transparent PNG Assets — Untouched!)
   - Calibrated Accessory Overlays, Auras, & Backdrops
   - Hybrid Unlocks: Free defaults + Diamond purchase OR XP/Streak milestones + Admin Grants
   ============================================================================ */

export const CHARACTER_PRESETS = Object.freeze([
  {
    id: 'preset-budi',
    name: 'Karakter 1',
    subtitle: 'Sweater Kuning',
    image: 'assets/characters/default-1-kuning.png',
    anchors: { topY: 144, eyeCy: 323, eyeW: 158, neckY: 432, handX: 582, handY: 682 },
    config: { preset: 'preset-budi', accessory: 'none', aura: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-sari',
    name: 'Karakter 2',
    subtitle: 'Bob Navy',
    image: 'assets/characters/default-2-bob-navy.png',
    anchors: { topY: 140, eyeCy: 264, eyeW: 118, neckY: 400, handX: 522, handY: 646 },
    config: { preset: 'preset-sari', accessory: 'none', aura: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-hadi',
    name: 'Karakter 3',
    subtitle: 'Prof. Senior',
    image: 'assets/characters/default-3-senior.png',
    anchors: { topY: 132, eyeCy: 270, eyeW: 110, neckY: 386, handX: 512, handY: 636 },
    config: { preset: 'preset-hadi', accessory: 'none', aura: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-nadia',
    name: 'Karakter 4',
    subtitle: 'Space Buns',
    image: 'assets/characters/default-4-space-buns.png',
    anchors: { topY: 108, eyeCy: 305, eyeW: 148, neckY: 440, handX: 530, handY: 706 },
    config: { preset: 'preset-nadia', accessory: 'none', aura: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-raka',
    name: 'Karakter 5',
    subtitle: 'Kaos Merah',
    image: 'assets/characters/default-5-atletis.png',
    anchors: { topY: 104, eyeCy: 257, eyeW: 128, neckY: 412, handX: 546, handY: 678 },
    config: { preset: 'preset-raka', accessory: 'none', aura: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-ayu',
    name: 'Karakter 6',
    subtitle: 'Kaos Olive',
    image: 'assets/characters/default-6-side-part.png',
    anchors: { topY: 104, eyeCy: 284, eyeW: 152, neckY: 416, handX: 534, handY: 686 },
    config: { preset: 'preset-ayu', accessory: 'none', aura: 'none', backdrop: 'cream' },
  },
]);

export const CHARACTER_ACCESSORIES = Object.freeze([
  { id: 'none',          name: 'Original (Polos)', tier: 'default',   free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
  { id: 'stethoscope',   name: 'Stetoskop Klasik', tier: 'clinical',  free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
  { id: 'glasses-round', name: 'Kacamata Bulat',   tier: 'default',   free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
  { id: 'mask-med',      name: 'Masker Medis',     tier: 'rare',      free: false, price: 25,  reqXp: 300,    reqStreak: 0, exclusive: false },
  { id: 'head-mirror',   name: 'Head Mirror THT',  tier: 'rare',      free: false, price: 45,  reqXp: 1200,   reqStreak: 0, exclusive: false },
  { id: 'coffee-night',  name: 'Kopi Jaga Malam',  tier: 'rare',      free: false, price: 50,  reqXp: 0,      reqStreak: 5, exclusive: false },
  { id: 'sunglasses',    name: 'Kacamata Hitam',   tier: 'epic',      free: false, price: 65,  reqXp: 3500,   reqStreak: 0, exclusive: false },
  { id: 'crown-champ',   name: 'Mahkota Juara',    tier: 'legend',    free: false, price: 150, reqXp: 15000,  reqStreak: 0, exclusive: false },
  { id: 'halo-legend',   name: 'Halo Legenda',     tier: 'exclusive', free: false, price: 0,   reqXp: 100000, reqStreak: 0, exclusive: true  },
]);

export const CHARACTER_AURAS = Object.freeze([
  { id: 'none',          name: 'Tanpa Aura',        tier: 'default',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false },
  { id: 'mint-pulse',    name: 'Aura Klinik Mint',  tier: 'rare',      free: false, price: 40,  reqXp: 500,   reqStreak: 0, exclusive: false },
  { id: 'streak-flame',  name: 'Aura Api Streak',   tier: 'rare',      free: false, price: 60,  reqXp: 0,     reqStreak: 3, exclusive: false },
  { id: 'star-sparkle',  name: 'Bintang Prestasi',  tier: 'epic',      free: false, price: 95,  reqXp: 3000,  reqStreak: 0, exclusive: false },
  { id: 'chief-gold',    name: 'Cincin Chief Emas', tier: 'legend',    free: false, price: 180, reqXp: 20000, reqStreak: 0, exclusive: false },
  { id: 'royal-crimson', name: 'Royal Crimson Aura', tier: 'exclusive', free: false, price: 0,  reqXp: 0,     reqStreak: 0, exclusive: true  },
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

export const DEFAULT_CHARACTER_CONFIG = Object.freeze({ ...CHARACTER_PRESETS[0].config });

const VALID_PRESETS = new Set(CHARACTER_PRESETS.map(x => x.id));
const ACCESSORY_MAP = new Map(CHARACTER_ACCESSORIES.map(x => [x.id, x]));
const AURA_MAP = new Map(CHARACTER_AURAS.map(x => [x.id, x]));
const BACKDROP_MAP = new Map(CHARACTER_BACKDROPS.map(x => [x.id, x]));

export const ALL_LOCKABLE_ITEMS = new Map([
  ...CHARACTER_ACCESSORIES.map(x => [`accessory:${x.id}`, { ...x, category: 'accessory', itemKey: `accessory:${x.id}` }]),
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
  const preset = VALID_PRESETS.has(src.preset) ? src.preset : DEFAULT_CHARACTER_CONFIG.preset;
  return {
    preset,
    accessory: ACCESSORY_MAP.has(src.accessory) ? src.accessory : 'none',
    aura: AURA_MAP.has(src.aura) ? src.aura : 'none',
    backdrop: BACKDROP_MAP.has(src.backdrop) ? src.backdrop : 'cream',
  };
}

export function isCharacterItemUnlocked(itemKey, ctx = {}) {
  const item = getCatalogItem(itemKey);
  if (!item) return false;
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
  if (!isCharacterItemUnlocked(`accessory:${cfg.accessory}`, ctx)) {
    lockedReasons.push(`accessory:${cfg.accessory}`);
    cfg.accessory = 'none';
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
  if (item.free) return { ok: false, error: 'Item ini sudah gratis dan langsung terbuka.' };
  if (isCharacterItemUnlocked(item.itemKey, ctx)) return { ok: false, error: 'Item ini sudah kamu miliki.' };
  if (item.exclusive || !(item.price > 0)) {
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
  if (!s) return { ...CHARACTER_PRESETS[0].config };
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % CHARACTER_PRESETS.length;
  return { ...CHARACTER_PRESETS[idx].config };
}
