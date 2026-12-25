/* CLINED Goes to Co-Ass · Kumpulan Guideline & Konsensus Resmi per Stase (13 Stase)
   Kurasi terverifikasi dari organisasi profesi Indonesia (Kemenkes PNPK, PERKENI, PERKI, IDAI, POGI,
   PERDOSNI, PDSKJI, PERDAMI, PERHATI-KL, PERDOSKI, KKI) & internasional terbaru (ADA 2026, GOLD 2026,
   AHA/ASA 2026, AHA 2025, GINA 2025, DAS 2025, WSES 2025, ATLS 11th, KDIGO 2024, ESC 2024, Phoenix 2024,
   WHO 2023-2025, ACR). 100% offline-ready & tautan portal resmi terverifikasi. */
(() => {
  'use strict';

  const META = {
    version: '2026.2',
    updatedAt: '2026',
    driveRootUrl: 'https://drive.google.com/drive/folders/1pd6uG_2zFHUmXOCvw_4nKUsdn-Zw9PE2',
    driveGuidelinesUrl: 'https://drive.google.com/drive/folders/1wAAjJhV2XHki63Ra3t5mXb7_YpYfyflf',
    skdiPdfUrl: 'https://drive.google.com/file/d/1YG0JI8GgcoMn_dp-Nl9nUGwJFcQJxPxL/view',
    disclaimer: 'Ringkasan untuk pembelajaran Co-Ass di bawah supervisi DPJP. Selalu konfirmasi dosis akhir dengan PPK/Protap RS setempat dan dokumen asli organisasi profesi.'
  };

  const DRIVE_STASE = {
    'IPD': { folderUrl: 'https://drive.google.com/drive/folders/1oOsNmZQC5lwPeaBaXXs0DtY874jq0qAK', pocketPdfUrl: 'https://drive.google.com/file/d/1NqdbQSEp7xUOHjM8eGRm9mSxTvBUfsA7/view' },
    'Bedah': { folderUrl: 'https://drive.google.com/drive/folders/1HNQ0MMx71n6aVSzHPdVxLdKECjNgHwKq', pocketPdfUrl: 'https://drive.google.com/file/d/1fFBI9PYgmvxhhjDECvp0CXvlovnAr5IR/view' },
    'Anak': { folderUrl: 'https://drive.google.com/drive/folders/1iHmMwuTreRQvKIqOyUhJ8b0OWpeRUMal', pocketPdfUrl: 'https://drive.google.com/file/d/1425sIg6dIl5WGOslTVzzB12pVg5vshHy/view' },
    'Obgyn': { folderUrl: 'https://drive.google.com/drive/folders/1wzupZOOj2sogh2UIS3aySXdcYpwWjR10', pocketPdfUrl: 'https://drive.google.com/file/d/14PEopd1EpyemtLrVi45jdtkguDlsKSh8/view' },
    'Neurologi': { folderUrl: 'https://drive.google.com/drive/folders/1fsunWHebPRcpiE74UqWzS7-TOab956D6', pocketPdfUrl: 'https://drive.google.com/file/d/1-iXxwBn73ZI40YeE0ZKHW1dQzBatw-nG/view' },
    'Psikiatri': { folderUrl: 'https://drive.google.com/drive/folders/1wQM6I66oWzcM6lflwsDToqn__JngxxP5', pocketPdfUrl: 'https://drive.google.com/file/d/1ZW8ySNTS9F64zWgVGdImcS34bD8A3Scd/view' },
    'Mata': { folderUrl: 'https://drive.google.com/drive/folders/1izw8QxaHH5eaGu3cPWt2fEgV7mmu84PC', pocketPdfUrl: 'https://drive.google.com/file/d/1iWAveeQSAhSp81FgtYWwPL-G8uDSjC4d/view' },
    'THT-KL': { folderUrl: 'https://drive.google.com/drive/folders/1G9NzuwPiUDqOfZciZERgf1oHhE4oyEUI', pocketPdfUrl: 'https://drive.google.com/file/d/1rycwOCYX-93GEYT-EtgNWWSqVTD9jGFp/view' },
    'Kulit & Kelamin': { folderUrl: 'https://drive.google.com/drive/folders/11V1nmwp7l8DAHINBXAQYJTWg9Ph6juCQ', pocketPdfUrl: 'https://drive.google.com/file/d/1PfdaXusD5NzxYFqhIyE6lGtM2S2HnBpz/view' },
    'IGD & Anestesi': { folderUrl: 'https://drive.google.com/drive/folders/1wZAA4SEISZz9MhhE_WQMw7GgoB2pO94G', pocketPdfUrl: 'https://drive.google.com/file/d/1puMxIKBAjIE96xG7dHbfdctNhZ_8nKT1/view' },
    'Forensik': { folderUrl: 'https://drive.google.com/drive/folders/1lyLi1Rl0E4p49BL9EGmPCuYoCRUj0rf6', pocketPdfUrl: 'https://drive.google.com/file/d/1zpipU2Us09phRPyR9RYZ0IZRHlGbdvjL/view' },
    'IKM': { folderUrl: 'https://drive.google.com/drive/folders/1feLzwl-fDuP9JYaieBO-Nmt8ilSpWwnI', pocketPdfUrl: 'https://drive.google.com/file/d/1CoLz2Rr4Das4nz4Czyd4CGTpHz9UxRHK/view' },
    'Radiologi': { folderUrl: 'https://drive.google.com/drive/folders/148n_9Jn87sKg8Svuzfg7SnJvam9rfx6M', pocketPdfUrl: 'https://drive.google.com/file/d/1IxW8FLkTC1zypfw1gT4R3eogvjqbD26u/view' }
  };

  const OFFICIAL_PDF_BY_ID = {
    'gl-ipd-perkeni-2024': { url: 'https://drive.google.com/file/d/1RrCQXw2gr0YAU1mW9_VQvn2c1Kjd2Zgf/view', label: 'PDF PERKENI 2024' },
    'gl-ipd-perki-ska-2026': { url: 'https://drive.google.com/file/d/1Ro1okiIN1jDwJxDMybDhpr_N9thNibsj/view', label: 'PDF PNPK SKA 2026' },
    'gl-ipd-gina-2025': { url: 'https://drive.google.com/file/d/13Rs-8NqEe3TZZEJ6Z-nrsCHHRusaWtpr/view', label: 'PDF GINA 2025' },
    'gl-ipd-gold-2026': { url: 'https://drive.google.com/file/d/18OmmROYj9fKHslfknTNcgLebreLZw5Xi/view', label: 'PDF GOLD COPD' },
    'gl-ipd-kdigo-ckd-2024': { url: 'https://drive.google.com/file/d/1iQI1VxnsS7JikY1Ywy7MXEmx4I-aAv8e/view', label: 'PDF KDIGO 2024 CKD' },
    'gl-ipd-tb-hiv-2024': { url: 'https://drive.google.com/file/d/1Wns6rOzbjCsLDqSxBP5l7q-Ca5W3flsY/view', label: 'PDF PNPK TB Kemenkes' },
    'gl-bedah-atls-11': { url: 'https://drive.google.com/file/d/1lelF1WuMeraO2sOm2kQj36DSklK_3DW4/view', label: 'PDF PNPK Trauma' },
    'gl-bedah-wses-app-2025': { url: 'https://drive.google.com/file/d/1Z9RHDodj8gAg_if4NT7YIygTVWSyCAaU/view', label: 'PDF PNPK Intraabdominal' },
    'gl-bedah-luka-bakar': { url: 'https://drive.google.com/file/d/13cBLaAx8qx9Ga8C-doZbWwk4nlgzZBus/view', label: 'PDF PNPK Luka Bakar' },
    'gl-bedah-nccn-breast': { url: 'https://drive.google.com/file/d/1TTeuvQrs-gTVY2uo9qS04iO0X8Z6RG9Y/view', label: 'PDF PNPK Kanker Payudara 2026' },
    'gl-anak-gizi-buruk-who': { url: 'https://drive.google.com/file/d/1Cmoukkwl6mKnoBUjhD9vTaghQ1ZoH1Mf/view', label: 'PDF PNPK Malnutrisi' },
    'gl-obgyn-pogi-preeklamsia': { url: 'https://drive.google.com/file/d/1cGDTw9gIvicxiQHVVVewTjH1gBqZzAih/view', label: 'PDF PNPK Preeklamsia' },
    'gl-neuro-perdosni-stroke': { url: 'https://drive.google.com/file/d/1-kblWwqPGSHhZUPCjiIczkTzJEPQgkv9/view', label: 'PDF PNPK Stroke 2026' },
    'gl-psik-pnpk-skizofrenia-2025': { url: 'https://drive.google.com/file/d/1XzmRhsL2xJlMt0gC40W3nYxw3Lj2QhFn/view', label: 'PDF PNPK Skizofrenia 2025' },
    'gl-mata-perdami-glaukoma': { url: 'https://drive.google.com/file/d/1jPFsXUsFE62Ejw554sIRchRLEwTMbF2O/view', label: 'PDF PNPK Glaukoma 2023' },
    'gl-mata-perdami-dr-katarak': { url: 'https://drive.google.com/file/d/1_dggN7mfG0sLTLV6RCyvxvCFEjW68vQG/view', label: 'PDF PNPK Retinopati 2023' },
    'gl-tht-perhati-sinus-telinga': { url: 'https://drive.google.com/file/d/1Fsyu8zWCyCvn6RA8uxpFsfaF8vjnFiqn/view', label: 'PDF PNPK Tonsilitis' },
    'gl-kulit-cdc-sti': { url: 'https://drive.google.com/file/d/1y-2LSkOgR8dBN0aYTTvnsRqscV3QLZRb/view', label: 'PDF CDC STI Full' },
    'gl-kulit-kusta-pnpk': { url: 'https://drive.google.com/file/d/1PORzgdHp4PjzFRNtGxwaz7Ip45M5uaEW/view', label: 'PDF PNPK Kusta' },
    'gl-igd-ssc-2021': { url: 'https://drive.google.com/file/d/1L2GV-ASkVEmI8BI2iT54ewoAZQ2x-pg8/view', label: 'PDF PNPK Sepsis' },
    'gl-for-uu17-pp28-2024': { url: 'https://drive.google.com/file/d/126vj9NsDkxKPFu5mspg6JbJQaqVFsg-J/view', label: 'PDF PP 28/2024', url2: 'https://drive.google.com/file/d/1U_n6HwnKcU3c5EYznuY4iws3xH0_WpTo/view', label2: 'PDF UU 17/2023' },
    'gl-ikm-kki-skd-2026': { url: 'https://drive.google.com/file/d/1loEnEV53zIneRKTvuXKcrIF-ap6m33oV/view', label: 'PDF SKD KKI 2026' }
  };

  const ITEMS = [
    /* ════════════════════════════════════════════════════════════════════
       1. IPD (Ilmu Penyakit Dalam)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-ipd-perkeni-2024',
      dept: 'IPD',
      topic: 'DM Tipe 2',
      scope: 'nasional',
      year: '2024',
      org: 'PB PERKENI',
      title: 'Pedoman Pengelolaan dan Pencegahan Diabetes Melitus Tipe 2 Dewasa di Indonesia 2024',
      keyUpdates: [
        'Diagnosis DM: GDP ≥126 mg/dL, atau GD2PP ≥200 mg/dL (TTGO 75g), atau GDS ≥200 mg/dL + gejala klasik, atau HbA1c ≥6,5% (metode terstandarisasi NGSP).',
        'Batas skrining risiko berlebih berat badan populasi Asia/Indonesia menggunakan IMT ≥23 kg/m² disertai faktor risiko metabolik/riwayat keluarga.',
        'Pemilihan terapi farmakologis wajib mempertimbangkan komorbid ASCVD, gagal jantung (HF), dan PGK (prioritaskan SGLT2i atau GLP-1 RA yang terbukti kardio-renoprotektif).',
        'Target kendali glikemik umum dewasa tidak hamil: HbA1c <7,0% (individualisasi <7,5–8% pada lansia rapuh atau risiko hipoglikemia tinggi).'
      ],
      redFlags: 'HbA1c ≥9% disertai gejala katabolik berat/penurunan BB drastis atau hiperglikemia akut (GDS ≥200 + ketonuria/asidosis) → mulai insulin segera dan evaluasi KAD/HHS.',
      sourceLabel: 'Portal Resmi PB PERKENI',
      sourceUrl: 'https://pbperkeni.or.id'
    },
    {
      id: 'gl-ipd-ada-2026',
      dept: 'IPD',
      topic: 'Diabetes Melitus',
      scope: 'internasional',
      year: '2026',
      org: 'American Diabetes Association (ADA)',
      title: 'Standards of Care in Diabetes — 2026',
      keyUpdates: [
        'Terapi organ-protektif (SGLT2i dan/atau GLP-1 RA) direkomendasikan pada DM tipe 2 dengan ASCVD, HF, atau PGK secara independen dari nilai HbA1c awal.',
        'Perluasan rekomendasi pemantauan glukosa kontinyu (CGM) sejak awal pada pengguna insulin dengan target Time-in-Range (70–180 mg/dL) >70%.',
        'Skrining autoantibodi islet untuk deteksi dini stadium presimtomatik DM tipe 1 pada kerabat tingkat pertama.',
        'Target tekanan darah umum penyandang diabetes <130/80 mmHg bila dapat dicapai dengan aman.'
      ],
      redFlags: 'Hipoglikemia Level 2 (<54 mg/dL) atau Level 3 (perubahan status mental/butuh bantuan orang lain) → koreksi dekstrosa segera & evaluasi ulang regimen insulin/sulfonilurea.',
      sourceLabel: 'ADA Diabetes Care Official',
      sourceUrl: 'https://diabetesjournals.org/care'
    },
    {
      id: 'gl-ipd-kad-hhs-2024',
      dept: 'IPD',
      topic: 'KAD & HHS',
      scope: 'internasional',
      year: '2024',
      org: 'ADA / EASD / JBDS Consensus',
      title: 'Hyperglycemic Crises in Adults With Diabetes: A Consensus Report (2024)',
      keyUpdates: [
        'Kriteria diagnosis KAD terbaru: Glukosa ≥200 mg/dL (atau riwayat DM — mengakomodasi euglikemik KAD akibat SGLT2i), β-hidroksibutirat ≥3,0 mmol/L (atau keton urin ≥2+), pH <7,3 dan/atau HCO3 <18 mmol/L (Anion Gap dihapus dari kriteria wajib).',
        'Kriteria HHS: Glukosa ≥600 mg/dL, osmolalitas serum efektif >300 mOsm/kg (atau total >320), tidak ada ketosis signifikan (β-OHB <3,0), pH ≥7,3 & HCO3 ≥15.',
        'Protokol Kalium wajib cek sebelum insulin: K+ <3,5 mEq/L → TUNDA insulin & koreksi K+ dulu; K+ 3,5–5,0 → tambah KCl dalam infus; K+ >5,0 → pantau tiap 2 jam.',
        'Tambahkan Dextrose 5% saat GDS <250 mg/dL sambil teruskan insulin IV sampai ketonemia tuntas (resolusi KAD: β-OHB <0,6 mmol/L + pH ≥7,3 atau HCO3 ≥18); NaHCO3 hanya dipertimbangkan bila pH <7,0.'
      ],
      redFlags: 'Penurunan kesadaran progresif, edema serebri, hipokalemia berat (<3,0 mEq/L), atau syok refrakter cairan → rawat ICU & koreksi elektrolit ketat.',
      sourceLabel: 'ADA Consensus Report',
      sourceUrl: 'https://diabetesjournals.org/care'
    },
    {
      id: 'gl-ipd-perki-ska-2026',
      dept: 'IPD',
      topic: 'SKA / ACS',
      scope: 'nasional',
      year: '2024–2026',
      org: 'Kemenkes RI (PNPK) & PERKI',
      title: 'PNPK Tata Laksana Sindrom Koroner Akut (KMK No. HK.01.07/MENKES/876/2026) & Pedoman SKA PERKI 2024',
      keyUpdates: [
        'EKG 12 sadapan wajib direkam dan diinterpretasi dalam ≤10 menit sejak kontak medis pertama (FMC) pada semua keluhan nyeri dada/ekivalen iskemia.',
        'Terapi awal: Loading Aspirin 160–320 mg kunyah segera + P2Y12 inhibitor (Ticagrelor/Clopidogrel) + Nitrat SL bila tidak ada kontraindikasi (SBP <90 mmHg, infark RV, atau konsumsi PDE-5i).',
        'Terapi oksigen TIDAK rutin: hanya diberikan jika SpO2 <90% atau distres napas.',
        'STEMI: target IKP Primer (Primary PCI) ≤90–120 menit dari diagnosis; bila tidak tercapai, lakukan fibrinolisis dalam ≤10 menit (jika tanpa kontraindikasi) diikuti strategi farmakoinvasif.'
      ],
      redFlags: 'Syok kardiogenik (Killip IV), edema paru akut, aritmia maligna (VT/VF, blok AV derajat tinggi), atau nyeri dada refrakter → aktivasi Cath Lab / ICU segera.',
      sourceLabel: 'Portal Resmi PERKI (InaHeart)',
      sourceUrl: 'https://inaheart.org'
    },
    {
      id: 'gl-ipd-aha-htn-2025',
      dept: 'IPD',
      topic: 'Hipertensi',
      scope: 'internasional',
      year: '2025',
      org: 'AHA / ACC',
      title: '2025 AHA/ACC Guideline for the Prevention, Detection, Evaluation, and Management of High Blood Pressure',
      keyUpdates: [
        'Menggantikan pedoman 2017: ambang hipertensi tetap ≥130/80 mmHg dengan target terapi umum <130/80 mmHg (dan penekanan pengendalian TD dini untuk mencegah penurunan kognitif & demensia).',
        'Estimasi risiko kardiovaskular beralih ke kalkulator AHA PREVENT™ (mulai usia 30 tahun, mengintegrasikan fungsi ginjal/metabolik).',
        'Istilah lama "hypertensive urgency" diganti menjadi "Severe Hypertension" (TD ≥180/120 mmHg TANPA kerusakan organ target akut — turunkan bertahap dengan obat oral, hindari penurunan drastis IV).',
        'Hipertensi Emergensi (dengan kerusakan organ target akut): rawat ICU, turunkan MAP maks 25% dalam jam pertama (kecuali diseksi aorta/eklamsia/stroke akut yang punya target khusus).'
      ],
      redFlags: 'Nyeri dada robek (diseksi aorta), defisit neurologis fokal, edema paru akut, papiledema, atau AKI akut pada TD ≥180/120 mmHg → Hipertensi Emergensi!',
      sourceLabel: 'AHA/ACC Journals Official',
      sourceUrl: 'https://www.ahajournals.org'
    },
    {
      id: 'gl-ipd-esc-af-hf-2024',
      dept: 'IPD',
      topic: 'AFib & Gagal Jantung',
      scope: 'internasional',
      year: '2024',
      org: 'ESC 2024 & PERKI',
      title: '2024 ESC Guidelines for Atrial Fibrillation (AF-CARE) & 4 Pilar Gagal Jantung HFrEF',
      keyUpdates: [
        'ESC 2024 AFib memperkenalkan skor CHA2DS2-VA (tanpa faktor jenis kelamin perempuan) untuk keputusan antikoagulasi: skor ≥2 wajib OAC (DOAC diutamakan daripada Warfarin kecuali stenosis mitral sedang-berat/katup mekanik).',
        'Kardioversi pada AFib tanpa antikoagulasi/TEE hanya aman bila onset pasti <24 jam (diperketat dari batas lama 48 jam).',
        'Gagal Jantung HFrEF (LVEF ≤40%): inisiasi cepat 4 pilar utama — ARNI/ACEi/ARB + Beta-blocker terbukti + MRA + SGLT2 inhibitor (Dapagliflozin/Empagliflozin).',
        'Gagal Jantung Akut (ADHF): nilai profil basah/kering & hangat/dingin; berikan diuretik loop IV dini (Furosemide) + vasodilator bila SBP >110 mmHg.'
      ],
      redFlags: 'AFib respons ventrikel cepat dengan hipotensi/syok, nyeri dada iskemik, atau penurunan kesadaran → kardioversi elektrik tersinkronisasi segera.',
      sourceLabel: 'ESC Clinical Practice Guidelines',
      sourceUrl: 'https://www.escardio.org/Guidelines'
    },
    {
      id: 'gl-ipd-gina-2025',
      dept: 'IPD',
      topic: 'Asma Bronkial',
      scope: 'internasional',
      year: '2025',
      org: 'Global Initiative for Asthma (GINA)',
      title: 'GINA 2025 Global Strategy for Asthma Management and Prevention',
      keyUpdates: [
        'Monoterapi SABA (Salbutamol saja tanpa ICS) DILARANG pada asma dewasa & remaja karena meningkatkan risiko eksaserbasi berat dan kematian.',
        'Track 1 (Pilihan Utama semua langkah): gunakan ICS-Formoterol dosis rendah sebagai pelega (AIR) dan pengontrol (MART) untuk menekan eksaserbasi secara bermakna.',
        'Eksaserbasi akut: berikan SABA inhalasi berulang + Ipratropium bromida (sedang-berat) + kortikosteroid sistemik dini (Prednison/Metilprednisolon oral/IV) + oksigen target SpO2 93–95% (dewasa).',
        'Evaluasi teknik inhaler, kepatuhan, dan pemicu sebelum menaikkan langkah terapi.'
      ],
      redFlags: 'Silent chest, gelisah/mengantuk, bicara terputus kata per kata, SpO2 <90%, atau gagal respons SABA → ancaman henti napas / Status Asmatikus (siapkan MgSO4 IV & ICU).',
      sourceLabel: 'GINA Official Reports',
      sourceUrl: 'https://ginasthma.org'
    },
    {
      id: 'gl-ipd-gold-2026',
      dept: 'IPD',
      topic: 'PPOK / COPD',
      scope: 'internasional',
      year: '2026',
      org: 'Global Initiative for COPD (GOLD)',
      title: 'GOLD 2026 Global Strategy for Prevention, Diagnosis and Management of COPD',
      keyUpdates: [
        'Diagnosis pasti memerlukan spirometri pasca-bronkodilator FEV1/FVC <0,70 disertai gejala kronis & faktor risiko (rokok/biomassa).',
        'GOLD 2026 menekankan kerangka "disease activity" & stabilitas longitudinal selain klasifikasi ABE (Group A: bronkodilator tunggal; Group B: LABA+LAMA; Group E: LABA+LAMA ± ICS jika eosinofil darah ≥300 sel/µL).',
        'Klasifikasi derajat eksaserbasi memakai kriteria Rome (ringan, sedang, berat berdasarkan dispnea VAS, RR, HR, SpO2, CRP, dan AGD).',
        'Eksaserbasi akut: SABA ± SAMA, Prednison 40 mg/hari selama 5 hari, oksigen titrasi target SpO2 88–92%, dan NIV (BiPAP) bila asidosis respiratorik (pH ≤7,35, PaCO2 ≥45).'
      ],
      redFlags: 'Asidosis respiratorik berat (pH <7,25), penurunan kesadaran, kelelahan otot napas, atau instabilitas hemodinamik → indikasi intubasi & ventilasi mekanis.',
      sourceLabel: 'GOLD Official Reports',
      sourceUrl: 'https://goldcopd.org'
    },
    {
      id: 'gl-ipd-kdigo-ckd-2024',
      dept: 'IPD',
      topic: 'PGK / CKD',
      scope: 'internasional',
      year: '2024',
      org: 'KDIGO',
      title: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
      keyUpdates: [
        'Estimasi eGFR menggunakan rumus CKD-EPI 2021 bebas ras (race-free); kombinasikan kreatinin + sistatin C (eGFRcr-cys) bila akurasi tinggi dibutuhkan.',
        'Klasifikasi risiko wajib 2 sumbu (CGA): 6 stadium GFR (G1 ≥90 hingga G5 <15) × 3 kategori Albuminuria ACR (A1 <30, A2 30–300, A3 >300 mg/g).',
        '4 Pilar Nefroproteksi KDIGO 2024: kontrol TD sistolik (target <120 mmHg bila ditoleransi), ACEi/ARB pada albuminuria/HTN, SGLT2i (mulai bila eGFR ≥20 mL/mnt/1,73m²), serta Finerenone (DM+PGK)/GLP-1 RA/Statin.',
        'Rujuk nefrologi bila eGFR <30 (G4–G5), penurunan eGFR >5/tahun, ACR ≥300 mg/g persisten, atau risiko gagal ginjal 5 tahun ≥3–5%.'
      ],
      redFlags: 'Indikasi hemodialisis cito (AEIOU): Asidosis metabolik refrakter (pH <7,1), Elektrolit (hiperkalemia >6,5 atau perubahan EKG), Intoksikasi dialyzable, Overload cairan/edema paru refrakter, Uremia berat (ensefalopati/perikarditis).',
      sourceLabel: 'KDIGO CKD 2024 Official',
      sourceUrl: 'https://kdigo.org/guidelines/ckd-evaluation-and-management/'
    },
    {
      id: 'gl-ipd-tb-hiv-2024',
      dept: 'IPD',
      topic: 'TB & HIV',
      scope: 'nasional',
      year: '2023–2025',
      org: 'Kemenkes RI & WHO',
      title: 'PNPK Tata Laksana Tuberkulosis & HIV Kemenkes RI (Selaras WHO BPaLM & Viral Load 2023)',
      keyUpdates: [
        'Diagnosis TB lini pertama di Indonesia menggunakan Tes Cepat Molekuler (TCM / GeneXpert) untuk deteksi M. tuberculosis sekaligus resistensi Rifampisin secara cepat.',
        'TB Sensitif Obat (TB-SO) dewasa standar: 2HRZE / 4HR; TB Resistan Obat (TB-RO/MDR) non-SSP tanpa kontraindikasi memakai paduan oral pendek 6 bulan BPaLM (Bedaquiline, Pretomanid, Linezolid, Moxifloxacin).',
        'HIV dewasa/remaja lini pertama: TLD (Tenofovir + Lamivudin + Dolutegravir) segera setelah diagnosis (Test and Treat); pada ko-infeksi TB paru mulai ART dalam 2 minggu setelah OAT (tunda 4–8 minggu pada TB meningitis).',
        'WHO 2023 3-tier Viral Load: Suppressed (<1000 kopi/mL), Low-level viremia (51–999), Undetectable (≤50 kopi/mL — U=U).'
      ],
      redFlags: 'Hemoptisis masif, gagal napas, tanda TB meningitis (penurunan kesadaran/kaku kuduk), atau reaksi hepatotoksisitas OAT (ikterus / SGOT-SGPT >3× batas atas bergejala atau >5× tanpa gejala) → hentikan OAT hepatotoksik segera.',
      sourceLabel: 'Portal Resmi TB Indonesia (Kemenkes)',
      sourceUrl: 'https://tbindonesia.or.id'
    },
    {
      id: 'gl-ipd-gastro-2024',
      dept: 'IPD',
      topic: 'Gastro & Hepatologi',
      scope: 'internasional',
      year: '2024',
      org: 'ACG 2024 & Baveno VII',
      title: 'ACG 2024 H. pylori Guideline & Baveno VII Portal Hypertension / Perdarahan Varises',
      keyUpdates: [
        'ACG 2024 H. pylori: Bismuth Quadruple Therapy (BQT) selama 14 hari adalah terapi empiris lini pertama bila kepekaan antibiotik belum diketahui (hindari triple therapy klaritromisin empiris di area resistensi tinggi).',
        'Baveno VII (Hipertensi Portal): Carvedilol adalah beta-blocker non-selektif pilihan utama untuk profilaksis perdarahan varises pada sirosis kompensata dengan CSPH.',
        'Perdarahan Varises Akut: mulai vasoaktif (Octreotide/Terlipressin) + antibiotik profilaksis (Ceftriaxone 1g IV/24j) segera saat curiga, transfusi restriktif (target Hb 7–8 g/dL), dan ligasi endoskopi (EVL) dalam ≤12 jam.',
        'Perdarahan SCBA non-varises: PPI IV + endoskopi dini dalam ≤24 jam setelah stabilisasi hemodinamik.'
      ],
      redFlags: 'Hematemesis masif, melena dengan syok hipovolemik, ensefalopati hepatikum (asteriksis/bingung), atau Hb turun drastis → stabilisasi ABC, pasang 2 jalur IV besar, & konsul endoskopi/ICU.',
      sourceLabel: 'ACG Clinical Guidelines',
      sourceUrl: 'https://gi.org/guidelines/'
    },

    /* ════════════════════════════════════════════════════════════════════
       2. Bedah (Ilmu Bedah & Ortopedi)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-bedah-atls-11',
      dept: 'Bedah',
      topic: 'Trauma (ATLS)',
      scope: 'internasional',
      year: '2025',
      org: 'American College of Surgeons (ACS)',
      title: 'Advanced Trauma Life Support (ATLS) — 11th Edition',
      keyUpdates: [
        'Perubahan fundamental Primary Survey dari ABCDE menjadi xABCDE: huruf "x" (eXsanguinating external hemorrhage) wajib dikendalikan PALING PERTAMA sebelum Airway (tekan langsung, wound packing, atau tourniquet).',
        'Airway + proteksi C-spine; Breathing (deteksi cepat tension pneumothorax → dekompresi jarum di ICS 4–5 garis aksilaris anterior/mid pada dewasa, lalu chest tube); Circulation (resusitasi seimbang 1:1:1 PRC:FFP:TC pada syok hemoragik masif + Asam Traneksamat 1g IV dalam ≤3 jam).',
        'Permissive hypotension (target SBP 80–90 mmHg) pada perdarahan aktif tanpa trauma kepala berat (jika ada TBI berat, jaga SBP ≥100–110 mmHg).',
        'Klasifikasi TBI: Ringan GCS 13–15, Sedang GCS 9–12, Berat GCS ≤8 (indikasi intubasi proteksi jalan napas).'
      ],
      redFlags: 'Tension pneumothorax, tamponade jantung, perdarahan masif rongga dada (>1500 mL awal atau >200 mL/jam), atau FAST positif dengan hipotensi → intervensi bedah/dekompresi cito!',
      sourceLabel: 'ACS ATLS Official Program',
      sourceUrl: 'https://www.facs.org/quality-programs/trauma/education/advanced-trauma-life-support/'
    },
    {
      id: 'gl-bedah-wses-app-2025',
      dept: 'Bedah',
      topic: 'Apendisitis Akut',
      scope: 'internasional',
      year: '2025',
      org: 'World Society of Emergency Surgery (WSES)',
      title: '2025 WSES Jerusalem Guidelines for Diagnosis and Treatment of Acute Appendicitis',
      keyUpdates: [
        'Stratifikasi risiko klinis (AIR Score / Alvarado / Adult Appendicitis Score) memandu pencitraan selektif: USG abdomen adalah lini pertama (terutama anak & ibu hamil), CT dosis rendah bila hasil USG meragukan.',
        'Apendektomi laparoskopi tetap standar utama; penundaan operasi hingga 24 jam pada apendisitis tanpa komplikasi terbukti aman bila antibiotik spektrum luas sudah dimulai.',
        'Terapi non-operatif (antibiotik saja) dapat dibahas sebagai alternatif selektif pada apendisitis akut tanpa komplikasi & tanpa apendikolit dengan edukasi risiko rekurensi.',
        'Antibiotik pasca-operasi TIDAK diperlukan pada apendisitis non-komplikata, dan dibatasi singkat (3–5 hari) pada apendisitis perforasi setelah kontrol sumber adekuat.'
      ],
      redFlags: 'Defans muskular difus (peritonitis generalisata), takikardia/demam tinggi dengan sepsis, atau abses/perforasi → resusitasi cairan, antibiotik IV spektrum luas, dan konsul bedah segera.',
      sourceLabel: 'WSES Official Guidelines',
      sourceUrl: 'https://www.wses.org.uk'
    },
    {
      id: 'gl-bedah-wses-chole',
      dept: 'Bedah',
      topic: 'Kolesistitis & Akut Abdomen',
      scope: 'internasional',
      year: '2024',
      org: 'WSES & Tokyo Guidelines (TG18)',
      title: 'WSES Acute Calculous Cholecystitis & Tokyo Guidelines Severity Grading',
      keyUpdates: [
        'Diagnosis pasti: Tanda inflamasi lokal (Murphy sign / nyeri RUQ) + tanda inflamasi sistemik (demam/leukositosis/CRP) + konfirmasi pencitraan (USG lini pertama: batu + penebalan dinding >3–4 mm + cairan perikolesistik).',
        'Kolesistektomi laparoskopi dini (Early Laparoscopic Cholecystectomy ≤72 jam–7 hari) merupakan terapi pilihan pada Grade I–II yang layak operasi.',
        'Pada pasien risiko bedah sangat tinggi atau Grade III (disfungsi organ), lakukan stabilisasi, antibiotik IV, dan pertimbangkan drainase kandung empedu perkutan (PTGBD).',
        'Evaluasi selalu kemungkinan kolangitis akut (Trias Charcot / Pentad Reynolds) yang memerlukan dekompresi bilier (ERCP) cito.'
      ],
      redFlags: 'Pentad Reynolds (demam, ikterus, nyeri RUQ, hipotensi, penurunan kesadaran) → Kolangitis Akut Berat (syok septik) → antibiotik IV & dekompresi bilier emergensi.',
      sourceLabel: 'WSES Official Portal',
      sourceUrl: 'https://www.wses.org.uk'
    },
    {
      id: 'gl-bedah-luka-bakar',
      dept: 'Bedah',
      topic: 'Luka Bakar',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & ABA',
      title: 'PNPK Tata Laksana Luka Bakar & ABA Burn Center Referral Criteria',
      keyUpdates: [
        'Resusitasi cairan awal (dewasa luka bakar derajat II–III ≥20% TBSA): RL 2 mL × kgBB × %TBSA (Modified Brooke/ATLS) hingga 4 mL × kgBB × %TBSA (Parkland); 50% diberikan dalam 8 jam pertama sejak kejadian, titrasi ketat ke target urin 0,5 mL/kg/jam (dewasa) atau 1 mL/kg/jam (anak).',
        'Kriteria rujuk Burn Center (ABA): luka bakar partial-thickness ≥10% TBSA, seluruh full-thickness (derajat III), mengenai wajah/tangan/kaki/genitalia/perineum/sendi besar, trauma inhalasi, luka bakar listrik atau kimia.',
        'Hentikan proses pembakaran & irigasi air mengalir suhu ruang (JANGAN pakai es, pasta gigi, atau mentega); cegah hipotermia.',
        'Evaluasi eskarotomi bila luka bakar melingkar (sirkumferensial) di ekstremitas (sindrom kompartemen) atau dada (gangguan ventilasi).'
      ],
      redFlags: 'Bulu hidung hangus, sputum jelaga, suara serak/stridor, atau luka bakar di ruang tertutup → curiga Trauma Inhalasi → intubasi dini sebelum edema jalan napas menutup laring!',
      sourceLabel: 'ABA Burn Care Guidelines',
      sourceUrl: 'https://ameriburn.org'
    },
    {
      id: 'gl-bedah-nccn-breast',
      dept: 'Bedah',
      topic: 'Onkologi Payudara',
      scope: 'internasional',
      year: '2025',
      org: 'NCCN & AJCC 8th Edition',
      title: 'PNPK Tata Laksana Kanker Payudara (KMK No. HK.01.07/MENKES/657/2026) & NCCN 2024–2025',
      keyUpdates: [
        'Triple assessment wajib untuk setiap benjolan payudara: pemeriksaan klinis + pencitraan (USG <40 thn / Mamografi ≥40 thn dengan kategori BI-RADS 0–6 & 4A–4C) + konfirmasi histopatologi (core needle biopsy + IHC ER/PR/HER2/Ki-67).',
        'Staging klinis & prognostik menggunakan AJCC 8th Edition yang menggabungkan TNM anatomis dengan profil biologis (ER/PR/HER2/Grade).',
        'Manajemen aksila modern: SLNB / Targeted Axillary Dissection (TAD) dan kriteria ACOSOG Z0011 mengurangi kebutuhan diseksi aksila penuh yang meningkatkan risiko limfedema.',
        'Terapi sistemik mutakhir: CDK4/6 inhibitor pada HR+/HER2-, Pembrolizumab pada TNBC risiko tinggi, dan Trastuzumab Deruxtecan (T-DXd) untuk HER2-positive & HER2-low.'
      ],
      redFlags: 'Peau d’orange difus kemerahan cepat (curiga Inflammatory Breast Cancer), ulserasi berdarah, atau nyeri punggung dengan kelemahan tungkai (curiga kompresi medula spinalis/MSCC) → rujuk onkologi segera.',
      sourceLabel: 'NCCN Guidelines Official',
      sourceUrl: 'https://www.nccn.org'
    },

    /* ════════════════════════════════════════════════════════════════════
       3. Anak (Ilmu Kesehatan Anak)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-anak-idai-imunisasi-2024',
      dept: 'Anak',
      topic: 'Imunisasi Anak',
      scope: 'nasional',
      year: '2024',
      org: 'IDAI',
      title: 'Jadwal Imunisasi Anak IDAI 2024 (Usia 0–18 Tahun)',
      keyUpdates: [
        'Lahir (<24 jam): Hepatitis B-0; usia 0–1 bulan: BCG + Polio tetes (bOPV-0).',
        'Usia 2, 3, 4 bulan: kombinasi DTP-HepB-Hib + Polio (minimal 2× IPV sebelum usia 1 tahun) + PCV (2, 4, 6 & booster 12–15 bln) + Rotavirus (mulai 6 minggu, selesai sebelum 24/32 minggu sesuai jenis vaksin).',
        'Usia 9 bulan: MR/MMR-1 (booster 18 bln & kelas 1 SD) + Japanese Encephalitis (JE) di daerah endemis (booster 24 bln).',
        'Tambahan/perluasan: Varisela & Hepatitis A mulai usia ≥12 bulan; Influenza tahunan mulai 6 bulan; Dengue (mulai usia 6 tahun atau sesuai izin edar BPOM); HPV usia 9–14 tahun (2 dosis).'
      ],
      redFlags: 'Reaksi anafilaksis pasca-imunisasi (KIPI berat) → berikan Epinefrin 1:1000 IM 0,01 mg/kg (maks 0,3 mg anak / 0,5 mg remaja) di paha anterolateral segera!',
      sourceLabel: 'Portal Resmi IDAI',
      sourceUrl: 'https://www.idai.or.id'
    },
    {
      id: 'gl-anak-phoenix-sepsis-2024',
      dept: 'Anak',
      topic: 'Sepsis Anak',
      scope: 'internasional',
      year: '2024',
      org: 'SCCM Pediatric Sepsis Task Force (JAMA)',
      title: 'International Consensus Criteria for Pediatric Sepsis and Septic Shock (Phoenix Sepsis Criteria 2024)',
      keyUpdates: [
        'Menggantikan kriteria SIRS pediatrik lama (2005): Sepsis anak didefinisikan sebagai infeksi dicurigai/terkonfirmasi + Phoenix Sepsis Score ≥2 poin pada 4 sistem organ (Respirasi, Kardiovaskular, Koagulasi, Neurologi).',
        'Syok septik anak didefinisikan sebagai sepsis dengan minimal ≥1 poin disfungsi kardiovaskular (hipotensi berat sesuai usia, laktat >5 mmol/L, atau butuh obat vasoaktif).',
        'Dirancang & divalidasi global termasuk untuk rumah sakit dengan sumber daya terbatas (menggunakan SpO2/FiO2 bila AGD tidak tersedia).',
        'Tata laksana: antibiotik IV spektrum luas ≤1 jam pada syok septik (≤3 jam pada sepsis tanpa syok), bolus kristaloid seimbang 10–20 mL/kg sambil evaluasi tanda overload (hepatomegali/ronki), dan vasoaktif dini (Epinefrin/Norepinefrin).'
      ],
      redFlags: 'CRT >3 detik, akral dingin/mottling, letargi/penurunan GCS, hipotensi, atau oliguria → syok septik anak → resusitasi & PICU segera!',
      sourceLabel: 'SCCM Pediatric Sepsis',
      sourceUrl: 'https://www.sccm.org'
    },
    {
      id: 'gl-anak-dengue-pnpk',
      dept: 'Anak',
      topic: 'Infeksi Dengue / DBD',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & IDAI',
      title: 'PNPK Tata Laksana Infeksi Dengue pada Anak dan Remaja',
      keyUpdates: [
        'Kenali fase kritis (umumnya hari sakit ke-3 s.d. ke-6 saat suhu mulai turun): pantau ketat Warning Signs (nyeri perut hebat, muntah persisten, akumulasi cairan klinis, perdarahan mukosa, letargi, hepatomegali >2 cm, kenaikan Ht disertai turun cepat trombosit).',
        'Dengue dengan Warning Signs: rawat inap, mulai kristaloid isotonik (RL/NaCl 0,9%) bertahap 5–7 mL/kg/jam → turunkan ke 3–5 → 2–3 mL/kg/jam dipandu klinis, urin (≥0,5–1 mL/kg/jam), dan Ht serial.',
        'Dengue Shock Syndrome (DSS) terkompensasi: bolus kristaloid 10–20 mL/kg dalam 1 jam; DSS dekompensasi/hipotensif: bolus 20 mL/kg dalam 15 menit (pertimbangkan koloid bila syok refrakter).',
        'HINDARI NSAID (Ibuprofen/Aspirin) & injeksi IM; antipiretik pilihan hanya Parasetamol 10–15 mg/kg/kali.'
      ],
      redFlags: 'Tekanan nadi menyempit ≤20 mmHg, akral dingin lembap, gelisah/letargi, Ht turun mendadak disertai syok (curiga perdarahan tersembunyi → siapkan PRC/WB).',
      sourceLabel: 'Portal Resmi IDAI',
      sourceUrl: 'https://www.idai.or.id'
    },
    {
      id: 'gl-anak-tb-2024',
      dept: 'Anak',
      topic: 'TB Anak & Ekstra Paru',
      scope: 'nasional',
      year: '2023–2024',
      org: 'Kemenkes RI & IDAI',
      title: 'Petunjuk Teknis Manajemen & Tata Laksana TB Anak dan Remaja Kemenkes RI',
      keyUpdates: [
        'Upayakan konfirmasi bakteriologis (TCM sputum/bilas lambung/feses); bila tidak tersedia, gunakan Sistem Skoring TB Anak (skor ≥6 → terapi OAT, tetap evaluasi klinis & kontak erat).',
        'Paduan OAT TB Anak non-berat (usia 3 bln–16 thn) sesuai rekomendasi WHO & Kemenkes terbaru dapat menggunakan regimen pendek 4 bulan (2HRZ(E) / 2HR) bila memenuhi kriteria klinis & radiologis tidak berat.',
        'TB Meningitis & TB Osteoartikular anak: 2HRZE + 10HR (total 12 bulan) ditambah kortikosteroid (Prednison 2 mg/kg/hari tapering) pada TB meningitis & perikarditis.',
        'Terapi Pencegahan TB (TPT) wajib diberikan pada balita/anak kontak serumah pasien TB paru bakteriologis setelah menyingkirkan TB aktif (3HR / 3HP / 6H).'
      ],
      redFlags: 'Kejang, penurunan kesadaran, paresis saraf kranial, ubun-ubun membonjol (TB Meningitis), atau gibbus/kelemahan tungkai (Spondilitis TB) → rujuk rawat inap segera.',
      sourceLabel: 'Portal Resmi TB Indonesia',
      sourceUrl: 'https://tbindonesia.or.id'
    },
    {
      id: 'gl-anak-gizi-buruk-who',
      dept: 'Anak',
      topic: 'Gizi Buruk & Diare',
      scope: 'internasional',
      year: '2023',
      org: 'WHO & Kemenkes RI',
      title: 'WHO 2023 Guideline on Prevention & Management of Wasting (10 Langkah Gizi Buruk)',
      keyUpdates: [
        'Diagnosis Gizi Buruk (6–59 bln): BB/PB atau BB/TB <-3 SD, ATAU LiLA <11,5 cm, ATAU edema bilateral minimal derajat +1/+2.',
        'Terapkan 10 Langkah Tata Laksana Gizi Buruk dalam 3 fase: Stabilisasi (F-75, cegah/atasi hipoglikemia <54 mg/dL, hipotermia <36,5°C, dehidrasi dengan ReSoMal — JANGAN infus rutin kecuali syok!), Transisi, dan Rehabilitasi (F-100 / RUTF).',
        'JANGAN berikan zat besi pada fase stabilisasi (tunggu fase rehabilitasi saat infeksi teratasi & nafsu makan baik).',
        'Diare akut anak (Lintas Diare): Oralit osmolaritas rendah, Zinc 10 hari (10 mg <6 bln / 20 mg ≥6 bln), lanjutkan ASI/makan, antibiotik selektif (disentri/kolera), & edukasi.'
      ],
      redFlags: 'Syok hipovolemik pada gizi buruk (berikan infus perlahan 15 mL/kg dalam 1 jam sambil pantau ketat tanda gagal jantung/overload), hipoglikemia berat, atau letargi.',
      sourceLabel: 'WHO Child Health Guidelines',
      sourceUrl: 'https://www.who.int'
    },

    /* ════════════════════════════════════════════════════════════════════
       4. Obgyn (Obstetri & Ginekologi)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-obgyn-who-pph-emotive',
      dept: 'Obgyn',
      topic: 'Perdarahan Pascasalin (PPH)',
      scope: 'internasional',
      year: '2023–2025',
      org: 'WHO',
      title: 'WHO Consolidated Guidelines on Postpartum Haemorrhage (PPH) & E-MOTIVE Bundle',
      keyUpdates: [
        'Terapkan bundel E-MOTIVE secara simultan segera saat perdarahan ≥500 mL (atau ≥300 mL dengan abnormalitas tanda vital) terukur pada drape terkalibrasi (Early detection).',
        'Komponen E-MOTIVE: Early detection (drape), Massage uterus, Oxytocics (Oksitosin IV/IM + Misoprostol/Ergometrin bila tidak hipertensi), Tranexamic acid 1 g IV (dalam ≤3 jam persalinan), IV fluids, dan Examination (cek 4T: Tonus, Tissue, Trauma, Thrombin) + Escalation.',
        'Jangan menunda Asam Traneksamat hingga perdarahan masif; berikan segera saat diagnosis PPH ditegakkan.',
        'Bila refrakter uterotonika → pasang tamponade balon intrauterin (UBT) / kondom kateter, kompresi bimanual, atau eskalasi bedah.'
      ],
      redFlags: 'Shock Index (HR/SBP) ≥0,9–1,0, perdarahan terus mengalir >1000 mL, koagulopati, atau penurunan kesadaran → aktivasi Code Blue Obstetri & protokol transfusi masif!',
      sourceLabel: 'WHO PPH Guidelines',
      sourceUrl: 'https://www.who.int'
    },
    {
      id: 'gl-obgyn-pogi-preeklamsia',
      dept: 'Obgyn',
      topic: 'Preeklamsia & Eklamsia',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & POGI',
      title: 'PNPK Kemenkes RI & POGI: Diagnosis dan Tata Laksana Preeklamsia',
      keyUpdates: [
        'Diagnosis Preeklamsia: TD ≥140/90 mmHg pada usia gestasi ≥20 minggu disertai proteinuria (≥+1 / ≥300 mg/24j) ATAU salah satu gejala berat/disfungsi organ (trombosit <100.000, kreatinin >1,1, SGOT/SGPT ≥2×, edema paru, nyeri kepala berat/gangguan visus).',
        'Pencegahan dini ibu risiko tinggi: Aspirin dosis rendah (80–150 mg/hari) sejak usia kehamilan 12–16 minggu hingga menjelang persalinan + suplementasi Kalsium.',
        'Pencegahan & terapi kejang (PEB/Eklamsia): MgSO4 loading 4 g IV perlahan (15–20 mnt) dilanjutkan rumatan 1 g/jam IV selama 24 jam pascasalin (syarat wajib: refleks patela +, RR ≥16×/mnt, urin ≥0,5 mL/kg/jam, sedia antidot Kalsium Glukonas 10% 1 g IV).',
        'Antihipertensi pada TD ≥160/110 mmHg: Nifedipin oral kerja pendek 10 mg, Labetalol IV, atau Metildopa (hindari ACEi/ARB di kehamilan!).'
      ],
      redFlags: 'Kejang (eklamsia), sindrom HELLP (hemolisis, enzim hati naik, trombositopenia), edema paru, solusio plasenta, atau gawat janin → stabilisasi MgSO4 & terminasi kehamilan!',
      sourceLabel: 'Portal Resmi POGI',
      sourceUrl: 'https://pogi.or.id'
    },
    {
      id: 'gl-obgyn-who-intrapartum',
      dept: 'Obgyn',
      topic: 'Asuhan Persalinan (LCG)',
      scope: 'internasional',
      year: '2024',
      org: 'WHO',
      title: 'WHO Recommendations: Intrapartum Care & WHO Labour Care Guide (Partograf Baru)',
      keyUpdates: [
        'WHO Labour Care Guide menggantikan partograf lama: fase aktif kala I dimulai pada dilatasi serviks 5 cm (bukan lagi 4 cm) karena progresi sebelum 5 cm sering lebih lambat secara fisiologis.',
        'Tidak lagi memakai garis waspada statis "1 cm/jam" kaku; menggunakan ambang waktu bukti klinis per sentimeter dilatasi sebagai pemicu evaluasi menyeluruh.',
        'Mewajibkan pemantauan rutin kesejahteraan ibu, pendampingan persalinan, pengendalian nyeri, posisi persalinan pilihan ibu, dan pemantauan DJJ terstruktur.',
        'Manajemen aktif kala III (Oksitosin 10 IU IM/IV segera setelah bayi lahir + peregangan tali pusat terkendali) rutin untuk mencegah PPH.'
      ],
      redFlags: 'DJJ <110 atau >160 bpm persisten/deselerasi lambat, ketuban bercampur mekonium kental, cincin Bandl (ancaman ruptur uteri), atau demam intrapartum ≥38°C → evaluasi seksio sesarea / eskalasi Sp.OG.',
      sourceLabel: 'WHO Intrapartum Care',
      sourceUrl: 'https://www.who.int'
    },
    {
      id: 'gl-obgyn-kpd-preterm',
      dept: 'Obgyn',
      topic: 'KPD & Preterm',
      scope: 'nasional',
      year: '2024',
      org: 'POGI & ACOG',
      title: 'Panduan Ketuban Pecah Dini (KPD / PROM) & Persalinan Preterm',
      keyUpdates: [
        'Konfirmasi KPD menggunakan spekulum steril (pooling cairan di forniks posterior, tes nitrazin/lakmus biru, tes fern) — HINDARI pemeriksaan dalam (VT) berulang bila belum inpartu untuk mencegah korioamnionitis.',
        'Kortikosteroid antenatal untuk maturasi paru pada usia gestasi 24–34 minggu: Deksametason 6 mg IM tiap 12 jam (total 4 dosis) atau Betametason 12 mg IM tiap 24 jam (2 dosis).',
        'Neuroproteksi janin: berikan MgSO4 IV pada ancaman persalinan preterm usia gestasi <32 minggu.',
        'PPROM (<37 minggu tanpa tanda infeksi): antibiotik profilaksis (Ampisilin + Eritromisin/Azitromisin) untuk memperpanjang masa laten & menurunkan sepsis neonatal.'
      ],
      redFlags: 'Demam ibu ≥38°C, takikardia ibu/janin, nyeri tekan fundus, cairan berbau busuk (Korioamnionitis), atau prolaps tali pusat → antibiotik IV spektrum luas & terminasi segera.',
      sourceLabel: 'Portal Resmi POGI',
      sourceUrl: 'https://pogi.or.id'
    },

    /* ════════════════════════════════════════════════════════════════════
       5. Neurologi
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-neuro-aha-stroke-2026',
      dept: 'Neurologi',
      topic: 'Stroke Iskemik Akut',
      scope: 'internasional',
      year: '2026',
      org: 'AHA / ASA',
      title: '2026 AHA/ASA Guideline for the Early Management of Patients With Acute Ischemic Stroke',
      keyUpdates: [
        'Pembaruan besar menggantikan pedoman 2018/2019: menegaskan kesetaraan efikasi Tenecteplase (TNK, bolus tunggal 0,25 mg/kg maks 25 mg) dan Alteplase (0,9 mg/kg) untuk trombolisis IV dalam ≤4,5 jam sejak Last Known Well.',
        'CT kepala non-kontras cito untuk menyingkirkan perdarahan (target door-to-CT <25 menit, door-to-needle <60 menit); cek GDS segera untuk singkirkan hipoglikemia.',
        'Perluasan indikasi Trombektomi Mekanis (EVT) hingga 24 jam termasuk pada kasus oklusi pembuluh besar (LVO) dengan infark inti luas (large-core infarct) terpilih.',
        'Kontrol TD: bila kandidat trombolisis wajib <185/110 mmHg sebelum bolus & jaga <180/105 mmHg selama 24 jam; bila tidak trombolisis, hindari menurunkan TD kecuali ≥220/120 mmHg (turunkan maks 15% dalam 24 jam).'
      ],
      redFlags: 'Penurunan GCS cepat, anisokoria, nyeri kepala hebat mendadak (curiga transformasi hemoragik / SAH / herniasi) → hentikan trombolisis, CT kepala ulang cito, & konsul bedah saraf.',
      sourceLabel: 'AHA/ASA Stroke Guidelines',
      sourceUrl: 'https://www.ahajournals.org'
    },
    {
      id: 'gl-neuro-perdosni-stroke',
      dept: 'Neurologi',
      topic: 'Stroke Nasional',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & PERDOSNI',
      title: 'PNPK Tata Laksana Stroke di Indonesia (KMK No. HK.01.07/MENKES/304/2026) & PERDOSNI',
      keyUpdates: [
        'Aktivasi jalur Code Stroke di IGD untuk pasien defisit neurologis fokal akut (SeGeRa Ke RS / FAST) dalam jendela emas ≤4,5 jam.',
        'Pencegahan sekunder stroke iskemik non-kardioemboli: Aspirin/Clopidogrel (DAPT jangka pendek 21 hari pada minor stroke NIHSS ≤3 atau TIA risiko tinggi ABCD2 ≥4) + Statin intensitas tinggi + kontrol HTN & DM.',
        'Stroke hemoragik (ICH): turunkan SBP cepat & aman ke target ~140 mmHg (bila SBP awal 150–220 mmHg), koreksi koagulopati segera, & cegah peningkatan TIK.',
        'Skrining disfagia wajib dilakukan sebelum pemberian makan/obat oral pertama untuk mencegah pneumonia aspirasi.'
      ],
      redFlags: 'NIHSS memburuk ≥4 poin, tanda herniasi (trias Cushing), atau perdarahan serebelum >3 cm / hidrosefalus akut → konsul Bedah Saraf emergensi.',
      sourceLabel: 'Portal Resmi PERDOSNI',
      sourceUrl: 'https://perdosni.org'
    },
    {
      id: 'gl-neuro-ilae-epilepsi',
      dept: 'Neurologi',
      topic: 'Status Epileptikus',
      scope: 'internasional',
      year: '2024',
      org: 'ILAE & PERDOSNI',
      title: 'ILAE Classification & Algoritma Tata Laksana Status Epileptikus',
      keyUpdates: [
        'Status Epileptikus konvulsif: kejang berlangsung ≥5 menit (t1) atau ≥2 bangkitan tanpa pemulihan kesadaran di antaranya — terapi harus dimulai segera!',
        'Menit 0–5 (Stabilisasi): ABC, oksigen, cek GDS cito (beri D40% IV bila hipoglikemia + Tiamin 100 mg IV pada curiga alkoholisme/malnutrisi).',
        'Menit 5–20 (Lini 1 — Benzodiazepin): Diazepam IV 10 mg (0,15–0,2 mg/kg, maks 2 dosis) atau Midazolam IM 10 mg bila belum ada akses IV.',
        'Menit 20–40 (Lini 2 — Antikejang IV): Levetirasetam 60 mg/kg (maks 4500 mg), Fenitoin 20 mg/kg (kecepatan maks 50 mg/mnt + monitor EKG), atau Asam Valproat 40 mg/kg; bila masih kejang (>40 mnt) → Lini 3 anestesi ICU (Midazolam/Propofol infus).'
      ],
      redFlags: 'Kejang refrakter >30 menit (t2 risiko kerusakan neuron permanen), depresi napas akibat benzodiazepin, atau kecurigaan meningitis/ensefalitis → intubasi & terapi empiris meningoensefalitis.',
      sourceLabel: 'ILAE Official Guidelines',
      sourceUrl: 'https://www.ilae.org'
    },
    {
      id: 'gl-neuro-ean-gbs-2023',
      dept: 'Neurologi',
      topic: 'GBS & Mati Batang Otak',
      scope: 'internasional',
      year: '2023–2024',
      org: 'EAN/PNS 2023 & AAN 2023',
      title: 'EAN/PNS 2023 Guillain-Barré Syndrome & AAN 2023 Brain Death (BD/DNC)',
      keyUpdates: [
        'EAN/PNS 2023 GBS: kelemahan progresif simetris asenden + hipo/arefleksia; pungsi lumbal menunjukkan disosiasi sitoalbumin (bisa normal minggu pertama).',
        'Terapi definitif GBS (bila tidak mampu berjalan mandiri ≥10 m): IVIg 0,4 g/kg/hari × 5 hari ATAU Plasmaferesis (5 sesi) dalam 2–4 minggu; JANGAN berikan kortikosteroid tunggal (tidak efektif).',
        'Pantau kapasitas vital paru (aturan 20/30/40 atau single breath count <20) & disautonomia (aritmia/fluktuasi TD ekstrem) untuk keputusan intubasi elektif.',
        'AAN 2023 BD/DNC: diagnosis mati otak memerlukan koma ireversibel diketahui sebabnya, singkirkan perancu (hipotermia <36°C, obat sedatif, gangguan metabolik berat), tidak adanya seluruh refleks batang otak, & tes apnea positif.'
      ],
      redFlags: 'Kelemahan otot bulbar (disfagia/disartria), single breath count <15, atau bradikardia/fluktuasi TD ekstrem pada GBS → pindah ICU & siapkan ventilasi mekanis!',
      sourceLabel: 'EAN Clinical Guidelines',
      sourceUrl: 'https://www.ean.org'
    },

    /* ════════════════════════════════════════════════════════════════════
       6. Psikiatri (Ilmu Kedokteran Jiwa)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-psik-pnpk-skizofrenia-2025',
      dept: 'Psikiatri',
      topic: 'Skizofrenia',
      scope: 'nasional',
      year: '2025',
      org: 'Kemenkes RI (PNPK) & PDSKJI',
      title: 'PNPK Tata Laksana Skizofrenia (KMK No. HK.01.07/MENKES/970/2025)',
      keyUpdates: [
        'Menetapkan standar nasional berbasis bukti dengan pendekatan berorientasi pemulihan (recovery-oriented) yang memadukan farmakoterapi dan rehabilitasi psikososial.',
        'Antipsikotik generasi kedua (Risperidon, Olanzapin, Quetiapin, Aripiprazol) diutamakan pada episode pertama dengan pemantauan rutin efek samping metabolik (BB, GDS, profil lipid) & ekstrapiramidal (EPS).',
        'Clozapin merupakan terapi baku emas pada Skizofrenia Resisten Pengobatan (gagal ≥2 antipsikotik adekuat berbeda) dengan pemantauan ketat hitung leukosit/ANC (risiko agranulositosis).',
        'Terapi rumatan berkelanjutan + psikoedukasi keluarga sangat penting untuk menekan kekambuhan (relaps).'
      ],
      redFlags: 'Demam tinggi, rigiditas "lead-pipe", disautonomia, peningkatan CK masif → Sindrom Neuroleptik Maligna (SNM) → hentikan antipsikotik segera & rawat ICU!',
      sourceLabel: 'Portal Resmi PDSKJI',
      sourceUrl: 'https://pdskji.org'
    },
    {
      id: 'gl-psik-who-mhgap-2023',
      dept: 'Psikiatri',
      topic: 'Kesehatan Jiwa Primer',
      scope: 'internasional',
      year: '2023',
      org: 'WHO',
      title: 'WHO mhGAP Guideline for Mental, Neurological and Substance Use Disorders (3rd Edition, 2023)',
      keyUpdates: [
        'Edisi ke-3 menambahkan modul khusus baru Gangguan Kecemasan (GAD/Panik): intervensi psikologis terstruktur (CBT, manajemen stres) sebagai lini pertama, SSRI bila sedang-berat/tidak respons.',
        'Depresi sedang-berat: kombinasi psikoedukasi/psikoterapi + antidepresan SSRI (Fluoksetin/Sertralin); hindari antidepresan trisiklik pada lansia/risiko bunuh diri tinggi.',
        'Skrining aktif risiko bunuh diri & menyakiti diri sendiri (self-harm) wajib dilakukan pada setiap pasien depresi, psikosis, dan penyalahgunaan zat.',
        'Penanganan gangguan penggunaan zat (alkohol/opioid/stimulan) mencakup detoksifikasi aman (Benzodiazepin untuk alcohol withdrawal) & pencegahan relaps.'
      ],
      redFlags: 'Ide bunuh diri aktif dengan rencana/alat jelas, halusinasi perintah membahayakan diri/orang lain, atau gaduh gelisah berat → observasi ketat 1:1 & rawat inap psikiatri.',
      sourceLabel: 'WHO mhGAP Official',
      sourceUrl: 'https://www.who.int'
    },
    {
      id: 'gl-psik-kegawatdaruratan',
      dept: 'Psikiatri',
      topic: 'Gaduh Gelisah & Delirium',
      scope: 'nasional',
      year: '2024',
      org: 'PDSKJI & DSM-5-TR',
      title: 'Panduan Kegawatdaruratan Psikiatri (Agitasi Akut, Delirium & Bunuh Diri)',
      keyUpdates: [
        'Singkirkan selalu penyebab organik/medis dulu (Delirium: hipoglikemia, hipoksia, sepsis, intoksikasi/withdrawal, trauma kepala, gangguan elektrolit) sebelum melabeli sebagai gangguan psikiatri primer.',
        'Tangani agitasi/gaduh gelisah bertahap: de-eskalasi verbal & lingkungan tenang terlebih dahulu; bila gagal dan membahayakan → farmakoterapi cepat (Haloperidol 5 mg IM ± Lorazepam/Diazepam atau Olanzapin IM — jangan gabung Olanzapin IM + Benzodiazepin IM bersamaan!).',
        'Fiksasi fisik hanya sebagai upaya terakhir bila mengancam keselamatan, wajib dievaluasi berkala (sirkulasi & tanda vital) dan segera dilepas begitu tenang.',
        'Pada Delirium: obati penyakit dasar, reorientasi lingkungan, dan gunakan Haloperidol dosis rendah hanya bila agitasi membahayakan pasien.'
      ],
      redFlags: 'Fluktuasi kesadaran akut dengan demam/TTV abnormal (Delirium / Ensefalitis / Delirium Tremens) → kegawatdaruratan medis yang berpotensi fatal bila terlambat ditangani.',
      sourceLabel: 'Portal Resmi PDSKJI',
      sourceUrl: 'https://pdskji.org'
    },

    /* ════════════════════════════════════════════════════════════════════
       7. Mata (Ilmu Kesehatan Mata)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-mata-perdami-glaukoma',
      dept: 'Mata',
      topic: 'Glaukoma Akut & Kronis',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & PERDAMI',
      title: 'PNPK Tata Laksana Glaukoma (KMK No. HK.01.07/MENKES/1488/2023) & PERDAMI',
      keyUpdates: [
        'Glaukoma Akut Sudut Tertutup (Gawat Darurat Mata): mata merah nyeri hebat mendadak, visus turun, halo pelangi, mual/muntah, kornea edem, bilik mata depan dangkal, pupil mid-dilatasi non-reaktif, palpasi bola mata keras seperti batu.',
        'Terapi stabilisasi awal segera sebelum rujuk Sp.M: Asetazolamid 500 mg PO/IV + tetes Timolol 0,5% (bila tidak asma/bradikardia) + Pilokarpin 2% (setelah TIO mulai turun) + agen hiperosmotik (Gliserol PO atau Manitol 20% IV 1–2 g/kg) + analgesik/antiemetik.',
        'Terapi definitif sudut tertutup adalah Laser Peripheral Iridotomy (LPI) pada kedua mata setelah kornea jernih.',
        'Glaukoma Sudut Terbuka Primer: skrining TIO, rasio Cup-to-Disc (CDR >0,5), & lapang pandang; lini pertama tetes Analog Prostaglandin (Latanoprost) atau Beta-blocker.'
      ],
      redFlags: 'Glaukoma akut yang terlambat diturunkan TIO-nya menyebabkan kerusakan saraf optik dan kebutaan permanen dalam hitungan jam–hari → rujuk cito setelah stabilisasi awal!',
      sourceLabel: 'Portal Resmi PERDAMI',
      sourceUrl: 'https://perdami.or.id'
    },
    {
      id: 'gl-mata-perdami-dr-katarak',
      dept: 'Mata',
      topic: 'Retinopati Diabetika & Katarak',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & PERDAMI',
      title: 'PNPK Tata Laksana Retinopati Diabetika (KMK No. HK.01.07/MENKES/1914/2023) & Katarak',
      keyUpdates: [
        'Skrining funduskopi wajib dilakukan segera saat diagnosis DM tipe 2 ditegakkan (dan 5 tahun setelah diagnosis DM tipe 1), diulang minimal tiap tahun bila normal.',
        'Kendali ketat HbA1c, tekanan darah, dan lipid memperlambat progresi Retinopati Diabetika; rujuk Sp.M segera bila NPDR berat, PDR (neovaskularisasi), atau Edema Makula Diabetik (indikasi anti-VEGF / laser PRP).',
        'Katarak senilis: visus turun perlahan tanpa nyeri/mata merah, shadow test (+/-), refleks fundus suram; terapi definitif pembedahan (fakoemulsifikasi / SICS + implantasi IOL) bila mengganggu aktivitas.',
        'Waspadai katarak hipermatur yang dapat memicu glaukoma fakolitik/fakomorfik.'
      ],
      redFlags: 'Visus turun mendadak tanpa nyeri (curiga oklusi arteri/vena retina sentral, perdarahan vitreus, atau ablasio retina — kilatan cahaya + tirai gelap) → rujuk Sp.M emergensi!',
      sourceLabel: 'Portal Resmi PERDAMI',
      sourceUrl: 'https://perdami.or.id'
    },
    {
      id: 'gl-mata-aao-ppp-2025',
      dept: 'Mata',
      topic: 'Trauma Mata & Kornea',
      scope: 'internasional',
      year: '2024–2025',
      org: 'American Academy of Ophthalmology (AAO)',
      title: 'AAO Preferred Practice Patterns® (PPP): Conjunctivitis, Bacterial Keratitis & Ocular Trauma',
      keyUpdates: [
        'Trauma Kimia Mata (terutama Alkali): IRIGASI MASIF SEGERA dengan NaCl 0,9% / RL ≥1–2 liter selama minimal 30 menit (bahkan SEBELUM cek visus!) hingga pH konjungtiva netral (7,0–7,4), balik kelopak & bersihkan partikel.',
        'Kecurigaan Ruptur Bola Mata (Open Globe): JANGAN tekan/palpasi bola mata, JANGAN beri salep/tetes, tutup dengan pelindung kaku (eye shield), berikan antiemetik, antibiotik IV, profilaksis tetanus, & rujuk bedah mata cito.',
        'Bedakan mata merah visus normal (konjungtivitis, episkleritis, perdarahan subkonjungtiva) vs mata merah visus turun (keratitis/ulkus kornea, uveitis anterior, glaukoma akut, endoftalmitis).',
        'JANGAN pernah memberikan tetes kortikosteroid topikal secara empiris pada mata merah belum terdiagnosis (berisiko perforasi pada ulkus herpes/jamur!).'
      ],
      redFlags: 'Hipopion, infiltrat kornea sentral, luka tembus kornea/sklera, atau nyeri hebat pasca-operasi mata (endoftalmitis) → rujuk Sp.M segera.',
      sourceLabel: 'AAO Guidelines Browse',
      sourceUrl: 'https://www.aao.org/guidelines-browse'
    },

    /* ════════════════════════════════════════════════════════════════════
       8. THT-KL
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-tht-perhati-sinus-telinga',
      dept: 'THT-KL',
      topic: 'Rinosinusitis, OMA/OMSK & Tonsilitis',
      scope: 'nasional',
      year: '2024',
      org: 'PP PERHATI-KL',
      title: 'PPK & PNPK PERHATI-KL: Rinosinusitis, Tonsilitis Kronik & Otitis Media',
      keyUpdates: [
        'Rinosinusitis akut umumnya viral (terapi suportif: irigasi salin, analgetik, dekongestan singkat ≤3–5 hari); curigai bakterial bila gejala menetap ≥10 hari, berat sejak awal (demam ≥39°C + sekret purulen ≥3 hari), atau memburuk kembali (double sickening) → Amoksisilin/Amoksiklav.',
        'Otitis Media Akut (OMA): evaluasi stadium (oklusi, hiperemis, supurasi, perforasi, resolusi); antibiotik Amoksisilin 80–90 mg/kg/hari (anak) atau analgetik + observasi sesuai usia & keparahan.',
        'OMSK tipe aman (perforasi sentral): ear toilet (H2O2 3% / suction) + tetes telinga antibiotik non-ototoksik (Ofloksasin) + cegah air masuk telinga; OMSK tipe bahaya (kolesteatoma/perforasi atik-marginal) → rujuk bedah mastoidektomi.',
        'Tonsilitis berulang: evaluasi kriteria Paradise (≥7×/tahun, ≥5×/tahun selama 2 thn, atau ≥3×/tahun selama 3 thn) atau OSA untuk indikasi tonsilektomi.'
      ],
      redFlags: 'Bengkak/kemerahan retroaurikula (mastoiditis), paresis fasialis, vertigo berat/tanda meningeal (komplikasi intrakranial OMSK), selulitis orbita, atau trismus + uvula terdorong (abses peritonsil) → rujuk THT-KL segera!',
      sourceLabel: 'Portal Resmi PERHATI-KL',
      sourceUrl: 'https://perhati-kl.or.id'
    },
    {
      id: 'gl-tht-aaohns-epistaksis-bppv',
      dept: 'THT-KL',
      topic: 'Epistaksis & BPPV',
      scope: 'internasional',
      year: '2024',
      org: 'AAO-HNS',
      title: 'AAO-HNS Clinical Practice Guidelines: Nosebleed (Epistaxis) & BPPV',
      keyUpdates: [
        'Epistaksis anterior (pleksus Kiesselbach, ~90% kasus): duduk tegak condong ke depan (JANGAN mendongak!), tekan keras cuping hidung lunak selama 10–15 menit tanpa dilepas; bila menetap, pasang kapas bervasokonstriktor (Oksimetazolin) atau tampon anterior + evaluasi kauter/asam traneksamat topikal.',
        'Epistaksis posterior: curigai bila darah mengalir deras ke faring atau tetap berdarah meski tampon anterior terpasang → pasang tampon posterior/kateter Foley & rawat inap.',
        'BPPV kanal posterior: diagnosis klinis menggunakan tes Dix-Hallpike (nistagmus torsional upbeating + latensi + fatigable) — JANGAN rutin memesan CT/MRI kepala atau memberi obat supresan vestibular jangka panjang.',
        'Terapi lini pertama BPPV adalah reposisi kanalit (Manuver Epley), bukan obat-obatan.'
      ],
      redFlags: 'Epistaksis dengan hipotensi/tanda syok, pengguna antikoagulan dengan perdarahan tak terkontrol, atau vertigo disertai defisit neurologis fokal/tes HINTS sentral (curiga stroke fossa posterior!).',
      sourceLabel: 'AAO-HNS Guidelines',
      sourceUrl: 'https://www.entnet.org'
    },

    /* ════════════════════════════════════════════════════════════════════
       9. Kulit & Kelamin (Dermatologi, Venereologi & Estetika)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-kulit-perdoski-2024',
      dept: 'Kulit & Kelamin',
      topic: 'PPK Dermatovenereologi',
      scope: 'nasional',
      year: '2024',
      org: 'PERDOSKI',
      title: 'Buku Panduan Praktik Klinis (PPK) PERDOSKI 2024 (Sp.D.V.E)',
      keyUpdates: [
        'Acuan baku nasional terbaru yang diperbarui dengan Level of Evidence (LOE) & Grade of Recommendation (GOR) mencakup infeksi kulit (pioderma, dermatofitosis, skabies, herpes), dermatitis, urtikaria, hingga reaksi obat berat.',
        'Skabies: Permetrin krim 5% dioleskan seluruh tubuh dari leher ke bawah selama 8–14 jam (ulang 1 minggu) + wajib obati seluruh kontak serumah serentak + cuci/rendam sprei & pakaian air panas.',
        'Dermatofitosis (Tinea): konfirmasi KOH 10–20% (hifa bersepta/artrospora); topikal azol/terbinafin 2–4 minggu; tinea kapitis/unguium memerlukan antijamur sistemik (Griseofulvin/Terbinafin/Itrakonazol).',
        'Dermatitis atopik: pilar utama adalah pelembap (emolien) teratur + kortikosteroid topikal potensi sesuai lokasi & usia (potensi rendah untuk wajah/lipatan).'
      ],
      redFlags: 'Demam + lepuh/erosi kulit luas + keterlibatan ≥2 mukosa (mulut/mata/genital) + tanda Nikolsky positif → curiga SJS/TEN → hentikan segera obat tersangka & rawat intensif!',
      sourceLabel: 'Portal Resmi PERDOSKI',
      sourceUrl: 'https://perdoski.id'
    },
    {
      id: 'gl-kulit-who-mpox-2024',
      dept: 'Kulit & Kelamin',
      topic: 'Mpox (Monkeypox)',
      scope: 'internasional',
      year: '2024',
      org: 'WHO & Kemenkes RI',
      title: 'WHO 2024 Clinical Management of Mpox & Pedoman Kewaspadaan Mpox Kemenkes RI',
      keyUpdates: [
        'Kenali penyebaran Clade Ia & Clade Ib: ruam makulopapular → vesikel → pustul berumbilikasi sentral → krusta (sering disertai limfadenopati yang membedakannya dari varisela).',
        'Konfirmasi diagnosis baku emas menggunakan swab cairan/atap lesi untuk pemeriksaan qPCR spesifik MPXV (bukan serologi rutin).',
        'Tata laksana utama bersifat suportif (perawatan luka bersih, hidrasi, analgesik, antibiotik hanya jika infeksi sekunder bakteri) + isolasi hingga seluruh krusta lepas dan tumbuh lapisan kulit baru.',
        'Pasien imunokompromais berat (HIV lanjut CD4 <200), ibu hamil, anak kecil, atau lesi mata/anorektal berat memerlukan evaluasi rawat inap & pertimbangan antivirus sesuai protokol klinis.'
      ],
      redFlags: 'Keterlibatan kornea/mata (risiko kebutaan), nyeri anorektal berat/obstruksi, ensefalitis, sepsis, atau lesi konfluen nekrotik pada HIV tidak terkontrol → rawat inap segera.',
      sourceLabel: 'WHO Mpox Guidelines',
      sourceUrl: 'https://www.who.int'
    },
    {
      id: 'gl-kulit-cdc-sti',
      dept: 'Kulit & Kelamin',
      topic: 'IMS (Sifilis, Gonore, Klamidia)',
      scope: 'internasional',
      year: '2024',
      org: 'CDC STI Guidelines & Kemenkes RI',
      title: 'CDC STI Treatment Guidelines & PPK IMS Kemenkes RI',
      keyUpdates: [
        'Gonore tanpa komplikasi (uretra/serviks/rektum): Seftriakson 500 mg IM dosis tunggal (1 g bila BB ≥150 kg); jangan lagi pakai Siprofloksasin/Azitromisin tunggal karena resistensi tinggi.',
        'Klamidia: Doksisiklin 2×100 mg PO selama 7 hari sebagai lini pertama dewasa tidak hamil (pada kehamilan: Azitromisin 1 g PO dosis tunggal).',
        'Sifilis primer, sekunder, & laten dini (<1 tahun): Benzatin Penisilin G 2,4 juta IU IM dosis tunggal (laten lanjut/durasi tak diketahui: 2,4 juta IU IM/minggu × 3 minggu); wajib skrining HIV & obati pasangan seksual!',
        'Ulkus genital: bedakan sifilis (ulkus durum tunggal, dasar bersih, tidak nyeri) vs herpes genital (vesikel berkelompok, nyeri) vs ulkus mole (kotor, sangat nyeri, mudah berdarah).'
      ],
      redFlags: 'Sifilis pada ibu hamil (risiko sifilis kongenital — wajib terapi Penisilin segera!), tanda neurosifilis/sifilis okular, atau PID dengan abses tubo-ovarium → rawat inap & Penisilin/antibiotik IV.',
      sourceLabel: 'CDC STI Guidelines Official',
      sourceUrl: 'https://www.cdc.gov/std/treatment-guidelines/'
    },
    {
      id: 'gl-kulit-kusta-pnpk',
      dept: 'Kulit & Kelamin',
      topic: 'Kusta (Morbus Hansen)',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (PNPK) & WHO',
      title: 'PNPK Tata Laksana Kusta (Morbus Hansen) & Reaksi Kusta',
      keyUpdates: [
        'Diagnosis minimal 1 dari 3 tanda kardinal: (1) bercak hipopigmentasi/eritema dengan mati rasa (anestesi), (2) penebalan saraf tepi (n. ulnaris, n. peroneus komunis, n. aurikularis magnus) disertai gangguan fungsi, (3) BTA positif dari kerokan kulit (slit skin smear).',
        'Klasifikasi operasional: Pausibasiler (PB: 1–5 lesi, ≤1 saraf, BTA negatif) → MDT-PB 6 bulan; Multibasiler (MB: >5 lesi, >1 saraf, atau BTA positif) → MDT-MB 12 bulan (Rifampisin, Dapson, Klofazimin).',
        'Deteksi dini Reaksi Kusta: Reaksi Tipe 1 (Reversal — lesi lama meradang + neuritis akut) dan Reaksi Tipe 2 (ENL — nodul eritema nyeri + demam/gejala sistemik).',
        'Pada reaksi kusta berat dengan neuritis: TERUSKAN MDT, segera beri Prednison 40 mg/hari tapering bertahap untuk mencegah cacat saraf permanen.'
      ],
      redFlags: 'Nyeri tekan saraf tepi akut, penurunan kekuatan otot (claw hand, drop foot, lagoftalmus), atau iridosiklitis pada reaksi ENL → terapi steroid segera untuk cegah kecacatan permanen!',
      sourceLabel: 'Portal Resmi PERDOSKI',
      sourceUrl: 'https://perdoski.id'
    },

    /* ════════════════════════════════════════════════════════════════════
       10. IGD & Anestesi (Emergensi & Rawat Intensif)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-igd-aha-2025',
      dept: 'IGD & Anestesi',
      topic: 'ACLS / BLS / PALS',
      scope: 'internasional',
      year: '2025',
      org: 'American Heart Association (AHA)',
      title: '2025 AHA Guidelines for CPR and Emergency Cardiovascular Care (BLS / ACLS / PALS)',
      keyUpdates: [
        'Rilis pembaruan komprehensif 5 tahunan (Oktober 2025): menyatukan Chain of Survival tunggal untuk henti jantung dewasa & anak serta pembaruan alur obstruksi jalan napas benda asing (FBAO).',
        'CPR berkualitas tinggi: frekuensi 100–120×/menit, kedalaman 5–6 cm (dewasa), recoil dada penuh, minimalkan interupsi (<10 detik), hindari ventilasi berlebihan (1 napas tiap 6 detik bila jalan napas lanjut terpasang).',
        'Ritme Shockable (VF / pVT): defibrilasi segera, Epinefrin 1 mg IV tiap 3–5 menit, Amiodaron 300 mg IV (dosis kedua 150 mg) atau Lidokain bila refrakter; Non-shockable (Asistol / PEA): CPR + Epinefrin 1 mg segera + cari 5H 5T.',
        'Perawatan Post-ROSC: kendali suhu target 32–37,5°C minimal ≥36 jam (cegah demam >37,5°C), titrasi oksigen SpO2 90–98%, jaga MAP ≥65 mmHg, & EKG 12 sadapan segera.'
      ],
      redFlags: 'Jangan menunda defibrilasi pada VF/pVT dan jangan hentikan CPR terlalu lama untuk cek nadi (>10 detik); periksa selalu penyebab reversibel 5H 5T.',
      sourceLabel: 'AHA CPR & ECC Guidelines',
      sourceUrl: 'https://cpr.heart.org'
    },
    {
      id: 'gl-igd-das-2025',
      dept: 'IGD & Anestesi',
      topic: 'Airway & Intubasi Sulit',
      scope: 'internasional',
      year: '2025',
      org: 'Difficult Airway Society (DAS)',
      title: 'DAS 2025 Guidelines for Management of Unanticipated Difficult Tracheal Intubation in Adults',
      keyUpdates: [
        'Pembaruan besar dari DAS 2015 (terbit di BJA akhir 2025): fokus utama memaksimalkan keberhasilan intubasi percobaan pertama (first-attempt success) sejak awal menggunakan videolaringoskopi, posisi optimal (ramping), & pre-oksigenasi + oksigenasi apneik.',
        'Konfirmasi penempatan ETT WAJIB menggunakan kapnografi gelombang (waveform capnography — "no trace = wrong place").',
        'Alur eskalasi berurutan tegas: Plan A (Intubasi trakea, batasi percobaan agar cegah trauma) → Plan B (Supraglottic Airway / SGA generasi ke-2) → Plan C (Ventilasi Sungkup Muka / Facemask) → Plan D (Emergency Front-of-Neck Airway / eFONA — krikotirotomi skalpel-bougie-tube).',
        'Menekankan komunikasi tim (human factors), deklarasi eksplisit kegagalan tiap fase, dan pemberian oksigen kontinyu di seluruh tahap.'
      ],
      redFlags: 'Situasi CICO (Can’t Intubate, Can’t Oxygenate) dengan desaturasi cepat → jangan mengulang intubasi gagal; segera deklarasikan CICO & lakukan Plan D (eFONA)!',
      sourceLabel: 'DAS Official Guidelines',
      sourceUrl: 'https://das.uk.com/guidelines/'
    },
    {
      id: 'gl-igd-ards-2024',
      dept: 'IGD & Anestesi',
      topic: 'ARDS & Gagal Napas',
      scope: 'internasional',
      year: '2024',
      org: 'Global ARDS Consensus & ATS 2024',
      title: 'New Global Definition of ARDS (2024) & ATS 2024 ARDS Clinical Practice Guideline',
      keyUpdates: [
        'Definisi Global ARDS 2024 memperluas kriteria Berlin 2012: kini mencakup pasien dengan HFNO (≥30 L/mnt), memperbolehkan rasio SpO2/FiO2 ≤315 (jika SpO2 ≤97%) bila AGD tidak tersedia, serta USG paru (LUS) bilateral oleh operator terlatih.',
        'Ventilasi protektif paru wajib: Volume Tidal rendah 4–8 mL/kg Predicted Body Weight (PBW), Plateau Pressure <30 cmH2O, dan PEEP yang disesuaikan.',
        'ARDS sedang-berat (PaO2/FiO2 <150): pertimbangkan posisi Prone ≥12–16 jam/hari, pelumpuh otot jangka pendek bila asinkroni berat, dan kortikosteroid sistemik sesuai ATS 2024.',
        'Strategi cairan konservatif setelah syok teratasi memperbaiki hari bebas ventilator.'
      ],
      redFlags: 'Hipoksemia refrakter (PaO2/FiO2 <80 mmHg) meski PEEP tinggi & prone positioning → evaluasi eskalasi ke pusat rujukan VV-ECMO.',
      sourceLabel: 'ATS Clinical Practice Guidelines',
      sourceUrl: 'https://www.thoracic.org'
    },
    {
      id: 'gl-igd-ssc-2021',
      dept: 'IGD & Anestesi',
      topic: 'Sepsis & Syok Septik',
      scope: 'internasional',
      year: '2021–2024',
      org: 'Surviving Sepsis Campaign (SSC)',
      title: 'Surviving Sepsis Campaign: International Guidelines for Management of Sepsis & Septic Shock',
      keyUpdates: [
        'TIDAK merekomendasikan qSOFA sebagai alat skrining tunggal sepsis (gunakan NEWS, MEWS, SIRS, atau SOFA sebagai skrining klinis terintegrasi).',
        'Hour-1 Bundle: ukur laktat serum (ulang bila >2 mmol/L), ambil kultur darah sebelum antibiotik (tanpa menunda >45 menit), berikan antibiotik IV spektrum luas ≤1 jam pada syok septik atau sepsis kemungkinan tinggi (≤3 jam bila meragukan tanpa syok).',
        'Resusitasi cairan hipoperfusi/syok septik: kristaloid seimbang (RL/Plasmalyte lebih disarankan daripada NaCl 0,9% berlebih) minimal 30 mL/kg dalam 3 jam pertama dipandu parameter dinamis responsivitas cairan.',
        'Vasopresor lini pertama: Norepinefrin dengan target MAP ≥65 mmHg (boleh mulai lewat akses vena perifer sementara sambil siapkan CVC; tambahkan Vasopresin bila dosis Norepinefrin tinggi).'
      ],
      redFlags: 'Laktat tidak turun/meningkat, hipotensi refrakter cairan, oliguria (<0,5 mL/kg/jam), atau koagulopati/DIC → rawat ICU & kontrol sumber infeksi (source control) segera!',
      sourceLabel: 'Surviving Sepsis Campaign Official',
      sourceUrl: 'https://www.sccm.org/SurvivingSepsisCampaign'
    },

    /* ════════════════════════════════════════════════════════════════════
       11. Forensik (Ilmu Kedokteran Forensik & Medikolegal)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-for-uu17-pp28-2024',
      dept: 'Forensik',
      topic: 'Hukum Kesehatan',
      scope: 'nasional',
      year: '2023–2024',
      org: 'Pemerintah RI & Kemenkes RI',
      title: 'UU No. 17 Tahun 2023 tentang Kesehatan & PP No. 28 Tahun 2024',
      keyUpdates: [
        'Payung hukum nasional terbaru yang mengatur pelayanan kedokteran untuk kepentingan hukum: pemeriksaan forensik klinik, pemeriksaan jenazah/autopsi medikolegal, laboratorium forensik, hingga pemanfaatan autopsi virtual.',
        'Menegaskan kewajiban kerahasiaan rekam medis pasien (dapat dibuka hanya untuk kepentingan kesehatan pasien, penegakan hukum atas permintaan resmi, persetujuan pasien, atau amanat peraturan perundang-undangan).',
        'Mengatur persetujuan tindakan kedokteran (Informed Consent) wajib diberikan setelah penjelasan adekuat kecuali pada kondisi gawat darurat penyelamatan nyawa.',
        'Mengatur hak, kewajiban, serta perlindungan hukum tenaga medis & peserta didik kedokteran yang bekerja sesuai standar profesi dan SPO.'
      ],
      redFlags: 'Jangan pernah membagikan foto klinis, identitas pasien, atau isi rekam medis/visum ke media sosial atau pihak tidak berwenang (pelanggaran pidana & etik berat!).',
      sourceLabel: 'JDIH Kemenkes RI',
      sourceUrl: 'https://jdih.kemkes.go.id'
    },
    {
      id: 'gl-for-ver-kuhap',
      dept: 'Forensik',
      topic: 'Visum et Repertum (VeR)',
      scope: 'nasional',
      year: '2024',
      org: 'KUHAP Ps. 133 & KUHP (UU No. 1/2023)',
      title: 'Standar Pembuatan Visum et Repertum (VeR) & Derajat Luka Medikolegal',
      keyUpdates: [
        'VeR hanya dibuat berdasarkan Surat Permintaan Visum (SPV) tertulis resmi dari penyidik berwenang (polisi/penyidik) — JANGAN menyerahkan VeR langsung kepada pasien/keluarga!',
        'Struktur 5 bagian baku VeR: (1) Pro Justitia, (2) Pendahuluan, (3) Pemberitaan (temuan objektif apa yang dilihat & ditemukan saja, gunakan bahasa awam tanpa jargon medis rumit), (4) Kesimpulan (jenis luka, jenis kekerasan, & kualifikasi derajat luka), (5) Penutup.',
        'Kualifikasi derajat luka merujuk pasal pidana: luka ringan (tidak menimbulkan halangan pekerjaan), luka sedang (menimbulkan penyakit/halangan sementara), dan luka berat (tidak sembuh sempurna, bahaya maut, kehilangan panca indera/cacat berat, gugurnya kandungan).',
        'Dokumentasikan luka secara presisi: lokasi anatomis berpatokan aksis tubuh, jumlah, bentuk, tepi, sudut, dinding, dasar, dan ukuran dengan penggaris skala.'
      ],
      redFlags: 'Korban kekerasan seksual/KDRT/kekerasan anak → jaga rantai bukti (chain of custody), dokumentasi cermat, tatalaksana medis/profilaksis HIV-IMS-kehamilan, & koordinasi unit PPA!',
      sourceLabel: 'JDIH Kemenkes RI',
      sourceUrl: 'https://jdih.kemkes.go.id'
    },
    {
      id: 'gl-for-who-smkk',
      dept: 'Forensik',
      topic: 'Sertifikat Kematian (SMKK)',
      scope: 'internasional',
      year: '2024',
      org: 'WHO (ICD-11) & Kemenkes RI',
      title: 'WHO International Medical Certificate of Cause of Death (ICD-11 / SMKK)',
      keyUpdates: [
        'Bagian I mencatat rantai kausalitas berurutan dari atas ke bawah: (Ia) Penyebab langsung kematian → akibat dari (Ib) Penyebab antara → akibat dari (Ic/Id) Penyebab dasar (Underlying Cause of Death / UCoD).',
        'Bagian II mencatat kondisi bermakna lain yang berkontribusi terhadap kematian namun tidak termasuk dalam rantai kausalitas langsung Bagian I.',
        'HINDARI menulis mekanisme/cara mati (mode of death) seperti "henti jantung", "henti napas", atau "kegagalan multiorgan" saja tanpa menyebutkan penyakit dasarnya.',
        'Pada kematian tidak wajar (kecelakaan, keracunan, kekerasan, bunuh diri, atau mati mendadak tak jelas sebabnya) → wajib lapor polisi/penyidik untuk kepentingan visum!'
      ],
      redFlags: 'Tanda kekerasan, dugaan keracunan, atau kematian mendadak di luar RS tanpa riwayat penyakit jelas → JANGAN terbitkan surat kematian wajar; laporkan ke penyidik.',
      sourceLabel: 'WHO Mortality Coding',
      sourceUrl: 'https://www.who.int'
    },

    /* ════════════════════════════════════════════════════════════════════
       12. IKM (Ilmu Kesehatan Masyarakat & Kedokteran Keluarga)
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-ikm-ilp-2023',
      dept: 'IKM',
      topic: 'Integrasi Layanan Primer (ILP)',
      scope: 'nasional',
      year: '2023–2025',
      org: 'Kemenkes RI',
      title: 'KMK No. HK.01.07/MENKES/2015/2023: Petunjuk Teknis Integrasi Pelayanan Kesehatan Primer (ILP)',
      keyUpdates: [
        'Transformasi layanan Puskesmas dari berbasis program terpisah menjadi berbasis Siklus Hidup yang terintegrasi sampai tingkat Pustu dan Posyandu.',
        'Struktur 5 Klaster Puskesmas ILP: Klaster 1 (Manajemen), Klaster 2 (Ibu dan Anak), Klaster 3 (Usia Dewasa dan Lanjut Usia), Klaster 4 (Penanggulangan Penyakit Menular), dan Lintas Klaster (Gawat Darurat, Lab, Farmasi, Rawat Inap).',
        'Memperkuat Pemantauan Wilayah Setempat (PWS) berbasis dashboard digital (SatuSehat/ASIK) & kunjungan rumah oleh kader untuk deteksi dini PTM, TB, stunting, dan cakupan imunisasi.',
        'Prinsip pelayanan dokter layanan primer: komprehensif, berkesinambungan, terkoordinasi, dan berfokus pada keluarga & komunitas.'
      ],
      redFlags: 'Penurunan cakupan imunisasi/ANC atau lonjakan kasus PTM/TB di satu desa pada data PWS → segera lakukan investigasi lapangan & intervensi promotif-preventif terarah.',
      sourceLabel: 'JDIH Kemenkes RI',
      sourceUrl: 'https://jdih.kemkes.go.id'
    },
    {
      id: 'gl-ikm-kki-skd-2026',
      dept: 'IKM',
      topic: 'Standar Kompetensi Dokter',
      scope: 'nasional',
      year: '2026',
      org: 'Konsil Kesehatan Indonesia (KKI)',
      title: 'Keputusan Ketua KKI No. HK.01.02/KKI/2183/2026 tentang Standar Kompetensi Dokter (16 Juli 2026)',
      keyUpdates: [
        'Menetapkan 5 Area Kompetensi Dokter Indonesia terbaru: (1) Keselamatan Pasien, (2) Penatalaksanaan Klinis, (3) Keterampilan Klinis & Prosedur Klinis, (4) Promotif & Preventif, (5) Profesionalisme.',
        'Tabel 4 (Spektrum Penyakit) memetakan penyakit layanan primer menjadi kategori Tuntas (penanganan mandiri) dan Tatalaksana Awal & Rujuk lintas 16 sistem organ.',
        'Tabel 6 & Tabel 7 menetapkan Daftar Keterampilan Klinis serta 119 Prosedur Klinis wajib lengkap dengan kode ICD-10.',
        'Menjadi acuan resmi pendidikan profesi dokter (Co-Ass), UKMPPD, serta batas kewenangan klinis di fasilitas pelayanan kesehatan primer.'
      ],
      redFlags: 'Tindakan di luar kewenangan klinis non-gawat darurat atau keterlambatan rujukan pada kondisi melampaui kapasitas faskes → berisiko terhadap keselamatan pasien.',
      sourceLabel: 'Portal Resmi KKI',
      sourceUrl: 'https://kki.go.id'
    },
    {
      id: 'gl-ikm-skdr-klb',
      dept: 'IKM',
      topic: 'Surveilans & KLB (SKDR)',
      scope: 'nasional',
      year: '2024',
      org: 'Kemenkes RI (P2P)',
      title: 'Pedoman Sistem Kewaspadaan Dini & Respons (SKDR) & Penanggulangan KLB',
      keyUpdates: [
        'Pelaporan SKDR mingguan (24 sindrom/penyakit potensial KLB seperti diare akut, malaria, suspek dengue, campak, difteri, AFP, suspek antraks, rabies) wajib diinput tepat waktu oleh Puskesmas.',
        'Penyakit tertentu (Difteri, AFP/Polio, Kolera, Rabies, Antraks, Mers/Flu Burung) wajib dilaporkan dalam <24 jam (Format W1) saat ditemukan bahkan 1 kasus.',
        'Langkah investigasi KLB: konfirmasi diagnosis & KLB, definisi kasus, deskripsi 3W (Waktu/kurva epidemi, Tempat/peta sebaran, Orang), uji hipotesis faktor risiko, & tindakan pengendalian segera.',
        'Gunakan ukuran epidemiologi tepat (Attack Rate, Case Fatality Rate, Relative Risk / Odds Ratio) saat menyusun laporan KLB.'
      ],
      redFlags: 'Kenaikan kasus ≥2× periode sebelumnya atau 1 kasus penyakit PD3I/berpotensi wabah (Difteri/AFP/Kolera) → lapor W1 <24 jam ke Dinkes & aktifkan Tim Gerak Cepat (TGC)!',
      sourceLabel: 'Portal Resmi Kemenkes RI',
      sourceUrl: 'https://kemkes.go.id'
    },

    /* ════════════════════════════════════════════════════════════════════
       13. Radiologi
       ════════════════════════════════════════════════════════════════════ */
    {
      id: 'gl-rad-acr-2026',
      dept: 'Radiologi',
      topic: 'Pemilihan Pencitraan (ACR)',
      scope: 'internasional',
      year: '2024–2026',
      org: 'American College of Radiology (ACR)',
      title: 'ACR Appropriateness Criteria® (Pemilihan Modalitas Pencitraan Berbasis Bukti)',
      keyUpdates: [
        'Stroke akut / trauma kepala sedang-berat: CT Kepala NON-KONTRAS adalah modalitas lini pertama tercepat untuk menyingkirkan perdarahan intrakranial akut.',
        'Curiga Emboli Paru (PE): gunakan skor Wells + D-dimer dulu; bila probabilitas tinggi atau D-dimer positif → CT Pulmonary Angiography (CTPA) adalah baku emas.',
        'Nyeri perut kuadran kanan atas (curiga kolesistitis) & evaluasi akut abdomen anak/ibu hamil: USG abdomen adalah pilihan utama (bebas radiasi pengion).',
        'Terapkan prinsip ALARA (As Low As Reasonably Achievable) & evaluasi eGFR/risiko kontras sebelum CT dengan kontras intravena.'
      ],
      redFlags: 'CT kontras iodin pada riwayat reaksi anafilaksis kontras berat atau AKI/eGFR <30 tanpa persiapan → konsultasi radiologi untuk premedikasi/alternatif non-kontras.',
      sourceLabel: 'ACR Appropriateness Criteria',
      sourceUrl: 'https://www.acr.org/Clinical-Resources/ACR-Appropriateness-Criteria'
    },
    {
      id: 'gl-rad-birads-fleischner',
      dept: 'Radiologi',
      topic: 'BI-RADS & Nodul Paru',
      scope: 'internasional',
      year: '2024',
      org: 'ACR & Fleischner Society',
      title: 'ACR BI-RADS® Atlas & Fleischner Society Guidelines for Incidental Pulmonary Nodules',
      keyUpdates: [
        'BI-RADS Payudara: 0 (inkomplet, butuh pencitraan tambahan), 1 (negatif), 2 (jinak), 3 (kemungkinan besar jinak <2%, kontrol 6 bln), 4A/4B/4C (curiga ganas — perlu biopsi), 5 (sangat curiga ganas ≥95%), 6 (terbukti biopsi ganas).',
        'Fleischner Society (nodul paru solid insidental pada dewasa ≥35 thn, non-imunokompromais): nodul tunggal <6 mm risiko rendah tidak butuh CT rutin; 6–8 mm kontrol CT 6–12 bln; >8 mm pertimbangkan CT 3 bln / PET-CT / biopsi.',
        'Pembacaan sistematis foto toraks (ABCDE): Airway/trakea, Breathing (lapang paru & sudut kostofrenikus), Cardiac (CTR <0,50 pada PA tegak), Diaphragm (udara bebas subdiafragma = pneumoperitoneum!), Everything else (tulang & jaringan lunak).'
      ],
      redFlags: 'Pneumoperitoneum (udara bebas bawah diafragma), tension pneumothorax (deviasi trakea + hiperlusen avaskular), atau pelebaran mediastinum pasca-trauma (curiga cedera aorta) → lapor & tangani cito!',
      sourceLabel: 'ACR Clinical Resources',
      sourceUrl: 'https://www.acr.org'
    },
    {
      id: 'gl-rad-ottawa-nexus',
      dept: 'Radiologi',
      topic: 'Aturan Rontgen IGD',
      scope: 'internasional',
      year: '2024',
      org: 'ACR / ACEP Clinical Decision Rules',
      title: 'Ottawa Ankle/Knee Rules & NEXUS / Canadian C-Spine Rules',
      keyUpdates: [
        'Ottawa Ankle Rules (sensitivitas ~98–100%): foto pergelangan kaki hanya diperlukan bila nyeri di zona malleolus disertai nyeri tekan tepi posterior/ujung malleolus medial/lateral (6 cm distal) ATAU tidak mampu berjalan 4 langkah.',
        'Ottawa Foot Rules: foto pedis bila nyeri midfoot disertai nyeri tekan basis metatarsal V, tulang navikular, atau tidak mampu berjalan 4 langkah.',
        'NEXUS C-Spine Criteria: dapat menyingkirkan fraktur servikal secara klinis tanpa foto/CT bila seluruh 5 syarat terpenuhi — tidak ada nyeri tekan garis tengah servikal, tidak ada defisit neurologis fokal, kesadaran penuh, tidak intoksikasi, dan tidak ada nyeri distraksi berat.',
        'Bila 1 saja kriteria NEXUS gagal pada trauma tumpul → pertahankan collar servikal & lakukan pencitraan CT servikal.'
      ],
      redFlags: 'Nyeri garis tengah servikal, parestesia/kelemahan ekstremitas pasca-trauma, atau mekanisme jatuh tinggi/kecelakaan kecepatan tinggi → imobilisasi C-spine ketat & CT servikal cito.',
      sourceLabel: 'ACR Appropriateness Criteria',
      sourceUrl: 'https://www.acr.org/Clinical-Resources/ACR-Appropriateness-Criteria'
    }
  ];

  const DEPARTMENTS = [
    'IPD', 'Bedah', 'Anak', 'Obgyn', 'Neurologi', 'Psikiatri',
    'Mata', 'THT-KL', 'Kulit & Kelamin', 'IGD & Anestesi',
    'Forensik', 'IKM', 'Radiologi'
  ];

  function normalizeDept(dept) {
    if (window.CLINED_COASS_SKDI_2026?.normalizeDept) {
      return window.CLINED_COASS_SKDI_2026.normalizeDept(dept);
    }
    const raw = String(dept || '').trim();
    const low = raw.toLowerCase();
    if (low === 'igd' || low === 'anestesi' || low === 'igd & anestesi') return 'IGD & Anestesi';
    if (low === 'jiwa' || low === 'psikiatri') return 'Psikiatri';
    if (low === 'ikm & kedkel' || low === 'ikm') return 'IKM';
    return DEPARTMENTS.find(d => d.toLowerCase() === low) || raw || 'IPD';
  }

  const ENRICHED_ITEMS = ITEMS.map(item => {
    const off = OFFICIAL_PDF_BY_ID[item.id] || null;
    const stDrive = DRIVE_STASE[item.dept] || null;
    return Object.assign({}, item, {
      pdfUrl: off ? off.url : (stDrive ? stDrive.pocketPdfUrl : ''),
      pdfLabel: off ? off.label : `Buku Saku PDF ${item.dept}`,
      isOfficialPdf: Boolean(off),
      pdfUrl2: off?.url2 || '',
      pdfLabel2: off?.label2 || '',
      driveFolderUrl: stDrive?.folderUrl || META.driveGuidelinesUrl
    });
  });

  function getByDept(dept) {
    if (!dept || dept === 'ALL') return ENRICHED_ITEMS;
    const norm = normalizeDept(dept);
    return ENRICHED_ITEMS.filter(g => g.dept === norm);
  }

  function countsByDept() {
    const out = { ALL: ENRICHED_ITEMS.length };
    for (const d of DEPARTMENTS) out[d] = 0;
    for (const item of ENRICHED_ITEMS) out[item.dept] = (out[item.dept] || 0) + 1;
    return out;
  }

  window.CLINED_COASS_GUIDELINES = {
    META,
    DEPARTMENTS,
    DRIVE_STASE,
    OFFICIAL_PDF_BY_ID,
    ITEMS: ENRICHED_ITEMS,
    normalizeDept,
    getByDept,
    countsByDept
  };
})();
