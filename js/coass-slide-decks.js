/* CLINED Goes to Co-Ass · Slide Master UKMPPD (Deck 16:9 Siap Belajar, Drill Soal & Cheat Sheet H-1)
   - Katalog terstruktur 40 Deck Kurikulum UKMPPD & Co-Ass (tersedia bertahap, saat ini 3 Deck inti IPD siap buka)
   - Built-in 16:9 Presentation Viewer berbasis PDF.js lokal (/vendor/pdfjs/pdf.min.mjs) dengan HiDPI canvas,
     navigasi keyboard (ArrowLeft/Right/Space/Esc), Quick Jump (Cover / Materi / Drill / Cheat Sheet H-1),
     Zoom (Fit / 125% / 150%), Fullscreen, & Unduh PDF untuk GoodNotes / iPad
   - Progress (halaman terakhir, tanda selesai, & bookmark) tersimpan dan sinkron lintas perangkat (clined_coass_slides_v1)
   Strict CSP: ZERO inline event handlers. Zero raw OS emojis. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 18, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const STORAGE_KEY = 'clined_coass_slides_v1';

  const CATEGORIES = [
    { id: 'ALL', label: 'Semua' },
    { id: 'READY', label: 'Siap Dibuka' },
    { id: 'IPD', label: 'Penyakit Dalam' },
    { id: 'BEDAH', label: 'Bedah & Anestesi' },
    { id: 'ANAK', label: 'Anak (IKA)' },
    { id: 'OBGYN', label: 'Obgyn' },
    { id: 'NEURO_PSIK', label: 'Neuro & Psikiatri' },
    { id: 'INDERA_KULIT', label: 'Mata, THT & Kulit' },
    { id: 'PRAKTIS', label: 'IKM, Forensik & OSCE' }
  ];

  const READY_DECKS = [
    {
      id: 'ipd-01',
      code: 'IPD-01',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Kardiologi 1',
      subtitle: 'EKG Dasar · SKA (STEMI/NSTEMI/UAP) · Gagal Jantung · Takiaritmia · Bradiaritmia & AV Blok · ACLS · Syok Kardiogenik',
      skdi: 'SKDI 3B – 4A',
      slides: 81,
      drills: 17,
      sizeLabel: '13,8 MB',
      pdfUrl: 'assets/coass/slides/ipd-01-kardiologi-1.pdf',
      downloadName: 'IPD-01_Kardiologi_1_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-01.jpg',
      guidelines: ['PERKI 2024', 'ESC 2024', 'AHA/ACC 2025'],
      topics: ['EKG Dasar & Axis', 'SKA / STEMI & Komplikasi', 'ADHF & HF', 'AFib / SVT / WPW / VT / VF', 'AV Blok 1–3', 'ACLS & Syok'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Drill Soal 1', page: 22 },
        { label: 'Cheat Sheet H-1', page: 80 }
      ],
      kw: 'kardiologi 1 jantung ekg ska stemi nstemi uap monaco gagal jantung adhf hfref aritmia afib svt vt vf torsades av blok bradiaritmia acls rosc syok kardiogenik perki esc aha'
    },
    {
      id: 'ipd-02',
      code: 'IPD-02',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Kardiologi 2',
      subtitle: 'Kelainan Katup · PJB · Endokarditis · Perikarditis & Miokarditis · Demam Rematik & PJR · Kardiomiopati · Hipertensi & Krisis HT · Vaskular & Ulkus Tungkai',
      skdi: 'SKDI 1 – 4A',
      slides: 84,
      drills: 18,
      sizeLabel: '11,8 MB',
      pdfUrl: 'assets/coass/slides/ipd-02-kardiologi-2.pdf',
      downloadName: 'IPD-02_Kardiologi_2_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-02.jpg',
      guidelines: ['ESC 2023–2025', 'AHA/ACC 2025', 'INASH'],
      topics: ['Katup & Murmur', 'PJB & Tet Spell', 'IE / Perikarditis / Tamponade', 'Demam Rematik', 'Hipertensi & Sekunder', 'Diseksi, PAD, DVT & Ulkus'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Drill Soal 1', page: 8 },
        { label: 'Cheat Sheet H-1', page: 83 }
      ],
      kw: 'kardiologi 2 katup murmur stenosis regurgitasi pjb asd vsd pda tof tga endokarditis duke perikarditis miokarditis demam rematik jones pjr kardiomiopati hipertensi krisis urgensi emergensi diseksi aorta aaa pad ali cli buerger raynaud dvt wells varises cvi ulkus tungkai'
    },
    {
      id: 'ipd-03',
      code: 'IPD-03',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Pulmonologi / Respirologi',
      subtitle: 'Spirometri & AGD · Asma (GINA 2025) · PPOK (GOLD 2026) · TB & TB-RO (BPaLM) · Pneumonia, H5N1 & COVID-19 · Bronkiektasis · Efusi Pleura · Pneumotoraks · Emboli · Abses · Pneumokoniosis · Ca Paru',
      skdi: 'SKDI 2 – 4A',
      slides: 83,
      drills: 17,
      sizeLabel: '13,7 MB',
      pdfUrl: 'assets/coass/slides/ipd-03-pulmonologi.pdf',
      downloadName: 'IPD-03_Pulmonologi_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-03.jpg',
      guidelines: ['GINA 2025', 'GOLD 2026', 'Kemenkes TB 2024–2025', 'ATLS 10th'],
      topics: ['Spirometri & AGD', 'Asma GINA 2025', 'PPOK GOLD 2026', 'TB, DIH & BPaLM', 'Pneumonia & H5N1', 'Efusi, Tension & Emboli', 'Abses, Kerja & Ca Paru'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (17 Soal)', page: 48 },
        { label: 'Cheat Sheet H-1', page: 82 }
      ],
      kw: 'pulmonologi respirologi paru spirometri agd asma gina 2025 ppok gold 2026 pink puffer blue bloater tb tbc tcm oat dih tb-ro bpalm tb-hiv pneumonia curb65 cap h5n1 covid bronkiektasis sputum 3 lapis honeycomb signet ring efusi pleura light criteria wsd triangle of safety pneumotoraks tension atelektasis emboli paru ctpa wells s1q3t3 abses paru klindamisin aspirasi benda asing pneumokoniosis silikosis asbestosis bisinosis ca paru tumor mediastinum timoma 4t numpul'
    },
    {
      id: 'ipd-04',
      code: 'IPD-04',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Gastroenterohepatologi (GEH) 1',
      subtitle: 'Rongga Mulut & Parotis · Akalasia & Boerhaave · Dispepsia & Gastritis · Ulkus Peptikum & H. pylori 2024 · GERD & Barrett · IBS Rome IV · IBD (UC vs Crohn) · Diare WHO & Disentri · Botulisme · Ca Kolorektal',
      skdi: 'SKDI 1 – 4A',
      slides: 82,
      drills: 17,
      sizeLabel: '10,3 MB',
      pdfUrl: 'assets/coass/slides/ipd-04-geh-1.pdf',
      downloadName: 'IPD-04_Gastroenterohepatologi_1_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-04.jpg',
      guidelines: ['Konsensus PGI 2024', 'ACG 2024', 'Rome IV', 'WHO Diarrhoea'],
      topics: ['Mulut & Esofagus', 'Dispepsia & Gastritis', 'Ulkus & H. pylori 2024', 'GERD & Barrett', 'IBS & IBD (UC vs Crohn)', 'Diare, Disentri & Kolera', 'Botulisme & Ca Kolorektal'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (17 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 81 }
      ],
      kw: 'gastroenterohepatologi geh 1 gastro saluran cerna kandidiasis oral leukoplakia parotitis mumps angina ludwig akalasia bird beak mallory weiss boerhaave dispepsia gastritis eps pds ulkus peptikum gaster duodenum forrest h pylori bqt vonoprazan gerd gerdq los angeles barrett ibs rome iv ibd kolitis ulseratif lead pipe pseudopolip p-anca crohn cobblestone string sign asca diare who rencana a b c alergi susu sapi intoleransi laktosa clinitest celiac disentri shigella amoeba entamoeba histolytica charcot leyden e coli etec ehec hus kolera vibrio keracunan makanan botulisme polip divertikulitis ca kolorektal apple core perforasi pneumoperitoneum'
    },
    {
      id: 'ipd-05',
      code: 'IPD-05',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Gastroenterohepatologi (GEH) 2',
      subtitle: 'PSCBA & PSCBB (Baveno VII & ACG 2023) · Ikterik · Hepatitis A–E, Serologi HBV, DIH & Reye · MASLD/AFLD · Abses Hepar · Sirosis, Asites/SAAG, SBP & Ensefalopati · Hepatoma · 4 Bilier · Pankreatitis (WATERFALL) & Ca Pankreas',
      skdi: 'SKDI 2 – 4A',
      slides: 87,
      drills: 20,
      sizeLabel: '11,6 MB',
      pdfUrl: 'assets/coass/slides/ipd-05-geh-2.pdf',
      downloadName: 'IPD-05_Gastroenterohepatologi_2_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-05.jpg',
      guidelines: ['Baveno VII', 'ACG 2023–2024', 'WHO HBV/HCV 2024', 'EASL MASLD', 'TG18'],
      topics: ['PSCBA & PSCBB', 'Ikterik & Hepatitis A–E', 'Serologi HBV & Reye', 'MASLD vs AFLD & Abses', 'Sirosis, SAAG, SBP & HE', 'Hepatoma & 4 Bilier', 'Pankreatitis & Ca Pankreas'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 46 },
        { label: 'Cheat Sheet H-1', page: 86 }
      ],
      kw: 'gastroenterohepatologi geh 2 hepatobilier pankreas pscba pscbb scba scbb baveno vii varises esofagus evl terlipressin octreotide forrest mallory weiss boerhaave acg 2023 divertikulosis ikterik jaundice hepatitis a b c d e serologi hbv window period hbig tenofovir daa dih sindrom reye masld nafld afld de ritis bright liver abses hepar amoeba piogenik ludwig sign anchovy paste sirosis sekasih child pugh asites saag spironolakton furosemid sbp pmn 250 hrs ensefalopati hepatikum west haven asterixis laktulosa rifaximin hepatoma hcc afp bclc kolelitiasis 4f koledokolitiasis kolesistitis murphy kolangitis charcot reynold ercp pankreatitis akut atlanta grey turner cullen lipase waterfall ca pankreas courvoisier trousseau virchow sister mary joseph ca 19-9 whipple'
    },
    {
      id: 'ipd-06',
      code: 'IPD-06',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Endokrinologi & Metabolik 1',
      subtitle: 'Diabetes Melitus Tipe 1 & 2 (PERKENI/ADA 2024–2025) · OHO & Insulin · KAD & KAD Euglikemik · HHS/SHH · Hipoglikemia & Insulinoma · Sindrom Metabolik · Obesitas & Dislipidemia',
      skdi: 'SKDI 2 – 4A',
      slides: 86,
      drills: 20,
      sizeLabel: '10,4 MB',
      pdfUrl: 'assets/coass/slides/ipd-06-endokrin-1.pdf',
      downloadName: 'IPD-06_Endokrinologi_Metabolik_1_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-06.jpg',
      guidelines: ['PERKENI 2024', 'ADA 2025', 'JBDS/ADA KAD 2024', 'ESC Lipid'],
      topics: ['Diagnosis DM & Prediabetes', 'OHO, SGLT2i & GLP-1 RA', 'Terapi Insulin & DM Gestasional', 'KAD, euDKA & HHS 2024', 'Hipoglikemia & Whipple', 'Sindrom Metabolik & Dislipidemia'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 45 },
        { label: 'Cheat Sheet H-1', page: 85 }
      ],
      kw: 'endokrinologi metabolik 1 diabetes melitus dm tipe 1 2 perkeni 2024 ada 2025 hba1c ttgo oho metformin sulfonilurea sglt2i glp1 insulin basal bolus kad dka eudka hhs shh hipoglikemia whipple insulinoma sindrom metabolik obesitas dislipidemia statin fibrat'
    },
    {
      id: 'ipd-07',
      code: 'IPD-07',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Endokrinologi & Metabolik 2',
      subtitle: 'Hipertiroid, Graves & Badai Tiroid (Burch-Wartofsky) · Hipotiroid & Koma Miksedema · Tiroiditis & Nodul · Sindrom Cushing · Insufisiensi Adrenal & Krisis Adrenal · Feokromositoma · Hipofisis, DI, SIADH & Paratiroid',
      skdi: 'SKDI 1 – 4A',
      slides: 86,
      drills: 20,
      sizeLabel: '10,9 MB',
      pdfUrl: 'assets/coass/slides/ipd-07-endokrin-2.pdf',
      downloadName: 'IPD-07_Endokrinologi_Metabolik_2_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-07.jpg',
      guidelines: ['ATA Thyroid', 'ESE/ES Adrenal 2024', 'Endocrine Society'],
      topics: ['Graves & Badai Tiroid', 'Hipotiroid & Miksedema', 'Tiroiditis & Nodul/Ca Tiroid', 'Cushing & Hiperaldosteron', 'Addison, Krisis Adrenal & Feo', 'Hipofisis, DI vs SIADH & Kalsium'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 45 },
        { label: 'Cheat Sheet H-1', page: 85 }
      ],
      kw: 'endokrinologi metabolik 2 tiroid hipertiroid graves ptu metimazol badai tiroid burch wartofsky hipotiroid hashimoto koma miksedema tiroiditis subakut de quervain nodul tiroid cushing dst addison insufisiensi adrenal krisis adrenal feokromositoma conn hiperaldosteronisme hipofisis prolaktinoma akromegali diabetes insipidus siadh hiperparatiroid hipoparatiroid chvostek trousseau'
    },
    {
      id: 'ipd-08',
      code: 'IPD-08',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Nefrologi & Hipertensi',
      subtitle: 'Urinalisis & Silinder · AKI (KDIGO & Pre/Intra/Post) · PGK/CKD (KDIGO 2024 G1–G5 & A1–A3) · Sindrom Nefrotik vs Nefritik · Glomerulonefritis · ISK Atas/Bawah · Batu Saluran Kemih · Gangguan Elektrolit & Asam-Basa',
      skdi: 'SKDI 2 – 4A',
      slides: 86,
      drills: 20,
      sizeLabel: '11,7 MB',
      pdfUrl: 'assets/coass/slides/ipd-08-nefrologi.pdf',
      downloadName: 'IPD-08_Nefrologi_Hipertensi_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-08.jpg',
      guidelines: ['KDIGO CKD 2024', 'KDIGO AKI/GN', 'EAU Urolithiasis', 'ESE Hyponatremia'],
      topics: ['Urinalisis & Silinder', 'AKI & Indikasi HD AEIOU', 'PGK KDIGO 2024 & CKD-MBD', 'Nefrotik vs Nefritik & GN', 'ISK & Batu Saluran Kemih', 'Na, K, Ca, Mg & Asam-Basa'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 45 },
        { label: 'Cheat Sheet H-1', page: 85 }
      ],
      kw: 'nefrologi ginjal hipertensi urinalisis silinder aki gagal ginjal akut prerenal atn ain kdigo 2024 pgk ckd egfr g1 g5 a1 a3 aeiou hd hemodialisis sindrom nefrotik nefritik gnaps iga nefropati lupus nefritis isk sistitis pielonefritis batu saluran kemih nefrolitiasis hiponatremia hipernatremia hipokalemia hiperkalemia rta asam basa winter anion gap'
    },
    {
      id: 'ipd-09',
      code: 'IPD-09',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Hematologi & Onkologi Medik',
      subtitle: 'Anemia Mikrositik (ADB, Talasemia, ACD, Sideroblastik) · Megaloblastik & Aplastik · Hemolitik (AIHA, G6PD, PNH) · Leukemia Akut/Kronik (ALL, AML, CLL, CML) · Limfoma & Mieloma · ITP, TTP, Hemofilia, vWD, DIC · Transfusi & Kegawatan Onkologi',
      skdi: 'SKDI 1 – 4A',
      slides: 86,
      drills: 20,
      sizeLabel: '13,2 MB',
      pdfUrl: 'assets/coass/slides/ipd-09-hom.pdf',
      downloadName: 'IPD-09_Hematologi_Onkologi_Medik_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-09.jpg',
      guidelines: ['WHO Hematolymphoid 5th', 'NCCN/ASH', 'ASCO/IDSA Febrile Neutropenia'],
      topics: ['Anemia Mikrositik & Mentzer', 'Megaloblastik, Aplastik & Hemolitik', 'AML, ALL, CML & CLL', 'Limfoma Hodgkin/NHL & MM', 'ITP, TTP/HUS, Hemofilia & DIC', 'Transfusi, TLS & Neutropenia Febril'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 45 },
        { label: 'Cheat Sheet H-1', page: 85 }
      ],
      kw: 'hematologi onkologi medik hom anemia defisiensi besi adb mentzer talasemia sideroblastik megaloblastik b12 folat aplastik hemolitik aiha g6pd heinz pnh leukemia aml auer rod all cml philadelphia bcr abl cll smudge cell limfoma hodgkin reed sternberg non hodgkin multiple myeloma crab itp ttp hus hemofilia vwd dic transfusi prc trali taco tumor lysis syndrome neutropenia febril'
    },
    {
      id: 'ipd-10',
      code: 'IPD-10',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Penyakit Tropik & Infeksi 1',
      subtitle: 'Demam Dengue, DBD & DSS (WHO 2009/2011) · Malaria (Kemenkes 2024: DHP, Primakuin, Artesunat IV) · Demam Tifoid · Leptospirosis & Weil · Chikungunya & Zika · Sepsis & Syok Septik (SSC 2021) · Filariasis & Infeksi Tropis Akut',
      skdi: 'SKDI 2 – 4A',
      slides: 87,
      drills: 20,
      sizeLabel: '15,9 MB',
      pdfUrl: 'assets/coass/slides/ipd-10-tropik-1.pdf',
      downloadName: 'IPD-10_Penyakit_Tropik_Infeksi_1_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-10.jpg',
      guidelines: ['WHO Dengue', 'Kemenkes Malaria 2024', 'SSC Sepsis 2021', 'PAPDI'],
      topics: ['Dengue, DBD & Cairan DSS', 'Malaria Falciparum–Knowlesi', 'Demam Tifoid & Komplikasi', 'Leptospirosis & Penyakit Weil', 'Chikungunya, Zika & Filariasis', 'Sepsis & Syok Septik SSC 2021'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 46 },
        { label: 'Cheat Sheet H-1', page: 86 }
      ],
      kw: 'penyakit tropik infeksi 1 dengue dbd dss ns1 igm igg cairan kristaloid koloid malaria falciparum vivax ovale malariae knowlesi dhp primakuin artesunat iv tifoid salmonella typhi widal tubex kloramfenikol seftriakson leptospirosis weil doksisiklin penisilin chikungunya zika filariasis wuchereria brugia dec sepsis syok septik ssc 2021 hour 1 bundle norepinefrin'
    },
    {
      id: 'ipd-11',
      code: 'IPD-11',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Penyakit Tropik & Infeksi 2',
      subtitle: 'HIV/AIDS, Stadium WHO, ARV TLD & Infeksi Oportunistik (TB, PCP, Tokso, Kriptokokus, CMV) · Rabies (VAR/SAR) · Tetanus · Helmintiasis (Nematoda, Trematoda, Cestoda) · Amoebiasis & Giardiasis · Antraks, Pes, Difteri & Mpox',
      skdi: 'SKDI 2 – 4A',
      slides: 86,
      drills: 20,
      sizeLabel: '18,3 MB',
      pdfUrl: 'assets/coass/slides/ipd-11-tropik-2.pdf',
      downloadName: 'IPD-11_Penyakit_Tropik_Infeksi_2_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-11.jpg',
      guidelines: ['WHO HIV 2023–2024', 'WHO Rabies/Mpox 2024', 'Kemenkes HIV/ARV', 'CDC'],
      topics: ['HIV/AIDS, CD4 & ARV TLD', 'OI: TB, PCP, Tokso & Kripto', 'Rabies (VAR/SAR) & Tetanus', 'Cacing Nematoda & Cestoda', 'Trematoda & Protozoa Usus', 'Antraks, Pes, Difteri & Mpox'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 45 },
        { label: 'Cheat Sheet H-1', page: 85 }
      ],
      kw: 'penyakit tropik infeksi 2 hiv aids stadium who cd4 arv tld tenofovir lamivudin dolutegravir infeksi oportunistik pcp kotrimoksazol toksoplasmosis kriptokokus amfoterisin b rabies var sar tetanus htig metronidazol cacingan helmintiasis askaris ankilostoma nekator trikuris oksiuris strongiloides taenia sistiserkosis skistosoma prazikuantel antraks difteri mpox'
    },
    {
      id: 'ipd-12',
      code: 'IPD-12',
      cat: 'IPD',
      dept: 'Ilmu Penyakit Dalam',
      title: 'Reumatologi & Alergi-Imunologi',
      subtitle: 'Pendekatan Artritis · Osteoartritis (OA) · Rheumatoid Arthritis (RA & DMARD) · Gout (ACR 2020) & Pseudogout · Spondiloartritis (AS, PsA, Reaktif) · SLE (EULAR/ACR) & APS · Skleroderma, Sjögren & Vaskulitis · Anafilaksis, Angioedema & Alergi Obat',
      skdi: 'SKDI 1 – 4A',
      slides: 86,
      drills: 20,
      sizeLabel: '12,4 MB',
      pdfUrl: 'assets/coass/slides/ipd-12-reumato.pdf',
      downloadName: 'IPD-12_Reumatologi_Alergi_Imunologi_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-12.jpg',
      guidelines: ['EULAR/ACR SLE & RA', 'ACR Gout 2020', 'IRA Reumatologi', 'WAO Anaphylaxis'],
      topics: ['Pendekatan Artritis & OA', 'Rheumatoid Arthritis & DMARD', 'Gout, Pseudogout & Septik', 'Spondiloartritis (AS/PsA/ReA)', 'SLE, APS, SSc & Vaskulitis', 'Anafilaksis, Urtikaria & Alergi Obat'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 45 },
        { label: 'Cheat Sheet H-1', page: 85 }
      ],
      kw: 'reumatologi alergi imunologi osteoartritis oa heberden bouchard kellgren lawrence rheumatoid arthritis ra anti ccp rf metotreksat gout asam urat kolkisin alopurinol febuksostat pseudogout cppd artritis septik spondiloartritis ankylosing bamboo spine psoriatik reaktif reiter sle lupus ana ds dna hidroksiklorokuin aps skleroderma crest sjogren vaskulitis kawasaki hsp anafilaksis epinefrin urtikaria angioedema sjs ten dress'
    },
    {
      id: 'bdh-01',
      code: 'BDH-01',
      cat: 'BEDAH',
      dept: 'Ilmu Bedah',
      title: 'Bedah Digestif & Akut Abdomen',
      subtitle: 'Akut Abdomen & Peritonitis · Apendisitis Akut (Alvarado) · Hernia Inguinalis/Femoralis/Strangulata · Ileus Obstruktif & Paralitik · Volvulus & Intususepsi · Hemoroid, Fisura, Fistula & Abses Perianal · Ca Kolorektal · Bedah Anak Kongenital (Atresia, Hirschsprung, HPS, Omfalokel/Gastroskisis)',
      skdi: 'SKDI 2 – 4A',
      slides: 88,
      drills: 20,
      sizeLabel: '26,1 MB',
      pdfUrl: 'assets/coass/slides/bdh-01-digestif.pdf',
      downloadName: 'BDH-01_Bedah_Digestif_Akut_Abdomen_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/bdh-01.jpg',
      guidelines: ['WSES Jerusalem/Bologna', 'Sjamsuhidajat', 'Sabiston Surgery'],
      topics: ['Akut Abdomen & Peritonitis', 'Apendisitis & Alvarado', 'Hernia & Strangulata', 'Ileus, Volvulus & Intususepsi', 'Anorektal & Ca Kolorektal', 'Bedah Anak Kongenital'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 87 }
      ],
      kw: 'bedah digestif akut abdomen peritonitis perforasi pneumoperitoneum apendisitis alvarado mcburney rovsing psoas obturator hernia inguinalis lateralis medialis femoralis inkarserata strangulata ileus obstruktif step ladder herring bone paralitik volvulus coffee bean intususepsi target sign doughnut red currant jelly hemoroid grade 1 4 fisura fistula goodsall abses perianal ca kolorektal atresia esofagus duodenum double bubble hirschsprung hps omfalokel gastroskisis'
    },
    {
      id: 'bdh-02',
      code: 'BDH-02',
      cat: 'BEDAH',
      dept: 'Ilmu Bedah',
      title: 'Bedah Trauma, ATLS & Luka Bakar',
      subtitle: 'ATLS 10th Primary Survey (X-ABCDE) & Syok Hemoragik I–IV · Trauma Toraks (6 Lethal & 6 Hidden) · Trauma Abdomen (FAST/DPL/NOM) & Pelvis · Trauma Kepala (EDH, SDH, SAH, Fraktur Basis) & Spinal · Luka Bakar (Rule of 9, Parkland, Inhalasi, Listrik/Kimia) · Manajemen Luka & Vaskular Trauma',
      skdi: 'SKDI 2 – 4A',
      slides: 88,
      drills: 20,
      sizeLabel: '25,9 MB',
      pdfUrl: 'assets/coass/slides/bdh-02-trauma.pdf',
      downloadName: 'BDH-02_Bedah_Trauma_ATLS_Luka_Bakar_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/bdh-02.jpg',
      guidelines: ['ATLS 10th Edition', 'ABA Burn Guidelines', 'BTF TBI', 'WSES Trauma'],
      topics: ['ATLS X-ABCDE & Syok I–IV', 'Trauma Toraks & WSD', 'Trauma Abdomen, FAST & Pelvis', 'EDH, SDH, SAH & Spinal', 'Luka Bakar & Rumus Parkland', 'Luka, Jahit & Trauma Vaskular'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 87 }
      ],
      kw: 'bedah trauma atls 10 primary survey abcde syok hemoragik kelas 1 4 trauma toraks tension pneumotoraks open hematotoraks masif flail chest tamponade jantung beck triad wsd trauma abdomen fast dpl pelvis open book cedera kepala gcs edh bikonveks sdh bulan sabit sah fraktur basis battle raccoon trauma spinal neurogenik luka bakar derajat rule of 9 parkland baxter inhalasi listrik kimia eskarotomi'
    },
    {
      id: 'bdh-03',
      code: 'BDH-03',
      cat: 'BEDAH',
      dept: 'Ilmu Bedah',
      title: 'Ortopedi & Traumatologi',
      subtitle: 'Prinsip Fraktur, Gustilo-Anderson & Salter-Harris · Sindrom Kompartemen (6P) & Fat Embolism · Fraktur Ekstremitas Atas (Colles, Smith, Monteggia, Galeazzi, Suprakondiler) · Dislokasi Bahu/Panggul/Lutut · Fraktur Pelvis, Femur, Tibia & Ankle · Cedera Ligamen (ACL/Meniskus/Achilles) · Osteomielitis, Spondilitis TB & Tumor Tulang',
      skdi: 'SKDI 1 – 4A',
      slides: 89,
      drills: 20,
      sizeLabel: '31,6 MB',
      pdfUrl: 'assets/coass/slides/bdh-03-ortopedi.pdf',
      downloadName: 'BDH-03_Ortopedi_Traumatologi_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/bdh-03.jpg',
      guidelines: ['ATLS/AO Trauma', 'BOAST Open Fracture', 'Orthobullets'],
      topics: ['Fraktur, Gustilo & Salter-Harris', 'Sindrom Kompartemen & FES', 'Colles, Smith, Monteggia, Galeazzi', 'Dislokasi Bahu, Panggul & CTEV/DDH', 'ACL, Meniskus, CTS & Tendinitis', 'Osteomielitis, Pott & Tumor Tulang'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 48 },
        { label: 'Cheat Sheet H-1', page: 88 }
      ],
      kw: 'ortopedi traumatologi tulang fraktur terbuka gustilo anderson salter harris sindrom kompartemen 6p fasiotomi fat embolism colles dinner fork smith monteggia galeazzi suprakondiler humerus boxer scaphoid dislokasi bahu panggul posterior anterior ctev clubfoot ddh ortolani barlow acl lachman mcmurray achilles thompson osteomielitis involukrum sekuestrum spondilitis tb pott gibbus osteosarkoma sunburst codman ewing onion skin giant cell soap bubble'
    },
    {
      id: 'bdh-04',
      code: 'BDH-04',
      cat: 'BEDAH',
      dept: 'Ilmu Bedah',
      title: 'Urologi & Bedah Onkologi/Plastik',
      subtitle: 'BPH (IPSS), Retensi Urin & Ca Prostat · Batu Saluran Kemih · Akut Skrotum (Torsio Testis vs Epididimo-orkitis), Varikokel, Hidrokel, Fimosis & Parafimosis · Hipospadia, UDT & Priapismus · Trauma Ginjal, Buli & Uretra · Tumor Mammae (FAM, Filodes, Ca Mammae NCCN) · Bibir Sumbing, Kista & Bedah Plastik',
      skdi: 'SKDI 1 – 4A',
      slides: 88,
      drills: 20,
      sizeLabel: '17,7 MB',
      pdfUrl: 'assets/coass/slides/bdh-04-urologi-onko.pdf',
      downloadName: 'BDH-04_Urologi_Bedah_Onkologi_Plastik_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/bdh-04.jpg',
      guidelines: ['IAUI/EAU Urology', 'NCCN Breast 2024–2025', 'ATLS Urotrauma'],
      topics: ['BPH, Retensi & Ca Prostat', 'Torsio Testis, Varikokel & Hidrokel', 'Fimosis, Hipospadia & Priapismus', 'Trauma Ginjal, Buli & Uretra', 'FAM, Mastitis & Ca Mammae', 'Labioschisis, Lipoma & Bedah Plastik'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 87 }
      ],
      kw: 'urologi bedah onkologi plastik bph ipss tamsulosin finasterid retensi urin sistostomi ca prostat psa batu saluran kemih torsio testis phren sign kremaster epididimitis varikokel bag of worms hidrokel transiluminasi fimosis parafimosis hipospadia udt kriptorkismus priapismus trauma ginjal buli uretra butterfly hematoma fam fibroadenoma filodes mastitis ca mammae birads peau d orange labioschisis palatoschisis rule of ten lipoma ateroma kista dermoid ganglion'
    },
    {
      id: 'ane-01',
      code: 'ANE-01',
      cat: 'BEDAH',
      dept: 'Anestesiologi & ICU',
      title: 'Anestesi, Airway & Kegawatdaruratan ICU',
      subtitle: 'Evaluasi Pra-Anestesi, ASA I–VI & Puasa · Airway Dasar, ETT, RSI 7P & DAS 2025 · Obat Anestesi Umum/Regional, MH & LAST · Gagal Napas, ARDS Global 2024 & Ventilator · Cairan, Elektrolit Kritis, AGD & MTP · Syok, Sepsis & Vasopresor · ACLS, Post-ROSC AHA 2025 & MBO · Toksikologi & 16 Antidotum Emas',
      skdi: 'SKDI 2 – 4A',
      slides: 88,
      drills: 20,
      sizeLabel: '15,6 MB',
      pdfUrl: 'assets/coass/slides/ane-01-anestesi-icu.pdf',
      downloadName: 'ANE-01_Anestesi_Airway_Kegawatdaruratan_ICU_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ane-01.jpg',
      guidelines: ['DAS 2025', 'AHA ACLS/Post-ROSC 2025', 'Global ARDS 2024', 'SSC 2021', 'Dart APAP 2023'],
      topics: ['ASA I–VI, Puasa & LEMON', 'Airway, ETT, RSI 7P & DAS 2025', 'Anestesi Umum/Spinal, MH & LAST', 'Gagal Napas, ARDS & Ventilator', 'Cairan, Syok, ACLS & MBO', 'Toksidrom, Snakebite & 16 Antidotum'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 87 }
      ],
      kw: 'anestesi airway icu kegawatdaruratan asa puasa mallampati lemon intubasi ett rsi 7p das 2025 cico krikotirotomi lma propofol ketamin etomidat rokuronium suksinilkolin malignant hyperthermia dantrolen anestesi spinal epidural pdph last intralipid aldrete bromage gagal napas ards global 2024 ventilator peep terapi cairan holliday segar syok vasopresor norepinefrin acls post rosc aha 2025 mati batang otak toksikologi toksidrom organofosfat atropin parasetamol nac metanol sianida karbon monoksida opioid nalokson snakebite sabu antidotum'
    },
    {
      id: 'ika-01',
      code: 'IKA-01',
      cat: 'ANAK',
      dept: 'Ilmu Kesehatan Anak',
      title: 'Neonatologi & Perinatologi',
      subtitle: 'Transisi & 10 Asuhan BBL · Resusitasi Neonatus (IDAI 2022 & Update AHA 2025) · APGAR, New Ballard, Lubchenco & BBLR/PMK · Asfiksia, HIE (Sarnat) & Trauma Lahir · Gawat Napas (Downes, HMD, TTN, MAS, BPD, CDH) · Ikterus, ABO/Rh, Kernikterus & Atresia Bilier · Sepsis, Tetanus, Omfalitis & Oftalmia · Hipoglikemia GIR, SHK, NEC, VKDB · TORCH & Trisomi',
      skdi: 'SKDI 1 – 4A',
      slides: 88,
      drills: 20,
      sizeLabel: '13,6 MB',
      pdfUrl: 'assets/coass/slides/ika-01-neonatologi.pdf',
      downloadName: 'IKA-01_Neonatologi_Perinatologi_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ika-01.jpg',
      guidelines: ['Alur Resusitasi IDAI 2022', 'AHA NRP 2025', 'AAP Hyperbilirubinemia 2022', 'PPM IDAI'],
      topics: ['10 Asuhan BBL & Skrining SHK', 'Resusitasi IDAI 2022 & AHA 2025', 'APGAR, Ballard, BBLR & PMK', 'HIE Sarnat, Trauma Lahir & Kejang', 'Downes, HMD, TTN, MAS & CDH', 'Ikterus, ABO/Rh & Atresia Bilier', 'Sepsis, Tetanus, NEC & TORCH'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 87 }
      ],
      kw: 'ika 1 anak neonatologi perinatologi bbl asuhan esensial vit k1 hb0 shk cchd resusitasi neonatus idai 2022 aha 2025 golden minute haikal vtp sribta mr sopa cpap kompresi 3:1 epinefrin apgar ballard lubchenco bblr pmk kmc rop ivh asfiksia hie sarnat hipotermia terapeutik caput sefalhematoma subgaleal erb klumpke kejang neonatus fenobarbital downes silverman hmd rds surfaktan ttn mas bpd pphn cdh bochdalek ikterus kramer breastfeeding breastmilk abo rhesus coombs rhogam fototerapi transfusi tukar kernikterus atresia bilier kasai sepsis eos los tetanus neonatorum htig omfalitis oftalmia gonore klamidia hipoglikemia gir hipotiroid kongenital quebec nec pneumatosis vkdb torch toksoplasma sabin rubella gregg cmv periventrikular sifilis hsv down edwards patau spina bifida'
    },
    {
      id: 'ika-02',
      code: 'IKA-02',
      cat: 'ANAK',
      dept: 'Ilmu Kesehatan Anak',
      title: 'Tumbuh Kembang, Gizi & Imunisasi IDAI',
      subtitle: 'Antropometri WHO/CDC, Permenkes 2020, Waterlow & PTG · Stunting PNPK 2022, PKMK, ANP & MPASI · Marasmus, Kwashiorkor & 10 Langkah Gizi Buruk WHO (ReSoMal, F-75/F-100) · Vitamin A, Riketsia & Besi · SDIDTK (KPSP, Denver II, M-CHAT-R, GPPH, KMPE) · Jadwal Imunisasi IDAI 2024, BCG Khusus, Catch-Up & KIPI · Tanner, Pubertas Prekoks/Delayed, Dwarfisme, CAH & ASS',
      skdi: 'SKDI 1 – 4A',
      slides: 88,
      drills: 20,
      sizeLabel: '11,7 MB',
      pdfUrl: 'assets/coass/slides/ika-02-tumbang-gizi-imunisasi.pdf',
      downloadName: 'IKA-02_Tumbuh_Kembang_Gizi_Imunisasi_IDAI_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ika-02.jpg',
      guidelines: ['Jadwal Imunisasi IDAI 2024', 'PNPK Stunting 2022', 'SDIDTK Kemenkes 2022', 'Permenkes 2/2020', 'WHO Gizi Buruk'],
      topics: ['WHO/CDC, Waterlow & PTG', 'Stunting PNPK 2022 & PKMK', '10 Langkah Gizi Buruk (F-75/100)', 'Vit A, Riketsia & Besi IDAI', 'KPSP, Denver II, M-CHAT-R & GPPH', 'Imunisasi IDAI 2024 & KIPI', 'Tanner, Pubertas, CAH & ASS'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 47 },
        { label: 'Cheat Sheet H-1', page: 87 }
      ],
      kw: 'ika 2 anak tumbuh kembang gizi imunisasi idai 2024 antropometri who cdc z-score permenkes 2020 waterlow rda ptg short stature obesitas stunting pnpk 2022 pkmk asi mpasi intoleransi laktosa alergi susu sapi ass ehf aaf marasmus kwashiorkor 10 langkah gizi buruk resomal f75 f100 refeeding vitamin a bitot kapsul biru merah riketsia rickets besi profilaksis scurvy milestone kpsp denver ii tdd tdl m-chat-r autisme asd gpph adhd conners kmpe speech delay cerebral palsy vaksin live inactivated cold chain vvm bcg hiv tb hb0 opv ipv dtp pcv rotavirus mr mmr varisela influenza qdenga hpv catch-up kipi anafilaksis tanner pubertas prekoks leuprolid delayed kallmann dwarfisme kretinisme akondroplasia gigantisme akromegali cah 21-hidroksilase kms kbm'
    }
  ];

  const ROADMAP_UPCOMING = [
    { code: 'IKA-03', cat: 'ANAK', title: 'Infeksi Tropik & Respirologi Anak', topics: 'Dengue Anak, Campak/Rubella, Difteri, Pertusis, TB Anak 2024, Pneumonia, Asma, Bronkiolitis & Croup' },
    { code: 'IKA-04', cat: 'ANAK', title: 'Gastro, Nefro, Neuro & Hemato Anak', topics: 'Diare Dehidrasi WHO, Kejang Demam, Meningitis, SN/GNAPS, ISK Anak & Anemia Anak' },
    { code: 'OBG-01', cat: 'OBGYN', title: 'Obstetri Fisiologis & ANC Terpadu', topics: 'Diagnosis Kehamilan, Leopold, Partograf, Persalinan Normal & Nifas/Laktasi' },
    { code: 'OBG-02', cat: 'OBGYN', title: 'Komplikasi Kehamilan & Perdarahan', topics: 'Abortus, KET, Mola, Plasenta Previa, Solusio, Preeklamsia/Eklamsia & KPD' },
    { code: 'OBG-03', cat: 'OBGYN', title: 'Kegawatdaruratan Persalinan & HPP', topics: 'Distosia Bahu, Ruptur Uteri, Atonia Uteri (E-MOTIVE), Sepsis Puerperalis & Inversio' },
    { code: 'OBG-04', cat: 'OBGYN', title: 'Ginekologi & Keluarga Berencana', topics: 'Mioma, Kista/PCOS, Endometriosis, Ca Serviks, IMS Ginekologi & Kontrasepsi' },
    { code: 'NEU-01', cat: 'NEURO_PSIK', title: 'Neurologi 1: Stroke, Kesadaran & Infeksi SSP', topics: 'Stroke Iskemik/Hemoragik, Meningitis, Ensefalitis, Abses Otak & Cedera Kepala' },
    { code: 'NEU-02', cat: 'NEURO_PSIK', title: 'Neurologi 2: Kejang, Nyeri Kepala & Tepi', topics: 'Epilepsi/Status Epileptikus, Migren/TTH/Cluster, Vertigo, Bell Palsy, GBS, MG & HNP' },
    { code: 'PSI-01', cat: 'NEURO_PSIK', title: 'Psikiatri 1: Psikotik, Mood & Organik', topics: 'Skizofrenia, Psikotik Akut, Bipolar, Depresi, Delirium, Demensia & NAPZA' },
    { code: 'PSI-02', cat: 'NEURO_PSIK', title: 'Psikiatri 2: Cemas, Somatoform & Psikofarmaka', topics: 'GAD, Panik, OCD, PTSD, Gangguan Tidur/Makan, Psikiatri Anak & Efek Samping EPS' },
    { code: 'MAT-01', cat: 'INDERA_KULIT', title: 'Oftalmologi 1: Mata Merah & Infeksi', topics: 'Konjungtivitis, Keratitis, Uveitis, Glaukoma Akut, Trauma Kimia & Kelopak Mata' },
    { code: 'MAT-02', cat: 'INDERA_KULIT', title: 'Oftalmologi 2: Mata Tenang & Refraksi', topics: 'Kelainan Refraksi, Katarak, Retinopati DM/HT, Ablasio Retina, CRAO & Papiledema' },
    { code: 'THT-01', cat: 'INDERA_KULIT', title: 'THT-KL 1: Otologi & Audiologi', topics: 'Otitis Eksterna, OMA, OMSK, Serumen, Kolesteatoma, Tes Garpu Tala & BPPV/Meniere' },
    { code: 'THT-02', cat: 'INDERA_KULIT', title: 'THT-KL 2: Rinologi, Laring & Faring', topics: 'Rinitis, Rinosinusitis (EPOS), Epistaksis, Tonsilofaringitis, Abses Peritonsil & KNF' },
    { code: 'KUL-01', cat: 'INDERA_KULIT', title: 'Dermatologi: Infeksi, Alergi & Eritroskuamosa', topics: 'Pioderma, Mikosis, Skabies, Herpes, Dermatitis, Psoriasis, Akne & SJS/TEN' },
    { code: 'KUL-02', cat: 'INDERA_KULIT', title: 'Venereologi (IMS) & Lepra (Kusta)', topics: 'Uretritis GO/Non-GO, Sifilis, Ulkus Mole, Kondiloma, BV/Kandidiasis & Kusta PB/MB' },
    { code: 'IKM-01', cat: 'PRAKTIS', title: 'IKM, Epidemiologi, Biostatistik & BPJS', topics: 'Desain Studi, OR/RR/Sensitivitas, Uji Hipotesis, KLB, Posyandu & Sistem JKN' },
    { code: 'FOR-01', cat: 'PRAKTIS', title: 'Forensik, Medikolegal & Bioetika', topics: 'Visum et Repertum, Traumatologi, Tanatologi, Asfiksia, UU 17/2023 & 4 Kaidah Etik' },
    { code: 'RAD-01', cat: 'PRAKTIS', title: 'Radiologi Praktis UKMPPD', topics: 'Chest X-Ray, BNO 3 Posisi, CT Kepala Trauma/Stroke & Radiologi Muskuloskeletal' },
    { code: 'OSC-01', cat: 'PRAKTIS', title: 'Master OSCE 12 Stasion & Penulisan Resep', topics: 'Anamnesis, PF Cepat, Prosedur SKDI 4A, KIE & Penulisan Resep Rasional' },
    { code: 'TRK-01', cat: 'PRAKTIS', title: 'Tryout Integrasi & Bank Jebakan UKMPPD', topics: 'Kumpulan Kata Kunci Patognomonik, Skor Klinis & Eliminasi Cepat 1 Menit/Soal' }
  ];

  const TOTAL_CURRICULUM = READY_DECKS.length + ROADMAP_UPCOMING.length;

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          progress: raw.progress && typeof raw.progress === 'object' ? raw.progress : {},
          updatedAt: Number(raw.updatedAt) || 0
        };
      }
    } catch {}
    return { progress: {}, updatedAt: 0 };
  }

  function saveStore(st) {
    try {
      st.updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
      (window.CLINED_ONLINE_SYNC?.markDirty || window.CLINED_ONLINE_SYNC?.schedulePush)?.();
    } catch {}
  }

  function getDeckProg(deckId) {
    const st = readStore();
    const p = st.progress[deckId];
    return p && typeof p === 'object'
      ? { lastPage: Math.max(1, Number(p.lastPage) || 1), completed: Boolean(p.completed), bookmarked: Boolean(p.bookmarked), lastOpenedAt: Number(p.lastOpenedAt) || 0 }
      : { lastPage: 1, completed: false, bookmarked: false, lastOpenedAt: 0 };
  }

  function patchDeckProg(deckId, patch) {
    const st = readStore();
    const cur = getDeckProg(deckId);
    st.progress[deckId] = { ...cur, ...patch, lastOpenedAt: Date.now() };
    saveStore(st);
    return st.progress[deckId];
  }

  const ui = {
    cat: 'ALL',
    query: '',
    onlyBookmarked: false,
    showRoadmap: false,
    focusDeckId: null
  };

  /* ── Built-in 16:9 Presentation Viewer (PDF.js) ─────────────────────── */
  let viewerState = null;

  function closeViewer(rerender) {
    if (!viewerState) return;
    const vs = viewerState;
    viewerState = null;
    try { document.removeEventListener('keydown', vs.onKeyDown); } catch {}
    try { window.removeEventListener('resize', vs.onResize); } catch {}
    try { vs.renderTask?.cancel?.(); } catch {}
    try { vs.pdfDoc?.destroy?.(); } catch {}
    try { vs.modal?.remove?.(); } catch {}
    try { document.body.classList.remove('coass-sd-modal-open'); } catch {}
    if (typeof rerender === 'function') rerender();
  }

  async function openDeckViewer(deckId, startPage, rerender) {
    const deck = READY_DECKS.find(d => d.id === deckId);
    if (!deck) return;
    closeViewer();

    const saved = getDeckProg(deck.id);
    let pageNum = Math.min(deck.slides, Math.max(1, Number(startPage) || saved.lastPage || 1));
    let zoomMode = 'fit'; // 'fit' | 1.25 | 1.5
    let pdfDoc = null;
    let renderTask = null;
    let renderSeq = 0;

    const modal = document.createElement('div');
    modal.id = 'coassSlideDeckModal';
    modal.className = 'coass-sd-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', `${deck.code} ${deck.title}`);

    const jumpsHtml = (deck.quickJumps || []).map(j =>
      `<button type="button" class="coass-sd-jump-chip" data-sd-jump="${j.page}">${esc(j.label)}</button>`
    ).join('');

    modal.innerHTML = `
      <div class="coass-sd-modal-card">
        <div class="coass-sd-viewer-top">
          <div class="coass-sd-viewer-title">
            <span class="coass-badge coass-badge-green">${esc(deck.code)}</span>
            <div>
              <h3>${esc(deck.title)}</h3>
              <small>${esc(deck.dept)} &middot; ${deck.slides} Slide 16:9 &middot; ${esc(deck.skdi)}</small>
            </div>
          </div>
          <div class="coass-sd-viewer-actions">
            <button type="button" class="coass-btn coass-btn-sm ${saved.completed ? 'coass-btn-green' : 'coass-btn-ghost'}" id="coassSdDoneBtn">
              ${duo('check-circle', 14, 'coass-ico coass-ico-sm')} <span id="coassSdDoneLbl">${saved.completed ? 'Sudah Dipelajari' : 'Tandai Selesai'}</span>
            </button>
            <a class="coass-btn coass-btn-ghost coass-btn-sm" href="${esc(deck.pdfUrl)}" download="${esc(deck.downloadName)}" target="_blank" rel="noopener">
              ${duo('document-pdf', 14, 'coass-ico coass-ico-sm')} Unduh PDF
            </a>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" id="coassSdFsBtn" title="Layar Penuh">Layar Penuh</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-sd-close aria-label="Tutup">✕ Tutup</button>
          </div>
        </div>

        <div class="coass-sd-viewer-toolbar">
          <div class="coass-sd-jumps">${jumpsHtml}</div>
          <div class="coass-sd-zoom-group">
            <button type="button" class="coass-sd-zoom-btn is-active" data-sd-zoom="fit">Fit 16:9</button>
            <button type="button" class="coass-sd-zoom-btn" data-sd-zoom="1.25">125%</button>
            <button type="button" class="coass-sd-zoom-btn" data-sd-zoom="1.5">150%</button>
          </div>
        </div>

        <div class="coass-sd-stage" id="coassSdStage">
          <div class="coass-sd-loading" id="coassSdLoading">
            <div class="coass-sd-spinner"></div>
            <span id="coassSdLoadingTxt">Memuat slide 16:9...</span>
          </div>
          <div class="coass-sd-canvas-shell" id="coassSdCanvasShell" hidden>
            <canvas id="coassSdCanvas"></canvas>
          </div>
        </div>

        <div class="coass-sd-viewer-bar">
          <button type="button" class="coass-btn coass-btn-sm" id="coassSdPrev" disabled>&lsaquo; Sebelumnya</button>
          <div class="coass-sd-page-ctrl">
            <span class="coass-sd-page-lbl">Slide</span>
            <input type="number" id="coassSdPageInput" class="coass-sd-page-input" min="1" max="${deck.slides}" value="${pageNum}" aria-label="Nomor slide">
            <span class="coass-sd-page-total">/ <b id="coassSdTotal">${deck.slides}</b></span>
          </div>
          <div class="coass-sd-prog-track" aria-hidden="true"><div class="coass-sd-prog-fill" id="coassSdProgFill"></div></div>
          <button type="button" class="coass-btn coass-btn-sm" id="coassSdNext" disabled>Berikutnya &rsaquo;</button>
        </div>
      </div>`;

    document.body.appendChild(modal);
    document.body.classList.add('coass-sd-modal-open');

    const card = modal.querySelector('.coass-sd-modal-card');
    const stage = modal.querySelector('#coassSdStage');
    const loading = modal.querySelector('#coassSdLoading');
    const loadingTxt = modal.querySelector('#coassSdLoadingTxt');
    const shell = modal.querySelector('#coassSdCanvasShell');
    const canvas = modal.querySelector('#coassSdCanvas');
    const prevBtn = modal.querySelector('#coassSdPrev');
    const nextBtn = modal.querySelector('#coassSdNext');
    const pageInput = modal.querySelector('#coassSdPageInput');
    const totalEl = modal.querySelector('#coassSdTotal');
    const progFill = modal.querySelector('#coassSdProgFill');
    const doneBtn = modal.querySelector('#coassSdDoneBtn');
    const doneLbl = modal.querySelector('#coassSdDoneLbl');
    const fsBtn = modal.querySelector('#coassSdFsBtn');

    function syncControls() {
      const total = pdfDoc ? pdfDoc.numPages : deck.slides;
      if (totalEl) totalEl.textContent = String(total);
      if (pageInput) {
        pageInput.max = String(total);
        pageInput.value = String(pageNum);
      }
      if (prevBtn) prevBtn.disabled = !pdfDoc || pageNum <= 1;
      if (nextBtn) nextBtn.disabled = !pdfDoc || pageNum >= total;
      if (progFill) progFill.style.width = `${Math.round((pageNum / Math.max(1, total)) * 100)}%`;
      modal.querySelectorAll('[data-sd-jump]').forEach(el => {
        el.classList.toggle('is-active', Number(el.dataset.sdJump) === pageNum);
      });
      modal.querySelectorAll('[data-sd-zoom]').forEach(el => {
        el.classList.toggle('is-active', String(el.dataset.sdZoom) === String(zoomMode));
      });
    }

    async function renderSlide(n) {
      if (!pdfDoc) return;
      const total = pdfDoc.numPages;
      pageNum = Math.min(total, Math.max(1, Number(n) || 1));
      const mySeq = ++renderSeq;
      syncControls();
      const autoDone = pageNum >= total ? true : undefined;
      const curProg = patchDeckProg(deck.id, autoDone ? { lastPage: pageNum, completed: true } : { lastPage: pageNum });
      if (doneBtn && doneLbl) {
        doneBtn.classList.toggle('coass-btn-green', curProg.completed);
        doneBtn.classList.toggle('coass-btn-ghost', !curProg.completed);
        doneLbl.textContent = curProg.completed ? 'Sudah Dipelajari' : 'Tandai Selesai';
      }

      try { renderTask?.cancel?.(); } catch {}
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (mySeq !== renderSeq || !viewerState) return;
        const baseVp = page.getViewport({ scale: 1 });
        const availW = Math.max(300, (stage?.clientWidth || 960) - 28);
        const availH = Math.max(220, (stage?.clientHeight || 540) - 24);
        const fitScale = Math.min(availW / baseVp.width, availH / baseVp.height);
        const cssScale = zoomMode === 'fit' ? fitScale : fitScale * Number(zoomMode);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.round(baseVp.width * cssScale);
        const cssH = Math.round(baseVp.height * cssScale);
        const viewport = page.getViewport({ scale: cssScale * dpr });

        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        shell.hidden = false;
        loading.hidden = true;

        const ctx = canvas.getContext('2d', { alpha: false });
        renderTask = page.render({ canvasContext: ctx, viewport });
        if (viewerState) viewerState.renderTask = renderTask;
        await renderTask.promise;
        if (mySeq === renderSeq && stage && zoomMode === 'fit') {
          stage.scrollTop = 0;
          stage.scrollLeft = 0;
        }
      } catch (err) {
        if (err && err.name === 'RenderingCancelledException') return;
        if (mySeq === renderSeq && loading && loadingTxt) {
          loading.hidden = false;
          loadingTxt.textContent = `Gagal merender slide ${pageNum}: ${err?.message || 'Coba muat ulang'}`;
        }
      }
    }

    let resizeTimer = null;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (pdfDoc && viewerState) renderSlide(pageNum); }, 140);
    };

    const onKeyDown = e => {
      if (!viewerState) return;
      if (document.activeElement === pageInput) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        } else {
          closeViewer(rerender);
        }
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        if (pdfDoc && pageNum < pdfDoc.numPages) renderSlide(pageNum + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (pdfDoc && pageNum > 1) renderSlide(pageNum - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (pdfDoc) renderSlide(1);
      } else if (e.key === 'End') {
        e.preventDefault();
        if (pdfDoc) renderSlide(pdfDoc.numPages);
      }
    };

    viewerState = { modal, pdfDoc: null, renderTask: null, onKeyDown, onResize };
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-sd-close]')) {
        closeViewer(rerender);
        return;
      }
      const jump = e.target.closest('[data-sd-jump]');
      if (jump) {
        renderSlide(Number(jump.dataset.sdJump));
        return;
      }
      const zm = e.target.closest('[data-sd-zoom]');
      if (zm) {
        zoomMode = zm.dataset.sdZoom === 'fit' ? 'fit' : Number(zm.dataset.sdZoom);
        renderSlide(pageNum);
      }
    });

    prevBtn?.addEventListener('click', () => { if (pdfDoc && pageNum > 1) renderSlide(pageNum - 1); });
    nextBtn?.addEventListener('click', () => { if (pdfDoc && pageNum < pdfDoc.numPages) renderSlide(pageNum + 1); });
    pageInput?.addEventListener('change', () => renderSlide(Number(pageInput.value)));
    pageInput?.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        renderSlide(Number(pageInput.value));
        pageInput.blur();
      }
    });

    doneBtn?.addEventListener('click', () => {
      const cur = getDeckProg(deck.id);
      const next = patchDeckProg(deck.id, { completed: !cur.completed });
      doneBtn.classList.toggle('coass-btn-green', next.completed);
      doneBtn.classList.toggle('coass-btn-ghost', !next.completed);
      doneLbl.textContent = next.completed ? 'Sudah Dipelajari' : 'Tandai Selesai';
      window.showToast?.(next.completed ? `${deck.code} ditandai selesai dipelajari!` : `Tanda selesai ${deck.code} dibatalkan.`);
    });

    fsBtn?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        card?.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    try {
      const pdfjsLib = await import('/vendor/pdfjs/pdf.min.mjs');
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const loadingTask = pdfjsLib.getDocument({
        url: deck.pdfUrl,
        disableAutoFetch: true,
        disableStream: false
      });
      loadingTask.onProgress = prog => {
        if (!loadingTxt || !prog?.total) return;
        const pct = Math.min(100, Math.round((prog.loaded / prog.total) * 100));
        loadingTxt.textContent = `Memuat ${deck.code} (${pct}%)...`;
      };
      pdfDoc = await loadingTask.promise;
      if (!viewerState) { pdfDoc.destroy?.(); return; }
      viewerState.pdfDoc = pdfDoc;
      await renderSlide(pageNum);
    } catch (err) {
      if (loading && loadingTxt) {
        loading.hidden = false;
        loadingTxt.innerHTML = `Gagal membuka pratinjau slide (${esc(err?.message || 'jaringan terputus')}). <a class="coass-btn coass-btn-sm" href="${esc(deck.pdfUrl)}" target="_blank" rel="noopener">Buka PDF Langsung</a>`;
      }
    }
  }

  /* ── Main View Renderer ─────────────────────────────────────────────── */
  function renderView() {
    const st = readStore();
    const q = String(ui.query || '').trim().toLowerCase();

    const completedCount = READY_DECKS.filter(d => st.progress[d.id]?.completed).length;
    const bookmarkedCount = READY_DECKS.filter(d => st.progress[d.id]?.bookmarked).length;
    const totalSlidesReady = READY_DECKS.reduce((s, d) => s + d.slides, 0);
    const totalDrillsReady = READY_DECKS.reduce((s, d) => s + d.drills, 0);

    const matchDeck = d => {
      if (ui.onlyBookmarked && !st.progress[d.id]?.bookmarked) return false;
      if (ui.cat !== 'ALL' && ui.cat !== 'READY' && d.cat !== ui.cat) return false;
      if (!q) return true;
      return `${d.code} ${d.title} ${d.subtitle} ${d.dept} ${(d.topics || []).join(' ')} ${(d.guidelines || []).join(' ')} ${d.kw || ''}`.toLowerCase().includes(q);
    };

    const matchRoadmap = r => {
      if (ui.onlyBookmarked || ui.cat === 'READY') return false;
      if (ui.cat !== 'ALL' && r.cat !== ui.cat) return false;
      if (!q) return true;
      return `${r.code} ${r.title} ${r.topics}`.toLowerCase().includes(q);
    };

    const visibleReady = READY_DECKS.filter(matchDeck);
    const visibleRoadmap = ROADMAP_UPCOMING.filter(matchRoadmap);

    const readyCardsHtml = visibleReady.length
      ? `<div class="coass-sd-grid">${visibleReady.map(d => {
          const p = getDeckProg(d.id);
          const pct = p.completed ? 100 : (p.lastOpenedAt ? Math.min(99, Math.round((p.lastPage / d.slides) * 100)) : 0);
          const isFocused = ui.focusDeckId === d.id;
          return `<article class="coass-sd-card${p.completed ? ' is-done' : ''}${isFocused ? ' is-focus' : ''}">
            <button type="button" class="coass-sd-thumb-btn" data-coass-act="sd-open" data-id="${esc(d.id)}" aria-label="Buka ${esc(d.code)} ${esc(d.title)}">
              <img class="coass-sd-thumb" src="${esc(d.thumb)}" alt="Cover ${esc(d.code)} ${esc(d.title)}" loading="lazy">
              <span class="coass-sd-thumb-code">${esc(d.code)}</span>
              <span class="coass-sd-thumb-slides">${d.slides} Slide &middot; 16:9</span>
              ${p.completed ? `<span class="coass-sd-thumb-done">${duo('check-circle', 13, 'coass-ico coass-ico-sm')} Selesai</span>` : ''}
            </button>
            <div class="coass-sd-body">
              <div class="coass-sd-meta-row">
                <span class="coass-badge coass-badge-blue">${esc(d.skdi)}</span>
                <span class="coass-badge coass-badge-green">${d.drills} Soal Drill</span>
                <button type="button" class="coass-sd-bm-btn${p.bookmarked ? ' is-on' : ''}" data-coass-act="sd-bookmark" data-id="${esc(d.id)}" title="Tandai Favorit">
                  ${duo('bookmark-ribbon', 14, 'coass-ico coass-ico-sm')}
                </button>
              </div>
              <h3 class="coass-sd-title">${esc(d.code)} &middot; ${esc(d.title)}</h3>
              <p class="coass-sd-sub">${esc(d.subtitle)}</p>
              <div class="coass-sd-tags">
                ${(d.guidelines || []).map(g => `<span class="coass-sd-gl-pill">${esc(g)}</span>`).join('')}
              </div>
              <div class="coass-sd-prog-wrap">
                <div class="coass-sd-prog-meta">
                  <span>${p.completed ? 'Tuntas dipelajari' : (p.lastOpenedAt ? `Terakhir di Slide ${p.lastPage} / ${d.slides}` : 'Belum dibuka')}</span>
                  <b>${pct}%</b>
                </div>
                <div class="coass-sd-prog-bar"><div class="coass-sd-prog-bar-fill" style="width:${pct}%"></div></div>
              </div>
              <div class="coass-sd-card-actions">
                <button type="button" class="coass-btn coass-btn-sm coass-btn-green coass-sd-primary-btn" data-coass-act="sd-open" data-id="${esc(d.id)}">
                  ${duo('coass-slide-deck', 15, 'coass-ico coass-ico-sm')} ${p.lastOpenedAt && !p.completed && p.lastPage > 1 ? `Lanjut Slide ${p.lastPage}` : 'Buka Slide 16:9'}
                </button>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sd-open" data-id="${esc(d.id)}" data-page="${d.slides}" title="Loncat ke Super Cheat Sheet H-1">
                  Cheat Sheet H-1
                </button>
                <a class="coass-btn coass-btn-ghost coass-btn-sm" href="${esc(d.pdfUrl)}" download="${esc(d.downloadName)}" target="_blank" rel="noopener" title="Unduh PDF untuk GoodNotes / iPad">
                  ${duo('document-pdf', 14, 'coass-ico coass-ico-sm')} ${esc(d.sizeLabel)}
                </a>
              </div>
            </div>
          </article>`;
        }).join('')}</div>`
      : `<div class="coass-empty">Tidak ada Slide Master yang cocok dengan filter atau kata kunci <b>"${esc(ui.query)}"</b>.</div>`;

    const showRoadmapList = ui.showRoadmap || (q.length >= 2 && visibleRoadmap.length > 0) || (ui.cat !== 'ALL' && ui.cat !== 'READY' && visibleReady.length === 0 && visibleRoadmap.length > 0);
    const roadmapSection = visibleRoadmap.length > 0 ? `
      <div class="coass-card coass-sd-roadmap-card">
        <div class="coass-card-head">
          <div>
            <h3>${duo('calendar-exam', 18)} Roadmap Deck Berikutnya (${visibleRoadmap.length} dari ${ROADMAP_UPCOMING.length} Segera Hadir)</h3>
            <small>Seluruh 40 deck kurikulum UKMPPD &amp; Co-Ass sedang disusun bertahap dengan standar guideline 2024&ndash;2026 &amp; gambar klinis asli.</small>
          </div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sd-toggle-roadmap">
            ${showRoadmapList ? 'Sembunyikan Daftar' : `Lihat ${visibleRoadmap.length} Deck Mendatang`}
          </button>
        </div>
        ${showRoadmapList ? `<div class="coass-sd-roadmap-grid">
          ${visibleRoadmap.map(r => `<div class="coass-sd-roadmap-item">
            <div class="coass-sd-roadmap-top">
              <span class="coass-badge">${esc(r.code)}</span>
              <span class="coass-sd-soon-pill">Segera Hadir</span>
            </div>
            <b>${esc(r.title)}</b>
            <small>${esc(r.topics)}</small>
          </div>`).join('')}
        </div>` : ''}
      </div>` : '';

    return `<div class="coass-sd-wrap">
      <div class="coass-card coass-sd-hero">
        <div class="coass-sd-hero-top">
          <div class="coass-sd-hero-title">
            <span class="coass-sd-hero-ico">${duo('coass-slide-deck', 32)}</span>
            <div>
              <h2>Slide Master UKMPPD (16:9)</h2>
              <p>Presentasi ringkas bergaya bimbel yang disinkronkan dengan guideline 2024&ndash;2026, gambar klinis asli, drill soal 1-soal-1-slide, &amp; Super Cheat Sheet H-1.</p>
            </div>
          </div>
          <div class="coass-sd-hero-stats">
            <div class="coass-sd-stat"><b>${READY_DECKS.length}/${TOTAL_CURRICULUM}</b><small>Deck Siap</small></div>
            <div class="coass-sd-stat"><b>${totalSlidesReady}</b><small>Slide 16:9</small></div>
            <div class="coass-sd-stat"><b>${totalDrillsReady}</b><small>Drill Soal</small></div>
            <div class="coass-sd-stat is-green"><b>${completedCount}/${READY_DECKS.length}</b><small>Tuntas</small></div>
          </div>
        </div>
        <div class="coass-sd-toolbar">
          <div class="coass-sd-search-wrap">
            ${duo('search-lens', 15, 'coass-ico coass-sd-search-ico')}
            <input type="search" class="coass-input coass-sd-search" data-coass-input="sd-search" value="${esc(ui.query)}" placeholder="Cari topik slide (cth. STEMI, GINA 2025, BPaLM, Efusi Pleura, Emboli)...">
          </div>
          <button type="button" class="coass-btn coass-btn-sm ${ui.onlyBookmarked ? 'coass-btn-amber' : 'coass-btn-ghost'}" data-coass-act="sd-only-bm">
            ${duo('bookmark-ribbon', 14, 'coass-ico coass-ico-sm')} Favorit (${bookmarkedCount})
          </button>
        </div>
        <div class="coass-sd-cats" role="tablist" aria-label="Filter Bidang Slide Master">
          ${CATEGORIES.map(c => {
            const cnt = c.id === 'ALL'
              ? TOTAL_CURRICULUM
              : (c.id === 'READY' ? READY_DECKS.length : READY_DECKS.filter(d => d.cat === c.id).length + ROADMAP_UPCOMING.filter(r => r.cat === c.id).length);
            return `<button type="button" class="coass-sd-cat${ui.cat === c.id ? ' is-active' : ''}" data-coass-act="sd-cat" data-cat="${esc(c.id)}">${esc(c.label)} <span>${cnt}</span></button>`;
          }).join('')}
        </div>
      </div>

      ${readyCardsHtml}
      ${roadmapSection}
    </div>`;
  }

  function handleAction(act, btn, rerender) {
    if (!act || !act.startsWith('sd-')) return false;
    if (act === 'sd-cat') {
      ui.cat = btn.dataset.cat || 'ALL';
      ui.focusDeckId = null;
      rerender();
      return true;
    }
    if (act === 'sd-only-bm') {
      ui.onlyBookmarked = !ui.onlyBookmarked;
      rerender();
      return true;
    }
    if (act === 'sd-toggle-roadmap') {
      ui.showRoadmap = !ui.showRoadmap;
      rerender();
      return true;
    }
    if (act === 'sd-bookmark') {
      const id = btn.dataset.id || '';
      if (!id) return true;
      const cur = getDeckProg(id);
      const next = patchDeckProg(id, { bookmarked: !cur.bookmarked });
      window.showToast?.(next.bookmarked ? 'Slide Master ditambahkan ke Favorit.' : 'Dihapus dari Favorit.');
      rerender();
      return true;
    }
    if (act === 'sd-open') {
      const id = btn.dataset.id || '';
      const page = Number(btn.dataset.page) || 0;
      ui.focusDeckId = id;
      openDeckViewer(id, page, rerender);
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    if (el?.dataset?.coassInput !== 'sd-search') return false;
    const pos = el.selectionStart;
    ui.query = el.value;
    rerender();
    const next = document.querySelector('[data-coass-input="sd-search"]');
    if (next) {
      next.focus();
      try { if (typeof pos === 'number') next.setSelectionRange(pos, pos); } catch {}
    }
    return true;
  }

  function focusDeck(id) {
    ui.cat = 'ALL';
    ui.onlyBookmarked = false;
    ui.query = '';
    ui.focusDeckId = id || null;
  }

  function getStats() {
    const st = readStore();
    return {
      readyCount: READY_DECKS.length,
      totalCurriculum: TOTAL_CURRICULUM,
      completedCount: READY_DECKS.filter(d => st.progress[d.id]?.completed).length
    };
  }

  window.CLINED_COASS_SLIDES = {
    READY_DECKS,
    ROADMAP_UPCOMING,
    renderView,
    handleAction,
    handleInput,
    focusDeck,
    openDeckViewer,
    closeViewer,
    getStats
  };
})();
