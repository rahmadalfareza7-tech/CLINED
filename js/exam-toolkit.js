/* ============================================================================
   CLINED · Exam Toolkit (UWorld / AMBOSS Style) + Decluttered Home Controller
   1. Option Strikethrough (right-click, micro ✕ pill, or 1-tap Strike Mode)
   2. Vignette Highlighter (drag-select OR 1-tap word highlight, 3 colors)
   3. Interactive Searchable Normal Values Lab (58 clinical SKDI/PAPDI params)
   4. Decluttered Home Menu Expand/Collapse Toggle
   ============================================================================ */
(function initClinedExamToolkit() {
  'use strict';

  const LAB_POPULATIONS = [
    { id: 'all', label: 'Semua' },
    { id: 'dewasa', label: 'Dewasa' },
    { id: 'anak', label: 'Anak' },
    { id: 'bumil', label: 'Ibu Hamil' },
  ];

  const LAB_CONVERTERS = [
    { id: 'glu', name: 'Glukosa (GDS/GDP)', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 1 / 18.0182, decSi: 2, decConv: 0 },
    { id: 'cr', name: 'Kreatinin Serum', convUnit: 'mg/dL', siUnit: 'µmol/L', factor: 88.4, decSi: 1, decConv: 2 },
    { id: 'chol', name: 'Kolesterol (Total/LDL/HDL)', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 1 / 38.67, decSi: 2, decConv: 0 },
    { id: 'tg', name: 'Trigliserida (TG)', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 1 / 88.57, decSi: 2, decConv: 0 },
    { id: 'urea', name: 'Ureum', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 1 / 6.006, decSi: 2, decConv: 1 },
    { id: 'bun', name: 'BUN (Urea Nitrogen)', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 1 / 2.801, decSi: 2, decConv: 1 },
    { id: 'bili', name: 'Bilirubin (Total/Direk)', convUnit: 'mg/dL', siUnit: 'µmol/L', factor: 17.1, decSi: 1, decConv: 2 },
    { id: 'ca', name: 'Kalsium Total (Ca²⁺)', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 0.2495, decSi: 2, decConv: 2 },
    { id: 'mg', name: 'Magnesium (Mg²⁺)', convUnit: 'mg/dL', siUnit: 'mmol/L', factor: 0.4114, decSi: 2, decConv: 2 },
    { id: 'ua', name: 'Asam Urat', convUnit: 'mg/dL', siUnit: 'µmol/L', factor: 59.48, decSi: 0, decConv: 2 },
    { id: 'alb', name: 'Albumin Serum', convUnit: 'g/dL', siUnit: 'g/L', factor: 10, decSi: 1, decConv: 2 },
    { id: 'hb', name: 'Hemoglobin (Hb)', convUnit: 'g/dL', siUnit: 'g/L', factor: 10, decSi: 0, decConv: 1 },
  ];

  function convertLabUnit(convId, rawVal, dir = 'toSi') {
    const item = LAB_CONVERTERS.find(x => x.id === convId);
    const n = Number(rawVal);
    if (!item || !Number.isFinite(n)) return null;
    if (dir === 'toConv') {
      const out = n / item.factor;
      return { value: +out.toFixed(item.decConv), unit: item.convUnit, fromUnit: item.siUnit, item };
    }
    const out = n * item.factor;
    return { value: +out.toFixed(item.decSi), unit: item.siUnit, fromUnit: item.convUnit, item };
  }

  const LAB_CATEGORIES = [
    { id: 'all', label: 'Semua' },
    { id: 'hemato', label: 'Hematologi' },
    { id: 'elektrolit', label: 'Elektrolit & Ginjal' },
    { id: 'agd', label: 'AGD & Respirasi' },
    { id: 'hati', label: 'Hati & Pankreas' },
    { id: 'metabolik', label: 'Metabolik & Endokrin' },
    { id: 'jantung', label: 'Jantung, Infeksi & Cairan' },
  ];

  const LAB_DATA = [
    // Hematologi & Koagulasi
    { cat: 'hemato', name: 'Hemoglobin (Hb)', alias: 'anemia darah rutin', conv: 'P: 13,5–17,5 g/dL · W: 12,0–15,5 g/dL', si: 'P: 135–175 · W: 120–155 g/L', note: 'Kritis <7 g/dL (indikasi transfusi PRC bila simtomatik)' },
    { cat: 'hemato', name: 'Hematokrit (Ht)', alias: 'hct pcv dbd hemokonsentrasi', conv: 'P: 40–50% · W: 36–44%', si: '0,40–0,50 / 0,36–0,44', note: 'Naik ≥20% pada kebocoran plasma DBD' },
    { cat: 'hemato', name: 'Leukosit (WBC)', alias: 'sel darah putih infeksi sepsis', conv: '4.000–10.000 /µL', si: '4,0–10,0 × 10⁹/L', note: 'SIRS bila >12.000 atau <4.000 /µL' },
    { cat: 'hemato', name: 'Trombosit (PLT)', alias: 'platelet dbd itp perdarahan', conv: '150.000–400.000 /µL', si: '150–400 × 10⁹/L', note: 'Risiko perdarahan spontan <20.000 /µL' },
    { cat: 'hemato', name: 'MCV', alias: 'mikrositik makrositik normositik', conv: '80–100 fL', si: '80–100 fL', note: '<80: ADB/Thalassemia · >100: def. B12/Folat' },
    { cat: 'hemato', name: 'MCH / MCHC', alias: 'hipokromik anemia', conv: 'MCH 27–33 pg · MCHC 32–36 g/dL', si: '320–360 g/L', note: 'Menurun pada anemia hipokromik mikrositik' },
    { cat: 'hemato', name: 'Retikulosit', alias: 'hemolitik sumsum tulang', conv: '0,5–2,0%', si: '0,005–0,020', note: 'Meningkat pada hemolisis / perdarahan akut' },
    { cat: 'hemato', name: 'LED (ESR)', alias: 'laju endap darah inflamasi', conv: 'P: 0–15 · W: 0–20 mm/jam', si: '0–15 / 0–20 mm/jam', note: 'Penanda inflamasi kronis non-spesifik' },
    { cat: 'hemato', name: 'PT / INR', alias: 'prothrombin warfarin koagulasi', conv: 'PT 11–13,5 dtk · INR 0,8–1,2', si: 'Target Warfarin INR 2,0–3,0', note: 'Jalur ekstrinsik (Faktor VII); memanjang di penyakit hati' },
    { cat: 'hemato', name: 'aPTT', alias: 'heparin hemofilia koagulasi', conv: '25–35 detik', si: '25–35 s', note: 'Jalur intrinsik (VIII, IX, XI, XII); monitor UFH' },
    { cat: 'hemato', name: 'D-Dimer', alias: 'dvt emboli paru dic', conv: '<500 ng/mL (FEU)', si: '<0,5 mg/L', note: 'Sensitivitas tinggi (rule-out DVT/PE pada risiko rendah)' },
    { cat: 'hemato', name: 'Ferritin Serum', alias: 'besi adb anemia defisiensi', conv: 'P: 30–300 · W: 15–150 ng/mL', si: 'µg/L', note: '<30 ng/mL paling spesifik untuk ADB (reaktan fase akut)' },
    { cat: 'hemato', name: 'Besi Serum & TIBC', alias: 'iron transferin adb', conv: 'Fe 60–170 µg/dL · TIBC 250–400 µg/dL', si: 'Fe 11–30 µmol/L', note: 'ADB: Fe↓, TIBC↑, Ferritin↓ · Penyakit kronis: Fe↓, TIBC↓' },

    // Elektrolit & Ginjal
    { cat: 'elektrolit', name: 'Natrium (Na⁺)', alias: 'sodium hiponatremia hipernatremia', conv: '135–145 mEq/L', si: '135–145 mmol/L', note: 'Koreksi maks 8–10 mEq/L per 24 jam (cegah ODS)' },
    { cat: 'elektrolit', name: 'Kalium (K⁺)', alias: 'potassium hipokalemia hiperkalemia ekg', conv: '3,5–5,0 mEq/L', si: '3,5–5,0 mmol/L', note: 'Kritis <2,5 atau >6,5 (peaked T → Ca Glukonas IV)' },
    { cat: 'elektrolit', name: 'Klorida (Cl⁻)', alias: 'chloride anion gap', conv: '98–106 mEq/L', si: '98–106 mmol/L', note: 'Dipakai untuk menghitung Anion Gap & asidosis hiperkloremik' },
    { cat: 'elektrolit', name: 'Kalsium Total (Ca²⁺)', alias: 'calcium hipokalsemia hiperkalsemia', conv: '8,5–10,2 mg/dL', si: '2,12–2,55 mmol/L', note: 'Koreksi albumin: Ca + 0,8 × (4 − Albumin)' },
    { cat: 'elektrolit', name: 'Kalsium Ion (Ca²⁺ bebas)', alias: 'ionized calcium tetani', conv: '4,5–5,3 mg/dL', si: '1,12–1,32 mmol/L', note: 'Lebih akurat pada hipoalbuminemia / ICU' },
    { cat: 'elektrolit', name: 'Magnesium (Mg²⁺)', alias: 'hipomagnesemia torsades', conv: '1,7–2,2 mg/dL', si: '0,70–0,95 mmol/L', note: 'Hipokalemia refrakter → wajib koreksi Mg²⁺ dulu' },
    { cat: 'elektrolit', name: 'Fosfat (PO₄³⁻)', alias: 'phosphate refeeding ckd', conv: '2,5–4,5 mg/dL', si: '0,81–1,45 mmol/L', note: 'Hiperfosfatemia khas CKD; hipofosfatemia di KAD/refeeding' },
    { cat: 'elektrolit', name: 'Ureum / BUN', alias: 'urea nitrogen ginjal aki uremia', conv: 'Ureum 15–40 · BUN 7–20 mg/dL', si: 'BUN 2,5–7,1 mmol/L', note: 'Rasio BUN:Cr >20:1 sugestif AKI prerenal / perdarahan GI atas' },
    { cat: 'elektrolit', name: 'Kreatinin Serum (Cr)', alias: 'creatinine ginjal aki ckd kdigo', conv: 'P: 0,7–1,3 · W: 0,6–1,1 mg/dL', si: '62–115 / 53–97 µmol/L', note: 'KDIGO AKI: naik ≥0,3 mg/dL dalam 48 jam atau ≥1,5× baseline' },
    { cat: 'elektrolit', name: 'eGFR (CKD-EPI)', alias: 'lfg glomerulus ckd stadium', conv: '≥90 mL/mnt/1,73 m²', si: '≥90 mL/mnt/1,73 m²', note: 'CKD G5 (gagal ginjal terminal): <15 mL/mnt/1,73 m²' },
    { cat: 'elektrolit', name: 'Asam Urat (Uric Acid)', alias: 'gout hiperurisemia', conv: 'P: 3,5–7,2 · W: 2,6–6,0 mg/dL', si: '208–428 µmol/L', note: 'Target terapi gout: <6 mg/dL (<5 bila ada tofus)' },
    { cat: 'elektrolit', name: 'Osmolalitas Serum', alias: 'shh hhs siadh', conv: '275–295 mOsm/kg', si: '275–295 mmol/kg', note: 'SHH: osmolalitas efektif >320 mOsm/kg' },

    // AGD & Respirasi
    { cat: 'agd', name: 'pH Darah Arteri', alias: 'agd asidosis alkalosis gas darah', conv: '7,35–7,45', si: '7,35–7,45', note: '<7,35 asidemia · >7,45 alkalemia · <7,20 berat' },
    { cat: 'agd', name: 'PaCO₂', alias: 'karbon dioksida respiratorik ppok', conv: '35–45 mmHg', si: '4,7–6,0 kPa', note: 'Komponen respiratorik; Rumus Winter: 1,5(HCO₃) + 8 ± 2' },
    { cat: 'agd', name: 'PaO₂', alias: 'oksigen hipoksemia gagal napas', conv: '80–100 mmHg', si: '10,7–13,3 kPa', note: 'Gagal napas tipe 1: PaO₂ <60 mmHg (udara ruangan)' },
    { cat: 'agd', name: 'Bikarbonat (HCO₃⁻)', alias: 'metabolik kad asidosis', conv: '22–26 mEq/L', si: '22–26 mmol/L', note: 'Komponen metabolik; KAD berat bila <10 mEq/L' },
    { cat: 'agd', name: 'Base Excess (BE)', alias: 'kelebihan basa agd', conv: '−2 s.d. +2 mEq/L', si: '−2 s.d. +2 mmol/L', note: 'Negatif (<−2) = defisit basa / asidosis metabolik' },
    { cat: 'agd', name: 'Saturasi O₂ (SpO₂ / SaO₂)', alias: 'oksigenasi hipoksia', conv: '95–100%', si: '0,95–1,00', note: 'Target PPOK eksaserbasi: 88–92%' },
    { cat: 'agd', name: 'Anion Gap (AG)', alias: 'mudpiles kad asidosis laktat', conv: '8–12 mEq/L', si: '8–12 mmol/L', note: 'Na − (Cl + HCO₃). >12 = HAGMA (KAD, laktat, uremia, toksin)' },
    { cat: 'agd', name: 'Laktat Serum', alias: 'sepsis syok hipoperfusi', conv: '0,5–2,0 mmol/L', si: '0,5–2,0 mmol/L', note: 'Syok septik: laktat >2 mmol/L meski resusitasi cairan' },

    // Hati & Pankreas
    { cat: 'hati', name: 'SGOT (AST)', alias: 'liver hepar hepatitis alkohol', conv: '10–40 U/L', si: '0,17–0,67 µkat/L', note: 'AST:ALT >2:1 sugestif penyakit hati alkoholik' },
    { cat: 'hati', name: 'SGPT (ALT)', alias: 'liver hepar hepatitis virus', conv: '7–56 U/L', si: '0,12–0,93 µkat/L', note: 'Lebih spesifik hepar; naik >10× pada hepatitis virus akut' },
    { cat: 'hati', name: 'Bilirubin Total', alias: 'ikterus jaundice kolestasis', conv: '0,2–1,2 mg/dL', si: '3,4–20,5 µmol/L', note: 'Ikterus sklera mulai terlihat saat >2,5 mg/dL' },
    { cat: 'hati', name: 'Bilirubin Direk (Terkonjugasi)', alias: 'kolestasis obstruksi bilier', conv: '<0,3 mg/dL', si: '<5,1 µmol/L', note: 'Dominan direk (>50%) = kolestasis / obstruksi bilier' },
    { cat: 'hati', name: 'ALP (Alkaline Phosphatase)', alias: 'kolestasis tulang bilier', conv: '44–147 U/L', si: '0,73–2,45 µkat/L', note: 'Naik bersama GGT = sumber hepatobilier' },
    { cat: 'hati', name: 'GGT', alias: 'kolestasis alkohol bilier', conv: 'P: 8–61 · W: 5–36 U/L', si: 'U/L', note: 'Mengonfirmasi sumber bilier dari kenaikan ALP' },
    { cat: 'hati', name: 'Albumin Serum', alias: 'sirosis nefrotik edema hipoalbumin', conv: '3,5–5,0 g/dL', si: '35–50 g/L', note: 'Menilai fungsi sintesis hati & derajat Child-Pugh' },
    { cat: 'hati', name: 'Amilase & Lipase', alias: 'pankreatitis akut nyeri epigastrium', conv: 'Amilase 30–110 · Lipase 10–140 U/L', si: 'U/L', note: 'Lipase ≥3× batas atas paling spesifik untuk pankreatitis akut' },

    // Metabolik & Endokrin
    { cat: 'metabolik', name: 'Gula Darah Puasa (GDP)', alias: 'glukosa diabetes dm perkeni', conv: '70–99 mg/dL', si: '3,9–5,5 mmol/L', note: 'DM bila ≥126 mg/dL · Hipoglikemia <70 mg/dL' },
    { cat: 'metabolik', name: 'Gula Darah Sewaktu (GDS)', alias: 'glukosa dm kad shh hipoglikemia', conv: '<140 mg/dL', si: '<7,8 mmol/L', note: 'DM bila ≥200 mg/dL + gejala klasik · SHH >600 mg/dL' },
    { cat: 'metabolik', name: 'HbA1c', alias: 'diabetes kontrol glikemik', conv: '<5,7%', si: '<39 mmol/mol', note: 'Prediabetes 5,7–6,4% · DM ≥6,5% · Target <7%' },
    { cat: 'metabolik', name: 'Kolesterol Total', alias: 'lipid dislipidemia statin', conv: '<200 mg/dL', si: '<5,2 mmol/L', note: 'Tinggi bila ≥240 mg/dL' },
    { cat: 'metabolik', name: 'LDL Kolesterol', alias: 'dislipidemia aterosklerosis pjk', conv: '<100 mg/dL (optimal)', si: '<2,6 mmol/L', note: 'Target risiko sangat tinggi (SKA/DM+CVD): <55 mg/dL' },
    { cat: 'metabolik', name: 'HDL Kolesterol', alias: 'kolesterol baik sindrom metabolik', conv: 'P: >40 · W: >50 mg/dL', si: '>1,0 / >1,3 mmol/L', note: 'Protektif kardiovaskular bila ≥60 mg/dL' },
    { cat: 'metabolik', name: 'Trigliserida (TG)', alias: 'dislipidemia pankreatitis', conv: '<150 mg/dL', si: '<1,7 mmol/L', note: 'Risiko pankreatitis akut bila >500–1000 mg/dL' },
    { cat: 'metabolik', name: 'TSH', alias: 'tiroid hipertiroid hipotiroid graves', conv: '0,4–4,0 mIU/L', si: '0,4–4,0 mIU/L', note: 'Skrining lini pertama kelainan tiroid' },
    { cat: 'metabolik', name: 'Free T4 (FT4)', alias: 'tiroksin tirotoksikosis miksedema', conv: '0,8–1,8 ng/dL', si: '10–23 pmol/L', note: 'TSH↓ + FT4↑ = hipertiroid primer · TSH↑ + FT4↓ = hipotiroid primer' },
    { cat: 'metabolik', name: 'Kortisol Pagi (08.00)', alias: 'adrenal addison cushing krisis', conv: '6–23 µg/dL', si: '165–635 nmol/L', note: '<3 µg/dL sugestif insufisiensi adrenal' },

    // Jantung, Infeksi & Cairan Tubuh
    { cat: 'jantung', name: 'Troponin I / T (hs-cTn)', alias: 'ska stemi nstemi infark miokard', conv: 'Trop I <0,04 ng/mL (<14 ng/L hs-cTnT)', si: 'Sesuai persentil-99 lab', note: 'Naik 3–4 jam pasca-infark; serial 0/1 jam untuk NSTEMI' },
    { cat: 'jantung', name: 'CK-MB', alias: 'infark reinfark jantung', conv: '<5 ng/mL (atau <25 U/L)', si: '<5 µg/L', note: 'Berguna mendeteksi re-infark dalam 48–72 jam' },
    { cat: 'jantung', name: 'BNP / NT-proBNP', alias: 'gagal jantung hf sesak', conv: 'BNP <100 · NT-proBNP <125 pg/mL', si: 'ng/L', note: 'Rule-out gagal jantung akut (NT-proBNP <300 pg/mL di IGD)' },
    { cat: 'jantung', name: 'CRP / Procalcitonin (PCT)', alias: 'infeksi bakteri sepsis inflamasi', conv: 'CRP <5 mg/L · PCT <0,1 ng/mL', si: 'PCT >0,5: curiga bakteri/sepsis', note: 'PCT memandu eskalasi/de-eskalasi antibiotik sepsis' },
    { cat: 'jantung', name: 'LCS Normal (Lumbal Pungsi)', alias: 'meningitis csf cairan serebrospinal', conv: 'Sel <5/µL · Prot 15–45 · Glukosa >2/3 GDS', si: 'Tekanan buka 8–20 cmH₂O', note: 'Bakterial: PMN↑↑, glukosa↓↓, protein↑↑ · TB: limfosit, pelikel' },
    { cat: 'jantung', name: 'SAAG (Cairan Asites)', alias: 'sirosis hipertensi portal sbp', conv: '≥1,1 g/dL = Hipertensi Portal', si: '<1,1 = Non-portal (TB/Ca/SN)', note: 'SBP (Peritonitis Bakterial Spontan): PMN asites ≥250 sel/µL' },
    { cat: 'jantung', name: 'Urinalisis Normal', alias: 'isk proteinuria hematuria bj', conv: 'BJ 1,005–1,030 · pH 4,5–8 · Prot (−) · Leuk <5/LPB', si: 'Eritrosit <3/LPB · Nitrit (−)', note: 'Nitrit (+) & leukosit esterase (+) sugestif ISK bakteri Gram (−)' },

    // Rujukan Khusus Anak / Pediatri (IDAI / Nelson)
    { cat: 'hemato', pop: 'anak', name: 'Hemoglobin (Hb) Anak & Neonatus', alias: 'hb anak bayi neonatus anemia idai', conv: 'Neonatus: 14–20 · 2–6 bln: 9,5–13,5 · 1–6 th: 11–14 · 6–12 th: 11,5–15,5 g/dL', si: '140–200 / 110–155 g/L', note: 'Anemia WHO anak: <11 g/dL (6–59 bln), <11,5 g/dL (5–11 th), <12 g/dL (12–14 th)' },
    { cat: 'hemato', pop: 'anak', name: 'Leukosit (WBC) Anak & Neonatus', alias: 'wbc leukosit anak bayi neonatus infeksi', conv: 'Neonatus: 9.000–30.000 · 1–2 th: 6.000–17.500 · 4–12 th: 5.000–14.500 /µL', si: '9–30 / 5–14,5 × 10⁹/L', note: 'Limfositosis fisiologis dominan pada usia 4 bulan – 4 tahun' },
    { cat: 'hati', pop: 'anak', name: 'Bilirubin Total Neonatus (Ikterus)', alias: 'bilirubin kuning bayi neonatus fototerapi kramer', conv: 'H1: <6 · H2: <8 · H3–5: <12 mg/dL (fisiologis; patologis bila muncul <24 jam!)', si: '<103 / <137 / <205 µmol/L', note: 'Plot selalu pada Kurva Bhutani / AAP sesuai usia jam & usia gestasi untuk indikasi fototerapi' },
    { cat: 'elektrolit', pop: 'anak', name: 'Kreatinin Serum Anak (Pediatri)', alias: 'creatinine cr anak ginjal schwartz', conv: 'Bayi: 0,2–0,4 · 1–5 th: 0,3–0,5 · 6–12 th: 0,5–0,8 · Remaja: 0,6–1,0 mg/dL', si: '18–35 / 44–71 µmol/L', note: 'Hitung eGFR anak dengan Rumus Bedside Schwartz: 0,413 × TB(cm) / Cr' },
    { cat: 'metabolik', pop: 'anak', name: 'Gula Darah Neonatus & Anak', alias: 'gds hipoglikemia bayi neonatus anak', conv: 'Neonatus: ≥45–50 mg/dL · Bayi/Anak: 60–100 mg/dL', si: '≥2,5 / 3,3–5,5 mmol/L', note: 'Hipoglikemia neonatus (<45 mg/dL simtomatik): bolus D10% 2 mL/kg IV + infus GIR 6–8 mg/kg/mnt' },
    { cat: 'hati', pop: 'anak', name: 'ALP (Alkaline Phosphatase) Anak', alias: 'alp tulang pertumbuhan anak', conv: '100–390 U/L (remaja pubertas dapat hingga 500 U/L)', si: '1,7–6,5 µkat/L', note: 'Secara fisiologis 2–3× lebih tinggi dari dewasa karena pertumbuhan tulang aktif' },
    { cat: 'jantung', pop: 'anak', name: 'LCS Neonatus (Lumbal Pungsi Bayi <28 hr)', alias: 'lcs csf meningitis neonatus bayi', conv: 'Sel <20/µL · Protein 40–120 mg/dL · Glukosa ≥60% GDS', si: 'Lebih tinggi dari dewasa', note: 'Protein & sel LCS neonatus normalnya lebih tinggi dibanding anak besar/dewasa' },

    // Rujukan Khusus Ibu Hamil (POGI / ACOG)
    { cat: 'hemato', pop: 'bumil', name: 'Hemoglobin (Hb) Ibu Hamil (TM1–TM3)', alias: 'hb bumil ibu hamil anemia trimester hemodilusi', conv: 'TM1 & TM3: ≥11,0 g/dL · TM2: ≥10,5 g/dL', si: '≥110 / ≥105 g/L', note: 'Hemodilusi fisiologis mencapai puncak di TM2; anemia bumil <11 g/dL (TM1/3) atau <10,5 g/dL (TM2)' },
    { cat: 'hemato', pop: 'bumil', name: 'Leukosit & Trombosit Ibu Hamil', alias: 'wbc plt trombosit bumil hamil hellp', conv: 'WBC: 6.000–16.000 /µL (persalinan hingga 25.000) · PLT: ≥150.000 /µL', si: 'Trombositopenia gestasional ringan 100–150rb', note: 'Waspada Sindrom HELLP bila PLT <100.000 + AST/ALT ≥2× + hemolisis!' },
    { cat: 'elektrolit', pop: 'bumil', name: 'Kreatinin Serum Ibu Hamil', alias: 'creatinine cr bumil hamil preeklampsia peb', conv: '0,4–0,8 mg/dL (turun karena hiperfiltrasi GFR +40–50%!)', si: '35–71 µmol/L', note: 'Kreatinin >1,1 mg/dL pada ibu hamil sudah menandakan GANGGUAN GINJAL / kriteria PEB!' },
    { cat: 'metabolik', pop: 'bumil', name: 'TSH Ibu Hamil (Trimester-Spesifik)', alias: 'tsh tiroid bumil hamil hipotiroid', conv: 'TM1: 0,1–2,5 (ATA: <4,0) · TM2: 0,2–3,0 · TM3: 0,3–3,0 mIU/L', si: 'mIU/L', note: 'hCG tinggi di TM1 menekan TSH secara fisiologis; cek FT4 bila TSH abnormal' },
    { cat: 'metabolik', pop: 'bumil', name: 'Skrining Diabetes Gestasional (TTGO 75 g · IADPSG)', alias: 'dmg gula darah bumil hamil ttgo ogtt', conv: 'Puasa <92 · 1 jam <180 · 2 jam <153 mg/dL', si: '<5,1 / <10,0 / <8,5 mmol/L', note: '1 nilai saja mencapai/melebihi ambang sudah menegakkan diagnosis Diabetes Melitus Gestasional (DMG)' },
    { cat: 'jantung', pop: 'bumil', name: 'Proteinuria Ibu Hamil (Preeklampsia)', alias: 'protein urin dipstick bumil hamil peb preeklampsia', conv: 'Normal: <300 mg/24 jam · Rasio Protein/Cr <0,3 · Dipstick (−)', si: 'PEB bila ≥300 mg/24 jam atau ≥+1/+2', note: 'Preeklampsia tetap dapat ditegakkan TANPA proteinuria bila ada fitur berat (trombosit <100rb, Cr >1,1, AST/ALT 2×, edema paru)' },
    { cat: 'hati', pop: 'bumil', name: 'ALP & D-Dimer Ibu Hamil', alias: 'alp d-dimer bumil hamil plasenta', conv: 'ALP: naik 2–4× normal (isoenzim plasenta) · D-Dimer: naik fisiologis tiap trimester', si: 'AST/ALT tetap normal!', note: 'Kenaikan ALP sendirian di TM3 adalah fisiologis; bila AST/ALT naik + gatal telapak → curiga ICP/HELLP!' },
  ];

  // ── Session State (per question key) ────────────────────────────────────
  const state = {
    hlMode: false,
    hlColor: 'yellow',
    strikeMode: false,
    // key -> Map<wordIndex, color>
    highlights: new Map(),
    // key -> Set<optionIndex>
    strikes: new Map(),
    // Normal values UI
    nvCat: 'all',
    nvPop: 'all',
    nvQuery: '',
    nvClassic: false,
    nvShowConv: false,
    nvConvId: 'glu',
    nvConvDir: 'toSi',
    nvConvVal: '126',
  };

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function normalizeText(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function filterLabItems(query = '', cat = 'all', pop = 'all') {
    const q = normalizeText(query).trim();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return LAB_DATA.filter(item => {
      if (cat && cat !== 'all' && item.cat !== cat) return false;
      const itemPop = item.pop || 'dewasa';
      if (pop && pop !== 'all' && itemPop !== pop) return false;
      if (!tokens.length) return true;
      const hay = normalizeText(`${item.name} ${item.alias} ${item.conv} ${item.si} ${item.note} ${itemPop}`);
      return tokens.every(tok => hay.includes(tok));
    });
  }

  function getCategoryLabel(catId) {
    return LAB_CATEGORIES.find(c => c.id === catId)?.label || catId;
  }

  function getPopLabel(popId) {
    return LAB_POPULATIONS.find(p => p.id === popId)?.label || 'Dewasa';
  }

  // ── 1. Interactive Searchable Normal Values Lab + Unit Converter ────────
  function renderConverterBox(host) {
    const box = host.querySelector('#nvConvPanel');
    if (!box) return;
    box.hidden = !state.nvShowConv || state.nvClassic;
    if (box.hidden) return;
    const item = LAB_CONVERTERS.find(x => x.id === state.nvConvId) || LAB_CONVERTERS[0];
    const res = convertLabUnit(item.id, state.nvConvVal, state.nvConvDir);
    const outEl = box.querySelector('#nvConvOut');
    const unitLbl = box.querySelector('#nvConvFromUnit');
    if (unitLbl) unitLbl.textContent = state.nvConvDir === 'toSi' ? item.convUnit : item.siUnit;
    if (outEl) {
      outEl.innerHTML = res
        ? `<b>${escHtml(res.value)} ${escHtml(res.unit)}</b> <small>(${escHtml(state.nvConvVal)} ${escHtml(res.fromUnit)})</small>`
        : '<small>Masukkan angka valid</small>';
    }
  }

  function renderNormalValuesRows(host) {
    const scroll = host.querySelector('#nvResultsScroll');
    const meta = host.querySelector('#nvMetaText');
    if (!scroll) return;
    const rows = filterLabItems(state.nvQuery, state.nvCat, state.nvPop);
    if (meta) {
      const popSuffix = state.nvPop !== 'all' ? ` · ${getPopLabel(state.nvPop)}` : '';
      meta.textContent = state.nvQuery.trim()
        ? `Menampilkan ${rows.length} hasil untuk "${state.nvQuery.trim()}"${popSuffix}`
        : `${rows.length} parameter lab · ${getCategoryLabel(state.nvCat)}${popSuffix}`;
    }
    if (!rows.length) {
      scroll.innerHTML = `<div class="nv-empty">Tidak ditemukan parameter lab untuk "${escHtml(state.nvQuery)}".<br><small>Coba kata kunci lain seperti kalium, hb anak, bumil, pH, kreatinin, atau troponin.</small></div>`;
      return;
    }
    scroll.innerHTML = `
      <table class="nv-table" aria-label="Tabel Nilai Normal Laboratorium">
        <thead>
          <tr>
            <th>Parameter</th>
            <th>Nilai Normal</th>
            <th>Catatan Klinis</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => {
            const pTag = r.pop === 'anak' ? '<span class="nv-pop-tag is-anak">Anak</span>' : (r.pop === 'bumil' ? '<span class="nv-pop-tag is-bumil">Ibu Hamil</span>' : '');
            return `
            <tr>
              <td>
                <span class="nv-name">${escHtml(r.name)}</span>
                <span class="nv-cat-tag">${escHtml(getCategoryLabel(r.cat))}</span>${pTag}
              </td>
              <td>
                <span class="nv-val">${escHtml(r.conv)}</span>
                <span class="nv-si">SI: ${escHtml(r.si)}</span>
                <span class="nv-note-mob">${escHtml(r.note)}</span>
              </td>
              <td class="nv-note">${escHtml(r.note)}</td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function mountNormalValuesUI() {
    const host = document.getElementById('nvInteractiveHost');
    if (!host) return;
    const classicWrap = document.getElementById('nvClassicImageWrap');
    if (!host.dataset.mounted) {
      host.dataset.mounted = '1';
      host.innerHTML = `
        <div class="nv-controls">
          <div class="nv-search-wrap">
            <span class="nv-search-ico" aria-hidden="true">⌕</span>
            <input id="nvSearchInput" class="nv-search-input" type="search" placeholder="Cari: kalium, hb anak, bumil, kreatinin, pH, troponin…" autocomplete="off" aria-label="Cari nilai normal lab">
            <button type="button" id="nvSearchClear" class="nv-search-clear" aria-label="Bersihkan pencarian" hidden>×</button>
          </div>
          <button type="button" id="nvConvToggle" class="nv-view-toggle">Konverter SI</button>
          <button type="button" id="nvClassicToggle" class="nv-view-toggle">Gambar Asli</button>
        </div>
        <div class="nv-conv-panel" id="nvConvPanel" hidden>
          <div class="nv-conv-row">
            <select id="nvConvSelect" class="nv-conv-select" aria-label="Pilih parameter konversi">
              ${LAB_CONVERTERS.map(c => `<option value="${c.id}"${c.id === state.nvConvId ? ' selected' : ''}>${escHtml(c.name)} (${escHtml(c.convUnit)} ↔ ${escHtml(c.siUnit)})</option>`).join('')}
            </select>
            <div class="nv-conv-inp-group">
              <input id="nvConvInput" class="nv-conv-input" type="number" step="any" value="${escHtml(state.nvConvVal)}" aria-label="Nilai yang dikonversi">
              <span id="nvConvFromUnit" class="nv-conv-unit">mg/dL</span>
            </div>
            <button type="button" id="nvConvSwap" class="nv-conv-swap" title="Tukar arah konversi">⇄ Tukar</button>
            <div id="nvConvOut" class="nv-conv-out"></div>
          </div>
        </div>
        <div class="nv-pop-bar" id="nvPopTabs" role="tablist" aria-label="Filter populasi pasien">
          ${LAB_POPULATIONS.map(p => `<button type="button" class="nv-pop-btn${p.id === state.nvPop ? ' active' : ''}" data-nv-pop="${p.id}" role="tab" aria-selected="${p.id === state.nvPop ? 'true' : 'false'}">${escHtml(p.label)}</button>`).join('')}
        </div>
        <div class="nv-tabs" id="nvTabs" role="tablist" aria-label="Kategori nilai lab">
          ${LAB_CATEGORIES.map(c => `<button type="button" class="nv-tab${c.id === state.nvCat ? ' active' : ''}" data-nv-cat="${c.id}" role="tab" aria-selected="${c.id === state.nvCat ? 'true' : 'false'}">${escHtml(c.label)}</button>`).join('')}
        </div>
        <div class="nv-meta"><span id="nvMetaText"></span><span>Konvensional &amp; SI</span></div>
        <div class="nv-scroll" id="nvResultsScroll"></div>
      `;

      const input = host.querySelector('#nvSearchInput');
      const clearBtn = host.querySelector('#nvSearchClear');
      const popEl = host.querySelector('#nvPopTabs');
      const tabsEl = host.querySelector('#nvTabs');
      const convBtn = host.querySelector('#nvConvToggle');
      const convSel = host.querySelector('#nvConvSelect');
      const convInp = host.querySelector('#nvConvInput');
      const convSwap = host.querySelector('#nvConvSwap');
      const classicBtn = host.querySelector('#nvClassicToggle');
      const scrollEl = host.querySelector('#nvResultsScroll');
      const metaWrap = host.querySelector('.nv-meta');

      const syncView = () => {
        if (classicWrap) classicWrap.hidden = !state.nvClassic;
        if (scrollEl) scrollEl.hidden = state.nvClassic;
        if (tabsEl) tabsEl.hidden = state.nvClassic;
        if (popEl) popEl.hidden = state.nvClassic;
        if (metaWrap) metaWrap.hidden = state.nvClassic;
        if (classicBtn) {
          classicBtn.classList.toggle('is-classic', state.nvClassic);
          classicBtn.textContent = state.nvClassic ? 'Tabel Interaktif' : 'Gambar Asli';
        }
        if (convBtn) {
          convBtn.classList.toggle('is-classic', state.nvShowConv && !state.nvClassic);
        }
        renderConverterBox(host);
      };

      input.addEventListener('input', () => {
        state.nvQuery = input.value;
        clearBtn.hidden = !state.nvQuery;
        if (state.nvClassic) { state.nvClassic = false; syncView(); }
        renderNormalValuesRows(host);
      });
      clearBtn.addEventListener('click', () => {
        state.nvQuery = '';
        input.value = '';
        clearBtn.hidden = true;
        renderNormalValuesRows(host);
        input.focus();
      });
      popEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-nv-pop]');
        if (!btn) return;
        state.nvPop = btn.dataset.nvPop;
        popEl.querySelectorAll('[data-nv-pop]').forEach(t => {
          const active = t.dataset.nvPop === state.nvPop;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderNormalValuesRows(host);
      });
      tabsEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-nv-cat]');
        if (!btn) return;
        state.nvCat = btn.dataset.nvCat;
        tabsEl.querySelectorAll('[data-nv-cat]').forEach(t => {
          const active = t.dataset.nvCat === state.nvCat;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderNormalValuesRows(host);
      });
      convBtn.addEventListener('click', () => {
        state.nvShowConv = !state.nvShowConv;
        if (state.nvShowConv && state.nvClassic) state.nvClassic = false;
        syncView();
      });
      convSel.addEventListener('change', () => {
        state.nvConvId = convSel.value;
        renderConverterBox(host);
      });
      convInp.addEventListener('input', () => {
        state.nvConvVal = convInp.value;
        renderConverterBox(host);
      });
      convSwap.addEventListener('click', () => {
        state.nvConvDir = state.nvConvDir === 'toSi' ? 'toConv' : 'toSi';
        renderConverterBox(host);
      });
      classicBtn.addEventListener('click', () => {
        state.nvClassic = !state.nvClassic;
        syncView();
      });

      syncView();
      renderNormalValuesRows(host);
    }
  }

  function onNormalValuesOpen() {
    mountNormalValuesUI();
    const input = document.getElementById('nvSearchInput');
    if (input && !state.nvClassic) {
      setTimeout(() => { try { input.focus(); } catch {} }, 60);
    }
  }

  // ── 2. Vignette Highlighter + Option Strikethrough Core ─────────────────
  function questionKeyFromText(scope, rawText) {
    const clean = String(rawText || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    return `${scope}:${clean}`;
  }

  function tokenizeTextElement(el, qKey) {
    if (!el || el.dataset.exTokenizedKey === qKey) return;
    const raw = el.textContent || '';
    if (!raw.trim()) return;
    el.dataset.exTokenizedKey = qKey;
    el.classList.add('ex-hl-surface');
    const hlMap = state.highlights.get(qKey);
    const parts = raw.split(/(\s+)/);
    let tokIdx = 0;
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement('span');
        span.className = 'ex-tok';
        span.dataset.exTok = String(tokIdx);
        const col = hlMap?.get(tokIdx);
        if (col) span.classList.add(`ex-hl-${col}`);
        span.textContent = part;
        frag.appendChild(span);
        tokIdx++;
      }
    }
    el.innerHTML = '';
    el.appendChild(frag);
  }

  function applyHighlightColorToTok(span, qKey, color) {
    const idx = Number(span.dataset.exTok);
    if (!Number.isFinite(idx)) return;
    let map = state.highlights.get(qKey);
    if (!map) { map = new Map(); state.highlights.set(qKey, map); }
    const prev = map.get(idx);
    span.classList.remove('ex-hl-yellow', 'ex-hl-mint', 'ex-hl-pink');
    if (color && prev !== color) {
      map.set(idx, color);
      span.classList.add(`ex-hl-${color}`);
    } else {
      map.delete(idx);
    }
  }

  function highlightSelectionInside(surface, qKey) {
    if (!state.hlMode) return false;
    const sel = window.getSelection?.();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return false;
    const range = sel.getRangeAt(0);
    if (!surface.contains(range.commonAncestorContainer)) return false;
    const toks = Array.from(surface.querySelectorAll('.ex-tok')).filter(t => range.intersectsNode(t));
    if (!toks.length) return false;
    let map = state.highlights.get(qKey);
    if (!map) { map = new Map(); state.highlights.set(qKey, map); }
    const allAlreadySame = toks.every(t => map.get(Number(t.dataset.exTok)) === state.hlColor);
    for (const t of toks) {
      const idx = Number(t.dataset.exTok);
      t.classList.remove('ex-hl-yellow', 'ex-hl-mint', 'ex-hl-pink');
      if (allAlreadySame) {
        map.delete(idx);
      } else {
        map.set(idx, state.hlColor);
        t.classList.add(`ex-hl-${state.hlColor}`);
      }
    }
    try { sel.removeAllRanges(); } catch {}
    return true;
  }

  function clearQuestionMarks(scope, surface, optionsContainer, qKey) {
    state.highlights.delete(qKey);
    state.strikes.delete(qKey);
    surface?.querySelectorAll('.ex-tok').forEach(t => t.classList.remove('ex-hl-yellow', 'ex-hl-mint', 'ex-hl-pink'));
    optionsContainer?.querySelectorAll('.ex-opt-struck').forEach(b => b.classList.remove('ex-opt-struck'));
    updateAllToolbars();
  }

  function toggleStrike(btn, qKey, optIdx) {
    let set = state.strikes.get(qKey);
    if (!set) { set = new Set(); state.strikes.set(qKey, set); }
    if (set.has(optIdx)) set.delete(optIdx);
    else set.add(optIdx);
    const struck = set.has(optIdx);
    btn.classList.toggle('ex-opt-struck', struck);
    const pill = btn.querySelector('.ex-strike-pill');
    if (pill) {
      pill.setAttribute('aria-pressed', struck ? 'true' : 'false');
      pill.title = struck ? 'Batalkan coret opsi' : 'Coret / eliminasi opsi';
    }
    updateAllToolbars();
  }

  function decorateOptions(container, selector, qKey) {
    if (!container) return;
    const set = state.strikes.get(qKey);
    container.classList.toggle('ex-strike-mode-on', state.strikeMode);
    const btns = container.querySelectorAll(selector);
    btns.forEach((btn, idx) => {
      const optIdx = btn.dataset.i != null ? Number(btn.dataset.i)
        : (btn.dataset.cbtOpt != null ? Number(btn.dataset.cbtOpt) : idx);
      const struck = Boolean(set?.has(optIdx));
      btn.classList.toggle('ex-opt-struck', struck);
      btn.dataset.exQkey = qKey;
      btn.dataset.exOptIdx = String(optIdx);

      let pill = btn.querySelector('.ex-strike-pill');
      if (!pill) {
        pill = document.createElement('span');
        pill.className = 'ex-strike-pill';
        pill.setAttribute('role', 'button');
        pill.setAttribute('tabindex', '0');
        pill.setAttribute('aria-label', 'Coret opsi');
        pill.textContent = '✕';
        btn.appendChild(pill);
      }
      pill.setAttribute('aria-pressed', struck ? 'true' : 'false');
      pill.title = struck ? 'Batalkan coret opsi' : 'Coret / eliminasi opsi (atau klik kanan)';

      if (!btn.dataset.exBound) {
        btn.dataset.exBound = '1';
        btn.addEventListener('contextmenu', e => {
          e.preventDefault();
          toggleStrike(btn, btn.dataset.exQkey, Number(btn.dataset.exOptIdx));
        });
        btn.addEventListener('click', e => {
          if (e.target.closest('.ex-strike-pill')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            toggleStrike(btn, btn.dataset.exQkey, Number(btn.dataset.exOptIdx));
            return;
          }
          if (state.strikeMode && !btn.disabled) {
            e.preventDefault();
            e.stopImmediatePropagation();
            toggleStrike(btn, btn.dataset.exQkey, Number(btn.dataset.exOptIdx));
          }
        }, true);
        pill.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopImmediatePropagation();
            toggleStrike(btn, btn.dataset.exQkey, Number(btn.dataset.exOptIdx));
          }
        });
      }
    });
  }

  function buildToolbarHTML(scope) {
    return `
      <button type="button" class="ex-tool-btn" data-ex-tool="highlight" aria-pressed="false" title="Aktifkan stabilo: ketuk kata atau blok teks pada soal">
        <img class="duo-ico duo-ico-tool" src="assets/icons/duo/highlighter.svg" alt="" width="18" height="18">
        <span>Stabilo</span>
      </button>
      <span class="ex-tool-colors" data-ex-colors hidden aria-label="Pilih warna stabilo">
        <button type="button" class="ex-color-dot active" data-hl-color="yellow" aria-label="Kuning"></button>
        <button type="button" class="ex-color-dot" data-hl-color="mint" aria-label="Hijau mint"></button>
        <button type="button" class="ex-color-dot" data-hl-color="pink" aria-label="Merah muda"></button>
      </span>
      <button type="button" class="ex-tool-btn" data-ex-tool="strike" aria-pressed="false" title="Mode coret opsi (atau klik kanan / tap ✕ di opsi)">
        <img class="duo-ico duo-ico-tool" src="assets/icons/duo/strikethrough.svg" alt="" width="18" height="18">
        <span>Coret Opsi</span>
      </button>
      <button type="button" class="ex-tool-btn" data-ex-tool="lab" title="Buka Nilai Normal Lab Interaktif">
        <img class="duo-ico duo-ico-tool" src="assets/icons/duo/lab-flask.svg" alt="" width="18" height="18">
        <span>Nilai Lab</span>
      </button>
      <button type="button" class="ex-tool-clear" data-ex-clear hidden>Reset Tanda</button>
      <span class="ex-tool-hint" data-ex-hint>Klik kanan / tap ✕ untuk coret opsi</span>
    `;
  }

  function syncToolbarVisual(bar, qKey) {
    if (!bar) return;
    const hlBtn = bar.querySelector('[data-ex-tool="highlight"]');
    const stBtn = bar.querySelector('[data-ex-tool="strike"]');
    const colors = bar.querySelector('[data-ex-colors]');
    const clearBtn = bar.querySelector('[data-ex-clear]');
    const hint = bar.querySelector('[data-ex-hint]');

    if (hlBtn) {
      hlBtn.classList.toggle('is-active', state.hlMode);
      hlBtn.setAttribute('aria-pressed', state.hlMode ? 'true' : 'false');
    }
    if (stBtn) {
      stBtn.classList.toggle('is-active', state.strikeMode);
      stBtn.setAttribute('aria-pressed', state.strikeMode ? 'true' : 'false');
    }
    if (colors) {
      colors.hidden = !state.hlMode;
      colors.querySelectorAll('.ex-color-dot').forEach(d => d.classList.toggle('active', d.dataset.hlColor === state.hlColor));
    }
    const hasMarks = (state.highlights.get(qKey)?.size || 0) + (state.strikes.get(qKey)?.size || 0) > 0;
    if (clearBtn) clearBtn.hidden = !hasMarks;
    if (hint) {
      hint.textContent = state.hlMode
        ? 'Ketuk kata / blok teks di soal untuk stabilo'
        : state.strikeMode
          ? 'Ketuk opsi jawaban untuk mencoret eliminasi'
          : 'Klik kanan / tap ✕ untuk coret opsi';
    }
  }

  function bindToolbarEvents(bar, getContext) {
    if (bar.dataset.exBarBound) return;
    bar.dataset.exBarBound = '1';
    bar.addEventListener('click', e => {
      const toolBtn = e.target.closest('[data-ex-tool]');
      if (toolBtn) {
        const tool = toolBtn.dataset.exTool;
        if (tool === 'highlight') {
          state.hlMode = !state.hlMode;
          if (state.hlMode) state.strikeMode = false;
          updateAllToolbars();
        } else if (tool === 'strike') {
          state.strikeMode = !state.strikeMode;
          if (state.strikeMode) state.hlMode = false;
          updateAllToolbars();
        } else if (tool === 'lab') {
          if (typeof window.openNormalValues === 'function') window.openNormalValues();
          else {
            const m = document.getElementById('normalValuesModal');
            if (m) { m.hidden = false; onNormalValuesOpen(); }
          }
        }
        return;
      }
      const colorBtn = e.target.closest('[data-hl-color]');
      if (colorBtn) {
        state.hlColor = colorBtn.dataset.hlColor;
        updateAllToolbars();
        return;
      }
      if (e.target.closest('[data-ex-clear]')) {
        const ctx = getContext();
        if (ctx) clearQuestionMarks(ctx.scope, ctx.surface, ctx.optionsContainer, ctx.qKey);
      }
    });
  }

  function bindHighlightSurface(surface, getKey) {
    if (!surface || surface.dataset.exHlBound) return;
    surface.dataset.exHlBound = '1';
    surface.addEventListener('mouseup', () => {
      if (!state.hlMode) return;
      const qKey = getKey();
      if (highlightSelectionInside(surface, qKey)) updateAllToolbars();
    });
    surface.addEventListener('click', e => {
      if (!state.hlMode) return;
      const sel = window.getSelection?.();
      if (sel && !sel.isCollapsed) return;
      const tok = e.target.closest('.ex-tok');
      if (!tok || !surface.contains(tok)) return;
      const qKey = getKey();
      applyHighlightColorToTok(tok, qKey, state.hlColor);
      updateAllToolbars();
    });
  }

  // ── Mount in Standard Quiz (#quiz) ──────────────────────────────────────
  let quizCurrentKey = '';
  function hydrateQuiz() {
    const qHost = document.getElementById('question');
    const aHost = document.getElementById('answers');
    if (!qHost || !aHost) return;
    const textEl = qHost.querySelector('div') || qHost;
    const raw = textEl.textContent || '';
    if (!raw.trim() || raw.trim() === 'Memuat soal…') return;

    quizCurrentKey = questionKeyFromText('quiz', raw);
    let bar = document.getElementById('quizExamToolkitBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'quizExamToolkitBar';
      bar.className = 'ex-toolkit-bar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', 'Alat bantu soal');
      bar.innerHTML = buildToolbarHTML('quiz');
      qHost.parentNode.insertBefore(bar, qHost);
      bindToolbarEvents(bar, () => ({
        scope: 'quiz',
        surface: qHost.querySelector('div') || qHost,
        optionsContainer: aHost,
        qKey: quizCurrentKey,
      }));
    }

    tokenizeTextElement(textEl, quizCurrentKey);
    textEl.classList.toggle('ex-hl-mode', state.hlMode);
    bindHighlightSurface(textEl, () => quizCurrentKey);
    decorateOptions(aHost, '.answer', quizCurrentKey);
    syncToolbarVisual(bar, quizCurrentKey);
  }

  // ── Mount in Strict CBT Tryout (#cbtTryoutHost) ─────────────────────────
  let cbtCurrentKey = '';
  function hydrateCbt() {
    const host = document.getElementById('cbtTryoutHost');
    if (!host) return;
    const stem = host.querySelector('.cbt-q-stem');
    const opts = host.querySelector('.cbt-options');
    if (!stem || !opts) return;

    const raw = stem.textContent || '';
    if (!raw.trim()) return;
    cbtCurrentKey = questionKeyFromText('cbt', raw);

    let bar = host.querySelector('.cbt-ex-toolkit-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'ex-toolkit-bar cbt-ex-toolkit-bar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', 'Alat bantu CBT');
      bar.innerHTML = buildToolbarHTML('cbt');
      stem.parentNode.insertBefore(bar, stem);
      bindToolbarEvents(bar, () => ({
        scope: 'cbt',
        surface: host.querySelector('.cbt-q-stem'),
        optionsContainer: host.querySelector('.cbt-options'),
        qKey: cbtCurrentKey,
      }));
    }

    tokenizeTextElement(stem, cbtCurrentKey);
    stem.classList.toggle('ex-hl-mode', state.hlMode);
    bindHighlightSurface(stem, () => cbtCurrentKey);
    decorateOptions(opts, '.cbt-opt-btn', cbtCurrentKey);
    syncToolbarVisual(bar, cbtCurrentKey);
  }

  // ── Mount in Latihan Materi (#materiLatihanBody) ────────────────────────
  let materiCurrentKey = '';
  function hydrateMateri() {
    const host = document.getElementById('materiLatihanBody');
    if (!host) return;
    const stem = host.querySelector('.ml-question');
    const opts = host.querySelector('.ml-options');
    if (!stem || !opts) return;

    const card = host.querySelector('.ml-card');
    const qid = card?.dataset?.mlQid || '';
    const raw = stem.textContent || '';
    if (!raw.trim()) return;
    materiCurrentKey = qid ? `ml:${qid}` : questionKeyFromText('ml', raw);

    let bar = host.querySelector('.ml-ex-toolkit-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'ex-toolkit-bar ml-ex-toolkit-bar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', 'Alat bantu Latihan Materi');
      bar.innerHTML = buildToolbarHTML('ml');
      stem.parentNode.insertBefore(bar, stem);
      bindToolbarEvents(bar, () => ({
        scope: 'ml',
        surface: host.querySelector('.ml-question'),
        optionsContainer: host.querySelector('.ml-options'),
        qKey: materiCurrentKey,
      }));
    }

    tokenizeTextElement(stem, materiCurrentKey);
    stem.classList.toggle('ex-hl-mode', state.hlMode);
    bindHighlightSurface(stem, () => materiCurrentKey);
    decorateOptions(opts, '.ml-opt', materiCurrentKey);
    syncToolbarVisual(bar, materiCurrentKey);
  }

  function updateAllToolbars() {
    const qHost = document.getElementById('question');
    const qBar = document.getElementById('quizExamToolkitBar');
    if (qHost && qBar) {
      const surf = qHost.querySelector('div') || qHost;
      surf.classList.toggle('ex-hl-mode', state.hlMode);
      document.getElementById('answers')?.classList.toggle('ex-strike-mode-on', state.strikeMode);
      syncToolbarVisual(qBar, quizCurrentKey);
    }
    const cbtHost = document.getElementById('cbtTryoutHost');
    const cbtBar = cbtHost?.querySelector('.cbt-ex-toolkit-bar');
    if (cbtHost && cbtBar) {
      cbtHost.querySelector('.cbt-q-stem')?.classList.toggle('ex-hl-mode', state.hlMode);
      cbtHost.querySelector('.cbt-options')?.classList.toggle('ex-strike-mode-on', state.strikeMode);
      syncToolbarVisual(cbtBar, cbtCurrentKey);
    }
    const mlHost = document.getElementById('materiLatihanBody');
    const mlBar = mlHost?.querySelector('.ml-ex-toolkit-bar');
    if (mlHost && mlBar) {
      mlHost.querySelector('.ml-question')?.classList.toggle('ex-hl-mode', state.hlMode);
      mlHost.querySelector('.ml-options')?.classList.toggle('ex-strike-mode-on', state.strikeMode);
      syncToolbarVisual(mlBar, materiCurrentKey);
    }
  }

  // ── 3. Decluttered Home Menu Expand Toggle ──────────────────────────────
  function initMenuMoreToggle() {
    const btn = document.getElementById('menuMoreToggle');
    const grid = document.getElementById('menuSectionContent');
    if (!btn || !grid || btn.dataset.bound) return;
    btn.dataset.bound = '1';
    let expanded = false;
    const sync = () => {
      const items = grid.querySelectorAll('.menu-item-secondary');
      items.forEach(el => { el.hidden = !expanded; });
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      btn.textContent = expanded
        ? 'Sembunyikan pintasan lainnya ▴'
        : `Lihat pintasan lainnya (${items.length}) ▾`;
    };
    btn.addEventListener('click', () => { expanded = !expanded; sync(); });
    sync();
  }

  // ── 4. Observers & Boot ─────────────────────────────────────────────────
  function startObservers() {
    if (typeof MutationObserver === 'undefined') return;
    let quizRaf = 0;
    const scheduleQuiz = () => {
      if (quizRaf) return;
      quizRaf = requestAnimationFrame(() => { quizRaf = 0; hydrateQuiz(); });
    };
    const qEl = document.getElementById('question');
    const aEl = document.getElementById('answers');
    if (qEl) new MutationObserver(scheduleQuiz).observe(qEl, { childList: true });
    if (aEl) new MutationObserver(scheduleQuiz).observe(aEl, { childList: true });

    let cbtRaf = 0;
    const scheduleCbt = () => {
      if (cbtRaf) return;
      cbtRaf = requestAnimationFrame(() => { cbtRaf = 0; hydrateCbt(); });
    };
    const cbtHost = document.getElementById('cbtTryoutHost');
    if (cbtHost) new MutationObserver(scheduleCbt).observe(cbtHost, { childList: true });

    let mlRaf = 0;
    const scheduleMl = () => {
      if (mlRaf) return;
      mlRaf = requestAnimationFrame(() => { mlRaf = 0; hydrateMateri(); });
    };
    const mlHost = document.getElementById('materiLatihanBody');
    if (mlHost) new MutationObserver(scheduleMl).observe(mlHost, { childList: true });
  }

  function boot() {
    mountNormalValuesUI();
    initMenuMoreToggle();
    hydrateQuiz();
    hydrateCbt();
    hydrateMateri();
    startObservers();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  // Public API (for app.js hooks & unit testing)
  const api = {
    LAB_CATEGORIES,
    LAB_POPULATIONS,
    LAB_CONVERTERS,
    LAB_DATA,
    convertLabUnit,
    filterLabItems,
    onNormalValuesOpen,
    hydrateQuiz,
    hydrateCbt,
    hydrateMateri,
    state,
  };
  if (typeof window !== 'undefined') window.CLINED_EXAM_TOOLKIT = api;
  if (typeof globalThis !== 'undefined') globalThis.CLINED_EXAM_TOOLKIT = api;
})();
