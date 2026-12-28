/* CLINED Goes to Co-Ass · Alat Bantu Baca Penunjang Sistematis (Bedside Shift Reader)
   Bukan kuis — checklist klinis langkah demi langkah saat jaga IGD/bangsal yang langsung
   menghasilkan kalimat bacaan resmi siap lapor DPJP / tempel ke status pasien:
   1. Baca EKG 8-Langkah + deteksi otomatis teritori koroner (II-III-aVF, V1-V4, V3R-V4R, V7-V9, aVR) & QTc Bazett
   2. Baca Foto Toraks (RIPE + ABCDE + hitung CTR otomatis)
   3. Baca CT Kepala Non-Kontras (Blood Can Be Very Bad + volume ABC/2 + midline shift)
   4. Interpretasi Cairan Tubuh (Light's Criteria Pleura, SAAG & SBP Asites, Analisis LCS, Urinalisis)
   Strict CSP: ZERO inline event handlers. Zero raw OS emojis. 100% Offline-Ready. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const ECG_LEADS = [
    { id: 'I', group: 'lateral' }, { id: 'aVR', group: 'avr' }, { id: 'V1', group: 'septal' }, { id: 'V4', group: 'anterior' },
    { id: 'II', group: 'inferior' }, { id: 'aVL', group: 'lateral' }, { id: 'V2', group: 'septal' }, { id: 'V5', group: 'lateral' },
    { id: 'III', group: 'inferior' }, { id: 'aVF', group: 'inferior' }, { id: 'V3', group: 'anterior' }, { id: 'V6', group: 'lateral' },
    { id: 'V3R', group: 'rv' }, { id: 'V4R', group: 'rv' }, { id: 'V7', group: 'posterior' }, { id: 'V8', group: 'posterior' }, { id: 'V9', group: 'posterior' }
  ];

  const LEAD_MODES = [
    { id: 'ste', label: 'ST↑ Elevasi', short: 'ST↑', cls: 'is-ste' },
    { id: 'std', label: 'ST↓ Depresi', short: 'ST↓', cls: 'is-std' },
    { id: 'tinv', label: 'T Inversi', short: 'T↓', cls: 'is-tinv' },
    { id: 'qpat', label: 'Q Patologis', short: 'Q', cls: 'is-qpat' },
    { id: 'clear', label: 'Hapus', short: '—', cls: '' }
  ];

  function createInitialState() {
    return {
      tab: 'ecg',       // 'ecg' | 'cxr' | 'ct' | 'fluid'
      fluidSub: 'light', // 'light' | 'saag' | 'csf' | 'ua'
      ecg: {
        calibOk: true,
        rhythm: 'sinus',
        regularity: 'reguler',
        hr: 78,
        rrBoxes: '',
        axis: 'normo',
        leadI: 'pos',
        leadAVF: 'pos',
        pWave: 'normal',
        prBlock: 'normal',
        prMs: 160,
        qrsDur: 'sempit',
        qrsMorph: 'normal',
        brush: 'ste',
        leads: {}, // { 'II': 'ste', 'III': 'ste', 'aVF': 'ste' }
        qtMs: '',
        sex: 'M',
        elecPeakT: false,
        elecUWave: false,
        pericarditisConcave: false,
        note: ''
      },
      cxr: {
        proj: 'PA',
        rotation: 'simetris',
        inspiration: 'cukup',
        penetration: 'cukup',
        ctrA: 4.4,
        ctrB: 8.2,
        ctrC: 27.5,
        trachea: 'tengah',
        vascular: 'normal',
        infiltrate: 'tidak',
        infiltrateLoc: 'basal kanan',
        cavity: false,
        edema: false,
        pneumothorax: 'tidak',
        tensionPtx: false,
        effusion: 'tidak',
        emphysema: false,
        aorta: 'normal',
        mediastinum: 'normal',
        diaphragm: 'licin',
        freeAir: false,
        bone: 'intak',
        devices: [],
        note: ''
      },
      ct: {
        lesion: 'normal',
        side: 'kanan',
        region: 'frontotemporal',
        volA: '',
        volB: '',
        volC: '',
        ivh: false,
        hyperdenseMca: false,
        cistern: 'paten',
        gwDiff: 'baik',
        sulci: 'normal',
        midlineShiftMm: 0,
        shiftDir: 'kiri',
        herniation: 'tidak',
        ventricle: 'normal',
        bone: 'intak',
        softTissue: 'normal',
        note: ''
      },
      light: {
        pleuraProt: 4.2,
        serumProt: 6.8,
        pleuraLdh: 310,
        serumLdh: 220,
        serumLdhUln: 240,
        serumAlb: '',
        pleuraAlb: '',
        ph: '',
        glucose: '',
        ada: '',
        cellPredom: ''
      },
      saag: {
        serumAlb: 3.1,
        ascitesAlb: 1.4,
        ascitesProt: 1.8,
        pmn: 80
      },
      csf: {
        appearance: 'jernih',
        pressure: 15,
        wbc: 3,
        predom: 'mn',
        csfGlu: 65,
        serumGlu: 100,
        protein: 32
      },
      ua: {
        color: 'kuning jernih',
        sg: 1.018,
        ph: 6.0,
        leukEst: 'neg',
        nitrite: 'neg',
        protein: 'neg',
        glucose: 'neg',
        ketone: 'neg',
        blood: 'neg',
        dysmorphic: false,
        bilirubin: 'neg',
        cast: 'tidak',
        crystal: 'tidak'
      },
      bno: {
        dilatation: 'normal', // 'normal' | 'small_bowel' | 'colon' | 'diffuse'
        stepLadder: false,
        herringbone: false,
        longAirFluid: false,
        rectalGas: 'ada', // 'ada' | 'minimal' | 'kosong'
        freeAir: false,
        riglerSign: false,
        stone: 'tidak', // 'tidak' | 'ginjal_ureter' | 'vesika' | 'empedu'
        psoasLine: 'jelas',
        preperitonealFat: 'jelas',
        note: ''
      },
      fx: {
        bone: 'Femur',
        side: 'Dextra',
        loc: '1/3 tengah (diafisis)',
        pattern: 'transversal',
        displacement: 'displaced dengan angulasi',
        openGrade: 'tertutup', // 'tertutup' | 'G1' | 'G2' | 'G3A' | 'G3B' | 'G3C'
        nvd: 'intak', // 'intak' | 'terganggu'
        compartment: false,
        note: ''
      },
      ctg: {
        baseline: 140,
        variability: 'normal', // 'normal' | 'minimal' | 'absent' | 'marked'
        accel: 'ada',
        decel: 'tidak', // 'tidak' | 'dini' | 'variabel' | 'lambat' | 'prolonged'
        his: 3,
        partograph: 'normal', // 'normal' | 'waspada' | 'bertindak'
        note: ''
      }
    };
  }

  let ui = createInitialState();

  /* ── PURE DIAGNOSTIC ENGINES (Tested in tests/coass.test.mjs) ───────── */

  function analyzeEcg(ecg) {
    const e = ecg || {};
    const hr = Number(e.hr) || 0;
    const hrCat = hr <= 0 ? 'tidak terisi' : (hr < 60 ? 'bradikardia' : (hr <= 100 ? 'normokardia' : 'takikardia'));

    const rhythmLabels = {
      sinus: 'Irama sinus',
      sinus_arr: 'Aritmia sinus',
      afib: 'Fibrilasi atrium (AFib)',
      aflutter: 'Flutter atrium (AFL)',
      svt: 'Takikardia supraventrikular (SVT)',
      vt: 'Takikardia ventrikel (VT) monomorfik',
      vf: 'Fibrilasi ventrikel (VF)',
      junctional: 'Irama junctional',
      paced: 'Irama pacu jantung (paced rhythm)'
    };
    const rhythmTxt = rhythmLabels[e.rhythm] || 'Irama sinus';

    const axisLabels = {
      normo: 'Normoaksis (-30° s/d +90°)',
      lad: 'Left Axis Deviation / LAD (< -30°)',
      rad: 'Right Axis Deviation / RAD (> +90°)',
      extreme: 'Extreme Axis / Northwest Axis (-90° s/d ±180°)'
    };
    const axisTxt = axisLabels[e.axis] || axisLabels.normo;

    const pLabels = {
      normal: 'Gelombang P normal (positif di I, II, aVF; negatif di aVR)',
      mitral: 'P mitral (lebar/berlekuk di II → curiga LAE)',
      pulmonal: 'P pulmonal (tinggi >2.5 mm di II → curiga RAE)',
      absent: 'Gelombang P tidak tampak jelas / gelombang f fibrilasi'
    };

    const prLabels = {
      normal: `Interval PR normal (${Number(e.prMs) || 160} ms)`,
      av1: `Interval PR memanjang (${Number(e.prMs) || 240} ms → AV Blok derajat I)`,
      av2m1: 'Pemanjangan PR progresif diikuti drop beat (AV Blok derajat II Mobitz I / Wenckebach)',
      av2m2: 'PR konstan dengan drop beat tiba-tiba (AV Blok derajat II Mobitz II)',
      av3: 'Disosiasi AV total (AV Blok derajat III / Total AV Block)',
      wpw: 'Interval PR memendek (<120 ms) + gelombang Delta (pola WPW / pre-eksitasi)'
    };

    const qrsMorphLabels = {
      normal: 'morfologi normal tanpa hipertrofi',
      rbbb: 'pola RBBB (rSR\' di V1–V2, slurred S di I/V6)',
      lbbb: 'pola LBBB (R lebar/berlekuk di I/aVL/V5–V6, rS di V1 — evaluasi Kriteria Sgarbossa bila nyeri dada)',
      lvh: 'kriteria hipertrofi ventrikel kiri (LVH)',
      rvh: 'kriteria hipertrofi ventrikel kanan (RVH)',
      lowv: 'low voltage QRS (evaluasi efusi perikard/tamponade, PPOK, miksedema)'
    };

    const leads = e.leads || {};
    const byType = { ste: [], std: [], tinv: [], qpat: [] };
    for (const ld of ECG_LEADS) {
      const st = leads[ld.id];
      if (st && byType[st]) byType[st].push(ld.id);
    }

    const hasAll = (arr, subset) => subset.every(x => arr.includes(x));
    const countIn = (arr, subset) => subset.filter(x => arr.includes(x)).length;

    const territories = [];
    const alerts = [];
    const ste = byType.ste;
    const std = byType.std;

    const infSte = countIn(ste, ['II', 'III', 'aVF']);
    const septSte = countIn(ste, ['V1', 'V2']);
    const antSte = countIn(ste, ['V1', 'V2', 'V3', 'V4']);
    const latHighSte = countIn(ste, ['I', 'aVL']);
    const latLowSte = countIn(ste, ['V5', 'V6']);
    const rvSte = countIn(ste, ['V3R', 'V4R']);
    const postSte = countIn(ste, ['V7', 'V8', 'V9']);

    if (antSte >= 3 && (latHighSte >= 2 || latLowSte >= 2)) {
      territories.push({ area: 'Ekstensif Anterior', artery: 'LMCA / LAD proksimal', leads: ste.filter(x => ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'I', 'aVL'].includes(x)) });
    } else {
      if (infSte >= 2) territories.push({ area: 'Inferior', artery: 'RCA (80%) / LCx', leads: ste.filter(x => ['II', 'III', 'aVF'].includes(x)) });
      if (antSte >= 2) {
        if (septSte === 2 && !ste.includes('V3') && !ste.includes('V4')) {
          territories.push({ area: 'Septal', artery: 'LAD proksimal', leads: ['V1', 'V2'] });
        } else {
          territories.push({ area: 'Anterior / Anteroseptal', artery: 'LAD', leads: ste.filter(x => ['V1', 'V2', 'V3', 'V4'].includes(x)) });
        }
      }
      if (latHighSte >= 2 && latLowSte >= 2) {
        territories.push({ area: 'Lateral', artery: 'LCx / Diagonal LAD', leads: ste.filter(x => ['I', 'aVL', 'V5', 'V6'].includes(x)) });
      } else if (latHighSte >= 2) {
        territories.push({ area: 'High Lateral', artery: 'LCx / Diagonal LAD', leads: ['I', 'aVL'] });
      } else if (latLowSte >= 2) {
        territories.push({ area: 'Lateral Rendah (Apikal)', artery: 'LCx / LAD distal', leads: ['V5', 'V6'] });
      }
    }
    if (rvSte >= 1) territories.push({ area: 'Ventrikel Kanan (RV)', artery: 'RCA proksimal', leads: ste.filter(x => ['V3R', 'V4R'].includes(x)) });
    if (postSte >= 1) territories.push({ area: 'Posterior', artery: 'LCx / RCA', leads: ste.filter(x => ['V7', 'V8', 'V9'].includes(x)) });

    // LMCA / 3VD pattern: ST elevation in aVR + widespread ST depression >= 6 leads
    const lmcaPattern = ste.includes('aVR') && std.length >= 6;
    if (lmcaPattern) {
      territories.push({ area: 'Subendokardial Difus / Curiga LMCA', artery: 'LMCA / 3-Vessel Disease', leads: ['aVR'] });
      alerts.push('CITO: ST elevasi di aVR disertai ST depresi difus (≥6 sadapan) → curiga oklusi Left Main (LMCA) / 3VD, aktivasi tim kardiologi!');
    }

    // Reciprocal changes detection
    const reciprocalNotes = [];
    if (infSte >= 2 && countIn(std, ['I', 'aVL']) >= 1) {
      reciprocalNotes.push('terdapat ST depresi resiprokal di I/aVL (memperkuat STEMI inferior sejati)');
    }
    if (antSte >= 2 && countIn(std, ['II', 'III', 'aVF']) >= 1) {
      reciprocalNotes.push('terdapat ST depresi resiprokal di II/III/aVF');
    }
    if (postSte === 0 && countIn(std, ['V1', 'V2', 'V3']) >= 2 && territories.length === 0) {
      alerts.push('ST depresi terisolasi di V1–V3: pertimbangkan STEMI Posterior → rekam sadapan posterior V7–V9!');
    }

    if (infSte >= 2 && rvSte === 0) {
      alerts.push('STEMI Inferior terdeteksi: WAJIB rekam sadapan kanan V3R–V4R untuk menyingkirkan infark RV sebelum memberi Nitrat/Morfin!');
    }
    if (rvSte >= 1) {
      alerts.push('Infark Ventrikel Kanan (V3R–V4R): HINDARI nitrat, morfin, dan diuretik (preload-dependent); berikan loading kristaloid hati-hati bila hipotensi.');
    }
    if (e.pericarditisConcave && ste.length >= 4) {
      alerts.push('ST elevasi difus konkaf di berbagai teritori tanpa depresi resiprokal: bandingkan dengan Perikarditis Akut (cek PR depresi & Spodick sign).');
    }

    // Critical rhythm/conduction alerts
    if (e.rhythm === 'vt' || e.rhythm === 'vf') {
      alerts.unshift('CODE BLUE / ACLS: Aritmia ventrikel mengancam nyawa — cek nadi segera! Tanpa nadi = defibrilasi 200 J; dengan nadi & tidak stabil = kardioversi tersinkronisasi.');
    }
    if (e.rhythm === 'afib' && hr > 110) {
      alerts.push(`AFib Rapid Ventricular Response (RVR ${hr}x/mnt): evaluasi kestabilan hemodinamik & skor CHA2DS2-VA (ESC 2024).`);
    }
    if (e.prBlock === 'av2m2' || e.prBlock === 'av3') {
      alerts.push('Blok AV derajat tinggi (Mobitz II / TAVB): siapkan transcutaneous pacing & konsul Kardiologi CITO (Atropin sering kurang efektif pada blok infranodal).');
    }

    // QTc Bazett
    let qtc = null;
    let qtcStatus = '';
    const qtNum = Number(e.qtMs);
    if (qtNum > 150 && qtNum < 900 && hr > 20 && hr < 260) {
      const rrSec = 60 / hr;
      qtc = Math.round(qtNum / Math.sqrt(rrSec));
      const limit = e.sex === 'F' ? 460 : 450;
      if (qtc >= 500) {
        qtcStatus = `memanjang berat (${qtc} ms — risiko Torsades de Pointes!)`;
        alerts.push(`QTc Bazett ${qtc} ms (≥500 ms): risiko tinggi Torsades de Pointes! Hentikan obat pemanjang QT & koreksi K+/Mg2+.`);
      } else if (qtc > limit) {
        qtcStatus = `memanjang (${qtc} ms, batas ${limit} ms)`;
      } else {
        qtcStatus = `normal (${qtc} ms)`;
      }
    }

    // Build impression (Kesan)
    const impressions = [];
    if (territories.length && !e.pericarditisConcave) {
      const tStr = territories.map(t => `${t.area} [${t.artery}]`).join(' + ');
      impressions.push(`STEMI ${tStr}`);
    } else if (e.pericarditisConcave && ste.length >= 4) {
      impressions.push('Curiga Perikarditis Akut (ST elevasi difus konkaf)');
    } else if (std.length >= 2 || byType.tinv.length >= 2) {
      const ischLeads = [...new Set([...std, ...byType.tinv])].join(', ');
      impressions.push(`Iskemia Miokard / NSTE-ACS (perubahan ST-T di ${ischLeads})`);
    }
    if (byType.qpat.length >= 2) {
      impressions.push(`Old Myocardial Infarction (OMI) di sadapan ${byType.qpat.join(', ')}`);
    }
    if (e.rhythm === 'afib') impressions.push(hr > 110 ? 'AFib RVR' : (hr < 60 ? 'AFib SVR' : 'AFib NVR'));
    else if (e.rhythm !== 'sinus') impressions.push(rhythmTxt);
    else if (hr > 0 && hr < 60) impressions.push('Sinus Bradikardia');
    else if (hr > 100) impressions.push('Sinus Takikardia');

    if (e.prBlock !== 'normal') {
      const bMap = { av1: 'AV Blok Derajat I', av2m1: 'AV Blok Derajat II Mobitz I', av2m2: 'AV Blok Derajat II Mobitz II', av3: 'Total AV Block (Derajat III)', wpw: 'Pola WPW' };
      impressions.push(bMap[e.prBlock]);
    }
    if (e.qrsMorph !== 'normal') {
      const mMap = { rbbb: 'RBBB', lbbb: 'LBBB', lvh: 'LVH', rvh: 'RVH', lowv: 'Low Voltage QRS' };
      impressions.push(mMap[e.qrsMorph]);
    }
    if (e.elecPeakT) impressions.push('Curiga Hiperkalemia (tall peaked T)');
    if (e.elecUWave) impressions.push('Curiga Hipokalemia (gelombang U)');
    if (qtc && qtc > (e.sex === 'F' ? 460 : 450)) impressions.push(`Pemanjangan QTc (${qtc} ms)`);
    if (!impressions.length) impressions.push('EKG dalam batas normal (Normal Sinus Rhythm)');

    const stParts = [];
    if (ste.length) stParts.push(`ST elevasi di ${ste.join(', ')}`);
    if (std.length) stParts.push(`ST depresi di ${std.join(', ')}`);
    if (byType.tinv.length) stParts.push(`T inversi di ${byType.tinv.join(', ')}`);
    if (byType.qpat.length) stParts.push(`gelombang Q patologis di ${byType.qpat.join(', ')}`);
    if (reciprocalNotes.length) stParts.push(reciprocalNotes.join('; '));
    const stSentence = stParts.length ? stParts.join('; ') : 'Segmen ST isoelektris, gelombang T normal, tidak tampak Q patologis';

    const reportLines = [
      'BACAAN EKG 12-SADAPAN (SISTEMATIS 8-LANGKAH)',
      `1. Kalibrasi & Pemasangan: ${e.calibOk ? 'Standar (25 mm/s, 10 mm/mV, pemasangan benar)' : 'Perlu verifikasi ulang kalibrasi / posisi elektroda'}.`,
      `2. Irama: ${rhythmTxt}, ${e.regularity || 'reguler'}.`,
      `3. Laju Jantung (HR): ${hr ? `${hr} x/menit (${hrCat})` : 'belum diisi'}.`,
      `4. Aksis QRS: ${axisTxt}.`,
      `5. Gelombang P & Interval PR: ${pLabels[e.pWave] || pLabels.normal}; ${prLabels[e.prBlock] || prLabels.normal}.`,
      `6. Kompleks QRS: Durasi ${e.qrsDur === 'lebar' ? 'lebar (≥0.12 detik)' : 'sempit (<0.12 detik)'}, ${qrsMorphLabels[e.qrsMorph] || qrsMorphLabels.normal}.`,
      `7. Segmen ST, Gelombang T & Q: ${stSentence}.`,
      `8. QT/QTc & Elektrolit: ${qtcStatus ? `QTc Bazett ${qtcStatus}` : 'QTc dalam batas normal secara visual'}${e.elecPeakT ? '; tampak gelombang T tinggi runcing (peaked T)' : ''}${e.elecUWave ? '; tampak gelombang U prominen' : ''}.`,
      '',
      `KESAN EKG: ${impressions.join(' + ')}.`,
      ...(territories.length ? [`TERITORI KORONER: ${territories.map(t => `${t.area} (${t.leads.join(', ')}) → ${t.artery}`).join('; ')}.`] : []),
      ...(e.note ? [`Catatan Tambahan: ${e.note}`] : [])
    ];

    const dpjpScript = `Izin lapor Dok, hasil EKG 12-sadapan pasien: ${rhythmTxt} ${e.regularity || 'reguler'}, HR ${hr || '-'}x/mnt, ${axisTxt}, ${stSentence}. Kesan: ${impressions.join(' + ')}.${territories.length ? ` Teritori ${territories.map(t => `${t.area} (${t.artery})`).join(', ')}.` : ''} Mohon arahan tatalaksana lanjut Dok.`;

    return {
      hrCat,
      qtc,
      qtcStatus,
      territories,
      impressions,
      alerts,
      severity: (territories.length || lmcaPattern || e.rhythm === 'vt' || e.rhythm === 'vf' || e.prBlock === 'av3') ? 'danger' : (alerts.length || impressions[0] !== 'EKG dalam batas normal (Normal Sinus Rhythm)' ? 'warn' : 'ok'),
      reportText: reportLines.join('\n'),
      dpjpScript
    };
  }

  function analyzeCxr(cxr) {
    const c = cxr || {};
    const a = Number(c.ctrA) || 0;
    const b = Number(c.ctrB) || 0;
    const d = Number(c.ctrC) || 0;
    const ctrPct = (a > 0 && b > 0 && d > 0) ? +(((a + b) / d) * 100).toFixed(1) : null;
    const isAp = c.proj !== 'PA';
    const cardiomegaly = ctrPct !== null && ctrPct >= 50;

    const alerts = [];
    const impressions = [];

    if (c.pneumothorax !== 'tidak') {
      const sideTxt = c.pneumothorax === 'kanan' ? 'hemitoraks kanan' : (c.pneumothorax === 'kiri' ? 'hemitoraks kiri' : 'bilateral');
      impressions.push(c.tensionPtx ? `Tension Pneumotoraks ${sideTxt}` : `Pneumotoraks ${sideTxt}`);
      if (c.tensionPtx) alerts.push('CITO GAWAT DARURAT: Curiga Tension Pneumotoraks! Lakukan dekompresi jarum (needle thoracocentesis ICS 4-5 linea aksilaris anterior/media dewasa) segera tanpa menunggu foto ulang!');
    }
    if (c.freeAir) {
      impressions.push('Pneumoperitoneum (udara bebas subdiafragma — curiga perforasi organ berongga)');
      alerts.push('CITO BEDAH: Udara bebas subdiafragma (pneumoperitoneum) → puasakan, NGT, resusitasi cairan, antibiotik IV, konsul Bedah segera!');
    }
    if (c.edema) impressions.push('Edema Paru Akut (pola bat-wing / kongesti paru)');
    if (c.infiltrate !== 'tidak') {
      const infMap = { konsolidasi: 'Infiltrat/konsolidasi (curiga pneumonia)', tb_apeks: 'Infiltrat fibrokaviter/apikal (curiga TB paru aktif)', milier: 'Perselubungan milier difus (curiga TB milier)' };
      impressions.push(`${infMap[c.infiltrate] || 'Infiltrat paru'} di ${c.infiltrateLoc || 'lapang paru'}${c.cavity ? ' disertai kavitas' : ''}`);
    }
    if (c.effusion !== 'tidak') {
      impressions.push(`Efusi pleura ${c.effusion}`);
    }
    if (c.emphysema) impressions.push('Hiperinflasi paru / sugestif PPOK');
    if (cardiomegaly) {
      impressions.push(isAp ? `CTR ${ctrPct}% (kesan kardiomegali — catat proyeksi ${c.proj} dapat menyebabkan magnifikasi)` : `Kardiomegali (CTR ${ctrPct}%)`);
    }
    if (c.mediastinum === 'melebar') {
      impressions.push('Pelebaran mediastinum (>8 cm — singkirkan diseksi aorta / massa mediastinum)');
      alerts.push('Mediastinum melebar: evaluasi nyeri dada robek / trauma deselerasi → pertimbangkan CT Angiografi Toraks.');
    }
    if (c.bone !== 'intak') impressions.push(`Kelainan tulang toraks (${c.bone})`);
    if (!impressions.length) impressions.push('Cor dan pulmo dalam batas normal');

    const projTxt = c.proj === 'PA' ? 'PA tegak' : (c.proj === 'AP_supine' ? 'AP supine' : 'AP semi-erect');
    const ripeTxt = `Proyeksi ${projTxt}, rotasi ${c.rotation}, inspirasi ${c.inspiration}, penetrasi ${c.penetration}`;

    const lungNotes = [];
    if (c.vascular === 'meningkat') lungNotes.push('corakan bronkovaskular meningkat');
    else lungNotes.push('corakan bronkovaskular dalam batas normal');
    if (c.infiltrate !== 'tidak') lungNotes.push(`tampak infiltrat (${c.infiltrate === 'tb_apeks' ? 'apikal/fibroinfiltrat' : c.infiltrate}) di ${c.infiltrateLoc || 'lapang paru'}${c.cavity ? ' dengan kavitas' : ''}`);
    if (c.edema) lungNotes.push('tampak perselubungan perihiler bilateral (bat-wing appearance) / garis Kerley B');
    if (c.pneumothorax !== 'tidak') lungNotes.push(`tampak pleural line dengan area hiperlusen avaskular di ${c.pneumothorax}${c.tensionPtx ? ' disertai pendorongan mediastinum ke kontralateral' : ''}`);
    if (c.effusion !== 'tidak') lungNotes.push(`sinus kostofrenikus tumpul (meniscus sign) di ${c.effusion}`);
    else lungNotes.push('sinus kostofrenikus kanan dan kiri lancip');
    if (c.emphysema) lungNotes.push('lapang paru hiperinflasi dengan sela iga melebar');

    const devs = Array.isArray(c.devices) ? c.devices : [];
    const lines = [
      'BACAAN FOTO TORAKS (SISTEMATIS RIPE + ABCDE)',
      `Kualitas (RIPE): ${ripeTxt}.`,
      `A (Airway): Trakea di ${c.trachea === 'tengah' ? 'tengah (tidak terdorong/tertarik)' : `deviasi ke ${c.trachea}`}.`,
      `B (Breathing / Paru & Pleura): ${lungNotes.join('; ')}.`,
      `C (Cardiac & Mediastinum): ${ctrPct !== null ? `CTR = (${a}+${b})/${d} = ${ctrPct}% (${cardiomegaly ? '≥50%' : '<50%'}${isAp ? ', proyeksi AP' : ''})` : 'CTR tidak dihitung'}; aorta ${c.aorta}; mediastinum ${c.mediastinum}.`,
      `D (Diaphragm): Hemidiafragma ${c.diaphragm}; ${c.freeAir ? 'TAMPAK udara bebas subdiafragma (pneumoperitoneum!)' : 'tidak tampak udara bebas subdiafragma'}.`,
      `E (Everything Else): Tulang-tulang ${c.bone}; jaringan lunak dinding dada normal${devs.length ? `; terpasang alat: ${devs.join(', ')}` : ''}.`,
      '',
      `KESAN FOTO TORAKS: ${impressions.join('; ')}.`,
      ...(c.note ? [`Catatan Tambahan: ${c.note}`] : [])
    ];

    return {
      ctrPct,
      cardiomegaly,
      impressions,
      alerts,
      severity: alerts.length ? 'danger' : (impressions[0] !== 'Cor dan pulmo dalam batas normal' ? 'warn' : 'ok'),
      reportText: lines.join('\n')
    };
  }

  function analyzeHeadCt(ct) {
    const h = ct || {};
    const a = Number(h.volA) || 0;
    const b = Number(h.volB) || 0;
    const c = Number(h.volC) || 0;
    const volMl = (a > 0 && b > 0 && c > 0) ? +((a * b * c) / 2).toFixed(1) : null;
    const mls = Number(h.midlineShiftMm) || 0;

    const lesionLabels = {
      normal: 'Tidak tampak lesi perdarahan intrakranial maupun infark akut',
      edh: 'Perdarahan Epidural (EDH) — lesi hiperdens bikonveks/lentiform, tidak melewati sutura',
      sdh_akut: 'Perdarahan Subdural (SDH) Akut — lesi hiperdens berbentuk bulan sabit (kresen), melewati sutura',
      sdh_kronis: 'Perdarahan Subdural (SDH) Kronis — lesi hipodens berbentuk bulan sabit (kresen)',
      sah: 'Perdarahan Subaraknoid (SAH) — hiperdensitas mengisi sisterna basalis/sulki/fisura Sylvii',
      ich: 'Perdarahan Intraserebral (ICH) — lesi hiperdens intraparenkim',
      infark: 'Infark Iskemik Serebri — lesi hipodens sesuai teritori vaskular'
    };

    const alerts = [];
    const impressions = [];

    if (h.lesion !== 'normal') {
      const shortMap = {
        edh: 'Epidural Hematoma (EDH)',
        sdh_akut: 'Subdural Hematoma (SDH) Akut',
        sdh_kronis: 'Subdural Hematoma (SDH) Kronis',
        sah: 'Subarachnoid Hemorrhage (SAH)',
        ich: 'Intracerebral Hemorrhage (ICH)',
        infark: 'Infark Iskemik Serebri'
      };
      const locTxt = h.lesion === 'sah' ? '' : ` regio ${h.region || 'serebri'} ${h.side || ''}`;
      const volTxt = volMl !== null ? ` (estimasi volume ABC/2 ≈ ${volMl} mL)` : '';
      impressions.push(`${shortMap[h.lesion] || h.lesion}${locTxt}${volTxt}`);
    }
    if (h.ivh) impressions.push('disertai Intraventricular Hemorrhage (IVH)');
    if (h.hyperdenseMca) impressions.push('Hyperdense MCA Sign (oklusi akut arteri serebri media)');
    if (mls > 0) impressions.push(`Midline shift ke ${h.shiftDir || 'kontralateral'} sejauh ${mls} mm`);
    if (h.herniation !== 'tidak') impressions.push(`Tanda herniasi ${h.herniation}`);
    if (h.sulci === 'edema') impressions.push('Edema serebri difus');
    if (h.ventricle === 'hidrosefalus') impressions.push('Hidrosefalus');
    if (h.bone !== 'intak') impressions.push(`Fraktur kalvaria (${h.bone})`);
    if (!impressions.length) impressions.push('CT Scan Kepala Non-Kontras dalam batas normal (tidak tampak perdarahan maupun infark akut)');

    if (mls >= 5) alerts.push(`CITO BEDAH SARAF: Midline shift ${mls} mm (≥5 mm) — risiko tinggi herniasi! Evaluasi evakuasi/dekompresi segera + elevasi kepala 30° & terapi hiperosmolar (Manitol/NaCl 3%).`);
    if (volMl !== null && volMl >= 30 && (h.lesion === 'edh' || h.lesion === 'ich' || h.lesion === 'sdh_akut')) {
      alerts.push(`CITO BEDAH SARAF: Estimasi volume perdarahan ${volMl} mL (≥30 mL) — kandidat kuat tindakan operatif (terutama EDH >30 mL atau ICH serebelar >3 cm).`);
    }
    if (h.cistern === 'obliterasi' || h.herniation !== 'tidak') {
      alerts.push('CITO HERNIASI: Obliterasi sisterna basalis / tanda herniasi — amankan airway (GCS ≤8), hiperosmolar IV, dan konsul Bedah Saraf CITO!');
    }
    if (h.lesion === 'infark' && !h.ivh) {
      alerts.push('Infark Iskemik (tanpa perdarahan): cek onset gejala! Bila <4.5 jam & tidak ada kontraindikasi, evaluasi trombolisis IV (Alteplase/Tenekteplase) / trombektomi mekanik.');
    }

    const lines = [
      'BACAAN CT SCAN KEPALA NON-KONTRAS (BLOOD CAN BE VERY BAD)',
      `B (Blood / Lesi Parenkim): ${lesionLabels[h.lesion] || lesionLabels.normal}${h.lesion !== 'normal' && h.lesion !== 'sah' ? ` di regio ${h.region} hemisfer ${h.side}` : ''}${volMl !== null ? `; estimasi volume ABC/2 = (${a}×${b}×${c})/2 ≈ ${volMl} mL` : ''}${h.ivh ? '; tampak darah intraventrikular (IVH)' : ''}${h.hyperdenseMca ? '; tampak hyperdense MCA sign' : ''}.`,
      `C (Cisterns): Sisterna basalis & perimesensefalik ${h.cistern}.`,
      `B (Brain): Diferensiasi grey-white matter ${h.gwDiff}; sulkus-girus ${h.sulci === 'edema' ? 'menyempit/pendataran (edema serebri)' : h.sulci}; midline shift ${mls > 0 ? `${mls} mm ke ${h.shiftDir}` : 'tidak ada (di tengah)'}${h.herniation !== 'tidak' ? `; herniasi ${h.herniation}` : ''}.`,
      `V (Ventricles): Sistem ventrikel ${h.ventricle}.`,
      `B (Bone & Soft Tissue): Tulang kalvaria ${h.bone}; jaringan lunak ekstrakranial ${h.softTissue}.`,
      '',
      `KESAN CT KEPALA: ${impressions.join('; ')}.`,
      ...(h.note ? [`Catatan Tambahan: ${h.note}`] : [])
    ];

    return {
      volMl,
      mls,
      impressions,
      alerts,
      severity: alerts.length ? 'danger' : (h.lesion !== 'normal' || h.bone !== 'intak' ? 'warn' : 'ok'),
      reportText: lines.join('\n')
    };
  }

  function analyzeLight(l) {
    const pp = Number(l.pleuraProt) || 0;
    const sp = Number(l.serumProt) || 0;
    const pl = Number(l.pleuraLdh) || 0;
    const sl = Number(l.serumLdh) || 0;
    const uln = Number(l.serumLdhUln) || 240;

    const protRatio = sp > 0 ? +(pp / sp).toFixed(2) : null;
    const ldhRatio = sl > 0 ? +(pl / sl).toFixed(2) : null;
    const ldhCut = +(uln * (2 / 3)).toFixed(1);

    const c1 = protRatio !== null && protRatio > 0.5;
    const c2 = ldhRatio !== null && ldhRatio > 0.6;
    const c3 = pl > 0 && pl > ldhCut;
    const metCount = [c1, c2, c3].filter(Boolean).length;
    let kind = metCount >= 1 ? 'EKSUDAT' : 'TRANSUDAT';

    const notes = [];
    const alerts = [];
    const sAlb = Number(l.serumAlb);
    const pAlb = Number(l.pleuraAlb);
    let albGrad = null;
    if (sAlb > 0 && pAlb > 0) {
      albGrad = +(sAlb - pAlb).toFixed(2);
      if (kind === 'EKSUDAT' && albGrad > 1.2) {
        kind = 'PSEUDO-EKSUDAT (Transudat Terkonsentrasi Diuretik)';
        notes.push(`Gradien Albumin Serum–Pleura = ${albGrad} g/dL (>1.2 g/dL): mengarahkan ke TRANSUDAT sejati (mis. Gagal Jantung pada terapi diuretik).`);
      } else {
        notes.push(`Gradien Albumin Serum–Pleura = ${albGrad} g/dL (${albGrad > 1.2 ? '>1.2 → mendukung transudat' : '≤1.2 → mendukung eksudat'}).`);
      }
    }

    const ph = Number(l.ph);
    if (ph > 0 && ph < 7.20) {
      alerts.push(`pH cairan pleura ${ph} (<7.20): Efusi Parapneumonik Komplikata / Empiema → indikasi drainase WSD (chest tube) + antibiotik IV!`);
    }
    const glu = Number(l.glucose);
    if (glu > 0 && glu < 60) {
      notes.push(`Glukosa pleura rendah (${glu} mg/dL <60): pikirkan empiema, TB pleura, keganasan, atau artritis reumatoid.`);
    }
    const ada = Number(l.ada);
    if (ada >= 40) {
      notes.push(`ADA ${ada} U/L (≥40 U/L): sensitivitas & spesifisitas tinggi untuk Pleuritis TB (terutama bila dominan limfosit/MN).`);
    }
    if (l.cellPredom === 'pmn') notes.push('Dominansi PMN/Neutrofil: proses akut (efusi parapneumonik, empiema, pankreatitis, emboli paru).');
    if (l.cellPredom === 'mn') notes.push('Dominansi MN/Limfosit: proses kronik (Pleuritis TB, keganasan, limfoma).');

    const ddx = kind.startsWith('TRANSUDAT') || kind.startsWith('PSEUDO')
      ? 'Gagal jantung kongestif, sirosis hati (hidrotoraks hepatik), sindrom nefrotik, hipoalbuminemia.'
      : 'Infeksi (pneumonia/parapneumonik, empiema, pleuritis TB), keganasan/metastasis, emboli paru, penyakit autoimun.';

    const reportText = [
      'INTERPRETASI CAIRAN PLEURA (LIGHT\'S CRITERIA)',
      `• Rasio Protein Pleura/Serum: ${protRatio ?? '-'} (kriteria >0.5 → ${c1 ? 'TERPENUHI' : 'tidak'})`,
      `• Rasio LDH Pleura/Serum: ${ldhRatio ?? '-'} (kriteria >0.6 → ${c2 ? 'TERPENUHI' : 'tidak'})`,
      `• LDH Pleura: ${pl || '-'} U/L vs 2/3 ULN (${ldhCut} U/L) → ${c3 ? 'TERPENUHI' : 'tidak'}`,
      `KESAN: ${kind} (${metCount}/3 kriteria Light terpenuhi).`,
      `DDx Utama: ${ddx}`,
      ...notes.map(n => `• ${n}`),
      ...alerts.map(a => `PERINGATAN: ${a}`)
    ].join('\n');

    return { protRatio, ldhRatio, ldhCut, metCount, kind, albGrad, ddx, notes, alerts, reportText };
  }

  function analyzeSaag(s) {
    const sAlb = Number(s.serumAlb) || 0;
    const aAlb = Number(s.ascitesAlb) || 0;
    const aProt = Number(s.ascitesProt);
    const pmn = Number(s.pmn) || 0;
    const saag = (sAlb > 0 && aAlb >= 0) ? +(sAlb - aAlb).toFixed(2) : null;
    const isPortal = saag !== null && saag >= 1.1;
    const isSbp = pmn >= 250;

    let ddx = '';
    if (saag === null) ddx = 'Isi albumin serum & cairan asites untuk menghitung SAAG.';
    else if (isPortal) {
      ddx = (Number.isFinite(aProt) && aProt >= 2.5)
        ? 'Hipertensi Portal Post-Sinusoidal (Protein asites ≥2.5 g/dL): Gagal Jantung Kanan, Perikarditis Konstriktif, Sindrom Budd-Chiari.'
        : 'Hipertensi Portal Sinusoidal (Protein asites <2.5 g/dL): Sirosis Hati, Hepatitis Alkoholik, Metastasis Hati Masif.';
    } else {
      ddx = 'Asites Non-Hipertensi Portal (SAAG <1.1): Peritonitis TB, Karsinomatosis Peritoneal, Sindrom Nefrotik, Pankreatitis, Serositis (SLE).';
    }

    const alerts = [];
    if (isSbp) {
      alerts.push(`CITO SBP (Spontaneous Bacterial Peritonitis): PMN cairan asites ${pmn} sel/µL (≥250/µL)! Mulai antibiotik empiris Ceftriaxone 2 g IV/24 jam + Albumin IV 1.5 g/kg H1 & 1 g/kg H3 (cegah HRS)!`);
    }

    const reportText = [
      'INTERPRETASI CAIRAN ASITES (SAAG & SKRINING SBP)',
      `• SAAG = Albumin Serum (${sAlb}) - Albumin Asites (${aAlb}) = ${saag ?? '-'} g/dL → ${saag === null ? '-' : (isPortal ? 'SAAG TINGGI (≥1.1 → Hipertensi Portal)' : 'SAAG RENDAH (<1.1 → Non-Hipertensi Portal)')}`,
      `• Protein Total Asites: ${Number.isFinite(aProt) ? `${aProt} g/dL` : '-'}`,
      `• Hitung PMN Asites: ${pmn} sel/µL → ${isSbp ? 'POSITIF SBP (≥250/µL)!' : 'Tidak memenuhi kriteria SBP (<250/µL)'}`,
      `KESAN & DDx: ${ddx}`,
      ...alerts.map(a => `PERINGATAN: ${a}`)
    ].join('\n');

    return { saag, isPortal, isSbp, ddx, alerts, reportText };
  }

  function analyzeCsf(c) {
    const wbc = Number(c.wbc) || 0;
    const cg = Number(c.csfGlu) || 0;
    const sg = Number(c.serumGlu) || 0;
    const prot = Number(c.protein) || 0;
    const press = Number(c.pressure) || 0;
    const gluRatio = sg > 0 ? +(cg / sg).toFixed(2) : null;

    let pattern = 'Dalam Batas Normal';
    let severity = 'ok';
    const alerts = [];
    let action = 'Profil LCS tidak menunjukkan tanda meningitis akut yang jelas; korelasikan dengan klinis & kultur/PCR.';

    if (wbc <= 5 && prot <= 45 && (gluRatio === null || gluRatio >= 0.5) && c.appearance === 'jernih') {
      pattern = 'LCS dalam batas normal';
    } else if (c.predom === 'pmn' && (wbc >= 100 || (gluRatio !== null && gluRatio < 0.4)) && prot > 50) {
      pattern = 'Meningitis Bakterial Akut (Purulenta)';
      severity = 'danger';
      alerts.push('CITO MENINGITIS BAKTERIAL: Jangan tunda antibiotik IV (Ceftriaxone 2 g IV q12h ± Vankomisin) + Deksametason IV sebelum/bersamaan dosis pertama antibiotik!');
      action = 'Kirim pewarnaan Gram, kultur LCS, dan kultur darah segera.';
    } else if (c.predom === 'mn' && ((gluRatio !== null && gluRatio < 0.5) || prot >= 100 || c.appearance === 'xantokrom')) {
      pattern = 'Curiga Meningitis Tuberkulosis (atau Jamur/Kriptokokus pada imunokompromais)';
      severity = 'danger';
      alerts.push('Curiga Meningitis TB / Jamur: periksa TCM/GeneXpert MTB/RIF Ultra LCS, BTA, dan CrAg/Tinta India bila HIV(+). Pertimbangkan OAT + Kortikosteroid.');
      action = 'Lakukan penilaian derajat BMRC & evaluasi hidrosefalus.';
    } else if (c.predom === 'mn' && wbc > 5 && (gluRatio === null || gluRatio >= 0.5) && prot < 100) {
      pattern = 'Meningitis Viral / Aseptik';
      severity = 'warn';
      action = 'Suportif; bila curiga ensefalitis HSV (penurunan kesadaran/kejang fokal/lesi temporal) mulai Asiklovir 10 mg/kg IV q8h segera.';
    } else {
      pattern = 'Pleositosis / Abnormalitas LCS Non-Spesifik (Meningitis Parsial Terobati / Ensefalitis / Parameningeal)';
      severity = 'warn';
    }

    const reportText = [
      'INTERPRETASI ANALISIS LCS (CAIRAN SEREBROSPINAL)',
      `• Makroskopis: ${c.appearance}; Tekanan buka: ${press || '-'} cmH2O (${press > 20 ? 'meningkat' : 'normal'}).`,
      `• Sel Leukosit: ${wbc} sel/µL (dominansi ${c.predom === 'pmn' ? 'PMN/Neutrofil' : 'MN/Limfosit'}).`,
      `• Glukosa LCS: ${cg} mg/dL (Glukosa Darah ${sg} mg/dL → Rasio ${gluRatio ?? '-'}${gluRatio !== null && gluRatio < 0.4 ? ' — MENURUN' : ''}).`,
      `• Protein LCS: ${prot} mg/dL (${prot > 45 ? 'meningkat' : 'normal'}).`,
      `KESAN POLA LCS: ${pattern}.`,
      `Saran: ${action}`,
      ...alerts.map(a => `PERINGATAN: ${a}`)
    ].join('\n');

    return { gluRatio, pattern, severity, alerts, action, reportText };
  }

  function analyzeUrinalysis(u) {
    const findings = [];
    const impressions = [];
    if (u.leukEst === 'pos' || u.nitrite === 'pos') {
      findings.push(`Leukosit esterase ${u.leukEst === 'pos' ? '(+)' : '(-)'}, Nitrit ${u.nitrite === 'pos' ? '(+)' : '(-)'}`);
      impressions.push(u.cast === 'leukosit' ? 'Infeksi Saluran Kemih Atas / Pielonefritis Akut (silinder leukosit +)' : 'Infeksi Saluran Kemih (ISK)');
    }
    if (u.protein !== 'neg') {
      findings.push(`Proteinuria (${u.protein})`);
      if (u.protein === '3+' || u.protein === '4+') impressions.push('Proteinuria masif (evaluasi Sindrom Nefrotik / Preeklampsia pada ibu hamil!)');
      else impressions.push('Proteinuria (evaluasi penyakit ginjal / demam / ISK)');
    }
    if (u.blood === 'pos') {
      findings.push(`Hematuria (+)${u.dysmorphic ? ' dengan eritrosit dismorfik' : ''}`);
      if (u.dysmorphic || u.cast === 'eritrosit') impressions.push('Hematuria Glomerular / Sindrom Nefritik (GNAPS / IgA Nefropati)');
      else impressions.push('Hematuria Non-Glomerular (evaluasi nefrolitiasis, ISK, trauma, atau keganasan urologi)');
    }
    if (u.glucose === 'pos' && u.ketone === 'pos') {
      findings.push('Glukosuria (+) + Ketonuria (+)');
      impressions.push('Curiga Ketoasidosis Diabetikum (KAD) — cek GDS, AGD, & keton darah segera!');
    } else if (u.glucose === 'pos') {
      findings.push('Glukosuria (+)');
      impressions.push('Hiperglikemia / DM atau efek obat SGLT2-inhibitor');
    } else if (u.ketone === 'pos') {
      findings.push('Ketonuria (+)');
      impressions.push('Ketosis (starvasi, muntah berkepanjangan/hiperemesis, atau KAD euglikemik)');
    }
    if (u.bilirubin === 'pos') {
      findings.push('Bilirubinuria (+)');
      impressions.push('Hiperbilirubinemia terkonjugasi (ikterus hepatoseluler / kolestasis obstruktif)');
    }
    if (u.cast !== 'tidak') findings.push(`Silinder ${u.cast}`);
    if (u.crystal !== 'tidak') findings.push(`Kristal ${u.crystal}`);
    if (!impressions.length) impressions.push('Urinalisis dalam batas normal');

    const reportText = [
      'INTERPRETASI URINALISIS',
      `• Makroskopis: ${u.color}, BJ ${u.sg}, pH ${u.ph}.`,
      `• Temuan Bermakna: ${findings.length ? findings.join('; ') : 'Tidak ada kelainan bermakna'}.`,
      `KESAN URINALISIS: ${impressions.join('; ')}.`
    ].join('\n');

    return { findings, impressions, reportText };
  }

  /* ── RENDERERS ──────────────────────────────────────────────────────── */

  function renderEcgTab() {
    const e = ui.ecg;
    const res = analyzeEcg(e);
    return `<div class="coass-dx-wrap">
      <div class="coass-dx-grid">
        <div class="coass-dx-form">
          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>1–3</span> Kalibrasi, Irama &amp; Laju Jantung (HR)</div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>Irama</label>
                <select class="coass-select" data-dx-ecg="rhythm">
                  <option value="sinus" ${e.rhythm === 'sinus' ? 'selected' : ''}>Sinus</option>
                  <option value="sinus_arr" ${e.rhythm === 'sinus_arr' ? 'selected' : ''}>Sinus Aritmia</option>
                  <option value="afib" ${e.rhythm === 'afib' ? 'selected' : ''}>AFib (Fibrilasi Atrium)</option>
                  <option value="aflutter" ${e.rhythm === 'aflutter' ? 'selected' : ''}>Flutter Atrium</option>
                  <option value="svt" ${e.rhythm === 'svt' ? 'selected' : ''}>SVT</option>
                  <option value="vt" ${e.rhythm === 'vt' ? 'selected' : ''}>VT Monomorfik</option>
                  <option value="vf" ${e.rhythm === 'vf' ? 'selected' : ''}>VF</option>
                  <option value="junctional" ${e.rhythm === 'junctional' ? 'selected' : ''}>Junctional</option>
                  <option value="paced" ${e.rhythm === 'paced' ? 'selected' : ''}>Paced Rhythm</option>
                </select>
              </div>
              <div class="coass-field"><label>Regularitas</label>
                <select class="coass-select" data-dx-ecg="regularity">
                  <option value="reguler" ${e.regularity === 'reguler' ? 'selected' : ''}>Reguler</option>
                  <option value="ireguler teratur" ${e.regularity === 'ireguler teratur' ? 'selected' : ''}>Regulerly Irregular</option>
                  <option value="ireguler tidak teratur" ${e.regularity === 'ireguler tidak teratur' ? 'selected' : ''}>Irregularly Irregular</option>
                </select>
              </div>
              <div class="coass-field"><label>HR (x/mnt)</label>
                <input type="number" min="10" max="300" class="coass-input" data-dx-ecg="hr" value="${esc(e.hr)}">
              </div>
            </div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>Hitung HR dari Kotak Besar R–R (opsional)</label>
                <input type="number" step="0.2" min="1" max="15" class="coass-input" data-dx-ecg="rrBoxes" value="${esc(e.rrBoxes)}" placeholder="Mis. 3.5 kotak → otomatis 86 bpm">
              </div>
              <div class="coass-field" style="display:flex;align-items:flex-end;padding-bottom:6px">
                <label class="coass-dx-check"><input type="checkbox" data-dx-ecg-chk="calibOk" ${e.calibOk ? 'checked' : ''}> Kalibrasi standar (25 mm/s, 10 mm/mV, aVR negatif)</label>
              </div>
            </div>
          </div>

          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>4–6</span> Aksis, Gelombang P/PR &amp; Kompleks QRS</div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>Aksis QRS</label>
                <select class="coass-select" data-dx-ecg="axis">
                  <option value="normo" ${e.axis === 'normo' ? 'selected' : ''}>Normoaksis (I+, aVF+)</option>
                  <option value="lad" ${e.axis === 'lad' ? 'selected' : ''}>LAD (I+, aVF−, II−)</option>
                  <option value="rad" ${e.axis === 'rad' ? 'selected' : ''}>RAD (I−, aVF+)</option>
                  <option value="extreme" ${e.axis === 'extreme' ? 'selected' : ''}>Extreme Axis (I−, aVF−)</option>
                </select>
              </div>
              <div class="coass-field"><label>Gelombang P</label>
                <select class="coass-select" data-dx-ecg="pWave">
                  <option value="normal" ${e.pWave === 'normal' ? 'selected' : ''}>Normal</option>
                  <option value="mitral" ${e.pWave === 'mitral' ? 'selected' : ''}>P Mitral (LAE)</option>
                  <option value="pulmonal" ${e.pWave === 'pulmonal' ? 'selected' : ''}>P Pulmonal (RAE)</option>
                  <option value="absent" ${e.pWave === 'absent' ? 'selected' : ''}>Tidak Jelas / Gel. f</option>
                </select>
              </div>
              <div class="coass-field"><label>Interval PR / Blok AV</label>
                <select class="coass-select" data-dx-ecg="prBlock">
                  <option value="normal" ${e.prBlock === 'normal' ? 'selected' : ''}>Normal (0.12–0.20 s)</option>
                  <option value="av1" ${e.prBlock === 'av1' ? 'selected' : ''}>AV Blok Derajat I (&gt;0.20 s)</option>
                  <option value="av2m1" ${e.prBlock === 'av2m1' ? 'selected' : ''}>AV Blok II Mobitz I</option>
                  <option value="av2m2" ${e.prBlock === 'av2m2' ? 'selected' : ''}>AV Blok II Mobitz II</option>
                  <option value="av3" ${e.prBlock === 'av3' ? 'selected' : ''}>Total AV Block (Derajat III)</option>
                  <option value="wpw" ${e.prBlock === 'wpw' ? 'selected' : ''}>PR Pendek + Delta (WPW)</option>
                </select>
              </div>
            </div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>Durasi QRS</label>
                <select class="coass-select" data-dx-ecg="qrsDur">
                  <option value="sempit" ${e.qrsDur === 'sempit' ? 'selected' : ''}>Sempit (&lt;0.12 s / &lt;3 kk)</option>
                  <option value="lebar" ${e.qrsDur === 'lebar' ? 'selected' : ''}>Lebar (≥0.12 s / ≥3 kk)</option>
                </select>
              </div>
              <div class="coass-field"><label>Morfologi QRS</label>
                <select class="coass-select" data-dx-ecg="qrsMorph">
                  <option value="normal" ${e.qrsMorph === 'normal' ? 'selected' : ''}>Normal</option>
                  <option value="rbbb" ${e.qrsMorph === 'rbbb' ? 'selected' : ''}>RBBB (rSR' V1)</option>
                  <option value="lbbb" ${e.qrsMorph === 'lbbb' ? 'selected' : ''}>LBBB (Broad R V6)</option>
                  <option value="lvh" ${e.qrsMorph === 'lvh' ? 'selected' : ''}>LVH (Sokolow-Lyon)</option>
                  <option value="rvh" ${e.qrsMorph === 'rvh' ? 'selected' : ''}>RVH</option>
                  <option value="lowv" ${e.qrsMorph === 'lowv' ? 'selected' : ''}>Low Voltage</option>
                </select>
              </div>
            </div>
          </div>

          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>7</span> Peta Segmen ST, Gelombang T &amp; Q per Sadapan (Klik Sadapan)</div>
            <div class="coass-dx-brushes" role="group" aria-label="Pilih tanda EKG">
              ${LEAD_MODES.map(m => `<button type="button" class="coass-dx-brush ${m.cls} ${e.brush === m.id ? 'active' : ''}" data-coass-act="dx-ecg-brush" data-brush="${m.id}">${esc(m.label)}</button>`).join('')}
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="dx-ecg-clear-leads">Reset Sadapan</button>
            </div>
            <div class="coass-dx-lead-grid">
              ${ECG_LEADS.map(ld => {
                const st = e.leads[ld.id] || '';
                const mObj = LEAD_MODES.find(x => x.id === st);
                return `<button type="button" class="coass-dx-lead-btn ${mObj ? mObj.cls : ''}" data-coass-act="dx-ecg-lead" data-lead="${ld.id}">
                  <b>${ld.id}</b>
                  <small>${mObj ? mObj.short : 'Normal'}</small>
                </button>`;
              }).join('')}
            </div>
            <div class="coass-row-actions" style="margin-top:8px">
              <button type="button" class="coass-home-qchip" data-coass-act="dx-ecg-preset" data-preset="stemi_inf">Contoh: STEMI Inferior</button>
              <button type="button" class="coass-home-qchip" data-coass-act="dx-ecg-preset" data-preset="stemi_ant">Contoh: STEMI Anterior</button>
              <button type="button" class="coass-home-qchip" data-coass-act="dx-ecg-preset" data-preset="afib_rvr">Contoh: AFib RVR</button>
            </div>
          </div>

          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>8</span> QTc Bazett &amp; Tanda Elektrolit</div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>Interval QT terukur (ms, opsional)</label>
                <input type="number" min="200" max="750" class="coass-input" data-dx-ecg="qtMs" value="${esc(e.qtMs)}" placeholder="Mis. 420 ms">
              </div>
              <div class="coass-field"><label>Jenis Kelamin (batas QTc)</label>
                <select class="coass-select" data-dx-ecg="sex">
                  <option value="M" ${e.sex === 'M' ? 'selected' : ''}>Pria (batas ≤450 ms)</option>
                  <option value="F" ${e.sex === 'F' ? 'selected' : ''}>Wanita (batas ≤460 ms)</option>
                </select>
              </div>
            </div>
            <div class="coass-dx-checks">
              <label class="coass-dx-check"><input type="checkbox" data-dx-ecg-chk="elecPeakT" ${e.elecPeakT ? 'checked' : ''}> Tall Peaked T (Hiperkalemia)</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-ecg-chk="elecUWave" ${e.elecUWave ? 'checked' : ''}> Gelombang U (Hipokalemia)</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-ecg-chk="pericarditisConcave" ${e.pericarditisConcave ? 'checked' : ''}> ST↑ difus konkaf + PR↓ (Perikarditis)</label>
            </div>
          </div>
        </div>

        <aside class="coass-dx-out">
          <div class="coass-dx-banner is-${res.severity}">
            <b>Kesan Otomatis</b>
            <div>${esc(res.impressions.join(' + '))}</div>
            ${res.territories.length ? `<div class="coass-dx-terr">Teritori: ${esc(res.territories.map(t => `${t.area} (${t.artery})`).join(' · '))}</div>` : ''}
          </div>
          ${res.alerts.map(a => `<div class="coass-alert-red">${esc(a)}</div>`).join('')}
          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Kalimat Bacaan Resmi (Siap Tempel Status)</b>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin Bacaan</button>
            </div>
            <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
          </div>
          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Naskah Cepat Lapor DPJP (WA / Telepon)</b>
              <button type="button" class="coass-btn coass-btn-wa coass-btn-sm" data-coass-act="dx-copy-dpjp">Salin Lapor DPJP</button>
            </div>
            <pre class="coass-dx-pre">${esc(res.dpjpScript)}</pre>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function renderCxrTab() {
    const c = ui.cxr;
    const res = analyzeCxr(c);
    const devList = ['ETT (3-5 cm di atas karina)', 'NGT (ujung di gaster)', 'CVC (ujung di VCS/cavoatrial)', 'WSD / Chest Tube'];
    return `<div class="coass-dx-wrap">
      <div class="coass-dx-grid">
        <div class="coass-dx-form">
          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>1</span> Kualitas Foto (RIPE)</div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>Proyeksi</label>
                <select class="coass-select" data-dx-cxr="proj">
                  <option value="PA" ${c.proj === 'PA' ? 'selected' : ''}>PA Tegak (Standar)</option>
                  <option value="AP_supine" ${c.proj === 'AP_supine' ? 'selected' : ''}>AP Supine (Bedside IGD/ICU)</option>
                  <option value="AP_semi" ${c.proj === 'AP_semi' ? 'selected' : ''}>AP Semi-erect</option>
                </select>
              </div>
              <div class="coass-field"><label>Rotasi (Klavikula–Spinosus)</label>
                <select class="coass-select" data-dx-cxr="rotation">
                  <option value="simetris" ${c.rotation === 'simetris' ? 'selected' : ''}>Simetris (tidak terotasi)</option>
                  <option value="sedikit terotasi" ${c.rotation === 'sedikit terotasi' ? 'selected' : ''}>Sedikit terotasi</option>
                </select>
              </div>
              <div class="coass-field"><label>Inspirasi</label>
                <select class="coass-select" data-dx-cxr="inspiration">
                  <option value="cukup" ${c.inspiration === 'cukup' ? 'selected' : ''}>Cukup (≥6 kosta ant / 9–10 post)</option>
                  <option value="kurang" ${c.inspiration === 'kurang' ? 'selected' : ''}>Kurang (ekspirasi)</option>
                </select>
              </div>
              <div class="coass-field"><label>Penetrasi</label>
                <select class="coass-select" data-dx-cxr="penetration">
                  <option value="cukup" ${c.penetration === 'cukup' ? 'selected' : ''}>Cukup (vertebra retrokardial samar)</option>
                  <option value="underexposed" ${c.penetration === 'underexposed' ? 'selected' : ''}>Underexposed (terlalu putih)</option>
                  <option value="overexposed" ${c.penetration === 'overexposed' ? 'selected' : ''}>Overexposed (terlalu hitam)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>2</span> Hitung CTR (Cardiothoracic Ratio)</div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>A — Kanan ke Midline (cm)</label><input type="number" step="0.1" min="0" class="coass-input" data-dx-cxr="ctrA" value="${esc(c.ctrA)}"></div>
              <div class="coass-field"><label>B — Kiri ke Midline (cm)</label><input type="number" step="0.1" min="0" class="coass-input" data-dx-cxr="ctrB" value="${esc(c.ctrB)}"></div>
              <div class="coass-field"><label>C — Lebar Toraks (cm)</label><input type="number" step="0.1" min="1" class="coass-input" data-dx-cxr="ctrC" value="${esc(c.ctrC)}"></div>
            </div>
            <div style="font-size:12.5px;font-weight:800;color:${res.cardiomegaly ? '#dc2626' : '#15803d'}">
              CTR Terhitung: ${res.ctrPct !== null ? `${res.ctrPct}% (${res.cardiomegaly ? 'Kardiomegali ≥50%' : 'Normal <50%'})` : 'Isi A, B, C'}
            </div>
          </div>

          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>3</span> Evaluasi Sistematis ABCDE</div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>A — Trakea</label>
                <select class="coass-select" data-dx-cxr="trachea">
                  <option value="tengah" ${c.trachea === 'tengah' ? 'selected' : ''}>Di tengah</option>
                  <option value="kanan" ${c.trachea === 'kanan' ? 'selected' : ''}>Deviasi ke kanan</option>
                  <option value="kiri" ${c.trachea === 'kiri' ? 'selected' : ''}>Deviasi ke kiri</option>
                </select>
              </div>
              <div class="coass-field"><label>B — Corakan Bronkovaskular</label>
                <select class="coass-select" data-dx-cxr="vascular">
                  <option value="normal" ${c.vascular === 'normal' ? 'selected' : ''}>Normal</option>
                  <option value="meningkat" ${c.vascular === 'meningkat' ? 'selected' : ''}>Meningkat</option>
                </select>
              </div>
              <div class="coass-field"><label>B — Infiltrat / Konsolidasi</label>
                <select class="coass-select" data-dx-cxr="infiltrate">
                  <option value="tidak" ${c.infiltrate === 'tidak' ? 'selected' : ''}>Tidak ada</option>
                  <option value="konsolidasi" ${c.infiltrate === 'konsolidasi' ? 'selected' : ''}>Konsolidasi / Pneumonia</option>
                  <option value="tb_apeks" ${c.infiltrate === 'tb_apeks' ? 'selected' : ''}>Fibroinfiltrat Apikal (TB)</option>
                  <option value="milier" ${c.infiltrate === 'milier' ? 'selected' : ''}>Pola Milier Difus</option>
                </select>
              </div>
              <div class="coass-field"><label>Lokasi Infiltrat</label>
                <input class="coass-input" data-dx-cxr="infiltrateLoc" value="${esc(c.infiltrateLoc)}" placeholder="parakardial kanan / apeks kiri / bilateral">
              </div>
              <div class="coass-field"><label>B — Pneumotoraks</label>
                <select class="coass-select" data-dx-cxr="pneumothorax">
                  <option value="tidak" ${c.pneumothorax === 'tidak' ? 'selected' : ''}>Tidak ada</option>
                  <option value="kanan" ${c.pneumothorax === 'kanan' ? 'selected' : ''}>Hemitoraks Kanan</option>
                  <option value="kiri" ${c.pneumothorax === 'kiri' ? 'selected' : ''}>Hemitoraks Kiri</option>
                  <option value="bilateral" ${c.pneumothorax === 'bilateral' ? 'selected' : ''}>Bilateral</option>
                </select>
              </div>
              <div class="coass-field"><label>B — Efusi Pleura (Sinus Tumpul)</label>
                <select class="coass-select" data-dx-cxr="effusion">
                  <option value="tidak" ${c.effusion === 'tidak' ? 'selected' : ''}>Tidak ada (sinus lancip)</option>
                  <option value="kanan" ${c.effusion === 'kanan' ? 'selected' : ''}>Kanan</option>
                  <option value="kiri" ${c.effusion === 'kiri' ? 'selected' : ''}>Kiri</option>
                  <option value="bilateral" ${c.effusion === 'bilateral' ? 'selected' : ''}>Bilateral</option>
                </select>
              </div>
              <div class="coass-field"><label>C — Aorta &amp; Mediastinum</label>
                <select class="coass-select" data-dx-cxr="mediastinum">
                  <option value="normal" ${c.mediastinum === 'normal' ? 'selected' : ''}>Mediastinum normal</option>
                  <option value="melebar" ${c.mediastinum === 'melebar' ? 'selected' : ''}>Mediastinum melebar (&gt;8 cm)</option>
                </select>
              </div>
              <div class="coass-field"><label>D — Diafragma</label>
                <select class="coass-select" data-dx-cxr="diaphragm">
                  <option value="licin" ${c.diaphragm === 'licin' ? 'selected' : ''}>Licin, kubah normal</option>
                  <option value="mendatar" ${c.diaphragm === 'mendatar' ? 'selected' : ''}>Mendatar (hiperinflasi)</option>
                  <option value="elevasi hemidiafragma" ${c.diaphragm === 'elevasi hemidiafragma' ? 'selected' : ''}>Elevasi hemidiafragma</option>
                </select>
              </div>
            </div>
            <div class="coass-dx-checks">
              <label class="coass-dx-check"><input type="checkbox" data-dx-cxr-chk="cavity" ${c.cavity ? 'checked' : ''}> Kavitas</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-cxr-chk="edema" ${c.edema ? 'checked' : ''}> Edema Paru (Bat-wing/Kerley B)</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-cxr-chk="tensionPtx" ${c.tensionPtx ? 'checked' : ''}> Tension PTX (mediastinum terdorong)</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-cxr-chk="emphysema" ${c.emphysema ? 'checked' : ''}> Hiperinflasi / PPOK</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-cxr-chk="freeAir" ${c.freeAir ? 'checked' : ''}> Udara bebas subdiafragma</label>
            </div>
            <div class="coass-field" style="margin-top:8px"><label>E — Tulang &amp; Alat Terpasang</label>
              <input class="coass-input" data-dx-cxr="bone" value="${esc(c.bone)}" placeholder="intak / fraktur klavikula kanan / fraktur kosta 4-6 kiri">
            </div>
            <div class="coass-dx-checks" style="margin-top:4px">
              ${devList.map(dv => `<label class="coass-dx-check"><input type="checkbox" data-dx-cxr-dev="${esc(dv)}" ${(c.devices || []).includes(dv) ? 'checked' : ''}> ${esc(dv)}</label>`).join('')}
            </div>
          </div>
        </div>

        <aside class="coass-dx-out">
          <div class="coass-dx-banner is-${res.severity}">
            <b>Kesan Foto Toraks</b>
            <div>${esc(res.impressions.join('; '))}</div>
          </div>
          ${res.alerts.map(a => `<div class="coass-alert-red">${esc(a)}</div>`).join('')}
          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Kalimat Bacaan Resmi CXR</b>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin Bacaan</button>
            </div>
            <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function renderCtTab() {
    const h = ui.ct;
    const res = analyzeHeadCt(h);
    return `<div class="coass-dx-wrap">
      <div class="coass-dx-grid">
        <div class="coass-dx-form">
          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>1</span> B — Blood / Lesi Parenkim &amp; Volume ABC/2</div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>Temuan Utama</label>
                <select class="coass-select" data-dx-ct="lesion">
                  <option value="normal" ${h.lesion === 'normal' ? 'selected' : ''}>Normal (Tanpa Perdarahan/Infark)</option>
                  <option value="edh" ${h.lesion === 'edh' ? 'selected' : ''}>EDH (Bikonveks/Lentiform)</option>
                  <option value="sdh_akut" ${h.lesion === 'sdh_akut' ? 'selected' : ''}>SDH Akut (Kresen Hiperdens)</option>
                  <option value="sdh_kronis" ${h.lesion === 'sdh_kronis' ? 'selected' : ''}>SDH Kronis (Kresen Hipodens)</option>
                  <option value="sah" ${h.lesion === 'sah' ? 'selected' : ''}>SAH (Sisterna/Sulki Hiperdens)</option>
                  <option value="ich" ${h.lesion === 'ich' ? 'selected' : ''}>ICH (Intraparenkim Hiperdens)</option>
                  <option value="infark" ${h.lesion === 'infark' ? 'selected' : ''}>Infark Iskemik (Hipodens)</option>
                </select>
              </div>
              <div class="coass-field"><label>Hemisfer</label>
                <select class="coass-select" data-dx-ct="side">
                  <option value="kanan" ${h.side === 'kanan' ? 'selected' : ''}>Kanan</option>
                  <option value="kiri" ${h.side === 'kiri' ? 'selected' : ''}>Kiri</option>
                  <option value="bilateral" ${h.side === 'bilateral' ? 'selected' : ''}>Bilateral</option>
                  <option value="fosa posterior" ${h.side === 'fosa posterior' ? 'selected' : ''}>Fosa Posterior</option>
                </select>
              </div>
              <div class="coass-field"><label>Regio Anatomi</label>
                <input class="coass-input" data-dx-ct="region" value="${esc(h.region)}" placeholder="frontotemporal / basal ganglia / kapsula interna">
              </div>
            </div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>A — Diameter Terbesar (cm)</label><input type="number" step="0.1" min="0" class="coass-input" data-dx-ct="volA" value="${esc(h.volA)}" placeholder="Mis. 5.0"></div>
              <div class="coass-field"><label>B — Tegak Lurus A (cm)</label><input type="number" step="0.1" min="0" class="coass-input" data-dx-ct="volB" value="${esc(h.volB)}" placeholder="Mis. 3.0"></div>
              <div class="coass-field"><label>C — Irisan × Tebal (cm)</label><input type="number" step="0.1" min="0" class="coass-input" data-dx-ct="volC" value="${esc(h.volC)}" placeholder="Mis. 4.0"></div>
            </div>
            ${res.volMl !== null ? `<div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:${res.volMl >= 30 ? '#dc2626' : '#0b7bb3'}">Estimasi Volume Perdarahan (ABC/2): ${res.volMl} mL ${res.volMl >= 30 ? '(≥30 mL — Evaluasi Bedah Saraf!)' : ''}</div>` : ''}
            <div class="coass-dx-checks">
              <label class="coass-dx-check"><input type="checkbox" data-dx-ct-chk="ivh" ${h.ivh ? 'checked' : ''}> IVH (Darah Intraventrikular)</label>
              <label class="coass-dx-check"><input type="checkbox" data-dx-ct-chk="hyperdenseMca" ${h.hyperdenseMca ? 'checked' : ''}> Hyperdense MCA Sign</label>
            </div>
          </div>

          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>2</span> Cisterns, Brain (Midline Shift), Ventricles &amp; Bone</div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>Cisterns (Basalis)</label>
                <select class="coass-select" data-dx-ct="cistern">
                  <option value="paten (terbuka)" ${h.cistern === 'paten (terbuka)' || h.cistern === 'paten' ? 'selected' : ''}>Paten / Terbuka</option>
                  <option value="menyempit" ${h.cistern === 'menyempit' ? 'selected' : ''}>Menyempit</option>
                  <option value="obliterasi" ${h.cistern === 'obliterasi' ? 'selected' : ''}>Obliterasi (Herniasi!)</option>
                </select>
              </div>
              <div class="coass-field"><label>Midline Shift (mm)</label>
                <input type="number" step="0.5" min="0" max="30" class="coass-input" data-dx-ct="midlineShiftMm" value="${esc(h.midlineShiftMm)}">
              </div>
              <div class="coass-field"><label>Arah Shift</label>
                <select class="coass-select" data-dx-ct="shiftDir">
                  <option value="kiri" ${h.shiftDir === 'kiri' ? 'selected' : ''}>Ke Kiri</option>
                  <option value="kanan" ${h.shiftDir === 'kanan' ? 'selected' : ''}>Ke Kanan</option>
                </select>
              </div>
              <div class="coass-field"><label>Sulkus–Girus</label>
                <select class="coass-select" data-dx-ct="sulci">
                  <option value="normal" ${h.sulci === 'normal' ? 'selected' : ''}>Normal</option>
                  <option value="edema" ${h.sulci === 'edema' ? 'selected' : ''}>Mendatar / Edema Serebri</option>
                  <option value="atrofi" ${h.sulci === 'atrofi' ? 'selected' : ''}>Melebar (Atrofi Serebri)</option>
                </select>
              </div>
              <div class="coass-field"><label>Sistem Ventrikel</label>
                <select class="coass-select" data-dx-ct="ventricle">
                  <option value="normal" ${h.ventricle === 'normal' ? 'selected' : ''}>Normal, simetris</option>
                  <option value="terkompresi asimetris" ${h.ventricle === 'terkompresi asimetris' ? 'selected' : ''}>Terkompresi / Asimetris</option>
                  <option value="hidrosefalus" ${h.ventricle === 'hidrosefalus' ? 'selected' : ''}>Dilatasi / Hidrosefalus</option>
                </select>
              </div>
              <div class="coass-field"><label>Tanda Herniasi</label>
                <select class="coass-select" data-dx-ct="herniation">
                  <option value="tidak" ${h.herniation === 'tidak' ? 'selected' : ''}>Tidak ada</option>
                  <option value="subfalsin" ${h.herniation === 'subfalsin' ? 'selected' : ''}>Subfalsin</option>
                  <option value="unkal/transtentorial" ${h.herniation === 'unkal/transtentorial' ? 'selected' : ''}>Unkal / Transtentorial</option>
                  <option value="tonsilar" ${h.herniation === 'tonsilar' ? 'selected' : ''}>Tonsilar</option>
                </select>
              </div>
            </div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>Tulang Kalvaria</label><input class="coass-input" data-dx-ct="bone" value="${esc(h.bone)}" placeholder="intak / fraktur linear temporal kanan / fraktur depresi"></div>
              <div class="coass-field"><label>Jaringan Lunak</label><input class="coass-input" data-dx-ct="softTissue" value="${esc(h.softTissue)}" placeholder="normal / hematom subgaleal regio temporal kanan"></div>
            </div>
          </div>
        </div>

        <aside class="coass-dx-out">
          <div class="coass-dx-banner is-${res.severity}">
            <b>Kesan CT Kepala Non-Kontras</b>
            <div>${esc(res.impressions.join('; '))}</div>
          </div>
          ${res.alerts.map(a => `<div class="coass-alert-red">${esc(a)}</div>`).join('')}
          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Kalimat Bacaan Resmi NCCT</b>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin Bacaan</button>
            </div>
            <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function renderFluidTab() {
    const sub = ui.fluidSub;
    let body = '';
    let res = null;
    if (sub === 'light') {
      const l = ui.light;
      res = analyzeLight(l);
      body = `<div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Light's Criteria — Efusi Pleura</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Protein Pleura (g/dL)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="light:pleuraProt" value="${esc(l.pleuraProt)}"></div>
            <div class="coass-field"><label>Protein Serum (g/dL)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="light:serumProt" value="${esc(l.serumProt)}"></div>
            <div class="coass-field"><label>LDH Pleura (U/L)</label><input type="number" step="1" class="coass-input" data-dx-fluid="light:pleuraLdh" value="${esc(l.pleuraLdh)}"></div>
            <div class="coass-field"><label>LDH Serum (U/L)</label><input type="number" step="1" class="coass-input" data-dx-fluid="light:serumLdh" value="${esc(l.serumLdh)}"></div>
            <div class="coass-field"><label>ULN LDH Serum Lab (U/L)</label><input type="number" step="1" class="coass-input" data-dx-fluid="light:serumLdhUln" value="${esc(l.serumLdhUln)}"></div>
            <div class="coass-field"><label>Dominansi Sel</label>
              <select class="coass-select" data-dx-fluid="light:cellPredom">
                <option value="" ${!l.cellPredom ? 'selected' : ''}>— Opsional —</option>
                <option value="pmn" ${l.cellPredom === 'pmn' ? 'selected' : ''}>PMN / Neutrofil</option>
                <option value="mn" ${l.cellPredom === 'mn' ? 'selected' : ''}>MN / Limfosit</option>
              </select>
            </div>
          </div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Albumin Serum (opsional, cek diuretik)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="light:serumAlb" value="${esc(l.serumAlb)}" placeholder="g/dL"></div>
            <div class="coass-field"><label>Albumin Pleura (opsional)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="light:pleuraAlb" value="${esc(l.pleuraAlb)}" placeholder="g/dL"></div>
            <div class="coass-field"><label>pH Pleura (&lt;7.20 empiema)</label><input type="number" step="0.01" class="coass-input" data-dx-fluid="light:ph" value="${esc(l.ph)}" placeholder="Mis. 7.35"></div>
            <div class="coass-field"><label>Glukosa Pleura (mg/dL)</label><input type="number" step="1" class="coass-input" data-dx-fluid="light:glucose" value="${esc(l.glucose)}" placeholder="Mis. 85"></div>
            <div class="coass-field"><label>ADA Pleura (U/L, ≥40 TB)</label><input type="number" step="1" class="coass-input" data-dx-fluid="light:ada" value="${esc(l.ada)}" placeholder="Mis. 52"></div>
          </div>
        </div>
      </div>`;
    } else if (sub === 'saag') {
      const s = ui.saag;
      res = analyzeSaag(s);
      body = `<div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> SAAG &amp; Skrining SBP — Analisis Cairan Asites</div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Albumin Serum (g/dL)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="saag:serumAlb" value="${esc(s.serumAlb)}"></div>
            <div class="coass-field"><label>Albumin Cairan Asites (g/dL)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="saag:ascitesAlb" value="${esc(s.ascitesAlb)}"></div>
            <div class="coass-field"><label>Protein Total Asites (g/dL)</label><input type="number" step="0.1" class="coass-input" data-dx-fluid="saag:ascitesProt" value="${esc(s.ascitesProt)}"></div>
            <div class="coass-field"><label>Hitung PMN Asites (sel/µL — ≥250 = SBP!)</label><input type="number" step="1" class="coass-input" data-dx-fluid="saag:pmn" value="${esc(s.pmn)}"></div>
          </div>
        </div>
      </div>`;
    } else if (sub === 'csf') {
      const c = ui.csf;
      res = analyzeCsf(c);
      body = `<div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Analisis LCS — Bakterial vs TB vs Viral</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Makroskopis</label>
              <select class="coass-select" data-dx-fluid="csf:appearance">
                <option value="jernih" ${c.appearance === 'jernih' ? 'selected' : ''}>Jernih tidak berwarna</option>
                <option value="keruh/purulen" ${c.appearance === 'keruh/purulen' ? 'selected' : ''}>Keruh / Purulen</option>
                <option value="xantokrom" ${c.appearance === 'xantokrom' ? 'selected' : ''}>Xantokrom / Kekuningan</option>
              </select>
            </div>
            <div class="coass-field"><label>Tekanan Buka (cmH₂O)</label><input type="number" step="1" class="coass-input" data-dx-fluid="csf:pressure" value="${esc(c.pressure)}"></div>
            <div class="coass-field"><label>Leukosit LCS (sel/µL)</label><input type="number" step="1" class="coass-input" data-dx-fluid="csf:wbc" value="${esc(c.wbc)}"></div>
            <div class="coass-field"><label>Dominansi Sel</label>
              <select class="coass-select" data-dx-fluid="csf:predom">
                <option value="mn" ${c.predom === 'mn' ? 'selected' : ''}>MN / Limfosit</option>
                <option value="pmn" ${c.predom === 'pmn' ? 'selected' : ''}>PMN / Neutrofil</option>
              </select>
            </div>
            <div class="coass-field"><label>Glukosa LCS (mg/dL)</label><input type="number" step="1" class="coass-input" data-dx-fluid="csf:csfGlu" value="${esc(c.csfGlu)}"></div>
            <div class="coass-field"><label>Glukosa Darah (mg/dL)</label><input type="number" step="1" class="coass-input" data-dx-fluid="csf:serumGlu" value="${esc(c.serumGlu)}"></div>
            <div class="coass-field"><label>Protein LCS (mg/dL)</label><input type="number" step="1" class="coass-input" data-dx-fluid="csf:protein" value="${esc(c.protein)}"></div>
          </div>
        </div>
      </div>`;
    } else {
      const u = ui.ua;
      res = analyzeUrinalysis(u);
      body = `<div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>4</span> Urinalisis Lengkap</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Warna / Kejernihan</label><input class="coass-input" data-dx-fluid="ua:color" value="${esc(u.color)}"></div>
            <div class="coass-field"><label>Berat Jenis (BJ)</label><input type="number" step="0.005" class="coass-input" data-dx-fluid="ua:sg" value="${esc(u.sg)}"></div>
            <div class="coass-field"><label>pH Urin</label><input type="number" step="0.5" class="coass-input" data-dx-fluid="ua:ph" value="${esc(u.ph)}"></div>
            <div class="coass-field"><label>Leukosit Esterase</label><select class="coass-select" data-dx-fluid="ua:leukEst"><option value="neg" ${u.leukEst === 'neg' ? 'selected' : ''}>Negatif</option><option value="pos" ${u.leukEst === 'pos' ? 'selected' : ''}>Positif (+)</option></select></div>
            <div class="coass-field"><label>Nitrit</label><select class="coass-select" data-dx-fluid="ua:nitrite"><option value="neg" ${u.nitrite === 'neg' ? 'selected' : ''}>Negatif</option><option value="pos" ${u.nitrite === 'pos' ? 'selected' : ''}>Positif (+)</option></select></div>
            <div class="coass-field"><label>Protein</label>
              <select class="coass-select" data-dx-fluid="ua:protein">
                ${['neg', 'trace', '1+', '2+', '3+', '4+'].map(v => `<option value="${v}" ${u.protein === v ? 'selected' : ''}>${v === 'neg' ? 'Negatif' : v}</option>`).join('')}
              </select>
            </div>
            <div class="coass-field"><label>Glukosa</label><select class="coass-select" data-dx-fluid="ua:glucose"><option value="neg" ${u.glucose === 'neg' ? 'selected' : ''}>Negatif</option><option value="pos" ${u.glucose === 'pos' ? 'selected' : ''}>Positif (+)</option></select></div>
            <div class="coass-field"><label>Keton</label><select class="coass-select" data-dx-fluid="ua:ketone"><option value="neg" ${u.ketone === 'neg' ? 'selected' : ''}>Negatif</option><option value="pos" ${u.ketone === 'pos' ? 'selected' : ''}>Positif (+)</option></select></div>
            <div class="coass-field"><label>Darah / Eritrosit</label><select class="coass-select" data-dx-fluid="ua:blood"><option value="neg" ${u.blood === 'neg' ? 'selected' : ''}>Negatif</option><option value="pos" ${u.blood === 'pos' ? 'selected' : ''}>Positif (+)</option></select></div>
            <div class="coass-field"><label>Bilirubin</label><select class="coass-select" data-dx-fluid="ua:bilirubin"><option value="neg" ${u.bilirubin === 'neg' ? 'selected' : ''}>Negatif</option><option value="pos" ${u.bilirubin === 'pos' ? 'selected' : ''}>Positif (+)</option></select></div>
            <div class="coass-field"><label>Silinder (Cast)</label>
              <select class="coass-select" data-dx-fluid="ua:cast">
                <option value="tidak" ${u.cast === 'tidak' ? 'selected' : ''}>Tidak ada</option>
                <option value="eritrosit" ${u.cast === 'eritrosit' ? 'selected' : ''}>Silinder Eritrosit (GN)</option>
                <option value="leukosit" ${u.cast === 'leukosit' ? 'selected' : ''}>Silinder Leukosit (Pielonefritis)</option>
                <option value="granular" ${u.cast === 'granular' ? 'selected' : ''}>Silinder Granular / Muddy Brown (ATN)</option>
                <option value="hialin" ${u.cast === 'hialin' ? 'selected' : ''}>Silinder Hialin</option>
              </select>
            </div>
            <div class="coass-field"><label>Kristal</label>
              <select class="coass-select" data-dx-fluid="ua:crystal">
                <option value="tidak" ${u.crystal === 'tidak' ? 'selected' : ''}>Tidak ada</option>
                <option value="kalsium oksalat" ${u.crystal === 'kalsium oksalat' ? 'selected' : ''}>Kalsium Oksalat</option>
                <option value="asam urat" ${u.crystal === 'asam urat' ? 'selected' : ''}>Asam Urat</option>
                <option value="struvit" ${u.crystal === 'struvit' ? 'selected' : ''}>Struvit (Triple Phosphate)</option>
              </select>
            </div>
          </div>
          <label class="coass-dx-check"><input type="checkbox" data-dx-ua-chk="dysmorphic" ${u.dysmorphic ? 'checked' : ''}> Eritrosit Dismorfik / Akantosit (+)</label>
        </div>
      </div>`;
    }

    const sev = (res?.alerts?.length || res?.severity === 'danger') ? 'danger' : (res?.severity === 'warn' ? 'warn' : 'ok');
    const summaryTxt = sub === 'light' ? res.kind : (sub === 'saag' ? (res.isSbp ? `SBP POSITIF · SAAG ${res.saag}` : `SAAG ${res.saag ?? '-'}`) : (sub === 'csf' ? res.pattern : res.impressions.join('; ')));

    return `<div class="coass-dx-wrap">
      <div class="coass-subnav" role="tablist" aria-label="Pilih Cairan Tubuh">
        ${[
          ['light', 'Efusi Pleura (Light)'],
          ['saag', 'Asites (SAAG & SBP)'],
          ['csf', 'Analisis LCS'],
          ['ua', 'Urinalisis']
        ].map(([k, lbl]) => `<button type="button" class="coass-pill-btn ${sub === k ? 'active' : ''}" data-coass-act="dx-fluid-sub" data-sub="${k}">${lbl}</button>`).join('')}
      </div>
      <div class="coass-dx-grid">
        ${body}
        <aside class="coass-dx-out">
          <div class="coass-dx-banner is-${sev}">
            <b>Hasil Interpretasi</b>
            <div>${esc(summaryTxt)}</div>
          </div>
          ${(res?.alerts || []).map(a => `<div class="coass-alert-red">${esc(a)}</div>`).join('')}
          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Teks Interpretasi Resmi</b>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin Hasil</button>
            </div>
            <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function analyzeBno(b = {}) {
    const impressions = [];
    const alerts = [];
    const lines = [];

    const dilMap = {
      normal: 'Distribusi udara usus merata hingga kavum pelvis, tidak tampak dilatasi lumen usus bermakna.',
      small_bowel: 'Tampak dilatasi multipel loop usus halus (>3 cm) sentral dengan valvula koniventes (plicae circulares).',
      colon: 'Tampak dilatasi usus besar (>6 cm / sekum >9 cm) di perifer dengan gambaran haustra.',
      diffuse: 'Tampak dilatasi difus usus halus dan usus besar secara bersamaan.'
    };
    lines.push(`1. Distribusi Gas Usus: ${dilMap[b.dilatation] || dilMap.normal}`);
    if (b.herringbone) lines.push('2. Pola Mukosa: Tampak gambaran Herringbone appearance (penebalan plicae circulares usus halus).');
    if (b.stepLadder) lines.push('3. Posisi Erect/LLD: Tampak multipel air-fluid level pendek bertingkat (step-ladder pattern).');
    if (b.longAirFluid) lines.push('3. Posisi Erect/LLD: Tampak air-fluid level panjang dan datar pada satu ketinggian.');
    lines.push(`4. Udara Distal / Rektum: ${b.rectalGas === 'kosong' ? 'Tidak tampak udara di ampula rekti (gasless rectum)' : (b.rectalGas === 'minimal' ? 'Udara rektum minimal' : 'Tampak udara di rongga pelvis/rektum')}.`);
    if (b.freeAir || b.riglerSign) {
      lines.push(`5. Udara Bebas Intraperitoneal: POSITIF (${[b.freeAir ? 'free air subdiafragma / bulan sabit di LLD' : '', b.riglerSign ? 'Rigler sign (double-wall sign)' : ''].filter(Boolean).join(' + ')})!`);
      impressions.push('PNEUMOPERITONEUM — Curiga Perforasi Organ Berongga (CITO Bedah!)');
      alerts.push('RED FLAG BEDAH: Udara bebas intraperitoneal = indikasi laparotomi cito! Puasakan, NGT dekompresi, IV line + antibiotik spektrum luas, & konsul Sp.B segera.');
    }
    if (b.dilatation === 'small_bowel' || b.stepLadder || b.herringbone) {
      impressions.push(b.rectalGas === 'kosong' ? 'Ileus Obstruktif Letak Tinggi (Total)' : 'Ileus Obstruktif Letak Tinggi (Parsial)');
    } else if (b.dilatation === 'colon') {
      impressions.push('Ileus Obstruktif Letak Rendah (Kolon) — singkirkan massa/volvulus!');
    } else if (b.dilatation === 'diffuse' || b.longAirFluid) {
      impressions.push('Ileus Paralitik (Adinamik) — evaluasi elektrolit (K+), sepsis, & pasca-operasi');
    }
    if (b.stone && b.stone !== 'tidak') {
      const sMap = {
        ginjal_ureter: 'Tampak bayangan radioopak di proyeksi traktus urinarius (curiga nefrolitiasis / ureterolitiasis).',
        vesika: 'Tampak bayangan radioopak di proyeksi vesika urinaria (curiga vesikolitiasis).',
        empedu: 'Tampak bayangan radioopak di kuadran kanan atas (curiga kolelitiasis kalsifikasi).'
      };
      lines.push(`6. Bayangan Radioopak: ${sMap[b.stone]}`);
      impressions.push(b.stone === 'empedu' ? 'Curiga Kolelitiasis Kalsifikasi' : 'Curiga Batu Radioopak Saluran Kemih');
    }
    lines.push(`7. Psoas & Preperitoneal Fat Line: Psoas ${b.psoasLine || 'jelas'}, preperitoneal fat ${b.preperitonealFat || 'jelas'}.`);
    if (!impressions.length) impressions.push('Foto Polos Abdomen (BNO 3 Posisi) dalam batas normal');
    if (b.note) lines.push(`Catatan: ${b.note}`);

    const reportText = [
      'BACAAN FOTO POLOS ABDOMEN (BNO 3 POSISI)',
      ...lines,
      '',
      `KESAN: ${impressions.join('; ')}.`
    ].join('\n');
    return { impressions, alerts, reportText };
  }

  function analyzeFracture(fx = {}) {
    const impressions = [];
    const alerts = [];
    const isOpen = fx.openGrade && fx.openGrade !== 'tertutup';
    const gustiloMap = {
      G1: 'Terbuka Gustilo-Anderson Derajat I (luka <1 cm, bersih)',
      G2: 'Terbuka Gustilo-Anderson Derajat II (luka 1–10 cm, kerusakan jaringan lunak sedang)',
      G3A: 'Terbuka Gustilo-Anderson Derajat IIIA (>10 cm, periosteum masih cukup menutup tulang)',
      G3B: 'Terbuka Gustilo-Anderson Derajat IIIB (periosteal stripping luas, butuh flap)',
      G3C: 'Terbuka Gustilo-Anderson Derajat IIIC (DISERTAI CEDERA ARTERI MAYOR — ANCAMAN AMPUTASI!)'
    };
    const sifat = isOpen ? (gustiloMap[fx.openGrade] || 'Fraktur Terbuka') : 'Fraktur Tertutup';
    const title = `${sifat} Os ${fx.bone || 'Femur'} ${fx.side || 'Dextra'} ${fx.loc || '1/3 tengah'}, garis ${fx.pattern || 'transversal'}, ${fx.displacement || 'displaced'}`;
    impressions.push(title);

    if (fx.nvd === 'terganggu' || fx.openGrade === 'G3C') {
      alerts.push('RED FLAG ORTOPEDI (NVD TERGANGGU / CEDERA VASKULAR): Cek 5P (Pain, Pallor, Pulselessness, Paresthesia, Paralysis), reduksi & bidai segera, konsul Ortopedi & Bedah Vaskular CITO (<6 jam)!');
    }
    if (fx.compartment) {
      alerts.push('CURIGA SINDROM KOMPARTEMEN: Nyeri hebat tak sebanding + pain on passive stretch! Buka balutan/gips ketat segera, posisikan setinggi jantung (JANGAN elevasi tinggi!), siapkan Fasiotomi CITO!');
    }
    if (isOpen) {
      alerts.push('Tatalaksana Fraktur Terbuka IGD: Antibiotik IV SEGERA (<1 jam — Cefazolin ± Gentamisin untuk Grade III), profilaksis Tetanus (TT/TIG), irigasi NaCl steril + tutup kasa lembab steril, bidai melewati 2 sendi, konsul Sp.OT untuk debridemen OK.');
    }

    const reportText = [
      'DESKRIPSI FOTO EKSTREMITAS / FRAKTUR ORTOPEDI',
      `1. Tulang & Lokasi: Os ${fx.bone || 'Femur'} ${fx.side || 'Dextra'}, regio ${fx.loc || '1/3 tengah'}.`,
      `2. Pola & Pergeseran: Garis fraktur ${fx.pattern || 'transversal'}, kedudukan ${fx.displacement || 'displaced'}.`,
      `3. Sifat Luka: ${sifat}.`,
      `4. Status Neurovaskular Distal (NVD): ${fx.nvd === 'terganggu' ? 'TERGANGGU (CRT melambat / pulsasi lemah / baal)' : 'Intak (pulsasi distal kuat, CRT <2 dtk, motorik/sensorik baik)'}.`,
      ...(fx.compartment ? ['5. Peringatan Kompartemen: Dicurigai Sindrom Kompartemen (nyeri regangan pasif + tegang)!'] : []),
      ...(fx.note ? [`Catatan: ${fx.note}`] : ''),
      '',
      `KESAN: ${title}.`,
      'Rencana Awal IGD: Analgesik adekuat, imobilisasi bidai melewati 2 sendi (rule of twos), evaluasi NVD serial pra & pasca-bidai, konsul Sp.OT.'
    ].join('\n');
    return { impressions, alerts, reportText };
  }

  function analyzeCtg(c = {}) {
    const base = Number(c.baseline) || 140;
    const his = Number(c.his) || 0;
    const impressions = [];
    const alerts = [];

    const baseNormal = base >= 110 && base <= 160;
    const isCat3 = (c.variability === 'absent' && (c.decel === 'lambat' || c.decel === 'variabel' || base < 110))
      || c.decel === 'prolonged'
      || base < 100;
    const isCat1 = !isCat3 && baseNormal && c.variability === 'normal' && (c.decel === 'tidak' || c.decel === 'dini');

    const cat = isCat3
      ? 'KATEGORI III (Abnormal — Risiko Tinggi Asidemia/Hipoksia Janin!)'
      : (isCat1 ? 'KATEGORI I (Normal — Kesejahteraan Janin Baik)' : 'KATEGORI II (Indeterminate — Perlu Evaluasi & Resusitasi Intrauterin)');
    impressions.push(`CTG ${cat}`);

    if (his > 5) alerts.push('TAKISISTOLE (>5 kontraksi/10 menit): Hentikan segera Oksitosin drip bila terpasang, miring kiri, beri cairan IV, & pertimbangkan tokolitik (Terbutalin/Nifedipin sesuai instruksi Sp.OG)!');
    if (isCat3) {
      alerts.push('GAWAT JANIN (CTG KATEGORI III): Lakukan Resusitasi Intrauterin SEGERA (miring kiri, O2 masker 8–10 L/mnt, bolus kristaloid 500 mL, STOP oksitosin, cek VT singkirkan prolaps tali pusat) + SIAPKAN PERSALINAN SEGERA (SC CITO / Ekstraksi Vakum bila lengkap)!');
    } else if (!isCat1) {
      alerts.push('CTG Kategori II: Lakukan manuver koreksi intrauterin, evaluasi ulang CTG dalam 20–30 menit, & lapor DPJP Sp.OG.');
    }
    if (c.partograph === 'bertindak') {
      impressions.push('Partograf MELEWATI GARIS BERTINDAK (Distosia / Persalinan Macet)');
      alerts.push('PARTOGRAF MELEWATI GARIS BERTINDAK: Evaluasi 3P (Power, Passage, Passenger), singkirkan CPD, & lapor Sp.OG untuk terminasi/tindakan segera!');
    } else if (c.partograph === 'waspada') {
      impressions.push('Partograf melewati Garis Waspada — evaluasi ketat his & kemajuan dilatasi');
    }

    const reportText = [
      'BACAAN KARDIOTOKOGRAFI (CTG) & PARTOGRAF WHO',
      `1. Baseline DJJ: ${base} dpm (${base < 110 ? 'Bradikardia janin' : (base > 160 ? 'Takikardia janin' : 'Normal 110–160 dpm')}).`,
      `2. Variabilitas: ${c.variability} (Normal: moderat 6–25 dpm).`,
      `3. Akselerasi: ${c.accel === 'ada' ? 'Ada (reaktif)' : 'Tidak tampak'}.`,
      `4. Deselerasi: ${c.decel === 'tidak' ? 'Tidak ada' : c.decel}.`,
      `5. Kontraksi Uterus (His): ${his}x dalam 10 menit${his > 5 ? ' (TAKISISTOLE!)' : ''}.`,
      `6. Kurva Partograf WHO: ${c.partograph === 'normal' ? 'Di sebelah kiri Garis Waspada (kemajuan normal)' : (c.partograph === 'waspada' ? 'Melewati Garis Waspada' : 'MELEWATI GARIS BERTINDAK!')}.`,
      ...(c.note ? [`Catatan: ${c.note}`] : ''),
      '',
      `KESAN: ${impressions.join('; ')}.`
    ].join('\n');
    return { cat, impressions, alerts, reportText };
  }

  function renderBnoTab() {
    const b = ui.bno;
    const res = analyzeBno(b);
    return `<div class="coass-dx-grid">
      <div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Distribusi Gas Usus &amp; Pola Ileus (BNO 3 Posisi)</div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Dilatasi Lumen Usus</label><select class="coass-select" data-dx-bno="dilatation">
              <option value="normal" ${b.dilatation === 'normal' ? 'selected' : ''}>Normal (tidak dilatasi)</option>
              <option value="small_bowel" ${b.dilatation === 'small_bowel' ? 'selected' : ''}>Usus Halus Sentral (&gt;3 cm · Valvula koniventes)</option>
              <option value="colon" ${b.dilatation === 'colon' ? 'selected' : ''}>Kolon Perifer (&gt;6 cm · Haustra)</option>
              <option value="diffuse" ${b.dilatation === 'diffuse' ? 'selected' : ''}>Difus Usus Halus + Kolon (Paralitik)</option>
            </select></div>
            <div class="coass-field"><label>Udara di Rektum / Pelvis</label><select class="coass-select" data-dx-bno="rectalGas">
              <option value="ada" ${b.rectalGas === 'ada' ? 'selected' : ''}>Ada / Normal</option>
              <option value="minimal" ${b.rectalGas === 'minimal' ? 'selected' : ''}>Minimal (Parsial)</option>
              <option value="kosong" ${b.rectalGas === 'kosong' ? 'selected' : ''}>Kosong / Gasless Rectum (Total)</option>
            </select></div>
          </div>
          <div class="coass-chip-bar" style="margin-top:8px">
            <label class="coass-chip"><input type="checkbox" data-dx-bno-chk="stepLadder" ${b.stepLadder ? 'checked' : ''}> Step-Ladder Air-Fluid Level</label>
            <label class="coass-chip"><input type="checkbox" data-dx-bno-chk="herringbone" ${b.herringbone ? 'checked' : ''}> Herringbone Appearance</label>
            <label class="coass-chip"><input type="checkbox" data-dx-bno-chk="longAirFluid" ${b.longAirFluid ? 'checked' : ''}> Air-Fluid Level Panjang Datar</label>
            <label class="coass-chip"><input type="checkbox" data-dx-bno-chk="freeAir" ${b.freeAir ? 'checked' : ''}> Free Air Subdiafragma / LLD</label>
            <label class="coass-chip"><input type="checkbox" data-dx-bno-chk="riglerSign" ${b.riglerSign ? 'checked' : ''}> Rigler Sign (Double Wall)</label>
          </div>
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Batu Radioopak, Psoas &amp; Lemak Preperitoneal</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Bayangan Radioopak</label><select class="coass-select" data-dx-bno="stone">
              <option value="tidak" ${b.stone === 'tidak' ? 'selected' : ''}>Tidak ada</option>
              <option value="ginjal_ureter" ${b.stone === 'ginjal_ureter' ? 'selected' : ''}>Proyeksi Ginjal / Ureter</option>
              <option value="vesika" ${b.stone === 'vesika' ? 'selected' : ''}>Proyeksi Vesika Urinaria</option>
              <option value="empedu" ${b.stone === 'empedu' ? 'selected' : ''}>Kuadran Kanan Atas (Empedu)</option>
            </select></div>
            <div class="coass-field"><label>Psoas Line</label><select class="coass-select" data-dx-bno="psoasLine">
              <option value="jelas" ${b.psoasLine === 'jelas' ? 'selected' : ''}>Jelas simetris</option>
              <option value="kabur" ${b.psoasLine === 'kabur' ? 'selected' : ''}>Kabur / menghilang</option>
            </select></div>
            <div class="coass-field"><label>Preperitoneal Fat</label><select class="coass-select" data-dx-bno="preperitonealFat">
              <option value="jelas" ${b.preperitonealFat === 'jelas' ? 'selected' : ''}>Jelas</option>
              <option value="kabur" ${b.preperitonealFat === 'kabur' ? 'selected' : ''}>Kabur (curiga peritonitis)</option>
            </select></div>
          </div>
          <div class="coass-field" style="margin-top:6px"><label>Catatan Tambahan</label><input class="coass-input" data-dx-bno="note" value="${esc(b.note)}" placeholder="Mis. coiled spring, coffee bean sign volvulus..."></div>
        </div>
      </div>
      <aside class="coass-dx-out">
        ${res.alerts.map(a => `<div class="coass-alert-red" style="margin-bottom:8px">${esc(a)}</div>`).join('')}
        <div class="coass-dx-report-box">
          <div class="coass-dx-report-head"><b>Bacaan Resmi BNO 3 Posisi</b><button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin</button></div>
          <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
        </div>
      </aside>
    </div>`;
  }

  function renderFractureTab() {
    const fx = ui.fx;
    const res = analyzeFracture(fx);
    return `<div class="coass-dx-grid">
      <div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Deskripsi Anatomis &amp; Pola Fraktur</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Tulang</label><select class="coass-select" data-dx-fx="bone">
              ${['Femur', 'Tibia', 'Fibula', 'Humerus', 'Radius', 'Ulna', 'Klavikula', 'Radius Distal (Colles/Smith)', 'Metakarpal / Falang'].map(x => `<option value="${x}" ${fx.bone === x ? 'selected' : ''}>${x}</option>`).join('')}
            </select></div>
            <div class="coass-field"><label>Sisi</label><select class="coass-select" data-dx-fx="side">
              <option value="Dextra" ${fx.side === 'Dextra' ? 'selected' : ''}>Dextra (Kanan)</option>
              <option value="Sinistra" ${fx.side === 'Sinistra' ? 'selected' : ''}>Sinistra (Kiri)</option>
              <option value="Bilateral" ${fx.side === 'Bilateral' ? 'selected' : ''}>Bilateral</option>
            </select></div>
            <div class="coass-field"><label>Lokasi Regio</label><select class="coass-select" data-dx-fx="loc">
              ${['1/3 proksimal', '1/3 tengah (diafisis)', '1/3 distal', 'intra-artikular / metafisis'].map(x => `<option value="${x}" ${fx.loc === x ? 'selected' : ''}>${x}</option>`).join('')}
            </select></div>
            <div class="coass-field"><label>Garis Fraktur</label><select class="coass-select" data-dx-fx="pattern">
              ${['transversal', 'oblik', 'spiral', 'kominutif', 'segmental', 'greenstick / torus (anak)', 'avulsi'].map(x => `<option value="${x}" ${fx.pattern === x ? 'selected' : ''}>${x}</option>`).join('')}
            </select></div>
            <div class="coass-field"><label>Kedudukan / Pergeseran</label><select class="coass-select" data-dx-fx="displacement">
              ${['non-displaced (alignment baik)', 'displaced dengan angulasi', 'displaced dengan overriding / shortening', 'displaced dengan rotasi', 'dislokasi sendi penyerta'].map(x => `<option value="${x}" ${fx.displacement === x ? 'selected' : ''}>${x}</option>`).join('')}
            </select></div>
            <div class="coass-field"><label>Tertutup vs Gustilo-Anderson</label><select class="coass-select" data-dx-fx="openGrade">
              <option value="tertutup" ${fx.openGrade === 'tertutup' ? 'selected' : ''}>Fraktur Tertutup</option>
              <option value="G1" ${fx.openGrade === 'G1' ? 'selected' : ''}>Terbuka Gustilo I (&lt;1 cm)</option>
              <option value="G2" ${fx.openGrade === 'G2' ? 'selected' : ''}>Terbuka Gustilo II (1–10 cm)</option>
              <option value="G3A" ${fx.openGrade === 'G3A' ? 'selected' : ''}>Terbuka Gustilo IIIA (&gt;10 cm)</option>
              <option value="G3B" ${fx.openGrade === 'G3B' ? 'selected' : ''}>Terbuka Gustilo IIIB (Flap)</option>
              <option value="G3C" ${fx.openGrade === 'G3C' ? 'selected' : ''}>Terbuka Gustilo IIIC (Arteri Mayor!)</option>
            </select></div>
          </div>
          <div class="coass-grid-2" style="margin-top:8px">
            <div class="coass-field"><label>Status Neurovaskular Distal (NVD)</label><select class="coass-select" data-dx-fx="nvd">
              <option value="intak" ${fx.nvd === 'intak' ? 'selected' : ''}>Intak (Nadi distal +, CRT &lt;2 dtk, gerak &amp; sensasi baik)</option>
              <option value="terganggu" ${fx.nvd === 'terganggu' ? 'selected' : ''}>TERGANGGU (Pulsasi lemah/hilang, pucat, baal)</option>
            </select></div>
            <div class="coass-field" style="display:flex;align-items:flex-end">
              <label class="coass-chip" style="width:100%"><input type="checkbox" data-dx-fx-chk="compartment" ${fx.compartment ? 'checked' : ''}> Curiga Sindrom Kompartemen (Pain on passive stretch)</label>
            </div>
          </div>
        </div>
      </div>
      <aside class="coass-dx-out">
        ${res.alerts.map(a => `<div class="coass-alert-red" style="margin-bottom:8px">${esc(a)}</div>`).join('')}
        <div class="coass-dx-report-box">
          <div class="coass-dx-report-head"><b>Bacaan Resmi Fraktur Ortopedi</b><button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin</button></div>
          <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
        </div>
      </aside>
    </div>`;
  }

  function renderCtgTab() {
    const c = ui.ctg;
    const res = analyzeCtg(c);
    return `<div class="coass-dx-grid">
      <div class="coass-dx-form">
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Parameter CTG (ACOG/POGI) &amp; Partograf WHO</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Baseline DJJ (dpm · N: 110–160)</label><input type="number" min="60" max="220" class="coass-input" data-dx-ctg="baseline" value="${esc(c.baseline)}"></div>
            <div class="coass-field"><label>Variabilitas</label><select class="coass-select" data-dx-ctg="variability">
              <option value="normal" ${c.variability === 'normal' ? 'selected' : ''}>Moderat / Normal (6–25 dpm)</option>
              <option value="minimal" ${c.variability === 'minimal' ? 'selected' : ''}>Minimal (≤5 dpm)</option>
              <option value="absent" ${c.variability === 'absent' ? 'selected' : ''}>Absent (Datar / 0 dpm)</option>
              <option value="marked" ${c.variability === 'marked' ? 'selected' : ''}>Marked (&gt;25 dpm)</option>
            </select></div>
            <div class="coass-field"><label>Akselerasi</label><select class="coass-select" data-dx-ctg="accel">
              <option value="ada" ${c.accel === 'ada' ? 'selected' : ''}>Ada (≥15 dpm selama ≥15 dtk)</option>
              <option value="tidak" ${c.accel === 'tidak' ? 'selected' : ''}>Tidak tampak</option>
            </select></div>
            <div class="coass-field"><label>Deselerasi</label><select class="coass-select" data-dx-ctg="decel">
              <option value="tidak" ${c.decel === 'tidak' ? 'selected' : ''}>Tidak ada</option>
              <option value="dini" ${c.decel === 'dini' ? 'selected' : ''}>Deselerasi Dini (kompresi kepala — jinak)</option>
              <option value="variabel" ${c.decel === 'variabel' ? 'selected' : ''}>Deselerasi Variabel (kompresi tali pusat)</option>
              <option value="lambat" ${c.decel === 'lambat' ? 'selected' : ''}>Deselerasi Lambat (insufisiensi uteroplasenta!)</option>
              <option value="prolonged" ${c.decel === 'prolonged' ? 'selected' : ''}>Deselerasi Memanjang (&gt;2 menit — GAWAT!)</option>
            </select></div>
            <div class="coass-field"><label>His (Kontraksi / 10 menit)</label><input type="number" min="0" max="10" class="coass-input" data-dx-ctg="his" value="${esc(c.his)}"></div>
            <div class="coass-field"><label>Garis Partograf WHO</label><select class="coass-select" data-dx-ctg="partograph">
              <option value="normal" ${c.partograph === 'normal' ? 'selected' : ''}>Kiri Garis Waspada (Normal)</option>
              <option value="waspada" ${c.partograph === 'waspada' ? 'selected' : ''}>Melewati Garis Waspada</option>
              <option value="bertindak" ${c.partograph === 'bertindak' ? 'selected' : ''}>MELEWATI GARIS BERTINDAK</option>
            </select></div>
          </div>
          <div class="coass-field" style="margin-top:6px"><label>Catatan VK (Ketuban / Pembukaan / Oksitosin)</label><input class="coass-input" data-dx-ctg="note" value="${esc(c.note)}" placeholder="Mis. Pembukaan 6 cm, ketuban jernih, Hodge II..."></div>
        </div>
      </div>
      <aside class="coass-dx-out">
        ${res.alerts.map(a => `<div class="coass-alert-red" style="margin-bottom:8px">${esc(a)}</div>`).join('')}
        <div class="coass-dx-report-box">
          <div class="coass-dx-report-head"><b>Bacaan Resmi CTG &amp; Partograf</b><button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin</button></div>
          <pre class="coass-dx-pre">${esc(res.reportText)}</pre>
        </div>
      </aside>
    </div>`;
  }

  function getActiveReport() {
    if (ui.tab === 'ecg') return analyzeEcg(ui.ecg);
    if (ui.tab === 'cxr') return analyzeCxr(ui.cxr);
    if (ui.tab === 'ct') return analyzeHeadCt(ui.ct);
    if (ui.tab === 'bno') return analyzeBno(ui.bno);
    if (ui.tab === 'fx') return analyzeFracture(ui.fx);
    if (ui.tab === 'ctg') return analyzeCtg(ui.ctg);
    if (ui.fluidSub === 'light') return analyzeLight(ui.light);
    if (ui.fluidSub === 'saag') return analyzeSaag(ui.saag);
    if (ui.fluidSub === 'csf') return analyzeCsf(ui.csf);
    return analyzeUrinalysis(ui.ua);
  }

  function renderView() {
    const activeRep = getActiveReport();
    const shortKesan = (activeRep?.impressions && activeRep.impressions[0])
      || activeRep?.kind
      || activeRep?.pattern
      || (activeRep?.saag != null ? `SAAG ${activeRep.saag}` : 'Siap salin bacaan');
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-dx-ecg', 26, 'coass-ico coass-ico-lg')} Alat Bantu Baca Penunjang Sistematis (7 Modalitas)</h3>
          <small>Checklist klinis saat jaga IGD, bangsal, &amp; VK (bukan kuis) — langsung menghasilkan kalimat bacaan resmi siap lapor DPJP.</small>
        </div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="dx-reset">Reset Form</button>
      </div>

      <div class="coass-subnav" role="tablist" aria-label="Pilih Modalitas Penunjang" style="margin-bottom:10px">
        <button type="button" class="coass-pill-btn ${ui.tab === 'ecg' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="ecg">EKG 8-Langkah</button>
        <button type="button" class="coass-pill-btn ${ui.tab === 'cxr' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="cxr">Foto Toraks (CTR)</button>
        <button type="button" class="coass-pill-btn ${ui.tab === 'ct' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="ct">CT Kepala (NCCT)</button>
        <button type="button" class="coass-pill-btn ${ui.tab === 'bno' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="bno">BNO 3 Posisi</button>
        <button type="button" class="coass-pill-btn ${ui.tab === 'fx' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="fx">Fraktur Ortopedi</button>
        <button type="button" class="coass-pill-btn ${ui.tab === 'ctg' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="ctg">CTG &amp; Partograf</button>
        <button type="button" class="coass-pill-btn ${ui.tab === 'fluid' ? 'active' : ''}" data-coass-act="dx-tab" data-tab="fluid">Cairan Tubuh</button>
      </div>

      ${ui.tab === 'ecg' ? renderEcgTab() : ''}
      ${ui.tab === 'cxr' ? renderCxrTab() : ''}
      ${ui.tab === 'ct' ? renderCtTab() : ''}
      ${ui.tab === 'bno' ? renderBnoTab() : ''}
      ${ui.tab === 'fx' ? renderFractureTab() : ''}
      ${ui.tab === 'ctg' ? renderCtgTab() : ''}
      ${ui.tab === 'fluid' ? renderFluidTab() : ''}

      <div class="coass-sticky-bar" role="region" aria-label="Aksi cepat baca penunjang">
        <div class="coass-sticky-meta">
          <b>Kesan Aktif</b>
          <small>${esc(shortKesan)}</small>
        </div>
        <div class="coass-sticky-btns">
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="dx-copy-report">Salin Bacaan</button>
          ${ui.tab === 'ecg' ? '<button type="button" class="coass-btn coass-btn-wa coass-btn-sm" data-coass-act="dx-copy-dpjp">Lapor DPJP</button>' : ''}
        </div>
      </div>
    </div>`;
  }

  /* ── EVENT DELEGATION ───────────────────────────────────────────────── */

  function handleAction(act, btn, rerender) {
    if (act === 'dx-tab') {
      ui.tab = btn.dataset.tab || 'ecg';
      rerender();
      return true;
    }
    if (act === 'dx-fluid-sub') {
      ui.fluidSub = btn.dataset.sub || 'light';
      rerender();
      return true;
    }
    if (act === 'dx-reset') {
      const keepTab = ui.tab;
      const keepFluid = ui.fluidSub;
      ui = createInitialState();
      ui.tab = keepTab;
      ui.fluidSub = keepFluid;
      window.showToast?.('Checklist baca penunjang direset.');
      rerender();
      return true;
    }
    if (act === 'dx-ecg-brush') {
      ui.ecg.brush = btn.dataset.brush || 'ste';
      rerender();
      return true;
    }
    if (act === 'dx-ecg-clear-leads') {
      ui.ecg.leads = {};
      rerender();
      return true;
    }
    if (act === 'dx-ecg-lead') {
      const id = btn.dataset.lead;
      if (id) {
        if (ui.ecg.brush === 'clear' || ui.ecg.leads[id] === ui.ecg.brush) delete ui.ecg.leads[id];
        else ui.ecg.leads[id] = ui.ecg.brush;
        rerender();
      }
      return true;
    }
    if (act === 'dx-ecg-preset') {
      const p = btn.dataset.preset;
      const fresh = createInitialState().ecg;
      if (p === 'stemi_inf') {
        fresh.hr = 54;
        fresh.leads = { II: 'ste', III: 'ste', aVF: 'ste', I: 'std', aVL: 'std' };
      } else if (p === 'stemi_ant') {
        fresh.hr = 104;
        fresh.leads = { V1: 'ste', V2: 'ste', V3: 'ste', V4: 'ste', II: 'std', III: 'std', aVF: 'std' };
      } else if (p === 'afib_rvr') {
        fresh.rhythm = 'afib';
        fresh.regularity = 'ireguler tidak teratur';
        fresh.hr = 138;
        fresh.pWave = 'absent';
      }
      ui.ecg = fresh;
      rerender();
      return true;
    }
    if (act === 'dx-copy-report') {
      const rep = getActiveReport();
      navigator.clipboard?.writeText(rep.reportText || '').catch(() => {});
      window.showToast?.('Kalimat bacaan resmi disalin ke clipboard!');
      return true;
    }
    if (act === 'dx-copy-dpjp') {
      const rep = analyzeEcg(ui.ecg);
      navigator.clipboard?.writeText(rep.dpjpScript || '').catch(() => {});
      window.showToast?.('Naskah lapor DPJP disalin ke clipboard!');
      return true;
    }
    return false;
  }

  function rerenderKeepFocus(el, rerender) {
    const attrs = ['data-dx-ecg', 'data-dx-cxr', 'data-dx-ct', 'data-dx-bno', 'data-dx-fx', 'data-dx-ctg', 'data-dx-fluid'];
    const attrName = attrs.find(a => el.hasAttribute(a));
    const attrVal = attrName ? el.getAttribute(attrName) : '';
    const pos = typeof el.selectionStart === 'number' ? el.selectionStart : null;
    rerender();
    if (attrName && attrVal) {
      const nextEl = document.querySelector(`[${attrName}="${attrVal.replace(/"/g, '\\"')}"]`);
      if (nextEl && /^(INPUT|TEXTAREA)$/i.test(nextEl.tagName)) {
        nextEl.focus();
        try { if (pos !== null && nextEl.type !== 'number') nextEl.setSelectionRange(pos, pos); } catch {}
      }
    }
  }

  function handleInput(el, rerender) {
    if (!el || !el.dataset) return false;
    if (el.dataset.dxEcg) {
      const k = el.dataset.dxEcg;
      ui.ecg[k] = el.value;
      if (k === 'rrBoxes') {
        const bx = Number(el.value);
        if (bx >= 1 && bx <= 15) ui.ecg.hr = Math.round(300 / bx);
      }
      if (k === 'rhythm' && el.value === 'afib') {
        ui.ecg.regularity = 'ireguler tidak teratur';
        ui.ecg.pWave = 'absent';
      }
      rerenderKeepFocus(el, rerender);
      return true;
    }
    if (el.dataset.dxEcgChk) {
      ui.ecg[el.dataset.dxEcgChk] = Boolean(el.checked);
      rerender();
      return true;
    }
    if (el.dataset.dxCxr) {
      ui.cxr[el.dataset.dxCxr] = el.value;
      rerenderKeepFocus(el, rerender);
      return true;
    }
    if (el.dataset.dxCxrChk) {
      ui.cxr[el.dataset.dxCxrChk] = Boolean(el.checked);
      rerender();
      return true;
    }
    if (el.dataset.dxCxrDev) {
      const dev = el.dataset.dxCxrDev;
      const list = new Set(ui.cxr.devices || []);
      if (el.checked) list.add(dev); else list.delete(dev);
      ui.cxr.devices = [...list];
      rerender();
      return true;
    }
    if (el.dataset.dxCt) {
      ui.ct[el.dataset.dxCt] = el.value;
      rerenderKeepFocus(el, rerender);
      return true;
    }
    if (el.dataset.dxCtChk) {
      ui.ct[el.dataset.dxCtChk] = Boolean(el.checked);
      rerender();
      return true;
    }
    if (el.dataset.dxBno) {
      ui.bno[el.dataset.dxBno] = el.value;
      rerenderKeepFocus(el, rerender);
      return true;
    }
    if (el.dataset.dxBnoChk) {
      ui.bno[el.dataset.dxBnoChk] = Boolean(el.checked);
      rerender();
      return true;
    }
    if (el.dataset.dxFx) {
      ui.fx[el.dataset.dxFx] = el.value;
      rerenderKeepFocus(el, rerender);
      return true;
    }
    if (el.dataset.dxFxChk) {
      ui.fx[el.dataset.dxFxChk] = Boolean(el.checked);
      rerender();
      return true;
    }
    if (el.dataset.dxCtg) {
      ui.ctg[el.dataset.dxCtg] = el.value;
      rerenderKeepFocus(el, rerender);
      return true;
    }
    if (el.dataset.dxFluid) {
      const [grp, key] = String(el.dataset.dxFluid).split(':');
      if (grp && key && ui[grp]) {
        ui[grp][key] = el.value;
        rerenderKeepFocus(el, rerender);
        return true;
      }
    }
    if (el.dataset.dxUaChk) {
      ui.ua[el.dataset.dxUaChk] = Boolean(el.checked);
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_DIAGNOSTICS = {
    analyzeEcg,
    analyzeCxr,
    analyzeHeadCt,
    analyzeBno,
    analyzeFracture,
    analyzeCtg,
    analyzeLight,
    analyzeSaag,
    analyzeCsf,
    analyzeUrinalysis,
    renderView,
    handleAction,
    handleInput
  };
})();
