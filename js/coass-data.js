/* CLINED Goes to Co-Ass · Clinical Datasets (100% Offline-Ready)
   Covers MOD-01 (SBAR), MOD-02 (Fornas BPJS), MOD-03 (PenunjangDrill),
   MOD-04 (DDx-Tree), MOD-05 (KIE-Visual), MOD-08 (SKDI 4A Skills), MOD-11 (OSCE-Partner). */
(() => {
  'use strict';

  const STASE_META = [
    { no: 1, dept: 'Kepaniteraan Umum Dasar', sks: 3, type: 'Kepaniteraan Umum' },
    { no: 2, dept: 'Ilmu Penyakit Dalam', sks: 4, type: 'Mayor' },
    { no: 3, dept: 'Ilmu Penyakit Saraf', sks: 2, type: 'Minor' },
    { no: 4, dept: 'Ilmu Kedokteran Jiwa', sks: 2, type: 'Minor' },
    { no: 5, dept: 'Ilmu Kesehatan Anak', sks: 4, type: 'Mayor' },
    { no: 6, dept: 'Ilmu Kesehatan Kulit dan Kelamin', sks: 2, type: 'Minor' },
    { no: 7, dept: 'Ilmu Radiologi', sks: 2, type: 'Minor' },
    { no: 8, dept: 'Ilmu Penyakit Bedah', sks: 4, type: 'Mayor' },
    { no: 9, dept: 'Ilmu Kesehatan Mata', sks: 2, type: 'Minor' },
    { no: 10, dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', sks: 2, type: 'Minor' },
    { no: 11, dept: 'Ilmu Obstetri dan Ginekologi', sks: 4, type: 'Mayor' },
    { no: 12, dept: 'Ilmu Anestesi', sks: 2, type: 'Minor' },
    { no: 13, dept: 'Ilmu Kedokteran Forensik', sks: 2, type: 'Minor' },
    { no: 14, dept: 'Ilmu Kesehatan Masyarakat', sks: 2, type: 'Minor' },
    { no: 15, dept: 'Ilmu Kedokteran Keluarga', sks: 2, type: 'Minor' },
    { no: 16, dept: 'Elektif', sks: 2, type: 'Pendukung' },
    { no: 17, dept: 'Tugas Akhir', sks: 2, type: 'Akademik' },
    { no: 18, dept: 'Ruhul Islam', sks: 2, type: 'Keislaman' },
    { no: 19, dept: 'Kepaniteraan Umum Komprehensif', sks: 3, type: 'Kepaniteraan Umum' }
  ];

  const DEPARTMENTS = STASE_META.map(s => s.dept);

  const UNITS = [
    'IGD', 'Poli Rawat Jalan', 'Bangsal', 'ICU/NICU/PICU', 'OK', 'VK/Kamar Bersalin'
  ];

  const PARTICIPATION_LEVELS = [
    { value: 'observe', label: 'Observe (Melihat)', short: 'Observe' },
    { value: 'assist', label: 'Assist (Membantu)', short: 'Assist' },
    { value: 'hands_on', label: 'Hands-On (Melakukan Mandiri/Supervisi)', short: 'Hands-On' }
  ];

  /* ── MOD-08: SKDI 4A & Hands-On Core Skills Catalog ──────────────────── */
  const SKDI_4A_SKILLS = [
    { code: 'SKILL-IV-LINE', name: 'Pemasangan Infus (IV Line Perifer)', dept: 'Ilmu Anestesi', skdi: '4A', target: 5 },
    { code: 'SKILL-NGT', name: 'Pemasangan Nasogastric Tube (NGT)', dept: 'Ilmu Anestesi', skdi: '4A', target: 3 },
    { code: 'SKILL-KATETER', name: 'Pemasangan Kateter Uretra (Foley)', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 3 },
    { code: 'SKILL-HECTING', name: 'Penjahitan Luka (Hecting Simpel / Matras)', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 5 },
    { code: 'SKILL-AFF-HECTING', name: 'Pengangkatan Jahitan (Aff Hecting)', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 3 },
    { code: 'SKILL-RAWAT-LUKA', name: 'Perawatan Luka & Debridemen Ringan', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 5 },
    { code: 'SKILL-INSISI-ABSES', name: 'Insisi & Drainase Abses Superfisial', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 2 },
    { code: 'SKILL-SIRKUMSISI', name: 'Sirkumsisi', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 2 },
    { code: 'SKILL-EKG', name: 'Perekaman & Interpretasi EKG 12 Sadapan', dept: 'Ilmu Penyakit Dalam', skdi: '4A', target: 5 },
    { code: 'SKILL-AGD', name: 'Pengambilan Darah Arteri (AGD) & Interpretasi', dept: 'Ilmu Penyakit Dalam', skdi: '4A', target: 3 },
    { code: 'SKILL-FLEBOTOMI', name: 'Flebotomi Vena Perifer', dept: 'Ilmu Penyakit Dalam', skdi: '4A', target: 5 },
    { code: 'SKILL-INJEKSI', name: 'Injeksi IM / IV / SC / Intrakutan (Skin Test)', dept: 'Ilmu Penyakit Dalam', skdi: '4A', target: 5 },
    { code: 'SKILL-NEBUL', name: 'Terapi Inhalasi / Nebulisasi', dept: 'Ilmu Penyakit Dalam', skdi: '4A', target: 3 },
    { code: 'SKILL-O2', name: 'Pemberian Terapi Oksigen (NC / NRM / Masker)', dept: 'Ilmu Anestesi', skdi: '4A', target: 5 },
    { code: 'SKILL-RJP', name: 'Resusitasi Jantung Paru (BHD / RJP Dewasa)', dept: 'Ilmu Anestesi', skdi: '4A', target: 3 },
    { code: 'SKILL-BVM', name: 'Ventilasi Bag-Valve-Mask (BVM) & OPA/NPA', dept: 'Ilmu Anestesi', skdi: '4A', target: 3 },
    { code: 'SKILL-INTUBASI', name: 'Intubasi Endotrakeal (Supervisi)', dept: 'Ilmu Anestesi', skdi: '3B', target: 2 },
    { code: 'SKILL-BIDAI', name: 'Pemasangan Bidai / Splint Fraktur', dept: 'Ilmu Penyakit Bedah', skdi: '4A', target: 3 },
    { code: 'SKILL-APN', name: 'Pertolongan Persalinan Normal (APN)', dept: 'Ilmu Obstetri dan Ginekologi', skdi: '4A', target: 3 },
    { code: 'SKILL-EPISIOTOMI', name: 'Penjahitan Ruptur Perineum Grade I-II', dept: 'Ilmu Obstetri dan Ginekologi', skdi: '4A', target: 2 },
    { code: 'SKILL-VT', name: 'Pemeriksaan Dalam (Vaginal Toucher) & Leopold', dept: 'Ilmu Obstetri dan Ginekologi', skdi: '4A', target: 5 },
    { code: 'SKILL-INSPEKULO', name: 'Pemeriksaan Inspekulo & IVA Test', dept: 'Ilmu Obstetri dan Ginekologi', skdi: '4A', target: 3 },
    { code: 'SKILL-RESUS-NEO', name: 'Resusitasi Neonatus & APGAR Score', dept: 'Ilmu Kesehatan Anak', skdi: '4A', target: 3 },
    { code: 'SKILL-ANTROPOMETRI', name: 'Penilaian Antropometri & Kurva WHO/CDC', dept: 'Ilmu Kesehatan Anak', skdi: '4A', target: 5 },
    { code: 'SKILL-IMUNISASI', name: 'Pemberian Imunisasi Dasar & Edukasi KIPI', dept: 'Ilmu Kesehatan Anak', skdi: '4A', target: 3 },
    { code: 'SKILL-GCS-NEURO', name: 'Pemeriksaan GCS, Saraf Kranial & Meningeal', dept: 'Ilmu Penyakit Saraf', skdi: '4A', target: 5 },
    { code: 'SKILL-TAMPON-ANT', name: 'Pemasangan Tampon Anterior Epistaksis', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', skdi: '4A', target: 2 },
    { code: 'SKILL-EKSTR-SERUMEN', name: 'Ekstraksi Serumen / Benda Asing Telinga-Hidung', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', skdi: '4A', target: 2 },
    { code: 'SKILL-VISUS-FUNDUS', name: 'Pemeriksaan Visus Snellen, TIO & Funduskopi', dept: 'Ilmu Kesehatan Mata', skdi: '4A', target: 3 },
    { code: 'SKILL-KOH-GRAM', name: 'Pemeriksaan Kerokan Kulit KOH & Pewarnaan Gram', dept: 'Ilmu Kesehatan Kulit dan Kelamin', skdi: '4A', target: 2 }
  ];

  /* ── MOD-01: Sim-Konsul DPJP (12 Guided SBAR Scenarios) ──────────────── */
  const SBAR_SCENARIOS = [
    {
      id: 'sbar-stemi',
      dept: 'IPD',
      title: 'Nyeri Dada Tipikal + ST Elevasi V1-V4 (IGD)',
      vignette: 'Tn. A (58 th), Bed 2 IGD, datang nyeri dada kiri menekan sejak 2 jam SMRS, menjalar ke rahang, keringat dingin. Riwayat HT & perokok 20 tahun.',
      vitals: 'TD 150/92 mmHg, N 104x/m, RR 24x/m, SpO2 94% RA, S 36.7°C, VAS 8/10.',
      labs: 'EKG: ST elevasi 3 mm di V1-V4. Troponin I sedang diproses. GDS 146 mg/dL.',
      required: ['onset', 'ekg', 'ttv', 'terapi_awal', 'reperfusi'],
      modelAnswer: {
        S: 'Selamat malam Dok, saya Co-Ass jaga IGD izin melaporkan pasien Bed 2, Tn. A (58 th), keluhan nyeri dada tipikal 2 jam SMRS dengan suspek STEMI anterior.',
        B: 'Riwayat hipertensi tidak rutin kontrol dan merokok 20 tahun. Tidak ada riwayat perdarahan aktif atau stroke.',
        A: 'TD 150/92, N 104, RR 24, SpO2 94% RA, VAS 8/10. EKG menunjukkan ST elevasi 3 mm di V1-V4. Sudah diberikan O2 NC 3 Lpm, loading Aspilet 320 mg kunyah, dan ISDN 5 mg SL.',
        R: 'Mohon advis Dok terkait rencana dual antiplatelet (Clopidogrel 300 mg / Ticagrelor 180 mg), aktivasi cath-lab untuk Primary PCI atau fibrinolitik, dan rencana rawat ICCU.'
      }
    },
    {
      id: 'sbar-dka',
      dept: 'IPD',
      title: 'Penurunan Kesadaran + Napas Kussmaul (KAD)',
      vignette: 'Ny. S (29 th), Bed 5 IGD, datang lemas & muntah 6x sejak 1 hari, napas cepat dalam berbau aseton. Riwayat DM tipe 1 habis insulin 3 hari lalu.',
      vitals: 'GCS E3V4M5 (12), TD 92/60 mmHg, N 122x/m, RR 32x/m dalam, SpO2 98% RA, S 37.8°C.',
      labs: 'GDS 482 mg/dL, Keton urin +3, AGD pH 7.12, HCO3 9 mEq/L, K+ 3.3 mEq/L, Na+ 131 mEq/L.',
      required: ['gcs', 'gds', 'kalium', 'cairan', 'insulin'],
      modelAnswer: {
        S: 'Izin melapor Dok, pasien Bed 5 IGD, Ny. S (29 th), suspek Ketoasidosis Diabetikum (KAD) berat dengan hipokalemia ringan (K+ 3.3).',
        B: 'DM tipe 1 putus insulin 3 hari terakhir disertai muntah berulang 1 hari ini.',
        A: 'GCS 12, TD 92/60, N 122, RR 32 Kussmaul. GDS 482, keton urin +3, pH 7.12, HCO3 9, K+ 3.3 mEq/L. Sudah terpasang 2 IV line dan loading NaCl 0.9% 1000 mL jam pertama.',
        R: 'Karena K+ 3.3 (<3.5), kami menunda insulin drip sementara sambil menunggu advis koreksi KCl 20-40 mEq/jam dan evaluasi K+ ulang sebelum memulai insulin IV 0.1 U/kg/jam serta rawat ICU/HCU.'
      }
    },
    {
      id: 'sbar-sepsis',
      dept: 'IPD',
      title: 'Demam Tinggi + Hipotensi Pasca-ISK (Syok Sepsis)',
      vignette: 'Ny. R (67 th), Bangsal Melati Bed 8, hari rawat ke-2 ISK komplikata, mendadak menggigil, tampak mengantuk, akral hangat namun TD turun.',
      vitals: 'GCS 13, TD 78/48 mmHg (MAP 58), N 124x/m, RR 28x/m, SpO2 93% RA, S 39.2°C, diuresis 15 mL dalam 2 jam terakhir.',
      labs: 'Leukosit 21.400, Laktat 4.2 mmol/L, Cr 2.1 mg/dL.',
      required: ['map', 'laktat', 'cairan', 'antibiotik', 'vasopresor'],
      modelAnswer: {
        S: 'Izin melapor Dok, pasien Bangsal Melati Bed 8, Ny. R (67 th), mengalami perburukan hemodinamik dengan suspek syok sepsis dari fokus ISK.',
        B: 'Rawat hari ke-2 ISK komplikata, riwayat DM tipe 2.',
        A: 'GCS 13, TD 78/48 (MAP 58), N 124, RR 28, S 39.2°C, urin 15 mL/2 jam. Laktat 4.2, leukosit 21.400, Cr 2.1. Sudah dimulai bolus kristaloid 30 mL/kg dan pengambilan kultur darah.',
        R: 'Mohon advis eskalasi antibiotik spektrum luas empiris dalam 1 jam ini, inisiasi Norepinefrin titrasi target MAP >= 65 bila cairan tidak respon, serta alih rawat ICU.'
      }
    },
    {
      id: 'sbar-appendisitis',
      dept: 'Bedah',
      title: 'Nyeri Perut Kanan Bawah + Defans Muskular',
      vignette: 'Tn. B (23 th), Bed 4 IGD, nyeri awalnya ulu hati 24 jam lalu berpindah ke kanan bawah, kini nyeri menyeluruh disertai mual muntah dan demam.',
      vitals: 'TD 112/72 mmHg, N 114x/m, RR 22x/m, S 38.6°C.',
      labs: 'Defans muskular difus (+), Rovsing (+), Leukosit 18.900 (shift to the left). Alvarado 9/10.',
      required: ['defans', 'ttv', 'puasa', 'antibiotik', 'operasi'],
      modelAnswer: {
        S: 'Izin melapor Dok, pasien Bed 4 IGD, Tn. B (23 th), suspek peritonitis difus ec perforasi apendisitis akut.',
        B: 'Nyeri bermigrasi dari epigastrium ke RLQ 24 jam lalu, memberat menyeluruh 4 jam terakhir, demam dan muntah.',
        A: 'TD 112/72, N 114, S 38.6°C. Abdomen distensi ringan, defans muskular difus, nyeri lepas (+), leukosit 18.900. Sudah dipuasakan, rehidrasi RL, pasang NGT dan kateter urin.',
        R: 'Mohon advis pemberian antibiotik profilaksis spektrum gram-negatif dan anaerob (Ceftriaxone + Metronidazole) serta jadwal laparotomi/apendektomi cito.'
      }
    },
    {
      id: 'sbar-trauma-kepala',
      dept: 'Bedah',
      title: 'KLL + Lucid Interval & Pupil Anisokor (EDH)',
      vignette: 'Tn. D (31 th), Bed 1 Resusitasi, korban KLL motor tanpa helm 1 jam lalu. Sempat sadar penuh di lokasi, 15 menit terakhir GCS turun cepat.',
      vitals: 'GCS E2V2M4 (8), TD 168/98 mmHg, N 54x/m, RR 14x/m ireguler, SpO2 95% NRM 12 Lpm. Pupil kanan 6 mm tidak reaktif, kiri 3 mm reaktif.',
      labs: 'CT Scan Kepala belum dikerjakan; hematom temporoparietal kanan (+).',
      required: ['gcs', 'pupil', 'cushing', 'airway', 'ct_scan'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien Resusitasi Bed 1, Tn. D (31 th), cedera kepala berat dengan tanda herniasi unkal suspek EDH kanan.',
        B: 'KLL motor tanpa helm 1 jam SMRS dengan riwayat lucid interval sebelum penurunan kesadaran progresif.',
        A: 'GCS turun ke 8, trias Cushing (TD 168/98, N 54, RR 14), pupil anisokor kanan 6 mm non-reaktif, hematom temporal kanan. C-spine sudah imobilisasi, elevasi kepala 30 derajat.',
        R: 'Mohon advis pengamanan airway (intubasi RSI), osmoterapi Manitol 20% 0.5-1 g/kg IV, CT scan kepala cito non-kontras, dan persiapan kraniotomi evakuasi cito.'
      }
    },
    {
      id: 'sbar-dss',
      dept: 'Anak',
      title: 'Demam Hari Ke-5 + Akral Dingin & Nadi Lemah (DSS)',
      vignette: 'An. K (8 th, BB 25 kg), Bed 3 IGD Anak, demam tinggi 4 hari, hari ini suhu turun 36.4°C namun anak gelisah, muntah 3x, nyeri perut, kaki dingin.',
      vitals: 'TD 85/70 mmHg (tekanan nadi 15 mmHg), N 142x/m lemah, CRT 4 detik, RR 30x/m, S 36.4°C.',
      labs: 'Hb 15.8, Ht 48% (kemarin 38%), Trombosit 32.000, NS1 (+).',
      required: ['bb', 'tekanan_nadi', 'ht_trombosit', 'bolus', 'evaluasi'],
      modelAnswer: {
        S: 'Izin melapor Dok, pasien Bed 3 IGD Anak, An. K (8 th, BB 25 kg), Dengue Shock Syndrome (DSS) terkompensasi/dekompensasi fase kritis hari ke-5.',
        B: 'Demam hari ke-5 dengan NS1 positif, suhu turun hari ini disertai muntah dan nyeri abdomen.',
        A: 'TD 85/70 (pulse pressure 15), N 142 lemah, CRT 4 detik, akral dingin. Ht naik dari 38% ke 48%, trombosit 32.000. Sudah dimulai O2 dan kristaloid RL 10-20 mL/kg dalam 30-60 menit.',
        R: 'Mohon advis evaluasi hemodinamik & Ht serial pasca bolus pertama, eskalasi koloid bila syok menetap, serta rencana rawat PICU.'
      }
    },
    {
      id: 'sbar-kejang-demam',
      dept: 'Anak',
      title: 'Kejang Tonik-Klonik >15 Menit pada Balita',
      vignette: 'An. M (2 th, BB 12 kg), Bed 2 IGD Anak, kejang kelojotan seluruh tubuh sejak 15 menit lalu belum berhenti, demam 39.5°C sejak semalam.',
      vitals: 'Kejang aktif, N 160x/m, RR 36x/m, SpO2 91% RA, S 39.5°C, GDS stik 98 mg/dL.',
      labs: 'Diazepam rektal 10 mg sudah diberikan 5 menit lalu di rumah oleh bidan, kejang masih berlangsung.',
      required: ['bb', 'durasi', 'gds', 'benzodiazepin', 'lini_kedua'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien Bed 2 IGD Anak, An. M (2 th, BB 12 kg), status epileptikus febrilis dengan kejang aktif >15 menit.',
        B: 'Demam tinggi sejak semalam, sudah mendapat Diazepam rektal 10 mg 5 menit lalu namun kejang belum berhenti.',
        A: 'Masih kejang tonik-klonik umum, SpO2 91% (sudah pasang O2 NRM), S 39.5°C, GDS 98 mg/dL. Akses IV sudah berhasil dipasang.',
        R: 'Mohon advis Diazepam IV 0.3-0.5 mg/kg (3.6-6 mg pelan) dan bila menetap 5 menit lanjut loading Fenitoin 20 mg/kg IV (240 mg dalam NaCl 0.9%) serta antipiretik Parasetamol IV.'
      }
    },
    {
      id: 'sbar-peb',
      dept: 'Obgyn',
      title: 'Hamil 36 Minggu + TD 170/110 & Nyeri Epigastrium (PEB)',
      vignette: 'Ny. L (28 th, G1P0A0 36 minggu), VK Bed 1, datang sakit kepala hebat, pandangan kabur, nyeri ulu hati.',
      vitals: 'TD 174/112 mmHg, N 96x/m, RR 20x/m, SpO2 98%, DJJ 144x/m reguler, refleks patella +2/+2, urin 50 mL/jam.',
      labs: 'Proteinuria dipstik +3, Trombosit 92.000, SGOT 118, SGPT 134.',
      required: ['usia_hamil', 'td', 'mgso4', 'antihipertensi', 'terminasi'],
      modelAnswer: {
        S: 'Izin melapor Dok, pasien VK Bed 1, Ny. L (28 th, G1P0A0 36 minggu), Preeklamsia Berat (PEB) dengan ancaman sindrom HELLP.',
        B: 'Keluhan sakit kepala hebat, pandangan kabur, dan nyeri epigastrium sejak 3 jam lalu.',
        A: 'TD 174/112, DJJ 144 reguler, refleks patella (+), urin output baik, proteinuria +3, trombosit 92.000, SGOT/SGPT meningkat. Syarat MgSO4 terpenuhi.',
        R: 'Mohon advis loading MgSO4 40% 4 g IV pelan 15-20 menit dilanjut maintenance 1 g/jam, antihipertensi Nifedipin 10 mg PO atau Nicardipin drip target <160/110, dan rencana terminasi kehamilan.'
      }
    },
    {
      id: 'sbar-hpp',
      dept: 'Obgyn',
      title: 'Perdarahan Masif 1 Jam Pasca Persalinan (HPP)',
      vignette: 'Ny. W (34 th, P4A0), VK Bed 3, melahirkan bayi 4.100 g 45 menit lalu, plasenta lahir lengkap, kini perdarahan aktif ~900 mL, uterus teraba lembek.',
      vitals: 'TD 84/52 mmHg, N 132x/m, RR 26x/m, akral dingin pucat.',
      labs: 'Hb pre-partus 10.4 g/dL. Sedang dilakukan masase fundus dan terpasang 2 jalur IV 16G.',
      required: ['etiologi', 'perdarahan', 'ttv', 'uterotonika', 'transfusi'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien VK Bed 3, Ny. W (34 th, P4A0), Perdarahan Pascasalin (HPP) primer ec suspek atonia uteri dengan syok hipovolemik.',
        B: 'Riwayat multipara dan makrosomia (4.100 g), plasenta lahir lengkap 45 menit lalu, estimasi perdarahan ~900 mL.',
        A: 'TD 84/52, N 132, akral dingin, uterus teraba lembek. Sudah dilakukan masase fundus, 2 jalur IV loading kristaloid, dan Oksitosin 20 IU dalam 500 mL RL.',
        R: 'Mohon advis tambahan uterotonika (Misoprostol 800 mcg rektal / Ergometrin bila tidak HT), Asam Traneksamat 1 g IV, kompresi bimanual/tampon balon, dan order PRC 2-4 kolf cito.'
      }
    },
    {
      id: 'sbar-stroke',
      dept: 'Neurologi',
      title: 'Hemiparesis Kanan Mendadak Onset 1.5 Jam',
      vignette: 'Tn. H (62 th), Bed 6 IGD, mendadak pelo dan lemah lengan-tungkai kanan saat sarapan 90 menit lalu. Riwayat AF tidak minum antikoagulan.',
      vitals: 'GCS E4V3M6 (afasia motorik), TD 172/96 mmHg, N 98x/m ireguler, SpO2 97% RA, GDS 124 mg/dL.',
      labs: 'NIHSS estimasi 11. Sedang menuju CT Scan kepala non-kontras cito.',
      required: ['onset', 'gds', 'td', 'ct_scan', 'trombolisis'],
      modelAnswer: {
        S: 'Izin melapor code stroke Dok, pasien Bed 6 IGD, Tn. H (62 th), suspek stroke akut dengan hemiparesis kanan dan afasia onset 90 menit (dalam golden window).',
        B: 'Riwayat fibrilasi atrium tanpa antikoagulan, tidak ada riwayat perdarahan atau operasi besar baru-baru ini.',
        A: 'TD 172/96, N 98 ireguler, GDS 124 (hipoglikemia tersingkir), NIHSS 11. Pasien sedang dikerjakan CT scan kepala non-kontras cito.',
        R: 'Mohon advis kesiapan trombolisis IV (Alteplase 0.9 mg/kg) bila CT scan menyingkirkan perdarahan dan target TD <185/110 sebelum trombolisis.'
      }
    },
    {
      id: 'sbar-scba',
      dept: 'IPD',
      title: 'Hematemesis Masif + Melena pada Pasien Sirosis',
      vignette: 'Tn. P (55 th), Bed 7 IGD, muntah darah segar 3x (~600 mL) dan BAB hitam pekat. Riwayat Hepatitis B kronik dengan asites.',
      vitals: 'TD 88/56 mmHg, N 124x/m, RR 24x/m, konjungtiva anemis, spider naevi (+), asites (+).',
      labs: 'Hb 6.8 g/dL, Trombosit 68.000, INR 1.8.',
      required: ['ttv', 'hb', 'resusitasi', 'ppi_oktreotid', 'endoskopi'],
      modelAnswer: {
        S: 'Izin melapor Dok, pasien Bed 7 IGD, Tn. P (55 th), perdarahan saluran cerna atas (PSCA) masif suspek pecah varises esofagus dengan syok hipovolemik.',
        B: 'Riwayat sirosis hepatis ec Hepatitis B kronik, hematemesis ~600 mL dan melena.',
        A: 'TD 88/56, N 124, Hb 6.8, trombosit 68.000, INR 1.8. Sudah dipasang 2 jalur IV besar, loading kristaloid, puasa, dan siapkan crossmatch PRC.',
        R: 'Mohon advis transfusi PRC restriktif (target Hb 7-8), bolus Octreotide 50 mcg IV dilanjut 50 mcg/jam, Omeprazole 80 mg IV bolus, Ceftriaxone 1 g IV profilaksis SBP, dan rencana endoskopi (LVE) dalam 12 jam.'
      }
    },
    {
      id: 'sbar-anafilaksis',
      dept: 'IGD',
      title: 'Sesak Stridor + Urtikaria Pasca Injeksi Antibiotik',
      vignette: 'Ny. T (36 th), Bangsal Bedah Bed 4, 5 menit pasca injeksi Ceftriaxone IV mengeluh tenggorokan tercekik, gatal seluruh badan, suara serak, pusing.',
      vitals: 'TD 76/44 mmHg, N 138x/m, RR 32x/m stridor (+), wheezing (+), SpO2 89% RA.',
      labs: 'Infus antibiotik sudah segera dihentikan.',
      required: ['trigger', 'airway_stridor', 'ttv', 'epinefrin_im', 'cairan'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien Bangsal Bedah Bed 4, Ny. T (36 th), syok anafilaksis akut pasca pemberian Ceftriaxone IV.',
        B: 'Gejala muncul 5 menit pasca injeksi Ceftriaxone; infus langsung dihentikan.',
        A: 'TD 76/44, N 138, RR 32 dengan stridor dan wheezing, SpO2 89%, urtikaria generalisata. Sudah posisi supinasi tungkai elevasi dan O2 NRM 15 Lpm.',
        R: 'Mohon konfirmasi pemberian segera Epinefrin 1:1000 0.3-0.5 mg IM mid-anterolateral paha (ulang tiap 5-15 menit bila perlu), bolus NaCl 0.9% 1000 mL, Difenhidramin/Metilprednisolon ajuvan, dan kesiapan airway.'
      }
    },
    {
      id: 'sbar-agitasi-psikiatri',
      dept: 'Psikiatri',
      title: 'Gaduh Gelisah Akut + Halusinasi Perintah Bunuh Diri (PANSS-EC 24)',
      vignette: 'Tn. B (28 th), Ruang Isolasi IGD, mengamuk, melempar barang, mengaku mendengar suara yang menyuruhnya melompat dari lantai atas. Riwayat Skizofrenia putus obat 2 bulan.',
      vitals: 'TD 142/88 mmHg, N 116x/m, RR 24x/m, S 36.8°C, GDS 104 mg/dL, SpO2 98% RA, PANSS-EC 24/35.',
      labs: 'De-eskalasi verbal sudah dicoba 10 menit namun pasien tetap berupaya melukai diri & petugas; tidak ada cedera kepala atau tanda intoksikasi alkohol.',
      required: ['panss_ec', 'risiko_bunuh_diri', 'eksklusi_organik', 'trankuilasi_im', 'pengamanan'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien Ruang Isolasi IGD, Tn. B (28 th), gaduh gelisah psikotik berat (PANSS-EC 24) dengan halusinasi perintah bunuh diri aktif.',
        B: 'Riwayat Skizofrenia putus obat 2 bulan, datang diantar keluarga karena mengamuk dan mencoba melukai diri.',
        A: 'TTV stabil (TD 142/88, N 116, S 36.8°C, GDS 104, SpO2 98%), tanda organik/trauma kepala tersingkir. De-eskalasi verbal gagal, risiko tinggi membahayakan diri dan lingkungan.',
        R: 'Mohon advis trankuilasi cepat Haloperidol 5 mg IM (+ Diazepam 5-10 mg IM / Lorazepam bila tersedia), pengamanan/fiksasi mekanik sementara sesuai protokol etik dengan observasi TTV tiap 15 menit, dan rencana rawat inap psikiatri.'
      }
    },
    {
      id: 'sbar-glaukoma-akut',
      dept: 'Mata',
      title: 'Mata Merah Nyeri Hebat + Halo + TIO Keras (Glaukoma Akut)',
      vignette: 'Ny. R (59 th), Bed 5 IGD, mata kanan merah mendadak 4 jam lalu disertai nyeri kepala kanan berdenyut, mual muntah 2x, melihat pelangi di sekitar lampu.',
      vitals: 'TD 154/92 mmHg, N 96x/m, Visus OD 1/60 (OS 6/9), TIO palpasi OD keras seperti papan (N+3).',
      labs: 'Kornea OD edema keruh, bilik mata depan dangkal, pupil OD mid-dilatasi 6 mm tidak bereaksi cahaya, injeksi siliar (+).',
      required: ['visus', 'tio_keras', 'pupil_kornea', 'asetazolamid', 'kontraindikasi_midriatik'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien Bed 5 IGD, Ny. R (59 th), suspek Glaukoma Akut Sudut Tertutup (PACG) OD onset 4 jam.',
        B: 'Mendadak nyeri mata kanan hebat menjalar ke kepala, mual muntah, dan melihat halo di sekitar cahaya.',
        A: 'Visus OD turun ke 1/60, injeksi siliar, kornea edema, COA dangkal, pupil OD mid-dilatasi non-reaktif, TIO palpasi N+3 keras. Belum diberikan tetes midriatik apapun.',
        R: 'Mohon advis terapi penurun TIO segera: Asetazolamid 500 mg PO loading, Timolol 0.5% ED OD, Pilokarpin 2% ED (setelah TIO mulai turun), antiemetik/analgetik IV, dan rencana LPI / rujuk Sp.M cito.'
      }
    },
    {
      id: 'sbar-epistaksis-posterior',
      dept: 'THT-KL',
      title: 'Epistaksis Masif Posterior + Hipertensi Berat (TD 200/110)',
      vignette: 'Tn. W (66 th), Bed 2 IGD, mimisan deras dari kedua lubang hidung & mengalir terus ke tenggorokan sejak 1 jam lalu. Riwayat hipertensi & minum Aspirin rutin.',
      vitals: 'TD 200/110 mmHg, N 114x/m, RR 22x/m, SpO2 97% RA, pasien gelisah batuk-batuk menelan darah.',
      labs: 'Kompresi cuping hidung 15 menit & tampon anterior kapas efedrin-lidokain sudah dilakukan namun darah tetap mengalir deras ke orofaring posterior.',
      required: ['td_aspirin', 'perdarahan_posterior', 'tampon_gagal', 'bellocq_foley', 'kontrol_td'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien Bed 2 IGD, Tn. W (66 th), epistaksis masif suspek posterior (A. Sfenopalatina) refrakter terhadap tampon anterior.',
        B: 'Mimisan deras 1 jam SMRS mengalir ke tenggorokan, riwayat hipertensi tidak terkontrol dan konsumsi Aspirin rutin.',
        A: 'TD 200/110 mmHg, N 114x/m, perdarahan aktif masih mengalir di dinding faring posterior meski tampon anterior sudah terpasang. Sudah pasang IV line, cek DPL/PT/APTT, dan proteksi jalan napas (posisi duduk condong ke depan).',
        R: 'Mohon advis pemasangan Tampon Posterior (Bellocq / Foley catheter) + tampon anterior bilateral, penurunan TD terkontrol (Nikardipin IV titrasi), Asam Traneksamat IV, profilaksis antibiotik, dan rencana rawat inap THT-KL.'
      }
    },
    {
      id: 'sbar-syok-refrakter-icu',
      dept: 'Anestesi',
      title: 'Desaturasi Progresif (SpO2 84%) & Syok Septik Refrakter Cairan',
      vignette: 'Tn. G (61 th), HCU Bed 3, pasca-laparotomi perforasi gaster hari ke-1. Dalam 30 menit terakhir napas makin cepat, gelisah, TD anjlok meski sudah loading kristaloid 30 mL/kg.',
      vitals: 'GCS E3V4M5 (12), TD 74/42 mmHg (MAP 53), N 134x/m, RR 34x/m retraksi (+), SpO2 84% pada NRM 15 Lpm, UO 10 mL/2 jam.',
      labs: 'AGD: pH 7.21, PaO2 54 mmHg (P/F ratio ~60), PaCO2 48, HCO3 16, Laktat 5.2 mmol/L.',
      required: ['map_oliguria', 'agd_pf_ratio', 'cairan_gagal', 'norepinefrin', 'intubasi_icu'],
      modelAnswer: {
        S: 'Izin melapor cito Dok, pasien HCU Bed 3, Tn. G (61 th), syok septik refrakter cairan disertai gagal napas akut hipoksemik berat (ARDS berat, P/F ratio 60) pasca-laparotomi H+1.',
        B: 'Pasca-operasi perforasi gaster kemarin, sudah mendapat antibiotik spektrum luas dan resusitasi kristaloid 30 mL/kg namun hemodinamik dan oksigenasi terus memburuk.',
        A: 'GCS 12, MAP 53 (TD 74/42), N 134, RR 34 dengan retraksi, SpO2 84% NRM 15 Lpm, oliguria 5 mL/jam. AGD pH 7.21, PaO2 54, Laktat 5.2 mmol/L.',
        R: 'Mohon advis segera memulai Norepinefrin drip via syringe pump (target MAP ≥65 mmHg), persiapan intubasi endotrakeal & ventilasi mekanik lung-protective (Vt 6 mL/kg PBW), pemasangan CVC/arterial line, dan transfer segera ke ICU.'
      }
    }
  ];

  /* ── MOD-02: ResepLab (Fornas BPJS SKDI 4A Dataset v2024/2026) ───────── */
  const FORNAS_META = {
    version: 'Fornas BPJS Kemenkes RI (SKDI 4A Sync 2024/2026)',
    updatedAt: '2026-01'
  };

  const FORNAS_DRUGS = [
    { id: 'ht-amlodipine', diagnosis: 'Hipertensi Esensial (SKDI 4A)', dept: 'IPD', drug: 'Amlodipin', form: 'tab', strength: '5 mg / 10 mg', signa: 'S 1 dd tab I (pagi)', duration: 30, qty: 'XXX', maxDaily: '10 mg/hari', fornas: true, contra: 'Syok kardiogenik, stenosis aorta berat', interaction: 'Simvastatin >20 mg (risiko miopati)' },
    { id: 'ht-captopril', diagnosis: 'Hipertensi Esensial / Gagal Jantung', dept: 'IPD', drug: 'Kaptopril', form: 'tab', strength: '25 mg', signa: 'S 2-3 dd tab I a.c.', duration: 30, qty: 'LX', maxDaily: '150 mg/hari', fornas: true, contra: 'Kehamilan (teratogenik), riwayat angioedema, hiperkalemia, stenosis arteri renalis bilateral', interaction: 'Spironolakton/KCl (hiperkalemia), NSAID (menurunkan efek & AKI)' },
    { id: 'ht-candesartan', diagnosis: 'Hipertensi + DM / Intoleran ACEi', dept: 'IPD', drug: 'Kandesartan', form: 'tab', strength: '8 mg / 16 mg', signa: 'S 1 dd tab I', duration: 30, qty: 'XXX', maxDaily: '32 mg/hari', fornas: true, contra: 'Kehamilan, hiperkalemia berat', interaction: 'ACEi (hindari dual RAAS blockade), NSAID' },
    { id: 'dm-metformin', diagnosis: 'Diabetes Melitus Tipe 2 (SKDI 4A)', dept: 'IPD', drug: 'Metformin', form: 'tab', strength: '500 mg', signa: 'S 2-3 dd tab I d.c./p.c.', duration: 30, qty: 'LX', maxDaily: '2000-2550 mg/hari', fornas: true, contra: 'eGFR <30 mL/menit, asidosis metabolik, hipoksia berat', interaction: 'Kontras iodinasi (tunda 48 jam bila eGFR rendah)' },
    { id: 'dm-glimepiride', diagnosis: 'Diabetes Melitus Tipe 2 (Kombinasi · PERKENI 2024)', dept: 'IPD', drug: 'Glimepirid', form: 'tab', strength: '2 mg', signa: 'S 1 dd tab I a.c. (sebelum sarapan)', duration: 30, qty: 'XXX', maxDaily: '6-8 mg/hari', fornas: true, contra: 'DM tipe 1, KAD, hipoglikemia berulang, lansia/PGK rentan (bila ada ASCVD/PGK/HF prioritaskan SGLT2i/GLP-1 RA)', interaction: 'Fluoroquinolon & Kotrimoksazol (risiko hipoglikemia berat)' },
    { id: 'gerd-omeprazole', diagnosis: 'GERD / Dispepsia / Ulkus Peptikum (SKDI 4A)', dept: 'IPD', drug: 'Omeprazol', form: 'kaps', strength: '20 mg', signa: 'S 1-2 dd kaps I a.c. (30 mnt sblm makan)', duration: 14, qty: 'XIV', maxDaily: '40 mg/hari', fornas: true, contra: 'Hipersensitivitas PPI', interaction: 'Clopidogrel (hambat CYP2C19; ganti Pantoprazol)' },
    { id: 'dispepsia-antasida', diagnosis: 'Gastritis Akut / Dispepsia Ringan (SKDI 4A)', dept: 'IPD', drug: 'Antasida DOEN', form: 'tab kunyah', strength: 'Al(OH)3 200 mg + Mg(OH)2 200 mg', signa: 'S 3 dd tab I kunyah a.c.', duration: 7, qty: 'XXI', maxDaily: '8 tab/hari', fornas: true, contra: 'Gagal ginjal berat (risiko hipermagnesemia)', interaction: 'Menurunkan absorpsi Ciprofloxacin, Tetrasiklin, Zat Besi (beri jeda 2 jam)' },
    { id: 'isk-cipro', diagnosis: 'ISK Bawah / Sistitis Komplikata Dewasa', dept: 'IPD', drug: 'Siprofloksasin', form: 'tab', strength: '500 mg', signa: 'S 2 dd tab I p.c.', duration: 5, qty: 'X', maxDaily: '1500 mg/hari', fornas: true, contra: 'Kehamilan, anak <18 th, riwayat tendinitis/ruptur tendon', interaction: 'Antasida/Fe/Ca (kelasi), Warfarin (INR naik), perpanjang QT' },
    { id: 'isk-nitrofurantoin', diagnosis: 'Sistitis Akut Non-Komplikata Wanita (SKDI 4A)', dept: 'IPD', drug: 'Kotrimoksazol / Nitrofurantoin (Fornas: Kotrimoksazol 960 mg)', form: 'tab', strength: '960 mg (160/800)', signa: 'S 2 dd tab I p.c.', duration: 3, qty: 'VI', maxDaily: '1920 mg/hari', fornas: true, contra: 'TM 1 & TM 3 akhir kehamilan, defisiensi G6PD, alergi sulfa', interaction: 'Warfarin, Metotreksat, ACEi/ARB (hiperkalemia)' },
    { id: 'tb-oat-kat1', diagnosis: 'TB Paru Kasus Baru Sensitif Obat (SKDI 4A)', dept: 'IPD', drug: 'OAT KDT Fase Intensif (4FDC: R150/H75/Z400/E275)', form: 'tab KDT', strength: 'BB 38-54 kg: 3 tab; 55-70 kg: 4 tab', signa: 'S 1 dd tab III/IV a.c. (pagi perut kosong)', duration: 56, qty: 'CLXVIII', maxDaily: 'Sesuai rentang BB Kemenkes', fornas: true, contra: 'Hepatitis akut berat / DILI aktif (perlu regimen ramah hepar)', interaction: 'Rifampisin menginduksi CYP450 (turunkan KB hormonal, Warfarin, ARV)' },
    { id: 'asma-salbutamol', diagnosis: 'Asma Bronkial Eksaserbasi Ringan-Sedang (SKDI 4A · GINA 2025)', dept: 'IPD', drug: 'Salbutamol Inhaler (MDI) — Wajib + ICS Controller', form: 'inhaler', strength: '100 mcg/puff', signa: 'S p.r.n. 2 puff bila sesak (GINA 2025: JANGAN SABA tunggal jangka panjang tanpa ICS!)', duration: 30, qty: 'I fls', maxDaily: '800 mcg/hari', fornas: true, contra: 'Takiaritmia berat tak terkontrol; monoterapi SABA tanpa ICS dilarang GINA 2025', interaction: 'Beta-blocker non-selektif (Propranolol menghambat bronkodilatasi)' },
    { id: 'asma-budesonide', diagnosis: 'Asma Persisten (Controller)', dept: 'IPD', drug: 'Budesonid Inhaler', form: 'inhaler', strength: '200 mcg/puff', signa: 'S 2 dd 1 puff (kumur setelah pakai)', duration: 30, qty: 'I fls', maxDaily: '800 mcg/hari', fornas: true, contra: 'TB paru aktif tanpa OAT', interaction: 'Inhibitor CYP3A4 kuat (Ketokonazol, Ritonavir)' },
    { id: 'cap-amox', diagnosis: 'Pneumonia Komunitas (CAP) Rawat Jalan Tanpa Komorbid (SKDI 4A)', dept: 'IPD', drug: 'Amoksisilin', form: 'tab', strength: '500 mg', signa: 'S 3 dd tab I-II p.c.', duration: 5, qty: 'XV', maxDaily: '3000 mg/hari', fornas: true, contra: 'Alergi penisilin (anafilaksis)', interaction: 'Allopurinol (risiko ruam), Metotreksat' },
    { id: 'gout-allopurinol', diagnosis: 'Gout Kronik / Hiperurisemia (Di Luar Serangan Akut)', dept: 'IPD', drug: 'Allopurinol', form: 'tab', strength: '100 mg', signa: 'S 1 dd tab I p.c. (titrasi bertahap)', duration: 30, qty: 'XXX', maxDaily: '300-800 mg/hari', fornas: true, contra: 'Jangan mulai baru saat serangan akut; waspada SJS/TEN (HLA-B*5801)', interaction: 'Azatioprin (toksisitas sumsum tulang fatal)' },
    { id: 'gout-kolkisin', diagnosis: 'Artritis Gout Akut (SKDI 4A)', dept: 'IPD', drug: 'Kolkisin', form: 'tab', strength: '0.5 mg', signa: 'S 1 mg awal lalu 0.5 mg 1 jam kemudian, lanjut 1-2 dd 0.5 mg', duration: 3, qty: 'VI', maxDaily: '1.8-2 mg hari ke-1', fornas: true, contra: 'eGFR <30, gangguan hepar berat', interaction: 'Klaritromisin / inhibitor CYP3A4 kuat (toksisitas fatal)' },
    { id: 'dislip-simvastatin', diagnosis: 'Dislipidemia (SKDI 4A)', dept: 'IPD', drug: 'Simvastatin', form: 'tab', strength: '20 mg', signa: 'S 1 dd tab I o.n. (malam)', duration: 30, qty: 'XXX', maxDaily: '40 mg/hari (maks 20 mg dgn Amlodipin)', fornas: true, contra: 'Kehamilan, penyakit hati aktif, peningkatan transaminase >3x', interaction: 'Amlodipin, Gemfibrozil, Klaritromisin (risiko rabdomiolisis)' },
    { id: 'anemia-fe', diagnosis: 'Anemia Defisiensi Besi (SKDI 4A)', dept: 'IPD', drug: 'Ferrous Fumarat / Sulfat + Asam Folat (TTD)', form: 'tab', strength: '60 mg besi elemental + 0.4 mg folat', signa: 'S 1-2 dd tab I (bersama vit C, jauh dari teh/susu)', duration: 30, qty: 'XXX', maxDaily: '180 mg elemental/hari', fornas: true, contra: 'Hemokromatosis, talasemia mayor tanpa defisiensi besi', interaction: 'Antasida, Levotiroksin, Fluoroquinolon (turunkan absorpsi)' },
    { id: 'tifoid-kloram', diagnosis: 'Demam Tifoid Rawat Jalan Dewasa (SKDI 4A)', dept: 'IPD', drug: 'Azitromisin / Sefiksim / Siprofloksasin (Fornas: Kloramfenikol bila sensitif)', form: 'tab / kaps', strength: 'Azitromisin 500 mg (atau Sefiksim 200 mg / Kloramfenikol 500 mg)', signa: 'Azitromisin S 1 dd 500 mg (7 hr) atau Sefiksim 2x200 mg; hamil pilih Sefiksim/Amoksisilin', duration: 7, qty: 'VII', maxDaily: 'Azitromisin 1000 mg/hari; Kloramfenikol 2000 mg/hari', fornas: true, contra: 'Kloramfenikol: depresi sumsum tulang, leukopenia <2000, hamil TM3/neonatus (gray baby); Kuinolon: hamil & anak', interaction: 'Azitromisin: perpanjang QTc; Kloramfenikol: Fenitoin & Warfarin' },
    { id: 'diare-oralit', diagnosis: 'Diare Akut Tanpa/Dehidrasi Ringan-Sedang (SKDI 4A)', dept: 'Anak', drug: 'Oralit 200 mL + Zinc 20 mg', form: 'sachet + tab dispersible', strength: 'Oralit low-osmolarity + Zinc 20 mg', signa: 'Oralit tiap BAB cair; Zinc S 1 dd tab I (10 hari penuh)', duration: 10, qty: 'X', maxDaily: 'Zinc 20 mg/hr (>6 bln), 10 mg/hr (<6 bln)', fornas: true, contra: 'Ileus paralitik, syok (butuh cairan IV)', interaction: 'Zinc menurunkan absorpsi besi & tetrasiklin bila bersamaan' },
    { id: 'demam-pct', diagnosis: 'Demam / Nyeri Ringan-Sedang Anak & Dewasa (SKDI 4A)', dept: 'Anak', drug: 'Parasetamol', form: 'tab / syr', strength: '500 mg tab atau 120 mg/5 mL syr', signa: 'Dewasa S 3-4 dd tab I p.r.n.; Anak 10-15 mg/kg/kali q4-6h', duration: 3, qty: 'X', maxDaily: 'Dewasa 4000 mg/hr; Anak 60-75 mg/kg/hr', fornas: true, contra: 'Gagal hati akut berat', interaction: 'Warfarin (dosis tinggi kronik), Alkohol (hepatotoksik)' },
    { id: 'oma-amox-anak', diagnosis: 'Otitis Media Akut (OMA) Anak (SKDI 4A)', dept: 'Anak', drug: 'Amoksisilin Sirup Kering', form: 'syr', strength: '125 mg/5 mL atau 250 mg/5 mL', signa: '40-50 mg/kg/hari bagi 3 dosis (high dose 80-90 mg/kg bila risiko resisten)', duration: 7, qty: 'II fls', maxDaily: '90 mg/kg/hari', fornas: true, contra: 'Alergi penisilin', interaction: 'Metotreksat' },
    { id: 'faringitis-amox', diagnosis: 'Faringitis / Tonsilitis Bakterial GABHS (SKDI 4A)', dept: 'THT-KL', drug: 'Amoksisilin', form: 'tab', strength: '500 mg', signa: 'S 2-3 dd tab I p.c. (10 hari untuk eradikasi GABHS)', duration: 10, qty: 'XX', maxDaily: '1500 mg/hari', fornas: true, contra: 'Alergi penisilin (ganti Eritromisin/Azitromisin)', interaction: 'Allopurinol' },
    { id: 'rinitis-cetirizine', diagnosis: 'Rinitis Alergi / Urtikaria Akut (SKDI 4A)', dept: 'THT-KL', drug: 'Setirizin', form: 'tab', strength: '10 mg', signa: 'S 1 dd tab I (malam)', duration: 7, qty: 'VII', maxDaily: '10 mg/hari', fornas: true, contra: 'Gagal ginjal berat tanpa penyesuaian dosis', interaction: 'Alkohol & sedatif SSP (kantuk)' },
    { id: 'konjungtivitis-kloram', diagnosis: 'Konjungtivitis Bakterial Akut (SKDI 4A)', dept: 'Mata', drug: 'Kloramfenikol Tetes Mata 0.5%', form: 'gtt ophth', strength: '0.5% fls 5 mL', signa: 'S 4-6 dd gtt I ODS/OD/OS', duration: 5, qty: 'I fls', maxDaily: 'Tiap 4 jam', fornas: true, contra: 'Riwayat anemia aplastik akibat kloramfenikol', interaction: 'Minimal (topikal)' },
    { id: 'skabies-permetrin', diagnosis: 'Skabies (SKDI 4A)', dept: 'Kulit & Kelamin', drug: 'Permetrin Krim 5%', form: 'krim', strength: '5% tube 10-30 g', signa: 'S u.e. oles seluruh tubuh leher-kaki malam hari, bilas 8-12 jam, ulang hari ke-7', duration: 7, qty: 'I tube', maxDaily: '1x aplikasi/minggu', fornas: true, contra: 'Bayi <2 bulan (ganti Sulfur presipitatum 4-10%)', interaction: 'Minimal; obati seluruh kontak serumah serentak' },
    { id: 'tinea-mikonazol', diagnosis: 'Dermatofitosis / Tinea Korporis-Kruris (SKDI 4A)', dept: 'Kulit & Kelamin', drug: 'Mikonazol Krim 2% / Ketokonazol Krim 2%', form: 'krim', strength: '2% tube 10 g', signa: 'S 2 dd u.e. oles lesi + 2 cm tepi sehat selama 2-4 minggu', duration: 14, qty: 'I tube', maxDaily: '2x/hari', fornas: true, contra: 'Hipersensitivitas azol; JANGAN pakai steroid topikal tunggal', interaction: 'Minimal (topikal)' },
    { id: 'dermatitis-hidrokortison', diagnosis: 'Dermatitis Kontak / Atopik Ringan (SKDI 4A)', dept: 'Kulit & Kelamin', drug: 'Hidrokortison Krim 2.5% (Wajah/Lipatan) / Betametason 0.1% (Badan)', form: 'krim', strength: '2.5% tube 5 g', signa: 'S 2 dd u.e. tipis pada lesi', duration: 7, qty: 'I tube', maxDaily: '2x/hari maks 2 minggu', fornas: true, contra: 'Infeksi jamur/bakteri/virus kulit yang belum diobati', interaction: 'Minimal (topikal)' },
    { id: 'impetigo-mupirosin', diagnosis: 'Impetigo / Pioderma Superfisial Terbatas (SKDI 4A)', dept: 'Kulit & Kelamin', drug: 'Mupirosin Salep 2% / Asam Fusidat Krim 2%', form: 'salep', strength: '2% tube 5-10 g', signa: 'S 3 dd u.e. pada lesi', duration: 7, qty: 'I tube', maxDaily: '3x/hari', fornas: true, contra: 'Hipersensitivitas', interaction: 'Minimal' },
    { id: 'tth-ibuprofen', diagnosis: 'Tension-Type Headache / Nyeri Muskuloskeletal (SKDI 4A)', dept: 'Neurologi', drug: 'Ibuprofen', form: 'tab', strength: '400 mg', signa: 'S 3 dd tab I p.c. p.r.n.', duration: 3, qty: 'X', maxDaily: '1200-2400 mg/hari', fornas: true, contra: 'Ulkus peptikum aktif, AKI/PGK eGFR <30, DBD (risiko perdarahan), hamil TM3', interaction: 'ACEi/ARB + Diuretik (triple whammy AKI), Warfarin, Aspilet' },
    { id: 'vertigo-betahistin', diagnosis: 'Vertigo Perifer / BPPV Simptomatik (SKDI 4A)', dept: 'Neurologi', drug: 'Betahistin Mesilat', form: 'tab', strength: '6 mg', signa: 'S 3 dd tab I-II p.c.', duration: 7, qty: 'XXI', maxDaily: '48 mg/hari', fornas: true, contra: 'Feokromositoma, ulkus peptikum aktif (hati-hati)', interaction: 'Antihistamin H1 menurunkan efek Betahistin' },
    { id: 'hiperemesis-b6', diagnosis: 'Mual Muntah Kehamilan (Emesis Gravidarum) (SKDI 4A)', dept: 'Obgyn', drug: 'Piridoksin (Vit B6) +/- Doksilamin (Lini-2: Metoklopramid / Ondansetron)', form: 'tab', strength: '10-25 mg (Vit B6)', signa: 'S 3 dd tab I (hindari glukosa IV tanpa Tiamin B1 bila dehidrasi berat!)', duration: 7, qty: 'XXI', maxDaily: '100 mg/hari', fornas: true, contra: 'Hipersensitivitas', interaction: 'Levodopa tunggal; Ondansetron pantau QTc' },
    { id: 'anc-folat-fe', diagnosis: 'Suplementasi Kehamilan ANC Normal (SKDI 4A)', dept: 'Obgyn', drug: 'Asam Folat 0.4 mg + Tablet Tambah Darah (Fe 60 mg)', form: 'tab', strength: '0.4 mg folat / 60 mg Fe', signa: 'S 1 dd tab I (minimal 90 hari kehamilan)', duration: 30, qty: 'XXX', maxDaily: 'Fe 60-120 mg/hari', fornas: true, contra: 'Hemokromatosis', interaction: 'Kalsium dosis tinggi (beri jeda 2 jam dari Fe)' },
    { id: 'ht-nifedipine-hamil', diagnosis: 'Hipertensi dalam Kehamilan / Preeklamsia (SKDI 4A/3B)', dept: 'Obgyn', drug: 'Nifedipin / Metildopa', form: 'tab', strength: 'Nifedipin 10 mg / Metildopa 250 mg', signa: 'S 3 dd tab I p.c. (Nifedipin oral lepas lambat/biasa; JANGAN sublingual!)', duration: 14, qty: 'XLII', maxDaily: 'Nifedipin 120 mg/hr · Metildopa 2000 mg/hr', fornas: true, contra: 'Hipotensi berat, syok kardiogenik, stenosis aorta berat (Nifedipin)', interaction: 'MgSO4 (pantau TD & blok neuromuskular ketat)' },
    { id: 'ims-go-klamidia', diagnosis: 'Uretritis / Servisitis Gonore + Koinfeksi Klamidia (SKDI 4A)', dept: 'Kulit & Kelamin', drug: 'Sefiksim 400 mg + Doksisiklin 100 mg', form: 'kapsul/tab', strength: 'Sefiksim 400 mg SD + Doksisiklin 2x100 mg (7 hr)', signa: 'Sefiksim S 1 dd tab I (dosis tunggal) + Doksisiklin S 2 dd tab I p.c. (7 hari)', duration: 7, qty: 'I + XIV', maxDaily: 'Sefiksim 400 mg SD · Doksisiklin 200 mg/hr', fornas: true, contra: 'Doksisiklin kontraindikasi hamil & anak <8 th (ganti Azitromisin 1 g SD)', interaction: 'Antasida/Fe/Susu menurunkan absorpsi Doksisiklin (beri jeda 2 jam)' },
    { id: 'psik-sertraline', diagnosis: 'Episode Depresi Ringan-Sedang / GAD / Gangguan Panik (SKDI 4A)', dept: 'Psikiatri', drug: 'Sertralin (SSRI Lini-1)', form: 'tab', strength: '50 mg', signa: 'S 1 dd tab ½ (minggu ke-1) → 1 dd tab I pagi p.c.', duration: 30, qty: 'XXX', maxDaily: '200 mg/hari', fornas: true, contra: 'Penggunaan bersama MAOI (risiko Sindrom Serotonin fatal!)', interaction: 'NSAID/Aspirin (risiko perdarahan GI), Tramadol/Linezolid (Sindrom Serotonin)' },
    { id: 'mata-artificial-tears', diagnosis: 'Dry Eye / Konjungtivitis Viral / Proteksi Kornea (SKDI 4A)', dept: 'Mata', drug: 'Karboksimetilselulosa / Artificial Tears (Bebas Pengawet)', form: 'gtt ophth minidose', strength: '0.5% strip 0.6 mL', signa: 'S 4–6 dd gtt I ODS p.r.n.', duration: 14, qty: 'I strip', maxDaily: 'Sesuai kebutuhan', fornas: true, contra: 'Hipersensitivitas komponen', interaction: 'Beri jeda minimal 5–10 menit bila memakai tetes mata lain' }
  ];

  /* ── MOD-02B: Tantangan Kasus Resep OSCE/UKMPPD (8 Kasus Klinis) ────── */
  const RESEP_CASES = [
    {
      id: 'rx-ht-hamil',
      dept: 'Obgyn',
      title: 'Kasus #1 — Hipertensi pada Ibu Hamil 28 Minggu',
      vignette: 'Ny. K (29 th, G1P0A0 28 minggu) kontrol ANC dengan TD 154/98 mmHg (terkonfirmasi 2x ukur), proteinuria (-), tanpa keluhan nyeri kepala/kabur. Pilih antihipertensi oral yang AMAN bagi janin!',
      patientCondition: 'hamil 28 minggu',
      requiredIds: ['ht-nifedipine-hamil'],
      forbiddenIds: ['ht-captopril', 'ht-candesartan'],
      tip: 'Ingat teratogenisitas ACEi & ARB pada kehamilan!',
      explanation: 'ACEi (Kaptopril) dan ARB (Kandesartan) KONTRAINDIKASI MUTLAK pada kehamilan karena menyebabkan fetopati ginjal, oligohidramnion, & hipoplasia paru. Pilih lini pertama aman hamil: Metildopa atau Nifedipin (dan teruskan suplementasi ANC bila diperlukan).'
    },
    {
      id: 'rx-diare-anak',
      dept: 'Anak',
      title: 'Kasus #2 — Balita 2 Tahun Diare Cair Tanpa Dehidrasi',
      vignette: 'An. R (2 th, BB 12 kg) BAB cair 5x/hari sejak kemarin, tanpa darah/lendir, masih aktif & mau minum, demam subfebris 37.9°C. Susun terapi LINTAS DIARE SKDI 4A yang tepat!',
      patientCondition: 'anak 2 tahun diare akut',
      requiredIds: ['diare-oralit'],
      forbiddenIds: ['isk-cipro', 'tth-ibuprofen'],
      tip: 'Paket wajib WHO/IDAI: rehidrasi + mikronutrien 10 hari.',
      explanation: 'Tatalaksana utama Diare Akut tanpa darah (SKDI 4A) adalah LINTAS DIARE: Oralit setiap kali BAB + Zinc 20 mg 1x/hari penuh 10 hari + teruskan makan/ASI. Antibiotik rutin (seperti Siprofloksasin) dan antidiare tidak diindikasikan.'
    },
    {
      id: 'rx-dm-ckd',
      dept: 'IPD',
      title: 'Kasus #3 — Gout Akut pada Pasien PGK Stage 4 (eGFR 22)',
      vignette: 'Tn. B (62 th) nyeri hebat, merah, bengkak mendadak di sendi MTP-1 jempol kaki kanan sejak semalam. Pasien memiliki PGK Stage 4 (eGFR 22 mL/mnt) & ulkus peptikum riwayat berdarah. Susun terapi serangan akut yang aman!',
      patientCondition: 'eGFR 22, ulkus peptikum, serangan gout akut',
      requiredIds: ['gout-kolkisin'],
      forbiddenIds: ['tth-ibuprofen', 'gout-allopurinol'],
      tip: 'Hindari OAINS pada PGK berat/ulkus, & jangan memulai Allopurinol di tengah serangan akut!',
      explanation: 'Pada serangan Gout Akut dengan kontraindikasi OAINS (PGK eGFR <30 & ulkus peptikum), pilihan lini pertama adalah Kolkisin (dosis disesuaikan ginjal) atau kortikosteroid jangka pendek. Allopurinol TIDAK boleh dimulai saat serangan akut karena fluktuasi asam urat justru memperberat nyeri.'
    },
    {
      id: 'rx-skabies-asrama',
      dept: 'Kulit & Kelamin',
      title: 'Kasus #4 — Skabies pada Santri Asrama',
      vignette: 'An. M (15 th) mengeluh gatal hebat malam hari di sela jari tangan, pergelangan, dan lipat bokong; 3 teman sekamar juga gatal. Pilih terapi kausatif lini pertama + simptomatik gatal!',
      patientCondition: 'skabies remaja asrama',
      requiredIds: ['skabies-permetrin', 'rinitis-cetirizine'],
      forbiddenIds: ['dermatitis-hidrokortison'],
      tip: 'Obati parasitnya dulu secara topikal menyeluruh + antihistamin untuk pruritus.',
      explanation: 'Permetrin Krim 5% adalah terapi lini pertama SKDI 4A (oles leher hingga kaki malam hari, bilas 8–12 jam, ulang hari ke-7) ditambah Setirizin 10 mg untuk meredakan gatal, serta WAJIB mengobati seluruh kontak sekamar serentak.'
    },
    {
      id: 'rx-dbd-demam',
      dept: 'Anak',
      title: 'Kasus #5 — Demam Hari ke-3 Curiga Dengue (Trombosit 92.000)',
      vignette: 'Nn. S (18 th) demam mendadak tinggi 39.2°C sejak 3 hari, nyeri belakang mata & pegal otot, NS1 (+), trombosit 92.000/µL, belum ada tanda bahaya. Pilih antipiretik yang AMAN!',
      patientCondition: 'DBD, trombositopenia',
      requiredIds: ['demam-pct'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'Antipiretik mana yang tidak mengganggu fungsi trombosit?',
      explanation: 'Parasetamol adalah satu-satunya antipiretik aman pada infeksi Dengue. Ibuprofen/OAINS dan Aspirin KONTRAINDIKASI karena mengganggu agregasi trombosit, memicu perdarahan saluran cerna, & risiko sindrom Reye (Aspirin).'
    },
    {
      id: 'rx-asma-gina',
      dept: 'IPD',
      title: 'Kasus #6 — Asma Persisten Ringan Sesuai GINA 2025',
      vignette: 'Nn. T (26 th) sering sesak mengi 3x/minggu terutama malam hari. Sesuai GINA 2025 (tidak lagi SABA monoterapi), susun kombinasi inhaler pengontrol & pelega yang tepat!',
      patientCondition: 'asma persisten ringan dewasa',
      requiredIds: ['asma-budesonide', 'asma-salbutamol'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'GINA 2025 melarang SABA tunggal tanpa ICS!',
      explanation: 'GINA 2025 menekankan setiap pasien asma dewasa WAJIB mendapat ICS (Budesonid Inhaler) sebagai pengontrol antiinflamasi jalan napas, tidak boleh hanya Salbutamol (SABA) tunggal karena meningkatkan risiko eksaserbasi fatal.'
    },
    {
      id: 'rx-go-klamidia',
      dept: 'Kulit & Kelamin',
      title: 'Kasus #7 — Duh Tubuh Uretra Purulen (Uretritis GO + Klamidia)',
      vignette: 'Tn. D (27 th) mengeluh kencing nanah kental & nyeri berkemih 4 hari pasca kontak seksual berisiko. Gram duh uretra menunjukkan diplokokus Gram negatif intraseluler. Pilih regimen lini-1 oral!',
      patientCondition: 'uretritis gonore dewasa pria',
      requiredIds: ['ims-go-klamidia'],
      forbiddenIds: ['cap-amox'],
      tip: 'Terapi GO harus selalu mencakup koinfeksi Chlamydia trachomatis!',
      explanation: 'Sesuai PPK PERDOSKI 2024 & CDC STI 2024, Uretritis Gonore diobati dengan Sefiksim 400 mg dosis tunggal (atau Ceftriaxone 500 mg IM) WAJIB dikombinasi Doksisiklin 2x100 mg selama 7 hari untuk koinfeksi Klamidia + edukasi obati pasangan & abstinensia 7 hari.'
    },
    {
      id: 'rx-tb-baru',
      dept: 'IPD',
      title: 'Kasus #8 — TB Paru Kasus Baru TCM MTB (+) Sensitif Rifampisin',
      vignette: 'Tn. H (40 th, BB 56 kg) batuk berdahak 4 minggu, keringat malam, BB turun 5 kg, hasil TCM MTB Detected Rifampicin Resistance Not Detected. Susun regimen OAT lini-1 SKDI 4A!',
      patientCondition: 'TB paru kasus baru BB 56 kg',
      requiredIds: ['tb-oat-kat1'],
      forbiddenIds: ['cap-amox', 'isk-cipro'],
      tip: 'Gunakan OAT KDT 4FDC fase intensif (jangan beri fluorokuinolon empiris!).',
      explanation: 'TB Paru SO kasus baru diobati dengan OAT KDT Fase Intensif 4FDC (2HRZE; untuk BB 55–70 kg = 4 tablet/hari) dilanjutkan 4HR. Jangan memberi Siprofloksasin karena dapat menyamarkan TB dan memicu resistensi kuinolon.'
    },
    {
      id: 'rx-cap-rawatjalan',
      dept: 'IPD',
      title: 'Kasus #9 — Pneumonia Komunitas (CAP) Rawat Jalan CURB-65 = 0',
      vignette: 'Tn. B (32 th) sehat tanpa komorbid, batuk berdahak kuning 4 hari, demam 38.4°C, ronki basah halus basal kanan, RR 20x/m, SpO2 98%, CURB-65 = 0. Susun resep lini-1 rawat jalan!',
      patientCondition: 'CAP rawat jalan tanpa komorbid, tidak alergi penisilin',
      requiredIds: ['cap-amox', 'demam-pct'],
      forbiddenIds: ['isk-cipro'],
      tip: 'Lini-1 CAP rawat jalan tanpa komorbid adalah Amoksisilin dosis tinggi + antipiretik.',
      explanation: 'Sesuai PDPI/ATS 2024, CAP rawat jalan pasien sehat tanpa komorbid diberikan Amoksisilin 3x1000 mg (atau 3x500 mg) 5–7 hari + Parasetamol antipiretik. Hindari Siprofloksasin karena aktivitas anti-Pneumokokus lemah dan risiko menyamarkan TB.'
    },
    {
      id: 'rx-ht-dm-nefropati',
      dept: 'IPD',
      title: 'Kasus #10 — Hipertensi + DM Tipe 2 dengan Mikroalbuminuria (eGFR 68)',
      vignette: 'Ny. L (54 th) DM tipe 2 baru terdiagnosis (HbA1c 8.1%), TD 154/92 mmHg, urin ACR 120 mg/g, eGFR 68 mL/mnt, juga mengeluh pegal lutut ringan. Pilih terapi antihipertensi nefroprotektif + OHO lini-1!',
      patientCondition: 'DM tipe 2 + HT + mikroalbuminuria (eGFR 68)',
      requiredIds: ['ht-captopril', 'dm-metformin'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'ACEi/ARB adalah pilihan wajib nefroprotektif pada DM+albuminuria; hindari NSAID!',
      explanation: 'Pasien DM + HT + albuminuria wajib mendapat ACEi (Captopril) atau ARB untuk menurunkan tekanan intraglomerular dan progresi nefropati, ditambah Metformin lini-1 (aman selama eGFR >=30). Hindari Ibuprofen/NSAID karena nefrotoksik (triple whammy bersama ACEi!).'
    },
    {
      id: 'rx-skabies-keluarga',
      dept: 'Kulit & Kelamin',
      title: 'Kasus #11 — Skabies pada Santri Asrama (Pruritus Nokturna)',
      vignette: 'Sdr. M (16 th) mengeluh gatal hebat terutama malam hari di sela jari tangan, pergelangan tangan, dan lipat paha sejak 2 minggu; teman sekamar punya keluhan sama. Susun resep tuntas!',
      patientCondition: 'skabies remaja di asrama',
      requiredIds: ['skabies-permetrin', 'rinitis-cetirizine'],
      forbiddenIds: ['dermatitis-hidrokortison'],
      tip: 'Skabisida lini-1 dioleskan seluruh tubuh leher ke bawah saat malam selama 8–12 jam + obati kontak serumah!',
      explanation: 'Permetrin krim 5% adalah lini-1 skabies (oleskan tipis dari leher sampai ujung kaki malam hari, bilas 8–12 jam kemudian, ulangi 1 minggu bila perlu) + antihistamin oral (Cetirizine) untuk gatal. Steroid topikal saja akan memperburuk/menyamarkan infestasi (scabies incognito).'
    },
    {
      id: 'rx-oma-anak',
      dept: 'THT-KL',
      title: 'Kasus #12 — Otitis Media Akut (OMA) Supurasi pada Anak 6 Tahun',
      vignette: 'An. R (6 th, BB 20 kg) demam 38.7°C dan nyeri telinga kanan hebat sejak 2 hari pasca pilek; otoskopi: membran timpani kanan hiperemis menonjol (bulging). Susun resep aman anak!',
      patientCondition: 'OMA stadium supurasi anak 6 tahun',
      requiredIds: ['oma-amox-anak', 'demam-pct'],
      forbiddenIds: ['isk-cipro'],
      tip: 'Amoksisilin sirup dosis anak + Parasetamol; fluorokuinolon kontraindikasi pada anak!',
      explanation: 'Terapi lini-1 OMA stadium supurasi adalah Amoksisilin oral (40–50 mg/kg/hari atau dosis tinggi 80–90 mg/kg/hari pada risiko resistensi) selama 5–7 hari + Parasetamol analgetik-antipiretik. Siprofloksasin sistemik dihindari pada anak (risiko artropati kartilago).'
    },
    {
      id: 'rx-bedah-luka-jahit',
      dept: 'Bedah',
      title: 'Kasus #13 — Perawatan Luka Vulnus Laceratum Pasca-Hecting (Riwayat Ulkus Peptikum)',
      vignette: 'Tn. B (47 th) baru selesai dilakukan penjahitan luka robek dangkal 3 cm di lengan bawah (bersih, <6 jam). Pasien punya riwayat perdarahan lambung/ulkus peptikum 4 bulan lalu. Pilih analgetik & perawatan topikal yang aman!',
      patientCondition: 'pasca hecting + riwayat ulkus peptikum',
      requiredIds: ['demam-pct', 'impetigo-mupirosin'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'Pilih Parasetamol untuk nyeri pada riwayat ulkus peptikum, plus salep antibiotik topikal bila diperlukan; HINDARI NSAID!',
      explanation: 'Pada luka robek bersih pasca-hecting dengan riwayat ulkus peptikum aktif/baru, Parasetamol 500 mg 3–4×1 adalah analgetik lini-1 yang aman bagi mukosa gaster; salep Mupirosin 2% dapat membantu pencegahan infeksi superfisial. Ibuprofen/NSAID KONTRAINDIKASI karena memicu re-bleeding ulkus.'
    },
    {
      id: 'rx-neuro-bppv',
      dept: 'Neurologi',
      title: 'Kasus #14 — Vertigo Perifer (BPPV) pada Pasien Lansia + Gastritis',
      vignette: 'Ny. T (62 th) mengeluh pusing berputar <1 menit setiap bangun tidur atau menoleh ke kanan, disertai mual. Dix-Hallpike (+). Riwayat nyeri ulu hati/GERD. Susun resep simtomatik jangka pendek!',
      patientCondition: 'BPPV lansia dengan GERD',
      requiredIds: ['vertigo-betahistin', 'gerd-omeprazole'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'Betahistin Mesilat jangka pendek (+ manuver Epley sebagai terapi utama!) + PPI bila ada gastritis; hindari NSAID!',
      explanation: 'Terapi utama BPPV adalah manuver reposisi kanalit (Epley); Betahistin Mesilat 6 mg 3×1–2 tab diberikan jangka pendek untuk gejala sisa, dan Omeprazol membantu keluhan GERD. Hindari Ibuprofen pada lansia dengan riwayat gastritis.'
    },
    {
      id: 'rx-mata-konj-bakteri',
      dept: 'Mata',
      title: 'Kasus #15 — Konjungtivitis Bakterial Akut (Sekret Mukopurulen)',
      vignette: 'Sdr. D (22 th) datang dengan mata kanan merah sejak 2 hari, banyak kotoran mata kuning kental menempel saat bangun tidur, visus normal 6/6, kornea jernih. Pilih terapi topikal yang tepat!',
      patientCondition: 'konjungtivitis bakterial akut visus normal',
      requiredIds: ['konjungtivitis-kloram', 'mata-artificial-tears'],
      forbiddenIds: ['dermatitis-hidrokortison'],
      tip: 'Tetes mata antibiotik spektrum luas + artificial tears; JANGAN berikan steroid pada mata merah infeksius!',
      explanation: 'Konjungtivitis bakterial akut (SKDI 4A) diterapi dengan Kloramfenikol tetes mata 0.5% 4–6×1 tetes/hari selama 5 hari + air mata buatan untuk kenyamanan. Steroid topikal pada infeksi mata berisiko memperparah keratitis/ulkus kornea dan memicu glaukoma.'
    },
    {
      id: 'rx-psik-depresi',
      dept: 'Psikiatri',
      title: 'Kasus #16 — Episode Depresi Ringan–Sedang (F32.1) di Layanan Primer',
      vignette: 'Ny. L (31 th) murung, kehilangan minat, mudah lelah, dan sulit tidur sejak 5 minggu pasca kehilangan pekerjaan. Tidak ada ide bunuh diri atau gejala psikotik. Susun terapi farmakologi lini-1!',
      patientCondition: 'depresi ringan-sedang tanpa gejala psikotik',
      requiredIds: ['psik-sertraline'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'SSRI (Sertralin 50 mg 1×1 pagi, mulai ½ tab minggu ke-1) adalah antidepresan lini-1 SKDI 4A; hindari NSAID rutin bersama SSRI!',
      explanation: 'Sertralin (SSRI) adalah terapi lini-1 Episode Depresi Ringan–Sedang (SKDI 4A) dengan profil efek samping paling aman; edukasi efek optimal muncul dalam 2–4 minggu dan dilanjutkan minimal 6 bulan pascaremisi. Kombinasi SSRI + NSAID meningkatkan risiko perdarahan saluran cerna.'
    },
    {
      id: 'rx-igd-asma-pulang',
      dept: 'Anestesi/IGD',
      title: 'Kasus #17 — Obat Pulang Asma Eksaserbasi Ringan–Sedang (GINA 2025)',
      vignette: 'Tn. F (26 th) membaik di IGD setelah 2× nebulisasi Salbutamol (PEFR >80%, SpO2 99%). Pasien riwayat asma kambuh 2×/minggu dan pernah sesak hebat setelah minum obat nyeri sendi (NSAID). Susun resep pulang sesuai GINA 2025!',
      patientCondition: 'asma eksaserbasi membaik + intoleransi NSAID',
      requiredIds: ['asma-salbutamol', 'asma-budesonide'],
      forbiddenIds: ['tth-ibuprofen'],
      tip: 'GINA 2025 MELARANG monoterapi SABA tanpa ICS controller! Wajib sertakan Budesonid inhaler + hindari NSAID (AERD)!',
      explanation: 'Setiap pasien asma pasca-eksaserbasi WAJIB dipulangkan dengan Inhaler Kortikosteroid (Budesonid) sebagai pengontrol + Salbutamol MDI sebagai pelega (tidak boleh SABA tunggal). Ibuprofen/NSAID KONTRAINDIKASI pada pasien asma sensitif aspirin/NSAID (risiko bronkospasme berat!).'
    }
  ];

  /* ── MOD-03: PenunjangDrill (16 Cases: 9 Local EKG JPG + 7 SVG/AGD) ─── */
  const PENUNJANG_DRILLS = [
    {
      id: 'drill-afib', type: 'EKG', title: 'Kasus EKG #1 — Palpitasi & Nadi Ireguler',
      img: 'assets/flashcards/ekg_pro_afib.jpg',
      vignette: 'Ny. S (64 th) datang berdebar-debar sejak 6 jam, TD 128/80, N 126x/m ireguler.',
      question: 'Apa interpretasi utama EKG ini & langkah pertama yang paling tepat?',
      options: [
        'Atrial Fibrilasi RVR — Rate control (Bisoprolol/Diltiazem) + evaluasi CHA2DS2-VA',
        'Atrial Flutter 2:1 — Adenosin 6 mg IV bolus cepat',
        'Sinus Takikardia — Observasi tanpa obat',
        'AV Blok Derajat 3 — Pacu jantung transkutan'
      ],
      answer: 0,
      explanation: 'Irama irregularly irregular tanpa gelombang P jelas (garis isoelektrik fibrilasi) dengan QRS sempit dan laju >100x/m = Atrial Fibrilasi RVR. Stabil -> rate control & penilaian risiko tromboemboli (ESC 2024: CHA2DS2-VA).'
    },
    {
      id: 'drill-avb3', type: 'EKG', title: 'Kasus EKG #2 — Sinkop & Bradikardia Berat',
      img: 'assets/flashcards/ekg_pro_avb_3rd.jpg',
      vignette: 'Tn. W (72 th) hampir pingsan di poli, TD 86/50 mmHg, N 36x/m, akral dingin.',
      question: 'Apa diagnosis EKG & tatalaksana prioritas?',
      options: [
        'AV Blok Derajat 1 — Observasi',
        'AV Blok Derajat 3 (Total AV Block) — Atropin IV sambil siapkan Transcutaneous Pacing segera',
        'Sinus Bradikardia atlet — Pulangkan',
        'RBBB inkomplit — Aspirin 320 mg'
      ],
      answer: 1,
      explanation: 'Disosiasi AV total: gelombang P teratur dan kompleks QRS teratur berjalan independen satu sama lain (interval PR berubah-ubah tanpa pola). Karena tidak stabil, siapkan pacu jantung transkutan (TCP) segera.'
    },
    {
      id: 'drill-hyperk', type: 'EKG', title: 'Kasus EKG #3 — PGK Stage 5 Telat Hemodialisis',
      img: 'assets/flashcards/ekg_pro_hyperk.jpg',
      vignette: 'Tn. B (54 th) PGK rutin HD, absen HD 1 minggu, lemas berat, K+ 7.2 mEq/L.',
      question: 'Temuan khas & obat PERTAMA untuk stabilisasi membran miokard?',
      options: [
        'Gelombang U menonjol — KCl 40 mEq IV bolus',
        'Gelombang Delta — Amiodaron 150 mg IV',
        'Peaked T waves / QRS melebar — Kalsium Glukonas 10% 10 mL IV pelan (2-3 mnt)',
        'ST depresi difus — Digoksin 0.5 mg IV'
      ],
      answer: 2,
      explanation: 'Hiperkalemia berat ditandai gelombang T tinggi runcing (tall peaked T), PR memanjang, P mendatar, hingga QRS melebar. Kalsium Glukonas 10% 10 mL IV melindungi membran jantung dalam 1-3 menit sebelum shift K+ (Insulin+D40% / Salbutamol) & HD cito.'
    },
    {
      id: 'drill-hypok', type: 'EKG', title: 'Kasus EKG #4 — Diare Kronik & Kelemahan Otot',
      img: 'assets/flashcards/ekg_pro_hypok.jpg',
      vignette: 'Ny. D (41 th) diare profus 5 hari + konsumsi furosemid, K+ 2.3 mEq/L.',
      question: 'Gambaran EKG klasik yang tampak pada kasus ini adalah:',
      options: [
        'Gelombang T tinggi runcing dan QT memendek',
        'Gelombang T datar/inversi, ST depresi, dan gelombang U menonjol (pseudo-QT memanjang)',
        'ST elevasi konveks di II, III, aVF',
        'Pola gigi gergaji (sawtooth) 300x/m'
      ],
      answer: 1,
      explanation: 'Hipokalemia menyebabkan repolarisasi lambat: T mendatar/terbalik, ST depresi, dan munculnya gelombang U besar setelah T (memicu risiko Torsades de Pointes).'
    },
    {
      id: 'drill-rbbb', type: 'EKG', title: 'Kasus EKG #5 — QRS Lebar di V1',
      img: 'assets/flashcards/ekg_pro_rbbb.jpg',
      vignette: 'Tn. J (60 th) PPOK kontrol rutin, tanpa nyeri dada, hemodinamik stabil.',
      question: 'Pola klasik yang tampak di sadapan V1 dan V6 adalah:',
      options: [
        'WPW: PR memendek & gelombang Delta',
        'VT Monomorfik: takikardia QRS lebar',
        'Ventrikel Fibrilasi: gelombang kacau',
        'RBBB: QRS >= 120 ms, pola rSR\' (telinga kelinci) di V1 & slurred S di V6'
      ],
      answer: 3,
      explanation: 'Right Bundle Branch Block (RBBB): QRS >= 120 ms, morfologi rSR\' (M-shape / rabbit ears) di V1-V2, dan gelombang S lebar dalam (slurred S) di lead lateral I, aVL, V5-V6.'
    },
    {
      id: 'drill-tdp', type: 'EKG', title: 'Kasus EKG #6 — QT Memanjang + Palpitasi Berat',
      img: 'assets/flashcards/ekg_pro_tdp.jpg',
      vignette: 'Ny. A (38 th) minum antibiotik makrolida + antipsikotik, mendadak presinkop.',
      question: 'Apa ritme ini & terapi farmakologi lini pertama (bila ada nadi)?',
      options: [
        'SVT — Manuver vagal + Adenosin 6 mg',
        'AFib RVR — Digoksin IV',
        'Torsades de Pointes (VT Polimorfik) — Magnesium Sulfat (MgSO4) 2 g IV pelan',
        'Sinus Aritmia — Observasi'
      ],
      answer: 2,
      explanation: 'Torsades de Pointes ("twisting of the points") adalah VT polimorfik berputar di sumbu isoelektrik pada pasien QT panjang. Terapi utama: MgSO4 2 g IV (defibrilasi segera bila tanpa nadi/tidak stabil).'
    },
    {
      id: 'drill-vf', type: 'EKG', title: 'Kasus EKG #7 — Pasien Tidak Sadar & Tidak Ada Nadi',
      img: 'assets/flashcards/ekg_pro_vf.jpg',
      vignette: 'Tn. K (59 th) kolaps di ruang tunggu IGD, tidak sadar, napas gasping, nadi karotis tidak teraba.',
      question: 'Ritme & tindakan PERTAMA yang menyelamatkan nyawa?',
      options: [
        'Asistol — Epinefrin 1 mg IV tanpa defibrilasi',
        'Ventrikel Fibrilasi (VF) — RJP kualitas tinggi + Defibrilasi Unsynchronized segera (120-200 J bifasik)',
        'PEA — Kardioversi tersinkronisasi 50 J',
        'AFib — Amiodaron PO'
      ],
      answer: 1,
      explanation: 'VF adalah ritme shockable! Segera lakukan RJP + Defibrilasi asinkron secepatnya, lanjutkan RJP 2 menit, lalu evaluasi ritme, berikan Epinefrin tiap 3-5 menit & Amiodaron 300 mg pada VF refrakter.'
    },
    {
      id: 'drill-vt', type: 'EKG', title: 'Kasus EKG #8 — Takikardia QRS Lebar Reguler',
      img: 'assets/flashcards/ekg_pro_vt_mono.jpg',
      vignette: 'Tn. M (66 th) riwayat infark miokard lama, datang lemas, TD 80/50 mmHg, N 182x/m reguler, masih sadar namun bingung.',
      question: 'Diagnosis & intervensi segera pada pasien tidak stabil ini?',
      options: [
        'VT Monomorfik stabil — Observasi 24 jam',
        'SVT — Verapamil IV',
        'AV Blok derajat 2 Mobitz I — Atropin 1 mg',
        'VT Monomorfik dengan nadi tidak stabil — Kardioversi Tersinkronisasi 100 J segera'
      ],
      answer: 3,
      explanation: 'Takikardia QRS lebar reguler + riwayat CAD = VT monomorfik. Karena hemodinamik tidak stabil (hipotensi + penurunan kesadaran), terapi pilihan adalah Kardioversi Tersinkronisasi 100 J (sedasi bila memungkinkan tanpa menunda).'
    },
    {
      id: 'drill-wpw', type: 'EKG', title: 'Kasus EKG #9 — Pemuda Sering Berdebar Mendadak',
      img: 'assets/flashcards/ekg_pro_wpw.jpg',
      vignette: 'Tn. R (21 th) mahasiswa sering berdebar mendadak lalu hilang sendiri. EKG istirahat sinus 78x/m.',
      question: 'Trias EKG klasik & obat yang DIHINDARI bila muncul AFib pre-eksitasi?',
      options: [
        'Sindrom WPW (PR <120 ms, gelombang Delta, QRS lebar) — Hindari AV-nodal blocker (Verapamil, Diltiazem, Digoksin, Adenosin) pada AFib pre-eksitasi',
        'Sindrom Brugada — Hindari Aspirin',
        'LBBB — Hindari Statin',
        'Hiperkalemia — Hindari Kalsium Glukonas'
      ],
      answer: 0,
      explanation: 'WPW ditandai PR pendek (<0.12 s), slurred upstroke (gelombang Delta), dan QRS melebar. Jika terjadi AFib dengan WPW, AV-nodal blocker mempercepat konduksi via jalur aksesori Kent sehingga memicu VF! Gunakan Procainamide / kardioversi.'
    },
    {
      id: 'drill-stemi-ant', type: 'EKG', title: 'Kasus EKG #10 — ST Elevasi Konveks V1-V4 (SVG)',
      svgType: 'stemi_ant',
      vignette: 'Tn. E (55 th) nyeri dada 1 jam SMRS, keringat dingin, TD 140/90, N 96x/m.',
      question: 'Teritori arteri koroner yang paling mungkin mengalami oklusi akut?',
      options: [
        'RCA (Right Coronary Artery) — Infark Inferior',
        'LAD (Left Anterior Descending) — Infark Anterior',
        'LCx murni — Infark Posterior terisolasi',
        'Perikarditis akut'
      ],
      answer: 1,
      explanation: 'ST elevasi tombstone konveks lokal di V1-V4 menunjukkan oklusi akut arteri LAD (dinding anterior ventrikel kiri). Target door-to-balloon <= 90 menit.'
    },
    {
      id: 'drill-stemi-inf', type: 'EKG', title: 'Kasus EKG #11 — ST Elevasi II, III, aVF + Hipotensi (SVG)',
      svgType: 'stemi_inf',
      vignette: 'Tn. G (61 th) nyeri dada menjalar ke ulu hati, TD 88/56, N 54x/m, JVP meningkat, paru bersih.',
      question: 'Pemeriksaan sadapan tambahan & obat yang KONTRAINDIKASI?',
      options: [
        'Sadapan V7-V9 saja — Beri Furosemid 80 mg IV',
        'Tidak perlu sadapan tambahan — Beri ISDN 10 mg SL segera',
        'Sadapan kanan V3R-V4R (curiga infark RV) — HINDARI Nitrat (ISDN/NTG) & morfin, beri loading cairan hati-hati',
        'Sadapan aVR — Beri Verapamil IV'
      ],
      answer: 2,
      explanation: 'Infark inferior (II, III, aVF) + hipotensi + JVP meningkat + paru bersih = trias Infark Ventrikel Kanan (konfirmasi V4R). Preload-dependent! Nitrat akan menyebabkan kolaps hemodinamik hebat.'
    },
    {
      id: 'drill-agd-dka', type: 'AGD', title: 'Kasus AGD #1 — Napas Cepat Dalam + GDS 510',
      svgType: 'agd_panel',
      labPanel: { pH: '7.14', pCO2: '22 mmHg', HCO3: '7.5 mEq/L', Na: '132', Cl: '98', Albumin: '4.0' },
      vignette: 'Ny. P (26 th) DM tipe 1 muntah hebat & napas Kussmaul.',
      question: 'Interpretasi AGD & Anion Gap yang paling tepat (Winter\'s formula)?',
      options: [
        'Asidosis respiratorik murni tidak terkompensasi',
        'Alkalosis metabolik dengan kompensasi parsial',
        'Asidosis metabolik NAGMA (AG normal 10)',
        'Asidosis metabolik HAGMA (AG 26.5) dengan kompensasi respiratorik adekuat (pCO2 ekspektasi 17.3–21.3)'
      ],
      answer: 3,
      explanation: 'pH <7.35 & HCO3 turun -> Asidosis metabolik. AG = Na - (Cl + HCO3) = 132 - (98 + 7.5) = 26.5 (>12, HAGMA). Rumus Winter = (1.5 × 7.5) + 8 ± 2 = 19.25 ± 2 (17.3–21.3); pCO2 aktual 22 mendekati rentang kompensasi adekuat.'
    },
    {
      id: 'drill-agd-ppok', type: 'AGD', title: 'Kasus AGD #2 — Sesak PPOK Eksaserbasi Akut',
      svgType: 'agd_panel',
      labPanel: { pH: '7.28', pCO2: '66 mmHg', HCO3: '30 mEq/L', PaO2: '56 mmHg', SpO2: '88%' },
      vignette: 'Tn. Z (69 th) perokok berat 40 tahun, sesak memberat + dahak purulen.',
      question: 'Interpretasi AGD & target SpO2 oksigenasi yang aman?',
      options: [
        'Alkalosis respiratorik akut — Beri O2 NRM 15 Lpm target SpO2 100%',
        'Asidosis metabolik murni — Koreksi Natrium Bikarbonat segera',
        'Asidosis respiratorik akut-di-atas-kronik — Target SpO2 88-92% + bronkodilator + NIV bila perlu',
        'Normal AGD — Pulangkan'
      ],
      answer: 2,
      explanation: 'pCO2 sangat tinggi (66) dengan HCO3 naik kronik (30) namun pH turun (7.28) = acute-on-chronic respiratory acidosis. Pada PPOK retensi CO2, target SpO2 ketat 88-92% untuk menghindari hiperkapnia akibat hilangnya hypoxic drive & efek Haldane.'
    },
    {
      id: 'drill-agd-muntah', type: 'AGD', title: 'Kasus AGD #3 — Muntah Profus Stenosis Pilorus',
      svgType: 'agd_panel',
      labPanel: { pH: '7.52', pCO2: '49 mmHg', HCO3: '38 mEq/L', K: '2.8 mEq/L', Cl: '86 mEq/L' },
      vignette: 'Tn. U (48 th) muntah proyektil 4 hari berturut-turut, dehidrasi sedang.',
      question: 'Gangguan asam-basa & terapi cairan utama?',
      options: [
        'Asidosis metabolik NAGMA — NaHCO3 IV',
        'Alkalosis respiratorik — Bernapas dalam kantong kertas',
        'Asidosis respiratorik — Intubasi segera',
        'Alkalosis metabolik hipokloremik-hipokalemik terkompensasi respiratorik — Rehidrasi NaCl 0.9% + suplementasi KCl'
      ],
      answer: 3,
      explanation: 'Muntah masif membuang HCl lambung -> Alkalosis metabolik hipokloremik + hipokalemia. Saline-responsive! Koreksi dengan NaCl 0.9% dan KCl sehingga ginjal dapat mengekskresi kelebihan HCO3.'
    },
    {
      id: 'drill-lab-dbd', type: 'LAB', title: 'Kasus Lab #1 — Hemokonsentrasi + Trombositopenia',
      svgType: 'agd_panel',
      labPanel: { Hb: '16.4 g/dL', Ht: '50% (awal 39%)', Leukosit: '2.600 /uL', Trombosit: '44.000 /uL', SGOT: '142 U/L' },
      vignette: 'Tn. F (22 th) demam hari ke-4, nyeri ulu hati, muntah 2x, gusi berdarah ringan.',
      question: 'Klasifikasi WHO & indikasi utama saat ini?',
      options: [
        'Dengue with Warning Signs — Rawat inap segera, cairan isotonik RL/NaCl 0.9% terukur, pantau Ht & diuresis ketat',
        'Demam tifoid — Ciprofloxacin rawat jalan',
        'Dengue tanpa tanda bahaya — Pulangkan dengan Ibuprofen',
        'Leukemia akut — Transfusi trombosit profilaksis segera'
      ],
      answer: 0,
      explanation: 'Kenaikan Ht >= 20% (hemokonsentrasi akibat kebocoran plasma) + nyeri perut + muntah persisten + perdarahan mukosa = Dengue with Warning Signs. Wajib rawat inap, cairan kristaloid terukur; hindari NSAID/Ibuprofen & jangan transfusi trombosit profilaksis tanpa perdarahan masif.'
    },
    {
      id: 'drill-lab-ca', type: 'LAB', title: 'Kasus Lab #2 — Analisis Cairan Pleura (Kriteria Light)',
      svgType: 'agd_panel',
      labPanel: { 'Protein Pleura': '4.6 g/dL', 'Protein Serum': '6.8 g/dL', 'LDH Pleura': '380 U/L', 'LDH Serum': '220 U/L', 'ULN LDH': '240 U/L' },
      vignette: 'Tn. N (51 th) sesak kronik 3 minggu, berat badan turun, efusi pleura kanan masif.',
      question: 'Berdasarkan Kriteria Light, cairan pleura ini adalah:',
      options: [
        'Eksudat (Rasio protein 0.68 >0.5; Rasio LDH 1.73 >0.6; LDH >2/3 ULN) — Curiga TB / keganasan / parapneumonia',
        'Transudat — Curiga gagal jantung / sirosis / sindrom nefrotik',
        'Chylothorax murni — Tidak perlu analisis lanjut',
        'Normal — Observasi'
      ],
      answer: 0,
      explanation: 'Memenuhi >=1 dari 3 Kriteria Light (Protein pleura/serum >0.5, LDH pleura/serum >0.6, atau LDH pleura >2/3 batas atas normal serum) = Eksudat. Lanjutkan sitologi, ADA/GeneXpert, kultur, dan BTA.'
    },
    {
      id: 'drill-ekg-aflutter', type: 'EKG', title: 'Kasus EKG #12 — Takikardia Reguler 150x/mnt (Sawtooth)',
      svgType: 'aflutter',
      vignette: 'Ny. H (58 th) berdebar cepat sejak 4 jam, TD 132/84, N 150x/m reguler, tidak ada nyeri dada.',
      question: 'Melihat pola gelombang gigi gergaji (sawtooth) di sadapan inferior (II, III, aVF) dengan laju ventrikel tepat 150x/m, diagnosis EKG paling tepat adalah:',
      options: [
        'Atrial Flutter dengan konduksi AV 2:1 — Rate control + penilaian antikoagulan CHA2DS2-VA',
        'Sinus Takikardia fisiologis — Observasi saja',
        'Ventrikel Fibrilasi — Defibrilasi segera',
        'AV Blok derajat 2 Mobitz I — Pacu jantung permanen'
      ],
      answer: 0,
      explanation: 'Atrial Flutter tipikal memiliki laju atrium ~300x/mnt berbentuk gigi gergaji (sawtooth/F waves) terutama di II, III, aVF; dengan blok AV 2:1 menghasilkan laju ventrikel klasik tepat ~150x/mnt reguler! Prinsip antikoagulan sama seperti AFib.'
    },
    {
      id: 'drill-agd-opioid', type: 'AGD', title: 'Kasus AGD #4 — Penurunan Kesadaran + Pupil Pinpoint + RR 7x/m',
      svgType: 'agd_panel',
      labPanel: { pH: '7.19', pCO2: '68 mmHg', HCO3: '25 mEq/L', PaO2: '58 mmHg', 'Pupil': 'Pinpoint 1 mm' },
      vignette: 'Tn. K (31 th) ditemukan tidak sadar di kamar dengan napas dangkal 7x/mnt dan pupil miosis bilateral.',
      question: 'Interpretasi AGD & antidotum spesifik prioritas?',
      options: [
        'Asidosis metabolik HAGMA — Natrium Bikarbonat IV',
        'Asidosis respiratorik akut tidak terkompensasi — Ventilasi BVM + Nalokson 0.4–2 mg IV/IM/IN',
        'Alkalosis respiratorik akut — Flumazenil IV',
        'Asidosis respiratorik kronik — Oksigen 2 Lpm saja'
      ],
      answer: 1,
      explanation: 'pH turun (7.19) dengan pCO2 naik tajam (68) sementara HCO3 masih normal (25) = Asidosis Respiratorik Akut akibat hipoventilasi (intoksikasi opioid). Prioritas: bantu ventilasi BVM + antidotum spesifik Nalokson 0.4–2 mg IV/IM.'
    },
    {
      id: 'drill-rad-ptx', type: 'RADIOLOGI', title: 'Kasus Radiologi #1 — Sesak Mendadak + Deviasi Trakea',
      svgType: 'rad_ptx',
      vignette: 'Tn. B (24 th) tinggi kurus, mendadak sesak hebat & nyeri dada kanan, TD 82/52, JVP meningkat, hemitoraks kanan hipersonor tanpa suara napas.',
      question: 'Gambaran radiologis khas (bila sempat difoto) & tindakan darurat yang TIDAK BOLEH ditunda menunggu rontgen?',
      options: [
        'Pleural line avaskular perifer + kolaps paru + pergeseran mediastinum kontralateral — Dekompresi jarum segera (ICS 5 linea aksilaris anterior/mid atau ICS 2 MCL) → WSD',
        'Air-bronchogram lobus kanan — Antibiotik oral',
        'Meniscus sign — Furosemid 40 mg IV',
        'Kardiomegali + Kerley B lines — Nitrat SL'
      ],
      answer: 0,
      explanation: 'Tension Pneumothorax adalah diagnosis KLINIS (jangan tunda dekompresi menunggu foto toraks!). ATLS 10th/11th Ed: dekompresi jarum pada ICS 4–5 linea aksilaris anterior/mid pada dewasa (ICS 2 MCL pada anak), diikuti pemasangan selang dada (WSD).'
    },
    {
      id: 'drill-rad-pneumoperi', type: 'RADIOLOGI', title: 'Kasus Radiologi #2 — Perut Papan Pasca Konsumsi Jamu Pegal Linu',
      svgType: 'rad_pneumoperi',
      vignette: 'Tn. M (57 th) nyeri epigastrium mendadak hebat 5 jam lalu, perut keras seperti papan, bising usus menghilang, takikardia.',
      question: 'Tanda radiologis bulan sabit radiolusen di bawah diafragma kanan (Foto Thorax Erect) menunjukkan:',
      options: [
        'Efusi pleura masif — Punksi pleura',
        'Pneumoperitoneum (udara bebas intraabdomen) ec perforasi organ berongga — Puasa, NGT, resusitasi IV, antibiotik spektrum luas, laparotomi cito',
        'Batu empedu — Observasi rawat jalan',
        'Pneumatosis intestinalis ringan — Beri laksatif oral'
      ],
      answer: 1,
      explanation: 'Free air (udara bebas berbentuk bulan sabit radiolusen) di bawah hemidiafragma kanan pada foto Thorax/BNO erect (atau di atas hepar pada posisi LLD) merupakan tanda patognomonik perforasi organ berongga (mis. ulkus peptikum) → kegawatan bedah!'
    },
    {
      id: 'drill-rad-ileus', type: 'RADIOLOGI', title: 'Kasus Radiologi #3 — Perut Kembung, Muntah Hijau, Tidak Bisa Flatus',
      svgType: 'rad_ileus',
      vignette: 'Ny. W (50 th) riwayat operasi sesar 2x, 2 hari tidak bisa BAB/flatus, nyeri kolik perut, bising usus meningkat bernada tinggi (metallic sound).',
      question: 'Gambaran khas BNO 3 Posisi yang tampak pada skema berikut adalah:',
      options: [
        'Step-ladder air-fluid levels + herring bone (valvulae conniventes) + minim udara rektum — Ileus Obstruktif Usus Halus (Dekompresi NGT, puasa, rehidrasi, konsul Bedah)',
        'Coffee-bean sign pelvis — Tidak perlu dekompresi',
        'Ground-glass opacity homogen — Asites transudat',
        'BNO normal — Beri obat pencahar oral'
      ],
      answer: 0,
      explanation: 'Obstruksi usus halus (sering akibat adhesi pascaoperasi) ditandai dilatasi sentral usus halus dengan plika sirkularis (herring bone / coiled-spring), multipel air-fluid level bertingkat (step-ladder) pada posisi tegak/LLD, dan udara distal minimal.'
    },
    {
      id: 'drill-rad-edh', type: 'RADIOLOGI', title: 'Kasus Radiologi #4 — KLL + Lucid Interval + CT Kepala Non-Kontras',
      svgType: 'rad_edh',
      vignette: 'Tn. A (28 th) pasca jatuh motor sempat sadar bicara 20 menit lalu mendadak GCS 8 dengan pupil kanan midriasis.',
      question: 'Lesi hiperdens bikonveks (lentiform) di regio temporal kanan yang TIDAK melewati sutura merupakan:',
      options: [
        'Subdural Hematoma (SDH) — Ruptur bridging veins',
        'Epidural Hematoma (EDH) — Ruptur Arteri Meningea Media → evakuasi kraniotomi cito Bedah Saraf',
        'Subarachnoid Hemorrhage (SAH) — Ruptur aneurisma Berry',
        'Stroke Iskemik Akut — Beri trombolisis Alteplase'
      ],
      answer: 1,
      explanation: 'EDH berbentuk bikonveks (lensa cembung) karena darah arteri bertekanan tinggi (A. Meningea Media) memisahkan dura dari tabula interna dan berhenti pada perlekatan sutura. Bandingkan dengan SDH (bulan sabit/konkaf, melewati sutura).'
    },
    {
      id: 'drill-lab-mentzer', type: 'LAB', title: 'Kasus Lab #3 — Anemia Mikrositik (Mentzer Index)',
      svgType: 'agd_panel',
      labPanel: { Hb: '9.8 g/dL', MCV: '62 fL', RBC: '5.5 juta/µL', 'Mentzer (MCV/RBC)': '11.3', RDW: '13.2% (Normal)' },
      vignette: 'Nn. S (22 th) pucat ringan sejak remaja, tidak ada perdarahan aktif, profil besi serum normal.',
      question: 'Melihat MCV sangat rendah (62 fL) namun RBC justru tinggi (5.5 juta/µL) dengan Mentzer Index 11.3 (<13), diagnosis paling mungkin adalah:',
      options: [
        'Trait Thalassemia (Beta/Alfa minor) — Konfirmasi dengan Elektroforesis Hb (HbA2 >3.5%) & hindari terapi besi berlebihan',
        'Anemia Defisiensi Besi berat — Beri transfusi PRC 3 kolf segera',
        'Anemia Megaloblastik — Beri Vitamin B12 IM',
        'Anemia Aplastik — Biopsi sumsum tulang cito'
      ],
      answer: 0,
      explanation: 'Mentzer Index = MCV / RBC. Bila <13 disertai RDW normal dan jumlah eritrosit tinggi/normal, sangat mengarah ke Trait Thalassemia (bukan ADB, yang Mentzer >13 dan RDW meningkat!).'
    },
    {
      id: 'drill-lab-aki', type: 'LAB', title: 'Kasus Lab #4 — AKI Prerenal vs Nekrosis Tubular Akut (ATN)',
      svgType: 'agd_panel',
      labPanel: { Ureum: '112 mg/dL (BUN 52)', Kreatinin: '1.9 mg/dL', 'BUN:Cr': '27.4 : 1', 'FENa': '0.4%', 'Urin': 'BJ 1.028 · Silinder hialin' },
      vignette: 'Tn. P (64 th) muntah-diare profus 3 hari, mulut kering, turgor turun, produksi urin 250 mL/24 jam.',
      question: 'Pola laboratorium ginjal ini menunjukkan:',
      options: [
        'AKI Prerenal akibat hipovolemia — Rehidrasi kristaloid terukur & hentikan nefrotoksin/diuretik',
        'Nekrosis Tubular Akut (ATN) intrinsik — FENa biasanya >2% & silinder coklat keruh (muddy brown casts)',
        'Glomerulonefritis akut — Silinder eritrosit & hematuria dismorfik',
        'Obstruksi saluran kemih total — Nefrostomi cito'
      ],
      answer: 0,
      explanation: 'Rasio BUN:Cr >20:1, FENa <1% (0.4%), dan urin pekat (BJ tinggi) menandakan tubulus ginjal masih intak berusaha menahan air & natrium = AKI Prerenal. Tatalaksana utama: koreksi volume intravaskular!'
    },
    {
      id: 'drill-lab-kolestasis', type: 'LAB', title: 'Kasus Lab #5 — Ikterus Obstruktif / Pola Kolestatik (R-Factor)',
      svgType: 'agd_panel',
      labPanel: { 'Bilirubin Total': '9.4 mg/dL', 'Bilirubin Direk': '7.6 mg/dL', AST: '68 U/L', ALT: '72 U/L', ALP: '490 U/L', GGT: '360 U/L' },
      vignette: 'Ny. T (56 th) kuning seluruh tubuh 1 minggu, urin seperti teh pekat, feses dempul pucat, gatal, nyeri kolik perut kanan atas.',
      question: 'Interpretasi pola fungsi hati (R-Factor <2) dan pemeriksaan penunjang lini-1 adalah:',
      options: [
        'Pola Kolestatik (dominan Bilirubin direk + ALP/GGT sangat tinggi) — USG Abdomen untuk cari dilatasi duktus bilier / batu koledokus (ERCP/MRCP)',
        'Hepatitis Virus Akut murni — Biasanya AST/ALT >1000 U/L (R >=5)',
        'Hemolisis akut — Biasanya dominan Bilirubin indirek',
        'Sirosis hepatis dekompensata akhir — Tidak perlu pencitraan'
      ],
      answer: 0,
      explanation: 'R-Factor = (ALT/ULN) / (ALP/ULN). Di sini R <2 disertai Bilirubin direk dominan, GGT tinggi, dan feses akolik (dempul) = Pola Kolestatik Obstruktif. USG abdomen adalah langkah pertama membedakan ekstrahepatik vs intrahepatik!'
    },
    {
      id: 'drill-lab-nefrotik', type: 'LAB', title: 'Kasus Lab #6 — Urinalisis & Profil Sindrom Nefrotik',
      svgType: 'agd_panel',
      labPanel: { 'Protein Urin': '++++ (4.8 g/24 jam)', 'Albumin Serum': '1.9 g/dL', 'Kolesterol Total': '342 mg/dL', 'Sedimen': 'Oval fat bodies (+)' },
      vignette: 'An. F (5 th) bengkak kelopak mata setiap bangun tidur meluas ke perut (asites) & tungkai, urin berbusa, TD normal.',
      question: 'Diagnosis sindrom klinis & terapi lini-1 pada anak sesuai IDAI adalah:',
      options: [
        'Sindrom Nefrotik (proteinuria masif + hipoalbuminemia + edema + hiperkolesterolemia) — Prednison dosis penuh 60 mg/m²/hari (atau 2 mg/kg/hr) 4 minggu + diet rendah garam',
        'Sindrom Nefritik Akut (GNAPS) — Hematuria makroskopik + hipertensi + silinder eritrosit',
        'Infeksi Saluran Kemih bawah — Nitrit (+) & leukosit esterase (+)',
        'Gagal Jantung Kongestif — Digitalisasi segera'
      ],
      answer: 0,
      explanation: 'Tetrad Sindrom Nefrotik: proteinuria masif (>=3.5 g/24 jam dewasa atau >40 mg/m²/jam anak), hipoalbuminemia (<2.5 g/dL), edema anasarka, & hiperlipidemia. Sebagian besar pada anak adalah Kelainan Minimal yang responsif Prednison.'
    },
    {
      id: 'drill-lab-saag-sbp', type: 'LAB', title: 'Kasus Lab #7 — Asites Sirosis + Demam (SAAG & SBP)',
      svgType: 'agd_panel',
      labPanel: { 'Albumin Serum': '2.6 g/dL', 'Albumin Asites': '0.9 g/dL', 'SAAG': '1.7 g/dL', 'PMN Asites': '480 sel/µL' },
      vignette: 'Tn. J (58 th) sirosis hepatis dengan asites masif datang demam 38.3°C, nyeri perut difus, dan mulai bingung.',
      question: 'Interpretasi SAAG (1.7) & PMN Asites (480/µL) serta antibiotik lini-1 adalah:',
      options: [
        'Hipertensi Portal (SAAG >=1.1) + Spontaneous Bacterial Peritonitis (PMN >=250) — Seftriakson 2 g IV/24 jam + Albumin IV!',
        'Asites non-portal (TB peritoneum) — OAT langsung tanpa antibiotik IV',
        'Asites steril tanpa infeksi — Cukup naikkan Furosemid & Spironolakton',
        'Perforasi usus — Laparotomi tanpa parasentesis'
      ],
      answer: 0,
      explanation: 'SAAG >=1.1 g/dL menandakan Hipertensi Portal (sirosis/gagal jantung). Jumlah PMN cairan asites >=250 sel/µL = diagnostik SBP! Wajib segera beri Sefalosporin generasi ke-3 IV (Seftriakson/Sefotaksim) + Albumin IV hari 1 & 3 untuk mencegah sindrom hepatorenal.'
    },
    {
      id: 'drill-lab-lcs-bakt', type: 'LAB', title: 'Kasus Lab #8 — Analisis Cairan Serebrospinal (LCS) Meningitis',
      svgType: 'agd_panel',
      labPanel: { 'Tampilan': 'Keruh purulen', 'Leukosit LCS': '1.850 sel/µL (PMN 92%)', 'Glukosa LCS': '18 mg/dL (GDS 110)', 'Protein LCS': '260 mg/dL' },
      vignette: 'Tn. G (29 th) demam tinggi 39.5°C, nyeri kepala hebat, kaku kuduk (+), Kernig (+).',
      question: 'Pola LCS di atas khas untuk & terapi empiris CITO adalah:',
      options: [
        'Meningitis Bakterialis Akut (pleositosis PMN tinggi, glukosa sangat rendah <40% serum, protein sangat tinggi) — Deksametason IV + Seftriakson 2 g q12h IV segera!',
        'Meningitis Viral (aseptik) — Biasanya limfosit dominan & glukosa normal',
        'Meningitis TB — Biasanya limfosit/MN dominan & xantokromia',
        'Perdarahan Subaraknoid — Dominan eritrosit tidak berkurang antar tabung'
      ],
      answer: 0,
      explanation: 'LCS keruh dengan leukosit >1000/µL dominan PMN (>80%), rasio glukosa LCS/serum <0.4, dan protein sangat tinggi adalah profil klasik Meningitis Bakterialis Akut. Jangan tunda antibiotik IV + Deksametason!'
    },
    {
      id: 'drill-agd-salisilat', type: 'AGD', title: 'Kasus AGD #5 — Gangguan Campuran (Intoksikasi Salisilat)',
      svgType: 'agd_panel',
      labPanel: { pH: '7.40', pCO2: '22 mmHg', HCO3: '13 mEq/L', 'Anion Gap': '24 mEq/L', 'Winter Exp': '25.5–29.5 mmHg' },
      vignette: 'Nn. A (23 th) tinitus, mual muntah, takipnea dalam 30x/mnt pasca menelan banyak tablet aspirin 4 jam lalu.',
      question: 'Mengapa pH tampak normal (7.40) padahal HCO3 turun (13) & PaCO2 (22) lebih rendah dari rumus Winter (25.5–29.5)?',
      options: [
        'Gangguan Asam-Basa Campuran: HAGMA (Asidosis Metabolik) + Alkalosis Respiratorik Primer (khas keracunan Salisilat / Sepsis dini)',
        'AGD sepenuhnya normal — Pulangkan pasien',
        'Asidosis Metabolik terkompensasi penuh murni (kompensasi tidak pernah menormalkan pH & melampaui batas Winter)',
        'Asidosis Respiratorik kronik'
      ],
      answer: 0,
      explanation: 'Hukum emas AGD: kompensasi fisiologis TIDAK pernah over-kompensasi. Karena PaCO2 aktual (22) lebih rendah dari batas bawah Rumus Winter (25.5) + AG 24 (HAGMA), ini adalah gangguan campuran klasik intoksikasi salisilat (stimulasi pusat napas + asidosis organik).'
    },
    {
      id: 'drill-agd-nagma-diare', type: 'AGD', title: 'Kasus AGD #6 — Diare Profus + Anion Gap Normal (NAGMA)',
      svgType: 'agd_panel',
      labPanel: { pH: '7.28', pCO2: '29 mmHg', HCO3: '14 mEq/L', Na: '136 mEq/L', Cl: '112 mEq/L', 'Anion Gap': '10 mEq/L' },
      vignette: 'Tn. Y (42 th) BAB cair >15x/hari selama 2 hari, lemas, napas cepat dalam, GDS 98 mg/dL, laktat normal.',
      question: 'Klasifikasi gangguan asam-basa & mekanismenya adalah:',
      options: [
        'Asidosis Metabolik Anion Gap Normal / Hiperkloremik (NAGMA) terkompensasi respiratorik adekuat (Winter: 27–31 mmHg) akibat kehilangan bikarbonat via saluran cerna',
        'Asidosis Metabolik HAGMA akibat Ketoasidosis Diabetikum',
        'Alkalosis Metabolik akibat muntah berkepanjangan',
        'Asidosis Respiratorik akut'
      ],
      answer: 0,
      explanation: 'AG = 136 - (112 + 14) = 10 (Normal <=12) dengan Cl tinggi (112) = NAGMA hiperkloremik. Diare profus membuang HCO3- usus; Rumus Winter (1.5×14+8 = 29 ± 2) sesuai dengan PaCO2 aktual (29) → kompensasi respiratorik adekuat.'
    },
    {
      id: 'drill-rad-efusi', type: 'RADIOLOGI', title: 'Kasus Radiologi #5 — Sesak Progresif + Perselubungan Basal (Meniscus Sign)',
      svgType: 'rad_efusi',
      vignette: 'Ny. E (48 th) sesak makin berat saat berbaring, perkusi redup di basal paru kanan, suara napas vesikuler & fremitus taktil menurun di kanan bawah.',
      question: 'Gambaran klasik Foto Toraks PA tegak pada Efusi Pleura adalah:',
      options: [
        'Perselubungan homogen basal yang menumpulkan sudut kostofrenikus dengan tepi atas cekung naik ke lateral (Ellis-Damoiseau / Meniscus sign) — Konfirmasi USG / torakosentesis diagnostik',
        'Hiperlusen avaskular perifer tanpa corakan paru — Pneumotoraks',
        'Air bronchogram dalam kavitas dinding tebal — Abses paru',
        'Kerley B lines bilateral + bat-wing hilar — Edema paru murni'
      ],
      answer: 0,
      explanation: 'Efusi pleura bebas menumpulkan sudut kostofrenikus (~200–300 mL pada foto PA tegak) dan membentuk kurva cekung ke atas di lateral (Meniscus sign). Bila curiga efusi minimal, foto Lateral Decubitus dapat mendeteksi mulai 50 mL.'
    },
    {
      id: 'drill-rad-sdh', type: 'RADIOLOGI', title: 'Kasus Radiologi #6 — Lansia Terjatuh + CT Kepala Lesi Bulan Sabit',
      svgType: 'rad_sdh',
      vignette: 'Tn. W (74 th) riwayat jatuh terpeleset 2 minggu lalu, minum aspirin rutin, kini makin mengantuk, bicara melantur, & hemiparesis ringan kiri.',
      question: 'Lesi berbentuk bulan sabit (konkaf/crescentic) yang MELEWATI garis sutura sepanjang hemisfer kanan pada CT Kepala Non-Kontras adalah:',
      options: [
        'Subdural Hematoma (SDH) — Akibat robekan bridging veins (sering pada lansia/atrofi otak/antikoagulan)',
        'Epidural Hematoma (EDH) — Berbentuk bikonveks & tidak melewati sutura',
        'Perdarahan Intraserebral (ICH) — Lesi intraparenkim basal ganglia',
        'Meningioma kalsifikasi — Lesi ekstraaksial menempel dura kronik'
      ],
      answer: 0,
      explanation: 'SDH berasal dari robekan vena jembatan (bridging veins) bertekanan rendah di ruang subdural sehingga darah menyebar mengikuti kontur permukaan otak membentuk bulan sabit (konkaf) yang melewati sutura (dibatasi falks/tentorium).'
    }
  ];

  const AGD_STEP_GUIDE = [
    { step: '1. Cek pH', rule: 'Normal 7.35–7.45. <7.35 Asidemia, >7.45 Alkalemia.' },
    { step: '2. Tentukan Primer (ROME)', rule: 'pCO2 (35–45) berlawanan arah pH = Respiratorik; HCO3 (22–26) searah pH = Metabolik.' },
    { step: '3. Hitung Kompensasi', rule: 'Asidosis Metabolik -> Rumus Winter: pCO2 = (1.5 × HCO3) + 8 ± 2. Jika pCO2 aktual > batas atas = ada asidosis respiratorik penyerta.' },
    { step: '4. Hitung Anion Gap', rule: 'AG = Na - (Cl + HCO3) [Normal 8–12]. Koreksi Albumin: AG_kor = AG + 2.5 × (4 - Alb). HAGMA (MUDPILES / GOLDMARK) vs NAGMA (diare, RTA).' },
    { step: '5. Cek Oksigenasi', rule: 'PaO2/FiO2 (P/F ratio): Normal >400; ARDS <=300 (ringan 200-300, sedang 100-200, berat <=100).' }
  ];

  /* ── MOD-04: DDx-Tree (10 Most Common IGD Chief Complaints) ──────────── */
  const DDX_TREES = [
    {
      id: 'ddx-chest-pain',
      title: 'Nyeri Dada Akut',
      icon: 'assets/icons/duo/heart-organ.svg',
      redFlags: ['Nyeri menekan menjalar ke rahang/lengan + diaforesis (SKA)', 'Nyeri merobek ke punggung + beda TD lengan >20 mmHg (Diseksi Aorta)', 'Sesak mendadak + takikardia + imobilisasi/bengkak betis (Emboli Paru)', 'Sesak + suara napas hilang + deviasi trakea (Tension Pneumothorax)', 'Hipotensi + JVP naik + suara jantung menjauh (Tamponade)'],
      branches: [
        { q: 'Nyeri retrosternal seperti tertindih, memberat aktivitas, <30 mnt atau menetap >20 mnt?', yes: 'Suspek SKA (STEMI / NSTEMI / UAP)', workup: 'EKG 12 lead <10 menit, Troponin serial, Foto Thorax, MONACO selektif' },
        { q: 'Nyeri tajam mendadak "seperti robek" menjalar interskapula + hipertensi berat?', yes: 'Suspek Diseksi Aorta Akut', workup: 'TD kedua lengan, CT Angiografi Aorta cito, kontrol HR <60 & SBP <120 (Labetalol/Esmolol)' },
        { q: 'Nyeri pleuritik + sesak akut + hipoksemia + faktor risiko DVT (Wells >=4)?', yes: 'Suspek Emboli Paru (PE)', workup: 'Skor Wells, D-dimer (bila probabilitas rendah) atau CTPA, EKG (S1Q3T3/sinus takikardia)' },
        { q: 'Nyeri membaik saat membungkuk ke depan, memberat berbaring, demam?', yes: 'Perikarditis Akut', workup: 'EKG (ST elevasi difus konkaf + PR depresi), CRP/LED, Ekokardiografi' },
        { q: 'Nyeri terasa panas (heartburn) setelah makan / nyeri tekan dinding dada terlokalisasi?', yes: 'GERD / Kostokondritis (Eksklusi penyebab fatal dulu!)', workup: 'Pastikan EKG & Troponin normal pada usia >40 th atau faktor risiko kardiovaskular' }
      ]
    },
    {
      id: 'ddx-dyspnea',
      title: 'Sesak Napas Akut',
      icon: 'assets/icons/duo/lungs-organ.svg',
      redFlags: ['SpO2 <90%, sianosis, bicara terbata-bata, silent chest', 'Stridor inspirasi (obstruksi jalan napas atas)', 'Hipotensi + ronki basah bilateral + sputum pink frothy (Edema Paru Akut)', 'Suara napas unilateral hilang + hipersonor (Tension Pneumothorax)'],
      branches: [
        { q: 'Wheezing ekspirasi + riwayat atopi/asma atau perokok berat?', yes: 'Eksaserbasi Asma / PPOK', workup: 'SpO2, PEFR, AGD (bila berat), Nebul SABA+SAMA, steroid sistemik' },
        { q: 'Ortopnea + PND + ronki basah halus basal bilateral + JVP meningkat?', yes: 'Edema Paru Akut / Gagal Jantung Akut (ADHF)', workup: 'Foto Thorax (bat-wing), EKG, BNP/NT-proBNP, Furosemid IV, Nitrat bila SBP >110' },
        { q: 'Demam + batuk produktif + ronki terlokalisasi + konsolidasi?', yes: 'Pneumonia Komunitas (CAP)', workup: 'Skor CURB-65, Foto Thorax, DPL, CRP, antibiotik empiris segera' },
        { q: 'Napas cepat & dalam (Kussmaul) tanpa ronki/wheezing + paru bersih?', yes: 'Asidosis Metabolik (KAD / Uremia / Syok Sepsis)', workup: 'GDS stik, AGD, Keton, Laktat, Ureum/Kreatinin' },
        { q: 'Sesak mendadak + nyeri pleuritik + takikardia dengan paru bersih?', yes: 'Emboli Paru atau Pneumotoraks', workup: 'Skor Wells, POCUS paru (lung sliding), Foto Thorax / CTPA' }
      ]
    },
    {
      id: 'ddx-abdomen',
      title: 'Nyeri Abdomen Akut',
      icon: 'assets/icons/duo/stomach-gi.svg',
      redFlags: ['Defans muskular / papan (peritonitis difus)', 'Hipotensi / syok (KET pecah, Ruptur AAA, Perforasi organ berongga)', 'Wanita usia subur telat haid + nyeri bawah (KET sampai terbukti bukan)', 'Nyeri hebat tidak sebanding pemeriksaan fisik (Iskemia Mesenterika)'],
      branches: [
        { q: 'Nyeri bermigrasi dari epigastrium ke RLQ + demam + mual?', yes: 'Apendisitis Akut', workup: 'Skor Alvarado, DPL, USG abdomen / CT, konsul Bedah' },
        { q: 'Nyeri RUQ pasca makan berlemak + Murphy sign (+) + demam?', yes: 'Kolesistitis Akut / Kolangitis (Trias Charcot)', workup: 'USG Hepatobilier, Bilirubin, ALP, GGT, SGOT/SGPT, DPL' },
        { q: 'Nyeri epigastrium hebat menembus ke punggung + mual muntah berat?', yes: 'Pankreatitis Akut / Perforasi Ulkus', workup: 'Lipase/Amilase (>=3x ULN), Foto Abdomen 3 posisi / Thorax tegak (udara bebas)' },
        { q: 'Perut kembung, muntah fekal/hijau, tidak bisa flatus/BAB, bising usus metallic?', yes: 'Ileus Obstruktif', workup: 'BNO 3 posisi (air-fluid level step-ladder), elektrolit, dekompresi NGT + rehidrasi' },
        { q: 'Wanita usia reproduktif + nyeri perut bawah + perdarahan pervaginam / sinkop?', yes: 'Kehamilan Ektopik Terganggu (KET) / Torsi Kista', workup: 'Tes kehamilan urin (plano test) WAJIB segera, USG FAST/pelvis, Hb, konsul Obgyn' }
      ]
    },
    {
      id: 'ddx-ams',
      title: 'Penurunan Kesadaran (GCS <15)',
      icon: 'assets/icons/duo/study-lab-brain.svg',
      redFlags: ['GCS <=8 (indikasi proteksi airway/intubasi)', 'Pupil anisokor atau refleks cahaya hilang (herniasi)', 'GDS <70 mg/dL (hipoglikemia — koreksi segera!)', 'Demam + kaku kuduk + petekie (meningitis bakterial)'],
      branches: [
        { q: 'GDS stik <70 mg/dL (selalu cek pertama dalam 2 menit!)?', yes: 'Koma Hipoglikemia', workup: 'Bolus D40% 50 mL IV (2 flakon), evaluasi GDS 15 menit kemudian' },
        { q: 'Defisit neurologis fokal mendadak + hipertensi berat / afasia?', yes: 'Stroke Hemoragik (ICH/SAH) vs Stroke Iskemik Luas', workup: 'CT Scan kepala non-kontras cito, monitor airway & TD' },
        { q: 'Demam + kaku kuduk / kejang / ruam purpura?', yes: 'Meningitis / Ensefalitis / Malaria Serebral', workup: 'Kultur darah, antibiotik empiris + Deksametason jangan tunda, CT sebelum LP bila ada tanda TIK' },
        { q: 'Riwayat DM, gagal ginjal, sirosis, atau konsumsi alkohol/obat?', yes: 'Ensefalopati Metabolik / Toksik (KAD, Uremia, Hepatik, Intoksikasi)', workup: 'AGD, Elektrolit (Na/K/Ca), Ureum/Cr, Amonia/LFT, skrining toksikologi, Nalokson bila miosis + depresi napas' }
      ]
    },
    {
      id: 'ddx-fever',
      title: 'Demam Akut (<7 Hari)',
      icon: 'assets/icons/duo/thermometer.svg',
      redFlags: ['Hipotensi / syok / akral dingin / CRT >2 dtk (Syok Sepsis / DSS)', 'Penurunan kesadaran / kaku kuduk / kejang', 'Perdarahan mukosa / petekie luas / Ht naik >=20%', 'Ikterus + oliguria + nyeri betis (Sindrom Weil / Leptospirosis)'],
      branches: [
        { q: 'Demam mendadak tinggi 2-7 hari + nyeri retroorbital/mialgia + trombosit turun?', yes: 'Infeksi Dengue (DF / DHF / DSS)', workup: 'NS1 (hari 1-3), IgM/IgG Dengue (>=hari 5), DPL serial (Hb, Ht, Trombosit)' },
        { q: 'Demam naik bertahap sore-malam >5 hari + lidah kotor + gangguan GI?', yes: 'Demam Tifoid', workup: 'DPL, Tubex-TF / kultur darah (gold standard minggu 1)' },
        { q: 'Demam menggigil periodik + riwayat daerah endemis (Papua/NTT/Maluku)?', yes: 'Malaria (Waspada Malaria Berat)', workup: 'Apusan darah tebal-tipis (gold standard) & RDT Malaria' },
        { q: 'Riwayat banjir/kontak tikus + suffusion konjungtiva + nyeri gastroknemius?', yes: 'Leptospirosis', workup: 'DPL, Ureum/Cr, Bilirubin, SGOT/SGPT, MAT/IgM Leptospira' },
        { q: 'Fokus lokal jelas (batuk purulen, disuria, selulitis, nyeri perut)?', yes: 'Infeksi Bakterial Terlokalisasi (CAP, ISK, Infeksi Intraabdomen)', workup: 'Hitung skor NEWS2/SOFA (SSC 2021 tidak merekomendasikan qSOFA sebagai skrining tunggal), DPL, kultur sebelum antibiotik bila sepsis' }
      ]
    },
    {
      id: 'ddx-seizure',
      title: 'Kejang Akut',
      icon: 'assets/icons/duo/xp-bolt.svg',
      redFlags: ['Kejang aktif >5 menit atau kejang berulang tanpa sadar penuh (Status Epileptikus)', 'Ibu hamil >20 minggu / pascapersalinan + HT (Eklamsia -> MgSO4!)', 'Demam + kaku kuduk (Meningoensefalitis)', 'Hipoglikemia atau hiponatremia berat (<120 mEq/L)'],
      branches: [
        { q: 'Pasien hamil >=20 minggu atau nifas dengan TD >=140/90?', yes: 'Eklamsia', workup: 'MgSO4 4 g IV loading segera (bukan diazepam lini 1!), cek proteinuria & HELLP' },
        { q: 'Anak usia 6 bulan–5 tahun dengan demam tinggi >38°C tanpa infeksi SSP?', yes: 'Kejang Demam (Sederhana vs Kompleks)', workup: 'Cari fokus demam, GDS, Diazepam rektal/IV jika masih kejang' },
        { q: 'GDS <70, Na+ <120, Ca++ rendah, atau putus alkohol/obat epilepsi?', yes: 'Kejang Simptomatik Akut (Metabolik / Withdrawal)', workup: 'GDS stik, Elektrolit lengkap (Na, K, Ca, Mg), kadar OAE bila tersedia' },
        { q: 'Onset baru pada dewasa / defisit fokal / riwayat trauma atau keganasan?', yes: 'Lesi Struktural Intrakranial (Stroke, Tumor, Perdarahan, Abses)', workup: 'CT Scan Kepala non-kontras cito setelah stabilisasi ABC & hentikan kejang' }
      ]
    },
    {
      id: 'ddx-headache',
      title: 'Sakit Kepala Akut',
      icon: 'assets/icons/duo/head-ache.svg',
      redFlags: ['Thunderclap headache (nyeri terberat seumur hidup puncak <1 menit -> SAH!)', 'Demam + kaku kuduk + fotofobia (Meningitis)', 'Defisit neurologis fokal / papiledema / kejang (SOL / Stroke)', 'Usia >50 th + nyeri pelipis + klaudikasio rahang (Arteritis Temporal)', 'Mata merah nyeri hebat + halo + pupil mid-dilatasi (Glaukoma Akut)'],
      branches: [
        { q: 'Onset mendadak sangat hebat (thunderclap) disertai muntah/kaku kuduk?', yes: 'Perdarahan Subaraknoid (SAH)', workup: 'CT Scan kepala non-kontras cito; jika CT negatif <6-12 jam & kecurigaan tinggi -> LP (xantokromia)' },
        { q: 'Demam + nyeri kepala + kaku kuduk / penurunan kesadaran?', yes: 'Meningitis / Ensefalitis', workup: 'Kultur darah, antibiotik empiris segera, CT kepala -> LP' },
        { q: 'Nyeri unilateral berdenyut 4-72 jam + mual/fotofobia/aura, pemeriksaan neuro normal?', yes: 'Migrain', workup: 'Klinis (tidak perlu neuroimaging rutin bila tidak ada red flag), NSAID/Triptan' },
        { q: 'Nyeri seperti diikat bilateral ringan-sedang, tanpa mual berat?', yes: 'Tension-Type Headache (TTH)', workup: 'Klinis, analgetik sederhana, evaluasi stres & ergonomi' }
      ]
    },
    {
      id: 'ddx-gib',
      title: 'Perdarahan Saluran Cerna (PSCA / PSCB)',
      icon: 'assets/icons/duo/blood-drop.svg',
      redFlags: ['Takikardia >100, TD <90, sinkop, Hb turun cepat (Syok Hemoragik)', 'Stigmata sirosis / ikterus / asites (Varises Esofagus -> risiko fatal tinggi)', 'Riwayat AAA graft (Fistula Aortoenterik)', 'Usia lanjut + koagulopati / antikoagulan'],
      branches: [
        { q: 'Hematemesis (muntah darah/kopi) atau melena (BAB hitam aspal) + stigmata sirosis?', yes: 'PSCA Variseal (Pecah Varises Esofagus)', workup: '2 jalur IV, PRC restriktif (target Hb 7-8), Octreotide IV, PPI IV, Ceftriaxone IV, endoskopi <12 jam' },
        { q: 'Hematemesis/melena + riwayat konsumsi NSAID/jamu/Aspilet lama?', yes: 'PSCA Non-Variseal (Ulkus Peptikum / Gastritis Erosif)', workup: 'Skor Glasgow-Blatchford, PPI IV dosis tinggi, resusitasi, endoskopi <24 jam' },
        { q: 'Hematokezia (darah merah segar) stabil tanpa nyeri perut?', yes: 'PSCB (Hemoroid interna, Divertikulosis, Angiodisplasia, Keganasan)', workup: 'Colok dubur (RT), DPL/INR; bila tidak stabil pertimbangkan PSCA masif atau CTA cito' }
      ]
    },
    {
      id: 'ddx-weakness',
      title: 'Kelemahan Ekstremitas Akut',
      icon: 'assets/icons/duo/bone-joint.svg',
      redFlags: ['Hemiparesis mendadak + pelo/wajah mencong (Stroke akut -> cek golden window!)', 'Paraparesis + retensi urin + batas sensorik (Kompresi Medula Spinalis / Cauda Equina)', 'Kelemahan naik progresif simetris + arefleksia + mulai sesak (GBS -> pantau kapasitas vital!)'],
      branches: [
        { q: 'Kelemahan satu sisi tubuh (hemiparesis) onset mendadak?', yes: 'Stroke Iskemik vs Hemoragik', workup: 'Cek waktu terakhir normal, GDS, NIHSS, CT Scan kepala non-kontras cito' },
        { q: 'Kelemahan simetris menjalar dari kaki ke atas pasca ISPA/diare + refleks hilang?', yes: 'Sindrom Guillain-Barre (GBS)', workup: 'Pantau fungsi napas (single breath count/FVC), LP (disosiasi sitoalbumin), IVIG/Plasmaferesis' },
        { q: 'Kelemahan kedua tungkai + nyeri punggung + inkontinensia/retensi urin/saddle anesthesia?', yes: 'Sindrom Cauda Equina / Kompresi Medula Spinalis', workup: 'MRI Vertebra cito, Deksametason IV bila tumor, konsul Bedah Saraf/Ortopedi segera' },
        { q: 'Kelemahan otot proksimal flaksid 4 ekstremitas tanpa gangguan sensorik + riwayat muntah/diare/hipertiroid?', yes: 'Paralisis Periodik Hipokalemia', workup: 'Elektrolit (K+ sering <2.5), EKG (gelombang U), TSH/FT4, koreksi KCl hati-hati' }
      ]
    },
    {
      id: 'ddx-shock',
      title: 'Syok / Hipotensi (SBP <90 / MAP <65)',
      icon: 'assets/icons/duo/alert-siren.svg',
      redFlags: ['MAP <65 mmHg, laktat >2 mmol/L, oliguria <0.5 mL/kg/jam, perubahan mental', 'Akral dingin + JVP tinggi + ronki (Syok Kardiogenik — jangan guyur cairan!)', 'Demam tinggi + infeksi (Syok Sepsis — antibiotik <1 jam)', 'Urtikaria + stridor/wheezing (Anafilaksis — Epinefrin IM segera)'],
      branches: [
        { q: 'Riwayat perdarahan, muntah/diare berat, luka bakar, JVP datar, akral dingin?', yes: 'Syok Hipovolemik', workup: '2 jalur IV besar, bolus kristaloid hangat, kontrol sumber perdarahan, crossmatch PRC' },
        { q: 'Demam/hipotermia + fokus infeksi + akral hangat awal / dingin lanjut?', yes: 'Syok Sepsis (Distributif)', workup: 'Hour-1 Bundle: Laktat, kultur darah, antibiotik spektrum luas, kristaloid 30 mL/kg, Norepinefrin target MAP >=65' },
        { q: 'Nyeri dada / aritmia + JVP meningkat + ronki basah paru + akral dingin?', yes: 'Syok Kardiogenik', workup: 'EKG, Troponin, Ekokardiografi bed-side, inotropik/vasopresor (Norepinefrin/Dobutamin), revaskularisasi' },
        { q: 'JVP sangat tinggi + paru bersih + suara napas hilang / suara jantung menjauh / faktor DVT?', yes: 'Syok Obstruktif (Tension Pneumothorax / Tamponade / PE Masif)', workup: 'Needle decompression / perikardiosentesis / trombolisis PE sesuai etiologi (POCUS RUSH protocol)' }
      ]
    },
    {
      id: 'ddx-ikterus',
      title: 'Ikterus / Kuning Akut',
      icon: 'assets/icons/duo/stomach-gi.svg',
      redFlags: ['Trias Charcot / Pentad Reynolds (demam + nyeri RUQ + ikterus + hipotensi + bingung = Kolangitis Akut -> ERCP cito!)', 'Ensefalopati hepatik + INR >=1.5 (Gagal Hati Akut -> ICU)', 'Ikterus neonatus muncul <24 jam atau telapak kaki (Kramer V -> risiko kernikterus!)'],
      branches: [
        { q: 'Dominan Bilirubin Indirek + anemia + retikulosit tinggi + LDH naik?', yes: 'Ikterus Pre-Hepatik (Anemia Hemolitik / Malaria / Def. G6PD)', workup: 'Apusan darah tepi, retikulosit, tes Coombs direk, apusan malaria tebal/tipis' },
        { q: 'Dominan AST/ALT sangat tinggi (>5-10x) + prodromal mual/demam/lemas?', yes: 'Ikterus Hepatik (Hepatitis Virus Akut A/B/E, DILI / Parasetamol, Leptospirosis)', workup: 'IgM anti-HAV, HBsAg, IgM anti-HBc, INR, riwayat obat/jamu/banjir' },
        { q: 'Dominan Bilirubin Direk + ALP/GGT tinggi + urin teh pekat + feses dempul?', yes: 'Ikterus Post-Hepatik / Obstruktif (Koledokolitiasis, Kolangitis, Ca Kaput Pankreas)', workup: 'USG Abdomen segera (cari dilatasi CBD), antibiotik IV bila kolangitis, MRCP/ERCP' }
      ]
    },
    {
      id: 'ddx-edema',
      title: 'Edema / Bengkak (Tungkai & Anasarka)',
      icon: 'assets/icons/duo/iv-drop.svg',
      redFlags: ['Edema unilateral mendadak + nyeri betis + faktor imobilisasi (DVT -> risiko Emboli Paru!)', 'Edema + sesak ortopnea + JVP tinggi + ronki basah (Gagal Jantung Dekompensata / Edema Paru)', 'Ibu hamil >=20 mgg + edema + TD >=140/90 + proteinuria/nyeri kepala (Preeklampsia Berat!)'],
      branches: [
        { q: 'Edema bilateral + JVP meningkat + sesak saat berbaring/PND + ronki basal?', yes: 'Gagal Jantung Kongestif (ADHF)', workup: 'Foto Toraks, EKG, NT-proBNP, Ekokardiografi, Furosemid IV & restriksi cairan' },
        { q: 'Edema periorbital pagi hari + urin berbusa + albumin rendah + proteinuria masif?', yes: 'Sindrom Nefrotik / Penyakit Ginjal Kronik (PGK)', workup: 'Urinalisis + protein urin 24 jam/ACR, ureum/kreatinin/eGFR, albumin, profil lipid' },
        { q: 'Asites dominan + ikterus/spider nevi/eritema palmaris + albumin rendah?', yes: 'Sirosis Hepatis (Hipertensi Portal)', workup: 'USG Abdomen, fungsi hati/INR, parasentesis diagnostik (SAAG & PMN bila curiga SBP)' },
        { q: 'Edema unilateral akut kemerahan + nyeri tekan betis / skor Wells DVT tinggi?', yes: 'Deep Vein Thrombosis (DVT) vs Selulitis', workup: 'USG Doppler kompresi vena ekstremitas bawah + D-Dimer, antikoagulan segera bila DVT (+)' }
      ]
    },
    {
      id: 'ddx-red-eye',
      title: 'Mata Merah & Penurunan Visus Akut',
      icon: 'assets/icons/duo/search-lens.svg',
      redFlags: ['Mata merah + VISUS TURUN + nyeri hebat + mual muntah + pupil mid-dilatasi keras (Glaukoma Akut -> Rujuk CITO!)', 'Infiltrat/ulkus kornea + riwayat lensa kontak/trauma daun (Ulkus Kornea -> risiko perforasi!)', 'Trauma tembus/kimia mata (Irigasi NaCl >=2 L segera pada trauma kimia!)'],
      branches: [
        { q: 'Mata merah + visus NORMAL + sekret mukopurulen/berair + injeksi konjungtiva?', yes: 'Konjungtivitis (Bakterial / Viral / Alergi) atau Episkleritis', workup: 'Tetes antibiotik (Kloramfenikol/Levofloksasin) bila bakterial, lubrikan, edukasi higienitas; hindari steroid!' },
        { q: 'Mata merah + visus TURUN + nyeri hebat/halo + kornea keruh + COA dangkal + TIO tinggi?', yes: 'Glaukoma Akut Sudut Tertutup (Kegawatan Oftalmologi!)', workup: 'Asetazolamid 500 mg PO + Timolol 0.5% + Manitol IV bila perlu → rujuk CITO Sp.M' },
        { q: 'Mata merah + visus TURUN + fotofobia + injeksi siliar + pupil miosis/sinechia/sel COA?', yes: 'Uveitis Anterior Akut atau Keratitis / Ulkus Kornea', workup: 'Tes fluoresein (singkirkan defek epitel kornea sebelum steroid!), rujuk Sp.M segera' }
      ]
    },
    {
      id: 'ddx-vaginal-bleed',
      title: 'Perdarahan Pervaginam / Hamil',
      icon: 'assets/icons/duo/blood-drop.svg',
      redFlags: ['Hamil muda + nyeri perut hebat + syok + nyeri goyang portio (Kehamilan Ektopik Terganggu / KET -> Laparotomi CITO!)', 'Hamil >=20 mgg + perdarahan merah segar TANPA nyeri (Plasenta Previa -> JANGAN lakukan VT!)', 'Pasca melahirkan + perdarahan >500 mL + uterus lembek (HPP Atonia -> Masase + Oksitosin + Traneksamat!)'],
      branches: [
        { q: 'Usia kehamilan <20 minggu + nyeri perut bawah/kram + tes kehamilan (+)?', yes: 'Abortus (Iminens/Insipiens/Inkomplit) vs KET vs Mola Hidatidosa', workup: 'Stabilisasi hemodinamik, USG pelvis/transvaginal, cek Hb/golongan darah; rujuk CITO bila KET' },
        { q: 'Usia kehamilan >=20 minggu + perdarahan merah segar TANPA nyeri?', yes: 'Plasenta Previa (KONTRAINDIKASI VT!)', workup: 'Pasang 2 jalur IV, cek DJJ/CTG, USG lokasi plasenta, siapkan darah & rujuk Sp.OG' },
        { q: 'Usia kehamilan >=20 minggu + darah gelap + nyeri perut hebat + uterus tegang seperti papan?', yes: 'Solusio Plasenta (Abruptio Placentae)', workup: 'Resusitasi cairan & darah, cek koagulasi (DIC) & DJJ, terminasi segera bersama Sp.OG' },
        { q: 'Pasca persalinan <24 jam perdarahan masif?', yes: 'Perdarahan Postpartum Primer (4T: Tone, Trauma, Tissue, Thrombin)', workup: 'Masase fundus, Oksitosin IV/IM + Asam Traneksamat 1 g IV, cek laserasi & kelengkapan plasenta, tampon kondom kateter' }
      ]
    },
    {
      id: 'ddx-rash',
      title: 'Ruam Kulit & Pruritus Akut',
      icon: 'assets/icons/duo/palette.svg',
      redFlags: ['Ruam + lesi mukosa mulut/mata/genital + bula/epidermolisis + riwayat obat baru (SJS / TEN -> STOP obat & rawat ICU/luka bakar!)', 'Urtikaria + angioedema bibir/lidah + sesak/hipotensi (Anafilaksis -> Epinefrin IM!)', 'Demam tinggi + purpura/petekie cepat meluas + kaku kuduk (Meningokokemia / DBD berat)'],
      branches: [
        { q: 'Ruam makulopapular/bula + nyeri kulit + erosi >=2 mukosa pasca obat (Allopurinol/Karbamazepin/Kotrimoksazol)?', yes: 'Sindrom Stevens-Johnson (SJS) / TEN / DRESS', workup: 'STOP segera semua obat tersangka, rawat inap, resusitasi cairan, perawatan luka steril & konsul Sp.KK/Mata' },
        { q: 'Vesikel berkelompok di atas dasar eritematosa unilateral mengikuti dermatom + nyeri terbakar?', yes: 'Herpes Zoster (waspada Zoster Oftalmikus bila mengenai ujung hidung / Hutchinson sign!)', workup: 'Asiklovir 5x800 mg (atau Valasiklovir 3x1000 mg) 7 hari dalam <72 jam + analgetik' },
        { q: 'Papul/plak eritematosa gatal hebat malam hari di sela jari/pergelangan + anggota keluarga/asrama ikut gatal?', yes: 'Skabies (Infestasi Sarcoptes scabiei)', workup: 'Permetrin 5% seluruh tubuh malam hari + obati seluruh kontak erat & cuci seprai air panas' },
        { q: 'Plak eritematosa tepi aktif berskuama dengan central healing (gatal saat berkeringat)?', yes: 'Dermatofitosis (Tinea Korporis / Kruris)', workup: 'Kerokan kulit KOH 10% (hifa bersepta + artrospora), antijamur topikal (Mikonazol/Terbinafin) 2–4 minggu' }
      ]
    }
  ];

  /* ── MOD-05: KIE-Visual (8 Local 2D Flat-Vector SVG Patient Sheets) ──── */
  const KIE_VISUALS = [
    {
      id: 'kie-ht',
      title: 'Hipertensi (Tekanan Darah Tinggi)',
      dept: 'IPD',
      accent: '#ef4444',
      summary: 'Target TD umumnya <130/80 mmHg. Obat diminum RUTIN setiap hari meski tidak pusing.',
      points: [
        'Kurangi garam (<1 sendok teh/hari), hindari makanan kaleng, mie instan, dan gorengan berlebih.',
        'Olahraga aerobik ringan (jalan cepat) 30 menit, 5x seminggu.',
        'Jangan hentikan obat tensi mendadak tanpa saran dokter — risiko stroke & serangan jantung.',
        'Tanda bahaya ke IGD: nyeri dada, sesak napas, bicara pelo/lemah separuh badan, sakit kepala sangat hebat.'
      ],
      waText: 'Halo Bapak/Ibu, berikut ringkasan edukasi Hipertensi:\n1. Minum obat tensi RUTIN setiap hari walaupun tidak ada keluhan.\n2. Batasi garam (<1 sdt/hari) & hindari rokok.\n3. Jalan kaki/olahraga 30 menit, 5x seminggu.\n4. Segera ke IGD bila nyeri dada, sesak, bicara pelo, atau lemah separuh badan.\n*Catatan: Informasi edukasi ini bersifat umum; selalu ikuti resep DPJP Anda.*'
    },
    {
      id: 'kie-dm',
      title: 'Diabetes Melitus & Perawatan Kaki',
      dept: 'IPD',
      accent: '#f59e0b',
      summary: 'Kendalikan gula darah dengan 3J (Jadwal, Jumlah, Jenis) + obat rutin + periksa kaki tiap hari.',
      points: [
        'Atur piring makan: 1/2 sayur, 1/4 lauk protein, 1/4 karbohidrat kompleks; hindari minuman manis.',
        'Kenali tanda Gula Darah Turun (Hipoglikemia): gemetar, keringat dingin, lemas -> segera minum air gula manis 1 gelas.',
        'Periksa telapak kaki tiap malam dengan cermin, pakai alas kaki tertutup, jangan jalan tanpa sandal.',
        'Kontrol rutin HbA1c tiap 3-6 bulan serta cek ginjal & mata berkala.'
      ],
      waText: 'Ringkasan Edukasi Diabetes Melitus:\n1. Pola makan 3J & kurangi minuman/makanan manis.\n2. Minum obat/suntik insulin tepat jadwal.\n3. Jika gemetar + keringat dingin (hipoglikemia), segera minum teh manis/air gula.\n4. Selalu pakai alas kaki & cek telapak kaki setiap hari agar tidak terjadi luka.\n*Selalu ikuti jadwal kontrol dokter Anda.*'
    },
    {
      id: 'kie-tb',
      title: 'TB Paru — Minum Obat 6 Bulan Tuntas',
      dept: 'IPD',
      accent: '#10b981',
      summary: 'TB BISA SEMBUH TOTAL bila obat diminum teratur setiap hari tanpa putus selama 6 bulan.',
      points: [
        'Minum OAT di waktu yang sama setiap pagi saat perut kosong (1 jam sebelum makan).',
        'Urin berwarna kemerahan adalah efek normal Rifampisin — JANGAN hentikan obat.',
        'Gunakan masker & etika batuk, buka jendela agar cahaya matahari masuk ke kamar.',
        'Segera kembali ke dokter bila mata/kulit kuning, mual muntah berat, gatal hebat, atau pandangan buram.'
      ],
      waText: 'Ringkasan Edukasi Pengobatan TB Paru:\n1. Minum obat TB setiap hari tanpa putus selama 6 bulan agar sembuh tuntas & tidak kebal obat.\n2. Air seni kemerahan itu normal akibat Rifampisin.\n3. Pakai masker & jaga ventilasi rumah.\n4. Segera ke dokter bila mata kuning, muntah berat, ruam gatal hebat, atau penglihatan terganggu.'
    },
    {
      id: 'kie-dbd',
      title: 'Demam Berdarah (DBD) & Fase Kritis',
      dept: 'Anak',
      accent: '#ec4899',
      summary: 'Waspada HARI KE-3 SAMPAI KE-5 saat demam mulai turun — justru ini fase paling kritis!',
      points: [
        'Perbanyak minum cairan (air putih, oralit, jus, kuah sup) & pantau warna/frekuensi buang air kecil tiap 4-6 jam.',
        'Penurun demam hanya PARASETAMOL. HINDARI Ibuprofen, Aspirin, atau Asam Mefenamat.',
        'TANDA BAHAYA SEGERA KE IGD: nyeri perut hebat, muntah terus-menerus, anak sangat lemas/gelisah, kaki/tangan dingin, mimisan/gusi berdarah, tidak BAK >6 jam.',
        'Lakukan 3M Plus di rumah untuk cegah penularan keluarga.'
      ],
      waText: 'Ringkasan Edukasi DBD (Penting!):\n1. Saat demam turun di hari ke-3 s/d 5 justru FASE KRITIS — tetap pantau ketat!\n2. Perbanyak minum & gunakan hanya Parasetamol (JANGAN Ibuprofen/Aspirin).\n3. SEGERA KE IGD bila: nyeri perut hebat, muntah terus, sangat lemas/mengantuk, tangan/kaki dingin, gusi berdarah/mimisan, atau tidak pipis >6 jam.'
    },
    {
      id: 'kie-diare',
      title: 'Diare Anak — LINTAS DIARE & Oralit',
      dept: 'Anak',
      accent: '#0ea5e9',
      summary: 'Prioritas utama diare adalah MENCEGAH DEHIDRASI dengan Oralit + Zinc 10 hari penuh.',
      points: [
        'Berikan Oralit setiap habis BAB cair (sedikit-sedikit tapi sering dengan sendok).',
        'Berikan tablet Zinc 1x/hari selama 10 HARI PENUH walaupun diare sudah berhenti.',
        'Teruskan ASI dan makanan lunak bergizi — jangan puasakan anak.',
        'SEGERA KE IGD bila: anak sangat haus atau malas minum, mata cekung, menangis tanpa air mata, lemas, BAB berdarah, atau tidak pipis >6 jam.'
      ],
      waText: 'Ringkasan Edukasi Diare Anak:\n1. Beri Oralit tiap kali BAB cair.\n2. Beri Zinc 1x/hari selama 10 hari penuh meski diare sudah mampet.\n3. Teruskan ASI/makan seperti biasa.\n4. SEGERA ke IGD bila anak lemas, tidak mau minum, mata cekung, BAB darah, atau tidak pipis >6 jam.'
    },
    {
      id: 'kie-asma',
      title: 'Asma — Cara Pakai Inhaler & Kontrol',
      dept: 'IPD',
      accent: '#6366f1',
      summary: 'Bedakan obat PELEGA (saat sesak) dan PENGONTROL (dipakai rutin harian agar tidak kambuh).',
      points: [
        'Langkah MDI: kocok inhaler -> buang napas penuh -> rapatkan bibir -> tekan sambil tarik napas dalam perlahan -> tahan napas 10 detik.',
        'Selalu KUMUR dan buang air setelah memakai inhaler steroid (pengontrol) untuk cegah sariawan mulut.',
        'Hindari pemicu: asap rokok, debu kasur/karpet, bulu hewan, udara terlalu dingin.',
        'SEGERA KE IGD bila inhaler pelega tidak mempan setelah 2-3 kali semprot atau sulit bicara satu kalimat.'
      ],
      waText: 'Ringkasan Edukasi Asma & Inhaler:\n1. Kocok inhaler, buang napas, hirup dalam saat semprot, tahan napas 10 detik.\n2. Kumur mulut setelah pakai inhaler pengontrol.\n3. Hindari asap rokok & debu.\n4. Segera ke IGD jika sesak tidak membaik dengan inhaler pelega atau bicara terputus-putus.'
    },
    {
      id: 'kie-luka',
      title: 'Perawatan Luka Jahitan di Rumah',
      dept: 'Bedah',
      accent: '#14b8a6',
      summary: 'Jaga luka tetap BERSIH & KERING, makan tinggi protein (telur/ikan/ayam) agar cepat menyatu.',
      points: [
        'Jangan basahi perban luka selama 48 jam pertama; ganti kasa sesuai jadwal kontrol dokter.',
        'Mitos keliru: makan telur & ikan TIDAK membuat luka bernanah — justru protein mempercepat penyembuhan!',
        'Minum obat nyeri dan antibiotik (jika diresepkan) sesuai aturan hingga habis.',
        'SEGERA KONTROL bila luka makin merah, bengkak, nyeri hebat, keluar nanah/darah banyak, atau muncul demam.'
      ],
      waText: 'Ringkasan Perawatan Luka Jahit:\n1. Jaga perban tetap bersih & kering.\n2. Perbanyak makan protein (telur, ikan, tahu, tempe, daging) agar luka cepat sembuh.\n3. Kontrol lepas jahitan sesuai jadwal dokter.\n4. Segera kembali bila luka bengkak, sangat nyeri, keluar nanah, atau demam.'
    },
    {
      id: 'kie-hamil',
      title: 'Tanda Bahaya Kehamilan (ANC)',
      dept: 'Obgyn',
      accent: '#a855f7',
      summary: 'Kontrol kehamilan rutin minimal 6x + minum Tablet Tambah Darah setiap hari.',
      points: [
        'Hitung gerak janin (TM 3): normal minimal 10 gerakan dalam 12 jam.',
        'Minum Tablet Tambah Darah (Fe) dengan air putih/jeruk — hindari diminum bersama teh atau kopi.',
        'TANDA BAHAYA SEGERA KE IGD/VK: perdarahan jalan lahir, air ketuban merembes/pecah, sakit kepala hebat + pandangan kabur + nyeri ulu hati, bengkak mendadak wajah/tangan, gerak janin berkurang drastis, atau demam tinggi.'
      ],
      waText: 'Ringkasan Tanda Bahaya Kehamilan:\nSegera ke IGD/VK bila mengalami:\n- Perdarahan dari jalan lahir\n- Keluar air ketuban\n- Sakit kepala hebat, pandangan kabur, atau nyeri ulu hati\n- Gerakan janin berkurang/tidak terasa\n- Demam tinggi atau kejang.\nTetap kontrol rutin & minum Tablet Tambah Darah setiap hari.'
    },
    {
      id: 'kie-stroke',
      title: 'Kenali Gejala Stroke (SeGeRa Ke RS / FAST)',
      dept: 'Neurologi',
      accent: '#dc2626',
      summary: 'Waktu adalah sel otak ("Time is Brain") — segera bawa ke IGD dalam <4,5 jam sejak gejala pertama muncul!',
      points: [
        'Se — Senyum tidak simetris / wajah mencong satu sisi saat tersenyum.',
        'Ge — Gerak separuh anggota tubuh (lengan/tungkai) mendadak lemah atau baal.',
        'Ra — BicaRa pelo, sulit menemukan kata, atau tidak mengerti ucapan.',
        'Ke — Kebas separuh tubuh, R — Rabun mendadak, S — Sakit kepala hebat mendadak / sempoyongan.',
        'JANGAN beri makan/minum lewat mulut sebelum dipastikan aman menelan, dan JANGAN tusuk jari/tunda ke RS!'
      ],
      waText: 'Edukasi Stroke (SeGeRa Ke RS):\n1. Senyum mencong\n2. Gerak separuh tubuh lemah\n3. Bicara pelo/sulit paham\n4. Kebas/Rabun/Sakit kepala hebat mendadak.\nCatat jam gejala mulai & SEGERA ke IGD (golden period trombolisis <4,5 jam). Jangan diberi minum/makan dulu!'
    },
    {
      id: 'kie-kejang-demam',
      title: 'Pertolongan Pertama Kejang Demam Anak',
      dept: 'Anak',
      accent: '#0284c7',
      summary: 'Tetap tenang! Sebagian besar kejang demam sederhana berhenti sendiri <5 menit dan tidak merusak otak.',
      points: [
        'Baringkan anak di tempat datar dan aman, MIRINGKAN badan/kepala ke satu sisi agar muntahan tidak masuk saluran napas.',
        'Longgarkan pakaian ketat di sekitar leher; CATAT lama kejang dengan jam/HP.',
        'JANGAN memasukkan sendok, jari, kopi, atau obat ke mulut anak, dan JANGAN menahan paksa gerakan kejang!',
        'Jika diresepkan Diazepam rektal dan kejang >5 menit, berikan sesuai instruksi dokter.',
        'SEGERA KE IGD bila kejang >5 menit, kejang berulang dalam 24 jam, anak sulit bangun setelah kejang, atau sesak/biru.'
      ],
      waText: 'Pertolongan Kejang Demam Anak:\n1. Tetap tenang, baringkan miring di tempat aman.\n2. Longgarkan baju & hitung durasi kejang.\n3. JANGAN masukkan apapun ke mulut anak (sendok/kopi/jari).\n4. SEGERA ke IGD jika kejang >5 menit, berulang, atau anak tidak sadar setelah kejang.'
    },
    {
      id: 'kie-pneumonia-anak',
      title: 'ISPA vs Pneumonia Anak (Kenali Napas Cepat)',
      dept: 'Anak',
      accent: '#2563eb',
      summary: 'Batuk pilek biasa sembuh sendiri, tetapi NAPAS CEPAT dan TARIKAN DADA adalah tanda bahaya Pneumonia!',
      points: [
        'Hitung laju napas 1 menit saat anak tenang: <2 bln ≥60x/mnt; 2–11 bln ≥50x/mnt; 1–5 th ≥40x/mnt = NAPAS CEPAT!',
        'Amati dinding dada bagian bawah saat menarik napas: bila melesak ke dalam (tarikan dinding dada/retraksi) → SEGERA ke IGD.',
        'Perawatan di rumah untuk batuk pilek ringan: perbanyak ASI/cairan hangat, madu (hanya usia ≥1 tahun!), jauhkan asap rokok.',
        'SEGERA KE IGD bila anak tidak mau minum/menyusu, tampak biru di bibir, merintih (grunting), atau sangat lemas.'
      ],
      waText: 'Tanda Bahaya Pneumonia Anak:\n1. Napas cepat (<2 bln ≥60x/m; 2-11 bln ≥50x/m; 1-5 th ≥40x/m).\n2. Tarikan dinding dada bawah ke dalam.\n3. Bibir kebiruan, merintih, malas menyusu/minum, atau sangat lemas.\nBila ada salah satu tanda di atas -> SEGERA ke IGD!'
    },
    {
      id: 'kie-preeklampsia',
      title: 'Preeklampsia & Pantauan Tekanan Darah Bumil',
      dept: 'Obgyn',
      accent: '#db2777',
      summary: 'Tekanan darah tinggi (≥140/90 mmHg) pada usia hamil ≥20 minggu wajib dipantau ketat untuk cegah kejang eklampsia.',
      points: [
        'Ukur tekanan darah teratur, kontrol ANC lebih sering sesuai jadwal Sp.OG/Puskesmas, dan minum obat antihipertensi/Aspilet dosis rendah sesuai resep.',
        'Waspadai gejala pemberatan (PEB): nyeri kepala hebat yang tidak hilang dengan Parasetamol, pandangan kabur/berkunang-kunang, nyeri ulu hati/perut kanan atas, mual muntah hebat, atau sesak napas.',
        'Pantau gerak janin setiap hari (minimal 10 gerakan dalam 12 jam) dan perhatikan jumlah buang air kecil.',
        'SEGERA KE IGD/VK kapan pun muncul salah satu gejala pemberatan atau TD ≥160/110 mmHg!'
      ],
      waText: 'Edukasi Preeklampsia (Bumil ≥20 Minggu):\nMinum obat sesuai jadwal & pantau TD rutin.\nSEGERA ke IGD/VK bila:\n- TD ≥160/110 mmHg\n- Sakit kepala hebat atau pandangan kabur\n- Nyeri ulu hati/perut kanan atas\n- Sesak napas atau gerak janin berkurang.'
    },
    {
      id: 'kie-gout',
      title: 'Asam Urat (Gout) & Pengaturan Diet Purin',
      dept: 'IPD',
      accent: '#d97706',
      summary: 'Target asam urat jangka panjang <6 mg/dL (<5 mg/dL bila ada tofus); bedakan obat serangan akut vs penurun asam urat!',
      points: [
        'Saat sendi bengkak merah akut: istirahatkan sendi, kompres dingin, dan minum obat anti-nyeri/Kolkisin sesuai resep — JANGAN baru memulai atau mendadak menghentikan Allopurinol saat serangan akut!',
        'Batasi makanan tinggi purin: jeroan (hati, ampela, usus), daging merah berlebih, kerang/udang/sarden, kaldu kental, alkohol, serta minuman manis tinggi fruktosa.',
        'Perbanyak minum air putih (≥2 liter/hari bila ginjal & jantung normal) dan pertahankan berat badan ideal secara bertahap.',
        'Kontrol kadar asam urat berkala untuk penyesuaian dosis Allopurinol agar kristal sendi larut tuntas.'
      ],
      waText: 'Edukasi Asam Urat (Gout):\n1. Hindari jeroan, seafood bercangkang, alkohol, & minuman manis tinggi fruktosa.\n2. Perbanyak air putih (≥2 L/hari jika tidak ada batasan cairan).\n3. Jangan mulai baru/stop mendadak Allopurinol saat serangan nyeri akut.\n4. Kontrol rutin untuk capai target asam urat <6 mg/dL.'
    }
  ];

  /* ── MOD-11: OSCE-Partner (8 Structured 15-Min Stations) ─────────────── */
  const OSCE_STATIONS = [
    {
      id: 'osce-ipd-acs',
      dept: 'IPD',
      title: 'Stasiun IPD — Nyeri Dada Akut di IGD',
      durationSec: 900,
      candidateBrief: 'Tn. A (56 th) datang ke IGD mengeluh nyeri dada sejak 2 jam lalu. Lakukan anamnesis terarah, interpretasi EKG yang diminta, diagnosis kerja, dan tatalaksana awal.',
      patientScript: 'Anda Tn. A, 56 th, karyawan, perokok 1 bungkus/hari 25 tahun, HT jarang kontrol. Nyeri dada kiri seperti ditindih batu sejak 2 jam saat naik tangga, menjalar ke bahu kiri & rahang, keringat dingin, mual 1x. Tidak ada riwayat maag atau perdarahan.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menanyakan lokasi, kualitas, penjalaran, onset & faktor pemberat/peringan (OLD CARTS)' },
        { domain: 'Anamnesis', item: 'Menggali faktor risiko kardiovaskular (HT, DM, rokok, dislipidemia, riwayat keluarga)' },
        { domain: 'Anamnesis', item: 'Menyingkirkan kontraindikasi antiplatelet/trombolitik (riwayat perdarahan/stroke)' },
        { domain: 'PF & Penunjang', item: 'Meminta TTV lengkap (TD, N, RR, SpO2) dan EKG 12 lead <10 menit + Troponin' },
        { domain: 'Diagnosis', item: 'Menegakkan diagnosis kerja SKA / STEMI anterior + DDx (diseksi aorta, PE, GERD)' },
        { domain: 'Tatalaksana', item: 'Memberikan O2 hanya bila SpO2 <90%, Aspirin 160-320 mg kunyah, P2Y12 inhibitor, Nitrat SL (cek TD & RV)' },
        { domain: 'Tatalaksana', item: 'Merencanakan reperfusi segera (Primary PCI <=90 mnt / fibrinolitik) & konsul Sp.JP' },
        { domain: 'Komunikasi', item: 'Menjelaskan kondisi gawat darurat dengan tenang, empati, dan meminta persetujuan tindakan' }
      ],
      redFlags: [
        'Tidak meminta EKG 12 sadapan segera (<10 menit)',
        'Memberikan Nitrat tanpa memeriksa TD atau pada kecurigaan infark RV',
        'Memulangkan pasien nyeri dada tipikal tanpa eksklusi SKA'
      ]
    },
    {
      id: 'osce-bedah-app',
      dept: 'Bedah',
      title: 'Stasiun Bedah — Nyeri Perut Kanan Bawah',
      durationSec: 900,
      candidateBrief: 'Nn. R (21 th) datang dengan nyeri perut kanan bawah sejak 1 hari. Lakukan anamnesis, pemeriksaan abdomen sistematis, diagnosis, dan rencana tatalaksana.',
      patientScript: 'Anda Nn. R, 21 th, mahasiswi. Kemarin nyeri di ulu hati lalu pindah ke kanan bawah sejak tadi malam. Mual 2x, nafsu makan turun, agak demam. Menstruasi terakhir 2 minggu lalu normal, belum menikah.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali migrasi nyeri (periumbilikal/epigastrium -> RLQ), anoreksia, mual, demam' },
        { domain: 'Anamnesis', item: 'Menanyakan riwayat menstruasi (HPHT) & keputihan untuk eksklusi KET/PID' },
        { domain: 'PF & Penunjang', item: 'Melakukan pemeriksaan abdomen berurutan: Inspeksi -> Auskultasi -> Perkusi -> Palpasi (mulai area tidak nyeri)' },
        { domain: 'PF & Penunjang', item: 'Memeriksa McBurney tenderness, Blumberg (rebound), Rovsing, Psoas, & Obturator sign' },
        { domain: 'Diagnosis', item: 'Menghitung Skor Alvarado dan menyimpulkan Apendisitis Akut + DDx KET/ISK/Kista' },
        { domain: 'Tatalaksana', item: 'Memuasakan pasien, cairan IV, antibiotik profilaksis, plano test/DPL/USG, konsul Sp.B' },
        { domain: 'Komunikasi', item: 'Menjelaskan rencana operasi apendektomi & risiko perforasi bila ditunda' }
      ],
      redFlags: [
        'Lupa menanyakan riwayat haid / plano test pada wanita usia subur',
        'Langsung mempalpasi titik McBurney dengan keras di awal pemeriksaan'
      ]
    },
    {
      id: 'osce-anak-diare',
      dept: 'Anak',
      title: 'Stasiun Anak — Balita Diare Dehidrasi Sedang',
      durationSec: 900,
      candidateBrief: 'Ibu membawa An. B (18 bulan, BB 10 kg) dengan BAB cair 8x sejak kemarin. Nilai derajat dehidrasi, tulis terapi cairan/resep, dan edukasi ibu.',
      patientScript: 'Anda ibu dari An. B (18 bln, 10 kg). BAB cair kuning tanpa darah/lendir 8x sejak kemarin, muntah 2x, anak tampak rewel dan sangat haus kalau diberi minum. Masih mau menyusu, pipis terakhir 4 jam lalu sedikit.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menanyakan frekuensi, konsistensi, darah/lendir, muntah, demam, asupan minum, & BAK terakhir' },
        { domain: 'PF & Penunjang', item: 'Menilai 4 tanda kunci WHO: keadaan umum (rewel), mata cekung, rasa haus, turgor kulit perut' },
        { domain: 'Diagnosis', item: 'Menetapkan Diare Akut dengan Dehidrasi Ringan-Sedang (Rencana Terapi B)' },
        { domain: 'Tatalaksana', item: 'Menghitung Oralit Rencana B tepat: 75 mL × 10 kg = 750 mL dalam 3 jam pertama' },
        { domain: 'Tatalaksana', item: 'Meresepkan Zinc 20 mg 1x/hari selama 10 hari penuh + meneruskan ASI/makan' },
        { domain: 'Komunikasi', item: 'Mengedukasi tanda bahaya kembali segera & menghindari antibiotik/antidiare tanpa indikasi' }
      ],
      redFlags: [
        'Memberikan Loperamid / antidiare pada balita',
        'Salah menilai derajat dehidrasi atau tidak menghitung dosis Oralit sesuai BB'
      ]
    },
    {
      id: 'osce-obgyn-peb',
      dept: 'Obgyn',
      title: 'Stasiun Obgyn — Ibu Hamil 35 Minggu Sakit Kepala & TD Tinggi',
      durationSec: 900,
      candidateBrief: 'Ny. M (30 th, G1P0A0 35 minggu) datang ke IGD mengeluh sakit kepala hebat & pandangan kabur. TD 168/108 mmHg, Proteinuria +3. Tangani secara sistematis.',
      patientScript: 'Anda Ny. M, 30 th, hamil pertama 35 minggu. Sakit kepala depan hebat sejak 3 jam, mata berkunang-kunang, ulu hati terasa perih. Gerak janin masih terasa. Tidak ada riwayat hipertensi sebelum hamil.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali usia kehamilan, tanda impending eklamsia (nyeri kepala, kabur, epigastrium), gerak janin' },
        { domain: 'PF & Penunjang', item: 'Cek TTV, DJJ, refleks patella, frekuensi napas, produksi urin (syarat MgSO4), lab HELLP' },
        { domain: 'Diagnosis', item: 'Menegakkan Preeklamsia Berat (PEB) dengan impending eklamsia' },
        { domain: 'Tatalaksana', item: 'Memberikan MgSO4 40% 4 g IV loading pelan 15-20 mnt + maintenance 1 g/jam (siapkan antidotum Ca Glukonas 10%)' },
        { domain: 'Tatalaksana', item: 'Memberikan antihipertensi (Nifedipin 10 mg PO / Nicardipin IV) target <160/110 + kortikosteroid bila indikasi' },
        { domain: 'Komunikasi', item: 'Konsul Sp.OG untuk rencana terminasi & edukasi keluarga mengenai risiko kejang' }
      ],
      redFlags: [
        'Tidak memeriksa syarat pemberian MgSO4 (RR >=16, refleks patella +, urin >=30 mL/jam, sedia Ca Glukonas)',
        'Memberikan ACEi/ARB pada ibu hamil'
      ]
    },
    {
      id: 'osce-neuro-stroke',
      dept: 'Neurologi',
      title: 'Stasiun Neuro — Kelemahan Sisi Kanan Mendadak',
      durationSec: 900,
      candidateBrief: 'Tn. S (64 th) diantar keluarga karena mendadak bicara pelo dan lengan kanan tidak bisa diangkat 1 jam lalu. Lakukan evaluasi cepat code stroke.',
      patientScript: 'Anda anak dari Tn. S (64 th). Ayah tiba-tiba jatuh sendok dan pelo saat makan 1 jam lalu tepat pukul 07.00. Riwayat darah tinggi dan kolesterol. Tidak ada kejang, tidak jatuh terbentur kepala.',
      checklist: [
        { domain: 'Anamnesis', item: 'Memastikan waktu terakhir pasien terlihat normal (Last Known Well) secara presisi' },
        { domain: 'Anamnesis', item: 'Mengecek faktor risiko stroke dan kontraindikasi trombolisis (operasi, perdarahan, antikoagulan)' },
        { domain: 'PF & Penunjang', item: 'Memeriksa ABC, GCS, GDS stik segera, saraf kranial (N.VII/XII), kekuatan motorik (skala 0-5)' },
        { domain: 'PF & Penunjang', item: 'Meminta CT Scan kepala non-kontras CITO + EKG + DPL/koagulasi' },
        { domain: 'Tatalaksana', item: 'Tidak menurunkan TD agresif sebelum CT scan (kecuali >220/120 atau >185/110 bila kandidat trombolisis)' },
        { domain: 'Komunikasi', item: 'Menjelaskan urgensi golden window 4.5 jam kepada keluarga' }
      ],
      redFlags: [
        'Lupa memeriksa GDS stik (stroke mimic hipoglikemia)',
        'Memberikan Aspirin atau trombolisis SEBELUM CT scan menyingkirkan perdarahan'
      ]
    },
    {
      id: 'osce-igd-anafilaksis',
      dept: 'IGD',
      title: 'Stasiun IGD — Syok Anafilaksis Pasca Obat',
      durationSec: 900,
      candidateBrief: 'Nn. D (25 th) mendadak sesak napas, suara serak, biduran seluruh tubuh, TD 78/46 mmHg 10 menit setelah minum antibiotik. Tangani segera!',
      patientScript: 'Anda Nn. D, 25 th, suara serak dan terengah-engah. Habis minum kapsul Amoksisilin 10 menit lalu, langsung gatal seluruh badan, tenggorokan seperti tercekik, pusing mau pingsan.',
      checklist: [
        { domain: 'Stabilisasi', item: 'Mengenali syok anafilaksis dan menghentikan/menjauhkan pencetus segera' },
        { domain: 'Tatalaksana', item: 'Memberikan Epinefrin 1:1000 0.3–0.5 mg IM mid-anterolateral paha SEBAGAI OBAT PERTAMA' },
        { domain: 'Stabilisasi', item: 'Posisikan supinasi tungkai elevasi, O2 aliran tinggi (NRM), pasang IV line + bolus NaCl 0.9%' },
        { domain: 'Tatalaksana', item: 'Memberikan terapi ajuvan (Antihistamin + Kortikosteroid) HANYA SETELAH Epinefrin' },
        { domain: 'Monitoring', item: 'Observasi minimal 4-6 jam untuk antisipasi reaksi bifasik + catat alergi penisilin permanen' }
      ],
      redFlags: [
        'Menunda Epinefrin IM dengan mendahulukan Antihistamin/Deksametason saja',
        'Memberikan Epinefrin 1:1000 bolus IV tidak terencerkan (risiko aritmia fatal)'
      ]
    },
    {
      id: 'osce-kulit-skabies',
      dept: 'Kulit & Kelamin',
      title: 'Stasiun Kulit — Gatal Malam Hari di Sela Jari',
      durationSec: 900,
      candidateBrief: 'Tn. F (19 th) tinggal di asrama mengeluh gatal hebat terutama malam hari di sela jari tangan & pergelangan sejak 2 minggu. Lakukan anamnesis, status dermatologikus, terapi & KIE.',
      patientScript: 'Anda Tn. F, 19 th, tinggal sekamar bertiga di asrama. Dua teman sekamar juga gatal-gatal serupa. Gatal makin parah malam hari di sela jari, pergelangan tangan, dan perut bawah.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali 4 tanda kardinal skabies (pruritus nokturna, menyerang kelompok, lokasi predileksi, terowongan)' },
        { domain: 'PF & Penunjang', item: 'Mendeskripsikan efloresensi (papul eritematosa, vesikel, ekskoriasi, kanalikuli) + usulan kerokan/burrow ink test' },
        { domain: 'Tatalaksana', item: 'Meresepkan Permetrin Krim 5% dengan instruksi oles seluruh tubuh leher-kaki malam hari, bilas 8-12 jam, ulang hari ke-7' },
        { domain: 'Tatalaksana', item: 'Memberikan antihistamin (Setirizin 10 mg) untuk gatal & obati infeksi sekunder bila ada' },
        { domain: 'Komunikasi', item: 'Edukasi WAJIB: obati seluruh kontak sekamar serentak + cuci sprei/handuk dengan air panas/jemur' }
      ],
      redFlags: [
        'Hanya mengoles Permetrin di bagian yang gatal saja (bukan seluruh tubuh)',
        'Lupa mengedukasi pengobatan serentak seluruh penghuni kamar/rumah'
      ]
    },
    {
      id: 'osce-jiwa-depresi',
      dept: 'Psikiatri',
      title: 'Stasiun Psikiatri — Murung >2 Minggu & Ide Bunuh Diri',
      durationSec: 900,
      candidateBrief: 'Nn. L (24 th) datang mengeluh sulit tidur dan tidak bersemangat sejak 1 bulan lalu. Lakukan wawancara psikiatrik empatik, skrining risiko bunuh diri, diagnosis, & tatalaksana awal.',
      patientScript: 'Anda Nn. L, 24 th, tampak lesu, kontak mata kurang. Sejak 1 bulan lalu sedih terus, tidak minat hobi, nafsu makan turun, bangun jam 3 pagi tidak bisa tidur lagi. Merasa tidak berguna; jika ditanya langsung dengan empati, Anda mengaku kadang terpikir "ingin mengakhiri hidup saja" namun belum punya rencana konkret.',
      checklist: [
        { domain: 'Komunikasi', item: 'Membangun rapport yang aman, empatik, tidak menghakimi, dan menjaga privasi' },
        { domain: 'Anamnesis', item: 'Menggali 3 gejala utama depresi (afek depresif, anhedonia, anergia) + gejala tambahan >=2 minggu' },
        { domain: 'Anamnesis', item: 'Menanyakan secara langsung & tenang tentang ide, rencana, dan niat bunuh diri (Suicide Risk Assessment)' },
        { domain: 'Anamnesis', item: 'Menyingkirkan riwayat episode manik/hipomanik (bipolar), psikosis, zat/alkohol, dan kondisi medis (tiroid)' },
        { domain: 'Diagnosis', item: 'Menegakkan Episode Depresi Sedang-Berat + penilaian risiko bunuh diri' },
        { domain: 'Tatalaksana', item: 'Menyusun safety plan, melibatkan dukungan keluarga dengan izin, edukasi SSRI (onset 2-4 mgg) / rujuk Sp.KJ bila risiko tinggi' }
      ],
      redFlags: [
        'Tidak menanyakan risiko bunuh diri sama sekali',
        'Menghakimi pasien ("kurang bersyukur / lemah iman")'
      ]
    },
    {
      id: 'osce-mata-glaukoma',
      dept: 'Mata',
      title: 'Stasiun Mata — Mata Merah Nyeri Hebat & Halo (Glaukoma Akut)',
      durationSec: 900,
      candidateBrief: 'Ny. T (59 th) datang ke IGD mengeluh mata kanan mendadak sangat nyeri sejak 4 jam, buram melihat pelangi di sekitar lampu, disertai mual muntah. Lakukan anamnesis, pemeriksaan mata dasar, diagnosis, tatalaksana awal & rujukan.',
      patientScript: 'Anda Ny. T, 59 th. Sejak menonton TV dalam kamar gelap 4 jam lalu, mata kanan terasa sakit sekali sampai sakit kepala & mual muntah 2x. Penglihatan kanan sangat kabur seperti berkabut dan melihat cincin pelangi di lampu. Pakai kacamata baca plus.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali onset akut, nyeri hebat, halo, mual-muntah, faktor pencetus ruangan gelap, & riwayat kacamata hipermetropia' },
        { domain: 'PF & Penunjang', item: 'Memeriksa visus (Snellen/hitung jari), segmen anterior (injeksi siliar, kornea edema/keruh, BMD dangkal, pupil mid-dilatasi non-reaktif)' },
        { domain: 'PF & Penunjang', item: 'Melakukan palpasi TIO digital (keras seperti papan / N+3) secara hati-hati (bukan pada curiga ruptur bulbi)' },
        { domain: 'Diagnosis', item: 'Menegakkan Glaukoma Akut Sudut Tertutup (SKDI 3B) + DDx uveitis anterior, keratitis, konjungtivitis' },
        { domain: 'Tatalaksana', item: 'Memberikan Asetazolamid 500 mg PO/IV + Timolol 0.5% ED + Pilokarpin 2% ED (setelah TIO mulai turun) + antiemetik/analgetik' },
        { domain: 'Komunikasi', item: 'Menjelaskan ancaman kebutaan permanen bila terlambat & merujuk CITO ke Sp.M untuk iridotomi laser' }
      ],
      redFlags: [
        'Memberikan tetes midriatik/sikloplegik (Atropin / Tropikamid) — memperparah blok pupil!',
        'Memulangkan pasien sebagai konjungtivitis biasa tanpa merujuk Sp.M segera'
      ]
    },
    {
      id: 'osce-tht-epistaksis',
      dept: 'THT-KL',
      title: 'Stasiun THT — Epistaksis Anterior Aktif di IGD',
      durationSec: 900,
      candidateBrief: 'Tn. P (55 th) datang ke IGD dengan mimisan aktif dari lubang hidung kiri sejak 25 menit. Riwayat hipertensi tidak rutin minum obat. Lakukan stabilisasi, posisi pasien, tindakan penghentian perdarahan, & edukasi.',
      patientScript: 'Anda Tn. P, 55 th, memegang tisu penuh darah di hidung kiri. Darah mengalir deras ke depan dari hidung kiri sejak 25 menit. Anda panik dan sempat mendongak ke belakang agar darah tidak menetes. Riwayat darah tinggi 6 tahun.',
      checklist: [
        { domain: 'Stabilisasi', item: 'Memeriksa ABC, TTV (TD 170/100, N 104), & memastikan hemodinamik stabil serta jalan napas bebas darah' },
        { domain: 'Tatalaksana', item: 'Memposisikan pasien DUDUK CONDONG KE DEPAN (bukan mendongak!) + instruksi ludahkan darah, jangan ditelan' },
        { domain: 'Tatalaksana', item: 'Melakukan penekanan cuping hidung (metode Trotter) selama 10–15 menit kontinyu sambil bernapas lewat mulut' },
        { domain: 'PF & Penunjang', item: 'Melakukan rinoskopi anterior (lampu kepala, spekulum hidung) untuk identifikasi sumber perdarahan pleksus Kiesselbach' },
        { domain: 'Tatalaksana', item: 'Memasang kapas vasokonstriktor (Oksimetazolin / Adrenalin 1:10.000 + Lidokain) → tampon anterior bila masih merembes' },
        { domain: 'Komunikasi', item: 'Mengontrol hipertensi secara bertahap & edukasi hindari mengorek hidung/mengejan/mandi air panas + jadwal lepas tampon 48 jam' }
      ],
      redFlags: [
        'Meminta pasien mendongak atau berbaring terlentang saat mimisan aktif (risiko aspirasi!)',
        'Langsung memasang tampon tanpa proteksi APD atau tanpa memeriksa sumber/hemodinamik'
      ]
    },
    {
      id: 'osce-anestesi-codeblue',
      dept: 'Anestesi',
      title: 'Stasiun Anestesi/IGD — Henti Jantung Dewasa (BHD & ACLS AHA 2025)',
      durationSec: 900,
      candidateBrief: 'Seorang pria 58 th tiba-tiba jatuh tidak sadarkan diri di ruang tunggu poli. Lakukan langkah BHD/ACLS secara sistematis, pimpin tim, baca irama monitor (VF), & berikan terapi yang tepat.',
      patientScript: 'Manekin/Pasien tidak responsif, tidak bernapas normal (gasping), nadi karotis tidak teraba dalam <10 detik. Saat monitor terpasang, irama menunjukkan Ventrikel Fibrilasi (VF) kasar.',
      checklist: [
        { domain: 'Stabilisasi', item: 'Memastikan 3A (Aman diri, lingkungan, pasien), cek respons, aktifkan Code Blue & minta AED/defibrilator' },
        { domain: 'Stabilisasi', item: 'Cek nadi karotis & napas simultan ≤10 detik → segera mulai RJP 30:2 berkualitas tinggi (kecepatan 100–120x/m, kedalaman 5–6 cm, recoil penuh, minim interupsi)' },
        { domain: 'Tatalaksana', item: 'Mengidentifikasi irama shockable (VF/pVT) → lakukan Defibrilasi bifasik 200 J (teriak "Clear!" pastikan semua bebas kontak)' },
        { domain: 'Tatalaksana', item: 'SEGERA lanjutkan RJP 2 menit pasca shock tanpa berhenti cek nadi dulu; pasang akses IV/IO' },
        { domain: 'Tatalaksana', item: 'Memberikan Epinefrin 1 mg IV tiap 3–5 mnt (setelah shock ke-2) & Amiodaron 300 mg IV bila VF/pVT refrakter (setelah shock ke-3) sambil cari 5H 5T' },
        { domain: 'Monitoring', item: 'Setelah ROSC: evaluasi airway, titrasi SpO2 90–98%, EKG 12-lead, stabilisasi MAP ≥65, & kontrol suhu cegah demam (AHA 2025)' }
      ],
      redFlags: [
        'Tidak berteriak/memastikan "Clear!" sebelum menekan tombol shock defibrilator',
        'Berhenti kompresi terlalu lama (>10 detik) atau memberi Epinefrin sebelum memulai RJP berkualitas'
      ]
    },
    {
      id: 'osce-forensik-ver',
      dept: 'Forensik',
      title: 'Stasiun Forensik — Pemeriksaan Luka & Visum et Repertum (VeR)',
      durationSec: 900,
      candidateBrief: 'Tn. J (32 th) diantar penyidik kepolisian membawa Surat Permintaan Visum (SPV) resmi setelah mengalami pengeroyokan 2 jam lalu. Lakukan pemeriksaan luka, klasifikasi luka, & susun bagian Pemberitaan serta Kesimpulan VeR.',
      patientScript: 'Anda Tn. J, 32 th. Mengaku dipukul kayu di pipi kiri dan disabet pisau di lengan bawah kanan 2 jam lalu. Luka di lengan kanan: terbuka 5 cm, tepi rata, sudut lancip, tanpa jembatan jaringan, dasar otot. Pipi kiri: memar kebiruan 4×3 cm batas tidak tegas.',
      checklist: [
        { domain: 'Prosedur', item: 'Memverifikasi keabsahan Surat Permintaan Visum (SPV) dari penyidik berwenang & mencocokkan identitas korban' },
        { domain: 'PF & Penunjang', item: 'Mendeskripsikan luka secara objektif & sistematis: regio anatomis, koordinat/jarak dari patokan tubuh, jenis luka, ukuran (cm), tepi, sudut, dinding, dasar, jembatan jaringan' },
        { domain: 'PF & Penunjang', item: 'Mendokumentasikan foto luka berskala (penggaris/label identitas) + memberi penanganan medis (rawat luka/jahit/TT)' },
        { domain: 'Diagnosis', item: 'Menulis PEMBERITAAN VeR hanya berisi fakta medis objektif (TANPA istilah "luka pisau/pukulan/penganiayaan")' },
        { domain: 'Diagnosis', item: 'Menulis KESIMPULAN VeR: luka terbuka akibat kekerasan tajam & memar akibat kekerasan tumpul + kualifikasi derajat luka (ringan/sedang/berat)' },
        { domain: 'Komunikasi', item: 'Menjaga kerahasiaan VeR (hanya diserahkan resmi ke penyidik pemohon, bukan langsung ke korban/keluarga)' }
      ],
      redFlags: [
        'Menuliskan "luka tusuk pisau akibat penganiayaan" di bagian Pemberitaan VeR',
        'Menyerahkan dokumen VeR langsung kepada keluarga atau media tanpa melalui penyidik'
      ]
    },
    {
      id: 'osce-kedkel-tb',
      dept: 'Kedokteran Keluarga',
      title: 'Stasiun KedKel/IKM — Konseling TB Paru & Diagnosis Holistik 5 Aspek',
      durationSec: 900,
      candidateBrief: 'Tn. Y (43 th, sopir angkot, tinggal serumah dengan istri & 2 balita) baru didiagnosis TB Paru BTA/TCM (+). Susun Diagnosis Holistik 5 Aspek, tetapkan PMO, skrining kontak serumah, & lakukan KIE etika batuk.',
      patientScript: 'Anda Tn. Y, 43 th. Takut dipecat/dijauhi tetangga jika ketahuan kena TB, dan khawatir tidak kuat minum obat tiap hari selama 6 bulan. Tinggal di rumah kontrakan sempit bersama istri dan anak usia 2 th & 4 th.',
      checklist: [
        { domain: 'Komunikasi', item: 'Membangun empati, mengurangi stigma ("TB bisa sembuh total dengan obat gratis pemerintah"), dan menjaga kerahasiaan' },
        { domain: 'Anamnesis', item: 'Menggali 5 Aspek Diagnosis Holistik: Personal (harapan/kekhawatiran), Klinis, Risiko Internal, Risiko Eksternal (rumah/ventilasi), & Derajat Fungsional' },
        { domain: 'Tatalaksana', item: 'Menjelaskan regimen OAT KDT 6 bulan (2HRZE/4HR) sesuai BB, efek samping wajar (urin merah Rifampisin) vs efek samping bahaya (ikterus, ruam berat, gangguan penglihatan)' },
        { domain: 'Tatalaksana', item: 'Menunjuk Pengawas Menelan Obat (PMO) dari keluarga terdekat (istri) + jadwal kontrol dahak bulan ke-2, 5, dan akhir' },
        { domain: 'Komunikasi', item: 'Merencanakan investigasi kontak serumah & Terapi Pencegahan TB (TPT) wajib bagi 2 balita (<5 tahun) di rumah' },
        { domain: 'Komunikasi', item: 'Edukasi pencegahan penularan: masker bedah, etika batuk, tidak meludah sembarangan, buka jendela agar sinar matahari masuk' }
      ],
      redFlags: [
        'Lupa skrining kontak & TPT untuk anak balita serumah',
        'Tidak menjelaskan efek samping urin berwarna merah (membuat pasien kaget dan putus obat!)'
      ]
    },
    {
      id: 'osce-rad-perforasi',
      dept: 'Radiologi',
      title: 'Stasiun Radiologi/Bedah — Baca BNO 3 Posisi & Foto Toraks Perforasi',
      durationSec: 900,
      candidateBrief: 'Tn. G (60 th) datang dengan nyeri perut mendadak hebat 6 jam lalu pasca rutin minum jamu nyeri sendi. Evaluasi kelayakan foto BNO 3 Posisi/Thorax Erect, sampaikan pembacaan sistematis, diagnosis, & rencana stabilisasi.',
      patientScript: 'Anda penguji/partner membawa hasil foto: tampak bayangan radiolusen berbentuk bulan sabit di bawah hemidiafragma kanan (free air/pneumoperitoneum) dan Rigler sign pada foto supine. TTV: TD 96/60, N 116x/m, S 38.1°C, defans muskular difus.',
      checklist: [
        { domain: 'PF & Penunjang', item: 'Memverifikasi identitas pasien, marker R/L, proyeksi (Erect/LLD/Supine), & kelayakan kualitas foto sebelum membaca' },
        { domain: 'PF & Penunjang', item: 'Mengidentifikasi udara bebas subdiafragma (Cupola/Crescent sign) atau LLD di atas hepar secara sistematis' },
        { domain: 'PF & Penunjang', item: 'Memeriksa distribusi gas usus, garis psoas/preperitoneal fat line, bayangan radioopak batu, & tulang' },
        { domain: 'Diagnosis', item: 'Menyimpulkan Pneumoperitoneum ec Perforasi Organ Berongga (curiga ulkus peptikum) + Peritonitis Difus' },
        { domain: 'Tatalaksana', item: 'Melakukan stabilisasi cepat: NPO (puasa), 2 jalur IV kristaloid, pasang NGT dekompresi, kateter urin, antibiotik spektrum luas + PPI IV, konsul Bedah CITO' },
        { domain: 'Komunikasi', item: 'Menjelaskan kondisi gawat darurat bedah kepada keluarga & risiko syok sepsis bila operasi ditunda' }
      ],
      redFlags: [
        'Mengusulkan pemeriksaan Barium kontras pada kecurigaan perforasi (KONTRAINDIKASI — peritonitis barium fatal!)',
        'Membaca langsung diagnosis tanpa mengecek identitas pasien & proyeksi foto'
      ]
    },
    {
      id: 'osce-obgyn-kpd',
      dept: 'Obgyn',
      title: 'Stasiun Obgyn — Ketuban Pecah Dini (KPD) & Evaluasi Partograf',
      durationSec: 900,
      candidateBrief: 'Ny. R (27 th, G1P0A0 38 minggu) datang ke VK mengeluh keluar cairan jernih merembes dari jalan lahir sejak 8 jam lalu tanpa mules teratur. Lakukan anamnesis, pemeriksaan konfirmasi KPD yang aman, diagnosis, & tatalaksana!',
      patientScript: 'Anda Ny. R, 27 th, hamil pertama 38 minggu. Cairan bening berbau khas keluar membasahi pembalut sejak 8 jam lalu, tidak berdarah, gerak janin aktif. Suhu 37.1°C, N 84x/m, DJJ 144x/m reguler, presentasi kepala, his belum teratur.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali waktu pecah ketuban, warna/bau cairan (jernih vs mekonium/bau busuk), demam, gerak janin, serta riwayat ANC & HPHT' },
        { domain: 'PF & Penunjang', item: 'Melakukan pemeriksaan inspekulo steril (pooling cairan di forniks posterior) + tes lakmus merah berubah biru (Nitrazin +) TANPA VT berulang!' },
        { domain: 'PF & Penunjang', item: 'Memeriksa Leopold I–IV, DJJ (singkirkan gawat janin/prolaps tali pusat), serta menilai tanda korioamnionitis (demam ≥38°C, takikardia ibu/janin, nyeri tekan uterus)' },
        { domain: 'Diagnosis', item: 'Menegakkan G1P0A0 hamil 38 minggu janin tunggal hidup intrauterin presentasi kepala dengan KPD (PROM) 8 jam tanpa korioamnionitis' },
        { domain: 'Tatalaksana', item: 'Merencanakan terminasi/induksi persalinan (usia ≥37 mgg) sesuai Skor Bishop, antibiotik profilaksis bila >18 jam (Ampisilin IV), & pantau ketat di Partograf' },
        { domain: 'Komunikasi', item: 'Menjelaskan risiko infeksi bila dibiarkan lama, rencana pemantauan DJJ/suhu, dan tanda bahaya yang harus segera dilaporkan' }
      ],
      redFlags: [
        'Melakukan pemeriksaan dalam (VT) berulang tanpa indikasi pada KPD (meningkatkan risiko korioamnionitis!)',
        'Lupa menilai tanda korioamnionitis & kesejahteraan janin (DJJ)'
      ]
    },
    {
      id: 'osce-anak-diare-berat',
      dept: 'Anak',
      title: 'Stasiun Anak — Diare Akut Dehidrasi Berat (Rencana Terapi C)',
      durationSec: 900,
      candidateBrief: 'An. B (14 bulan, BB 10 kg) dibawa ibu ke IGD karena BAB cair >10× sejak kemarin disertai muntah. Anak tampak lemas, mata cekung, malas minum. Lakukan penilaian derajat dehidrasi WHO, resusitasi cairan IV, & KIE 5 Lintas Diare!',
      patientScript: 'Anda ibu An. B (14 bln, 10 kg). Anak diare cair tanpa darah/lendir 12× dalam 24 jam, terakhir BAK 7 jam lalu. Pemeriksaan: anak letargis, mata sangat cekung, tidak mau minum, cubitan kulit abdomen kembali >2 detik, nadi 156x/m lemah, CRT 3 detik.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali frekuensi, konsistensi, ada tidaknya darah/lendir (disentri), muntah, jumlah urin terakhir, asupan cairan/ASI, & status imunisasi' },
        { domain: 'PF & Penunjang', item: 'Menilai 4 tanda dehidrasi WHO (kesadaran letargis, mata cekung, malas minum, turgor ≥2 detik) + tanda syok (CRT, nadi, akral)' },
        { domain: 'Diagnosis', item: 'Menegakkan Diare Akut Cair dengan Dehidrasi Berat (Rencana Terapi C WHO/IDAI)' },
        { domain: 'Tatalaksana', item: 'Menghitung tepat cairan RL/NaCl 0.9% IV Rencana Terapi C usia ≥12 bln (10 kg): 30 mL/kg (300 mL) dalam 30 menit pertama → lanjut 70 mL/kg (700 mL) dalam 2,5 jam berikutnya!' },
        { domain: 'Tatalaksana', item: 'Memberikan Zinc 20 mg 1×/hari selama 10 hari penuh + Oralit 5 mL/kg/jam segera setelah anak mampu minum, teruskan ASI/makanan, & antibiotik selektif HANYA bila ada indikasi (disentri/kolera)' },
        { domain: 'Komunikasi', item: 'Edukasi 5 Lintas Diare & tanda bahaya kembali segera ke IGD (muntah berulang, BAB berdarah, demam tinggi, lemas)' }
      ],
      redFlags: [
        'Salah hitung laju cairan Rencana Terapi C (tertukar usia <12 bln vs ≥12 bln) atau meresepkan antidiare/loperamid pada anak!',
        'Merutinkan antibiotik pada diare cair akut non-disentri'
      ]
    },
    {
      id: 'osce-neuro-stroke',
      dept: 'Neurologi',
      title: 'Stasiun Neurologi — Code Stroke Akut (<3 Jam) & Skrining Trombolisis',
      durationSec: 900,
      candidateBrief: 'Tn. H (61 th) dibawa keluarga ke IGD karena lengan dan tungkai kanan mendadak lemah serta bicara pelo sejak 2 jam lalu. Lakukan penilaian Code Stroke, pemeriksaan neurologis terarah (NIHSS), indikasi CT Kepala CITO, & tatalaksana awal!',
      patientScript: 'Anda istri Tn. H (61 th, riwayat HT & DM). Gejala muncul mendadak jam 08.00 saat sarapan (last known well 08.00). TTV: TD 174/96 mmHg, N 88x/m, GDS 142 mg/dL, SpO2 98%. Pemeriksaan: hemiparesis dekstra 2/5, paresis CN VII sentral kanan, disartria ringan, CT Kepala NCCT tidak tampak perdarahan.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menentukan waktu pasti Last Known Well (LKW) untuk jendela trombolisis (<4,5 jam) & menanyakan kontraindikasi r-tPA (riwayat perdarahan, operasi baru, antikoagulan)' },
        { domain: 'PF & Penunjang', item: 'Memeriksa ABC, GDS cito (singkirkan hipoglikemia mimic stroke!), TD, & pemeriksaan neurologis terarah (GCS, kekuatan motorik, CN VII sentral vs perifer, bahasa/NIHSS)' },
        { domain: 'PF & Penunjang', item: 'Meminta CT Kepala Non-Kontras CITO (<25 menit door-to-CT) untuk membedakan Stroke Iskemik vs Hemoragik + EKG 12-lead & lab koagulasi' },
        { domain: 'Diagnosis', item: 'Menegakkan Stroke Iskemik Akut Hemisfer Sinistra onset <4,5 jam (kandidat trombolisis IV)' },
        { domain: 'Tatalaksana', item: 'Menerapkan target TD stroke iskemik: jika kandidat r-tPA turunkan TD <185/110 mmHg; jika TIDAK r-tPA pertahankan permissive hypertension hingga 220/120 mmHg!' },
        { domain: 'Komunikasi', item: 'Memasang elevasi kepala 30°, tunda makan/minum sebelum skrining disfagia (bedside swallow test), & konsul Sp.N segera untuk trombolisis' }
      ],
      redFlags: [
        'Menurunkan TD agresif (<140/90) secara mendadak pada stroke iskemik akut (memperluas infark penumbra!)',
        'Lupa memeriksa GDS cito atau memberikan Aspirin SEBELUM CT Kepala menyingkirkan perdarahan!'
      ]
    },
    {
      id: 'osce-mata-erosi',
      dept: 'Mata',
      title: 'Stasiun Mata — Trauma Benda Asing Kornea & Tes Fluorescein',
      durationSec: 900,
      candidateBrief: 'Tn. K (33 th, pekerja bengkel las/gerinda) datang dengan mata kiri terasa sangat mengganjal, berair, silau, dan merah setelah serpihan logam mengenai mata 3 jam lalu. Lakukan pemeriksaan mata sistematis, ekstraksi/irigasi aman, & peresepan!',
      patientScript: 'Anda Tn. K, 33 th, tidak memakai kacamata pelindung saat menggerinda. Visus OD 6/6, OS 6/12 membaik dengan pinhole; tampak benda asing kecil superfisial di tepi kornea, COA dalam jernih, pupil bulat isokor, Fluorescein (+) di lokasi goresan, Seidel (-).',
      checklist: [
        { domain: 'Anamnesis', item: 'Menanyakan mekanisme trauma (kecepatan tinggi/logam → curiga perforasi intraokular!), penggunaan pelindung mata, & bahan kimia bila ada' },
        { domain: 'PF & Penunjang', item: 'Memeriksa visus kedua mata terlebih dulu, inspeksi palpebra (termasuk eversi kelopak atas!), konjungtiva, kornea, COA (hifema/hipopion), & pupil' },
        { domain: 'PF & Penunjang', item: 'Melakukan tes Fluorescein + cahaya biru kobalt (menilai defek epitel & menyingkirkan kebocoran Seidel test + = perforasi!)' },
        { domain: 'Tatalaksana', item: 'Tetes anestesi topikal Pantokain 0,5% HANYA untuk pemeriksaan/tindakan → irigasi NaCl 0,9% / ekstraksi superfisial hati-hati dengan cotton bud steril (bila dalam/rust ring/perforasi → RUJUK Sp.M!)' },
        { domain: 'Tatalaksana', item: 'Meresepkan salep/tetes antibiotik topikal (Kloramfenikol/Levofloksasin) + artificial tears + analgetik oral; DILARANG meresepkan tetes anestesi topikal atau steroid untuk dibawa pulang!' },
        { domain: 'Komunikasi', item: 'Edukasi tidak mengucek mata, wajib pakai kacamata safety saat bekerja, kontrol 24 jam, & red flags (visus turun tajam, nyeri hebat, sekret purulen)' }
      ],
      redFlags: [
        'Meresepkan tetes anestesi topikal (Pantokain) dibawa pulang pasien (menyebabkan ulkus/perforasi kornea!)',
        'Memberikan tetes steroid pada defek epitel kornea atau menekan bola mata saat curiga trauma tembus'
      ]
    },
    {
      id: 'osce-bedah-fraktur-terbuka',
      dept: 'Bedah',
      title: 'Stasiun Bedah/Ortopedi — Fraktur Terbuka Cruris (Gustilo-Anderson) & Bidai',
      durationSec: 900,
      candidateBrief: 'Tn. J (29 th) mengalami kecelakaan sepeda motor 1 jam lalu dengan tungkai bawah kanan bengkok, nyeri hebat, dan luka terbuka 3 cm dengan ujung tulang terlihat. Lakukan Primary Survey ATLS, manajemen luka fraktur terbuka, & pembidaian melewati 2 sendi!',
      patientScript: 'Anda Tn. J, 29 th, sadar penuh GCS 15, airway clear, RR 22x/m, TD 112/72, N 104x/m. Tungkai kanan bawah tampak deformitas, luka terbuka 3 cm kotor sedang (Gustilo II), perdarahan merembes, pulsasi a. dorsalis pedis teraba kuat, sensibilitas & gerak jari kaki baik.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menilai mekanisme trauma, waktu kejadian (golden period debridemen <6 jam), status vaksinasi tetanus, & riwayat alergi obat' },
        { domain: 'PF & Penunjang', item: 'Memastikan Primary Survey ABCDE stabil terlebih dulu, lalu lakukan Look-Feel-Move + cek Status Neurovaskular Distal (NVD: pulsasi, CRT, motorik, sensorik) SEBELUM & SESUDAH pembidaian!' },
        { domain: 'Diagnosis', item: 'Menegakkan Fraktur Terbuka Cruris Dekstra (klasifikasi Gustilo-Anderson Grade II) dengan NVD distal intak' },
        { domain: 'Tatalaksana', item: 'Mengontrol perdarahan dengan balut tekan kasa steril lembab NaCl 0,9%, foto klinis luka sekali lalu tutup kasa steril (JANGAN mendorong tulang masuk kembali ke dalam luka!)' },
        { domain: 'Tatalaksana', item: 'Memberikan antibiotik IV dini (<1 jam: Cefazolin IV ± Gentamisin bila Grade III), profilaksis Tetanus (Td ± HTIG), analgetik IV, & memasang bidai melewati 2 sendi (lutut & pergelangan kaki)' },
        { domain: 'Komunikasi', item: 'Meminta foto X-ray Cruris AP/Lateral mencakup 2 sendi, edukasi puasa (NPO) persiapan debridemen/ORIF, & waspada 6P Sindrom Kompartemen' }
      ],
      redFlags: [
        'Mendorong fragmen tulang yang menonjol masuk kembali ke luka di IGD (kontaminasi osteomielitis berat!)',
        'Lupa memeriksa status neurovaskular distal (NVD) sebelum & sesudah pemasangan bidai'
      ]
    },
    {
      id: 'osce-psik-bunuh-diri',
      dept: 'Psikiatri',
      title: 'Stasiun Psikiatri — Evaluasi Risiko Bunuh Diri & Depresi Berat di IGD',
      durationSec: 900,
      candidateBrief: 'Nn. M (22 th, mahasiswi) diantar teman kos ke IGD setelah ditemukan menangis memegang pisau cutter di kamar dengan luka gores superfisial di pergelangan tangan. Lakukan wawancara empatik, penilaian risiko bunuh diri (SAD PERSONS), & rencana keamanan!',
      patientScript: 'Anda Nn. M, 22 th. Merasa putus asa sejak 2 bulan terakhir, tidak bisa tidur, tidak nafsu makan, merasa menjadi beban keluarga, dan mengaku sudah menulis surat perpisahan serta berniat mengakhiri hidup jika pulang ke kos sendirian.',
      checklist: [
        { domain: 'Komunikasi', item: 'Menjaga privasi, bersikap hangat, tidak menghakimi ("tidak menggurui/menyalahkan"), & memvalidasi penderitaan emosional pasien' },
        { domain: 'Anamnesis', item: 'Menanyakan secara langsung & spesifik: pikiran ingin mati, rencana konkret, akses alat/metode, niat saat ini, riwayat percobaan sebelumnya, & faktor pelindung' },
        { domain: 'PF & Penunjang', item: 'Melakukan pemeriksaan status mental ringkas (mood/afek, arus/isi pikir, halusinasi komando, tilikan) + memastikan luka fisik sudah dirawat aman' },
        { domain: 'Diagnosis', item: 'Menegakkan Episode Depresi Berat dengan Risiko Bunuh Diri Tinggi (kedaruratan psikiatri)' },
        { domain: 'Tatalaksana', item: 'Menetapkan indikasi RAWAT INAP Psikiatri + observasi ketat 1:1, menyingkirkan semua benda berbahaya dari sekitar pasien, & melibatkan keluarga/wali secara suportif' },
        { domain: 'Komunikasi', item: 'Menjelaskan rencana perawatan aman & terapi terpadu (farmakoterapi + psikoterapi) tanpa memulangkan pasien sendirian' }
      ],
      redFlags: [
        'Memulangkan pasien dengan rencana aktif bunuh diri & surat perpisahan untuk rawat jalan sendirian!',
        'Menghakimi pasien secara moral/religius atau takut menanyakan langsung ide bunuh diri'
      ]
    },
    {
      id: 'osce-ikm-klb',
      dept: 'IKM',
      title: 'Stasiun IKM — Investigasi KLB Keracunan Pangan & Penyuluhan Puskesmas',
      durationSec: 900,
      candidateBrief: 'Sebagai dokter Puskesmas, dalam 6 jam terakhir 24 warga satu RT datang dengan muntah hebat dan diare cair 3 jam setelah menyantap nasi kotak hajatan. Susun langkah investigasi KLB, hitung Attack Rate, identifikasi makanan tersangka, & rencana intervensi!',
      patientScript: 'Anda petugas surveilans membawa tabel 2×2: Ayam suwir dimakan 30 orang (22 sakit, AR 73%) vs tidak makan ayam 15 orang (2 sakit, AR 13%); Nasi putih dimakan 44 orang (24 sakit). Tidak ada demam tinggi, inkubasi sangat cepat 2–4 jam.',
      checklist: [
        { domain: 'Anamnesis', item: 'Memverifikasi diagnosis & menetapkan definisi kasus (gejala, waktu, tempat) serta mengonfirmasi status KLB (keracunan pangan mendadak)' },
        { domain: 'PF & Penunjang', item: 'Menghitung Attack Rate (AR) tiap jenis makanan & Risk Ratio (AR makan ayam 73% vs tidak 13% → tersangka utama Ayam Suwir!)' },
        { domain: 'Diagnosis', item: 'Mengidentifikasi pola kurva epidemik Point Source & menduga toksin bakteri inkubasi cepat (Staphylococcus aureus / Bacillus cereus: 1–6 jam)' },
        { domain: 'Tatalaksana', item: 'Menangani pasien segera (rehidrasi oral/IV sesuai derajat dehidrasi), mengambil sampel muntahan/sisa makanan untuk lab, & melapor 1×24 jam (W1/SKDR) ke Dinas Kesehatan' },
        { domain: 'Komunikasi', item: 'Memberikan edukasi keamanan pangan (5 Kunci Keamanan Pangan WHO: cuci tangan, pisahkan mentah-matang, masak matang, simpan suhu aman <5°C / >60°C, air bersih)' },
        { domain: 'Komunikasi', item: 'Menyusun rekomendasi pengawasan katering/penjamah makanan dan evaluasi pasca-KLB' }
      ],
      redFlags: [
        'Lupa melaporkan KLB ke Dinas Kesehatan dalam 24 jam (Form W1) atau tidak mengambil sampel makanan tersangka',
        'Salah menyimpulkan jenis sumber (propagated vs point source)'
      ]
    },
    {
      id: 'osce-ipd-asma',
      dept: 'IPD',
      title: 'Stasiun IPD — Asma Eksaserbasi Akut & Edukasi Inhaler GINA 2025',
      durationSec: 900,
      candidateBrief: 'Ny. S (28 th) datang ke IGD mengeluh sesak napas disertai bunyi mengi sejak 3 jam lalu setelah membersihkan gudang berdebu. Bicara masih bisa dalam frasa pendek, RR 28x/m, N 114x/m, SpO2 93%. Tentukan derajat eksaserbasi, tatalaksana 1 jam pertama, & edukasi pulang GINA 2025!',
      patientScript: 'Anda Ny. S, 28 th, riwayat asma sejak kecil, biasanya hanya pakai inhaler biru Salbutamol jika sesak (tidak punya inhaler pengontrol). Saat ini bicara terpenggal per frasa, duduk membungkuk, mengi ekspirasi menyeluruh, tanpa sianosis/silent chest.',
      checklist: [
        { domain: 'Anamnesis', item: 'Menggali pemicu, frekuensi serangan, riwayat rawat ICU/intubasi, & obat rutin (identifikasi over-reliance SABA tanpa ICS!)' },
        { domain: 'PF & Penunjang', item: 'Mengklasifikasikan derajat eksaserbasi (Ringan–Sedang vs Berat/Mengancam Nyawa: bicara per kata, RR >30, N >120, SpO2 <90%, silent chest!) + ukur APE/PEFR bila memungkinkan' },
        { domain: 'Tatalaksana', item: 'Memberikan O2 target SpO2 93–95% + Nebulisasi Salbutamol (2,5–5 mg) tiap 20 mnt (hingga 3× dalam 1 jam) ± Ipratropium Bromida bila berat' },
        { domain: 'Tatalaksana', item: 'Memberikan Kortikosteroid sistemik DINI (<1 jam: Prednison oral 40–50 mg atau Metilprednisolon/Hidrokortison IV bila tak bisa oral) untuk cegah relaps!' },
        { domain: 'Tatalaksana', item: 'Menyusun obat pulang sesuai GINA 2025: WAJIB mulai ICS-containing controller (mis. Budesonid/Formoterol MART atau Budesonid + Salbutamol) + Prednison oral 5–7 hari' },
        { domain: 'Komunikasi', item: 'Mendemonstrasikan teknik inhaler MDI yang benar (kocok → ekspirasi penuh → hirup dalam → tahan 10 dtk → kumur setelah ICS) & Asthma Action Plan' }
      ],
      redFlags: [
        'Memulangkan pasien hanya dengan SABA (Salbutamol) tunggal tanpa ICS controller (melanggar GINA 2025!)',
        'Memberikan sedatif pada pasien asma akut atau menunda kortikosteroid sistemik'
      ]
    }
  ];

  window.CLINED_COASS_DATA = {
    STASE_META,
    DEPARTMENTS,
    UNITS,
    PARTICIPATION_LEVELS,
    SKDI_4A_SKILLS,
    SBAR_SCENARIOS,
    FORNAS_META,
    FORNAS_DRUGS,
    RESEP_CASES,
    PENUNJANG_DRILLS,
    AGD_STEP_GUIDE,
    DDX_TREES,
    KIE_VISUALS,
    OSCE_STATIONS
  };
})();
