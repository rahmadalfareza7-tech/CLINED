/* ============================================================================
   CLINED · Character & Costume System — Shared Catalog & Validation Logic
   - 6 Faithful Default Characters (Duolingo 2D Flat-Vector Style)
   - Modular Layers: Skin, Hair/Hijab + Color, Facial, Outfit, Accessory, Backdrop
   - Hybrid Unlocks: Free defaults + Diamond purchase OR XP/Streak milestones + Admin Grants
   ============================================================================ */

export const CHARACTER_SKIN_TONES = Object.freeze([
  { id: 'peach',        name: 'Cerah',      hex: '#F5BA95', shade: '#E5A179', ear: '#E9A780' },
  { id: 'light-tan',    name: 'Kuning Langsat', hex: '#E9AA78', shade: '#D69462', ear: '#DD9C6B' },
  { id: 'golden',       name: 'Sawo Muda',  hex: '#E5A163', shade: '#CF8A4E', ear: '#D69256' },
  { id: 'medium-brown', name: 'Sawo Matang', hex: '#C77960', shade: '#B1644C', ear: '#BA6C54' },
  { id: 'warm-brown',   name: 'Coklat Hangat', hex: '#BE7B64', shade: '#A7654F', ear: '#B06E58' },
  { id: 'deep-brown',   name: 'Coklat Gelap', hex: '#8D553D', shade: '#76432D', ear: '#7E4A34' },
]);

export const CHARACTER_HAIR_COLORS = Object.freeze([
  { id: 'charcoal', name: 'Hitam Arang', hex: '#262A30', shade: '#1A1D22' },
  { id: 'navy',     name: 'Biru Navy',   hex: '#183B66', shade: '#102949' },
  { id: 'silver',   name: 'Abu Senior',  hex: '#929EA9', shade: '#76828E' },
  { id: 'espresso', name: 'Coklat Tua',  hex: '#4A3022', shade: '#352015' },
  { id: 'chestnut', name: 'Kastanye',    hex: '#7C472B', shade: '#60341D' },
  { id: 'auburn',   name: 'Merah Bata',  hex: '#A8422B', shade: '#87311E' },
  { id: 'teal',     name: 'Hijab / Teal', hex: '#199A8E', shade: '#127A70' },
]);

export const CHARACTER_HAIR_STYLES = Object.freeze([
  { id: 'spiky',      name: 'Spiky',       free: true },
  { id: 'bob',        name: 'Bob Klasik',  free: true },
  { id: 'senior',     name: 'Senior Rapi', free: true },
  { id: 'space-buns', name: 'Space Buns',  free: true },
  { id: 'flat-top',   name: 'Flat-Top',    free: true },
  { id: 'side-part',  name: 'Belah Samping', free: true },
  { id: 'hijab',      name: 'Hijab Medis', free: true },
  { id: 'curly',      name: 'Keriting',    free: true },
]);

export const CHARACTER_FACIAL_STYLES = Object.freeze([
  { id: 'none',     name: 'Polos',       free: true },
  { id: 'mustache', name: 'Kumis Prof.', free: true },
  { id: 'blush',    name: 'Pipi Merona', free: true },
]);

