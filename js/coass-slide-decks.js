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
      slides: 72,
      drills: 17,
      sizeLabel: '11,9 MB',
      pdfUrl: 'assets/coass/slides/ipd-01-kardiologi-1.pdf',
      downloadName: 'IPD-01_Kardiologi_1_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-01.jpg',
      guidelines: ['PERKI 2024', 'ESC 2024', 'AHA/ACC 2025'],
      topics: ['EKG Dasar & Axis', 'SKA / STEMI & Komplikasi', 'ADHF & HF', 'AFib / SVT / WPW / VT / VF', 'AV Blok 1–3', 'ACLS & Syok'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Drill Soal 1', page: 18 },
        { label: 'Cheat Sheet H-1', page: 72 }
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
      slides: 65,
      drills: 18,
      sizeLabel: '9,3 MB',
      pdfUrl: 'assets/coass/slides/ipd-02-kardiologi-2.pdf',
      downloadName: 'IPD-02_Kardiologi_2_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-02.jpg',
      guidelines: ['ESC 2023–2025', 'AHA/ACC 2025', 'INASH'],
      topics: ['Katup & Murmur', 'PJB & Tet Spell', 'IE / Perikarditis / Tamponade', 'Demam Rematik', 'Hipertensi & Sekunder', 'Diseksi, PAD, DVT & Ulkus'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Drill Soal 1', page: 10 },
        { label: 'Cheat Sheet H-1', page: 64 }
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
      slides: 67,
      drills: 17,
      sizeLabel: '8,9 MB',
      pdfUrl: 'assets/coass/slides/ipd-03-pulmonologi.pdf',
      downloadName: 'IPD-03_Pulmonologi_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-03.jpg',
      guidelines: ['GINA 2025', 'GOLD 2026', 'Kemenkes TB 2024–2025', 'ATLS 10th'],
      topics: ['Spirometri & AGD', 'Asma GINA 2025', 'PPOK GOLD 2026', 'TB, DIH & BPaLM', 'Pneumonia & H5N1', 'Efusi, Tension & Emboli', 'Abses, Kerja & Ca Paru'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (17 Soal)', page: 32 },
        { label: 'Cheat Sheet H-1', page: 66 }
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
      slides: 66,
      drills: 17,
      sizeLabel: '8,2 MB',
      pdfUrl: 'assets/coass/slides/ipd-04-geh-1.pdf',
      downloadName: 'IPD-04_Gastroenterohepatologi_1_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-04.jpg',
      guidelines: ['Konsensus PGI 2024', 'ACG 2024', 'Rome IV', 'WHO Diarrhoea'],
      topics: ['Mulut & Esofagus', 'Dispepsia & Gastritis', 'Ulkus & H. pylori 2024', 'GERD & Barrett', 'IBS & IBD (UC vs Crohn)', 'Diare, Disentri & Kolera', 'Botulisme & Ca Kolorektal'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (17 Soal)', page: 31 },
        { label: 'Cheat Sheet H-1', page: 65 }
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
      slides: 72,
      drills: 20,
      sizeLabel: '9,8 MB',
      pdfUrl: 'assets/coass/slides/ipd-05-geh-2.pdf',
      downloadName: 'IPD-05_Gastroenterohepatologi_2_CLINED_Master_Deck.pdf',
      thumb: 'assets/coass/slides/thumb/ipd-05.jpg',
      guidelines: ['Baveno VII', 'ACG 2023–2024', 'WHO HBV/HCV 2024', 'EASL MASLD', 'TG18'],
      topics: ['PSCBA & PSCBB', 'Ikterik & Hepatitis A–E', 'Serologi HBV & Reye', 'MASLD vs AFLD & Abses', 'Sirosis, SAAG, SBP & HE', 'Hepatoma & 4 Bilier', 'Pankreatitis & Ca Pankreas'],
      quickJumps: [
        { label: 'Cover', page: 1 },
        { label: 'Materi Inti', page: 3 },
        { label: 'Mulai Drill (20 Soal)', page: 31 },
        { label: 'Cheat Sheet H-1', page: 71 }
      ],
      kw: 'gastroenterohepatologi geh 2 hepatobilier pankreas pscba pscbb scba scbb baveno vii varises esofagus evl terlipressin octreotide forrest mallory weiss boerhaave acg 2023 divertikulosis ikterik jaundice hepatitis a b c d e serologi hbv window period hbig tenofovir daa dih sindrom reye masld nafld afld de ritis bright liver abses hepar amoeba piogenik ludwig sign anchovy paste sirosis sekasih child pugh asites saag spironolakton furosemid sbp pmn 250 hrs ensefalopati hepatikum west haven asterixis laktulosa rifaximin hepatoma hcc afp bclc kolelitiasis 4f koledokolitiasis kolesistitis murphy kolangitis charcot reynold ercp pankreatitis akut atlanta grey turner cullen lipase waterfall ca pankreas courvoisier trousseau virchow sister mary joseph ca 19-9 whipple'
    }
  ];

  const ROADMAP_UPCOMING = [
    { code: 'IPD-06', cat: 'IPD', title: 'Endokrinologi & Metabolik 1', topics: 'DM Tipe 1/2 (PERKENI/ADA), KAD, HHS, Hipoglikemia & Sindrom Metabolik' },
    { code: 'IPD-07', cat: 'IPD', title: 'Endokrinologi & Metabolik 2', topics: 'Hipertiroid/Badai Tiroid, Hipotiroid, Cushing, Addison, Feokromositoma & Dislipidemia' },
    { code: 'IPD-08', cat: 'IPD', title: 'Nefrologi & Hipertensi', topics: 'AKI, PGK (KDIGO 2024), Sindrom Nefrotik/Nefritik, ISK, Batu Saluran Kemih & Elektrolit' },
    { code: 'IPD-09', cat: 'IPD', title: 'Hematologi & Onkologi Medik', topics: 'Anemia (ADB/Megaloblastik/Hemolitik/Talasemia), Leukemia, Limfoma, ITP, DIC & Transfusi' },
    { code: 'IPD-10', cat: 'IPD', title: 'Penyakit Tropik & Infeksi 1', topics: 'DBD/DSS, Malaria, Demam Tifoid, Leptospirosis, Chikungunya & Sepsis' },
    { code: 'IPD-11', cat: 'IPD', title: 'Penyakit Tropik & Infeksi 2', topics: 'HIV/AIDS & OI, Rabies, Tetanus, Cacingan, Toksoplasmosis & Antraks' },
    { code: 'IPD-12', cat: 'IPD', title: 'Reumatologi & Alergi-Imunologi', topics: 'OA, RA, Gout/Pseudogout, SLE, Spondiloartritis, Anafilaksis & Reaksi Obat' },
    { code: 'BDH-01', cat: 'BEDAH', title: 'Bedah Digestif & Akut Abdomen', topics: 'Apendisitis, Hernia, Ileus, Peritonitis, Kolesistitis, Hemoroid & Ca Kolorektal' },
    { code: 'BDH-02', cat: 'BEDAH', title: 'Bedah Trauma, ATLS & Luka Bakar', topics: 'Primary Survey X-ABCDE, Trauma Toraks/Abdomen, Luka Bakar & Syok Hemoragik' },
    { code: 'BDH-03', cat: 'BEDAH', title: 'Ortopedi & Traumatologi', topics: 'Fraktur Terbuka/Tertutup, Dislokasi, Sindrom Kompartemen, Osteomielitis & Tumor Tulang' },
    { code: 'BDH-04', cat: 'BEDAH', title: 'Urologi & Bedah Onkologi/Plastik', topics: 'BPH, Torsio Testis, Priapismus, Ruptur Uretra, Ca Mammae & Kelainan Kongenital' },
    { code: 'ANE-01', cat: 'BEDAH', title: 'Anestesi, Airway & Kegawatdaruratan ICU', topics: 'Intubasi/DAS 2025, ARDS, Terapi Cairan, Intoksikasi & Keracunan Akut' },
    { code: 'IKA-01', cat: 'ANAK', title: 'Neonatologi & Perinatologi', topics: 'Resusitasi Neonatus (IDAI), Asfiksia, RDS/TTN/MAS, Ikterus Neonatorum & Sepsis' },
    { code: 'IKA-02', cat: 'ANAK', title: 'Tumbuh Kembang, Gizi & Imunisasi IDAI', topics: 'Kurva WHO, Gizi Buruk 10 Langkah, Stunting, KPSP & Imunisasi IDAI 2024' },
    { code: 'IKA-03', cat: 'ANAK', title: 'Infeksi Tropik & Respirologi Anak', topics: 'Dengue Anak, Campak/Rubella, Difteri, Pertusis, Bronkiolitis, Croup & Pneumonia' },
    { code: 'IKA-04', cat: 'ANAK', title: 'Gastro, Nefro, Neuro & Hemato Anak', topics: 'Diare Dehidrasi WHO, Kejang Demam, Meningitis, SN/GNAPS & Anemia Anak' },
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
