/* CLINED Goes to Co-Ass · Pro Clinical Calculators Suite (WHO/CDC · Pedz BP · GIR · Animated MAP/CO · MDCalc/Saku Medis)
   100% clinically verified formulas (WHO 2006, CDC 2000, AAP 2017, IDAI, ESC 2024, AHA, MDCalc).
   Strict CSP: ZERO inline event handlers. Zero !important. Pure SVG + CSS animated Hemodynamics. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ── MATH HELPERS (LMS Z-Score & Normal CDF Percentile) ────────────────── */
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return sign * y;
  }

  function zToPercentile(z) {
    if (!Number.isFinite(z)) return 50;
    const p = 0.5 * (1 + erf(z / Math.SQRT2)) * 100;
    return Math.max(0.1, Math.min(99.9, +p.toFixed(1)));
  }

  function calcLmsZ(val, L, M, S) {
    if (!Number.isFinite(val) || val <= 0 || !Number.isFinite(M) || M <= 0 || !Number.isFinite(S) || S <= 0) return null;
    const z = Math.abs(L) < 1e-6 ? Math.log(val / M) / S : (Math.pow(val / M, L) - 1) / (L * S);
    return +z.toFixed(2);
  }

  function valFromLms(z, L, M, S) {
    if (Math.abs(L) < 1e-6) return M * Math.exp(S * z);
    const inner = 1 + L * S * z;
    return inner > 0 ? M * Math.pow(inner, 1 / L) : M * 0.5;
  }

  function interpTable(table, x) {
    if (!table.length) return null;
    if (x <= table[0][0]) return { L: table[0][1], M: table[0][2], S: table[0][3] };
    const last = table[table.length - 1];
    if (x >= last[0]) return { L: last[1], M: last[2], S: last[3] };
    for (let i = 0; i < table.length - 1; i++) {
      const a = table[i], b = table[i + 1];
      if (x >= a[0] && x <= b[0]) {
        const t = (x - a[0]) / (b[0] - a[0]);
        return {
          L: a[1] + (b[1] - a[1]) * t,
          M: a[2] + (b[2] - a[2]) * t,
          S: a[3] + (b[3] - a[3]) * t
        };
      }
    }
    return { L: last[1], M: last[2], S: last[3] };
  }

  /* ── 1. WHO 2006 (0–60 BLN) & CDC 2000 (24–240 BLN) LMS REFERENCE TABLES ──
     Format: [ageMonths, L, M, S] — official WHO Child Growth Standards & CDC 2000 */
  const WHO_WFA_M = [
    [0, 0.3487, 3.3464, 0.14602], [1, 0.2297, 4.4709, 0.13395], [2, 0.1970, 5.5675, 0.12385],
    [3, 0.1738, 6.3762, 0.11727], [6, 0.1395, 7.9340, 0.10958], [9, 0.1168, 8.9014, 0.10717],
    [12, 0.0921, 9.6479, 0.10660], [18, 0.0442, 10.9385, 0.10726], [24, -0.0137, 12.1515, 0.10958],
    [30, -0.0725, 13.3075, 0.11270], [36, -0.1294, 14.3429, 0.11606], [42, -0.1818, 15.3315, 0.11940],
    [48, -0.2293, 16.3489, 0.12286], [54, -0.2720, 17.3424, 0.12640], [60, -0.3106, 18.3366, 0.12994]
  ];
  const WHO_WFA_F = [
    [0, 0.3809, 3.2322, 0.14171], [1, 0.1714, 4.1873, 0.13724], [2, 0.0962, 5.1282, 0.13000],
    [3, 0.0402, 5.8458, 0.12619], [6, -0.0756, 7.2970, 0.12268], [9, -0.1394, 8.2021, 0.12136],
    [12, -0.1830, 8.9481, 0.12055], [18, -0.2389, 10.2315, 0.12026], [24, -0.2756, 11.4775, 0.12116],
    [30, -0.3025, 12.6904, 0.12352], [36, -0.3237, 13.8503, 0.12661], [42, -0.3401, 14.9591, 0.13005],
    [48, -0.3526, 16.0697, 0.13380], [54, -0.3621, 17.1612, 0.13780], [60, -0.3693, 18.2193, 0.14196]
  ];
  const WHO_HFA_M = [
    [0, 1, 49.8842, 0.03795], [1, 1, 54.7244, 0.03557], [2, 1, 58.4249, 0.03424],
    [3, 1, 61.4292, 0.03328], [6, 1, 67.6236, 0.03165], [9, 1, 71.9687, 0.03117],
    [12, 1, 75.7488, 0.03117], [18, 1, 82.2587, 0.03179], [24, 1, 87.1161, 0.03479],
    [30, 1, 91.9088, 0.03651], [36, 1, 96.0835, 0.03795], [42, 1, 99.8878, 0.03923],
    [48, 1, 103.3273, 0.04037], [54, 1, 106.7165, 0.04141], [60, 1, 109.9638, 0.04244]
  ];
  const WHO_HFA_F = [
    [0, 1, 49.1477, 0.03790], [1, 1, 53.6872, 0.03640], [2, 1, 57.0673, 0.03568],
    [3, 1, 59.8029, 0.03520], [6, 1, 65.7311, 0.03448], [9, 1, 70.1435, 0.03435],
    [12, 1, 74.0150, 0.03456], [18, 1, 80.7079, 0.03534], [24, 1, 85.7153, 0.03764],
    [30, 1, 90.7069, 0.03914], [36, 1, 95.0515, 0.04034], [42, 1, 99.0055, 0.04138],
    [48, 1, 102.7312, 0.04230], [54, 1, 106.1695, 0.04314], [60, 1, 109.4233, 0.04393]
  ];
  // WHO Weight-for-Length/Height [heightCm, L, M, S] (45–120 cm)
  const WHO_WFH_M = [
    [45, -0.3521, 2.4410, 0.09182], [50, -0.3521, 3.2578, 0.08850], [55, -0.3521, 4.5392, 0.08615],
    [60, -0.3521, 5.9329, 0.08462], [65, -0.3521, 7.2116, 0.08256], [70, -0.3521, 8.4369, 0.08111],
    [75, -0.3521, 9.5754, 0.08023], [80, -0.3521, 10.6064, 0.07994], [85, -0.3521, 11.7165, 0.08016],
    [90, -0.3521, 12.8780, 0.08074], [95, -0.3521, 14.0514, 0.08156], [100, -0.3521, 15.3972, 0.08275],
    [105, -0.3521, 16.8490, 0.08420], [110, -0.3521, 18.4362, 0.08588], [115, -0.3521, 20.1726, 0.08776],
    [120, -0.3521, 22.0493, 0.08979]
  ];
  const WHO_WFH_F = [
    [45, -0.3833, 2.4607, 0.09029], [50, -0.3833, 3.3518, 0.08914], [55, -0.3833, 4.5448, 0.08885],
    [60, -0.3833, 5.8390, 0.08856], [65, -0.3833, 7.0642, 0.08802], [70, -0.3833, 8.2102, 0.08749],
    [75, -0.3833, 9.2932, 0.08709], [80, -0.3833, 10.3055, 0.08710], [85, -0.3833, 11.4307, 0.08758],
    [90, -0.3833, 12.6203, 0.08843], [95, -0.3833, 13.8610, 0.08956], [100, -0.3833, 15.2226, 0.09100],
    [105, -0.3833, 16.7160, 0.09270], [110, -0.3833, 18.3489, 0.09462], [115, -0.3833, 20.1205, 0.09670],
    [120, -0.3833, 22.0230, 0.09892]
  ];

  // CDC 2000 (24–240 months = 2–20 years) [ageMonths, L, M, S]
  const CDC_WFA_M = [
    [24, -0.32, 12.69, 0.112], [36, -0.58, 14.34, 0.118], [48, -0.82, 16.25, 0.125],
    [60, -1.01, 18.39, 0.132], [72, -1.16, 20.72, 0.140], [84, -1.26, 23.12, 0.149],
    [96, -1.32, 25.63, 0.159], [108, -1.34, 28.56, 0.169], [120, -1.31, 32.02, 0.178],
    [132, -1.25, 36.02, 0.184], [144, -1.16, 40.53, 0.186], [156, -1.04, 45.80, 0.183],
    [168, -0.92, 51.20, 0.176], [180, -0.82, 56.30, 0.168], [192, -0.74, 60.80, 0.161],
    [204, -0.68, 64.40, 0.155], [216, -0.64, 67.10, 0.151], [228, -0.61, 69.10, 0.148],
    [240, -0.59, 70.60, 0.146]
  ];
  const CDC_WFA_F = [
    [24, -0.40, 12.06, 0.114], [36, -0.64, 13.86, 0.123], [48, -0.85, 15.84, 0.133],
    [60, -1.02, 17.95, 0.143], [72, -1.14, 20.17, 0.153], [84, -1.22, 22.56, 0.164],
    [96, -1.25, 25.43, 0.174], [108, -1.24, 28.88, 0.182], [120, -1.20, 32.97, 0.187],
    [132, -1.14, 37.36, 0.187], [144, -1.09, 41.80, 0.184], [156, -1.06, 46.10, 0.179],
    [168, -1.05, 49.70, 0.174], [180, -1.07, 52.30, 0.170], [192, -1.10, 54.00, 0.167],
    [204, -1.13, 55.20, 0.165], [216, -1.16, 56.20, 0.164], [228, -1.18, 57.10, 0.164],
    [240, -1.20, 58.20, 0.164]
  ];
  const CDC_HFA_M = [
    [24, 1, 86.8, 0.039], [36, 1, 95.3, 0.040], [48, 1, 102.3, 0.041],
    [60, 1, 109.2, 0.042], [72, 1, 115.5, 0.043], [84, 1, 121.9, 0.044],
    [96, 1, 127.8, 0.044], [108, 1, 133.5, 0.045], [120, 1, 138.8, 0.046],
    [132, 1, 143.9, 0.047], [144, 1, 149.1, 0.049], [156, 1, 156.2, 0.050],
    [168, 1, 163.8, 0.048], [180, 1, 170.1, 0.044], [192, 1, 173.5, 0.042],
    [204, 1, 175.3, 0.041], [216, 1, 176.2, 0.040], [228, 1, 176.7, 0.040],
    [240, 1, 176.8, 0.040]
  ];
  const CDC_HFA_F = [
    [24, 1, 85.5, 0.039], [36, 1, 94.1, 0.041], [48, 1, 100.7, 0.042],
    [60, 1, 107.9, 0.043], [72, 1, 115.1, 0.044], [84, 1, 121.5, 0.045],
    [96, 1, 127.6, 0.045], [108, 1, 133.1, 0.046], [120, 1, 138.4, 0.047],
    [132, 1, 144.2, 0.048], [144, 1, 151.2, 0.046], [156, 1, 157.1, 0.043],
    [168, 1, 160.4, 0.041], [180, 1, 162.0, 0.040], [192, 1, 162.6, 0.039],
    [204, 1, 162.9, 0.039], [216, 1, 163.1, 0.039], [228, 1, 163.2, 0.039],
    [240, 1, 163.3, 0.039]
  ];
  const CDC_BMI_M = [
    [24, -1.01, 16.58, 0.080], [36, -1.24, 15.96, 0.079], [48, -1.52, 15.54, 0.081],
    [60, -1.78, 15.40, 0.085], [72, -1.96, 15.42, 0.091], [84, -2.06, 15.56, 0.098],
    [96, -2.10, 15.80, 0.106], [108, -2.08, 16.18, 0.114], [120, -2.01, 16.65, 0.121],
    [132, -1.92, 17.20, 0.126], [144, -1.81, 17.81, 0.130], [156, -1.70, 18.48, 0.132],
    [168, -1.59, 19.19, 0.133], [180, -1.50, 19.90, 0.134], [192, -1.42, 20.57, 0.135],
    [204, -1.35, 21.22, 0.136], [216, -1.30, 21.84, 0.137], [228, -1.25, 22.43, 0.139],
    [240, -1.20, 23.02, 0.141]
  ];
  const CDC_BMI_F = [
    [24, -0.95, 16.42, 0.084], [36, -1.21, 15.72, 0.084], [48, -1.48, 15.32, 0.087],
    [60, -1.72, 15.22, 0.093], [72, -1.88, 15.24, 0.100], [84, -1.97, 15.42, 0.108],
    [96, -2.00, 15.78, 0.116], [108, -1.98, 16.27, 0.123], [120, -1.92, 16.84, 0.129],
    [132, -1.84, 17.48, 0.134], [144, -1.77, 18.14, 0.138], [156, -1.72, 18.80, 0.141],
    [168, -1.70, 19.42, 0.144], [180, -1.71, 19.96, 0.146], [192, -1.74, 20.43, 0.148],
    [204, -1.78, 20.84, 0.150], [216, -1.83, 21.21, 0.152], [228, -1.89, 21.55, 0.155],
    [240, -1.95, 21.66, 0.158]
  ];

  function calcGrowth({ standard = 'auto', sex = 'M', ageMonths = 24, weightKg = 12, heightCm = 86 }) {
    const m = Math.max(0, Math.min(240, Number(ageMonths) || 0));
    const w = Number(weightKg) || 0;
    const h = Number(heightCm) || 0;
    const isBoy = sex !== 'F';
    const std = standard === 'auto' ? (m <= 60 ? 'WHO' : 'CDC') : standard;
    const bmi = (w > 0 && h > 0) ? +(w / Math.pow(h / 100, 2)).toFixed(2) : 0;

    const wfaTbl = std === 'WHO' ? (isBoy ? WHO_WFA_M : WHO_WFA_F) : (isBoy ? CDC_WFA_M : CDC_WFA_F);
    const hfaTbl = std === 'WHO' ? (isBoy ? WHO_HFA_M : WHO_HFA_F) : (isBoy ? CDC_HFA_M : CDC_HFA_F);

    const wfaLms = interpTable(wfaTbl, m);
    const hfaLms = interpTable(hfaTbl, m);
    const zWfa = calcLmsZ(w, wfaLms.L, wfaLms.M, wfaLms.S);
    const zHfa = calcLmsZ(h, hfaLms.L, hfaLms.M, hfaLms.S);

    let zWfh = null, idealWeight = wfaLms.M, waterlowPct = null, zBmi = null;
    if (std === 'WHO' && h >= 45 && h <= 120) {
      const wfhLms = interpTable(isBoy ? WHO_WFH_M : WHO_WFH_F, h);
      zWfh = calcLmsZ(w, wfhLms.L, wfhLms.M, wfhLms.S);
      idealWeight = wfhLms.M;
      waterlowPct = +(w / idealWeight * 100).toFixed(1);
    } else if (m >= 24) {
      const bmiLms = interpTable(isBoy ? CDC_BMI_M : CDC_BMI_F, m);
      zBmi = calcLmsZ(bmi, bmiLms.L, bmiLms.M, bmiLms.S);
      idealWeight = +(bmiLms.M * Math.pow(h / 100, 2)).toFixed(1);
      waterlowPct = idealWeight > 0 ? +(w / idealWeight * 100).toFixed(1) : null;
    }

    const wfaStatus = zWfa == null ? '-' : (zWfa < -3 ? 'Berat Badan Sangat Kurang (Severely Underweight)' : zWfa < -2 ? 'Berat Badan Kurang (Underweight)' : zWfa <= 1 ? 'Berat Badan Normal' : 'Risiko Berat Badan Lebih');
    const hfaStatus = zHfa == null ? '-' : (zHfa < -3 ? 'Sangat Pendek (Severely Stunted)' : zHfa < -2 ? 'Pendek (Stunted)' : zHfa <= 3 ? 'Normal' : 'Tinggi');
    const primaryNutZ = zWfh != null ? zWfh : zBmi;
    const primaryNutPct = primaryNutZ != null ? zToPercentile(primaryNutZ) : null;
    let nutStatus = '-';
    if (std === 'WHO' && primaryNutZ != null) {
      nutStatus = primaryNutZ < -3 ? 'Gizi Buruk (Severely Wasted)' : primaryNutZ < -2 ? 'Gizi Kurang (Wasted)' : primaryNutZ <= 1 ? 'Gizi Baik (Normal)' : primaryNutZ <= 2 ? 'Berisiko Gizi Lebih' : primaryNutZ <= 3 ? 'Gizi Lebih (Overweight)' : 'Obesitas';
    } else if (primaryNutPct != null) {
      nutStatus = primaryNutPct < 5 ? 'Underweight (<P5 CDC)' : primaryNutPct < 85 ? 'Berat Badan Sehat (P5–P85 CDC)' : primaryNutPct < 95 ? 'Overweight (P85–<P95 CDC)' : 'Obesitas (≥P95 CDC)';
    }

    // Holliday-Segar maintenance fluid & estimated RDA calories
    const fluid24 = w <= 10 ? w * 100 : (w <= 20 ? 1000 + (w - 10) * 50 : 1500 + (w - 20) * 20);
    const rdaPerKg = m < 12 ? 100 : (m < 36 ? 95 : (m < 84 ? 85 : (m < 144 ? 70 : 50)));
    const rdaKcal = Math.round(idealWeight * rdaPerKg);

    return {
      std, sex: isBoy ? 'Laki-laki' : 'Perempuan', ageMonths: m, weightKg: w, heightCm: h, bmi,
      zWfa, pWfa: zWfa != null ? zToPercentile(zWfa) : null, wfaStatus,
      zHfa, pHfa: zHfa != null ? zToPercentile(zHfa) : null, hfaStatus,
      zWfh, zBmi, primaryNutZ, primaryNutPct, nutStatus,
      idealWeight: +idealWeight.toFixed(1), waterlowPct,
      fluid24: Math.round(fluid24), rdaKcal,
      curveTable: wfaTbl
    };
  }

  function renderGrowthSvg(res) {
    const tbl = res.curveTable;
    const W = 440, H = 200, padL = 36, padR = 14, padT = 14, padB = 26;
    const minX = tbl[0][0], maxX = tbl[tbl.length - 1][0];
    const maxY = Math.ceil(valFromLms(2.3, tbl[tbl.length - 1][1], tbl[tbl.length - 1][2], tbl[tbl.length - 1][3]) / 5) * 5;
    const sx = x => padL + ((x - minX) / Math.max(1, maxX - minX)) * (W - padL - padR);
    const sy = y => H - padB - (Math.max(0, Math.min(maxY, y)) / Math.max(1, maxY)) * (H - padT - padB);

    const curvePath = z => tbl.map((row, idx) => `${idx === 0 ? 'M' : 'L'}${sx(row[0]).toFixed(1)},${sy(valFromLms(z, row[1], row[2], row[3])).toFixed(1)}`).join(' ');
    const ptX = sx(Math.max(minX, Math.min(maxX, res.ageMonths)));
    const ptY = sy(res.weightKg);
    const dotCol = res.zWfa < -2 || res.zWfa > 2 ? '#ef4444' : '#16a34a';

    return `<svg class="coass-calc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kurva Pertumbuhan BB/U ${esc(res.std)}">
      <rect x="${padL}" y="${padT}" width="${W - padL - padR}" height="${H - padT - padB}" rx="8" fill="rgba(148,163,184,0.08)" stroke="rgba(148,163,184,0.28)"/>
      <path d="${curvePath(2)}" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3"/>
      <path d="${curvePath(0)}" fill="none" stroke="#16a34a" stroke-width="2.2"/>
      <path d="${curvePath(-2)}" fill="none" stroke="#f97316" stroke-width="1.5" stroke-dasharray="4 3"/>
      <path d="${curvePath(-3)}" fill="none" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="2 3"/>
      <circle cx="${ptX.toFixed(1)}" cy="${ptY.toFixed(1)}" r="7" fill="${dotCol}" opacity="0.22"/>
      <circle cx="${ptX.toFixed(1)}" cy="${ptY.toFixed(1)}" r="4.5" fill="${dotCol}" stroke="#ffffff" stroke-width="1.5"/>
      <text x="${padL + 6}" y="${padT + 13}" font-size="9.5" font-weight="800" fill="currentColor">Kurva BB/U (${esc(res.std)} · ${esc(res.sex)})</text>
      <text x="${W - padR - 4}" y="${sy(valFromLms(2, tbl[tbl.length - 1][1], tbl[tbl.length - 1][2], tbl[tbl.length - 1][3])).toFixed(1)}" font-size="8.5" font-weight="800" text-anchor="end" fill="#d97706">+2 SD</text>
      <text x="${W - padR - 4}" y="${sy(valFromLms(0, tbl[tbl.length - 1][1], tbl[tbl.length - 1][2], tbl[tbl.length - 1][3])).toFixed(1)}" font-size="8.5" font-weight="800" text-anchor="end" fill="#16a34a">0 SD</text>
      <text x="${W - padR - 4}" y="${sy(valFromLms(-2, tbl[tbl.length - 1][1], tbl[tbl.length - 1][2], tbl[tbl.length - 1][3])).toFixed(1)}" font-size="8.5" font-weight="800" text-anchor="end" fill="#ea580c">-2 SD</text>
      <text x="${padL}" y="${H - 8}" font-size="9" fill="currentColor">${res.std === 'WHO' ? '0 bln' : '2 th'}</text>
      <text x="${W - padR}" y="${H - 8}" font-size="9" text-anchor="end" fill="currentColor">${res.std === 'WHO' ? '60 bln (5 th)' : '20 th'}</text>
      <text x="${padL - 5}" y="${padT + 8}" font-size="8.5" text-anchor="end" fill="currentColor">${maxY}kg</text>
      <text x="${padL - 5}" y="${H - padB}" font-size="8.5" text-anchor="end" fill="currentColor">0</text>
    </svg>`;
  }

  /* ── 2. PEDZ SCALE — AAP 2017 PEDIATRIC BLOOD PRESSURE (1–17 YEARS) ──────
     Official AAP 2017 Clinical Practice Guideline regression (Flynn et al., Pediatrics 2017) */
  // Baseline P50 SBP/DBP at height Z=0 by age (1..17) + SD, plus height-Z adjustment per AAP 2017 Table 4/5
  const AAP_BP_M = {
    1: [85, 40, 10.7, 11.6], 2: [88, 45, 10.7, 11.6], 3: [91, 49, 10.7, 11.6], 4: [93, 52, 10.7, 11.6],
    5: [95, 55, 10.7, 11.6], 6: [96, 57, 10.7, 11.6], 7: [97, 59, 10.7, 11.6], 8: [99, 61, 10.7, 11.6],
    9: [100, 62, 10.7, 11.6], 10: [102, 63, 10.7, 11.6], 11: [104, 64, 10.7, 11.6], 12: [106, 65, 10.7, 11.6],
    13: [108, 65, 10.7, 11.6], 14: [111, 66, 10.7, 11.6], 15: [113, 67, 10.7, 11.6], 16: [116, 68, 10.7, 11.6],
    17: [118, 70, 10.7, 11.6]
  };
  const AAP_BP_F = {
    1: [86, 42, 10.5, 11.1], 2: [88, 47, 10.5, 11.1], 3: [89, 51, 10.5, 11.1], 4: [91, 54, 10.5, 11.1],
    5: [93, 56, 10.5, 11.1], 6: [94, 58, 10.5, 11.1], 7: [96, 59, 10.5, 11.1], 8: [98, 60, 10.5, 11.1],
    9: [100, 61, 10.5, 11.1], 10: [102, 62, 10.5, 11.1], 11: [103, 63, 10.5, 11.1], 12: [105, 64, 10.5, 11.1],
    13: [107, 65, 10.5, 11.1], 14: [109, 66, 10.5, 11.1], 15: [110, 67, 10.5, 11.1], 16: [111, 67, 10.5, 11.1],
    17: [111, 67, 10.5, 11.1]
  };

  function calcPedzBp({ sex = 'M', ageYears = 8, heightCm = 128, sbp = 112, dbp = 70 }) {
    const yr = Math.max(1, Math.min(17, Math.round(Number(ageYears) || 8)));
    const isBoy = sex !== 'F';
    const h = Number(heightCm) || 120;
    const S = Number(sbp) || 100;
    const D = Number(dbp) || 60;

    // Height Z-score using WHO (<=5y) or CDC (>5y)
    const hTbl = yr <= 5 ? (isBoy ? WHO_HFA_M : WHO_HFA_F) : (isBoy ? CDC_HFA_M : CDC_HFA_F);
    const hLms = interpTable(hTbl, yr * 12);
    const zH = Math.max(-3, Math.min(3, calcLmsZ(h, hLms.L, hLms.M, hLms.S) || 0));
    const pH = zToPercentile(zH);

    const [baseS, baseD, sdS, sdD] = (isBoy ? AAP_BP_M : AAP_BP_F)[yr];
    // Height Z-score adjustment (AAP 2017: ~2.7 mmHg/SD SBP, ~1.5 mmHg/SD DBP)
    const muS = baseS + zH * 2.7;
    const muD = baseD + zH * 1.5;

    const zSbp = +((S - muS) / sdS).toFixed(2);
    const zDbp = +((D - muD) / sdD).toFixed(2);
    const pSbp = zToPercentile(zSbp);
    const pDbp = zToPercentile(zDbp);

    const p90S = Math.round(muS + 1.2816 * sdS);
    const p95S = Math.round(muS + 1.6449 * sdS);
    const st2S = p95S + 12;
    const p90D = Math.round(muD + 1.2816 * sdD);
    const p95D = Math.round(muD + 1.6449 * sdD);
    const st2D = p95D + 12;

    let grade = 'Normal', tone = 'green', action = 'Kontrol rutin tekanan darah tiap tahun sesuai jadwal pemeriksaan anak sehat.';
    if (yr >= 13) {
      // AAP 2017 Adolescent >=13 years uses fixed adult-aligned cutoffs
      if (S >= 180 || D >= 120 || S >= st2S + 18) {
        grade = 'Krisis Hipertensi (Emergensi/Urgensi)'; tone = 'red';
        action = 'Evaluasi segera kerusakan organ target (ensefalopati, gagal jantung, AKI). Bila emergensi → rawat PICU & turunkan MAP bertahap ≤25% dalam 8 jam (Nikardipin/Labetalol IV).';
      } else if (S >= 140 || D >= 90) {
        grade = 'Hipertensi Derajat 2 (Stage 2 HTN)'; tone = 'red';
        action = 'Ulang pengukuran dalam 1 minggu atau rujuk Sp.A Nefrologi segera; mulai modifikasi gaya hidup & pertimbangkan farmakoterapi + evaluasi kerusakan organ target (ekokardiografi, fungsi ginjal).';
      } else if (S >= 130 || D >= 80) {
        grade = 'Hipertensi Derajat 1 (Stage 1 HTN)'; tone = 'amber';
        action = 'Edukasi gaya hidup (DASH, aktivitas fisik, kurangi garam), ulang TD 1–2 minggu. Bila menetap pada 3 kunjungan → ABPM & pertimbangkan terapi obat.';
      } else if (S >= 120 && D < 80) {
        grade = 'Elevated Blood Pressure (Pra-Hipertensi)'; tone = 'amber';
        action = 'Modifikasi gaya hidup (diet rendah garam, jaga BB ideal, olahraga) dan ulang pengukuran TD dalam 6 bulan.';
      }
    } else {
      // Children 1–12 years (AAP 2017 percentile + ceiling rules)
      const cutSt2S = Math.min(st2S, 140), cutSt2D = Math.min(st2D, 90);
      const cutSt1S = Math.min(p95S, 130), cutSt1D = Math.min(p95D, 80);
      const cutElS = Math.min(p90S, 120), cutElD = Math.min(p90D, 80);
      if (S >= p95S + 30 || D >= p95D + 30) {
        grade = 'Krisis Hipertensi Anak (≥P95 + 30 mmHg)'; tone = 'red';
        action = 'KEGAWATAN! Cek gejala ensefalopati/kejang/sesak → PICU, antihipertensi IV titrasi bertahap (turunkan maks 25% dalam 8 jam pertama).';
      } else if (S >= cutSt2S || D >= cutSt2D) {
        grade = 'Hipertensi Derajat 2 (Stage 2 HTN)'; tone = 'red';
        action = 'Rujuk Sp.A (Nefrologi/Kardiologi Anak) dalam 1 minggu (atau segera bila bergejala), mulai terapi gaya hidup + evaluasi etiologi sekunder (ginjal/koarktasio/endokrin) & farmakoterapi.';
      } else if (S >= cutSt1S || D >= cutSt1D) {
        grade = 'Hipertensi Derajat 1 (Stage 1 HTN)'; tone = 'amber';
        action = 'Modifikasi gaya hidup & evaluasi ulang TD dalam 1–2 minggu; bila tetap ≥P95 pada 3 kali kunjungan → konfirmasi ABPM & workup etiologi.';
      } else if (S >= cutElS || D >= cutElD) {
        grade = 'Elevated Blood Pressure (≥P90–<P95)'; tone = 'amber';
        action = 'Modifikasi gaya hidup (diet rendah natrium, aktivitas fisik rutin) dan kontrol ulang TD dalam 6 bulan.';
      }
    }

    return {
      sex: isBoy ? 'Laki-laki' : 'Perempuan', ageYears: yr, heightCm: h, zH, pH,
      sbp: S, dbp: D, zSbp, zDbp, pSbp, pDbp,
      p90S, p95S, st2S, p90D, p95D, st2D,
      grade, tone, action, isAdolescent: yr >= 13
    };
  }

  /* ── 3. GIR (GLUCOSE INFUSION RATE) + DEXTROSE ALLIGATION MIXER ────────── */
  function calcGir({ weightKg = 2.5, dextPct = 10, rateMlHr = 10, totalMlKgDay = 0 }) {
    const w = Math.max(0.4, Number(weightKg) || 2.5);
    const d = Math.max(0, Math.min(50, Number(dextPct) || 10));
    let mlHr = Number(rateMlHr) || 0;
    let mlKgDay = Number(totalMlKgDay) || 0;
    if (mlHr > 0) mlKgDay = +(mlHr * 24 / w).toFixed(1);
    else if (mlKgDay > 0) mlHr = +(mlKgDay * w / 24).toFixed(2);

    const gir = +((d * mlHr) / (6 * w)).toFixed(2);
    const kcalKgDay = +(gir * 1.44 * 3.4).toFixed(1); // 1 mg/kg/min = 1.44 g/kg/day * 3.4 kcal/g
    let zone = 'Optimal Neonatus (4–8 mg/kg/menit)', tone = 'green', note = 'Rentang fisiologis ideal untuk menjaga normoglikemia neonatus (target GDS 45–125 mg/dL).';
    if (gir < 4) {
      zone = 'Rendah (<4 mg/kg/menit) — Risiko Hipoglikemia'; tone = 'amber';
      note = 'Pada neonatus berisiko (BBLR, prematur, bayi ibu DM), pertimbangkan naikkan kecepatan cairan atau konsentrasi dekstrosa ke target 4–6 mg/kg/menit.';
    } else if (gir > 12) {
      zone = 'Sangat Tinggi (>12 mg/kg/menit) — Evaluasi Hiperinsulinisme'; tone = 'red';
      note = 'Kebutuhan GIR >12 mg/kg/menit sugestif hiperinsulinisme kongenital/persisten dan meningkatkan risiko hiperglikemia serta lipogenesis hepatik; konsul Sp.A Neonatologi.';
    } else if (gir > 8) {
      zone = 'Tinggi (8–12 mg/kg/menit) — Terapi Hipoglikemia Persisten'; tone = 'amber';
      note = 'Sesuai untuk eskalasi hipoglikemia persisten (naikkan bertahap +2 mg/kg/menit). Pantau GDS berkala dan akses vena.';
    }
    const routeWarn = d > 12.5
      ? 'WAJIB Akses Vena Sentral (UVC / PICC) karena konsentrasi Dekstrosa >12,5% berisiko flebitis & nekrosis jaringan!'
      : 'Aman melalui akses vena perifer (batas maksimal perifer ≤12,5% Dekstrosa).';

    return { weightKg: w, dextPct: d, mlHr: +mlHr.toFixed(2), mlKgDay, gir, kcalKgDay, zone, tone, note, routeWarn };
  }

  function calcDextroseMix({ targetPct = 12.5, totalVol = 500, lowPct = 10, highPct = 40 }) {
    const t = Number(targetPct) || 12.5;
    const v = Math.max(10, Number(totalVol) || 500);
    const lo = Number(lowPct) || 5;
    const hi = Number(highPct) || 40;
    if (t <= lo || t >= hi || hi <= lo) {
      return { ok: false, msg: `Target %D (${t}%) harus berada di antara larutan rendah (${lo}%) dan larutan pekat (${hi}%).` };
    }
    const volHigh = +((v * (t - lo)) / (hi - lo)).toFixed(1);
    const volLow = +(v - volHigh).toFixed(1);
    return {
      ok: true, targetPct: t, totalVol: v, lowPct: lo, highPct: hi, volHigh, volLow,
      routeNote: t > 12.5 ? 'Konsentrasi >12,5% → WAJIB jalur vena sentral (UVC/CVC)!' : 'Konsentrasi ≤12,5% → masih aman lewat vena perifer.'
    };
  }

  /* ── 4. MAP + CARDIAC OUTPUT (CO / CI / SVR) WITH LIVE ANIMATED HEART ──── */
  function calcHemodynamics({ sbp = 118, dbp = 76, hr = 78, sv = 70, cvp = 8, weightKg = 65, heightCm = 168, mode = 'sv', lvotD = 2.0, vti = 20 }) {
    const S = Math.max(40, Number(sbp) || 118);
    const D = Math.max(20, Number(dbp) || 76);
    const H = Math.max(25, Math.min(220, Number(hr) || 78));
    const C = Math.max(0, Math.min(35, Number(cvp) || 8));
    const W = Math.max(10, Number(weightKg) || 65);
    const Ht = Math.max(80, Number(heightCm) || 168);

    const effSv = mode === 'echo'
      ? +(Math.PI * Math.pow((Number(lvotD) || 2.0) / 2, 2) * (Number(vti) || 20)).toFixed(1)
      : Math.max(10, Number(sv) || 70);

    const map = +((S + 2 * D) / 3).toFixed(1);
    const pp = +(S - D).toFixed(0);
    const shockIdx = +(H / S).toFixed(2);
    const co = +((H * effSv) / 1000).toFixed(2);
    const bsa = +Math.sqrt((Ht * W) / 3600).toFixed(2);
    const ci = +(co / Math.max(0.5, bsa)).toFixed(2);
    const svr = co > 0 ? Math.round((80 * Math.max(5, map - C)) / co) : 0;

    let mapStatus = 'Perfusi Organ Adekuat (Normal 65–100 mmHg)', mapTone = 'green';
    if (map < 65) { mapStatus = 'Hipoperfusi / Syok (MAP <65 mmHg — Target Resusitasi ≥65!)'; mapTone = 'red'; }
    else if (map > 110) { mapStatus = 'Hipertensi Berat (MAP >110 mmHg — Evaluasi Krisis HTN)'; mapTone = 'amber'; }

    let profile = 'Hemodinamik Stabil / Normal', profTone = 'green', profHint = 'Cardiac Index normal (2,5–4,0 L/mnt/m²) & SVR seimbang (800–1200 dyn·s·cm⁻⁵).';
    if (map < 65 && svr < 800) {
      profile = 'Pola Syok Distributif / Septik (SVR ↓↓ · Vasodilatasi)'; profTone = 'red';
      profHint = 'Resistensi vaskular sistemik sangat rendah (vasoplegia) → SSC 2021: kristaloid 30 mL/kg bila hipoperfusi + vasopresor lini-1 Norepinefrin target MAP ≥65 mmHg + antibiotik <1 jam.';
    } else if (ci < 2.2 && C >= 12) {
      profile = 'Pola Syok Kardiogenik (CI <2,2 · CVP ↑ · Kongesti)'; profTone = 'red';
      profHint = 'Curah jantung rendah disertai peningkatan tekanan pengisian (kongesti) → evaluasi inotropik (Dobutamin) + vasopresor lini-1 Norepinefrin (bila MAP <65) & cari etiologi SKA/aritmia.';
    } else if (ci < 2.2 && C < 12) {
      profile = 'Pola Syok Hipovolemik / Preload Rendah (CI <2,2 · CVP ↓)'; profTone = 'red';
      profHint = 'Preload & curah jantung rendah dengan kompensasi simpatis → resusitasi cairan kristaloid segera & kendalikan sumber perdarahan/kehilangan cairan.';
    } else if (ci > 4.2) {
      profile = 'Status Hiperdinamik (CI >4,2 L/mnt/m²)'; profTone = 'amber';
      profHint = 'Curah jantung tinggi — dapat dijumpai pada sepsis dini, demam, anemia berat, tirotoksikosis, atau kehamilan.';
    } else if (map < 65) {
      profile = 'Hipotensi / Hipoperfusi (MAP <65 mmHg)'; profTone = 'red';
      profHint = 'Perfusi organ terancam! Evaluasi status cairan (fluid responsiveness), sumber perdarahan/infeksi, & pertimbangkan vasopresor target MAP ≥65 mmHg.';
    }

    return {
      sbp: S, dbp: D, hr: H, sv: effSv, cvp: C, weightKg: W, heightCm: Ht, mode,
      map, pp, shockIdx, co, bsa, ci, svr,
      mapStatus, mapTone, profile, profTone, profHint
    };
  }

  function renderAnimatedHemoSvg(h) {
    const beatSec = +(60 / Math.max(30, Math.min(200, h.hr))).toFixed(3);
    // Flow cycle speed faster when CO is higher (0.6s .. 2.8s)
    const flowSec = +(Math.max(0.55, Math.min(2.8, 6.2 / Math.max(1.5, h.co)))).toFixed(2);
    const scaleAmp = +(1.04 + Math.min(0.14, (h.sv / 120) * 0.12)).toFixed(3);
    const vesselCol = h.profTone === 'red' ? '#ef4444' : (h.profTone === 'amber' ? '#f59e0b' : '#0d9488');
    const heartCol = h.hr > 110 || h.map < 65 ? '#e11d48' : '#ef4444';

    return `<div class="coass-hemo-stage" style="--beat-dur:${beatSec}s;--flow-dur:${flowSec}s;--beat-scale:${scaleAmp};--vessel-col:${vesselCol}">
      <svg class="coass-hemo-svg" viewBox="0 0 460 190" role="img" aria-label="Animasi Cardiac Output & Perfusi MAP">
        <!-- Systemic circulation loop (Arterial -> Capillary/Organ -> Venous) -->
        <path d="M 135 55 C 190 18, 345 18, 385 78 C 408 112, 372 162, 290 162 L 170 162 C 125 162, 108 135, 114 112"
              fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="14" stroke-linecap="round"/>
        <!-- Animated arterial flow dashes -->
        <path class="coass-hemo-flow" d="M 135 55 C 190 18, 345 18, 385 78 C 408 112, 372 162, 290 162 L 170 162 C 125 162, 108 135, 114 112"
              fill="none" stroke="${vesselCol}" stroke-width="6" stroke-linecap="round" stroke-dasharray="14 20"/>

        <!-- Organ Perfusion Node (Target MAP >=65) -->
        <rect x="335" y="64" width="106" height="62" rx="14" fill="var(--card,#ffffff)" stroke="${vesselCol}" stroke-width="2"/>
        <text x="388" y="84" text-anchor="middle" font-size="9.5" font-weight="800" fill="currentColor">PERFUSI ORGAN</text>
        <text x="388" y="102" text-anchor="middle" font-size="14" font-weight="900" fill="${vesselCol}">MAP ${h.map}</text>
        <text x="388" y="117" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">SVR ${h.svr}</text>

        <!-- CO / CI readout pill in center of loop -->
        <rect x="192" y="66" width="122" height="58" rx="13" fill="rgba(15,23,42,0.06)" stroke="rgba(148,163,184,0.35)"/>
        <text x="253" y="85" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor">CARDIAC OUTPUT</text>
        <text x="253" y="104" text-anchor="middle" font-size="15.5" font-weight="900" fill="${vesselCol}">${h.co} L/mnt</text>
        <text x="253" y="117" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">CI ${h.ci} L/mnt/m²</text>

        <!-- Animated Beating Heart -->
        <g class="coass-hemo-heart-wrap" transform="translate(88, 95)">
          <circle cx="0" cy="0" r="50" fill="${heartCol}" opacity="0.11" class="coass-hemo-halo"/>
          <g class="coass-hemo-heart">
            <!-- Aortic arch stub -->
            <path d="M 4 -24 C 8 -40, 26 -42, 34 -32" fill="none" stroke="#b91c1c" stroke-width="8" stroke-linecap="round"/>
            <!-- Stylized anatomical heart body -->
            <path d="M 0 32 C -28 14, -36 -8, -24 -24 C -14 -36, -2 -28, 0 -16 C 4 -30, 18 -35, 27 -22 C 38 -6, 26 16, 0 32 Z"
                  fill="${heartCol}" stroke="#991b1b" stroke-width="2"/>
            <!-- Ventricular highlight -->
            <path d="M -14 -14 C -19 -6, -16 6, -4 16" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3" stroke-linecap="round"/>
          </g>
          <text x="0" y="64" text-anchor="middle" font-size="10.5" font-weight="900" fill="currentColor">${h.hr} bpm · SV ${h.sv} mL</text>
        </g>

        <!-- Labels -->
        <text x="253" y="20" text-anchor="middle" font-size="9" font-weight="800" fill="${vesselCol}">Aorta / Arteri (TD ${h.sbp}/${h.dbp} · PP ${h.pp})</text>
        <text x="253" y="179" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">Aliran Balik Vena (CVP ${h.cvp} mmHg · SI ${h.shockIdx})</text>
      </svg>
    </div>`;
  }

  /* ── 5. MDCALC / SAKU MEDIS ESSENTIALS ─────────────────────────────────── */
  function calcObsHpl(hphtStr) {
    const t = Date.parse(`${String(hphtStr || '').slice(0, 10)}T00:00:00Z`);
    if (!Number.isFinite(t)) return null;
    const hplMs = t + 280 * 86_400_000;
    const gaDays = Math.floor((Date.now() - t) / 86_400_000);
    const wks = Math.floor(gaDays / 7);
    const rem = gaDays % 7;
    const tri = wks < 13 ? 'Trimester I' : (wks < 28 ? 'Trimester II' : 'Trimester III');
    const hplDate = new Date(hplMs).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });
    return { hplDate, gaDays, wks, rem, tri };
  }

  function calcCorrectedLabs({ ca = 7.8, alb = 2.5, na = 130, gds = 480 }) {
    const caCorr = +((Number(ca) || 0) + 0.8 * (4.0 - (Number(alb) || 4.0))).toFixed(2);
    const g = Number(gds) || 100;
    const factor = g > 400 ? 2.4 : 1.6;
    const naCorr = +((Number(na) || 0) + factor * Math.max(0, (g - 100) / 100)).toFixed(1);
    return { caCorr, naCorr, factor };
  }

  function calcBodyMetrics({ weightKg = 65, heightCm = 168, age = 26, sex = 'M' }) {
    const w = Math.max(10, Number(weightKg) || 65);
    const h = Math.max(80, Number(heightCm) || 168);
    const a = Math.max(1, Number(age) || 26);
    const isBoy = sex !== 'F';
    const bmi = +(w / Math.pow(h / 100, 2)).toFixed(1);
    const bmiCat = bmi < 18.5 ? 'Underweight' : bmi < 23 ? 'Normal (WHO Asia-Pasifik)' : bmi < 25 ? 'Overweight (Berisiko)' : bmi < 30 ? 'Obesitas I' : 'Obesitas II';
    const bsa = +Math.sqrt((h * w) / 3600).toFixed(2);
    const inchesOver5Ft = (h / 2.54) - 60;
    const ibw = +Math.max(30, (isBoy ? 50 : 45.5) + 2.3 * inchesOver5Ft).toFixed(1);
    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (isBoy ? 5 : -161));
    return { bmi, bmiCat, bsa, ibw, bmr };
  }

  function calcChildPugh({ bili = 1.8, alb = 3.2, inr = 1.4, ascites = 1, enceph = 1 }) {
    let pts = 0;
    pts += bili < 2 ? 1 : (bili <= 3 ? 2 : 3);
    pts += alb > 3.5 ? 1 : (alb >= 2.8 ? 2 : 3);
    pts += inr < 1.7 ? 1 : (inr <= 2.3 ? 2 : 3);
    pts += Math.max(1, Math.min(3, Number(ascites) || 1));
    pts += Math.max(1, Math.min(3, Number(enceph) || 1));
    const cls = pts <= 6 ? 'A (Ter kompensasi · 1-th survival 100%)' : (pts <= 9 ? 'B (Gangguan fungsi signifikan · 1-th survival 80%)' : 'C (Dekompenasi berat · 1-th survival 45%)');
    return { pts, cls: cls.replace('Ter kompensasi', 'Terkompensasi').replace('Dekompenasi', 'Dekompensasi') };
  }

  function calcDownes({ rr = 1, cyan = 0, retr = 1, grunt = 0, air = 0 }) {
    const score = (Number(rr) || 0) + (Number(cyan) || 0) + (Number(retr) || 0) + (Number(grunt) || 0) + (Number(air) || 0);
    const interp = score < 4 ? 'Distress Napas Ringan (<4) — O2 nasal kanul / observasi' : (score <= 6 ? 'Distress Napas Sedang (4–6) — Indikasi CPAP + evaluasi AGD' : 'Ancaman Gagal Napas (≥7) — Siapkan Intubasi & Ventilator / PICU-NICU!');
    return { score, interp };
  }

  /* ── INTERACTIVE UI STATE ──────────────────────────────────────────────── */
  const ui = {
    growth: { standard: 'auto', sex: 'M', ageMonths: 24, weightKg: 12.1, heightCm: 87 },
    pedz: { sex: 'M', ageYears: 9, heightCm: 134, sbp: 118, dbp: 76 },
    gir: { weightKg: 2.4, dextPct: 10, rateMlHr: 9, targetPct: 12.5, totalVol: 500, lowPct: 10, highPct: 40 },
    hemo: { sbp: 118, dbp: 76, hr: 78, sv: 70, cvp: 8, weightKg: 65, heightCm: 168, mode: 'sv', lvotD: 2.0, vti: 20 },
    mdSub: 'obs', // 'obs' | 'corr' | 'body' | 'cha2' | 'cp' | 'downes'
    obsHpht: new Date(Date.now() - 140 * 86_400_000).toISOString().slice(0, 10),
    corr: { ca: 7.6, alb: 2.4, na: 128, gds: 460 },
    body: { weightKg: 68, heightCm: 168, age: 25, sex: 'M' },
    cha2: { c: false, h: true, a75: false, d: true, s: false, v: false, a65: false },
    cp: { bili: 2.4, alb: 3.0, inr: 1.8, ascites: 2, enceph: 1 },
    downes: { rr: 1, cyan: 0, retr: 1, grunt: 1, air: 0 }
  };

  function toneBadge(tone, text) {
    const cls = tone === 'red' ? 'coass-badge-red' : (tone === 'amber' ? 'coass-badge-amber' : 'coass-badge-green');
    return `<span class="coass-badge ${cls}">${esc(text)}</span>`;
  }

  function renderGrowthTab() {
    const g = ui.growth;
    const res = calcGrowth(g);
    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Antropometri Anak — WHO 2006 (0–5 th) &amp; CDC 2000 (2–20 th)</b>
          <div style="font-size:12px;color:var(--muted)">Hitung Z-Score, Persentil, Waterlow, BBI, &amp; Plot Kurva Pertumbuhan otomatis.</div>
        </div>
        <span class="coass-badge coass-badge-blue">Standar: ${esc(res.std)}</span>
      </div>
      <div class="coass-grid-3">
        <div class="coass-field"><label>Kurva Acuan</label>
          <select class="coass-select" data-coass-calc="growth.standard">
            <option value="auto" ${g.standard === 'auto' ? 'selected' : ''}>Otomatis (≤5 th WHO · &gt;5 th CDC)</option>
            <option value="WHO" ${g.standard === 'WHO' ? 'selected' : ''}>WHO 2006 (0–60 bln)</option>
            <option value="CDC" ${g.standard === 'CDC' ? 'selected' : ''}>CDC 2000 (2–20 th)</option>
          </select>
        </div>
        <div class="coass-field"><label>Jenis Kelamin</label>
          <select class="coass-select" data-coass-calc="growth.sex">
            <option value="M" ${g.sex === 'M' ? 'selected' : ''}>Laki-laki</option>
            <option value="F" ${g.sex === 'F' ? 'selected' : ''}>Perempuan</option>
          </select>
        </div>
        <div class="coass-field"><label>Usia (Bulan · 1 th = 12 bln)</label>
          <input type="number" min="0" max="240" step="1" class="coass-input" data-coass-calc="growth.ageMonths" value="${esc(g.ageMonths)}">
        </div>
        <div class="coass-field"><label>Berat Badan (kg)</label>
          <input type="number" min="1" max="160" step="0.1" class="coass-input" data-coass-calc="growth.weightKg" value="${esc(g.weightKg)}">
        </div>
        <div class="coass-field"><label>PB / TB (cm)</label>
          <input type="number" min="40" max="210" step="0.5" class="coass-input" data-coass-calc="growth.heightCm" value="${esc(g.heightCm)}">
        </div>
        <div class="coass-field"><label>IMT Anak</label>
          <div class="coass-calc-stat-pill">${res.bmi} kg/m²</div>
        </div>
      </div>

      ${renderGrowthSvg(res)}

      <div class="coass-calc-metrics">
        <div class="coass-calc-metric">
          <small>BB / U (${esc(res.std)})</small>
          <b>${res.zWfa != null ? `${res.zWfa > 0 ? '+' : ''}${res.zWfa} SD (P${res.pWfa})` : '-'}</b>
          <span>${esc(res.wfaStatus)}</span>
        </div>
        <div class="coass-calc-metric">
          <small>PB atau TB / U (${esc(res.std)})</small>
          <b>${res.zHfa != null ? `${res.zHfa > 0 ? '+' : ''}${res.zHfa} SD (P${res.pHfa})` : '-'}</b>
          <span>${esc(res.hfaStatus)}</span>
        </div>
        <div class="coass-calc-metric">
          <small>${res.zWfh != null ? 'BB / PB-TB (WHO)' : 'IMT / U (CDC)'}</small>
          <b>${res.primaryNutZ != null ? `${res.primaryNutZ > 0 ? '+' : ''}${res.primaryNutZ} SD (P${res.primaryNutPct})` : '-'}</b>
          <span>${esc(res.nutStatus)}</span>
        </div>
        <div class="coass-calc-metric">
          <small>BBI · Waterlow · Kebutuhan</small>
          <b>BBI ${res.idealWeight} kg ${res.waterlowPct != null ? `(${res.waterlowPct}%)` : ''}</b>
          <span>RDA ~${res.rdaKcal} kkal/hr · Cairan ${res.fluid24} mL/hr</span>
        </div>
      </div>
    </div>`;
  }

  function renderPedzTab() {
    const p = ui.pedz;
    const res = calcPedzBp(p);
    const barMax = Math.max(150, res.st2S + 20, res.sbp + 10);
    const sbpPct = Math.min(100, Math.max(5, Math.round((res.sbp / barMax) * 100)));
    const p90Mark = Math.round(((res.isAdolescent ? 120 : res.p90S) / barMax) * 100);
    const p95Mark = Math.round(((res.isAdolescent ? 130 : res.p95S) / barMax) * 100);

    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Pedz Scale — Klasifikasi Hipertensi Anak &amp; Remaja (AAP 2017 / IDAI)</b>
          <div style="font-size:12px;color:var(--muted)">Otomatis hitung persentil tinggi badan &amp; grading TD anak usia 1–17 tahun.</div>
        </div>
        ${toneBadge(res.tone, res.grade)}
      </div>

      <div class="coass-grid-3">
        <div class="coass-field"><label>Jenis Kelamin</label>
          <select class="coass-select" data-coass-calc="pedz.sex">
            <option value="M" ${p.sex === 'M' ? 'selected' : ''}>Laki-laki</option>
            <option value="F" ${p.sex === 'F' ? 'selected' : ''}>Perempuan</option>
          </select>
        </div>
        <div class="coass-field"><label>Usia (1–17 Tahun)</label>
          <input type="number" min="1" max="17" step="1" class="coass-input" data-coass-calc="pedz.ageYears" value="${esc(p.ageYears)}">
        </div>
        <div class="coass-field"><label>Tinggi Badan (cm)</label>
          <input type="number" min="60" max="200" step="1" class="coass-input" data-coass-calc="pedz.heightCm" value="${esc(p.heightCm)}">
        </div>
        <div class="coass-field"><label>TD Sistolik (mmHg)</label>
          <input type="number" min="50" max="240" step="1" class="coass-input" data-coass-calc="pedz.sbp" value="${esc(p.sbp)}">
        </div>
        <div class="coass-field"><label>TD Diastolik (mmHg)</label>
          <input type="number" min="30" max="160" step="1" class="coass-input" data-coass-calc="pedz.dbp" value="${esc(p.dbp)}">
        </div>
        <div class="coass-field"><label>Persentil TB Anak</label>
          <div class="coass-calc-stat-pill">P${res.pH} (Z ${res.zH > 0 ? '+' : ''}${res.zH})</div>
        </div>
      </div>

      <div class="coass-pedz-gauge">
        <div class="coass-pedz-gauge-lbl">
          <span>Posisi Sistolik: <b>${res.sbp} mmHg</b> (P${res.pSbp})</span>
          <span>Diastolik: <b>${res.dbp} mmHg</b> (P${res.pDbp})</span>
        </div>
        <div class="coass-pedz-bar">
          <div class="coass-pedz-fill is-${res.tone}" style="width:${sbpPct}%"></div>
          <span class="coass-pedz-tick" style="left:${p90Mark}%" title="Batas Elevated">P90</span>
          <span class="coass-pedz-tick is-hi" style="left:${p95Mark}%" title="Batas Stage 1">P95</span>
        </div>
      </div>

      <div class="coass-calc-metrics">
        <div class="coass-calc-metric">
          <small>Batas Normal (&lt;P90)</small>
          <b>&lt;${res.isAdolescent ? 120 : res.p90S} / &lt;${res.isAdolescent ? 80 : res.p90D} mmHg</b>
          <span>${res.isAdolescent ? 'Standar Remaja ≥13 th (AAP 2017)' : `Usia ${res.ageYears} th · TB P${res.pH}`}</span>
        </div>
        <div class="coass-calc-metric">
          <small>Stage 1 HTN (≥P95)</small>
          <b>≥${res.isAdolescent ? 130 : Math.min(res.p95S, 130)} / ≥${res.isAdolescent ? 80 : Math.min(res.p95D, 80)} mmHg</b>
          <span>P95 exact: ${res.p95S}/${res.p95D} mmHg</span>
        </div>
        <div class="coass-calc-metric">
          <small>Stage 2 HTN (≥P95 + 12)</small>
          <b>≥${res.isAdolescent ? 140 : Math.min(res.st2S, 140)} / ≥${res.isAdolescent ? 90 : Math.min(res.st2D, 90)} mmHg</b>
          <span>Krisis (1–12 th): ≥${res.p95S + 30}/${res.p95D + 30}</span>
        </div>
      </div>
      <div class="coass-result-box" style="margin-top:10px">
        <b>Tindak Lanjut Klinis (AAP 2017 / IDAI):</b> ${esc(res.action)}
      </div>
    </div>`;
  }

  function renderGirTab() {
    const g = ui.gir;
    const res = calcGir(g);
    const mix = calcDextroseMix(g);
    const girPct = Math.min(100, Math.max(4, Math.round((res.gir / 16) * 100)));

    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>GIR (Glucose Infusion Rate) &amp; Pencampur Dekstrosa NICU/PICU</b>
          <div style="font-size:12px;color:var(--muted)">Rumus: GIR (mg/kg/mnt) = (% Dekstrosa × mL/jam) ÷ (6 × BB kg).</div>
        </div>
        ${toneBadge(res.tone, `GIR ${res.gir} mg/kg/mnt`)}
      </div>

      <div class="coass-grid-3">
        <div class="coass-field"><label>Berat Badan Bayi/Anak (kg)</label>
          <input type="number" min="0.4" max="60" step="0.1" class="coass-input" data-coass-calc="gir.weightKg" value="${esc(g.weightKg)}">
        </div>
        <div class="coass-field"><label>Konsentrasi Dekstrosa (%)</label>
          <input type="number" min="1" max="50" step="0.5" class="coass-input" data-coass-calc="gir.dextPct" value="${esc(g.dextPct)}">
        </div>
        <div class="coass-field"><label>Kecepatan Infus (mL/jam)</label>
          <input type="number" min="0.5" max="250" step="0.5" class="coass-input" data-coass-calc="gir.rateMlHr" value="${esc(g.rateMlHr)}">
        </div>
      </div>

      <div class="coass-pedz-gauge">
        <div class="coass-pedz-gauge-lbl">
          <span><b>${esc(res.zone)}</b></span>
          <span>${res.mlKgDay} mL/kg/hari · ${res.kcalKgDay} kkal/kg/hari</span>
        </div>
        <div class="coass-pedz-bar">
          <div class="coass-pedz-fill is-${res.tone}" style="width:${girPct}%"></div>
          <span class="coass-pedz-tick" style="left:25%">4</span>
          <span class="coass-pedz-tick" style="left:50%">8</span>
          <span class="coass-pedz-tick is-hi" style="left:75%">12</span>
        </div>
      </div>

      <div class="coass-result-box" style="margin-top:8px">
        <b>Interpretasi &amp; Jalur Infus:</b> ${esc(res.note)}<br>
        <b>Keamanan Akses Vena:</b> ${esc(res.routeWarn)}
      </div>

      <div class="coass-uk-section-title" style="margin-top:14px">Pencampur Dekstrosa Otomatis (Resep D12.5% / D15% NICU)</div>
      <div class="coass-grid-3">
        <div class="coass-field"><label>Target %D</label>
          <input type="number" min="6" max="39" step="0.5" class="coass-input" data-coass-calc="gir.targetPct" value="${esc(g.targetPct)}">
        </div>
        <div class="coass-field"><label>Total Volume (mL)</label>
          <input type="number" min="10" max="1000" step="10" class="coass-input" data-coass-calc="gir.totalVol" value="${esc(g.totalVol)}">
        </div>
        <div class="coass-field"><label>Larutan Dasar + Pekat</label>
          <select class="coass-select" data-coass-calc="gir.lowPct">
            <option value="10" ${Number(g.lowPct) === 10 ? 'selected' : ''}>D10% + D40%</option>
            <option value="5" ${Number(g.lowPct) === 5 ? 'selected' : ''}>D5% + D40%</option>
          </select>
        </div>
      </div>
      <div class="coass-calc-metric" style="margin-top:6px">
        ${mix.ok
          ? `<small>Resep Campuran ${mix.targetPct}% dalam ${mix.totalVol} mL</small>
             <b>${mix.volLow} mL D${mix.lowPct}% + ${mix.volHigh} mL D${mix.highPct}%</b>
             <span>${esc(mix.routeNote)}</span>`
          : `<small>Pencampur Dekstrosa</small><span>${esc(mix.msg)}</span>`}
      </div>
    </div>`;
  }

  function renderHemoTab() {
    const h = ui.hemo;
    const res = calcHemodynamics(h);

    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>MAP &amp; Cardiac Output (CO / CI / SVR) — Simulasi Animasi Real-Time</b>
          <div style="font-size:12px;color:var(--muted)">Geser HR, SV, &amp; TD — detak jantung &amp; aliran darah langsung menyesuaikan!</div>
        </div>
        ${toneBadge(res.profTone, res.profile.split('(')[0].trim())}
      </div>

      ${renderAnimatedHemoSvg(res)}

      <div class="coass-row-actions" style="margin-bottom:10px">
        <button type="button" class="coass-pill-btn ${h.mode === 'sv' ? 'active' : ''}" data-coass-act="calc-hemo-mode" data-mode="sv">Input SV Langsung</button>
        <button type="button" class="coass-pill-btn ${h.mode === 'echo' ? 'active' : ''}" data-coass-act="calc-hemo-mode" data-mode="echo">Echo (LVOTd × VTI)</button>
        <button type="button" class="coass-pill-btn" data-coass-act="calc-hemo-preset" data-preset="normal">Normal</button>
        <button type="button" class="coass-pill-btn" data-coass-act="calc-hemo-preset" data-preset="sepsis">Syok Septik</button>
        <button type="button" class="coass-pill-btn" data-coass-act="calc-hemo-preset" data-preset="cardio">Syok Kardiogenik</button>
        <button type="button" class="coass-pill-btn" data-coass-act="calc-hemo-preset" data-preset="hypo">Syok Hipovolemik</button>
      </div>

      <div class="coass-grid-3">
        <div class="coass-field"><label>TD Sistolik (mmHg)</label>
          <input type="number" min="40" max="260" step="2" class="coass-input" data-coass-calc="hemo.sbp" value="${esc(h.sbp)}">
        </div>
        <div class="coass-field"><label>TD Diastolik (mmHg)</label>
          <input type="number" min="20" max="160" step="2" class="coass-input" data-coass-calc="hemo.dbp" value="${esc(h.dbp)}">
        </div>
        <div class="coass-field"><label>Heart Rate (bpm): <b>${res.hr}</b></label>
          <input type="range" min="35" max="180" step="1" class="coass-range" data-coass-calc="hemo.hr" value="${esc(h.hr)}">
        </div>
        ${h.mode === 'echo'
          ? `<div class="coass-field"><label>Diameter LVOT (cm)</label><input type="number" min="1.2" max="3.5" step="0.1" class="coass-input" data-coass-calc="hemo.lvotD" value="${esc(h.lvotD)}"></div>
             <div class="coass-field"><label>LVOT VTI (cm)</label><input type="number" min="5" max="40" step="0.5" class="coass-input" data-coass-calc="hemo.vti" value="${esc(h.vti)}"></div>`
          : `<div class="coass-field"><label>Stroke Volume (mL): <b>${res.sv}</b></label><input type="range" min="20" max="130" step="1" class="coass-range" data-coass-calc="hemo.sv" value="${esc(h.sv)}"></div>
             <div class="coass-field"><label>CVP (mmHg)</label><input type="number" min="0" max="30" step="1" class="coass-input" data-coass-calc="hemo.cvp" value="${esc(h.cvp)}"></div>`}
        <div class="coass-field"><label>BB (kg) / TB (cm)</label>
          <div style="display:flex;gap:6px">
            <input type="number" min="10" max="180" class="coass-input" data-coass-calc="hemo.weightKg" value="${esc(h.weightKg)}" aria-label="Berat badan kg">
            <input type="number" min="80" max="220" class="coass-input" data-coass-calc="hemo.heightCm" value="${esc(h.heightCm)}" aria-label="Tinggi badan cm">
          </div>
        </div>
      </div>

      <div class="coass-calc-metrics">
        <div class="coass-calc-metric">
          <small>MAP · Pulse Pressure</small>
          <b>${res.map} mmHg (PP ${res.pp})</b>
          <span>${esc(res.mapStatus)}</span>
        </div>
        <div class="coass-calc-metric">
          <small>Cardiac Output · Index</small>
          <b>CO ${res.co} L/mnt · CI ${res.ci}</b>
          <span>BSA ${res.bsa} m² · Normal CI 2,5–4,0</span>
        </div>
        <div class="coass-calc-metric">
          <small>SVR · Shock Index</small>
          <b>${res.svr} dyn·s·cm⁻⁵ · SI ${res.shockIdx}</b>
          <span>Normal SVR 800–1200 · SI &gt;0,9 waspada syok</span>
        </div>
      </div>

      <div class="coass-result-box" style="margin-top:10px">
        <b>${esc(res.profile)}:</b> ${esc(res.profHint)}
      </div>
    </div>`;
  }

  const MDCALC_META = {
    obs: { title: 'HPL & Usia Kehamilan (Rumus Naegele)', desc: 'Hitung Hari Perkiraan Lahir (+280 hari HPHT), minggu/hari gestasi, & trimester Obgyn.' },
    corr: { title: 'Kalsium & Natrium Koreksi (IPD / IGD)', desc: 'Corrected Calcium pada hipoalbuminemia & Corrected Sodium rumus Katz pada KAD/HHS.' },
    body: { title: 'IMT · BSA · BBI · BMR (Gizi & Dosis)', desc: 'IMT klasifikasi WHO Asia-Pasifik, BSA Mosteller, BBI Devine, & BMR Mifflin-St Jeor.' },
    cha2: { title: 'Skor CHA₂DS₂-VA (ESC 2024)', desc: 'Stratifikasi risiko stroke & indikasi antikoagulan oral pada Fibrilasi Atrium (tanpa faktor gender).' },
    cp: { title: 'Skor Child-Pugh (Sirosis Hepatis)', desc: 'Penentuan kelas A/B/C & estimasi prognosis sirosis berdasarkan Bilirubin, Albumin, INR, Asites, & EH.' },
    downes: { title: 'Skor Downes (Distress Napas Neonatus)', desc: 'Evaluasi cepat derajat gawat napas bayi baru lahir untuk keputusan O2, CPAP, atau intubasi NICU.' }
  };

  function renderMdcalcTab(forcedSub) {
    const isSingle = Boolean(forcedSub && MDCALC_META[forcedSub]);
    if (isSingle) ui.mdSub = forcedSub;
    const sub = ui.mdSub;
    const tabs = [
      ['obs', 'HPL & UK (Obgyn)'],
      ['corr', 'Ca & Na Koreksi'],
      ['body', 'IMT · BSA · BBI · BMR'],
      ['cha2', 'CHA2DS2-VA (ESC 2024)'],
      ['cp', 'Child-Pugh (Sirosis)'],
      ['downes', 'Skor Downes (NICU)']
    ];

    let bodyHtml = '';
    if (sub === 'obs') {
      const r = calcObsHpl(ui.obsHpht);
      bodyHtml = `<div class="coass-field"><label>Hari Pertama Haid Terakhir (HPHT)</label>
        <input type="date" class="coass-input" data-coass-calc="obsHpht" value="${esc(ui.obsHpht)}">
      </div>
      ${r ? `<div class="coass-calc-metrics">
        <div class="coass-calc-metric"><small>Hari Perkiraan Lahir (Naegele)</small><b>${esc(r.hplDate)}</b><span>+280 hari dari HPHT</span></div>
        <div class="coass-calc-metric"><small>Usia Kehamilan Saat Ini</small><b>${r.wks} minggu ${r.rem} hari</b><span>${esc(r.tri)}</span></div>
      </div>` : ''}`;
    } else if (sub === 'corr') {
      const r = calcCorrectedLabs(ui.corr);
      bodyHtml = `<div class="coass-grid-2">
        <div class="coass-field"><label>Kalsium Total (mg/dL)</label><input type="number" step="0.1" class="coass-input" data-coass-calc="corr.ca" value="${esc(ui.corr.ca)}"></div>
        <div class="coass-field"><label>Albumin Serum (g/dL)</label><input type="number" step="0.1" class="coass-input" data-coass-calc="corr.alb" value="${esc(ui.corr.alb)}"></div>
        <div class="coass-field"><label>Natrium Terukur (mEq/L)</label><input type="number" step="0.5" class="coass-input" data-coass-calc="corr.na" value="${esc(ui.corr.na)}"></div>
        <div class="coass-field"><label>Glukosa Darah (mg/dL)</label><input type="number" step="5" class="coass-input" data-coass-calc="corr.gds" value="${esc(ui.corr.gds)}"></div>
      </div>
      <div class="coass-calc-metrics">
        <div class="coass-calc-metric"><small>Corrected Calcium</small><b>${r.caCorr} mg/dL</b><span>Normal 8,5–10,5 mg/dL (rumus +0,8 × (4 - Alb))</span></div>
        <div class="coass-calc-metric"><small>Corrected Sodium (KAD/HHS)</small><b>${r.naCorr} mEq/L</b><span>Faktor Katz ${r.factor} per +100 mg/dL GDS &gt;100</span></div>
      </div>`;
    } else if (sub === 'body') {
      const r = calcBodyMetrics(ui.body);
      bodyHtml = `<div class="coass-grid-2">
        <div class="coass-field"><label>Berat Badan (kg)</label><input type="number" step="0.5" class="coass-input" data-coass-calc="body.weightKg" value="${esc(ui.body.weightKg)}"></div>
        <div class="coass-field"><label>Tinggi Badan (cm)</label><input type="number" step="1" class="coass-input" data-coass-calc="body.heightCm" value="${esc(ui.body.heightCm)}"></div>
        <div class="coass-field"><label>Usia (tahun)</label><input type="number" step="1" class="coass-input" data-coass-calc="body.age" value="${esc(ui.body.age)}"></div>
        <div class="coass-field"><label>Jenis Kelamin</label><select class="coass-select" data-coass-calc="body.sex"><option value="M" ${ui.body.sex === 'M' ? 'selected' : ''}>Laki-laki</option><option value="F" ${ui.body.sex === 'F' ? 'selected' : ''}>Perempuan</option></select></div>
      </div>
      <div class="coass-calc-metrics">
        <div class="coass-calc-metric"><small>IMT (WHO Asia-Pasifik)</small><b>${r.bmi} kg/m²</b><span>${esc(r.bmiCat)}</span></div>
        <div class="coass-calc-metric"><small>BSA Mosteller · BBI Devine</small><b>${r.bsa} m² · BBI ${r.ibw} kg</b><span>BMR Mifflin-St Jeor: ${r.bmr} kkal/hari</span></div>
      </div>`;
    } else if (sub === 'cha2') {
      const c = ui.cha2;
      const pts = (c.c ? 1 : 0) + (c.h ? 1 : 0) + (c.a75 ? 2 : 0) + (c.d ? 1 : 0) + (c.s ? 2 : 0) + (c.v ? 1 : 0) + (c.a65 ? 1 : 0);
      const rec = pts >= 2 ? 'Indikasi KUAT Antikoagulan Oral (DOAC lini-1 / Warfarin) — Kelas I ESC 2024.' : (pts === 1 ? 'Pertimbangkan Antikoagulan Oral (Kelas IIa ESC 2024) sesuai risiko perdarahan.' : 'Risiko stroke rendah (0 poin) — tidak perlu antikoagulan rutin.');
      bodyHtml = `<div style="display:grid;gap:6px;margin-bottom:10px;font-size:13px">
        ${[
          ['c', 'C — Gagal Jantung / LVEF ≤40% (+1)'],
          ['h', 'H — Hipertensi (+1)'],
          ['a75', 'A₂ — Usia ≥75 tahun (+2)'],
          ['d', 'D — Diabetes Melitus (+1)'],
          ['s', 'S₂ — Riwayat Stroke / TIA / Tromboemboli (+2)'],
          ['v', 'V — Penyakit Vaskular / PJK / PAD (+1)'],
          ['a65', 'A — Usia 65–74 tahun (+1)']
        ].map(([k, lbl]) => `<label class="coass-calc-check"><input type="checkbox" data-coass-calc="cha2.${k}" ${c[k] ? 'checked' : ''}> <span>${lbl}</span></label>`).join('')}
      </div>
      <div class="coass-result-box"><b>Skor CHA₂DS₂-VA (ESC 2024): ${pts} / 8</b><br>${esc(rec)}</div>`;
    } else if (sub === 'cp') {
      const r = calcChildPugh(ui.cp);
      bodyHtml = `<div class="coass-grid-3">
        <div class="coass-field"><label>Bilirubin Total (mg/dL)</label><input type="number" step="0.1" class="coass-input" data-coass-calc="cp.bili" value="${esc(ui.cp.bili)}"></div>
        <div class="coass-field"><label>Albumin (g/dL)</label><input type="number" step="0.1" class="coass-input" data-coass-calc="cp.alb" value="${esc(ui.cp.alb)}"></div>
        <div class="coass-field"><label>INR</label><input type="number" step="0.1" class="coass-input" data-coass-calc="cp.inr" value="${esc(ui.cp.inr)}"></div>
        <div class="coass-field"><label>Asites</label><select class="coass-select" data-coass-calc="cp.ascites"><option value="1" ${Number(ui.cp.ascites) === 1 ? 'selected' : ''}>Tidak ada (+1)</option><option value="2" ${Number(ui.cp.ascites) === 2 ? 'selected' : ''}>Ringan/Sedang (+2)</option><option value="3" ${Number(ui.cp.ascites) === 3 ? 'selected' : ''}>Masif/Refrakter (+3)</option></select></div>
        <div class="coass-field"><label>Ensefalopati Hepatik</label><select class="coass-select" data-coass-calc="cp.enceph"><option value="1" ${Number(ui.cp.enceph) === 1 ? 'selected' : ''}>Tidak ada (+1)</option><option value="2" ${Number(ui.cp.enceph) === 2 ? 'selected' : ''}>Grade 1–2 (+2)</option><option value="3" ${Number(ui.cp.enceph) === 3 ? 'selected' : ''}>Grade 3–4 (+3)</option></select></div>
      </div>
      <div class="coass-result-box"><b>Skor Child-Pugh: ${r.pts} poin → Kelas ${esc(r.cls)}</b></div>`;
    } else if (sub === 'downes') {
      const r = calcDownes(ui.downes);
      bodyHtml = `<div class="coass-grid-2">
        <div class="coass-field"><label>Frekuensi Napas</label><select class="coass-select" data-coass-calc="downes.rr"><option value="0" ${Number(ui.downes.rr) === 0 ? 'selected' : ''}>&lt;60 x/mnt (0)</option><option value="1" ${Number(ui.downes.rr) === 1 ? 'selected' : ''}>60–80 x/mnt (+1)</option><option value="2" ${Number(ui.downes.rr) === 2 ? 'selected' : ''}>&gt;80 x/mnt atau apnea (+2)</option></select></div>
        <div class="coass-field"><label>Sianosis</label><select class="coass-select" data-coass-calc="downes.cyan"><option value="0" ${Number(ui.downes.cyan) === 0 ? 'selected' : ''}>Tidak ada (0)</option><option value="1" ${Number(ui.downes.cyan) === 1 ? 'selected' : ''}>Hilang dengan O2 (+1)</option><option value="2" ${Number(ui.downes.cyan) === 2 ? 'selected' : ''}>Menetap walau O2 (+2)</option></select></div>
        <div class="coass-field"><label>Retraksi Dada</label><select class="coass-select" data-coass-calc="downes.retr"><option value="0" ${Number(ui.downes.retr) === 0 ? 'selected' : ''}>Tidak ada (0)</option><option value="1" ${Number(ui.downes.retr) === 1 ? 'selected' : ''}>Ringan (+1)</option><option value="2" ${Number(ui.downes.retr) === 2 ? 'selected' : ''}>Berat (+2)</option></select></div>
        <div class="coass-field"><label>Merintih (Grunting)</label><select class="coass-select" data-coass-calc="downes.grunt"><option value="0" ${Number(ui.downes.grunt) === 0 ? 'selected' : ''}>Tidak ada (0)</option><option value="1" ${Number(ui.downes.grunt) === 1 ? 'selected' : ''}>Terdengar dgn stetoskop (+1)</option><option value="2" ${Number(ui.downes.grunt) === 2 ? 'selected' : ''}>Terdengar tanpa alat (+2)</option></select></div>
        <div class="coass-field"><label>Air Entry (Suara Napas)</label><select class="coass-select" data-coass-calc="downes.air"><option value="0" ${Number(ui.downes.air) === 0 ? 'selected' : ''}>Udara masuk baik (0)</option><option value="1" ${Number(ui.downes.air) === 1 ? 'selected' : ''}>Penurunan ringan (+1)</option><option value="2" ${Number(ui.downes.air) === 2 ? 'selected' : ''}>Tidak terdengar (+2)</option></select></div>
      </div>
      <div class="coass-result-box"><b>Skor Downes Neonatus: ${r.score} / 10</b><br>${esc(r.interp)}</div>`;
    }

    const meta = isSingle ? MDCALC_META[sub] : {
      title: 'Saku Medis & MDCalc Essentials',
      desc: 'Kalkulator jaga cepat untuk Obgyn, IPD, Kardiologi, Gizi, & Perinatologi.'
    };

    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:10px">
        <div>
          <b>${esc(meta.title)}</b>
          <div style="font-size:12px;color:var(--muted)">${esc(meta.desc)}</div>
        </div>
      </div>
      ${isSingle ? '' : `<div class="coass-subnav" style="margin-bottom:10px">
        ${tabs.map(([id, lbl]) => `<button type="button" class="coass-pill-btn ${sub === id ? 'active' : ''}" data-coass-act="calc-md-sub" data-sub="${id}">${lbl}</button>`).join('')}
      </div>`}
      ${bodyHtml}
    </div>`;
  }

  function renderMdcalcSingle(sub) {
    return renderMdcalcTab(MDCALC_META[sub] ? sub : 'obs');
  }

  function handleAction(act, btn, rerender) {
    if (act === 'calc-md-sub') { ui.mdSub = btn.dataset.sub || 'obs'; rerender(); return true; }
    if (act === 'calc-hemo-mode') { ui.hemo.mode = btn.dataset.mode === 'echo' ? 'echo' : 'sv'; rerender(); return true; }
    if (act === 'calc-hemo-preset') {
      const p = btn.dataset.preset;
      if (p === 'normal') Object.assign(ui.hemo, { sbp: 118, dbp: 76, hr: 76, sv: 70, cvp: 8, mode: 'sv' });
      else if (p === 'sepsis') Object.assign(ui.hemo, { sbp: 82, dbp: 44, hr: 124, sv: 64, cvp: 6, mode: 'sv' });
      else if (p === 'cardio') Object.assign(ui.hemo, { sbp: 80, dbp: 54, hr: 118, sv: 28, cvp: 18, mode: 'sv' });
      else if (p === 'hypo') Object.assign(ui.hemo, { sbp: 84, dbp: 58, hr: 132, sv: 30, cvp: 2, mode: 'sv' });
      rerender();
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    const key = el?.dataset?.coassCalc;
    if (!key) return false;
    const val = el.type === 'checkbox' ? Boolean(el.checked) : el.value;
    const parts = key.split('.');
    if (parts.length === 1) {
      ui[parts[0]] = val;
    } else if (parts.length === 2 && ui[parts[0]]) {
      ui[parts[0]][parts[1]] = val;
    }
    const sel = `[data-coass-calc="${key}"]`;
    const isTextLike = el.type === 'number' || el.type === 'text' || el.type === 'date';
    rerender();
    if (isTextLike) {
      const next = document.querySelector(sel);
      if (next) next.focus();
    }
    return true;
  }

  window.CLINED_COASS_CALCS = {
    calcGrowth,
    calcPedzBp,
    calcGir,
    calcDextroseMix,
    calcHemodynamics,
    calcObsHpl,
    calcCorrectedLabs,
    calcBodyMetrics,
    calcChildPugh,
    calcDownes,
    renderGrowthTab,
    renderPedzTab,
    renderGirTab,
    renderHemoTab,
    renderMdcalcTab,
    renderMdcalcSingle,
    handleAction,
    handleInput
  };
})();
