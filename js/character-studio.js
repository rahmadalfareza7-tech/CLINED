/* ============================================================================
   CLINED · Character & Costume Studio (Pure 2D Flat-Vector Duolingo Style)
   - 6 Faithful Default Characters matching user reference 1:1
   - Modular Layers: Skin, Hair/Hijab + Color, Facial, 15 Outfits, 9 Accessories, 7 Backdrops
   - Hybrid Unlocks: Free defaults + Diamond purchase OR XP/Streak milestones + Admin Grants
   - Displays on Home (#homeCharacterCard) & Profile (#profileCharacterCard)
   ============================================================================ */
(function initClinedCharacterStudio() {
  'use strict';

  const LS_KEY = 'clined_character_studio_v1';

  const SKIN_TONES = [
    { id: 'peach',        name: 'Cerah',          hex: '#F5BA95', shade: '#E5A179', ear: '#E9A780' },
    { id: 'light-tan',    name: 'Kuning Langsat', hex: '#E9AA78', shade: '#D69462', ear: '#DD9C6B' },
    { id: 'golden',       name: 'Sawo Muda',      hex: '#E5A163', shade: '#CF8A4E', ear: '#D69256' },
    { id: 'medium-brown', name: 'Sawo Matang',    hex: '#C77960', shade: '#B1644C', ear: '#BA6C54' },
    { id: 'warm-brown',   name: 'Coklat Hangat',  hex: '#BE7B64', shade: '#A7654F', ear: '#B06E58' },
    { id: 'deep-brown',   name: 'Coklat Gelap',   hex: '#8D553D', shade: '#76432D', ear: '#7E4A34' },
  ];

  const HAIR_COLORS = [
    { id: 'charcoal', name: 'Hitam Arang', hex: '#262A30', shade: '#1A1D22' },
    { id: 'navy',     name: 'Biru Navy',   hex: '#183B66', shade: '#102949' },
    { id: 'silver',   name: 'Abu Senior',  hex: '#929EA9', shade: '#76828E' },
    { id: 'espresso', name: 'Coklat Tua',  hex: '#4A3022', shade: '#352015' },
    { id: 'chestnut', name: 'Kastanye',    hex: '#7C472B', shade: '#60341D' },
    { id: 'auburn',   name: 'Merah Bata',  hex: '#A8422B', shade: '#87311E' },
    { id: 'teal',     name: 'Teal Hijab',  hex: '#199A8E', shade: '#127A70' },
  ];

  const HAIR_STYLES = [
    { id: 'spiky',      name: 'Spiky' },
    { id: 'bob',        name: 'Bob Klasik' },
    { id: 'senior',     name: 'Senior Rapi' },
    { id: 'space-buns', name: 'Space Buns' },
    { id: 'flat-top',   name: 'Flat-Top' },
    { id: 'side-part',  name: 'Belah Samping' },
    { id: 'hijab',      name: 'Hijab Medis' },
    { id: 'curly',      name: 'Keriting' },
  ];

  const FACIAL_STYLES = [
    { id: 'none',     name: 'Polos' },
    { id: 'mustache', name: 'Kumis Prof.' },
    { id: 'blush',    name: 'Pipi Merona' },
  ];

  const OUTFITS = [
    { id: 'sweater-yellow',   name: 'Sweater Kuning',     free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #1' },
    { id: 'coral-skirt',      name: 'Atasan Coral & Rok', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #2' },
    { id: 'sweater-indigo',   name: 'Sweater Indigo',     free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #3' },
    { id: 'magenta-denim',    name: 'Kaos Magenta Denim', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #4' },
    { id: 'red-sport',        name: 'Kaos Merah Atletis', free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #5' },
    { id: 'olive-cuffed',     name: 'Kaos Olive Kasual',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Default #6' },
    { id: 'koas-white',       name: 'Jas Koas Putih',     free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, tag: 'Gratis FK' },
    { id: 'scrub-bedah',      name: 'Scrub Bedah Teal',   free: false, price: 40,  reqXp: 500,   reqStreak: 0, exclusive: false, tag: 'Bedah' },
    { id: 'scrub-igd',        name: 'Scrub IGD Crimson',  free: false, price: 60,  reqXp: 0,     reqStreak: 3, exclusive: false, tag: 'IGD' },
    { id: 'hoodie-clined',    name: 'Hoodie CLINED',      free: false, price: 75,  reqXp: 0,     reqStreak: 7, exclusive: false, tag: 'Streak' },
    { id: 'dokter-spesialis', name: 'Jas Spesialis',      free: false, price: 90,  reqXp: 2500,  reqStreak: 0, exclusive: false, tag: 'Spesialis' },
    { id: 'batik-fk',         name: 'Batik Nusantara FK', free: false, price: 110, reqXp: 5000,  reqStreak: 0, exclusive: false, tag: 'Nusantara' },
    { id: 'apd-hazmat',       name: 'APD Hazmat Lv.3',    free: false, price: 140, reqXp: 10000, reqStreak: 0, exclusive: false, tag: 'Isolasi' },
    { id: 'chief-gold',       name: 'Jubah Chief Emas',   free: false, price: 220, reqXp: 25000, reqStreak: 0, exclusive: false, tag: 'Legend' },
    { id: 'royal-crimson',    name: 'Jas Royal Crimson',  free: false, price: 0,   reqXp: 0,     reqStreak: 0, exclusive: true,  tag: 'Eksklusif' },
  ];

  const ACCESSORIES = [
    { id: 'none',          name: 'Tanpa Aksesoris',  free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
    { id: 'stethoscope',   name: 'Stetoskop Klasik', free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
    { id: 'glasses-round', name: 'Kacamata Bulat',   free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
    { id: 'mask-med',      name: 'Masker Medis',     free: false, price: 25,  reqXp: 300,    reqStreak: 0, exclusive: false },
    { id: 'head-mirror',   name: 'Head Mirror THT',  free: false, price: 45,  reqXp: 1200,   reqStreak: 0, exclusive: false },
    { id: 'coffee-night',  name: 'Kopi Jaga Malam',  free: false, price: 50,  reqXp: 0,      reqStreak: 5, exclusive: false },
    { id: 'sunglasses',    name: 'Kacamata Hitam',   free: false, price: 65,  reqXp: 3500,   reqStreak: 0, exclusive: false },
    { id: 'crown-champ',   name: 'Mahkota Juara',    free: false, price: 150, reqXp: 15000,  reqStreak: 0, exclusive: false },
    { id: 'halo-legend',   name: 'Halo Legenda',     free: false, price: 0,   reqXp: 100000, reqStreak: 0, exclusive: true  },
  ];

  const BACKDROPS = [
    { id: 'cream',         name: 'Krem Hangat',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#FFF8EE', accent: '#F2E7D5', dark: false },
    { id: 'clinic-mint',   name: 'Klinik Cerah',  free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#E8FBF5', accent: '#C6F1E3', dark: false },
    { id: 'sky-blue',      name: 'Langit Biru',   free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false, bg: '#E3F5FF', accent: '#BDE4FC', dark: false },
    { id: 'or-teal',       name: 'Ruang Operasi', free: false, price: 35,  reqXp: 800,   reqStreak: 0, exclusive: false, bg: '#D6F4F0', accent: '#99E0D7', dark: false },
    { id: 'duo-river',     name: 'Sungai BLOK',   free: false, price: 55,  reqXp: 0,     reqStreak: 4, exclusive: false, bg: '#DCF7C7', accent: '#8CE052', dark: false },
    { id: 'night-shift',   name: 'Jaga Malam',    free: false, price: 70,  reqXp: 0,     reqStreak: 7, exclusive: false, bg: '#112A42', accent: '#1F4B6E', dark: true  },
    { id: 'champion-gold', name: 'Podium Emas',   free: false, price: 120, reqXp: 20000, reqStreak: 0, exclusive: false, bg: '#FFF3C4', accent: '#F7C648', dark: false },
  ];

  const PRESETS = [
    { id: 'preset-budi',  name: 'Kuning',       subtitle: 'Sweater & Celana Teal',  config: { preset: 'preset-budi',  body: 'stocky',   skin: 'light-tan',    hair: 'spiky',      hairColor: 'charcoal', facial: 'none',     outfit: 'sweater-yellow', accessory: 'none', backdrop: 'cream' } },
    { id: 'preset-sari',  name: 'Bob Navy',     subtitle: 'Coral & Rok Teal',       config: { preset: 'preset-sari',  body: 'slim',     skin: 'peach',        hair: 'bob',        hairColor: 'navy',     facial: 'none',     outfit: 'coral-skirt',    accessory: 'none', backdrop: 'cream' } },
    { id: 'preset-hadi',  name: 'Prof. Senior', subtitle: 'Sweater Indigo & Kumis', config: { preset: 'preset-hadi',  body: 'senior',   skin: 'peach',        hair: 'senior',     hairColor: 'silver',   facial: 'mustache', outfit: 'sweater-indigo', accessory: 'none', backdrop: 'cream' } },
    { id: 'preset-nadia', name: 'Space Buns',   subtitle: 'Magenta & Denim',        config: { preset: 'preset-nadia', body: 'petite',   skin: 'warm-brown',   hair: 'space-buns', hairColor: 'charcoal', facial: 'none',     outfit: 'magenta-denim',  accessory: 'none', backdrop: 'cream' } },
    { id: 'preset-raka',  name: 'Atletis',      subtitle: 'Flat-Top & Kaos Merah',  config: { preset: 'preset-raka',  body: 'athletic', skin: 'medium-brown', hair: 'flat-top',   hairColor: 'charcoal', facial: 'none',     outfit: 'red-sport',      accessory: 'none', backdrop: 'cream' } },
    { id: 'preset-ayu',   name: 'Side-Part',    subtitle: 'Olive & Celana Lipat',   config: { preset: 'preset-ayu',   body: 'petite',   skin: 'golden',       hair: 'side-part',  hairColor: 'charcoal', facial: 'none',     outfit: 'olive-cuffed',   accessory: 'none', backdrop: 'cream' } },
  ];

  const SKIN_MAP = new Map(SKIN_TONES.map(x => [x.id, x]));
  const HAIR_COLOR_MAP = new Map(HAIR_COLORS.map(x => [x.id, x]));
  const OUTFIT_MAP = new Map(OUTFITS.map(x => [x.id, x]));
  const ACCESSORY_MAP = new Map(ACCESSORIES.map(x => [x.id, x]));
  const BACKDROP_MAP = new Map(BACKDROPS.map(x => [x.id, x]));

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function sanitizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const presetObj = PRESETS.find(p => p.id === src.preset) || PRESETS[0];
    const b = presetObj.config;
    return {
      preset: presetObj.id,
      body: ['stocky', 'slim', 'senior', 'petite', 'athletic'].includes(src.body) ? src.body : b.body,
      skin: SKIN_MAP.has(src.skin) ? src.skin : b.skin,
      hair: HAIR_STYLES.some(h => h.id === src.hair) ? src.hair : b.hair,
      hairColor: HAIR_COLOR_MAP.has(src.hairColor) ? src.hairColor : b.hairColor,
      facial: FACIAL_STYLES.some(f => f.id === src.facial) ? src.facial : b.facial,
      outfit: OUTFIT_MAP.has(src.outfit) ? src.outfit : b.outfit,
      accessory: ACCESSORY_MAP.has(src.accessory) ? src.accessory : b.accessory,
      backdrop: BACKDROP_MAP.has(src.backdrop) ? src.backdrop : b.backdrop,
    };
  }

  // ── 100% Pure 2D Flat-Vector Character SVG Renderer (Duolingo Style) ────
  function renderBackdropSvg(backdropId) {
    const bd = BACKDROP_MAP.get(backdropId) || BACKDROPS[0];
    let decor = `<circle cx="90" cy="112" r="76" fill="${bd.accent}" opacity="0.48"/>`;
    if (bd.id === 'duo-river') {
      decor = `
        <path d="M0 148 Q50 132 95 144 T180 140 L180 220 L0 220 Z" fill="#8CE052"/>
        <path d="M56 0 Q38 80 78 135 T68 220 L124 220 Q138 145 104 95 T116 0 Z" fill="#F5E6B8"/>
        <path d="M64 0 Q46 80 86 135 T76 220 L116 220 Q130 145 96 95 T108 0 Z" fill="#54C6F2"/>`;
    } else if (bd.id === 'night-shift') {
      decor = `
        <circle cx="144" cy="36" r="14" fill="#FDE047"/>
        <circle cx="150" cy="32" r="11" fill="#112A42"/>
        <circle cx="34" cy="40" r="2.5" fill="#FDE047"/>
        <circle cx="52" cy="24" r="2" fill="#BAE6FD"/>
        <circle cx="132" cy="76" r="2.2" fill="#FDE047"/>
        <ellipse cx="90" cy="196" rx="64" ry="16" fill="#1B3E5E"/>`;
    } else if (bd.id === 'champion-gold') {
      decor = `
        <circle cx="90" cy="106" r="76" fill="#FDE68A"/>
        <circle cx="90" cy="106" r="56" fill="#FEF3C7"/>
        <polygon points="34,42 37,49 44,50 38,54 40,61 34,57 28,61 30,54 24,50 31,49" fill="#F59E0B"/>
        <polygon points="146,34 148,39 154,40 150,43 151,49 146,46 141,49 142,43 138,40 144,39" fill="#F59E0B"/>`;
    } else if (bd.id === 'or-teal') {
      decor = `
        <rect x="0" y="148" width="180" height="72" fill="#B6ECE4"/>
        <circle cx="90" cy="108" r="68" fill="#B2EAE1" opacity="0.65"/>
        <rect x="20" y="28" width="22" height="6" rx="3" fill="#0D9488" opacity="0.28"/>
        <rect x="28" y="20" width="6" height="22" rx="3" fill="#0D9488" opacity="0.28"/>`;
    }
    return `<rect width="180" height="220" fill="${bd.bg}"/>${decor}`;
  }

  function renderBackHair(hair, hc) {
    if (hair === 'bob') {
      return `<rect x="57" y="34" width="66" height="64" rx="18" fill="${hc.hex}"/>`;
    }
    if (hair === 'side-part') {
      return `<path d="M61 48 C61 32 119 32 119 48 L121 96 Q90 100 59 96 Z" fill="${hc.shade}"/>`;
    }
    if (hair === 'space-buns') {
      return `<circle cx="59" cy="40" r="14" fill="${hc.hex}"/><circle cx="121" cy="40" r="14" fill="${hc.hex}"/>`;
    }
    if (hair === 'hijab') {
      return `<path d="M56 54 C56 28 124 28 124 54 L126 106 Q90 118 54 106 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'curly') {
      return `<g fill="${hc.hex}">
        <circle cx="62" cy="46" r="14"/><circle cx="76" cy="36" r="15"/><circle cx="96" cy="35" r="16"/>
        <circle cx="114" cy="44" r="14"/><circle cx="118" cy="60" r="12"/><circle cx="60" cy="62" r="12"/>
      </g>`;
    }
    return '';
  }

  function renderFrontHair(hair, hc) {
    if (hair === 'spiky') {
      return `<path d="M63 58 L63 40 L74 44 L78 32 L90 41 L97 34 L106 42 L117 42 L117 58 L113 58 L113 50 L67 50 L67 58 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'bob') {
      return `<path d="M58 56 C58 34 122 34 122 56 L116 56 C114 48 106 46 90 46 C74 46 66 48 64 56 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'senior') {
      return `<path d="M63 62 C62 42 74 34 90 34 C106 34 118 42 117 62 L112 62 C112 49 104 44 90 44 C76 44 68 49 68 62 Z" fill="${hc.hex}"/>
        <path d="M74 37 Q90 31 106 37" fill="none" stroke="${hc.shade}" stroke-width="2.5" stroke-linecap="round"/>`;
    }
    if (hair === 'space-buns') {
      return `<path d="M64 58 C64 38 116 38 116 58 L112 58 C108 49 99 47 90 49 C81 47 72 49 68 58 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'flat-top') {
      return `<path d="M65 56 L65 34 Q65 30 70 30 L110 30 Q115 30 115 34 L115 56 L111 56 L111 45 L69 45 L69 56 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'side-part') {
      return `<path d="M62 60 C62 36 118 36 118 58 L112 58 C106 50 96 47 88 53 C79 59 69 59 62 60 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'hijab') {
      return `<path d="M62 56 C66 41 114 41 118 56 C113 47 104 45 90 45 C76 45 67 47 62 56 Z" fill="${hc.shade}"/>
        <path d="M58 84 Q90 102 122 84 L125 112 Q90 124 55 112 Z" fill="${hc.hex}"/>`;
    }
    if (hair === 'curly') {
      return `<path d="M64 54 C70 43 82 42 90 45 C98 42 110 43 116 54 C108 49 98 49 90 51 C82 49 72 49 64 54 Z" fill="${hc.shade}"/>`;
    }
    return '';
  }

  function renderOutfit(outfitId, skin, body) {
    const sk = skin.hex;
    const skSh = skin.shade;

    // Royal crimson aura behind shoulders if exclusive outfit
    const backAura = outfitId === 'royal-crimson'
      ? `<polygon points="90,82 142,118 134,174 46,174 38,118" fill="#DC2626" opacity="0.22"/>
         <circle cx="90" cy="128" r="46" fill="none" stroke="#EF4444" stroke-width="2.5" stroke-dasharray="6 5" opacity="0.55"/>`
      : '';

    // Helper for standard bare arms + short sleeves
    const shortArms = (sleeveCol) => `
      <rect x="49" y="102" width="14" height="44" rx="7" fill="${sk}"/>
      <rect x="117" y="102" width="14" height="44" rx="7" fill="${sk}"/>
      <path d="M55 98 L68 98 L66 122 L46 118 Z" fill="${sleeveCol}"/>
      <path d="M125 98 L112 98 L114 122 L134 118 Z" fill="${sleeveCol}"/>`;

    const longSleeves = (sleeveCol, cuffCol, handCol = sk) => `
      <circle cx="53" cy="146" r="8" fill="${handCol}"/>
      <circle cx="127" cy="146" r="8" fill="${handCol}"/>
      <path d="M58 98 L70 98 L64 143 L46 141 Z" fill="${sleeveCol}"/>
      <path d="M122 98 L110 98 L116 143 L134 141 Z" fill="${sleeveCol}"/>
      <rect x="46" y="137" width="18" height="6" rx="3" fill="${cuffCol}"/>
      <rect x="116" y="137" width="18" height="6" rx="3" fill="${cuffCol}"/>`;

    const bareLegsWithShorts = (shortsCol, shoeCol, sockCol = '#FFFFFF', trimCol = '') => `
      <rect x="72" y="156" width="12" height="36" rx="5" fill="${sk}"/>
      <rect x="96" y="156" width="12" height="36" rx="5" fill="${sk}"/>
      ${sockCol ? `<rect x="72" y="178" width="12" height="14" rx="3" fill="${sockCol}"/><rect x="96" y="178" width="12" height="14" rx="3" fill="${sockCol}"/>` : ''}
      <rect x="65" y="188" width="21" height="10" rx="5" fill="${shoeCol}"/>
      <rect x="94" y="188" width="21" height="10" rx="5" fill="${shoeCol}"/>
      <path d="M66 140 L114 140 L116 168 L94 168 L90 156 L86 168 L64 168 Z" fill="${shortsCol}"/>
      ${trimCol ? `<rect x="64" y="163" width="22" height="5" rx="2" fill="${trimCol}"/><rect x="94" y="163" width="22" height="5" rx="2" fill="${trimCol}"/>` : ''}`;

    const fullTrousers = (pantsCol, shoeCol, cuffCol = '') => `
      <rect x="65" y="188" width="22" height="10" rx="5" fill="${shoeCol}"/>
      <rect x="93" y="188" width="22" height="10" rx="5" fill="${shoeCol}"/>
      <path d="M66 140 L114 140 L113 190 L94 190 L90 158 L86 190 L67 190 Z" fill="${pantsCol}"/>
      ${cuffCol ? `<rect x="67" y="183" width="19" height="6" rx="2" fill="${cuffCol}"/><rect x="94" y="183" width="19" height="6" rx="2" fill="${cuffCol}"/>` : ''}`;

    switch (outfitId) {
      case 'sweater-yellow': // Exact Default #1
        return `${bareLegsWithShorts('#18A899', '#3B82C4', '#FFFFFF')}
          ${longSleeves('#F5B800', '#DDA100')}
          <rect x="62" y="96" width="56" height="48" rx="12" fill="#F5B800"/>
          <rect x="62" y="136" width="56" height="8" rx="4" fill="#DDA100"/>
          <path d="M77 96 Q90 105 103 96" fill="none" stroke="#DDA100" stroke-width="4" stroke-linecap="round"/>`;

      case 'coral-skirt': // Exact Default #2
        return `
          <rect x="74" y="172" width="10" height="20" rx="4" fill="${sk}"/>
          <rect x="96" y="172" width="10" height="20" rx="4" fill="${sk}"/>
          <rect x="68" y="189" width="18" height="9" rx="4.5" fill="#F279A2"/>
          <rect x="94" y="189" width="18" height="9" rx="4.5" fill="#F279A2"/>
          ${shortArms('#F46444')}
          <path d="M68 96 L112 96 L110 132 L70 132 Z" fill="#F46444"/>
          <path d="M70 130 L110 130 L122 184 L58 184 Z" fill="#19A99B"/>
          <rect x="69" y="127" width="42" height="7" rx="3" fill="#A83878"/>`;

      case 'sweater-indigo': // Exact Default #3
        return `${fullTrousers('#8D5524', '#542F10')}
          ${longSleeves('#474787', '#36366E')}
          <rect x="60" y="96" width="60" height="48" rx="13" fill="#474787"/>
          <rect x="60" y="136" width="60" height="8" rx="4" fill="#36366E"/>
          <path d="M76 96 Q90 104 104 96" fill="none" stroke="#36366E" stroke-width="4" stroke-linecap="round"/>`;

      case 'magenta-denim': // Exact Default #4
        return `${bareLegsWithShorts('#3B82C4', '#EC48B2', '', '#5FA2DC')}
          ${shortArms('#C73399')}
          <rect x="66" y="96" width="48" height="46" rx="10" fill="#C73399"/>
          <path d="M78 96 Q90 104 102 96" fill="none" stroke="#A1227A" stroke-width="3" stroke-linecap="round"/>`;

      case 'red-sport': // Exact Default #5
        return `${bareLegsWithShorts('#2C3036', '#FFFFFF', '#E2E8F0')}
          ${shortArms('#EF4438')}
          <rect x="64" y="96" width="52" height="48" rx="10" fill="#EF4438"/>
          <path d="M77 96 Q90 104 103 96" fill="none" stroke="#C83025" stroke-width="3.5" stroke-linecap="round"/>`;

      case 'olive-cuffed': // Exact Default #6
        return `${fullTrousers('#3B4048', '#262A30', '#5E6673')}
          ${shortArms('#8E9B2F')}
          <rect x="65" y="96" width="50" height="47" rx="10" fill="#8E9B2F"/>
          <path d="M78 96 Q90 104 102 96" fill="none" stroke="#737E22" stroke-width="3" stroke-linecap="round"/>`;

      case 'koas-white': // Free FK Clinical Coat
        return `${fullTrousers('#1E3A5F', '#FFFFFF')}
          ${longSleeves('#FFFFFF', '#E2E8F0')}
          <rect x="63" y="96" width="54" height="58" rx="10" fill="#FFFFFF"/>
          <polygon points="79,96 101,96 90,136" fill="#38BDF8"/>
          <polygon points="78,96 90,134 72,118" fill="#E2E8F0"/>
          <polygon points="102,96 90,134 108,118" fill="#E2E8F0"/>
          <rect x="97" y="114" width="12" height="9" rx="2" fill="#1CB0F6"/>
          <line x1="90" y1="134" x2="90" y2="154" stroke="#CBD5E1" stroke-width="2"/>`;

      case 'scrub-bedah':
        return `${fullTrousers('#0D9488', '#14B8A6')}
          ${shortArms('#0D9488')}
          <rect x="63" y="96" width="54" height="49" rx="10" fill="#0D9488"/>
          <polygon points="80,96 100,96 90,111" fill="#0F766E"/>
          <rect x="97" y="114" width="12" height="13" rx="3" fill="#0F766E"/>
          <rect x="103" y="109" width="3" height="9" rx="1.5" fill="#FDE047"/>`;

      case 'scrub-igd':
        return `${fullTrousers('#1E293B', '#DC2626')}
          ${shortArms('#DC2626')}
          <rect x="63" y="96" width="54" height="49" rx="10" fill="#DC2626"/>
          <polygon points="80,96 100,96 90,112" fill="#991B1B"/>
          <rect x="63" y="133" width="54" height="6" fill="#1E293B"/>
          <rect x="97" y="112" width="12" height="12" rx="3" fill="#FFFFFF"/>
          <rect x="101.5" y="114.5" width="3" height="7" rx="1" fill="#DC2626"/>
          <rect x="99.5" y="116.5" width="7" height="3" rx="1" fill="#DC2626"/>`;

      case 'hoodie-clined':
        return `${fullTrousers('#334155', '#1CB0F6', '#475569')}
          ${longSleeves('#1CB0F6', '#0D8ECF')}
          <rect x="61" y="96" width="58" height="50" rx="13" fill="#1CB0F6"/>
          <path d="M72 96 Q90 108 108 96" fill="#0D8ECF"/>
          <line x1="83" y1="103" x2="83" y2="119" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="97" y1="103" x2="97" y2="119" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="73" y="126" width="34" height="15" rx="6" fill="#0D8ECF"/>
          <circle cx="90" cy="115" r="5" fill="#FFFFFF"/>`;

      case 'dokter-spesialis':
        return `${fullTrousers('#334155', '#1E293B')}
          ${longSleeves('#FFFFFF', '#CBD5E1')}
          <rect x="62" y="96" width="56" height="62" rx="10" fill="#FFFFFF"/>
          <polygon points="79,96 101,96 90,136" fill="#F1F5F9"/>
          <polygon points="87,102 93,102 95,130 90,136 85,130" fill="#10B981"/>
          <polygon points="78,96 90,134 70,120" fill="#E2E8F0"/>
          <polygon points="102,96 90,134 110,120" fill="#E2E8F0"/>
          <circle cx="104" cy="115" r="3.5" fill="#F59E0B"/>`;

      case 'batik-fk':
        return `${fullTrousers('#1F2937', '#451A03')}
          ${longSleeves('#92400E', '#78350F')}
          <rect x="63" y="96" width="54" height="50" rx="10" fill="#92400E"/>
          <g fill="#F59E0B" opacity="0.88">
            <polygon points="75,108 81,114 75,120 69,114"/>
            <polygon points="105,108 111,114 105,120 99,114"/>
            <polygon points="90,118 96,124 90,130 84,124"/>
            <polygon points="75,128 81,134 75,140 69,134"/>
            <polygon points="105,128 111,134 105,140 99,134"/>
          </g>
          <rect x="88" y="96" width="4" height="50" fill="#78350F"/>`;

      case 'apd-hazmat':
        return `${fullTrousers('#FEF08A', '#0EA5E9', '#38BDF8')}
          ${longSleeves('#FEF08A', '#38BDF8', '#14B8A6')}
          <rect x="62" y="96" width="56" height="52" rx="12" fill="#FEF08A"/>
          <rect x="87" y="96" width="6" height="52" fill="#38BDF8"/>
          <rect x="62" y="136" width="56" height="5" fill="#38BDF8"/>
          <circle cx="103" cy="116" r="6" fill="#0EA5E9"/>
          <rect x="101.8" y="112.5" width="2.4" height="7" rx="1" fill="#FFFFFF"/>
          <rect x="99.5" y="114.8" width="7" height="2.4" rx="1" fill="#FFFFFF"/>`;

      case 'chief-gold':
        return `${fullTrousers('#1E3A8A', '#B45309')}
          ${longSleeves('#FFFFFF', '#F59E0B')}
          <rect x="61" y="96" width="58" height="64" rx="11" fill="#FFFFFF"/>
          <rect x="62" y="96" width="14" height="6" rx="3" fill="#F59E0B"/>
          <rect x="104" y="96" width="14" height="6" rx="3" fill="#F59E0B"/>
          <polygon points="78,96 102,96 90,134" fill="#1E3A8A"/>
          <polygon points="87,102 93,102 94,126 90,132 86,126" fill="#F59E0B"/>
          <polygon points="78,96 90,134 70,120" fill="#FDE68A"/>
          <polygon points="102,96 90,134 110,120" fill="#FDE68A"/>
          <circle cx="90" cy="142" r="2.8" fill="#F59E0B"/>
          <circle cx="90" cy="151" r="2.8" fill="#F59E0B"/>`;

      case 'royal-crimson':
        return `${backAura}${fullTrousers('#18181B', '#991B1B')}
          ${longSleeves('#18181B', '#DC2626')}
          <rect x="61" y="96" width="58" height="64" rx="11" fill="#18181B"/>
          <polygon points="77,96 103,96 90,138" fill="#DC2626"/>
          <polygon points="77,96 90,136 69,120" fill="#991B1B"/>
          <polygon points="103,96 90,136 111,120" fill="#991B1B"/>
          <rect x="62" y="96" width="13" height="6" rx="3" fill="#F59E0B"/>
          <rect x="105" y="96" width="13" height="6" rx="3" fill="#F59E0B"/>
          <circle cx="90" cy="112" r="5" fill="#FDE047"/>
          <circle cx="90" cy="144" r="2.6" fill="#F59E0B"/>`;

      default:
        return `${bareLegsWithShorts('#18A899', '#3B82C4', '#FFFFFF')}
          ${longSleeves('#F5B800', '#DDA100')}
          <rect x="62" y="96" width="56" height="48" rx="12" fill="#F5B800"/>`;
    }
  }

  function renderAccessory(accId) {
    switch (accId) {
      case 'stethoscope':
        return `<g>
          <path d="M74 95 C72 114 82 122 90 122 C98 122 108 114 106 95" fill="none" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
          <path d="M106 106 C113 112 113 122 106 128" fill="none" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="105" cy="130" r="6" fill="#94A3B8"/>
          <circle cx="105" cy="130" r="3" fill="#E2E8F0"/>
          <circle cx="74" cy="96" r="2.8" fill="#CBD5E1"/>
        </g>`;
      case 'glasses-round':
        return `<g fill="none" stroke="#1E293B" stroke-width="2.6">
          <circle cx="78.5" cy="67" r="9.5" fill="rgba(255,255,255,0.22)"/>
          <circle cx="101.5" cy="67" r="9.5" fill="rgba(255,255,255,0.22)"/>
          <line x1="88" y1="67" x2="92" y2="67"/>
          <line x1="65" y1="66" x2="69" y2="67"/>
          <line x1="111" y1="67" x2="115" y2="66"/>
        </g>`;
      case 'mask-med':
        return `<g>
          <line x1="64" y1="73" x2="72" y2="75" stroke="#E2E8F0" stroke-width="2"/>
          <line x1="116" y1="73" x2="108" y2="75" stroke="#E2E8F0" stroke-width="2"/>
          <rect x="71" y="72" width="38" height="17" rx="6" fill="#7DD3FC"/>
          <line x1="75" y1="77" x2="105" y2="77" stroke="#38BDF8" stroke-width="1.6"/>
          <line x1="75" y1="83" x2="105" y2="83" stroke="#38BDF8" stroke-width="1.6"/>
        </g>`;
      case 'head-mirror':
        return `<g>
          <rect x="64" y="48" width="52" height="5" rx="2.5" fill="#475569"/>
          <circle cx="90" cy="48" r="10" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
          <circle cx="90" cy="48" r="3.2" fill="#334155"/>
        </g>`;
      case 'coffee-night':
        return `<g transform="translate(124,132)">
          <polygon points="0,4 16,4 13,22 3,22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
          <rect x="1" y="10" width="14" height="6" fill="#B45309"/>
          <rect x="-1" y="1" width="18" height="4" rx="2" fill="#334155"/>
          <path d="M5 -3 Q7 -7 5 -10 M11 -3 Q13 -7 11 -10" fill="none" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/>
        </g>`;
      case 'sunglasses':
        return `<g>
          <rect x="68" y="60" width="20" height="13" rx="4" fill="#111827"/>
          <rect x="92" y="60" width="20" height="13" rx="4" fill="#111827"/>
          <rect x="87" y="63" width="6" height="3" fill="#111827"/>
          <line x1="72" y1="63" x2="77" y2="69" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
          <line x1="96" y1="63" x2="101" y2="69" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
        </g>`;
      case 'crown-champ':
        return `<g>
          <polygon points="70,36 74,18 83,28 90,14 97,28 106,18 110,36" fill="#F59E0B"/>
          <rect x="70" y="33" width="40" height="5" rx="2.5" fill="#D97706"/>
          <circle cx="90" cy="27" r="2.8" fill="#EF4444"/>
          <circle cx="77" cy="30" r="2.2" fill="#38BDF8"/>
          <circle cx="103" cy="30" r="2.2" fill="#38BDF8"/>
        </g>`;
      case 'halo-legend':
        return `<g>
          <ellipse cx="90" cy="18" rx="26" ry="6.5" fill="none" stroke="#F59E0B" stroke-width="4.5"/>
          <ellipse cx="90" cy="18" rx="26" ry="6.5" fill="none" stroke="#FEF08A" stroke-width="2"/>
          <polygon points="56,22 58,26 62,27 58,29 56,33 54,29 50,27 54,26" fill="#F59E0B"/>
          <polygon points="124,14 126,18 130,19 126,21 124,25 122,21 118,19 122,18" fill="#F59E0B"/>
        </g>`;
      default:
        return '';
    }
  }

  function renderCharacterSvg(rawConfig, opts = {}) {
    const cfg = sanitizeConfig(rawConfig);
    const skin = SKIN_MAP.get(cfg.skin) || SKIN_TONES[0];
    const hc = HAIR_COLOR_MAP.get(cfg.hairColor) || HAIR_COLORS[0];
    const showBackdrop = opts.backdrop !== false;
    const isSenior = cfg.hair === 'senior' || cfg.facial === 'mustache';
    const browCol = cfg.hair === 'senior' ? hc.hex : '#262A30';
    const showBrows = cfg.hair === 'senior' || cfg.hair === 'flat-top' || cfg.facial === 'mustache';

    const facialSvg = cfg.facial === 'mustache'
      ? `<path d="M77 81 C78 74 87 73 90 77 C93 73 102 74 103 81 C99 83 93 82 90 80 C87 82 81 83 77 81 Z" fill="${hc.hex}"/>
         <circle cx="90" cy="74" r="3.4" fill="${skin.shade}"/>`
      : (cfg.facial === 'blush'
          ? `<ellipse cx="73" cy="76" rx="4.5" ry="2.6" fill="#F472B6" opacity="0.5"/>
             <ellipse cx="107" cy="76" rx="4.5" ry="2.6" fill="#F472B6" opacity="0.5"/>`
          : '');

    const smileSvg = cfg.facial === 'mustache'
      ? ''
      : `<path d="M85 78 Q90 82.5 95 78" fill="none" stroke="${skin.shade}" stroke-width="2.4" stroke-linecap="round"/>`;

    return `<svg class="char-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 220" aria-hidden="true">
      ${showBackdrop ? renderBackdropSvg(cfg.backdrop) : ''}
      <ellipse cx="90" cy="200" rx="36" ry="5.5" fill="rgba(15, 23, 42, 0.12)"/>
      <g class="char-body-group">
        ${renderBackHair(cfg.hair, hc)}
        ${renderOutfit(cfg.outfit, skin, cfg.body)}
        <!-- Neck -->
        <rect x="82" y="84" width="16" height="15" rx="6" fill="${skin.shade}"/>
        <!-- Ears -->
        <circle cx="63" cy="68" r="6.8" fill="${skin.ear}"/>
        <circle cx="117" cy="68" r="6.8" fill="${skin.ear}"/>
        <!-- Head (Signature Duolingo rounded-rectangle flat head) -->
        <rect x="65" y="42" width="50" height="47" rx="15" fill="${skin.hex}"/>
        <!-- Iconic Duolingo Vertical Oval Eyes -->
        <rect x="73" y="59" width="11" height="14" rx="5.5" fill="#FFFFFF"/>
        <rect x="96" y="59" width="11" height="14" rx="5.5" fill="#FFFFFF"/>
        <rect x="76.2" y="62.2" width="5.2" height="7.6" rx="2.6" fill="#262A30"/>
        <rect x="99.2" y="62.2" width="5.2" height="7.6" rx="2.6" fill="#262A30"/>
        ${showBrows ? `<rect x="72" y="53" width="12" height="3.2" rx="1.6" fill="${browCol}"/><rect x="96" y="53" width="12" height="3.2" rx="1.6" fill="${browCol}"/>` : ''}
        ${isSenior ? '' : `<circle cx="90" cy="72" r="2.1" fill="${skin.shade}" opacity="0.65"/>`}
        ${facialSvg}
        ${smileSvg}
        ${renderFrontHair(cfg.hair, hc)}
        ${renderAccessory(cfg.accessory)}
      </g>
    </svg>`;
  }

  // ── Runtime State & Unlock Evaluation ───────────────────────────────────
  const state = {
    loaded: false,
    userId: '',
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
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }

  function writeLocalCache() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        userId: state.userId,
        config: state.config,
        ownedItems: state.ownedItems,
        grantedItems: state.grantedItems,
      }));
    } catch {}
  }

  function readLocalProgress() {
    let xp = 0;
    let streak = 0;
    let diamonds = 0;
    try {
      xp = Math.max(0, Number(JSON.parse(localStorage.getItem('gaster_v11_xp') || '0')) || 0);
    } catch {}
    try {
      const ds = JSON.parse(localStorage.getItem('gaster_daily_streak_v1') || '{}');
      streak = Math.max(0, Number(ds?.streak ?? ds?.current ?? 0) || 0);
    } catch {}
    try {
      diamonds = Math.max(0, Number(localStorage.getItem('clined_card_diamonds_v1') || '0') || 0);
    } catch {}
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
    const all = [
      ...OUTFITS.map(x => ['outfit', x]),
      ...ACCESSORIES.map(x => ['accessory', x]),
      ...BACKDROPS.map(x => ['backdrop', x]),
    ];
    let unlocked = 0;
    for (const [cat, item] of all) if (isItemUnlocked(cat, item)) unlocked++;
    return { unlocked, total: all.length };
  }

  function getItemUnlockHint(item) {
    if (item.exclusive) return item.reqXp >= 100000 ? '100K XP / Admin' : 'Eksklusif Admin';
    const parts = [];
    if (item.reqXp > 0) parts.push(`${item.reqXp.toLocaleString('id-ID')} XP`);
    if (item.reqStreak > 0) parts.push(`Streak ${item.reqStreak}h`);
    return parts.length ? `atau ${parts.join(' / ')}` : '';
  }

  // ── Mount & Render Home + Profile Showcase Cards ────────────────────────
  function buildCardHtml(variant) {
    const outfitObj = OUTFIT_MAP.get(state.config.outfit) || OUTFITS[0];
    const accObj = ACCESSORY_MAP.get(state.config.accessory) || ACCESSORIES[0];
    const bdObj = BACKDROP_MAP.get(state.config.backdrop) || BACKDROPS[0];
    const sum = unlockedCountSummary();
    const isProfile = variant === 'profile';

    return `
      <button type="button" class="char-avatar-stage" data-open-char-studio aria-label="Buka Editor Kostum Karakter" style="background:${bdObj.bg}">
        ${renderCharacterSvg(state.config)}
      </button>
      <div class="char-card-info">
        <span class="char-card-kicker">✨ KARAKTER CLINED</span>
        <h3 class="char-card-title">${escHtml(outfitObj.name)}</h3>
        <p class="char-card-sub">${accObj.id !== 'none' ? `Aksesoris: ${escHtml(accObj.name)}` : '6 karakter default + kostum medis & aksesoris'}</p>
        <div class="char-card-pills">
          <span class="char-mini-pill">🧥 ${sum.unlocked}/${sum.total} Terbuka</span>
          <span class="char-mini-pill is-dia">💎 ${state.diamonds.toLocaleString('id-ID')}</span>
        </div>
        <div class="char-card-actions">
          <button type="button" class="char-edit-btn" data-open-char-studio>${isProfile ? '🎨 Buka Lemari Kostum' : '👕 Ganti Kostum'}</button>
          ${isProfile && state.isAdmin ? '<button type="button" class="char-admin-btn" data-open-char-admin>👑 Grant Kostum</button>' : ''}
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

  function renderStudioContent() {
    if (!modalLayer) return;
    const d = state.draft;
    const outfitObj = OUTFIT_MAP.get(d.outfit) || OUTFITS[0];
    const accObj = ACCESSORY_MAP.get(d.accessory) || ACCESSORIES[0];
    const bdObj = BACKDROP_MAP.get(d.backdrop) || BACKDROPS[0];

    const draftOutfitUnlocked = isItemUnlocked('outfit', outfitObj);
    const draftAccUnlocked = isItemUnlocked('accessory', accObj);
    const draftBdUnlocked = isItemUnlocked('backdrop', bdObj);
    const allDraftUnlocked = draftOutfitUnlocked && draftAccUnlocked && draftBdUnlocked;

    const lp = readLocalProgress();
    const curXp = Math.max(state.xp, lp.xp);
    const curStreak = Math.max(state.streak, lp.streak);

    const tabs = [
      { id: 'defaults',   label: '⭐ 6 Default' },
      { id: 'outfit',     label: '🥼 Kostum' },
      { id: 'hair',       label: '💇 Rambut' },
      { id: 'skin',       label: '🎨 Kulit & Wajah' },
      { id: 'accessory',  label: '🩺 Aksesoris' },
      { id: 'backdrop',   label: '🏞️ Latar' },
      ...(state.isAdmin ? [{ id: 'admin', label: '👑 Grant Admin' }] : []),
    ];

    let tabBody = '';
    if (state.activeTab === 'defaults') {
      tabBody = `
        <div class="char-section-lbl">Pilih 1 dari 6 Karakter Default (Gratis)</div>
        <div class="char-option-grid">
          ${PRESETS.map(p => {
            const sel = d.preset === p.id && d.outfit === p.config.outfit && d.hair === p.config.hair;
            return `<button type="button" class="char-item-card${sel ? ' is-selected' : ''}" data-char-preset="${p.id}">
              <span class="char-item-thumb">${renderCharacterSvg(p.config)}</span>
              <span class="char-item-name">${escHtml(p.name)}</span>
              <span class="char-item-badge is-free">Gratis</span>
            </button>`;
          }).join('')}
        </div>`;
    } else if (state.activeTab === 'outfit' || state.activeTab === 'accessory' || state.activeTab === 'backdrop') {
      const cat = state.activeTab;
      const list = cat === 'outfit' ? OUTFITS : (cat === 'accessory' ? ACCESSORIES : BACKDROPS);
      const selectedVal = d[cat];
      tabBody = `
        <div class="char-section-lbl">${cat === 'outfit' ? 'Kostum Medis & Kasual' : (cat === 'accessory' ? 'Aksesoris Karakter' : 'Latar Kartu Karakter')}</div>
        <div class="char-option-grid">
          ${list.map(item => {
            const unlocked = isItemUnlocked(cat, item);
            const sel = selectedVal === item.id;
            const previewCfg = { ...d, [cat]: item.id };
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
              <span class="char-item-thumb">${renderCharacterSvg(previewCfg)}</span>
              <span class="char-item-name">${escHtml(item.name)}</span>
              ${badge}
              ${reqText ? `<span class="char-item-req">${escHtml(reqText)}</span>` : ''}
              ${buyBtn}
            </button>`;
          }).join('')}
        </div>`;
    } else if (state.activeTab === 'hair') {
      tabBody = `
        <div class="char-section-lbl">Warna Rambut / Hijab (Gratis)</div>
        <div class="char-swatch-row">
          ${HAIR_COLORS.map(c => `
            <button type="button" class="char-swatch-btn${d.hairColor === c.id ? ' is-selected' : ''}" data-char-pick="hairColor:${c.id}">
              <span class="char-swatch-dot" style="background:${c.hex}"></span>${escHtml(c.name)}
            </button>`).join('')}
        </div>
        <div class="char-section-lbl mt">Model Rambut &amp; Hijab (Gratis)</div>
        <div class="char-option-grid">
          ${HAIR_STYLES.map(h => `
            <button type="button" class="char-item-card${d.hair === h.id ? ' is-selected' : ''}" data-char-pick="hair:${h.id}">
              <span class="char-item-thumb">${renderCharacterSvg({ ...d, hair: h.id })}</span>
              <span class="char-item-name">${escHtml(h.name)}</span>
              <span class="char-item-badge is-free">Gratis</span>
            </button>`).join('')}
        </div>`;
    } else if (state.activeTab === 'skin') {
      tabBody = `
        <div class="char-section-lbl">Warna Kulit (Gratis)</div>
        <div class="char-swatch-row">
          ${SKIN_TONES.map(s => `
            <button type="button" class="char-swatch-btn${d.skin === s.id ? ' is-selected' : ''}" data-char-pick="skin:${s.id}">
              <span class="char-swatch-dot" style="background:${s.hex}"></span>${escHtml(s.name)}
            </button>`).join('')}
        </div>
        <div class="char-section-lbl mt">Detail Wajah (Gratis)</div>
        <div class="char-option-grid">
          ${FACIAL_STYLES.map(f => `
            <button type="button" class="char-item-card${d.facial === f.id ? ' is-selected' : ''}" data-char-pick="facial:${f.id}">
              <span class="char-item-thumb">${renderCharacterSvg({ ...d, facial: f.id })}</span>
              <span class="char-item-name">${escHtml(f.name)}</span>
              <span class="char-item-badge is-free">Gratis</span>
            </button>`).join('')}
        </div>`;
    } else if (state.activeTab === 'admin' && state.isAdmin) {
      const grantableOpts = [
        ...OUTFITS.filter(x => !x.free).map(x => ({ key: `outfit:${x.id}`, label: `Kostum: ${x.name}${x.exclusive ? ' (Eksklusif)' : ''}` })),
        ...ACCESSORIES.filter(x => !x.free).map(x => ({ key: `accessory:${x.id}`, label: `Aksesoris: ${x.name}${x.exclusive ? ' (Eksklusif)' : ''}` })),
        ...BACKDROPS.filter(x => !x.free).map(x => ({ key: `backdrop:${x.id}`, label: `Latar: ${x.name}` })),
      ];
      tabBody = `
        <div class="char-admin-box">
          <b>👑 Berikan Kostum Eksklusif / Langka ke Username</b>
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
      ? 'Semua pilihan siap dipasang & otomatis tersinkron ke semua perangkat.'
      : 'Pratinjau memakai item terkunci — beli dulu pakai Diamond atau capai target XP/Streak untuk memasang.';

    modalLayer.innerHTML = `
      <div class="char-studio-modal" role="dialog" aria-modal="true" aria-labelledby="charStudioTitle">
        <div class="char-studio-head">
          <div class="char-studio-head-title">
            <h3 id="charStudioTitle">🎨 Studio Karakter CLINED</h3>
            <small>Pilih dari 6 karakter default atau racik kostum medismu sendiri</small>
          </div>
          <div class="char-studio-head-right">
            <span class="char-wallet-pill">💎 ${state.diamonds.toLocaleString('id-ID')}</span>
            <button type="button" class="char-close-btn" data-char-close aria-label="Tutup">×</button>
          </div>
        </div>
        <div class="char-studio-body">
          <div class="char-preview-pane">
            <div class="char-stage-box" style="background:${bdObj.bg}">
              <span class="char-stage-badge">${escHtml(outfitObj.tag || 'Kostum')}</span>
              ${renderCharacterSvg(d)}
            </div>
            <div class="char-preview-meta">
              <b>${escHtml(outfitObj.name)}</b>
              <small>${accObj.id !== 'none' ? escHtml(accObj.name) : 'Tanpa aksesoris'} · ${escHtml(bdObj.name)}</small>
            </div>
            <div class="char-preview-stats">
              <span class="char-stat-chip">⚡ ${curXp.toLocaleString('id-ID')} XP</span>
              <span class="char-stat-chip">🔥 Streak ${curStreak}h</span>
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
        window.showToast?.(data.error || 'Gagal membeli kostum.', true);
        return;
      }
      state.ownedItems = Array.isArray(data.ownedItems) ? data.ownedItems : [...new Set([...state.ownedItems, itemKey])];
      if (data.diamonds !== undefined) syncDiamondsToApp(data.diamonds);
      const [cat, id] = itemKey.split(':');
      if (cat && id) state.draft[cat] = id;
      writeLocalCache();
      renderCards();
      renderStudioContent();
      window.showToast?.('🎉 Kostum berhasil dibuka & siap dipasang!');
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
        body: JSON.stringify({
          config: state.draft,
          clientXp: lp.xp,
          clientStreak: lp.streak,
        }),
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
      window.showToast?.('✨ Karakter & kostum berhasil disimpan!');
      closeStudio();
    } catch {
      // Offline / guest fallback: save locally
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
      window.showToast?.('Isi username & pilih kostum dulu.', true);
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
        ? `Kostum dicabut dari @${data.username}.`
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
      const p = PRESETS.find(x => x.id === presetEl.dataset.charPreset);
      if (p) {
        state.draft = { ...state.draft, ...p.config, backdrop: state.draft.backdrop };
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

  // ── Server Sync & Lifecycle ─────────────────────────────────────────────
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
        const lp = readLocalProgress();
        state.diamonds = Math.max(0, Number(data.diamonds) || 0);
        if (lp.diamonds !== state.diamonds && data.diamonds > 0) {
          try { localStorage.setItem('clined_card_diamonds_v1', String(state.diamonds)); } catch {}
        }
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
        state.diamonds = p.diamonds || state.diamonds;
        renderCards();
        fetchCharacterState();
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  window.CLINED_CHARACTER = {
    PRESETS,
    OUTFITS,
    ACCESSORIES,
    BACKDROPS,
    SKIN_TONES,
    HAIR_COLORS,
    HAIR_STYLES,
    renderCharacterSvg,
    openStudio,
    closeStudio,
    refresh: fetchCharacterState,
    getState: () => ({ ...state, config: { ...state.config } }),
  };
})();
