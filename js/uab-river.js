/* ============================================================================
   CLINED · BLOK River Landscape Engine (2D Flat-Vector Duolingo Style)
   - Single Source of Truth curve: getRiverOffsetX(y, amplitude, wavelength, phase)
   - Center-anchored anti-distortion SVG (viewBox === actual px, no stretch)
   - Seamless vertical tiling across all 7 Semesters / 20 Blocks
   - 4 Themes (day, night, snow, autumn) saved safely in localStorage
   - Real-time ResizeObserver + rAF for Desktop, iPad (portrait/landscape), & Mobile
   ============================================================================ */
(function initClinedUabRiver() {
  'use strict';

  const THEME_KEY = 'clined_uab_river_theme_v1';
  const THEMES = [
    { id: 'day',    label: 'Siang', icon: '<img class="duo-ico duo-ico-xs" src="assets/icons/duo/sun.svg" alt="" width="15" height="15">' },
    { id: 'night',  label: 'Malam', icon: '<img class="duo-ico duo-ico-xs" src="assets/icons/duo/moon.svg" alt="" width="15" height="15">' },
    { id: 'snow',   label: 'Salju', icon: '<img class="duo-ico duo-ico-xs" src="assets/icons/duo/snowflake.svg" alt="" width="15" height="15">' },
    { id: 'autumn', label: 'Gugur', icon: '<img class="duo-ico duo-ico-xs" src="assets/icons/duo/autumn-leaf.svg" alt="" width="15" height="15">' },
  ];
  const VALID_THEMES = new Set(THEMES.map(t => t.id));
  const TARGET_BM1_THETA = 0.82 * Math.PI; // BM1 left-upper bend, BM2 right-mid, HNC center, Sem 2 left-lower

  function clamp(min, val, max) {
    return Math.max(min, Math.min(max, val));
  }

  /**
   * 3-Tier Responsive Breakpoint Configuration (Mobile <640, iPad 640-1023, Desktop >=1024).
   */
  function getRiverConfig(containerWidth) {
    const w = Math.max(320, Number(containerWidth) || 390);
    if (w < 640) {
      return {
        tier: 'mobile',
        riverWidth: Math.round(clamp(210, w * 0.56, 250)),
        amplitude: Math.round(clamp(36, w * 0.105, 50)),
        wavelength: 384,
        bankWidth: 14,
        discW: 76,
        discH: 54,
      };
    }
    if (w < 1024) {
      return {
        tier: 'tablet',
        riverWidth: Math.round(clamp(280, w * 0.39, 340)),
        amplitude: Math.round(clamp(64, w * 0.092, 84)),
        wavelength: 420,
        bankWidth: 18,
        discW: 84,
        discH: 60,
      };
    }
    return {
      tier: 'desktop',
      riverWidth: Math.round(clamp(360, w * 0.28, 420)),
      amplitude: Math.round(clamp(90, w * 0.072, 110)),
      wavelength: 444,
      bankWidth: 22,
      discW: 88,
      discH: 64,
    };
  }

  /**
   * Single Source of Truth river horizontal offset at vertical coordinate y.
   * Used by BOTH the SVG river path AND every .uab-node block button.
   */
  function getRiverOffsetX(y, amplitude, wavelength, phase = 0) {
    return -amplitude * Math.sin((y / wavelength) * 2 * Math.PI + phase);
  }

  // ── Pure 2D Flat-Vector SVG Primitives (Zero Blur, Zero Radial Gradients) ──

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function svgWaveRipple(cx, cy, scale = 1) {
    const s = scale;
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${s})">
      <path d="M-14 0 Q-9 -4 -4 0 T6 0 T16 0" fill="none" stroke="var(--rv-ripple)" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-10 6 Q-5 2 0 6 T10 6" fill="none" stroke="var(--rv-ripple)" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>
    </g>`;
  }

  function svgRoundTree(cx, cy, s = 1, variant = 0) {
    const c1 = variant % 2 === 0 ? 'var(--rv-tree-2)' : 'var(--rv-tree-1)';
    const c2 = variant % 2 === 0 ? 'var(--rv-tree-1)' : 'var(--rv-tree-shade)';
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${s})">
      <ellipse cx="0" cy="4" rx="20" ry="6" fill="var(--rv-ground-shadow)"/>
      <rect x="-5" y="-34" width="10" height="38" rx="4" fill="var(--rv-trunk)"/>
      <path d="M-4 -18 L-15 -28" stroke="var(--rv-trunk)" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M4 -22 L14 -31" stroke="var(--rv-trunk)" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="0" cy="-54" r="24" fill="${c2}"/>
      <circle cx="-13" cy="-47" r="15" fill="${c1}"/>
      <circle cx="13" cy="-46" r="14" fill="${c2}"/>
      <circle cx="-3" cy="-60" r="17" fill="${c1}"/>
      <g class="rv-only-snow">
        <path d="M-21 -59 C-16 -74 12 -78 21 -60 C15 -54 7 -59 0 -55 C-8 -51 -16 -53 -21 -59 Z" fill="#FFFFFF"/>
        <path d="M-25 -49 C-21 -57 -9 -58 -4 -51 C-10 -47 -19 -46 -25 -49 Z" fill="#FFFFFF"/>
      </g>
    </g>`;
  }

  function svgPineTree(cx, cy, s = 1) {
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${s})">
      <ellipse cx="0" cy="4" rx="22" ry="6" fill="var(--rv-ground-shadow)"/>
      <rect x="-5.5" y="-22" width="11" height="26" rx="3" fill="var(--rv-trunk)"/>
      <path d="M0 -88 L-24 -36 Q-26 -31 -20 -31 L20 -31 Q26 -31 24 -36 Z" fill="var(--rv-tree-shade)"/>
      <path d="M0 -88 L-21 -38 Q-23 -34 -18 -34 L4 -34 L0 -88 Z" fill="var(--rv-tree-1)"/>
      <path d="M0 -96 L-20 -52 Q-22 -47 -16 -47 L16 -47 Q22 -47 20 -52 Z" fill="var(--rv-tree-1)"/>
      <path d="M0 -104 L-15 -68 Q-17 -63 -12 -63 L12 -63 Q17 -63 15 -68 Z" fill="var(--rv-tree-2)"/>
      <g class="rv-only-snow">
        <path d="M0 -104 L-11 -78 Q-4 -73 0 -77 Q5 -73 11 -78 Z" fill="#FFFFFF"/>
        <path d="M-15 -60 Q-6 -55 0 -59 Q7 -55 15 -60 L11 -66 L-11 -66 Z" fill="#FFFFFF"/>
        <path d="M-19 -42 Q-8 -37 0 -41 Q9 -37 19 -42 L15 -49 L-15 -49 Z" fill="#FFFFFF"/>
      </g>
    </g>`;
  }

  function svgBush(cx, cy, s = 1) {
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${s})">
      <ellipse cx="0" cy="4" rx="26" ry="7" fill="var(--rv-ground-shadow)"/>
      <path d="M-24 2 C-24 -12 -14 -20 -2 -18 C2 -25 14 -24 18 -14 C25 -13 28 -4 25 2 Z" fill="var(--rv-tree-shade)"/>
      <path d="M-22 2 C-22 -10 -12 -18 -2 -16 C1 -22 10 -21 14 -13 C18 -12 20 -4 17 2 Z" fill="var(--rv-tree-1)"/>
      <g class="rv-only-snow">
        <path d="M-18 -11 C-12 -19 2 -23 12 -16 C17 -14 21 -9 19 -6 C11 -9 3 -5 -4 -9 C-11 -6 -16 -7 -18 -11 Z" fill="#FFFFFF"/>
      </g>
    </g>`;
  }

  function svgSheep(cx, cy, flip = false, s = 1) {
    const sx = flip ? -s : s;
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${sx},${s})">
      <ellipse cx="0" cy="14" rx="22" ry="6" fill="var(--rv-ground-shadow)"/>
      <rect x="-14" y="2" width="4.5" height="12" rx="2.2" fill="var(--rv-sheep-face)"/>
      <rect x="-6" y="3" width="4.5" height="11" rx="2.2" fill="var(--rv-sheep-face)"/>
      <rect x="4" y="3" width="4.5" height="11" rx="2.2" fill="var(--rv-sheep-face)"/>
      <rect x="11" y="2" width="4.5" height="12" rx="2.2" fill="var(--rv-sheep-face)"/>
      <!-- Fluffy flat cloud body -->
      <path d="M-21 -3 C-24 -11 -17 -19 -9 -18 C-5 -24 7 -24 12 -18 C20 -18 24 -10 21 -2 C24 4 17 9 9 8 C4 11 -5 11 -10 8 C-18 9 -24 3 -21 -3 Z" fill="var(--rv-sheep-shade)"/>
      <path d="M-20 -5 C-23 -13 -16 -20 -8 -19 C-4 -25 8 -25 13 -19 C20 -19 23 -11 20 -4 C22 1 16 5 9 4 C4 7 -4 7 -9 4 C-16 5 -22 0 -20 -5 Z" fill="var(--rv-sheep-wool)"/>
      <!-- Red flat scarf in Snow theme -->
      <g class="rv-only-snow">
        <path d="M10 -11 C15 -9 18 -4 17 2 L11 3 C12 -2 10 -6 6 -8 Z" fill="#EF4444"/>
        <path d="M12 0 L18 8 L13 10 L8 2 Z" fill="#DC2626"/>
      </g>
      <!-- Dark oval face + ear + crisp dot eye -->
      <ellipse cx="20" cy="-2" rx="9" ry="7.2" transform="rotate(14 20 -2)" fill="var(--rv-sheep-face)"/>
      <ellipse cx="14" cy="-9" rx="4.2" ry="2.4" transform="rotate(-24 14 -9)" fill="var(--rv-sheep-face)"/>
      <circle cx="22.5" cy="-3.5" r="1.7" fill="#FFFFFF"/>
      <circle cx="23" cy="-3.5" r="0.85" fill="#111827"/>
    </g>`;
  }

  function svgHut(cx, cy, s = 1) {
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${s})">
      <ellipse cx="0" cy="36" rx="52" ry="13" fill="var(--rv-ground-shadow)"/>
      <!-- Stilts / deck legs -->
      <rect x="-36" y="18" width="6" height="18" rx="2" fill="var(--rv-trunk)"/>
      <rect x="-2" y="20" width="6" height="18" rx="2" fill="var(--rv-trunk)"/>
      <rect x="30" y="14" width="6" height="18" rx="2" fill="var(--rv-trunk)"/>
      <!-- Front wall + shaded right side wall -->
      <polygon points="-38,-14 2,-8 2,24 -38,18" fill="var(--rv-hut-wall)"/>
      <polygon points="2,-8 38,-18 38,14 2,24" fill="var(--rv-hut-wall-dark)"/>
      <!-- Horizontal plank lines -->
      <line x1="-38" y1="-2" x2="2" y2="4" stroke="var(--rv-hut-wall-dark)" stroke-width="1.6"/>
      <line x1="-38" y1="8" x2="2" y2="14" stroke="var(--rv-hut-wall-dark)" stroke-width="1.6"/>
      <!-- Door -->
      <polygon points="-24,-1 -10,1 -10,20 -24,18" fill="var(--rv-hut-door)"/>
      <!-- Wooden stairs -->
      <polygon points="-26,18 -10,20 -15,34 -31,32" fill="var(--rv-hut-wall)"/>
      <line x1="-27" y1="23" x2="-11" y2="25" stroke="var(--rv-hut-wall-dark)" stroke-width="2"/>
      <line x1="-29" y1="28" x2="-13" y2="30" stroke="var(--rv-hut-wall-dark)" stroke-width="2"/>
      <!-- Side window (glows warm yellow in Night & Snow) -->
      <polygon points="14,-5 28,-9 28,4 14,8" fill="var(--rv-hut-window)"/>
      <line x1="21" y1="-7" x2="21" y2="6" stroke="var(--rv-hut-wall-dark)" stroke-width="1.8"/>
      <line x1="14" y1="1.5" x2="28" y2="-2.5" stroke="var(--rv-hut-wall-dark)" stroke-width="1.8"/>
      <!-- Gable triangle + pitched roof -->
      <polygon points="-38,-14 -18,-40 2,-8" fill="var(--rv-hut-wall)"/>
      <polygon points="-46,-12 -18,-48 10,-6 2,-6 -18,-38 -38,-12" fill="var(--rv-hut-roof-shade)"/>
      <polygon points="-18,-48 22,-56 46,-16 8,-6" fill="var(--rv-hut-roof)"/>
      <!-- Extra snow ridge cap in Snow theme -->
      <g class="rv-only-snow">
        <path d="M-20 -48 L22 -57 L47 -17 C38 -12 29 -16 20 -11 C13 -7 6 -11 2 -7 L-18 -40 Z" fill="#FFFFFF"/>
      </g>
    </g>`;
  }

  function svgRockCluster(cx, cy, s = 1, flip = false) {
    const sx = flip ? -s : s;
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${sx},${s})">
      <ellipse cx="2" cy="8" rx="22" ry="6" fill="var(--rv-ground-shadow)"/>
      <path d="M-20 6 C-21 -5 -12 -13 -1 -12 C10 -11 17 -3 17 6 Z" fill="var(--rv-rock-2)"/>
      <path d="M-18 6 C-18 -3 -10 -10 -1 -10 C5 -10 9 -6 11 -1 L-18 6 Z" fill="var(--rv-rock-1)"/>
      <path d="M8 8 C8 1 13 -3 19 -2 C24 -1 27 3 26 8 Z" fill="var(--rv-rock-1)"/>
      <g class="rv-only-snow">
        <path d="M-14 -4 C-9 -12 4 -13 11 -5 C5 -3 -4 -2 -14 -4 Z" fill="#FFFFFF"/>
        <path d="M11 0 C14 -3 21 -3 24 1 C19 2 14 2 11 0 Z" fill="#FFFFFF"/>
      </g>
    </g>`;
  }

  function svgLilyGroup(cx, cy, withFlower = true, s = 1) {
    const flower = withFlower
      ? `<g transform="translate(8,-5)">
           <ellipse cx="-5" cy="1" rx="5.2" ry="2.6" transform="rotate(-24 -5 1)" fill="var(--rv-flower)"/>
           <ellipse cx="5" cy="1" rx="5.2" ry="2.6" transform="rotate(24 5 1)" fill="var(--rv-flower)"/>
           <ellipse cx="0" cy="-2.5" rx="4.4" ry="3.2" fill="var(--rv-flower)"/>
           <circle cx="0" cy="-1" r="2.1" fill="var(--rv-flower-core)"/>
         </g>`
      : '';
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${s})">
      <path d="M-12 4 A12 6.5 0 1 1 -3 9.5 L-12 4 Z" fill="var(--rv-lily)"/>
      <path d="M12 -2 A11 6 0 1 1 20 2 L12 -2 Z" fill="var(--rv-lily-shade)"/>
      <path d="M9 -3 A10 5.4 0 1 1 17 1 L9 -3 Z" fill="var(--rv-lily)"/>
      ${flower}
    </g>`;
  }

  function svgReeds(cx, cy, s = 1, flip = false) {
    const sx = flip ? -s : s;
    return `<g transform="translate(${round1(cx)},${round1(cy)}) scale(${sx},${s})">
      <path d="M0 0 Q-5 -16 -9 -28" fill="none" stroke="var(--rv-reed)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M3 0 Q4 -18 8 -30" fill="none" stroke="var(--rv-reed)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-3 0 Q-10 -12 -15 -20" fill="none" stroke="var(--rv-reed)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M6 0 Q12 -10 15 -18" fill="none" stroke="var(--rv-reed)" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="-11.5" y="-31" width="5" height="11" rx="2.5" transform="rotate(-14 -9 -25)" fill="var(--rv-cattail)"/>
      <rect x="5.8" y="-34" width="5" height="11" rx="2.5" transform="rotate(11 8 -28)" fill="var(--rv-cattail)"/>
    </g>`;
  }

  function svgGrassTuft(cx, cy) {
    return `<path d="M${round1(cx - 4)} ${round1(cy)} L${round1(cx - 6)} ${round1(cy - 6)} M${round1(cx)} ${round1(cy)} L${round1(cx)} ${round1(cy - 8)} M${round1(cx + 4)} ${round1(cy)} L${round1(cx + 6)} ${round1(cy - 5)}" fill="none" stroke="var(--rv-grass)" stroke-width="2" stroke-linecap="round"/>`;
  }

  function svgFireflies(cx, cy, w, tileY) {
    const pts = [
      [cx - w * 0.38, tileY + 88, 3.2],
      [cx - w * 0.34, tileY + 110, 2.2],
      [cx - w * 0.42, tileY + 265, 3.0],
      [cx + w * 0.36, tileY + 150, 2.8],
      [cx + w * 0.41, tileY + 320, 3.4],
      [cx + w * 0.31, tileY + 370, 2.2],
    ];
    return `<g class="rv-only-night">${pts.map(([x, y, r]) => `<circle cx="${round1(x)}" cy="${round1(y)}" r="${r}" fill="#FDE047"/>`).join('')}</g>`;
  }

  function svgAutumnLeaves(cx, w, tileY) {
    const leaves = [
      [cx - w * 0.33, tileY + 115, 25, '#D95D39'],
      [cx - w * 0.27, tileY + 250, -35, '#E3962E'],
      [cx + w * 0.31, tileY + 185, 40, '#D95D39'],
      [cx + w * 0.38, tileY + 345, -20, '#C84B2A'],
      [cx - w * 0.39, tileY + 390, 15, '#D95D39'],
    ];
    return `<g class="rv-only-autumn">${leaves.map(([x, y, rot, col]) =>
      `<ellipse cx="${round1(x)}" cy="${round1(y)}" rx="5.5" ry="2.8" transform="rotate(${rot} ${round1(x)} ${round1(y)})" fill="${col}"/>`
    ).join('')}</g>`;
  }

  /**
   * Build the complete center-anchored, seamlessly tiled 2D Flat-Vector River SVG.
   */
  function buildRiverSvg({ width, height, cfg, phase }) {
    const W = Math.max(320, Math.round(width));
    const H = Math.max(640, Math.round(height));
    const centerX = W / 2;
    const { riverWidth, amplitude, wavelength, bankWidth, tier } = cfg;
    const halfWater = riverWidth / 2;
    const halfBank = halfWater + bankWidth;

    const rCenter = y => centerX + getRiverOffsetX(y, amplitude, wavelength, phase);

    // 1. Sample continuous river curves from y = -60 to H + 60
    const step = 16;
    const leftBankPts = [];
    const rightBankPts = [];
    const leftWaterPts = [];
    const rightWaterPts = [];
    const leftEdgePts = [];
    const rightEdgePts = [];

    for (let y = -60; y <= H + 60; y += step) {
      const cx = rCenter(y);
      leftBankPts.push(`${round1(cx - halfBank)},${y}`);
      rightBankPts.push(`${round1(cx + halfBank)},${y}`);
      leftWaterPts.push(`${round1(cx - halfWater)},${y}`);
      rightWaterPts.push(`${round1(cx + halfWater)},${y}`);
      leftEdgePts.push(`${round1(cx - halfBank - 4)},${y}`);
      rightEdgePts.push(`${round1(cx + halfBank + 4)},${y}`);
    }

    const bankPoly = `M ${leftBankPts[0]} L ${leftBankPts.join(' L ')} L ${rightBankPts.reverse().join(' L ')} Z`;
    const waterPoly = `M ${leftWaterPts[0]} L ${leftWaterPts.join(' L ')} L ${rightWaterPts.reverse().join(' L ')} Z`;
    const leftEdgePath = `M ${leftEdgePts.join(' L ')}`;
    const rightEdgePath = `M ${rightEdgePts.join(' L ')}`;

    // 2. Seamless vertical tiling for hills, trees, hut, sheep, rocks, lilies, reeds, & water ripples
    const tileH = wavelength;
    const tileCount = Math.ceil((H + 120) / tileH);
    const decoScale = tier === 'mobile' ? 0.78 : (tier === 'tablet' ? 0.9 : 1);

    let hillsLayer = '';
    let landscapeLayer = '';
    let riverEdgeLayer = '';
    let waterRipplesLayer = '';

    for (let t = 0; t < tileCount; t++) {
      const y0 = t * tileH;
      const flipHills = t % 2 === 1;

      // Layered flat hills on left & right (spanning full width cleanly)
      hillsLayer += `
        <path d="M 0 ${round1(y0 + tileH * 0.18)} Q ${round1(centerX * 0.45)} ${round1(y0 + tileH * (flipHills ? 0.04 : 0.34))} ${round1(centerX)} ${round1(y0 + tileH * 0.22)} T ${W} ${round1(y0 + tileH * 0.14)} L ${W} ${round1(y0 + tileH * 0.62)} Q ${round1(centerX * 1.45)} ${round1(y0 + tileH * 0.48)} ${round1(centerX)} ${round1(y0 + tileH * 0.58)} T 0 ${round1(y0 + tileH * 0.54)} Z" fill="var(--rv-hill-2)"/>
        <path d="M 0 ${round1(y0 + tileH * 0.58)} Q ${round1(centerX * 0.5)} ${round1(y0 + tileH * (flipHills ? 0.44 : 0.72))} ${round1(centerX)} ${round1(y0 + tileH * 0.62)} T ${W} ${round1(y0 + tileH * 0.56)} L ${W} ${round1(y0 + tileH * 0.94)} Q ${round1(centerX * 1.5)} ${round1(y0 + tileH * 0.84)} ${round1(centerX)} ${round1(y0 + tileH * 0.92)} T 0 ${round1(y0 + tileH * 0.90)} Z" fill="var(--rv-hill-3)"/>
      `;

      // Riverbank edge rocks, lilies, reeds (strictly hugged to outer bank, keeping centerline 100% clear)
      const yA = y0 + tileH * 0.22;
      const yB = y0 + tileH * 0.48;
      const yC = y0 + tileH * 0.76;
      const yD = y0 + tileH * 0.92;

      const leftA = rCenter(yA) - halfWater;
      const rightA = rCenter(yA) + halfWater;
      const leftB = rCenter(yB) - halfWater;
      const rightB = rCenter(yB) + halfWater;
      const leftC = rCenter(yC) - halfWater;
      const rightC = rCenter(yC) + halfWater;
      const leftD = rCenter(yD) - halfWater;
      const rightD = rCenter(yD) + halfWater;

      if (t % 2 === 0) {
        riverEdgeLayer += svgRockCluster(leftA - 6, yA, 0.86 * decoScale, false);
        riverEdgeLayer += svgReeds(leftA + 2, yA - 4, 0.9 * decoScale, false);
        riverEdgeLayer += svgLilyGroup(leftA + 30 * decoScale, yA + 22, true, 0.92 * decoScale);

        riverEdgeLayer += svgReeds(rightB + 6, yB - 8, 0.95 * decoScale, true);
        riverEdgeLayer += svgRockCluster(rightB + 14, yB + 8, 0.76 * decoScale, true);
        riverEdgeLayer += svgLilyGroup(rightC - 34 * decoScale, yC - 16, true, 0.95 * decoScale);

        riverEdgeLayer += svgLilyGroup(leftC + 26 * decoScale, yC + 8, false, 0.82 * decoScale);
        riverEdgeLayer += svgRockCluster(rightD + 8, yD - 8, 0.78 * decoScale, false);
        riverEdgeLayer += svgReeds(rightD + 16, yD - 2, 0.85 * decoScale, true);
      } else {
        riverEdgeLayer += svgRockCluster(rightA + 8, yA, 0.84 * decoScale, true);
        riverEdgeLayer += svgReeds(rightA + 2, yA - 6, 0.9 * decoScale, true);
        riverEdgeLayer += svgLilyGroup(rightA - 32 * decoScale, yA + 20, true, 0.9 * decoScale);

        riverEdgeLayer += svgReeds(leftB - 6, yB - 6, 0.9 * decoScale, false);
        riverEdgeLayer += svgRockCluster(leftB - 12, yB + 8, 0.78 * decoScale, false);
        riverEdgeLayer += svgLilyGroup(leftC + 32 * decoScale, yC - 14, true, 0.92 * decoScale);
        riverEdgeLayer += svgLilyGroup(rightD - 28 * decoScale, yD - 10, false, 0.82 * decoScale);
      }

      // Minimal flat water wave ripples (placed in open water off-center from buttons)
      waterRipplesLayer += svgWaveRipple(rCenter(y0 + tileH * 0.14) + halfWater * 0.48, y0 + tileH * 0.14, 0.85 * decoScale);
      waterRipplesLayer += svgWaveRipple(rCenter(y0 + tileH * 0.52) - halfWater * 0.50, y0 + tileH * 0.52, 0.9 * decoScale);
      waterRipplesLayer += svgWaveRipple(rCenter(y0 + tileH * 0.82) + halfWater * 0.44, y0 + tileH * 0.82, 0.8 * decoScale);

      // Land landscape props anchored relative to centerX ± river edge so they never squash or overlap water
      const landPad = tier === 'mobile' ? 42 : (tier === 'tablet' ? 68 : 112);
      const farPad = tier === 'mobile' ? 96 : (tier === 'tablet' ? 148 : 235);

      if (t === 0) {
        // Iconic Reference Scene (Tile 0 — matches all 4 reference images!)
        // Left side: round tree + pine tree + rocks top-left, 2 grazing sheep mid-left, round tree + pine lower-left
        landscapeLayer += svgRoundTree(leftA - farPad, y0 + 186, 0.96 * decoScale, 0);
        landscapeLayer += svgRockCluster(leftA - farPad + 30, y0 + 194, 0.72 * decoScale, false);
        landscapeLayer += svgPineTree(leftA - landPad - 52, y0 + 216, 0.92 * decoScale);

        landscapeLayer += svgSheep(leftB - landPad - 54, y0 + 302, false, 1.0 * decoScale);
        landscapeLayer += svgSheep(leftB - landPad + 2, y0 + 356, true, 0.96 * decoScale);

        landscapeLayer += svgRoundTree(leftC - farPad - 8, y0 + 482, 0.94 * decoScale, 1);
        landscapeLayer += svgPineTree(leftC - farPad + 54, y0 + 474, 0.86 * decoScale);
        landscapeLayer += svgBush(leftC - farPad - 44, y0 + 498, 0.85 * decoScale);

        // Right side: wooden hut + 1 sheep beside hut + pine & bushes + lower right pine & rock
        landscapeLayer += svgPineTree(rightA + landPad + 86, y0 + 178, 0.88 * decoScale);
        landscapeLayer += svgBush(rightA + landPad + 18, y0 + 172, 0.82 * decoScale);
        landscapeLayer += svgHut(rightA + landPad + 76, y0 + 220, 1.1 * decoScale);
        landscapeLayer += svgSheep(rightA + landPad - 10, y0 + 218, false, 0.92 * decoScale);

        landscapeLayer += svgPineTree(rightB + farPad - 10, y0 + 344, 0.96 * decoScale);
        landscapeLayer += svgBush(rightB + farPad + 42, y0 + 346, 0.84 * decoScale);
        landscapeLayer += svgPineTree(rightD + farPad + 12, y0 + 522, 0.9 * decoScale);
        landscapeLayer += svgRockCluster(rightD + farPad - 24, y0 + 530, 0.68 * decoScale, false);
      } else {
        // Seamless alternating scenic tiles for Semesters 3..7
        const isOdd = t % 2 === 1;
        landscapeLayer += svgPineTree(leftA - landPad - 42, y0 + tileH * 0.24, 0.9 * decoScale);
        landscapeLayer += svgRoundTree(leftA - farPad, y0 + tileH * 0.28, 0.88 * decoScale, t);
        landscapeLayer += svgBush(leftB - landPad - 18, y0 + tileH * 0.54, 0.82 * decoScale);
        landscapeLayer += svgSheep(leftC - landPad - 32, y0 + tileH * 0.74, isOdd, 0.94 * decoScale);

        landscapeLayer += svgRoundTree(rightA + farPad - 24, y0 + tileH * 0.26, 0.92 * decoScale, t + 1);
        landscapeLayer += svgBush(rightA + landPad + 22, y0 + tileH * 0.34, 0.8 * decoScale);
        if (t === 3) {
          landscapeLayer += svgHut(rightB + landPad + 64, y0 + tileH * 0.54, 0.98 * decoScale);
          landscapeLayer += svgSheep(rightB + landPad - 12, y0 + tileH * 0.56, false, 0.9 * decoScale);
        } else {
          landscapeLayer += svgPineTree(rightB + landPad + 54, y0 + tileH * 0.58, 0.92 * decoScale);
          landscapeLayer += svgSheep(rightC + landPad + 14, y0 + tileH * 0.78, !isOdd, 0.92 * decoScale);
        }
      }

      // Grass tufts, fireflies (night), and fallen leaves (autumn)
      landscapeLayer += svgGrassTuft(leftA - landPad - 8, y0 + tileH * 0.36);
      landscapeLayer += svgGrassTuft(rightB + landPad + 26, y0 + tileH * 0.44);
      landscapeLayer += svgGrassTuft(leftC - landPad - 24, y0 + tileH * 0.86);
      landscapeLayer += svgFireflies(centerX, y0, W, y0);
      landscapeLayer += svgAutumnLeaves(centerX, W, y0);
    }

    // Bottom corner lush foreground bushes (matching reference bottom framing)
    const bottomY = H - 8;
    const fgBushes = `
      <g>
        <circle cx="18" cy="${bottomY}" r="${Math.round(52 * decoScale)}" fill="var(--rv-bush-fg)"/>
        <circle cx="${Math.round(78 * decoScale)}" cy="${bottomY + 12}" r="${Math.round(42 * decoScale)}" fill="var(--rv-bush-fg-light)"/>
        <circle cx="${W - 18}" cy="${bottomY}" r="${Math.round(54 * decoScale)}" fill="var(--rv-bush-fg)"/>
        <circle cx="${W - Math.round(80 * decoScale)}" cy="${bottomY + 12}" r="${Math.round(42 * decoScale)}" fill="var(--rv-bush-fg-light)"/>
      </g>
    `;

    return `<svg class="uab-river-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="var(--rv-hill-1)"/>
      <g class="rv-hills">${hillsLayer}</g>
      <path d="${leftEdgePath}" fill="none" stroke="var(--rv-bank-edge)" stroke-width="6" stroke-linecap="round"/>
      <path d="${rightEdgePath}" fill="none" stroke="var(--rv-bank-edge)" stroke-width="6" stroke-linecap="round"/>
      <path d="${bankPoly}" fill="var(--rv-bank)"/>
      <path d="${waterPoly}" fill="var(--rv-water)"/>
      <g class="rv-water-ripples">${waterRipplesLayer}</g>
      <g class="rv-river-edges">${riverEdgeLayer}</g>
      <g class="rv-landscape">${landscapeLayer}</g>
      ${fgBushes}
    </svg>`;
  }

  // ── Theme Persistence ───────────────────────────────────────────────────
  function readSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved && VALID_THEMES.has(saved)) return saved;
    } catch {}
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'night';
    }
    return 'day';
  }

  function applyTheme(themeId, persist = true) {
    const valid = VALID_THEMES.has(themeId) ? themeId : 'day';
    const page = document.getElementById('uabPage');
    if (page) page.dataset.riverTheme = valid;
    if (persist) {
      try { localStorage.setItem(THEME_KEY, valid); } catch {}
    }
    document.querySelectorAll('.uab-theme-btn').forEach(btn => {
      const active = btn.dataset.riverTheme === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    return valid;
  }

  // ── DOM Assembly (Preserves 100% of existing IDs, onclicks, & states) ───
  let stageEl = null;
  let bgEl = null;
  let walkersEl = null;
  let rafId = 0;
  let lastLayout = null;
  let walkersData = [];
  const walkerStates = new Map(); // id -> { el, side, baseY, x, y, tx, ty, pauseUntil, speed, hovered, focused, focusUntil, skin, image, isSelf, isAdmin, name, username }
  let walkRafId = 0;
  let lastWalkTs = 0;
  let pollTimer = 0;
  let fetchingWalkers = false;

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hashStr(s) {
    let h = 2166136261;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  /**
   * Compute a safe grass-meadow coordinate strictly outside the riverbanks.
   */
  function pickWalkerPoint(side, y, layout, jitter = 0.5) {
    const W = Math.max(320, Number(layout?.width) || 390);
    const H = Math.max(640, Number(layout?.height) || 800);
    const cfg = layout?.cfg || getRiverConfig(W);
    const phase = Number(layout?.phase) || 0;
    const safeY = clamp(cfg.tier === 'mobile' ? 190 : 175, y, Math.max(240, H - 150));
    const centerX = W / 2;
    const rcx = centerX + getRiverOffsetX(safeY, cfg.amplitude, cfg.wavelength, phase);
    const halfBank = cfg.riverWidth / 2 + cfg.bankWidth;
    const spritePad = cfg.tier === 'mobile' ? 20 : (cfg.tier === 'tablet' ? 28 : 34);
    const bankGap = cfg.tier === 'mobile' ? 12 : (cfg.tier === 'tablet' ? 22 : 34);

    if (side === 'left') {
      const minX = spritePad;
      const maxX = Math.max(minX + 6, rcx - halfBank - bankGap);
      const t = clamp(0, jitter, 1);
      return { x: round1(minX + (maxX - minX) * t), y: round1(safeY) };
    }
    const maxX = W - spritePad;
    const minX = Math.min(maxX - 6, rcx + halfBank + bankGap);
    const t = clamp(0, jitter, 1);
    return { x: round1(minX + (maxX - minX) * t), y: round1(safeY) };
  }

  function formatWalkerLabel(w) {
    if (w.isSelf) return 'Kamu';
    const raw = String(w.name || w.username || 'Member').trim();
    const first = raw.split(/\s+/)[0] || raw;
    return first.length > 10 ? `${first.slice(0, 9)}…` : first;
  }

  function stopWalkerLoop() {
    if (walkRafId) {
      cancelAnimationFrame(walkRafId);
      walkRafId = 0;
    }
    lastWalkTs = 0;
  }

  function assignNextTarget(st, now) {
    if (!lastLayout) return;
    const nextY = st.baseY + (Math.random() * 110 - 55);
    const jitter = 0.14 + Math.random() * 0.72;
    const target = pickWalkerPoint(st.side, nextY, lastLayout, jitter);
    st.tx = target.x;
    st.ty = target.y;
    st.speed = (lastLayout.cfg.tier === 'mobile' ? 18 : 26) + Math.random() * 8;
    const dx = st.tx - st.x;
    if (dx < -1.5) st.el?.classList.add('is-facing-left');
    else if (dx > 1.5) st.el?.classList.remove('is-facing-left');
    st.pauseUntil = now;
  }

  function tickWalkers(ts) {
    walkRafId = 0;
    const page = document.getElementById('uabPage');
    if (!page || !page.classList.contains('active') || !lastLayout || (typeof document !== 'undefined' && document.hidden)) {
      lastWalkTs = 0;
      return;
    }
    if (!lastWalkTs) lastWalkTs = ts;
    const dt = Math.min(0.08, Math.max(0.001, (ts - lastWalkTs) / 1000));
    lastWalkTs = ts;
    const now = ts;

    for (const st of walkerStates.values()) {
      if (!st.el || !st.el.isConnected) continue;
      if (st.focused && now >= st.focusUntil) {
        st.focused = false;
        st.el.classList.remove('is-focused');
      }
      if (st.hovered || st.focused) {
        st.el.classList.remove('is-walking');
        st.el.classList.add('is-idle');
        continue;
      }
      if (now < st.pauseUntil) {
        st.el.classList.remove('is-walking');
        st.el.classList.add('is-idle');
        continue;
      }
      const dx = st.tx - st.x;
      const dy = st.ty - st.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        st.el.classList.remove('is-walking');
        st.el.classList.add('is-idle');
        assignNextTarget(st, now + 900 + Math.random() * 1400);
        continue;
      }
      const step = Math.min(dist, st.speed * dt);
      st.x += (dx / dist) * step;
      st.y += (dy / dist) * step;
      st.el.style.left = `${st.x.toFixed(1)}px`;
      st.el.style.top = `${st.y.toFixed(1)}px`;
      if (dx < -1.5) st.el.classList.add('is-facing-left');
      else if (dx > 1.5) st.el.classList.remove('is-facing-left');
      st.el.classList.remove('is-idle');
      st.el.classList.add('is-walking');
    }

    if (walkerStates.size > 0) {
      walkRafId = requestAnimationFrame(tickWalkers);
    }
  }

  function ensureWalkerLoop() {
    if (walkRafId || typeof requestAnimationFrame === 'undefined') return;
    const page = document.getElementById('uabPage');
    if (!page || !page.classList.contains('active') || walkerStates.size === 0) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    walkRafId = requestAnimationFrame(tickWalkers);
  }

  function renderWalkers() {
    if (!walkersEl || !lastLayout) return;
    const maxCount = lastLayout.cfg.tier === 'mobile' ? 6 : (lastLayout.cfg.tier === 'tablet' ? 10 : 16);
    const list = walkersData.slice(0, maxCount);
    const activeIds = new Set(list.map(w => w.id));

    // Remove walkers that went offline or exceeded viewport cap
    for (const [id, st] of [...walkerStates.entries()]) {
      if (!activeIds.has(id)) {
        st.el?.remove();
        walkerStates.delete(id);
      }
    }

    const minY = lastLayout.cfg.tier === 'mobile' ? 305 : (lastLayout.cfg.tier === 'tablet' ? 260 : 230);
    const spanY = Math.max(420, Math.min(lastLayout.height - 260, 1400));
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();

    list.forEach((w, idx) => {
      const side = idx % 2 === 0 ? 'left' : 'right';
      const rowIdx = Math.floor(idx / 2);
      const rowCount = Math.max(1, Math.ceil(list.length / 2));
      const baseY = minY + (rowCount === 1 ? 110 : (rowIdx / Math.max(1, rowCount - 1)) * Math.min(spanY, rowCount * 165));
      const h = hashStr(w.id || w.username);
      const initJitter = 0.22 + ((h % 56) / 100);
      const pos = pickWalkerPoint(side, baseY + ((h % 40) - 20), lastLayout, initJitter);

      let st = walkerStates.get(w.id);
      if (!st) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `uab-walker is-idle${w.isSelf ? ' is-self' : ''}${w.isAdmin ? ' is-admin' : ''}${side === 'right' ? ' is-facing-left' : ''}`;
        const label = formatWalkerLabel(w);
        const roleTag = w.isSelf ? ' · Kamu' : (w.isAdmin ? ' · Admin' : '');
        const tipText = `${w.name}${w.username ? ` (@${w.username})` : ''}${roleTag}`;
        btn.setAttribute('aria-label', tipText);
        btn.innerHTML =
          `<span class="uab-walker-tip">${escapeHtml(tipText)}</span>` +
          `<span class="uab-walker-tag"><span class="uab-walker-dot" aria-hidden="true"></span><span>${escapeHtml(label)}</span></span>` +
          `<span class="uab-walker-sprite">` +
            `<span class="uab-walker-shadow" aria-hidden="true"></span>` +
            `<span class="uab-walker-flip"><img class="uab-walker-img" src="${escapeHtml(w.image)}" alt="" loading="lazy" draggable="false"></span>` +
          `</span>`;
        btn.style.left = `${pos.x}px`;
        btn.style.top = `${pos.y}px`;
        btn.addEventListener('pointerenter', () => {
          const cur = walkerStates.get(w.id);
          if (cur) cur.hovered = true;
        });
        btn.addEventListener('pointerleave', () => {
          const cur = walkerStates.get(w.id);
          if (cur) cur.hovered = false;
        });
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const cur = walkerStates.get(w.id);
          if (!cur) return;
          const nextFocused = !cur.focused;
          for (const other of walkerStates.values()) {
            other.focused = false;
            other.focusUntil = 0;
            other.el?.classList.remove('is-focused');
          }
          if (nextFocused) {
            cur.focused = true;
            cur.focusUntil = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 3500;
            cur.el.classList.add('is-focused');
          }
        });
        walkersEl.appendChild(btn);
        st = {
          el: btn, side, baseY, x: pos.x, y: pos.y, tx: pos.x, ty: pos.y,
          pauseUntil: now + (idx * 180), speed: 24, hovered: false,
          focused: false, focusUntil: 0, image: w.image, name: w.name,
          username: w.username, isSelf: w.isSelf, isAdmin: w.isAdmin,
        };
        assignNextTarget(st, st.pauseUntil);
        walkerStates.set(w.id, st);
      } else {
        st.side = side;
        st.baseY = baseY;
        st.el.classList.toggle('is-self', Boolean(w.isSelf));
        st.el.classList.toggle('is-admin', Boolean(w.isAdmin));
        if (st.image !== w.image) {
          st.image = w.image;
          const img = st.el.querySelector('.uab-walker-img');
          if (img) img.src = w.image;
        }
        // Re-clamp smoothly if viewport resized so nobody gets stranded in water
        const halfBank = lastLayout.cfg.riverWidth / 2 + lastLayout.cfg.bankWidth;
        const rcx = lastLayout.width / 2 + getRiverOffsetX(st.y, lastLayout.cfg.amplitude, lastLayout.cfg.wavelength, lastLayout.phase);
        const badSide = (side === 'left' && st.x > rcx - halfBank - 10) || (side === 'right' && st.x < rcx + halfBank + 10);
        if (badSide || st.x < 12 || st.x > lastLayout.width - 12) {
          st.x = pos.x;
          st.y = pos.y;
          st.el.style.left = `${st.x}px`;
          st.el.style.top = `${st.y}px`;
          assignNextTarget(st, now + 200);
        }
      }
    });
    ensureWalkerLoop();
  }

  async function fetchOnlineWalkers() {
    if (fetchingWalkers) return;
    const page = document.getElementById('uabPage');
    if (!page || !page.classList.contains('active')) return;
    fetchingWalkers = true;
    try {
      const r = await fetch('/api/character/online', { credentials: 'include' });
      if (!r.ok) return;
      const data = await r.json().catch(() => null);
      if (data && data.ok && Array.isArray(data.walkers)) {
        walkersData = data.walkers;
        renderWalkers();
      }
    } catch {
      // Offline/transient error: keep current walkers silently
    } finally {
      fetchingWalkers = false;
    }
  }

  function startWalkerPolling() {
    stopWalkerPolling();
    fetchOnlineWalkers();
    pollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchOnlineWalkers();
    }, 25000);
  }

  function stopWalkerPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = 0;
    }
    stopWalkerLoop();
  }

  function ensureRiverStructure() {
    const page = document.getElementById('uabPage');
    if (!page || page.dataset.riverMounted === '1') return page;
    page.dataset.riverMounted = '1';
    page.classList.add('uab-river-mode');

    const topBar = page.querySelector('.uab-duo-top');
    const banner = page.querySelector('.uab-duo-banner');
    const viewport = document.getElementById('uabPathViewport');
    const tip = page.querySelector('.uab-duo-tip');

    // Create scrollable river stage wrapping background SVG + top header + path + tip
    stageEl = document.createElement('div');
    stageEl.className = 'uab-river-stage';
    stageEl.id = 'uabRiverStage';

    bgEl = document.createElement('div');
    bgEl.className = 'uab-river-bg';
    bgEl.id = 'uabRiverBg';
    bgEl.setAttribute('aria-hidden', 'true');
    stageEl.appendChild(bgEl);

    walkersEl = document.createElement('div');
    walkersEl.className = 'uab-river-walkers';
    walkersEl.id = 'uabRiverWalkers';
    walkersEl.setAttribute('aria-label', 'Karakter member online');
    stageEl.appendChild(walkersEl);

    // Top container: Blue banner first (matching references) + compact control row with 4-theme switcher
    const topWrap = document.createElement('div');
    topWrap.className = 'uab-river-top';
    topWrap.id = 'uabRiverTop';

    if (banner) topWrap.appendChild(banner);
    if (topBar) {
      let switcher = topBar.querySelector('.uab-theme-switcher');
      if (!switcher) {
        switcher = document.createElement('div');
        switcher.className = 'uab-theme-switcher';
        switcher.setAttribute('role', 'group');
        switcher.setAttribute('aria-label', 'Pilih tema latar sungai');
        switcher.innerHTML = THEMES.map(t =>
          `<button type="button" class="uab-theme-btn" data-river-theme="${t.id}" aria-pressed="false"><span aria-hidden="true">${t.icon}</span><span>${t.label}</span></button>`
        ).join('');
        switcher.addEventListener('click', e => {
          const btn = e.target.closest('.uab-theme-btn');
          if (!btn) return;
          applyTheme(btn.dataset.riverTheme, true);
        });
        const stats = topBar.querySelector('.uab-duo-stats');
        if (stats) topBar.insertBefore(switcher, stats);
        else topBar.appendChild(switcher);
      }
      topWrap.appendChild(topBar);
    }

    stageEl.appendChild(topWrap);
    if (viewport) stageEl.appendChild(viewport);
    if (tip) stageEl.appendChild(tip);
    page.appendChild(stageEl);

    applyTheme(readSavedTheme(), false);
    return page;
  }

  /**
   * Synchronize every block button's X offset & the River SVG using the EXACT SAME curve math.
   */
  function syncRiverLayout() {
    const page = document.getElementById('uabPage');
    if (!page || !page.classList.contains('active') || !stageEl || !bgEl) return;

    const width = stageEl.clientWidth || window.innerWidth || 390;
    const cfg = getRiverConfig(width);
    const nodes = Array.from(page.querySelectorAll('#uabBlockList > .uab-node'));
    if (!nodes.length) return;

    const stageRect = stageEl.getBoundingClientRect();
    // Measure non-transforming .uab-node box so hover/press physics on .uab-node-icon never shifts X
    const discCenterOffsetY = 10 + cfg.discH / 2;
    const bm1Rect = nodes[0].getBoundingClientRect();
    const bm1Y = Math.max(80, (bm1Rect.top - stageRect.top) + discCenterOffsetY);

    // Calibrate phase so BM1 sits smoothly in the left-upper river bend
    const phase = TARGET_BM1_THETA - (bm1Y / cfg.wavelength) * 2 * Math.PI;

    // 1. Position every .uab-node directly on the river centerline
    for (const node of nodes) {
      const r = node.getBoundingClientRect();
      const centerY = (r.top - stageRect.top) + discCenterOffsetY;
      const offsetX = getRiverOffsetX(centerY, cfg.amplitude, cfg.wavelength, phase);
      node.style.setProperty('--river-x', `${round1(offsetX)}px`);
    }

    // 2. Render full-height center-anchored flat-vector SVG matching the exact same curve
    const height = Math.max(stageEl.scrollHeight, window.innerHeight || 800);
    bgEl.innerHTML = buildRiverSvg({ width, height, cfg, phase });

    // 3. Keep online walking characters anchored outside the winding riverbanks
    lastLayout = { width, height, cfg, phase };
    renderWalkers();
  }

  function scheduleSync() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      syncRiverLayout();
    });
  }

  function syncActiveClass() {
    const page = document.getElementById('uabPage');
    const isActive = Boolean(page && page.classList.contains('active'));
    document.documentElement.classList.toggle('uab-river-open', isActive);
    if (isActive) {
      ensureRiverStructure();
      scheduleSync();
      startWalkerPolling();
    } else {
      stopWalkerPolling();
    }
  }

  function boot() {
    const page = ensureRiverStructure();
    if (!page) return;

    if (typeof ResizeObserver !== 'undefined' && stageEl) {
      const ro = new ResizeObserver(() => scheduleSync());
      ro.observe(stageEl);
    }
    window.addEventListener('resize', scheduleSync, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(scheduleSync, 120), { passive: true });
    window.addEventListener('clined:character-updated', () => {
      if (page.classList.contains('active')) fetchOnlineWalkers();
    });
    window.addEventListener('clined:sync-applied', () => {
      if (page.classList.contains('active')) scheduleSync();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopWalkerLoop();
      else if (page.classList.contains('active')) {
        fetchOnlineWalkers();
        ensureWalkerLoop();
      }
    });

    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => syncActiveClass()).observe(page, { attributes: true, attributeFilter: ['class'] });
      new MutationObserver(() => {
        if (page.classList.contains('active')) scheduleSync();
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    syncActiveClass();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  // Public API for inspection & unit testing
  const api = {
    THEMES,
    getRiverConfig,
    getRiverOffsetX,
    buildRiverSvg,
    pickWalkerPoint,
    setWalkers: list => {
      walkersData = Array.isArray(list) ? list : [];
      renderWalkers();
    },
    refreshWalkers: () => {
      const p = typeof document !== 'undefined' ? document.getElementById('uabPage') : null;
      if (p?.classList.contains('active')) fetchOnlineWalkers();
    },
    applyTheme,
    syncRiverLayout,
  };
  if (typeof window !== 'undefined') window.CLINED_UAB_RIVER = api;
  if (typeof globalThis !== 'undefined') globalThis.CLINED_UAB_RIVER = api;
})();
