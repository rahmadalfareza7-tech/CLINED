/* ============================================================================
   CLINED · Character & Costume Studio (Modular 62-SVG Layered Avatar Builder)
   - 62 Traced Flat-Vector 500x500 SVG Layers (6 Bases, 10 Hair, 8 Hats,
     6 Glasses, 12 Tops, 10 Bottoms, 10 Shoes) + 6 Auras + 7 Backdrops
   - Strict z-index stack:
       0: backdrop, 1: aura, 2: base, 3: shoes, 4: bottoms, 5: tops,
       6: hair, 7: glasses, 8: hats
   - 6 1-Click Default Character Presets (100% Free) + Mix & Match Wardrobe
   - Hybrid Unlocks: Free defaults + Diamond purchase OR XP/Streak + Admin Grant
   - Displays on Home (#homeCharacterCard) & Profile (#profileCharacterCard)
   ============================================================================ */
(function initClinedCharacterStudio() {
  'use strict';

  const LS_KEY = 'clined_character_studio_v3';

  const BASES = [
    { id: 'base-1', name: 'Base 1 · Peach',       svg: 'assets/characters/modular/bases/base-1.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
    { id: 'base-2', name: 'Base 2 · Tinggi',      svg: 'assets/characters/modular/bases/base-2.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
    { id: 'base-3', name: 'Base 3 · Senior',      svg: 'assets/characters/modular/bases/base-3.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
    { id: 'base-4', name: 'Base 4 · Coklat',      svg: 'assets/characters/modular/bases/base-4.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
    { id: 'base-5', name: 'Base 5 · Atletis',     svg: 'assets/characters/modular/bases/base-5.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
    { id: 'base-6', name: 'Base 6 · Sawo Matang', svg: 'assets/characters/modular/bases/base-6.svg', free: true, price: 0, reqXp: 0, reqStreak: 0, exclusive: false },
  ];

  const HAIRS = [
    { id: 'none',            name: 'Polos',            svg: null,                                                  free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-spiky',      name: 'Spiky Hitam',      svg: 'assets/characters/modular/hair/hair-spiky.svg',       free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-bob-navy',   name: 'Bob Navy',         svg: 'assets/characters/modular/hair/hair-bob-navy.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-senior',     name: 'Senior Abu',       svg: 'assets/characters/modular/hair/hair-senior.svg',      free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-space-buns', name: 'Space Buns',       svg: 'assets/characters/modular/hair/hair-space-buns.svg',  free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-flat-top',   name: 'Flat-Top',         svg: 'assets/characters/modular/hair/hair-flat-top.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-side-part',  name: 'Belah Samping',    svg: 'assets/characters/modular/hair/hair-side-part.svg',   free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hair-braid',      name: 'Kepang Samping',   svg: 'assets/characters/modular/hair/hair-braid.svg',       free: false, price: 30, reqXp: 400,  reqStreak: 0, exclusive: false },
    { id: 'hair-curly',      name: 'Keriting Afro',    svg: 'assets/characters/modular/hair/hair-curly.svg',       free: false, price: 35, reqXp: 700,  reqStreak: 0, exclusive: false },
    { id: 'hair-wavy-bob',   name: 'Bob Bergelombang', svg: 'assets/characters/modular/hair/hair-wavy-bob.svg',    free: false, price: 45, reqXp: 0,    reqStreak: 3, exclusive: false },
    { id: 'hair-ponytail',   name: 'Kuncir Tinggi',    svg: 'assets/characters/modular/hair/hair-ponytail.svg',    free: false, price: 55, reqXp: 1500, reqStreak: 0, exclusive: false },
  ];

  const TOPS = [
    { id: 'none',                name: 'Tank Polos',        svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-sweater-yellow',  name: 'Sweater Kuning',    svg: 'assets/characters/modular/tops/top-sweater-yellow.svg',     free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-tee-coral',       name: 'Kaos Coral',        svg: 'assets/characters/modular/tops/top-tee-coral.svg',          free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-sweater-navy',    name: 'Sweater Navy',      svg: 'assets/characters/modular/tops/top-sweater-navy.svg',       free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-sweater-magenta', name: 'Sweater Magenta',   svg: 'assets/characters/modular/tops/top-sweater-magenta.svg',    free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-tee-red',         name: 'Kaos Merah',        svg: 'assets/characters/modular/tops/top-tee-red.svg',            free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-tee-olive',       name: 'Kaos Olive',        svg: 'assets/characters/modular/tops/top-tee-olive.svg',          free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'top-tee-stripe',      name: 'Kaos Garis Kuning', svg: 'assets/characters/modular/tops/top-tee-stripe.svg',         free: false, price: 25, reqXp: 300,  reqStreak: 0, exclusive: false },
    { id: 'top-tee-lavender',    name: 'Kaos Lavender',     svg: 'assets/characters/modular/tops/top-tee-lavender.svg',       free: false, price: 30, reqXp: 500,  reqStreak: 0, exclusive: false },
    { id: 'top-polo-blue',       name: 'Polo Biru',         svg: 'assets/characters/modular/tops/top-polo-blue.svg',          free: false, price: 40, reqXp: 900,  reqStreak: 0, exclusive: false },
    { id: 'top-cardigan-teal',   name: 'Kardigan Teal',     svg: 'assets/characters/modular/tops/top-cardigan-teal.svg',      free: false, price: 55, reqXp: 0,    reqStreak: 4, exclusive: false },
    { id: 'top-sweater-pink',    name: 'Sweater Pink',      svg: 'assets/characters/modular/tops/top-sweater-pink.svg',       free: false, price: 60, reqXp: 2000, reqStreak: 0, exclusive: false },
    { id: 'top-hoodie-orange',   name: 'Hoodie Oranye',     svg: 'assets/characters/modular/tops/top-hoodie-orange.svg',      free: false, price: 80, reqXp: 4000, reqStreak: 0, exclusive: false },
  ];

  const BOTTOMS = [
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
  ];

  const SHOES = [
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
  ];

  const GLASSES = [
    { id: 'none',           name: 'Tanpa Kacamata', svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'glasses-black',  name: 'Kotak Hitam',    svg: 'assets/characters/modular/glasses/glasses-black.svg',       free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'glasses-teal',   name: 'Bulat Teal',     svg: 'assets/characters/modular/glasses/glasses-teal.svg',        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'glasses-brown',  name: 'Klasik Coklat',  svg: 'assets/characters/modular/glasses/glasses-brown.svg',       free: false, price: 25, reqXp: 400,  reqStreak: 0, exclusive: false },
    { id: 'glasses-purple', name: 'Bulat Ungu',     svg: 'assets/characters/modular/glasses/glasses-purple.svg',      free: false, price: 35, reqXp: 900,  reqStreak: 0, exclusive: false },
    { id: 'glasses-red',    name: 'Retro Merah',    svg: 'assets/characters/modular/glasses/glasses-red.svg',         free: false, price: 45, reqXp: 0,    reqStreak: 4, exclusive: false },
    { id: 'glasses-sun',    name: 'Kacamata Hitam', svg: 'assets/characters/modular/glasses/glasses-sun.svg',         free: false, price: 65, reqXp: 3000, reqStreak: 0, exclusive: false },
  ];

  const HATS = [
    { id: 'none',             name: 'Tanpa Topi',      svg: null,                                                        free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hat-headband',     name: 'Headband Sport',  svg: 'assets/characters/modular/hats/hat-headband.svg',           free: true,  price: 0,  reqXp: 0,    reqStreak: 0, exclusive: false },
    { id: 'hat-cap-teal',     name: 'Topi Teal',       svg: 'assets/characters/modular/hats/hat-cap-teal.svg',           free: false, price: 30, reqXp: 500,  reqStreak: 0, exclusive: false },
    { id: 'hat-cap-navy',     name: 'Topi Navy',       svg: 'assets/characters/modular/hats/hat-cap-navy.svg',           free: false, price: 35, reqXp: 800,  reqStreak: 0, exclusive: false },
    { id: 'hat-visor-coral',  name: 'Visor Coral',     svg: 'assets/characters/modular/hats/hat-visor-coral.svg',        free: false, price: 40, reqXp: 0,    reqStreak: 3, exclusive: false },
    { id: 'hat-beanie-gold',  name: 'Kupluk Kuning',   svg: 'assets/characters/modular/hats/hat-beanie-gold.svg',        free: false, price: 50, reqXp: 1500, reqStreak: 0, exclusive: false },
    { id: 'hat-bucket-pink',  name: 'Bucket Hat Pink', svg: 'assets/characters/modular/hats/hat-bucket-pink.svg',        free: false, price: 60, reqXp: 0,    reqStreak: 5, exclusive: false },
    { id: 'hat-beret-green',  name: 'Baret Hijau',     svg: 'assets/characters/modular/hats/hat-beret-green.svg',        free: false, price: 75, reqXp: 3500, reqStreak: 0, exclusive: false },
    { id: 'hat-beret-purple', name: 'Baret Ungu',      svg: 'assets/characters/modular/hats/hat-beret-purple.svg',       free: false, price: 95, reqXp: 6000, reqStreak: 0, exclusive: false },
  ];

  const AURAS = [
    { id: 'none',          name: 'Tanpa Aura',         free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false },
    { id: 'mint-pulse',    name: 'Aura Klinik Mint',   free: false, price: 40,  reqXp: 500,   reqStreak: 0, exclusive: false },
    { id: 'streak-flame',  name: 'Aura Api Streak',    free: false, price: 60,  reqXp: 0,     reqStreak: 3, exclusive: false },
    { id: 'star-sparkle',  name: 'Bintang Prestasi',   free: false, price: 95,  reqXp: 3000,  reqStreak: 0, exclusive: false },
    { id: 'chief-gold',    name: 'Cincin Chief Emas',  free: false, price: 180, reqXp: 20000, reqStreak: 0, exclusive: false },
    { id: 'royal-crimson', name: 'Royal Crimson Aura', free: false, price: 0,   reqXp: 0,     reqStreak: 0, exclusive: true  },
  ];

  const BACKDROPS = [
    { id: 'cream',         name: 'Krem Hangat',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#FFF8EE', accent: '#F2E7D5' },
    { id: 'clinic-mint',   name: 'Klinik Cerah',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#E8FBF5', accent: '#C6F1E3' },
    { id: 'sky-blue',      name: 'Langit Biru',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#E3F5FF', accent: '#BDE4FC' },
    { id: 'or-teal',       name: 'Ruang Operasi', free: false, price: 35,  reqXp: 800,   reqStreak: 0, exclusive: false, bg: '#D6F4F0', accent: '#99E0D7' },
    { id: 'duo-river',     name: 'Sungai BLOK',   free: false, price: 55,  reqXp: 0,     reqStreak: 4, exclusive: false, bg: '#DCF7C7', accent: '#8CE052' },
    { id: 'night-shift',   name: 'Jaga Malam',    free: false, price: 70,  reqXp: 0,     reqStreak: 7, exclusive: false, bg: '#112A42', accent: '#1F4B6E' },
    { id: 'champion-gold', name: 'Podium Emas',   free: false, price: 120, reqXp: 20000, reqStreak: 0, exclusive: false, bg: '#FFF3C4', accent: '#F7C648' },
  ];

  const PRESETS = [
    {
      id: 'preset-budi',
      name: 'Karakter 1',
      subtitle: 'Sweater Kuning',
      config: { preset: 'preset-budi', base: 'base-1', hair: 'hair-spiky', top: 'top-sweater-yellow', bottom: 'bot-shorts-teal', shoe: 'shoe-blue', glasses: 'none', hat: 'none', aura: 'none', backdrop: 'cream' },
    },
    {
      id: 'preset-sari',
      name: 'Karakter 2',
      subtitle: 'Bob Navy',
      config: { preset: 'preset-sari', base: 'base-2', hair: 'hair-bob-navy', top: 'top-tee-coral', bottom: 'bot-skirt-teal', shoe: 'shoe-pink-flat', glasses: 'none', hat: 'none', aura: 'none', backdrop: 'cream' },
    },
    {
      id: 'preset-hadi',
      name: 'Karakter 3',
      subtitle: 'Prof. Senior',
      config: { preset: 'preset-hadi', base: 'base-3', hair: 'hair-senior', top: 'top-sweater-navy', bottom: 'bot-pants-brown', shoe: 'shoe-brown', glasses: 'none', hat: 'none', aura: 'none', backdrop: 'cream' },
    },
    {
      id: 'preset-nadia',
      name: 'Karakter 4',
      subtitle: 'Space Buns',
      config: { preset: 'preset-nadia', base: 'base-4', hair: 'hair-space-buns', top: 'top-sweater-magenta', bottom: 'bot-shorts-denim', shoe: 'shoe-pink-sneaker', glasses: 'none', hat: 'none', aura: 'none', backdrop: 'cream' },
    },
    {
      id: 'preset-raka',
      name: 'Karakter 5',
      subtitle: 'Kaos Merah',
      config: { preset: 'preset-raka', base: 'base-5', hair: 'hair-flat-top', top: 'top-tee-red', bottom: 'bot-shorts-black', shoe: 'shoe-white-red', glasses: 'none', hat: 'none', aura: 'none', backdrop: 'cream' },
    },
    {
      id: 'preset-ayu',
      name: 'Karakter 6',
      subtitle: 'Kaos Olive',
      config: { preset: 'preset-ayu', base: 'base-6', hair: 'hair-side-part', top: 'top-tee-olive', bottom: 'bot-pants-cuffed', shoe: 'shoe-dark-flat', glasses: 'none', hat: 'none', aura: 'none', backdrop: 'cream' },
    },
  ];

  // Per-base anatomical fit calibration on the 1:1 500x500 modular SVG canvas
  const BASE_FIT = {
    'base-1': {
      hair:    'translateY(3.6%) scale(0.96, 0.94)',
      hat:     'translateY(7.8%) scale(0.95)',
      glasses: 'translateY(9.0%) scale(0.90)',
      top:     'translateY(4.4%) scale(1.22, 1.06)',
      bottom:  'translateY(4.6%) scale(1.16, 1.06)',
      shoe:    'translateY(0.2%) scale(0.86)',
    },
    'base-2': {
      hair:    'translateY(-4.4%) scale(0.90)',
      hat:     'translateY(-2.4%) scale(0.88)',
      glasses: 'translateY(-1.8%) scale(0.84)',
      top:     'translateY(-1.6%) scale(0.90, 0.96)',
      bottom:  'translateY(-2.4%) scale(0.96, 1.05)',
      shoe:    'translateY(0.4%) scale(0.82)',
    },
    'base-3': {
      hair:    'translateY(1.8%) scale(0.95)',
      hat:     'translateY(4.6%) scale(0.92)',
      glasses: 'translateY(3.6%) scale(0.86)',
      top:     'translateY(1.8%) scale(1.24, 1.08)',
      bottom:  'translateY(1.6%) scale(1.18, 1.06)',
      shoe:    'translateY(0.4%) scale(1.02)',
    },
    'base-4': {
      hair:    'translateY(1.6%) scale(0.92)',
      hat:     'translateY(5.0%) scale(0.90)',
      glasses: 'translateY(2.6%) scale(0.84)',
      top:     'translateY(3.0%) scale(0.96, 0.98)',
      bottom:  'translateY(2.4%) scale(0.96, 1.02)',
      shoe:    'translateY(0.2%) scale(0.84)',
    },
    'base-5': {
      hair:    'translateY(-2.4%) scale(0.96)',
      hat:     'translateY(1.2%) scale(0.94)',
      glasses: 'translateY(-0.6%) scale(0.88)',
      top:     'translateY(-1.6%) scale(1.10, 1.04)',
      bottom:  'translateY(-1.8%) scale(1.08, 1.04)',
      shoe:    'translateY(0.2%) scale(0.94)',
    },
    'base-6': {
      hair:    'translateY(1.4%) scale(0.92)',
      hat:     'translateY(4.4%) scale(0.90)',
      glasses: 'translateY(2.4%) scale(0.85)',
      top:     'translateY(2.6%) scale(0.98, 0.98)',
      bottom:  'translateY(2.4%) scale(0.98, 1.02)',
      shoe:    'translateY(0.2%) scale(0.86)',
    },
  };

  // Thumbnail zoom-crop framing per modular slot (centers the isolated item on the 500x500 frame)
  const THUMB_ZOOM = {
    base:    'scale(1.06)',
    hair:    'scale(2.15) translateY(16%)',
    hat:     'scale(2.35) translateY(29%)',
    glasses: 'scale(2.55) translateY(13%)',
    top:     'scale(2.15) translateY(-10%)',
    bottom:  'scale(2.15) translateY(-27%)',
    shoe:    'scale(2.55) translateY(-38%)',
  };

  const PRESET_MAP = new Map(PRESETS.map(x => [x.id, x]));
  const BASE_MAP = new Map(BASES.map(x => [x.id, x]));
  const HAIR_MAP = new Map(HAIRS.map(x => [x.id, x]));
  const TOP_MAP = new Map(TOPS.map(x => [x.id, x]));
  const BOTTOM_MAP = new Map(BOTTOMS.map(x => [x.id, x]));
  const SHOE_MAP = new Map(SHOES.map(x => [x.id, x]));
  const GLASSES_MAP = new Map(GLASSES.map(x => [x.id, x]));
  const HAT_MAP = new Map(HATS.map(x => [x.id, x]));
  const AURA_MAP = new Map(AURAS.map(x => [x.id, x]));
  const BACKDROP_MAP = new Map(BACKDROPS.map(x => [x.id, x]));

  const SLOT_CATALOGS = {
    base:     { list: BASES,     map: BASE_MAP,     title: 'Pilih Base Karakter (6 Gratis)',    lockable: false },
    hair:     { list: HAIRS,     map: HAIR_MAP,     title: 'Rambut Modular (10 Variasi)',        lockable: true  },
    top:      { list: TOPS,      map: TOP_MAP,      title: 'Baju & Atasan (12 Variasi)',         lockable: true  },
    bottom:   { list: BOTTOMS,   map: BOTTOM_MAP,   title: 'Celana & Rok (10 Variasi)',          lockable: true  },
    shoe:     { list: SHOES,     map: SHOE_MAP,     title: 'Sepatu (10 Variasi)',                lockable: true  },
    glasses:  { list: GLASSES,   map: GLASSES_MAP,  title: 'Kacamata (6 Variasi)',               lockable: true  },
    hat:      { list: HATS,      map: HAT_MAP,      title: 'Topi & Headband (8 Variasi)',        lockable: true  },
    aura:     { list: AURAS,     map: AURA_MAP,     title: 'Aura Karakter',                      lockable: true  },
    backdrop: { list: BACKDROPS, map: BACKDROP_MAP, title: 'Latar Kartu Karakter',               lockable: true  },
  };

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function sanitizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const presetObj = PRESET_MAP.get(src.preset) || PRESETS[0];
    const fb = presetObj.config;

    let legacyGlasses = null;
    if (src.glasses === undefined && typeof src.accessory === 'string') {
      if (src.accessory === 'sunglasses') legacyGlasses = 'glasses-sun';
      else if (src.accessory === 'glasses-round') legacyGlasses = 'glasses-teal';
    }

    return {
      preset: presetObj.id,
      base: BASE_MAP.has(src.base) ? src.base : fb.base,
      hair: HAIR_MAP.has(src.hair) ? src.hair : (src.hair === undefined ? fb.hair : 'none'),
      top: TOP_MAP.has(src.top) ? src.top : (src.top === undefined ? fb.top : 'none'),
      bottom: BOTTOM_MAP.has(src.bottom) ? src.bottom : (src.bottom === undefined ? fb.bottom : 'none'),
      shoe: SHOE_MAP.has(src.shoe) ? src.shoe : (src.shoe === undefined ? fb.shoe : 'none'),
      glasses: GLASSES_MAP.has(src.glasses) ? src.glasses : (legacyGlasses || 'none'),
      hat: HAT_MAP.has(src.hat) ? src.hat : 'none',
      aura: AURA_MAP.has(src.aura) ? src.aura : 'none',
      backdrop: BACKDROP_MAP.has(src.backdrop) ? src.backdrop : 'cream',
    };
  }

  // ── Backdrop & Aura SVG Layers (z-index 0 & 1) ──────────────────────────
  function renderBackdropSvg(backdropId) {
    const bd = BACKDROP_MAP.get(backdropId) || BACKDROPS[0];
    let decor = `<circle cx="250" cy="255" r="205" fill="${bd.accent}" opacity="0.52"/>`;
    if (bd.id === 'duo-river') {
      decor = `
        <path d="M0 330 Q130 295 255 322 T500 310 L500 500 L0 500 Z" fill="#8CE052"/>
        <path d="M150 0 Q100 185 215 305 T190 500 L345 500 Q385 320 285 215 T325 0 Z" fill="#F5E6B8"/>
        <path d="M172 0 Q122 185 237 305 T212 500 L323 500 Q363 320 263 215 T303 0 Z" fill="#54C6F2"/>`;
    } else if (bd.id === 'night-shift') {
      decor = `
        <circle cx="404" cy="84" r="40" fill="#FDE047"/>
        <circle cx="420" cy="74" r="32" fill="#112A42"/>
        <circle cx="88" cy="92" r="7" fill="#FDE047"/>
        <circle cx="140" cy="56" r="5" fill="#BAE6FD"/>
        <circle cx="366" cy="170" r="6" fill="#FDE047"/>
        <ellipse cx="250" cy="450" rx="184" ry="44" fill="#1B3E5E"/>`;
    } else if (bd.id === 'champion-gold') {
      decor = `
        <circle cx="250" cy="246" r="206" fill="#FDE68A"/>
        <circle cx="250" cy="246" r="150" fill="#FEF3C7"/>
        <polygon points="94,96 102,116 122,120 105,132 110,152 94,141 78,152 83,132 66,120 86,116" fill="#F59E0B"/>
        <polygon points="406,78 413,94 429,97 417,106 420,122 406,113 392,122 395,106 383,97 399,94" fill="#F59E0B"/>`;
    } else if (bd.id === 'or-teal') {
      decor = `
        <rect x="0" y="340" width="500" height="160" fill="#B6ECE4"/>
        <circle cx="250" cy="248" r="185" fill="#B2EAE1" opacity="0.65"/>
        <rect x="52" y="66" width="60" height="16" rx="8" fill="#0D9488" opacity="0.28"/>
        <rect x="74" y="44" width="16" height="60" rx="8" fill="#0D9488" opacity="0.28"/>`;
    }
    return `<svg class="char-layer-svg char-layer-bg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="500" height="500" fill="${bd.bg}"/>${decor}
    </svg>`;
  }

  function renderAuraSvg(auraId) {
    if (!auraId || auraId === 'none') return '';
    let inner = '';
    if (auraId === 'mint-pulse') {
      inner = `<circle cx="250" cy="260" r="172" fill="none" stroke="#10B981" stroke-width="10" opacity="0.34"/>
        <circle cx="250" cy="260" r="198" fill="none" stroke="#34D399" stroke-width="6" stroke-dasharray="20 14" opacity="0.45"/>`;
    } else if (auraId === 'streak-flame') {
      inner = `<path d="M250 86 C354 166 418 260 386 386 C358 456 306 482 250 482 C194 482 142 456 114 386 C82 260 146 166 250 86 Z" fill="#F97316" opacity="0.18"/>
        <path d="M250 130 C330 194 378 272 352 374 C332 436 292 462 250 462 C208 462 168 436 148 374 C122 272 170 194 250 130 Z" fill="#FACC15" opacity="0.22"/>`;
    } else if (auraId === 'star-sparkle') {
      inner = `<circle cx="250" cy="252" r="178" fill="none" stroke="#38BDF8" stroke-width="7" stroke-dasharray="12 14" opacity="0.55"/>
        <polygon points="96,128 104,146 124,149 108,162 112,182 96,171 80,182 84,162 68,149 88,146" fill="#38BDF8"/>
        <polygon points="404,154 411,170 428,173 415,184 418,200 404,191 390,200 393,184 380,173 397,170" fill="#F59E0B"/>
        <polygon points="118,354 123,366 136,368 126,376 128,390 118,383 108,390 110,376 100,368 113,366" fill="#A855F7"/>`;
    } else if (auraId === 'chief-gold') {
      inner = `<circle cx="250" cy="252" r="184" fill="none" stroke="#F59E0B" stroke-width="11" opacity="0.48"/>
        <circle cx="250" cy="252" r="210" fill="none" stroke="#FBBF24" stroke-width="5" stroke-dasharray="24 12" opacity="0.65"/>`;
    } else if (auraId === 'royal-crimson') {
      inner = `<polygon points="250,74 422,196 386,422 114,422 78,196" fill="#DC2626" opacity="0.18"/>
        <circle cx="250" cy="256" r="184" fill="none" stroke="#DC2626" stroke-width="10" stroke-dasharray="20 12" opacity="0.62"/>
        <circle cx="250" cy="256" r="208" fill="none" stroke="#F59E0B" stroke-width="4" opacity="0.58"/>`;
    }
    return `<svg class="char-layer-svg char-layer-aura" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;
  }

  /**
   * Stack all modular 500x500 SVG layers with position:absolute; inset:0; in strict z-index order:
   * 0: backdrop -> 1: aura -> 2: base -> 3: shoes -> 4: bottoms -> 5: tops -> 6: hair -> 7: glasses -> 8: hats
   */
  function renderCharacterHtml(rawConfig, opts = {}) {
    const cfg = sanitizeConfig(rawConfig);
    const showBackdrop = opts.backdrop !== false;
    const animate = opts.animate !== false;
    const baseObj = BASE_MAP.get(cfg.base) || BASES[0];
    const fit = BASE_FIT[baseObj.id] || BASE_FIT['base-1'];

    const layerDefs = [
      { slot: 'base',    item: baseObj,                     tf: '' },
      { slot: 'shoe',    item: SHOE_MAP.get(cfg.shoe),      tf: fit.shoe },
      { slot: 'bottom',  item: BOTTOM_MAP.get(cfg.bottom),  tf: fit.bottom },
      { slot: 'top',     item: TOP_MAP.get(cfg.top),        tf: fit.top },
      { slot: 'hair',    item: HAIR_MAP.get(cfg.hair),      tf: fit.hair },
      { slot: 'glasses', item: GLASSES_MAP.get(cfg.glasses), tf: fit.glasses },
      { slot: 'hat',     item: HAT_MAP.get(cfg.hat),        tf: fit.hat },
    ];

    const layersHtml = layerDefs
      .filter(l => l.item && l.item.svg)
      .map(l => `<img class="char-mod-layer char-mod-${l.slot}" src="${l.item.svg}"${l.tf ? ` style="transform:${l.tf}"` : ''} alt="" draggable="false">`)
      .join('');

    return `<span class="char-stage-layers${animate ? ' is-animated' : ''}">
      ${showBackdrop ? renderBackdropSvg(cfg.backdrop) : ''}
      ${renderAuraSvg(cfg.aura)}
      <span class="char-figure-wrap">
        <span class="char-mod-canvas">${layersHtml}</span>
      </span>
    </span>`;
  }

  function renderIsolatedItemThumb(slot, item, draft) {
    if (slot === 'aura' || slot === 'backdrop') {
      return renderCharacterHtml({ ...draft, [slot]: item.id }, { animate: false });
    }
    if (!item.svg) {
      return `<span class="char-none-thumb" aria-hidden="true">✕</span>`;
    }
    const tf = THUMB_ZOOM[slot] || '';
    return `<span class="char-iso-thumb">
      <img class="char-iso-img" src="${item.svg}"${tf ? ` style="transform:${tf}"` : ''} alt="" draggable="false">
    </span>`;
  }

  // ── Runtime State & Unlock Evaluation ───────────────────────────────────
  const state = {
    loaded: false,
    isAdmin: false,
    diamonds: 0,
    xp: 0,
    streak: 0,
    config: { ...PRESETS[0].config },
    draft: { ...PRESETS[0].config },
    ownedItems: [],
    grantedItems: [],
    activeTab: 'defaults',
    adminGrants: [],
    saving: false,
    buying: false,
  };

  function readLocalCache() {
    try {
      const raw = localStorage.getItem(LS_KEY) || localStorage.getItem('clined_character_studio_v2');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function writeLocalCache() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        config: state.config,
        ownedItems: state.ownedItems,
        grantedItems: state.grantedItems,
      }));
    } catch {}
  }

  function readLocalProgress() {
    let xp = 0, streak = 0, diamonds = 0;
    try { xp = Math.max(0, Number(JSON.parse(localStorage.getItem('gaster_v11_xp') || '0')) || 0); } catch {}
    try {
      const ds = JSON.parse(localStorage.getItem('gaster_daily_streak_v1') || '{}');
      streak = Math.max(0, Number(ds?.streak ?? ds?.current ?? 0) || 0);
    } catch {}
    try { diamonds = Math.max(0, Number(localStorage.getItem('clined_card_diamonds_v1') || '0') || 0); } catch {}
    return { xp, streak, diamonds };
  }

  function syncDiamondsToApp(nextDiamonds) {
    const val = Math.max(0, Math.floor(Number(nextDiamonds) || 0));
    state.diamonds = val;
    try { localStorage.setItem('clined_card_diamonds_v1', String(val)); } catch {}
    try { window.dispatchEvent(new CustomEvent('clined:diamonds-updated', { detail: { diamonds: val } })); } catch {}
    document.querySelectorAll('#uabGemBadge').forEach(el => { el.textContent = String(val); });
  }

  function isItemUnlocked(category, item) {
    if (!item) return false;
    if (item.free) return true;
    if (state.isAdmin) return true;
    const key = `${category}:${item.id}`;
    if (state.ownedItems.includes(key) || state.grantedItems.includes(key)) return true;
    const lp = readLocalProgress();
    const xp = Math.max(state.xp, lp.xp);
    const streak = Math.max(state.streak, lp.streak);
    if (item.reqXp > 0 && xp >= item.reqXp) return true;
    if (item.reqStreak > 0 && streak >= item.reqStreak) return true;
    return false;
  }

  function unlockedCountSummary() {
    const lockableCats = ['hair', 'top', 'bottom', 'shoe', 'glasses', 'hat', 'aura', 'backdrop'];
    let unlocked = 0;
    let total = 0;
    for (const cat of lockableCats) {
      for (const item of SLOT_CATALOGS[cat].list) {
        if (item.id === 'none') continue;
        total++;
        if (isItemUnlocked(cat, item)) unlocked++;
      }
    }
    return { unlocked, total };
  }

  function getItemUnlockHint(item) {
    if (item.exclusive) return item.reqXp >= 100000 ? '100K XP / Admin' : 'Eksklusif Admin';
    const parts = [];
    if (item.reqXp > 0) parts.push(`${item.reqXp.toLocaleString('id-ID')} XP`);
    if (item.reqStreak > 0) parts.push(`Streak ${item.reqStreak}h`);
    return parts.length ? `atau ${parts.join(' / ')}` : '';
  }

  function summarizeOutfit(cfg) {
    const parts = [];
    const top = TOP_MAP.get(cfg.top);
    const hat = HAT_MAP.get(cfg.hat);
    const gl = GLASSES_MAP.get(cfg.glasses);
    const aura = AURA_MAP.get(cfg.aura);
    if (top && top.id !== 'none') parts.push(top.name);
    if (gl && gl.id !== 'none') parts.push(gl.name);
    if (hat && hat.id !== 'none') parts.push(hat.name);
    if (aura && aura.id !== 'none') parts.push(aura.name);
    return parts.length ? parts.join(' · ') : '62 item modular siap dipadu-padankan';
  }

  // ── Mount & Render Home + Profile Showcase Cards ────────────────────────
  function buildCardHtml(variant) {
    const baseObj = BASE_MAP.get(state.config.base) || BASES[0];
    const bdObj = BACKDROP_MAP.get(state.config.backdrop) || BACKDROPS[0];
    const sum = unlockedCountSummary();
    const isProfile = variant === 'profile';

    return `
      <button type="button" class="char-avatar-stage" data-open-char-studio aria-label="Buka Studio Karakter & Kostum" style="background:${bdObj.bg}">
        ${renderCharacterHtml(state.config)}
      </button>
      <div class="char-card-info">
        <span class="char-card-kicker">✨ KARAKTER CLINED</span>
        <h3 class="char-card-title">${escHtml(baseObj.name)}</h3>
        <p class="char-card-sub">${escHtml(summarizeOutfit(state.config))}</p>
        <div class="char-card-pills">
          <span class="char-mini-pill">🎨 ${sum.unlocked}/${sum.total} Item Terbuka</span>
          <span class="char-mini-pill is-dia">💎 ${state.diamonds.toLocaleString('id-ID')}</span>
        </div>
        <div class="char-card-actions">
          <button type="button" class="char-edit-btn" data-open-char-studio>${isProfile ? '🎨 Buka Lemari Karakter' : '👕 Ubah Kostum'}</button>
          ${isProfile && state.isAdmin ? '<button type="button" class="char-admin-btn" data-open-char-admin>👑 Grant Admin</button>' : ''}
        </div>
      </div>`;
  }

  function renderCards() {
    const homeEl = document.getElementById('homeCharacterCard');
    if (homeEl) {
      homeEl.hidden = false;
      homeEl.innerHTML = buildCardHtml('home');
    }
    const profEl = document.getElementById('profileCharacterCard');
    if (profEl) {
      profEl.hidden = false;
      profEl.innerHTML = buildCardHtml('profile');
    }
  }

  // ── Interactive Character Studio Modal ──────────────────────────────────
  let modalLayer = null;

  function closeStudio() {
    if (modalLayer) {
      modalLayer.remove();
      modalLayer = null;
    }
  }

  function isDraftFullyUnlocked(d) {
    const checkCats = ['hair', 'top', 'bottom', 'shoe', 'glasses', 'hat', 'aura', 'backdrop'];
    for (const cat of checkCats) {
      const item = SLOT_CATALOGS[cat].map.get(d[cat]);
      if (!isItemUnlocked(cat, item)) return false;
    }
    return true;
  }

  function renderStudioContent() {
    if (!modalLayer) return;
    const d = state.draft;
    const baseObj = BASE_MAP.get(d.base) || BASES[0];
    const bdObj = BACKDROP_MAP.get(d.backdrop) || BACKDROPS[0];
    const allDraftUnlocked = isDraftFullyUnlocked(d);

    const lp = readLocalProgress();
    const curXp = Math.max(state.xp, lp.xp);
    const curStreak = Math.max(state.streak, lp.streak);

    const tabs = [
      { id: 'defaults', label: '⭐ 6 Default' },
      { id: 'base',     label: '🧑 Base' },
      { id: 'hair',     label: '💇 Rambut' },
      { id: 'top',      label: '👕 Baju' },
      { id: 'bottom',   label: '👖 Bawahan' },
      { id: 'shoe',     label: '👟 Sepatu' },
      { id: 'glasses',  label: '👓 Kacamata' },
      { id: 'hat',      label: '🧢 Topi' },
      { id: 'aura',     label: '✨ Aura' },
      { id: 'backdrop', label: '🏞️ Latar' },
      ...(state.isAdmin ? [{ id: 'admin', label: '👑 Grant Admin' }] : []),
    ];

    let tabBody = '';
    if (state.activeTab === 'defaults') {
      tabBody = `
        <div class="char-section-lbl">6 Karakter Default Resmi (1-Klik Gratis)</div>
        <div class="char-option-grid">
          ${PRESETS.map(p => {
            const sel = d.base === p.config.base && d.hair === p.config.hair && d.top === p.config.top && d.bottom === p.config.bottom && d.shoe === p.config.shoe;
            return `<button type="button" class="char-item-card${sel ? ' is-selected' : ''}" data-char-preset="${p.id}">
              <span class="char-item-thumb">${renderCharacterHtml({ ...p.config, backdrop: 'cream' }, { animate: false })}</span>
              <span class="char-item-name">${escHtml(p.subtitle)}</span>
              <span class="char-item-badge is-free">Gratis</span>
            </button>`;
          }).join('')}
        </div>`;
    } else if (SLOT_CATALOGS[state.activeTab]) {
      const cat = state.activeTab;
      const spec = SLOT_CATALOGS[cat];
      const selectedVal = d[cat];
      tabBody = `
        <div class="char-section-lbl">${escHtml(spec.title)}</div>
        <div class="char-option-grid">
          ${spec.list.map(item => {
            const unlocked = spec.lockable ? isItemUnlocked(cat, item) : true;
            const sel = selectedVal === item.id;
            const itemKey = `${cat}:${item.id}`;
            const badge = item.free
              ? '<span class="char-item-badge is-free">Gratis</span>'
              : (unlocked
                  ? '<span class="char-item-badge is-owned">Terbuka ✓</span>'
                  : (item.exclusive
                      ? '<span class="char-item-badge is-exclusive">🔒 Eksklusif</span>'
                      : `<span class="char-item-badge is-price">💎 ${item.price}</span>`));
            const reqText = !unlocked ? getItemUnlockHint(item) : '';
            const buyBtn = (!unlocked && !item.exclusive && item.price > 0)
              ? `<span class="char-item-buy-btn" role="button" tabindex="0" data-char-buy="${itemKey}">Beli ${item.price} 💎</span>`
              : '';
            return `<button type="button" class="char-item-card${sel ? ' is-selected' : ''}${unlocked ? '' : ' is-locked'}" data-char-pick="${cat}:${item.id}">
              <span class="char-item-thumb">${renderIsolatedItemThumb(cat, item, d)}</span>
              <span class="char-item-name">${escHtml(item.name)}</span>
              ${badge}
              ${reqText ? `<span class="char-item-req">${escHtml(reqText)}</span>` : ''}
              ${buyBtn}
            </button>`;
          }).join('')}
        </div>`;
    } else if (state.activeTab === 'admin' && state.isAdmin) {
      const grantCats = [
        ['hair', 'Rambut'], ['top', 'Baju'], ['bottom', 'Bawahan'],
        ['shoe', 'Sepatu'], ['glasses', 'Kacamata'], ['hat', 'Topi'],
        ['aura', 'Aura'], ['backdrop', 'Latar'],
      ];
      const grantableOpts = [];
      for (const [cat, label] of grantCats) {
        for (const x of SLOT_CATALOGS[cat].list) {
          if (!x.free) {
            grantableOpts.push({ key: `${cat}:${x.id}`, label: `${label}: ${x.name}${x.exclusive ? ' (Eksklusif)' : ''}` });
          }
        }
      }
      tabBody = `
        <div class="char-admin-box">
          <b>👑 Berikan Item Eksklusif / Langka ke Username</b>
          <div class="char-admin-row">
            <input type="text" id="charAdminUsername" placeholder="username (contoh: lintengbantaibantai)" autocomplete="off">
            <select id="charAdminItemKey">
              ${grantableOpts.map(o => `<option value="${o.key}">${escHtml(o.label)}</option>`).join('')}
            </select>
            <button type="button" class="char-save-btn" id="charAdminGrantSubmit">Berikan</button>
          </div>
          <div class="char-section-lbl mt">Daftar User Penerima Grant Admin</div>
          <div class="char-admin-list" id="charAdminGrantList">
            ${state.adminGrants.length
              ? state.adminGrants.map(g => `
                  <div class="char-admin-grant-row">
                    <span>@${escHtml(g.username)} (${escHtml(g.name)}) — ${escHtml(g.grantedItems.join(', '))}</span>
                    <button type="button" class="char-reset-btn" data-char-revoke="${escHtml(g.username)}|${escHtml(g.grantedItems[0] || '')}">Cabut</button>
                  </div>`).join('')
              : '<small>Belum ada user yang diberi grant khusus.</small>'}
          </div>
        </div>`;
    }

    const footNote = allDraftUnlocked
      ? 'Siap dipasang & otomatis tersinkron ke semua perangkat.'
      : 'Pratinjau memakai item terkunci — beli pakai Diamond atau capai target XP/Streak untuk memasang.';

    modalLayer.innerHTML = `
      <div class="char-studio-modal" role="dialog" aria-modal="true" aria-labelledby="charStudioTitle">
        <div class="char-studio-head">
          <div class="char-studio-head-title">
            <h3 id="charStudioTitle">🎨 Studio Karakter Modular</h3>
            <small>62 item flat-vector 500×500 siap mix &amp; match sesuai gaya kamu</small>
          </div>
          <div class="char-studio-head-right">
            <span class="char-wallet-pill">💎 ${state.diamonds.toLocaleString('id-ID')}</span>
            <button type="button" class="char-close-btn" data-char-close aria-label="Tutup">×</button>
          </div>
        </div>
        <div class="char-studio-body">
          <div class="char-preview-pane">
            <div class="char-stage-box" style="background:${bdObj.bg}">
              ${renderCharacterHtml(d)}
            </div>
            <div class="char-preview-info">
              <div class="char-preview-meta">
                <b>${escHtml(baseObj.name)}</b>
                <small>${escHtml(summarizeOutfit(d))}</small>
              </div>
              <div class="char-preview-stats">
                <span class="char-stat-chip">⚡ ${curXp.toLocaleString('id-ID')} XP</span>
                <span class="char-stat-chip">🔥 Streak ${curStreak}h</span>
              </div>
            </div>
          </div>
          <div class="char-picker-pane">
            <div class="char-tabs" role="tablist">
              ${tabs.map(t => `<button type="button" class="char-tab${state.activeTab === t.id ? ' is-active' : ''}" data-char-tab="${t.id}" role="tab" aria-selected="${state.activeTab === t.id}">${t.label}</button>`).join('')}
            </div>
            <div class="char-grid-scroll">${tabBody}</div>
          </div>
        </div>
        <div class="char-studio-foot">
          <div class="char-foot-note">${escHtml(footNote)}</div>
          <div class="char-foot-actions">
            <button type="button" class="char-reset-btn" data-char-reset>Reset</button>
            <button type="button" class="char-save-btn" data-char-save ${!allDraftUnlocked || state.saving ? 'disabled' : ''}>${state.saving ? 'Menyimpan…' : 'Simpan & Pasang'}</button>
          </div>
        </div>
      </div>`;
  }

  async function loadAdminGrants() {
    if (!state.isAdmin) return;
    try {
      const r = await fetch('/api/admin/character/grants', { credentials: 'include' });
      const data = await r.json();
      if (r.ok && Array.isArray(data.grants)) {
        state.adminGrants = data.grants;
        if (modalLayer && state.activeTab === 'admin') renderStudioContent();
      }
    } catch {}
  }

  function openStudio(initialTab = 'defaults') {
    state.draft = { ...state.config };
    state.activeTab = initialTab;
    if (!modalLayer) {
      modalLayer = document.createElement('div');
      modalLayer.className = 'char-studio-layer';
      modalLayer.addEventListener('click', handleStudioClick);
      document.body.appendChild(modalLayer);
    }
    renderStudioContent();
    if (initialTab === 'admin') loadAdminGrants();
    fetchCharacterState();
  }

  async function handleBuyItem(itemKey) {
    if (state.buying) return;
    state.buying = true;
    try {
      const r = await fetch('/api/character/buy', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemKey }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        window.showToast?.(data.error || 'Gagal membeli item.', true);
        return;
      }
      state.ownedItems = Array.isArray(data.ownedItems) ? data.ownedItems : [...new Set([...state.ownedItems, itemKey])];
      if (data.diamonds !== undefined) syncDiamondsToApp(data.diamonds);
      const [cat, id] = itemKey.split(':');
      if (cat && id) state.draft[cat] = id;
      writeLocalCache();
      renderCards();
      renderStudioContent();
      window.showToast?.('🎉 Item berhasil dibuka & siap dipasang!');
    } catch {
      window.showToast?.('Gagal menghubungi server. Coba lagi ya.', true);
    } finally {
      state.buying = false;
    }
  }

  async function handleSaveDraft() {
    if (state.saving) return;
    state.saving = true;
    renderStudioContent();
    const lp = readLocalProgress();
    try {
      const r = await fetch('/api/character', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.draft, clientXp: lp.xp, clientStreak: lp.streak }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        window.showToast?.(data.error || 'Gagal menyimpan karakter.', true);
        return;
      }
      state.config = sanitizeConfig(data.config || state.draft);
      state.draft = { ...state.config };
      writeLocalCache();
      renderCards();
      window.showToast?.('✨ Karakter berhasil disimpan!');
      closeStudio();
    } catch {
      state.config = sanitizeConfig(state.draft);
      writeLocalCache();
      renderCards();
      window.showToast?.('✨ Karakter tersimpan di perangkat ini!');
      closeStudio();
    } finally {
      state.saving = false;
    }
  }

  async function handleAdminGrant(action, username, itemKey) {
    if (!username || !itemKey) {
      window.showToast?.('Isi username & pilih item dulu.', true);
      return;
    }
    try {
      const r = await fetch('/api/admin/character/grant', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, itemKey, action }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        window.showToast?.(data.error || 'Gagal memproses grant.', true);
        return;
      }
      window.showToast?.(action === 'revoke'
        ? `Item dicabut dari @${data.username}.`
        : `👑 ${data.itemName} diberikan ke @${data.username}!`);
      await loadAdminGrants();
    } catch {
      window.showToast?.('Gagal menghubungi server.', true);
    }
  }

  function handleStudioClick(e) {
    if (e.target === modalLayer || e.target.closest('[data-char-close]')) {
      closeStudio();
      return;
    }
    const buyEl = e.target.closest('[data-char-buy]');
    if (buyEl) {
      e.stopPropagation();
      handleBuyItem(buyEl.dataset.charBuy);
      return;
    }
    const tabEl = e.target.closest('[data-char-tab]');
    if (tabEl) {
      state.activeTab = tabEl.dataset.charTab;
      renderStudioContent();
      if (state.activeTab === 'admin') loadAdminGrants();
      return;
    }
    const presetEl = e.target.closest('[data-char-preset]');
    if (presetEl) {
      const p = PRESET_MAP.get(presetEl.dataset.charPreset);
      if (p) {
        state.draft = {
          ...p.config,
          aura: state.draft.aura,
          backdrop: state.draft.backdrop,
        };
        renderStudioContent();
      }
      return;
    }
    const pickEl = e.target.closest('[data-char-pick]');
    if (pickEl) {
      const [key, val] = String(pickEl.dataset.charPick || '').split(':');
      if (key && val) {
        state.draft = { ...state.draft, [key]: val };
        renderStudioContent();
      }
      return;
    }
    if (e.target.closest('[data-char-reset]')) {
      state.draft = { ...state.config };
      renderStudioContent();
      return;
    }
    if (e.target.closest('[data-char-save]')) {
      handleSaveDraft();
      return;
    }
    if (e.target.closest('#charAdminGrantSubmit')) {
      const u = modalLayer.querySelector('#charAdminUsername')?.value?.trim() || '';
      const k = modalLayer.querySelector('#charAdminItemKey')?.value || '';
      handleAdminGrant('grant', u, k);
      return;
    }
    const revEl = e.target.closest('[data-char-revoke]');
    if (revEl) {
      const [u, k] = String(revEl.dataset.charRevoke || '').split('|');
      handleAdminGrant('revoke', u, k);
    }
  }

  async function fetchCharacterState() {
    try {
      const r = await fetch('/api/character', { credentials: 'include' });
      if (!r.ok) return;
      const data = await r.json();
      if (!data || !data.ok) return;
      state.loaded = true;
      state.isAdmin = Boolean(data.isAdmin);
      state.xp = Math.max(0, Number(data.xp) || 0);
      state.streak = Math.max(0, Number(data.streak) || 0);
      state.ownedItems = Array.isArray(data.ownedItems) ? data.ownedItems : [];
      state.grantedItems = Array.isArray(data.grantedItems) ? data.grantedItems : [];
      state.config = sanitizeConfig(data.config);
      if (typeof data.diamonds === 'number') {
        state.diamonds = Math.max(0, Number(data.diamonds) || 0);
      }
      writeLocalCache();
      renderCards();
      if (modalLayer) renderStudioContent();
    } catch {}
  }

  function boot() {
    const cached = readLocalCache();
    const lp = readLocalProgress();
    state.xp = lp.xp;
    state.streak = lp.streak;
    state.diamonds = lp.diamonds;
    if (cached && cached.config) {
      state.config = sanitizeConfig(cached.config);
      state.ownedItems = Array.isArray(cached.ownedItems) ? cached.ownedItems : [];
      state.grantedItems = Array.isArray(cached.grantedItems) ? cached.grantedItems : [];
    }
    renderCards();
    fetchCharacterState();

    document.addEventListener('click', e => {
      if (e.target.closest('[data-open-char-admin]')) {
        openStudio('admin');
        return;
      }
      if (e.target.closest('[data-open-char-studio]')) {
        openStudio('defaults');
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modalLayer) closeStudio();
    });

    window.addEventListener('clined:diamonds-updated', e => {
      if (typeof e.detail?.diamonds === 'number') {
        state.diamonds = Math.max(0, e.detail.diamonds);
        renderCards();
        if (modalLayer) renderStudioContent();
      }
    });

    window.addEventListener('clined:view-change', e => {
      if (e.detail === 'home' || e.detail === 'accountPage') {
        const p = readLocalProgress();
        state.xp = Math.max(state.xp, p.xp);
        state.streak = Math.max(state.streak, p.streak);
        renderCards();
      }
    });
  }

  window.ClinedCharacterStudio = {
    open: openStudio,
    close: closeStudio,
    renderHtml: renderCharacterHtml,
    refresh: fetchCharacterState,
    getConfig: () => ({ ...state.config }),
    PRESETS,
    BASES,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
