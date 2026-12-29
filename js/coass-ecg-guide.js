/* CLINED Goes to Co-Ass · Modul Belajar Baca EKG dari Nol (Basic -> Pro) v2
   - Publication-grade anatomical medical illustrations (Conduction, Chest Leads V1-V6, Coronary SVG)
   - High-fidelity mathematical physiological ECG synthesizer (asymmetric Gaussian P-QRS-T, real thermal pink grid)
   - Full Interactive 12-Lead Hospital ECG Printout (3x4 + 10s Lead II Rhythm Strip + Normal/STEMI Anterior/Inferior)
   - Complete Sinus vs Non-Sinus (Asinus) Flowchart & 12-Rhythm Strip Lab (NSR, Brady, Tachy, Sinus Arrhythmia, Pause, WAP/MAT, AFib, AFlutter, SVT, Junctional, IVR, Asystole)
   - Pro Hexaxial 6-Limb-Lead Axis Compass + Interactive HR Simulator + 22-Pattern Atlas + 16 Guided Drills
   Strict CSP: ZERO inline event handlers. Zero raw OS emojis. Offline-safe & cross-device synced. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 18, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const ECG_KEY = 'clined_coass_ecg_mastery_v1';

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(ECG_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          chapters: raw.chapters && typeof raw.chapters === 'object' ? raw.chapters : {},
          patterns: raw.patterns && typeof raw.patterns === 'object' ? raw.patterns : {},
          quizCorrect: Number(raw.quizCorrect) || 0,
          quizTotal: Number(raw.quizTotal) || 0,
          updatedAt: Number(raw.updatedAt) || 0
        };
      }
    } catch {}
    return { chapters: {}, patterns: {}, quizCorrect: 0, quizTotal: 0, updatedAt: 0 };
  }

  function saveStore(st) {
    try {
      st.updatedAt = Date.now();
      localStorage.setItem(ECG_KEY, JSON.stringify(st));
      (window.CLINED_ONLINE_SYNC?.markDirty || window.CLINED_ONLINE_SYNC?.schedulePush)?.();
    } catch {}
  }

  /* ════════════════════════════════════════════════════════════════════════
     1. HIGH-FIDELITY PHYSIOLOGICAL ECG WAVEFORM SYNTHESIZER
        Authentic hospital thermal-paper grid (1 mm minor / 5 mm major) +
        smooth asymmetric Gaussian-sum cardiac potentials (McSharry model)
     ════════════════════════════════════════════════════════════════════════ */
  function ecgPaperDefs(id, mmPx = 5) {
    const big = mmPx * 5;
    return `<defs>
      <pattern id="${id}_sm" width="${mmPx}" height="${mmPx}" patternUnits="userSpaceOnUse">
        <path d="M ${mmPx} 0 L 0 0 0 ${mmPx}" fill="none" stroke="#F6C5CC" stroke-width="0.65"/>
      </pattern>
      <pattern id="${id}_lg" width="${big}" height="${big}" patternUnits="userSpaceOnUse">
        <rect width="${big}" height="${big}" fill="url(#${id}_sm)"/>
        <path d="M ${big} 0 L 0 0 0 ${big}" fill="none" stroke="#E88F9D" stroke-width="1.15"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="#FFF4F5"/>
    <rect width="100%" height="100%" fill="url(#${id}_lg)"/>`;
  }

  const gauss = (x, mu, sig) => {
    const z = (x - mu) / sig;
    return Math.exp(-0.5 * z * z);
  };

  // Asymmetric Gaussian for realistic P and T waves (slower upslope, steeper downslope)
  const asymGauss = (x, mu, sigL, sigR) => gauss(x, mu, x < mu ? sigL : sigR);

  /**
   * Computes physiological ECG voltage (in mV) at time dt (seconds) relative to R-peak (dt = 0).
   */
  function singleBeatMv(dt, spec = {}) {
    const pr = spec.pr ?? 0.16;
    const pAmp = spec.pAmp ?? 0.15;
    const pType = spec.pType || 'normal'; // 'normal' | 'inverted' | 'biphasic' | 'none' | 'post' | 'peaked' | 'notched'
    const qAmp = spec.qAmp ?? -0.10;
    const rAmp = spec.rAmp ?? 1.25;
    const sAmp = spec.sAmp ?? -0.22;
    const qrsW = spec.qrsW ?? 1.0; // 1.0 = narrow (~85ms), 1.85 = wide (~155ms)
    const tAmp = spec.tAmp ?? 0.34;
    const stElev = spec.stElev ?? 0; // +mV for STEMI / pericarditis, -mV for ST depression
    const stShape = spec.stShape || 'flat'; // 'flat' | 'convex' | 'concave' | 'dep'
    const prDep = spec.prDep ?? 0;
    const uAmp = spec.uAmp ?? 0;

    let v = 0;

    // 1. P-wave
    const pCenter = -pr + 0.045;
    if (pType === 'normal') {
      v += pAmp * asymGauss(dt, pCenter, 0.024, 0.021);
    } else if (pType === 'inverted') {
      v -= Math.abs(pAmp || 0.16) * asymGauss(dt, pCenter + 0.02, 0.022, 0.020);
    } else if (pType === 'biphasic') {
      v += 0.10 * gauss(dt, pCenter - 0.014, 0.015) - 0.09 * gauss(dt, pCenter + 0.018, 0.016);
    } else if (pType === 'peaked') {
      v += 0.28 * gauss(dt, pCenter, 0.018);
    } else if (pType === 'notched') {
      v += 0.14 * gauss(dt, pCenter - 0.018, 0.017) + 0.16 * gauss(dt, pCenter + 0.020, 0.017);
    } else if (pType === 'post') {
      v -= 0.15 * asymGauss(dt, 0.088, 0.018, 0.018);
    }

    // Optional PR depression (classic in Pericarditis)
    if (prDep !== 0 && dt > pCenter + 0.025 && dt < -0.028 * qrsW) {
      const env = Math.sin(Math.PI * (dt - (pCenter + 0.025)) / ((-0.028 * qrsW) - (pCenter + 0.025)));
      v += prDep * Math.max(0, env);
    }

    // 2. QRS complex
    const qw = 0.0085 * qrsW;
    const rw = 0.0115 * qrsW;
    const sw = 0.0105 * qrsW;
    v += qAmp * gauss(dt, -0.023 * qrsW, qw);
    v += rAmp * gauss(dt, 0.0, rw);
    v += sAmp * gauss(dt, 0.025 * qrsW, sw);
    if (spec.r2Amp) {
      v += spec.r2Amp * gauss(dt, 0.050 * qrsW, 0.016 * qrsW);
    }

    // 3. J-point & ST segment
    if (stElev !== 0) {
      if (stShape === 'convex') {
        // Tombstone STEMI: elevated right off J-point and smoothly domed into T
        v += stElev * asymGauss(dt, 0.105, 0.048, 0.092);
      } else if (stShape === 'concave') {
        // Concave upward "smiley" saddle ST elevation (Pericarditis)
        v += stElev * 0.72 * gauss(dt, 0.062, 0.028) + stElev * 0.95 * asymGauss(dt, 0.175, 0.055, 0.055);
      } else {
        // Horizontal / downsloping ST depression
        v += stElev * asymGauss(dt, 0.10, 0.040, 0.062);
      }
    }

    // 4. Asymmetric T-wave (slow upslope, steeper downslope -> true physiological repolarization!)
    const tCenter = 0.225 + (qrsW > 1.2 ? 0.035 : 0);
    v += tAmp * asymGauss(dt, tCenter, 0.058, 0.037);

    // 5. Optional U-wave
    if (uAmp) {
      v += uAmp * gauss(dt, tCenter + 0.135, 0.032);
    }

    return v;
  }

  /**
   * Builds a smooth SVG path for a series of beat centers (in seconds) across [0, durSec].
   */
  function buildStripPath(opts) {
    const {
      x0 = 0, y0 = 60, durSec = 4.0, secPx = 125, mvPx = 50,
      beats = [], stepPx = 1.4, baselineFn = null, defaultSpec = {}
    } = opts;
    const widthPx = durSec * secPx;
    const pts = [];
    for (let px = 0; px <= widthPx + 0.01; px += stepPx) {
      const t = px / secPx;
      let mv = baselineFn ? baselineFn(t) : 0;
      for (let i = 0; i < beats.length; i++) {
        const b = beats[i];
        const bt = typeof b === 'number' ? b : b.t;
        const dt = t - bt;
        if (dt > -0.34 && dt < 0.56) {
          const sp = typeof b === 'number' ? defaultSpec : Object.assign({}, defaultSpec, b.spec || {});
          mv += singleBeatMv(dt, sp);
        }
      }
      const sx = (x0 + px).toFixed(1);
      const sy = (y0 - mv * mvPx).toFixed(1);
      pts.push(px === 0 ? `M ${sx} ${sy}` : `L ${sx} ${sy}`);
    }
    return pts.join(' ');
  }

  function calPulsePath(x, y, mmPx = 5) {
    // Standard 10 mm tall x 5 mm wide (0.20s) rectangular calibration pulse
    const h = 10 * mmPx;
    const w = 5 * mmPx;
    return `M ${x} ${y} L ${x + mmPx} ${y} L ${x + mmPx} ${y - h} L ${x + mmPx + w} ${y - h} L ${x + mmPx + w} ${y} L ${x + w + mmPx * 2} ${y}`;
  }

  /* ════════════════════════════════════════════════════════════════════════
     2. FULL 12-LEAD HOSPITAL ECG PRINTOUT (3×4 + 10-SECOND RHYTHM STRIP II)
     ════════════════════════════════════════════════════════════════════════ */
  const LEAD_BASE_SPECS = {
    I:   { pAmp: 0.13, qAmp: -0.06, rAmp: 0.95, sAmp: -0.14, tAmp: 0.28 },
    II:  { pAmp: 0.18, qAmp: -0.08, rAmp: 1.32, sAmp: -0.18, tAmp: 0.36 },
    III: { pAmp: 0.08, qAmp: -0.06, rAmp: 0.48, sAmp: -0.16, tAmp: 0.16 },
    aVR: { pType: 'inverted', pAmp: 0.14, qAmp: 0.0, rAmp: -1.10, sAmp: 0.08, tAmp: -0.28 },
    aVL: { pAmp: 0.09, qAmp: -0.06, rAmp: 0.62, sAmp: -0.12, tAmp: 0.18 },
    aVF: { pAmp: 0.14, qAmp: -0.06, rAmp: 0.92, sAmp: -0.16, tAmp: 0.25 },
    V1:  { pType: 'biphasic', qAmp: 0.0, rAmp: 0.26, sAmp: -1.18, tAmp: -0.08 },
    V2:  { pAmp: 0.11, qAmp: 0.0, rAmp: 0.48, sAmp: -1.12, tAmp: 0.32 },
    V3:  { pAmp: 0.12, qAmp: 0.0, rAmp: 0.88, sAmp: -0.78, tAmp: 0.42 },
    V4:  { pAmp: 0.13, qAmp: -0.05, rAmp: 1.38, sAmp: -0.34, tAmp: 0.46 },
    V5:  { pAmp: 0.13, qAmp: -0.08, rAmp: 1.44, sAmp: -0.16, tAmp: 0.38 },
    V6:  { pAmp: 0.12, qAmp: -0.09, rAmp: 1.18, sAmp: -0.08, tAmp: 0.32 }
  };

  const SHEET_CASES = {
    normal: {
      label: 'Normal 12-Lead (NSR · 72 bpm)',
      meta: 'HR 72 bpm · PR 160 ms · QRS 86 ms · QT/QTc 386/422 ms · Aksis +52° · Irama Sinus Normal',
      overrides: {},
      note: 'Perhatikan pola normal: aVR selalu terbalik (negatif), R-wave membesar bertahap dari V1 → V5 (R-wave progression), dan Lead II panjang di bawah (10 detik) dipakai untuk menilai irama!'
    },
    stemi_ant: {
      label: 'STEMI Anterior (LAD · V1–V4)',
      meta: 'HR 88 bpm · PR 162 ms · QRS 92 ms · ST Elevasi Konveks V1–V4 (+3–5 mm) · Resiprokal II, III, aVF',
      overrides: {
        V1: { stElev: 0.22, stShape: 'convex', tAmp: 0.28 },
        V2: { stElev: 0.44, stShape: 'convex', tAmp: 0.48 },
        V3: { stElev: 0.48, stShape: 'convex', tAmp: 0.52 },
        V4: { stElev: 0.38, stShape: 'convex', tAmp: 0.44 },
        II: { stElev: -0.14, stShape: 'dep' },
        III: { stElev: -0.18, stShape: 'dep' },
        aVF: { stElev: -0.16, stShape: 'dep' }
      },
      note: 'STEMI Anterior (Oklusi LAD): Tampak ST elevasi konveks ("tombstone") mencolok di V1–V4 disertai ST depresi resiprokal di lead inferior (II, III, aVF). Segera aktivasi Primary PCI ≤90 mnt!'
    },
    stemi_inf: {
      label: 'STEMI Inferior (RCA · II, III, aVF)',
      meta: 'HR 64 bpm · PR 172 ms · QRS 88 ms · ST Elevasi II, III, aVF (III > II) · Resiprokal I, aVL',
      overrides: {
        II:  { stElev: 0.30, stShape: 'convex', tAmp: 0.42 },
        III: { stElev: 0.44, stShape: 'convex', tAmp: 0.46 },
        aVF: { stElev: 0.36, stShape: 'convex', tAmp: 0.44 },
        I:   { stElev: -0.20, stShape: 'dep', tAmp: -0.12 },
        aVL: { stElev: -0.26, stShape: 'dep', tAmp: -0.18 }
      },
      note: 'STEMI Inferior (Oklusi RCA · ST elevasi III > II): Tampak ST elevasi konveks di II, III, aVF dengan ST depresi resiprokal tajam di I & aVL! WAJIB rekam V3R–V4R sebelum Nitrat/Morfin!'
    }
  };

  const TERRITORY_HIGHLIGHTS = {
    all: { label: 'Semua 12 Sadapan', leads: [], color: 'none', desc: 'Kertas cetak EKG standar berisi 12 grafik (4 kolom × 3 baris, masing-masing 2,5 detik) ditambah 1 Rhythm Strip Lead II sepanjang 10 detik penuh di baris paling bawah.' },
    inferior: { label: 'Inferior (RCA)', leads: ['II', 'III', 'aVF'], color: 'rgba(245,158,11,0.22)', stroke: '#D97706', desc: 'Lead II, III, aVF memotret dinding bawah jantung (dipasok RCA 80%). Jika ada ST elevasi di sini → WAJIB rekam V3R–V4R!' },
    anterior: { label: 'Septal–Anterior (LAD)', leads: ['V1', 'V2', 'V3', 'V4'], color: 'rgba(2,132,199,0.20)', stroke: '#0284C7', desc: 'V1–V2 (Septal) & V3–V4 (Anterior) memotret dinding depan ventrikel kiri (LAD). Perhatikan juga R-wave progression normal dari V1 kecil ke V4 tinggi!' },
    lateral: { label: 'Lateral (LCx)', leads: ['I', 'aVL', 'V5', 'V6'], color: 'rgba(147,51,234,0.18)', stroke: '#7E22CE', desc: 'I & aVL (High Lateral) + V5 & V6 (Low Lateral) memotret dinding samping kiri jantung (LCx / Diagonal LAD).' },
    avr: { label: 'aVR (Cek Kabel / LMCA)', leads: ['aVR'], color: 'rgba(225,29,72,0.20)', stroke: '#E11D48', desc: 'aVR normalnya SELALU TERBALIK (P, QRS, T ke bawah). Jika aVR positif → cek kabel lengan kanan-kiri tertukar! ST elevasi aVR + depresi difus ≥6 lead = curiga LMCA.' },
    rhythm: { label: 'Rhythm Strip (10 dtk)', leads: ['RHYTHM'], color: 'rgba(22,163,74,0.18)', stroke: '#15803D', desc: 'Baris paling bawah merekam Lead II tanpa putus selama 10 detik penuh (50 kotak besar). Inilah bagian utama untuk cek Sinus vs Non-Sinus & hitung HR irama ireguler (jumlah QRS × 6)!' }
  };

  function render12LeadSheetSvg(caseKey = 'normal', hlKey = 'all') {
    const cs = SHEET_CASES[caseKey] || SHEET_CASES.normal;
    const hl = TERRITORY_HIGHLIGHTS[hlKey] || TERRITORY_HIGHLIGHTS.all;
    const mm = 4; // 4 px = 1 mm, 20 px = 1 large box (0.20 s), 100 px = 1 second
    const secPx = 100;
    const mvPx = 40; // 10 mm = 1 mV = 40 px
    const colW = 250; // 2.5 s per column
    const startX = 48; // room for calibration pulse on left
    const rows = [
      { y: 120, leads: ['I', 'aVR', 'V1', 'V4'] },
      { y: 230, leads: ['II', 'aVL', 'V2', 'V5'] },
      { y: 340, leads: ['III', 'aVF', 'V3', 'V6'] }
    ];
    const rr = caseKey === 'stemi_ant' ? 0.68 : (caseKey === 'stemi_inf' ? 0.94 : 0.83);

    const makeBeats = dur => {
      const arr = [];
      for (let t = 0.36; t < dur - 0.14; t += rr) arr.push(t);
      return arr;
    };
    const colBeats = makeBeats(2.5);
    const rhythmBeats = makeBeats(10.0);

    let cellsSvg = '';
    rows.forEach((row, rIdx) => {
      // Calibration pulse at start of each row
      cellsSvg += `<path d="${calPulsePath(10, row.y, mm)}" fill="none" stroke="#111827" stroke-width="1.7" stroke-linejoin="miter"/>`;
      row.leads.forEach((lead, cIdx) => {
        const cx = startX + cIdx * colW;
        const isHl = hl.leads.includes(lead);
        if (isHl) {
          cellsSvg += `<rect x="${cx + 1}" y="${row.y - 54}" width="${colW - 2}" height="104" rx="4" fill="${hl.color}" stroke="${hl.stroke}" stroke-width="1.8"/>`;
        }
        if (cIdx > 0) {
          cellsSvg += `<line x1="${cx}" y1="${row.y - 24}" x2="${cx}" y2="${row.y + 18}" stroke="#334155" stroke-width="1.2" opacity="0.65"/>`;
        }
        const spec = Object.assign({}, LEAD_BASE_SPECS[lead], cs.overrides[lead] || {});
        const d = buildStripPath({ x0: cx + 4, y0: row.y, durSec: 2.42, secPx, mvPx, beats: colBeats, stepPx: 1.5, defaultSpec: spec });
        cellsSvg += `<path d="${d}" fill="none" stroke="#0F172A" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`;
        cellsSvg += `<rect x="${cx + 6}" y="${row.y - 48}" width="${lead.length > 2 ? 34 : 24}" height="17" rx="4" fill="rgba(255,255,255,0.88)"/>`;
        cellsSvg += `<text x="${cx + 11}" y="${row.y - 36}" font-size="11.5" font-weight="900" font-family="Nunito,system-ui,sans-serif" fill="${isHl ? hl.stroke : '#0F172A'}">${lead}</text>`;
      });
    });

    // Rhythm Strip Lead II (10 full seconds along bottom)
    const ry = 468;
    const isRhyHl = hl.leads.includes('RHYTHM');
    if (isRhyHl) {
      cellsSvg += `<rect x="${startX + 1}" y="${ry - 52}" width="1000" height="98" rx="4" fill="${hl.color}" stroke="${hl.stroke}" stroke-width="1.8"/>`;
    }
    cellsSvg += `<path d="${calPulsePath(10, ry, mm)}" fill="none" stroke="#111827" stroke-width="1.7" stroke-linejoin="miter"/>`;
    const rhySpec = Object.assign({}, LEAD_BASE_SPECS.II, cs.overrides.II || {});
    const rhyPath = buildStripPath({ x0: startX + 4, y0: ry, durSec: 9.92, secPx, mvPx, beats: rhythmBeats, stepPx: 1.6, defaultSpec: rhySpec });
    cellsSvg += `<path d="${rhyPath}" fill="none" stroke="#0F172A" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
    cellsSvg += `<rect x="${startX + 6}" y="${ry - 48}" width="176" height="17" rx="4" fill="rgba(255,255,255,0.9)"/>`;
    cellsSvg += `<text x="${startX + 11}" y="${ry - 36}" font-size="11" font-weight="900" font-family="Nunito,system-ui,sans-serif" fill="${isRhyHl ? hl.stroke : '#0F172A'}">II · RHYTHM STRIP (10 DETIK)</text>`;

    // Second markers along very bottom (0s..10s)
    let ticks = '';
    for (let s = 0; s <= 10; s++) {
      const tx = startX + s * secPx;
      ticks += `<line x1="${tx}" y1="518" x2="${tx}" y2="526" stroke="#BE123C" stroke-width="1.3"/>`;
      ticks += `<text x="${tx}" y="538" text-anchor="middle" font-size="9.5" font-weight="800" fill="#9F1239">${s}s</text>`;
    }

    return `<svg class="coass-ecg-sheet-svg" viewBox="0 0 1068 548" role="img" aria-label="Lembar Cetak EKG 12 Sadapan Standar Rumah Sakit">
      ${ecgPaperDefs('ecgSheet12', mm)}
      <!-- Authentic Hospital Printout Header -->
      <rect x="0" y="0" width="1068" height="44" fill="rgba(255,255,255,0.92)"/>
      <line x1="0" y1="44" x2="1068" y2="44" stroke="#E88F9D" stroke-width="1.4"/>
      <text x="14" y="19" font-size="11.5" font-weight="900" font-family="Nunito,system-ui,sans-serif" fill="#0F172A">CLINED 12-LEAD ECG · ${esc(cs.label)}</text>
      <text x="14" y="35" font-size="10.2" font-weight="700" font-family="ui-monospace,Consolas,monospace" fill="#334155">${esc(cs.meta)}</text>
      <text x="1054" y="19" text-anchor="end" font-size="10.5" font-weight="900" font-family="ui-monospace,Consolas,monospace" fill="#BE123C">25 mm/s · 10 mm/mV · 0.05–150 Hz</text>
      <text x="1054" y="35" text-anchor="end" font-size="9.5" font-weight="800" font-family="Nunito,system-ui,sans-serif" fill="#64748B">Format Standar 3×4 + Rhythm Strip Lead II</text>
      <!-- Column headers -->
      <g font-size="9.5" font-weight="900" font-family="Nunito,system-ui,sans-serif" fill="#9F1239">
        <text x="${startX + 125}" y="60" text-anchor="middle">KOLOM 1 · BIPOLAR (I, II, III)</text>
        <text x="${startX + 375}" y="60" text-anchor="middle">KOLOM 2 · AUGMENTED (aVR, aVL, aVF)</text>
        <text x="${startX + 625}" y="60" text-anchor="middle">KOLOM 3 · PREKORDIAL (V1–V3)</text>
        <text x="${startX + 875}" y="60" text-anchor="middle">KOLOM 4 · PREKORDIAL (V4–V6)</text>
      </g>
      ${cellsSvg}
      ${ticks}
    </svg>`;
  }

  /* ════════════════════════════════════════════════════════════════════════
     3. SINUS VS NON-SINUS (ASINUS) PHYSIOLOGICAL STRIPS & FLOWCHART
     ════════════════════════════════════════════════════════════════════════ */
  const SINUS_RHYTHMS = [
    // 6 SINUS RHYTHMS
    {
      id: 'nsr', group: 'sinus', badge: 'SINUS · NORMAL', tone: 'green',
      name: 'Normal Sinus Rhythm (NSR)', hr: '60–100 bpm', reg: 'Reguler', p: 'Positif di II, 1 P : 1 QRS, PR 0,12–0,20 s', qrs: 'Sempit (<0,12 s)',
      ciri: 'Standar emas irama normal dari SA Node. Setiap gelombang P identik, diikuti 1 QRS sempit dengan interval R–R teratur.',
      klinis: 'Fisiologis normal — gunakan sebagai acuan pembanding setiap membaca EKG.',
      gen: () => ({ beats: [0.45, 1.25, 2.05, 2.85, 3.65, 4.45], defaultSpec: LEAD_BASE_SPECS.II })
    },
    {
      id: 'sbrady', group: 'sinus', badge: 'SINUS', tone: 'amber',
      name: 'Sinus Bradikardia', hr: '<60 bpm (cth. 46 bpm)', reg: 'Reguler', p: 'Positif di II, 1 P : 1 QRS, PR normal', qrs: 'Sempit (<0,12 s)',
      ciri: 'Semua kriteria sinus terpenuhi (P normal + PR normal + reguler), tetapi jarak R–R melebar (>5 kotak besar → HR <60 bpm).',
      klinis: 'Fisiologis pada atlet/saat tidur. Bila simtomatik (hipotensi, sinkop, syok) → Atropin 1 mg IV tiap 3–5 mnt (maks 3 mg).',
      gen: () => ({ beats: [0.55, 1.85, 3.15, 4.45], defaultSpec: LEAD_BASE_SPECS.II })
    },
    {
      id: 'stachy', group: 'sinus', badge: 'SINUS', tone: 'amber',
      name: 'Sinus Takikardia', hr: '>100 bpm (100–160 bpm)', reg: 'Reguler', p: 'Positif di II, 1 P : 1 QRS, PR normal', qrs: 'Sempit (<0,12 s)',
      ciri: 'Irama sinus reguler dengan jarak R–R sempit (<3 kotak besar → HR >100 bpm). Gelombang P masih tampak jelas sebelum setiap QRS.',
      klinis: 'TERAPI PENYEBABNYA (demam, nyeri, cemas, dehidrasi/syok, anemia, sepsis, hipertiroid, hipoksia) — BUKAN kardioversi!',
      gen: () => ({ beats: [0.35, 0.85, 1.35, 1.85, 2.35, 2.85, 3.35, 3.85, 4.35, 4.85], defaultSpec: Object.assign({}, LEAD_BASE_SPECS.II, { pr: 0.14 }) })
    },
    {
      id: 'sarr', group: 'sinus', badge: 'SINUS · FISIOLOGIS', tone: 'blue',
      name: 'Sinus Aritmia (Respiratorik)', hr: '60–100 bpm (bervariasi)', reg: 'Ireguler Siklik', p: 'Positif identik di II, 1 P : 1 QRS, PR konstan', qrs: 'Sempit (<0,12 s)',
      ciri: 'Jarak R–R memendek saat INSPIRASI dan memanjang saat EKSPIRASI (selisih R–R >0,12 s), TAPI bentuk P identik & PR konstan!',
      klinis: 'Sangat sering & NORMAL pada anak dan dewasa muda sehat. Jangan salah diagnosis sebagai AFib — cek gelombang P-nya!',
      gen: () => ({ beats: [0.42, 1.04, 1.62, 2.48, 3.48, 4.18, 4.78], defaultSpec: LEAD_BASE_SPECS.II })
    },
    {
      id: 'spause', group: 'sinus', badge: 'SINUS · WASPADA', tone: 'red',
      name: 'Sinus Pause / Sinus Arrest', hr: 'Normal lalu jeda mendadak', reg: 'Terganggu Jeda Datar', p: 'Normal sebelum & sesudah jeda (hilang saat jeda)', qrs: 'Sempit (<0,12 s)',
      ciri: 'SA Node mendadak gagal menembak → muncul garis datar (pause). Pada Sinus Arrest, panjang jeda BUKAN kelipatan tepat jarak P–P (pada SA Exit Block = kelipatan tepat P–P).',
      klinis: 'Jeda >3 detik atau memicu sinkop/pusing = Sick Sinus Syndrome / efek obat (beta-bloker, digoksin) → evaluasi Pacemaker.',
      gen: () => ({ beats: [0.42, 1.22, 2.02, 3.88, 4.68], defaultSpec: LEAD_BASE_SPECS.II })
    },
    {
      id: 'spac', group: 'sinus', badge: 'SINUS + EKTOPIK', tone: 'amber',
      name: 'Sinus Rhythm dengan PAC (Ekstrasistol Atrium)', hr: '60–100 bpm', reg: 'Reguler disela 1 denyut dini', p: 'P prematur berbeda bentuk (P\') sebelum QRS dini', qrs: 'Sempit (<0,12 s)',
      ciri: 'Irama dasar sinus normal, tiba-tiba muncul 1 denyut lebih cepat dengan bentuk gelombang P berbeda (P\') diikuti QRS sempit & jeda non-kompensasi.',
      klinis: 'Sering akibat kafein, kurang tidur, stres, atau elektrolit. Umumnya jinak; bila sangat sering bisa memicu AFib/SVT.',
      gen: () => ({
        beats: [
          { t: 0.42 }, { t: 1.24 },
          { t: 1.78, spec: { pType: 'peaked', pr: 0.14 } }, // PAC early!
          { t: 2.74 }, { t: 3.56 }, { t: 4.38 }
        ],
        defaultSpec: LEAD_BASE_SPECS.II
      })
    },
    // 6 NON-SINUS (ASINUS) RHYTHMS
    {
      id: 'mat', group: 'nonsinus', badge: 'ASINUS · ATRIAL', tone: 'amber',
      name: 'Multifocal Atrial Tachycardia (MAT) / WAP', hr: '>100 bpm (WAP <100)', reg: 'Ireguler', p: '≥3 BENTUK gelombang P berbeda + PR berubah-ubah', qrs: 'Sempit (<0,12 s)',
      ciri: 'Fokus pemicu berpindah-pindah di atrium → terlihat minimal 3 morfologi gelombang P berbeda (lancip, datar, bifasik/terbalik) dengan jarak R–R ireguler!',
      klinis: 'Sangat khas pada eksaserbasi PPOK / hipoksia / gagal napas. Atasi hipoksia & koreksi Mg/K (jangan kardioversi!).',
      gen: () => ({
        beats: [
          { t: 0.36, spec: { pType: 'normal', pr: 0.15 } },
          { t: 0.88, spec: { pType: 'peaked', pr: 0.13 } },
          { t: 1.48, spec: { pType: 'inverted', pr: 0.18 } },
          { t: 1.98, spec: { pType: 'notched', pr: 0.16 } },
          { t: 2.54, spec: { pType: 'normal', pr: 0.14 } },
          { t: 3.04, spec: { pType: 'biphasic', pr: 0.17 } },
          { t: 3.64, spec: { pType: 'peaked', pr: 0.13 } },
          { t: 4.18, spec: { pType: 'inverted', pr: 0.16 } },
          { t: 4.72, spec: { pType: 'notched', pr: 0.15 } }
        ],
        defaultSpec: LEAD_BASE_SPECS.II
      })
    },
    {
      id: 'afib_syn', group: 'nonsinus', badge: 'ASINUS · ATRIAL', tone: 'amber',
      name: 'Atrial Fibrilasi (AFib)', hr: 'Bervariasi (sering cepat)', reg: 'Irregularly Irregular', p: 'TIDAK ADA gelombang P (diganti getaran f-wave)', qrs: 'Sempit (<0,12 s)',
      ciri: 'Irama non-sinus paling sering di klinik! Garis dasar bergetar kacau tanpa P yang jelas + jarak antar R benar-benar acak.',
      klinis: 'Tak stabil → Kardioversi 120–200 J. Stabil → Rate control + evaluasi antikoagulan (CHA2DS2-VA ESC 2024).',
      gen: () => ({
        beats: [0.40, 0.92, 1.72, 2.18, 2.84, 3.68, 4.14, 4.74],
        defaultSpec: Object.assign({}, LEAD_BASE_SPECS.II, { pType: 'none' }),
        baselineFn: t => 0.055 * Math.sin(t * 44) + 0.04 * Math.sin(t * 67 + 1.1) + 0.03 * Math.cos(t * 31)
      })
    },
    {
      id: 'aflutter_syn', group: 'nonsinus', badge: 'ASINUS · ATRIAL', tone: 'amber',
      name: 'Atrial Flutter (Blok 3:1 / 2:1)', hr: 'Atrium ~300 · Ventrikel ~75–150', reg: 'Reguler (atau pola tetap)', p: 'Gigi gergaji (Sawtooth F-wave ~300/mnt)', qrs: 'Sempit (<0,12 s)',
      ciri: 'Tidak ada garis dasar datar; seluruh baseline diisi gelombang gigi gergaji teratur (sawtooth) terutama jelas di II, III, aVF.',
      klinis: 'Curigai Atrial Flutter 2:1 setiap kali menemukan takikardia QRS sempit reguler dengan HR tepat ~150 bpm!',
      gen: () => ({
        beats: [0.50, 1.30, 2.10, 2.90, 3.70, 4.50],
        defaultSpec: Object.assign({}, LEAD_BASE_SPECS.II, { pType: 'none', tAmp: 0.14 }),
        baselineFn: t => {
          const ph = (t % 0.20) / 0.20;
          return -0.22 * (1 - ph) + 0.12 * Math.sin(ph * Math.PI);
        }
      })
    },
    {
      id: 'junctional', group: 'nonsinus', badge: 'ASINUS · AV JUNCTION', tone: 'blue',
      name: 'Junctional Escape Rhythm', hr: '40–60 bpm (cth. 50 bpm)', reg: 'Reguler', p: 'HILANG, terbalik sebelum QRS (PR <0,12 s), atau muncul SETELAH QRS', qrs: 'Sempit (<0,12 s)',
      ciri: 'Saat SA Node gagal, AV Junction mengambil alih sebagai pacemaker cadangan (40–60 bpm). QRS tetap sempit, tapi P hilang atau terbalik retrograd!',
      klinis: 'Cek keracunan Digoksin, efek Beta-bloker/CCB, iskemia SA node, atau hiperkalemia. Terapi bila bradikardia simtomatik.',
      gen: () => ({
        beats: [0.55, 1.75, 2.95, 4.15],
        defaultSpec: Object.assign({}, LEAD_BASE_SPECS.II, { pType: 'inverted', pr: 0.095, pAmp: 0.14 })
      })
    },
    {
      id: 'ivr', group: 'nonsinus', badge: 'ASINUS · VENTRIKEL', tone: 'red',
      name: 'Idioventricular Rhythm (IVR) / Escape Ventrikel', hr: '20–40 bpm (cth. 34 bpm)', reg: 'Reguler Pelan', p: 'TIDAK ADA gelombang P', qrs: 'LEBAR (≥0,12 s) & T diskordan',
      ciri: 'Pacemaker cadangan terakhir dari otot ventrikel sendiri (20–40 bpm): QRS lebar mencolok tanpa P, T berlawanan arah dengan QRS.',
      klinis: 'JANGAN beri Lidokain/Amiodaron (itu bisa mematikan pacemaker cadangan terakhir → Asistol!). Siapkan TCP / Pacemaker!',
      gen: () => ({
        beats: [0.70, 2.45, 4.20],
        defaultSpec: { pType: 'none', qAmp: -0.05, rAmp: 1.05, sAmp: -0.45, qrsW: 2.05, tAmp: -0.42 }
      })
    },
    {
      id: 'asystole', group: 'nonsinus', badge: 'CODE BLUE · NON-SHOCKABLE', tone: 'red',
      name: 'Asistol (Garis Datar / Henti Jantung)', hr: '0 bpm', reg: 'Tidak ada aktivitas listrik', p: 'Tidak ada', qrs: 'Tidak ada',
      ciri: 'Garis isoelektrik datar tanpa kompleks QRS. Pastikan BUKAN kabel lepas atau VF halus (cek di ≥2 sadapan & naikkan gain!).',
      klinis: 'IRAMA NON-SHOCKABLE! JANGAN defibrilasi! RJP berkualitas tinggi segera + Epinefrin 1 mg IV tiap 3–5 mnt + cari 5H & 5T!',
      gen: () => ({
        beats: [],
        baselineFn: t => 0.015 * Math.sin(t * 2.1) + 0.008 * Math.cos(t * 5.3)
      })
    }
  ];

  function renderRhythmStripSvg(rhythm, uid = 'rhy') {
    const mm = 4; // 4 px = 1 mm, 20 px = 1 large box (0.20s), 100 px = 1s
    const g = rhythm.gen();
    const d = buildStripPath({
      x0: 44, y0: 76, durSec: 5.1, secPx: 100, mvPx: 42,
      beats: g.beats, stepPx: 1.3, baselineFn: g.baselineFn || null, defaultSpec: g.defaultSpec || LEAD_BASE_SPECS.II
    });
    return `<svg class="coass-ecg-svg" viewBox="0 0 564 134" role="img" aria-label="Strip EKG ${esc(rhythm.name)}">
      ${ecgPaperDefs(uid, mm)}
      <path d="${calPulsePath(8, 76, mm)}" fill="none" stroke="#111827" stroke-width="1.8" stroke-linejoin="miter"/>
      <path d="${d}" fill="none" stroke="#0F172A" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="48" y="8" width="235" height="20" rx="5" fill="rgba(255,255,255,0.9)"/>
      <text x="55" y="21.5" font-size="10.5" font-weight="900" font-family="Nunito,system-ui,sans-serif" fill="#0F172A">Lead II · ${esc(rhythm.name)}</text>
      <rect x="444" y="8" width="112" height="20" rx="5" fill="rgba(255,255,255,0.9)"/>
      <text x="500" y="21.5" text-anchor="middle" font-size="9.5" font-weight="800" font-family="ui-monospace,Consolas,monospace" fill="#BE123C">25 mm/s · 10 mm/mV</text>
    </svg>`;
  }

  function renderSinusFlowchartSvg() {
    return `<svg class="coass-ecg-svg" viewBox="0 0 680 280" role="img" aria-label="Bagan Alur Keputusan Irama Sinus vs Non-Sinus (Asinus)">
      <defs>
        <marker id="ecgArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#475569"/>
        </marker>
      </defs>
      <rect width="680" height="280" rx="14" fill="#F8FAFC"/>
      <!-- Step 1: Root question -->
      <rect x="175" y="14" width="330" height="44" rx="12" fill="#0F172A"/>
      <text x="340" y="33" text-anchor="middle" font-size="11.5" font-weight="900" fill="#FFFFFF">CEK RHYTHM STRIP LEAD II (4 SYARAT SINUS)</text>
      <text x="340" y="49" text-anchor="middle" font-size="9.5" font-weight="700" fill="#CBD5E1">P ada &amp; identik? · Positif II / Negatif aVR? · 1 P : 1 QRS? · PR konstan?</text>

      <!-- Branches -->
      <path d="M 255 58 L 255 76 L 165 76 L 165 96" fill="none" stroke="#16A34A" stroke-width="2.2" marker-end="url(#ecgArr)"/>
      <path d="M 425 58 L 425 76 L 515 76 L 515 96" fill="none" stroke="#E11D48" stroke-width="2.2" marker-end="url(#ecgArr)"/>
      <rect x="175" y="65" width="70" height="18" rx="9" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.2"/>
      <text x="210" y="77.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#15803D">YA = SINUS</text>
      <rect x="428" y="65" width="96" height="18" rx="9" fill="#FFE4E6" stroke="#E11D48" stroke-width="1.2"/>
      <text x="476" y="77.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#BE123C">TIDAK = ASINUS</text>

      <!-- Left Column: SINUS -->
      <rect x="18" y="98" width="294" height="168" rx="13" fill="#F0FDF4" stroke="#22C55E" stroke-width="2"/>
      <text x="32" y="118" font-size="11.5" font-weight="900" fill="#15803D">IRAMA SINUS (Pacemaker = SA Node)</text>
      <g font-size="10.2" font-weight="700" fill="#1E293B">
        <rect x="30" y="128" width="270" height="24" rx="7" fill="#FFFFFF" stroke="#BBF7D0"/>
        <text x="40" y="143.5"><tspan font-weight="900" fill="#15803D">60–100 bpm reguler</tspan> → Normal Sinus (NSR)</text>
        <rect x="30" y="156" width="270" height="24" rx="7" fill="#FFFFFF" stroke="#BBF7D0"/>
        <text x="40" y="171.5"><tspan font-weight="900" fill="#D97706">&lt;60 bpm</tspan> → Sinus Bradi · <tspan font-weight="900" fill="#D97706">&gt;100</tspan> → Sinus Taki</text>
        <rect x="30" y="184" width="270" height="24" rx="7" fill="#FFFFFF" stroke="#BBF7D0"/>
        <text x="40" y="199.5"><tspan font-weight="900" fill="#0284C7">R–R variasi napas</tspan> → Sinus Aritmia (normal!)</text>
        <rect x="30" y="212" width="270" height="24" rx="7" fill="#FFFFFF" stroke="#BBF7D0"/>
        <text x="40" y="227.5"><tspan font-weight="900" fill="#DC2626">Jeda datar tiba-tiba</tspan> → Sinus Pause / Arrest</text>
        <text x="32" y="254" font-size="8.9" font-weight="800" fill="#166534">Catatan: Irama sinus tetap bisa disela PAC/PVC atau AV Blok.</text>
      </g>

      <!-- Right Column: NON-SINUS (ASINUS) -->
      <rect x="330" y="98" width="332" height="168" rx="13" fill="#FFF1F2" stroke="#F43F5E" stroke-width="2"/>
      <text x="344" y="118" font-size="11.5" font-weight="900" fill="#BE123C">IRAMA NON-SINUS / ASINUS (Bukan SA Node)</text>
      <g font-size="10.2" font-weight="700" fill="#1E293B">
        <rect x="342" y="128" width="308" height="38" rx="7" fill="#FFFFFF" stroke="#FECDD3"/>
        <text x="352" y="143"><tspan font-weight="900" fill="#D97706">1. ATRIAL (QRS Sempit):</tspan> AFib (tanpa P, ireguler),</text>
        <text x="352" y="157">AFlutter (gigi gergaji), SVT (150–250), WAP/MAT (≥3 P).</text>
        <rect x="342" y="172" width="308" height="38" rx="7" fill="#FFFFFF" stroke="#FECDD3"/>
        <text x="352" y="187"><tspan font-weight="900" fill="#0284C7">2. JUNCTIONAL (AV Node · QRS Sempit):</tspan></text>
        <text x="352" y="201">40–60 bpm, P hilang / terbalik (PR &lt;0,12 s) / pasca-QRS.</text>
        <rect x="342" y="216" width="308" height="38" rx="7" fill="#FFFFFF" stroke="#FECDD3"/>
        <text x="352" y="231"><tspan font-weight="900" fill="#DC2626">3. VENTRIKEL (QRS Lebar ≥0,12 s, Tanpa P):</tspan></text>
        <text x="352" y="245">IVR (20–40), AIVR (40–100), VT (&gt;100), VF, Asistol.</text>
      </g>
    </svg>`;
  }

  /* ════════════════════════════════════════════════════════════════════════
     4. EDITORIAL LESSON VISUALS (ANATOMY IMAGES + PHYSIOLOGICAL SVG CHARTS)
     ════════════════════════════════════════════════════════════════════════ */
  function renderLessonVisual(kind) {
    if (kind === 'conduction') {
      return `<div class="coass-ecg-anat-grid">
        <figure class="coass-ecg-anat-fig">
          <img class="coass-ecg-anat-img" src="assets/ecg/ecg_anat_conduction.jpg?v=2" alt="Ilustrasi Anatomi Sistem Konduksi Listrik Jantung">
          <figcaption>Sistem Konduksi Listrik Jantung (SA Node → AV Node → Berkas His → Cabang Berkas → Serabut Purkinje)</figcaption>
        </figure>
        <div class="coass-ecg-anat-steps">
          <div class="coass-ecg-step-card is-amber">
            <span class="coass-ecg-step-dot">1</span>
            <div><b>SA Node (60–100x/mnt)</b><small>Pacemaker utama di atrium kanan atas → depolarisasi atrium → <b>Gelombang P</b>.</small></div>
          </div>
          <div class="coass-ecg-step-card is-sky">
            <span class="coass-ecg-step-dot">2</span>
            <div><b>AV Node (Jeda 0,12–0,20 dtk)</b><small>Menahan impuls sejenak agar darah mengisi ventrikel → <b>Interval PR</b>. Cadangan: 40–60x/mnt.</small></div>
          </div>
          <div class="coass-ecg-step-card is-green">
            <span class="coass-ecg-step-dot">3</span>
            <div><b>Berkas His &amp; Serabut Purkinje</b><small>Menghantar kilat ke kedua ventrikel → kontraksi serentak → <b>Kompleks QRS sempit (&lt;0,12 dtk)</b>.</small></div>
          </div>
          <div class="coass-ecg-step-card is-violet">
            <span class="coass-ecg-step-dot">4</span>
            <div><b>Repolarisasi Ventrikel</b><small>Pemulihan muatan listrik miokardium ventrikel → <b>Gelombang T</b> (asimetris halus).</small></div>
          </div>
        </div>
      </div>`;
    }

    if (kind === 'electrophys') {
      return renderActionPotentialSvg();
    }

    if (kind === 'paper') {
      const mm = 7; // crisp magnified millimeter grid! 1 small box = 7px, 1 large box = 35px
      const big = mm * 5;
      const beatPath = buildStripPath({
        x0: 120, y0: 148, durSec: 1.55, secPx: 175, mvPx: 70,
        beats: [0.65], stepPx: 1.2, defaultSpec: LEAD_BASE_SPECS.II
      });
      return `<svg class="coass-ecg-svg" viewBox="0 0 620 218" role="img" aria-label="Kalibrasi Kertas EKG Millimeter dan Kotak Besar">
        ${ecgPaperDefs('ecgPaperPro', mm)}
        <!-- Calibration pulse (exact 10 mm = 70 px tall, 5 mm = 35 px wide) -->
        <path d="M 18 148 L 35 148 L 35 78 L 70 78 L 70 148 L 94 148" fill="none" stroke="#0F172A" stroke-width="2.6" stroke-linejoin="miter"/>
        <!-- Cal height bracket -->
        <line x1="25" y1="78" x2="25" y2="148" stroke="#BE123C" stroke-width="1.6"/>
        <line x1="20" y1="78" x2="30" y2="78" stroke="#BE123C" stroke-width="1.6"/>
        <line x1="20" y1="148" x2="30" y2="148" stroke="#BE123C" stroke-width="1.6"/>
        <rect x="8" y="34" width="96" height="36" rx="8" fill="rgba(255,255,255,0.94)" stroke="#F43F5E" stroke-width="1.5"/>
        <text x="56" y="49" text-anchor="middle" font-size="10" font-weight="900" fill="#BE123C">KALIBRASI</text>
        <text x="56" y="63" text-anchor="middle" font-size="10" font-weight="800" fill="#0F172A">10 mm = 1,0 mV</text>

        <!-- Real physiological complex on magnified grid -->
        <path d="${beatPath}" fill="none" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Highlight exact 1 Large Box (35x35) -->
        <rect x="${big * 10}" y="${big * 1}" width="${big}" height="${big}" fill="rgba(2,132,199,0.20)" stroke="#0284C7" stroke-width="2.2"/>
        <line x1="${big * 11}" y1="${big * 1.5}" x2="412" y2="${big * 1.5}" stroke="#0284C7" stroke-width="1.6"/>
        <rect x="412" y="16" width="194" height="72" rx="10" fill="rgba(255,255,255,0.95)" stroke="#0284C7" stroke-width="1.8"/>
        <text x="424" y="36" font-size="11" font-weight="900" fill="#0369A1">1 KOTAK BESAR (5×5 mm)</text>
        <text x="424" y="53" font-size="10.2" font-weight="800" fill="#1E293B">• Waktu (mendatar): 0,20 detik</text>
        <text x="424" y="68" font-size="10.2" font-weight="800" fill="#1E293B">• Voltase (tegak): 0,5 mV</text>
        <text x="424" y="82" font-size="9.3" font-weight="800" fill="#0284C7">5 Kotak Besar = tepat 1,00 detik!</text>

        <!-- Highlight exact 1 Small Box (7x7) -->
        <rect x="${big * 10 + mm * 2}" y="${big * 3 + mm * 2}" width="${mm}" height="${mm}" fill="rgba(22,163,74,0.48)" stroke="#15803D" stroke-width="1.8"/>
        <line x1="${big * 10 + mm * 3}" y1="${big * 3 + mm * 2.5}" x2="412" y2="124" stroke="#15803D" stroke-width="1.6"/>
        <rect x="412" y="100" width="194" height="72" rx="10" fill="rgba(255,255,255,0.95)" stroke="#16A34A" stroke-width="1.8"/>
        <text x="424" y="120" font-size="11" font-weight="900" fill="#15803D">1 KOTAK KECIL (1×1 mm)</text>
        <text x="424" y="137" font-size="10.2" font-weight="800" fill="#1E293B">• Waktu (mendatar): 0,04 detik</text>
        <text x="424" y="152" font-size="10.2" font-weight="800" fill="#1E293B">• Voltase (tegak): 0,1 mV</text>
        <text x="424" y="166" font-size="9.3" font-weight="800" fill="#15803D">Kecepatan standar: 25 mm/detik</text>

        <!-- Bottom time ruler -->
        <rect x="14" y="184" width="592" height="24" rx="8" fill="rgba(15,23,42,0.88)"/>
        <text x="310" y="199.5" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">Ingat: 1 KK = 0,04 dtk · 1 KB = 0,20 dtk · 5 KB = 1 dtk · 30 KB = 6 dtk · 50 KB = 10 dtk (1 lembar EKG penuh)</text>
      </svg>`;
    }

    if (kind === 'waves') {
      const mm = 6; // 1 small box = 6px, 1 large box = 30px, 1 sec = 150px -> 0.16s PR = 24px (scaled nicely!)
      const secPx = 280; // zoomed in physiological P-QRS-T complex for maximum clarity
      const rX = 212;
      const beatPath = buildStripPath({
        x0: 24, y0: 142, durSec: 1.9, secPx, mvPx: 82,
        beats: [(rX - 24) / secPx], stepPx: 1.1,
        defaultSpec: Object.assign({}, LEAD_BASE_SPECS.II, { uAmp: 0.085 })
      });
      const pStart = rX - 0.16 * secPx;
      const pPeak = rX - 0.115 * secPx;
      const qStart = rX - 0.036 * secPx;
      const sEnd = rX + 0.044 * secPx;
      const tStart = rX + 0.135 * secPx;
      const tPeak = rX + 0.225 * secPx;
      const tEnd = rX + 0.315 * secPx;
      const uPeak = rX + 0.36 * secPx;

      return `<svg class="coass-ecg-svg" viewBox="0 0 620 242" role="img" aria-label="Anatomi Gelombang P QRS T Fisiologis dan Interval Normal">
        ${ecgPaperDefs('ecgWavePro', mm)}
        <!-- Subtle isoelectric line -->
        <line x1="18" y1="142" x2="602" y2="142" stroke="#64748B" stroke-width="1" stroke-dasharray="4 4" opacity="0.7"/>
        <!-- Physiological smooth P-QRS-T-U trace -->
        <path d="${beatPath}" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Callout badges -->
        <circle cx="${pPeak.toFixed(1)}" cy="108" r="11" fill="#F59E0B"/><text x="${pPeak.toFixed(1)}" y="112" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">P</text>
        <text x="${(rX - 11).toFixed(1)}" y="164" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0284C7">Q</text>
        <circle cx="${rX}" cy="24" r="11" fill="#16A34A"/><text x="${rX}" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">R</text>
        <text x="${(rX + 12).toFixed(1)}" y="172" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0284C7">S</text>
        <circle cx="${tPeak.toFixed(1)}" cy="95" r="11" fill="#9333EA"/><text x="${tPeak.toFixed(1)}" y="99" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">T</text>
        <text x="${uPeak.toFixed(1)}" y="124" text-anchor="middle" font-size="10.5" font-weight="900" fill="#64748B">(U)</text>

        <!-- J-point & ST Segment -->
        <circle cx="${sEnd.toFixed(1)}" cy="142" r="4" fill="#DC2626"/>
        <path d="M ${sEnd.toFixed(1)} 78 L ${sEnd.toFixed(1)} 86 L ${tStart.toFixed(1)} 86 L ${tStart.toFixed(1)} 78" fill="none" stroke="#DC2626" stroke-width="2"/>
        <rect x="${(sEnd + 6).toFixed(1)}" y="54" width="76" height="19" rx="6" fill="rgba(255,255,255,0.95)" stroke="#FCA5A5"/>
        <text x="${(sEnd + 44).toFixed(1)}" y="67" text-anchor="middle" font-size="9.8" font-weight="900" fill="#DC2626">Segmen ST</text>

        <!-- PR Interval bracket -->
        <path d="M ${pStart.toFixed(1)} 178 L ${pStart.toFixed(1)} 186 L ${qStart.toFixed(1)} 186 L ${qStart.toFixed(1)} 178" fill="none" stroke="#0284C7" stroke-width="2"/>
        <rect x="${(pStart - 62).toFixed(1)}" y="190" width="98" height="18" rx="6" fill="rgba(255,255,255,0.95)"/>
        <text x="${(pStart - 13).toFixed(1)}" y="202.5" text-anchor="middle" font-size="9.6" font-weight="900" fill="#0369A1">PR: 0,12–0,20 s</text>

        <!-- QRS bracket -->
        <path d="M ${qStart.toFixed(1)} 178 L ${qStart.toFixed(1)} 186 L ${sEnd.toFixed(1)} 186 L ${sEnd.toFixed(1)} 178" fill="none" stroke="#16A34A" stroke-width="2"/>
        <rect x="${(qStart + 4).toFixed(1)}" y="190" width="76" height="18" rx="6" fill="rgba(255,255,255,0.95)"/>
        <text x="${(qStart + 42).toFixed(1)}" y="202.5" text-anchor="middle" font-size="9.6" font-weight="900" fill="#15803D">QRS &lt;0,12 s</text>

        <!-- QT Interval bracket -->
        <path d="M ${qStart.toFixed(1)} 214 L ${qStart.toFixed(1)} 222 L ${tEnd.toFixed(1)} 222 L ${tEnd.toFixed(1)} 214" fill="none" stroke="#7E22CE" stroke-width="2"/>
        <rect x="${((qStart + tEnd) / 2 - 70).toFixed(1)}" y="224" width="140" height="16" rx="5" fill="rgba(255,255,255,0.94)"/>
        <text x="${((qStart + tEnd) / 2).toFixed(1)}" y="235.5" text-anchor="middle" font-size="9.8" font-weight="900" fill="#7E22CE">Interval QT (awal Q – akhir T)</text>

        <!-- Right-side QTc Cheat Card -->
        <rect x="424" y="24" width="180" height="96" rx="11" fill="rgba(255,255,255,0.95)" stroke="#CBD5E1" stroke-width="1.6"/>
        <text x="436" y="44" font-size="10.8" font-weight="900" fill="#0F172A">4 Angka Wajib Hafal:</text>
        <text x="436" y="61" font-size="10" font-weight="800" fill="#0369A1">• PR: 0,12–0,20 s (3–5 KK)</text>
        <text x="436" y="76" font-size="10" font-weight="800" fill="#15803D">• QRS: &lt;0,12 s (&lt;3 KK)</text>
        <text x="436" y="91" font-size="10" font-weight="800" fill="#7E22CE">• QTc: L &lt;450 · P &lt;460 ms</text>
        <text x="436" y="107" font-size="9.8" font-weight="900" fill="#DC2626">• Bahaya TdP: QTc ≥500 ms</text>
      </svg>`;
    }

    if (kind === 'sheet12') {
      return render12LeadInteractiveBox();
    }

    if (kind === 'leads') {
      return `<div class="coass-ecg-anat-grid">
        <figure class="coass-ecg-anat-fig">
          <img class="coass-ecg-anat-img" src="assets/ecg/ecg_anat_chest_leads.jpg?v=2" alt="Ilustrasi Posisi Elektroda Dada V1 sampai V6">
          <figcaption>Posisi 6 Elektroda Dada (V1–V6) + 4 Elektroda Ekstremitas (RA Merah, LA Kuning, LL Hijau, RL Hitam)</figcaption>
        </figure>
        <div class="coass-ecg-anat-steps">
          <div class="coass-ecg-lead-legend">
            <div><span class="coass-ecg-dot" style="background:#EF4444">V1</span> <b>ICS 4</b> tepi sternum <b>KANAN</b></div>
            <div><span class="coass-ecg-dot" style="background:#F59E0B">V2</span> <b>ICS 4</b> tepi sternum <b>KIRI</b></div>
            <div><span class="coass-ecg-dot" style="background:#22C55E">V3</span> Tepat di tengah antara <b>V2 &amp; V4</b></div>
            <div><span class="coass-ecg-dot" style="background:#92400E">V4</span> <b>ICS 5</b> garis midklavikula <b>KIRI</b></div>
            <div><span class="coass-ecg-dot" style="background:#1E293B">V5</span> Sejajar V4, garis aksila <b>ANTERIOR</b></div>
            <div><span class="coass-ecg-dot" style="background:#9333EA">V6</span> Sejajar V4, garis aksila <b>TENGAH</b></div>
          </div>
          <div class="coass-ecg-coronary-mini">
            <img src="assets/ecg/ecg_anat_coronary.jpg?v=2" alt="Arteri Koroner Jantung" width="74" height="74">
            <div>
              <b>Peta Teritori Koroner:</b><br>
              <small>• <b style="color:#D97706">RCA (Oranye)</b>: II, III, aVF (Inferior → cek V3R–V4R!)<br>
              • <b style="color:#0284C7">LAD (Biru)</b>: V1–V2 (Septal), V3–V4 (Anterior)<br>
              • <b style="color:#9333EA">LCx (Ungu)</b>: I, aVL (High Lat), V5–V6 (Low Lat)</small>
            </div>
          </div>
        </div>
      </div>`;
    }

    if (kind === 'sinus_flow') {
      return renderSinusFlowchartSvg();
    }

    if (kind === 'stemi_vs_peri') {
      const mm = 5;
      const stemiPath = buildStripPath({
        x0: 14, y0: 122, durSec: 1.55, secPx: 175, mvPx: 55,
        beats: [0.60], stepPx: 1.1,
        defaultSpec: { pAmp: 0.14, qAmp: -0.10, rAmp: 1.25, sAmp: -0.05, stElev: 0.56, stShape: 'convex', tAmp: 0.42 }
      });
      const periPath = buildStripPath({
        x0: 320, y0: 122, durSec: 1.55, secPx: 175, mvPx: 55,
        beats: [0.60], stepPx: 1.1,
        defaultSpec: { pAmp: 0.14, prDep: -0.15, qAmp: -0.04, rAmp: 1.22, sAmp: -0.12, stElev: 0.34, stShape: 'concave', tAmp: 0.42 }
      });
      return `<svg class="coass-ecg-svg" viewBox="0 0 612 186" role="img" aria-label="Perbandingan Gelombang Fisiologis STEMI vs Perikarditis">
        ${ecgPaperDefs('ecgStemiPro', mm)}
        <line x1="306" y1="8" x2="306" y2="178" stroke="#475569" stroke-width="1.6" stroke-dasharray="5 4"/>
        <!-- Isoelectric reference lines -->
        <line x1="14" y1="122" x2="294" y2="122" stroke="#94A3B8" stroke-width="1" stroke-dasharray="3 3"/>
        <line x1="318" y1="122" x2="598" y2="122" stroke="#94A3B8" stroke-width="1" stroke-dasharray="3 3"/>
        <!-- Left: STEMI -->
        <rect x="14" y="10" width="276" height="24" rx="7" fill="rgba(254,226,226,0.94)" stroke="#DC2626"/>
        <text x="152" y="25.5" text-anchor="middle" font-size="11.2" font-weight="900" fill="#B91C1C">STEMI · ST Elevasi KONVEKS (Tombstone)</text>
        <path d="${stemiPath}" fill="none" stroke="#B91C1C" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="14" y="144" width="276" height="32" rx="7" fill="rgba(255,255,255,0.92)"/>
        <text x="152" y="158" text-anchor="middle" font-size="9.8" font-weight="900" fill="#7F1D1D">Terlokalisir teritori koroner + ST depresi resiprokal</text>
        <text x="152" y="171" text-anchor="middle" font-size="9.2" font-weight="700" fill="#991B1B">J-point naik melengkung cembung → PCI ≤90 mnt!</text>

        <!-- Right: Pericarditis -->
        <rect x="320" y="10" width="278" height="24" rx="7" fill="rgba(224,242,254,0.94)" stroke="#0284C7"/>
        <text x="459" y="25.5" text-anchor="middle" font-size="11.2" font-weight="900" fill="#0369A1">Perikarditis · KONKAF (Senyum) + PR Depresi</text>
        <path d="${periPath}" fill="none" stroke="#0369A1" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="320" y="144" width="278" height="32" rx="7" fill="rgba(255,255,255,0.92)"/>
        <text x="459" y="158" text-anchor="middle" font-size="9.8" font-weight="900" fill="#075985">Difus hampir semua lead + PR Depresi (khas!)</text>
        <text x="459" y="171" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0369A1">Tanpa resiprokal (kecuali aVR &amp; V1) → NSAID + Kolkisin</text>
      </svg>`;
    }

    // Default: NSR physiological strip
    return renderRhythmStripSvg(SINUS_RHYTHMS[0], 'ecgNsrPro');
  }

  /* ════════════════════════════════════════════════════════════════════════
     4B. CARDIAC ELECTROPHYSIOLOGY SVG (GANONG 26th Ch.29 & HARRISON Ch.11/14)
     ════════════════════════════════════════════════════════════════════════ */
  function renderActionPotentialSvg() {
    return `<div class="coass-ecg-ep-wrap">
      <svg class="coass-ecg-svg" viewBox="0 0 680 316" role="img" aria-label="Potensial Aksi Sel Ventrikel (Fase 0-4) dan Sel Pacemaker SA Node serta Korelasi EKG">
        <rect width="680" height="316" rx="14" fill="#FFFFFF"/>

        <!-- LEFT PANEL: VENTRICULAR MYOCYTE (FAST RESPONSE) + ECG CORRELATION -->
        <rect x="12" y="12" width="332" height="292" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
        <text x="24" y="31" font-size="11" font-weight="900" fill="#0F172A">A. Sel Otot Ventrikel (Fast-Response · 200–400 ms)</text>
        <text x="24" y="45" font-size="9.2" font-weight="700" fill="#475569">Korelasi langsung dengan Gelombang EKG (Harrison Ch.11 &amp; 14)</text>

        <!-- Voltage axis left -->
        <line x1="48" y1="62" x2="48" y2="196" stroke="#94A3B8" stroke-width="1.4"/>
        <line x1="48" y1="90" x2="328" y2="90" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="3 3"/>
        <text x="44" y="72" text-anchor="end" font-size="8.5" font-weight="800" fill="#475569">+20</text>
        <text x="44" y="93" text-anchor="end" font-size="8.5" font-weight="800" fill="#475569">0 mV</text>
        <text x="44" y="182" text-anchor="end" font-size="8.5" font-weight="800" fill="#475569">-90</text>

        <!-- Ventricular Action Potential Curve (Phase 4 -> 0 -> 1 -> 2 -> 3 -> 4) -->
        <path d="M 52 178 L 106 178 L 116 68 L 125 84 C 155 82 192 86 218 98 C 242 114 256 154 274 178 L 326 178"
              fill="none" stroke="#0284C7" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Phase badges on ventricular AP -->
        <circle cx="96" cy="120" r="9.5" fill="#DC2626"/><text x="96" y="123.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFF">0</text>
        <circle cx="132" cy="68" r="9.5" fill="#D97706"/><text x="132" y="71.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFF">1</text>
        <circle cx="174" cy="74" r="9.5" fill="#16A34A"/><text x="174" y="77.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFF">2</text>
        <circle cx="256" cy="122" r="9.5" fill="#9333EA"/><text x="256" y="125.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFF">3</text>
        <circle cx="74" cy="166" r="9.5" fill="#475569"/><text x="74" y="169.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFF">4</text>

        <!-- Ionic current labels -->
        <text x="86" y="139" text-anchor="middle" font-size="8.2" font-weight="900" fill="#B91C1C">INa masuk</text>
        <text x="170" y="106" text-anchor="middle" font-size="8.2" font-weight="900" fill="#15803D">ICa-L masuk = IK keluar</text>
        <text x="296" y="122" text-anchor="middle" font-size="8.2" font-weight="900" fill="#7E22CE">IKr/IKs</text>
        <text x="296" y="133" text-anchor="middle" font-size="8.2" font-weight="900" fill="#7E22CE">K+ keluar</text>
        <text x="76" y="191" text-anchor="middle" font-size="8" font-weight="800" fill="#475569">IK1 (-90mV)</text>

        <!-- Vertical alignment guides to synchronized ECG below -->
        <line x1="112" y1="180" x2="112" y2="274" stroke="#DC2626" stroke-width="1" stroke-dasharray="3 3" opacity="0.7"/>
        <line x1="216" y1="104" x2="216" y2="274" stroke="#9333EA" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>
        <line x1="274" y1="180" x2="274" y2="274" stroke="#9333EA" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>

        <!-- Synchronized Surface ECG Strip at bottom of Left Panel -->
        <rect x="48" y="204" width="282" height="62" rx="8" fill="#FFF4F5" stroke="#F6C5CC" stroke-width="1.2"/>
        <path d="M 52 246 L 68 246 Q 76 236 84 246 L 104 246 L 109 252 L 114 212 L 120 258 L 125 246 L 214 246 Q 244 218 272 246 L 326 246"
              fill="none" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="76" y="232" text-anchor="middle" font-size="8.8" font-weight="900" fill="#D97706">P</text>
        <text x="114" y="263" text-anchor="middle" font-size="8.5" font-weight="900" fill="#DC2626">QRS=F0</text>
        <text x="170" y="238" text-anchor="middle" font-size="8.5" font-weight="900" fill="#15803D">ST = Fase 2</text>
        <text x="246" y="218" text-anchor="middle" font-size="8.5" font-weight="900" fill="#7E22CE">T = Fase 3</text>

        <!-- QT interval bar -->
        <path d="M 108 274 L 108 281 L 274 281 L 274 274" fill="none" stroke="#0F172A" stroke-width="1.8"/>
        <text x="191" y="295" text-anchor="middle" font-size="9.2" font-weight="900" fill="#0F172A">Interval QT = Durasi Potensial Aksi Ventrikel (Fase 0–3)</text>

        <!-- RIGHT PANEL: SA / AV NODE PACEMAKER (SLOW RESPONSE) + AUTONOMIC -->
        <rect x="356" y="12" width="312" height="292" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
        <text x="368" y="31" font-size="11" font-weight="900" fill="#0F172A">B. Sel Pacemaker SA/AV Node (Slow-Response)</text>
        <text x="368" y="45" font-size="9.2" font-weight="700" fill="#475569">Otomatisitas &amp; Kontrol Simpatis vs Vagal (Ganong Ch.29)</text>

        <!-- Voltage axis right -->
        <line x1="396" y1="62" x2="396" y2="200" stroke="#94A3B8" stroke-width="1.4"/>
        <!-- Threshold -40 mV dashed line -->
        <line x1="396" y1="138" x2="656" y2="138" stroke="#F59E0B" stroke-width="1.3" stroke-dasharray="4 3"/>
        <text x="392" y="82" text-anchor="end" font-size="8.5" font-weight="800" fill="#475569">+10</text>
        <text x="392" y="141" text-anchor="end" font-size="8.5" font-weight="900" fill="#D97706">-40</text>
        <text x="392" y="182" text-anchor="end" font-size="8.5" font-weight="800" fill="#475569">-60</text>
        <rect x="524" y="120" width="76" height="15" rx="4" fill="rgba(255,255,255,0.92)"/>
        <text x="562" y="130.5" text-anchor="middle" font-size="8.2" font-weight="900" fill="#D97706">Ambang (-40 mV)</text>

        <!-- Normal SA Node curve (2 cycles) -->
        <path d="M 400 176 Q 436 160 462 138 Q 478 82 490 80 Q 504 82 524 176 Q 560 160 586 138 Q 602 82 614 80 Q 628 82 648 176"
              fill="none" stroke="#0F172A" stroke-width="2.8" stroke-linecap="round"/>

        <!-- Sympathetic (faster slope) dashed red -->
        <path d="M 400 176 Q 422 154 436 138 Q 449 84 460 82 Q 472 84 488 176"
              fill="none" stroke="#DC2626" stroke-width="2" stroke-dasharray="5 3"/>

        <!-- Vagal / Parasympathetic (hyperpolarized & slower) dashed blue -->
        <path d="M 524 176 Q 536 196 562 192 Q 598 174 624 138"
              fill="none" stroke="#0284C7" stroke-width="2" stroke-dasharray="5 3"/>

        <!-- Phase badges on Pacemaker AP -->
        <circle cx="436" cy="166" r="9" fill="#F59E0B"/><text x="436" y="169.5" text-anchor="middle" font-size="9" font-weight="900" fill="#FFF">4</text>
        <circle cx="472" cy="108" r="9" fill="#16A34A"/><text x="472" y="111.5" text-anchor="middle" font-size="9" font-weight="900" fill="#FFF">0</text>
        <circle cx="514" cy="112" r="9" fill="#9333EA"/><text x="514" y="115.5" text-anchor="middle" font-size="9" font-weight="900" fill="#FFF">3</text>

        <!-- Compact Legend Boxes in Right Panel -->
        <rect x="368" y="208" width="288" height="42" rx="8" fill="#FFFBEB" stroke="#FCD34D"/>
        <text x="377" y="222" font-size="8.8" font-weight="900" fill="#92400E">Fase 4 (Prepotential): If/Ih (Na+ masuk) + ICa-T → ambang</text>
        <text x="377" y="236" font-size="8.8" font-weight="900" fill="#15803D">Fase 0 (Lambat): ICa-L (TANPA INa!) · Fase 3: IK keluar</text>

        <rect x="368" y="256" width="288" height="39" rx="8" fill="#FFFFFF" stroke="#CBD5E1"/>
        <text x="377" y="270" font-size="8.6" font-weight="900" fill="#DC2626">--- Simpatis (β1 · ↑cAMP): ↑If &amp; ICa-L → lereng curam (HR ↑)</text>
        <text x="377" y="285" font-size="8.6" font-weight="900" fill="#0284C7">--- Vagal (M2 · ↑IKACh, ↓cAMP): hiperpolarisasi (HR ↓)</text>
      </svg>

      <div class="coass-ecg-ep-refs">
        <b>Referensi Buku Ajar Resmi:</b> <i>Ganong’s Review of Medical Physiology, 26th Ed.</i> (Barrett et al., 2019), Bab 29 · <i>Harrison’s Cardiovascular Medicine</i> (Goldberger Bab 11; Tomaselli Bab 14).
      </div>
    </div>`;
  }

  /* ════════════════════════════════════════════════════════════════════════
     5. INTERACTIVE HR SIMULATOR & PRO HEXAXIAL 6-LIMB-LEAD AXIS COMPASS
     ════════════════════════════════════════════════════════════════════════ */
  function renderHrSimSvg(rrSmallBoxes) {
    const mm = 4; // 1 small box = 4 px, 1 large box = 20 px, 1 sec = 100 px
    const rrSec = Math.max(0.24, Math.min(1.68, rrSmallBoxes * 0.04));
    const beats = [];
    for (let t = 0.42; t < 5.1; t += rrSec) beats.push(t);
    const d = buildStripPath({
      x0: 40, y0: 84, durSec: 5.2, secPx: 100, mvPx: 42,
      beats, stepPx: 1.25, defaultSpec: LEAD_BASE_SPECS.II
    });
    const x1 = 40 + beats[0] * 100;
    const x2 = beats.length > 1 ? 40 + beats[1] * 100 : 999;
    return `<svg class="coass-ecg-svg" viewBox="0 0 564 134" role="img" aria-label="Simulasi Jarak R-R Fisiologis pada Kertas EKG">
      ${ecgPaperDefs('ecgHrSimPro', mm)}
      <path d="${calPulsePath(6, 84, mm)}" fill="none" stroke="#111827" stroke-width="1.8" stroke-linejoin="miter"/>
      <path d="${d}" fill="none" stroke="#0F172A" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"/>
      ${x2 <= 548 ? `
        <line x1="${x1.toFixed(1)}" y1="22" x2="${x2.toFixed(1)}" y2="22" stroke="#0284C7" stroke-width="2"/>
        <line x1="${x1.toFixed(1)}" y1="15" x2="${x1.toFixed(1)}" y2="29" stroke="#0284C7" stroke-width="2"/>
        <line x1="${x2.toFixed(1)}" y1="15" x2="${x2.toFixed(1)}" y2="29" stroke="#0284C7" stroke-width="2"/>
        <rect x="${Math.max(44, Math.min(420, (x1 + x2) / 2 - 66)).toFixed(1)}" y="5" width="132" height="18" rx="6" fill="#0284C7"/>
        <text x="${Math.max(110, Math.min(486, (x1 + x2) / 2)).toFixed(1)}" y="17.5" text-anchor="middle" font-size="9.8" font-weight="900" fill="#FFF">R–R = ${(rrSmallBoxes / 5).toFixed(1)} KB (${rrSmallBoxes} KK)</text>
      ` : ''}
    </svg>`;
  }

  function calcAxis(lead1, leadAvf, lead2) {
    if (lead1 === 'pos' && leadAvf === 'pos') {
      return {
        label: 'Aksis Normal (-30° s/d +90°)',
        deg: 45,
        tone: 'green',
        detail: 'Lead I (+) dan aVF (+) → kedua jempol ke atas! Aksis jantung normal fisiologis.'
      };
    }
    if (lead1 === 'pos' && leadAvf === 'neg') {
      if (lead2 === 'pos') {
        return {
          label: 'Aksis Normal / Batas Kiri (-30° s/d 0°)',
          deg: -15,
          tone: 'green',
          detail: 'Lead I (+) dan aVF (-), tetapi Lead II masih (+) → aksis antara -30° s/d 0°, MASIH NORMAL!'
        };
      }
      return {
        label: 'Left Axis Deviation / LAD (-30° s/d -90°)',
        deg: -55,
        tone: 'amber',
        detail: 'Lead I (+), aVF (-), dan Lead II (-) → deviasi aksis ke kiri! Pikirkan: LVH, LBBB, LAFB, atau Infark Inferior lama.'
      };
    }
    if (lead1 === 'neg' && leadAvf === 'pos') {
      return {
        label: 'Right Axis Deviation / RAD (+90° s/d +180°)',
        deg: 130,
        tone: 'amber',
        detail: 'Lead I (-) dan aVF (+) → panah saling bertemu! Pikirkan: RVH, PPOK/Kor Pulmonale, Emboli Paru (S1Q3T3), LPFB, atau salah pasang elektroda lengan.'
      };
    }
    return {
      label: 'Extreme Axis / Northwest (-90° s/d ±180°)',
      deg: -135,
      tone: 'red',
      detail: 'Lead I (-) dan aVF (-) → aksis ekstrem! Sangat sugestif Ventricular Tachycardia (VT), hiperkalemia berat, atau kesalahan pemasangan elektroda.'
    };
  }

  function renderAxisSvg(deg, tone) {
    const cx = 135, cy = 112, r = 72;
    const rad = d => (d * Math.PI) / 180;
    const pt = (d, dist) => [cx + Math.cos(rad(d)) * dist, cy + Math.sin(rad(d)) * dist];
    const [ex, ey] = pt(deg, r - 9);
    const col = tone === 'red' ? '#DC2626' : (tone === 'amber' ? '#D97706' : '#16A34A');
    const arc = (a1, a2, fill) => {
      const [x1, y1] = pt(a1, r);
      const [x2, y2] = pt(a2, r);
      const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
      return `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${fill}"/>`;
    };
    const hexLeads = [
      { deg: 0, lbl: 'I (0°)', col: '#0369A1' },
      { deg: 60, lbl: 'II (+60°)', col: '#0369A1' },
      { deg: 90, lbl: 'aVF (+90°)', col: '#0369A1' },
      { deg: 120, lbl: 'III (+120°)', col: '#64748B' },
      { deg: -30, lbl: 'aVL (-30°)', col: '#64748B' },
      { deg: -150, lbl: 'aVR (-150°)', col: '#BE123C' }
    ];

    return `<svg class="coass-ecg-axis-svg" viewBox="0 0 270 224" role="img" aria-label="Sistem Referensi Heksaksial 6 Sadapan Ekstremitas">
      <rect width="270" height="224" rx="14" fill="#FFFFFF"/>
      <!-- 4 Clinical Quadrants -->
      ${arc(-30, 90, 'rgba(22,163,74,0.16)')}
      ${arc(-90, -30, 'rgba(245,158,11,0.15)')}
      ${arc(90, 180, 'rgba(245,158,11,0.15)')}
      ${arc(180, 270, 'rgba(220,38,38,0.14)')}
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#CBD5E1" stroke-width="1.8"/>
      <!-- Hexaxial lines -->
      ${[0, 30, 60, 90, 120, 150].map(a => {
        const [x1, y1] = pt(a, r);
        const [x2, y2] = pt(a + 180, r);
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="3 3"/>`;
      }).join('')}
      <!-- Zone Labels -->
      <text x="${cx + 18}" y="${cy + 56}" text-anchor="middle" font-size="8.2" font-weight="900" fill="#15803D">NORMAL</text>
      <text x="${cx + 26}" y="${cy - 34}" text-anchor="middle" font-size="8" font-weight="900" fill="#B45309">LAD</text>
      <text x="${cx - 34}" y="${cy + 36}" text-anchor="middle" font-size="8" font-weight="900" fill="#B45309">RAD</text>
      <text x="${cx - 32}" y="${cy - 28}" text-anchor="middle" font-size="7.8" font-weight="900" fill="#B91C1C">EKSTREM</text>
      <!-- Outer 6-Limb Lead Labels -->
      ${hexLeads.map(hl => {
        const [lx, ly] = pt(hl.deg, r + 18);
        const anchor = Math.cos(rad(hl.deg)) > 0.25 ? 'start' : (Math.cos(rad(hl.deg)) < -0.25 ? 'end' : 'middle');
        return `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}" font-size="8.8" font-weight="900" fill="${hl.col}">${hl.lbl}</text>`;
      }).join('')}
      <text x="${cx}" y="${cy - r - 11}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#64748B">-90°</text>
      <text x="${cx - r - 8}" y="${cy + 3}" text-anchor="end" font-size="8.5" font-weight="800" fill="#64748B">±180°</text>
      <!-- Mean QRS Vector Arrow -->
      <line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="6" fill="${col}"/>
      <circle cx="${cx}" cy="${cy}" r="4.5" fill="#0F172A"/>
    </svg>`;
  }

  /* ════════════════════════════════════════════════════════════════════════
     6. DATA: 7 BASIC CHAPTERS, 22 PATTERNS ATLAS, 16 GUIDED DRILLS
     ════════════════════════════════════════════════════════════════════════ */
  const CHAPTERS = [
    {
      id: 'ch1', no: 1, title: 'Sistem Konduksi Listrik Jantung & Prinsip Dasar',
      visual: 'conduction',
      summary: 'EKG merekam perjalanan impuls listrik jantung dari atas (atrium) ke bawah (ventrikel) melalui jaringan konduksi khusus.',
      points: [
        'SA Node (pertemuan vena kava superior & atrium kanan) adalah pacemaker alami (60–100x/mnt). Impuls menyebar ke kedua atrium lewat traktus internodal & berkas Bachmann (~0,10 dtk) → Gelombang P.',
        'AV Node (septum interatrial posterior kanan) menjadi SATU-SATUNYA jembatan listrik atrium–ventrikel normal. Konduksinya sengaja lambat (~0,05 m/s → jeda ~0,10 dtk = Interval PR) agar darah atrium sempat mengisi ventrikel.',
        'Impuls melesat kilat lewat Berkas His → Cabang Berkas Kanan/Kiri → Serabut Purkinje (~4 m/s, 0,08–0,10 dtk) memicu depolarisasi ventrikel dari endokardium ke epikardium → Kompleks QRS sempit.',
        'Aturan Emas Vektor (Harrison Ch.11 & Ganong Ch.29): karena tubuh adalah volume conductor, depolarisasi MENUJU kutub (+) sadapan digambar ke ATAS; MENJAUHI digambar ke BAWAH.'
      ]
    },
    {
      id: 'ch2', no: 2, title: 'Fisiologi Kelistrikan Jantung: Potensial Aksi & Kanal Ion (Ganong & Harrison)',
      visual: 'electrophys',
      summary: 'Mengapa jantung bisa berdenyut spontan tanpa perintah otak, dan bagaimana fase potensial aksi sel membentuk gelombang P–QRS–T di EKG.',
      points: [
        'Potensial Aksi Otot Ventrikel (Fast-Response, istirahat -90 mV oleh IK1): Fase 0 (INa masuk cepat) = awal QRS; Fase 1 (Ito keluar singkat); Fase 2 Plateau (keseimbangan ICa-L masuk vs IK keluar) = Segmen ST & mencegah tetani; Fase 3 (IKr/IKs keluar dominan) = Gelombang T; durasi Fase 0–3 = Interval QT.',
        'Kenapa Gelombang T Searah QRS? (Harrison Ch.11 & 14): depolarisasi berjalan dari endokardium → epikardium, tetapi sel epikardium punya potensial aksi lebih singkat sehingga repolarisasi berbalik dari epikardium → endokardium (arah berlawanan + muatan berlawanan = defleksi sama-sama positif!).',
        'Otomatisitas SA/AV Node (Slow-Response, Ganong Ch.29): tidak punya fase istirahat datar! Di Fase 4 (prepotential), kanal "funny" (If/Ih, masuknya Na+) + kanal Ca2+ tipe-T (ICa-T) menaikkan voltase dari -60 mV ke ambang -40 mV, lalu Fase 0 dipicu murni ICa-L (TANPA INa → sebab AV Node melambat!).',
        'Kontrol Otonom & Mekanisme Aritmia (Harrison Ch.14): Simpatis (β1 → ↑cAMP) mempercepat If & ICa-L (HR naik); Vagal (ACh → M2 → buka IKACh & ↓cAMP) memperlambat Fase 4 (HR turun & dasar manuver vagal). Aritmia timbul dari 3 mekanisme: Otomatisitas abnormal, Triggered Activity (EAD pada QT panjang → Torsades; DAD pada overload Ca2+/Digitalis), & Reentry (circus movement tersering pada SVT/AFlutter/VT).'
      ]
    },
    {
      id: 'ch3', no: 3, title: 'Membaca Kertas EKG & Cek Kalibrasi (Wajib Langkah 1!)',
      visual: 'paper',
      summary: 'Sebelum membaca kelainan apa pun, pastikan mesin EKG tidak salah setel dan elektroda tidak tertukar.',
      points: [
        'Sumbu mendatar = WAKTU: 1 kotak kecil (1 mm) = 0,04 detik; 1 kotak besar (5 mm) = 0,20 detik; 5 kotak besar = 1 detik.',
        'Sumbu tegak = VOLTASE: 1 kotak kecil = 0,1 mV; 10 kotak kecil (2 kotak besar) = 1,0 mV.',
        'Standar baku: kecepatan 25 mm/detik dan kotak kalibrasi di tepi kiri setinggi 10 mm (2 kotak besar).',
        'Cek cepat salah pasang elektroda lengan (RA–LA terbalik): Lead aVR NORMALNYA selalu NEGATIF (P, QRS, T menghadap ke bawah). Jika aVR positif + Lead I terbalik → cek ulang elektroda!'
      ]
    },
    {
      id: 'ch4', no: 4, title: 'Anatomi Gelombang P–QRS–T & Angka Normal Wajib Hafal',
      visual: 'waves',
      summary: 'Hafalkan 4 angka ajaib ini (PR, QRS, ST, QTc) — 80% diagnosis EKG di IGD bertumpu pada keempatnya.',
      points: [
        'Gelombang P: mulus, lebar <0,12 dtk (<3 kk), tinggi <2,5 mm; positif di Lead II. (Tinggi lancip = P Pulmonale/RAE; lebar berlekuk M = P Mitrale/LAE).',
        'Interval PR: 0,12–0,20 detik (3–5 kotak kecil). <0,12 dtk + delta wave = WPW; >0,20 dtk = AV Blok!',
        'Kompleks QRS: normal sempit <0,12 detik (<3 kotak kecil). Lebar ≥0,12 dtk = RBBB/LBBB, VT, atau Hiperkalemia!',
        'Segmen ST & QTc: ST normal rata dengan garis dasar. QTc normal <450 ms (pria) / <460 ms (wanita); ≥500 ms = bahaya Torsades de Pointes!'
      ]
    },
    {
      id: 'ch5', no: 5, title: 'Anatomi Lembar Cetak EKG 12-Sadapan Penuh (3×4 + Strip II)',
      visual: 'sheet12',
      summary: 'Kenapa di kertas cetak EKG rumah sakit ada banyak grafik? Ini cara membaca peta 12 sadapan sekaligus tanpa bingung!',
      points: [
        'Kertas EKG standar rumah sakit berisi 12 grafik yang disusun 4 KOLOM × 3 BARIS (masing-masing merekam 2,5 detik): Kolom 1 (I, II, III), Kolom 2 (aVR, aVL, aVF), Kolom 3 (V1–V3), Kolom 4 (V4–V6).',
        'Di BARIS PALING BAWAH selalu ada 1 garis panjang 10 detik penuh (50 kotak besar) = RHYTHM STRIP (biasanya Lead II) untuk menilai Irama (Sinus vs Asinus) & menghitung HR saat ireguler!',
        'R-Wave Progression Normal (Harrison Ch.11): depolarisasi septum dari kiri ke kanan menciptakan r kecil di V1 & q kecil di V6; lalu dominasi ventrikel kiri membentuk S dalam di V1 → zona transisi RS di V3–V4 → R tinggi di V5–V6.',
        'Coba klik tombol teritori & kasus STEMI di atas kertas 12-lead di atas agar mata langsung terbiasa melacak ST elevasi & resiprokalnya!'
      ]
    },
    {
      id: 'ch6', no: 6, title: 'Posisi Elektroda Dada (V1–V6) & Peta Teritori Koroner',
      visual: 'leads',
      summary: 'EKG 12-lead ibarat 12 kamera yang memotret jantung dari sudut berbeda untuk melacak arteri koroner yang tersumbat.',
      points: [
        'Inferior (II, III, aVF) → Arteri Koroner Kanan (RCA 80%). WAJIB rekam V3R–V4R sebelum memberi Nitrat/Morfin!',
        'Septal (V1–V2) & Anterior (V3–V4) → Left Anterior Descending (LAD). Bila V1–V6 + I + aVL = Ekstensif Anterior (LAD proksimal / LMCA).',
        'Lateral (I, aVL = High Lateral; V5–V6 = Low Lateral) → Left Circumflex (LCx).',
        'Posterior (ST depresi di V1–V3 → rekam V7–V9) & LMCA (ST elevasi aVR + ST depresi difus ≥6 sadapan).'
      ]
    },
    {
      id: 'ch7', no: 7, title: 'Irama Sinus vs Non-Sinus (Asinus): Cara Bedakan dalam 5 Detik',
      visual: 'sinus_flow',
      summary: 'Pertanyaan pertama saat pegang kertas EKG: "Apakah ini Irama Sinus atau Asinus?" Ikuti 4 syarat wajibnya.',
      points: [
        '4 SYARAT WAJIB IRAMA SINUS: (1) Gelombang P ada & bentuknya identik; (2) P positif di I, II, aVF & negatif di aVR; (3) Setiap 1 P diikuti 1 QRS (1:1); (4) Interval PR konstan (0,12–0,20 s).',
        'Ragam Irama SINUS: Normal Sinus (60–100), Sinus Bradikardia (<60), Sinus Takikardia (>100), Sinus Aritmia (variasi vagal saat napas — Ganong Fig.29-10, normal pada anak/remaja!), dan Sinus Pause/Arrest (jeda datar).',
        'Irama NON-SINUS (ASINUS) QRS Sempit: Asal Atrium (AFib tanpa P, AFlutter gigi gergaji, SVT cepat, WAP/MAT ≥3 bentuk P) atau Asal AV Junction (40–60 bpm, P hilang/terbalik retrograd).',
        'Irama NON-SINUS (ASINUS) QRS Lebar (≥0,12 s): Asal Ventrikel — Idioventricular (20–40 bpm, JANGAN diberi antiaritmia!), AIVR (40–100, tanda reperfusi), VT (>100), VF (kacau), & Asistol!'
      ]
    },
    {
      id: 'ch8', no: 8, title: 'Algoritma 8-Langkah & Pembeda Emas IGD (STEMI, AV Blok, K+)',
      visual: 'stemi_vs_peri',
      summary: 'Urutan sistematis 8 langkah anti-panik plus 3 pembeda paling sering keluar di IGD, OSCE, dan UKMPPD.',
      points: [
        '8 Langkah Sistematis: (1) Kalibrasi & aVR → (2) Irama Sinus/Asinus → (3) HR → (4) Aksis → (5) P & PR → (6) QRS & BBB/LVH → (7) ST, T, Q patologis → (8) QTc & Elektrolit.',
        'STEMI vs Perikarditis: STEMI = ST elevasi KONVEKS (tombstone) sesuai teritori koroner + ST depresi resiprokal. Perikarditis = ST elevasi KONKAF (senyum) difus hampir semua lead + PR depresi!',
        'Sajak AV Blok: PR panjang tetap = Derajat 1; makin panjang lalu drop = Mobitz I (Wenckebach); PR tetap tiba-tiba drop = Mobitz II (butuh pacemaker!); P & QRS jalan sendiri-sendiri = Total AV Block (Derajat 3)!',
        'Hiperkalemia vs Hipokalemia: K↑ = T tinggi runcing (tented) → PR panjang → QRS lebar → Sine Wave. K↓ = T datar/inversi → ST depresi → Gelombang U prominen!'
      ]
    }
  ];

  const PATTERNS = [
    // SINUS
    { id: 'pt_nsr', cat: 'Irama Sinus', urg: 'NORMAL', title: 'Normal Sinus Rhythm (NSR)', rhythmId: 'nsr',
      ciri: 'Irama reguler · HR 60–100x/mnt · Setiap QRS didahului P normal di Lead II · PR 0,12–0,20 dtk · QRS sempit <0,12 dtk.',
      tx: 'Normal fisiologis — gunakan sebagai pembanding dasar setiap membaca EKG.' },
    { id: 'pt_sbrady', cat: 'Irama Sinus', urg: 'WASPADA', title: 'Sinus Bradikardia', img: 'assets/flashcards/ekg_pro_sinus_brady.jpg',
      ciri: 'Irama sinus reguler (P normal diikuti QRS sempit), tetapi HR <60x/mnt (jarak R–R >5 kotak besar).',
      tx: 'Bila asimtomatik (atlet/tidur): observasi. Bila simtomatik (hipotensi/sinkop/syok): Atropin 1 mg IV tiap 3–5 mnt (maks 3 mg) → TCP / Dopamin / Epinefrin.' },
    { id: 'pt_stachy', cat: 'Irama Sinus', urg: 'WASPADA', title: 'Sinus Takikardia', rhythmId: 'stachy',
      ciri: 'Irama sinus reguler (P positif di II diikuti QRS sempit 1:1), tetapi HR >100x/mnt (umumnya 100–160x/mnt).',
      tx: 'Cari & atasi PENYEBABNYA (demam, nyeri, hipovolemia, syok, anemia, sepsis, hipertiroid, hipoksia) — JANGAN kardioversi!' },
    { id: 'pt_sarr', cat: 'Irama Sinus', urg: 'NORMAL', title: 'Sinus Aritmia (Respiratorik)', rhythmId: 'sarr',
      ciri: 'Jarak R–R memendek saat inspirasi & memanjang saat ekspirasi (variasi >0,12 s), TAPI P identik sinus & PR konstan.',
      tx: 'Normal fisiologis pada anak dan dewasa muda sehat — cukup edukasi, jangan keliru dianggap AFib.' },
    { id: 'pt_spause', cat: 'Irama Sinus', urg: 'CITO', title: 'Sinus Pause / Sinus Arrest', rhythmId: 'spause',
      ciri: 'Irama sinus mendadak terhenti membentuk garis datar (pause); panjang jeda BUKAN kelipatan tepat jarak P–P.',
      tx: 'Bila jeda >3 detik atau menyebabkan pusing/sinkop → hentikan obat bradikardi (BB/CCB/Digoksin), siapkan Atropin/TCP & evaluasi Pacemaker.' },
    // NON-SINUS ATRIAL & JUNCTIONAL
    { id: 'pt_afib', cat: 'Asinus Atrial & Junction', urg: 'WASPADA', title: 'Atrial Fibrilasi (AFib)', img: 'assets/flashcards/ekg_pro_afib.jpg',
      ciri: 'Irama IRREGULERLY IRREGULAR (jarak R–R acak) · TIDAK ada gelombang P yang jelas (garis dasar fibrilasi halus) · QRS sempit.',
      tx: 'Tidak stabil → Kardioversi sinkron 120–200 J. Stabil → Rate control (Beta-bloker / Diltiazem / Digoksin) + skor CHA2DS2-VA (ESC 2024) untuk antikoagulan!' },
    { id: 'pt_aflutter', cat: 'Asinus Atrial & Junction', urg: 'WASPADA', title: 'Atrial Flutter (Gigi Gergaji)', img: 'assets/flashcards/ekg_pro_aflutter.jpg',
      ciri: 'Gelombang flutter berbentuk gigi gergaji (sawtooth) teratur (~300x/mnt) paling jelas di II, III, aVF dengan blok konduksi (2:1 → HR ~150x/mnt, 3:1, 4:1).',
      tx: 'Tidak stabil → Kardioversi 50–100 J. Stabil → Rate control + antikoagulan sama seperti AFib (CHA2DS2-VA).' },
    { id: 'pt_psvt', cat: 'Asinus Atrial & Junction', urg: 'CITO', title: 'SVT / PSVT (AVNRT)', img: 'assets/flashcards/ekg_pro_psvt.jpg',
      ciri: 'Takikardia REGULER cepat (HR 150–250x/mnt) · QRS SEMPIT (<0,12 dtk) · Gelombang P tersembunyi/retrograd.',
      tx: 'Tidak stabil → Kardioversi 50–100 J. Stabil → Manuver Vagal (Valsalva modifikasi) → Adenosin 6 mg IV bolus kilat + flush NaCl 20 mL → ulang 12 mg.' },
    { id: 'pt_mat', cat: 'Asinus Atrial & Junction', urg: 'WASPADA', title: 'MAT / Wandering Atrial Pacemaker', rhythmId: 'mat',
      ciri: 'Irama ireguler dengan ≥3 morfologi gelombang P berbeda dalam 1 sadapan & interval PR berubah-ubah (MAT >100 bpm; WAP <100 bpm).',
      tx: 'Khas PPOK eksaserbasi/hipoksia: atasi penyakit paru, oksigenasi, koreksi K+ & Mg2+ (hindari kardioversi).' },
    { id: 'pt_junc', cat: 'Asinus Atrial & Junction', urg: 'WASPADA', title: 'Junctional Escape Rhythm', rhythmId: 'junctional',
      ciri: 'Pacemaker cadangan AV node: reguler 40–60x/mnt, QRS sempit, gelombang P HILANG atau terbalik retrograd (PR <0,12 s / muncul setelah QRS).',
      tx: 'Evaluasi intoksikasi Digoksin, efek Beta-bloker/CCB, iskemia SA node, & hiperkalemia. Atropin/TCP bila simtomatik.' },
    // VENTRIKEL
    { id: 'pt_pvc', cat: 'Ventrikel', urg: 'WASPADA', title: 'PVC / VES (Ekstrasistol Ventrikel)', img: 'assets/flashcards/ekg_pro_pvc.jpg',
      ciri: 'Denyut prematur dengan QRS LEBAR aneh (≥0,12 dtk), tanpa gelombang P sebelumnya, T berlawanan arah (diskordan), diikuti jeda kompensasi.',
      tx: 'Evaluasi pencetus (hipokalemia, hipomagnesemia, iskemia/SKA, kafein). Waspada PVC multifokal / R-on-T / couplet / bigemini!' },
    { id: 'pt_ivr', cat: 'Ventrikel', urg: 'CITO', title: 'Idioventricular Rhythm (IVR)', rhythmId: 'ivr',
      ciri: 'Pacemaker darurat ventrikel: reguler lambat 20–40x/mnt, tanpa gelombang P, QRS LEBAR (≥0,12 s) dengan T diskordan.',
      tx: 'JANGAN berikan Lidokain/Amiodaron (risiko Asistol!). Siapkan Transcutaneous Pacing (TCP) & cari penyebab (iskemia/hiperkalemia).' },
    { id: 'pt_vt', cat: 'Ventrikel', urg: 'CODE BLUE', title: 'Ventricular Tachycardia (VT Monomorfik)', img: 'assets/flashcards/ekg_pro_vt_mono.jpg',
      ciri: 'Takikardia REGULER cepat (HR >100–250x/mnt) dengan QRS LEBAR seragam (≥0,12 dtk) dan disosiasi AV.',
      tx: 'CEK NADI! Tanpa nadi (pVT) → DEFIBRILASI 200 J + RJP ACLS! Dengan nadi & tak stabil → Kardioversi 100 J. Dengan nadi & stabil → Amiodaron 150 mg IV / 10 mnt.' },
    { id: 'pt_vf', cat: 'Ventrikel', urg: 'CODE BLUE', title: 'Ventricular Fibrillation (VF)', img: 'assets/flashcards/ekg_pro_vf.jpg',
      ciri: 'Gelombang kacau balau tidak beraturan sama sekali — tidak tampak P, QRS, maupun T yang bisa diidentifikasi. HENTI JANTUNG!',
      tx: 'CODE BLUE SEGERA! RJP + DEFIBRILASI bifasik 200 J segera → RJP 2 mnt → Epinefrin 1 mg IV tiap 3–5 mnt → Amiodaron 300 mg IV.' },
    { id: 'pt_tdp', cat: 'Ventrikel', urg: 'CODE BLUE', title: 'Torsades de Pointes (VT Polimorfik)', img: 'assets/flashcards/ekg_pro_tdp.jpg',
      ciri: 'VT polimorfik dengan amplitudo QRS berputar naik-turun mengelilingi garis dasar (pita melintir) akibat QTc memanjang!',
      tx: 'Tanpa nadi/tak stabil → Defibrilasi! Obat lini-1 spesifik: MgSO4 2 gram IV dalam 10–15 menit + hentikan obat pemanjang QT + koreksi K+!' },
    // BLOK & BBB
    { id: 'pt_m1', cat: 'Blok & BBB', urg: 'WASPADA', title: 'AV Blok Derajat 2 Mobitz I (Wenckebach)', img: 'assets/flashcards/ekg_pro_avb_mobitz1.jpg',
      ciri: 'Interval PR makin lama makin memanjang dari satu denyut ke denyut berikutnya sampai akhirnya 1 gelombang P GAGAL diikuti QRS (dropped beat).',
      tx: 'Umumnya jinak (blok di AV node, sering pada STEMI inferior). Observasi; bila bradikardia simtomatik → Atropin 1 mg IV.' },
    { id: 'pt_m2', cat: 'Blok & BBB', urg: 'CITO', title: 'AV Blok Derajat 2 Mobitz II', img: 'assets/flashcards/ekg_pro_avb_mobitz2.jpg',
      ciri: 'Interval PR KONSTAN/TETAP, lalu tiba-tiba muncul gelombang P tanpa diikuti QRS (dropped beat)! Sering disertai QRS lebar.',
      tx: 'BERBAHAYA (mudah jatuh ke Total AV Block!). Atropin sering tidak mempan → siapkan Transcutaneous Pacing (TCP) & konsul Sp.JP untuk Pacemaker!' },
    { id: 'pt_av3', cat: 'Blok & BBB', urg: 'CODE BLUE', title: 'Total AV Block (AV Blok Derajat 3)', img: 'assets/flashcards/ekg_pro_avb_3rd.jpg',
      ciri: 'DISOSIASI AV TOTAL: gelombang P teratur (P–P sama) dan QRS teratur pelan (R–R sama, HR 20–45x/mnt), tetapi TIDAK berhubungan sama sekali!',
      tx: 'KEGAWATAN! Pasang Transcutaneous Pacing (TCP) segera atau infus Epinefrin/Dopamin sebagai jembatan menuju Permanent Pacemaker.' },
    { id: 'pt_rbbb', cat: 'Blok & BBB', urg: 'WASPADA', title: 'RBBB (Right Bundle Branch Block)', img: 'assets/flashcards/ekg_pro_rbbb.jpg',
      ciri: 'QRS lebar ≥0,12 dtk · Pola "telinga kelinci" rSR\' (M) di V1–V2 + gelombang S lebar/dalam di V6 & Lead I (Mnemonik MaRRoW).',
      tx: 'Bila baru muncul + nyeri dada / sesak mendadak → curiga SKA atau Emboli Paru! Evaluasi klinis & bandingkan EKG lama.' },
    { id: 'pt_lbbb', cat: 'Blok & BBB', urg: 'CITO', title: 'LBBB (Left Bundle Branch Block)', img: 'assets/flashcards/ekg_pro_lbbb.jpg',
      ciri: 'QRS lebar ≥0,12 dtk · Gelombang S dalam berbentuk W di V1 + gelombang R lebar bertakik M di V5–V6/I/aVL (Mnemonik WiLLiaM).',
      tx: 'LBBB BARU + nyeri dada tipikal = setara STEMI / cek Kriteria Sgarbossa! Konsul Kardiologi CITO.' },
    { id: 'pt_wpw', cat: 'Blok & BBB', urg: 'WASPADA', title: 'Sindrom WPW (Wolff-Parkinson-White)', img: 'assets/flashcards/ekg_pro_wpw.jpg',
      ciri: 'Trias klasik: 1) Interval PR PENDEK (<0,12 dtk), 2) Gelombang DELTA (slurred upstroke di awal QRS), 3) QRS melebar.',
      tx: 'JANGAN beri AV-nodal blocker (Verapamil, Diltiazem, Digoksin, Adenosin) bila AFib + WPW (risiko jatuh ke VF)! Pilih Prokainamid / Kardioversi.' },
    // ISKEMIA & ELEKTROLIT
    { id: 'pt_stemi', cat: 'Iskemia & Elektrolit', urg: 'CODE BLUE', title: 'STEMI (Konveks) vs Perikarditis (Konkaf)', visual: 'stemi_vs_peri',
      ciri: 'STEMI: ST elevasi konveks ≥1 mm (≥2 mm di V2–V3) di ≥2 lead berdekatan + ST depresi resiprokal. Perikarditis: ST elevasi konkaf difus + PR depresi.',
      tx: 'STEMI: Aspirin 160–325 mg kunyah + P2Y12 + Reperfusi Primary PCI ≤90 mnt / Fibrinolisis ≤30 mnt! Perikarditis: NSAID dosis tinggi + Kolkisin.' },
    { id: 'pt_hyperk', cat: 'Iskemia & Elektrolit', urg: 'CODE BLUE', title: 'Hiperkalemia (Tall Peaked T)', img: 'assets/flashcards/ekg_pro_hyperk.jpg',
      ciri: 'Gelombang T tinggi runcing sempit seperti tenda (peaked/tented T), diikuti PR memanjang, P mendatar/hilang, & QRS melebar (sine wave).',
      tx: 'SEGERA STABILISASI MEMBRAN: Ca Glukonas 10% 10 mL IV pelan 3–5 mnt → Insulin Reguler 10 U IV + D40% 50 mL → Nebul Salbutamol → HD bila refrakter.' },
    { id: 'pt_hypok', cat: 'Iskemia & Elektrolit', urg: 'WASPADA', title: 'Hipokalemia (Gelombang U Prominen)', img: 'assets/flashcards/ekg_pro_hypok.jpg',
      ciri: 'Gelombang T mendatar/terbalik, ST depresi, dan muncul GELOMBANG U prominen setelah T (tampak seperti "QT memanjang palsu").',
      tx: 'Koreksi Kalium (KSR oral bila ringan; KCl IV drip perifer ≤10 mEq/jam & ≤40 mEq/L atau CVC bila berat) + cek & koreksi Mg2+!' }
  ];

  const DRILL_QS = [
    { id: 'dq0a', lvl: 'Level 1 · Fisiologi', visual: 'electrophys', q: 'Menurut Ganong & Harrison, pada potensial aksi sel otot ventrikel, fase manakah yang berkorespondensi langsung dengan Kompleks QRS, Segmen ST, dan Gelombang T pada EKG permukaan?', hint: 'Depolarisasi cepat Na+ = QRS; Plateau Ca2+ = ST; Repolarisasi K+ = T.', opts: ['Fase 0 (QRS), Fase 2 Plateau (Segmen ST), & Fase 3 (Gelombang T)', 'Fase 4 (QRS), Fase 0 (Segmen ST), & Fase 1 (Gelombang T)', 'Fase 1 (QRS), Fase 3 (Segmen ST), & Fase 4 (Gelombang T)', 'Fase 2 (QRS), Fase 3 (Segmen ST), & Fase 0 (Gelombang T)'], ans: 0, exp: 'Sesuai Harrison Ch.11 & 14: Fase 0 (INa masuk cepat) = onset QRS, Fase 2 Plateau (keseimbangan ICa-L vs IK) = Segmen ST, dan Fase 3 (repolarisasi IKr/IKs) = Gelombang T!' },
    { id: 'dq0b', lvl: 'Level 1 · Fisiologi', visual: 'electrophys', q: 'Arus ion apakah yang memulai depolarisasi diastolik spontan (Fase 4 / prepotential) di SA Node, dan kanal apa yang memicu upstroke Fase 0-nya (Ganong Bab 29)?', hint: 'SA Node adalah sel slow-response (tidak memakai kanal Na+ cepat untuk Fase 0!).', opts: ['Prepotential oleh arus funny (If/Ih) + ICa-T; Fase 0 oleh ICa-L (tanpa INa)', 'Prepotential oleh INa cepat; Fase 0 oleh IK1', 'Prepotential oleh IKr; Fase 0 oleh INa cepat (Nav1.5)', 'Prepotential oleh IKACh; Fase 0 oleh Ito'], ans: 0, exp: 'Ganong 26th Ch.29: Fase 4 SA Node diinisiasi arus funny (If/Ih) + Ca2+ tipe-T (ICa-T), dan Fase 0 dipicu murni kanal Ca2+ tipe-L (ICa-L) tanpa kontribusi INa!' },
    { id: 'dq1', lvl: 'Level 1 · Dasar', visual: 'paper', q: 'Pada kertas EKG kecepatan standar 25 mm/detik, berapa durasi waktu 1 KOTAK KECIL (1 mm) dan 1 KOTAK BESAR (5 mm)?', hint: 'Ingat: 5 kotak besar = 1 detik penuh (1,00 dtk). Bagi 5 untuk 1 kotak besar, lalu bagi 5 lagi untuk 1 kotak kecil.', opts: ['0,04 detik & 0,20 detik', '0,02 detik & 0,10 detik', '0,10 detik & 0,50 detik', '0,20 detik & 1,00 detik'], ans: 0, exp: '1 kotak kecil = 0,04 detik; 1 kotak besar (5 kotak kecil) = 0,20 detik; 5 kotak besar = 1,00 detik.' },
    { id: 'dq2', lvl: 'Level 1 · Dasar', visual: 'waves', q: 'Berapakah rentang nilai normal Interval PR dan durasi Kompleks QRS sempit pada orang dewasa?', hint: 'PR normal = 3–5 kotak kecil; QRS sempit < 3 kotak kecil.', opts: ['PR 0,12–0,20 dtk · QRS <0,12 dtk', 'PR 0,04–0,10 dtk · QRS 0,12–0,20 dtk', 'PR 0,20–0,30 dtk · QRS <0,20 dtk', 'PR 0,12–0,24 dtk · QRS <0,16 dtk'], ans: 0, exp: 'PR normal 0,12–0,20 dtk (3–5 kotak kecil). PR <0,12 dtk = pre-eksitasi (WPW), PR >0,20 dtk = AV Blok. QRS normal <0,12 dtk (<3 kotak kecil).' },
    { id: 'dq3', lvl: 'Level 1 · 12-Lead', rhythmId: 'nsr', q: 'Pada lembar cetak EKG 12-sadapan standar rumah sakit (format 3×4 + strip bawah), fungsi utama garis panjang 10 detik (Lead II) di bagian paling bawah adalah...', hint: '12 kotak di atas hanya merekam 2,5 detik per sadapan — terlalu pendek untuk menilai irama ireguler.', opts: ['Menilai irama (Sinus vs Asinus) & menghitung HR pada irama ireguler', 'Mengukur tekanan darah sistolik ventrikel kiri', 'Menggantikan posisi sadapan V1–V6 bila elektroda dada lepas', 'Mendeteksi pembesaran atrium kanan saja'], ans: 0, exp: 'Rhythm Strip Lead II (10 detik = 50 kotak besar) dipakai untuk mengecek keteraturan irama, hubungan P–QRS (Sinus vs Asinus), dan menghitung HR pada AFib.' },
    { id: 'dq4', lvl: 'Level 1 · Sinus/Asinus', rhythmId: 'sarr', q: 'Remaja 17 th sehat diperiksa EKG: gelombang P identik positif di II, 1 P diikuti 1 QRS, PR konstan 0,16 dtk, tetapi jarak R–R memendek saat tarik napas dan memanjang saat buang napas. Irama ini adalah...', hint: 'Semua syarat SINUS terpenuhi — hanya berubah mengikuti siklus pernapasan!', opts: ['Sinus Aritmia (Respiratorik — Normal Fisiologis)', 'Atrial Fibrilasi (AFib)', 'Junctional Escape Rhythm', 'Total AV Block'], ans: 0, exp: 'Sinus Aritmia tetap memenuhi seluruh kriteria irama sinus (P identik, PR konstan) dan normal pada anak/remaja sehat.' },
    { id: 'dq5', lvl: 'Level 1 · Sinus/Asinus', rhythmId: 'junctional', q: 'Pasien lansia mengonsumsi digoksin menunjukkan irama reguler 48x/mnt, QRS sempit <0,12 dtk, tetapi gelombang P terbalik (negatif di II) dengan PR sangat pendek (<0,12 dtk). Pacemaker irama non-sinus ini berasal dari...', hint: 'HR 40–60 bpm + QRS sempit + P hilang/terbalik retrograd = cadangan di tengah jantung.', opts: ['AV Junction (Junctional Escape Rhythm)', 'SA Node (Sinus Bradikardia)', 'Otot Ventrikel (Idioventricular Rhythm)', 'Atrium Kanan (Atrial Flutter)'], ans: 0, exp: 'Junctional Escape Rhythm berasal dari AV Junction (40–60 bpm) dengan QRS sempit dan P hilang/terbalik retrograd.' },
    { id: 'dq6', lvl: 'Level 1 · Dasar', visual: 'leads', q: 'Pasien nyeri dada datang dengan ST elevasi di Lead II, III, dan aVF. Teritori koroner mana yang terkena dan sadapan tambahan apa yang WAJIB direkam?', hint: 'II, III, aVF memotret dinding bawah jantung (dipasok RCA).', opts: ['Inferior (RCA) → wajib rekam V3R–V4R', 'Anterior (LAD) → wajib rekam V7–V9', 'Lateral (LCx) → wajib rekam aVR', 'Septal (LAD) → wajib rekam Lead I'], ans: 0, exp: 'II, III, aVF adalah teritori Inferior (RCA). Wajib rekam V3R–V4R untuk menyingkirkan infark RV sebelum memberi Nitrat/Morfin!' },
    { id: 'dq7', lvl: 'Level 2 · Irama', img: 'assets/flashcards/ekg_pro_afib.jpg', q: 'Irama pada strip ini tampak sangat tidak teratur (irregularly irregular) tanpa gelombang P yang jelas, QRS sempit. Diagnosis EKG ini adalah...', hint: 'Cek keteraturan R–R dan cari apakah ada gelombang P sebelum setiap QRS.', opts: ['Atrial Fibrilasi (AFib)', 'Atrial Flutter', 'Sinus Aritmia', 'PSVT (AVNRT)'], ans: 0, exp: 'AFib ditandai R–R irregularly irregular + absennya gelombang P + garis dasar fibrilasi halus.' },
    { id: 'dq8', lvl: 'Level 2 · Irama', img: 'assets/flashcards/ekg_pro_aflutter.jpg', q: 'Tampak gelombang dasar berbentuk gigi gergaji (sawtooth) teratur pada lead inferior dengan konduksi teratur. Diagnosis EKG ini adalah...', hint: 'Lihat pola gelombang atrium yang menyerupai mata gergaji (~300x/mnt).', opts: ['Atrial Flutter', 'Atrial Fibrilasi', 'Ventricular Fibrillation', 'AV Blok Derajat 1'], ans: 0, exp: 'Pola sawtooth (gigi gergaji) teratur khas Atrial Flutter (sering HR ~150x/mnt pada blok 2:1).' },
    { id: 'dq9', lvl: 'Level 2 · Irama', img: 'assets/flashcards/ekg_pro_psvt.jpg', q: 'Wanita 28 th berdebar mendadak, TD 118/76 (stabil), EKG menunjukkan takikardia reguler 180x/mnt dengan QRS sempit. Langkah tatalaksana awal yang tepat adalah...', hint: 'Pasien STABIL dengan SVT (QRS sempit reguler).', opts: ['Manuver Vagal (Valsalva modifikasi) → Adenosin 6 mg IV cepat', 'Defibrilasi 200 J segera', 'Sulfas Atropin 1 mg IV', 'Observasi tanpa intervensi'], ans: 0, exp: 'SVT stabil: Manuver Vagal dulu → bila gagal berikan Adenosin 6 mg IV bolus kilat + flush NaCl 20 mL (ulang 12 mg).' },
    { id: 'dq10', lvl: 'Level 2 · Blok', img: 'assets/flashcards/ekg_pro_avb_mobitz1.jpg', q: 'Interval PR terlihat makin memanjang bertahap hingga 1 gelombang P tidak diikuti QRS, lalu siklus berulang. Ini merupakan...', hint: '"Makin panjang, makin panjang, lalu drop" = Wenckebach!', opts: ['AV Blok Derajat 2 Mobitz I (Wenckebach)', 'AV Blok Derajat 2 Mobitz II', 'AV Blok Derajat 1', 'Total AV Block (Derajat 3)'], ans: 0, exp: 'PR progresif memanjang lalu dropped beat adalah ciri khas AV Blok Derajat 2 Tipe I (Mobitz I / Wenckebach).' },
    { id: 'dq11', lvl: 'Level 2 · Blok', img: 'assets/flashcards/ekg_pro_avb_3rd.jpg', q: 'Pria 70 th hampir pingsan, HR 36x/mnt. Gelombang P teratur sendiri dan QRS teratur pelan tanpa hubungan satu sama lain. Diagnosisnya adalah...', hint: 'Tidak ada hubungan sama sekali antara P dan QRS (disosiasi AV total).', opts: ['Total AV Block (AV Blok Derajat 3)', 'Sinus Bradikardia', 'AV Blok Derajat 1', 'Atrial Fibrilasi SVR'], ans: 0, exp: 'Disosiasi AV total (P–P teratur, R–R teratur pelan, PR selalu berubah acak) = Total AV Block → siapkan TCP/Pacemaker!' },
    { id: 'dq12', lvl: 'Level 2 · Blok', img: 'assets/flashcards/ekg_pro_wpw.jpg', q: 'EKG menunjukkan Interval PR sangat pendek (<0,12 dtk) disertai lereng landai di awal kompleks QRS (gelombang Delta). Diagnosis EKG ini adalah...', hint: 'PR pendek + gelombang Delta = jalur aksesori (berkas Kent).', opts: ['Sindrom Wolff-Parkinson-White (WPW)', 'RBBB Komplit', 'Hiperkalemia', 'AV Blok Derajat 1'], ans: 0, exp: 'Trias WPW: PR <0,12 dtk + gelombang Delta + QRS melebar. Hindari AV-nodal blocker bila disertai AFib!' },
    { id: 'dq13', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_vt_mono.jpg', q: 'Pasien tidak sadar, nadi karotis TIDAK teraba, monitor menampilkan takikardia reguler QRS lebar seragam (VT). Tindakan prioritas UTAMA adalah...', hint: 'VT tanpa nadi (pulseless VT) termasuk irama SHOCKABLE!', opts: ['RJP + Defibrilasi Bifasik 200 J segera', 'Adenosin 6 mg IV', 'Atropin 1 mg IV', 'Verapamil IV pelan'], ans: 0, exp: 'Pulseless VT (pVT) dan VF adalah irama SHOCKABLE → Defibrilasi segera + RJP kualitas tinggi (ACLS)!' },
    { id: 'dq14', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_tdp.jpg', q: 'Pasien dengan QTc 540 ms tiba-tiba mengalami takikardia polimorfik berbentuk pita berputar mengelilingi garis dasar. Obat lini-1 spesifik (bila stabil/pasca-shock) adalah...', hint: 'Nama iramanya Torsades de Pointes!', opts: ['MgSO4 2 gram IV', 'Amiodaron dosis tinggi (memanjangkan QT!)', 'Digoksin IV', 'Atropin 1 mg IV'], ans: 0, exp: 'Torsades de Pointes diatasi dengan MgSO4 2 g IV + koreksi K+ & hentikan obat pemanjang QT (defibrilasi bila tidak stabil).' },
    { id: 'dq15', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_hyperk.jpg', q: 'Pasien PGK stadium 5 datang lemas dengan K+ 7,1 mEq/L dan EKG gelombang T tinggi runcing (peaked T) serta QRS mulai melebar. Obat PERTAMA untuk melindungi jantung adalah...', hint: 'Kita butuh stabilisasi membran miokardium dalam hitungan menit!', opts: ['Kalsium Glukonas 10% 10 mL IV pelan', 'Furosemide oral', 'KCl 25 mEq drip', 'Atropin 1 mg IV'], ans: 0, exp: 'Hiperkalemia + perubahan EKG: Kalsium Glukonas 10% IV adalah langkah #1 untuk menstabilkan membran miokard segera, diikuti Insulin+D40% & Salbutamol!' },
    { id: 'dq16', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_hypok.jpg', q: 'Pasien diare berat dengan K+ 2,4 mEq/L menunjukkan gelombang T mendatar dan gelombang tambahan menonjol tepat setelah gelombang T. Gelombang khas tersebut adalah...', hint: 'Khas pada hipokalemia berat ("No Pot, No T, but U!").', opts: ['Gelombang U prominen', 'Gelombang Delta', 'Gelombang Osborn (J-wave)', 'Gelombang Epsilon'], ans: 0, exp: 'Hipokalemia khas menampilkan T datar/inversi, ST depresi, dan Gelombang U prominen.' }
  ];

  /* ════════════════════════════════════════════════════════════════════════
     7. UI STATE & RENDERERS
     ════════════════════════════════════════════════════════════════════════ */
  const ui = {
    tab: 'basic', // 'basic' | 'sinus' | 'lab' | 'atlas' | 'drill'
    activeCh: 'ch1',
    sheetCase: 'normal', // 'normal' | 'stemi_ant' | 'stemi_inf'
    sheetHl: 'all',      // 'all' | 'inferior' | 'anterior' | 'lateral' | 'avr' | 'rhythm'
    sinusGroup: 'all',   // 'all' | 'sinus' | 'nonsinus'
    sinusSel: 'nsr',
    hrMode: 'reg',
    rrSmall: 20,
    qrs6Sec: 9,
    lead1: 'pos',
    leadAvf: 'pos',
    lead2: 'pos',
    atlasCat: 'ALL',
    atlasRecall: false,
    atlasRevealed: {},
    drillIdx: 0,
    drillHint: false,
    drillPicked: null
  };

  function render12LeadInteractiveBox() {
    const cs = SHEET_CASES[ui.sheetCase] || SHEET_CASES.normal;
    const hl = TERRITORY_HIGHLIGHTS[ui.sheetHl] || TERRITORY_HIGHLIGHTS.all;
    return `<div class="coass-ecg-sheet-box">
      <div class="coass-ecg-sheet-toolbar">
        <div class="coass-row-actions">
          <span class="coass-ecg-tb-lbl">Pilih Kasus Cetak 12-Lead:</span>
          ${Object.entries(SHEET_CASES).map(([k, v]) => `<button type="button" class="coass-pill-btn ${ui.sheetCase === k ? 'active' : ''}" data-coass-act="ecg-sheet-case" data-val="${k}">${esc(v.label)}</button>`).join('')}
        </div>
        <div class="coass-row-actions">
          <span class="coass-ecg-tb-lbl">Sorot Bagian Kertas:</span>
          ${Object.entries(TERRITORY_HIGHLIGHTS).map(([k, v]) => `<button type="button" class="coass-pill-btn ${ui.sheetHl === k ? 'active' : ''}" data-coass-act="ecg-sheet-hl" data-val="${k}">${esc(v.label)}</button>`).join('')}
        </div>
      </div>
      <div class="coass-ecg-sheet-scroll">${render12LeadSheetSvg(ui.sheetCase, ui.sheetHl)}</div>
      <div class="${ui.sheetCase === 'normal' ? 'coass-result-box' : 'coass-alert-red'}" style="margin-top:8px;font-size:12.5px">
        <b>${esc(ui.sheetHl === 'all' ? cs.label : `${hl.label} — ${cs.label}`)}:</b> ${esc(ui.sheetHl === 'all' ? cs.note : hl.desc)}
      </div>
    </div>`;
  }

  function renderView() {
    const st = readStore();
    const chDone = CHAPTERS.filter(c => st.chapters[c.id]).length;
    const ptDone = PATTERNS.filter(p => st.patterns[p.id]).length;
    const chPct = Math.round((chDone / CHAPTERS.length) * 100);

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-ecg-guide', 26, 'coass-ico coass-ico-lg')} Belajar Baca EKG dari Nol (Basic → Pro)</h3>
          <small>Kurikulum ${CHAPTERS.length} bab dari nol (termasuk fisiologi Ganong &amp; Harrison), kertas 12-lead RS, lab Sinus vs Asinus, HR &amp; Aksis, Atlas ${PATTERNS.length} pola, &amp; ${DRILL_QS.length} latihan.</small>
        </div>
        <span class="coass-badge coass-badge-green">Dasar: ${chDone}/${CHAPTERS.length} · Atlas: ${ptDone}/${PATTERNS.length}</span>
      </div>

      <div class="coass-seg-tabs coass-ecg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.tab === 'basic' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="basic">1. Dasar (${chDone}/${CHAPTERS.length})</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'sinus' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="sinus">2. Sinus vs Asinus</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'lab' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="lab">3. 12-Lead, HR &amp; Aksis</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'atlas' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="atlas">4. Atlas (${PATTERNS.length})</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'drill' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="drill">5. Latihan (${DRILL_QS.length})</button>
      </div>

      ${ui.tab === 'basic' ? renderBasicTab(st, chDone, chPct) : ''}
      ${ui.tab === 'sinus' ? renderSinusTab() : ''}
      ${ui.tab === 'lab' ? renderLabTab() : ''}
      ${ui.tab === 'atlas' ? renderAtlasTab(st) : ''}
      ${ui.tab === 'drill' ? renderDrillTab(st) : ''}
    </div>`;
  }

  function renderBasicTab(st, chDone, chPct) {
    const cur = CHAPTERS.find(c => c.id === ui.activeCh) || CHAPTERS[0];
    const curIdx = CHAPTERS.findIndex(c => c.id === cur.id);
    const isDone = Boolean(st.chapters[cur.id]);

    return `
      <div class="coass-list-item" style="margin-bottom:12px">
        <div class="coass-check-panel-head">
          <div class="coass-check-panel-title">Progres Kurikulum Dasar EKG</div>
          <span class="coass-check-pct ${chPct === 100 ? 'is-pass' : (chPct > 0 ? 'is-mid' : '')}">${chDone}/${CHAPTERS.length} Bab (${chPct}%)</span>
        </div>
        <div class="coass-prog-track coass-check-prog"><div class="coass-prog-fill" style="width:${chPct}%"></div></div>
        <div class="coass-subnav">
          ${CHAPTERS.map(c => `<button type="button" class="coass-pill-btn ${c.id === cur.id ? 'active' : ''}" data-coass-act="ecg-ch" data-id="${c.id}">${st.chapters[c.id] ? '✓ ' : ''}Bab ${c.no}</button>`).join('')}
        </div>
      </div>

      <article class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:8px">
          <div>
            <span class="coass-badge coass-badge-blue">Bab ${cur.no} dari ${CHAPTERS.length}</span>
            <h4 style="margin:6px 0 2px;font-size:16px;font-weight:900">${esc(cur.title)}</h4>
            <div style="font-size:12.5px;color:var(--muted)">${esc(cur.summary)}</div>
          </div>
          <button type="button" class="coass-btn ${isDone ? 'coass-btn-sm' : 'coass-btn-ghost coass-btn-sm'}" data-coass-act="ecg-ch-done" data-id="${cur.id}">${isDone ? '✓ Sudah Paham' : 'Tandai Paham'}</button>
        </div>

        <div class="coass-ecg-diagram-wrap ${['conduction', 'electrophys', 'leads', 'sinus_flow'].includes(cur.visual) ? 'is-clean' : ''}">${renderLessonVisual(cur.visual)}</div>

        <div class="coass-ecg-points">
          ${cur.points.map((pt, i) => `<div class="coass-ecg-point">
            <span class="coass-ecg-pt-num">${i + 1}</span>
            <span>${esc(pt)}</span>
          </div>`).join('')}
        </div>

        <div class="coass-row-actions" style="margin-top:12px;justify-content:space-between">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ecg-ch" data-id="${CHAPTERS[Math.max(0, curIdx - 1)].id}" ${curIdx === 0 ? 'disabled' : ''}>‹ Bab Sebelumnya</button>
          ${curIdx < CHAPTERS.length - 1
            ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="ecg-ch" data-id="${CHAPTERS[curIdx + 1].id}">Lanjut Bab ${cur.no + 1} ›</button>`
            : `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="ecg-tab" data-tab="sinus">Buka Lab Sinus vs Asinus ›</button>`}
        </div>
      </article>
    `;
  }

  function renderSinusTab() {
    const filtered = SINUS_RHYTHMS.filter(r => ui.sinusGroup === 'all' || r.group === ui.sinusGroup);
    const active = filtered.find(r => r.id === ui.sinusSel) || filtered[0] || SINUS_RHYTHMS[0];
    const badgeCls = active.tone === 'red' ? 'coass-badge-red' : (active.tone === 'amber' ? 'coass-badge-amber' : (active.tone === 'blue' ? 'coass-badge-blue' : 'coass-badge-green'));

    return `
      <div class="coass-list-item" style="margin-bottom:12px">
        <div class="coass-card-head" style="margin-bottom:8px">
          <div>
            <b>Alur Cepat: Irama Sinus vs Non-Sinus (Asinus)</b>
            <small style="display:block;color:var(--muted)">Pahami hierarki pacemaker jantung: SA Node (60–100) → AV Junction (40–60) → Ventrikel (20–40).</small>
          </div>
          <span class="coass-badge coass-badge-blue">12 Variasi Irama</span>
        </div>
        <div class="coass-ecg-diagram-wrap is-clean">${renderSinusFlowchartSvg()}</div>
      </div>

      <div class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>Pembanding Strip Fisiologis: Sinus (6) vs Non-Sinus / Asinus (6)</b>
          <div class="coass-row-actions">
            <button type="button" class="coass-pill-btn ${ui.sinusGroup === 'all' ? 'active' : ''}" data-coass-act="ecg-sinus-grp" data-val="all">Semua (12)</button>
            <button type="button" class="coass-pill-btn ${ui.sinusGroup === 'sinus' ? 'active' : ''}" data-coass-act="ecg-sinus-grp" data-val="sinus">Irama Sinus (6)</button>
            <button type="button" class="coass-pill-btn ${ui.sinusGroup === 'nonsinus' ? 'active' : ''}" data-coass-act="ecg-sinus-grp" data-val="nonsinus">Non-Sinus / Asinus (6)</button>
          </div>
        </div>

        <div class="coass-subnav" style="margin-bottom:10px">
          ${filtered.map(r => `<button type="button" class="coass-pill-btn ${r.id === active.id ? 'active' : ''}" data-coass-act="ecg-sinus-pick" data-id="${r.id}">${esc(r.name.split(' (')[0])}</button>`).join('')}
        </div>

        <div class="coass-ecg-diagram-wrap">${renderRhythmStripSvg(active, `syn_${active.id}`)}</div>

        <div class="coass-ecg-rhy-meta">
          <div class="coass-ecg-meta-pill"><small>Klasifikasi</small><span class="coass-badge ${badgeCls}">${esc(active.badge)}</span></div>
          <div class="coass-ecg-meta-pill"><small>Laju (HR)</small><b>${esc(active.hr)}</b></div>
          <div class="coass-ecg-meta-pill"><small>Keteraturan</small><b>${esc(active.reg)}</b></div>
          <div class="coass-ecg-meta-pill"><small>Gelombang P &amp; PR</small><b>${esc(active.p)}</b></div>
          <div class="coass-ecg-meta-pill"><small>Kompleks QRS</small><b>${esc(active.qrs)}</b></div>
        </div>

        <div class="coass-result-box" style="margin-top:10px">
          <b>Ciri Utama:</b> ${esc(active.ciri)}<br>
          <b>Implikasi Klinis IGD:</b> ${esc(active.klinis)}
        </div>
      </div>
    `;
  }

  function renderLabTab() {
    const rrSm = Math.max(6, Math.min(42, Number(ui.rrSmall) || 20));
    const rrLg = +(rrSm / 5).toFixed(1);
    const hrReg = Math.round(1500 / rrSm);
    const hrIrreg = Math.max(20, Math.min(260, (Number(ui.qrs6Sec) || 9) * 10));
    const hrVal = ui.hrMode === 'irreg' ? hrIrreg : hrReg;
    const hrCat = hrVal < 60 ? 'Bradikardia (<60 bpm)' : (hrVal > 100 ? 'Takikardia (>100 bpm)' : 'Normal (60–100 bpm)');
    const hrTone = hrVal < 60 || hrVal > 100 ? 'coass-badge-amber' : 'coass-badge-green';
    const ax = calcAxis(ui.lead1, ui.leadAvf, ui.lead2);

    return `
      <div class="coass-list-item" style="margin-bottom:12px">
        <div class="coass-card-head" style="margin-bottom:8px">
          <div>
            <b>1. Lembar Cetak EKG 12-Sadapan Interaktif (3×4 + Rhythm Strip II)</b>
            <small style="display:block;color:var(--muted)">Simulasi kertas cetak EKG asli rumah sakit — ganti kasus Normal / STEMI dan sorot tiap teritori koroner!</small>
          </div>
          <span class="coass-badge coass-badge-blue">12 Lead + 10 dtk</span>
        </div>
        ${render12LeadInteractiveBox()}
      </div>

      <div class="coass-grid-2 coass-osce-grid">
        <div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:8px">
            <b>2. Simulator Hitung Heart Rate (HR)</b>
            <span class="coass-badge ${hrTone}" data-ecg-hr-badge="1">${hrVal} bpm · ${hrCat}</span>
          </div>
          <div class="coass-row-actions" style="margin-bottom:10px">
            <button type="button" class="coass-pill-btn ${ui.hrMode === 'reg' ? 'active' : ''}" data-coass-act="ecg-hrmode" data-mode="reg">Irama Reguler (1500 ÷ KK)</button>
            <button type="button" class="coass-pill-btn ${ui.hrMode === 'irreg' ? 'active' : ''}" data-coass-act="ecg-hrmode" data-mode="irreg">Irama Ireguler (6 Detik × 10)</button>
          </div>

          ${ui.hrMode === 'reg' ? `
            <div class="coass-ecg-diagram-wrap" data-ecg-hr-diagram="1">${renderHrSimSvg(rrSm)}</div>
            <div class="coass-field" style="margin-top:8px">
              <label>Geser Jarak R–R: <b data-ecg-hr-label="1">${rrLg} Kotak Besar (${rrSm} Kotak Kecil)</b></label>
              <input type="range" min="6" max="42" step="1" class="coass-range" data-coass-ecg-inp="rrSmall" value="${rrSm}">
            </div>
            <div class="coass-result-box" style="margin-top:8px" data-ecg-hr-result="1">
              <b>Rumus Eksak:</b> 1500 ÷ ${rrSm} kotak kecil = <b>${hrReg} bpm</b><br>
              <b>Rumus Cepat:</b> 300 ÷ ${rrLg} kotak besar = <b>${Math.round(300 / rrLg)} bpm</b><br>
              <small>Hafalan deret kotak besar: <b>1 KB=300 · 2 KB=150 · 3 KB=100 · 4 KB=75 · 5 KB=60 · 6 KB=50</b>.</small>
            </div>
          ` : `
            <div class="coass-field">
              <label>Jumlah Kompleks QRS dalam 30 Kotak Besar (6 Detik)</label>
              <input type="number" min="2" max="25" step="1" class="coass-input" data-coass-ecg-inp="qrs6Sec" value="${esc(ui.qrs6Sec)}">
            </div>
            <div class="coass-result-box" style="margin-top:8px">
              <b>Estimasi HR Ireguler (AFib):</b> ${esc(ui.qrs6Sec)} kompleks × 10 = <b>${hrIrreg} bpm</b> (${hrCat}).<br>
              <small>Pada Rhythm Strip 10 detik penuh (50 KB), Anda juga bisa menghitung total QRS dalam 10 detik lalu × 6!</small>
            </div>
          `}
        </div>

        <div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:8px">
            <b>3. Kompas Heksaksial &amp; Aksis Jantung</b>
            <span class="coass-badge ${ax.tone === 'red' ? 'coass-badge-red' : (ax.tone === 'amber' ? 'coass-badge-amber' : 'coass-badge-green')}">${ax.deg > 0 ? `+${ax.deg}°` : `${ax.deg}°`}</span>
          </div>
          <div class="coass-ecg-axis-wrap">
            ${renderAxisSvg(ax.deg, ax.tone)}
            <div class="coass-ecg-axis-ctrl">
              <div class="coass-field"><label>Arah QRS Lead I (Jempol Kiri)</label>
                <div class="coass-row-actions">
                  <button type="button" class="coass-pill-btn ${ui.lead1 === 'pos' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead1" data-val="pos">Positif (↑)</button>
                  <button type="button" class="coass-pill-btn ${ui.lead1 === 'neg' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead1" data-val="neg">Negatif (↓)</button>
                </div>
              </div>
              <div class="coass-field"><label>Arah QRS Lead aVF (Jempol Kanan)</label>
                <div class="coass-row-actions">
                  <button type="button" class="coass-pill-btn ${ui.leadAvf === 'pos' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="leadAvf" data-val="pos">Positif (↑)</button>
                  <button type="button" class="coass-pill-btn ${ui.leadAvf === 'neg' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="leadAvf" data-val="neg">Negatif (↓)</button>
                </div>
              </div>
              ${ui.lead1 === 'pos' && ui.leadAvf === 'neg' ? `<div class="coass-field"><label>Penentu Batas (-30°): Lead II</label>
                <div class="coass-row-actions">
                  <button type="button" class="coass-pill-btn ${ui.lead2 === 'pos' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead2" data-val="pos">Lead II (+)</button>
                  <button type="button" class="coass-pill-btn ${ui.lead2 === 'neg' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead2" data-val="neg">Lead II (-)</button>
                </div>
              </div>` : ''}
            </div>
          </div>
          <div class="${ax.tone === 'red' ? 'coass-alert-red' : (ax.tone === 'amber' ? 'coass-alert-amber' : 'coass-result-box')}" style="margin-top:8px">
            <b>${esc(ax.label)}</b><br><small>${esc(ax.detail)}</small>
          </div>
        </div>
      </div>
    `;
  }

  function renderPatternVisual(p) {
    if (p.img) return `<img class="coass-ecg-strip-img" src="${esc(p.img)}" alt="${esc(p.title)}" loading="lazy">`;
    if (p.rhythmId) {
      const r = SINUS_RHYTHMS.find(x => x.id === p.rhythmId) || SINUS_RHYTHMS[0];
      return renderRhythmStripSvg(r, `atl_${p.id}`);
    }
    return renderLessonVisual(p.visual || 'stemi_vs_peri');
  }

  function renderAtlasTab(st) {
    const cats = ['ALL', ...new Set(PATTERNS.map(p => p.cat))];
    const list = PATTERNS.filter(p => ui.atlasCat === 'ALL' || p.cat === ui.atlasCat);
    return `
      <div class="coass-study-bar" style="margin-bottom:10px">
        <div class="coass-study-bar-top">
          <div class="coass-study-prog-meta">${duo('study-lab-brain', 16)} <span>${PATTERNS.length} Pola EKG Grid Pink (Sinus, Asinus, Ventrikel, Blok, Iskemia &amp; Elektrolit) — Aktifkan Mode Hafalan!</span></div>
          <button type="button" class="coass-study-chip ${ui.atlasRecall ? 'is-on' : ''}" data-coass-act="ecg-recall">${ui.atlasRecall ? '✓ Mode Hafalan Aktif' : 'Mode Hafalan (Active Recall)'}</button>
        </div>
      </div>
      <div class="coass-subnav" style="margin-bottom:10px">
        ${cats.map(c => `<button type="button" class="coass-pill-btn ${ui.atlasCat === c ? 'active' : ''}" data-coass-act="ecg-atlas-cat" data-cat="${esc(c)}">${c === 'ALL' ? `Semua (${PATTERNS.length})` : esc(c)}</button>`).join('')}
      </div>
      <div class="coass-spot-grid">
        ${list.map(p => {
          const isM = Boolean(st.patterns[p.id]);
          const show = !ui.atlasRecall || Boolean(ui.atlasRevealed[p.id]);
          const urgCls = p.urg === 'CODE BLUE' ? 'coass-badge-red' : (p.urg === 'CITO' ? 'coass-badge-amber' : (p.urg === 'NORMAL' ? 'coass-badge-green' : 'coass-badge-blue'));
          const isFocused = ui.focusPatId === p.id;
          return `<article class="coass-spot-card ${isM ? 'is-mastered' : ''} ${isFocused ? 'is-focused' : ''}">
            <div class="coass-spot-art">${renderPatternVisual(p)}</div>
            <div class="coass-spot-body">
              <div class="coass-study-badges">
                <span class="coass-badge coass-badge-slate">${esc(p.cat)}</span>
                <span class="coass-badge ${urgCls}">${esc(p.urg)}</span>
                <button type="button" class="coass-pill-btn ${isM ? 'active' : ''}" data-coass-act="ecg-pat-master" data-id="${esc(p.id)}" style="margin-left:auto">${isM ? '✓ Hafal' : 'Tandai Hafal'}</button>
              </div>
              ${show ? `
                <div style="font-size:14px;font-weight:900">${esc(p.title)}</div>
                <div class="coass-spot-clue"><b>Ciri Strip:</b> ${esc(p.ciri)}</div>
                <div class="coass-spot-ans">
                  <b>Tatalaksana Cepat IGD:</b>
                  <small>${esc(p.tx)}</small>
                </div>
              ` : `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ecg-pat-reveal" data-id="${esc(p.id)}" style="width:100%">Buka Diagnosis &amp; Tatalaksana Strip Ini</button>`}
            </div>
          </article>`;
        }).join('')}
      </div>
    `;
  }

  function getShuffledDrillOpts(q) {
    const items = (q?.opts || []).map((opt, origIdx) => ({ opt, origIdx }));
    if (items.length <= 1) return items;
    let h = 2166136261;
    const key = String(q?.id || q?.q || 'ecg');
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    for (let i = items.length - 1; i > 0; i--) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const j = h % (i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    return items;
  }

  function renderDrillTab(st) {
    const q = DRILL_QS[ui.drillIdx % DRILL_QS.length];
    const shuffled = getShuffledDrillOpts(q);
    let qVis = '';
    if (q.img) qVis = `<img class="coass-ecg-strip-img is-drill" src="${esc(q.img)}" alt="Strip EKG Latihan">`;
    else if (q.rhythmId) qVis = renderRhythmStripSvg(SINUS_RHYTHMS.find(x => x.id === q.rhythmId) || SINUS_RHYTHMS[0], `dr_${q.id}`);
    else qVis = renderLessonVisual(q.visual || 'paper');

    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:10px">
        <div>
          <span class="coass-badge coass-badge-blue">${esc(q.lvl)}</span>
          <b style="margin-left:6px">Soal ${(ui.drillIdx % DRILL_QS.length) + 1} / ${DRILL_QS.length}</b>
        </div>
        <span class="coass-badge coass-badge-green">Skor Latihan: ${st.quizCorrect}/${st.quizTotal}</span>
      </div>

      <div class="coass-ecg-diagram-wrap ${q.visual === 'leads' || q.visual === 'electrophys' ? 'is-clean' : ''}" style="margin-bottom:10px">${qVis}</div>

      <div style="font-size:14px;font-weight:800;line-height:1.5;margin-bottom:8px">${esc(q.q)}</div>

      ${ui.drillPicked === null ? `<div style="margin-bottom:10px">
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ecg-drill-hint">${ui.drillHint ? 'Sembunyikan Petunjuk' : 'Lihat Petunjuk 8-Langkah'}</button>
        ${ui.drillHint ? `<div class="coass-alert-amber" style="margin-top:6px;font-size:12.5px"><b>Petunjuk:</b> ${esc(q.hint)}</div>` : ''}
      </div>` : ''}

      <div class="coass-spot-opts">
        ${shuffled.map(({ opt, origIdx }, dispIdx) => {
          const picked = ui.drillPicked !== null;
          const cls = picked ? (origIdx === q.ans ? 'is-ok' : (origIdx === ui.drillPicked ? 'is-bad' : '')) : '';
          return `<button type="button" class="coass-spot-opt ${cls}" data-coass-act="ecg-drill-ans" data-idx="${origIdx}" ${picked ? 'disabled' : ''}>${String.fromCharCode(65 + dispIdx)}. ${esc(opt)}</button>`;
        }).join('')}
      </div>

      ${ui.drillPicked !== null ? `
        <div class="${ui.drillPicked === q.ans ? 'coass-result-box' : 'coass-alert-red'}" style="margin-top:10px">
          <b>${ui.drillPicked === q.ans ? 'Tepat!' : 'Belum Tepat.'} Jawaban: ${esc(q.opts[q.ans])}</b><br>
          <small>${esc(q.exp)}</small>
          <div class="coass-row-actions" style="margin-top:8px">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="ecg-drill-next">Soal Berikutnya ›</button>
          </div>
        </div>
      ` : ''}
    </div>`;
  }

  function focusPattern(id) {
    const found = PATTERNS.find(p => p.id === id);
    if (!found) return;
    ui.tab = 'atlas';
    ui.atlasCat = found.cat;
    ui.atlasRecall = false;
    ui.focusPatId = found.id;
  }

  function getMasterySummary() {
    const st = readStore();
    const chDone = CHAPTERS.filter(c => st.chapters[c.id]).length;
    const patDone = PATTERNS.filter(p => st.patterns[p.id]).length;
    return { chDone, chTotal: CHAPTERS.length, patDone, patTotal: PATTERNS.length, quizCorrect: st.quizCorrect, quizTotal: st.quizTotal };
  }

  /* ════════════════════════════════════════════════════════════════════════
     8. ACTION & INPUT HANDLERS
     ════════════════════════════════════════════════════════════════════════ */
  function handleAction(act, btn, rerender) {
    if (act === 'ecg-tab') {
      const t = btn.dataset.tab;
      if (['basic', 'sinus', 'lab', 'atlas', 'drill'].includes(t)) ui.tab = t;
      rerender();
      return true;
    }
    if (act === 'ecg-ch') { ui.activeCh = btn.dataset.id || 'ch1'; rerender(); return true; }
    if (act === 'ecg-ch-done') {
      const id = btn.dataset.id;
      if (id) {
        const st = readStore();
        st.chapters[id] = !st.chapters[id];
        saveStore(st);
        rerender();
      }
      return true;
    }
    if (act === 'ecg-sheet-case') {
      const v = btn.dataset.val;
      if (SHEET_CASES[v]) ui.sheetCase = v;
      rerender();
      return true;
    }
    if (act === 'ecg-sheet-hl') {
      const v = btn.dataset.val;
      if (TERRITORY_HIGHLIGHTS[v]) ui.sheetHl = v;
      rerender();
      return true;
    }
    if (act === 'ecg-sinus-grp') {
      const v = btn.dataset.val;
      if (['all', 'sinus', 'nonsinus'].includes(v)) {
        ui.sinusGroup = v;
        const first = SINUS_RHYTHMS.find(r => v === 'all' || r.group === v);
        if (first) ui.sinusSel = first.id;
      }
      rerender();
      return true;
    }
    if (act === 'ecg-sinus-pick') {
      const id = btn.dataset.id;
      if (SINUS_RHYTHMS.some(r => r.id === id)) ui.sinusSel = id;
      rerender();
      return true;
    }
    if (act === 'ecg-hrmode') { ui.hrMode = btn.dataset.mode === 'irreg' ? 'irreg' : 'reg'; rerender(); return true; }
    if (act === 'ecg-axis') {
      const ld = btn.dataset.lead, v = btn.dataset.val;
      if (['lead1', 'leadAvf', 'lead2'].includes(ld) && ['pos', 'neg'].includes(v)) ui[ld] = v;
      rerender();
      return true;
    }
    if (act === 'ecg-atlas-cat') { ui.atlasCat = btn.dataset.cat || 'ALL'; ui.focusPatId = ''; rerender(); return true; }
    if (act === 'ecg-recall') { ui.atlasRecall = !ui.atlasRecall; ui.atlasRevealed = {}; rerender(); return true; }
    if (act === 'ecg-pat-reveal') { const id = btn.dataset.id; if (id) ui.atlasRevealed[id] = true; rerender(); return true; }
    if (act === 'ecg-pat-master') {
      const id = btn.dataset.id;
      if (id) {
        const st = readStore();
        st.patterns[id] = !st.patterns[id];
        saveStore(st);
        rerender();
      }
      return true;
    }
    if (act === 'ecg-drill-hint') { ui.drillHint = !ui.drillHint; rerender(); return true; }
    if (act === 'ecg-drill-ans') {
      if (ui.drillPicked === null) {
        const idx = Number(btn.dataset.idx);
        const q = DRILL_QS[ui.drillIdx % DRILL_QS.length];
        ui.drillPicked = idx;
        const st = readStore();
        st.quizTotal += 1;
        if (idx === q.ans) st.quizCorrect += 1;
        saveStore(st);
        rerender();
      }
      return true;
    }
    if (act === 'ecg-drill-next') {
      ui.drillIdx = (ui.drillIdx + 1) % DRILL_QS.length;
      ui.drillPicked = null;
      ui.drillHint = false;
      rerender();
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    const key = el?.dataset?.coassEcgInp;
    if (!key) return false;
    const val = Number(el.value) || ui[key];
    ui[key] = val;
    if (key === 'rrSmall') {
      // Patch HR simulator DOM in-place so touch/mouse range dragging NEVER breaks on iOS/Android
      const rrSm = Math.max(6, Math.min(42, val));
      const rrLg = +(rrSm / 5).toFixed(1);
      const hrReg = Math.round(1500 / rrSm);
      const hrCat = hrReg < 60 ? 'Bradikardia (<60 bpm)' : (hrReg > 100 ? 'Takikardia (>100 bpm)' : 'Normal (60–100 bpm)');
      const hrTone = hrReg < 60 || hrReg > 100 ? 'coass-badge-amber' : 'coass-badge-green';
      const card = el.closest('.coass-list-item') || document;
      const badge = card.querySelector('[data-ecg-hr-badge]');
      if (badge) {
        badge.className = `coass-badge ${hrTone}`;
        badge.textContent = `${hrReg} bpm · ${hrCat}`;
      }
      const diag = card.querySelector('[data-ecg-hr-diagram]');
      if (diag) diag.innerHTML = renderHrSimSvg(rrSm);
      const lbl = card.querySelector('[data-ecg-hr-label]');
      if (lbl) lbl.textContent = `${rrLg} Kotak Besar (${rrSm} Kotak Kecil)`;
      const res = card.querySelector('[data-ecg-hr-result]');
      if (res) {
        res.innerHTML = `<b>Rumus Eksak:</b> 1500 ÷ ${rrSm} kotak kecil = <b>${hrReg} bpm</b><br><b>Rumus Cepat:</b> 300 ÷ ${rrLg} kotak besar = <b>${Math.round(300 / rrLg)} bpm</b><br><small>Hafalan deret kotak besar: <b>1 KB=300 · 2 KB=150 · 3 KB=100 · 4 KB=75 · 5 KB=60 · 6 KB=50</b>.</small>`;
      }
      return true;
    }
    rerender();
    const next = document.querySelector(`[data-coass-ecg-inp="${key}"]`);
    if (next) next.focus();
    return true;
  }

  window.CLINED_COASS_ECG_GUIDE = {
    CHAPTERS,
    SINUS_RHYTHMS,
    SHEET_CASES,
    TERRITORY_HIGHLIGHTS,
    PATTERNS,
    DRILL_QS,
    calcAxis,
    getShuffledDrillOpts,
    focusPattern,
    getMasterySummary,
    render12LeadSheetSvg,
    renderRhythmStripSvg,
    renderView,
    handleAction,
    handleInput
  };
})();
