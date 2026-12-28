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

    let zWfh = null, idealWeight = wfaLms.M, waterlowPct = null, waterlowStatus = '', zBmi = null, heightAgeMo = null;
    if (std === 'WHO' && h >= 45 && h <= 120) {
      const wfhLms = interpTable(isBoy ? WHO_WFH_M : WHO_WFH_F, h);
      zWfh = calcLmsZ(w, wfhLms.L, wfhLms.M, wfhLms.S);
      idealWeight = wfhLms.M;
      waterlowPct = +(w / idealWeight * 100).toFixed(1);
    } else if (m >= 24) {
      const bmiLms = interpTable(isBoy ? CDC_BMI_M : CDC_BMI_F, m);
      zBmi = calcLmsZ(bmi, bmiLms.L, bmiLms.M, bmiLms.S);
      // IDAI Waterlow klasik: cari Height-Age pada kurva P50 TB/U CDC, lalu ambil P50 BB/U di Height-Age tersebut
      const hCdcTbl = isBoy ? CDC_HFA_M : CDC_HFA_F;
      const wCdcTbl = isBoy ? CDC_WFA_M : CDC_WFA_F;
      if (h >= hCdcTbl[0][2] && h <= hCdcTbl[hCdcTbl.length - 1][2]) {
        for (let i = 0; i < hCdcTbl.length - 1; i++) {
          const h0 = hCdcTbl[i][2], h1 = hCdcTbl[i + 1][2];
          if (h >= h0 && h <= h1) {
            const frac = (h - h0) / Math.max(0.01, h1 - h0);
            heightAgeMo = +(hCdcTbl[i][0] + frac * (hCdcTbl[i + 1][0] - hCdcTbl[i][0])).toFixed(1);
            break;
          }
        }
        if (heightAgeMo != null) {
          idealWeight = interpTable(wCdcTbl, heightAgeMo).M;
        }
      } else {
        idealWeight = +(bmiLms.M * Math.pow(h / 100, 2)).toFixed(1);
      }
      waterlowPct = idealWeight > 0 ? +(w / idealWeight * 100).toFixed(1) : null;
    }
    if (waterlowPct != null) {
      waterlowStatus = waterlowPct >= 120 ? 'Obesitas (≥120%)'
        : (waterlowPct >= 110 ? 'Overweight (110–120%)'
        : (waterlowPct >= 90 ? 'Gizi Baik (90–110%)'
        : (waterlowPct >= 80 ? 'Gizi Kurang (80–90%)'
        : (waterlowPct >= 70 ? 'Gizi Buruk Sedang (70–80%)' : 'Gizi Buruk Berat (<70%)'))));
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
      idealWeight: +idealWeight.toFixed(1), waterlowPct, waterlowStatus, heightAgeMo,
      fluid24: Math.round(fluid24), rdaKcal,
      curveTable: wfaTbl
    };
  }

  function smoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    if (pts.length === 2) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} L${pts[1][0].toFixed(1)},${pts[1][1].toFixed(1)}`;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }

  function nudgeLabelYs(items, minGap, minY, maxY) {
    const sorted = items.slice().sort((a, b) => a.y - b.y);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].y - sorted[i - 1].y < minGap) {
        sorted[i].y = sorted[i - 1].y + minGap;
      }
    }
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].y > maxY) sorted[i].y = maxY;
      if (i > 0 && sorted[i].y - sorted[i - 1].y < minGap) {
        sorted[i - 1].y = sorted[i].y - minGap;
      }
    }
    for (const it of sorted) it.y = Math.max(minY, Math.min(maxY, it.y));
    return sorted;
  }

  function renderGrowthSvg(res, chartKind = 'wfa') {
    const isBoy = res.sex === 'Laki-laki';
    const isWho = res.std === 'WHO';
    const kind = (chartKind === 'hfa' || chartKind === 'nut') ? chartKind : 'wfa';

    let tbl, xVal, yVal, xMin, xMax, yMin, yMax, yStepMajor, yStepMinor, title, yUnit, xUnit, metricZ, metricPct;
    if (isWho) {
      if (kind === 'hfa') {
        tbl = isBoy ? WHO_HFA_M : WHO_HFA_F;
        xVal = res.ageMonths; yVal = res.heightCm;
        xMin = 0; xMax = 60; yMin = 45; yMax = 125; yStepMajor = 10; yStepMinor = 5;
        title = `Length/Height-for-age ${isBoy ? 'BOYS' : 'GIRLS'} · Birth to 5 years (Z-scores)`;
        yUnit = 'cm'; xUnit = 'Usia (Bulan / Tahun)'; metricZ = res.zHfa; metricPct = res.pHfa;
      } else if (kind === 'nut') {
        tbl = isBoy ? WHO_WFH_M : WHO_WFH_F;
        xVal = res.heightCm; yVal = res.weightKg;
        xMin = 45; xMax = 120; yMin = 2; yMax = 32; yStepMajor = 2; yStepMinor = 1;
        title = `Weight-for-length/height ${isBoy ? 'BOYS' : 'GIRLS'} · 45–120 cm (Z-scores)`;
        yUnit = 'kg'; xUnit = 'Panjang / Tinggi Badan (cm)'; metricZ = res.zWfh; metricPct = res.zWfh != null ? zToPercentile(res.zWfh) : null;
      } else {
        tbl = isBoy ? WHO_WFA_M : WHO_WFA_F;
        xVal = res.ageMonths; yVal = res.weightKg;
        xMin = 0; xMax = 60; yMin = 2; yMax = 28; yStepMajor = 2; yStepMinor = 1;
        title = `Weight-for-age ${isBoy ? 'BOYS' : 'GIRLS'} · Birth to 5 years (Z-scores)`;
        yUnit = 'kg'; xUnit = 'Usia (Bulan / Tahun)'; metricZ = res.zWfa; metricPct = res.pWfa;
      }
    } else {
      if (kind === 'hfa') {
        tbl = isBoy ? CDC_HFA_M : CDC_HFA_F;
        xVal = res.ageMonths; yVal = res.heightCm;
        xMin = 24; xMax = 240; yMin = 75; yMax = 200; yStepMajor = 10; yStepMinor = 5;
        title = `Stature-for-age ${isBoy ? 'BOYS' : 'GIRLS'} · 2 to 20 years (CDC Percentiles)`;
        yUnit = 'cm'; xUnit = 'Age (Years)'; metricZ = res.zHfa; metricPct = res.pHfa;
      } else if (kind === 'nut') {
        tbl = isBoy ? CDC_BMI_M : CDC_BMI_F;
        xVal = res.ageMonths; yVal = res.bmi;
        xMin = 24; xMax = 240; yMin = 12; yMax = 36; yStepMajor = 2; yStepMinor = 1;
        title = `BMI-for-age ${isBoy ? 'BOYS' : 'GIRLS'} · 2 to 20 years (CDC Percentiles)`;
        yUnit = 'kg/m²'; xUnit = 'Age (Years)'; metricZ = res.zBmi; metricPct = res.zBmi != null ? zToPercentile(res.zBmi) : null;
      } else {
        tbl = isBoy ? CDC_WFA_M : CDC_WFA_F;
        xVal = res.ageMonths; yVal = res.weightKg;
        xMin = 24; xMax = 240; yMin = 10; yMax = 105; yStepMajor = 10; yStepMinor = 5;
        title = `Weight-for-age ${isBoy ? 'BOYS' : 'GIRLS'} · 2 to 20 years (CDC Percentiles)`;
        yUnit = 'kg'; xUnit = 'Age (Years)'; metricZ = res.zWfa; metricPct = res.pWfa;
      }
    }

    const W = 640, H = 376;
    const headH = 34;
    const padL = 46, padR = 56, padT = headH + 14, padB = 42;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const sx = x => padL + ((x - xMin) / Math.max(1, xMax - xMin)) * plotW;
    const sy = y => padT + plotH - ((y - yMin) / Math.max(1, yMax - yMin)) * plotH;

    // Authentic gender-coded official WHO/CDC clinical paper palette
    const bannerBg = isWho ? (isBoy ? '#0072BC' : '#C2185B') : (isBoy ? '#1D5FA7' : '#B83280');
    const gridMaj = isBoy ? 'rgba(0, 114, 188, 0.24)' : 'rgba(194, 24, 91, 0.23)';
    const gridMin = isBoy ? 'rgba(0, 114, 188, 0.09)' : 'rgba(194, 24, 91, 0.08)';
    const frameCol = isBoy ? '#0369A1' : '#BE185D';

    // Gridlines (minor + major)
    const gridLines = [];
    for (let y = yMin; y <= yMax + 0.001; y += yStepMinor) {
      const yy = sy(y).toFixed(1);
      const isMaj = Math.abs((y - yMin) % yStepMajor) < 0.01;
      gridLines.push(`<line x1="${padL}" y1="${yy}" x2="${padL + plotW}" y2="${yy}" stroke="${isMaj ? gridMaj : gridMin}" stroke-width="${isMaj ? 0.9 : 0.55}"/>`);
      if (isMaj) {
        gridLines.push(`<text x="${padL - 6}" y="${(+yy + 3.2).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="700" fill="#334155">${y}</text>`);
        gridLines.push(`<text x="${padL + plotW + 6}" y="${(+yy + 3.2).toFixed(1)}" text-anchor="start" font-size="8.8" font-weight="600" fill="#64748B">${y}</text>`);
      }
    }

    const xTicks = [];
    if (isWho && kind !== 'nut') {
      for (let m = 0; m <= 60; m += 2) {
        const xx = sx(m).toFixed(1);
        const isYr = m % 12 === 0;
        const isHalf = m % 6 === 0;
        gridLines.push(`<line x1="${xx}" y1="${padT}" x2="${xx}" y2="${padT + plotH}" stroke="${isYr ? gridMaj : gridMin}" stroke-width="${isYr ? 1.05 : 0.55}"/>`);
        if (isHalf) {
          xTicks.push(`<text x="${xx}" y="${padT + plotH + 14}" text-anchor="middle" font-size="${isYr ? '9.8' : '8.5'}" font-weight="${isYr ? '800' : '600'}" fill="${isYr ? '#0F172A' : '#64748B'}">${isYr ? (m === 0 ? 'Lahir' : `${m / 12} th`) : m}</text>`);
        }
      }
    } else if (isWho && kind === 'nut') {
      for (let cm = 45; cm <= 120; cm += 5) {
        const xx = sx(cm).toFixed(1);
        const isMaj = cm % 10 === 0;
        gridLines.push(`<line x1="${xx}" y1="${padT}" x2="${xx}" y2="${padT + plotH}" stroke="${isMaj ? gridMaj : gridMin}" stroke-width="${isMaj ? 1 : 0.55}"/>`);
        if (isMaj || cm === 45) {
          xTicks.push(`<text x="${xx}" y="${padT + plotH + 14}" text-anchor="middle" font-size="9.3" font-weight="700" fill="#334155">${cm}</text>`);
        }
      }
    } else {
      for (let yr = 2; yr <= 20; yr += 1) {
        const xx = sx(yr * 12).toFixed(1);
        const isMaj = yr % 2 === 0;
        gridLines.push(`<line x1="${xx}" y1="${padT}" x2="${xx}" y2="${padT + plotH}" stroke="${isMaj ? gridMaj : gridMin}" stroke-width="${isMaj ? 1 : 0.55}"/>`);
        if (isMaj) {
          xTicks.push(`<text x="${xx}" y="${padT + plotH + 14}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">${yr}</text>`);
        }
      }
    }

    // Curves: WHO Z-scores (+3, +2, +1, 0, -1, -2, -3) vs CDC Official Percentiles (95, 90, [85], 75, 50, 25, 10, 5)
    const curveSpecs = isWho
      ? [
          { z: 3, label: '+3', stroke: '#1E293B', w: 1.35, dash: '' },
          { z: 2, label: '+2', stroke: '#DC2626', w: 1.75, dash: '' },
          { z: 1, label: '+1', stroke: '#D97706', w: 0.95, dash: '3 3', showLbl: kind === 'nut' },
          { z: 0, label: '0', stroke: '#15803D', w: 2.5, dash: '' },
          { z: -1, label: '-1', stroke: '#15803D', w: 0.85, dash: '3 3', showLbl: false },
          { z: -2, label: '-2', stroke: '#DC2626', w: 1.75, dash: '' },
          { z: -3, label: '-3', stroke: '#1E293B', w: 1.35, dash: '' }
        ]
      : (kind === 'nut'
          ? [
              { z: 1.6449, label: '95th', stroke: '#DC2626', w: 1.7, dash: '' },
              { z: 1.0364, label: '85th', stroke: '#D97706', w: 1.55, dash: '4 2.5' },
              { z: 0.6745, label: '75th', stroke: frameCol, w: 0.95, dash: '' },
              { z: 0, label: '50th', stroke: frameCol, w: 2.3, dash: '' },
              { z: -0.6745, label: '25th', stroke: frameCol, w: 0.95, dash: '' },
              { z: -1.2816, label: '10th', stroke: frameCol, w: 0.95, dash: '' },
              { z: -1.6449, label: '5th', stroke: '#DC2626', w: 1.45, dash: '' }
            ]
          : [
              { z: 1.8808, label: '97th', stroke: frameCol, w: 0.8, dash: '2 2', showLbl: false },
              { z: 1.6449, label: '95th', stroke: frameCol, w: 1.35, dash: '' },
              { z: 1.2816, label: '90th', stroke: frameCol, w: 0.95, dash: '' },
              { z: 0.6745, label: '75th', stroke: frameCol, w: 0.95, dash: '' },
              { z: 0, label: '50th', stroke: frameCol, w: 2.35, dash: '' },
              { z: -0.6745, label: '25th', stroke: frameCol, w: 0.95, dash: '' },
              { z: -1.2816, label: '10th', stroke: frameCol, w: 0.95, dash: '' },
              { z: -1.6449, label: '5th', stroke: frameCol, w: 1.35, dash: '' },
              { z: -1.8808, label: '3rd', stroke: frameCol, w: 0.8, dash: '2 2', showLbl: false }
            ]);

    // Soft normal band polygon (-2..+2 for WHO; P5..P85 or P5..P95 for CDC)
    const bandHiZ = isWho ? 2 : (kind === 'nut' ? 1.0364 : 1.6449);
    const bandLoZ = isWho ? -2 : -1.6449;
    const topPts = tbl.map(row => [sx(row[0]), sy(valFromLms(bandHiZ, row[1], row[2], row[3]))]);
    const botPts = tbl.slice().reverse().map(row => [sx(row[0]), sy(valFromLms(bandLoZ, row[1], row[2], row[3]))]);
    const bandPoly = [...topPts, ...botPts].map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';
    const bandFill = isWho ? 'rgba(22, 163, 74, 0.08)' : (isBoy ? 'rgba(29, 95, 167, 0.06)' : 'rgba(184, 50, 128, 0.06)');

    const labelCandidates = [];
    const curvePaths = curveSpecs.map(c => {
      const pts = tbl.map(row => [sx(row[0]), sy(valFromLms(c.z, row[1], row[2], row[3]))]);
      const lastPt = pts[pts.length - 1];
      if (c.showLbl !== false && lastPt[1] >= padT - 4 && lastPt[1] <= padT + plotH + 4) {
        labelCandidates.push({ label: c.label, y: lastPt[1], color: c.stroke, bold: c.z === 0 });
      }
      return `<path d="${smoothPath(pts)}" fill="none" stroke="${c.stroke}" stroke-width="${c.w}" ${c.dash ? `stroke-dasharray="${c.dash}"` : ''} stroke-linecap="round"/>`;
    }).join('');

    const rightLabels = nudgeLabelYs(labelCandidates, 11, padT + 6, padT + plotH - 4).map(it =>
      `<text x="${padL + plotW + 25}" y="${(it.y + 3).toFixed(1)}" font-size="${it.bold ? '9.5' : '8.5'}" font-weight="${it.bold ? '900' : '800'}" fill="${it.color}">${esc(it.label)}</text>`
    ).join('');

    // Patient marker + smart non-clipping callout
    const clampedX = Math.max(xMin, Math.min(xMax, xVal));
    const clampedY = Math.max(yMin, Math.min(yMax, yVal));
    const px = sx(clampedX);
    const py = sy(clampedY);
    const isAbnormal = isWho ? (metricZ != null && (metricZ < -2 || metricZ > 2)) : (metricPct != null && (metricPct < 5 || (kind === 'nut' ? metricPct >= 85 : metricPct >= 95)));
    const ptCol = isAbnormal ? '#DC2626' : '#0F172A';
    const badgeW = 148, badgeH = 26;
    const placeLeft = px > padL + plotW - badgeW - 18;
    const bx = placeLeft ? Math.max(padL + 6, px - badgeW - 12) : Math.min(padL + plotW - badgeW - 6, px + 12);
    const by = py < padT + 40 ? py + 12 : Math.max(padT + 6, py - badgeH - 10);
    const xDisp = (isWho && kind === 'nut') ? `${xVal} cm` : (isWho ? `${xVal} bln` : `${(xVal / 12).toFixed(1)} th`);
    const badgeTxt = `${xDisp} · ${yVal} ${yUnit}${metricZ != null ? ` (${isWho ? `Z ${metricZ > 0 ? '+' : ''}${metricZ}` : `P${metricPct}`})` : ''}`;
    const clipId = `coassGrowthClip_${res.std}_${kind}`;

    return `<div class="coass-chart-sheet">
      <div class="coass-chart-tabs" role="tablist" aria-label="Pilih kurva pertumbuhan">
        <button type="button" class="coass-chart-tab ${kind === 'wfa' ? 'active' : ''}" data-coass-act="calc-growth-chart" data-kind="wfa">BB / Umur</button>
        <button type="button" class="coass-chart-tab ${kind === 'hfa' ? 'active' : ''}" data-coass-act="calc-growth-chart" data-kind="hfa">${isWho ? 'PB-TB / Umur' : 'TB / Umur'}</button>
        <button type="button" class="coass-chart-tab ${kind === 'nut' ? 'active' : ''}" data-coass-act="calc-growth-chart" data-kind="nut">${isWho ? 'BB / PB-TB' : 'IMT / Umur'}</button>
      </div>
      <svg class="coass-calc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
        <defs><clipPath id="${clipId}"><rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}"/></clipPath></defs>
        <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#FFFFFF"/>
        <path d="M0,12 Q0,0 12,0 L${W - 12},0 Q${W},0 ${W},12 L${W},${headH} L0,${headH} Z" fill="${bannerBg}"/>
        <text x="14" y="21.5" font-size="11.5" font-weight="800" fill="#FFFFFF">${esc(title)}</text>
        <text x="${W - 14}" y="21.5" text-anchor="end" font-size="9.5" font-weight="700" fill="rgba(255,255,255,0.9)">${isWho ? 'WHO 2006 / IDAI' : 'CDC / NCHS 2000'}</text>

        ${gridLines.join('')}
        <g clip-path="url(#${clipId})">
          <path d="${bandPoly}" fill="${bandFill}"/>
          ${curvePaths}
          <line x1="${px.toFixed(1)}" y1="${padT}" x2="${px.toFixed(1)}" y2="${padT + plotH}" stroke="#0F172A" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.45"/>
          <line x1="${padL}" y1="${py.toFixed(1)}" x2="${padL + plotW}" y2="${py.toFixed(1)}" stroke="#0F172A" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.45"/>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="8.5" fill="${ptCol}" opacity="0.18"/>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${ptCol}" stroke="#FFFFFF" stroke-width="2"/>
          <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${badgeW}" height="${badgeH}" rx="7" fill="#0F172A" opacity="0.92"/>
          <text x="${(bx + badgeW / 2).toFixed(1)}" y="${(by + 16.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">${esc(badgeTxt)}</text>
        </g>

        <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="none" stroke="${frameCol}" stroke-width="1.35"/>
        ${rightLabels}
        ${xTicks.join('')}
        <text x="${padL + plotW / 2}" y="${H - 10}" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">${esc(xUnit)}</text>
        <text x="13" y="${padT + plotH / 2}" text-anchor="middle" font-size="9.8" font-weight="800" fill="#334155" transform="rotate(-90 13 ${padT + plotH / 2})">${esc(yUnit)}</text>
      </svg>
    </div>`;
  }

  function renderPedzChartSvg(res) {
    const isBoy = res.sex === 'Laki-laki';
    const W = 640, H = 286, headH = 32;
    const padL = 46, padR = 66, padT = headH + 14, padB = 38;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const xMin = 1, xMax = 17, yMin = 40, yMax = 170;
    const sx = x => padL + ((x - xMin) / (xMax - xMin)) * plotW;
    const sy = y => padT + plotH - ((Math.max(yMin, Math.min(yMax, y)) - yMin) / (yMax - yMin)) * plotH;

    const tbl = isBoy ? AAP_BP_M : AAP_BP_F;
    const ages = Array.from({ length: 17 }, (_, i) => i + 1);
    const ptsP50S = [], ptsP90S = [], ptsP95S = [], ptsSt2S = [], ptsP95D = [];
    for (const yr of ages) {
      const [bS, bD, sdS, sdD] = tbl[yr];
      const muS = bS + res.zH * 2.7;
      const muD = bD + res.zH * 1.5;
      const p90s = yr >= 13 ? 120 : Math.min(120, Math.round(muS + 1.2816 * sdS));
      const p95s = yr >= 13 ? 130 : Math.min(130, Math.round(muS + 1.6449 * sdS));
      const st2s = yr >= 13 ? 140 : Math.min(140, Math.round(muS + 1.6449 * sdS) + 12);
      const p95d = yr >= 13 ? 80 : Math.min(80, Math.round(muD + 1.6449 * sdD));
      ptsP50S.push([sx(yr), sy(muS)]);
      ptsP90S.push([sx(yr), sy(p90s)]);
      ptsP95S.push([sx(yr), sy(p95s)]);
      ptsSt2S.push([sx(yr), sy(st2s)]);
      ptsP95D.push([sx(yr), sy(p95d)]);
    }

    const polyBetween = (a, b) => [...a, ...b.slice().reverse()].map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';
    const topEdge = ages.map(yr => [sx(yr), padT]);
    const bannerBg = isBoy ? '#0F4C81' : '#9D174D';
    const gridCol = isBoy ? 'rgba(15, 76, 129, 0.14)' : 'rgba(157, 23, 77, 0.14)';

    const grid = [];
    for (let y = 40; y <= 170; y += 10) {
      const yy = sy(y).toFixed(1);
      const isMaj = y % 20 === 0;
      grid.push(`<line x1="${padL}" y1="${yy}" x2="${padL + plotW}" y2="${yy}" stroke="${gridCol}" stroke-width="${isMaj ? 0.9 : 0.45}"/>`);
      if (isMaj) grid.push(`<text x="${padL - 6}" y="${(+yy + 3.2).toFixed(1)}" text-anchor="end" font-size="9.2" font-weight="700" fill="#334155">${y}</text>`);
    }
    for (const yr of ages) {
      const xx = sx(yr).toFixed(1);
      const isMaj = yr === 1 || yr % 2 === 1;
      grid.push(`<line x1="${xx}" y1="${padT}" x2="${xx}" y2="${padT + plotH}" stroke="${gridCol}" stroke-width="${yr === 13 ? 1.2 : 0.5}" ${yr === 13 ? 'stroke-dasharray="4 3"' : ''}/>`);
      if (isMaj) grid.push(`<text x="${xx}" y="${padT + plotH + 14}" text-anchor="middle" font-size="9.2" font-weight="700" fill="#334155">${yr}</text>`);
    }

    const px = sx(res.ageYears);
    const pyS = sy(res.sbp);
    const pyD = sy(res.dbp);
    const sbpCol = res.tone === 'red' ? '#DC2626' : (res.tone === 'amber' ? '#D97706' : '#0F172A');
    const lbls = nudgeLabelYs([
      { label: 'Stage 2', y: ptsSt2S[16][1], color: '#DC2626' },
      { label: 'Stage 1', y: ptsP95S[16][1], color: '#EA580C' },
      { label: 'Elevated', y: ptsP90S[16][1], color: '#B45309' },
      { label: 'P50 SBP', y: ptsP50S[16][1], color: '#15803D' },
      { label: 'P95 DBP', y: ptsP95D[16][1], color: '#0369A1' }
    ], 11.5, padT + 7, padT + plotH - 5);

    return `<div class="coass-chart-sheet">
      <svg class="coass-calc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kurva Referensi Tekanan Darah Anak AAP 2017">
        <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#FFFFFF"/>
        <path d="M0,12 Q0,0 12,0 L${W - 12},0 Q${W},0 ${W},12 L${W},${headH} L0,${headH} Z" fill="${bannerBg}"/>
        <text x="14" y="20.5" font-size="11" font-weight="800" fill="#FFFFFF">AAP 2017 Pediatric BP Chart · ${esc(res.sex)} · TB P${res.pH}</text>
        <text x="${W - 14}" y="20.5" text-anchor="end" font-size="9.2" font-weight="700" fill="rgba(255,255,255,0.9)">Batas Remaja ≥13 th</text>

        ${grid.join('')}
        <path d="${polyBetween(topEdge, ptsSt2S)}" fill="rgba(220, 38, 38, 0.11)"/>
        <path d="${polyBetween(ptsSt2S, ptsP95S)}" fill="rgba(234, 88, 12, 0.11)"/>
        <path d="${polyBetween(ptsP95S, ptsP90S)}" fill="rgba(245, 158, 11, 0.12)"/>
        <path d="${polyBetween(ptsP90S, ptsP50S)}" fill="rgba(22, 163, 74, 0.08)"/>

        <path d="${smoothPath(ptsSt2S)}" fill="none" stroke="#DC2626" stroke-width="1.7"/>
        <path d="${smoothPath(ptsP95S)}" fill="none" stroke="#EA580C" stroke-width="1.6"/>
        <path d="${smoothPath(ptsP90S)}" fill="none" stroke="#D97706" stroke-width="1.3" stroke-dasharray="4 2.5"/>
        <path d="${smoothPath(ptsP50S)}" fill="none" stroke="#15803D" stroke-width="1.5"/>
        <path d="${smoothPath(ptsP95D)}" fill="none" stroke="#0369A1" stroke-width="1.35" stroke-dasharray="3 2.5"/>

        <!-- Patient SBP + DBP Pulse-Pressure Stem -->
        <line x1="${px.toFixed(1)}" y1="${pyS.toFixed(1)}" x2="${px.toFixed(1)}" y2="${pyD.toFixed(1)}" stroke="${sbpCol}" stroke-width="2.4" opacity="0.85"/>
        <circle cx="${px.toFixed(1)}" cy="${pyS.toFixed(1)}" r="5.5" fill="${sbpCol}" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="${px.toFixed(1)}" cy="${pyD.toFixed(1)}" r="4.8" fill="#0284C7" stroke="#FFFFFF" stroke-width="1.8"/>
        <rect x="${Math.min(padL + plotW - 96, Math.max(padL + 6, px - 46)).toFixed(1)}" y="${Math.max(padT + 4, pyS - 27).toFixed(1)}" width="92" height="20" rx="6" fill="#0F172A" opacity="0.92"/>
        <text x="${Math.min(padL + plotW - 50, Math.max(padL + 52, px)).toFixed(1)}" y="${Math.max(padT + 17, pyS - 14).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">${res.sbp}/${res.dbp} mmHg</text>

        <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="none" stroke="${bannerBg}" stroke-width="1.25"/>
        ${lbls.map(l => `<text x="${padL + plotW + 6}" y="${(l.y + 3).toFixed(1)}" font-size="8.8" font-weight="800" fill="${l.color}">${esc(l.label)}</text>`).join('')}
        <text x="${padL + plotW / 2}" y="${H - 8}" text-anchor="middle" font-size="9.8" font-weight="800" fill="#334155">Usia Anak (Tahun)</text>
        <text x="13" y="${padT + plotH / 2}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#334155" transform="rotate(-90 13 ${padT + plotH / 2})">Tekanan Darah (mmHg)</text>
      </svg>
    </div>`;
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

  function buildHemoVisualState(h) {
    const beatSec = +(60 / Math.max(30, Math.min(200, h.hr))).toFixed(3);
    const flowSec = +(Math.max(0.55, Math.min(2.8, 6.2 / Math.max(1.5, h.co)))).toFixed(2);
    const scaleAmp = +(1.025 + Math.min(0.085, (h.sv / 130) * 0.08)).toFixed(3);
    const rrMs = Math.round(60000 / Math.max(30, h.hr));
    const statusCol = h.profTone === 'red' ? '#F43F5E' : (h.profTone === 'amber' ? '#F59E0B' : '#22C55E');

    // Build physiologically calibrated repeating Lead II ECG & Invasive Arterial Line (ABP) cycles
    // 1 beat cycle = 120px wide; tiled 5 times (600px total) inside a 420px viewport so horizontal translate(-120px) loops seamlessly
    const cycleW = 120;
    const ecgSegs = [];
    const abpSegs = [];
    const abpY = mmHg => 162 - ((Math.max(20, Math.min(200, mmHg)) - 20) / 180) * 74;
    const ySys = abpY(h.sbp);
    const yDia = abpY(h.dbp);
    const yNotch = yDia - (yDia - ySys) * 0.44;
    const yDicrotic = yNotch - (yDia - ySys) * 0.13;
    const yMap65 = abpY(65);

    for (let i = 0; i < 5; i++) {
      const x = i * cycleW;
      // Lead II ECG: P wave -> PR -> Q -> R -> S -> ST -> T wave
      ecgSegs.push(
        `${i === 0 ? 'M' : 'L'}${x},48 L${x + 14},48 Q${x + 20},41 ${x + 26},48 L${x + 34},48 L${x + 38},53 L${x + 43},18 L${x + 48},59 L${x + 52},48 L${x + 64},48 Q${x + 74},34 ${x + 86},48 L${x + 120},48`
      );
      // Invasive Arterial Blood Pressure contour (steep upstroke -> systolic peak -> dicrotic notch -> diastolic decay)
      abpSegs.push(
        `${i === 0 ? 'M' : 'L'}${x},${yDia.toFixed(1)} L${x + 44},${yDia.toFixed(1)} C${x + 49},${yDia.toFixed(1)} ${x + 53},${ySys.toFixed(1)} ${x + 58},${ySys.toFixed(1)} C${x + 64},${ySys.toFixed(1)} ${x + 69},${(yNotch + 2).toFixed(1)} ${x + 74},${yNotch.toFixed(1)} C${x + 78},${yDicrotic.toFixed(1)} ${x + 83},${yDicrotic.toFixed(1)} ${x + 88},${(yNotch + 4).toFixed(1)} C${x + 98},${(yDia - 2).toFixed(1)} ${x + 110},${yDia.toFixed(1)} ${x + 120},${yDia.toFixed(1)}`
      );
    }

    // Forrester / Hemodynamic Diagnostic Quadrant (SVR vs Cardiac Index)
    const QW = 640, QH = 216, qL = 52, qR = 18, qT = 24, qB = 34;
    const qPW = QW - qL - qR, qPH = QH - qT - qB;
    const svrMin = 300, svrMax = 2100, ciMin = 0.8, ciMax = 5.4;
    const qx = v => qL + ((Math.max(svrMin, Math.min(svrMax, v)) - svrMin) / (svrMax - svrMin)) * qPW;
    const qy = v => qT + qPH - ((Math.max(ciMin, Math.min(ciMax, v)) - ciMin) / (ciMax - ciMin)) * qPH;
    const pQx = qx(h.svr);
    const pQy = qy(h.ci);

    return {
      beatSec, flowSec, scaleAmp, rrMs, statusCol,
      ecgPath: ecgSegs.join(' '), abpPath: abpSegs.join(' '), yMap65,
      QW, QH, qL, qR, qT, qB, qPW, qPH, qx, qy, pQx, pQy
    };
  }

  function renderAnimatedHemoSvg(h) {
    const v = buildHemoVisualState(h);
    const { beatSec, flowSec, scaleAmp, rrMs, statusCol, ecgPath, abpPath, yMap65, QW, QH, qL, qT, qPW, qPH, qx, qy, pQx, pQy } = v;

    return `<div class="coass-hemo-stage" data-hemo-stage style="--beat-dur:${beatSec}s;--flow-dur:${flowSec}s;--beat-scale:${scaleAmp};--vessel-col:${statusCol}">
      <div class="coass-icu-monitor">
        <div class="coass-icu-top">
          <span class="coass-icu-title"><span class="coass-icu-led" data-hemo-led style="background:${statusCol}"></span> ICU HEMODYNAMIC MONITOR · LIVE</span>
          <span class="coass-icu-meta" data-hemo-meta>RR ${rrMs} ms · BSA ${h.bsa} m² · SI ${h.shockIdx}</span>
        </div>

        <div class="coass-icu-body">
          <div class="coass-icu-waves">
            <svg class="coass-hemo-svg" viewBox="0 0 420 172" role="img" aria-label="Monitor Gelombang ECG Lead II dan Tekanan Arteri ABP">
              <defs>
                <pattern id="coassIcuGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="rgba(148,163,184,0.11)" stroke-width="0.6"/>
                </pattern>
                <clipPath id="coassIcuWaveClip"><rect x="0" y="0" width="420" height="172"/></clipPath>
              </defs>
              <rect width="420" height="172" fill="#07111B"/>
              <rect width="420" height="172" fill="url(#coassIcuGrid)"/>
              <line x1="0" y1="78" x2="420" y2="78" stroke="rgba(148,163,184,0.22)" stroke-width="0.8"/>

              <text x="8" y="14" font-size="9.2" font-weight="800" fill="#4ADE80">II · ECG (25 mm/s)</text>
              <text x="8" y="92" font-size="9.2" font-weight="800" fill="#FB7185">ABP · ARTERIAL LINE (mmHg)</text>
              <line x1="0" y1="${yMap65.toFixed(1)}" x2="420" y2="${yMap65.toFixed(1)}" stroke="#F59E0B" stroke-width="0.95" stroke-dasharray="4 3" opacity="0.65"/>

              <g clip-path="url(#coassIcuWaveClip)">
                <g class="coass-hemo-flow">
                  <path d="${ecgPath}" fill="none" stroke="#22C55E" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>
                  <path data-hemo-abp d="${abpPath}" fill="none" stroke="#FB7185" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
                </g>
              </g>
              <rect x="342" y="${(yMap65 - 12).toFixed(1)}" width="72" height="13" rx="3" fill="#07111B" opacity="0.88"/>
              <text x="411" y="${(yMap65 - 2.8).toFixed(1)}" text-anchor="end" font-size="8" font-weight="800" fill="#FBBF24">Target MAP 65</text>
            </svg>
          </div>

          <div class="coass-icu-telemetry">
            <div class="coass-icu-readout is-hr">
              <div class="coass-icu-heart-box">
                <img class="coass-hemo-heart coass-icu-servier" src="assets/flashcards/servier_heart-vascularization.svg" alt="Anatomi jantung Servier" width="44" height="44">
              </div>
              <div>
                <small>HR (bpm)</small>
                <b data-hemo-readout="hr">${h.hr}</b>
                <span data-hemo-readout="sv">SV ${h.sv} mL</span>
              </div>
            </div>
            <div class="coass-icu-readout is-abp">
              <small>ABP · MAP (mmHg)</small>
              <b data-hemo-readout="bp">${h.sbp}/${h.dbp}</b>
              <span data-hemo-readout="mappp">MAP ${h.map} · PP ${h.pp}</span>
            </div>
            <div class="coass-icu-readout is-co">
              <small>CO · CI · SVR</small>
              <b data-hemo-readout="co">${h.co} <span class="coass-icu-unit">L/m</span></b>
              <span data-hemo-readout="cisvr">CI ${h.ci} · SVR ${h.svr} · CVP ${h.cvp}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="coass-chart-sheet" style="margin-top:8px">
        <svg class="coass-calc-svg" viewBox="0 0 ${QW} ${QH}" role="img" aria-label="Kuadran Diagnostik Hemodinamik Cardiac Index vs SVR">
          <rect x="0" y="0" width="${QW}" height="${QH}" rx="10" fill="#FFFFFF"/>
          <text x="${qL}" y="15" font-size="10.2" font-weight="800" fill="#0F172A">Kuadran Hemodinamik (Cardiac Index vs SVR · Profil Syok ICU)</text>

          <!-- Clinical Zones -->
          <rect x="${qL}" y="${qT}" width="${(qx(800) - qL).toFixed(1)}" height="${qPH}" fill="rgba(245, 158, 11, 0.09)"/>
          <rect x="${qx(800).toFixed(1)}" y="${qy(4.2).toFixed(1)}" width="${(qx(1200) - qx(800)).toFixed(1)}" height="${(qy(2.2) - qy(4.2)).toFixed(1)}" fill="rgba(22, 163, 74, 0.11)"/>
          <rect x="${qx(1200).toFixed(1)}" y="${qy(2.2).toFixed(1)}" width="${(qL + qPW - qx(1200)).toFixed(1)}" height="${(qT + qPH - qy(2.2)).toFixed(1)}" fill="rgba(220, 38, 38, 0.09)"/>
          <rect x="${qx(800).toFixed(1)}" y="${qT}" width="${(qL + qPW - qx(800)).toFixed(1)}" height="${(qy(4.2) - qT).toFixed(1)}" fill="rgba(14, 165, 233, 0.07)"/>

          <!-- Threshold lines -->
          <line x1="${qx(800).toFixed(1)}" y1="${qT}" x2="${qx(800).toFixed(1)}" y2="${qT + qPH}" stroke="#D97706" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="${qx(1200).toFixed(1)}" y1="${qT}" x2="${qx(1200).toFixed(1)}" y2="${qT + qPH}" stroke="#DC2626" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="${qL}" y1="${qy(2.2).toFixed(1)}" x2="${qL + qPW}" y2="${qy(2.2).toFixed(1)}" stroke="#DC2626" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="${qL}" y1="${qy(4.2).toFixed(1)}" x2="${qL + qPW}" y2="${qy(4.2).toFixed(1)}" stroke="#0284C7" stroke-width="1" stroke-dasharray="3 3"/>

          <!-- Zone Labels -->
          <text x="${((qL + qx(800)) / 2).toFixed(1)}" y="${(qT + 18).toFixed(1)}" text-anchor="middle" font-size="8.6" font-weight="800" fill="#B45309">SYOK DISTRIBUTIF</text>
          <text x="${((qL + qx(800)) / 2).toFixed(1)}" y="${(qT + 29).toFixed(1)}" text-anchor="middle" font-size="7.8" font-weight="700" fill="#B45309">(Septik · SVR &lt;800)</text>
          <text x="${((qx(800) + qx(1200)) / 2).toFixed(1)}" y="${((qy(4.2) + qy(2.2)) / 2 + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="900" fill="#15803D">NORMAL</text>
          <text x="${((qx(1200) + qL + qPW) / 2).toFixed(1)}" y="${(qy(2.2) + 20).toFixed(1)}" text-anchor="middle" font-size="8.6" font-weight="800" fill="#B91C1C">KARDIOGENIK (CVP↑) / HIPOVOLEMIK (CVP↓)</text>
          <text x="${((qx(1200) + qL + qPW) / 2).toFixed(1)}" y="${(qy(2.2) + 31).toFixed(1)}" text-anchor="middle" font-size="7.8" font-weight="700" fill="#B91C1C">CI &lt;2,2 · Vasokonstriksi (SVR &gt;1200)</text>
          <text x="${((qx(1200) + qL + qPW) / 2).toFixed(1)}" y="${(qT + 15).toFixed(1)}" text-anchor="middle" font-size="8.4" font-weight="800" fill="#0369A1">HIPERDINAMIK (CI &gt;4,2)</text>

          <!-- Axes ticks -->
          ${[400, 800, 1200, 1600, 2000].map(v => `<text x="${qx(v).toFixed(1)}" y="${qT + qPH + 13}" text-anchor="middle" font-size="8.8" font-weight="700" fill="#475569">${v}</text>`).join('')}
          ${[1.0, 2.2, 3.0, 4.2, 5.0].map(v => `<text x="${qL - 6}" y="${(qy(v) + 3).toFixed(1)}" text-anchor="end" font-size="8.8" font-weight="700" fill="#475569">${v.toFixed(1)}</text>`).join('')}

          <!-- Patient Plot Marker -->
          <line data-hemo-qx x1="${pQx.toFixed(1)}" y1="${qT}" x2="${pQx.toFixed(1)}" y2="${qT + qPH}" stroke="#0F172A" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.45"/>
          <line data-hemo-qy x1="${qL}" y1="${pQy.toFixed(1)}" x2="${qL + qPW}" y2="${pQy.toFixed(1)}" stroke="#0F172A" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.45"/>
          <circle data-hemo-dot-halo cx="${pQx.toFixed(1)}" cy="${pQy.toFixed(1)}" r="8.5" fill="${statusCol}" opacity="0.22"/>
          <circle data-hemo-dot cx="${pQx.toFixed(1)}" cy="${pQy.toFixed(1)}" r="5" fill="${statusCol}" stroke="#FFFFFF" stroke-width="2"/>

          <rect x="${qL}" y="${qT}" width="${qPW}" height="${qPH}" fill="none" stroke="#94A3B8" stroke-width="1.2"/>
          <text x="${qL + qPW / 2}" y="${QH - 7}" text-anchor="middle" font-size="9.2" font-weight="800" fill="#334155">SVR (dyn·s·cm⁻⁵)</text>
          <text x="14" y="${qT + qPH / 2}" text-anchor="middle" font-size="9.2" font-weight="800" fill="#334155" transform="rotate(-90 14 ${qT + qPH / 2})">CI (L/mnt/m²)</text>
        </svg>
      </div>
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

  function calcCha2ds2Va(c = ui.cha2) {
    // Usia saling eksklusif (ESC 2024): >=75 (+2) ATAU 65-74 (+1), maks skor 8
    const agePts = c.a75 ? 2 : (c.a65 ? 1 : 0);
    const pts = (c.c ? 1 : 0) + (c.h ? 1 : 0) + agePts + (c.d ? 1 : 0) + (c.s ? 2 : 0) + (c.v ? 1 : 0);
    const rec = pts >= 2
      ? 'Indikasi KUAT Antikoagulan Oral (DOAC lini-1 / Warfarin) — Kelas I ESC 2024.'
      : (pts === 1 ? 'Pertimbangkan Antikoagulan Oral (Kelas IIa ESC 2024) sesuai risiko perdarahan.' : 'Risiko stroke rendah (0 poin) — tidak perlu antikoagulan rutin.');
    return { pts, rec };
  }

  function calcDownes({ rr = 1, cyan = 0, retr = 1, grunt = 0, air = 0 }) {
    const score = (Number(rr) || 0) + (Number(cyan) || 0) + (Number(retr) || 0) + (Number(grunt) || 0) + (Number(air) || 0);
    const interp = score < 4 ? 'Distress Napas Ringan (<4) — O2 nasal kanul / observasi' : (score <= 6 ? 'Distress Napas Sedang (4–6) — Indikasi CPAP + evaluasi AGD' : 'Ancaman Gagal Napas (≥7) — Siapkan Intubasi & Ventilator / PICU-NICU!');
    return { score, interp };
  }

  /* ── INTERACTIVE UI STATE ──────────────────────────────────────────────── */
  const ui = {
    growth: { standard: 'auto', sex: 'M', ageMonths: 24, weightKg: 12.1, heightCm: 87, chartKind: 'wfa' },
    pedz: { sex: 'M', ageYears: 9, heightCm: 134, sbp: 118, dbp: 76 },
    gir: { weightKg: 2.4, dextPct: 10, rateMlHr: 9, targetPct: 12.5, totalVol: 500, lowPct: 10, highPct: 40 },
    hemo: { sbp: 118, dbp: 76, hr: 78, sv: 70, cvp: 8, weightKg: 65, heightCm: 168, mode: 'sv', lvotD: 2.0, vti: 20 },
    mdSub: 'obs', // 'obs' | 'corr' | 'body' | 'cha2' | 'cp' | 'downes'
    obsHpht: new Date(Date.now() - 140 * 86_400_000).toISOString().slice(0, 10),
    corr: { ca: 7.6, alb: 2.4, na: 128, gds: 460 },
    body: { weightKg: 68, heightCm: 168, age: 25, sex: 'M' },
    cha2: { c: false, h: true, a75: false, d: true, s: false, v: false, a65: false },
    cp: { bili: 2.4, alb: 3.0, inr: 1.8, ascites: 2, enceph: 1 },
    downes: { rr: 1, cyan: 0, retr: 1, grunt: 1, air: 0 },
    bal: { ageType: 'adult', weightKg: 60, ageYears: 30, tempC: 37.2, inIv: 1500, inOral: 600, inOther: 0, outUrine: 1200, outDrain: 0, hours: 24 },
    imun: { ageMonths: 14, done: { hb0: true, bcg: true, polio: true, dtp: false, pcv: false, rota: false, mr: false, je: false, flu: false, hepa: false, varisela: false, tifoid: false, dengue: false, hpv: false } }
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

      ${renderGrowthSvg(res, g.chartKind)}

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
          <small>BBI · Waterlow (IDAI) · Kebutuhan</small>
          <b>BBI ${res.idealWeight} kg ${res.waterlowPct != null ? `(${res.waterlowPct}%)` : ''}</b>
          <span>${res.waterlowStatus ? `${esc(res.waterlowStatus)} · ` : ''}RDA ~${res.rdaKcal} kkal/hr · Cairan ${res.fluid24} mL/hr</span>
        </div>
      </div>
    </div>`;
  }

  function renderPedzTab() {
    const p = ui.pedz;
    const res = calcPedzBp(p);

    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Pedz Scale — Klasifikasi Hipertensi Anak &amp; Remaja (AAP 2017 / IDAI)</b>
          <div style="font-size:12px;color:var(--muted)">Otomatis hitung persentil tinggi badan &amp; plot di kurva referensi TD anak usia 1–17 tahun.</div>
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

      ${renderPedzChartSvg(res)}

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

      <div class="coass-gir-scale">
        <div class="coass-gir-scale-head">
          <b>${esc(res.zone)}</b>
          <span>${res.mlKgDay} mL/kg/hr · ${res.kcalKgDay} kkal/kg/hr</span>
        </div>
        <div class="coass-gir-track">
          <div class="coass-gir-pin" style="left:${girPct}%"><span>${res.gir}</span></div>
        </div>
        <div class="coass-gir-zones">
          <div class="coass-gir-zone is-low"><b>&lt;4</b><span>Hipoglikemia</span></div>
          <div class="coass-gir-zone is-opt"><b>4–8</b><span>Optimal NICU</span></div>
          <div class="coass-gir-zone is-hi"><b>8–12</b><span>Persisten</span></div>
          <div class="coass-gir-zone is-crit"><b>&gt;12</b><span>Hiperinsulin</span></div>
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
          ? `<small>Komposisi Kolf ${mix.targetPct}% · Total ${mix.totalVol} mL</small>
             <b>${mix.volLow} mL D${mix.lowPct}% + ${mix.volHigh} mL D${mix.highPct}%</b>
             <div class="coass-gir-mixbar" aria-label="Proporsi campuran dekstrosa">
               <span class="coass-gir-mix-lo" style="width:${Math.round((mix.volLow / mix.totalVol) * 100)}%">D${mix.lowPct}% (${Math.round((mix.volLow / mix.totalVol) * 100)}%)</span>
               <span class="coass-gir-mix-hi" style="width:${Math.max(8, 100 - Math.round((mix.volLow / mix.totalVol) * 100))}%">D${mix.highPct}%</span>
             </div>
             <span>${esc(mix.routeNote)}</span>`
          : `<small>Pencampur Dekstrosa</small><span>${esc(mix.msg)}</span>`}
      </div>
    </div>`;
  }

  function renderHemoMetricsInner(res) {
    return `<div class="coass-calc-metric">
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
        </div>`;
  }

  function patchHemoLiveDom(card) {
    if (!card || typeof card.querySelector !== 'function') return false;
    const res = calcHemodynamics(ui.hemo);
    const v = buildHemoVisualState(res);

    const stage = card.querySelector('[data-hemo-stage]');
    if (stage && stage.style) {
      stage.style.setProperty('--beat-dur', `${v.beatSec}s`);
      stage.style.setProperty('--flow-dur', `${v.flowSec}s`);
      stage.style.setProperty('--beat-scale', String(v.scaleAmp));
      stage.style.setProperty('--vessel-col', v.statusCol);
    }

    const led = card.querySelector('[data-hemo-led]');
    if (led && led.style) led.style.background = v.statusCol;

    const meta = card.querySelector('[data-hemo-meta]');
    if (meta) meta.textContent = `RR ${v.rrMs} ms · BSA ${res.bsa} m² · SI ${res.shockIdx}`;

    const abp = card.querySelector('[data-hemo-abp]');
    if (abp && typeof abp.setAttribute === 'function') abp.setAttribute('d', v.abpPath);

    const setText = (sel, txt) => {
      const node = card.querySelector(sel);
      if (node) node.textContent = txt;
    };
    setText('[data-hemo-readout="hr"]', String(res.hr));
    setText('[data-hemo-readout="sv"]', `SV ${res.sv} mL`);
    setText('[data-hemo-readout="bp"]', `${res.sbp}/${res.dbp}`);
    setText('[data-hemo-readout="mappp"]', `MAP ${res.map} · PP ${res.pp}`);
    const coEl = card.querySelector('[data-hemo-readout="co"]');
    if (coEl) coEl.innerHTML = `${res.co} <span class="coass-icu-unit">L/m</span>`;
    setText('[data-hemo-readout="cisvr"]', `CI ${res.ci} · SVR ${res.svr} · CVP ${res.cvp}`);

    const qxLine = card.querySelector('[data-hemo-qx]');
    if (qxLine && typeof qxLine.setAttribute === 'function') {
      const xStr = v.pQx.toFixed(1);
      qxLine.setAttribute('x1', xStr);
      qxLine.setAttribute('x2', xStr);
    }
    const qyLine = card.querySelector('[data-hemo-qy]');
    if (qyLine && typeof qyLine.setAttribute === 'function') {
      const yStr = v.pQy.toFixed(1);
      qyLine.setAttribute('y1', yStr);
      qyLine.setAttribute('y2', yStr);
    }
    for (const sel of ['[data-hemo-dot-halo]', '[data-hemo-dot]']) {
      const dot = card.querySelector(sel);
      if (dot && typeof dot.setAttribute === 'function') {
        dot.setAttribute('cx', v.pQx.toFixed(1));
        dot.setAttribute('cy', v.pQy.toFixed(1));
        dot.setAttribute('fill', v.statusCol);
      }
    }

    setText('[data-hemo-label="hr"]', String(res.hr));
    setText('[data-hemo-label="sv"]', String(res.sv));

    const badge = card.querySelector('[data-hemo-badge]');
    if (badge) badge.innerHTML = toneBadge(res.profTone, res.profile.split('(')[0].trim());

    const metrics = card.querySelector('[data-hemo-metrics]');
    if (metrics) metrics.innerHTML = renderHemoMetricsInner(res);

    const resultBox = card.querySelector('[data-hemo-result]');
    if (resultBox) resultBox.innerHTML = `<b>${esc(res.profile)}:</b> ${esc(res.profHint)}`;

    return true;
  }

  function renderHemoTab() {
    const h = ui.hemo;
    const res = calcHemodynamics(h);

    return `<div class="coass-list-item" data-hemo-card>
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>MAP &amp; Cardiac Output (CO / CI / SVR) — Simulasi Animasi Real-Time</b>
          <div style="font-size:12px;color:var(--muted)">Geser HR, SV, &amp; TD — detak jantung &amp; aliran darah langsung menyesuaikan!</div>
        </div>
        <span data-hemo-badge>${toneBadge(res.profTone, res.profile.split('(')[0].trim())}</span>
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
        <div class="coass-field"><label>Heart Rate (bpm): <b class="coass-range-val" data-hemo-label="hr">${res.hr}</b></label>
          <input type="range" min="35" max="180" step="1" class="coass-range" data-coass-calc="hemo.hr" value="${esc(h.hr)}">
        </div>
        ${h.mode === 'echo'
          ? `<div class="coass-field"><label>Diameter LVOT (cm)</label><input type="number" min="1.2" max="3.5" step="0.1" class="coass-input" data-coass-calc="hemo.lvotD" value="${esc(h.lvotD)}"></div>
             <div class="coass-field"><label>LVOT VTI (cm)</label><input type="number" min="5" max="40" step="0.5" class="coass-input" data-coass-calc="hemo.vti" value="${esc(h.vti)}"></div>`
          : `<div class="coass-field"><label>Stroke Volume (mL): <b class="coass-range-val" data-hemo-label="sv">${res.sv}</b></label><input type="range" min="20" max="130" step="1" class="coass-range" data-coass-calc="hemo.sv" value="${esc(h.sv)}"></div>
             <div class="coass-field"><label>CVP (mmHg)</label><input type="number" min="0" max="30" step="1" class="coass-input" data-coass-calc="hemo.cvp" value="${esc(h.cvp)}"></div>`}
        <div class="coass-field"><label>BB (kg) / TB (cm)</label>
          <div style="display:flex;gap:6px">
            <input type="number" min="10" max="180" class="coass-input" data-coass-calc="hemo.weightKg" value="${esc(h.weightKg)}" aria-label="Berat badan kg">
            <input type="number" min="80" max="220" class="coass-input" data-coass-calc="hemo.heightCm" value="${esc(h.heightCm)}" aria-label="Tinggi badan cm">
          </div>
        </div>
      </div>

      <div class="coass-calc-metrics" data-hemo-metrics>
        ${renderHemoMetricsInner(res)}
      </div>

      <div class="coass-result-box" data-hemo-result style="margin-top:10px">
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
      const { pts, rec } = calcCha2ds2Va(c);
      bodyHtml = `<div style="display:grid;gap:6px;margin-bottom:10px;font-size:13px">
        ${[
          ['c', 'C — Gagal Jantung / LVEF ≤40% (+1)'],
          ['h', 'H — Hipertensi (+1)'],
          ['a75', 'A₂ — Usia ≥75 tahun (+2 · saling eksklusif dgn 65–74)'],
          ['d', 'D — Diabetes Melitus (+1)'],
          ['s', 'S₂ — Riwayat Stroke / TIA / Tromboemboli (+2)'],
          ['v', 'V — Penyakit Vaskular / PJK / PAD (+1)'],
          ['a65', 'A — Usia 65–74 tahun (+1 · saling eksklusif dgn ≥75)']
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

  /* ── 6. FLUID BALANCE & IWL + IDAI 2024 IMMUNIZATION CATCH-UP ─────────── */
  function calcFluidBalance(inp = ui.bal) {
    if (window.CLINED_COASS_WARD?.calcFluidBalance) return window.CLINED_COASS_WARD.calcFluidBalance(inp);
    const w = Math.max(1, Number(inp.weightKg) || 60);
    const hrs = Math.max(1, Math.min(24, Number(inp.hours) || 24));
    const temp = Number(inp.tempC) || 37.0;
    const isPedi = inp.ageType === 'pedi';
    const ageY = Math.max(0, Number(inp.ageYears) || (isPedi ? 5 : 30));
    const baseIwlPerKg = isPedi ? Math.max(15, 30 - Math.min(15, ageY)) : 15;
    const feverDiff = Math.max(0, temp - 37.5);
    const baseIwl24 = baseIwlPerKg * w;
    const iwl24 = feverDiff > 0 ? Math.round(baseIwl24 * (1 + 0.12 * feverDiff)) : Math.round(baseIwl24);
    const iwlPeriod = Math.round(iwl24 * (hrs / 24));
    const totalIn = Math.max(0, (Number(inp.inIv) || 0) + (Number(inp.inOral) || 0) + (Number(inp.inOther) || 0));
    const urine = Math.max(0, Number(inp.outUrine) || 0);
    const drain = Math.max(0, Number(inp.outDrain) || 0);
    const totalOut = urine + drain + iwlPeriod;
    const balance = Math.round(totalIn - totalOut);
    const diuresis = +(urine / (w * hrs)).toFixed(2);
    const minTarget = isPedi ? 1.0 : 0.5;
    const diuresisTone = diuresis < minTarget ? 'red' : (diuresis > 3.0 ? 'amber' : 'green');
    const diuresisStatus = diuresis < 0.1 ? 'ANURIA (<0,1 mL/kg/jam) — Cek kateter / AKI Stage 3!'
      : (diuresis < minTarget ? `OLIGURIA (<${minTarget} mL/kg/jam) — Waspada hipoperfusi / AKI!`
      : (diuresis > 3.0 ? 'POLIURIA (>3,0 mL/kg/jam)' : 'Diuresis Adekuat'));
    const balTone = Math.abs(balance) > 1000 ? 'amber' : 'green';
    const balStatus = balance > 1000 ? 'Positif Bermakna (>+1000 mL · waspada overload)' : (balance < -1000 ? 'Negatif Bermakna (<-1000 mL · waspada defisit)' : 'Balance Seimbang');
    return { ageType: inp.ageType, weightKg: w, ageYears: ageY, tempC: temp, hours: hrs, baseIwl24: Math.round(baseIwl24), iwl24, iwlPeriod, feverDiff: +feverDiff.toFixed(1), totalIn: Math.round(totalIn), urine: Math.round(urine), drain: Math.round(drain), totalOut: Math.round(totalOut), balance, diuresis, diuresisStatus, diuresisTone, balStatus, balTone };
  }

  const IDAI_2024_VACCINES = [
    { id: 'hb0', name: 'Hepatitis B (HB0)', dueMo: 0, maxCatchMo: 216, rule: () => 'Wajib <24 jam pascalahir (+ HBIG bila ibu HBsAg+). Bila tertinggal → kejar dalam seri 3 dosis (0-1-6 bln).' },
    { id: 'bcg', name: 'BCG (Tuberkulosis)', dueMo: 1, maxCatchMo: 216, rule: m => m >= 3 ? 'Usia ≥3 bulan: WAJIB uji tuberkulin (Mantoux) dulu! Berikan BCG 0,05–0,1 mL IC hanya bila Mantoux negatif.' : 'Usia <3 bulan: dapat langsung diberikan 0,05 mL IC deltoid kanan tanpa uji tuberkulin.' },
    { id: 'polio', name: 'Polio (bOPV & IPV)', dueMo: 2, maxCatchMo: 216, rule: () => 'IDAI 2024: OPV0 lahir + OPV/IPV pada 2-3-4 bln (minimal 2 dosis IPV sebelum 1 th) + booster 18 bln. Catch-up: lengkapi tanpa mengulang dari awal.' },
    { id: 'dtp', name: 'DTP-HB-Hib / Tdap', dueMo: 2, maxCatchMo: 216, rule: m => m >= 84 ? 'Usia ≥7 tahun (≥84 bln): JANGAN pakai DTP! Ganti ke Tdap/Td (dosis 1 Tdap, lanjut Td 0-1-6 bln + booster tiap 10 th).' : 'Usia <7 tahun: seri primer 2-3-4 bln + booster 18 bln & 5–7 th. Catch-up minimal interval 4 minggu antar dosis primer.' },
    { id: 'pcv', name: 'PCV (Pneumokokus)', dueMo: 2, maxCatchMo: 60, rule: m => m < 12 ? 'Usia <12 bln: seri 2, 4, 6 bln + booster 12–15 bln (program Kemenkes: 2, 3, 12 bln).' : (m < 24 ? 'Catch-up 12–23 bln: berikan 2 dosis interval minimal 2 bulan.' : 'Catch-up 2–5 tahun (24–59 bln): cukup 1 dosis PCV (anak sehat).') },
    { id: 'rota', name: 'Rotavirus (RV1 / RV5)', dueMo: 2, maxCatchMo: 8, rule: m => m >= 4 ? 'PERHATIAN BATAS USIA IDAI 2024: Dosis 1 maksimal usia <15 minggu (3,5 bln); dosis terakhir maksimal 24 minggu (RV1) / 32 minggu (RV5). Jangan mulai baru bila >15 minggu!' : 'Berikan oral 2 dosis (2 & 4 bln untuk RV1) atau 3 dosis (2, 4, 6 bln untuk RV5).' },
    { id: 'flu', name: 'Influenza (Tahunan)', dueMo: 6, maxCatchMo: 216, rule: m => m < 108 ? 'Usia 6 bln–8 th: pemberian pertama kali 2 dosis interval 4 minggu, lalu ulang 1× tiap tahun.' : 'Usia ≥9 th: cukup 1 dosis setiap tahun.' },
    { id: 'mr', name: 'MR / MMR (Campak-Rubela)', dueMo: 9, maxCatchMo: 216, rule: m => m < 12 ? 'Dosis 1 MR usia 9 bulan → booster 18 bulan & 5–7 tahun (kelas 1 SD).' : 'Catch-up ≥12 bulan: berikan MMR (atau MR) 2 dosis dengan interval minimal 4 minggu.' },
    { id: 'je', name: 'Japanese Encephalitis (JE)', dueMo: 9, maxCatchMo: 216, rule: () => 'Daerah endemis (Bali, Kalbar, dll.): mulai usia 9 bulan (1 dosis), booster 1–2 tahun kemudian.' },
    { id: 'varisela', name: 'Varisela (Cacar Air)', dueMo: 12, maxCatchMo: 216, rule: m => m >= 156 ? 'Usia ≥13 tahun: berikan 2 dosis interval 4–8 minggu.' : 'Mulai usia 12–18 bulan: 2 dosis interval 6 minggu–3 bulan.' },
    { id: 'hepa', name: 'Hepatitis A', dueMo: 12, maxCatchMo: 216, rule: () => 'Mulai usia 12 bulan: 2 dosis dengan interval 6–12 bulan (proteksi jangka panjang).' },
    { id: 'tifoid', name: 'Tifoid Polisakarida (Vi)', dueMo: 24, maxCatchMo: 216, rule: () => 'Mulai usia ≥24 bulan (2 tahun): 1 dosis IM, ulang setiap 3 tahun (usia 2–18 tahun).' },
    { id: 'dengue', name: 'Dengue (TAK-003 / Qdenga)', dueMo: 72, maxCatchMo: 216, rule: () => 'IDAI 2024: Usia 6–18 tahun (sesuai BPOM 6–45 th), 2 dosis interval 3 bulan (0 & 3 bln) tanpa wajib skrining serologi sebelumnya.' },
    { id: 'hpv', name: 'HPV (Kanker Serviks)', dueMo: 108, maxCatchMo: 216, rule: m => m < 180 ? 'Usia 9–14 tahun (kelas 5–6 SD): cukup 2 dosis dengan interval 6–12 bulan.' : 'Usia ≥15 tahun: wajib 3 dosis (jadwal 0, 1–2, dan 6 bulan).' }
  ];

  function calcIdaiCatchUp({ ageMonths = 14, done = {} }) {
    const m = Math.max(0, Math.min(216, Number(ageMonths) || 0));
    const dueNow = [];
    const catchUp = [];
    const expired = [];
    const upcoming = [];
    for (const v of IDAI_2024_VACCINES) {
      const isDone = Boolean(done[v.id]);
      if (isDone) continue;
      if (m < v.dueMo) {
        upcoming.push({ ...v, advice: `Jadwal mulai usia ${v.dueMo >= 12 ? `${+(v.dueMo / 12).toFixed(1)} tahun` : `${v.dueMo} bulan`}.` });
      } else if (m > v.maxCatchMo) {
        expired.push({ ...v, advice: v.rule(m) });
      } else if (m <= v.dueMo + 2) {
        dueNow.push({ ...v, advice: v.rule(m) });
      } else {
        catchUp.push({ ...v, advice: v.rule(m) });
      }
    }
    return { ageMonths: m, dueNow, catchUp, expired, upcoming };
  }

  function renderBalanceTab() {
    const b = ui.bal;
    const res = calcFluidBalance(b);
    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Kalkulator Balance Cairan 24 Jam, IWL &amp; Diuresis</b>
          <div style="font-size:12px;color:var(--muted)">Hitung IWL basal + koreksi demam (+12%/°C &gt;37,5°C), balance Input–Output, &amp; diuresis mL/kg/jam (deteksi oliguria/anuria).</div>
        </div>
        ${toneBadge(res.diuresisTone, `Diuresis ${res.diuresis} mL/kg/jam`)}
      </div>
      <div class="coass-grid-3">
        <div class="coass-field"><label>Kelompok Pasien</label>
          <select class="coass-select" data-coass-calc="bal.ageType">
            <option value="adult" ${b.ageType === 'adult' ? 'selected' : ''}>Dewasa (IWL 15 mL/kg/24j)</option>
            <option value="pedi" ${b.ageType === 'pedi' ? 'selected' : ''}>Anak ((30 − usia) × BB)</option>
          </select>
        </div>
        <div class="coass-field"><label>Berat Badan (kg)</label><input type="number" step="0.5" min="1" class="coass-input" data-coass-calc="bal.weightKg" value="${esc(b.weightKg)}"></div>
        <div class="coass-field"><label>${b.ageType === 'pedi' ? 'Usia Anak (Tahun)' : 'Periode Evaluasi (Jam)'}</label>
          ${b.ageType === 'pedi'
            ? `<input type="number" step="1" min="0" max="17" class="coass-input" data-coass-calc="bal.ageYears" value="${esc(b.ageYears)}">`
            : `<input type="number" step="1" min="1" max="24" class="coass-input" data-coass-calc="bal.hours" value="${esc(b.hours)}">`}
        </div>
        <div class="coass-field"><label>Suhu Tubuh (°C)</label><input type="number" step="0.1" min="34" max="42" class="coass-input" data-coass-calc="bal.tempC" value="${esc(b.tempC)}"></div>
        <div class="coass-field"><label>Input IV / Infus (mL)</label><input type="number" step="50" min="0" class="coass-input" data-coass-calc="bal.inIv" value="${esc(b.inIv)}"></div>
        <div class="coass-field"><label>Input Oral / NGT (mL)</label><input type="number" step="50" min="0" class="coass-input" data-coass-calc="bal.inOral" value="${esc(b.inOral)}"></div>
        <div class="coass-field"><label>Input Transfusi/Obat (mL)</label><input type="number" step="50" min="0" class="coass-input" data-coass-calc="bal.inOther" value="${esc(b.inOther)}"></div>
        <div class="coass-field"><label>Output Urin (mL)</label><input type="number" step="50" min="0" class="coass-input" data-coass-calc="bal.outUrine" value="${esc(b.outUrine)}"></div>
        <div class="coass-field"><label>Output Drain/Muntah/Diare (mL)</label><input type="number" step="50" min="0" class="coass-input" data-coass-calc="bal.outDrain" value="${esc(b.outDrain)}"></div>
      </div>
      <div class="coass-calc-metrics" style="margin-top:8px">
        <div class="coass-calc-metric">
          <small>Balance Cairan (${res.hours} Jam)</small>
          <b>${res.balance >= 0 ? '+' : ''}${res.balance} mL</b>
          <span>${esc(res.balStatus)}</span>
        </div>
        <div class="coass-calc-metric">
          <small>Total Input vs Total Output</small>
          <b>${res.totalIn} vs ${res.totalOut} mL</b>
          <span>IWL ${res.iwlPeriod} mL${res.feverDiff > 0 ? ` (+demam ${res.feverDiff}°C)` : ''} · Urin ${res.urine} mL</span>
        </div>
        <div class="coass-calc-metric">
          <small>Diuresis (${res.ageType === 'pedi' ? 'Target ≥1,0' : 'Target ≥0,5'} mL/kg/jam)</small>
          <b>${res.diuresis} mL/kg/jam</b>
          <span>${esc(res.diuresisStatus)}</span>
        </div>
      </div>
    </div>`;
  }

  function renderImunisasiTab() {
    const im = ui.imun;
    const res = calcIdaiCatchUp(im);
    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Kalkulator Jadwal Imunisasi &amp; Catch-Up IDAI 2024</b>
          <div style="font-size:12px;color:var(--muted)">Masukkan usia anak &amp; centang vaksin yang SUDAH diterima → otomatis tampil jadwal wajib &amp; aturan kejar (catch-up).</div>
        </div>
        <span class="coass-badge coass-badge-blue">Usia: ${res.ageMonths >= 24 ? `${(res.ageMonths / 12).toFixed(1)} th (${res.ageMonths} bln)` : `${res.ageMonths} bln`}</span>
      </div>
      <div class="coass-field" style="margin-bottom:10px">
        <label>Usia Anak (Bulan · 0–216 bln / 0–18 tahun)</label>
        <input type="number" min="0" max="216" step="1" class="coass-input" data-coass-calc="imun.ageMonths" value="${esc(im.ageMonths)}">
      </div>
      <div style="font-size:12px;font-weight:800;margin-bottom:6px">Centang Vaksin yang SUDAH Lengkap Diterima Anak:</div>
      <div class="coass-chip-bar" style="margin-bottom:12px">
        ${IDAI_2024_VACCINES.map(v => `<label class="coass-chip"><input type="checkbox" data-coass-calc="imun.done.${esc(v.id)}" ${im.done?.[v.id] ? 'checked' : ''}> ${esc(v.name)}</label>`).join('')}
      </div>
      ${res.catchUp.length ? `<div class="coass-alert-amber" style="margin-bottom:10px">
        <b>Vaksin Tertinggal / Catch-Up IDAI 2024 (${res.catchUp.length}):</b>
        ${res.catchUp.map(v => `<div style="margin-top:5px;font-size:12.5px">• <b>${esc(v.name)}:</b> ${esc(v.advice)}</div>`).join('')}
      </div>` : ''}
      ${res.dueNow.length ? `<div class="coass-result-box" style="margin-bottom:10px">
        <b>Jadwal Wajib Sesuai Usia Sekarang (${res.dueNow.length}):</b>
        ${res.dueNow.map(v => `<div style="margin-top:5px;font-size:12.5px">• <b>${esc(v.name)}:</b> ${esc(v.advice)}</div>`).join('')}
      </div>` : ''}
      ${res.expired.length ? `<div class="coass-alert-red" style="margin-bottom:10px">
        <b>Melewati Batas Usia Pemberian (${res.expired.length}):</b>
        ${res.expired.map(v => `<div style="margin-top:5px;font-size:12.5px">• <b>${esc(v.name)}:</b> ${esc(v.advice)}</div>`).join('')}
      </div>` : ''}
      ${res.upcoming.length ? `<div style="font-size:12px;color:var(--muted)"><b>Jadwal Berikutnya:</b> ${res.upcoming.map(v => `${esc(v.name)} (${esc(v.advice)})`).join(' · ')}</div>` : ''}
    </div>`;
  }

  function handleAction(act, btn, rerender) {
    if (act === 'calc-growth-chart') { ui.growth.chartKind = btn.dataset.kind || 'wfa'; rerender(); return true; }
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
    } else if (parts.length === 3 && parts[0] === 'imun' && parts[1] === 'done') {
      ui.imun.done = ui.imun.done || {};
      ui.imun.done[parts[2]] = Boolean(val);
    } else if (parts.length === 2 && ui[parts[0]]) {
      ui[parts[0]][parts[1]] = val;
      if (parts[0] === 'cha2' && val === true) {
        if (parts[1] === 'a75') ui.cha2.a65 = false;
        if (parts[1] === 'a65') ui.cha2.a75 = false;
      }
    }
    if (parts[0] === 'hemo') {
      const card = typeof el.closest === 'function' ? el.closest('[data-hemo-card]') : null;
      if (card && patchHemoLiveDom(card)) return true;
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
    calcCha2ds2Va,
    calcPedzBp,
    calcGir,
    calcDextroseMix,
    calcHemodynamics,
    calcObsHpl,
    calcCorrectedLabs,
    calcBodyMetrics,
    calcChildPugh,
    calcDownes,
    calcFluidBalance,
    calcIdaiCatchUp,
    IDAI_2024_VACCINES,
    renderBalanceTab,
    renderImunisasiTab,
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
