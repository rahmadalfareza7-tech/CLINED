/* CLINED Goes to Co-Ass · Modul Belajar Baca EKG dari Nol (Basic -> Pro)
   100% Offline-Safe, Pink-Grid SVG Diagrams + 16 Real Pink-Grid ECG Strips,
   Interactive HR & Axis Lab, 18-Pattern Atlas, Guided Basic-to-IGD Drill.
   Strict CSP: ZERO inline event handlers. Zero raw OS emojis. Cross-device synced. */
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
      window.CLINED_ONLINE_SYNC?.schedulePush?.();
    } catch {}
  }

  /* ── PINK-GRID SVG GENERATORS FOR BASIC ECG LESSONS ───────────────────── */
  function pinkGridDefs(id) {
    return `<defs>
      <pattern id="${id}_sm" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#FECDD3" stroke-width="0.6"/>
      </pattern>
      <pattern id="${id}_lg" width="40" height="40" patternUnits="userSpaceOnUse">
        <rect width="40" height="40" fill="url(#${id}_sm)"/>
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#FDA4AF" stroke-width="1.2"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" rx="12" fill="#FFF5F7"/>
    <rect width="100%" height="100%" rx="12" fill="url(#${id}_lg)"/>`;
  }

  function renderLessonSvg(kind) {
    if (kind === 'conduction') {
      return `<svg class="coass-ecg-svg" viewBox="0 0 560 190" role="img" aria-label="Sistem Konduksi Listrik Jantung">
        <rect width="560" height="190" rx="12" fill="#F8FAFC"/>
        <!-- Schematic Heart Silhouette -->
        <path d="M125 32C96 18 58 38 58 76C58 118 96 146 125 168C154 146 192 118 192 76C192 38 154 18 125 32Z" fill="#FFE4E6" stroke="#FB7185" stroke-width="2.5"/>
        <line x1="125" y1="36" x2="125" y2="162" stroke="#FDA4AF" stroke-width="1.8" stroke-dasharray="4 3"/>
        <line x1="64" y1="86" x2="186" y2="86" stroke="#FDA4AF" stroke-width="1.8" stroke-dasharray="4 3"/>
        <!-- Conduction nodes & pathways -->
        <circle cx="88" cy="56" r="10" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>
        <text x="88" y="59.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#FFFFFF">SA</text>
        <path d="M97 62 Q112 72 118 84" fill="none" stroke="#F59E0B" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="120" cy="88" r="9" fill="#0284C7" stroke="#0369A1" stroke-width="2"/>
        <text x="120" y="91.5" text-anchor="middle" font-size="8" font-weight="900" fill="#FFFFFF">AV</text>
        <path d="M124 96 L125 112 M125 112 L100 138 Q82 132 76 108 M125 112 L150 138 Q168 132 174 108" fill="none" stroke="#16A34A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Right Flow Boxes -->
        <g font-family="Nunito,sans-serif">
          <rect x="224" y="18" width="316" height="34" rx="9" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.6"/>
          <text x="236" y="39" font-size="11.5" font-weight="800" fill="#92400E">1. SA Node (60–100x/mnt) → Atrium → Gelombang P</text>
          <rect x="224" y="60" width="316" height="34" rx="9" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/>
          <text x="236" y="81" font-size="11.5" font-weight="800" fill="#075985">2. AV Node (jeda 0,12–0,20 dtk) → Interval PR</text>
          <rect x="224" y="102" width="316" height="34" rx="9" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.6"/>
          <text x="236" y="123" font-size="11.5" font-weight="800" fill="#166534">3. His–Purkinje → Kontraksi Ventrikel → Kompleks QRS</text>
          <rect x="224" y="144" width="316" height="32" rx="9" fill="#F3E8FF" stroke="#9333EA" stroke-width="1.6"/>
          <text x="236" y="164" font-size="11.5" font-weight="800" fill="#6B21A8">4. Pemulihan Ventrikel (Repolarisasi) → Gelombang T</text>
        </g>
      </svg>`;
    }

    if (kind === 'paper') {
      return `<svg class="coass-ecg-svg" viewBox="0 0 560 185" role="img" aria-label="Kalibrasi Kertas EKG Kotak Kecil dan Kotak Besar">
        ${pinkGridDefs('ecgPaper')}
        <!-- Calibration pulse (10mm = 2 large boxes tall, 1 large box wide) -->
        <path d="M 24 120 L 40 120 L 40 40 L 80 40 L 80 120 L 96 120" fill="none" stroke="#0F172A" stroke-width="2.6" stroke-linejoin="round"/>
        <text x="60" y="30" text-anchor="middle" font-size="10.5" font-weight="900" fill="#BE123C">Kalibrasi 10 mm</text>
        <text x="60" y="138" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">= 1,0 mV</text>
        <!-- Highlight 1 Large Box -->
        <rect x="160" y="40" width="80" height="80" fill="rgba(28,176,246,0.16)" stroke="#0284C7" stroke-width="2.2"/>
        <text x="200" y="75" text-anchor="middle" font-size="11" font-weight="900" fill="#0369A1">1 KOTAK</text>
        <text x="200" y="90" text-anchor="middle" font-size="11" font-weight="900" fill="#0369A1">BESAR</text>
        <text x="200" y="138" text-anchor="middle" font-size="10.5" font-weight="900" fill="#0369A1">5 mm = 0,20 dtk</text>
        <text x="200" y="153" text-anchor="middle" font-size="9.5" font-weight="700" fill="#475569">(5 Kotak Kecil × 0,04 dtk)</text>
        <!-- Highlight 1 Small Box -->
        <rect x="320" y="80" width="24" height="24" fill="rgba(88,204,2,0.28)" stroke="#15803D" stroke-width="2"/>
        <line x1="344" y1="92" x2="380" y2="92" stroke="#15803D" stroke-width="1.6"/>
        <rect x="380" y="54" width="164" height="76" rx="10" fill="#FFFFFF" stroke="#15803D" stroke-width="1.8"/>
        <text x="392" y="74" font-size="11" font-weight="900" fill="#15803D">1 KOTAK KECIL (1 mm)</text>
        <text x="392" y="92" font-size="10.5" font-weight="700" fill="#1E293B">• Lebar (waktu): 0,04 detik</text>
        <text x="392" y="108" font-size="10.5" font-weight="700" fill="#1E293B">• Tinggi (volt): 0,1 mV</text>
        <text x="392" y="123" font-size="9.5" font-weight="800" fill="#64748B">Kecepatan standar: 25 mm/s</text>
      </svg>`;
    }

    if (kind === 'waves') {
      return `<svg class="coass-ecg-svg" viewBox="0 0 560 224" role="img" aria-label="Anatomi Gelombang P QRS T dan Interval Normal">
        ${pinkGridDefs('ecgWave')}
        <!-- Baseline -->
        <line x1="20" y1="120" x2="540" y2="120" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 3"/>
        <!-- Classic P-QRS-T complex -->
        <path d="M 28 120 L 82 120 Q 100 94 118 120 L 154 120 L 166 135 L 182 32 L 198 152 L 210 120 L 266 120 Q 298 76 332 120 L 380 120 Q 394 110 408 120 L 530 120"
              fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Wave labels -->
        <circle cx="100" cy="104" r="11" fill="#F59E0B"/><text x="100" y="108" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">P</text>
        <text x="160" y="150" text-anchor="middle" font-size="11" font-weight="900" fill="#0284C7">Q</text>
        <circle cx="182" cy="24" r="11" fill="#16A34A"/><text x="182" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">R</text>
        <text x="206" y="164" text-anchor="middle" font-size="11" font-weight="900" fill="#0284C7">S</text>
        <circle cx="298" cy="86" r="11" fill="#9333EA"/><text x="298" y="90" text-anchor="middle" font-size="11" font-weight="900" fill="#FFF">T</text>
        <text x="394" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="#64748B">(U)</text>
        <!-- Brackets: PR, QRS, ST, QT -->
        <path d="M 82 172 L 82 164 L 156 164 L 156 172" fill="none" stroke="#0284C7" stroke-width="2"/>
        <text x="119" y="186" text-anchor="middle" font-size="10" font-weight="900" fill="#0369A1">PR: 0,12–0,20 s</text>
        <path d="M 164 172 L 164 164 L 212 164 L 212 172" fill="none" stroke="#16A34A" stroke-width="2"/>
        <text x="188" y="186" text-anchor="middle" font-size="10" font-weight="900" fill="#15803D">QRS &lt;0,12 s</text>
        <path d="M 214 54 L 214 62 L 266 62 L 266 54" fill="none" stroke="#DC2626" stroke-width="2"/>
        <text x="240" y="48" text-anchor="middle" font-size="10" font-weight="900" fill="#DC2626">Segmen ST</text>
        <path d="M 164 195 L 164 202 L 334 202 L 334 195" fill="none" stroke="#7E22CE" stroke-width="2"/>
        <text x="249" y="216" text-anchor="middle" font-size="10" font-weight="900" fill="#7E22CE">Interval QT (awal Q – akhir T)</text>
        <text x="455" y="156" text-anchor="middle" font-size="10.5" font-weight="900" fill="#7E22CE">QTc Normal:</text>
        <text x="455" y="170" text-anchor="middle" font-size="10" font-weight="800" fill="#475569">L &lt;450 ms · P &lt;460 ms</text>
        <text x="455" y="184" text-anchor="middle" font-size="9.5" font-weight="900" fill="#DC2626">Bahaya TdP: ≥500 ms</text>
      </svg>`;
    }

    if (kind === 'leads') {
      return `<svg class="coass-ecg-svg" viewBox="0 0 560 190" role="img" aria-label="Posisi Elektroda Dada V1 sampai V6">
        <rect width="560" height="190" rx="12" fill="#F8FAFC"/>
        <!-- Chest outline + sternum -->
        <path d="M62 34 Q140 16 218 34 L228 168 L52 168 Z" fill="#FFF1F2" stroke="#FDA4AF" stroke-width="2"/>
        <rect x="132" y="34" width="16" height="86" rx="6" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
        <!-- Ribs hint -->
        <path d="M80 62 Q132 58 132 62 M148 62 Q200 58 200 62 M76 86 Q132 82 132 86 M148 86 Q204 82 204 86 M74 110 Q132 106 132 110 M148 110 Q206 106 206 110" stroke="#CBD5E1" stroke-width="1.4" fill="none"/>
        <!-- V1-V6 electrode dots -->
        <g font-size="9" font-weight="900" text-anchor="middle" fill="#FFF">
          <circle cx="118" cy="88" r="10" fill="#EF4444"/><text x="118" y="91.5">V1</text>
          <circle cx="162" cy="88" r="10" fill="#F59E0B"/><text x="162" y="91.5">V2</text>
          <circle cx="174" cy="105" r="10" fill="#22C55E"/><text x="174" y="108.5">V3</text>
          <circle cx="188" cy="120" r="10" fill="#92400E"/><text x="188" y="123.5">V4</text>
          <circle cx="206" cy="120" r="10" fill="#1E293B"/><text x="206" y="123.5">V5</text>
          <circle cx="222" cy="118" r="10" fill="#9333EA"/><text x="222" y="121.5">V6</text>
        </g>
        <!-- Legend -->
        <g font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="#1E293B">
          <text x="258" y="34" font-size="12" font-weight="900" fill="#0F172A">Posisi Elektroda Dada (Prekordial):</text>
          <text x="258" y="56" fill="#DC2626">• V1: ICS 4 tepi sternum KANAN</text>
          <text x="258" y="74" fill="#D97706">• V2: ICS 4 tepi sternum KIRI</text>
          <text x="258" y="92" fill="#15803D">• V3: Tepat di tengah antara V2 &amp; V4</text>
          <text x="258" y="110" fill="#92400E">• V4: ICS 5 garis midklavikula KIRI</text>
          <text x="258" y="128" fill="#0F172A">• V5: Sejajar V4 di garis aksila ANTERIOR</text>
          <text x="258" y="146" fill="#7E22CE">• V6: Sejajar V4 di garis aksila TENGAH</text>
          <text x="258" y="172" font-size="10.5" fill="#0369A1">Ekstremitas: RA Merah · LA Kuning · LL Hijau · RL Hitam</text>
        </g>
      </svg>`;
    }

    if (kind === 'stemi_vs_peri') {
      return `<svg class="coass-ecg-svg" viewBox="0 0 560 175" role="img" aria-label="Perbedaan ST Elevasi STEMI vs Perikarditis">
        ${pinkGridDefs('ecgStemi')}
        <line x1="280" y1="8" x2="280" y2="167" stroke="#64748B" stroke-width="1.5" stroke-dasharray="5 4"/>
        <!-- Left: STEMI Convex (Tombstone) -->
        <text x="140" y="24" text-anchor="middle" font-size="12" font-weight="900" fill="#B91C1C">STEMI (Konveks / Tombstone)</text>
        <path d="M 28 118 L 68 118 Q 78 102 88 118 L 104 118 L 114 44 C 128 40 164 46 184 118 L 252 118" fill="none" stroke="#B91C1C" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="140" y="146" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7F1D1D">Terlokalisir teritori + ST depresi resiprokal</text>
        <text x="140" y="161" text-anchor="middle" font-size="10" font-weight="700" fill="#991B1B">Cek J-point naik melengkung cembung</text>
        <!-- Right: Pericarditis Concave (Smiley) + PR depression -->
        <text x="420" y="24" text-anchor="middle" font-size="12" font-weight="900" fill="#0369A1">Perikarditis (Konkaf / Senyum)</text>
        <path d="M 308 118 L 340 118 Q 350 102 360 124 L 378 124 L 388 46 L 396 92 Q 422 104 446 72 Q 460 118 476 118 L 532 118" fill="none" stroke="#0369A1" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="420" y="146" text-anchor="middle" font-size="10.5" font-weight="800" fill="#075985">Difus banyak sadapan + PR Depresi</text>
        <text x="420" y="161" text-anchor="middle" font-size="10" font-weight="700" fill="#0369A1">Tanpa resiprokal (kecuali aVR &amp; V1)</text>
      </svg>`;
    }

    // Default: Normal Sinus Rhythm on Pink Grid
    return `<svg class="coass-ecg-svg" viewBox="0 0 560 140" role="img" aria-label="Normal Sinus Rhythm 75 bpm">
      ${pinkGridDefs('ecgNsr')}
      <path d="M 10 88 ${[0, 160, 320].map(x => `L ${x + 30} 88 Q ${x + 40} 74 ${x + 50} 88 L ${x + 68} 88 L ${x + 74} 96 L ${x + 82} 28 L ${x + 90} 106 L ${x + 96} 88 L ${x + 116} 88 Q ${x + 132} 62 ${x + 148} 88 L ${x + 170} 88`).join(' ')} L 550 88"
            fill="none" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="16" y="22" font-size="10.5" font-weight="900" fill="#15803D">NSR · 75 bpm · R–R = 4 Kotak Besar · Setiap P diikuti QRS sempit</text>
    </svg>`;
  }

  /* ── INTERACTIVE HR SIMULATOR SVG ─────────────────────────────────────── */
  function renderHrSimSvg(rrSmallBoxes) {
    // 1 small box = 8px, 1 large box = 40px -> width 560px = 14 large boxes
    const stepPx = Math.max(40, Math.min(360, rrSmallBoxes * 8));
    let d = 'M 0 82';
    for (let x = 24; x < 540; x += stepPx) {
      d += ` L ${x} 82 Q ${x + 8} 70 ${x + 16} 82 L ${x + 28} 82 L ${x + 32} 89 L ${x + 37} 26 L ${x + 42} 98 L ${x + 46} 82 L ${x + 60} 82 Q ${x + 72} 60 ${x + 84} 82`;
    }
    d += ' L 560 82';
    const x1 = 24 + 37;
    const x2 = x1 + stepPx;
    return `<svg class="coass-ecg-svg" viewBox="0 0 560 130" role="img" aria-label="Simulasi Jarak R-R pada Kertas EKG">
      ${pinkGridDefs('ecgHrSim')}
      <path d="${d}" fill="none" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${x2 <= 548 ? `
        <line x1="${x1}" y1="16" x2="${x2}" y2="16" stroke="#0284C7" stroke-width="2"/>
        <line x1="${x1}" y1="11" x2="${x1}" y2="21" stroke="#0284C7" stroke-width="2"/>
        <line x1="${x2}" y1="11" x2="${x2}" y2="21" stroke="#0284C7" stroke-width="2"/>
        <rect x="${((x1 + x2) / 2 - 62).toFixed(1)}" y="4" width="124" height="17" rx="5" fill="#0284C7"/>
        <text x="${((x1 + x2) / 2).toFixed(1)}" y="16" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FFF">R–R = ${(rrSmallBoxes / 5).toFixed(1)} KB (${rrSmallBoxes} KK)</text>
      ` : ''}
    </svg>`;
  }

  /* ── INTERACTIVE AXIS QUADRANT ENGINE & SVG ───────────────────────────── */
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
    const cx = 125, cy = 98, r = 64;
    const rad = (deg * Math.PI) / 180;
    const ex = cx + Math.cos(rad) * (r - 8);
    const ey = cy + Math.sin(rad) * (r - 8);
    const col = tone === 'red' ? '#DC2626' : (tone === 'amber' ? '#D97706' : '#16A34A');
    return `<svg class="coass-ecg-axis-svg" viewBox="0 0 250 198" role="img" aria-label="Diagram Lingkaran Aksis Jantung">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <!-- Normal sector -30 to +90 -->
      <path d="M ${cx} ${cy} L ${(cx + r * Math.cos(-Math.PI / 6)).toFixed(1)} ${(cy + r * Math.sin(-Math.PI / 6)).toFixed(1)} A ${r} ${r} 0 0 1 ${cx} ${cy + r} Z" fill="rgba(22,163,74,0.16)"/>
      <!-- Axes -->
      <line x1="${cx - r - 10}" y1="${cy}" x2="${cx + r + 10}" y2="${cy}" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3"/>
      <line x1="${cx}" y1="${cy - r - 10}" x2="${cx}" y2="${cy + r + 10}" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3"/>
      <!-- Labels -->
      <text x="${cx + r + 13}" y="${cy + 4}" font-size="9.5" font-weight="900" fill="#0369A1">0° (I)</text>
      <text x="${cx}" y="${cy + r + 22}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#0369A1">+90° (aVF)</text>
      <text x="${cx}" y="${cy - r - 14}" text-anchor="middle" font-size="9" font-weight="800" fill="#64748B">-90° (LAD)</text>
      <text x="${cx - r - 13}" y="${cy + 4}" text-anchor="end" font-size="9" font-weight="800" fill="#64748B">±180°</text>
      <text x="${cx + 22}" y="${cy + 52}" text-anchor="middle" font-size="8.5" font-weight="900" fill="#15803D">NORMAL</text>
      <!-- Vector arrow -->
      <line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="6" fill="${col}"/>
      <circle cx="${cx}" cy="${cy}" r="4" fill="#0F172A"/>
    </svg>`;
  }

  /* ── DATA: 6 BASIC CHAPTERS ────────────────────────────────────────────── */
  const CHAPTERS = [
    {
      id: 'ch1', no: 1, title: 'Listrik Jantung & Prinsip Dasar Gelombang',
      svg: 'conduction',
      summary: 'EKG merekam perjalanan impuls listrik jantung dari atas (atrium) ke bawah (ventrikel) dalam bentuk grafik naik-turun.',
      points: [
        'Pacemaker alami jantung adalah SA Node (60–100x/mnt). Impuls menyebar ke kedua atrium → menghasilkan Gelombang P.',
        'Impuls berhenti sejenak di AV Node agar darah dari atrium sempat mengisi ventrikel → menghasilkan garis datar Interval PR.',
        'Impuls melesat cepat lewat Berkas His & Serabut Purkinje memicu kontraksi ventrikel → menghasilkan Kompleks QRS yang tajam & sempit.',
        'Aturan Emas Arah Gelombang: listrik MENUJU elektroda (+) digambar ke ATAS; MENJAUHI digambar ke BAWAH.'
      ]
    },
    {
      id: 'ch2', no: 2, title: 'Membaca Kertas EKG & Cek Kalibrasi (Wajib Langkah 1!)',
      svg: 'paper',
      summary: 'Sebelum membaca kelainan apa pun, pastikan mesin EKG tidak salah setel dan elektroda tidak tertukar.',
      points: [
        'Sumbu mendatar = WAKTU: 1 kotak kecil (1 mm) = 0,04 detik; 1 kotak besar (5 mm) = 0,20 detik; 5 kotak besar = 1 detik.',
        'Sumbu tegak = VOLTASE: 1 kotak kecil = 0,1 mV; 10 kotak kecil (2 kotak besar) = 1,0 mV.',
        'Standar baku: kecepatan 25 mm/detik dan kotak kalibrasi di tepi kiri setinggi 10 mm (2 kotak besar).',
        'Cek cepat salah pasang elektroda lengan (RA–LA terbalik): Lead aVR NORMALNYA selalu NEGATIF (P, QRS, T menghadap ke bawah). Jika aVR positif + Lead I terbalik → cek ulang elektroda!'
      ]
    },
    {
      id: 'ch3', no: 3, title: 'Anatomi Gelombang P–QRS–T & Angka Normal Wajib Hafal',
      svg: 'waves',
      summary: 'Hafalkan 4 angka ajaib ini (PR, QRS, ST, QTc) — 80% diagnosis EKG di IGD bertumpu pada keempatnya.',
      points: [
        'Gelombang P: mulus, lebar <0,12 dtk (<3 kk), tinggi <2,5 mm; positif di Lead II. (Tinggi lancip = P Pulmonale/RAE; lebar berlekuk M = P Mitrale/LAE).',
        'Interval PR: 0,12–0,20 detik (3–5 kotak kecil). <0,12 dtk + delta wave = WPW; >0,20 dtk = AV Blok!',
        'Kompleks QRS: normal sempit <0,12 detik (<3 kotak kecil). Lebar ≥0,12 dtk = RBBB/LBBB, VT, atau Hiperkalemia!',
        'Segmen ST & QTc: ST normal rata dengan garis dasar. QTc normal <450 ms (pria) / <460 ms (wanita); ≥500 ms = bahaya Torsades de Pointes!'
      ]
    },
    {
      id: 'ch4', no: 4, title: '12 Sadapan & Peta Teritori Koroner (Kamera Jantung)',
      svg: 'leads',
      summary: 'EKG 12-lead ibarat 12 kamera yang memotret jantung dari berbagai sudut untuk melacak arteri koroner mana yang tersumbat.',
      points: [
        'Inferior (II, III, aVF) → Arteri Koroner Kanan (RCA 80%). WAJIB rekam V3R–V4R sebelum memberi Nitrat/Morfin!',
        'Septal (V1–V2) & Anterior (V3–V4) → Left Anterior Descending (LAD). Bila V1–V6 + I + aVL = Ekstensif Anterior (LAD proksimal / LMCA).',
        'Lateral (I, aVL = High Lateral; V5–V6 = Low Lateral) → Left Circumflex (LCx).',
        'Posterior (ST depresi di V1–V3 → rekam V7–V9) & LMCA (ST elevasi aVR + ST depresi difus ≥6 sadapan).'
      ]
    },
    {
      id: 'ch5', no: 5, title: 'Algoritma 8-Langkah Baca EKG Anti-Panik',
      svg: 'nsr',
      summary: 'Jangan pernah langsung menebak diagnosis! Selalu urutkan 8 langkah ini dari atas ke bawah agar tidak ada kelainan terlewat.',
      points: [
        '1. Kalibrasi & Pemasangan (25 mm/s, 10 mm/mV, aVR negatif) → 2. Irama (Reguler/Ireguler? Ada P sebelum setiap QRS? Sinus?).',
        '3. Laju / HR (Reguler: 300 ÷ KB atau 1500 ÷ KK; Ireguler: jumlah QRS dalam 30 KB × 10) → 4. Aksis (Lead I & aVF).',
        '5. Gelombang P & Interval PR (3–5 kk?) → 6. QRS (Sempit <3 kk? Cek RBBB "MaRRoW" vs LBBB "WiLLiaM", LVH Sokolow-Lyon S_V1 + R_V5/6 ≥35 mm).',
        '7. Segmen ST, Gelombang T, & Q Patologis (Teritori koroner + resiprokal) → 8. QTc & Tanda Elektrolit (Peaked T vs Gelombang U).'
      ]
    },
    {
      id: 'ch6', no: 6, title: 'Pembeda Emas Ujian & IGD (STEMI, AV Blok, Kalium)',
      svg: 'stemi_vs_peri',
      summary: 'Tiga topik yang paling sering membuat koas tertukar saat jaga IGD dan ujian OSCE/UKMPPD.',
      points: [
        'STEMI vs Perikarditis: STEMI = ST elevasi KONVEKS (cembung/tombstone) sesuai teritori koroner + ST depresi resiprokal. Perikarditis = ST elevasi KONKAF (senyum) difus hampir semua lead + PR depresi!',
        'Sajak AV Blok: PR panjang tetap = Derajat 1; makin panjang lalu drop = Mobitz I (Wenckebach); PR tetap tiba-tiba drop = Mobitz II (butuh pacemaker!); P & QRS jalan sendiri-sendiri = Total AV Block (Derajat 3)!',
        'Hiperkalemia vs Hipokalemia: Hiperkalemia (K↑) = T tinggi runcing (tented) → PR panjang → QRS lebar → Sine Wave. Hipokalemia (K↓) = T datar/inversi → ST depresi → Gelombang U prominen!'
      ]
    }
  ];

  /* ── DATA: 18 PATTERNS PINK-GRID ATLAS ────────────────────────────────── */
  const PATTERNS = [
    { id: 'pt_nsr', cat: 'Sinus & SVT', urg: 'NORMAL', title: 'Normal Sinus Rhythm (NSR)', svg: 'nsr',
      ciri: 'Irama reguler · HR 60–100x/mnt · Setiap QRS didahului P normal di Lead II · PR 0,12–0,20 dtk · QRS sempit <0,12 dtk.',
      tx: 'Normal fisiologis — gunakan sebagai pembanding dasar setiap membaca EKG.' },
    { id: 'pt_sbrady', cat: 'Sinus & SVT', urg: 'WASPADA', title: 'Sinus Bradikardia', img: 'assets/flashcards/ekg_pro_sinus_brady.jpg',
      ciri: 'Irama sinus reguler (P normal diikuti QRS sempit), tetapi HR <60x/mnt (jarak R–R >5 kotak besar).',
      tx: 'Bila asimtomatik (atlet/tidur): observasi. Bila simtomatik (hipotensi/sinkop/syok): Atropin 1 mg IV tiap 3–5 mnt (maks 3 mg) → TCP / Dopamin / Epinefrin.' },
    { id: 'pt_afib', cat: 'Sinus & SVT', urg: 'WASPADA', title: 'Atrial Fibrilasi (AFib)', img: 'assets/flashcards/ekg_pro_afib.jpg',
      ciri: 'Irama IRREGULERLY IRREGULAR (jarak R–R acak) · TIDAK ada gelombang P yang jelas (garis dasar fibrilasi halus) · QRS sempit.',
      tx: 'Tidak stabil → Kardioversi sinkron 120–200 J. Stabil → Rate control (Beta-bloker / Diltiazem / Digoksin) + skor CHA2DS2-VA (ESC 2024) untuk antikoagulan!' },
    { id: 'pt_aflutter', cat: 'Sinus & SVT', urg: 'WASPADA', title: 'Atrial Flutter (Gigi Gergaji)', img: 'assets/flashcards/ekg_pro_aflutter.jpg',
      ciri: 'Gelombang flutter berbentuk gigi gergaji (sawtooth) teratur (~300x/mnt) paling jelas di II, III, aVF dengan blok konduksi (2:1 → HR ~150x/mnt, 3:1, 4:1).',
      tx: 'Tidak stabil → Kardioversi 50–100 J. Stabil → Rate control + antikoagulan sama seperti AFib (CHA2DS2-VA).' },
    { id: 'pt_psvt', cat: 'Sinus & SVT', urg: 'CITO', title: 'SVT / PSVT (AVNRT)', img: 'assets/flashcards/ekg_pro_psvt.jpg',
      ciri: 'Takikardia REGULER cepat (HR 150–250x/mnt) · QRS SEMPIT (<0,12 dtk) · Gelombang P tersembunyi/retrograd.',
      tx: 'Tidak stabil → Kardioversi 50–100 J. Stabil → Manuver Vagal (Valsalva modifikasi) → Adenosin 6 mg IV bolus kilat + flush NaCl 20 mL → ulang 12 mg.' },
    { id: 'pt_pvc', cat: 'Ventrikel', urg: 'WASPADA', title: 'PVC / VES (Ekstrasistol Ventrikel)', img: 'assets/flashcards/ekg_pro_pvc.jpg',
      ciri: 'Denyut prematur dengan QRS LEBAR aneh (≥0,12 dtk), tanpa gelombang P sebelumnya, T berlawanan arah (diskordan), diikuti jeda kompensasi.',
      tx: 'Evaluasi pencetus (hipokalemia, hipomagnesemia, iskemia/SKA, kafein). Waspada PVC multifokal / R-on-T / couplet / bigemini!' },
    { id: 'pt_vt', cat: 'Ventrikel', urg: 'CODE BLUE', title: 'Ventricular Tachycardia (VT Monomorfik)', img: 'assets/flashcards/ekg_pro_vt_mono.jpg',
      ciri: 'Takikardia REGULER cepat (HR >100–250x/mnt) dengan QRS LEBAR seragam (≥0,12 dtk) dan disosiasi AV.',
      tx: 'CEK NADI! Tanpa nadi (pVT) → DEFIBRILASI 200 J + RJP ACLS! Dengan nadi & tak stabil → Kardioversi 100 J. Dengan nadi & stabil → Amiodaron 150 mg IV / 10 mnt.' },
    { id: 'pt_vf', cat: 'Ventrikel', urg: 'CODE BLUE', title: 'Ventricular Fibrillation (VF)', img: 'assets/flashcards/ekg_pro_vf.jpg',
      ciri: 'Gelombang kacau balau tidak beraturan sama sekali — tidak tampak P, QRS, maupun T yang bisa diidentifikasi. HENTI JANTUNG!',
      tx: 'CODE BLUE SEGERA! RJP + DEFIBRILASI bifasik 200 J segera → RJP 2 mnt → Epinefrin 1 mg IV tiap 3–5 mnt → Amiodaron 300 mg IV.' },
    { id: 'pt_tdp', cat: 'Ventrikel', urg: 'CODE BLUE', title: 'Torsades de Pointes (VT Polimorfik)', img: 'assets/flashcards/ekg_pro_tdp.jpg',
      ciri: 'VT polimorfik dengan amplitudo QRS berputar naik-turun mengelilingi garis dasar (pita melintir) akibat QTc memanjang!',
      tx: 'Tanpa nadi/tak stabil → Defibrilasi! Obat lini-1 spesifik: MgSO4 2 gram IV dalam 10–15 menit + hentikan obat pemanjang QT + koreksi K+!' },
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
    { id: 'pt_stemi', cat: 'Iskemia & STEMI', urg: 'CODE BLUE', title: 'STEMI (Konveks) vs Perikarditis (Konkaf)', svg: 'stemi_vs_peri',
      ciri: 'STEMI: ST elevasi konveks ≥1 mm (≥2 mm di V2–V3) di ≥2 lead berdekatan + ST depresi resiprokal. Perikarditis: ST elevasi konkaf difus + PR depresi.',
      tx: 'STEMI: Aspirin 160–325 mg kunyah + P2Y12 + Reperfusi Primary PCI ≤90 mnt / Fibrinolisis ≤30 mnt! Perikarditis: NSAID dosis tinggi + Kolkisin.' },
    { id: 'pt_hyperk', cat: 'Elektrolit', urg: 'CODE BLUE', title: 'Hiperkalemia (Tall Peaked T)', img: 'assets/flashcards/ekg_pro_hyperk.jpg',
      ciri: 'Gelombang T tinggi runcing sempit seperti tenda (peaked/tented T), diikuti PR memanjang, P mendatar/hilang, & QRS melebar (sine wave).',
      tx: 'SEGERA STABILISASI MEMBRAN: Ca Glukonas 10% 10 mL IV pelan 3–5 mnt → Insulin Reguler 10 U IV + D40% 50 mL → Nebul Salbutamol → HD bila refrakter.' },
    { id: 'pt_hypok', cat: 'Elektrolit', urg: 'WASPADA', title: 'Hipokalemia (Gelombang U Prominen)', img: 'assets/flashcards/ekg_pro_hypok.jpg',
      ciri: 'Gelombang T mendatar/terbalik, ST depresi, dan muncul GELOMBANG U prominen setelah T (tampak seperti "QT memanjang palsu").',
      tx: 'Koreksi Kalium (KSR oral bila ringan; KCl IV drip perifer ≤10 mEq/jam & ≤40 mEq/L atau CVC bila berat) + cek & koreksi Mg2+!' }
  ];

  /* ── DATA: 14 GUIDED DRILL QUESTIONS (BASIC -> IGD) ───────────────────── */
  const DRILL_QS = [
    { id: 'dq1', lvl: 'Level 1 · Dasar', svg: 'paper', q: 'Pada kertas EKG kecepatan standar 25 mm/detik, berapa durasi waktu 1 KOTAK KECIL (1 mm) dan 1 KOTAK BESAR (5 mm)?', hint: 'Ingat: 5 kotak besar = 1 detik penuh (1,00 dtk). Bagi 5 untuk 1 kotak besar, lalu bagi 5 lagi untuk 1 kotak kecil.', opts: ['0,04 detik & 0,20 detik', '0,02 detik & 0,10 detik', '0,10 detik & 0,50 detik', '0,20 detik & 1,00 detik'], ans: 0, exp: '1 kotak kecil = 0,04 detik; 1 kotak besar (5 kotak kecil) = 0,20 detik; 5 kotak besar = 1,00 detik.' },
    { id: 'dq2', lvl: 'Level 1 · Dasar', svg: 'waves', q: 'Berapakah rentang nilai normal Interval PR dan durasi Kompleks QRS sempit pada orang dewasa?', hint: 'PR normal = 3–5 kotak kecil; QRS sempit < 3 kotak kecil.', opts: ['PR 0,12–0,20 dtk · QRS <0,12 dtk', 'PR 0,04–0,10 dtk · QRS 0,12–0,20 dtk', 'PR 0,20–0,30 dtk · QRS <0,20 dtk', 'PR 0,12–0,24 dtk · QRS <0,16 dtk'], ans: 0, exp: 'PR normal 0,12–0,20 dtk (3–5 kotak kecil). PR <0,12 dtk = pre-eksitasi (WPW), PR >0,20 dtk = AV Blok. QRS normal <0,12 dtk (<3 kotak kecil).' },
    { id: 'dq3', lvl: 'Level 1 · Dasar', svg: 'nsr', q: 'Pada irama reguler, jika jarak antara puncak R ke R berikutnya tepat 4 KOTAK BESAR, berapakah Heart Rate pasien?', hint: 'Gunakan rumus cepat: 300 dibagi jumlah kotak besar (deret 300–150–100–75–60–50).', opts: ['75 kali/menit', '60 kali/menit', '100 kali/menit', '150 kali/menit'], ans: 0, exp: '300 ÷ 4 kotak besar = 75 kali/menit (Normal Sinus Rhythm).' },
    { id: 'dq4', lvl: 'Level 1 · Dasar', svg: 'leads', q: 'Pasien nyeri dada datang dengan ST elevasi di Lead II, III, dan aVF. Teritori koroner mana yang terkena dan sadapan tambahan apa yang WAJIB direkam?', hint: 'II, III, aVF memotret dinding bawah jantung (dipasok RCA).', opts: ['Inferior (RCA) → wajib rekam V3R–V4R', 'Anterior (LAD) → wajib rekam V7–V9', 'Lateral (LCx) → wajib rekam aVR', 'Septal (LAD) → wajib rekam Lead I'], ans: 0, exp: 'II, III, aVF adalah teritori Inferior (RCA). Wajib rekam V3R–V4R untuk menyingkirkan infark RV sebelum memberi Nitrat/Morfin!' },
    { id: 'dq5', lvl: 'Level 2 · Irama', img: 'assets/flashcards/ekg_pro_afib.jpg', q: 'Irama pada strip ini tampak sangat tidak teratur (irregularly irregular) tanpa gelombang P yang jelas, QRS sempit. Diagnosis EKG ini adalah...', hint: 'Cek keteraturan R–R dan cari apakah ada gelombang P sebelum setiap QRS.', opts: ['Atrial Fibrilasi (AFib)', 'Atrial Flutter', 'Sinus Aritmia', 'PSVT (AVNRT)'], ans: 0, exp: 'AFib ditandai R–R irregularly irregular + absennya gelombang P + garis dasar fibrilasi halus.' },
    { id: 'dq6', lvl: 'Level 2 · Irama', img: 'assets/flashcards/ekg_pro_aflutter.jpg', q: 'Tampak gelombang dasar berbentuk gigi gergaji (sawtooth) teratur pada lead inferior dengan konduksi teratur. Diagnosis EKG ini adalah...', hint: 'Lihat pola gelombang atrium yang menyerupai mata gergaji (~300x/mnt).', opts: ['Atrial Flutter', 'Atrial Fibrilasi', 'Ventricular Fibrillation', 'AV Blok Derajat 1'], ans: 0, exp: 'Pola sawtooth (gigi gergaji) teratur khas Atrial Flutter (sering HR ~150x/mnt pada blok 2:1).' },
    { id: 'dq7', lvl: 'Level 2 · Irama', img: 'assets/flashcards/ekg_pro_psvt.jpg', q: 'Wanita 28 th berdebar mendadak, TD 118/76 (stabil), EKG menunjukkan takikardia reguler 180x/mnt dengan QRS sempit. Langkah tatalaksana awal yang tepat adalah...', hint: 'Pasien STABIL dengan SVT (QRS sempit reguler).', opts: ['Manuver Vagal (Valsalva modifikasi) → Adenosin 6 mg IV cepat', 'Defibrilasi 200 J segera', 'Sulfas Atropin 1 mg IV', 'Observasi tanpa intervensi'], ans: 0, exp: 'SVT stabil: Manuver Vagal dulu → bila gagal berikan Adenosin 6 mg IV bolus kilat + flush NaCl 20 mL (ulang 12 mg).' },
    { id: 'dq8', lvl: 'Level 2 · Blok', img: 'assets/flashcards/ekg_pro_avb_mobitz1.jpg', q: 'Interval PR terlihat makin memanjang bertahap hingga 1 gelombang P tidak diikuti QRS, lalu siklus berulang. Ini merupakan...', hint: '"Makin panjang, makin panjang, lalu drop" = Wenckebach!', opts: ['AV Blok Derajat 2 Mobitz I (Wenckebach)', 'AV Blok Derajat 2 Mobitz II', 'AV Blok Derajat 1', 'Total AV Block (Derajat 3)'], ans: 0, exp: 'PR progresif memanjang lalu dropped beat adalah ciri khas AV Blok Derajat 2 Tipe I (Mobitz I / Wenckebach).' },
    { id: 'dq9', lvl: 'Level 2 · Blok', img: 'assets/flashcards/ekg_pro_avb_3rd.jpg', q: 'Pria 70 th hampir pingsan, HR 36x/mnt. Gelombang P teratur sendiri dan QRS teratur pelan tanpa hubungan satu sama lain. Diagnosisnya adalah...', hint: 'Tidak ada hubungan sama sekali antara P dan QRS (disosiasi AV total).', opts: ['Total AV Block (AV Blok Derajat 3)', 'Sinus Bradikardia', 'AV Blok Derajat 1', 'Atrial Fibrilasi SVR'], ans: 0, exp: 'Disosiasi AV total (P–P teratur, R–R teratur pelan, PR selalu berubah acak) = Total AV Block → siapkan TCP/Pacemaker!' },
    { id: 'dq10', lvl: 'Level 2 · Blok', img: 'assets/flashcards/ekg_pro_wpw.jpg', q: 'EKG menunjukkan Interval PR sangat pendek (<0,12 dtk) disertai lereng landai di awal kompleks QRS (gelombang Delta). Diagnosis EKG ini adalah...', hint: 'PR pendek + gelombang Delta = jalur aksesori (berkas Kent).', opts: ['Sindrom Wolff-Parkinson-White (WPW)', 'RBBB Komplit', 'Hiperkalemia', 'AV Blok Derajat 1'], ans: 0, exp: 'Trias WPW: PR <0,12 dtk + gelombang Delta + QRS melebar. Hindari AV-nodal blocker bila disertai AFib!' },
    { id: 'dq11', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_vt_mono.jpg', q: 'Pasien tidak sadar, nadi karotis TIDAK teraba, monitor menampilkan takikardia reguler QRS lebar seragam (VT). Tindakan prioritas UTAMA adalah...', hint: 'VT tanpa nadi (pulseless VT) termasuk irama SHOCKABLE!', opts: ['RJP + Defibrilasi Bifasik 200 J segera', 'Adenosin 6 mg IV', 'Atropin 1 mg IV', 'Verapamil IV pelan'], ans: 0, exp: 'Pulseless VT (pVT) dan VF adalah irama SHOCKABLE → Defibrilasi segera + RJP kualitas tinggi (ACLS)!' },
    { id: 'dq12', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_tdp.jpg', q: 'Pasien dengan QTc 540 ms tiba-tiba mengalami takikardia polimorfik berbentuk pita berputar mengelilingi garis dasar. Obat lini-1 spesifik (bila stabil/pasca-shock) adalah...', hint: 'Nama iramanya Torsades de Pointes!', opts: ['MgSO4 2 gram IV', 'Amiodaron dosis tinggi (memanjangkan QT!)', 'Digoksin IV', 'Atropin 1 mg IV'], ans: 0, exp: 'Torsades de Pointes diatasi dengan MgSO4 2 g IV + koreksi K+ & hentikan obat pemanjang QT (defibrilasi bila tidak stabil).' },
    { id: 'dq13', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_hyperk.jpg', q: 'Pasien PGK stadium 5 datang lemas dengan K+ 7,1 mEq/L dan EKG gelombang T tinggi runcing (peaked T) serta QRS mulai melebar. Obat PERTAMA untuk melindungi jantung adalah...', hint: 'Kita butuh stabilisasi membran miokardium dalam hitungan menit!', opts: ['Kalsium Glukonas 10% 10 mL IV pelan', 'Furosemide oral', 'KCl 25 mEq drip', 'Atropin 1 mg IV'], ans: 0, exp: 'Hiperkalemia + perubahan EKG: Kalsium Glukonas 10% IV adalah langkah #1 untuk menstabilkan membran miokard segera, diikuti Insulin+D40% & Salbutamol!' },
    { id: 'dq14', lvl: 'Level 3 · IGD', img: 'assets/flashcards/ekg_pro_hypok.jpg', q: 'Pasien diare berat dengan K+ 2,4 mEq/L menunjukkan gelombang T mendatar dan gelombang tambahan menonjol tepat setelah gelombang T. Gelombang khas tersebut adalah...', hint: 'Khas pada hipokalemia berat ("No Pot, No T, but U!").', opts: ['Gelombang U prominen', 'Gelombang Delta', 'Gelombang Osborn (J-wave)', 'Gelombang Epsilon'], ans: 0, exp: 'Hipokalemia khas menampilkan T datar/inversi, ST depresi, dan Gelombang U prominen.' }
  ];

  /* ── UI STATE ───────────────────────────────────────────────────────── */
  const ui = {
    tab: 'basic', // 'basic' | 'lab' | 'atlas' | 'drill'
    activeCh: 'ch1',
    hrMode: 'reg', // 'reg' | 'irreg'
    rrSmall: 20, // 20 small boxes = 4 large boxes = 75 bpm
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

  /* ── RENDER MAIN VIEW ───────────────────────────────────────────────── */
  function renderView() {
    const st = readStore();
    const chDone = CHAPTERS.filter(c => st.chapters[c.id]).length;
    const ptDone = PATTERNS.filter(p => st.patterns[p.id]).length;
    const chPct = Math.round((chDone / CHAPTERS.length) * 100);

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-ecg-guide', 26, 'coass-ico coass-ico-lg')} Belajar Baca EKG dari Nol (Basic → Pro)</h3>
          <small>Panduan bertahap dari kertas EKG &amp; gelombang P-QRS-T, lab interaktif HR/Aksis, 18 pola EKG grid pink, sampai latihan baca IGD.</small>
        </div>
        <span class="coass-badge coass-badge-green">Dasar: ${chDone}/${CHAPTERS.length} · Atlas: ${ptDone}/${PATTERNS.length}</span>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.tab === 'basic' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="basic">1. Kurikulum Dasar (${chDone}/6)</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'lab' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="lab">2. Lab HR &amp; Aksis</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'atlas' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="atlas">3. Atlas 18 Pola EKG</button>
        <button type="button" class="coass-seg-btn ${ui.tab === 'drill' ? 'active' : ''}" data-coass-act="ecg-tab" data-tab="drill">4. Latihan Bertahap (${DRILL_QS.length})</button>
      </div>

      ${ui.tab === 'basic' ? renderBasicTab(st, chDone, chPct) : ''}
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
          <div class="coass-check-panel-title">Progres Belajar Dasar EKG</div>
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

        <div class="coass-ecg-diagram-wrap">${renderLessonSvg(cur.svg)}</div>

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
            : `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="ecg-tab" data-tab="lab">Coba Lab HR &amp; Aksis ›</button>`}
        </div>
      </article>
    `;
  }

  function renderLabTab() {
    const rrSm = Math.max(5, Math.min(45, Number(ui.rrSmall) || 20));
    const rrLg = +(rrSm / 5).toFixed(1);
    const hrReg = Math.round(1500 / rrSm);
    const hrIrreg = Math.max(20, Math.min(260, (Number(ui.qrs6Sec) || 9) * 10));
    const hrVal = ui.hrMode === 'irreg' ? hrIrreg : hrReg;
    const hrCat = hrVal < 60 ? 'Bradikardia (<60 bpm)' : (hrVal > 100 ? 'Takikardia (>100 bpm)' : 'Normal (60–100 bpm)');
    const hrTone = hrVal < 60 || hrVal > 100 ? 'coass-badge-amber' : 'coass-badge-green';

    const ax = calcAxis(ui.lead1, ui.leadAvf, ui.lead2);

    return `<div class="coass-grid-2 coass-osce-grid">
      <div class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>1. Simulator Hitung Heart Rate (HR)</b>
          <span class="coass-badge ${hrTone}">${hrVal} bpm · ${hrCat}</span>
        </div>
        <div class="coass-row-actions" style="margin-bottom:10px">
          <button type="button" class="coass-pill-btn ${ui.hrMode === 'reg' ? 'active' : ''}" data-coass-act="ecg-hrmode" data-mode="reg">Irama Reguler (1500 ÷ KK)</button>
          <button type="button" class="coass-pill-btn ${ui.hrMode === 'irreg' ? 'active' : ''}" data-coass-act="ecg-hrmode" data-mode="irreg">Irama Ireguler (6 Detik × 10)</button>
        </div>

        ${ui.hrMode === 'reg' ? `
          <div class="coass-ecg-diagram-wrap">${renderHrSimSvg(rrSm)}</div>
          <div class="coass-field" style="margin-top:8px">
            <label>Geser Jarak R–R: <b>${rrLg} Kotak Besar (${rrSm} Kotak Kecil)</b></label>
            <input type="range" min="6" max="40" step="1" class="coass-range" data-coass-ecg-inp="rrSmall" value="${rrSm}">
          </div>
          <div class="coass-result-box" style="margin-top:8px">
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
            <small>Jangan pakai rumus 300÷KB pada AFib karena jarak R–R berubah-ubah! Selalu hitung jumlah QRS dalam 6 detik (30 kotak besar) lalu kali 10.</small>
          </div>
        `}
      </div>

      <div class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>2. Simulator Aksis Jantung (Metode 2 Jempol)</b>
          <span class="coass-badge ${ax.tone === 'red' ? 'coass-badge-red' : (ax.tone === 'amber' ? 'coass-badge-amber' : 'coass-badge-green')}">${ax.deg > 0 ? `+${ax.deg}°` : `${ax.deg}°`}</span>
        </div>
        <div class="coass-ecg-axis-wrap">
          ${renderAxisSvg(ax.deg, ax.tone)}
          <div class="coass-ecg-axis-ctrl">
            <div class="coass-field"><label>Arah QRS di Lead I (Jempol Kiri)</label>
              <div class="coass-row-actions">
                <button type="button" class="coass-pill-btn ${ui.lead1 === 'pos' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead1" data-val="pos">Positif (↑)</button>
                <button type="button" class="coass-pill-btn ${ui.lead1 === 'neg' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead1" data-val="neg">Negatif (↓)</button>
              </div>
            </div>
            <div class="coass-field"><label>Arah QRS di Lead aVF (Jempol Kanan)</label>
              <div class="coass-row-actions">
                <button type="button" class="coass-pill-btn ${ui.leadAvf === 'pos' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="leadAvf" data-val="pos">Positif (↑)</button>
                <button type="button" class="coass-pill-btn ${ui.leadAvf === 'neg' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="leadAvf" data-val="neg">Negatif (↓)</button>
              </div>
            </div>
            ${ui.lead1 === 'pos' && ui.leadAvf === 'neg' ? `<div class="coass-field"><label>Penentu Batas (-30°): Arah QRS Lead II</label>
              <div class="coass-row-actions">
                <button type="button" class="coass-pill-btn ${ui.lead2 === 'pos' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead2" data-val="pos">Lead II Positif (↑)</button>
                <button type="button" class="coass-pill-btn ${ui.lead2 === 'neg' ? 'active' : ''}" data-coass-act="ecg-axis" data-lead="lead2" data-val="neg">Lead II Negatif (↓)</button>
              </div>
            </div>` : ''}
          </div>
        </div>
        <div class="${ax.tone === 'red' ? 'coass-alert-red' : (ax.tone === 'amber' ? 'coass-alert-amber' : 'coass-result-box')}" style="margin-top:8px">
          <b>${esc(ax.label)}</b><br><small>${esc(ax.detail)}</small>
        </div>
      </div>
    </div>`;
  }

  function renderAtlasTab(st) {
    const cats = ['ALL', ...new Set(PATTERNS.map(p => p.cat))];
    const list = PATTERNS.filter(p => ui.atlasCat === 'ALL' || p.cat === ui.atlasCat);
    return `
      <div class="coass-study-bar" style="margin-bottom:10px">
        <div class="coass-study-bar-top">
          <div class="coass-study-prog-meta">${duo('study-lab-brain', 16)} <span>18 Pola EKG Grid Pink — Aktifkan Mode Hafalan untuk latihan membaca strip tanpa bocoran!</span></div>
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
          return `<article class="coass-spot-card ${isM ? 'is-mastered' : ''}">
            <div class="coass-spot-art">
              ${p.img
                ? `<img class="coass-ecg-strip-img" src="${esc(p.img)}" alt="${esc(p.title)}" loading="lazy">`
                : renderLessonSvg(p.svg)}
            </div>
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

  function renderDrillTab(st) {
    const q = DRILL_QS[ui.drillIdx % DRILL_QS.length];
    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:10px">
        <div>
          <span class="coass-badge coass-badge-blue">${esc(q.lvl)}</span>
          <b style="margin-left:6px">Soal ${(ui.drillIdx % DRILL_QS.length) + 1} / ${DRILL_QS.length}</b>
        </div>
        <span class="coass-badge coass-badge-green">Skor Latihan: ${st.quizCorrect}/${st.quizTotal}</span>
      </div>

      <div class="coass-ecg-diagram-wrap" style="margin-bottom:10px">
        ${q.img ? `<img class="coass-ecg-strip-img is-drill" src="${esc(q.img)}" alt="Strip EKG Latihan">` : renderLessonSvg(q.svg)}
      </div>

      <div style="font-size:14px;font-weight:800;line-height:1.5;margin-bottom:8px">${esc(q.q)}</div>

      ${ui.drillPicked === null ? `<div style="margin-bottom:10px">
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ecg-drill-hint">${ui.drillHint ? 'Sembunyikan Petunjuk' : 'Lihat Petunjuk 8-Langkah'}</button>
        ${ui.drillHint ? `<div class="coass-alert-amber" style="margin-top:6px;font-size:12.5px"><b>Petunjuk:</b> ${esc(q.hint)}</div>` : ''}
      </div>` : ''}

      <div class="coass-spot-opts">
        ${q.opts.map((opt, idx) => {
          const picked = ui.drillPicked !== null;
          const cls = picked ? (idx === q.ans ? 'is-ok' : (idx === ui.drillPicked ? 'is-bad' : '')) : '';
          return `<button type="button" class="coass-spot-opt ${cls}" data-coass-act="ecg-drill-ans" data-idx="${idx}" ${picked ? 'disabled' : ''}>${esc(opt)}</button>`;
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

  /* ── ACTION / INPUT HANDLERS ────────────────────────────────────────── */
  function handleAction(act, btn, rerender) {
    if (act === 'ecg-tab') {
      const t = btn.dataset.tab;
      if (['basic', 'lab', 'atlas', 'drill'].includes(t)) ui.tab = t;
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
    if (act === 'ecg-hrmode') { ui.hrMode = btn.dataset.mode === 'irreg' ? 'irreg' : 'reg'; rerender(); return true; }
    if (act === 'ecg-axis') {
      const ld = btn.dataset.lead, v = btn.dataset.val;
      if (['lead1', 'leadAvf', 'lead2'].includes(ld) && ['pos', 'neg'].includes(v)) ui[ld] = v;
      rerender();
      return true;
    }
    if (act === 'ecg-atlas-cat') { ui.atlasCat = btn.dataset.cat || 'ALL'; rerender(); return true; }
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
    ui[key] = Number(el.value) || ui[key];
    rerender();
    const next = document.querySelector(`[data-coass-ecg-inp="${key}"]`);
    if (next) next.focus();
    return true;
  }

  window.CLINED_COASS_ECG_GUIDE = {
    CHAPTERS,
    PATTERNS,
    DRILL_QS,
    calcAxis,
    renderView,
    handleAction,
    handleInput
  };
})();