export const CHARACTER_OUTFITS = Object.freeze([
  // 6 Exact Default Outfits from Reference + 1 Free Koas Coat
  { id: 'sweater-yellow',   name: 'Sweater Kuning',    tier: 'default',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #1' },
  { id: 'coral-skirt',      name: 'Atasan Coral & Rok', tier: 'default',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #2' },
  { id: 'sweater-indigo',   name: 'Sweater Prof. Indigo', tier: 'default', free: true, price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #3' },
  { id: 'magenta-denim',    name: 'Kaos Magenta Denim', tier: 'default',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #4' },
  { id: 'red-sport',        name: 'Kaos Merah Atletis', tier: 'default',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #5' },
  { id: 'olive-cuffed',     name: 'Kaos Olive Kasual',  tier: 'default',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #6' },
  { id: 'koas-white',       name: 'Jas Koas Putih',     tier: 'clinical', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Gratis FK' },

  // Rare / Clinical Costumes (Diamond OR XP/Streak milestone)
  { id: 'scrub-bedah',      name: 'Scrub Bedah Teal',   tier: 'rare',     free: false, price: 40,  reqXp: 500,   reqStreak: 0, exclusive: false, tag: 'Bedah' },
  { id: 'scrub-igd',        name: 'Scrub IGD Crimson',  tier: 'rare',     free: false, price: 60,  reqXp: 0,     reqStreak: 3, exclusive: false, tag: 'IGD' },
  { id: 'hoodie-clined',    name: 'Hoodie CLINED',      tier: 'rare',     free: false, price: 75,  reqXp: 0,     reqStreak: 7, exclusive: false, tag: 'Streak' },
  { id: 'dokter-spesialis', name: 'Jas Spesialis',      tier: 'epic',     free: false, price: 90,  reqXp: 2500,  reqStreak: 0, exclusive: false, tag: 'Spesialis' },
  { id: 'batik-fk',         name: 'Batik Nusantara FK', tier: 'epic',     free: false, price: 110, reqXp: 5000,  reqStreak: 0, exclusive: false, tag: 'Nusantara' },
  { id: 'apd-hazmat',       name: 'APD Hazmat Lv.3',    tier: 'epic',     free: false, price: 140, reqXp: 10000, reqStreak: 0, exclusive: false, tag: 'Isolasi' },
  { id: 'chief-gold',       name: 'Jubah Chief Emas',   tier: 'legend',   free: false, price: 220, reqXp: 25000, reqStreak: 0, exclusive: false, tag: 'Legend' },

  // Exclusive Admin / Grantable Costume
  { id: 'royal-crimson',    name: 'Jas Royal Crimson',  tier: 'exclusive', free: false, price: 0,  reqXp: 0,     reqStreak: 0, exclusive: true,  tag: 'Eksklusif' },
]);

export const CHARACTER_ACCESSORIES = Object.freeze([
  { id: 'none',          name: 'Tanpa Aksesoris',  tier: 'default',   free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
  { id: 'stethoscope',   name: 'Stetoskop Klasik', tier: 'clinical',  free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
  { id: 'glasses-round', name: 'Kacamata Bulat',   tier: 'default',   free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
  { id: 'mask-med',      name: 'Masker Medis',     tier: 'rare',      free: false, price: 25,  reqXp: 300,    reqStreak: 0, exclusive: false },
  { id: 'head-mirror',   name: 'Head Mirror THT',  tier: 'rare',      free: false, price: 45,  reqXp: 1200,   reqStreak: 0, exclusive: false },
  { id: 'coffee-night',  name: 'Kopi Jaga Malam',  tier: 'rare',      free: false, price: 50,  reqXp: 0,      reqStreak: 5, exclusive: false },
  { id: 'sunglasses',    name: 'Kacamata Hitam',   tier: 'epic',      free: false, price: 65,  reqXp: 3500,   reqStreak: 0, exclusive: false },
  { id: 'crown-champ',   name: 'Mahkota Juara',    tier: 'legend',    free: false, price: 150, reqXp: 15000,  reqStreak: 0, exclusive: false },
  { id: 'halo-legend',   name: 'Halo Legenda',     tier: 'exclusive', free: false, price: 0,   reqXp: 100000, reqStreak: 0, exclusive: true  },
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

/**
 * 6 Exact Default Character Presets matching the reference illustration 1:1.
 */
export const CHARACTER_PRESETS = Object.freeze([
  {
    id: 'preset-budi',
    name: 'Kuning',
    subtitle: 'Sweater & Celana Teal',
    config: { preset: 'preset-budi', body: 'stocky', skin: 'light-tan', hair: 'spiky', hairColor: 'charcoal', facial: 'none', outfit: 'sweater-yellow', accessory: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-sari',
    name: 'Bob Navy',
    subtitle: 'Coral & Rok Teal',
    config: { preset: 'preset-sari', body: 'slim', skin: 'peach', hair: 'bob', hairColor: 'navy', facial: 'none', outfit: 'coral-skirt', accessory: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-hadi',
    name: 'Prof. Senior',
    subtitle: 'Sweater Indigo & Kumis',
    config: { preset: 'preset-hadi', body: 'senior', skin: 'peach', hair: 'senior', hairColor: 'silver', facial: 'mustache', outfit: 'sweater-indigo', accessory: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-nadia',
    name: 'Space Buns',
    subtitle: 'Magenta & Denim',
    config: { preset: 'preset-nadia', body: 'petite', skin: 'warm-brown', hair: 'space-buns', hairColor: 'charcoal', facial: 'none', outfit: 'magenta-denim', accessory: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-raka',
    name: 'Atletis',
    subtitle: 'Flat-Top & Kaos Merah',
    config: { preset: 'preset-raka', body: 'athletic', skin: 'medium-brown', hair: 'flat-top', hairColor: 'charcoal', facial: 'none', outfit: 'red-sport', accessory: 'none', backdrop: 'cream' },
  },
  {
    id: 'preset-ayu',
    name: 'Side-Part',
    subtitle: 'Kaos Olive & Celana Lipat',
    config: { preset: 'preset-ayu', body: 'petite', skin: 'golden', hair: 'side-part', hairColor: 'charcoal', facial: 'none', outfit: 'olive-cuffed', accessory: 'none', backdrop: 'cream' },
  },
]);

export const DEFAULT_CHARACTER_CONFIG = Object.freeze({ ...CHARACTER_PRESETS[0].config });

const VALID_BODIES = new Set(['stocky', 'slim', 'senior', 'petite', 'athletic']);
const VALID_SKINS = new Set(CHARACTER_SKIN_TONES.map(x => x.id));
const VALID_HAIR = new Set(CHARACTER_HAIR_STYLES.map(x => x.id));
const VALID_HAIR_COLORS = new Set(CHARACTER_HAIR_COLORS.map(x => x.id));
const VALID_FACIAL = new Set(CHARACTER_FACIAL_STYLES.map(x => x.id));
const VALID_PRESETS = new Set(CHARACTER_PRESETS.map(x => x.id));

const OUTFIT_MAP = new Map(CHARACTER_OUTFITS.map(x => [x.id, x]));
const ACCESSORY_MAP = new Map(CHARACTER_ACCESSORIES.map(x => [x.id, x]));
const BACKDROP_MAP = new Map(CHARACTER_BACKDROPS.map(x => [x.id, x]));

export const ALL_LOCKABLE_ITEMS = new Map([
  ...CHARACTER_OUTFITS.map(x => [`outfit:${x.id}`, { ...x, category: 'outfit', itemKey: `outfit:${x.id}` }]),
  ...CHARACTER_ACCESSORIES.map(x => [`accessory:${x.id}`, { ...x, category: 'accessory', itemKey: `accessory:${x.id}` }]),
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
  const presetObj = CHARACTER_PRESETS.find(p => p.id === preset) || CHARACTER_PRESETS[0];
  const base = presetObj.config;
  return {
    preset,
    body: VALID_BODIES.has(src.body) ? src.body : base.body,
    skin: VALID_SKINS.has(src.skin) ? src.skin : base.skin,
    hair: VALID_HAIR.has(src.hair) ? src.hair : base.hair,
    hairColor: VALID_HAIR_COLORS.has(src.hairColor) ? src.hairColor : base.hairColor,
    facial: VALID_FACIAL.has(src.facial) ? src.facial : base.facial,
    outfit: OUTFIT_MAP.has(src.outfit) ? src.outfit : base.outfit,
    accessory: ACCESSORY_MAP.has(src.accessory) ? src.accessory : base.accessory,
    backdrop: BACKDROP_MAP.has(src.backdrop) ? src.backdrop : base.backdrop,
  };
}

/**
 * Evaluate whether a lockable item (`outfit:...`, `accessory:...`, `backdrop:...`) is unlocked for a user.
 */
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

/**
 * Enforce unlock rules on a config: any locked slot falls back safely to its default free value.
 */
export function enforceUnlockedConfig(rawConfig, ctx = {}) {
  const cfg = sanitizeCharacterConfig(rawConfig);
  const lockedReasons = [];
  if (!isCharacterItemUnlocked(`outfit:${cfg.outfit}`, ctx)) {
    lockedReasons.push(`outfit:${cfg.outfit}`);
    cfg.outfit = DEFAULT_CHARACTER_CONFIG.outfit;
  }
  if (!isCharacterItemUnlocked(`accessory:${cfg.accessory}`, ctx)) {
    lockedReasons.push(`accessory:${cfg.accessory}`);
    cfg.accessory = 'none';
  }
  if (!isCharacterItemUnlocked(`backdrop:${cfg.backdrop}`, ctx)) {
    lockedReasons.push(`backdrop:${cfg.backdrop}`);
    cfg.backdrop = 'cream';
  }
  return { config: cfg, lockedReasons };
}

/**
 * Validate whether an item can be purchased with Diamonds.
 */
export function validateCharacterPurchase(itemKey, ctx = {}) {
  const item = getCatalogItem(itemKey);
  if (!item) return { ok: false, error: 'Item kostum tidak ditemukan.' };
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
  if (!s) return CHARACTER_PRESETS[0].config;
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % CHARACTER_PRESETS.length;
  return { ...CHARACTER_PRESETS[idx].config };
}
