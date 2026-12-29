/* CLINED Goes to Co-Ass · Offline Heart & Lung Audio Auscultation Lab + Blind Quiz
   100% Offline Web Audio API Physiological Acoustic Modeling (Zero external audio CDN failures)
   Includes:
   - 9 Cardiac Sounds (Normal S1-S2, S3 Gallop, S4 Gallop, AS Crescendo-Decrescendo, MR Holosystolic, AR Diastolic Decrescendo, MS Opening Snap + Rumble, PDA Machinery, Pericardial Friction Rub)
   - 9 Pulmonary Sounds (Vesicular, Bronchial, Wheezing, Fine Crackles/Ronki Basah Halus, Coarse Crackles/Ronki Basah Kasar, Rhonchi/Ronki Kering, Stridor Inspiratoir, Pleural Friction Rub, Diminished/Silent Chest)
   - Diaphragm vs Bell stethoscope filter toggle, adjustable BPM / RR, real-time phase & waveform bar,
     interactive 5-point cardiac auscultation chest map, quick A-vs-B comparison pairs, & Blind Auscultation Quiz.
   Strict CSP: ZERO inline event handlers. 100% Duolingo 2D SVG icons. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  /* ── CATALOG: 19 CLINICAL AUSCULTATION SOUNDS (10 HEART + 9 LUNG) ────── */
  const SOUNDS = [
    // === HEART (10: 9 Real Clinical Stethoscope MP3s + 1 Acoustic Simulation) ===
    {
      id: 'h_normal', cat: 'heart', name: 'Bunyi Jantung Normal (S1–S2)', short: 'Normal S1-S2',
      audioSrc: 'assets/audio/auscultation/h_normal.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'Lub — Dub', rateDef: 72, bellPref: false,
      site: 'Seluruh 4 area katup (A-P-T-M)', phase: 'S1 (awal sistole) & S2 (awal diastole)',
      how: 'Dengarkan dengan diafragma di ICS 2 kanan (Aorta), ICS 2 kiri (Pulmonal), ICS 4–5 kiri (Trikuspid), dan ICS 5 LMC (Mitral). S1 lebih keras di apeks, S2 lebih keras di basal.',
      finding: 'Dua bunyi bersih dan tajam ("Lub-Dub") dengan sistole lebih pendek daripada diastole, tanpa bunyi tambahan atau bising.',
      meaning: 'Penutupan katup atrioventrikular (M/T → S1) dan semilunar (A/P → S2) berfungsi normal; menjadi patokan pembanding semua bunyi patologis.'
    },
    {
      id: 'h_s3', cat: 'heart', name: 'S3 Gallop (Ventricular Gallop)', short: 'S3 Gallop',
      audioSrc: 'assets/audio/auscultation/h_s3.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'Ken-tuc-KY (Lub-Dub-ta)', rateDef: 84, bellPref: true,
      site: 'Apeks ICS 5 LMC (Bell, posisi dekubitus lateral kiri)', phase: 'Awal diastole (tepat setelah S2)',
      how: 'Gunakan sisi BELL (tempel ringan!) di apeks jantung saat pasien miring ke kiri (left lateral decubitus) pada akhir ekspirasi.',
      finding: 'Bunyi nada rendah tambahan segera sesudah S2 berirama derap kuda ("Ken-tuc-ky").',
      meaning: 'Pengisian cepat ke ventrikel yang dilatasi / volume overload → Gagal Jantung Kongestif (HFrEF), regurgitasi mitral berat (fisiologis pada anak & hamil muda).'
    },
    {
      id: 'h_s4', cat: 'heart', name: 'S4 Gallop (Atrial Gallop)', short: 'S4 Gallop',
      audioSrc: 'assets/audio/auscultation/h_s4.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'TEN-nes-see (ta-Lub-Dub)', rateDef: 76, bellPref: true,
      site: 'Apeks ICS 5 LMC (Bell, posisi dekubitus lateral kiri)', phase: 'Akhir diastole / presistolik (tepat sebelum S1)',
      how: 'Tempelkan sisi BELL ringan di apeks jantung pasien miring kiri; pastikan irama sinus (S4 hilang total pada Fibrilasi Atrium!).',
      finding: 'Bunyi nada rendah tepat sebelum S1 ("Ten-nes-see").',
      meaning: 'Kontraksi atrium kuat melawan ventrikel kaku (compliance menurun) → Hipertensi kronis / LVH, Stenosis Aorta, iskemia miokard akut.'
    },
    {
      id: 'h_as', cat: 'heart', name: 'Murmur Sistolik Ejeksi (Stenosis Aorta)', short: 'Stenosis Aorta',
      audioSrc: 'assets/audio/auscultation/h_as.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'Lub — SHHH-shh — Dub', rateDef: 74, bellPref: false,
      site: 'Area Aorta (ICS 2 parasternal kanan) → menjalar ke karotis', phase: 'Mid-sistolik (crescendo–decrescendo / diamond)',
      how: 'Dengarkan dengan diafragma di ICS 2 kanan saat pasien duduk condong ke depan, lalu telusuri penjalaran ke leher (arteri karotis).',
      finding: 'Bising sistolik kasar berbentuk wajik (mengeras lalu melemah sebelum S2), sering disertai S2 melemah & pulsus parvus et tardus.',
      meaning: 'Aliran darah turbulen melewati katup aorta yang kaku/kalsifikasi → Stenosis Aorta (trias klasik: Angina, Sinkop, Dispnea).'
    },
    {
      id: 'h_mr', cat: 'heart', name: 'Murmur Holosistolik (Regurgitasi Mitral)', short: 'Regurgitasi Mitral',
      audioSrc: 'assets/audio/auscultation/h_mr.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'Lub-SHHHHHHH-Dub', rateDef: 82, bellPref: false,
      site: 'Area Mitral / Apeks (ICS 5 LMC) → menjalar ke aksila kiri', phase: 'Holosistolik / pansistolik (datar dari S1 sampai S2)',
      how: 'Auskultasi apeks dengan diafragma lalu geser stetoskop ke garis aksila anterior/media kiri untuk mengecek penjalaran.',
      finding: 'Bising meniup berintensitas rata (plateau) yang menutupi seluruh fase sistole mulai dari S1 hingga S2.',
      meaning: 'Aliran balik darah dari ventrikel kiri ke atrium kiri sepanjang sistole → Regurgitasi Mitral (pada VSD terdengar di ICS 3–4 kiri; pada TR di ICS 4–5 mengeras saat inspirasi / Carvallo sign).'
    },
    {
      id: 'h_ar', cat: 'heart', name: 'Murmur Diastolik Dekresendo (Regurgitasi Aorta)', short: 'Regurgitasi Aorta',
      audioSrc: 'assets/audio/auscultation/h_ar.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'Lub — Dub-SHHHhh...', rateDef: 76, bellPref: false,
      site: 'Erb\'s Point (ICS 3–4 parasternal kiri)', phase: 'Awal diastolik (dekresendo nada tinggi)',
      how: 'Minta pasien duduk tegak, condong ke depan, embuskan napas penuh lalu tahan sebentar; tekan diafragma mantap di ICS 3–4 kiri.',
      finding: 'Bising meniup nada tinggi langsung sesudah S2 yang perlahan melemah (dekresendo).',
      meaning: 'Kebocoran balik darah aorta ke ventrikel kiri saat diastole → Regurgitasi Aorta (tekanan nadi melebar, water-hammer / Corrigan pulse).'
    },
    {
      id: 'h_ms', cat: 'heart', name: 'Opening Snap + Diastolik Rumbling (Stenosis Mitral)', short: 'Stenosis Mitral',
      audioSrc: 'assets/audio/auscultation/h_ms.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'LUB — Dub-tik — brrrrrr', rateDef: 72, bellPref: true,
      site: 'Apeks ICS 5 LMC (Bell, posisi dekubitus lateral kiri)', phase: 'Mid-diastolik rumbling + klik Opening Snap',
      how: 'Miringkan pasien ke kiri dan tempelkan BELL lembut tepat di titik impuls apeks (PMI).',
      finding: 'S1 keras → S2 → klik tajam (Opening Snap) → gemuruh nada rendah sepanjang diastole.',
      meaning: 'Hambatan aliran dari atrium kiri ke ventrikel kiri (sering sekuele Penyakit Jantung Rematik) → risiko tinggi Fibrilasi Atrium & trombus atrium kiri.'
    },
    {
      id: 'h_pda', cat: 'heart', name: 'Murmur Sistolik–Diastolik / Kontinu (PDA & Aorta)', short: 'Kontinu / PDA',
      audioSrc: 'assets/audio/auscultation/h_pda.mp3', sourceLabel: 'Stetoskop Asli · UMich (CC BY-SA)',
      mnem: 'shh-SHHHH-shhh terus-menerus', rateDef: 92, bellPref: false,
      site: 'Area Pulmonal / Infraklavikula kiri (ICS 2 kiri)', phase: 'Sistolik + Diastolik (melintasi S2)',
      how: 'Dengarkan di bawah klavikula kiri (ICS 1–2 LMC kiri) menggunakan diafragma.',
      finding: 'Bising terdengar baik pada sistole maupun diastole (pada PDA berbentuk bising mesin kontinu yang memuncak di sekitar S2).',
      meaning: 'Pirau kiri-ke-kanan menetap (PDA) atau lesi katup aorta campuran (AS + AR) — konfirmasi dengan ekokardiografi.'
    },
    {
      id: 'h_af', cat: 'heart', name: 'Fibrilasi Atrium (Irregularly Irregular)', short: 'Fibrilasi Atrium',
      audioSrc: 'assets/audio/auscultation/h_af.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Lub-Dub.. Lub-Dub-Lub-Dub... (tidak teratur)', rateDef: 98, bellPref: false,
      site: 'Apeks ICS 5 LMC (bandingkan dengan nadi radialis!)', phase: 'Interval R-R tidak teratur sama sekali (irregularly irregular)',
      how: 'Auskultasi apeks selama 60 detik penuh sambil meraba arteri radialis secara bersamaan untuk menilai defisit nadi (pulse deficit).',
      finding: 'Irama jantung sama sekali tidak berpola dengan intensitas S1 bervariasi; S4 TIDAK mungkin ditemukan pada AF.',
      meaning: 'Fibrilasi Atrium → cek hemodinamik, hitung skor CHA2DS2-VA (ESC 2024) untuk indikasi antikoagulan, & kontrol laju/irama.'
    },
    {
      id: 'h_rub', cat: 'heart', name: 'Pericardial Friction Rub', short: 'Pericardial Rub',
      audioSrc: null, sourceLabel: 'Simulasi Akustik Klinis',
      mnem: 'Krek-Krek-Krek (gesekan kulit)', rateDef: 96, bellPref: false,
      site: 'Tepi sternal kiri bawah (ICS 3–4 kiri)', phase: 'Trifasik (sistole, awal diastole, akhir diastole)',
      how: 'Tekan diafragma di tepi sternal kiri saat pasien duduk condong ke depan, lalu minta pasien MENAHAN NAPAS sebentar.',
      finding: 'Suara gesekan kasar 3 komponen seperti kulit sepatu yang TETAP TERDENGAR saat pasien menahan napas.',
      meaning: 'Gesekan lapisan perikardium yang meradang → Perikarditis Akut (bedakan dengan Pleural Rub yang hilang saat tahan napas!).'
    },

    // === LUNG (9: 100% Real Digital Stethoscope & Clinical Recordings) ===
    {
      id: 'l_vesicular', cat: 'lung', name: 'Suara Napas Vesikuler (Normal)', short: 'Vesikuler Normal',
      audioSrc: 'assets/audio/auscultation/l_vesicular.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Ssshhh (insp panjang) — sh (eksp pendek)', rateDef: 16, bellPref: false,
      site: 'Seluruh lapang paru perifer kiri & kanan (bandingkan simetris!)', phase: 'Inspirasi dominan (I:E ≈ 3:1), tanpa jeda',
      how: 'Minta pasien bernapas sedikit lebih dalam lewat mulut; bandingkan kanan-kiri dari apeks hingga basal (pola tangga).',
      finding: 'Aliran udara lembut bernada rendah, jelas sepanjang inspirasi dan cepat menghilang di awal ekspirasi.',
      meaning: 'Ventilasi parenkim paru perifer normal dan jalan napas paten tanpa konsolidasi maupun obstruksi.'
    },
    {
      id: 'l_bronchial', cat: 'lung', name: 'Suara Napas Bronkial / Tubuler', short: 'Bronkial (Konsolidasi)',
      audioSrc: 'assets/audio/auscultation/l_bronchial.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'HAAAH (jeda) HAAAAAAH', rateDef: 18, bellPref: false,
      site: 'Normal hanya di trakea/manubrium · ABNORMAL di perifer paru', phase: 'Ekspirasi lebih keras & panjang, ada jeda di antara I & E',
      how: 'Auskultasi area paru yang pekak pada perkusi; bandingkan dengan sisi kontralateral yang vesikuler.',
      finding: 'Suara tiupan pipa kasar bernada tinggi dengan jeda senyap antara inspirasi dan ekspirasi.',
      meaning: 'Bila terdengar di lapang paru perifer menandakan transmisi suara melalui jaringan padat → Konsolidasi Pneumonia lobaris (cek juga bronkofoni/egofoni!).'
    },
    {
      id: 'l_wheeze', cat: 'lung', name: 'Wheezing / Mengi (Polifonik)', short: 'Wheezing (Mengi)',
      audioSrc: 'assets/audio/auscultation/l_wheeze.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Ngiik-ngiiiikkk (ekspirasi panjang)', rateDef: 22, bellPref: false,
      site: 'Difus bilateral seluruh lapang paru', phase: 'Kontinu musikal terutama EKSPIRASI memanjang',
      how: 'Auskultasi menyeluruh saat pasien ekspirasi tenang maupun ekspirasi paksa; catat apakah difus atau fokal (wheezing monofonik fokal → curiga massa/benda asing!).',
      finding: 'Suara siulan musikal nada tinggi terus-menerus selama fase ekspirasi yang memanjang.',
      meaning: 'Bronkospasme & penyempitan saluran napas kecil → Eksaserbasi Asma Bronkial, PPOK, Bronkiolitis, atau gagal jantung ("cardiac asthma").'
    },
    {
      id: 'l_fine_crackle', cat: 'lung', name: 'Ronki Basah Halus (Fine Crackles / Velcro)', short: 'Ronki Basah Halus',
      audioSrc: 'assets/audio/auscultation/l_fine_crackle.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Krik-krik-krik halus di akhir inspirasi', rateDef: 22, bellPref: false,
      site: 'Basal paru bilateral (edema paru/ILD) atau fokal (pneumonia)', phase: 'Diskontinu pada AKHIR INSPIRASI',
      how: 'Dengarkan di basal paru posterior saat pasien menarik napas dalam dari volume residu; minta pasien batuk lalu dengarkan ulang.',
      finding: 'Serangkaian letupan singkat, kering, nada tinggi seperti membuka perekat Velcro di akhir inspirasi; TIDAK hilang setelah batuk.',
      meaning: 'Pembukaan mendadak alveoli/bronkiolus terminal yang kolaps/terisi cairan → Edema Paru Akut (Gagal Jantung), Pneumonia awal, Fibrosis Paru (ILD).'
    },
    {
      id: 'l_coarse_crackle', cat: 'lung', name: 'Ronki Basah Kasar (Coarse Crackles)', short: 'Ronki Basah Kasar',
      audioSrc: 'assets/audio/auscultation/l_coarse_crackle.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Krok-blub-krok (gelembung sekret)', rateDef: 20, bellPref: false,
      site: 'Lapang paru basal/tengah', phase: 'Diskontinu AWAL INSPIRASI & EKSPIRASI',
      how: 'Dengarkan saat inspirasi awal hingga ekspirasi, lalu minta pasien batuk kuat dan auskultasi lagi.',
      finding: 'Letupan lebih rendah, keras, dan basah seperti gelembung udara melewati cairan; dapat berubah/berkurang setelah batuk.',
      meaning: 'Akumulasi sekret mukopurulen di bronkus ukuran sedang–besar → Bronkiektasis, Bronkitis kronis, Pneumonia lanjut, retensi sputum.'
    },
    {
      id: 'l_rhonchi', cat: 'lung', name: 'Ronki Kering / Rhonchi (Snoring)', short: 'Rhonchi (Snoring)',
      audioSrc: 'assets/audio/auscultation/l_rhonchi.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Groookkk... (mendengkur nada rendah)', rateDef: 18, bellPref: false,
      site: 'Paru sentral / bronkus besar', phase: 'Kontinu nada rendah terutama EKSPIRASI',
      how: 'Auskultasi area parasternal/interscapular, lalu evaluasi ulang setelah pasien batuk efektif.',
      finding: 'Suara kontinu bergetar nada rendah seperti dengkuran/getaran dahak; sering menghilang atau berpindah setelah batuk.',
      meaning: 'Sekret kental menempel di saluran napas besar (trakea/bronkus utama) → Bronkitis akut, PPOK dengan hipersekresi mukus.'
    },
    {
      id: 'l_stridor', cat: 'lung', name: 'Stridor Inspiratoir (Gawat Airway!)', short: 'Stridor (RED FLAG)',
      audioSrc: 'assets/audio/auscultation/l_stridor.mp3', sourceLabel: 'Stetoskop Asli · Wikimedia (CC BY-SA)',
      mnem: 'NGIIIK melengking saat INSPIRASI!', rateDef: 26, bellPref: false,
      site: 'Terkeras di atas leher anterior / trakea (sering terdengar tanpa stetoskop!)', phase: 'Kontinu monofonik nada tinggi saat INSPIRASI',
      how: 'Tempelkan diafragma di anterior leher/suprasternal notch — JANGAN tunda pengamanan jalan napas bila pasien tampak sesak berat!',
      finding: 'Suara keras, melengking, monofonik pada fase inspirasi.',
      meaning: 'RED FLAG OBSTRUKSI JALAN NAPAS ATAS! Curiga Edema Laring Anafilaksis, Croup (anak), Benda Asing, Epiglotitis, atau stenosis trakea → Eskalasi segera!'
    },
    {
      id: 'l_pleural_rub', cat: 'lung', name: 'Pleural Friction Rub', short: 'Pleural Rub',
      audioSrc: 'assets/audio/auscultation/l_pleural_rub.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: 'Kreeek (insp) — Kreeek (eksp)', rateDef: 18, bellPref: false,
      site: 'Lateral / anterolateral hemitoraks bawah (titik nyeri dada pleuritik)', phase: 'Inspirasi & awal ekspirasi · HILANG saat tahan napas',
      how: 'Auskultasi tepat di lokasi nyeri dada tajam saat menarik napas, lalu minta pasien menahan napas untuk membedakan dari Pericardial Rub.',
      finding: 'Gesekan kasar bernada rendah seperti menginjak salju atau menggesek kulit, sinkron dengan gerakan napas.',
      meaning: 'Permukaan pleura viseral & parietal yang kasar/meradang saling bergesekan → Pleuritis, Pneumonia pleuritik, Infark/Emboli Paru.'
    },
    {
      id: 'l_diminished', cat: 'lung', name: 'Suara Napas Menurun / Silent Chest', short: 'Menurun / Silent',
      audioSrc: 'assets/audio/auscultation/l_diminished.mp3', sourceLabel: 'Stetoskop Asli · HLS-CMDS (MIT)',
      mnem: '...hampir sunyi...', rateDef: 24, bellPref: false,
      site: 'Fokal (basal/hemitoraks) atau difus (Silent Chest asma berat)', phase: 'Amplitudo inspirasi & ekspirasi sangat melemah',
      how: 'Wajib kombinasikan dengan PERKUSI & fremitus taktil! Redup = cairan/efusi; Hipersonor = udara/pneumotoraks; Difus pada pasien asma gelisah = Silent Chest!',
      finding: 'Suara napas jauh, sangat pelan, atau tidak terdengar sama sekali.',
      meaning: 'Efusi pleura masif (perkusi redup), Pneumotoraks (perkusi hipersonor), Atelektasis, atau Silent Chest Asma Mengancam Jiwa (bahaya henti napas!).'
    }
  ];

  const COMPARE_PAIRS = [
    { label: 'Ronki Halus vs Kasar', a: 'l_fine_crackle', b: 'l_coarse_crackle', tip: 'Halus = Velcro di AKHIR inspirasi (tak hilang batuk, edema paru). Kasar = gelembung awal inspirasi+ekspirasi (berubah setelah batuk, sekret bronkus).' },
    { label: 'Wheezing vs Stridor', a: 'l_wheeze', b: 'l_stridor', tip: 'Wheezing = polifonik saat EKSPIRASI memanjang (saluran napas bawah: Asma/PPOK). Stridor = monofonik melengking saat INSPIRASI (saluran napas atas: RED FLAG!).' },
    { label: 'Sistolik (AS) vs Diastolik (AR)', a: 'h_as', b: 'h_ar', tip: 'AS = kasar wajik di antara S1–S2 (ICS 2 kanan → karotis). AR = meniup nada tinggi setelah S2 (Erb\'s point ICS 3–4 kiri, duduk condong depan).' },
    { label: 'S3 vs S4 Gallop', a: 'h_s3', b: 'h_s4', tip: 'S3 ("Ken-tuc-KY") tepat SETELAH S2 (volume overload / Gagal Jantung). S4 ("TEN-nes-see") tepat SEBELUM S1 (ventrikel kaku / LVH; absen di AF).' },
    { label: 'Pericardial vs Pleural Rub', a: 'h_rub', b: 'l_pleural_rub', tip: 'Minta pasien TAHAN NAPAS! Pericardial Rub tetap berbunyi mengikuti denyut jantung; Pleural Rub langsung HILANG.' }
  ];

  const CHEST_VALVES = [
    { id: 'h_as', code: 'A', name: 'Area Aorta', loc: 'ICS 2 Parasternal Kanan', sound: 'Stenosis Aorta', x: 112, y: 91, color: '#ef4444', dark: '#b91c1c' },
    { id: 'h_pda', code: 'P', name: 'Area Pulmonal', loc: 'ICS 2 Parasternal Kiri', sound: 'PDA / Pulmonal', x: 168, y: 91, color: '#3b82f6', dark: '#1d4ed8' },
    { id: 'h_ar', code: 'E', name: "Erb's Point", loc: 'ICS 3 Parasternal Kiri', sound: 'Regurgitasi Aorta', x: 168, y: 118, color: '#f59e0b', dark: '#b45309' },
    { id: 'h_rub', code: 'T', name: 'Area Trikuspid', loc: 'ICS 4–5 Parasternal Kiri', sound: 'Pericardial Rub', x: 166, y: 146, color: '#8b5cf6', dark: '#6d28d9' },
    { id: 'h_mr', code: 'M', name: 'Area Mitral (Apeks)', loc: 'ICS 5 Midklavikula Kiri', sound: 'Regurgitasi Mitral', x: 198, y: 176, color: '#22c55e', dark: '#15803d' }
  ];

  const LUNG_ZONES = [
    { id: 'l_stridor', code: '1', name: 'Trakea / Laring', loc: 'Leher Anterior (Suprasternal)', sound: 'Stridor (Red Flag)', x: 140, y: 46, color: '#ef4444', dark: '#b91c1c' },
    { id: 'l_vesicular', code: '2', name: 'Apeks / Lapang Atas', loc: 'ICS 1–2 Kanan (Perifer)', sound: 'Vesikuler Normal', x: 96, y: 92, color: '#22c55e', dark: '#15803d' },
    { id: 'l_bronchial', code: '3', name: 'Bronkus / Konsolidasi', loc: 'Parasternal / Lobus Padat', sound: 'Suara Bronkial', x: 184, y: 96, color: '#8b5cf6', dark: '#6d28d9' },
    { id: 'l_wheeze', code: '4', name: 'Lapang Tengah Difus', loc: 'ICS 3–4 Bilateral', sound: 'Wheezing (Mengi)', x: 88, y: 136, color: '#f59e0b', dark: '#b45309' },
    { id: 'l_fine_crackle', code: '5', name: 'Basal Paru', loc: 'ICS 5–6 Basal Bilateral', sound: 'Ronki Basah Halus', x: 188, y: 168, color: '#0284c7', dark: '#0369a1' },
    { id: 'l_pleural_rub', code: '6', name: 'Lateral Dada Bawah', loc: 'Garis Aksila Anterior', sound: 'Pleural Friction Rub', x: 74, y: 176, color: '#e11d48', dark: '#9f1239' }
  ];

  /* ── REAL CLINICAL MP3 + WEB AUDIO STETHOSCOPE ENGINE ─────────────────── */
  let audioCtx = null;
  let noiseBuf = null;
  let loopTimer = null;
  let rafId = null;
  let activeBufferSrc = null;
  let activeAnalyser = null;
  let analyserData = null;
  let playSeq = 0;
  let cycleStartCtx = 0;
  let cycleDurSec = 0.85;
  const decodedCache = new Map();

  const AUSC_LS_KEY = 'clined_coass_ausc_v1';
  function readAuscStore() {
    try {
      const raw = window.localStorage?.getItem(AUSC_LS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch { return {}; }
  }
  const LANDMARK_QUIZ = [
    { id: 'lm_as', cat: 'heart', ans: 'A', prompt: 'Pria 68 th sinkop & angina saat aktivitas. Dicari murmur ejeksi sistolik crescendo-decrescendo yang menjalar ke arteri karotis (Stenosis Aorta). Di titik manakah stetoskop diletakkan?', why: 'Katup Aorta (A): ICS 2 garis parasternal kanan (Right Upper Sternal Border).' },
    { id: 'lm_pda', cat: 'heart', ans: 'P', prompt: 'Bayi dengan nadi bounding & murmur kontinu seperti suara mesin (machinery murmur — PDA / Stenosis Pulmonal). Di titik katup manakah suara paling keras terdengar?', why: 'Katup Pulmonal (P): ICS 2 garis parasternal kiri (Left Upper Sternal Border).' },
    { id: 'lm_ar', cat: 'heart', ans: 'E', prompt: 'Pasien tekanan nadi melebar (150/50 mmHg) dengan murmur diastolik dini decrescendo (Regurgitasi Aorta). Minta pasien duduk condong ke depan ekspirasi penuh & dengarkan di titik...', why: 'Erb\'s Point (E): ICS 3 garis parasternal kiri — titik terbaik untuk Regurgitasi Aorta & Pericardial Friction Rub!' },
    { id: 'lm_tr', cat: 'heart', ans: 'T', prompt: 'Pasien gagal jantung kanan + JVP meningkat + murmur holosistolik yang MENGERAS saat inspirasi (Carvallo sign — Regurgitasi Trikuspid). Dimanakah lokasi auskultasi terbaik?', why: 'Katup Trikuspid (T): ICS 4–5 garis parasternal kiri bawah.' },
    { id: 'lm_mr', cat: 'heart', ans: 'M', prompt: 'Pasien sesak + riwayat demam rematik, dicari murmur holosistolik menjalar ke aksila kiri (MR) atau murmur diastolik rumbling dengan sisi BELL (MS) & gallop S3. Titik auskultasi utama?', why: 'Katup Mitral / Apeks (M): ICS 5 garis midklavikula kiri (miring kiri / left lateral decubitus memperkuat MS & S3!).' },
    { id: 'lm_stridor', cat: 'lung', ans: 'Trakea', prompt: 'Anak 3 th batuk menggonggong (barking cough) curiga Croup — dicari bunyi inspirasi nada tinggi keras (Stridor). Di zona manakah stetoskop diletakkan?', why: 'Zona Trakea / Laring (anterior leher di atas suprasternal notch): lokasi paling jelas mendengar stridor obstruksi saluran napas atas.' },
    { id: 'lm_tb', cat: 'lung', ans: 'Apeks', prompt: 'Pria 42 th batuk berdarah 1 bulan + keringat malam curiga TB Paru reaktivasi. Di zona paru manakah ronki basah kasar / amforik paling sering ditemukan?', why: 'Zona Apeks Paru (supraklavikula & infraklavikula): daerah tinggi oksigen (V/Q tinggi) yang menjadi predileksi klasik TB paru post-primer!' },
    { id: 'lm_bronkial', cat: 'lung', ans: 'Bronkial', prompt: 'Pasien demam tinggi + batuk produktif curiga Pneumonia Lobaris konsolidasi — dicari suara napas bronkial patologis (ekspirasi panjang & keras) di luar area fisiologisnya. Dimanakah suara bronkial/bronkovesikuler NORMALNYA terdengar?', why: 'Zona Sentral / Interskapula & Parastemal Atas (Bronkial/Bronkovesikuler): bila terdengar di perifer paru → menandakan konsolidasi pneumonia!' },
    { id: 'lm_asma', cat: 'lung', ans: 'Mid', prompt: 'Wanita 24 th sesak napas mendadak terpicu debu malam hari (Asma Eksaserbasi). Dimanakah wheezing ekspirasi polifonik paling difus dievaluasi?', why: 'Lapang Paru Tengah (Mid-Lung Fields bilateral): evaluasi wheezing ekspirasi difus & rasio I:E memanjang.' },
    { id: 'lm_edema', cat: 'lung', ans: 'Basal', prompt: 'Pasien 65 th ortopnea + PND + edema tungkai (Gagal Jantung Kongestif / Edema Paru Akut). Dimanakah ronki basah halus (fine crackles) pertama kali muncul?', why: 'Basal Paru Bilateral (posterior bawah): kongesti hidrostatik pertama kali menumpuk di basal paru akibat gravitasi!' },
    { id: 'lm_efusi', cat: 'lung', ans: 'Pleura', prompt: 'Pasien nyeri dada tajam pleuritik saat tarik napas dalam & perkusi redup di dasar lateral (Pleuritis / Efusi Pleura). Dimanakah Pleural Friction Rub atau suara napas melemah paling jelas terdengar?', why: 'Zona Lateral Bawah / Kostofrenikus (Pleura): gesekan pleura viseral-parietal paling besar amplitudonya di regio lateral bawah.' }
  ];

  function saveAuscStore() {
    try {
      window.localStorage?.setItem(AUSC_LS_KEY, JSON.stringify({
        quizScore: ui.quizScore,
        quizTotal: ui.quizTotal,
        lmScore: ui.lmScore,
        lmTotal: ui.lmTotal,
        updatedAt: Date.now()
      }));
      (window.CLINED_ONLINE_SYNC?.markDirty || window.CLINED_ONLINE_SYNC?.schedulePush)?.();
    } catch {}
  }
  const _savedAusc = readAuscStore();

  const ui = {
    cat: 'heart',          // 'heart' | 'lung' | 'quiz' | 'landmark'
    selectedId: 'h_normal',
    playingId: null,
    loadingId: null,
    bellMode: false,       // false = Diafragma, true = Bell (low-pass warmth)
    playbackSpeed: 1.0,    // 0.75 (Pelan/Belajar) | 1.0 (Asli) | 1.25 (Cepat)
    rateOverride: null,    // BPM / RR for acoustic fallback
    compareIdx: null,
    // Blind quiz state
    quizPool: 'all',       // 'all' | 'heart' | 'lung'
    quizTargetId: null,
    quizChoices: [],
    quizPicked: null,
    quizScore: Math.max(0, Number(_savedAusc.quizScore) || 0),
    quizTotal: Math.max(0, Number(_savedAusc.quizTotal) || 0),
    // Anatomy landmark quiz state
    lmIdx: 0,
    lmPicked: null,
    lmScore: Math.max(0, Number(_savedAusc.lmScore) || 0),
    lmTotal: Math.max(0, Number(_savedAusc.lmTotal) || 0)
  };

  function ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch {}
    }
    if (!noiseBuf && audioCtx) {
      const len = audioCtx.sampleRate * 4;
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      // Pink-ish weighted noise for natural warm acoustic texture
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
        b6 = w * 0.115926;
      }
    }
    return audioCtx;
  }

  function makeMasterBus(ctx) {
    const master = ctx.createGain();
    master.gain.value = 0.92;
    if (ui.bellMode) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      lp.Q.value = 0.8;
      const boost = ctx.createBiquadFilter();
      boost.type = 'peaking';
      boost.frequency.value = 95;
      boost.gain.value = 5.5;
      master.connect(boost);
      boost.connect(lp);
      lp.connect(ctx.destination);
    } else {
      master.connect(ctx.destination);
    }
    return master;
  }

  // Heart valve thump ("Lub" / "Dub") tuned to be crisp on both phone speakers & headphones
  function scheduleThump(ctx, dest, t, fStart, fEnd, dur, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, fEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    // Subtle acoustic transient (gives phone speakers realistic stethoscope snap)
    if (noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = fStart * 1.45;
      bp.Q.value = 2.0;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(vol * 0.45, t + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.75);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(dest);
      src.start(t, Math.random() * 2, dur + 0.02);
    }
  }

  function scheduleNoiseEnvelope(ctx, dest, t, dur, freq, q, peakGain, shape = 'flat') {
    if (!noiseBuf || dur <= 0.02) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    if (shape === 'diamond') {
      g.gain.linearRampToValueAtTime(peakGain, t + dur * 0.48);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else if (shape === 'decrescendo') {
      g.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.03, dur * 0.12));
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    } else if (shape === 'crescendo') {
      g.gain.exponentialRampToValueAtTime(peakGain, t + dur * 0.88);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else if (shape === 'breath') {
      g.gain.linearRampToValueAtTime(peakGain, t + dur * 0.32);
      g.gain.setValueAtTime(peakGain * 0.92, t + dur * 0.72);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else {
      g.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.03, dur * 0.15));
      g.gain.setValueAtTime(peakGain, t + dur * 0.88);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    }
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(t, Math.random() * 2);
    src.stop(t + dur + 0.03);
  }

  function scheduleCracklePop(ctx, dest, t, freq, dur, vol) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(t, Math.random() * 2.5, dur + 0.01);
  }

  function scheduleHeartCycle(soundId, t, period) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const bus = makeMasterBus(ctx);
    const sysDur = period * 0.34;
    const s2T = t + sysDur;
    const diaDur = Math.max(0.18, period - sysDur);

    // S1 ("Lub") & S2 ("Dub")
    const s1Gain = soundId === 'h_ms' ? 1.15 : (soundId === 'h_mr' ? 0.55 : 0.92);
    const s2Gain = soundId === 'h_as' ? 0.45 : 0.85;
    scheduleThump(ctx, bus, t, 98, 48, 0.105, s1Gain);
    scheduleThump(ctx, bus, s2T, 138, 68, 0.085, s2Gain);

    if (soundId === 'h_s3') {
      scheduleThump(ctx, bus, s2T + Math.min(0.15, diaDur * 0.27), 76, 40, 0.095, 0.68);
    } else if (soundId === 'h_s4') {
      const s4T = t + period - 0.12;
      scheduleThump(ctx, bus, s4T, 72, 38, 0.085, 0.65);
    } else if (soundId === 'h_as') {
      scheduleNoiseEnvelope(ctx, bus, t + 0.04, sysDur - 0.06, 320, 1.3, 0.58, 'diamond');
      scheduleNoiseEnvelope(ctx, bus, t + 0.05, sysDur - 0.08, 620, 1.8, 0.28, 'diamond');
    } else if (soundId === 'h_mr') {
      scheduleNoiseEnvelope(ctx, bus, t + 0.015, sysDur - 0.01, 460, 1.4, 0.52, 'flat');
      scheduleNoiseEnvelope(ctx, bus, t + 0.015, sysDur - 0.01, 860, 1.8, 0.22, 'flat');
    } else if (soundId === 'h_ar') {
      scheduleNoiseEnvelope(ctx, bus, s2T + 0.015, diaDur * 0.78, 980, 1.9, 0.44, 'decrescendo');
      scheduleNoiseEnvelope(ctx, bus, s2T + 0.015, diaDur * 0.72, 1650, 2.2, 0.18, 'decrescendo');
    } else if (soundId === 'h_ms') {
      // Crisp Opening Snap click + low-pitched diastolic rumble
      scheduleThump(ctx, bus, s2T + 0.085, 620, 240, 0.025, 0.48);
      scheduleNoiseEnvelope(ctx, bus, s2T + 0.11, diaDur - 0.14, 130, 1.8, 0.62, 'crescendo');
    } else if (soundId === 'h_pda') {
      // Machinery murmur waxing through systole, peaking right at S2, waning through diastole
      scheduleNoiseEnvelope(ctx, bus, t + 0.02, sysDur, 360, 1.4, 0.54, 'crescendo');
      scheduleNoiseEnvelope(ctx, bus, s2T, diaDur * 0.82, 340, 1.4, 0.52, 'decrescendo');
    } else if (soundId === 'h_rub') {
      // Triphasic leathery scratchy rub (gain normalized to match MP3 stethoscope loudness)
      scheduleNoiseEnvelope(ctx, bus, t + sysDur * 0.35, 0.10, 740, 2.4, 0.64, 'diamond');
      scheduleNoiseEnvelope(ctx, bus, s2T + 0.07, 0.09, 680, 2.2, 0.56, 'diamond');
      scheduleNoiseEnvelope(ctx, bus, t + period - 0.12, 0.08, 620, 2.2, 0.50, 'diamond');
    }
  }

  function scheduleLungCycle(soundId, t, period) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const bus = makeMasterBus(ctx);

    const isProlongedExp = soundId === 'l_wheeze' || soundId === 'l_rhonchi';
    const isBronchial = soundId === 'l_bronchial';
    const inspDur = isProlongedExp ? period * 0.32 : (isBronchial ? period * 0.36 : period * 0.44);
    const pause = isBronchial ? period * 0.08 : period * 0.03;
    const expT = t + inspDur + pause;
    const expDur = Math.max(0.35, period - inspDur - pause - 0.08);

    if (soundId === 'l_vesicular') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 220, 0.85, 0.56, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.42, 180, 0.9, 0.24, 'decrescendo');
    } else if (soundId === 'l_bronchial') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 580, 1.5, 0.46, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.85, 640, 1.5, 0.62, 'breath');
    } else if (soundId === 'l_wheeze') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 240, 0.9, 0.34, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.92, 320, 1.0, 0.32, 'breath');
      // Polyphonic musical wheeze harmonics during prolonged expiration
      const freqs = [440, 565, 745];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        const st = expT + idx * 0.04;
        const wd = expDur * (0.86 - idx * 0.06);
        osc.frequency.setValueAtTime(f, st);
        osc.frequency.linearRampToValueAtTime(f * 0.93, st + wd);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.11 - idx * 0.02, st + wd * 0.22);
        g.gain.setValueAtTime(0.095 - idx * 0.02, st + wd * 0.72);
        g.gain.linearRampToValueAtTime(0.0001, st + wd);
        osc.connect(g);
        g.connect(bus);
        osc.start(st);
        osc.stop(st + wd + 0.03);
      });
    } else if (soundId === 'l_fine_crackle') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 220, 0.9, 0.36, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.45, 190, 0.9, 0.16, 'decrescendo');
      // 13 crisp Velcro-like micro-pops clustered in LATE inspiration
      for (let i = 0; i < 13; i++) {
        const frac = 0.56 + (i / 13) * 0.40 + (Math.random() * 0.02);
        scheduleCracklePop(ctx, bus, t + inspDur * frac, 1900 + Math.random() * 900, 0.011, 0.55 + Math.random() * 0.25);
      }
    } else if (soundId === 'l_coarse_crackle') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 230, 0.9, 0.34, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.65, 210, 0.9, 0.24, 'breath');
      // Lower-pitched bubbling pops in early inspiration & expiration
      for (let i = 0; i < 7; i++) {
        const frac = 0.12 + (i / 7) * 0.68;
        scheduleCracklePop(ctx, bus, t + inspDur * frac, 540 + Math.random() * 340, 0.028, 0.62 + Math.random() * 0.2);
      }
      for (let i = 0; i < 4; i++) {
        const frac = 0.12 + (i / 4) * 0.52;
        scheduleCracklePop(ctx, bus, expT + expDur * frac, 480 + Math.random() * 260, 0.030, 0.52);
      }
    } else if (soundId === 'l_rhonchi') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 220, 0.9, 0.30, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.88, 175, 1.8, 0.45, 'breath');
      // Low snoring rattle with AM flutter
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, expT);
      osc.frequency.linearRampToValueAtTime(125, expT + expDur * 0.85);
      lfo.frequency.value = 21;
      lfoG.gain.value = 0.08;
      bp.type = 'bandpass';
      bp.frequency.value = 210;
      bp.Q.value = 1.6;
      g.gain.setValueAtTime(0.0001, expT);
      g.gain.linearRampToValueAtTime(0.18, expT + 0.14);
      g.gain.setValueAtTime(0.16, expT + expDur * 0.72);
      g.gain.linearRampToValueAtTime(0.0001, expT + expDur * 0.88);
      lfo.connect(lfoG);
      lfoG.connect(g.gain);
      osc.connect(bp);
      bp.connect(g);
      g.connect(bus);
      osc.start(expT);
      lfo.start(expT);
      osc.stop(expT + expDur * 0.90);
      lfo.stop(expT + expDur * 0.90);
    } else if (soundId === 'l_stridor') {
      // High-pitched monophonic harsh crowing strictly during INSPIRATION
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 850, 1.6, 0.42, 'breath');
      [660, 1320].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'sine';
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = f;
        bp.Q.value = 3.0;
        osc.frequency.setValueAtTime(f * 0.96, t);
        osc.frequency.linearRampToValueAtTime(f * 1.04, t + inspDur * 0.55);
        osc.frequency.linearRampToValueAtTime(f * 0.98, t + inspDur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.10, t + inspDur * 0.18);
        g.gain.setValueAtTime(idx === 0 ? 0.20 : 0.09, t + inspDur * 0.80);
        g.gain.linearRampToValueAtTime(0.0001, t + inspDur);
        osc.connect(bp);
        bp.connect(g);
        g.connect(bus);
        osc.start(t);
        osc.stop(t + inspDur + 0.03);
      });
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.5, 220, 0.9, 0.20, 'decrescendo');
    } else if (soundId === 'l_pleural_rub') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 210, 0.9, 0.28, 'breath');
      scheduleNoiseEnvelope(ctx, bus, t + inspDur * 0.55, inspDur * 0.38, 520, 2.4, 0.52, 'diamond');
      scheduleNoiseEnvelope(ctx, bus, expT + 0.05, expDur * 0.34, 480, 2.4, 0.48, 'diamond');
    } else if (soundId === 'l_diminished') {
      scheduleNoiseEnvelope(ctx, bus, t, inspDur, 180, 0.8, 0.09, 'breath');
      scheduleNoiseEnvelope(ctx, bus, expT, expDur * 0.35, 160, 0.9, 0.04, 'decrescendo');
    }
  }

  function stop() {
    playSeq += 1;
    if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (activeBufferSrc) {
      try { activeBufferSrc.stop(); } catch {}
      try { activeBufferSrc.disconnect(); } catch {}
      activeBufferSrc = null;
    }
    if (activeAnalyser) {
      try { activeAnalyser.disconnect(); } catch {}
      activeAnalyser = null;
      analyserData = null;
    }
    const cvs = document.getElementById('coassAuscLiveScope');
    if (cvs) {
      const g = cvs.getContext?.('2d');
      if (g) g.clearRect(0, 0, cvs.width, cvs.height);
    }
    ui.playingId = null;
    ui.loadingId = null;
    updatePhaseDom(0, '', false);
  }

  function drawLiveScope() {
    const cvs = document.getElementById('coassAuscLiveScope');
    if (!cvs || !activeAnalyser || !analyserData) return;
    const g = cvs.getContext?.('2d');
    if (!g) return;
    activeAnalyser.getByteTimeDomainData(analyserData);
    const w = cvs.width, h = cvs.height;
    g.clearRect(0, 0, w, h);
    g.save();
    g.strokeStyle = 'rgba(56, 189, 248, 0.92)';
    g.lineWidth = 2;
    g.shadowColor = 'rgba(56, 189, 248, 0.55)';
    g.shadowBlur = 6;
    g.beginPath();
    const step = w / analyserData.length;
    for (let i = 0; i < analyserData.length; i++) {
      const v = (analyserData[i] - 128) / 128;
      const x = i * step;
      const y = h * 0.5 + v * (h * 0.42);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.restore();
  }

  function updatePhaseDom(frac, cat, isRealClip = false) {
    const cursor = document.getElementById('coassAuscCursor');
    const lbl = document.getElementById('coassAuscPhaseLbl');
    if (cursor) cursor.style.left = `${Math.max(0, Math.min(100, frac * 100)).toFixed(1)}%`;
    if (lbl) {
      if (!cat) { lbl.textContent = 'Siap diputar · Rekaman Stetoskop Asli'; return; }
      if (isRealClip) {
        const spTxt = ui.playbackSpeed !== 1 ? ` · ${ui.playbackSpeed}×` : '';
        lbl.textContent = `Rekaman Stetoskop Asli · ${ui.bellMode ? 'Filter Bell' : 'Diafragma'}${spTxt}`;
        return;
      }
      if (cat === 'heart') {
        lbl.textContent = frac < 0.11 ? 'S1 ("Lub")' : (frac < 0.34 ? 'Fase Sistole' : (frac < 0.44 ? 'S2 ("Dub")' : 'Fase Diastole'));
      } else {
        lbl.textContent = frac < 0.44 ? 'Fase Inspirasi' : 'Fase Ekspirasi';
      }
    }
  }

  function startSynthFallback(meta, ctx) {
    const rate = Number(ui.rateOverride) || meta.rateDef;
    cycleDurSec = meta.cat === 'heart' ? (60 / Math.max(45, Math.min(150, rate))) : (60 / Math.max(10, Math.min(36, rate)));
    const soundId = meta.id;
    const fire = () => {
      if (ui.playingId !== soundId) return;
      cycleStartCtx = ctx.currentTime + 0.03;
      if (meta.cat === 'heart') scheduleHeartCycle(soundId, cycleStartCtx, cycleDurSec);
      else scheduleLungCycle(soundId, cycleStartCtx, cycleDurSec);
    };
    fire();
    loopTimer = setInterval(fire, Math.round(cycleDurSec * 1000));
    const tick = () => {
      if (ui.playingId !== soundId) return;
      const elapsed = Math.max(0, ctx.currentTime - cycleStartCtx);
      updatePhaseDom((elapsed % cycleDurSec) / cycleDurSec, meta.cat, false);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  async function loadRealBuffer(meta, ctx) {
    if (decodedCache.has(meta.audioSrc)) return decodedCache.get(meta.audioSrc);
    const res = await fetch(meta.audioSrc, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arr = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(arr);
    decodedCache.set(meta.audioSrc, buf);
    return buf;
  }

  function play(soundId, rerender) {
    const meta = SOUNDS.find(s => s.id === soundId);
    if (!meta) return;
    if (ui.playingId === soundId || ui.loadingId === soundId) {
      stop();
      rerender?.();
      return;
    }
    stop();
    const ctx = ensureAudio();
    if (!ctx) {
      window.showToast?.('Browser ini tidak mendukung Web Audio API.');
      return;
    }

    if (!meta.audioSrc) {
      ui.playingId = soundId;
      startSynthFallback(meta, ctx);
      rerender?.();
      return;
    }

    const mySeq = ++playSeq;
    ui.loadingId = soundId;
    rerender?.();

    loadRealBuffer(meta, ctx).then(buf => {
      if (mySeq !== playSeq) return;
      const bus = makeMasterBus(ctx);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const spd = Math.max(0.65, Math.min(1.4, Number(ui.playbackSpeed) || 1.0));
      src.playbackRate.value = spd;
      src.connect(analyser);
      analyser.connect(bus);
      src.start(0);
      activeBufferSrc = src;
      activeAnalyser = analyser;
      analyserData = new Uint8Array(analyser.frequencyBinCount);
      ui.loadingId = null;
      ui.playingId = soundId;
      cycleStartCtx = ctx.currentTime;
      const visualCycle = (meta.cat === 'heart' ? (120 / meta.rateDef) : (120 / meta.rateDef)) / spd;
      const tick = () => {
        if (mySeq !== playSeq || ui.playingId !== soundId) return;
        const elapsed = Math.max(0, ctx.currentTime - cycleStartCtx);
        updatePhaseDom((elapsed % visualCycle) / visualCycle, meta.cat, true);
        drawLiveScope();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      rerender?.();
    }).catch(() => {
      if (mySeq !== playSeq) return;
      ui.loadingId = null;
      ui.playingId = soundId;
      startSynthFallback(meta, ctx);
      rerender?.();
    });
  }

  /* ── HOSPITAL-GRADE PHONOCARDIOGRAM (PCG+ECG) & RESPIROGRAM MONITOR SVG ─ */
  function detWave(seed, idx) {
    const x = Math.sin(seed * 12.9898 + idx * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function buildOscBurst(x0, x1, yMid, maxAmp, count, shape, color, strokeW = 1.6, seed = 1) {
    let d = '';
    const span = Math.max(4, x1 - x0);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = x0 + t * span;
      let env = 1;
      if (shape === 'valve') env = Math.sin(t * Math.PI) * (0.68 + 0.32 * detWave(seed, i));
      else if (shape === 'diamond') env = Math.sin(t * Math.PI) * (0.62 + 0.38 * detWave(seed, i));
      else if (shape === 'plateau') env = (t < 0.08 ? t / 0.08 : (t > 0.92 ? (1 - t) / 0.08 : 1)) * (0.68 + 0.32 * detWave(seed, i));
      else if (shape === 'decrescendo') env = Math.pow(1 - t, 1.35) * (0.65 + 0.35 * detWave(seed, i));
      else if (shape === 'crescendo') env = (0.38 + 0.62 * Math.pow(t, 1.25)) * (0.65 + 0.35 * detWave(seed, i));
      else if (shape === 'machinery') env = (0.35 + 0.65 * Math.sin(t * Math.PI)) * (0.7 + 0.3 * detWave(seed, i));
      else if (shape === 'breath') env = Math.pow(Math.sin(t * Math.PI), 0.72) * (0.55 + 0.45 * detWave(seed, i));
      const h = Math.max(1.5, maxAmp * env);
      d += `M${x.toFixed(1)},${(yMid - h).toFixed(1)} L${x.toFixed(1)},${(yMid + h).toFixed(1)} `;
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round"/>`;
  }

  function buildEcgCyclePath(xStart, cycleW, isAfib) {
    const y = 40;
    const rX = xStart + cycleW * 0.14;
    if (isAfib) {
      // Irregular fibrillatory f-waves, NO P-wave, narrow QRS, smooth T
      let p = `M${xStart.toFixed(1)},${y}`;
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const fx = xStart + (rX - 8 - xStart) * (i / steps);
        const fy = y + (i % 2 === 0 ? -2.2 : 2.2);
        p += ` L${fx.toFixed(1)},${fy.toFixed(1)}`;
      }
      p += ` L${(rX - 4).toFixed(1)},${y + 3} L${rX.toFixed(1)},${y - 20} L${(rX + 4).toFixed(1)},${y + 5} L${(rX + 8).toFixed(1)},${y}`;
      const tX = xStart + cycleW * 0.44;
      p += ` Q${(tX - 10).toFixed(1)},${y} ${tX.toFixed(1)},${y - 7} Q${(tX + 10).toFixed(1)},${y} ${(tX + 18).toFixed(1)},${y}`;
      const endX = xStart + cycleW;
      const tailSteps = 12;
      for (let i = 1; i <= tailSteps; i++) {
        const fx = (tX + 18) + (endX - (tX + 18)) * (i / tailSteps);
        const fy = y + (i % 2 === 0 ? -2.4 : 2.0);
        p += ` L${fx.toFixed(1)},${fy.toFixed(1)}`;
      }
      return p;
    }
    const pX = xStart + cycleW * 0.04;
    const tX = xStart + cycleW * 0.44;
    const endX = xStart + cycleW;
    return `M${xStart.toFixed(1)},${y} ` +
      `Q${(pX + 5).toFixed(1)},${y - 6.5} ${(pX + 12).toFixed(1)},${y} ` +
      `L${(rX - 6).toFixed(1)},${y} L${(rX - 3).toFixed(1)},${y + 3.5} L${rX.toFixed(1)},${y - 21} L${(rX + 3.5).toFixed(1)},${y + 5.5} L${(rX + 7).toFixed(1)},${y} ` +
      `L${(tX - 14).toFixed(1)},${y} Q${tX.toFixed(1)},${y - 10} ${(tX + 16).toFixed(1)},${y} ` +
      `L${endX.toFixed(1)},${y}`;
  }

  function buildWaveformSvg(sound) {
    const isHeart = sound.cat === 'heart';
    const W = 680, H = 160;
    const gridId = `coassGrid_${sound.id}`;
    let body = '';

    if (isHeart) {
      const yMid = 94;
      const isAfib = sound.id === 'h_af';
      // 2 full cardiac cycles (or 3 irregular cycles for AFib)
      const beats = isAfib
        ? [{ x: 18, w: 184 }, { x: 202, w: 266 }, { x: 468, w: 196 }]
        : [{ x: 24, w: 316 }, { x: 340, w: 316 }];

      // ECG Lead II Top Reference Track
      let ecgPath = '';
      beats.forEach(b => { ecgPath += buildEcgCyclePath(b.x, b.w, isAfib) + ' '; });
      body += `<text x="${W - 14}" y="14" text-anchor="end" font-size="8.5" font-weight="800" fill="#4ade80" letter-spacing="0.06em">ECG LEAD II</text>`;
      body += `<path d="${ecgPath}" fill="none" stroke="#22c55e" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;

      // PCG Baseline
      body += `<text x="${W - 14}" y="61" text-anchor="end" font-size="8.5" font-weight="800" fill="#38bdf8" letter-spacing="0.06em">PHONOCARDIOGRAM (PCG)</text>`;
      body += `<line x1="12" y1="${yMid}" x2="${W - 12}" y2="${yMid}" stroke="#38bdf8" stroke-opacity="0.28" stroke-width="1.2"/>`;

      beats.forEach((b, bIdx) => {
        const s1X = b.x + b.w * 0.14;
        const s2X = b.x + b.w * 0.49;
        const nextS1X = b.x + b.w;
        const s1Amp = sound.id === 'h_ms' ? 31 : (sound.id === 'h_af' ? (bIdx === 1 ? 26 : 19) : 25);
        const s2Amp = sound.id === 'h_as' ? 12 : 21;

        // Systole & Diastole Phase Tint Strips along bottom timeline
        const sysTint = ['h_as', 'h_mr', 'h_pda', 'h_rub'].includes(sound.id) ? '#ef4444' : '#38bdf8';
        const diaTint = ['h_ar', 'h_ms', 'h_s3', 'h_s4', 'h_pda'].includes(sound.id) ? '#f59e0b' : '#64748b';
        body += `<rect x="${(s1X + 4).toFixed(1)}" y="138" width="${Math.max(12, s2X - s1X - 8).toFixed(1)}" height="12" rx="6" fill="${sysTint}" fill-opacity="0.22"/>`;
        body += `<text x="${((s1X + s2X) / 2).toFixed(1)}" y="147" text-anchor="middle" font-size="8.2" font-weight="800" fill="${sysTint === '#ef4444' ? '#fca5a5' : '#7dd3fc'}">SISTOLE</text>`;
        body += `<rect x="${(s2X + 4).toFixed(1)}" y="138" width="${Math.max(12, nextS1X - s2X - 10).toFixed(1)}" height="12" rx="6" fill="${diaTint}" fill-opacity="0.20"/>`;
        body += `<text x="${((s2X + nextS1X) / 2).toFixed(1)}" y="147" text-anchor="middle" font-size="8.2" font-weight="800" fill="${diaTint === '#f59e0b' ? '#fcd34d' : '#94a3b8'}">DIASTOLE</text>`;

        // Pathologic Murmur / Extra Sound Envelopes + Oscillations
        if (sound.id === 'h_as') {
          const m0 = s1X + 12, m1 = s2X - 10, xm = (m0 + m1) / 2;
          body += `<polygon points="${m0},${yMid} ${xm},${yMid - 23} ${m1},${yMid} ${xm},${yMid + 23}" fill="#ef4444" fill-opacity="0.16" stroke="#f87171" stroke-opacity="0.65" stroke-width="1.3"/>`;
          body += buildOscBurst(m0 + 2, m1 - 2, yMid, 21, 24, 'diamond', '#fb7185', 1.5, 3 + bIdx);
        } else if (sound.id === 'h_mr') {
          const m0 = s1X + 6, m1 = s2X - 6;
          body += `<rect x="${m0}" y="${yMid - 18}" width="${m1 - m0}" height="36" rx="4" fill="#ef4444" fill-opacity="0.14" stroke="#f87171" stroke-opacity="0.65" stroke-width="1.3"/>`;
          body += buildOscBurst(m0 + 2, m1 - 2, yMid, 17, 28, 'plateau', '#fb7185', 1.45, 5 + bIdx);
        } else if (sound.id === 'h_ar') {
          const m0 = s2X + 7, m1 = nextS1X - 24;
          body += `<polygon points="${m0},${yMid - 21} ${m1},${yMid} ${m0},${yMid + 21}" fill="#f59e0b" fill-opacity="0.16" stroke="#fbbf24" stroke-opacity="0.7" stroke-width="1.3"/>`;
          body += buildOscBurst(m0 + 2, m1 - 4, yMid, 19, 30, 'decrescendo', '#fbbf24', 1.45, 7 + bIdx);
        } else if (sound.id === 'h_ms') {
          const osX = s2X + 20;
          body += buildOscBurst(osX - 2, osX + 2, yMid, 17, 4, 'valve', '#f43f5e', 1.8, 9);
          body += `<text x="${osX}" y="${yMid - 21}" text-anchor="middle" font-size="8" font-weight="900" fill="#fda4af">OS</text>`;
          const m0 = osX + 7, m1 = nextS1X - 8;
          body += `<polygon points="${m0},${yMid - 8} ${m1},${yMid - 19} ${m1},${yMid + 19} ${m0},${yMid + 8}" fill="#a855f7" fill-opacity="0.18" stroke="#c084fc" stroke-opacity="0.7" stroke-width="1.3"/>`;
          body += buildOscBurst(m0 + 2, m1 - 2, yMid, 16, 26, 'crescendo', '#c084fc', 1.5, 11 + bIdx);
        } else if (sound.id === 'h_pda') {
          const m0 = s1X + 8, m1 = nextS1X - 18;
          body += `<polygon points="${m0},${yMid - 7} ${s2X},${yMid - 24} ${m1},${yMid - 5} ${m1},${yMid + 5} ${s2X},${yMid + 24} ${m0},${yMid + 7}" fill="#3b82f6" fill-opacity="0.18" stroke="#60a5fa" stroke-opacity="0.75" stroke-width="1.3"/>`;
          body += buildOscBurst(m0 + 2, m1 - 2, yMid, 22, 42, 'machinery', '#60a5fa', 1.45, 13 + bIdx);
        } else if (sound.id === 'h_s3') {
          const s3X = s2X + 28;
          body += buildOscBurst(s3X - 5, s3X + 5, yMid, 15, 7, 'valve', '#fbbf24', 1.8, 15);
          body += `<text x="${s3X}" y="${yMid - 20}" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fcd34d">S3</text>`;
        } else if (sound.id === 'h_s4') {
          const s4X = s1X - 22;
          if (s4X > 16) {
            body += buildOscBurst(s4X - 5, s4X + 5, yMid, 14, 7, 'valve', '#fbbf24', 1.8, 17);
            body += `<text x="${s4X}" y="${yMid - 20}" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fcd34d">S4</text>`;
          }
        } else if (sound.id === 'h_rub') {
          const c1 = (s1X + s2X) / 2, c2 = s2X + 26, c3 = nextS1X - 24;
          [c1, c2, c3].forEach((cx, k) => {
            body += buildOscBurst(cx - 12, cx + 12, yMid, 20, 10, 'diamond', '#fb7185', 1.7, 20 + k);
          });
        }

        // Crisp S1 & S2 Valve Oscillation Bursts
        body += buildOscBurst(s1X - 7, s1X + 7, yMid, s1Amp, 9, 'valve', '#2dd4bf', 1.9, 1 + bIdx);
        body += buildOscBurst(s2X - 5.5, s2X + 5.5, yMid, s2Amp, 7, 'valve', '#38bdf8', 1.9, 2 + bIdx);
        body += `<text x="${s1X.toFixed(1)}" y="131" text-anchor="middle" font-size="9" font-weight="900" fill="#5eead4">S1</text>`;
        body += `<text x="${s2X.toFixed(1)}" y="131" text-anchor="middle" font-size="9" font-weight="900" fill="#7dd3fc">S2</text>`;
      });
    } else {
      // PULMONARY MONITOR: Top Airflow Curve + Main Acoustic Respirogram (2 full breath cycles)
      const yMid = 96;
      const isLongExp = sound.id === 'l_wheeze' || sound.id === 'l_rhonchi';
      const isBronch = sound.id === 'l_bronchial';
      const cycles = [{ x: 20, w: 318 }, { x: 342, w: 318 }];

      body += `<text x="${W - 14}" y="14" text-anchor="end" font-size="8.5" font-weight="800" fill="#38bdf8" letter-spacing="0.06em">SIKLUS NAPAS (FLOW)</text>`;
      body += `<text x="${W - 14}" y="61" text-anchor="end" font-size="8.5" font-weight="800" fill="#2dd4bf" letter-spacing="0.06em">AKUSTIK PARU (RESPIROGRAM)</text>`;
      body += `<line x1="12" y1="${yMid}" x2="${W - 12}" y2="${yMid}" stroke="#2dd4bf" stroke-opacity="0.28" stroke-width="1.2"/>`;

      let flowPath = '';
      cycles.forEach((c, cIdx) => {
        const inspW = isLongExp ? c.w * 0.30 : (isBronch ? c.w * 0.36 : c.w * 0.44);
        const gapW = isBronch ? c.w * 0.08 : 6;
        const expX = c.x + inspW + gapW;
        const expW = c.w - inspW - gapW - 8;

        // Top Airflow Wave (Up = Inspiration, Down = Expiration)
        flowPath += `M${c.x},36 Q${(c.x + inspW * 0.5).toFixed(1)},12 ${(c.x + inspW).toFixed(1)},36 `;
        flowPath += `L${expX.toFixed(1)},36 Q${(expX + expW * 0.45).toFixed(1)},52 ${(expX + expW).toFixed(1)},36 `;

        // Bottom Timeline Phase Badges
        body += `<rect x="${c.x}" y="138" width="${inspW.toFixed(1)}" height="12" rx="6" fill="#22c55e" fill-opacity="0.22"/>`;
        body += `<text x="${(c.x + inspW / 2).toFixed(1)}" y="147" text-anchor="middle" font-size="8.2" font-weight="800" fill="#86efac">INSPIRASI</text>`;
        body += `<rect x="${expX.toFixed(1)}" y="138" width="${expW.toFixed(1)}" height="12" rx="6" fill="#38bdf8" fill-opacity="0.20"/>`;
        body += `<text x="${(expX + expW / 2).toFixed(1)}" y="147" text-anchor="middle" font-size="8.2" font-weight="800" fill="#7dd3fc">${isLongExp ? 'EKSPIRASI MEMANJANG' : 'EKSPIRASI'}</text>`;

        if (sound.id === 'l_vesicular') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 22, 34, 'breath', '#34d399', 1.6, 1 + cIdx);
          body += buildOscBurst(expX + 2, expX + expW * 0.46, yMid, 12, 16, 'decrescendo', '#38bdf8', 1.5, 2 + cIdx);
        } else if (sound.id === 'l_bronchial') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 21, 26, 'breath', '#38bdf8', 1.7, 3 + cIdx);
          body += buildOscBurst(expX + 4, expX + expW - 4, yMid, 27, 36, 'breath', '#fb7185', 1.8, 4 + cIdx);
        } else if (sound.id === 'l_wheeze') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 14, 22, 'breath', '#34d399', 1.4, 5 + cIdx);
          // Glowing musical sinusoidal wheeze across prolonged expiration
          let wp = `M${(expX + 4).toFixed(1)},${yMid}`;
          const segs = 22;
          for (let i = 1; i <= segs; i++) {
            const wx = expX + 4 + ((expW - 10) * i) / segs;
            const env = Math.sin((i / segs) * Math.PI);
            const wy = yMid + (i % 2 === 0 ? -1 : 1) * (24 * env);
            wp += ` L${wx.toFixed(1)},${wy.toFixed(1)}`;
          }
          body += `<path d="${wp}" fill="none" stroke="#fbbf24" stroke-width="2.3" stroke-linejoin="round"/>`;
        } else if (sound.id === 'l_fine_crackle') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 14, 28, 'breath', '#38bdf8', 1.4, 6 + cIdx);
          body += buildOscBurst(expX + 2, expX + expW * 0.4, yMid, 8, 12, 'decrescendo', '#38bdf8', 1.3, 7 + cIdx);
          // Crisp dense Velcro micro-spikes in LATE INSPIRATION
          for (let i = 0; i < 11; i++) {
            const sx = c.x + inspW * (0.52 + (i / 11) * 0.44);
            const sh = 18 + (i % 3) * 5;
            body += `<line x1="${sx.toFixed(1)}" y1="${yMid - sh}" x2="${sx.toFixed(1)}" y2="${yMid + sh}" stroke="#f43f5e" stroke-width="2" stroke-linecap="round"/>`;
          }
        } else if (sound.id === 'l_coarse_crackle') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 14, 24, 'breath', '#38bdf8', 1.4, 8 + cIdx);
          body += buildOscBurst(expX + 2, expX + expW * 0.65, yMid, 12, 20, 'breath', '#38bdf8', 1.4, 9 + cIdx);
          [0.14, 0.32, 0.52, 0.72, 0.88].forEach((f, k) => {
            const sx = c.x + inspW * f;
            body += `<circle cx="${sx.toFixed(1)}" cy="${yMid}" r="${6 + (k % 2) * 2}" fill="#f59e0b" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.8"/>`;
          });
          [0.18, 0.42, 0.64].forEach(f => {
            const sx = expX + expW * f;
            body += `<circle cx="${sx.toFixed(1)}" cy="${yMid}" r="6" fill="#f59e0b" fill-opacity="0.40" stroke="#fbbf24" stroke-width="1.8"/>`;
          });
        } else if (sound.id === 'l_rhonchi') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 13, 20, 'breath', '#34d399', 1.4, 10 + cIdx);
          body += buildOscBurst(expX + 6, expX + expW - 6, yMid, 24, 34, 'plateau', '#c084fc', 2.4, 11 + cIdx);
        } else if (sound.id === 'l_stridor') {
          // Intense crimson monophonic inspiratory wave (RED FLAG!)
          let sp = `M${(c.x + 4).toFixed(1)},${yMid}`;
          const segs = 28;
          for (let i = 1; i <= segs; i++) {
            const sx = c.x + 4 + ((inspW - 8) * i) / segs;
            const env = Math.sin((i / segs) * Math.PI);
            const sy = yMid + (i % 2 === 0 ? -1 : 1) * (27 * env);
            sp += ` L${sx.toFixed(1)},${sy.toFixed(1)}`;
          }
          body += `<path d="${sp}" fill="none" stroke="#f43f5e" stroke-width="2.4" stroke-linejoin="round"/>`;
          body += buildOscBurst(expX + 4, expX + expW * 0.48, yMid, 9, 14, 'decrescendo', '#64748b', 1.4, 12 + cIdx);
        } else if (sound.id === 'l_pleural_rub') {
          body += buildOscBurst(c.x + 4, c.x + inspW - 4, yMid, 12, 22, 'breath', '#38bdf8', 1.3, 13 + cIdx);
          body += buildOscBurst(c.x + inspW * 0.56, c.x + inspW - 4, yMid, 25, 14, 'diamond', '#fb7185', 2.1, 14 + cIdx);
          body += buildOscBurst(expX + 6, expX + expW * 0.42, yMid, 24, 14, 'diamond', '#fb7185', 2.1, 15 + cIdx);
        } else {
          // Diminished / Silent Chest
          body += `<line x1="${c.x + 4}" y1="${yMid}" x2="${expX + expW - 4}" y2="${yMid}" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 5"/>`;
          body += buildOscBurst(c.x + 12, c.x + inspW - 12, yMid, 4.5, 16, 'breath', '#64748b', 1.2, 16 + cIdx);
        }
      });
      body += `<path d="${flowPath}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>`;
    }

    return `<div class="coass-ausc-monitor ${ui.playingId === sound.id ? 'is-playing' : ''}">
      <div class="coass-ausc-mon-bar">
        <span class="coass-ausc-mon-title"><i class="coass-ausc-led ${ui.playingId === sound.id ? 'is-live' : ''}"></i> ${isHeart ? 'MONITOR PCG + ECG LEAD II' : 'MONITOR AKUSTIK PARU'}</span>
        <span class="coass-ausc-mon-meta">${esc(sound.mnem)}</span>
      </div>
      <div class="coass-ausc-wave-wrap">
        <svg viewBox="0 0 ${W} ${H}" class="coass-ausc-svg" role="img" aria-label="Diagram gelombang klinis ${esc(sound.name)}">
          <defs>
            <pattern id="${gridId}" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e3a5f" stroke-opacity="0.45" stroke-width="0.8"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${gridId})"/>
          ${body}
        </svg>
        <canvas id="coassAuscLiveScope" class="coass-ausc-live-canvas" width="680" height="160" aria-hidden="true"></canvas>
        <div class="coass-ausc-cursor" id="coassAuscCursor"></div>
      </div>
    </div>`;
  }

  function renderChestMapSvg(activeId) {
    return `<div class="coass-ausc-map-card">
      <div class="coass-ausc-map-head">
        <div>
          <b>${duo('heart-organ', 16, 'coass-ico')} Peta 5 Titik Auskultasi Jantung (A–P–E–T–M)</b>
          <small>Klik titik anatomi pada dada atau daftar di samping untuk langsung memutar suaranya.</small>
        </div>
        <span class="coass-badge coass-badge-slate">Tampak Anterior</span>
      </div>
      <div class="coass-ausc-chest">
        <div class="coass-ausc-stage">
          <svg viewBox="-12 0 300 250" class="coass-ausc-chest-svg" role="img" aria-label="Peta Anatomi 5 Titik Auskultasi Jantung A-P-E-T-M">
            <!-- Orientation Pill Badges -->
            <rect x="-4" y="10" width="54" height="18" rx="9" fill="#e2e8f0" fill-opacity="0.9"/>
            <text x="23" y="22.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#475569">KANAN</text>
            <rect x="226" y="10" width="54" height="18" rx="9" fill="#e2e8f0" fill-opacity="0.9"/>
            <text x="253" y="22.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#475569">KIRI</text>

            <!-- Natural Anatomical Torso Silhouette (clean open-neck bust) -->
            <path d="M114,8 L114,32 C108,39 84,42 54,50 C34,56 26,74 30,104 L42,118 C46,154 48,198 54,238 L226,238 C232,198 234,154 238,118 L250,104 C254,74 246,56 226,50 C196,42 172,39 166,32 L166,8 Z"
              fill="#f1f5f9"/>
            <path d="M114,10 L114,32 C108,39 84,42 54,50 C34,56 26,74 30,104 L42,118 C46,154 48,198 54,238 L226,238 C232,198 234,154 238,118 L250,104 C254,74 246,56 226,50 C196,42 172,39 166,32 L166,10"
              fill="none" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- Subtle Collarbone / Neck Hollow -->
            <path d="M118,34 C128,42 152,42 162,34" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round"/>

            <!-- Translucent Anatomical Lungs -->
            <path d="M126,64 C112,58 84,66 70,96 C58,124 58,166 64,196 C78,200 108,194 126,184 Z"
              fill="#fecdd3" fill-opacity="0.48" stroke="#fda4af" stroke-width="1.5"/>
            <path d="M154,64 C168,58 196,66 210,96 C222,124 222,166 216,196 C200,200 178,192 166,180 C158,170 154,152 154,136 Z"
              fill="#fecdd3" fill-opacity="0.48" stroke="#fda4af" stroke-width="1.5"/>

            <!-- Anatomical Heart Silhouette (Great Vessels + Chambers + Apex at ICS 5 LMC) -->
            <g opacity="0.88">
              <!-- Superior Vena Cava -->
              <path d="M118,88 L118,116 L132,116 L132,88 Z" fill="#93c5fd" stroke="#3b82f6" stroke-width="1.2"/>
              <!-- Aortic Arch -->
              <path d="M132,114 C132,86 144,74 156,78 C164,80 166,92 162,106" fill="none" stroke="#f43f5e" stroke-width="9" stroke-linecap="round"/>
              <!-- Pulmonary Trunk -->
              <path d="M144,116 C146,102 158,94 170,94" fill="none" stroke="#818cf8" stroke-width="7" stroke-linecap="round"/>
              <!-- Heart Body -->
              <path d="M132,108 C118,116 116,142 126,162 C138,184 174,196 196,184 C206,176 202,150 186,128 C172,110 150,100 132,108 Z"
                fill="#fb7185" fill-opacity="0.72" stroke="#e11d48" stroke-width="1.8" stroke-linejoin="round"/>
              <!-- Glossy Duolingo Highlight -->
              <path d="M134,124 C128,134 130,148 138,158" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2.4" stroke-linecap="round"/>
            </g>

            <!-- Thoracic Ribcage (Ribs 1–6 defining ICS 1–5) -->
            <g fill="none" stroke="#94a3b8" stroke-opacity="0.58" stroke-linecap="round">
              <!-- Right Ribs (Viewer Left) -->
              <path d="M130,62 C108,60 84,66 72,78" stroke-width="3.6"/>
              <path d="M130,78 C102,77 74,84 62,98" stroke-width="3.8"/>
              <path d="M130,104 C98,104 68,112 58,126" stroke-width="3.8"/>
              <path d="M130,132 C98,134 68,142 58,156" stroke-width="3.8"/>
              <path d="M131,158 C102,164 72,172 60,186" stroke-width="3.8"/>
              <path d="M133,172 C108,186 80,198 64,212" stroke-width="3.6"/>
              <!-- Left Ribs (Viewer Right) -->
              <path d="M150,62 C172,60 196,66 208,78" stroke-width="3.6"/>
              <path d="M150,78 C178,77 206,84 218,98" stroke-width="3.8"/>
              <path d="M150,104 C182,104 212,112 222,126" stroke-width="3.8"/>
              <path d="M150,132 C182,134 212,142 222,156" stroke-width="3.8"/>
              <path d="M149,158 C178,164 208,172 220,186" stroke-width="3.8"/>
              <path d="M147,172 C172,186 200,198 216,212" stroke-width="3.6"/>
            </g>

            <!-- Clavicles (S-Curved Bone Bars) -->
            <path d="M126,50 C104,44 74,45 48,54" fill="none" stroke="#fffdf7" stroke-width="6" stroke-linecap="round"/>
            <path d="M126,50 C104,44 74,45 48,54" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M154,50 C176,44 206,45 232,54" fill="none" stroke="#fffdf7" stroke-width="6" stroke-linecap="round"/>
            <path d="M154,50 C176,44 206,45 232,54" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/>

            <!-- Anatomical Sternum (Manubrium + Angle of Louis + Body + Xiphoid) -->
            <g fill="#fffdf7" stroke="#94a3b8" stroke-width="1.6" stroke-linejoin="round">
              <path d="M128,48 Q140,54 152,48 L155,66 L149,76 L131,76 L125,66 Z"/>
              <rect x="131" y="76" width="18" height="86" rx="6"/>
              <path d="M135,162 L145,162 L140,178 Z"/>
            </g>
            <!-- Sternal Angle of Louis Marker -->
            <line x1="131" y1="76" x2="149" y2="76" stroke="#64748b" stroke-width="1.5"/>

            <!-- Left Midclavicular Line (LMC) Dashed Guide -->
            <line x1="198" y1="45" x2="198" y2="226" stroke="#16a34a" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="4 3"/>
            <text x="198" y="234" text-anchor="middle" font-size="8" font-weight="800" fill="#15803d">LMC KIRI</text>

            <!-- ICS Micro-Guides (cleanly outside left rib margin) -->
            <g font-size="7.8" font-weight="800" fill="#64748b">
              <text x="20" y="94" text-anchor="end">ICS 2</text>
              <line x1="23" y1="91" x2="36" y2="91" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2 2"/>
              <text x="20" y="121" text-anchor="end">ICS 3</text>
              <line x1="23" y1="118" x2="38" y2="118" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2 2"/>
              <text x="20" y="149" text-anchor="end">ICS 4</text>
              <line x1="23" y1="146" x2="40" y2="146" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2 2"/>
              <text x="20" y="179" text-anchor="end">ICS 5</text>
              <line x1="23" y1="176" x2="42" y2="176" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2 2"/>
            </g>

            <!-- 5 Tactile Duolingo-Style Valve Pins -->
            ${CHEST_VALVES.map(v => {
              const isAct = activeId === v.id;
              return `<g class="coass-valve-pin ${isAct ? 'is-active' : ''}" data-coass-act="ausc-valve" data-id="${esc(v.id)}">
                ${isAct ? `<circle cx="${v.x}" cy="${v.y}" r="18" fill="${v.color}" fill-opacity="0.22" class="coass-valve-pulse"/>` : ''}
                <circle cx="${v.x}" cy="${v.y + 2.5}" r="${isAct ? 13 : 11.5}" fill="${v.dark}"/>
                <circle cx="${v.x}" cy="${v.y}" r="${isAct ? 13 : 11.5}" fill="${v.color}" stroke="#ffffff" stroke-width="2.4"/>
                <text x="${v.x}" y="${v.y + 4}" text-anchor="middle" font-size="${isAct ? 11.5 : 10.5}" font-weight="900" fill="#ffffff">${esc(v.code)}</text>
              </g>`;
            }).join('')}
          </svg>
        </div>

        <div class="coass-ausc-valve-list">
          ${CHEST_VALVES.map(v => {
            const isAct = activeId === v.id;
            return `<button type="button" class="coass-valve-row ${isAct ? 'is-active' : ''}" data-coass-act="ausc-valve" data-id="${esc(v.id)}">
              <span class="coass-valve-dot" style="background:${v.color};box-shadow:0 2px 0 ${v.dark}">${esc(v.code)}</span>
              <span class="coass-valve-info">
                <b>${esc(v.name)}</b>
                <small>${esc(v.loc)} · ${esc(v.sound)}</small>
              </span>
              <span class="coass-valve-play">${isAct && ui.playingId === v.id ? duo('sound', 14, 'coass-ico coass-ico-sm') : '›'}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  function renderLungMapSvg(activeId) {
    return `<div class="coass-ausc-map-card">
      <div class="coass-ausc-map-head">
        <div>
          <b>${duo('lungs-organ', 16, 'coass-ico')} Peta Zona Auskultasi Paru &amp; Jalan Napas</b>
          <small>Bandingkan kiri &amp; kanan simetris (pola tangga). Klik titik zona untuk memutar suara khasnya.</small>
        </div>
        <span class="coass-badge coass-badge-slate">Trakea &amp; Paru</span>
      </div>
      <div class="coass-ausc-chest">
        <div class="coass-ausc-stage">
          <svg viewBox="0 0 280 245" class="coass-ausc-chest-svg" role="img" aria-label="Peta Anatomi Zona Auskultasi Paru">
            <rect x="10" y="10" width="54" height="18" rx="9" fill="#e2e8f0" fill-opacity="0.85"/>
            <text x="37" y="22.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#475569">KANAN</text>
            <rect x="216" y="10" width="54" height="18" rx="9" fill="#e2e8f0" fill-opacity="0.85"/>
            <text x="243" y="22.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#475569">KIRI</text>

            <!-- Soft Torso Backdrop (clean open-neck bust) -->
            <path d="M114,8 L114,32 C108,39 84,42 54,50 C34,56 26,74 30,104 L42,118 C46,154 48,196 54,234 L226,234 C232,196 234,154 238,118 L250,104 C254,74 246,56 226,50 C196,42 172,39 166,32 L166,8 Z"
              fill="#f1f5f9"/>
            <path d="M114,10 L114,32 C108,39 84,42 54,50 C34,56 26,74 30,104 L42,118 C46,154 48,196 54,234 L226,234 C232,196 234,154 238,118 L250,104 C254,74 246,56 226,50 C196,42 172,39 166,32 L166,10"
              fill="none" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>

            <!-- Trachea + Cartilage Rings + Main Bronchi -->
            <g>
              <rect x="131" y="22" width="18" height="68" rx="6" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.8"/>
              <line x1="133" y1="34" x2="147" y2="34" stroke="#7dd3fc" stroke-width="2"/>
              <line x1="133" y1="46" x2="147" y2="46" stroke="#7dd3fc" stroke-width="2"/>
              <line x1="133" y1="58" x2="147" y2="58" stroke="#7dd3fc" stroke-width="2"/>
              <line x1="133" y1="70" x2="147" y2="70" stroke="#7dd3fc" stroke-width="2"/>
              <path d="M136,88 L114,106 M144,88 L166,106" stroke="#38bdf8" stroke-width="8" stroke-linecap="round"/>
            </g>

            <!-- Right Lung (3 Lobes with Horizontal & Oblique Fissures) -->
            <path d="M126,70 C110,60 80,70 66,102 C54,132 54,174 62,206 C80,212 110,206 126,196 Z"
              fill="#fda4af" fill-opacity="0.52" stroke="#f43f5e" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M114,106 L96,118 M110,110 L102,138 M98,120 L78,130 M102,138 L86,162" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M62,134 C82,132 106,134 126,136" fill="none" stroke="#e11d48" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="4 3"/>
            <path d="M126,136 C106,158 84,180 64,196" fill="none" stroke="#e11d48" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="4 3"/>

            <!-- Left Lung (2 Lobes with Cardiac Notch & Oblique Fissure) -->
            <path d="M154,70 C170,60 200,70 214,102 C226,132 226,174 218,206 C198,212 174,202 162,188 C154,176 156,158 164,148 C156,136 154,116 154,70 Z"
              fill="#fda4af" fill-opacity="0.52" stroke="#f43f5e" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M166,106 L184,118 M170,110 L178,138 M182,120 L202,130 M178,138 L194,162" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M158,136 C178,156 198,176 218,194" fill="none" stroke="#e11d48" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="4 3"/>

            <!-- Diaphragm Arch -->
            <path d="M58,212 Q100,198 140,210 Q180,198 222,212" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
            <text x="140" y="228" text-anchor="middle" font-size="8" font-weight="800" fill="#64748b">DIAFRAGMA · BANDINGKAN SIMETRIS</text>

            <!-- 6 Tactile Lung Zone Pins -->
            ${LUNG_ZONES.map(z => {
              const isAct = activeId === z.id;
              return `<g class="coass-valve-pin ${isAct ? 'is-active' : ''}" data-coass-act="ausc-valve" data-id="${esc(z.id)}">
                ${isAct ? `<circle cx="${z.x}" cy="${z.y}" r="17" fill="${z.color}" fill-opacity="0.22" class="coass-valve-pulse"/>` : ''}
                <circle cx="${z.x}" cy="${z.y + 2.5}" r="${isAct ? 12.5 : 11}" fill="${z.dark}"/>
                <circle cx="${z.x}" cy="${z.y}" r="${isAct ? 12.5 : 11}" fill="${z.color}" stroke="#ffffff" stroke-width="2.4"/>
                <text x="${z.x}" y="${z.y + 4}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#ffffff">${esc(z.code)}</text>
              </g>`;
            }).join('')}
          </svg>
        </div>

        <div class="coass-ausc-valve-list">
          ${LUNG_ZONES.map(z => {
            const isAct = activeId === z.id;
            return `<button type="button" class="coass-valve-row ${isAct ? 'is-active' : ''}" data-coass-act="ausc-valve" data-id="${esc(z.id)}">
              <span class="coass-valve-dot" style="background:${z.color};box-shadow:0 2px 0 ${z.dark}">${esc(z.code)}</span>
              <span class="coass-valve-info">
                <b>${esc(z.name)}</b>
                <small>${esc(z.loc)} · ${esc(z.sound)}</small>
              </span>
              <span class="coass-valve-play">${isAct && ui.playingId === z.id ? duo('sound', 14, 'coass-ico coass-ico-sm') : '›'}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  /* ── BLIND QUIZ ENGINE ──────────────────────────────────────────────── */
  function startNewQuizQuestion() {
    const pool = ui.quizPool === 'all' ? SOUNDS : SOUNDS.filter(s => s.cat === ui.quizPool);
    const target = pool[Math.floor(Math.random() * pool.length)] || SOUNDS[0];
    const distractors = SOUNDS
      .filter(s => s.id !== target.id && (ui.quizPool === 'all' ? s.cat === target.cat : s.cat === ui.quizPool))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
    ui.quizTargetId = target.id;
    ui.quizChoices = choices.map(c => c.id);
    ui.quizPicked = null;
  }

  /* ── MAIN RENDERER (EMBEDDABLE IN ATLAS, MOD-06, & MOD-09) ──────────── */
  function renderPanel(opts = {}) {
    const compact = Boolean(opts.compact);
    const heartCount = SOUNDS.filter(s => s.cat === 'heart').length;
    const lungCount = SOUNDS.filter(s => s.cat === 'lung').length;
    const list = SOUNDS.filter(s => s.cat === (ui.cat === 'lung' ? 'lung' : 'heart'));
    const cur = SOUNDS.find(s => s.id === ui.selectedId) || list[0];
    const isPlayingCur = ui.playingId === cur.id;
    const isLoadingCur = ui.loadingId === cur.id;
    const compPair = ui.compareIdx !== null ? COMPARE_PAIRS[ui.compareIdx] : null;

    if (ui.cat === 'quiz' && !ui.quizTargetId) startNewQuizQuestion();
    const quizTarget = ui.quizTargetId ? SOUNDS.find(s => s.id === ui.quizTargetId) : null;

    return `<div class="${compact ? '' : 'coass-card'}">
      ${compact ? '' : `<div class="coass-card-head">
        <div>
          <h3>${duo('cbt-stethoscope', 22, 'coass-ico coass-ico-lg')} Audio Auskultasi Jantung &amp; Paru</h3>
          <small>${SOUNDS.length} kasus klinis dengan rekaman stetoskop asli (UMich, HLS-CMDS, Wikimedia), filter Bell/Diafragma, peta anatomi, &amp; Kuis Tebak Suara.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="exam-atlas">Buka Atlas PF ›</button>
        </div>
      </div>`}

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.cat === 'heart' ? 'active' : ''}" data-coass-act="ausc-cat" data-cat="heart">${duo('heart-organ', 14, 'coass-ico coass-ico-sm')} Jantung (${heartCount})</button>
        <button type="button" class="coass-seg-btn ${ui.cat === 'lung' ? 'active' : ''}" data-coass-act="ausc-cat" data-cat="lung">${duo('lungs-organ', 14, 'coass-ico coass-ico-sm')} Paru (${lungCount})</button>
        <button type="button" class="coass-seg-btn ${ui.cat === 'quiz' ? 'active' : ''}" data-coass-act="ausc-cat" data-cat="quiz">Kuis Suara</button>
        <button type="button" class="coass-seg-btn ${ui.cat === 'landmark' ? 'active' : ''}" data-coass-act="ausc-cat" data-cat="landmark">Kuis Landmark</button>
      </div>

      ${ui.cat === 'landmark' ? (() => {
        const curLm = LANDMARK_QUIZ[ui.lmIdx % LANDMARK_QUIZ.length];
        const opts = curLm.cat === 'heart'
          ? [
              ['A', 'Katup Aorta (ICS 2 Parasternal Kanan)'],
              ['P', 'Katup Pulmonal (ICS 2 Parasternal Kiri)'],
              ['E', 'Erb\'s Point (ICS 3 Parasternal Kiri)'],
              ['T', 'Katup Trikuspid (ICS 4–5 Parasternal Kiri Bawah)'],
              ['M', 'Katup Mitral / Apeks (ICS 5 Midklavikula Kiri)']
            ]
          : [
              ['Trakea', 'Trakea / Laring (Suprasternal Anterior)'],
              ['Apeks', 'Apeks Paru (Supraklavikula / Infraklavikula)'],
              ['Bronkial', 'Sentral / Interskapula (Bronkial)'],
              ['Mid', 'Lapang Paru Tengah (Mid-Lung Fields)'],
              ['Basal', 'Basal Paru Bilateral (Posterior Bawah)'],
              ['Pleura', 'Lateral Bawah / Sudut Kostofrenikus (Pleura)']
            ];
        return `<div class="coass-drill-card">
          <div class="coass-card-head" style="margin-bottom:8px">
            <span class="coass-badge ${curLm.cat === 'heart' ? 'coass-badge-red' : 'coass-badge-blue'}">Kuis Landmark Anatomi · ${curLm.cat === 'heart' ? '5 Katup Jantung' : '6 Zona Paru'} (${(ui.lmIdx % LANDMARK_QUIZ.length) + 1}/${LANDMARK_QUIZ.length})</span>
            <span class="coass-badge coass-badge-green">Skor Landmark: ${ui.lmScore}/${ui.lmTotal}</span>
          </div>
          <div class="coass-ausc-lm-box">
            <div style="font-size:13.5px;font-weight:800;line-height:1.5">${esc(curLm.prompt)}</div>
          </div>
          <div style="display:grid;gap:7px">
            ${opts.map(([code, lbl]) => {
              let cls = 'coass-uk-opt';
              if (ui.lmPicked) {
                if (code === curLm.ans) cls += ' is-correct';
                else if (code === ui.lmPicked) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-coass-act="ausc-lmpick" data-code="${esc(code)}">
                <b>${esc(code)}</b> <span>${esc(lbl)}</span>
              </button>`;
            }).join('')}
          </div>
          ${ui.lmPicked ? `<div class="coass-result-box" style="margin-top:10px">
            <b>${ui.lmPicked === curLm.ans ? 'Tepat Sekali!' : 'Kurang Tepat —'} Jawaban: ${esc(curLm.ans)}</b>
            <div style="margin-top:4px;font-size:12.5px">${esc(curLm.why)}</div>
          </div>` : ''}
          <div class="coass-row-actions" style="margin-top:10px">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="ausc-lmnext">Soal Landmark Berikutnya ›</button>
          </div>
        </div>`;
      })() : ui.cat === 'quiz' && quizTarget ? `
        <div class="coass-drill-card">
          <div class="coass-card-head" style="margin-bottom:8px">
            <div class="coass-row-actions">
              ${[['all', `Semua (${SOUNDS.length})`], ['heart', `Jantung (${heartCount})`], ['lung', `Paru (${lungCount})`]].map(([v, l]) =>
                `<button type="button" class="coass-pill-btn ${ui.quizPool === v ? 'active' : ''}" data-coass-act="ausc-qpool" data-pool="${v}">${l}</button>`
              ).join('')}
            </div>
            <span class="coass-badge coass-badge-green">Skor: ${ui.quizScore}/${ui.quizTotal}</span>
          </div>
          <div class="coass-list-item" style="text-align:center;margin-bottom:10px">
            <div style="font-size:13px;font-weight:800;margin-bottom:8px">Dengarkan baik-baik lalu tebak temuan auskultasi (${quizTarget.cat === 'heart' ? 'Jantung' : 'Paru'}):</div>
            <button type="button" class="coass-btn ${ui.playingId === quizTarget.id ? 'coass-btn-danger' : ''}" data-coass-act="ausc-play" data-id="${esc(quizTarget.id)}">
              ${duo('sound', 16, 'coass-ico')} ${ui.loadingId === quizTarget.id ? 'Memuat Audio...' : (ui.playingId === quizTarget.id ? 'Hentikan Audio' : 'Putar Audio Misteri')}
            </button>
            <div style="font-size:11.5px;color:var(--muted);margin-top:6px" id="coassAuscPhaseLbl">${ui.playingId === quizTarget.id ? 'Sedang diputar (Stetoskop Asli)...' : 'Tip: Pakai earphone / naikkan volume HP agar bunyi S3/S4 & ronki halus jelas.'}</div>
          </div>
          <div style="display:grid;gap:7px">
            ${ui.quizChoices.map((cid, i) => {
              const item = SOUNDS.find(s => s.id === cid);
              if (!item) return '';
              let cls = 'coass-uk-opt';
              if (ui.quizPicked) {
                if (cid === quizTarget.id) cls += ' is-correct';
                else if (cid === ui.quizPicked) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-coass-act="ausc-qpick" data-id="${esc(cid)}">
                <b>${String.fromCharCode(65 + i)}.</b> <span>${esc(item.name)}</span>
              </button>`;
            }).join('')}
          </div>
          ${ui.quizPicked ? `<div class="coass-result-box" style="margin-top:10px">
            <b>${ui.quizPicked === quizTarget.id ? 'Tepat Sekali!' : 'Kurang Tepat —'} Jawaban: ${esc(quizTarget.name)}</b>
            <div style="margin-top:4px;font-size:12.5px"><b>Lokasi:</b> ${esc(quizTarget.site)} · <b>Fase:</b> ${esc(quizTarget.phase)}</div>
            <div style="margin-top:4px;font-size:12.5px"><b>Arti Klinis:</b> ${esc(quizTarget.meaning)}</div>
          </div>` : ''}
          <div class="coass-row-actions" style="margin-top:10px">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="ausc-qnext">Soal Suara Berikutnya ›</button>
          </div>
        </div>
      ` : `
        <div class="coass-subnav" style="margin-bottom:8px">
          ${list.map(s => `<button type="button" class="coass-pill-btn ${s.id === cur.id ? 'active' : ''}" data-coass-act="ausc-pick" data-id="${esc(s.id)}">${ui.playingId === s.id ? `${duo('sound', 12, 'coass-ico coass-ico-sm')} ` : ''}${esc(s.short)}${!s.audioSrc ? '<span class="coass-ausc-synth-tag">Sintesis</span>' : ''}</button>`).join('')}
        </div>

        <div class="coass-list-item" style="margin-bottom:10px">
          <div class="coass-card-head" style="margin-bottom:6px">
            <div>
              <span class="coass-badge ${cur.cat === 'heart' ? 'coass-badge-red' : 'coass-badge-blue'}">${cur.cat === 'heart' ? 'Jantung' : 'Paru'}</span>
              <span class="coass-badge ${cur.audioSrc ? 'coass-badge-green' : 'coass-badge-amber'}">${esc(cur.audioSrc ? (cur.sourceLabel || 'Audio Klinis') : 'Sintesis Web Audio')}</span>
              <span class="coass-badge coass-badge-slate">${esc(cur.mnem)}</span>
              <div style="font-weight:900;font-size:15px;margin-top:4px">${esc(cur.name)}</div>
            </div>
            <button type="button" class="coass-btn ${isPlayingCur ? 'coass-btn-danger' : ''}" data-coass-act="ausc-play" data-id="${esc(cur.id)}">
              ${duo('sound', 16, 'coass-ico')} ${isLoadingCur ? 'Memuat...' : (isPlayingCur ? 'Stop' : 'Putar Audio')}
            </button>
          </div>

          ${buildWaveformSvg(cur)}

          <div class="coass-ausc-controls">
            <span class="coass-badge coass-badge-amber" id="coassAuscPhaseLbl">${isLoadingCur ? 'Memuat rekaman stetoskop...' : (isPlayingCur ? 'Sedang diputar...' : (cur.audioSrc ? 'Siap diputar · Rekaman Stetoskop Asli' : 'Siap diputar · Simulasi Akustik'))}</span>
            <div class="coass-row-actions">
              ${cur.cat === 'heart' ? `<button type="button" class="coass-pill-btn ${ui.bellMode ? 'active' : ''}" data-coass-act="ausc-bell" title="Ganti filter Diafragma vs Bell stetoskop">Sisi: ${ui.bellMode ? 'Bell (Nada Rendah)' : 'Diafragma'}</button>` : ''}
              ${cur.audioSrc ? `<div class="coass-row-actions" aria-label="Kecepatan putar">
                ${[[0.75, '0.75× Pelan'], [1.0, '1× Asli'], [1.25, '1.25×']].map(([sp, lbl]) =>
                  `<button type="button" class="coass-pill-btn ${ui.playbackSpeed === sp ? 'active' : ''}" data-coass-act="ausc-speed" data-speed="${sp}" style="min-height:28px;padding:3px 9px;font-size:11.5px">${lbl}</button>`
                ).join('')}
              </div>` : `<label class="coass-ausc-rate-wrap">${cur.cat === 'heart' ? 'HR' : 'RR'}: <b data-ausc-rate-lbl>${Number(ui.rateOverride) || cur.rateDef}</b> ${cur.cat === 'heart' ? 'bpm' : 'x/m'}<input type="range" class="coass-range coass-ausc-rate-inp" data-coass-ausc-rate="1" min="${cur.cat === 'heart' ? 45 : 10}" max="${cur.cat === 'heart' ? 150 : 34}" step="1" value="${Number(ui.rateOverride) || cur.rateDef}"></label>`}
            </div>
          </div>

          <div style="font-size:12.5px;margin-top:8px;line-height:1.5">
            <div><b>1. Cara Melakukan (${esc(cur.site)}):</b> ${esc(cur.how)}</div>
            <div style="margin-top:4px"><b>2. Hasil Positif (${esc(cur.phase)}):</b> ${esc(cur.finding)}</div>
            <div class="coass-aplus-tip" style="margin-top:6px">${duo('check-circle', 14, 'coass-ico coass-ico-sm')} <span><b>3. Arti Klinis:</b> ${esc(cur.meaning)}</span></div>
          </div>
        </div>

        ${cur.cat === 'heart' ? renderChestMapSvg(cur.id) : renderLungMapSvg(cur.id)}

        <div class="coass-list-item" style="margin-top:10px">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:6px">${duo('scale-balance', 15, 'coass-ico coass-ico-sm')} Bandingkan Cepat (Sering Bikin Bingung Co-Ass):</div>
          <div class="coass-subnav" style="margin-bottom:6px">
            ${COMPARE_PAIRS.map((p, idx) => `<button type="button" class="coass-pill-btn ${ui.compareIdx === idx ? 'active' : ''}" data-coass-act="ausc-comp" data-idx="${idx}">${esc(p.label)}</button>`).join('')}
          </div>
          ${compPair ? `<div style="font-size:12.5px;line-height:1.5">
            <div class="coass-row-actions" style="margin-bottom:6px">
              <button type="button" class="coass-btn ${ui.playingId === compPair.a ? 'coass-btn-danger' : 'coass-btn-blue'} coass-btn-sm" data-coass-act="ausc-play" data-id="${esc(compPair.a)}">${duo('sound', 14, 'coass-ico coass-ico-sm')} ${ui.playingId === compPair.a ? 'Stop A' : `Putar A: ${esc(SOUNDS.find(s => s.id === compPair.a)?.short || '')}`}</button>
              <button type="button" class="coass-btn ${ui.playingId === compPair.b ? 'coass-btn-danger' : ''} coass-btn-sm" data-coass-act="ausc-play" data-id="${esc(compPair.b)}">${duo('sound', 14, 'coass-ico coass-ico-sm')} ${ui.playingId === compPair.b ? 'Stop B' : `Putar B: ${esc(SOUNDS.find(s => s.id === compPair.b)?.short || '')}`}</button>
            </div>
            <div><b>Kunci Beda:</b> ${esc(compPair.tip)}</div>
          </div>` : '<div style="font-size:12px;color:var(--muted)">Pilih pasangan di atas untuk membandingkan dua suara klinis secara bergantian.</div>'}
        </div>

        <div style="font-size:11px;color:var(--muted);margin-top:8px;line-height:1.45">
          <b>Atribusi Audio Berlisensi Terbuka:</b> Heart Sound &amp; Murmur Library (University of Michigan Medical School · CC BY-SA 3.0), HLS-CMDS Digital Stethoscope Dataset (Torabi et al., IEEE 2025 · MIT), &amp; Wikimedia Commons Clinical Audio (CC BY-SA 3.0).
        </div>
      `}
    </div>`;
  }

  function handleAction(act, btn, rerender) {
    if (act === 'ausc-cat') {
      stop();
      ui.cat = btn.dataset.cat || 'heart';
      ui.rateOverride = null;
      if (ui.cat === 'heart' && !ui.selectedId.startsWith('h_')) ui.selectedId = 'h_normal';
      if (ui.cat === 'lung' && !ui.selectedId.startsWith('l_')) ui.selectedId = 'l_vesicular';
      if (ui.cat === 'quiz' && !ui.quizTargetId) startNewQuizQuestion();
      rerender();
      return true;
    }
    if (act === 'ausc-pick') {
      const id = btn.dataset.id;
      const meta = SOUNDS.find(s => s.id === id);
      if (meta) {
        const wasPlaying = Boolean(ui.playingId);
        stop();
        ui.selectedId = id;
        ui.cat = meta.cat;
        ui.bellMode = Boolean(meta.bellPref);
        ui.rateOverride = null;
        if (wasPlaying) play(id, rerender);
        else rerender();
      }
      return true;
    }
    if (act === 'ausc-valve') {
      const id = btn.dataset.id;
      const meta = SOUNDS.find(s => s.id === id);
      if (meta) {
        ui.cat = meta.cat;
        ui.selectedId = id;
        ui.bellMode = Boolean(meta.bellPref);
        ui.rateOverride = null;
        play(id, rerender);
      }
      return true;
    }
    if (act === 'ausc-play') {
      play(btn.dataset.id, rerender);
      return true;
    }
    if (act === 'ausc-bell') {
      ui.bellMode = !ui.bellMode;
      const playing = ui.playingId;
      if (playing) { stop(); play(playing, rerender); }
      else rerender();
      return true;
    }
    if (act === 'ausc-speed') {
      ui.playbackSpeed = Number(btn.dataset.speed) || 1.0;
      if (activeBufferSrc) {
        try { activeBufferSrc.playbackRate.value = ui.playbackSpeed; } catch {}
      }
      rerender();
      return true;
    }
    if (act === 'ausc-comp') {
      const idx = Number(btn.dataset.idx);
      ui.compareIdx = ui.compareIdx === idx ? null : idx;
      rerender();
      return true;
    }
    if (act === 'ausc-qpool') {
      stop();
      ui.quizPool = btn.dataset.pool || 'all';
      startNewQuizQuestion();
      rerender();
      return true;
    }
    if (act === 'ausc-qpick') {
      if (ui.quizPicked) return true;
      ui.quizPicked = btn.dataset.id;
      ui.quizTotal += 1;
      if (ui.quizPicked === ui.quizTargetId) ui.quizScore += 1;
      saveAuscStore();
      rerender();
      return true;
    }
    if (act === 'ausc-qnext') {
      stop();
      startNewQuizQuestion();
      rerender();
      return true;
    }
    if (act === 'ausc-lmpick') {
      if (ui.lmPicked) return true;
      const curLm = LANDMARK_QUIZ[ui.lmIdx % LANDMARK_QUIZ.length];
      ui.lmPicked = btn.dataset.code;
      ui.lmTotal += 1;
      if (ui.lmPicked === curLm.ans) ui.lmScore += 1;
      saveAuscStore();
      rerender();
      return true;
    }
    if (act === 'ausc-lmnext') {
      ui.lmIdx = (ui.lmIdx + 1) % LANDMARK_QUIZ.length;
      ui.lmPicked = null;
      rerender();
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    if (el.dataset.coassAuscRate) {
      const rateVal = Number(el.value) || null;
      ui.rateOverride = rateVal;
      const lbl = el.parentElement?.querySelector?.('[data-ausc-rate-lbl]');
      if (lbl && rateVal) lbl.textContent = String(rateVal);
      const playing = ui.playingId;
      if (playing) { stop(); play(playing, () => {}); }
      return true;
    }
    return false;
  }

  function focusSound(id) {
    const found = SOUNDS.find(s => s.id === id);
    if (!found) return;
    stop();
    ui.mode = 'explore';
    ui.cat = found.cat;
    ui.selectedId = found.id;
  }

  window.CLINED_COASS_AUSCULTATION = {
    SOUNDS,
    COMPARE_PAIRS,
    CHEST_VALVES,
    LUNG_ZONES,
    LANDMARK_QUIZ,
    focusSound,
    play,
    stop,
    renderPanel,
    handleAction,
    handleInput
  };
})();
