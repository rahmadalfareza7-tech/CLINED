/* ============================================================================
   CLINED · Character & Costume Studio (Official 6 Default PNG Characters)
   - Uses the exact 6 official transparent PNG characters — ZERO redrawn knockoffs!
   - Layers: Backdrop SVG -> Aura SVG -> Official Character PNG -> Calibrated Accessory SVG
   - Hybrid Unlocks: Free defaults + Diamond purchase OR XP/Streak milestones + Admin Grants
   - Displays on Home (#homeCharacterCard) & Profile (#profileCharacterCard)
   ============================================================================ */
(function initClinedCharacterStudio() {
  'use strict';

  const LS_KEY = 'clined_character_studio_v2';

  const PRESETS = [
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
  ];

  const ACCESSORIES = [
    { id: 'none',          name: 'Original (Polos)', free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
    { id: 'stethoscope',   name: 'Stetoskop Klasik', free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
    { id: 'glasses-round', name: 'Kacamata Bulat',   free: true,  price: 0,   reqXp: 0,      reqStreak: 0, exclusive: false },
    { id: 'mask-med',      name: 'Masker Medis',     free: false, price: 25,  reqXp: 300,    reqStreak: 0, exclusive: false },
    { id: 'head-mirror',   name: 'Head Mirror THT',  free: false, price: 45,  reqXp: 1200,   reqStreak: 0, exclusive: false },
    { id: 'coffee-night',  name: 'Kopi Jaga Malam',  free: false, price: 50,  reqXp: 0,      reqStreak: 5, exclusive: false },
    { id: 'sunglasses',    name: 'Kacamata Hitam',   free: false, price: 65,  reqXp: 3500,   reqStreak: 0, exclusive: false },
    { id: 'crown-champ',   name: 'Mahkota Juara',    free: false, price: 150, reqXp: 15000,  reqStreak: 0, exclusive: false },
    { id: 'halo-legend',   name: 'Halo Legenda',     free: false, price: 0,   reqXp: 100000, reqStreak: 0, exclusive: true  },
  ];

  const AURAS = [
    { id: 'none',          name: 'Tanpa Aura',        free: true,  price: 0,   reqXp: 0,     reqStreak: 0, exclusive: false },
    { id: 'mint-pulse',    name: 'Aura Klinik Mint',  free: false, price: 40,  reqXp: 500,   reqStreak: 0, exclusive: false },
    { id: 'streak-flame',  name: 'Aura Api Streak',   free: false, price: 60,  reqXp: 0,     reqStreak: 3, exclusive: false },
    { id: 'star-sparkle',  name: 'Bintang Prestasi',  free: false, price: 95,  reqXp: 3000,  reqStreak: 0, exclusive: false },
    { id: 'chief-gold',    name: 'Cincin Chief Emas', free: false, price: 180, reqXp: 20000, reqStreak: 0, exclusive: false },
    { id: 'royal-crimson', name: 'Royal Crimson Aura', free: false, price: 0,  reqXp: 0,     reqStreak: 0, exclusive: true  },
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

  const PRESET_MAP = new Map(PRESETS.map(x => [x.id, x]));
  const ACCESSORY_MAP = new Map(ACCESSORIES.map(x => [x.id, x]));
  const AURA_MAP = new Map(AURAS.map(x => [x.id, x]));
  const BACKDROP_MAP = new Map(BACKDROPS.map(x => [x.id, x]));

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function sanitizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const presetObj = PRESET_MAP.get(src.preset) || PRESETS[0];
    return {
      preset: presetObj.id,
      accessory: ACCESSORY_MAP.has(src.accessory) ? src.accessory : 'none',
      aura: AURA_MAP.has(src.aura) ? src.aura : 'none',
      backdrop: BACKDROP_MAP.has(src.backdrop) ? src.backdrop : 'cream',
    };
  }

  // ── Backdrop, Aura, & Calibrated Accessory Overlays on 768×1024 Space ───
  function renderBackdropSvg(backdropId) {
    const bd = BACKDROP_MAP.get(backdropId) || BACKDROPS[0];
    let decor = `<circle cx="384" cy="510" r="310" fill="${bd.accent}" opacity="0.52"/>`;
    if (bd.id === 'duo-river') {
      decor = `
        <path d="M0 680 Q200 610 390 660 T768 640 L768 1024 L0 1024 Z" fill="#8CE052"/>
        <path d="M230 0 Q150 380 330 620 T290 1024 L530 1024 Q590 660 440 440 T500 0 Z" fill="#F5E6B8"/>
        <path d="M265 0 Q185 380 365 620 T325 1024 L495 1024 Q555 660 405 440 T465 0 Z" fill="#54C6F2"/>`;
    } else if (bd.id === 'night-shift') {
      decor = `
        <circle cx="620" cy="165" r="62" fill="#FDE047"/>
        <circle cx="645" cy="148" r="50" fill="#112A42"/>
        <circle cx="135" cy="180" r="11" fill="#FDE047"/>
        <circle cx="215" cy="110" r="8" fill="#BAE6FD"/>
        <circle cx="560" cy="340" r="9" fill="#FDE047"/>
        <ellipse cx="384" cy="915" rx="280" ry="70" fill="#1B3E5E"/>`;
    } else if (bd.id === 'champion-gold') {
      decor = `
        <circle cx="384" cy="490" r="320" fill="#FDE68A"/>
        <circle cx="384" cy="490" r="235" fill="#FEF3C7"/>
        <polygon points="145,190 158,220 188,225 162,244 170,275 145,258 120,275 128,244 102,225 132,220" fill="#F59E0B"/>
        <polygon points="625,155 635,178 660,182 642,196 647,222 625,208 603,222 608,196 590,182 615,178" fill="#F59E0B"/>`;
    } else if (bd.id === 'or-teal') {
      decor = `
        <rect x="0" y="690" width="768" height="334" fill="#B6ECE4"/>
        <circle cx="384" cy="500" r="285" fill="#B2EAE1" opacity="0.65"/>
        <rect x="82" y="132" width="92" height="24" rx="12" fill="#0D9488" opacity="0.28"/>
        <rect x="116" y="98" width="24" height="92" rx="12" fill="#0D9488" opacity="0.28"/>`;
    }
    return `<svg class="char-layer-svg char-layer-bg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="768" height="1024" fill="${bd.bg}"/>${decor}
    </svg>`;
  }

  function renderAuraSvg(auraId) {
    if (!auraId || auraId === 'none') return '';
    let inner = '';
    if (auraId === 'mint-pulse') {
      inner = `<circle cx="384" cy="530" r="265" fill="none" stroke="#10B981" stroke-width="14" opacity="0.34"/>
        <circle cx="384" cy="530" r="305" fill="none" stroke="#34D399" stroke-width="8" stroke-dasharray="28 20" opacity="0.45"/>`;
    } else if (auraId === 'streak-flame') {
      inner = `<path d="M384 190 C540 310 640 480 590 710 C550 860 470 920 384 920 C298 920 218 860 178 710 C128 480 228 310 384 190 Z" fill="#F97316" opacity="0.18"/>
        <path d="M384 260 C505 360 580 510 540 700 C510 820 448 880 384 880 C320 880 258 820 228 700 C188 510 263 360 384 260 Z" fill="#FACC15" opacity="0.22"/>`;
    } else if (auraId === 'star-sparkle') {
      inner = `<circle cx="384" cy="510" r="275" fill="none" stroke="#38BDF8" stroke-width="10" stroke-dasharray="16 18" opacity="0.55"/>
        <polygon points="150,260 162,288 192,292 168,312 174,342 150,326 126,342 132,312 108,292 138,288" fill="#38BDF8"/>
        <polygon points="622,310 632,334 658,338 638,354 643,380 622,366 601,380 606,354 586,338 612,334" fill="#F59E0B"/>
        <polygon points="182,700 190,718 210,721 194,734 198,754 182,743 166,754 170,734 154,721 174,718" fill="#A855F7"/>`;
    } else if (auraId === 'chief-gold') {
      inner = `<circle cx="384" cy="510" r="285" fill="none" stroke="#F59E0B" stroke-width="16" opacity="0.48"/>
        <circle cx="384" cy="510" r="325" fill="none" stroke="#FBBF24" stroke-width="7" stroke-dasharray="36 18" opacity="0.65"/>`;
    } else if (auraId === 'royal-crimson') {
      inner = `<polygon points="384,170 650,390 595,820 173,820 118,390" fill="#DC2626" opacity="0.18"/>
        <circle cx="384" cy="520" r="285" fill="none" stroke="#DC2626" stroke-width="14" stroke-dasharray="30 16" opacity="0.62"/>
        <circle cx="384" cy="520" r="322" fill="none" stroke="#F59E0B" stroke-width="6" opacity="0.58"/>`;
    }
    return `<svg class="char-layer-svg char-layer-aura" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;
  }

  function renderAccessorySvg(accId, anchors) {
    if (!accId || accId === 'none') return '';
    const { topY, eyeCy, eyeW, neckY, handX, handY } = anchors;
    const cx = 384;
    const halfEye = Math.round(eyeW * 0.34);
    const lensR = Math.round(eyeW * 0.27);
    let inner = '';

    if (accId === 'stethoscope') {
      const y0 = neckY - 8;
      inner = `<g>
        <path d="M${cx - 64} ${y0} C${cx - 72} ${y0 + 96} ${cx - 30} ${y0 + 132} ${cx} ${y0 + 132} C${cx + 30} ${y0 + 132} ${cx + 72} ${y0 + 96} ${cx + 64} ${y0}" fill="none" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
        <path d="M${cx + 62} ${y0 + 56} C${cx + 98} ${y0 + 82} ${cx + 96} ${y0 + 134} ${cx + 66} ${y0 + 160}" fill="none" stroke="#334155" stroke-width="15" stroke-linecap="round"/>
        <circle cx="${cx + 62}" cy="${y0 + 168}" r="26" fill="#94A3B8" stroke="#475569" stroke-width="6"/>
        <circle cx="${cx + 62}" cy="${y0 + 168}" r="12" fill="#E2E8F0"/>
        <circle cx="${cx - 64}" cy="${y0 + 4}" r="11" fill="#CBD5E1"/>
      </g>`;
    } else if (accId === 'glasses-round') {
      inner = `<g fill="none" stroke="#1E293B" stroke-width="11">
        <circle cx="${cx - halfEye}" cy="${eyeCy}" r="${lensR}" fill="rgba(255,255,255,0.22)"/>
        <circle cx="${cx + halfEye}" cy="${eyeCy}" r="${lensR}" fill="rgba(255,255,255,0.22)"/>
        <line x1="${cx - halfEye + lensR}" y1="${eyeCy}" x2="${cx + halfEye - lensR}" y2="${eyeCy}"/>
        <line x1="${cx - halfEye - lensR - 18}" y1="${eyeCy - 4}" x2="${cx - halfEye - lensR}" y2="${eyeCy}"/>
        <line x1="${cx + halfEye + lensR}" y1="${eyeCy}" x2="${cx + halfEye + lensR + 18}" y2="${eyeCy - 4}"/>
      </g>`;
    } else if (accId === 'sunglasses') {
      const w = Math.round(eyeW * 0.52);
      const h = Math.round(eyeW * 0.34);
      const y = eyeCy - Math.round(h / 2);
      inner = `<g>
        <rect x="${cx - halfEye - Math.round(w / 2)}" y="${y}" width="${w}" height="${h}" rx="16" fill="#111827"/>
        <rect x="${cx + halfEye - Math.round(w / 2)}" y="${y}" width="${w}" height="${h}" rx="16" fill="#111827"/>
        <rect x="${cx - 18}" y="${eyeCy - 8}" width="36" height="12" fill="#111827"/>
        <line x1="${cx - halfEye - 14}" y1="${y + 10}" x2="${cx - halfEye + 8}" y2="${y + h - 10}" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.65"/>
        <line x1="${cx + halfEye - 14}" y1="${y + 10}" x2="${cx + halfEye + 8}" y2="${y + h - 10}" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.65"/>
      </g>`;
    } else if (accId === 'mask-med') {
      const mw = Math.round(eyeW * 1.06);
      const mh = Math.round(eyeW * 0.52);
      const my = eyeCy + Math.round(eyeW * 0.16);
      inner = `<g>
        <line x1="${cx - Math.round(mw / 2) - 34}" y1="${my + 12}" x2="${cx - Math.round(mw / 2)}" y2="${my + 22}" stroke="#E2E8F0" stroke-width="8" stroke-linecap="round"/>
        <line x1="${cx + Math.round(mw / 2) + 34}" y1="${my + 12}" x2="${cx + Math.round(mw / 2)}" y2="${my + 22}" stroke="#E2E8F0" stroke-width="8" stroke-linecap="round"/>
        <rect x="${cx - Math.round(mw / 2)}" y="${my}" width="${mw}" height="${mh}" rx="22" fill="#7DD3FC" stroke="#38BDF8" stroke-width="5"/>
        <line x1="${cx - Math.round(mw * 0.36)}" y1="${my + Math.round(mh * 0.34)}" x2="${cx + Math.round(mw * 0.36)}" y2="${my + Math.round(mh * 0.34)}" stroke="#38BDF8" stroke-width="6" stroke-linecap="round"/>
        <line x1="${cx - Math.round(mw * 0.36)}" y1="${my + Math.round(mh * 0.66)}" x2="${cx + Math.round(mw * 0.36)}" y2="${my + Math.round(mh * 0.66)}" stroke="#38BDF8" stroke-width="6" stroke-linecap="round"/>
      </g>`;
    } else if (accId === 'head-mirror') {
      const fy = eyeCy - Math.round(eyeW * 0.44);
      inner = `<g>
        <rect x="${cx - Math.round(eyeW * 0.72)}" y="${fy - 10}" width="${Math.round(eyeW * 1.44)}" height="20" rx="10" fill="#475569"/>
        <circle cx="${cx}" cy="${fy}" r="40" fill="#CBD5E1" stroke="#64748B" stroke-width="9"/>
        <circle cx="${cx}" cy="${fy}" r="13" fill="#334155"/>
      </g>`;
    } else if (accId === 'coffee-night') {
      inner = `<g transform="translate(${handX - 24},${handY - 68})">
        <polygon points="0,16 68,16 56,96 12,96" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="6"/>
        <rect x="5" y="42" width="58" height="26" fill="#B45309"/>
        <rect x="-5" y="4" width="78" height="16" rx="8" fill="#334155"/>
        <path d="M22 -12 Q30 -30 22 -44 M46 -12 Q54 -30 46 -44" fill="none" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
      </g>`;
    } else if (accId === 'crown-champ') {
      const cy = Math.max(46, topY - 10);
      inner = `<g transform="translate(${cx},${cy})">
        <polygon points="-86,28 -70,-52 -28,-8 0,-68 28,-8 70,-52 86,28" fill="#F59E0B" stroke="#D97706" stroke-width="6" stroke-linejoin="round"/>
        <rect x="-86" y="16" width="172" height="22" rx="11" fill="#D97706"/>
        <circle cx="0" cy="-14" r="12" fill="#EF4444"/>
        <circle cx="-54" cy="-2" r="10" fill="#38BDF8"/>
        <circle cx="54" cy="-2" r="10" fill="#38BDF8"/>
      </g>`;
    } else if (accId === 'halo-legend') {
      const hy = Math.max(44, topY - 36);
      inner = `<g>
        <ellipse cx="${cx}" cy="${hy}" rx="108" ry="26" fill="none" stroke="#F59E0B" stroke-width="18"/>
        <ellipse cx="${cx}" cy="${hy}" rx="108" ry="26" fill="none" stroke="#FEF08A" stroke-width="8"/>
        <polygon points="${cx - 140},${hy + 12} ${cx - 132},${hy + 28} ${cx - 116},${hy + 32} ${cx - 132},${hy + 40} ${cx - 140},${hy + 56} ${cx - 148},${hy + 40} ${cx - 164},${hy + 32} ${cx - 148},${hy + 28}" fill="#F59E0B"/>
        <polygon points="${cx + 140},${hy - 16} ${cx + 148},${hy} ${cx + 164},${hy + 4} ${cx + 148},${hy + 12} ${cx + 140},${hy + 28} ${cx + 132},${hy + 12} ${cx + 116},${hy + 4} ${cx + 132},${hy}" fill="#F59E0B"/>
      </g>`;
    }

    return `<svg class="char-layer-svg char-layer-acc" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;
  }

  /**
   * Render the official transparent PNG character inside its backdrop, aura, & calibrated accessory layers.
   */
  function renderCharacterHtml(rawConfig, opts = {}) {
    const cfg = sanitizeConfig(rawConfig);
    const presetObj = PRESET_MAP.get(cfg.preset) || PRESETS[0];
    const showBackdrop = opts.backdrop !== false;
    const animate = opts.animate !== false;

    return `<span class="char-stage-layers${animate ? ' is-animated' : ''}">
      ${showBackdrop ? renderBackdropSvg(cfg.backdrop) : ''}
      ${renderAuraSvg(cfg.aura)}
      <span class="char-figure-wrap">
        <img class="char-png-img" src="${presetObj.image}" alt="${escHtml(presetObj.name)}" draggable="false">
        ${renderAccessorySvg(cfg.accessory, presetObj.anchors)}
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
    const all = [
      ...ACCESSORIES.map(x => ['accessory', x]),
      ...AURAS.map(x => ['aura', x]),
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
    const presetObj = PRESET_MAP.get(state.config.preset) || PRESETS[0];
    const accObj = ACCESSORY_MAP.get(state.config.accessory) || ACCESSORIES[0];
    const auraObj = AURA_MAP.get(state.config.aura) || AURAS[0];
    const bdObj = BACKDROP_MAP.get(state.config.backdrop) || BACKDROPS[0];
    const sum = unlockedCountSummary();
    const isProfile = variant === 'profile';

    const subParts = [];
    if (accObj.id !== 'none') subParts.push(accObj.name);
    if (auraObj.id !== 'none') subParts.push(auraObj.name);
    const subText = subParts.length ? subParts.join(' · ') : `${presetObj.subtitle} · 6 karakter default siap dipilih`;

    return `
      <button type="button" class="char-avatar-stage" data-open-char-studio aria-label="Buka Editor Karakter & Kostum" style="background:${bdObj.bg}">
        ${renderCharacterHtml(state.config)}
      </button>
      <div class="char-card-info">
        <span class="char-card-kicker">✨ KARAKTER CLINED</span>
        <h3 class="char-card-title">${escHtml(presetObj.name)} · ${escHtml(presetObj.subtitle)}</h3>
        <p class="char-card-sub">${escHtml(subText)}</p>
        <div class="char-card-pills">
          <span class="char-mini-pill">🎨 ${sum.unlocked}/${sum.total} Item Terbuka</span>
          <span class="char-mini-pill is-dia">💎 ${state.diamonds.toLocaleString('id-ID')}</span>
        </div>
        <div class="char-card-actions">
          <button type="button" class="char-edit-btn" data-open-char-studio>${isProfile ? '🎨 Buka Lemari Karakter' : '👕 Ganti Karakter'}</button>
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

  function renderStudioContent() {
    if (!modalLayer) return;
    const d = state.draft;
    const presetObj = PRESET_MAP.get(d.preset) || PRESETS[0];
    const accObj = ACCESSORY_MAP.get(d.accessory) || ACCESSORIES[0];
    const auraObj = AURA_MAP.get(d.aura) || AURAS[0];
    const bdObj = BACKDROP_MAP.get(d.backdrop) || BACKDROPS[0];

    const allDraftUnlocked =
      isItemUnlocked('accessory', accObj) &&
      isItemUnlocked('aura', auraObj) &&
      isItemUnlocked('backdrop', bdObj);

    const lp = readLocalProgress();
    const curXp = Math.max(state.xp, lp.xp);
    const curStreak = Math.max(state.streak, lp.streak);

    const tabs = [
      { id: 'defaults',  label: '⭐ 6 Default' },
      { id: 'accessory', label: '🩺 Aksesoris' },
      { id: 'aura',      label: '✨ Aura' },
      { id: 'backdrop',  label: '🏞️ Latar' },
      ...(state.isAdmin ? [{ id: 'admin', label: '👑 Grant Admin' }] : []),
    ];

    let tabBody = '';
    if (state.activeTab === 'defaults') {
      tabBody = `
        <div class="char-section-lbl">6 Karakter Default Resmi (Gratis)</div>
        <div class="char-option-grid">
          ${PRESETS.map(p => {
            const sel = d.preset === p.id;
            return `<button type="button" class="char-item-card${sel ? ' is-selected' : ''}" data-char-preset="${p.id}">
              <span class="char-item-thumb">${renderCharacterHtml({ ...p.config, backdrop: 'cream' }, { animate: false })}</span>
              <span class="char-item-name">${escHtml(p.subtitle)}</span>
              <span class="char-item-badge is-free">Gratis</span>
            </button>`;
          }).join('')}
        </div>`;
    } else if (state.activeTab === 'accessory' || state.activeTab === 'aura' || state.activeTab === 'backdrop') {
      const cat = state.activeTab;
      const list = cat === 'accessory' ? ACCESSORIES : (cat === 'aura' ? AURAS : BACKDROPS);
      const selectedVal = d[cat];
      tabBody = `
        <div class="char-section-lbl">${cat === 'accessory' ? 'Aksesoris Medis & Langka' : (cat === 'aura' ? 'Aura Karakter' : 'Latar Kartu Karakter')}</div>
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
              <span class="char-item-thumb">${renderCharacterHtml(previewCfg, { animate: false })}</span>
              <span class="char-item-name">${escHtml(item.name)}</span>
              ${badge}
              ${reqText ? `<span class="char-item-req">${escHtml(reqText)}</span>` : ''}
              ${buyBtn}
            </button>`;
          }).join('')}
        </div>`;
    } else if (state.activeTab === 'admin' && state.isAdmin) {
      const grantableOpts = [
        ...ACCESSORIES.filter(x => !x.free).map(x => ({ key: `accessory:${x.id}`, label: `Aksesoris: ${x.name}${x.exclusive ? ' (Eksklusif)' : ''}` })),
        ...AURAS.filter(x => !x.free).map(x => ({ key: `aura:${x.id}`, label: `Aura: ${x.name}${x.exclusive ? ' (Eksklusif)' : ''}` })),
        ...BACKDROPS.filter(x => !x.free).map(x => ({ key: `backdrop:${x.id}`, label: `Latar: ${x.name}` })),
      ];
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
            <h3 id="charStudioTitle">🎨 Studio Karakter CLINED</h3>
            <small>Pilih dari 6 karakter default &amp; lengkapi dengan aksesoris, aura, dan latar</small>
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
            <div class="char-preview-meta">
              <b>${escHtml(presetObj.name)} · ${escHtml(presetObj.subtitle)}</b>
              <small>${accObj.id !== 'none' ? escHtml(accObj.name) : 'Original'} · ${escHtml(bdObj.name)}</small>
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
        state.draft = { ...state.draft, preset: p.id };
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
    ACCESSORIES,
    AURAS,
    BACKDROPS,
    renderCharacterHtml,
    openStudio,
    closeStudio,
    refresh: fetchCharacterState,
    getState: () => ({ ...state, config: { ...state.config } }),
  };
})();
