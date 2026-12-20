/* ============================================================================
   CLINED · Character & Costume System — Modular 62-SVG Catalog & Validation Logic
   - 62 Traced Flat-Vector 500x500 SVG Assets (6 Bases, 10 Hair, 8 Hats,
     6 Glasses, 12 Tops, 10 Bottoms, 10 Shoes) + 6 Auras + 7 Backdrops
   - 6 1-Click Official Default Character Presets (100% Free)
   - Hybrid Unlocks: Free defaults + Diamond purchase OR XP/Streak milestones + Admin Grants
   ============================================================================ */

export const CHARACTER_BASES = Object.freeze([
  { id: 'base-1', name: 'Base 1 · Peach',      svg: 'assets/characters/modular/bases/base-1.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
  { id: 'base-2', name: 'Base 2 · Tinggi',     svg: 'assets/characters/modular/bases/base-2.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
  { id: 'base-3', name: 'Base 3 · Senior',     svg: 'assets/characters/modular/bases/base-3.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
  { id: 'base-4', name: 'Base 4 · Coklat',     svg: 'assets/characters/modular/bases/base-4.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
  { id: 'base-5', name: 'Base 5 · Atletis',    svg: 'assets/characters/modular/bases/base-5.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
  { id: 'base-6', name: 'Base 6 · Sawo Matang', svg: 'assets/characters/modular/bases/base-6.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
]);

export const CHARACTER_HAIRS = Object.freeze([
  { id: 'none',            name: 'Polos (Tanpa Rambut)', svg: null,                                                  free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-spiky',      name: 'Spiky Hitam',          svg: 'assets/characters/modular/hair/hair-spiky.svg',       free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-bob-navy',   name: 'Bob Navy',             svg: 'assets/characters/modular/hair/hair-bob-navy.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-senior',     name: 'Senior Abu',           svg: 'assets/characters/modular/hair/hair-senior.svg',      free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-space-buns', name: 'Space Buns',           svg: 'assets/characters/modular/hair/hair-space-buns.svg',  free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-flat-top',   name: 'Flat-Top',             svg: 'assets/characters/modular/hair/hair-flat-top.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-side-part',  name: 'Belah Samping',        svg: 'assets/characters/modular/hair/hair-side-part.svg',   free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hair-braid',      name: 'Kepang Samping',       svg: 'assets/characters/modular/hair/hair-braid.svg',       free: false, price: 30, reqXp: 400,  reqStreak: 0, exclusive: false },
  { id: 'hair-curly',      name: 'Keriting Afro',        svg: 'assets/characters/modular/hair/hair-curly.svg',       free: false, price: 35, reqXp: 700,  reqStreak: 0, exclusive: false },
  { id: 'hair-wavy-bob',   name: 'Bob Bergelombang',     svg: 'assets/characters/modular/hair/hair-wavy-bob.svg',    free: false, price: 45, reqXp: 0,    reqStreak: 3, exclusive: false },
  { id: 'hair-ponytail',   name: 'Kuncir Tinggi',        svg: 'assets/characters/modular/hair/hair-ponytail.svg',    free: false, price: 55, reqXp: 1500, reqStreak: 0, exclusive: false },
]);

export const CHARACTER_TOPS = Object.freeze([
  { id: 'none',                name: 'Tank Polos',         svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-sweater-yellow',  name: 'Sweater Kuning',     svg: 'assets/characters/modular/tops/top-sweater-yellow.svg',     free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-tee-coral',       name: 'Kaos Coral',         svg: 'assets/characters/modular/tops/top-tee-coral.svg',          free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-sweater-navy',    name: 'Sweater Navy',       svg: 'assets/characters/modular/tops/top-sweater-navy.svg',       free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-sweater-magenta', name: 'Sweater Magenta',    svg: 'assets/characters/modular/tops/top-sweater-magenta.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-tee-red',         name: 'Kaos Merah',         svg: 'assets/characters/modular/tops/top-tee-red.svg',            free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-tee-olive',       name: 'Kaos Olive',         svg: 'assets/characters/modular/tops/top-tee-olive.svg',          free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'top-tee-stripe',      name: 'Kaos Garis Kuning',  svg: 'assets/characters/modular/tops/top-tee-stripe.svg',         free: false, price: 25, reqXp: 300,  reqStreak: 0, exclusive: false },
  { id: 'top-tee-lavender',    name: 'Kaos Lavender',      svg: 'assets/characters/modular/tops/top-tee-lavender.svg',       free: false, price: 30, reqXp: 500,  reqStreak: 0, exclusive: false },
  { id: 'top-polo-blue',       name: 'Polo Biru',          svg: 'assets/characters/modular/tops/top-polo-blue.svg',          free: false, price: 40, reqXp: 900,  reqStreak: 0, exclusive: false },
  { id: 'top-cardigan-teal',   name: 'Kardigan Teal',      svg: 'assets/characters/modular/tops/top-cardigan-teal.svg',      free: false, price: 55, reqXp: 0,    reqStreak: 4, exclusive: false },
  { id: 'top-sweater-pink',    name: 'Sweater Pink',       svg: 'assets/characters/modular/tops/top-sweater-pink.svg',       free: false, price: 60, reqXp: 2000, reqStreak: 0, exclusive: false },
  { id: 'top-hoodie-orange',   name: 'Hoodie Oranye',      svg: 'assets/characters/modular/tops/top-hoodie-orange.svg',      free: false, price: 80, reqXp: 4000, reqStreak: 0, exclusive: false },
]);

export const CHARACTER_BOTTOMS = Object.freeze([
  { id: 'none',             name: 'Celana Polos',        svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-shorts-teal',  name: 'Celana Pendek Teal',  svg: 'assets/characters/modular/bottoms/bot-shorts-teal.svg',     free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-skirt-teal',   name: 'Rok Teal A-Line',     svg: 'assets/characters/modular/bottoms/bot-skirt-teal.svg',      free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-pants-brown',  name: 'Celana Coklat',       svg: 'assets/characters/modular/bottoms/bot-pants-brown.svg',     free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-shorts-denim', name: 'Celana Denim',        svg: 'assets/characters/modular/bottoms/bot-shorts-denim.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-shorts-black', name: 'Celana Pendek Hitam', svg: 'assets/characters/modular/bottoms/bot-shorts-black.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-pants-cuffed', name: 'Celana Lipat Abu',    svg: 'assets/characters/modular/bottoms/bot-pants-cuffed.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'bot-jeans-navy',   name: 'Jeans Navy',          svg: 'assets/characters/modular/bottoms/bot-jeans-navy.svg',      free: false, price: 30, reqXp: 450,  reqStreak: 0, exclusive: false },
  { id: 'bot-shorts-khaki', name: 'Cargo Khaki',         svg: 'assets/characters/modular/bottoms/bot-shorts-khaki.svg',    free: false, price: 40, reqXp: 1000, reqStreak: 0, exclusive: false },
  { id: 'bot-skirt-pink',   name: 'Rok Lipit Pink',      svg: 'assets/characters/modular/bottoms/bot-skirt-pink.svg',      free: false, price: 50, reqXp: 0,    reqStreak: 3, exclusive: false },
  { id: 'bot-pants-purple', name: 'Celana Ungu',         svg: 'assets/characters/modular/bottoms/bot-pants-purple.svg',    free: false, price: 65, reqXp: 2500, reqStreak: 0, exclusive: false },
]);

export const CHARACTER_SHOES = Object.freeze([
  { id: 'none',              name: 'Sepatu Polos',    svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-blue',         name: 'Sneakers Biru',   svg: 'assets/characters/modular/shoes/shoe-blue.svg',             free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-pink-flat',    name: 'Flat Pink',       svg: 'assets/characters/modular/shoes/shoe-pink-flat.svg',        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-brown',        name: 'Pantofel Coklat', svg: 'assets/characters/modular/shoes/shoe-brown.svg',            free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-pink-sneaker', name: 'Sneakers Pink',   svg: 'assets/characters/modular/shoes/shoe-pink-sneaker.svg',     free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-white-red',    name: 'Sneakers Putih',  svg: 'assets/characters/modular/shoes/shoe-white-red.svg',        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-dark-flat',    name: 'Flat Hitam',      svg: 'assets/characters/modular/shoes/shoe-dark-flat.svg',        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'shoe-white-slip',   name: 'Slip-On Putih',   svg: 'assets/characters/modular/shoes/shoe-white-slip.svg',       free: false, price: 25, reqXp: 350,  reqStreak: 0, exclusive: false },
  { id: 'shoe-yellow',       name: 'Sneakers Kuning', svg: 'assets/characters/modular/shoes/shoe-yellow.svg',           free: false, price: 40, reqXp: 1100, reqStreak: 0, exclusive: false },
  { id: 'shoe-red-high',     name: 'High-Top Merah',  svg: 'assets/characters/modular/shoes/shoe-red-high.svg',         free: false, price: 60, reqXp: 0,    reqStreak: 5, exclusive: false },
  { id: 'shoe-boots',        name: 'Boots Gelap',     svg: 'assets/characters/modular/shoes/shoe-boots.svg',            free: false, price: 75, reqXp: 3500, reqStreak: 0, exclusive: false },
]);

export const CHARACTER_GLASSES = Object.freeze([
  { id: 'none',           name: 'Tanpa Kacamata', svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'glasses-black',  name: 'Kotak Hitam',    svg: 'assets/characters/modular/glasses/glasses-black.svg',       free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'glasses-teal',   name: 'Bulat Teal',     svg: 'assets/characters/modular/glasses/glasses-teal.svg',        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'glasses-brown',  name: 'Klasik Coklat',  svg: 'assets/characters/modular/glasses/glasses-brown.svg',       free: false, price: 25, reqXp: 400,  reqStreak: 0, exclusive: false },
  { id: 'glasses-purple', name: 'Bulat Ungu',     svg: 'assets/characters/modular/glasses/glasses-purple.svg',      free: false, price: 35, reqXp: 900,  reqStreak: 0, exclusive: false },
  { id: 'glasses-red',    name: 'Retro Merah',    svg: 'assets/characters/modular/glasses/glasses-red.svg',         free: false, price: 45, reqXp: 0,    reqStreak: 4, exclusive: false },
  { id: 'glasses-sun',    name: 'Kacamata Hitam', svg: 'assets/characters/modular/glasses/glasses-sun.svg',         free: false, price: 65, reqXp: 3000, reqStreak: 0, exclusive: false },
]);

export const CHARACTER_HATS = Object.freeze([
  { id: 'none',             name: 'Tanpa Topi',      svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hat-headband',     name: 'Headband Sport',  svg: 'assets/characters/modular/hats/hat-headband.svg',           free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
  { id: 'hat-cap-teal',     name: 'Topi Teal',       svg: 'assets/characters/modular/hats/hat-cap-teal.svg',           free: false, price: 30, reqXp: 500,  reqStreak: 0, exclusive: false },
  { id: 'hat-cap-navy',     name: 'Topi Navy',       svg: 'assets/characters/modular/hats/hat-cap-navy.svg',           free: false, price: 35, reqXp: 800,  reqStreak: 0, exclusive: false },
  { id: 'hat-visor-coral',  name: 'Visor Coral',     svg: 'assets/characters/modular/hats/hat-visor-coral.svg',        free: false, price: 40, reqXp: 0,    reqStreak: 3, exclusive: false },
  { id: 'hat-beanie-gold',  name: 'Kupluk Kuning',   svg: 'assets/characters/modular/hats/hat-beanie-gold.svg',        free: false, price: 50, reqXp: 1500, reqStreak: 0, exclusive: false },
  { id: 'hat-bucket-pink',  name: 'Bucket Hat Pink', svg: 'assets/characters/modular/hats/hat-bucket-pink.svg',        free: false, price: 60, reqXp: 0,    reqStreak: 5, exclusive: false },
  { id: 'hat-beret-green',  name: 'Baret Hijau',     svg: 'assets/characters/modular/hats/hat-beret-green.svg',        free: false, price: 75, reqXp: 3500, reqStreak: 0, exclusive: false },
  { id: 'hat-beret-purple', name: 'Baret Ungu',      svg: 'assets/characters/modular/hats/hat-beret-purple.svg',       free: false, price: 95, reqXp: 6000, reqStreak: 0, exclusive: false },
]);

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

export const CHARACTER_PRESETS = Object.freeze([
  {
    id: 'preset-budi',
    name: 'Karakter 1',
    subtitle: 'Sweater Kuning',
    image: 'assets/characters/default-1-kuning.png',
    config: {
      preset: 'preset-budi',
      base: 'base-1',
      hair: 'hair-spiky',
      top: 'top-sweater-yellow',
      bottom: 'bot-shorts-teal',
      shoe: 'shoe-blue',
      glasses: 'none',
      hat: 'none',
      aura: 'none',
      backdrop: 'cream',
    },
  },
  {
    id: 'preset-sari',
    name: 'Karakter 2',
    subtitle: 'Bob Navy',
    image: 'assets/characters/default-2-bob-navy.png',
    config: {
      preset: 'preset-sari',
      base: 'base-2',
      hair: 'hair-bob-navy',
      top: 'top-tee-coral',
      bottom: 'bot-skirt-teal',
      shoe: 'shoe-pink-flat',
      glasses: 'none',
      hat: 'none',
      aura: 'none',
      backdrop: 'cream',
    },
  },
  {
    id: 'preset-hadi',
    name: 'Karakter 3',
    subtitle: 'Prof. Senior',
    image: 'assets/characters/default-3-senior.png',
    config: {
      preset: 'preset-hadi',
      base: 'base-3',
      hair: 'hair-senior',
      top: 'top-sweater-navy',
      bottom: 'bot-pants-brown',
      shoe: 'shoe-brown',
      glasses: 'none',
      hat: 'none',
      aura: 'none',
      backdrop: 'cream',
    },
  },
  {
    id: 'preset-nadia',
    name: 'Karakter 4',
    subtitle: 'Space Buns',
    image: 'assets/characters/default-4-space-buns.png',
    config: {
      preset: 'preset-nadia',
      base: 'base-4',
      hair: 'hair-space-buns',
      top: 'top-sweater-magenta',
      bottom: 'bot-shorts-denim',
      shoe: 'shoe-pink-sneaker',
      glasses: 'none',
      hat: 'none',
      aura: 'none',
      backdrop: 'cream',
    },
  },
  {
    id: 'preset-raka',
    name: 'Karakter 5',
    subtitle: 'Kaos Merah',
    image: 'assets/characters/default-5-atletis.png',
    config: {
      preset: 'preset-raka',
      base: 'base-5',
      hair: 'hair-flat-top',
      top: 'top-tee-red',
      bottom: 'bot-shorts-black',
      shoe: 'shoe-white-red',
      glasses: 'none',
      hat: 'none',
      aura: 'none',
      backdrop: 'cream',
    },
  },
  {
    id: 'preset-ayu',
    name: 'Karakter 6',
    subtitle: 'Kaos Olive',
    image: 'assets/characters/default-6-side-part.png',
    config: {
      preset: 'preset-ayu',
      base: 'base-6',
      hair: 'hair-side-part',
      top: 'top-tee-olive',
      bottom: 'bot-pants-cuffed',
      shoe: 'shoe-dark-flat',
      glasses: 'none',
      hat: 'none',
      aura: 'none',
      backdrop: 'cream',
    },
  },
]);

export const DEFAULT_CHARACTER_CONFIG = Object.freeze({ ...CHARACTER_PRESETS[0].config });

const PRESET_MAP = new Map(CHARACTER_PRESETS.map(x => [x.id, x]));
const BASE_MAP = new Map(CHARACTER_BASES.map(x => [x.id, x]));
const HAIR_MAP = new Map(CHARACTER_HAIRS.map(x => [x.id, x]));
const TOP_MAP = new Map(CHARACTER_TOPS.map(x => [x.id, x]));
const BOTTOM_MAP = new Map(CHARACTER_BOTTOMS.map(x => [x.id, x]));
const SHOE_MAP = new Map(CHARACTER_SHOES.map(x => [x.id, x]));
const GLASSES_MAP = new Map(CHARACTER_GLASSES.map(x => [x.id, x]));
const HAT_MAP = new Map(CHARACTER_HATS.map(x => [x.id, x]));
const AURA_MAP = new Map(CHARACTER_AURAS.map(x => [x.id, x]));
const BACKDROP_MAP = new Map(CHARACTER_BACKDROPS.map(x => [x.id, x]));

export const ALL_LOCKABLE_ITEMS = new Map([
  ...CHARACTER_HAIRS.map(x => [`hair:${x.id}`, { ...x, category: 'hair', itemKey: `hair:${x.id}` }]),
  ...CHARACTER_TOPS.map(x => [`top:${x.id}`, { ...x, category: 'top', itemKey: `top:${x.id}` }]),
  ...CHARACTER_BOTTOMS.map(x => [`bottom:${x.id}`, { ...x, category: 'bottom', itemKey: `bottom:${x.id}` }]),
  ...CHARACTER_SHOES.map(x => [`shoe:${x.id}`, { ...x, category: 'shoe', itemKey: `shoe:${x.id}` }]),
  ...CHARACTER_GLASSES.map(x => [`glasses:${x.id}`, { ...x, category: 'glasses', itemKey: `glasses:${x.id}` }]),
  ...CHARACTER_HATS.map(x => [`hat:${x.id}`, { ...x, category: 'hat', itemKey: `hat:${x.id}` }]),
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
  const presetObj = PRESET_MAP.get(src.preset) || CHARACTER_PRESETS[0];
  const fallback = presetObj.config;

  // Backward compatibility for legacy v309 accessory field
  let legacyGlasses = null;
  if (src.glasses === undefined && typeof src.accessory === 'string') {
    if (src.accessory === 'sunglasses') legacyGlasses = 'glasses-sun';
    else if (src.accessory === 'glasses-round') legacyGlasses = 'glasses-teal';
  }

  return {
    preset: presetObj.id,
    base: BASE_MAP.has(src.base) ? src.base : fallback.base,
    hair: HAIR_MAP.has(src.hair) ? src.hair : (src.hair === undefined ? fallback.hair : 'none'),
    top: TOP_MAP.has(src.top) ? src.top : (src.top === undefined ? fallback.top : 'none'),
    bottom: BOTTOM_MAP.has(src.bottom) ? src.bottom : (src.bottom === undefined ? fallback.bottom : 'none'),
    shoe: SHOE_MAP.has(src.shoe) ? src.shoe : (src.shoe === undefined ? fallback.shoe : 'none'),
    glasses: GLASSES_MAP.has(src.glasses) ? src.glasses : (legacyGlasses || 'none'),
    hat: HAT_MAP.has(src.hat) ? src.hat : 'none',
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

const LOCKED_SLOTS = [
  ['hair', 'none'],
  ['top', 'none'],
  ['bottom', 'none'],
  ['shoe', 'none'],
  ['glasses', 'none'],
  ['hat', 'none'],
  ['aura', 'none'],
  ['backdrop', 'cream'],
];

export function enforceUnlockedConfig(rawConfig, ctx = {}) {
  const cfg = sanitizeCharacterConfig(rawConfig);
  const lockedReasons = [];
  for (const [slot, fallback] of LOCKED_SLOTS) {
    const key = `${slot}:${cfg[slot]}`;
    if (!isCharacterItemUnlocked(key, ctx)) {
      lockedReasons.push(key);
      cfg[slot] = fallback;
    }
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
