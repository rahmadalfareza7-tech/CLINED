/* CLINED Goes to Co-Ass · Bedside Clinical Suite (100% Offline-Ready)
   Features:
   1. Kalkulator Lanjut: Syringe Pump (mL/jam), Skor Lintas Stase (eGFR CKD-EPI 2021, Corrected Ca, CHA2DS2-VA, Child-Pugh, NEWS2, Alvarado, PANSS-EC), & Cek Interaksi Obat + Bumil/CKD
   2. Interpreter Lab & AGD Otomatis (AGD + Winter + Anion Gap Terkoreksi + Delta-Delta, Hematologi/Mentzer, Ginjal KDIGO & Hati R-Factor)
   3. Kartu Algoritma Gawat Darurat 1-Layar (15 IGD Code Cards + Timer CPR/Re-evaluasi 2 Menit)
   6. Atlas Manuver Pemeriksaan Fisik (22 Manuver) & Checklist Prosedur Bedside (8 Prosedur Wajib)
   Strict CSP: ZERO inline event handlers. 100% Duolingo 2D SVG icons. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  /* ── DATA: SYRINGE PUMP PRESETS ─────────────────────────────────────── */
  const PUMP_PRESETS = [
    { id: 'ne', name: 'Norepinefrin (Vascon)', amt: 4, amtUnit: 'mg', vol: 50, unit: 'mcg_kg_min', defDose: 0.1, range: '0.05–1.0 mcg/kg/mnt', note: 'Lini-1 Syok Septik (target MAP ≥65 mmHg). Cek ekstravasasi jika perifer.' },
    { id: 'epi', name: 'Epinefrin (Adrenalin Drip)', amt: 4, amtUnit: 'mg', vol: 50, unit: 'mcg_kg_min', defDose: 0.05, range: '0.02–0.5 mcg/kg/mnt', note: 'Syok anafilaksis refrakter, bradikardia berat, atau inotropik/vasopresor lini-2.' },
    { id: 'dopa', name: 'Dopamin', amt: 200, amtUnit: 'mg', vol: 50, unit: 'mcg_kg_min', defDose: 5, range: '2–20 mcg/kg/mnt', note: '5–10 beta-1 inotropik; >10 alfa-1 vasopresor. Waspada takiaritmia.' },
    { id: 'dobu', name: 'Dobutamin', amt: 250, amtUnit: 'mg', vol: 50, unit: 'mcg_kg_min', defDose: 5, range: '2–20 mcg/kg/mnt', note: 'Inotropik syok kardiogenik (TD sistolik ≥90 mmHg).' },
    { id: 'nicar', name: 'Nikardipin (Hipertensi Emergensi)', amt: 10, amtUnit: 'mg', vol: 50, unit: 'mg_hr', defDose: 5, range: '5–15 mg/jam', note: 'Mulai 5 mg/jam, titrasi +2.5 mg/jam tiap 5–15 mnt. Maks 15 mg/jam.' },
    { id: 'ntg', name: 'Nitrogliserin (NTG)', amt: 10, amtUnit: 'mg', vol: 50, unit: 'mcg_min', defDose: 10, range: '5–200 mcg/mnt', note: 'Edema paru akut & SKA. KONTRAINDIKASI bila TD <90 atau konsumsi sildenafil <24 jam.' },
    { id: 'amio', name: 'Amiodaron (Maintenance Aritmia)', amt: 300, amtUnit: 'mg', vol: 50, unit: 'mg_min', defDose: 1, range: '1 mg/mnt (6 jam) → 0.5 mg/mnt (18 jam)', note: 'Encerkan dalam D5% (hindari NaCl 0.9%). Setelah bolus 150 mg/10 mnt, lanjut 1 mg/mnt 6 jam pertama!' },
    { id: 'furo', name: 'Furosemid Drip (Edema Paru / ADHF)', amt: 100, amtUnit: 'mg', vol: 50, unit: 'mg_hr', defDose: 10, range: '5–40 mg/jam', note: 'Berikan setelah bolus awal 20–40 mg IV. Pantau ketat produksi urin, TD, & Kalium serum!' },
    { id: 'ins', name: 'Insulin Reguler (KAD)', amt: 50, amtUnit: 'U', vol: 50, unit: 'u_hr', defDose: 6, range: '0.1 U/kg/jam', note: 'Cek K+ dulu! Tunda bila K+ <3.5 mEq/L. Konsentrasi 1 U/mL → 6 U/jam = 6 mL/jam.' },
    { id: 'mgso4', name: 'MgSO4 40% Maintenance (PEB/Eklampsia)', amt: 6, amtUnit: 'g', vol: 50, unit: 'g_hr', defDose: 1, range: '1–2 g/jam', note: 'Syarat wajib: RR ≥16x/mnt, refleks patella (+), urin ≥30 mL/jam, siapkan Ca Glukonas.' },
    { id: 'midaz', name: 'Midazolam (Sedasi ICU / Status Epileptikus)', amt: 50, amtUnit: 'mg', vol: 50, unit: 'mg_hr', defDose: 2, range: '1–10 mg/jam (0.02–0.1 mg/kg/jam)', note: 'Titrasi ke target RASS -1 s/d 0. Waspada depresi napas & hipotensi; antidotum Flumazenil.' },
    { id: 'fent', name: 'Fentanyl (Analgesia ICU / Intubasi)', amt: 500, amtUnit: 'mcg', vol: 50, unit: 'mcg_hr', defDose: 50, range: '25–100 mcg/jam', note: 'Analgesik pilihan pada CKD & hemodinamik labil (lebih stabil dibanding Morfin). Pantau RR & SpO2.' },
    { id: 'heparin', name: 'Heparin (UFH · SKA / DVT / PE)', amt: 25000, amtUnit: 'U', vol: 50, unit: 'u_hr', defDose: 1000, range: '12–18 U/kg/jam (maks 1000 U/jam SKA)', note: 'Cek aPTT tiap 6 jam (target 1.5–2.5× kontrol) + pantau trombosit (HIT) & tanda perdarahan.' },
    { id: 'kcl', name: 'Koreksi Kalium (KCl 7.46% · Hipokalemia)', amt: 25, amtUnit: 'mEq', vol: 50, unit: 'meq_hr', defDose: 10, range: 'Perifer ≤10 mEq/jam · CVC ≤20 mEq/jam', note: 'JANGAN PERNAH BOLUS IV! Perifer maks 10 mEq/jam (encerkan dalam ≥100–250 mL NaCl 0.9%); >10 mEq/jam WAJIB vena sentral (CVC) + monitor EKG kontinu!' }
  ];

  /* ── DATA: DRUGS & MAJOR INTERACTIONS ───────────────────────────────── */
  const DRUG_CATALOG = [
    { id: 'warfarin', name: 'Warfarin', preg: 'Hindari (Teratogenik)', ckd: 'Sesuaikan INR' },
    { id: 'nsaid', name: 'NSAID (Ibuprofen/Ketorolac/Na Diklofenak)', preg: 'Hindari TM3 (penutupan PDA)', ckd: 'Hindari (Nefrotoksik)' },
    { id: 'aspirin', name: 'Aspirin (Asetosal)', preg: 'Dosis rendah aman (PEB)', ckd: 'Hati-hati risiko bleeding' },
    { id: 'acei', name: 'ACEi / ARB (Captopril/Ramipril/Candesartan)', preg: 'KONTRAINDIKASI (Fetotoksik)', ckd: 'Pantau Cr & K+ (protektif jika stabil)' },
    { id: 'spironolakton', name: 'Spironolakton', preg: 'Hindari (anti-androgen)', ckd: 'Hindari jika eGFR <30 / K+ >5.0' },
    { id: 'haloperidol', name: 'Haloperidol', preg: 'Hati-hati (bila manfaat > risiko)', ckd: 'Aman tanpa penyesuaian besar' },
    { id: 'ondansetron', name: 'Ondansetron', preg: 'Lini-2 (pantau QTc)', ckd: 'Aman' },
    { id: 'amiodaron', name: 'Amiodaron', preg: 'Hindari (tiroid janin)', ckd: 'Aman' },
    { id: 'ssri', name: 'SSRI (Sertraline/Fluoxetine)', preg: 'Sertraline pilihan relatif aman', ckd: 'Aman' },
    { id: 'tramadol', name: 'Tramadol', preg: 'Hindari (depresi napas neonatus)', ckd: 'Turunkan dosis jika eGFR <30' },
    { id: 'lithium', name: 'Lithium Karbonat', preg: 'Hindari TM1 (Anomali Ebstein)', ckd: 'KONTRAINDIKASI jika CKD berat' },
    { id: 'benzodiazepin', name: 'Benzodiazepin (Diazepam/Lorazepam)', preg: 'Hindari rutin (floppy infant)', ckd: 'Lorazepam lebih aman' },
    { id: 'opioid', name: 'Opioid (Morfin/Fentanil)', preg: 'Hati-hati depresi napas', ckd: 'Hindari Morfin (pakai Fentanil)' },
    { id: 'simvastatin', name: 'Simvastatin', preg: 'KONTRAINDIKASI', ckd: 'Aman (maks 20–40 mg)' },
    { id: 'amlodipin', name: 'Amlodipin', preg: 'Alternatif (Nifedipin lebih utama)', ckd: 'Aman' },
    { id: 'klaritromisin', name: 'Klaritromisin', preg: 'Hindari (pilih Azitromisin)', ckd: 'Turunkan 50% jika eGFR <30' },
    { id: 'metformin', name: 'Metformin', preg: 'Dapat dipakai pada DMG', ckd: 'KONTRAINDIKASI jika eGFR <30' },
    { id: 'kontras_iv', name: 'Kontras Iodium IV (CT Kontras)', preg: 'Hanya indikasi mendesak', ckd: 'Hidrasi NaCl 0.9% + cek eGFR' },
    { id: 'clopidogrel', name: 'Clopidogrel', preg: 'Hati-hati saat persalinan', ckd: 'Aman' },
    { id: 'omeprazol', name: 'Omeprazol', preg: 'Relatif aman', ckd: 'Aman' },
    { id: 'sildenafil', name: 'Sildenafil', preg: 'Konsul spesialis', ckd: 'Turunkan jika eGFR <30' },
    { id: 'nitrat', name: 'Nitrat (ISDN / NTG)', preg: 'Hati-hati hipotensi', ckd: 'Aman' },
    { id: 'valproat', name: 'Asam Valproat', preg: 'KONTRAINDIKASI (Neural Tube Defect)', ckd: 'Aman' },
    { id: 'meropenem', name: 'Meropenem', preg: 'Relatif aman', ckd: 'Sesuaikan interval jika eGFR <50' },
    { id: 'ciprofloxacin', name: 'Ciprofloxacin', preg: 'Hindari (kartilago janin)', ckd: 'Sesuaikan dosis jika eGFR <30' },
    { id: 'antasida', name: 'Antasida (Al/Mg Hidroksida)', preg: 'Aman', ckd: 'Hindari Mg tinggi pada CKD G4-G5' },
    { id: 'rifampisin', name: 'Rifampisin (OAT)', preg: 'Aman (lini-1 TB bumil + Vit K jelang partus)', ckd: 'Aman tanpa penyesuaian dosis' },
    { id: 'isoniazid', name: 'Isoniazid / INH (OAT)', preg: 'Aman (+ Piridoksin B6 25–50 mg/hr)', ckd: 'Aman (+ B6)' },
    { id: 'kb_oral', name: 'Pil KB Kombinasi (Estrogen-Progestin)', preg: 'KONTRAINDIKASI saat hamil', ckd: 'Hati-hati bila hipertensi/trombosis' },
    { id: 'sulfonilurea', name: 'Sulfonilurea (Glimepirid/Glibenklamid)', preg: 'Hindari (pilih Insulin)', ckd: 'Hindari Glibenklamid jika eGFR <45 (risiko hipoglikemia)' },
    { id: 'fenitoin', name: 'Fenitoin', preg: 'Hindari (Fetal Hydantoin Syndrome)', ckd: 'Koreksi kadar fenitoin bebas pada hipoalbumin' },
    { id: 'furosemid', name: 'Diuretik Loop / Tiazid (Furosemid/HCT)', preg: 'Hanya indikasi edema paru/HF', ckd: 'Furosemid tetap efektif di CKD; pantau elektrolit' },
    { id: 'kalium_kcl', name: 'Suplemen Kalium (KCl / KSR)', preg: 'Aman bila hipokalemia', ckd: 'KONTRAINDIKASI bila eGFR <30 / oliguria' },
    { id: 'levofloksasin', name: 'Levofloksasin / Moksifloksasin', preg: 'Hindari', ckd: 'Sesuaikan interval jika eGFR <50' },
    { id: 'azitromisin', name: 'Azitromisin', preg: 'Aman (Kategori B)', ckd: 'Aman tanpa penyesuaian' },
    { id: 'digoksin', name: 'Digoksin', preg: 'Relatif aman bila indikasi aritmia/HF', ckd: 'Turunkan dosis signifikan jika eGFR <50 (toksisitas!)' },
    { id: 'allopurinol', name: 'Allopurinol', preg: 'Hindari bila tidak mendesak', ckd: 'Mulai dosis rendah 50–100 mg bila CKD' },
    { id: 'azatioprin', name: 'Azatioprin / 6-MP', preg: 'Konsul spesialis', ckd: 'Sesuaikan dosis & pantau DPL' },
    { id: 'karbamazepin', name: 'Karbamazepin', preg: 'Hindari (NTD)', ckd: 'Aman; pantau Na+ (SIADH)' },
    { id: 'beta_bloker', name: 'Beta-Bloker (Propranolol/Bisoprolol)', preg: 'Labetalol pilihan utama; pantau IUGR', ckd: 'Bisoprolol/Karvedilol aman' }
  ];

  const INTERACTIONS = [
    { pair: ['warfarin', 'nsaid'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Risiko perdarahan GI & intrakranial meningkat tajam + INR melonjak. Ganti analgesik ke Parasetamol.' },
    { pair: ['warfarin', 'aspirin'], sev: 'MAYOR', detail: 'Risiko perdarahan serius meningkat; hanya kombinasi bila ada indikasi kardiologi ketat + PPI.' },
    { pair: ['acei', 'spironolakton'], sev: 'MAYOR', detail: 'Risiko hiperkalemia berat & perburukan fungsi ginjal. Monitor K+ & kreatinin ketat.' },
    { pair: ['acei', 'nsaid'], sev: 'MAYOR', detail: 'Efek "Triple Whammy" (terutama + diuretik): menurunkan LFG & memicu AKI prerenal.' },
    { pair: ['furosemid', 'nsaid'], sev: 'MAYOR', detail: 'Bagian "Triple Whammy" (bersama ACEi/ARB): NSAID menghambat prostaglandin ginjal → efek diuretik gagal & risiko AKI tinggi!' },
    { pair: ['acei', 'kalium_kcl'], sev: 'MAYOR', detail: 'ACEi/ARB menurunkan aldosteron → kombinasi dengan KCl memicu hiperkalemia berat & henti jantung!' },
    { pair: ['spironolakton', 'kalium_kcl'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Diuretik hemat kalium + suplemen KCl = risiko hiperkalemia fatal (gelombang T tall peaked / VF)!' },
    { pair: ['haloperidol', 'ondansetron'], sev: 'MAYOR', detail: 'Risiko pemanjangan interval QTc → Torsades de Pointes! Pantau EKG / pilih antiemetik lain.' },
    { pair: ['haloperidol', 'amiodaron'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Risiko aritmia ventrikel / pemanjangan QTc sangat tinggi.' },
    { pair: ['haloperidol', 'levofloksasin'], sev: 'MAYOR', detail: 'Aditif pemanjangan QTc (Antipsikotik + Fluorokuinolon) → risiko Torsades de Pointes!' },
    { pair: ['ondansetron', 'amiodaron'], sev: 'MAYOR', detail: 'Aditif pemanjangan QTc → pantau EKG serial & koreksi K+/Mg2+ sebelum pemberian.' },
    { pair: ['azitromisin', 'amiodaron'], sev: 'MAYOR', detail: 'Makrolida + antiaritmia kelas III memanjangkan QTc bermakna → risiko Torsades de Pointes.' },
    { pair: ['ssri', 'tramadol'], sev: 'MAYOR', detail: 'Risiko Sindrom Serotonin (demam, klonus, agitasi, hiperrefleksia) & penurunan ambang kejang.' },
    { pair: ['ssri', 'nsaid'], sev: 'SEDANG–MAYOR', detail: 'Risiko perdarahan saluran cerna meningkat; pertimbangkan proteksi PPI.' },
    { pair: ['lithium', 'nsaid'], sev: 'MAYOR', detail: 'NSAID menurunkan klirens ginjal Lithium → toksisitas Lithium (tremor kasar, ataksia, kejang)!' },
    { pair: ['lithium', 'acei'], sev: 'MAYOR', detail: 'ACEi/ARB menaikkan kadar serum Lithium signifikan; monitor kadar Lithium.' },
    { pair: ['lithium', 'furosemid'], sev: 'MAYOR', detail: 'Deplesi Na+ akibat diuretik meningkatkan reabsorpsi proksimal Lithium → intoksikasi Lithium akut!' },
    { pair: ['benzodiazepin', 'opioid'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Depresi SSP & depresi napas fatal! Hindari ko-preskripsi kecuali pemantauan ketat IGD/ICU.' },
    { pair: ['simvastatin', 'amlodipin'], sev: 'SEDANG–MAYOR', detail: 'Amlodipin meningkatkan paparan Simvastatin → batas maks Simvastatin 20 mg/hari.' },
    { pair: ['simvastatin', 'klaritromisin'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Inhibisi kuat CYP3A4 → risiko rabdomiolisis akut! Tunda statin atau ganti Azitromisin.' },
    { pair: ['metformin', 'kontras_iv'], sev: 'MAYOR', detail: 'Risiko asidosis laktat pasca-kontras; tunda Metformin 48 jam bila eGFR <30–45.' },
    { pair: ['clopidogrel', 'omeprazol'], sev: 'SEDANG–MAYOR', detail: 'Omeprazol menghambat CYP2C19 aktivasi Clopidogrel → ganti PPI ke Pantoprazol.' },
    { pair: ['sildenafil', 'nitrat'], sev: 'KONTRAINDIKASI ABSOLUT', detail: 'Hipotensi refrakter fatal! Jeda minimal 24–48 jam sebelum pemberian ISDN/NTG.' },
    { pair: ['valproat', 'meropenem'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Karbapenem menurunkan kadar Asam Valproat 60–90% dalam 24 jam → risiko status epileptikus!' },
    { pair: ['ciprofloxacin', 'antasida'], sev: 'SEDANG', detail: 'Kation Al/Mg/Ca mengkelat kuinolon → beri jarak minum minimal 2–4 jam.' },
    { pair: ['ciprofloxacin', 'warfarin'], sev: 'MAYOR', detail: 'Fluorokuinolon menghambat metabolisme Warfarin → INR melonjak & risiko perdarahan meningkat.' },
    { pair: ['rifampisin', 'warfarin'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Rifampisin adalah penginduksi CYP450 super kuat → efek Warfarin anjlok (INR drop) & risiko trombosis/emboli tinggi!' },
    { pair: ['rifampisin', 'kb_oral'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Rifampisin mempercepat metabolisme estrogen/progestin → kegagalan kontrasepsi! Wajib metode non-hormonal (IUD/kondom).' },
    { pair: ['rifampisin', 'sulfonilurea'], sev: 'MAYOR', detail: 'Rifampisin menurunkan kadar Glimepirid/Glibenklamid drastis → hiperglikemia tak terkontrol pada pasien TB-DM (pertimbangkan Insulin!).' },
    { pair: ['isoniazid', 'fenitoin'], sev: 'MAYOR', detail: 'INH menghambat metabolisme Fenitoin → toksisitas Fenitoin (nistagmus, ataksia, diplopia, somnolen)!' },
    { pair: ['furosemid', 'digoksin'], sev: 'MAYOR', detail: 'Hipokalemia akibat Furosemid meningkatkan ikatan Digoksin ke Na/K-ATPase → toksisitas Digoksin & aritmia fatal!' },
    { pair: ['amiodaron', 'digoksin'], sev: 'MAYOR', detail: 'Amiodaron menggandakan kadar serum Digoksin → wajib turunkan dosis Digoksin 50% dan pantau EKG!' },
    { pair: ['amiodaron', 'warfarin'], sev: 'MAYOR', detail: 'Inhibisi CYP2C9 → INR melonjak tajam dalam 1–2 minggu; turunkan dosis Warfarin 30–50% & cek INR ketat!' },
    { pair: ['allopurinol', 'azatioprin'], sev: 'KONTRAINDIKASI ABSOLUT', detail: 'Allopurinol menghambat xantin oksidase pemecah Azatioprin → pansitopenia & mielosupresi berat yang mengancam nyawa!' },
    { pair: ['karbamazepin', 'kb_oral'], sev: 'MAYOR', detail: 'Karbamazepin menginduksi enzim hati sehingga efektivitas pil KB turun drastis → risiko kehamilan tak direncanakan.' },
    { pair: ['beta_bloker', 'sulfonilurea'], sev: 'SEDANG–MAYOR', detail: 'Beta-bloker non-selektif menutupi gejala adrenergik hipoglikemia (palpitasi, tremor) — hanya keringat dingin yang tersisa!' }
  ];

  /* ── DATA: 15 IGD CODE CARDS (ALGORITMA 1-LAYAR) ────────────────────── */
  const CODE_CARDS = [
    { id: 'cc_arrest', dept: 'IGD & Kardiologi', title: 'Henti Jantung Dewasa (ACLS)', redFlag: 'Tidak sadar + tidak bernapas/gasping + nadi karotis tidak teraba (maks cek 10 detik)',
      steps: [
        'Aktifkan Code Blue + mulai RJP kualitas tinggi: 100–120x/mnt, kedalaman 5–6 cm, recoil penuh, minim interupsi (30:2 atau napas 1x/6 dtk bila terintubasi).',
        'Pasang monitor/defibrilator segera → Cek irama: SHOCKABLE (VF/pVT) vs NON-SHOCKABLE (Asistol/PEA).',
        'SHOCKABLE (VF/pVT): Shock Bifasik 200 J → langsung RJP 2 mnt → akses IV/IO → Shock ke-2 → Epinefrin 1 mg IV tiap 3–5 mnt → Shock ke-3 → Amiodaron 300 mg IV (dosis ke-2: 150 mg).',
        'NON-SHOCKABLE (Asistol/PEA): JANGAN shock! RJP 2 mnt + Epinefrin 1 mg IV sesegera mungkin tiap 3–5 mnt.',
        'Cari & atasi penyebab reversibel 5H 5T (Hipovolemia, Hipoksia, Hidrogen/Asidosis, Hipo/Hiperkalemia, Hipotermia; Tension PTX, Tamponade, Toksin, Trombosis Paru/Koroner).',
        'Post-ROSC (AHA 2025): target SpO2 90–98%, MAP ≥65 mmHg, cegah demam (32–37.5°C ≥36 jam), EKG 12-lead segera.'
      ] },
    { id: 'cc_anafilaksis', dept: 'IGD', title: 'Syok Anafilaksis', redFlag: 'Onset menit-jam: urtikaria/angioedema + sesak/stridor/wheezing atau hipotensi/sinkop',
      steps: [
        'Hentikan paparan alergen segera + posisikan terlentang dengan tungkai ditinggikan (kecuali sesak berat/muntah).',
        'LINI-1 MUTLAK: Epinefrin (Adrenalin) 1:1000 — Dewasa 0.3–0.5 mg IM (0.3–0.5 mL) di paha anterolateral (m. vastus lateralis); Anak 0.01 mg/kg IM (maks 0.3 mg). Ulang tiap 5–15 mnt bila belum membaik!',
        'Oksigen aliran tinggi (NRM 10–15 L/mnt) + akses IV 2 jalur + bolus NaCl 0.9% / RL 20 mL/kg cepat.',
        'Adjuvan (BUKAN pengganti Epinefrin): Difenhidramin 25–50 mg IV/IM + Hidrokortison 100–200 mg IV (atau Deksametason 5–10 mg IV) + Nebulisasi Salbutamol bila bronkospasme.',
        'Observasi minimal 4–8 jam (24 jam bila berat) untuk mewaspadai reaksi bifasik.'
      ] },
    { id: 'cc_kad', dept: 'IPD', title: 'Ketoasidosis Diabetikum (KAD · ADA 2024)', redFlag: 'GDS ≥200 mg/dL + Keton ≥3 mmol/L (≥2+ urin) + pH <7.30 / HCO3 <18 + napas Kussmaul',
      steps: [
        'Resusitasi Cairan: NaCl 0.9% 1–1.5 L (15–20 mL/kg) dalam 1 jam pertama → lanjut 250–500 mL/jam sesuai status hidrasi & Na terkoreksi.',
        'WAJIB CEK KALIUM (K+) SEBELUM INSULIN! K+ <3.5: TUNDA insulin, koreksi KCl 20–40 mEq/jam dulu! K+ 3.5–5.0: tambah KCl 20–30 mEq/L cairan. K+ >5.0: tunda KCl, cek tiap 2 jam.',
        'Insulin Reguler IV kontinu 0.1 U/kg/jam (target penurunan GDS 50–75 mg/dL/jam).',
        'Saat GDS turun <250 mg/dL: ganti/tambahkan cairan mengandung D5% (D5 1/2NS) & turunkan insulin 0.05 U/kg/jam agar ketogenesis tetap terhenti tanpa hipoglikemia.',
        'NaHCO3 HANYA bila pH <7.0. Kriteria Resolusi (ADA 2024): Keton β-OHB <0.6 mmol/L + pH ≥7.3 / HCO3 ≥18 → overlap insulin SC 1–2 jam sebelum stop IV.'
      ] },
    { id: 'cc_sepsis', dept: 'IPD & IGD', title: 'Sepsis & Syok Septik (SSC Hour-1 Bundle)', redFlag: 'Infeksi + disfungsi organ akut (hipotensi, laktat >2, kesadaran turun, oliguria, SpO2 turun)',
      steps: [
        'Ukur Laktat serum segera (ulang dalam 2–4 jam bila awal >2 mmol/L).',
        'Ambil Kultur Darah (2 set aerob/anaerob) SEBELUM antibiotik — JANGAN menunda antibiotik >45 menit!',
        'Berikan Antibiotik Spektrum Luas IV dalam 1 jam pertama (sesuai sumber infeksi & peta kuman RS).',
        'Resusitasi Kristaloid Seimbang (RL) cepat hingga 30 mL/kg pada hipotensi atau laktat ≥4 mmol/L sambil evaluasi responsivitas cairan dinamis.',
        'Mulai Vasopresor Lini-1 (Norepinefrin) bila hipotensi menetap selama/setelah resusitasi cairan → target MAP ≥65 mmHg.'
      ] },
    { id: 'cc_seizure', dept: 'Neurologi & Anak', title: 'Status Epileptikus (Dewasa & Anak)', redFlag: 'Kejang berlangsung ≥5 menit atau kejang berulang tanpa pulih sadar di antaranya',
      steps: [
        'Menit 0–5: Amankan ABC, miringkan posisi, O2 NRM, cek GDS stik segera! Bila hipoglikemia (<70): D40% 50 mL IV (dewasa) atau D10% 2–5 mL/kg IV (anak) + Tiamin 100 mg IV bila curiga alkoholisme.',
        'Menit 5–10 (Lini-1 Benzodiazepin): Dewasa Diazepam 10 mg IV pelan (maks 2–5 mg/mnt) atau Midazolam 10 mg IM. Anak: Diazepam rektal (5 mg bila <12 kg; 10 mg bila ≥12 kg) atau IV 0.3–0.5 mg/kg. Boleh ulang 1x setelah 5 mnt.',
        'Menit 15–20 (Lini-2): Fenitoin IV loading 20 mg/kg dalam NaCl 0.9% (JANGAN D5%!) kecepatan maks 50 mg/mnt (anak 1 mg/kg/mnt) sambil pantau EKG & TD; alternatif Fenobarbital 20 mg/kg IV atau Levetirasetam 60 mg/kg.',
        'Menit >30 (Refrakter): Konsul ICU/Anestesi untuk intubasi + infus Midazolam / Propofol.'
      ] },
    { id: 'cc_stemi', dept: 'Kardiologi', title: 'Sindrom Koroner Akut / STEMI', redFlag: 'Nyeri dada tipikal >20 mnt + ST elevasi ≥2 lead berdekatan (atau LBBB baru)',
      steps: [
        'EKG 12-lead dalam <10 menit sejak tiba di IGD! (Tambah V3R-V4R bila STEMI inferior, V7-V9 bila posterior).',
        'MONA selektif: Oksigen HANYA bila SpO2 <90% / sesak; Aspirin 160–325 mg KUNYAH + P2Y12 (Clopidogrel 300–600 mg atau Ticagrelor 180 mg); ISDN 5 mg SL (tunda bila TD <90 atau infark RV/V4R!); Morfin IV hanya bila nyeri refrakter.',
        'Keputusan Reperfusi CEPAT: Primary PCI (door-to-balloon ≤90–120 mnt) ATAU Fibrinolisis (door-to-needle ≤30 mnt, Streptokinase/Alteplase bila onset <12 jam & tanpa kontraindikasi perdarahan).',
        'Antikoagulan (UFH / Enoxaparin / Fondaparinux) + Statin intensitas tinggi (Atorvastatin 80 mg).'
      ] },
    { id: 'cc_taki', dept: 'Kardiologi', title: 'Takiaritmia (HR >150x/mnt · AHA)', redFlag: 'Tanda TIDAK STABIL: Hipotensi, Penurunan Kesadaran, Syok, Nyeri Dada Iskemik, Gagal Jantung Akut',
      steps: [
        'Cek stabilitas hemodinamik! Bila TIDAK STABIL → langsung KARDIOVERSI TERSINKRONISASI (SVT/Flutter 50–100 J; AF 120–200 J; VT monomorfik 100 J; sedasi singkat bila sadar).',
        'Bila STABIL + QRS SEMPIT (<0.12 dtk) Reguler (SVT): Manuver Vagal (Valsalva modifikasi) → Adenosin 6 mg IV bolus kilat + flush NaCl 20 mL → ulang 12 mg bila belum konversi.',
        'Bila STABIL + QRS SEMPIT Ireguler (AF RVR): Rate control (Diltiazem IV / Beta-bloker / Digoksin bila HF) + cek CHA2DS2-VA & onset >24 jam (ESC 2024) sebelum kardioversi.',
        'Bila STABIL + QRS LEBAR (≥0.12 dtk) Reguler (VT): Amiodaron 150 mg IV dalam 10 menit (ulang bila perlu) → lanjut drip 1 mg/mnt 6 jam.'
      ] },
    { id: 'cc_bradi', dept: 'Kardiologi', title: 'Bradiaritmia Simtomatik (HR <50x/mnt)', redFlag: 'Bradikardia disertai hipotensi, penurunan kesadaran, syok, nyeri dada, atau edema paru',
      steps: [
        'Pastikan ABC, O2 bila hipoksia, pasang monitor EKG 12-lead (identifikasi AV Blok derajat 1, Mobitz I, Mobitz II, atau Total AV Block!).',
        'Lini-1: Sulfas Atropin 1 mg IV bolus cepat, ulang tiap 3–5 menit hingga dosis maksimal 3 mg.',
        'Catatan penting: Atropin sering TIDAK efektif pada AV Blok Derajat 2 Tipe II (Mobitz II) & Derajat 3 (Total AV Block)!',
        'Bila refrakter Atropin: Transcutaneous Pacing (TCP) SEGERA ATAU infus Dopamin 5–20 mcg/kg/mnt ATAU Epinefrin 2–10 mcg/mnt → konsul Sp.JP untuk Pacemaker.'
      ] },
    { id: 'cc_asma', dept: 'Respirasi & IGD', title: 'Serangan Asma Berat / Mengancam Jiwa', redFlag: 'Bicara sepatah kata, RR >30, HR >120, SpO2 <90%, silent chest, penurunan kesadaran',
      steps: [
        'Oksigen titrasi target SpO2 93–95% (anak 94–98%).',
        'Nebulisasi SABA + Ipratropium (Salbutamol 2.5–5 mg + Ipratropium 0.5 mg) tiap 20 menit × 3 kali di jam pertama.',
        'Kortikosteroid sistemik SEGERA dalam 1 jam: Metilprednisolon 40–60 mg IV (atau Hidrokortison 100–200 mg IV / Prednison 40–50 mg PO).',
        'Bila tidak membaik setelah nebulisasi awal: MgSO4 2 gram IV dalam 20 menit (bronkodilator tambahan) + siap eskalasi NIV/Intubasi.'
      ] },
    { id: 'cc_edema_paru', dept: 'Kardiologi & IPD', title: 'Edema Paru Akut Kardiogenik', redFlag: 'Sesak mendadak ortopnea, ronki basah halus bilateral, dahak merah muda berbuih, SpO2 turun',
      steps: [
        'Posisikan duduk tegak (High Fowler / tungkai menjuntai) + Oksigen NRM / pertimbangkan CPAP/NIV segera.',
        'Vasodilator (bila TD sistolik ≥110 mmHg): ISDN 5 mg SL atau Nitrogliserin IV mulai 10–20 mcg/mnt titrasi.',
        'Diuretik Loop: Furosemid 40 mg IV bolus (atau 1–2.5× dosis harian bila sudah rutin minum furosemid) + pasang kateter urin pantau diuresis.',
        'Cari pencetus (SKA, krisis hipertensi, aritmia, overload cairan PGK) → cek EKG, Troponin, Foto Toraks.'
      ] },
    { id: 'cc_hpp', dept: 'Obgyn', title: 'Perdarahan Pasca Persalinan (HPP · WHO E-MOTIVE)', redFlag: 'Perdarahan >500 mL (pervaginam) / >1000 mL (SC) atau tanda syok hipovolemik',
      steps: [
        'Panggil bantuan tim + ukur darah objektif (drape) + pasang 2 jalur IV besar (16G–18G) + resusitasi RL/NaCl 0.9% hangat + cek Hb & crossmatch darah!',
        'Identifikasi 4T secara cepat: Tone (atonia 70%), Trauma (laserasi jalan lahir), Tissue (sisa plasenta), Thrombin (koagulopati).',
        'Paket E-MOTIVE SERENTAK (WHO 2023–2025): Masase fundus uteri + Oksitosin 10 IU IM / 20–40 IU dalam 1 L RL + Asam Traneksamat 1 g IV pelan (<3 jam!) + IV fluids + Pemeriksaan jalan lahir/plasenta (+ Misoprostol 800 mcg SL/rektal atau Ergometrin 0.2 mg IM bila tak HT).',
        'Bila masih berdarah: Kompresi Bimanual Interna (KBI) → Tampon Balon Kondom Kateter → persiapan rujuk/operasi.'
      ] },
    { id: 'cc_eklampsia', dept: 'Obgyn', title: 'Preeklampsia Berat & Eklampsia (POGI)', redFlag: 'TD ≥160/110 + proteinuria / gejala impending (nyeri kepala hebat, pandangan kabur, nyeri ulu hati) atau KEJANG',
      steps: [
        'Amankan jalan napas, miringkan kiri, O2 8–10 L/mnt, cegah cedera lidah/jatuh.',
        'MgSO4 40% Loading: 4 gram (10 mL MgSO4 40% + 10 mL aquabides) IV pelan 15–20 menit. Maintenance: 6 gram dalam 500 mL RL (1 g/jam = 28 tpm) hingga 24 jam pascapersalinan/kejang terakhir.',
        'Pantau Syarat MgSO4 tiap jam: Refleks patella (+), RR ≥16x/mnt, Urin ≥30 mL/jam. Bila intoksikasi → Ca Glukonas 10% 10 mL IV pelan!',
        'Antihipertensi bila TD ≥160/110: Nifedipin 10 mg PO (ulang tiap 30 mnt, maks 30 mg) atau Nikardipin IV / Metildopa. Konsul Sp.OG terminasi kehamilan setelah stabilisasi.'
      ] },
    { id: 'cc_agitasi', dept: 'Psikiatri', title: 'Gaduh Gelisah / Agitasi Psikiatri Akut', redFlag: 'Pasien agresif, mengancam melukai diri/orang lain, PANSS-EC tinggi',
      steps: [
        'Utamakan KESELAMATAN tim & pasien: jaga jarak aman, pintu terbuka, minimal 4–5 petugas bila perlu fiksasi, lakukan de-eskalasi verbal tenang dulu.',
        'Singkirkan penyebab organik/medis dulu bila memungkinkan (hipoglikemia, delirium, intoksikasi zat/putus alkohol, trauma kepala).',
        'Trankuilasi Cepat IM (bila menolak oral & membahayakan): Haloperidol 5 mg IM + Lorazepam 2 mg IM (atau Diazepam 5–10 mg IM/IV hati-hati depresi napas) — alternatif Olanzapin 10 mg IM (JANGAN gabung Olanzapin IM dengan Benzodiazepin IM!).',
        'Pantau TTV tiap 15–30 menit, cek tanda EPS (distonia akut → Difenhidramin 25–50 mg IM), dan evaluasi pelepasan fiksasi berkala.'
      ] },
    { id: 'cc_stroke', dept: 'Neurologi', title: 'Stroke Akut (Code Stroke · AHA/ASA 2026)', redFlag: 'Defisit neurologis fokal mendadak (FAST: Face, Arm, Speech) — CATAT JAM ONSET (Last Known Well)!',
      steps: [
        'Amankan ABC, cek GDS stik SEGERA (singkirkan hipoglikemia sebagai stroke mimic!), elevasi kepala 30°, jangan beri makan/minum dulu (uji telan).',
        'CT-Scan Kepala Non-Kontras CITO (<25 menit) untuk membedakan Iskemik vs Hemoragik!',
        'Bila ISKEMIK & onset ≤4.5 jam (AHA/ASA 2026): persiapkan Trombolisis IV Alteplase 0.9 mg/kg (maks 90 mg) ATAU Tenecteplase 0.25 mg/kg bolus tunggal (maks 25 mg) dengan syarat TD <185/110 mmHg; tanpa trombolisis → Aspirin + permisif HT (turunkan hanya jika ≥220/120).',
        'Bila HEMORAGIK (ICH): turunkan TD sistolik aman menuju ~140 mmHg (Nikardipin IV), koreksi koagulopati, konsul Bedah Saraf bila indikasi evakuasi.'
      ] },
    { id: 'cc_toksin', dept: 'IGD & IPD', title: 'Intoksikasi Akut & Antidotum Wajib', redFlag: 'Penurunan kesadaran, miosis/midriasis ekstrem, sindrom kolinergik/antikolinergik, riwayat overdosis',
      steps: [
        'ABC + Dekontaminasi (Arang Aktif 1 g/kg PO bila <1–2 jam & jalan napas terproteksi; JANGAN bilas lambung pada zat korosif/hidrokarbon!).',
        'Organofosfat (SLUDGE + miosis + bronkore): Sulfas Atropin 1–2 mg IV tiap 5 mnt sampai atropinisasi (paru kering/ronki hilang!) + Pralidoksim.',
        'Parasetamol (Dart 2023): N-Asetilsistein (NAC) IV protokol 2-bag (atau PO 140 mg/kg loading → 70 mg/kg q4h) bila kadar di atas garis Rumack-Matthew / dosis toksik ≥150–200 mg/kg.',
        'Opioid (trias koma + miosis pinpoint + RR <12): Nalokson 0.4–2 mg IV/IM. Metanol/Etilen glikol: Fomepizol / Etanol + HD cito. Benzodiazepin: Flumazenil (hati-hati kejang).'
      ] }
  ];

  /* ── DATA: PHYSICAL EXAM MANEUVERS (3-POINT FORMAT) & 12 CRANIAL NERVES */
  const PF_MANEUVERS = [
    { dept: 'Bedah', name: 'Murphy Sign', how: 'Palpasi dalam di kuadran kanan atas (batas arkus kosta + garis midklavikula) lalu minta pasien menarik napas dalam.', pos: 'Nyeri tajam mendadak yang menghentikan tarikan napas (inspiratory arrest).', meaning: 'Kolesistitis akut (iritasi kandung empedu menyentuh jari pemeriksa saat diafragma turun).' },
    { dept: 'Bedah', name: 'McBurney, Rovsing, Psoas, & Obturator', how: 'McBurney: tekan 1/3 lateral garis SIAS–umbilikus. Rovsing: tekan dalam di LLQ. Psoas: ekstensi panggul kanan melawan tahanan. Obturator: rotasi interna panggul kanan fleksi 90°.', pos: 'Nyeri tekan/lepas di RLQ (McBurney/Rovsing +) atau nyeri saat regangan otot psoas/obturator.', meaning: 'Apendisitis akut (Psoas + mengarah ke apendiks retrosekal; Obturator + ke apendiks letak pelvik).' },
    { dept: 'Bedah', name: 'Shifting Dullness & Fluid Wave (Asites)', how: 'Shifting dullness: perkusi dari umbilikus ke lateral sampai pekak, tahan jari lalu miringkan pasien 30–60 detik dan perkusi ulang. Fluid wave: ketuk satu sisi flank sementara tangan asisten menekan garis tengah perut.', pos: 'Area pekak berubah menjadi timpani saat dimiringkan, atau terasa gelombang cairan di sisi berlawanan.', meaning: 'Asites bermakna (minimal ±500 mL cairan bebas intra-abdomen: sirosis hepatis, sindrom nefrotik, gagal jantung, keganasan).' },
    { dept: 'Bedah', name: 'Lachman & Anterior Drawer Test (Lutut)', how: 'Lachman: fleksi lutut 20–30°, fiksasi femur distal dengan satu tangan, tarik tibia proksimal ke anterior dengan tangan lain. Anterior Drawer: lutut fleksi 90°, tarik tibia ke depan.', pos: 'Translasi anterior tibia berlebihan dengan sensasi akhir lunak (soft/mushy endpoint) dibanding sisi sehat.', meaning: 'Ruptur Ligamen Krusiatum Anterior (ACL) — Lachman paling sensitif pada fase akut.' },
    { dept: 'Bedah', name: 'McMurray Test (Meniskus Lutut)', how: 'Fleksi penuh lutut, putar tungkai ke eksternal + stres valgus lalu ekstensikan perlahan (meniskus medial); ulangi dengan rotasi internal + stres varus (meniskus lateral).', pos: 'Bunyi/sensasi klik disertai nyeri di garis sendi (joint line tenderness).', meaning: 'Robekan meniskus medial atau lateral sendi lutut.' },
    { dept: 'Bedah', name: 'Modified Allen Test (Sebelum AGD Radialis)', how: 'Minta pasien mengepal erat, tekan kuat arteri radialis & ulnaris bersamaan sampai telapak pucat, buka kepalan, lalu lepaskan tekanan arteri ulnaris saja.', pos: 'Warna merah muda telapak tangan kembali dalam <5–7 detik (Allen Normal / Paten). Bila tetap pucat >10 detik = sirkulasi kolateral tidak adekuat.', meaning: 'Memastikan arteri ulnaris paten sebagai kolateral sebelum pungsi arteri radialis (AGD / arterial line).' },
    { dept: 'Neurologi', name: 'Kaku Kuduk, Kernig, & Brudzinski I/II', how: 'Kaku kuduk: fleksi pasif leher (singkirkan trauma servikal dulu!). Kernig: fleksi panggul & lutut 90° lalu luruskan lutut. Brudzinski I: fleksi pasif leher sambil amati panggul/lutut.', pos: 'Tahanan/nyeri saat ekstensi lutut >135° (Kernig +) atau fleksi involunter panggul & lutut saat leher difleksikan (Brudzinski +).', meaning: 'Tanda rangsang meningeal → curiga Meningitis (bakteri/virus/TB) atau Perdarahan Subaraknoid (SAH).' },
    { dept: 'Neurologi', name: 'Lasègue (SLR) & Patrick / Kontra-Patrick', how: 'Lasègue: angkat tungkai lurus pasif 30–70° dari tempat tidur. Patrick (FABER): letakkan tumit di atas lutut kontralateral lalu tekan lutut ke bawah perlahan.', pos: 'Nyeri tajam menjalar radikular dari bokong ke bawah lutut pada elevasi <70° (Lasègue +); nyeri pangkal paha/panggul (Patrick +).', meaning: 'Lasègue (+): kompresi radiks L4–S1 / HNP lumbal (iskialgia). Patrick (+): patologi sendi panggul/sakroiliaka.' },
    { dept: 'Neurologi', name: 'Dix-Hallpike Maneuver (BPPV)', how: 'Pasien duduk, putar kepala 45° ke satu sisi, lalu baringkan cepat dengan kepala menggantung 20° di tepi bed. Amati mata 30–60 detik.', pos: 'Vertigo berputar + nistagmus torsional/rotatoar dengan latensi 2–10 detik, berlangsung <1 menit, & melemah saat diulang (fatigable).', meaning: 'BPPV kanalis semisirkularis posterior (vertigo perifer; terapi pilihan: Epley maneuver).' },
    { dept: 'Neurologi', name: 'Refleks Patologis Babinski & Chaddock', how: 'Babinski: gores sisi lateral telapak kaki dari tumit melengkung ke medial pangkal ibu jari. Chaddock: gores kulit tepat di bawah maleolus lateral ke arah dorsolateral kaki.', pos: 'Dorsofleksi lambat ibu jari kaki disertai mekarnya jari-jari lain (fanning).', meaning: 'Lesi Upper Motor Neuron (UMN) pada traktus kortikospinalis (Stroke, cedera medula spinalis, tumor otak; normal pada bayi <1–2 tahun).' },
    { dept: 'Neurologi', name: 'Romberg Test (Keseimbangan & Propriosepsi)', how: 'Minta pasien berdiri tegak dengan kedua kaki rapat dan lengan di samping, mula-mula mata terbuka 20 detik lalu minta menutup mata (pemeriksa siap menopang!).', pos: 'Stabil saat mata terbuka, tetapi langsung bergoyang hebat/jatuh saat mata ditutup (Romberg +).', meaning: 'Ataksia sensorik (lesi kolumna dorsalis medula spinalis / neuropati proprioseptif, def. B12) atau gangguan vestibular (bila goyang sejak mata terbuka → ataksia serebelar!).' },
    { dept: 'Neurologi', name: 'Phalen & Tinel Test (Carpal Tunnel Syndrome)', how: 'Phalen: tempelkan kedua punggung tangan dengan fleksi pergelangan 90° selama 60 detik. Tinel: ketuk ringan ligamen karpal transversus di sisi volar pergelangan tangan.', pos: 'Kesemutan, baal, atau nyeri menjalar pada distribusi n. medianus (ibu jari, telunjuk, jari tengah, separuh lateral jari manis).', meaning: 'Kompresi nervus medianus di terowongan karpal → Carpal Tunnel Syndrome (CTS).' },
    { dept: 'IPD', name: 'Pengukuran JVP (5 + X cmH2O)', how: 'Baringkan pasien 30–45°, palingkan kepala sedikit ke kiri, identifikasi puncak pulsasi vena jugularis interna kanan (bifasik, tak teraba, turun saat inspirasi), ukur tinggi vertikalnya dari angulus sterni (sudut Louis).', pos: 'Tinggi pulsasi >3–4 cm di atas angulus sterni (total >8–9 cmH2O di atas atrium kanan).', meaning: 'Peningkatan tekanan vena sentral → Gagal jantung kanan/kongestif, overload cairan, tamponade jantung, perikarditis konstriktif, atau PPOK kor pulmonale.' },
    { dept: 'IPD', name: 'Hepatojugular Reflux & Pitting Edema', how: 'Tekan kuadran kanan atas abdomen konstan 10–15 detik sambil mengamati puncak JVP. Untuk pitting, tekan pretibia/maleolus medial mantap selama 5 detik.', pos: 'JVP naik >3 cm dan MENETAP selama penekanan; lekukan jari (pitting +1 s.d. +4) bertahan setelah dilepas.', meaning: 'Disfungsi ventrikel kanan / kongesti sistemik (Gagal jantung, Sindrom Nefrotik, Sirosis, PGK).' },
    { dept: 'IPD', name: 'Nyeri Ketok CVA (Costovertebral Angle)', how: 'Posisikan pasien duduk, letakkan telapak tangan kiri rata di sudut kostovertebral (iga XII + otot paraspinal), lalu ketuk punggung tangan tersebut dengan sisi ulnar kepalan tangan kanan.', pos: 'Nyeri ketok tajam terlokalisir pada sisi pinggang yang diperiksa (CVA +).', meaning: 'Inflamasi parenkim/kapsul ginjal atau distensi ureter proksimal → Pielonefritis akut atau nefrolitiasis obstruktif.' },
    { dept: 'IPD', name: 'Chvostek & Trousseau Sign (Hipokalsemia)', how: 'Chvostek: ketuk lembut n. fasialis tepat di anterior tragus telinga. Trousseau: pompa manset tensimeter 20 mmHg di atas sistolik selama 3 menit.', pos: 'Kedutan otot sudut mulut/wajah ipsilateral (Chvostek +) atau spasme karpopedal "tangan obstetrik" (Trousseau + — lebih spesifik!).', meaning: 'Iritabilitas neuromuskular akibat Hipokalsemia berat (pasca-tiroidektomi, hipoparatiroid, PGK, defisiensi vitamin D).' },
    { dept: 'Obgyn', name: 'Manuver Leopold I–IV', how: 'I: ukur TFU & raba bagian di fundus. II: raba kedua sisi abdomen (punggung vs ekstremitas). III: raba bagian terbawah di atas simfisis & goyangkan (ballottement). IV: menghadap kaki ibu, raba sejauh mana bagian terbawah masuk PAP.', pos: 'Konvergen = kepala belum masuk PAP; Divergen = kepala sudah engaged masuk PAP.', meaning: 'Menentukan usia kehamilan (TFU), letak, presentasi, posisi punggung (titik auskultasi DJJ), dan penurunan kepala janin.' },
    { dept: 'Obgyn', name: 'Pemeriksaan Dalam (VT) & Skor Bishop', how: 'Lakukan aseptik dengan 2 jari ke forniks/serviks: nilai pembukaan (0–10 cm), pendataran (%), konsistensi, posisi serviks, penurunan kepala (Hodge I–IV / Station -3 s.d. +3), serta keutuhan ketuban.', pos: 'Skor Bishop ≥8 menandakan serviks matang dan siap persalinan.', meaning: 'Menilai kemajuan kala I persalinan (fase laten vs aktif) serta memprediksi keberhasilan induksi persalinan.' },
    { dept: 'Anak', name: 'Penilaian Dehidrasi WHO & CRT', how: 'Nilai 4 pilar utama: Keadaan umum (sadar/gelisah/letargis), Mata cekung, Kemampuan minum (haus/malas minum), dan Turgor kulit perut (cubit → kembali <2 dtk vs ≥2 dtk). Cek CRT di sternum/ujung jari.', pos: '≥2 tanda berat (letargis, mata sangat cekung, malas minum, turgor sangat lambat ≥2 dtk) atau CRT >2 detik.', meaning: 'Menentukan Rencana Terapi Diare WHO: A (Tanpa dehidrasi), B (Ringan-Sedang: Oralit 75 mL/kg/3 jam), atau C (Berat: RL/NaCl 100 mL/kg IV!).' },
    { dept: 'Anak', name: 'Skor APGAR & Ballard (Neonatus)', how: 'Nilai APGAR tepat di menit ke-1 dan ke-5 (Appearance, Pulse, Grimace, Activity, Respiration; skor 0–2 per item). Lakukan Ballard (6 maturitas neuromuskular + 6 fisik) dalam 12–24 jam pertama.', pos: 'APGAR 7–10 bugar; 4–6 asfiksia sedang; 0–3 asfiksia berat (JANGAN tunggu menit ke-1 untuk mulai resusitasi bila bayi tidak bernapas!).', meaning: 'Menilai adaptasi kardiorespirasi bayi baru lahir, respons resusitasi neonatus, serta estimasi usia gestasi.' },
    { dept: 'Psikiatri', name: 'Wawancara Waham & Halusinasi (Status Mental)', how: 'Gunakan pertanyaan terbuka & empatik non-konfrontatif: "Apakah Bapak/Ibu belakangan mendengar suara saat sedang sendiri?" / "Pernahkah merasa sedang diawasi?" Uji RTA tanpa membantah langsung.', pos: 'Terdapat persepsi tanpa stimulus (halusinasi auditorik komentator/perintah) atau keyakinan salah yang tidak tergoyahkan (waham kejar/kebesaran/kontrol).', meaning: 'Membedakan gangguan psikotik (F20–F29) vs afektif dengan ciri psikotik; halusinasi perintah (command) adalah RED FLAG risiko bunuh diri/kekerasan!' },
    { dept: 'Psikiatri', name: 'MMSE (Mini-Mental State Examination)', how: 'Evaluasi 5 domain (skor maks 30): Orientasi waktu/tempat (10), Registrasi 3 kata (3), Atensi & kalkulasi 100-7 (5), Recall 3 kata (3), serta Bahasa & menyalin pentagon (9).', pos: 'Skor 24–30 normal; 18–23 gangguan kognitif ringan–sedang; ≤17 gangguan kognitif berat.', meaning: 'Skrining cepat gangguan neurokognitif (Demensia Alzheimer/Vaskular) dan pemantauan respons terapi.' },
    { dept: 'THT-KL', name: 'Tes Garpu Tala Rinne, Weber, & Schwabach', how: 'Getarkan garpu tala 512 Hz. Rinne: tempelkan pangkal di prosesus mastoideus sampai tak terdengar lalu pindahkan ke depan liang telinga. Weber: letakkan di verteks/glabela dan tanyakan sisi mana terdengar lebih keras.', pos: 'Tuli Konduktif: Rinne (-) di telinga sakit, Weber lateralisasi ke telinga SAKIT. Tuli Sensorineural (SNHL): Rinne (+) bilateral, Weber lateralisasi ke telinga SEHAT.', meaning: 'Membedakan gangguan pendengaran konduktif (serumen, OMA/OMSK, otosklerosis) vs sensorineural (presbikusis, NIHL, tuli mendadak).' },
    { dept: 'Mata', name: 'Refleks Pupil & RAPD (Swinging Flashlight)', how: 'Di ruang redup, arahkan cahaya senter bergantian cepat kiri–kanan tiap 2–3 detik sambil mengamati refleks cahaya langsung dan konsensual kedua pupil.', pos: 'Saat senter berpindah ke mata yang sakit, kedua pupil justru BERDILATASI (Marcus Gunn pupil / RAPD +).', meaning: 'Defek aferen bermakna pada nervus optikus (Neuritis Optikus, Glaukoma lanjut, CRAO) atau kerusakan retina luas.' },
    { dept: 'Mata', name: 'Tes Fluorescein Kornea (Ulkus & Erosi)', how: 'Teteskan anestesi topikal (Pantokain 0,5%), tempelkan strip kertas Fluorescein steril di forniks inferior, minta pasien berkedip, bilas ringan NaCl 0,9%, lalu sinari dengan lampu biru kobalt.', pos: 'Area defek epitel kornea berpendar hijau terang (Fluorescein +); pola bercabang dendritik khas Herpes Simpleks.', meaning: 'Mendeteksi erosi kornea, ulkus kornea bakterial/jamur, keratitis herpes (lesi dendritik), atau perforasi kornea (Seidel test +).' },
    { dept: 'Mata', name: 'Konfrontasi Lapang Pandang & Amsler Grid', how: 'Duduk berhadapan jarak 1 m, tutup 1 mata berlawanan, gerakkan jari dari perifer 4 kuadran ke sentral sambil fiksasi hidung pemeriksa. Untuk Amsler, lihat titik tengah kisi kotak-kotak pada jarak baca.', pos: 'Pasien gagal melihat jari pada salah satu kuadran/hemifield, atau garis Amsler tampak bergelombang/hilang (metamorfopsia/skotoma sentral).', meaning: 'Konfrontasi: hemianopsia bitemporal (kiasma), homonim (traktus/radiatio optika), atau tunnel vision (glaukoma). Amsler: kelainan makula (AMD/CSR).' },
    { dept: 'Mata', name: 'Tonometri Digital (Palpasi TIO) & Shadow Test', how: 'Tonometri digital: minta pasien melirik ke bawah (mata tertutup), palpasi bergantian bola mata dengan 2 jari telunjuk di atas tarsus. Shadow test: sorot senter sudut 45° dari temporal limbus.', pos: 'Bola mata terasa keras seperti kelereng/papan (TIO N+2/N+3). Shadow test (+): bayangan iris jatuh pada lensa keruh.', meaning: 'Tonometri digital keras + mata merah + halo = Glaukoma Akut Sudut Tertutup (cito!). Shadow test (+) = Katarak Imatur; (-) = Katarak Matur.' },
    { dept: 'THT-KL', name: 'Otoskopi & Cone of Light (Membran Timpani)', how: 'Tarik daun telinga ke posterosuperior (dewasa) atau posteroinferior (bayi/anak), masukkan spekulum otoskop perlahan sambil menumpu jari kelingking di pipi pasien.', pos: 'MT normal putih mutiara mengkilap dengan refleks cahaya di kuadran anteroinferior (arah jam 5 kanan / jam 7 kiri). OMA supurasi: MT hiperemis, menonjol (bulging), refleks cahaya hilang.', meaning: 'Membedakan stadium OMA (oklusi, hiperemis, supurasi, perforasi), OMSK tipe aman vs bahaya (kolesteatoma/perforasi marginal), dan serumen/benda asing.' },
    { dept: 'THT-KL', name: 'Rinoskopi Anterior & Uji Cermin Glatzel', how: 'Masukkan spekulum hidung tertutup arah sejajar dasar kavum nasi lalu buka perlahan (JANGAN menekan septum!). Uji Glatzel: letakkan cermin/spatel logam dingin di bawah nares saat ekspirasi normal.', pos: 'Konka edema pucat kebiruan/livid + sekret cair (rinitis alergi); massa pucat bertangkai tak nyeri sentuh (polip nasi); embun asimetris/hilang satu sisi pada uji Glatzel.', meaning: 'Evaluasi obstruksi nasi, deviasi septum, sumber epistaksis anterior (pleksus Kiesselbach), rinitis alergi, dan sinusitis/polip nasi.' },
    { dept: 'THT-KL', name: 'Tes Keseimbangan & Manuver Epley (BPPV)', how: 'Setelah Dix-Hallpike positif pada sisi lesi: putar kepala 90° ke sisi sehat (tahan 30 dtk) → miringkan badan & kepala 90° lagi menghadap lantai (tahan 30 dtk) → dudukkan pasien perlahan.', pos: 'Nistagmus mereda dan vertigo posisional membaik segera setelah reposisi kanalit selesai.', meaning: 'Terapi definitif (canalith repositioning) untuk BPPV kanalis semisirkularis posterior tanpa perlu obat jangka panjang.' },
    { dept: 'Kulit', name: 'Nikolsky Sign (Epidermolisis / Akantolisis)', how: 'Berikan tekanan geser lateral lembut dengan ibu jari pada kulit tampak normal di tepi bula atau pada bula kendur.', pos: 'Epidermis bagian atas mudah terkelupas/tergeser meninggalkan dasar erosi merah basah (Nikolsky +).', meaning: 'Pemfigus Vulgaris, SJS/TEN (Sindrom Stevens-Johnson / Nekrolisis Epidermal Toksik), atau SSSS (Staphylococcal Scalded Skin Syndrome); NEGATIF pada Pemfigoid Bulosa!' },
    { dept: 'Kulit', name: 'Auspitz Sign & Fenomena Tetesan Lilin (Psoriasis)', how: 'Gores perlahan skuama berlapis pada plak eritematosa menggunakan ujung kaca objek/kuret tumpul hingga lapisan skuama terkelupas.', pos: 'Skuama berubah putih keruh seperti lilin digores (Karsvlek/tetesan lilin +), lalu setelah skuama habis muncul bintik-bintik perdarahan pin-point (Auspitz +).', meaning: 'Tanda patognomonik Psoriasis Vulgaris (parakeratosis + pemanjangan papila dermis yang superfisial).' },
    { dept: 'Kulit', name: 'Fenomena Koebner (Isomorphic Response)', how: 'Inspeksi area kulit yang pernah mengalami trauma ringan (garis garukan, bekas luka, gesekan ikat pinggang/jam tangan).', pos: 'Muncul lesi kulit baru yang identik dengan penyakit primer tepat mengikuti garis trauma/garukan.', meaning: 'Khas pada Psoriasis Vulgaris, Liken Planus, Vitiligo, dan Veruka/Moluskum (pseudo-Koebner).' },
    { dept: 'Kulit', name: 'Diaskopi (Penekanan Kaca Objek Transparan)', how: 'Tekan lesi kulit kemerahan/keunguan dengan kaca objek transparan secara merata sambil mengamati perubahan warna lesi di bawah kaca.', pos: 'Memucat (blanching): vasodilatasi/eritema inflamasi. TIDAK memucat (non-blanching): ekstravasasi eritrosit (petekie/purpura). Warna "apple-jelly" kecokelatan: granuloma.', meaning: 'Membedakan ruam eritema biasa vs purpura/petekie (DBD, ITP, vaskulitis, meningokoksemia — non-blanching!) serta lupus vulgaris.' },
    { dept: 'Kulit', name: 'Darier Sign (Mastositosis / Urtikaria Pigmentosa)', how: 'Gores lembut makula/papul hiperpigmentasi kecokelatan dengan ujung tumpul spatel kayu/pena, lalu observasi selama 2–5 menit.', pos: 'Lesi langsung membengkak membentuk urtika (wheal) eritematosa yang gatal tepat pada area yang digores.', meaning: 'Degranulasi sel mast dermal lokal → khas Urtikaria Pigmentosa / Mastositosis Kutaneus.' },
    { dept: 'Kulit', name: 'Tes Sensibilitas & Palpasi Saraf Tepi (Morbus Hansen / Kusta)', how: 'Uji raba halus (ujung kapas), nyeri (jarum tumpul/tajam), & suhu pada bercak hipopigmentasi dengan mata pasien tertutup. Palpasi N. ulnaris (sulkus epitroklear), N. aurikularis magnus, N. peroneus komunis, & N. tibialis posterior.', pos: 'Bercak hipopigmentasi/eritematosa MATI RASA (anestesi/hipestesi) disertai penebalan/nyeri saraf tepi.', meaning: 'Dua dari 3 Tanda Kardinal Kusta WHO (1. Bercak mati rasa, 2. Penebalan saraf tepi + gangguan fungsi, 3. BTA slit-skin smear positif) → terapi MDT PB/MB!' },
    { dept: 'Anak', name: 'Refleks Primitif Neonatus (Moro, Rooting, Grasp & Tonic Neck)', how: 'Moro: topang kepala-bahu lalu turunkan mendadak ~2–3 cm secara aman. Rooting: sentuh lembut sudut bibir. Palmar Grasp: letakkan jari di telapak tangan bayi.', pos: 'Moro normal: abduksi-ekstensi lengan simetris diikuti aduksi memeluk (menghilang usia 4–6 bln). Asimetris = fraktur klavikula atau cedera pleksus brakialis (Erb/Klumpke)!', meaning: 'Evaluasi integritas SSP & saraf tepi neonatus; menetap >6 bln mengarah pada gangguan perkembangan neurologis (CP).' },
    { dept: 'Anak', name: 'Penilaian Derajat Dehidrasi WHO (Turgor, Mata & Minum)', how: 'Nilai 4 tanda kunci: (1) Keadaan umum (gelisah/rewel vs letargis/tidak sadar), (2) Mata cekung, (3) Haus/malas minum, (4) Cubit kulit abdomen lateral umbilikus (turgor kembali cepat, lambat, atau sangat lambat ≥2 detik).', pos: '≥2 tanda berat (letargis, mata cekung, malas/tak bisa minum, turgor ≥2 dtk) = Dehidrasi Berat (Rencana Terapi C · RL/NaCl IV cito!).', meaning: 'Menentukan Rencana Terapi Diare Anak WHO/IDAI (A = oralit rumah, B = 75 mL/kg/3 jam, C = resusitasi IV 100 mL/kg).' },
    { dept: 'Anak', name: 'Skrining Perkembangan KPSP / Denver II (4 Sektor)', how: 'Nilai 4 domain perkembangan sesuai usia kronologis (koreksi prematuritas hingga usia 2 tahun): Motorik Kasar, Motorik Halus, Bicara-Bahasa, dan Personal-Sosial.', pos: 'KPSP skor 9–10 = Sesuai (S); 7–8 = Meragukan (M · stimulasi intensif & evaluasi 2 mgg); ≤6 = Penyimpangan (P · rujuk klinik tumbuh kembang!).', meaning: 'Deteksi dini global developmental delay, keterlambatan bicara (speech delay), dan gangguan spektrum autisme (M-CHAT-R).' },
    { dept: 'Anak', name: 'Penilaian New Ballard Score & Skor APGAR Neonatus', how: 'APGAR dinilai menit ke-1 & ke-5 (Appearance, Pulse, Grimace, Activity, Respiration; skor 0–10). Ballard menilai 6 maturitas neuromuskular (postur, square window, recoil, popliteal, scarf, heel-to-ear) + 6 maturitas fisik.', pos: 'APGAR <7 menit-1 = asfiksia (mulai resusitasi NRP tanpa menunggu nilai APGAR!). Ballard menentukan taksiran usia gestasi objektif (20–44 minggu).', meaning: 'Menilai adaptasi ekstrauterin bayi baru lahir serta klasifikasi prematur/aterm dan KMK/SMK/BMK (kurva Lubchenco/Fenton).' },
    { dept: 'Obgyn', name: 'Manuver Leopold I–IV (Pemeriksaan Obstetri Abdomen)', how: 'Leopold I: ukur TFU & raba bagian janin di fundus. II: raba punggung (keras datar) vs ekstremitas (kecil-kecil) di sisi kanan-kiri. III: pegang bagian terbawah di atas simfisis (goyang/masih bebas?). IV: menghadap kaki ibu, nilai konvergen/divergen penurunan kepala.', pos: 'Presentasi kepala normal: bokong di fundus, punggung satu sisi, kepala keras melenting di bawah; divergen pada Leopold IV = kepala sudah masuk PAP (engaged).', meaning: 'Menentukan letak, presentasi, posisi punggung (lokasi terbaik dengar DJJ!), taksiran berat janin (Johnson-Toshach), dan penurunan kepala.' },
    { dept: 'Obgyn', name: 'Pemeriksaan Dalam (VT) & Skor Bishop Induksi', how: 'Dengan handscoon steril & aseptik, nilai 5 komponen serviks: Dilatasi (cm), Pendataran/Effacement (%), Stasiun kepala (-3 s/d +3 terhadap spina iskiadika), Konsistensi, dan Posisi serviks (posterior/tengah/anterior).', pos: 'Skor Bishop ≥8 = serviks matang (favorable, peluang induksi berhasil tinggi); ≤5 = serviks belum matang (perlu pematangan serviks / Misoprostol/Foley).', meaning: 'Menilai fase persalinan (laten vs aktif), penurunan kepala (Hodge I–IV), dan kelayakan induksi persalinan. KONTRAINDIKASI VT bila dicurigai Plasenta Previa!' },
    { dept: 'Obgyn', name: 'Tes Lakmus (Nitrazin) & Ferning Test (KPD / PROM)', how: 'Pasang spekulum steril (hindari VT berulang!), inspeksi genangan cairan di forniks posterior (pooling + / Valsalva), sentuhkan kertas lakmus merah (atau kertas nitrazin) pada cairan tersebut dan buat apusan kering di kaca objek.', pos: 'Lakmus merah berubah BIRU (pH basa 7.0–7.5 cairan ketuban; normal vagina asam pH 4.5–5.5) + gambaran daun pakis (arborization/ferning +) di mikroskop.', meaning: 'Konfirmasi Ketuban Pecah Dini (KPD/PROM/PPROM) → tentukan usia gestasi (steroid pematangan paru + eritromisin bila <34 mgg; induksi/profilaksis bila ≥37 mgg).' },
    { dept: 'Psikiatri', name: 'Penilaian Cepat PANSS-EC (Gaduh Gelisah Akut IGD)', how: 'Observasi & wawancara singkat 5 butir (skor 1–7 per item, total 5–35): P4 Gaduh-gelisah (Excitement), P7 Permusuhan (Hostility), G4 Ketegangan (Tension), G8 Ketidakkooperatifan (Uncooperativeness), G14 Pengendalian impuls buruk.', pos: 'Skor ≥15–20 atau ≥4 pada salah satu item dengan bahaya agresi/cedera → indikasi tata laksana agitasi akut (de-eskalasi verbal → farmakoterapi IM bila gagal).', meaning: 'Skor objektif baku IGD Psikiatri untuk memantau respons injeksi anti-agitasi (Haloperidol + Lorazepam/Diazepam atau Olanzapin IM) tiap 30–60 menit.' },
    { dept: 'Psikiatri', name: 'Skrining Risiko Bunuh Diri (SAD PERSONS & Columbia)', how: 'Tanyakan secara empatik & langsung (tidak memicu ide bunuh diri!): pikiran ingin mati, rencana spesifik, akses alat/metode, riwayat percobaan sebelumnya, dukungan sosial, serta faktor SAD PERSONS (Sex pria, Age, Depression, Previous attempt, Ethanol, Rational thinking loss, Social support lacking, Organized plan, No spouse, Sickness).', pos: 'Ada rencana spesifik + niat/akses alat, riwayat percobaan berat, atau skor SAD PERSONS ≥7–10 = RISIKO TINGGI → RAWAT INAP psikiatri + observasi ketat 1:1!', meaning: 'Wajib dilakukan pada setiap pasien depresi berat, psikosis dengan halusinasi komando, atau percobaan menyakiti diri di IGD.' },
    { dept: 'Psikiatri', name: 'Uji Tilikan (Insight Grade 1–6) & Daya Nilai Realitas (RTA)', how: 'Tanyakan pemahaman pasien tentang mengapa ia dibawa berobat, apakah merasa sakit, dan apakah ia bersedia minum obat. Nilai apakah terdapat waham menetap atau halusinasi yang dianggap nyata.', pos: 'Tilikan Derajat 1 (menyangkal total sakit) hingga 6 (tilikan emosional sejati); RTA terganggu (waham/halusinasi) = gangguan psikotik (Skizofrenia, Psikotik Akut, Mania Psikotik).', meaning: 'Menentukan klasifikasi psikotik vs non-psikotik, kepatuhan terapi, kebutuhan edukasi keluarga, serta evaluasi kapasitas persetujuan tindakan.' }
  ];

  const CRANIAL_NERVES_12 = [
    { num: 'CN I', name: 'Olfaktorius', fn: 'Sensorik khusus (penghidu)', how: 'Minta pasien menutup mata, tutup satu lubang hidung, dekatkan bau non-iritan (kopi, vanili, sabun — JANGAN amonia!). Uji kedua sisi.', pos: 'Anosmia / hiposmia unilateral atau bilateral.', meaning: 'Trauma kribiformis/basis kranii, infeksi saluran napas atas/COVID-19, meningioma sulkus olfaktorius (Foster-Kennedy), atau gejala awal Parkinson.' },
    { num: 'CN II', name: 'Optikus', fn: 'Sensorik khusus (penglihatan & aferen pupil)', how: 'Uji ketajaman visus (Snellen/hitung jari), lapang pandang konfrontasi 4 kuadran, refleks cahaya langsung/konsensual (RAPD), dan funduskopi.', pos: 'Penurunan visus, hemianopsia bitemporal/homonim, RAPD (+), atau papiledema.', meaning: 'Lesi retina/nervus optikus (neuritis optik, glaukoma), kiasma (adenoma hipofisis → bitemporal), atau peningkatan TIK (papiledema).' },
    { num: 'CN III', name: 'Okulomotorius', fn: 'Motorik gerak mata (kecuali LR6, SO4), levator palpebra, & parasimpatis konstriksi pupil', how: 'Periksa celah kelopak mata (ptosis), ukuran & refleks pupil, serta gerak bola mata mengikuti huruf "H" (atas, bawah, medial).', pos: 'Ptosis berat, posisi mata "down and out", dan midriasis pupil yang tidak bereaksi cahaya.', meaning: 'Palsy CN III dengan pupil midriasis = RED FLAG kompresi eksternal (Aneurisma A. Komunikans Posterior / Herniasi Unkal!); pupil normal = iskemia mikrovaskular (DM/HT).' },
    { num: 'CN IV', name: 'Troklearis', fn: 'Motorik m. obliquus superior (depresi mata saat aduksi)', how: 'Minta pasien melirik ke arah medial-bawah (melihat ujung hidung/turun tangga) mengikuti jari pemeriksa.', pos: 'Diplopia vertikal memburuk saat melihat ke bawah-dalam (turun tangga/membaca); pasien memiringkan kepala ke sisi SEHAT (head tilt).', meaning: 'Palsy n. troklearis akibat trauma kepala tertutup (sering tersering!) atau neuropati mikrovaskular DM.' },
    { num: 'CN V', name: 'Trigeminus', fn: 'Sensorik wajah (V1 Oftalmik, V2 Maksila, V3 Mandibula) + Motorik otot kunyah (masseter/temporalis)', how: 'Uji raba halus & nyeri tajam simetris di dahi (V1), pipi (V2), dagu (V3); raba kontraksi m. masseter saat menggigit; uji refleks kornea (aferen V1).', pos: 'Hipestesia distribusi V1–V3, nyeri tajam seperti tersengat listrik di pipi/rahang, atau deviasi rahang ke sisi lemah saat membuka mulut.', meaning: 'Neuralgia trigeminal, Herpes Zoster Oftalmikus (V1 — Hutchinson sign!), atau lesi batang otak pons/CPA.' },
    { num: 'CN VI', name: 'Abdusens', fn: 'Motorik m. rektus lateral (abduksi bola mata)', how: 'Minta pasien melirik jauh ke samping kiri dan kanan tanpa menggerakkan kepala.', pos: 'Mata tidak mampu melirik ke lateral (esotropia) disertai diplopia horizontal saat melihat ke sisi lesi.', meaning: 'Peningkatan TIK (false localizing sign karena jalur CN VI panjang!), sinus kavernosus, trauma, atau DM.' },
    { num: 'CN VII', name: 'Fasialis', fn: 'Motorik ekspresi wajah, pengecapan 2/3 anterior lidah, & sekresi lakrimal/saliva', how: 'Minta pasien mengerutkan dahi/angkat alis, menutup mata rapat melawan tahanan, menggembungkan pipi, dan tersenyum memperlihatkan gigi.', pos: 'Sentral (UMN): HANYA wajah bagian bawah lumpuh, DAHI MASIH BISA BERKERUT. Perifer (LMN): SELURUH separuh wajah (dahi + mata tak bisa tutup/lagoftalmos + sudut mulut jatuh) lumpuh.', meaning: 'Membedakan Stroke hemisfer kontralateral (CN VII Sentral) vs Bell\'s Palsy / otitis / tumor parotis (CN VII Perifer)!' },
    { num: 'CN VIII', name: 'Vestibulokoklearis', fn: 'Pendengaran (koklear) & keseimbangan (vestibular)', how: 'Uji bisik/gesek jari di kedua telinga, tes garpu tala Rinne & Weber (512 Hz), serta amati nistagmus/keseimbangan (Dix-Hallpike).', pos: 'Tuli sensorineural (Rinne +, Weber ke sisi sehat), tinitus, vertigo, atau nistagmus.', meaning: 'Tuli mendadak (SSNHL), Neuroma Akustik (Schwannoma vestibular), Penyakit Meniere, BPPV, atau labirinitis.' },
    { num: 'CN IX', name: 'Glosofaringeus', fn: 'Sensorik faring & pengecapan 1/3 posterior lidah, aferen refleks muntah, & kelenjar parotis', how: 'Uji refleks muntah (sentuh ringan dinding faring posterior kiri & kanan dengan spatel kayu steril) dan tanyakan sensasi menelan / nyeri tajam paroksismal di pangkal lidah/tonsil.', pos: 'Hilangnya sensasi faring atau hilangnya aferen refleks muntah sisi lesi (uvula tidak terangkat saat sisi tersebut disentuh).', meaning: 'Lesi medula lateral (Sindrom Wallenberg), neuralgia glosofaringeus, atau massa foramen jugulare (sindrom Vernet bersama CN X & XI).' },
    { num: 'CN X', name: 'Vagus', fn: 'Motorik palatum mole, faring, laring (pita suara), eferen refleks muntah, & parasimpatis torakoabdominal', how: 'Minta pasien membuka mulut & berkata "Aaaah" sambil amati elevasi palatum mole dan posisi uvula; nilai kualitas suara (serak/disfonia, suara sengau) dan refleks batuk.', pos: 'Palatum mole sisi lesi tertinggal/tidak terangkat, uvula tertarik/deviasi ke sisi SEHAT, suara serak (paresis pita suara), atau disfagia/tersedak cairan.', meaning: 'Lesi bulbar/medula oblongata, cedera n. laringeus rekurens pasca-tiroidektomi, aneurisma arkus aorta, atau miastenia gravis / GBS.' },
    { num: 'CN XI', name: 'Aksesorius', fn: 'Motorik m. trapezius & m. sternokleidomastoideus (SCM)', how: 'Minta pasien mengangkat kedua bahu melawan tahanan tangan pemeriksa (trapezius) dan menolehkan kepala ke kiri/kanan melawan tahanan pipi (SCM kontralateral!).', pos: 'Bahu ipsilateral jatuh/lemah dan kelemahan memutar kepala ke sisi berlawanan.', meaning: 'Cedera iatrogenik saat biopsi kelenjar leher posterior, trauma leher, atau lesi foramen jugulare.' },
    { num: 'CN XII', name: 'Hipoglosus', fn: 'Motorik intrinsik & ekstrinsik lidah', how: 'Amati lidah saat istirahat di dasar mulut (atrofi/fasikulasi?), lalu minta pasien menjulurkan lidah lurus ke depan dan mendorong pipi dari dalam.', pos: 'Lidah berdeviasi ke sisi LESI ("licks the lesion") disertai atrofi & fasikulasi pada lesi LMN.', meaning: 'Lesi nervus hipoglosus/medula medial (Stroke arteri spinalis anterior), ALS, atau trauma leher.' }
  ];

  const PROCEDURES = [
    { id: 'pr_iv', title: 'Pemasangan Infus Perifer (IV Line)', tools: 'Abocath (18G–22G dewasa / 24G anak), infus set + cairan RL/NaCl, tourniquet, kapas alkohol 70%, kasa steril, plester/Tegaderm, handscoon, bengkok, safety box.',
      steps: ['Informed consent & cuci tangan, isi selang infus pastikan bebas gelembung udara.', 'Pasang tourniquet 10–15 cm proksimal vena distal (dorsum manus/antebrakii), desinfeksi sirkuler.', 'Tusuk bevel menghadap ke atas sudut 15–30° sampai tampak flashback darah → turunkan sudut, dorong kateter plastik, tarik mandrin sambil tekan proksimal ujung kateter.', 'Lepas tourniquet, sambungkan selang infus, cek tetesan lancar & tidak bengkak (infiltrasi), fiksasi rapi & tulis tanggal/jam pasang.'] },
    { id: 'pr_cat', title: 'Pemasangan Kateter Urine (Foley)', tools: 'Foley catheter (16–18F dewasa), urine bag, spuit 10 mL + aquabides steril (JANGAN NaCl!), gel lidokain 2% steril, kasa + povidone iodine, handscoon steril, duk lubang.',
      steps: ['Informed consent, posisikan pasien, cuci tangan & pakai handscoon steril (singkirkan ruptur uretra: darah OUE, hematoma skrotum, high-riding prostate!).', 'Desinfeksi meatus uretra, masukkan gel lidokain (pria: 10 mL, tunggu 2–3 mnt) dan lumasi ujung kateter.', 'Masukkan kateter perlahan (pria: tegakkan penis 90° lalu turunkan saat lewat pars bulbosa) hingga pangkal Y & keluar urin lancar.', 'Kembangkan balon dengan 10 mL aquabides steril, tarik perlahan sampai terasa tahanan di leher kandung kemih, sambungkan urine bag & fiksasi.'] },
    { id: 'pr_ngt', title: 'Pemasangan NGT (Nasogastric Tube)', tools: 'Selang NGT (14–18F dewasa), gel lubrikan, spuit 50 mL catheter-tip, stetoskop, plester kupu-kupu, gelas air + sedotan (bila sadar), handscoon.',
      steps: ['Singkirkan fraktur basis kranii (raccoon eyes, Battle sign, otore/rinore)! Ukur panjang NEX (Nose → Earlobe → Processus Xiphoideus) + tandai.', 'Posisikan semi-Fowler, lumasi ujung NGT, masukkan sejajar dasar rongga hidung (bukan ke atas!).', 'Saat terasa di faring, minta pasien fleksi leher sedikit & menelan air sedikit-sedikit sambil dorong perlahan hingga tanda.', 'Konfirmasi posisi: aspirasi cairan lambung (cek pH) + auskultasi epigastrium saat dorong 20–30 mL udara ("whoosh"), lalu fiksasi di hidung.'] },
    { id: 'pr_hecting', title: 'Penjahitan Luka Sederhana (Hecting)', tools: 'Minor surgery set (needle holder, pinset sirurgis, gunting benang), benang (Nylon/Silk 3-0/4-0 kulit, 5-0 wajah), lidokain 1–2% + spuit 3 mL, NaCl 0.9% irigasi, duk lubang, handscoon steril.',
      steps: ['Nilai luka (bersih/kotor, kedalaman, neurovaskular distal, tendon). Irigasi melimpah dengan NaCl 0.9% steril + debridemen jaringan mati.', 'Anestesi infiltrasi Lidokain di tepi luka (aspirasi dulu cegah masuk pembuluh darah; maks 4.5 mg/kg tanpa epinefrin).', 'Jahit simple interrupted: jarum masuk tegak lurus 90° jarak ~3–5 mm dari tepi luka, simpul diletakkan di SAMPING garis luka (eversi tepi luka).', 'Bersihkan, beri salep antibiotik/kasa steril, cek status vaksinasi Tetanus (TT/TIG) & edukasi jadwal angkat jahitan (wajah 5 hr, tubuh/ekstremitas 7–10 hr, sendi 10–14 hr).'] },
    { id: 'pr_ekg', title: 'Perekaman EKG 12-Lead Standar', tools: 'Mesin EKG + kertas kalibrasi (25 mm/dtk, 10 mm/mV), 4 elektroda ekstremitas (RA merah, LA kuning, LL hijau, RL hitam), 6 elektroda prekordial V1–V6, gel EKG, tisu.',
      steps: ['Buka logam/jam/HP, baringkan pasien tenang & rileks (cegah artefak tremor).', 'Pasang lead ekstremitas: RA (merah kanan atas), LA (kuning kiri atas), LL (hijau kiri bawah), RL (hitam kanan bawah — ground).', 'Pasang prekordial akurat: V1 (ICS 4 parasternal kanan), V2 (ICS 4 parasternal kiri), V4 (ICS 5 midklavikula kiri), V3 (tengah V2–V4), V5 (sejajar V4 aksila anterior), V6 (sejajar V4 midaksila).', 'Pastikan kalibrasi 25 mm/dtk & 10 mm/mV, rekam, tulis inisial pasien + tanggal/jam + keluhan saat rekam!'] },
    { id: 'pr_neb', title: 'Nebulisasi & Terapi Oksigen Bertahap', tools: 'Masker nebulizer + kompresor/O2, cairan obat (Salbutamol 2.5 mg / Ipratropium / Budesonide + NaCl 0.9% total 3–4 mL), nasal kanul / simple mask / NRM.',
      steps: ['Posisikan pasien duduk tegak, ukur RR, SpO2, & auskultasi wheezing sebelum tindakan.', 'Masukkan obat ke wadah nebulizer (volume 3–4 mL), atur aliran O2 6–8 L/mnt hingga uap keluar optimal, hirup tenang 10–15 menit.', 'Panduan aliran O2: Nasal Kanul 1–6 L/mnt (FiO2 24–44%), Simple Mask 6–10 L/mnt (40–60%), NRM 10–15 L/mnt (80–95%; wajib kembangkan kantong reservoir dulu!).', 'Evaluasi ulang SpO2, RR, suara napas, & HR pasca-nebulisasi.'] },
    { id: 'pr_agd', title: 'Punksi AGD Arteri Radialis', tools: 'Spuit AGD pre-heparinized (atau spuit 3 mL dibilas heparin 0.1 mL) + jarum 23G–25G, kapas alkohol 70%, kasa steril, plester, handscoon, kantong es/wadah kirim lab.',
      steps: ['Lakukan Modified Allen Test terlebih dahulu — pastikan arteri ulnaris paten (<5–7 detik) sebelum menusuk a. radialis!', 'Ekstensikan pergelangan tangan 30° di atas gulungan handuk, palpasi pulsasi a. radialis dengan 2 jari, desinfeksi aseptik.', 'Tusuk bevel ke atas sudut 30–45° berlawanan arah aliran hingga darah merah terang mengisi spuit secara pulsatil (1–2 mL).', 'Tarik jarum, tekan kuat lokasi tusukan minimal 5 menit (10–15 mnt bila antikoagulan), keluarkan gelembung udara, tutup rapat, & kirim segera (<15 menit) dengan catatan FiO2 & suhu!'] },
    { id: 'pr_inj', title: 'Injeksi IM / SC / IV & Skin Test Antibiotik', tools: 'Spuit 1 mL (skin test/SC) & 3–5 mL (IM/IV), jarum 26G–27G (IC/SC) & 21G–23G (IM), obat + pelarut aquabides/NaCl, kapas alkohol, pulpen penanda lingkaran, spuit adrenalin siaga.',
      steps: ['Terapkan prinsip 6 Benar (pasien, obat, dosis, rute, waktu, dokumentasi) & cek riwayat alergi obat.', 'Skin Test (Intrakutan): encerkan antibiotik (mis. Ceftriaxone 1:100), suntik 0.1 mL sudut 10–15° di volar lengan bawah sampai terbentuk indurasi/wheal 3–5 mm, lingkari & baca 15 menit (positif bila indurasi melebar >5 mm + eritema/gatal).', 'Subkutan (insulin/heparin): sudut 45–90° cubit kulit abdomen/deltoid. Intramuskular (deltoid/vastus lateralis/ventrogluteal): sudut 90°, aspirasi singkat, injeksi perlahan.', 'Jangan recap jarum (buang langsung ke safety box), observasi reaksi alergi/anafilaksis 15–30 menit.'] },
    { id: 'pr_tampon', title: 'Tampon Hidung Anterior (Epistaksis)', tools: 'Lampu kepala, spekulum hidung Killian, pinset bayonet, kasa pita steril (tampon boorzalf / vaselin + epinefrin 1:10.000 + lidokain 2%), suction, bengkok, handscoon.',
      steps: ['Amankan ABC & cek TD (hipertensi emergensi sering memicu epistaksis!). Posisikan duduk condong ke depan, pencet cuping hidung (Trotter) 10–15 menit terlebih dulu.', 'Bersihkan bekuan darah dengan suction/tiup pelan, pasang kapas dekongestan + lidokain 5–10 mnt untuk identifikasi sumber perdarahan (Pleksus Kiesselbach anterior vs posterior).', 'Susun kasa pita berlapis-lapis seperti akordeon dari dasar rongga hidung ke atas (bukan didorong menggumpal!) menggunakan pinset bayonet & spekulum.', 'Periksa orofaring (pastikan tidak ada darah menetes ke tenggorokan = curiga epistaksis posterior!), pasang plester penahan di vestibulum, beri antibiotik profilaksis & jadwal lepas tampon 48 jam.'] },
    { id: 'pr_serumen', title: 'Irigasi Telinga & Ekstraksi Serumen', tools: 'Lampu kepala, otoskop, spuit irigasi 50 mL/logam + air hangat 37°C, bengkok ginjal, handuk pelindung, cerumen hook/sendok serumen, kapas lidi, tetes pelunak (karbogliserin 10%).',
      steps: ['WAJIB otoskopi dulu: pastikan TIDAK ada perforasi membran timpani, riwayat OMSK/operasi telinga, atau benda asing organik higroskopis (kacang/biji) — kontraindikasi irigasi!', 'Bila serumen keras/impaksi padat, lunakkan dulu dengan tetes karbogliserin 10% 3×3 tetes selama 3 hari.', 'Tarik daun telinga ke posterosuperior (dewasa) atau posteroinferior (anak), arahkan semprotan air hangat 37°C ke dinding posterosuperior liang telinga (JANGAN lurus ke gendang telinga!).', 'Periksa ulang liang telinga & membran timpani dengan otoskop, keringkan liang telinga, & pantau pusing/vertigo kalorik.'] },
    { id: 'pr_nrp', title: 'Resusitasi Neonatus (NRP · Golden Minute)', tools: 'Infant warmer, handuk hangat, suction bulb/kateter, T-piece resuscitator / Balon Sungkup (Ambu bag neonatus) + O2 blender, pulse oksimeter pre-duktal (tangan kanan), laringoskop bilah lurus 0/00 + ETT 2.5–3.5.',
      steps: ['Detik 0–30 (Langkah Awal): hangatkan, keringkan, posisikan kepala semi-ekstensi (sniffing), bersihkan jalan napas bila perlu, stimulasi taktil punggung/telapak kaki.', 'Detik 30–60: evaluasi napas & LDJ (laju denyut jantung). Bila apnea/megap-megap atau LDJ <100 x/mnt → MULAI VTP (Ventilasi Tekanan Positif) 40–60 x/mnt dengan udara ruangan (21% bayi cukup bulan; 21–30% prematur) dalam Golden Minute!', 'Bila setelah 15 dtk VTP dada tidak mengembang → koreksi MR. SOPA (Mask, Reposition, Suction, Open mouth, Pressure, Alternative airway/ETT).', 'Bila setelah 30 dtk VTP efektif LDJ tetap <60 x/mnt → Kompresi Dada (teknik 2 ibu jari, rasio 3:1 dengan VTP, FiO2 100%) + siapkan Epinefrin IV 0.01–0.03 mg/kg (1:10.000) via vena umbilikalis.'] },
    { id: 'pr_apn', title: 'Asuhan Persalinan Normal (APN · 4 Kala)', tools: 'Partus set steril (2 klem Kelly, gunting episiotomi, gunting tali pusat, ½ Kocher, kasa, penjepit tali pusat), oksitosin 10 IU + spuit 3 mL, APD lengkap, handuk hangat bayi, doppler/Laennec.',
      steps: ['Kala I: pantau kemajuan persalinan (pembukaan, penurunan kepala, his, DJJ, TTV) di Partograf WHO; pastikan tidak melewati garis waspada/bertindak.', 'Kala II (pembukaan lengkap 10 cm): pimpin meneran saat his, tahan perineum (manuver Ritgen) saat crowning, cek lilitan tali pusat, tunggu putaran paksi luar, lahirkan bahu anterior-posterior lalu sanggah-susur badan bayi.', 'Kala III (MAK III — cegah HPP!): cek janin tunggal → suntik Oksitosin 10 IU IM paha lateral dalam 1 menit → PTT (Peregangan Tali Pusat Terkendali) sambil dorso-kranial uterus → lahirkan plasenta + cek kelengkapan kotiledon & selaput + masase fundus 15 detik!', 'Kala IV (2 jam pascapersalinan): evaluasi laserasi jalan lahir/hecting, kontraksi uterus, perdarahan, kandung kemih, & TTV tiap 15 mnt (jam 1) dan tiap 30 mnt (jam 2) + IMD 1 jam.'] }
  ];

  /* ── PERSISTENT STORAGE (CODE CHECKS + PROCEDURE CHECKS) ────────────── */
  const BEDSIDE_LS_KEY = 'clined_coass_bedside_v1';
  function readBedsideStore() {
    try {
      const raw = window.localStorage?.getItem(BEDSIDE_LS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch { return {}; }
  }
  function saveBedsideStore() {
    try {
      window.localStorage?.setItem(BEDSIDE_LS_KEY, JSON.stringify({
        codeChecks: ui.codeChecks,
        procChecks: ui.procChecks,
        updatedAt: Date.now()
      }));
      (window.CLINED_ONLINE_SYNC?.markDirty || window.CLINED_ONLINE_SYNC?.schedulePush)?.();
    } catch {}
  }

  /* ── LOCAL UI STATE ─────────────────────────────────────────────────── */
  const _savedBed = readBedsideStore();
  const ui = {
    pumpPreset: 'ne',
    pumpOut: '',
    scoreTab: 'egfr', // 'egfr' | 'qsofa' | 'news2' | 'alvarado' | 'centor' | 'apgar' | 'bishop' | 'hasbled' | 'heart' | 'nihss' | 'panss'
    scoreOut: '',
    transfuseOut: '',
    selectedDrugs: [],

    labTab: 'agd', // 'agd' | 'hemato' | 'organs'
    labOut: '',

    codeSelected: 'cc_arrest',
    codeChecks: (_savedBed.codeChecks && typeof _savedBed.codeChecks === 'object') ? { ..._savedBed.codeChecks } : {},
    codeTimerSec: 120,
    codeTimerId: null,

    atlasTab: 'pf', // 'ausc' | 'pf' | 'cn12' | 'proc'
    atlasDept: 'ALL',
    atlasQuery: '',
    atlasRecall: false,
    atlasRevealed: {},
    procChecks: (_savedBed.procChecks && typeof _savedBed.procChecks === 'object') ? { ..._savedBed.procChecks } : {},

    forms: {
      pump: { weightKg: '60', doseVal: '0.1', amt: '4', totalMl: '50' },
      egfr: { scr: '1.4', age: '55', sex: 'M' },
      qsofa: { rr: false, ment: false, sbp: false },
      news2: { rr: '22', spo2: '94', spo2Scale: '1', sbp: '105', hr: '104', temp: '38.2', avpu: '0' },
      alvarado: { m: false, a: false, n: false, t: false, r: false, e: false, l: false, s: false },
      centor: { fev: false, nocough: false, node: false, tonsil: false, age: '1' },
      apgar: { a: '2', p: '2', g: '2', act: '2', r: '2' },
      bishop: { dil: '1', eff: '1', sta: '1', cons: '1', pos: '1' },
      hasbled: { h: false, renal: false, liver: false, s: false, b: false, l: false, e: false, d1: false, d2: false },
      heart: { hist: '1', ecg: '1', age: '1', risk: '1', trop: '0' },
      nihss: { loc: '0', locQ: '0', locC: '0', gaze: '0', vis: '0', face: '1', armL: '2', armR: '0', legL: '1', legR: '0', ataxia: '0', sens: '0', lang: '1', dys: '0', neglect: '0' },
      wellsdvt: { cancer: false, paral: false, bed: false, tend: false, leg: false, calf: false, pit: false, collat: false, prev: false, alt: false },
      perc: { age50: false, hr100: false, spo2: false, hemo: false, estro: false, surg: false, prev: false, leg: false },
      meld: { bili: '2.2', inr: '1.6', cr: '1.5', na: '132', hd: false },
      gbs: { ur: '45', hb: '9.5', sex: 'M', sbp: '105', hr100: true, melena: true, syncope: false, liver: false, hf: false },
      panss: { p4: '3', p7: '3', g4: '3', g8: '3', g14: '3' },
      transfuse: { prod: 'prc', kg: '60', hbNow: '6.8', hbTarget: '10', be: '-10', neoDay: '1', neoKg: '3.0' },
      labAgd: { ph: '7.22', paco2: '24', hco3: '10', na: '138', cl: '102', alb: '3.2' },
      labHemato: { hb: '9.2', mcv: '68', rbc: '4.2', wbc: '14500', plt: '85000', ht: '48' },
      labOrgans: { ur: '88', cr: '1.8', age: '58', sex: 'M', ast: '160', alt: '240', alp: '110' }
    }
  };

  let atlasSearchTimer = null;

  function fmtMMSS(sec) {
    const s = Math.max(0, Number(sec) || 0);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  /* ── FEATURE 1: SYRINGE PUMP, ADVANCED SCORES, TRANSFUSI, & DRUG INTERACTIONS ── */
  function renderSyringePumpTab() {
    const cur = PUMP_PRESETS.find(p => p.id === ui.pumpPreset) || PUMP_PRESETS[0];
    const pf = ui.forms.pump;
    return `<div class="coass-list-item">
      <div class="coass-subnav" style="margin-bottom:8px">
        ${PUMP_PRESETS.map(p => `<button type="button" class="coass-pill-btn ${p.id === cur.id ? 'active' : ''}" data-coass-act="bed-pump-preset" data-id="${esc(p.id)}">${esc(p.name.split(' ')[0])}</button>`).join('')}
      </div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:8px"><b>${esc(cur.name)}</b> · Rentang: <b>${esc(cur.range)}</b> · ${esc(cur.note)}</div>
      <form data-coass-submit="bed-pump-calc">
        <input type="hidden" name="doseUnit" value="${esc(cur.unit)}">
        <input type="hidden" name="amtUnit" value="${esc(cur.amtUnit)}">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Berat Badan (kg)</label><input name="weightKg" type="number" step="0.5" min="1" class="coass-input" value="${esc(pf.weightKg)}" required></div>
          <div class="coass-field"><label>Dosis Target (${esc(cur.unit.replace(/_/g, '/'))})</label><input name="doseVal" type="number" step="0.01" min="0" class="coass-input" value="${esc(pf.doseVal)}" required></div>
          <div class="coass-field"><label>Sediaan dalam Spuit (${esc(cur.amtUnit)})</label><input name="amt" type="number" step="0.1" min="0.1" class="coass-input" value="${esc(pf.amt)}" required></div>
        </div>
        <div class="coass-grid-2">
          <div class="coass-field"><label>Total Volume Pengenceran (mL)</label><input name="totalMl" type="number" step="1" min="1" class="coass-input" value="${esc(pf.totalMl)}" required></div>
          <div class="coass-field" style="display:flex;align-items:flex-end"><button type="submit" class="coass-btn" style="width:100%">${duo('calculator', 15, 'coass-ico')} Hitung Kecepatan (mL/jam)</button></div>
        </div>
      </form>
      ${ui.pumpOut ? `<div class="coass-result-box" style="margin-top:10px">${ui.pumpOut}</div>` : ''}
    </div>`;
  }

  function renderAdvancedScoresTab() {
    const t = ui.scoreTab;
    const f = ui.forms;
    const optSel = (cur, val) => (String(cur) === String(val) ? 'selected' : '');
    return `<div class="coass-list-item">
      <div class="coass-subnav" style="margin-bottom:10px">
        ${[
          ['egfr', 'eGFR CKD-EPI'],
          ['qsofa', 'qSOFA (Sepsis)'],
          ['news2', 'NEWS2 (EWS)'],
          ['alvarado', 'Alvarado (Bedah)'],
          ['centor', 'Centor / McIsaac'],
          ['apgar', 'APGAR (Neonatus)'],
          ['bishop', 'Bishop (Obgyn)'],
          ['hasbled', 'HAS-BLED (AF)'],
          ['heart', 'HEART (Nyeri Dada)'],
          ['nihss', 'NIHSS (Stroke 0–42)'],
          ['wellsdvt', 'Wells DVT'],
          ['perc', 'PERC Rule (PE)'],
          ['meld', 'MELD-Na (Sirosis)'],
          ['gbs', 'Glasgow-Blatchford (UGIB)'],
          ['panss', 'PANSS-EC (Jiwa)']
        ].map(([id, lbl]) => `<button type="button" class="coass-pill-btn ${t === id ? 'active' : ''}" data-coass-act="bed-score-tab" data-tab="${id}">${lbl}</button>`).join('')}
      </div>

      ${t === 'egfr' ? `<form data-coass-submit="bed-score-egfr">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Kreatinin Serum (mg/dL)</label><input name="scr" type="number" step="0.01" min="0.1" class="coass-input" value="${esc(f.egfr.scr)}" required></div>
          <div class="coass-field"><label>Usia (tahun)</label><input name="age" type="number" min="18" max="110" class="coass-input" value="${esc(f.egfr.age)}" required></div>
          <div class="coass-field"><label>Jenis Kelamin</label><select name="sex" class="coass-select"><option value="M" ${optSel(f.egfr.sex, 'M')}>Laki-laki</option><option value="F" ${optSel(f.egfr.sex, 'F')}>Perempuan</option></select></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung eGFR &amp; Stadium KDIGO</button>
      </form>` : ''}

      ${t === 'qsofa' ? `<form data-coass-submit="bed-score-qsofa">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Skrining cepat sepsis bedside (Sepsis-3): ≥2 poin menandakan risiko tinggi perburukan/ICU → aktifkan Hour-1 Bundle!</div>
        <div class="coass-chip-bar" style="margin-bottom:10px">
          <label class="coass-chip"><input type="checkbox" name="rr" value="1" ${f.qsofa.rr ? 'checked' : ''}> Laju Napas RR ≥22 x/mnt (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="ment" value="1" ${f.qsofa.ment ? 'checked' : ''}> Perubahan Kesadaran / GCS &lt;15 (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="sbp" value="1" ${f.qsofa.sbp ? 'checked' : ''}> TD Sistolik ≤100 mmHg (+1)</label>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung qSOFA</button>
      </form>` : ''}

      ${t === 'news2' ? `<form data-coass-submit="bed-score-news2">
        <div class="coass-grid-3">
          <div class="coass-field"><label>RR (x/mnt)</label><input name="rr" type="number" class="coass-input" value="${esc(f.news2.rr)}"></div>
          <div class="coass-field"><label>SpO2 (%)</label><input name="spo2" type="number" class="coass-input" value="${esc(f.news2.spo2)}"></div>
          <div class="coass-field"><label>Skala SpO2 (RCP NEWS2)</label><select name="spo2Scale" class="coass-select"><option value="1" ${optSel(f.news2.spo2Scale || '1', '1')}>Skala 1 (Standar)</option><option value="2" ${optSel(f.news2.spo2Scale || '1', '2')}>Skala 2 (PPOK / Hiperkapnia · Target 88–92%)</option></select></div>
          <div class="coass-field"><label>TD Sistolik (mmHg)</label><input name="sbp" type="number" class="coass-input" value="${esc(f.news2.sbp)}"></div>
          <div class="coass-field"><label>Nadi (x/mnt)</label><input name="hr" type="number" class="coass-input" value="${esc(f.news2.hr)}"></div>
          <div class="coass-field"><label>Suhu (°C)</label><input name="temp" type="number" step="0.1" class="coass-input" value="${esc(f.news2.temp)}"></div>
        </div>
        <div class="coass-field" style="margin-bottom:8px"><label>Kesadaran (ACVPU) &amp; Suplementasi O2</label><select name="avpu" class="coass-select"><option value="0" ${optSel(f.news2.avpu, '0')}>Alert, Udara Ruangan (0)</option><option value="2" ${optSel(f.news2.avpu, '2')}>Alert + Suplementasi O2 (+2)</option><option value="3" ${optSel(f.news2.avpu, '3')}>CVPU / Confusion Baru (+3)</option><option value="5" ${optSel(f.news2.avpu, '5')}>CVPU / Confusion + Suplementasi O2 (+5)</option></select></div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung NEWS2 (RCP)</button>
      </form>` : ''}

      ${t === 'alvarado' ? `<form data-coass-submit="bed-score-alvarado">
        <div class="coass-chip-bar" style="margin-bottom:10px">
          <label class="coass-chip"><input type="checkbox" name="m" value="1" ${f.alvarado.m ? 'checked' : ''}> Migrasi nyeri RLQ (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="a" value="1" ${f.alvarado.a ? 'checked' : ''}> Anoreksia (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="n" value="1" ${f.alvarado.n ? 'checked' : ''}> Mual / Muntah (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="t" value="2" ${f.alvarado.t ? 'checked' : ''}> Nyeri tekan RLQ (+2)</label>
          <label class="coass-chip"><input type="checkbox" name="r" value="1" ${f.alvarado.r ? 'checked' : ''}> Rebound tenderness (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="e" value="1" ${f.alvarado.e ? 'checked' : ''}> Demam ≥37.3°C (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="l" value="2" ${f.alvarado.l ? 'checked' : ''}> Leukosit &gt;10.000 (+2)</label>
          <label class="coass-chip"><input type="checkbox" name="s" value="1" ${f.alvarado.s ? 'checked' : ''}> Shift to the left (+1)</label>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung Skor Alvarado</button>
      </form>` : ''}

      ${t === 'centor' ? `<form data-coass-submit="bed-score-centor">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Modified Centor (McIsaac) untuk membedakan faringitis Streptokokus Grup A vs virus (keputusan antibiotik):</div>
        <div class="coass-chip-bar" style="margin-bottom:8px">
          <label class="coass-chip"><input type="checkbox" name="fev" value="1" ${f.centor.fev ? 'checked' : ''}> Demam &gt;38°C (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="nocough" value="1" ${f.centor.nocough ? 'checked' : ''}> Tidak ada batuk (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="node" value="1" ${f.centor.node ? 'checked' : ''}> Limfadenopati servikal anterior nyeri (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="tonsil" value="1" ${f.centor.tonsil ? 'checked' : ''}> Tonsil bengkak / eksudat (+1)</label>
        </div>
        <div class="coass-grid-2" style="margin-bottom:8px">
          <div class="coass-field"><label>Kelompok Usia (McIsaac)</label><select name="age" class="coass-select"><option value="1" ${optSel(f.centor.age, '1')}>3–14 tahun (+1)</option><option value="0" ${optSel(f.centor.age, '0')}>15–44 tahun (0)</option><option value="-1" ${optSel(f.centor.age, '-1')}>≥45 tahun (-1)</option></select></div>
          <div class="coass-field" style="display:flex;align-items:flex-end"><button type="submit" class="coass-btn coass-btn-sm" style="width:100%">Hitung Centor / McIsaac</button></div>
        </div>
      </form>` : ''}

      ${t === 'apgar' ? `<form data-coass-submit="bed-score-apgar">
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>Appearance (Warna Kulit)</label><select name="a" class="coass-select"><option value="0" ${optSel(f.apgar.a, '0')}>0 · Biru / pucat seluruh tubuh</option><option value="1" ${optSel(f.apgar.a, '1')}>1 · Tubuh merah, ekstremitas biru</option><option value="2" ${optSel(f.apgar.a, '2')}>2 · Merah muda seluruh tubuh</option></select></div>
          <div class="coass-field"><label>Pulse (Denyut Jantung)</label><select name="p" class="coass-select"><option value="0" ${optSel(f.apgar.p, '0')}>0 · Tidak ada</option><option value="1" ${optSel(f.apgar.p, '1')}>1 · &lt;100 x/mnt</option><option value="2" ${optSel(f.apgar.p, '2')}>2 · ≥100 x/mnt</option></select></div>
          <div class="coass-field"><label>Grimace (Refleks)</label><select name="g" class="coass-select"><option value="0" ${optSel(f.apgar.g, '0')}>0 · Tidak ada respons</option><option value="1" ${optSel(f.apgar.g, '1')}>1 · Meringis / gerak lemah</option><option value="2" ${optSel(f.apgar.g, '2')}>2 · Menangis kuat / batuk</option></select></div>
          <div class="coass-field"><label>Activity (Tonus Otot)</label><select name="act" class="coass-select"><option value="0" ${optSel(f.apgar.act, '0')}>0 · Lemah / flaksid</option><option value="1" ${optSel(f.apgar.act, '1')}>1 · Fleksi sedikit ekstremitas</option><option value="2" ${optSel(f.apgar.act, '2')}>2 · Gerak aktif &amp; fleksi baik</option></select></div>
          <div class="coass-field"><label>Respiration (Usaha Napas)</label><select name="r" class="coass-select"><option value="0" ${optSel(f.apgar.r, '0')}>0 · Tidak bernapas</option><option value="1" ${optSel(f.apgar.r, '1')}>1 · Lambat / ireguler / merintih</option><option value="2" ${optSel(f.apgar.r, '2')}>2 · Baik, menangis kuat</option></select></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung Skor APGAR</button>
      </form>` : ''}

      ${t === 'bishop' ? `<form data-coass-submit="bed-score-bishop">
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>Dilatasi Serviks</label><select name="dil" class="coass-select"><option value="0" ${optSel(f.bishop.dil, '0')}>0 · Tertutup</option><option value="1" ${optSel(f.bishop.dil, '1')}>1 · 1–2 cm</option><option value="2" ${optSel(f.bishop.dil, '2')}>2 · 3–4 cm</option><option value="3" ${optSel(f.bishop.dil, '3')}>3 · ≥5 cm</option></select></div>
          <div class="coass-field"><label>Pendataran (Effacement)</label><select name="eff" class="coass-select"><option value="0" ${optSel(f.bishop.eff, '0')}>0 · 0–30%</option><option value="1" ${optSel(f.bishop.eff, '1')}>1 · 40–50%</option><option value="2" ${optSel(f.bishop.eff, '2')}>2 · 60–70%</option><option value="3" ${optSel(f.bishop.eff, '3')}>3 · ≥80%</option></select></div>
          <div class="coass-field"><label>Station (Penurunan)</label><select name="sta" class="coass-select"><option value="0" ${optSel(f.bishop.sta, '0')}>0 · -3</option><option value="1" ${optSel(f.bishop.sta, '1')}>1 · -2</option><option value="2" ${optSel(f.bishop.sta, '2')}>2 · -1 / 0</option><option value="3" ${optSel(f.bishop.sta, '3')}>3 · +1 / +2</option></select></div>
          <div class="coass-field"><label>Konsistensi Serviks</label><select name="cons" class="coass-select"><option value="0" ${optSel(f.bishop.cons, '0')}>0 · Keras (Firm)</option><option value="1" ${optSel(f.bishop.cons, '1')}>1 · Sedang</option><option value="2" ${optSel(f.bishop.cons, '2')}>2 · Lunak (Soft)</option></select></div>
          <div class="coass-field"><label>Posisi Serviks</label><select name="pos" class="coass-select"><option value="0" ${optSel(f.bishop.pos, '0')}>0 · Posterior</option><option value="1" ${optSel(f.bishop.pos, '1')}>1 · Tengah</option><option value="2" ${optSel(f.bishop.pos, '2')}>2 · Anterior</option></select></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung Skor Bishop</button>
      </form>` : ''}

      ${t === 'hasbled' ? `<form data-coass-submit="bed-score-hasbled">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Pasangan wajib CHA2DS2-VA pada Fibrilasi Atrium: nilai faktor risiko perdarahan mayor yang bisa dimodifikasi (skor ≥3 bukan kontraindikasi mutlak, tetapi perlu kontrol ketat!).</div>
        <div class="coass-chip-bar" style="margin-bottom:10px">
          <label class="coass-chip"><input type="checkbox" name="h" value="1" ${f.hasbled.h ? 'checked' : ''}> Hipertensi tak terkontrol (&gt;160) (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="renal" value="1" ${f.hasbled.renal ? 'checked' : ''}> Gangguan Ginjal (Cr &gt;2.26 / HD) (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="liver" value="1" ${f.hasbled.liver ? 'checked' : ''}> Gangguan Hati (Sirosis / Bili &gt;2×) (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="s" value="1" ${f.hasbled.s ? 'checked' : ''}> Riwayat Stroke (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="b" value="1" ${f.hasbled.b ? 'checked' : ''}> Riwayat / Predisposisi Perdarahan (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="l" value="1" ${f.hasbled.l ? 'checked' : ''}> INR Labil (TTR &lt;60%) (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="e" value="1" ${f.hasbled.e ? 'checked' : ''}> Usia &gt;65 tahun (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="d1" value="1" ${f.hasbled.d1 ? 'checked' : ''}> Obat Antiplatelet / NSAID (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="d2" value="1" ${f.hasbled.d2 ? 'checked' : ''}> Alkohol ≥8 gelas/minggu (+1)</label>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung HAS-BLED</button>
      </form>` : ''}

      ${t === 'heart' ? `<form data-coass-submit="bed-score-heart">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Stratifikasi risiko MACE 6 minggu pada Nyeri Dada IGD (0–3 rendah, 4–6 sedang, 7–10 tinggi):</div>
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>History (Anamnesis)</label><select name="hist" class="coass-select"><option value="0" ${optSel(f.heart.hist, '0')}>0 · Sedikit mencurigakan</option><option value="1" ${optSel(f.heart.hist, '1')}>1 · Cukup mencurigakan</option><option value="2" ${optSel(f.heart.hist, '2')}>2 · Sangat mencurigakan (tipikal SKA)</option></select></div>
          <div class="coass-field"><label>EKG Awal</label><select name="ecg" class="coass-select"><option value="0" ${optSel(f.heart.ecg, '0')}>0 · Normal</option><option value="1" ${optSel(f.heart.ecg, '1')}>1 · Gangguan repolarisasi non-spesifik</option><option value="2" ${optSel(f.heart.ecg, '2')}>2 · Depresi ST bermakna</option></select></div>
          <div class="coass-field"><label>Age (Usia)</label><select name="age" class="coass-select"><option value="0" ${optSel(f.heart.age, '0')}>0 · &lt;45 tahun</option><option value="1" ${optSel(f.heart.age, '1')}>1 · 45–64 tahun</option><option value="2" ${optSel(f.heart.age, '2')}>2 · ≥65 tahun</option></select></div>
          <div class="coass-field"><label>Risk Factors (HT/DM/Merokok/Dislip/Fam)</label><select name="risk" class="coass-select"><option value="0" ${optSel(f.heart.risk, '0')}>0 · Tidak ada faktor risiko</option><option value="1" ${optSel(f.heart.risk, '1')}>1 · 1–2 faktor risiko</option><option value="2" ${optSel(f.heart.risk, '2')}>2 · ≥3 faktor atau riwayat PJK/Stroke</option></select></div>
          <div class="coass-field"><label>Troponin Awal</label><select name="trop" class="coass-select"><option value="0" ${optSel(f.heart.trop, '0')}>0 · ≤ Batas normal</option><option value="1" ${optSel(f.heart.trop, '1')}>1 · 1–3× batas atas normal</option><option value="2" ${optSel(f.heart.trop, '2')}>2 · &gt;3× batas atas normal</option></select></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung HEART Score</button>
      </form>` : ''}

      ${t === 'nihss' ? `<form data-coass-submit="bed-score-nihss">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px"><b>NIHSS Penuh (11 Item / 15 Sub-Item · Skor 0–42 · AHA/ASA):</b> Standar resmi penilaian defisit stroke akut untuk keputusan trombolisis IV &amp; trombektomi.</div>
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>1a. Kesadaran (LOC 0–3)</label><select name="loc" class="coass-select"><option value="0" ${optSel(f.nihss.loc, '0')}>0 · Sadar penuh</option><option value="1" ${optSel(f.nihss.loc, '1')}>1 · Somnolen</option><option value="2" ${optSel(f.nihss.loc, '2')}>2 · Sopor</option><option value="3" ${optSel(f.nihss.loc, '3')}>3 · Koma</option></select></div>
          <div class="coass-field"><label>1b. Pertanyaan Bulan &amp; Usia (0–2)</label><select name="locQ" class="coass-select"><option value="0" ${optSel(f.nihss.locQ || '0', '0')}>0 · Keduanya benar</option><option value="1" ${optSel(f.nihss.locQ || '0', '1')}>1 · 1 benar</option><option value="2" ${optSel(f.nihss.locQ || '0', '2')}>2 · Keduanya salah</option></select></div>
          <div class="coass-field"><label>1c. Perintah Buka Mata/Genggam (0–2)</label><select name="locC" class="coass-select"><option value="0" ${optSel(f.nihss.locC || '0', '0')}>0 · Keduanya benar</option><option value="1" ${optSel(f.nihss.locC || '0', '1')}>1 · 1 benar</option><option value="2" ${optSel(f.nihss.locC || '0', '2')}>2 · Keduanya salah</option></select></div>
          <div class="coass-field"><label>2. Gerak Bola Mata (0–2)</label><select name="gaze" class="coass-select"><option value="0" ${optSel(f.nihss.gaze, '0')}>0 · Normal</option><option value="1" ${optSel(f.nihss.gaze, '1')}>1 · Paresis parsial</option><option value="2" ${optSel(f.nihss.gaze, '2')}>2 · Deviasi konjugat penuh</option></select></div>
          <div class="coass-field"><label>3. Lapang Pandang (0–3)</label><select name="vis" class="coass-select"><option value="0" ${optSel(f.nihss.vis, '0')}>0 · Normal</option><option value="1" ${optSel(f.nihss.vis, '1')}>1 · Hemianopsia parsial</option><option value="2" ${optSel(f.nihss.vis, '2')}>2 · Hemianopsia komplit</option><option value="3" ${optSel(f.nihss.vis, '3')}>3 · Buta kortikal bilateral</option></select></div>
          <div class="coass-field"><label>4. Paresis Wajah (0–3)</label><select name="face" class="coass-select"><option value="0" ${optSel(f.nihss.face, '0')}>0 · Simetris</option><option value="1" ${optSel(f.nihss.face, '1')}>1 · Minor (nasolabial datar)</option><option value="2" ${optSel(f.nihss.face, '2')}>2 · Parsial bawah</option><option value="3" ${optSel(f.nihss.face, '3')}>3 · Komplit</option></select></div>
          <div class="coass-field"><label>5a. Motorik Lengan Kiri (0–4)</label><select name="armL" class="coass-select"><option value="0" ${optSel(f.nihss.armL || '0', '0')}>0 · Tidak jatuh 10 dtk</option><option value="1" ${optSel(f.nihss.armL || '0', '1')}>1 · Drift (&lt;10 dtk)</option><option value="2" ${optSel(f.nihss.armL || '0', '2')}>2 · Jatuh ke kasur (lawan gravitasi)</option><option value="3" ${optSel(f.nihss.armL || '0', '3')}>3 · Tak mampu lawan gravitasi</option><option value="4" ${optSel(f.nihss.armL || '0', '4')}>4 · Tidak ada gerak</option></select></div>
          <div class="coass-field"><label>5b. Motorik Lengan Kanan (0–4)</label><select name="armR" class="coass-select"><option value="0" ${optSel(f.nihss.armR || '0', '0')}>0 · Tidak jatuh 10 dtk</option><option value="1" ${optSel(f.nihss.armR || '0', '1')}>1 · Drift (&lt;10 dtk)</option><option value="2" ${optSel(f.nihss.armR || '0', '2')}>2 · Jatuh ke kasur (lawan gravitasi)</option><option value="3" ${optSel(f.nihss.armR || '0', '3')}>3 · Tak mampu lawan gravitasi</option><option value="4" ${optSel(f.nihss.armR || '0', '4')}>4 · Tidak ada gerak</option></select></div>
          <div class="coass-field"><label>6a. Motorik Tungkai Kiri (0–4)</label><select name="legL" class="coass-select"><option value="0" ${optSel(f.nihss.legL || '0', '0')}>0 · Tidak jatuh 5 dtk</option><option value="1" ${optSel(f.nihss.legL || '0', '1')}>1 · Drift (&lt;5 dtk)</option><option value="2" ${optSel(f.nihss.legL || '0', '2')}>2 · Jatuh ke kasur</option><option value="3" ${optSel(f.nihss.legL || '0', '3')}>3 · Tak mampu lawan gravitasi</option><option value="4" ${optSel(f.nihss.legL || '0', '4')}>4 · Tidak ada gerak</option></select></div>
          <div class="coass-field"><label>6b. Motorik Tungkai Kanan (0–4)</label><select name="legR" class="coass-select"><option value="0" ${optSel(f.nihss.legR || '0', '0')}>0 · Tidak jatuh 5 dtk</option><option value="1" ${optSel(f.nihss.legR || '0', '1')}>1 · Drift (&lt;5 dtk)</option><option value="2" ${optSel(f.nihss.legR || '0', '2')}>2 · Jatuh ke kasur</option><option value="3" ${optSel(f.nihss.legR || '0', '3')}>3 · Tak mampu lawan gravitasi</option><option value="4" ${optSel(f.nihss.legR || '0', '4')}>4 · Tidak ada gerak</option></select></div>
          <div class="coass-field"><label>7. Ataksia Ekstremitas (0–2)</label><select name="ataxia" class="coass-select"><option value="0" ${optSel(f.nihss.ataxia || '0', '0')}>0 · Tidak ada</option><option value="1" ${optSel(f.nihss.ataxia || '0', '1')}>1 · Ada pada 1 ekstremitas</option><option value="2" ${optSel(f.nihss.ataxia || '0', '2')}>2 · Ada pada ≥2 ekstremitas</option></select></div>
          <div class="coass-field"><label>8. Sensorik (0–2)</label><select name="sens" class="coass-select"><option value="0" ${optSel(f.nihss.sens || '0', '0')}>0 · Normal</option><option value="1" ${optSel(f.nihss.sens || '0', '1')}>1 · Penurunan ringan–sedang</option><option value="2" ${optSel(f.nihss.sens || '0', '2')}>2 · Penurunan berat / hilang</option></select></div>
          <div class="coass-field"><label>9. Bahasa / Afasia (0–3)</label><select name="lang" class="coass-select"><option value="0" ${optSel(f.nihss.lang, '0')}>0 · Normal</option><option value="1" ${optSel(f.nihss.lang, '1')}>1 · Afasia ringan–sedang</option><option value="2" ${optSel(f.nihss.lang, '2')}>2 · Afasia berat</option><option value="3" ${optSel(f.nihss.lang, '3')}>3 · Afasia global / mutisme</option></select></div>
          <div class="coass-field"><label>10. Disartria (0–2)</label><select name="dys" class="coass-select"><option value="0" ${optSel(f.nihss.dys, '0')}>0 · Normal</option><option value="1" ${optSel(f.nihss.dys, '1')}>1 · Pelo ringan–sedang</option><option value="2" ${optSel(f.nihss.dys, '2')}>2 · Pelo berat / anartria</option></select></div>
          <div class="coass-field"><label>11. Extinction / Neglect (0–2)</label><select name="neglect" class="coass-select"><option value="0" ${optSel(f.nihss.neglect || '0', '0')}>0 · Tidak ada</option><option value="1" ${optSel(f.nihss.neglect || '0', '1')}>1 · Neglect 1 modalitas</option><option value="2" ${optSel(f.nihss.neglect || '0', '2')}>2 · Hemineglect berat (&gt;1 modalitas)</option></select></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung NIHSS Penuh (0–42)</button>
      </form>` : ''}

      ${t === 'wellsdvt' ? `<form data-coass-submit="bed-score-wellsdvt">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px"><b>Wells Score untuk DVT:</b> Two-tier ≥2 = DVT Likely (langsung USG Doppler kompresi) · ≤1 = Unlikely (cek D-dimer).</div>
        <div class="coass-chip-bar" style="margin-bottom:10px">
          <label class="coass-chip"><input type="checkbox" name="cancer" value="1" ${f.wellsdvt.cancer ? 'checked' : ''}> Kanker aktif / terapi &lt;6 bln (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="paral" value="1" ${f.wellsdvt.paral ? 'checked' : ''}> Paralisis / paresis / gips tungkai (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="bed" value="1" ${f.wellsdvt.bed ? 'checked' : ''}> Tirah baring &gt;3 hr / operasi besar &lt;12 mgg (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="tend" value="1" ${f.wellsdvt.tend ? 'checked' : ''}> Nyeri tekan sepanjang vena dalam (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="leg" value="1" ${f.wellsdvt.leg ? 'checked' : ''}> Bengkak seluruh tungkai (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="calf" value="1" ${f.wellsdvt.calf ? 'checked' : ''}> Lingkar betis &gt;3 cm dibanding sisi sehat (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="pit" value="1" ${f.wellsdvt.pit ? 'checked' : ''}> Pitting edema lebih dominan sisi sakit (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="collat" value="1" ${f.wellsdvt.collat ? 'checked' : ''}> Vena superfisial kolateral non-varises (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="prev" value="1" ${f.wellsdvt.prev ? 'checked' : ''}> Riwayat DVT terdokumentasi sebelumnya (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="alt" value="-2" ${f.wellsdvt.alt ? 'checked' : ''}> Diagnosis alternatif sama/lebih mungkin (−2)</label>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung Wells DVT</button>
      </form>` : ''}

      ${t === 'perc' ? `<form data-coass-submit="bed-score-perc">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px"><b>PERC Rule (Pulmonary Embolism Rule-Out Criteria):</b> Berlaku HANYA bila probabilitas pra-uji RENDAH (&lt;15%). Jika 0/8 → PE tersingkirkan tanpa perlu D-dimer!</div>
        <div class="coass-chip-bar" style="margin-bottom:10px">
          <label class="coass-chip"><input type="checkbox" name="age50" value="1" ${f.perc.age50 ? 'checked' : ''}> Usia ≥50 tahun</label>
          <label class="coass-chip"><input type="checkbox" name="hr100" value="1" ${f.perc.hr100 ? 'checked' : ''}> Heart Rate ≥100 x/mnt</label>
          <label class="coass-chip"><input type="checkbox" name="spo2" value="1" ${f.perc.spo2 ? 'checked' : ''}> SpO2 &lt;95% (udara ruang)</label>
          <label class="coass-chip"><input type="checkbox" name="hemo" value="1" ${f.perc.hemo ? 'checked' : ''}> Hemoptisis</label>
          <label class="coass-chip"><input type="checkbox" name="estro" value="1" ${f.perc.estro ? 'checked' : ''}> Penggunaan Estrogen / Pil KB</label>
          <label class="coass-chip"><input type="checkbox" name="surg" value="1" ${f.perc.surg ? 'checked' : ''}> Operasi / Trauma &lt;4 minggu</label>
          <label class="coass-chip"><input type="checkbox" name="prev" value="1" ${f.perc.prev ? 'checked' : ''}> Riwayat DVT / PE sebelumnya</label>
          <label class="coass-chip"><input type="checkbox" name="leg" value="1" ${f.perc.leg ? 'checked' : ''}> Bengkak tungkai unilateral</label>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Evaluasi PERC Rule</button>
      </form>` : ''}

      ${t === 'meld' ? `<form data-coass-submit="bed-score-meld">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px"><b>MELD-Na Score (UNOS / AASLD):</b> Prediksi mortalitas 90 hari sirosis lanjut &amp; prioritas transplantasi hati (skor 6–40).</div>
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>Bilirubin Total (mg/dL)</label><input name="bili" type="number" step="0.1" min="0.1" class="coass-input" value="${esc(f.meld.bili)}"></div>
          <div class="coass-field"><label>INR</label><input name="inr" type="number" step="0.1" min="0.5" class="coass-input" value="${esc(f.meld.inr)}"></div>
          <div class="coass-field"><label>Kreatinin (mg/dL)</label><input name="cr" type="number" step="0.1" min="0.1" class="coass-input" value="${esc(f.meld.cr)}"></div>
          <div class="coass-field"><label>Natrium Serum (mEq/L)</label><input name="na" type="number" step="1" min="100" max="160" class="coass-input" value="${esc(f.meld.na)}"></div>
          <div class="coass-field" style="grid-column:span 2;display:flex;align-items:flex-end"><label class="coass-chip" style="width:100%"><input type="checkbox" name="hd" value="1" ${f.meld.hd ? 'checked' : ''}> Hemodialisis ≥2× dalam 1 minggu terakhir (Cr dihitung 4,0)</label></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung MELD-Na</button>
      </form>` : ''}

      ${t === 'gbs' ? `<form data-coass-submit="bed-score-gbs">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px"><b>Glasgow-Blatchford Score (GBS · UGIB):</b> Triase perdarahan saluran cerna atas di IGD (skor 0–23; skor 0–1 kandidat rawat jalan aman per ACG/ESGE).</div>
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>Ureum Serum (mg/dL)</label><input name="ur" type="number" step="1" min="1" class="coass-input" value="${esc(f.gbs.ur)}"></div>
          <div class="coass-field"><label>Hemoglobin (g/dL)</label><input name="hb" type="number" step="0.1" min="2" class="coass-input" value="${esc(f.gbs.hb)}"></div>
          <div class="coass-field"><label>Jenis Kelamin</label><select name="sex" class="coass-select"><option value="M" ${optSel(f.gbs.sex, 'M')}>Laki-laki</option><option value="F" ${optSel(f.gbs.sex, 'F')}>Perempuan</option></select></div>
          <div class="coass-field"><label>TD Sistolik (mmHg)</label><input name="sbp" type="number" step="1" min="40" class="coass-input" value="${esc(f.gbs.sbp)}"></div>
        </div>
        <div class="coass-chip-bar" style="margin-bottom:10px">
          <label class="coass-chip"><input type="checkbox" name="hr100" value="1" ${f.gbs.hr100 ? 'checked' : ''}> Nadi ≥100 x/mnt (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="melena" value="1" ${f.gbs.melena ? 'checked' : ''}> Melena (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="syncope" value="2" ${f.gbs.syncope ? 'checked' : ''}> Sinkop (+2)</label>
          <label class="coass-chip"><input type="checkbox" name="liver" value="2" ${f.gbs.liver ? 'checked' : ''}> Penyakit Hati (+2)</label>
          <label class="coass-chip"><input type="checkbox" name="hf" value="2" ${f.gbs.hf ? 'checked' : ''}> Gagal Jantung (+2)</label>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung Glasgow-Blatchford</button>
      </form>` : ''}

      ${t === 'panss' ? `<form data-coass-submit="bed-score-panss">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Skor tiap item 1 (tidak ada) s.d. 7 (sangat berat). Total 5–35 (≥15: indikasi trankuilasi cepat / rawat inap akut):</div>
        <div class="coass-grid-3">
          <div class="coass-field"><label>P4 Gaduh Gelisah (1–7)</label><input name="p4" type="number" min="1" max="7" class="coass-input" value="${esc(f.panss.p4)}"></div>
          <div class="coass-field"><label>P7 Permusuhan (1–7)</label><input name="p7" type="number" min="1" max="7" class="coass-input" value="${esc(f.panss.p7)}"></div>
          <div class="coass-field"><label>G4 Ketegangan (1–7)</label><input name="g4" type="number" min="1" max="7" class="coass-input" value="${esc(f.panss.g4)}"></div>
          <div class="coass-field"><label>G8 Tidak Kooperatif (1–7)</label><input name="g8" type="number" min="1" max="7" class="coass-input" value="${esc(f.panss.g8)}"></div>
          <div class="coass-field"><label>G14 Pengendalian Impuls (1–7)</label><input name="g14" type="number" min="1" max="7" class="coass-input" value="${esc(f.panss.g14)}"></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Hitung PANSS-EC</button>
      </form>` : ''}

      ${ui.scoreOut ? `<div class="coass-result-box" style="margin-top:10px">${ui.scoreOut}</div>` : ''}
    </div>`;
  }

  function renderTransfuseTab() {
    const tf = ui.forms.transfuse;
    const optSel = (cur, val) => (String(cur) === String(val) ? 'selected' : '');
    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Transfusi Darah (PRC/WB/TC) · Bikarbonat BE · Cairan Neonatus</b>
          <div style="font-size:12px;color:var(--muted)">Hitung kebutuhan kantong darah dari ΔHb × BB, defisit Natrium Bikarbonat (Meylon), &amp; cairan rumatan neonatus hari 1–7.</div>
        </div>
      </div>
      <form data-coass-submit="bed-transfuse-calc">
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>Produk Darah</label><select name="prod" class="coass-select">
            <option value="prc" ${optSel(tf.prod, 'prc')}>PRC (ΔHb × BB × 4 mL)</option>
            <option value="wb" ${optSel(tf.prod, 'wb')}>Whole Blood (ΔHb × BB × 6 mL)</option>
            <option value="tc" ${optSel(tf.prod, 'tc')}>Trombosit / TC (1 unit / 10 kgBB)</option>
          </select></div>
          <div class="coass-field"><label>Berat Badan (kg)</label><input name="kg" type="number" step="0.5" min="1" class="coass-input" value="${esc(tf.kg)}" required></div>
          <div class="coass-field"><label>Hb Sekarang / Target (g/dL)</label><div style="display:flex;gap:6px"><input name="hbNow" type="number" step="0.1" class="coass-input" value="${esc(tf.hbNow)}" aria-label="Hb sekarang"><input name="hbTarget" type="number" step="0.1" class="coass-input" value="${esc(tf.hbTarget)}" aria-label="Hb target"></div></div>
        </div>
        <div class="coass-grid-3" style="margin-bottom:8px">
          <div class="coass-field"><label>Base Excess AGD (mEq/L · opsional)</label><input name="be" type="number" step="0.5" class="coass-input" value="${esc(tf.be)}" placeholder="-10"></div>
          <div class="coass-field"><label>Cairan Neonatus · Hari Hidup (1–7)</label><select name="neoDay" class="coass-select">
            ${[1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}" ${optSel(tf.neoDay, d)}>Hari ke-${d} (${[60, 80, 100, 120, 140, 150, 150][d - 1]} mL/kg/hr)</option>`).join('')}
          </select></div>
          <div class="coass-field"><label>BB Neonatus (kg)</label><input name="neoKg" type="number" step="0.1" min="0.5" max="6" class="coass-input" value="${esc(tf.neoKg)}"></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">${duo('blood-drop', 15, 'coass-ico')} Hitung Transfusi, Bikarbonat &amp; Neonatus</button>
      </form>
      ${ui.transfuseOut ? `<div class="coass-result-box" style="margin-top:10px">${ui.transfuseOut}</div>` : ''}
    </div>`;
  }

  function renderDrugInteractTab() {
    const sel = new Set(ui.selectedDrugs);
    const hits = INTERACTIONS.filter(r => sel.has(r.pair[0]) && sel.has(r.pair[1]));
    const pickedObjs = DRUG_CATALOG.filter(d => sel.has(d.id));
    return `<div class="coass-list-item">
      <div class="coass-card-head" style="margin-bottom:6px">
        <div><b>Pilih 2–5 Obat untuk Cek Interaksi &amp; Keamanan Bumil / CKD</b></div>
        ${ui.selectedDrugs.length ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="bed-drug-clear">Reset (${ui.selectedDrugs.length})</button>` : ''}
      </div>
      <div class="coass-chip-bar" style="margin-bottom:10px">
        ${DRUG_CATALOG.map(d => `<button type="button" class="coass-pill-btn ${sel.has(d.id) ? 'active' : ''}" data-coass-act="bed-drug-toggle" data-id="${esc(d.id)}">${esc(d.name)}</button>`).join('')}
      </div>
      ${ui.selectedDrugs.length >= 2 ? (hits.length
        ? hits.map(h => `<div class="coass-alert-red" style="margin-bottom:8px">${duo('alert-siren', 15, 'coass-ico coass-ico-sm')} <b>${esc(h.sev)}:</b> ${esc(DRUG_CATALOG.find(x => x.id === h.pair[0])?.name || h.pair[0])} + ${esc(DRUG_CATALOG.find(x => x.id === h.pair[1])?.name || h.pair[1])}<div style="margin-top:3px;font-size:12px">${esc(h.detail)}</div></div>`).join('')
        : `<div class="coass-result-box">${duo('check-circle', 15, 'coass-ico coass-ico-sm')} Tidak terdeteksi interaksi mayor pada daftar aturan inti untuk kombinasi ini. Tetap cek profil klinis pasien &amp; fungsi organ.</div>`)
        : '<div style="font-size:12.5px;color:var(--muted)">Ketuk minimal 2 obat di atas untuk melihat peringatan interaksi.</div>'}
      ${pickedObjs.length ? `<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:8px">
        <b style="font-size:12.5px">Keamanan Kehamilan &amp; Ginjal (CKD):</b>
        ${pickedObjs.map(d => `<div style="font-size:12px;margin-top:4px">• <b>${esc(d.name)}</b> — Bumil: <span class="coass-badge coass-badge-amber">${esc(d.preg)}</span> · Ginjal: <span class="coass-badge coass-badge-blue">${esc(d.ckd)}</span></div>`).join('')}
      </div>` : ''}
    </div>`;
  }

  /* ── FEATURE 2: INTERPRETER LAB & AGD OTOMATIS ──────────────────────── */
  function renderLabInterpreterView() {
    const t = ui.labTab;
    const f = ui.forms;
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('lab-flask', 22, 'coass-ico coass-ico-lg')} Interpreter Lab &amp; AGD Otomatis</h3>
          <small>Masukkan angka hasil lab pasien → analisis AGD/Winter/Anion Gap, Anemia/Mentzer, serta KDIGO &amp; Hati.</small>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${t === 'agd' ? 'active' : ''}" data-coass-act="bed-lab-tab" data-tab="agd">AGD + Winter + AG</button>
        <button type="button" class="coass-seg-btn ${t === 'hemato' ? 'active' : ''}" data-coass-act="bed-lab-tab" data-tab="hemato">Hematologi &amp; Anemia</button>
        <button type="button" class="coass-seg-btn ${t === 'organs' ? 'active' : ''}" data-coass-act="bed-lab-tab" data-tab="organs">Ginjal &amp; Hati</button>
      </div>

      ${t === 'agd' ? `<form class="coass-list-item" data-coass-submit="bed-lab-agd">
        <div class="coass-grid-3">
          <div class="coass-field"><label>pH Arteri (7.35–7.45)</label><input name="ph" type="number" step="0.01" class="coass-input" value="${esc(f.labAgd.ph)}" required></div>
          <div class="coass-field"><label>PaCO2 (35–45 mmHg)</label><input name="paco2" type="number" step="0.5" class="coass-input" value="${esc(f.labAgd.paco2)}" required></div>
          <div class="coass-field"><label>HCO3 (22–26 mEq/L)</label><input name="hco3" type="number" step="0.5" class="coass-input" value="${esc(f.labAgd.hco3)}" required></div>
          <div class="coass-field"><label>Natrium (135–145)</label><input name="na" type="number" step="0.5" class="coass-input" value="${esc(f.labAgd.na)}"></div>
          <div class="coass-field"><label>Klorida (98–106)</label><input name="cl" type="number" step="0.5" class="coass-input" value="${esc(f.labAgd.cl)}"></div>
          <div class="coass-field"><label>Albumin (3.5–5.0 g/dL)</label><input name="alb" type="number" step="0.1" class="coass-input" value="${esc(f.labAgd.alb)}"></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Analisis AGD Lengkap</button>
      </form>` : ''}

      ${t === 'hemato' ? `<form class="coass-list-item" data-coass-submit="bed-lab-hemato">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Hb (g/dL)</label><input name="hb" type="number" step="0.1" class="coass-input" value="${esc(f.labHemato.hb)}" required></div>
          <div class="coass-field"><label>MCV (80–100 fL)</label><input name="mcv" type="number" step="0.5" class="coass-input" value="${esc(f.labHemato.mcv)}" required></div>
          <div class="coass-field"><label>RBC (juta/µL · Mentzer)</label><input name="rbc" type="number" step="0.1" class="coass-input" value="${esc(f.labHemato.rbc)}"></div>
          <div class="coass-field"><label>Leukosit (/µL)</label><input name="wbc" type="number" step="100" class="coass-input" value="${esc(f.labHemato.wbc)}"></div>
          <div class="coass-field"><label>Trombosit (/µL)</label><input name="plt" type="number" step="1000" class="coass-input" value="${esc(f.labHemato.plt)}"></div>
          <div class="coass-field"><label>Hematokrit (%)</label><input name="ht" type="number" step="0.5" class="coass-input" value="${esc(f.labHemato.ht)}"></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Analisis Darah Rutin</button>
      </form>` : ''}

      ${t === 'organs' ? `<form class="coass-list-item" data-coass-submit="bed-lab-organs">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Ureum (mg/dL)</label><input name="ur" type="number" step="1" class="coass-input" value="${esc(f.labOrgans.ur)}"></div>
          <div class="coass-field"><label>Kreatinin (mg/dL)</label><input name="cr" type="number" step="0.01" class="coass-input" value="${esc(f.labOrgans.cr)}"></div>
          <div class="coass-field"><label>Usia &amp; JK</label><div style="display:flex;gap:6px"><input name="age" type="number" class="coass-input" value="${esc(f.labOrgans.age)}" style="width:65%"><select name="sex" class="coass-select"><option value="M" ${f.labOrgans.sex === 'M' ? 'selected' : ''}>L</option><option value="F" ${f.labOrgans.sex === 'F' ? 'selected' : ''}>P</option></select></div></div>
          <div class="coass-field"><label>SGOT / AST (U/L)</label><input name="ast" type="number" class="coass-input" value="${esc(f.labOrgans.ast)}"></div>
          <div class="coass-field"><label>SGPT / ALT (U/L)</label><input name="alt" type="number" class="coass-input" value="${esc(f.labOrgans.alt)}"></div>
          <div class="coass-field"><label>ALP (U/L · ULN 120)</label><input name="alp" type="number" class="coass-input" value="${esc(f.labOrgans.alp)}"></div>
        </div>
        <button type="submit" class="coass-btn coass-btn-sm">Analisis Ginjal &amp; Hati</button>
      </form>` : ''}

      ${ui.labOut ? `<div class="coass-result-box" style="margin-top:10px">${ui.labOut}</div>` : ''}
    </div>`;
  }

  /* ── FEATURE 3: IGD CODE CARDS (15 ALGORITMA 1-LAYAR) ───────────────── */
  function renderCodeCardsView() {
    const cur = CODE_CARDS.find(c => c.id === ui.codeSelected) || CODE_CARDS[0];
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-code-blue', 26, 'coass-ico coass-ico-lg')} IGD Code Cards (15 Algoritma 1-Layar)</h3>
          <small>Langkah gawat darurat cepat &amp; dosis emergensi + timer siklus CPR / re-evaluasi 2 menit.</small>
        </div>
        <div class="coass-row-actions">
          <span class="coass-timer-big ${ui.codeTimerSec <= 15 ? 'is-urgent' : ''}" id="coassCodeTimer">${fmtMMSS(ui.codeTimerSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="bed-code-timer">${ui.codeTimerId ? 'Jeda' : 'Timer 2 Mnt'}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="bed-code-reset">↺</button>
        </div>
      </div>

      <div class="coass-subnav" style="margin-bottom:10px">
        ${CODE_CARDS.map(c => `<button type="button" class="coass-pill-btn ${c.id === cur.id ? 'active' : ''}" data-coass-act="bed-code-pick" data-id="${esc(c.id)}">${esc(c.title.split(' (')[0])}</button>`).join('')}
      </div>

      <div class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:8px">
          <div><span class="coass-badge coass-badge-red">${esc(cur.dept)}</span> <b style="font-size:15px">${esc(cur.title)}</b></div>
        </div>
        <div class="coass-study-redflag" style="margin-bottom:12px">
          ${duo('alert-siren', 18, 'coass-ico')}
          <div><b>Tanda Bahaya / Kriteria Aktivasi</b>${esc(cur.redFlag)}</div>
        </div>
        <div style="display:grid;gap:8px">
          ${cur.steps.map((st, idx) => {
            const k = `${cur.id}_${idx}`;
            const done = Boolean(ui.codeChecks[k]);
            return `<label class="coass-code-step ${done ? 'is-done' : ''}">
              <input type="checkbox" data-coass-bed-cc="${esc(k)}" ${done ? 'checked' : ''} style="margin-top:4px">
              <span class="coass-code-num">${String(idx + 1).padStart(2, '0')}</span>
              <span style="${done ? 'text-decoration:line-through;opacity:.68' : ''}">${esc(st)}</span>
            </label>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  /* ── FEATURE 6: ATLAS MANUVER PF (3-POIN), 12 SARAF KRANIAL, AUSKULTASI, & PROSEDUR */
  function renderExamAtlasView() {
    const depts = ['ALL', ...new Set(PF_MANEUVERS.map(m => m.dept))];
    const q = ui.atlasQuery.trim().toLowerCase();
    const list = PF_MANEUVERS.filter(m => {
      if (ui.atlasDept !== 'ALL' && m.dept !== ui.atlasDept) return false;
      if (q && !`${m.name} ${m.dept} ${m.how} ${m.pos} ${m.meaning || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const cnList = CRANIAL_NERVES_12.filter(c => !q || `${c.num} ${c.name} ${c.fn} ${c.how} ${c.pos} ${c.meaning}`.toLowerCase().includes(q));
    const auscCount = window.CLINED_COASS_AUSCULTATION?.SOUNDS?.length || 18;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-pf-guide', 26, 'coass-ico coass-ico-lg')} PF-Guide &amp; Audio Auskultasi</h3>
          <small>Panduan 3 poin (Cara → Hasil Positif → Arti Klinis): ${PF_MANEUVERS.length} special tests, 12 saraf kranial, ${auscCount} audio jantung/paru offline, &amp; ${PROCEDURES.length} prosedur bedside.</small>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.atlasTab === 'ausc' ? 'active' : ''}" data-coass-act="bed-atlas-tab" data-tab="ausc">Audio Jantung/Paru (${auscCount})</button>
        <button type="button" class="coass-seg-btn ${ui.atlasTab === 'pf' ? 'active' : ''}" data-coass-act="bed-atlas-tab" data-tab="pf">Special Tests (${PF_MANEUVERS.length})</button>
        <button type="button" class="coass-seg-btn ${ui.atlasTab === 'cn12' ? 'active' : ''}" data-coass-act="bed-atlas-tab" data-tab="cn12">12 Saraf Kranial</button>
        <button type="button" class="coass-seg-btn ${ui.atlasTab === 'proc' ? 'active' : ''}" data-coass-act="bed-atlas-tab" data-tab="proc">Prosedur (${PROCEDURES.length})</button>
      </div>

      ${ui.atlasTab === 'ausc' ? (window.CLINED_COASS_AUSCULTATION?.renderPanel?.({ compact: true }) || '') : ''}

      ${ui.atlasTab === 'pf' ? `
        <div class="coass-study-bar">
          <div class="coass-study-bar-top">
            <div class="coass-study-prog-meta">${duo('study-lab-brain', 16)} <span>Alur Belajar 3 Langkah: Cara → Hasil Positif → Arti Klinis</span></div>
            <button type="button" class="coass-study-chip ${ui.atlasRecall ? 'is-on' : ''}" data-coass-act="bed-atlas-recall">${ui.atlasRecall ? '✓ Mode Hafalan Aktif' : 'Mode Hafalan (Active Recall)'}</button>
          </div>
        </div>
        <div class="coass-field" style="margin-bottom:8px">
          <input class="coass-input" type="search" data-coass-bed-search="atlas" value="${esc(ui.atlasQuery)}" placeholder="Cari Murphy, McBurney, Kernig, Lasègue, Lachman, Allen, CVA, Rinne...">
        </div>
        <div class="coass-subnav" style="margin-bottom:10px">
          ${depts.map(d => `<button type="button" class="coass-pill-btn ${ui.atlasDept === d ? 'active' : ''}" data-coass-act="bed-atlas-dept" data-dept="${esc(d)}">${d === 'ALL' ? 'Semua Stase' : esc(d)}</button>`).join('')}
        </div>
        <div class="coass-study-stack">
          ${list.map((m, idx) => {
            const rk = `pf_${idx}_${m.name}`;
            const showAns = !ui.atlasRecall || Boolean(ui.atlasRevealed[rk]);
            return `<div class="coass-study-card">
              <div class="coass-study-badges">
                <span class="coass-badge coass-badge-blue">${esc(m.dept)}</span>
                <span class="coass-badge coass-badge-slate">Special Test</span>
              </div>
              <div class="coass-study-title" style="margin-bottom:9px">${esc(m.name)}</div>
              <div class="coass-pf-3pt">
                <div class="coass-study-box is-teal">
                  <div class="coass-study-lbl"><span>1. Cara Melakukan</span></div>
                  <div>${esc(m.how)}</div>
                </div>
                <div class="coass-study-grid">
                  <div class="coass-study-box is-amber ${showAns ? '' : 'coass-recall-mask is-hidden'}" ${showAns ? '' : `data-coass-act="bed-atlas-reveal" data-key="${esc(rk)}"`}>
                    <div class="coass-study-lbl"><span>2. Hasil Positif</span></div>
                    <div class="coass-recall-text">${esc(m.pos)}</div>
                    ${!showAns ? '<span class="coass-recall-hint">Klik untuk membuka</span>' : ''}
                  </div>
                  <div class="coass-study-box is-green ${showAns ? '' : 'coass-recall-mask is-hidden'}" ${showAns ? '' : `data-coass-act="bed-atlas-reveal" data-key="${esc(rk)}"`}>
                    <div class="coass-study-lbl"><span>3. Arti Klinis</span></div>
                    <div class="coass-recall-text">${esc(m.meaning || '')}</div>
                    ${!showAns ? '<span class="coass-recall-hint">Klik untuk membuka</span>' : ''}
                  </div>
                </div>
              </div>
            </div>`;
          }).join('') || '<div class="coass-list-item">Tidak ada manuver yang cocok dengan pencarian.</div>'}
        </div>
      ` : ''}

      ${ui.atlasTab === 'cn12' ? `
        <div class="coass-study-bar">
          <div class="coass-study-bar-top">
            <div class="coass-study-prog-meta">${duo('study-lab-brain', 16)} <span>12 Saraf Kranial — Cara Uji, Temuan Abnormal &amp; Lokalisasi Lesi</span></div>
            <button type="button" class="coass-study-chip ${ui.atlasRecall ? 'is-on' : ''}" data-coass-act="bed-atlas-recall">${ui.atlasRecall ? '✓ Mode Hafalan Aktif' : 'Mode Hafalan (Active Recall)'}</button>
          </div>
        </div>
        <div class="coass-field" style="margin-bottom:10px">
          <input class="coass-input" type="search" data-coass-bed-search="atlas" value="${esc(ui.atlasQuery)}" placeholder="Cari saraf kranial (mis. CN VII, Bell palsy, pupil, ptosis, uvula, lidah)...">
        </div>
        <div class="coass-study-stack">
          ${cnList.map(c => {
            const rk = `cn_${c.num}`;
            const showAns = !ui.atlasRecall || Boolean(ui.atlasRevealed[rk]);
            return `<div class="coass-study-card">
              <div class="coass-study-badges">
                <span class="coass-badge coass-badge-blue">${esc(c.num)}</span>
                <span class="coass-badge coass-badge-slate">${esc(c.fn)}</span>
              </div>
              <div class="coass-study-title" style="margin-bottom:9px">N. ${esc(c.name)}</div>
              <div class="coass-pf-3pt">
                <div class="coass-study-box is-teal">
                  <div class="coass-study-lbl"><span>1. Cara Pemeriksaan</span></div>
                  <div>${esc(c.how)}</div>
                </div>
                <div class="coass-study-grid">
                  <div class="coass-study-box is-amber ${showAns ? '' : 'coass-recall-mask is-hidden'}" ${showAns ? '' : `data-coass-act="bed-atlas-reveal" data-key="${esc(rk)}"`}>
                    <div class="coass-study-lbl"><span>2. Hasil Abnormal / Positif</span></div>
                    <div class="coass-recall-text">${esc(c.pos)}</div>
                    ${!showAns ? '<span class="coass-recall-hint">Klik untuk membuka</span>' : ''}
                  </div>
                  <div class="coass-study-box is-green ${showAns ? '' : 'coass-recall-mask is-hidden'}" ${showAns ? '' : `data-coass-act="bed-atlas-reveal" data-key="${esc(rk)}"`}>
                    <div class="coass-study-lbl"><span>3. Arti Klinis &amp; Lokalisasi</span></div>
                    <div class="coass-recall-text">${esc(c.meaning)}</div>
                    ${!showAns ? '<span class="coass-recall-hint">Klik untuk membuka</span>' : ''}
                  </div>
                </div>
              </div>
            </div>`;
          }).join('') || '<div class="coass-list-item">Tidak ada saraf kranial yang cocok.</div>'}
        </div>
      ` : ''}

      ${ui.atlasTab === 'proc' ? `
        ${PROCEDURES.map(pr => `<div class="coass-list-item">
          <b>${esc(pr.title)}</b>
          <div style="font-size:12px;color:var(--muted);margin:5px 0 8px"><b>Persiapan Alat:</b> ${esc(pr.tools)}</div>
          ${pr.steps.map((st, idx) => {
            const k = `${pr.id}_${idx}`;
            return `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:5px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" data-coass-bed-pr="${esc(k)}" ${ui.procChecks[k] ? 'checked' : ''}>
              <span style="${ui.procChecks[k] ? 'text-decoration:line-through;opacity:.65' : ''}">${idx + 1}. ${esc(st)}</span>
            </label>`;
          }).join('')}
        </div>`).join('')}
      ` : ''}
    </div>`;
  }

  /* ── ACTION / INPUT / SUBMIT HANDLERS ───────────────────────────────── */
  function handleAction(act, btn, rerender) {
    if (act === 'bed-pump-preset') {
      ui.pumpPreset = btn.dataset.id || 'ne';
      const cur = PUMP_PRESETS.find(p => p.id === ui.pumpPreset) || PUMP_PRESETS[0];
      ui.forms.pump = { weightKg: ui.forms.pump.weightKg || '60', doseVal: String(cur.defDose), amt: String(cur.amt), totalMl: String(cur.vol) };
      ui.pumpOut = '';
      rerender();
      return true;
    }
    if (act === 'bed-score-tab') { ui.scoreTab = btn.dataset.tab || 'egfr'; ui.scoreOut = ''; rerender(); return true; }
    if (act === 'bed-drug-toggle') {
      const id = btn.dataset.id;
      if (id) {
        if (ui.selectedDrugs.includes(id)) ui.selectedDrugs = ui.selectedDrugs.filter(x => x !== id);
        else ui.selectedDrugs = [...ui.selectedDrugs, id];
      }
      rerender();
      return true;
    }
    if (act === 'bed-drug-clear') { ui.selectedDrugs = []; rerender(); return true; }
    if (act === 'bed-lab-tab') { ui.labTab = btn.dataset.tab || 'agd'; ui.labOut = ''; rerender(); return true; }
    if (act === 'bed-code-pick') { ui.codeSelected = btn.dataset.id || 'cc_arrest'; rerender(); return true; }
    if (act === 'bed-code-timer') {
      if (ui.codeTimerId) { clearInterval(ui.codeTimerId); ui.codeTimerId = null; }
      else {
        ui.codeTimerId = setInterval(() => {
          ui.codeTimerSec = Math.max(0, ui.codeTimerSec - 1);
          const el = document.getElementById('coassCodeTimer');
          if (el) el.textContent = fmtMMSS(ui.codeTimerSec);
          if (ui.codeTimerSec <= 0) {
            clearInterval(ui.codeTimerId);
            ui.codeTimerId = null;
            window.showToast?.('2 Menit Selesai — Evaluasi Irama / Nadi / TTV Sekarang!');
            rerender();
          }
        }, 1000);
      }
      rerender();
      return true;
    }
    if (act === 'bed-code-reset') {
      if (ui.codeTimerId) clearInterval(ui.codeTimerId);
      ui.codeTimerId = null;
      ui.codeTimerSec = 120;
      ui.codeChecks = {};
      saveBedsideStore();
      rerender();
      return true;
    }
    if (act === 'bed-atlas-tab') {
      const allowed = new Set(['ausc', 'pf', 'cn12', 'proc']);
      ui.atlasTab = allowed.has(btn.dataset.tab) ? btn.dataset.tab : 'pf';
      if (ui.atlasTab !== 'ausc') window.CLINED_COASS_AUSCULTATION?.stop?.();
      rerender();
      return true;
    }
    if (act === 'bed-atlas-dept') { ui.atlasDept = btn.dataset.dept || 'ALL'; rerender(); return true; }
    if (act === 'bed-atlas-recall') { ui.atlasRecall = !ui.atlasRecall; ui.atlasRevealed = {}; rerender(); return true; }
    if (act === 'bed-atlas-reveal') {
      const k = btn.dataset.key;
      if (k) ui.atlasRevealed[k] = true;
      rerender();
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    if (el.dataset.coassBedCc) {
      ui.codeChecks[el.dataset.coassBedCc] = el.checked;
      saveBedsideStore();
      rerender();
      return true;
    }
    if (el.dataset.coassBedPr) {
      ui.procChecks[el.dataset.coassBedPr] = el.checked;
      saveBedsideStore();
      rerender();
      return true;
    }
    if (el.dataset.coassBedSearch === 'atlas') {
      ui.atlasQuery = el.value || '';
      const pos = typeof el.selectionStart === 'number' ? el.selectionStart : null;
      clearTimeout(atlasSearchTimer);
      atlasSearchTimer = setTimeout(() => {
        rerender();
        const nextEl = document.querySelector('[data-coass-bed-search="atlas"]');
        if (nextEl) {
          nextEl.focus();
          try { if (pos !== null) nextEl.setSelectionRange(pos, pos); } catch {}
        }
      }, 120);
      return true;
    }
    return false;
  }

  function handleSubmit(kind, fd, rerender) {
    if (kind === 'bed-pump-calc') {
      ui.forms.pump = {
        weightKg: String(fd.get('weightKg') ?? '60'),
        doseVal: String(fd.get('doseVal') ?? '0'),
        amt: String(fd.get('amt') ?? '1'),
        totalMl: String(fd.get('totalMl') ?? '50')
      };
      const w = Math.max(1, Number(fd.get('weightKg')) || 60);
      const d = Math.max(0, Number(fd.get('doseVal')) || 0);
      const amt = Math.max(0.001, Number(fd.get('amt')) || 1);
      const vol = Math.max(1, Number(fd.get('totalMl')) || 50);
      const unit = String(fd.get('doseUnit') || 'mcg_kg_min');
      const amtUnit = String(fd.get('amtUnit') || 'mg');
      let mlHr = 0, concText = '';
      if (unit === 'mcg_kg_min') {
        const conc = amtUnit === 'mg' ? (amt * 1000) / vol : amt / vol;
        mlHr = (d * w * 60) / conc;
        concText = `${conc.toFixed(1)} mcg/mL`;
      } else if (unit === 'mcg_min') {
        const conc = amtUnit === 'mg' ? (amt * 1000) / vol : amt / vol;
        mlHr = (d * 60) / conc;
        concText = `${conc.toFixed(1)} mcg/mL`;
      } else if (unit === 'mg_min') {
        const conc = amt / vol;
        mlHr = (d * 60) / conc;
        concText = `${conc.toFixed(2)} mg/mL`;
      } else if (unit === 'mg_hr') {
        const conc = amt / vol;
        mlHr = d / conc;
        concText = `${conc.toFixed(2)} mg/mL`;
      } else {
        const conc = amt / vol;
        mlHr = d / conc;
        concText = `${conc.toFixed(2)} ${amtUnit}/mL`;
      }
      const concMeqL = unit === 'meq_hr' ? (amt / vol) * 1000 : 0;
      const kclWarn = (unit === 'meq_hr' && (d > 10 || concMeqL > 40))
        ? `<br><span class="coass-txt-danger"><b>PERINGATAN WAJIB Vena Sentral (CVC):</b> ${concMeqL > 40 ? `Konsentrasi <b>${concMeqL.toFixed(0)} mEq/L</b> melebihi batas vena perifer (≤40 mEq/L)` : ''}${concMeqL > 40 && d > 10 ? ' dan ' : ''}${d > 10 ? `kecepatan <b>${d} mEq/jam</b> melebihi batas perifer (≤10 mEq/jam)` : ''}! Berikan lewat <b>CVC + monitor EKG kontinu</b>. Untuk jalur perifer, encerkan ≤40 mEq/L (mis. 25 mEq dalam ≥500–1000 mL NaCl 0,9%) dengan kecepatan ≤10 mEq/jam.</span>`
        : '';
      ui.pumpOut = `<b>Kecepatan Syringe Pump: <span style="font-size:18px;color:var(--sky-text,#0284c7)">${mlHr.toFixed(2)} mL/jam</span></b><br>Konsentrasi pengenceran: <b>${concText}</b> · BB ${w} kg · Dosis ${d} ${esc(unit.replace(/_/g, '/'))}.${kclWarn}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-egfr') {
      ui.forms.egfr = { scr: String(fd.get('scr') ?? '1.4'), age: String(fd.get('age') ?? '55'), sex: String(fd.get('sex') || 'M') };
      const cr = Math.max(0.1, Number(fd.get('scr')) || 1);
      const age = Math.max(18, Math.min(110, Number(fd.get('age')) || 40));
      const isF = String(fd.get('sex')) === 'F';
      const k = isF ? 0.7 : 0.9, alpha = isF ? -0.241 : -0.302, ratio = cr / k;
      const egfr = Math.round(142 * Math.pow(Math.min(ratio, 1), alpha) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, age) * (isF ? 1.012 : 1));
      const st = egfr >= 90 ? 'G1 (Normal)' : (egfr >= 60 ? 'G2 (Ringan)' : (egfr >= 45 ? 'G3a' : (egfr >= 30 ? 'G3b' : (egfr >= 15 ? 'G4 (Berat)' : 'G5 (Gagal Ginjal / RRT)'))));
      ui.scoreOut = `<b>eGFR (CKD-EPI 2021): ${egfr} mL/mnt/1.73m²</b> · Stadium KDIGO: <b>${st}</b>.${egfr < 30 ? '<br>Peringatan: Tunda Metformin & sesuaikan dosis antibiotik/obat renal.' : ''}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-qsofa') {
      ui.forms.qsofa = { rr: Boolean(fd.get('rr')), ment: Boolean(fd.get('ment')), sbp: Boolean(fd.get('sbp')) };
      const s = (ui.forms.qsofa.rr ? 1 : 0) + (ui.forms.qsofa.ment ? 1 : 0) + (ui.forms.qsofa.sbp ? 1 : 0);
      const rec = s >= 2
        ? 'POSITIF (≥2): Risiko tinggi mortalitas/ICU! Segera nilai SOFA penuh, ukur laktat, kultur darah, antibiotik spektrum luas <1 jam, & kristaloid 30 mL/kg bila hipotensi/laktat ≥4.'
        : 'Skor <2: Tetap pantau klinis & NEWS2 secara serial bila dicurigai infeksi (qSOFA negatif tidak menyingkirkan sepsis dini).';
      ui.scoreOut = `<b>Skor qSOFA (Sepsis-3): ${s}/3</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-ca') {
      const ca = Number(fd.get('ca')) || 8.5, alb = Number(fd.get('alb')) || 4.0;
      const corr = (ca + 0.8 * (4 - alb)).toFixed(2);
      const cls = Number(corr) < 8.5 ? 'Hipokalsemia sejati' : (Number(corr) > 10.2 ? 'Hiperkalsemia sejati' : 'Normokalsemia (8.5–10.2 mg/dL)');
      ui.scoreOut = `<b>Kalsium Terkoreksi: ${corr} mg/dL</b> (${cls}).`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-cha2') {
      const score = ['c', 'h', 'a2', 'd', 's2', 'v', 'a1'].reduce((acc, k) => acc + (Number(fd.get(k)) || 0), 0);
      const rec = score >= 2 ? 'Indikasi kuat Antikoagulan Oral (DOAC lini-1 / Warfarin INR 2–3).' : (score === 1 ? 'Pertimbangkan Antikoagulan Oral (nilai risiko perdarahan HAS-BLED).' : 'Risiko rendah — tidak perlu antikoagulan.');
      ui.scoreOut = `<b>CHA2DS2-VA (ESC 2024): ${score}/8</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-child') {
      const s = ['bil', 'alb', 'inr', 'asc', 'enc'].reduce((a, k) => a + (Number(fd.get(k)) || 1), 0);
      const cls = s <= 6 ? 'Class A (5–6 · Terkompensasi)' : (s <= 9 ? 'Class B (7–9 · Gangguan Bermakna)' : 'Class C (10–15 · Dekompensata Berat)');
      ui.scoreOut = `<b>Child-Pugh Score: ${s}</b> → <b>${cls}</b>.`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-news2') {
      ui.forms.news2 = {
        rr: String(fd.get('rr') ?? '22'),
        spo2: String(fd.get('spo2') ?? '94'),
        spo2Scale: String(fd.get('spo2Scale') || '1'),
        sbp: String(fd.get('sbp') ?? '105'),
        hr: String(fd.get('hr') ?? '104'),
        temp: String(fd.get('temp') ?? '38.2'),
        avpu: String(fd.get('avpu') ?? '0')
      };
      const rr = Number(fd.get('rr')) || 16, sp = Number(fd.get('spo2')) || 98, sbp = Number(fd.get('sbp')) || 120, hr = Number(fd.get('hr')) || 80, tp = Number(fd.get('temp')) || 37, av = Number(fd.get('avpu')) || 0;
      const scale2 = ui.forms.news2.spo2Scale === '2';
      const onO2 = av === 2 || av === 5;
      const pO2 = onO2 ? 2 : 0;
      const pAvpu = (av === 3 || av === 5) ? 3 : 0;
      const pRR = (rr <= 8 || rr >= 25) ? 3 : (rr >= 21 ? 2 : (rr <= 11 ? 1 : 0));
      const pSp = scale2
        ? (sp <= 83 ? 3 : (sp <= 85 ? 2 : (sp <= 87 ? 1 : (sp <= 92 ? 0 : (!onO2 ? 0 : (sp <= 94 ? 1 : (sp <= 96 ? 2 : 3)))))))
        : (sp <= 91 ? 3 : (sp <= 93 ? 2 : (sp <= 95 ? 1 : 0)));
      const pBP = (sbp <= 90 || sbp >= 220) ? 3 : (sbp <= 100 ? 2 : (sbp <= 110 ? 1 : 0));
      const pHR = (hr <= 40 || hr >= 131) ? 3 : (hr >= 111 ? 2 : (hr <= 50 || hr >= 91 ? 1 : 0));
      const pT = tp <= 35 ? 3 : (tp >= 39.1 ? 2 : (tp <= 36 || tp >= 38.1 ? 1 : 0));
      const tot = pRR + pSp + pO2 + pBP + pHR + pT + pAvpu;
      const hasSingle3 = [pRR, pSp, pBP, pHR, pT, pAvpu].some(p => p === 3);
      const tier = tot >= 7
        ? 'RISIKO TINGGI (≥7): Eskalasi segera / Tim Emergensi / ICU + pantau kontinu!'
        : (tot >= 5
          ? 'RISIKO SEDANG (5–6): Evaluasi dokter segera + pantau TTV tiap 1 jam.'
          : (hasSingle3
            ? 'RISIKO RENDAH–SEDANG (Red Score · Skor 3 pada 1 parameter tunggal): Evaluasi dokter segera + pantau minimal tiap 1 jam!'
            : 'RISIKO RENDAH (0–4): Observasi rutin bangsal tiap 4–6 jam.'));
      ui.scoreOut = `<b>Skor NEWS2 (${scale2 ? 'Skala 2 PPOK' : 'Skala 1'}): ${tot}</b>${hasSingle3 && tot < 5 ? ' <span class="coass-badge coass-badge-red">Red Score (3 di 1 parameter)</span>' : ''} → <b>${tier}</b>`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-alvarado') {
      const keys = ['m', 'a', 'n', 't', 'r', 'e', 'l', 's'];
      keys.forEach(k => { ui.forms.alvarado[k] = Boolean(fd.get(k)); });
      const s = keys.reduce((acc, k) => acc + (Number(fd.get(k)) || 0), 0);
      const rec = s >= 7 ? 'Sangat sugestif Apendisitis Akut (≥7) → konsul Bedah segera.' : (s >= 5 ? 'Kemungkinan Apendisitis (5–6) → observasi & USG/CT Abdomen.' : 'Kecil kemungkinan Apendisitis (0–4).');
      ui.scoreOut = `<b>Skor Alvarado: ${s}/10</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-centor') {
      ui.forms.centor = {
        fev: Boolean(fd.get('fev')),
        nocough: Boolean(fd.get('nocough')),
        node: Boolean(fd.get('node')),
        tonsil: Boolean(fd.get('tonsil')),
        age: String(fd.get('age') ?? '0')
      };
      const s = (ui.forms.centor.fev ? 1 : 0) + (ui.forms.centor.nocough ? 1 : 0) + (ui.forms.centor.node ? 1 : 0) + (ui.forms.centor.tonsil ? 1 : 0) + (Number(ui.forms.centor.age) || 0);
      const rec = s >= 4
        ? 'Risiko tinggi GAS (≥4 · ~51–53%): pertimbangkan antibiotik empiris (Amoksisilin 500 mg 3×1 / 10 hari atau Penisilin V) atau konfirmasi RADT.'
        : (s >= 2 ? 'Risiko sedang (2–3 · ~11–35%): idealnya lakukan RADT/kultur tenggorok; beri antibiotik bila positif atau klinis sangat sugestif.' : 'Risiko sangat rendah (≤1 · <10%): kemungkinan besar VIRUS → cukup terapi simtomatik, TIDAK perlu antibiotik!');
      ui.scoreOut = `<b>Skor Centor / McIsaac: ${s}</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-apgar') {
      ui.forms.apgar = { a: String(fd.get('a') ?? '2'), p: String(fd.get('p') ?? '2'), g: String(fd.get('g') ?? '2'), act: String(fd.get('act') ?? '2'), r: String(fd.get('r') ?? '2') };
      const s = ['a', 'p', 'g', 'act', 'r'].reduce((acc, k) => acc + (Number(ui.forms.apgar[k]) || 0), 0);
      const rec = s >= 7
        ? 'Bayi Bugar (7–10): perawatan rutin, IMD, hangatkan & pantau.'
        : (s >= 4 ? 'Asfiksia Sedang (4–6): stimulasi, bersihkan jalan napas, evaluasi VTP / O2 sesuai NRP, nilai ulang menit ke-5.' : 'Asfiksia Berat (0–3): RESUSITASI NEONATUS SEGERA (VTP → Kompresi Dada bila LDJ <60), ulangi APGAR tiap 5 mnt sampai menit ke-20!');
      ui.scoreOut = `<b>Skor APGAR: ${s}/10</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-bishop') {
      ui.forms.bishop = { dil: String(fd.get('dil') ?? '1'), eff: String(fd.get('eff') ?? '1'), sta: String(fd.get('sta') ?? '1'), cons: String(fd.get('cons') ?? '1'), pos: String(fd.get('pos') ?? '1') };
      const s = ['dil', 'eff', 'sta', 'cons', 'pos'].reduce((acc, k) => acc + (Number(ui.forms.bishop[k]) || 0), 0);
      const rec = s >= 8
        ? 'Serviks Matang / Favorable (≥8): peluang tinggi berhasil induksi persalinan pervaginam (Oksitosin drip / amniotomi).'
        : (s >= 6 ? 'Borderline (6–7): pertimbangkan pematangan serviks atau induksi sesuai indikasi obstetri.' : 'Serviks Belum Matang (≤5): perlu pematangan serviks (ripening — Misoprostol dosis rendah / kateter Foley transservikal) sebelum Oksitosin.');
      ui.scoreOut = `<b>Skor Bishop: ${s}/13</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-hasbled') {
      const keys = ['h', 'renal', 'liver', 's', 'b', 'l', 'e', 'd1', 'd2'];
      keys.forEach(k => { ui.forms.hasbled[k] = Boolean(fd.get(k)); });
      const s = keys.reduce((acc, k) => acc + (ui.forms.hasbled[k] ? 1 : 0), 0);
      const rec = s >= 3
        ? 'Risiko Perdarahan TINGGI (≥3): BUKAN kontraindikasi mutlak antikoagulan! Kontrol ketat TD (<140), stop NSAID/alkohol, pertimbangkan PPI, & follow-up lebih rapat.'
        : 'Risiko perdarahan rendah–sedang (0–2): antikoagulan aman diberikan sesuai skor CHA2DS2-VA dengan pemantauan rutin.';
      ui.scoreOut = `<b>Skor HAS-BLED: ${s}/9</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-heart') {
      ui.forms.heart = { hist: String(fd.get('hist') ?? '1'), ecg: String(fd.get('ecg') ?? '1'), age: String(fd.get('age') ?? '1'), risk: String(fd.get('risk') ?? '1'), trop: String(fd.get('trop') ?? '0') };
      const s = ['hist', 'ecg', 'age', 'risk', 'trop'].reduce((acc, k) => acc + (Number(ui.forms.heart[k]) || 0), 0);
      const rec = s >= 7
        ? 'RISIKO TINGGI (7–10 · MACE ~50–65%): rawat ICCU/HCU, terapi SKA penuh (DAPT + antikoagulan), & strategi invasif dini (PCI)!'
        : (s >= 4 ? 'RISIKO SEDANG (4–6 · MACE ~12–17%): rawat observasi, serial Troponin + EKG, evaluasi kardiologi.' : 'RISIKO RENDAH (0–3 · MACE <2%): pertimbangkan rawat jalan aman bila Troponin serial negatif & EKG normal.');
      ui.scoreOut = `<b>HEART Score: ${s}/10</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-nihss') {
      const keys = ['loc', 'locQ', 'locC', 'gaze', 'vis', 'face', 'armL', 'armR', 'legL', 'legR', 'ataxia', 'sens', 'lang', 'dys', 'neglect'];
      keys.forEach(k => { ui.forms.nihss[k] = String(fd.get(k) ?? '0'); });
      const s = keys.reduce((acc, k) => acc + (Number(ui.forms.nihss[k]) || 0), 0);
      const cls = s === 0
        ? 'Tidak ada defisit (0)'
        : (s <= 4 ? 'Stroke Ringan (1–4)'
        : (s <= 15 ? 'Stroke Sedang (5–15 · kandidat kuat trombolisis IV bila CT non-ICH & onset ≤4,5 jam)'
        : (s <= 20 ? 'Stroke Sedang–Berat (16–20 · waspada LVO / evaluasi trombektomi mekanik + trombolisis IV)'
        : 'Stroke Berat (21–42 · risiko tinggi LVO/edema serebri → trombektomi + ICU)')));
      ui.scoreOut = `<b>NIHSS Penuh: ${s} / 42</b> → <b>${cls}</b>.`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-wellsdvt') {
      const posKeys = ['cancer', 'paral', 'bed', 'tend', 'leg', 'calf', 'pit', 'collat', 'prev'];
      posKeys.forEach(k => { ui.forms.wellsdvt[k] = Boolean(fd.get(k)); });
      ui.forms.wellsdvt.alt = Boolean(fd.get('alt'));
      const s = posKeys.reduce((a, k) => a + (ui.forms.wellsdvt[k] ? 1 : 0), 0) - (ui.forms.wellsdvt.alt ? 2 : 0);
      const rec = s >= 2
        ? 'DVT LIKELY (≥2): Risiko tinggi → lakukan USG Doppler Kompresi Vena segera (bila negatif & D-dimer +, ulang USG 1 minggu).'
        : 'DVT UNLIKELY (≤1): Cek D-dimer dulu! Bila D-dimer negatif, DVT tersingkirkan aman tanpa USG.';
      ui.scoreOut = `<b>Wells Score DVT: ${s} poin</b> → <b>${rec}</b>`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-perc') {
      const keys = ['age50', 'hr100', 'spo2', 'hemo', 'estro', 'surg', 'prev', 'leg'];
      keys.forEach(k => { ui.forms.perc[k] = Boolean(fd.get(k)); });
      const hits = keys.filter(k => ui.forms.perc[k]).length;
      const rec = hits === 0
        ? 'PERC NEGATIF (0/8): Bila probabilitas klinis pra-uji RENDAH (&lt;15%), Emboli Paru tersingkirkan (&lt;2% risiko) — TIDAK perlu D-dimer atau CTPA!'
        : `PERC POSITIF (${hits}/8): Tidak dapat menyingkirkan PE dengan PERC → lanjutkan evaluasi Wells PE + D-dimer / CTPA.`;
      ui.scoreOut = `<b>PERC Rule: ${hits}/8 kriteria terpenuhi</b> → <b>${rec}</b>`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-meld') {
      ui.forms.meld = {
        bili: String(fd.get('bili') ?? '2.2'), inr: String(fd.get('inr') ?? '1.6'),
        cr: String(fd.get('cr') ?? '1.5'), na: String(fd.get('na') ?? '132'), hd: Boolean(fd.get('hd'))
      };
      const bili = Math.max(1.0, Number(fd.get('bili')) || 1.0);
      const inr = Math.max(1.0, Number(fd.get('inr')) || 1.0);
      const rawCr = ui.forms.meld.hd ? 4.0 : (Number(fd.get('cr')) || 1.0);
      const cr = Math.max(1.0, Math.min(4.0, rawCr));
      const na = Math.max(125, Math.min(137, Number(fd.get('na')) || 137));
      const meldRaw = 9.57 * Math.log(cr) + 3.78 * Math.log(bili) + 11.2 * Math.log(inr) + 6.43;
      const meld = Math.max(6, Math.min(40, Math.round(meldRaw)));
      const meldNa = meld > 11
        ? Math.max(6, Math.min(40, Math.round(meld + 1.32 * (137 - na) - (0.033 * meld * (137 - na)))))
        : meld;
      const mort = meldNa <= 9 ? '~1,9%' : (meldNa <= 19 ? '~6%' : (meldNa <= 29 ? '~19,6%' : (meldNa <= 39 ? '~52,6%' : '>71%')));
      ui.scoreOut = `<b>MELD-Na Score: ${meldNa}</b> (MELD dasar: ${meld}) · Estimasi Mortalitas 90 Hari: <b>${mort}</b>.${meldNa >= 15 ? ' Skor ≥15 → indikasi evaluasi rujukan hepatologi / transplantasi hati.' : ''}`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-gbs') {
      ui.forms.gbs = {
        ur: String(fd.get('ur') ?? '45'), hb: String(fd.get('hb') ?? '9.5'), sex: String(fd.get('sex') || 'M'),
        sbp: String(fd.get('sbp') ?? '105'), hr100: Boolean(fd.get('hr100')), melena: Boolean(fd.get('melena')),
        syncope: Boolean(fd.get('syncope')), liver: Boolean(fd.get('liver')), hf: Boolean(fd.get('hf'))
      };
      const urMg = Number(fd.get('ur')) || 20;
      const bunMmol = urMg / 6.006; // Ureum mg/dL -> mmol/L (MW Urea 60.06)
      const hb = Number(fd.get('hb')) || 12;
      const isF = ui.forms.gbs.sex === 'F';
      const sbp = Number(fd.get('sbp')) || 120;
      const pUr = bunMmol >= 25 ? 6 : (bunMmol >= 10 ? 4 : (bunMmol >= 8 ? 3 : (bunMmol >= 6.5 ? 2 : 0)));
      const pHb = isF
        ? (hb < 10 ? 6 : (hb < 12 ? 1 : 0))
        : (hb < 10 ? 6 : (hb < 12 ? 3 : (hb < 13 ? 1 : 0)));
      const pBp = sbp < 90 ? 3 : (sbp < 100 ? 2 : (sbp < 110 ? 1 : 0));
      const s = pUr + pHb + pBp + (ui.forms.gbs.hr100 ? 1 : 0) + (ui.forms.gbs.melena ? 1 : 0) + (ui.forms.gbs.syncope ? 2 : 0) + (ui.forms.gbs.liver ? 2 : 0) + (ui.forms.gbs.hf ? 2 : 0);
      const rec = s <= 1
        ? 'RISIKO SANGAT RENDAH (0–1 · ACG/ESGE): Kandidat rawat jalan aman + PPI oral & jadwal endoskopi poliklinik.'
        : (s >= 6 ? 'RISIKO TINGGI (≥6): Kemungkinan besar butuh transfusi / endoskopi terapeutik (<24 jam, atau <12 jam bila tidak stabil) + PPI IV!' : 'RISIKO SEDANG (2–5): Rawat inap observasi, puasa, PPI IV, & endoskopi dalam 24 jam.');
      ui.scoreOut = `<b>Glasgow-Blatchford Score (UGIB): ${s} / 23</b> (Ureum ${bunMmol.toFixed(1)} mmol/L) → <b>${rec}</b>`;
      rerender();
      return true;
    }
    if (kind === 'bed-score-panss') {
      ['p4', 'p7', 'g4', 'g8', 'g14'].forEach(k => { ui.forms.panss[k] = String(fd.get(k) ?? '3'); });
      const s = ['p4', 'p7', 'g4', 'g8', 'g14'].reduce((acc, k) => acc + Math.max(1, Math.min(7, Number(fd.get(k)) || 1)), 0);
      const rec = s >= 20 ? 'Agitasi Berat (≥20) → risiko tinggi bahaya, segera trankuilasi cepat IM & pengamanan.' : (s >= 15 ? 'Agitasi Sedang–Bermakna (15–19) → de-eskalasi + pertimbangkan antipsikotik oral/IM.' : 'Agitasi Ringan (<15) → de-eskalasi verbal & terapi oral.');
      ui.scoreOut = `<b>Total PANSS-EC: ${s}/35</b> → ${rec}`;
      rerender();
      return true;
    }
    if (kind === 'bed-transfuse-calc') {
      ui.forms.transfuse = {
        prod: String(fd.get('prod') || 'prc'),
        kg: String(fd.get('kg') ?? '60'),
        hbNow: String(fd.get('hbNow') ?? '6.8'),
        hbTarget: String(fd.get('hbTarget') ?? '10'),
        be: String(fd.get('be') ?? ''),
        neoDay: String(fd.get('neoDay') ?? '1'),
        neoKg: String(fd.get('neoKg') ?? '3.0')
      };
      const prod = ui.forms.transfuse.prod;
      const kg = Math.max(1, Number(fd.get('kg')) || 60);
      const hbNow = Math.max(1, Number(fd.get('hbNow')) || 7);
      const hbTarget = Math.max(hbNow, Number(fd.get('hbTarget')) || 10);
      const deltaHb = Math.max(0, hbTarget - hbNow);
      const lines = [];
      if (prod === 'tc') {
        const units = Math.max(1, Math.round(kg / 10));
        lines.push(`<b>Transfusi Trombosit (TC):</b> ±<b>${units} unit TC</b> (atau 1 kantong Aferesis) untuk BB ${kg} kg · 1 unit/10 kgBB menaikkan trombosit ~20.000–50.000/µL.`);
      } else {
        const factor = prod === 'wb' ? 6 : 4;
        const ml = Math.round(deltaHb * kg * factor);
        const bagVol = prod === 'wb' ? 350 : 250;
        const bags = ml > 0 ? Math.ceil(ml / bagVol) : 0;
        if (ml <= 0) {
          lines.push(`<b>Transfusi ${prod.toUpperCase()}:</b> <b>0 mL (0 kantong)</b> — Hb saat ini (${hbNow} g/dL) sudah mencapai/melebihi target (${hbTarget} g/dL).`);
        } else {
          lines.push(`<b>Transfusi ${prod.toUpperCase()}:</b> ΔHb ${deltaHb.toFixed(1)} × ${kg} kg × ${factor} = <b>${ml} mL</b> (~<b>${bags} kantong</b> @${bagVol} mL). Berikan 1 kantong/2–4 jam (hati-hati TACO pada gagal jantung/lansia; cek Hb pascatransfusi!).`);
        }
      }
      const beRaw = String(fd.get('be') ?? '').trim();
      if (beRaw !== '' && Number.isFinite(Number(beRaw)) && Number(beRaw) < 0) {
        const defMeq = Math.round(0.3 * kg * Math.abs(Number(beRaw)));
        const halfMeq = Math.round(defMeq / 2);
        lines.push(`<b>Koreksi Bikarbonat (Meylon 8,4% = 1 mEq/mL):</b> Defisit total 0,3 × ${kg} × |${Number(beRaw)}| = <b>${defMeq} mEq</b>. Berikan ½ dosis dulu (<b>${halfMeq} mEq / mL</b>) pelan hanya bila asidosis metabolik berat <b>pH &lt;7,10</b> (<b>pada KAD: hanya bila pH &lt;7,0</b> per ADA 2024!) + ventilasi adekuat, lalu cek ulang AGD.`);
      }
      const neoDay = Math.max(1, Math.min(7, Number(fd.get('neoDay')) || 1));
      const neoKg = Math.max(0.5, Number(fd.get('neoKg')) || 3.0);
      const mlPerKg = [60, 80, 100, 120, 140, 150, 150][neoDay - 1];
      const neoTotal = Math.round(mlPerKg * neoKg);
      lines.push(`<b>Cairan Rumatan Neonatus (Hari ke-${neoDay}, BB ${neoKg} kg):</b> ${mlPerKg} mL/kg/hr = <b>${neoTotal} mL/24 jam</b> (<b>${(neoTotal / 24).toFixed(1)} mL/jam</b> · D10% hari 1–2, tambah elektrolit mulai hari ≥2–3).`);
      ui.transfuseOut = lines.join('<br>');
      rerender();
      return true;
    }
    if (kind === 'bed-lab-agd') {
      ui.forms.labAgd = {
        ph: String(fd.get('ph') ?? '7.22'), paco2: String(fd.get('paco2') ?? '24'), hco3: String(fd.get('hco3') ?? '10'),
        na: String(fd.get('na') ?? '138'), cl: String(fd.get('cl') ?? '102'), alb: String(fd.get('alb') ?? '3.2')
      };
      const ph = Number(fd.get('ph')), co2 = Number(fd.get('paco2')), hco3 = Number(fd.get('hco3')), na = Number(fd.get('na')) || 140, cl = Number(fd.get('cl')) || 104, alb = Number(fd.get('alb')) || 4.0;
      let prim = 'Normal';
      if (ph < 7.35) prim = (hco3 < 22 && co2 > 45) ? 'Asidosis Campuran (Metabolik + Respiratorik)' : (hco3 < 22 ? 'Asidosis Metabolik' : (co2 > 45 ? 'Asidosis Respiratorik' : 'Asidemia Ringan'));
      else if (ph > 7.45) prim = (hco3 > 26 && co2 < 35) ? 'Alkalosis Campuran' : (hco3 > 26 ? 'Alkalosis Metabolik' : (co2 < 35 ? 'Alkalosis Respiratorik' : 'Alkalemia Ringan'));
      else if (hco3 < 22 && co2 < 35) prim = 'Asidosis Metabolik Terkompensasi Penuh';
      else if (hco3 > 26 && co2 > 45) prim = 'Alkalosis Metabolik / Asidosis Resp. Kronis Terkompensasi';
      const lines = [`<b>Gangguan Primer:</b> ${prim}`];
      const isMetAcidPrim = (ph < 7.35 && hco3 < 22) || (ph >= 7.35 && ph <= 7.40 && hco3 < 22 && co2 < 35);
      const isMetAlkPrim = (ph > 7.45 && hco3 > 26) || (ph > 7.40 && ph <= 7.45 && hco3 > 26 && co2 > 45);
      const isRespAcidPrim = (ph < 7.35 && co2 > 45 && hco3 >= 22);
      const isRespAlkPrim = (ph > 7.45 && co2 < 35 && hco3 <= 26);

      if (isMetAcidPrim) {
        const exp = 1.5 * hco3 + 8, lo = (exp - 2).toFixed(1), hi = (exp + 2).toFixed(1);
        const wNote = co2 < exp - 2 ? 'Kompensasi berlebih → curiga Alkalosis Respiratorik penyerta' : (co2 > exp + 2 ? 'Kompensasi tidak adekuat → curiga Asidosis Respiratorik penyerta' : 'Kompensasi respiratorik adekuat');
        lines.push(`<b>Rumus Winter (Asidosis Metabolik):</b> PaCO2 diharapkan ${lo}–${hi} mmHg (aktual ${co2}) → ${wNote}.`);
      } else if (isMetAlkPrim) {
        const exp = 0.7 * hco3 + 20, lo = (exp - 5).toFixed(1), hi = (exp + 5).toFixed(1);
        const mNote = co2 < exp - 5 ? 'PaCO2 lebih rendah → curiga Alkalosis Respiratorik penyerta' : (co2 > exp + 5 ? 'PaCO2 lebih tinggi → curiga Asidosis Respiratorik penyerta' : 'Kompensasi respiratorik adekuat');
        lines.push(`<b>Kompensasi Alkalosis Metabolik:</b> PaCO2 diharapkan ${lo}–${hi} mmHg (aktual ${co2}) → ${mNote}.`);
      } else if (isRespAcidPrim) {
        const dCo2 = (co2 - 40) / 10;
        const hco3Acute = (24 + dCo2 * 1).toFixed(1), hco3Chron = (24 + dCo2 * 4).toFixed(1);
        lines.push(`<b>Kompensasi Asidosis Respiratorik (Aturan 1–4):</b> HCO3 diharapkan Akut ≈${hco3Acute} mEq/L · Kronis ≈${hco3Chron} mEq/L (aktual ${hco3}).`);
      } else if (isRespAlkPrim) {
        const dCo2 = (40 - co2) / 10;
        const hco3Acute = (24 - dCo2 * 2).toFixed(1), hco3Chron = (24 - dCo2 * 5).toFixed(1);
        lines.push(`<b>Kompensasi Alkalosis Respiratorik (Aturan 2–5):</b> HCO3 diharapkan Akut ≈${hco3Acute} mEq/L · Kronis ≈${hco3Chron} mEq/L (aktual ${hco3}).`);
      }
      const ag = na - (cl + hco3), agCorr = ag + 2.5 * (4 - alb);
      lines.push(`<b>Anion Gap:</b> ${ag.toFixed(1)} · <b>Terkoreksi Albumin:</b> ${agCorr.toFixed(1)} mEq/L (${agCorr > 12 ? 'HAGMA >12: KAD, Laktat, Uremia, Toksin' : 'NAGMA/Normal ≤12: Diare, RTA, NaCl masif'}).`);
      if (agCorr > 12 && hco3 < 24) {
        const dr = ((agCorr - 12) / Math.max(0.5, 24 - hco3)).toFixed(2);
        const drNote = Number(dr) < 0.4 ? 'NAGMA hiperkloremik murni' : (Number(dr) < 0.8 ? 'HAGMA + NAGMA' : (Number(dr) <= 2 ? 'HAGMA murni' : 'HAGMA + Alkalosis Metabolik / Asidosis Resp. Kronis'));
        lines.push(`<b>Delta-Delta Ratio:</b> ${dr} (${drNote}).`);
      }
      ui.labOut = lines.join('<br>');
      rerender();
      return true;
    }
    if (kind === 'bed-lab-hemato') {
      ui.forms.labHemato = {
        hb: String(fd.get('hb') ?? '9.2'), mcv: String(fd.get('mcv') ?? '68'), rbc: String(fd.get('rbc') ?? '4.2'),
        wbc: String(fd.get('wbc') ?? '14500'), plt: String(fd.get('plt') ?? '85000'), ht: String(fd.get('ht') ?? '48')
      };
      const hb = Number(fd.get('hb')) || 12, mcv = Number(fd.get('mcv')) || 85, rbc = Number(fd.get('rbc')) || 4.5, wbc = Number(fd.get('wbc')) || 8000, plt = Number(fd.get('plt')) || 250000, ht = Number(fd.get('ht')) || 40;
      const lines = [];
      if (hb < 12) {
        const morph = mcv < 80 ? 'Anemia Mikrositik (curiga ADB vs Thalassemia)' : (mcv > 100 ? 'Anemia Makrositik (def. B12/Folat, hati)' : 'Anemia Normositik (perdarahan akut, penyakit kronis, PGK)');
        lines.push(`<b>Status Hb (${hb} g/dL):</b> ${morph}${hb < 7 ? ' — KRITIS <7 g/dL (pertimbangkan transfusi PRC bila simtomatik).' : '.'}`);
        if (mcv < 80 && rbc > 0) {
          const mentzer = (mcv / rbc).toFixed(1);
          lines.push(`<b>Mentzer Index (MCV/RBC):</b> ${mentzer} → ${Number(mentzer) < 13 ? '<b>&lt;13: mengarah ke Trait Thalassemia</b>' : '<b>&gt;13: mengarah ke Anemia Defisiensi Besi (ADB)</b>'}.`);
        }
      } else lines.push(`<b>Hb (${hb} g/dL):</b> Dalam batas normal.`);
      if (wbc > 12000 || wbc < 4000) lines.push(`<b>Leukosit (${wbc.toLocaleString('id-ID')}/µL):</b> Memenuhi kriteria SIRS (${wbc > 12000 ? 'Leukositosis' : 'Leukopenia'}).`);
      if (plt < 100000) lines.push(`<b>Trombosit (${plt.toLocaleString('id-ID')}/µL):</b> Trombositopenia bermakna${ht >= 45 ? ' + Ht tinggi (' + ht + '%) → waspada kebocoran plasma DBD!' : ''}${plt < 20000 ? ' (risiko perdarahan spontan!).' : '.'}`);
      ui.labOut = lines.join('<br>');
      rerender();
      return true;
    }
    if (kind === 'bed-lab-organs') {
      ui.forms.labOrgans = {
        ur: String(fd.get('ur') ?? '88'), cr: String(fd.get('cr') ?? '1.8'), age: String(fd.get('age') ?? '58'),
        sex: String(fd.get('sex') || 'M'), ast: String(fd.get('ast') ?? '160'), alt: String(fd.get('alt') ?? '240'), alp: String(fd.get('alp') ?? '110')
      };
      const ur = Number(fd.get('ur')) || 30, cr = Math.max(0.1, Number(fd.get('cr')) || 1), age = Number(fd.get('age')) || 50, isF = String(fd.get('sex')) === 'F';
      const ast = Number(fd.get('ast')) || 30, alt = Math.max(1, Number(fd.get('alt')) || 30), alp = Math.max(1, Number(fd.get('alp')) || 100);
      const bun = ur / 2.14, bunCr = (bun / cr).toFixed(1);
      const k = isF ? 0.7 : 0.9, alpha = isF ? -0.241 : -0.302, ratio = cr / k;
      const egfr = Math.round(142 * Math.pow(Math.min(ratio, 1), alpha) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, age) * (isF ? 1.012 : 1));
      const ulnAlt = 40, ulnAlp = 120;
      const rFactor = ((alt / ulnAlt) / (alp / ulnAlp)).toFixed(2);
      const liverPat = Number(rFactor) >= 5 ? 'Pola Hepatoseluler (R ≥5: Hepatitis virus/obat/iskemik)' : (Number(rFactor) <= 2 ? 'Pola Kolestatik (R ≤2: Obstruksi bilier/batu/tumor)' : 'Pola Campuran (R 2–5)');
      const astAlt = (ast / alt).toFixed(2);
      ui.labOut = `<b>Ginjal:</b> eGFR CKD-EPI 2021 = <b>${egfr} mL/mnt/1.73m²</b> · Rasio BUN:Cr = <b>${bunCr}:1</b> (${Number(bunCr) > 20 ? 'sugestif AKI prerenal / perdarahan GI atas' : 'intrinsik/normal'}).<br><b>Hati:</b> R-Factor = <b>${rFactor}</b> (ULN ALT ${ulnAlt} / ALP ${ulnAlp}) → <b>${liverPat}</b> · Rasio AST:ALT = ${astAlt}${Number(astAlt) >= 2 ? ' (≥2: sugestif penyakit hati alkoholik / sirosis)' : ''}.`;
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_BEDSIDE = {
    PUMP_PRESETS,
    DRUG_CATALOG,
    INTERACTIONS,
    CODE_CARDS,
    PF_MANEUVERS,
    CRANIAL_NERVES_12,
    PROCEDURES,
    renderSyringePumpTab,
    renderAdvancedScoresTab,
    renderTransfuseTab,
    renderDrugInteractTab,
    renderLabInterpreterView,
    renderCodeCardsView,
    renderExamAtlasView,
    focusCodeCard: id => { if (id) ui.codeSelected = String(id); },
    focusPfQuery: q => { ui.atlasTab = 'pf'; ui.atlasDept = 'ALL'; ui.atlasQuery = String(q || ''); },
    handleAction,
    handleInput,
    handleSubmit
  };
})();
