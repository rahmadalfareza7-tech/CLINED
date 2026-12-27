/* ============================================================================
   CLINED · Studio Karakter (6 Karakter × 21 Variasi = 126 Kostum Transparan)
   - Dikelompokkan sederhana per 6 karakter: Tobi, Flora, Opa, Zoe, Kai, Maya
   - Tiap karakter punya 1 Default + 10 Kasual + 10 Tema Profesi/Musim/Aktivitas
   - PNG transparan seragam 260x400 px (baseline kaki sejajar, nol lompat)
   - Hybrid Unlocks: 3 kostum/karakter gratis + Diamond / XP / Streak + Admin Grant
   - Tampil di Beranda (#homeCharacterCard) & Profil (#profileCharacterCard)
   ============================================================================ */
(function initClinedCharacterStudio() {
  'use strict';

  const LS_KEY = 'clined_character_studio_v4';

  const SKIN_TIERS = {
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
  };

  const RAW_ROSTER = [{"id":"tobi","name":"Tobi","subtitle":"Rambut Spiky","folder":"01_tobi_anak_laki_laki","accent":"#F59E0B","legacy":["preset-budi","base-1"],"vars":[[1,1,"topi_teal_kacamata_sweater_kuning"],[2,1,"beanie_kuning_jaket_merah"],[3,1,"headphone_hoodie_hijau"],[4,1,"headband_kaos_garis_biru"],[5,1,"kacamata_teal_jaket_varsity"],[6,1,"topi_navy_kaos_ungu_tas"],[7,1,"baret_hijau_cardigan_teal"],[8,1,"kacamata_hitam_polo_coral"],[9,1,"syal_merah_sweater_garis"],[10,1,"bucket_hat_overall_mint"],[11,2,"jas_hujan_kuning"],[12,2,"jaket_musim_dingin_oranye"],[13,2,"detektif_trench_coat"],[14,2,"jersey_sepak_bola_merah"],[15,2,"celemek_pelukis"],[16,2,"petualang_safari"],[17,2,"koki_putih"],[18,2,"helm_skateboard_ungu"],[19,2,"piyama_biru_polkadot"],[20,2,"pekebun_overall_hijau"]]},{"id":"flora","name":"Flora","subtitle":"Bob Navy","folder":"02_flora_wanita_bob","accent":"#14B8A6","legacy":["preset-sari","base-2"],"vars":[[1,1,"kacamata_teal_rok_teal"],[2,1,"baret_ungu_turtleneck_mustard"],[3,1,"beanie_kuning_sweater_pink"],[4,1,"kacamata_cokelat_kalung_mutiara"],[5,1,"bucket_hat_pink_kaos_garis"],[6,1,"visor_coral_olahraga_teal"],[7,1,"kacamata_hitam_rompi_olive_tas"],[8,1,"bando_merah_cardigan_merah"],[9,1,"kacamata_ungu_kemeja_biru"],[10,1,"syal_mint_sweater_oranye"],[11,2,"trench_coat_cokelat"],[12,2,"parka_musim_dingin_teal"],[13,2,"koki_celemek_putih"],[14,2,"pelukis_celemek_palet"],[15,2,"jas_hujan_kuning"],[16,2,"olahraga_tenis_putih"],[17,2,"pendaki_gunung_ransel"],[18,2,"blazer_kantor_navy"],[19,2,"overall_denim_kaos_garis"],[20,2,"piyama_ungu_bintang"]]},{"id":"opa","name":"Opa","subtitle":"Kakek Berkumis","folder":"03_opa_kakek_berkumis","accent":"#6366F1","legacy":["preset-hadi","base-3"],"vars":[[1,1,"topi_hijau_sweater_ungu"],[2,1,"kacamata_bulat_sweater_garis"],[3,1,"dasi_kupu_rompi_abu"],[4,1,"syal_kuning_cardigan_hijau"],[5,1,"topi_fedora_polo_coral"],[6,1,"topi_navy_jaket_olive"],[7,1,"kacamata_teal_sweater_mustard"],[8,1,"baret_merah_turtleneck_abu"],[9,1,"kacamata_hitam_kemeja_hawaii"],[10,1,"kacamata_suspender_merah"],[11,2,"nelayan_rompi_topi"],[12,2,"mantel_musim_dingin_earmuffs"],[13,2,"pekebun_celemek_topi_jerami"],[14,2,"setelan_tweed_formal"],[15,2,"koki_celemek_putih"],[16,2,"petualang_safari"],[17,2,"jas_hujan_kuning"],[18,2,"pelukis_jaket_biru"],[19,2,"tracksuit_olahraga_biru"],[20,2,"cardigan_hijau_kotak"]]},{"id":"zoe","name":"Zoe","subtitle":"Cepol Ganda","folder":"04_zoe_anak_perempuan_cepol","accent":"#EC4899","legacy":["preset-nadia","base-4"],"vars":[[1,1,"ikat_kuning_kaos_magenta_tas"],[2,1,"bucket_hat_pink_hoodie_pink"],[3,1,"kacamata_ungu_rok_teal"],[4,1,"visor_coral_kaos_mint"],[5,1,"bando_merah_rok_pink"],[6,1,"kacamata_hitam_overall_denim"],[7,1,"beanie_kuning_cardigan_teal"],[8,1,"kacamata_hitam_sweater_coral"],[9,1,"baret_ungu_kemeja_biru"],[10,1,"headphone_sweater_merah"],[11,2,"jas_hujan_kuning"],[12,2,"parka_musim_dingin_syal"],[13,2,"sepatu_roda_helm_pink"],[14,2,"pelukis_celemek_teal"],[15,2,"pekebun_overall_hijau"],[16,2,"jersey_sepak_bola_biru"],[17,2,"detektif_cilik_trench"],[18,2,"petualang_safari_oranye"],[19,2,"piyama_ungu_awan"],[20,2,"koki_celemek_putih"]]},{"id":"kai","name":"Kai","subtitle":"Flat-Top","folder":"05_kai_pria_muda_flat_top","accent":"#EF4444","legacy":["preset-raka","base-5"],"vars":[[1,1,"kacamata_hitam_track_merah"],[2,1,"topi_teal_sweater_kuning"],[3,1,"headphone_hoodie_oranye"],[4,1,"kacamata_hitam_polo_biru"],[5,1,"headband_jersey_hijau"],[6,1,"beanie_kuning_sweater_garis"],[7,1,"kacamata_bulat_kemeja_olive_tas"],[8,1,"topi_navy_sweater_ungu"],[9,1,"syal_coral_cardigan_krem"],[10,1,"kacamata_merah_kaos_coral"],[11,2,"jaket_puffer_hijau_beanie"],[12,2,"montir_wearpack_navy"],[13,2,"koki_putih"],[14,2,"pesepeda_helm_kuning"],[15,2,"pendaki_ransel_khaki"],[16,2,"jas_hujan_kuning"],[17,2,"blazer_semi_formal_hitam"],[18,2,"pelukis_kemeja_olive"],[19,2,"jersey_basket_merah"],[20,2,"hoodie_abu_santai"]]},{"id":"maya","name":"Maya","subtitle":"Belah Samping","folder":"06_maya_wanita_belah_samping","accent":"#84CC16","legacy":["preset-ayu","base-6"],"vars":[[1,1,"beanie_kuning_kamera_olive"],[2,1,"kacamata_teal_sweater_coral"],[3,1,"bucket_hat_pink_rok_pink"],[4,1,"kacamata_hitam_kaos_garis_tas"],[5,1,"baret_ungu_cardigan_navy"],[6,1,"kacamata_hitam_hoodie_oranye"],[7,1,"visor_coral_kaos_mint"],[8,1,"jepit_syal_merah_sweater_pink"],[9,1,"kacamata_cokelat_kemeja_biru"],[10,1,"bucket_hat_hijau_rompi_olive"],[11,2,"jas_hujan_kuning"],[12,2,"jaket_musim_dingin_oranye"],[13,2,"koki_celemek_putih"],[14,2,"pelukis_outer_biru"],[15,2,"jersey_sepak_bola_biru"],[16,2,"pendaki_gunung_ransel"],[17,2,"blazer_kantor_navy"],[18,2,"sweater_mustard_syal_merah"],[19,2,"pekebun_overall_hijau"],[20,2,"jaket_denim_biru"]]}];

  function formatSlug(slug) {
    return String(slug || '')
      .split('_')
      .filter(Boolean)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  const ROSTER = RAW_ROSTER.map(ch => {
    const defId = `${ch.id}_00_default`;
    const defImg = `assets/characters/skins/${ch.folder}/${defId}.png`;
    const skins = [
      { id: defId, character: ch.id, index: 0, set: 0, name: 'Default', image: defImg, ...SKIN_TIERS[0], exclusive: false },
      ...ch.vars.map(([idx, set, slug]) => {
        const pad = String(idx).padStart(2, '0');
        const id = `${ch.id}_${pad}_${slug}`;
        const tier = SKIN_TIERS[idx] || SKIN_TIERS[10];
        return {
          id,
          character: ch.id,
          index: idx,
          set,
          name: formatSlug(slug),
          image: `assets/characters/skins/${ch.folder}/${id}.png`,
          ...tier,
          exclusive: false,
        };
      }),
    ];
    return {
      id: ch.id,
      name: ch.name,
      subtitle: ch.subtitle,
      accent: ch.accent,
      legacy: ch.legacy,
      defaultSkin: defId,
      defaultImage: defImg,
      skins,
    };
  });

  const ALL_PUBLIC_SKINS = ROSTER.flatMap(c => c.skins);

  const EXCLUSIVE_SKINS = [
    { id: 'exc_pete_farmer',     character: 'exclusive', index: 1,  set: 98, name: 'Pete',              image: 'assets/characters/skins/08_exclusive/exc_pete_farmer.png',     free: false, price: 250, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_dr_yulje',        character: 'exclusive', index: 2,  set: 98, name: 'Oh Yi-young',       image: 'assets/characters/skins/08_exclusive/exc_dr_yulje.png',        free: false, price: 260, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_karina',          character: 'exclusive', index: 3,  set: 98, name: 'Karina',            image: 'assets/characters/skins/08_exclusive/exc_karina.png',          free: false, price: 280, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_lewis_hamilton',  character: 'exclusive', index: 4,  set: 98, name: 'Lewis Hamilton',    image: 'assets/characters/skins/08_exclusive/exc_lewis_hamilton.png',  free: false, price: 380, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_max_verstappen',  character: 'exclusive', index: 5,  set: 98, name: 'Max Verstappen',    image: 'assets/characters/skins/08_exclusive/exc_max_verstappen.png',  free: false, price: 380, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_charles_leclerc', character: 'exclusive', index: 6,  set: 98, name: 'Charles Leclerc',   image: 'assets/characters/skins/08_exclusive/exc_charles_leclerc.png', free: false, price: 380, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_minato',          character: 'exclusive', index: 7,  set: 98, name: 'Minato',            image: 'assets/characters/skins/08_exclusive/exc_minato.png',          free: false, price: 400, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_luffy',           character: 'exclusive', index: 8,  set: 98, name: 'Luffy',             image: 'assets/characters/skins/08_exclusive/exc_luffy.png',           free: false, price: 420, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_dante',           character: 'exclusive', index: 9,  set: 98, name: 'Dante',             image: 'assets/characters/skins/08_exclusive/exc_dante.png',           free: false, price: 420, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_itachi',          character: 'exclusive', index: 10, set: 98, name: 'Itachi',            image: 'assets/characters/skins/08_exclusive/exc_itachi.png',          free: false, price: 450, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_kratos',          character: 'exclusive', index: 11, set: 98, name: 'Kratos',            image: 'assets/characters/skins/08_exclusive/exc_kratos.png',          free: false, price: 480, reqXp: 0, reqStreak: 0, exclusive: true },
    { id: 'exc_naruto_sixpaths', character: 'exclusive', index: 12, set: 98, name: 'Naruto Six Paths',  image: 'assets/characters/skins/08_exclusive/exc_naruto_sixpaths.png', free: false, price: 500, reqXp: 0, reqStreak: 0, exclusive: true },
  ];

  const EXCLUSIVE_CHAR_GROUP = {
    id: 'exclusive',
    name: 'Eksklusif',
    subtitle: 'Edisi Premium',
    accent: '#D97706',
    legacy: [],
    isPremiumGroup: true,
    defaultSkin: 'exc_naruto_sixpaths',
    defaultImage: 'assets/characters/skins/08_exclusive/exc_naruto_sixpaths.png',
    skins: EXCLUSIVE_SKINS,
  };

  const DONATOR_SKINS = [
    { id: 'don_lamine_yamal', character: 'donator', index: 1, set: 97, name: 'Lamine Yamal', image: 'assets/characters/skins/09_donator/don_lamine_yamal.png', free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, donorOnly: true },
    { id: 'don_invincible',   character: 'donator', index: 2, set: 97, name: 'Invincible',   image: 'assets/characters/skins/09_donator/don_invincible.png',   free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, donorOnly: true },
  ];

  const DONATOR_CHAR_GROUP = {
    id: 'donator',
    name: 'Donator',
    subtitle: 'Khusus Donator',
    accent: '#7C3AED',
    legacy: [],
    donorOnly: true,
    defaultSkin: 'don_lamine_yamal',
    defaultImage: 'assets/characters/skins/09_donator/don_lamine_yamal.png',
    skins: DONATOR_SKINS,
  };

  const ADMIN_EXCLUSIVE_SKINS = [
    { id: 'admin_jason_duval',   character: 'admin', index: 1, set: 99, name: 'Jason Duval',   image: 'assets/characters/skins/07_admin_exclusive/admin_jason_duval.png',   free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true },
    { id: 'admin_arthur_morgan', character: 'admin', index: 2, set: 99, name: 'Arthur Morgan', image: 'assets/characters/skins/07_admin_exclusive/admin_arthur_morgan.png', free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true },
    { id: 'admin_jimmy_hopkins', character: 'admin', index: 3, set: 99, name: 'Jimmy Hopkins', image: 'assets/characters/skins/07_admin_exclusive/admin_jimmy_hopkins.png', free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true },
    { id: 'admin_carl_johnson',  character: 'admin', index: 4, set: 99, name: 'Carl Johnson',  image: 'assets/characters/skins/07_admin_exclusive/admin_carl_johnson.png',  free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true },
    { id: 'admin_heisenberg',    character: 'admin', index: 5, set: 99, name: 'Heisenberg',    image: 'assets/characters/skins/07_admin_exclusive/admin_heisenberg.png',    free: false, price: 0, reqXp: 0, reqStreak: 0, exclusive: true, adminOnly: true },
  ];

  const ADMIN_CHAR_GROUP = {
    id: 'admin',
    name: 'Admin',
    subtitle: 'Eksklusif Admin',
    accent: '#DC2626',
    legacy: [],
    adminOnly: true,
    defaultSkin: 'admin_jason_duval',
    defaultImage: 'assets/characters/skins/07_admin_exclusive/admin_jason_duval.png',
    skins: ADMIN_EXCLUSIVE_SKINS,
  };

  const ALL_SKINS = [...ALL_PUBLIC_SKINS, ...EXCLUSIVE_SKINS, ...DONATOR_SKINS, ...ADMIN_EXCLUSIVE_SKINS];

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

  const CHAR_MAP = new Map([...ROSTER, EXCLUSIVE_CHAR_GROUP, DONATOR_CHAR_GROUP, ADMIN_CHAR_GROUP].map(c => [c.id, c]));
  const SKIN_MAP = new Map(ALL_SKINS.map(s => [s.id, s]));
  const AURA_MAP = new Map(AURAS.map(x => [x.id, x]));
  const BACKDROP_MAP = new Map(BACKDROPS.map(x => [x.id, x]));
  const LEGACY_MAP = new Map();
  for (const c of ROSTER) for (const k of c.legacy) LEGACY_MAP.set(k, c.id);

  const DEFAULT_CFG = { character: ROSTER[0].id, skin: ROSTER[0].defaultSkin, aura: 'none', backdrop: 'cream' };

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function sanitizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    let charId = CHAR_MAP.has(src.character) ? src.character : null;
    if (!charId && src.base && LEGACY_MAP.has(src.base)) charId = LEGACY_MAP.get(src.base);
    if (!charId && src.preset && LEGACY_MAP.has(src.preset)) charId = LEGACY_MAP.get(src.preset);

    let skinObj = SKIN_MAP.get(src.skin) || null;
    if (skinObj) {
      charId = skinObj.character;
    } else {
      const ch = CHAR_MAP.get(charId) || ROSTER[0];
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

  // ── Backdrop & Aura SVG Layers ──────────────────────────────────────────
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

  function renderCharacterHtml(rawConfig, opts = {}) {
    const cfg = sanitizeConfig(rawConfig);
    const skinObj = SKIN_MAP.get(cfg.skin) || ALL_SKINS[0];
    const chObj = CHAR_MAP.get(cfg.character) || ROSTER[0];
    const showBackdrop = opts.backdrop !== false;
    const animate = opts.animate !== false;
    const lazy = opts.lazy ? ' loading="lazy"' : '';

    return `<span class="char-stage-layers${animate ? ' is-animated' : ''}">
      ${showBackdrop ? renderBackdropSvg(cfg.backdrop) : ''}
      ${renderAuraSvg(cfg.aura)}
      <span class="char-figure-wrap">
        <img class="char-skin-img" src="${skinObj.image}" alt="${escHtml(chObj.name + ' · ' + skinObj.name)}"${lazy} draggable="false">
      </span>
    </span>`;
  }

  // ── Runtime State & Unlock Evaluation ───────────────────────────────────
  const state = {
    loaded: false,
    isAdmin: false,
    diamonds: 0,
    xp: 0,
    streak: 0,
    config: { ...DEFAULT_CFG },
    draft: { ...DEFAULT_CFG },
    ownedItems: [],
    grantedItems: [],
    activeTab: 'skins',
    adminGrants: [],
    saving: false,
    buying: false,
  };

  function readLocalCache() {
    try {
      const raw = localStorage.getItem(LS_KEY) || localStorage.getItem('clined_character_studio_v3') || localStorage.getItem('clined_character_studio_v2');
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
    if (item.adminOnly) return Boolean(state.isAdmin);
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
    let unlocked = 0;
    for (const s of ALL_PUBLIC_SKINS) if (isItemUnlocked('skin', s)) unlocked++;
    return { unlocked, total: ALL_PUBLIC_SKINS.length };
  }

  function getItemUnlockHint(item) {
    if (item.adminOnly) return 'Hanya bisa dipakai Admin';
    if (item.donorOnly) return 'Khusus Donator (Grant Admin)';
    if (item.exclusive && item.price > 0) return 'Khusus Diamond';
    if (item.exclusive) return 'Eksklusif Admin';
    const parts = [];
    if (item.reqXp > 0) parts.push(`${item.reqXp.toLocaleString('id-ID')} XP`);
    if (item.reqStreak > 0) parts.push(`Streak ${item.reqStreak}h`);
    return parts.length ? `atau ${parts.join(' / ')}` : '';
  }

  // ── Mount & Render Home (Inline Dock) + Profile Showcase Cards ──────────
  function buildHomeDockHtml() {
    const bdObj = BACKDROP_MAP.get(state.config.backdrop) || BACKDROPS[0];
    return `
      <button type="button" class="char-inline-stage" data-open-char-studio aria-label="Pilih Karakter CLINED" style="background:${bdObj.bg}">
        ${renderCharacterHtml(state.config)}
      </button>
      <button type="button" class="char-inline-btn" data-open-char-studio>Pilih Karakter</button>`;
  }

  function buildCardHtml(variant) {
    if (variant === 'home') return buildHomeDockHtml();
    const chObj = CHAR_MAP.get(state.config.character) || ROSTER[0];
    const skinObj = SKIN_MAP.get(state.config.skin) || chObj.skins[0];
    const bdObj = BACKDROP_MAP.get(state.config.backdrop) || BACKDROPS[0];
    const sum = unlockedCountSummary();

    return `
      <button type="button" class="char-avatar-stage" data-open-char-studio aria-label="Buka Studio Karakter & Kostum" style="background:${bdObj.bg}">
        ${renderCharacterHtml(state.config)}
      </button>
      <div class="char-card-info">
        <h3 class="char-card-title">${escHtml(chObj.name)} · ${escHtml(skinObj.name)}</h3>
        <div class="char-card-pills">
          <span class="char-mini-pill"><img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/palette.svg" alt="" width="15" height="15">${sum.unlocked}/${sum.total} Kostum</span>
          <span class="char-mini-pill is-dia"><img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/diamond-gem.svg" alt="" width="15" height="15">${state.diamonds.toLocaleString('id-ID')}</span>
        </div>
        <div class="char-card-actions">
          <button type="button" class="char-edit-btn" data-open-char-studio>Pilih Karakter</button>
          ${state.isAdmin ? '<button type="button" class="char-admin-btn" data-open-char-admin><img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/crown-gold.svg" alt="" width="15" height="15">Grant Admin</button>' : ''}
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

  // ── Interactive 6-Character Studio Modal ────────────────────────────────
  let modalLayer = null;

  function closeStudio() {
    if (modalLayer) {
      modalLayer.remove();
      modalLayer = null;
    }
  }

  function csIco(slug, sz = 14) {
    return `<img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/${slug}.svg" alt="" width="${sz}" height="${sz}">`;
  }

  function renderSkinCard(skin, selectedId) {
    const unlocked = isItemUnlocked('skin', skin);
    const sel = selectedId === skin.id;
    const itemKey = `skin:${skin.id}`;
    const badge = skin.adminOnly
      ? (unlocked
          ? `<span class="char-item-badge is-exclusive">${csIco('crown-gold')}Khusus Admin ✓</span>`
          : `<span class="char-item-badge is-exclusive">${csIco('lock')}Khusus Admin</span>`)
      : (skin.donorOnly
          ? (unlocked
              ? `<span class="char-item-badge is-donator">${csIco('energy-heart')}Donator ✓</span>`
              : `<span class="char-item-badge is-donator">${csIco('energy-heart')}Khusus Donator</span>`)
          : (skin.exclusive && skin.price > 0
              ? (unlocked
                  ? `<span class="char-item-badge is-premium">${csIco('star-gold')}Eksklusif ✓</span>`
                  : `<span class="char-item-badge is-premium">${csIco('star-gold')}${csIco('diamond-gem')}${skin.price}</span>`)
              : (skin.free
                  ? '<span class="char-item-badge is-free">Gratis</span>'
                  : (unlocked
                      ? '<span class="char-item-badge is-owned">Terbuka ✓</span>'
                      : `<span class="char-item-badge is-price">${csIco('diamond-gem')}${skin.price}</span>`))));
    const reqText = !unlocked ? getItemUnlockHint(skin) : '';
    const buyBtn = (!unlocked && skin.price > 0)
      ? `<span class="char-item-buy-btn" role="button" tabindex="0" data-char-buy="${itemKey}">Beli ${skin.price} ${csIco('diamond-gem', 13)}</span>`
      : '';
    return `<button type="button" class="char-item-card${sel ? ' is-selected' : ''}${unlocked ? '' : ' is-locked'}" data-char-skin="${skin.id}">
      <span class="char-item-thumb char-item-thumb-skin">
        <img class="char-skin-thumb-img" src="${skin.image}" alt="${escHtml(skin.name)}" loading="lazy" draggable="false">
      </span>
      <span class="char-item-name">${escHtml(skin.name)}</span>
      ${badge}
      ${reqText ? `<span class="char-item-req">${escHtml(reqText)}</span>` : ''}
      ${buyBtn}
    </button>`;
  }

  function renderStudioContent() {
    if (!modalLayer) return;
    const d = state.draft;
    const chObj = CHAR_MAP.get(d.character) || ROSTER[0];
    const skinObj = SKIN_MAP.get(d.skin) || chObj.skins[0];
    const auraObj = AURA_MAP.get(d.aura) || AURAS[0];
    const bdObj = BACKDROP_MAP.get(d.backdrop) || BACKDROPS[0];

    const allDraftUnlocked =
      isItemUnlocked('skin', skinObj) &&
      isItemUnlocked('aura', auraObj) &&
      isItemUnlocked('backdrop', bdObj);

    const lp = readLocalProgress();
    const curXp = Math.max(state.xp, lp.xp);
    const curStreak = Math.max(state.streak, lp.streak);

    const visibleRoster = [...ROSTER, EXCLUSIVE_CHAR_GROUP, DONATOR_CHAR_GROUP, ADMIN_CHAR_GROUP];
    const activeChar = chObj;

    const tabs = [
      {
        id: 'skins',
        label: activeChar.adminOnly
          ? `${csIco('crown-gold')}Eksklusif Admin (${activeChar.skins.length})`
          : (activeChar.donorOnly
              ? `${csIco('energy-heart')}Donator (${activeChar.skins.length})`
              : (activeChar.isPremiumGroup
                  ? `${csIco('star-gold')}Eksklusif (${activeChar.skins.length})`
                  : `${csIco('doctor-mascot')}Kostum ${escHtml(activeChar.name)} (${activeChar.skins.length})`)),
      },
      { id: 'aura',     label: `${csIco('sparkles')}Aura` },
      { id: 'backdrop', label: `${csIco('landscape-frame')}Latar` },
      ...(state.isAdmin ? [{ id: 'admin', label: `${csIco('crown-gold')}Grant Admin` }] : []),
    ];

    const rosterStripHtml = `
      <div class="char-roster-strip has-admin has-exclusive has-donator" role="radiogroup" aria-label="Pilih karakter">
        ${visibleRoster.map(c => {
          const active = c.id === activeChar.id;
          const unlockedForChar = c.skins.filter(s => isItemUnlocked('skin', s)).length;
          const pillCls = c.adminOnly ? ' is-admin-pill' : (c.donorOnly ? ' is-donator-pill' : (c.isPremiumGroup ? ' is-exclusive-pill' : ''));
          const pillName = c.adminOnly ? `${csIco(state.isAdmin ? 'crown-gold' : 'lock')}Admin` : (c.donorOnly ? `${csIco('energy-heart')}Donator` : (c.isPremiumGroup ? `${csIco('star-gold')}Eksklusif` : escHtml(c.name)));
          const pillSub = c.adminOnly ? `${c.skins.length} VIP` : (c.donorOnly ? `${unlockedForChar}/${c.skins.length}` : `${unlockedForChar}/${c.skins.length}`);
          return `<button type="button" class="char-roster-pill${pillCls}${active ? ' is-active' : ''}" data-char-select="${c.id}" aria-pressed="${active}">
            <span class="char-roster-avi"><img src="${c.defaultImage}" alt="${escHtml(c.name)}" draggable="false"></span>
            <span class="char-roster-meta">
              <b>${pillName}</b>
              <small>${pillSub}</small>
            </span>
          </button>`;
        }).join('')}
      </div>`;

    let tabBody = '';
    if (state.activeTab === 'skins') {
      if (activeChar.adminOnly) {
        tabBody = `
          <div class="char-section-lbl">${csIco(state.isAdmin ? 'crown-gold' : 'lock')}Karakter Eksklusif Admin (${activeChar.skins.length}) — Hanya Bisa Diakses Admin</div>
          <div class="char-option-grid">
            ${activeChar.skins.map(s => renderSkinCard(s, d.skin)).join('')}
          </div>`;
      } else if (activeChar.donorOnly) {
        tabBody = `
          <div class="char-section-lbl">${csIco('energy-heart')}Karakter Khusus Donator (${activeChar.skins.length}) — Diberikan oleh Admin</div>
          <div class="char-option-grid">
            ${activeChar.skins.map(s => renderSkinCard(s, d.skin)).join('')}
          </div>`;
      } else if (activeChar.isPremiumGroup) {
        tabBody = `
          <div class="char-section-lbl">${csIco('star-gold')}Koleksi Karakter Eksklusif (${activeChar.skins.length}) — Edisi Premium Diamond</div>
          <div class="char-option-grid">
            ${activeChar.skins.map(s => renderSkinCard(s, d.skin)).join('')}
          </div>`;
      } else {
        const casualSkins = activeChar.skins.filter(s => s.set === 0 || s.set === 1);
        const themeSkins = activeChar.skins.filter(s => s.set === 2);
        tabBody = `
          <div class="char-section-lbl">Default &amp; Kasual — ${escHtml(activeChar.name)} (${casualSkins.length})</div>
          <div class="char-option-grid">
            ${casualSkins.map(s => renderSkinCard(s, d.skin)).join('')}
          </div>
          <div class="char-section-lbl mt">Tema Profesi, Musim &amp; Aktivitas (${themeSkins.length})</div>
          <div class="char-option-grid">
            ${themeSkins.map(s => renderSkinCard(s, d.skin)).join('')}
          </div>`;
      }
    } else if (state.activeTab === 'aura' || state.activeTab === 'backdrop') {
      const cat = state.activeTab;
      const list = cat === 'aura' ? AURAS : BACKDROPS;
      const selectedVal = d[cat];
      tabBody = `
        <div class="char-section-lbl">${cat === 'aura' ? 'Aura Karakter' : 'Latar Kartu Karakter'}</div>
        <div class="char-option-grid">
          ${list.map(item => {
            const unlocked = isItemUnlocked(cat, item);
            const sel = selectedVal === item.id;
            const itemKey = `${cat}:${item.id}`;
            const badge = item.free
              ? '<span class="char-item-badge is-free">Gratis</span>'
              : (unlocked
                  ? '<span class="char-item-badge is-owned">Terbuka ✓</span>'
                  : (item.exclusive
                      ? `<span class="char-item-badge is-exclusive">${csIco('lock')}Eksklusif</span>`
                      : `<span class="char-item-badge is-price">${csIco('diamond-gem')}${item.price}</span>`));
            const reqText = !unlocked ? getItemUnlockHint(item) : '';
            const buyBtn = (!unlocked && !item.exclusive && item.price > 0)
              ? `<span class="char-item-buy-btn" role="button" tabindex="0" data-char-buy="${itemKey}">Beli ${item.price} ${csIco('diamond-gem', 13)}</span>`
              : '';
            return `<button type="button" class="char-item-card${sel ? ' is-selected' : ''}${unlocked ? '' : ' is-locked'}" data-char-pick="${cat}:${item.id}">
              <span class="char-item-thumb">${renderCharacterHtml({ ...d, [cat]: item.id }, { animate: false, lazy: true })}</span>
              <span class="char-item-name">${escHtml(item.name)}</span>
              ${badge}
              ${reqText ? `<span class="char-item-req">${escHtml(reqText)}</span>` : ''}
              ${buyBtn}
            </button>`;
          }).join('')}
        </div>`;
    } else if (state.activeTab === 'admin' && state.isAdmin) {
      const grantableOpts = [
        ...DONATOR_SKINS.map(s => ({ key: `skin:${s.id}`, label: `Donator: ${s.name}` })),
        ...EXCLUSIVE_SKINS.map(s => ({ key: `skin:${s.id}`, label: `Eksklusif: ${s.name}` })),
        ...AURAS.filter(x => !x.free).map(x => ({ key: `aura:${x.id}`, label: `Aura: ${x.name}${x.exclusive ? ' (Eksklusif)' : ''}` })),
        ...BACKDROPS.filter(x => !x.free).map(x => ({ key: `backdrop:${x.id}`, label: `Latar: ${x.name}` })),
        ...ALL_PUBLIC_SKINS.filter(s => !s.free).map(s => {
          const ch = CHAR_MAP.get(s.character);
          return { key: `skin:${s.id}`, label: `${ch?.name || s.character}: ${s.name}` };
        }),
      ];
      tabBody = `
        <div class="char-admin-box">
          <b>${csIco('crown-gold')}Berikan Kostum / Aura / Latar ke Username</b>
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
      : (skinObj.adminOnly
          ? 'Karakter ini eksklusif khusus Admin — terkunci dan tidak dapat dibeli atau dipasang.'
          : (skinObj.donorOnly
              ? 'Karakter ini khusus Donator — diberikan langsung oleh Admin.'
              : (skinObj.exclusive && skinObj.price > 0
                  ? `Karakter eksklusif — beli seharga ${skinObj.price} Diamond untuk memasang.`
                  : 'Pratinjau memakai item terkunci — klik Beli dengan Diamond atau capai target XP/Streak untuk memasang.')));

    modalLayer.innerHTML = `
      <div class="char-studio-modal" role="dialog" aria-modal="true" aria-labelledby="charStudioTitle">
        <div class="char-studio-head">
          <div class="char-studio-head-title">
            <h3 id="charStudioTitle">${csIco('palette', 20)}Studio Karakter CLINED</h3>
            <small>6 karakter (126 kostum) · 12 Eksklusif · Donator · 5 VIP Admin</small>
          </div>
          <div class="char-studio-head-right">
            <span class="char-wallet-pill">${csIco('diamond-gem', 16)}${state.diamonds.toLocaleString('id-ID')}</span>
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
                <b>${escHtml(chObj.name)} · ${escHtml(skinObj.name)}</b>
                <small>${escHtml(chObj.subtitle)} · ${escHtml(bdObj.name)}</small>
              </div>
              <div class="char-preview-stats">
                <span class="char-stat-chip">${csIco('xp-bolt')}${curXp.toLocaleString('id-ID')} XP</span>
                <span class="char-stat-chip">${csIco('streak-flame')}Streak ${curStreak}h</span>
              </div>
            </div>
          </div>
          <div class="char-picker-pane">
            ${rosterStripHtml}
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

  function openStudio(initialTab = 'skins') {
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
      if (cat === 'skin' && SKIN_MAP.has(id)) {
        const s = SKIN_MAP.get(id);
        state.draft = { ...state.draft, character: s.character, skin: s.id };
      } else if ((cat === 'aura' || cat === 'backdrop') && id) {
        state.draft = { ...state.draft, [cat]: id };
      }
      writeLocalCache();
      renderCards();
      renderStudioContent();
      window.showToast?.('Kostum berhasil dibuka & siap dipasang!');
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
      try { window.dispatchEvent(new CustomEvent('clined:character-updated', { detail: { config: state.config } })); } catch {}
      window.showToast?.('Karakter berhasil disimpan!');
      closeStudio();
    } catch {
      state.config = sanitizeConfig(state.draft);
      writeLocalCache();
      renderCards();
      window.showToast?.('Karakter tersimpan di perangkat ini!');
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
        : `${data.itemName} diberikan ke @${data.username}!`);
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
    const charEl = e.target.closest('[data-char-select]');
    if (charEl) {
      const ch = CHAR_MAP.get(charEl.dataset.charSelect);
      if (ch) {
        const keepSkin = state.config.character === ch.id ? state.config.skin : ch.defaultSkin;
        state.draft = { ...state.draft, character: ch.id, skin: keepSkin };
        if (state.activeTab === 'admin') state.activeTab = 'skins';
        renderStudioContent();
      }
      return;
    }
    const skinEl = e.target.closest('[data-char-skin]');
    if (skinEl) {
      const s = SKIN_MAP.get(skinEl.dataset.charSkin);
      if (s) {
        state.draft = { ...state.draft, character: s.character, skin: s.id };
        renderStudioContent();
      }
      return;
    }
    const tabEl = e.target.closest('[data-char-tab]');
    if (tabEl) {
      state.activeTab = tabEl.dataset.charTab;
      renderStudioContent();
      if (state.activeTab === 'admin') loadAdminGrants();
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
        openStudio('skins');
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

    window.addEventListener('clined:auth-ready', () => {
      fetchCharacterState();
    });

    window.addEventListener('clined:sync-applied', () => {
      const p = readLocalProgress();
      state.xp = Math.max(state.xp, p.xp);
      state.streak = Math.max(state.streak, p.streak);
      renderCards();
      if (modalLayer) renderStudioContent();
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
    ROSTER,
    ALL_SKINS,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
