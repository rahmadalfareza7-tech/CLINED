/* CLINED Goes to Co-Ass · Rotation Suite UI & Datasets
   7 Real-World Clinical Rotation Features:
   1. Buku Aplusan RS & Profil DPJP (Day-1, Logistik, Pembimbing/Penguji, PJJ)
   2. Arsip Stase 9 Kategori + Filter DPJP + Warning Tag Kating + Tautan Eksternal
   3. LAPJAG Kolaboratif + Template Status Klinis per Stase (12 Poin Status Mental + Aksis I-V)
   4. Task & Milestone Tracker Minggu 1-4 + PR Penguji + Checklist Berkas Ujian
   5. Matriks Jadwal Poli & Bangsal Senin-Sabtu + Cek Kuota Poli Lintas Kampus
   6. Quick-Log Poli 15 Detik + Rekap Logbook Siap TTD per DPJP
   7. Simulator Ujian Wawancara 15 Menit (Alert Menit 10) & Flash-Drill Kriteria/Obat Stase
   Strict CSP: ZERO inline event handlers. 100% Duolingo 2D SVG icons. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const DOC_CATEGORIES = [
    { id: 'referat', label: 'Referat', ico: 'document-pdf' },
    { id: 'lapkas', label: 'Laporan Kasus', ico: 'clipboard' },
    { id: 'jurding', label: 'Journal Reading', ico: 'materials-books' },
    { id: 'refreshing', label: 'Refreshing', ico: 'lightbulb' },
    { id: 'dt', label: 'Diskusi Topik', ico: 'people-group' },
    { id: 'minicase', label: 'Mini Case / Mini-CEX', ico: 'cbt-stethoscope' },
    { id: 'lapjag', label: 'Lapjag', ico: 'ambulance-igd' },
    { id: 'penyuluhan', label: 'Poster Penyuluhan', ico: 'landscape-frame' },
    { id: 'ujian_pjj', label: 'Status Ujian / PJJ', ico: 'medal-badge' }
  ];

  const WARNING_TAGS = [
    { id: '', label: 'Tanpa Tag', cls: 'coass-badge-slate' },
    { id: 'verified_acc', label: 'Terverifikasi ACC', cls: 'coass-badge-green' },
    { id: 'exam_used', label: 'Dipakai Ujian', cls: 'coass-badge-blue' },
    { id: 'needs_revision', label: 'Ada Revisi', cls: 'coass-badge-amber' },
    { id: 'caution_wd', label: 'Cek Ulang WD / Jangan Copas', cls: 'coass-badge-red' }
  ];

  const TASK_TYPES = [
    { id: 'kenalan_dpjp', label: 'Kenalan DPJP' },
    { id: 'referat', label: 'Referat' },
    { id: 'lapkas', label: 'Laporan Kasus' },
    { id: 'jurding', label: 'Journal Reading' },
    { id: 'refreshing', label: 'Refreshing' },
    { id: 'dt', label: 'Diskusi Topik' },
    { id: 'minicase', label: 'Mini Case / Mini-CEX' },
    { id: 'lapjag', label: 'Lapjag' },
    { id: 'penyuluhan', label: 'Poster Penyuluhan' },
    { id: 'pjj', label: 'Bimbingan / Ujian PJJ' },
    { id: 'logbook_ttd', label: 'TTD Logbook' },
    { id: 'berkas_ujian', label: 'Berkas Ujian (Map + 2 Rangkap)' },
    { id: 'pr_penguji', label: 'PR Tulis Tangan / Penguji' }
  ];

  const TASK_STATUSES = [
    { id: 'belum', label: 'Belum', cls: 'coass-badge-slate' },
    { id: 'ajukan_judul', label: 'Ajukan Judul', cls: 'coass-badge-amber' },
    { id: 'acc', label: 'ACC DPJP', cls: 'coass-badge-blue' },
    { id: 'presentasi', label: 'Sudah Maju', cls: 'coass-badge-blue' },
    { id: 'revisi', label: 'Revisi', cls: 'coass-badge-red' },
    { id: 'selesai', label: 'Selesai / Jilid', cls: 'coass-badge-green' }
  ];

  const MENTAL_STATUS_12 = [
    { id: 'ms01', no: 1, title: 'Penampilan Umum', hint: 'Usia tampak, pakaian, kebersihan/perawatan diri, postur, kontak mata' },
    { id: 'ms02', no: 2, title: 'Perilaku & Psikomotor', hint: 'Kooperatif/tidak, gelisah, agitasi, hiperaktif, retardasi, katatonia' },
    { id: 'ms03', no: 3, title: 'Mood, Afek & Keserasian', hint: 'Mood (subjektif: eutimia/disforik/depresif/euforia) vs Afek (objektif: luas/terbatas/tumpul/datar/labil) + Serasi/Tidak' },
    { id: 'ms04', no: 4, title: 'Pembicaraan', hint: 'Volume, kuantitas, irama, kelancaran, kecepatan, artikulasi, intonasi' },
    { id: 'ms05', no: 5, title: 'Persepsi', hint: 'Ilusi, Halusinasi (auditorik/visual/taktil/olfaktorik/gustatorik), Depersonalisasi, Derealisasi' },
    { id: 'ms06', no: 6, title: 'Proses & Isi Pikir', hint: 'Bentuk (realistik/autistik), Arus (koheren/asosiasi longgar/flight of ideas/sirkumstansial), Isi (waham kejar/kebesaran/thought echo-insertion-withdrawal-broadcasting, ide bunuh diri/melukai)' },
    { id: 'ms07', no: 7, title: 'Sensorium & Kognitif', hint: 'Kesadaran, Orientasi (W/T/O), Memori (segera/pendek/panjang), Konsentrasi, Abstraksi, Intelegensi' },
    { id: 'ms08', no: 8, title: 'Pengendalian Impuls', hint: 'Baik/terganggu (riwayat agresivitas, membanting barang, self-harm)' },
    { id: 'ms09', no: 9, title: 'Daya Nilai (Judgement)', hint: 'Daya nilai sosial & uji daya nilai (menilai konsekuensi tindakan)' },
    { id: 'ms10', no: 10, title: 'Tilikan (Insight 1–6)', hint: 'Derajat 1 (menyangkal total) s.d. Derajat 6 (tilikan emosional sejati)' },
    { id: 'ms11', no: 11, title: 'Taraf Dapat Dipercaya', hint: 'Dapat dipercaya / tidak dapat dipercaya (perlu alloanamnesis keluarga)' },
    { id: 'ms12', no: 12, title: 'RTA (Reality Testing Ability)', hint: 'Baik (non-psikotik) / Terganggu (psikotik — waham/halusinasi nyata)' }
  ];

  const HIERARCHY_F0_F5 = [
    { code: 'F0', label: 'Organik (GMO)', q: 'Singkirkan demam, trauma kepala, kejang, delirium, demensia, metabolik' },
    { code: 'F1', label: 'Zat Psikoaktif (NAPZA)', q: 'Tanyakan alkohol, amfetamin, ganja, opioid, benzodiazepin, obat bebas' },
    { code: 'F2', label: 'Skizofrenia & Psikotik', q: 'Gejala ≥1 bulan: thought echo/insertion/withdrawal/broadcasting, waham, halusinasi' },
    { code: 'F3', label: 'Gangguan Mood (Afektif)', q: 'Episode manik/hipomanik (bipolar) atau depresi (≥2 minggu: anhedonia, afek depresif, anergia)' },
    { code: 'F4', label: 'Neurotik & Stres', q: 'Cemas menyeluruh (GAD), panik, fobia, OCD, PTSD, somatoform' },
    { code: 'F5', label: 'Sindrom Perilaku', q: 'Insomnia non-organik, gangguan makan, disfungsi seksual' }
  ];

  const FLASH_DRILLS = [
    { id: 'fd01', dept: 'Ilmu Kedokteran Jiwa', cat: 'Definisi Buku Biru FKUI', q: 'Bedakan Emosi, Mood, dan Afek menurut Buku Biru FKUI!', a: 'Emosi: perasaan kompleks disertai respons fisik & perilaku. Mood: suasana perasaan internal yang meresap & menetap (subjektif, ditanya ke pasien). Afek: ekspresi emosi eksternal yang tampak pada wajah/sikap saat pemeriksaan (objektif, diamati pemeriksa).' },
    { id: 'fd02', dept: 'Ilmu Kedokteran Jiwa', cat: 'Definisi Buku Biru FKUI', q: 'Apa perbedaan Agitasi dan Gelisah?', a: 'Gelisah (restlessness): rasa tidak tenang subjektif dengan gerakan ringan yang masih terkendali. Agitasi psikomotor: aktivitas motorik & verbal berlebihan, tidak bertujuan, disertai ketegangan emosi tinggi dan berisiko agresivitas/membahayakan diri atau orang lain (kegawatdaruratan psikiatri).' },
    { id: 'fd03', dept: 'Ilmu Kedokteran Jiwa', cat: 'PPDGJ-III', q: 'Sebutkan kriteria diagnosis Skizofrenia (F20) menurut PPDGJ-III!', a: 'Minimal 1 gejala sangat jelas (atau ≥2 bila kurang jelas) dari kelompok (a)-(d): (a) Thought echo/insertion/withdrawal/broadcasting; (b) Delusion of control/influence/passivity/perception; (c) Halusinasi auditorik berkomentar/berdiskusi; (d) Waham menetap mustahil. ATAU minimal 2 dari (e)-(h): halusinasi menetap, arus pikir terputus/neologisme, perilaku katatonik, gejala negatif. Durasi ≥ 1 bulan + bukan organik/zat/mood primer.' },
    { id: 'fd04', dept: 'Ilmu Kedokteran Jiwa', cat: 'PPDGJ-III', q: 'Sebutkan 3 gejala utama & gejala lainnya pada Episode Depresi (F32) PPDGJ-III!', a: 'Gejala Utama (Trias): (1) Afek depresif, (2) Kehilangan minat & kegembiraan (anhedonia), (3) Mudah lelah & aktivitas menurun (anergia). Durasi ≥ 2 minggu. Ringan: 2 utama + 2 lainnya; Sedang: 2 utama + 3-4 lainnya; Berat: 3 utama + ≥4 lainnya.' },
    { id: 'fd05', dept: 'Ilmu Kedokteran Jiwa', cat: 'PPDGJ-III', q: 'Sebutkan 6 Derajat Tilikan (Insight)!', a: '1: Menyangkal total dirinya sakit. 2: Ambivalen (sedikit sadar tapi sekaligus menyangkal). 3: Sadar sakit namun menyalahkan faktor luar/orang lain/organik. 4: Sadar sakit karena sesuatu yang tidak diketahui dalam dirinya. 5: Tilikan intelektual (tahu sakit & butuh obat, namun belum mengubah perilaku). 6: Tilikan emosional sejati (paham mendalam dan mampu mengubah perilaku).' },
    { id: 'fd06', dept: 'Ilmu Kedokteran Jiwa', cat: 'Psikofarmaka', q: 'Haloperidol: golongan, mekanisme reseptor, dosis lazim/maks, & efek samping utama?', a: 'Antipsikotik Tipikal (FGA, butirofenon). Antagonis kuat reseptor D2 mesolimbik & nigrostriatal. Dosis oral: 5–15 mg/hari (maks 20–30 mg/hr); Agitasi akut IM: 5 mg IM (ulangi tiap 30–60 mnt, maks 15–20 mg/hr). Efek samping utama: EPS (distonia akut, akatisia, parkinsonisme, tardive dyskinesia), hiperprolaktinemia, pemanjangan QTc, NMS.' },
    { id: 'fd07', dept: 'Ilmu Kedokteran Jiwa', cat: 'Psikofarmaka', q: 'Risperidone vs Clozapine: mekanisme, dosis, & monitoring wajib!', a: 'Risperidone (SGA, antagonis 5-HT2A > D2): dosis 2–6 mg/hari (maks 8–12 mg); risiko hiperprolaktinemia & EPS pada dosis >6 mg. Clozapine (lini terakhir Skizofrenia Resisten, antagonis D4/5-HT2A): titrasi mulai 12,5–25 mg/hr → target 200–450 mg/hr (maks 900 mg); WAJIB monitor leukosit/ANC (risiko agranulositosis), miokarditis, kejang, hipersalivasi, sindrom metabolik.' },
    { id: 'fd08', dept: 'Ilmu Kedokteran Jiwa', cat: 'Psikofarmaka', q: 'Tatalaksana cepat EPS Distonia Akut & Akatisia!', a: 'Distonia akut (tortikolis, krisis okulogirik): injeksi Difenhidramin 25–50 mg IM/IV atau Sulfas Atropin / Triheksifenidil (THP) 2 mg PO (2–3x/hari). Akatisia: turunkan dosis antipsikotik, berikan Propranolol 10–40 mg/hari atau Benzodiazepin (Lorazepam/Diazepam).' },
    { id: 'fd09', dept: 'Ilmu Kedokteran Jiwa', cat: 'Kegawatdaruratan & NAPZA', q: 'Sebutkan golongan NAPZA dan Antidotum spesifiknya!', a: 'Opioid (heroin/morfin: miosis pinpoint, depresi napas) → Nalokson 0,4–2 mg IV/IM. Benzodiazepin (sedasi, ataksia) → Flumazenil (hati-hati risiko kejang). Parasetamol → N-Asetilsistein. Organofosfat → Sulfas Atropin + Pralidoksim. Amfetamin/Kokain (agitasi, hipertensi, takikardia) → Suportif + Benzodiazepin (hindari beta-bloker non-selektif).' },
    { id: 'fd10', dept: 'Ilmu Kedokteran Jiwa', cat: 'Psikofarmaka', q: 'Mood Stabilizer untuk Bipolar: Lithium vs Asam Valproat (dosis & pantauan)!', a: 'Lithium karbonat: 600–1200 mg/hr (target kadar serum 0,6–1,2 mEq/L, toksik >1,5); monitor fungsi ginjal, tiroid (TSH), EKG, tremor, teratogenik (anomali Ebstein). Asam Valproat / Divalproex: 500–1500 mg/hr (20–30 mg/kg/hr); monitor fungsi hati (SGOT/SGPT), trombosit, amonia, teratogenik (neural tube defect).' },
    { id: 'fd11', dept: 'Ilmu Kedokteran Jiwa', cat: 'Psikofarmaka', q: 'SSRI lini pertama Depresi & Cemas (Sertraline / Fluoxetine): dosis & edukasi wajib!', a: 'Sertraline 50 mg 1x1 pagi (maks 200 mg/hr); Fluoxetine 20 mg 1x1 pagi (maks 60–80 mg/hr, t½ panjang). Edukasi: efek klinis optimal baru muncul 2–4 minggu (jangan stop mendadak — risiko sindrom diskontinuasi), pantau aktivasi/ide bunuh diri pada 2 minggu pertama, waspada Sindrom Serotonin.' },
    { id: 'fd12', dept: 'Ilmu Penyakit Dalam', cat: 'Kriteria & Obat Wajib', q: 'Kriteria Diagnosis & Tatalaksana Awal KAD (ADA/EASD 2024 & PERKENI 2024)!', a: 'Trias KAD: GDS ≥200 mg/dL (atau riwayat DM), Ketonemia (β-OHB ≥3,0 mmol/L) / ketonuria ≥2+, Asidosis metabolik (pH <7,30 atau HCO3 <18). Tatalaksana: (1) Resusitasi NaCl 0,9% 1–1,5 L/jam pertama; (2) Cek K+ dulu! Bila K+ <3,5 tunda insulin & koreksi KCl dulu; (3) Insulin reguler IV 0,1 U/kg/jam; (4) Tambah D5% saat GDS <250 mg/dL. Resolusi: β-OHB <0,6 + pH ≥7,3 / HCO3 ≥18.' },
    { id: 'fd13', dept: 'Ilmu Penyakit Dalam', cat: 'Kriteria & Obat Wajib', q: 'Klasifikasi AKI KDIGO & Indikasi Hemodialisis Cito (AEIOU)!', a: 'KDIGO AKI: Stage 1 (Cr naik ≥0,3 mg/dL dlm 48 jam atau 1,5–1,9x; UO <0,5 mL/kg/jam 6–12 jam); Stage 2 (Cr 2,0–2,9x; UO ≥12 jam); Stage 3 (Cr ≥3x atau ≥4 mg/dL atau RRT; UO <0,3 ≥24 jam / anuria ≥12 jam). Indikasi HD Cito AEIOU: Acidosis refrakter (pH <7,1), Electrolyte (hiperkalemia >6,5 + EKG), Intoxication, Overload cairan/edema paru refrakter, Uremia berat (ensefalopati/perikarditis).' },
    { id: 'fd14', dept: 'Ilmu Penyakit Bedah', cat: 'Kriteria & Skor', q: 'Skor Alvarado Apendisitis Akut (MANTRELS) & interpretasinya!', a: 'Migration nyeri ke RLQ (1), Anorexia (1), Nausea/vomiting (1), Tenderness RLQ (2), Rebound tenderness (1), Elevated temp ≥37,3°C (1), Leukocytosis >10.000 (2), Shift to left (1). Total 10: 1–4 kecil kemungkinan; 5–6 observasi/USG/CT; 7–10 sangat sugestif apendisitis akut → konsultasi bedah.' },
    { id: 'fd15', dept: 'Ilmu Penyakit Bedah', cat: 'Resusitasi', q: 'Rumus Parkland Luka Bakar (ABA) & target urine output!', a: 'ABA: 2–4 mL × BB (kg) × %TBSA (derajat II & III) menggunakan RL dalam 24 jam. Separuh volume diberikan dalam 8 jam pertama SEJAK KEJADIAN luka bakar, sisanya dalam 16 jam berikutnya. Target urine output dewasa: 0,5 mL/kg/jam (anak: 1 mL/kg/jam).' },
    { id: 'fd16', dept: 'Ilmu Kesehatan Anak', cat: 'Kegawatdaruratan IDAI', q: 'Algoritma Kejang Demam / Status Epileptikus Anak (IDAI)!', a: '0–5 mnt: ABC + O2 + Diazepam rektal (5 mg bila BB <12 kg; 10 mg bila BB ≥12 kg) atau Diazepam IV 0,3–0,5 mg/kg pelan (maks 10 mg). Masih kejang 5–10 mnt: ulang Diazepam 1x. Masih kejang: Fenitoin IV loading 20 mg/kg dalam NaCl 0,9% (maks 1000 mg, maks 1 mg/kg/mnt) atau Fenobarbital 20 mg/kg IV.' },
    { id: 'fd17', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'PNPK POGI', q: 'Regimen MgSO4 Preeklampsia Berat / Eklampsia & Syarat Pemberiannya!', a: 'Loading dose: MgSO4 40% 4 gram (10 mL) dilarutkan dalam 10 mL aquabides IV pelan 15–20 menit. Maintenance: 6 gram dalam 500 mL RL (1 gram/jam) hingga 24 jam pascapersalinan/kejang terakhir. Syarat WAJIB: Refleks patella (+), RR ≥16x/mnt, Urin ≥30 mL/jam (0,5 mL/kg/jam), tersedia Antidotum Ca Glukonas 10% 10 mL IV.' },
    { id: 'fd18', dept: 'Ilmu Penyakit Saraf', cat: 'AHA/ASA 2026', q: 'Target TD & Window Trombolisis Stroke Iskemik Akut vs Stroke Hemoragik!', a: 'Stroke Iskemik (AHA/ASA 2026): Alteplase 0,9 mg/kg (maks 90 mg) ATAU Tenecteplase 0,25 mg/kg IV bolus tunggal (maks 25 mg) window ≤4,5 jam (syarat TD <185/110 mmHg, pertahankan <180/105). Tanpa trombolisis: permisif hipertensi, turunkan hanya bila ≥220/120 mmHg (15% dlm 24 jam). Stroke Hemoragik (ICH): turunkan TD sistolik aman ke ~140 mmHg (Nikardipin IV), cegah <130 mmHg.' },
    { id: 'fd19', dept: 'Ilmu Penyakit Dalam', cat: 'KDIGO 2024', q: 'Sebutkan 4 Pilar Nefroproteksi PGK (CKD) menurut KDIGO 2024!', a: '(1) Kontrol TD target SBP <120 mmHg (standardisasi pengukuran); (2) ACEi atau ARB dosis maksimal ditoleransi pada albuminuria A2–A3; (3) SGLT2 inhibitor (Dapagliflozin/Empagliflozin) bila eGFR ≥20 mL/mnt; (4) Finerenon (pada DM + albuminuria), GLP-1 RA, & Statin untuk proteksi kardiovaskular.' },
    { id: 'fd20', dept: 'Ilmu Penyakit Dalam', cat: 'ESC 2024 AFib', q: 'Perubahan kunci skor risiko stroke AFib pada ESC 2024 (CHA2DS2-VA)!', a: 'ESC 2024 menghapus kriteria jenis kelamin (Sc) → gunakan CHA2DS2-VA (CHF 1, HT 1, Age ≥75 [2], DM 1, Stroke/TIA [2], Vascular 1, Age 65–74 [1]). Antikoagulan (DOAC lini-1) diindikasikan bila skor ≥2 (pertimbangkan pada skor 1). Kardioversi elektif aman tanpa TEE hanya bila onset <24 jam (bukan 48 jam!).' },
    { id: 'fd21', dept: 'Ilmu Penyakit Bedah', cat: 'ATLS 11th Ed (2025)', q: 'Apa perubahan urutan Primary Survey pada ATLS 11th Edition (2025)?', a: 'X-ABCDE! Huruf X (Exsanguinating External Hemorrhage) diprioritaskan paling pertama (balut tekan kuat/torniket/agen hemostatik) sebelum Airway + C-spine, Breathing, Circulation, Disability, & Exposure — karena perdarahan masif arteri ekstremitas dapat membunuh lebih cepat daripada obstruksi napas.' },
    { id: 'fd22', dept: 'Ilmu Kesehatan Anak', cat: 'Phoenix Sepsis 2024', q: 'Apa kriteria baru Sepsis & Syok Septik Anak menurut Phoenix Sepsis Criteria 2024?', a: 'Menggantikan kriteria SIRS 2005! Sepsis anak = infeksi dicurigai/terbukti + Skor Phoenix ≥2 poin (4 sistem organ: Respirasi [PaO2/FiO2 atau SpO2/FiO2], Kardiovaskular [vasoaktif, laktat, MAP sesuai usia], Koagulasi [trombosit/INR/D-dimer/fibrinogen], Neurologis [GCS/pupil]). Syok Septik = sepsis + ≥1 poin kardiovaskular.' },
    { id: 'fd23', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'WHO E-MOTIVE 2023–2025', q: 'Apa kepanjangan & prinsip kunci Paket E-MOTIVE WHO untuk Perdarahan Pascasalin (HPP)?', a: 'Deteksi dini (drape terkalibrasi ≥500 mL) lalu jalankan SERENTAK (bukan menunggu satu per satu!): M = Massage uterus, O = Oxytocin uterotonika, T = Tranexamic acid 1 g IV (<3 jam), IV = IV fluids kristaloid, E = Examination jalan lahir/plasenta & eskalasi bila menetap.' },
    { id: 'fd24', dept: 'Ilmu Kesehatan Mata', cat: 'PNPK Glaukoma', q: 'Sebutkan gejala klasik Glaukoma Akut Sudut Tertutup & obat yang KONTRAINDIKASI!', a: 'Mata merah nyeri hebat mendadak, mual muntah, visus turun melihat halo, kornea keruh, bilik mata depan dangkal, pupil mid-dilatasi non-reaktif, TIO keras. Terapi awal: Asetazolamid 500 mg + Timolol 0.5% ED + Pilokarpin 2% + rujuk Sp.M. KONTRAINDIKASI MUTLAK: Midriatik/Sikloplegik (Atropin/Tropikamid) karena makin menutup sudut!' },
    { id: 'fd25', dept: 'Ilmu Kesehatan Mata', cat: 'AAO Trauma Mata', q: 'Mengapa Trauma Kimia BASA pada mata lebih berbahaya dari ASAM & apa langkah pertamanya?', a: 'Basa menyebabkan nekrosis likuefaksi (menyabunkan membran sel) sehingga menembus dalam hingga bilik mata depan; asam menyebabkan nekrosis koagulasi yang membatasi penetrasi. Langkah PERTAMA tanpa tunda visus: irigasi melimpah NaCl 0,9%/RL ≥2 L selama ≥30 menit sambil eversi kelopak hingga pH netral (7,0–7,4).' },
    { id: 'fd26', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL 2024', q: 'Bedakan hasil Garpu Tala (Rinne & Weber 512 Hz) pada Tuli Konduktif vs Sensorineural (SNHL)!', a: 'Tuli Konduktif: Rinne NEGATIF (BC > AC) di telinga sakit + Weber lateralisasi ke telinga SAKIT. Tuli Sensorineural (SNHL): Rinne POSITIF (AC > BC) bilateral + Weber lateralisasi ke telinga SEHAT.' },
    { id: 'fd27', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'PERDOSKI 2024', q: 'Sebutkan 3 Tanda Kardinal Kusta (WHO) & regimen MDT PB vs MB!', a: 'Cukup 1 dari 3 tanda kardinal: (1) Bercak kulit hipopigmentasi/eritema disertai mati rasa (anestesi); (2) Penebalan saraf tepi + gangguan fungsi; (3) BTA (+) pada slit-skin smear. PB (≤5 lesi, BTA -): Rifampisin + Dapson 6 bulan. MB (>5 lesi atau BTA +): Rifampisin + Klofazimin + Dapson 12 bulan. Saat Reaksi Kusta: JANGAN hentikan MDT!' },
    { id: 'fd28', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'CDC STI 2024', q: 'Perbedaan Ulkus Durum (Sifilis Primer) vs Ulkus Mole (Chancroid) & terapinya!', a: 'Ulkus Durum (T. pallidum): tunggal, dasar bersih, tepi rata teratur, indurasi keras, TIDAK nyeri → Benzatin Penisilin G 2,4 juta IU IM dosis tunggal. Ulkus Mole (H. ducreyi): multipel, dasar kotor purulen mudah berdarah, tepi bergaung, SANGAT NYERI → Azitromisin 1 g PO tunggal / Ceftriaxone 250 mg IM.' },
    { id: 'fd29', dept: 'Ilmu Anestesi', cat: 'AHA 2025 / DAS 2025', q: 'Sebutkan dosis & rute Epinefrin pada Henti Jantung (ACLS) vs Syok Anafilaksis!', a: 'Henti Jantung (ACLS): Epinefrin 1 mg IV/IO (1:10.000) bolus tiap 3–5 menit. Syok Anafilaksis: Epinefrin 1:1000 0,3–0,5 mg IM (dewasa) atau 0,01 mg/kg IM (anak, maks 0,3 mg) di paha mid-anterolateral, ulang tiap 5–15 menit. HATI-HATI JANGAN tertukar rute IV bolus 1 mg pada anafilaksis (risiko aritmia/iskemia fatal)!' },
    { id: 'fd30', dept: 'Ilmu Kedokteran Forensik', cat: 'KUHAP & KUHP', q: 'Sebutkan 5 bagian Visum et Repertum (VeR) & perbedaan Luka Ringan, Sedang, & Berat!', a: '5 Bagian VeR: Pembukaan (Pro Justitia), Pendahuluan, Pemberitaan (hanya fakta objektif!), Kesimpulan (jenis kekerasan & kualifikasi luka), Penutup. Ringan: tidak halangi pekerjaan. Sedang: halangi pekerjaan sementara. Berat (Ps. 90 KUHP / Ps. 165 UU 1/2023): bahaya maut, tak ada harapan sembuh, hilang indra/cacat berat, lumpuh, gugur kandungan.' },
    { id: 'fd31', dept: 'Ilmu Kesehatan Masyarakat', cat: 'EBM & Biostatistik', q: 'Bedakan Sensitivitas (SnNOut) vs Spesifisitas (SpPIn) serta kapan pakai OR vs RR!', a: 'Sensitivitas = a/(a+c) tinggi untuk SKRINING (jika Negatif menyingkirkan penyakit = SnNOut). Spesifisitas = d/(b+d) tinggi untuk KONFIRMASI (jika Positif memastikan penyakit = SpPIn). Relative Risk (RR) dipakai pada studi Kohort/RCT; Odds Ratio (OR) dipakai pada studi Case-Control.' },
    { id: 'fd32', dept: 'Ilmu Radiologi', cat: 'ACR / NICE NG232', q: 'Bedakan gambaran CT Scan Kepala non-kontras EDH vs SDH vs SAH!', a: 'EDH (a. meningea media): hiperdens bikonveks/lentiform, TIDAK melewati garis sutura. SDH (bridging veins): hiperdens bulan sabit/konkaf, MELEWATI sutura namun dibatasi falks serebri. SAH (aneurisma/trauma): hiperdens mengisi sisterna basal ("star sign") & sulkus serebri.' },
    { id: 'fd33', dept: 'Kepaniteraan Umum Dasar', cat: 'PMK 11/2017 & WHO', q: 'Sebutkan 5 Moments Hand Hygiene WHO & 6 Sasaran Keselamatan Pasien (SKP)!', a: '5 Moments WHO: (1) Sebelum sentuh pasien, (2) Sebelum prosedur aseptik, (3) Setelah risiko terpapar cairan tubuh, (4) Setelah sentuh pasien, (5) Setelah sentuh lingkungan pasien. 6 SKP: Identifikasi ≥2 identitas, Komunikasi SBAR+TBaK, Obat High-Alert/LASA, Tepat lokasi/prosedur/pasien, Cegah infeksi, Cegah jatuh.' },
    { id: 'fd34', dept: 'Ilmu Kedokteran Keluarga', cat: 'PDKI Holistik', q: 'Sebutkan 5 Aspek Diagnosis Holistik Dokter Keluarga!', a: '(1) Aspek Personal (alasan datang, harapan, kekhawatiran, persepsi sakit); (2) Aspek Klinis (diagnosis ICD-10 kerja & banding); (3) Aspek Risiko Internal (gaya hidup, genetik, kepatuhan); (4) Aspek Risiko Eksternal (keluarga, ekonomi, lingkungan); (5) Derajat Fungsional (Skala 1 mandiri penuh s.d. Skala 5 berbaring total).' },
    { id: 'fd35', dept: 'Ilmu Kedokteran Keluarga', cat: 'Family Tools', q: 'Apa kepanjangan Family APGAR & SCREEM serta interpretasi skor APGAR?', a: 'APGAR: Adaptation, Partnership, Growth, Affection, Resolve (skor 0–2 tiap item; 7–10 fungsional, 4–6 disfungsi sedang, 0–3 disfungsi berat). SCREEM: Social, Cultural, Religious, Economic, Educational, Medical (menilai sumber daya vs hambatan keluarga).' },
    { id: 'fd36', dept: 'Tugas Akhir', cat: 'Oxford CEBM', q: 'Sebutkan rumus ARR, RRR, NNT dan kapan suatu RR/OR dianggap bermakna secara statistik?', a: 'ARR = CER - EER; RRR = ARR / CER; NNT = 1 / ARR (makin kecil NNT, makin kuat manfaat klinis). RR atau OR bermakna secara statistik (p <0,05) bila rentang 95% Confidence Interval (CI) TIDAK melewati angka 1.' },
    { id: 'fd37', dept: 'Ruhul Islam', cat: 'Maqashid & IDF-DAR', q: 'Sebutkan 5 Maqashid Syariah dalam Kedokteran & syarat wajib pasien DM membatalkan puasa!', a: '5 Maqashid Syariah: Hifdz ad-Din (agama), Hifdz an-Nafs (nyawa), Hifdz al-Aql (akal), Hifdz an-Nasl (keturunan), Hifdz al-Mal (harta). Pasien DM WAJIB segera membatalkan puasa bila GDS <70 mg/dL, GDS >300 mg/dL, atau muncul gejala hipoglikemia/dehidrasi berat.' },
    { id: 'fd38', dept: 'Kepaniteraan Umum Komprehensif', cat: 'OSCE & UKMPPD', q: 'Sebutkan 7 aspek penilaian utama stasion OSCE Nasional (15 menit)!', a: '(1) Anamnesis terfokus & red flags, (2) Pemeriksaan fisik (wajib cuci tangan WHO!), (3) Usulan & interpretasi penunjang, (4) Diagnosis kerja + minimal 2 DDx, (5) Farmakoterapi (resep lengkap R/, S, paraf, Pro, usia) & non-farmakoterapi, (6) Komunikasi & edukasi tanda bahaya, (7) Perilaku profesional.' },
    { id: 'fd39', dept: 'Ilmu Penyakit Dalam', cat: 'Kriteria & Obat Wajib', q: 'Bedakan Syok Hipovolemik, Kardiogenik, Distributif (Sepsis), & Obstruktif secara hemodinamik!', a: 'Hipovolemik: CVP ↓, CO ↓, SVR ↑ (akral dingin). Kardiogenik: CVP ↑, CO ↓, SVR ↑ (ronki, JVP tinggi). Distributif/Sepsis awal: CVP ↓, CO ↑/normal, SVR ↓↓ (akral hangat, tekanan nadi lebar). Obstruktif (Tamponade/Tension PTX/PE masif): CVP ↑↑, CO ↓, SVR ↑.' },
    { id: 'fd40', dept: 'Ilmu Penyakit Saraf', cat: 'PERDOSNI / AAN', q: 'Bedakan Lesi UMN vs LMN serta Parese N. VII Sentral vs Perifer!', a: 'UMN: spastisitas, hiperrefleks, refleks patologis Babinski (+), atrofi minimal (disuse). LMN: flaksid, hipo/arefleks, atrofi nyata, fasikulasi (+). N. VII Sentral (stroke): dahi MASIH bisa dikerutkan (inervasi bilateral); N. VII Perifer (Bell\'s palsy): dahi ikut lumpuh + lagoftalmos ipsilateral.' },
    { id: 'fd41', dept: 'Ilmu Penyakit Saraf', cat: 'Kegawatdaruratan Neuro', q: 'Sebutkan Trias Cushing & tatalaksana cepat peningkatan TIK akut!', a: 'Trias Cushing (tanda herniasi otak!): Hipertensi (tekanan nadi melebar) + Bradikardia + Napas ireguler. Stabilisasi cepat: elevasi kepala 30° posisi midline, normoventilasi (PaCO2 35–40), Manitol 20% 0,5–1 g/kg IV (bila tidak hipotensi) atau NaCl 3% hipertonik, hindari demam/hipoglikemia/hipoksemia.' },
    { id: 'fd42', dept: 'Ilmu Kesehatan Anak', cat: 'IDAI Respirologi', q: 'Batas takipnea WHO pada anak (Pneumonia) & terapi lini-1 rawat jalan vs rawat inap!', a: 'Batas napas cepat WHO: <2 bulan ≥60x/mnt; 2–11 bulan ≥50x/mnt; 1–5 tahun ≥40x/mnt. Rawat jalan (tanpa tarikan dinding dada/sianosis): Amoksisilin 40–50 mg/kg/hari (atau 80–90 mg/kg/hr dosis tinggi) dibagi 2–3 dosis 5 hari. Rawat inap: Ampisilin IV + Gentamisin (atau Ceftriaxone bila berat).' },
    { id: 'fd43', dept: 'Ilmu Penyakit Bedah', cat: 'Kegawatdaruratan Bedah', q: 'Bedakan Hernia Reponibilis, Ireponibilis, Inkarserata, & Strangulata!', a: 'Reponibilis: isi kantong masih bisa masuk kembali. Ireponibilis: tidak bisa masuk lagi namun belum ada tanda sumbatan/iskemia. Inkarserata: ireponibilis + tanda obstruksi usus (muntah, kembung, tak bisa flatus). Strangulata: gangguan vaskularisasi → nyeri hebat, kemerahan, demam, leukositosis → operasi CITO!' },
    { id: 'fd44', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'POGI Obstetri', q: 'Bedakan Plasenta Previa vs Solusio Plasenta pada perdarahan antepartum (TM 3)!', a: 'Plasenta Previa: perdarahan merah SEGAR, TIDAK nyeri, uterus lunak tak tegang, DJJ biasanya masih baik — KONTRAINDIKASI periksa dalam (VT) sebelum USG! Solusio Plasenta: darah merah gelap/kehitaman, NYERI perut hebat, uterus tegang keras seperti papan (Couvelaire), syok sering tak sebanding jumlah darah keluar, DJJ gawat/hilang.' },
    { id: 'fd45', dept: 'Ilmu Kesehatan Mata', cat: 'PNPK / AAO', q: 'Bedakan Mata Merah Visus Normal vs Mata Merah Visus Turun!', a: 'Visus NORMAL: Konjungtivitis (injeksi konjungtiva, sekret, tidak fotofobia), Episkleritis, Perdarahan Subkonjungtiva, Pterigium grade I-II. Visus TURUN (kegawatan/rujuk!): Keratitis/Ulkus Kornea (injeksi siliar, infiltrat, fluorescein +), Uveitis Anterior (sel/flare, miosis, sinekia), Glaukoma Akut (kornea edema, pupil mid-dilatasi, TIO keras), Endoftalmitis.' },
    { id: 'fd46', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL', q: 'Sebutkan 5 Stadium Otitis Media Akut (OMA) & indikasi Miringotomi!', a: '(1) Oklusi Tuba (MT retraksi), (2) Hiperemis/Pre-supurasi (MT merah melebar), (3) Supurasi (MT menonjol/bulging, nyeri hebat, demam tinggi → indikasi MIRINGOTOMI + antibiotik!), (4) Perforasi (sekret mukopurulen keluar, nyeri mereda → obat cuci telinga H2O2 3% + tetes Ofloksasin), (5) Resolusi.' },
    { id: 'fd47', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL', q: 'Bedakan Vertigo Perifer (BPPV/Meniere) vs Vertigo Sentral (Stroke Batang Otak/Serebelum) — HINTS!', a: 'Perifer: berputar hebat, mual-muntah berat, dipicu posisi (BPPV → Dix-Hallpike + terapi manuver Epley!), nistagmus horizontal searah, hilang dengan fiksasi visual. Sentral: pusing goyang/ataksia berat, defisit neurologis fokal (diplopia, disartria, disfagia), nistagmus vertikal/berubah arah → curiga stroke fossa posterior (CT/MRI cito!).' },
    { id: 'fd48', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'PERDOSKI', q: 'Bedakan Herpes Zoster vs Herpes Simpleks & dosis Asiklovir yang tepat!', a: 'Herpes Zoster (reaktivasi VZV): vesikel berkelompok di atas kulit eritematosa UNILATERAL sesuai dermatom, nyeri/terbakar; terapi optimal <72 jam: Asiklovir 5×800 mg/hr selama 7 hari (atau Valasiklovir 3×1000 mg). Herpes Simpleks (HSV-1/2): vesikel dangkal berulang di bibir/genital; Asiklovir 5×200 mg (atau 3×400 mg) 7–10 hari (primer).' },
    { id: 'fd49', dept: 'Ilmu Anestesi', cat: 'ASA / DAS 2025', q: 'Sebutkan 6 Prediktor Jalan Napas Sulit (LEMON) & Klasifikasi Mallampati I–IV!', a: 'LEMON: Look externally (jenggot, obesitas, trauma), Evaluate 3-3-2 (buka mulut 3 jari, hyoid-mentum 3 jari, tiroid-mulut 2 jari), Mallampati (I: palatum molle+uvula+pilar terlihat penuh; II: pilar tertutup; III: hanya pangkal uvula; IV: hanya palatum durum), Obstruction, Neck mobility.' },
    { id: 'fd50', dept: 'Ilmu Anestesi', cat: 'Resusitasi Cairan', q: 'Sebutkan Rumus Maintenance Cairan Holliday-Segar (4-2-1) & Indikasi Intubasi!', a: 'Holliday-Segar per jam: 4 mL/kg untuk 10 kg pertama + 2 mL/kg untuk 10 kg kedua + 1 mL/kg untuk tiap kg sisanya (mis. BB 25 kg → 40 + 20 + 5 = 65 mL/jam). Indikasi intubasi: gagal proteksi airway (GCS ≤8), obstruksi jalan napas, gagal oksigenasi (hipoksemia refrakter), gagal ventilasi (hiperkapnia/kelelahan napas).' },
    { id: 'fd51', dept: 'Ilmu Kedokteran Forensik', cat: 'Tanatologi & Trauma', q: 'Sebutkan urutan & waktu munculnya Livor Mortis, Rigor Mortis, dan Pembusukan!', a: 'Lebam mayat (Livor mortis): mulai 20–30 mnt, menetap (tidak hilang ditekan) setelah 8–12 jam. Kaku mayat (Rigor mortis): mulai 2–4 jam, lengkap 12 jam, menghilang setelah 24–36 jam. Pembusukan (dekomposisi): tampak kehijauan di perut kanan bawah (sekum) mulai 24–36 jam pascakematian.' },
    { id: 'fd52', dept: 'Ilmu Kedokteran Forensik', cat: 'Forensik Klinik', q: 'Perbedaan Luka Memar/Lecet/Robek (Kekerasan Tumpul) vs Luka Iris/Tusuk (Kekerasan Tajam)!', a: 'Kekerasan Tumpul (luka robek/vulnus laceratum): tepi TIDAK rata, sudut tumpul, ADA jembatan jaringan (tissue bridge), rambut utuh/tercabut, sekitar memar/lecet. Kekerasan Tajam (luka iris/tusuk): tepi RATA, sudut LANCIP, TIDAK ADA jembatan jaringan, rambut ikut terpotong rata.' },
    { id: 'fd53', dept: 'Ilmu Kesehatan Masyarakat', cat: 'Epidemiologi & Imunisasi', q: 'Sebutkan Jadwal Imunisasi Dasar Lengkap (IDL) Kemenkes/IDAI 0–9 Bulan!', a: 'Lahir (<24 jam): HB-0. Usia 1 bln: BCG + Polio 1 (OPV). Usia 2 bln: DPT-HB-Hib 1 + Polio 2 + PCV 1 + RV 1. Usia 3 bln: DPT-HB-Hib 2 + Polio 3 + PCV 2 + RV 2. Usia 4 bln: DPT-HB-Hib 3 + Polio 4 + IPV 1 + RV 3. Usia 9 bln: Campak-Rubela (MR) + IPV 2. Booster 18 bln: DPT-HB-Hib + MR.' },
    { id: 'fd54', dept: 'Ilmu Radiologi', cat: 'Foto Toraks ABCDEF', q: 'Sebutkan langkah sistematis membaca Foto Toraks (ABCDEF) & syarat foto layak baca (PIER)!', a: 'Layak baca (PIER/RIPE): Rotation (klavikula simetris thd prosesus spinosus), Inspiration (iga posterior 9–10 / anterior 6 terlihat di atas diafragma), Penetration (vertebra torakal samar di belakang jantung), Exposure/Position (PA vs AP). Baca ABCDEF: Airway, Breathing (paru/pleura), Cardiac (CTR <50% pada PA), Diaphragm, Everything else (tulang/jaringan lunak), Foreign bodies.' },
    { id: 'fd55', dept: 'Kepaniteraan Umum Dasar', cat: 'Komunikasi Klinis', q: 'Sebutkan 6 Langkah Menyampaikan Berita Buruk (Protokol SPIKES)!', a: 'S = Setting up (ruang privat, duduk sejajar, libatkan keluarga bila dikehendaki), P = Perception (tanya apa yang sudah pasien tahu), I = Invitation (minta izin seberapa rinci ingin tahu), K = Knowledge (beri warning shot, bahasa sederhana tanpa jargon), E = Emotions (akui & validasi emosi dengan empati), S = Strategy & Summary (rencana tindak lanjut jelas).' },
    { id: 'fd56', dept: 'Elektif', cat: 'Rujukan & Telemedisin', q: 'Sebutkan 4 Kriteria TACC Rujukan FKTP ke FKRTL pada Sistem JKN/BPJS!', a: 'T = Time (penyakit kronis/lama tak membaik sesuai waktu pengobatan FKTP), A = Age (faktor usia risiko tinggi, mis. neonatus/lansia rapuh), C = Complication (muncul komplikasi berat di luar kompetensi SKDI 4A), C = Comorbidity (penyakit penyerta lain yang memperberat tatalaksana).' },
    { id: 'fd57', dept: 'Tugas Akhir', cat: 'EBM & Desain Studi', q: 'Urutkan Piramida Bukti Ilmiah (Level of Evidence) dari tertinggi ke terendah & bedakan p-value vs CI!', a: 'Tertinggi → Terendah: (1) Systematic Review & Meta-Analisis RCT, (2) RCT (uji klinis acak tersamar ganda), (3) Kohort, (4) Kasus-Kontrol, (5) Cross-Sectional, (6) Case Series/Case Report, (7) Opini Pakar/In-vitro. p-value (<0,05) hanya menunjukkan signifikansi statistik; 95% CI menunjukkan besar efek sekaligus presisi estimasi!' },
    { id: 'fd58', dept: 'Ilmu Kesehatan Anak', cat: 'IDAI Neonatologi', q: 'Apa urutan Golden Minute (60 Detik Pertama) Resusitasi Neonatus (NRP) & ambang Kompresi Dada?', a: '0–30 dtk: Hangatkan, keringkan, posisikan kepala semi-ekstensi (sniffing), bersihkan jalan napas bila perlu, stimulasi taktil. 30–60 dtk: evaluasi napas & LDJ. Bila apnea/megap-megap atau LDJ <100 → mulai VTP 40–60x/mnt (FiO2 21% bayi cukup bulan). Bila dada tak mengembang → koreksi MR. SOPA. Bila setelah 30 dtk VTP efektif LDJ tetap <60 → Kompresi dada 3:1 + FiO2 100% + siapkan Epinefrin IV 0,01–0,03 mg/kg!' },
    { id: 'fd59', dept: 'Ilmu Kesehatan Anak', cat: 'IDAI Gastrologi', q: 'Sebutkan 5 Pilar Lintas Diare Anak (WHO/IDAI) & dosis Zinc + Oralit Rencana B!', a: '(1) Oralit osmolaritas rendah (Rencana B: 75 mL/kgBB dalam 3 jam), (2) Zinc 10–14 hari (<6 bln: 10 mg/hr; ≥6 bln: 20 mg/hr), (3) Teruskan ASI & makan, (4) Antibiotik HANYA selektif (disentri berdarah/kolera/giardiasis), (5) Edukasi tanda bahaya kembali ke IGD.' },
    { id: 'fd60', dept: 'Ilmu Kesehatan Anak', cat: 'IDAI Nutrisi', q: 'Sebutkan 3 Fase & 10 Langkah Tatalaksana Gizi Buruk Anak (WHO/Kemenkes) + bahaya pemberian Fe dini!', a: '3 Fase: Stabilisasi (hari 1–2: F-75, atasi hipoglikemia <54, hipotermia <36,5, dehidrasi pakai ReSoMal — JANGAN pakai RL kecuali syok!), Transisi (hari 3–7: F-100), Rehabilitasi (minggu 2–6: kejar tumbuh + stimulasi). Zat Besi (Fe) BARU diberikan di Fase Rehabilitasi karena Fe bebas memicu pertumbuhan bakteri & radikal bebas pada fase akut!' },
    { id: 'fd61', dept: 'Ilmu Kesehatan Anak', cat: 'IDAI Nefrologi', q: 'Bedakan Sindrom Nefrotik vs Sindrom Nefritik Akut (GNAPS) pada Anak!', a: 'Sindrom Nefrotik: proteinuria masif (≥+3 / >40 mg/m²/jam), hipoalbuminemia (<2,5 g/dL), edema anasarka, hiperkolesterolemia — terapi lini-1 Prednison 60 mg/m²/hr (2 mg/kg/hr) 4 minggu penuh! GNAPS (pasca-streptokokus 1–3 mgg): hematuria makroskopik (urin teh/cola), hipertensi, edema periorbital, penurunan C3, ASO (+) — terapi suportif + Furosemid + antihipertensi + Penisilin eradikasi.' },
    { id: 'fd62', dept: 'Ilmu Kesehatan Anak', cat: 'IDAI Infeksi', q: 'Sebutkan 3 Fase Demam Berdarah Dengue (DBD) & 7 Tanda Bahaya (Warning Signs WHO)!', a: '3 Fase: Demam (H1–3), Kritis (H3–7 saat suhu turun, kebocoran plasma/syok!), Pemulihan (H7+: reabsorpsi cairan, hati-hati overload!). 7 Warning Signs: nyeri perut hebat, muntah persisten, akumulasi cairan (asites/efusi), perdarahan mukosa, letargi/gelisah, hepatomegali >2 cm, kenaikan Ht cepat disertai penurunan trombosit drastis.' },
    { id: 'fd63', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'POGI Obstetri', q: 'Sebutkan 4T Penyebab Perdarahan Pascasalin (HPP) & penanganan cepat masing-masing!', a: 'Tone (70% — atonia uteri: uterus lembek → masase, Oksitosin, Ergometrin bila tak HT, Misoprostol, Asam Traneksamat 1 g IV, tampon kondom/B-Lynch), Trauma (20% — laserasi jalan lahir/ruptur uteri → eksplorasi & jahit), Tissue (10% — retensio/sisa plasenta → manual plasenta/kuretase), Thrombin (<1% — koagulopati/DIC → FFP/kriopresipitat).' },
    { id: 'fd64', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'POGI Obstetri', q: 'Sebutkan Kriteria Diagnosis Preeklampsia Berat (Fitur Berat / POGI & ACOG)!', a: 'TD ≥160/110 mmHg (2x ukur jarak ≥4 jam atau langsung bila butuh antihipertensi segera) ATAU TD ≥140/90 disertai ≥1 tanda kerusakan organ: Trombosit <100.000, Kreatinin >1,1 mg/dL, SGOT/SGPT ≥2× normal + nyeri epigastrium/RUQ hebat, Edema paru, atau gangguan serebral/visual persisten (skotoma, nyeri kepala berat)!' },
    { id: 'fd65', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'POGI Ginekologi', q: 'Sebutkan Trias Klasik Kehamilan Ektopik Terganggu (KET) & tanda patognomonik pada VT!', a: 'Trias KET: Amenorea (β-hCG urin +) + Nyeri perut bawah mendadak hebat + Perdarahan pervaginam bercak/flek disertai tanda syok hipovolemik. Temuan khas VT: Nyeri goyang porsio (Chandler/chandelier sign +) + kavum Douglasi menonjol nyeri (hematokel) → laparotomi/salpingektomi CITO!' },
    { id: 'fd66', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'POGI Obstetri', q: 'Sebutkan 3 Kategori CTG (ACOG/POGI) & langkah Resusitasi Intrauterin segera!', a: 'Kat I (Normal): baseline 110–160, variabilitas moderat 6–25, tanpa deselerasi lambat/variabel. Kat III (Abnormal/Gawat Janin): variabilitas ABSENT + deselerasi lambat/variabel berulang atau bradikardia <110, atau pola sinusoidal. Resusitasi Intrauterin: miring kiri, O2 8–10 L/mnt, bolus kristaloid 500 mL, STOP oksitosin drip, cek VT singkirkan prolaps tali pusat, siapkan terminasi segera!' },
    { id: 'fd67', dept: 'Ilmu Obstetri dan Ginekologi', cat: 'POGI Obstetri', q: 'Bedakan Abortus Iminens, Insipiens, Inkomplit, Komplit, & Missed Abortion berdasarkan OUE!', a: 'OUE TERTUTUP: Iminens (janin masih hidup, TFU sesuai UK → konservatif), Komplit (seluruh jaringan sudah keluar, perdarahan berhenti), Missed Abortion (janin mati tanpa gejala/perdarahan). OUE TERBUKA: Insipiens (ketuban/jaringan menonjol belum keluar), Inkomplit (sebagian jaringan keluar, masih ada sisa di kavum → AVM/kuretase + uterotonika!).' },
    { id: 'fd68', dept: 'Ilmu Penyakit Saraf', cat: 'PERDOSNI Neuro', q: 'Bedakan Guillain-Barré Syndrome (GBS) vs Miastenia Gravis (MG) & terapi masing-masing!', a: 'GBS (polineuropati demielinisasi akut pasca-infeksi): kelemahan ASCENDING simetris tungkai → lengan, AREFLEKSIA, LCS disosiasi sitoalbumin (protein ↑↑, sel normal) → terapi IVIG atau Plasmaferesis (steroid TIDAK efektif!). MG (autoantibodi reseptor ACh): ptosis/diplopia fluktuatif memburuk sore hari (Wartenberg test +), refleks NORMAL → Piridostigmin + Imunosupresan (Krisis Miastenik: IVIG/Plasmaferesis + intubasi!).' },
    { id: 'fd69', dept: 'Ilmu Penyakit Saraf', cat: 'PERDOSNI Neuro', q: 'Bedakan Meningitis Bakterial vs Meningitis TB vs Meningitis Viral dari hasil Analisis LCS!', a: 'Bakterial: keruh/purulen, leukosit >1000 dominan PMN, glukosa SANGAT RENDAH (<40% GDS), protein tinggi (>100–200). TB: xantokrom/jernih, leukosit 50–500 dominan MN/Limfosit, glukosa RENDAH (<40–50% GDS), protein tinggi (>100), pellicle/cobweb (+). Viral: jernih, leukosit 10–300 dominan MN, glukosa NORMAL (>60% GDS), protein normal/sedikit naik.' },
    { id: 'fd70', dept: 'Ilmu Penyakit Saraf', cat: 'PERDOSNI Neuro', q: 'Bedakan Migrain vs Tension-Type Headache (TTH) vs Cluster Headache + terapi abortif utamanya!', a: 'TTH: bilateral seperti diikat, ringan-sedang, tak diperberat aktivitas → Parasetamol/NSAID. Migrain: unilateral berdenyut, sedang-berat, mual + foto/fonofobia ± aura → NSAID/Triptan (Sumatriptan). Cluster: nyeri super hebat unilateral periorbital 15–180 mnt + gejala otonom ipsilateral (lakrimasi, rinore, ptosis/miosis) → Oksigen 100% NRM 12–15 L/mnt + Sumatriptan SC!' },
    { id: 'fd71', dept: 'Ilmu Penyakit Saraf', cat: 'PERDOSNI Neuro', q: 'Sebutkan Sindrom Cauda Equina (Red Flag Nyeri Pinggang) & penanganan emergensinya!', a: 'Red Flags Cauda Equina: nyeri pinggang berat + Saddle anesthesia (baal area selangkangan/perineum) + Retensi urin / inkontinensia alvi + kelemahan bilateral tungkai progresif + penurunan tonus sfingter ani → MRI Lumbosakral CITO & dekompresi bedah <24–48 jam!' },
    { id: 'fd72', dept: 'Ilmu Kesehatan Mata', cat: 'PERDAMI Oftalmologi', q: 'Bedakan Katarak Insipien, Imatur, Matur, & Hipermatur dengan Shadow Test & komplikasi khasnya!', a: 'Imatur: kekeruhan sebagian, Shadow Test POSITIF, lensa cembung menyerap air → risiko Glaukoma Fakomorfik! Matur: keruh merata seluruh korteks, Shadow Test NEGATIF, visus 1/300–LP. Hipermatur: korteks mencair + nukleus turun (Morgagni), Shadow Test Pseudopositif → risiko Glaukoma Fakolitik & Uveitis Fakoanafilaktik!' },
    { id: 'fd73', dept: 'Ilmu Kesehatan Mata', cat: 'PERDAMI Oftalmologi', q: 'Bedakan Ulkus Kornea Bakterial vs Jamur vs Herpes Simpleks (HSV) & pantangan steroid topikal!', a: 'Bakterial: sekret purulen, hipopion, batas tegas → fluorokuinolon topikal intensif. Jamur (riwayat trauma tumbuhan/daun!): lesi satelit, tepi berbulu (feathery), hipopion kental → Natamisin 5% ED. HSV: lesi dendritik (fluorescein +), sensibilitas kornea MENURUN → Asiklovir salep mata 3%! KONTRAINDIKASI steroid topikal pada ulkus epitel aktif (memicu perforasi!).' },
    { id: 'fd74', dept: 'Ilmu Kesehatan Mata', cat: 'PERDAMI Oftalmologi', q: 'Bedakan Retinopati Diabetik Non-Proliferatif (NPDR) vs Proliferatif (PDR) & CRAO vs CRVO!', a: 'NPDR: mikroaneurisma, dot-blot hemorrhage, hard exudates, cotton wool spots. PDR: NEOVASKULARISASI (NVD/NVE) → risiko perdarahan vitreus & ablasio traksional! CRAO: buta mendadak tanpa nyeri, retina pucat + Cherry-Red Spot di makula + RAPD (+). CRVO: "Blood and Thunder" retina (perdarahan flame-shaped di 4 kuadran + vena berkelok-dilatasi).' },
    { id: 'fd75', dept: 'Ilmu Kesehatan Mata', cat: 'PERDAMI Oftalmologi', q: 'Sebutkan gejala khas Ablasio Retina Regmatogenosa & jenis kelainan refraksi (Miopia/Hipermetropia/Astigmatisma/Presbiopia)!', a: 'Ablasio Retina: floaters mendadak banyak + kilatan cahaya (fotopsia) + pandangan tertutup tirai hitam dari perifer (curtain sign) → rujuk Sp.M cito! Refraksi: Miopia = lensa sferis negatif (S-) terkecil yang memberi visus 6/6; Hipermetropia = sferis positif (S+) terbesar; Astigmatisma = lensa silindris (C); Presbiopia (>40 th) = adisi baca (+1,00 s.d. +3,00).' },
    { id: 'fd76', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL', q: 'Bedakan Epistaksis Anterior vs Posterior (sumber pembuluh darah & jenis tampon)!', a: 'Anterior (90% kasus, anak/dewasa muda): berasal dari Pleksus Kiesselbach (area Little) di septum anterior → tekan cuping hidung 10–15 mnt condong ke depan + kauter/Tampon Anterior (kasa + vaselin/antibiotik 24–48 jam). Posterior (lansia/hipertensi berat): berasal dari A. Sfenopalatina → darah mengalir deras ke tenggorok → Tampon Posterior (Bellocq / kateter Foley) + rawat inap!' },
    { id: 'fd77', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL', q: 'Sebutkan kriteria Abses Peritonsilar (Quinsy) vs Tonsilitis Difteri & tindakan bedahnya!', a: 'Abses Peritonsilar: nyeri telan unilateral hebat, trismus (susah buka mulut), hot potato voice, pembengkakan palatum mole unilateral, uvula terdorong ke SISI SEHAT → insisi & drainase / aspirasi jarum + antibiotik IV! Difteri: pseudomembran putih keabuan melekat erat & mudah berdarah bila dilepas, bull neck → ADS (Anti-Difteri Serum) + Eritromisin/Penisilin + isolasi!' },
    { id: 'fd78', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL', q: 'Sebutkan kriteria Rinosinusitis Bakterial Akut (ABRS) vs Viral & stadium Obstruksi Laring (Jackson I–IV)!', a: 'ABRS curiga bila gejala >10 hari tak membaik, gejala berat >3 hari (demam ≥39°C + sekret purulen + nyeri wajah), atau "double sickening" (memburuk setelah sempat membaik hari 5–6). Jackson Laring: I (retraksi suprasternal), II (+ epigastrium, gelisah), III (+ interkostal & infraklavikula, sianosis ringan → indikasi Trakeostomi!), IV (sianosis berat, letargi, apneu → krikotirotomi/trakeostomi CITO!).' },
    { id: 'fd79', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', cat: 'PERHATI-KL', q: 'Bedakan OMSK Tipe Aman (Tubotimpanik) vs Tipe Bahaya (Atikoantral / Kolesteatoma)!', a: 'Tipe Aman: perforasi SENTRAL di pars tensa, sekret mukoid tidak berbau busuk, jarang komplikasi intrakranial → cuci telinga H2O2 3% + tetes Ofloksasin. Tipe Bahaya: perforasi MARGINAL atau ATIK (pars flaksida), sekret kental berbau BUSUK, tampak KOLESTEATOMA → risiko mastoiditis, paresis N. VII, abses otak → wajib rujuk Sp.THT untuk Mastoidektomi!' },
    { id: 'fd80', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'PERDOSKI', q: 'Bedakan SJS, Overlap SJS-TEN, & TEN berdasarkan luas epidermolisis (%BSA) + terapi utamanya!', a: 'SJS: <10% BSA; Overlap SJS-TEN: 10–30% BSA; TEN: >30% BSA! Ciri khas: keterlibatan mukosa ≥2 lokasi (mata, bibir berkrusta hemoragik, genital) + Nikolsky (+) pasca obat (Allopurinol, Karbamazepin, Fenitoin, Kotrimoksazol, NSAID). Langkah pertama: STOP obat tersangka SEGERA + perawatan luka seperti luka bakar + keseimbangan cairan/elektrolit + konsul Mata cegah simblefaron!' },
    { id: 'fd81', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'PERDOSKI', q: 'Sebutkan 4 Kriteria Kardinal Skabies & aturan pakai Permetrin 5% vs ibu hamil/bayi <2 bulan!', a: '4 Tanda Kardinal (cukup 2): (1) Pruritus nokturna (gatal hebat malam hari), (2) Menyerang berkelompok (asrama/keluarga), (3) Terowongan (kunikulus) di sela jari/pergelangan/umbilikus/genital, (4) Ditemukan tungau/telur Sarcoptes scabiei. Terapi: Permetrin 5% krim oles seluruh tubuh leher ke bawah 8–12 jam (ulang 1 minggu), obati SERENTAK sekeluarga! Bayi <2 bln / bumil opsi aman: Sulfur presipitatum 5–10% 3 malam berturut-turut.' },
    { id: 'fd82', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'PERDOSKI', q: 'Bedakan temuan KOH 10–20% pada Tinea (Dermatofitosis), Pitiriasis Versikolor (Panu), & Kandidiasis!', a: 'Tinea (Dermatofita): hifa panjang bersepta dan bercabang dengan artrospora. Pitiriasis Versikolor (Malassezia furfur): hifa pendek + spora bulat berkelompok ("Spaghetti and Meatballs") + Wood\'s lamp kuning keemasan! Kandidiasis (Candida albicans): pseudohifa + sel ragi bertunas (budding yeast / blastospora).' },
    { id: 'fd83', dept: 'Ilmu Kesehatan Kulit dan Kelamin', cat: 'PERDOSKI', q: 'Bedakan Pemfigus Vulgaris vs Pemfigoid Bulosa (usia, bula, mukosa, Nikolsky)!', a: 'Pemfigus Vulgaris (autoantibodi Desmoglein intraepidermal): usia paruh baya, bula KENDUR mudah pecah meninggalkan erosi luas, keterlibatan mukosa mulut hampir selalu (+), Nikolsky POSITIF! Pemfigoid Bulosa (subepidermal): usia LANSIA, bula TEGANG besar tak mudah pecah, mukosa jarang terkena, Nikolsky NEGATIF.' },
    { id: 'fd84', dept: 'Ilmu Anestesi', cat: 'ASA / ICU', q: 'Sebutkan Klasifikasi Fisik ASA I–V (+E) & aturan Puasa Pra-Operasi (ASA 2-4-6-8)!', a: 'ASA I: sehat; II: penyakit sistemik ringan terkontrol (HT/DM terkontrol, perokok, hamil); III: sistemik berat membatasi aktivitas (DM/HT tak terkontrol, CKD dialisis); IV: ancaman nyawa konstan; V: moribund; +E: operasi emergensi. Puasa ASA: 2 jam cairan bening (air/teh bening), 4 jam ASI, 6 jam susu formula/makanan ringan, 8 jam makanan berat/berlemak!' },
    { id: 'fd85', dept: 'Ilmu Anestesi', cat: 'ICU & Ventilasi', q: 'Sebutkan kriteria ARDS (Berlin Criteria) & prinsip Lung-Protective Ventilation!', a: 'Berlin ARDS: onset akut <1 minggu, opasitas bilateral CXR bukan semata efusi/atelektasis, gagal napas bukan semata gagal jantung, & PaO2/FiO2 ≤300 pada PEEP ≥5 (Ringan 201–300, Sedang 101–200, Berat ≤100). Lung-Protective Ventilation: Volume Tidal RENDAH 6 mL/kgBB IDEAL (PBW), Plateau Pressure <30 cmH2O, PEEP optimal, & Prone positioning pada ARDS berat!' },
    { id: 'fd86', dept: 'Ilmu Anestesi', cat: 'Farmakologi Anestesi', q: 'Sebutkan dosis toksik maksimal Lidokain (tanpa vs dengan Epinefrin) & antidotum LAST!', a: 'Dosis maks Lidokain infiltrasi: 4,5 mg/kgBB (tanpa epinefrin) atau 7 mg/kgBB (dengan epinefrin). Tanda toksisitas anestesi lokal (LAST): rasa logam di mulut, tinitus, baal perioral → kejang → aritmia/henti jantung refrakter. Antidotum spesifik LAST: Intralipid 20% (Lipid Emulsion) 1,5 mL/kg IV bolus dilanjut infus 0,25 mL/kg/mnt!' },
    { id: 'fd87', dept: 'Ilmu Kedokteran Forensik', cat: 'Forensik Klinik', q: 'Bedakan Luka Tembak Masuk (Jarak Tempel, Sangat Dekat, Dekat, Jauh) & Luka Tembak Keluar!', a: 'Masuk: lebih kecil dari peluru, ada kelim lecet (abrasion collar). Tempel: bentuk bintang (stellate) + jejas laras. Sangat dekat (<15 cm): kelim api + jelaga + tatoase. Dekat (15–60 cm): kelim tatoase (mesiu tak terbakar). Jauh (>60 cm): hanya kelim lecet + kelim kesat. Keluar: biasanya lebih besar, tepi terbalik keluar (everted), TIDAK ada kelim lecet/tatoase!' },
    { id: 'fd88', dept: 'Ilmu Kedokteran Forensik', cat: 'Tanatologi & Asfiksia', q: 'Sebutkan tanda klasik Tenggelam (Drowning) di Air Tawar vs Air Asin & tes Diatom!', a: 'Tanda intravital tenggelam: busa halus putih di mulut/hidung (mushroom-like froth), washer-woman hands, cadaveric spasm (menggenggam rumput/pasir), bercak Paltauf di paru, dan TES DIATOM (+) pada sumsum tulang/ginjal! Air Tawar (hipotonik): hemodilusi, hemolisis, hiperkalemia → VF cepat. Air Asin (hipertonik): hemokonsentrasi & edema paru masif.' },
    { id: 'fd89', dept: 'Ilmu Penyakit Bedah', cat: 'Ortopedi & Trauma', q: 'Sebutkan 6P Sindrom Kompartemen & mengapa elevasi ekstremitas tinggi DILARANG!', a: '6P: Pain out of proportion + Pain on passive stretch (TANDA PALING DINI!), Paresthesia, Pallor, Poikilothermia, Paralysis, Pulselessness (tanda terlambat!). Tatalaksana segera: lepas gips/perban ketat sampai kulit, posisikan ekstremitas SETINGGI JANTUNG (elevasi tinggi menurunkan tekanan perfusi arteri!), dan Fasiotomi CITO (<6 jam)!' },
    { id: 'fd90', dept: 'Ilmu Penyakit Bedah', cat: 'Bedah Digestif', q: 'Sebutkan Trias Charcot vs Pentad Reynolds pada Kolangitis Akut & tatalaksana segera!', a: 'Trias Charcot (Kolangitis Akut): Demam menggigil + Ikterus + Nyeri kuadran kanan atas (RUQ). Pentad Reynolds (Kolangitis Supuratif Berat / Syok Septik): Trias Charcot + Hipotensi/Syok + Penurunan kesadaran! Tatalaksana: resusitasi cairan, antibiotik IV spektrum luas (Ceftriaxone+Metronidazol / Piperasilin-Tazobaktam), & dekompresi bilier cito (ERCP)!' },
    { id: 'fd91', dept: 'Ilmu Penyakit Dalam', cat: 'Kardiologi', q: 'Sebutkan 4 Pilar GDMT Gagal Jantung (HFrEF EF ≤40%) sesuai ESC/AHA terbaru!', a: '1. ARNI (Sacubitril/Valsartan) atau ACEi/ARB; 2. Beta-Blocker bukti kuat (Bisoprolol, Carvedilol, Metoprolol suksinat); 3. MRA (Spironolakton/Eplerenon); 4. SGLT2 Inhibitor (Dapagliflozin/Empagliflozin — efektif bahkan tanpa DM!). Diuretik Loop (Furosemid) ditambahkan untuk kongesti/edema!' },
    { id: 'fd92', dept: 'Ilmu Penyakit Dalam', cat: 'Endokrinologi', q: 'Sebutkan 4 kriteria diagnosis Diabetes Melitus (PERKENI/ADA 2024) & target HbA1c umum!', a: 'Diagnosis DM bila salah satu: (1) GDP ≥126 mg/dL (puasa ≥8 jam), (2) GD 2 jam TTGO ≥200 mg/dL, (3) HbA1c ≥6,5%, atau (4) GDS ≥200 mg/dL + gejala klasik (poliuria, polidipsia, polifagia, BB turun). Target HbA1c umum dewasa non-hamil: <7%!' },
    { id: 'fd93', dept: 'Ilmu Penyakit Dalam', cat: 'Endokrinologi', q: 'Sebutkan kriteria diagnosis KAD (DKA) vs HHS (HONK) & prinsip terapi cairan + Kalium!', a: 'KAD: GDS >250 mg/dL, pH <7,3, HCO3 <18, keton (+), Anion Gap tinggi. HHS: GDS >600 mg/dL, osmolalitas >320 mOsm/kg, pH >7,3, keton minimal. Prinsip: (1) Resusitasi NaCl 0,9% dulu; (2) CEK K+ sebelum Insulin! Bila K+ <3,3 tunda insulin & koreksi K+ dulu; (3) Insulin drip 0,1 U/kg/jam + ganti D5% saat GDS <200 (KAD) / <250 (HHS).' },
    { id: 'fd94', dept: 'Ilmu Penyakit Dalam', cat: 'Nefrologi', q: 'Sebutkan 5 indikasi Hemodialisis CITO (AEIOU) pada AKI / CKD!', a: 'A = Acidosis metabolik berat refrakter (pH <7,1); E = Elektrolit (Hiperkalemia berat >6,5 atau perubahan EKG refrakter obat); I = Intoksikasi toksin dializable (Metanol, Etilen glikol, Lithium, Salisilat); O = Overload cairan/edema paru refrakter diuretik; U = Uremia berat (ensefalopati uremikum, perikarditis uremikum, perdarahan uremik)!' },
    { id: 'fd95', dept: 'Ilmu Penyakit Dalam', cat: 'Gastrohepatologi', q: 'Bedakan kriteria Light (Efusi Pleura Eksudat vs Transudat) & SAAG (Asites Hipertensi Portal)!', a: 'Light Criteria (Eksudat bila ≥1 terpenuhi): Rasio Protein pleura/serum >0,5; Rasio LDH pleura/serum >0,6; atau LDH pleura >2/3 batas atas normal serum. SAAG (Albumin serum - Albumin asites): ≥1,1 g/dL = Hipertensi Portal (sirosis, gagal jantung); <1,1 g/dL = Non-portal (TB peritoneal, keganasan, sindrom nefrotik)!' },
    { id: 'fd96', dept: 'Ilmu Penyakit Dalam', cat: 'Pulmonologi', q: 'Sebutkan klasifikasi PPOK GOLD 2024 (Grup A, B, E) & pilihan bronkodilator awal!', a: 'GOLD 2024 menggabungkan C+D menjadi Grup E (≥2 eksaserbasi sedang atau ≥1 rawat inap/tahun)! Grup A (gejala sedikit mMRC 0–1/CAT <10, risiko rendah): 1 bronkodilator. Grup B (gejala berat mMRC ≥2/CAT ≥10, risiko rendah): LABA + LAMA. Grup E (eksaserbasi sering): LABA + LAMA (tambah ICS bila eosinofil darah ≥300/µL)!' },
    { id: 'fd97', dept: 'Ilmu Penyakit Dalam', cat: 'Hematologi-Infeksi', q: 'Sebutkan kriteria Demam Berdarah Dengue (DBD) Warning Signs WHO & indikasi cairan koloid/kristaloid!', a: 'Warning Signs Dengue (WAJIB rawat inap!): nyeri perut hebat, muntah persisten, akumulasi cairan (asites/efusi), perdarahan mukosa, letargi/gelisah, hepatomegali >2 cm, serta kenaikan Hematokrit (≥20%) disertai penurunan cepat Trombosit! Fase kritis (hari 3–6): pantau Ht & urin 0,5 mL/kg/jam ketat; hindari NSAID/Aspirin!' },
    { id: 'fd98', dept: 'Ilmu Penyakit Dalam', cat: 'Reumatologi', q: 'Sebutkan kriteria diagnosis Krisis Tiroid (Burch-Wartofsky) & urutan obat anti-tiroid yang BENAR!', a: 'Skor Burch-Wartofsky ≥45 = Krisis Tiroid (hiperpireksia, takikardia ekstrem/AF, agitasi/delirium, mual-diare/ikterus). Urutan WAJIB: (1) PTU 500–1000 mg loading (blok sintesis + konversi T4→T3!), (2) 1 JAM KEMUDIAN beri Larutan Lugol/Iodium (efek Wolff-Chaikoff — JANGAN sebelum PTU!), (3) Propranolol, (4) Hidrokortison IV 100 mg q8h!' },
    { id: 'fd99', dept: 'Ilmu Kesehatan Masyarakat', cat: 'Epidemiologi', q: 'Bedakan Insidens vs Prevalens, serta Odds Ratio (Case-Control) vs Relative Risk (Cohort)!', a: 'Insidens = kasus BARU dalam periode waktu tertentu; Prevalens = total kasus (lama + baru) pada satu titik waktu (P ≈ I × Durasi). Case-Control (retrospektif, mulai dari sakit vs sehat) memakai Odds Ratio (OR = ad/bc). Cohort (mulai dari paparan vs non-paparan) memakai Relative Risk (RR = [a/(a+b)] / [c/(c+d)])!' },
    { id: 'fd100', dept: 'Ilmu Kesehatan Masyarakat', cat: 'Uji Diagnostik', q: 'Apa rumus & fungsi Sensitivitas (SnNout) vs Spesifisitas (SpPin), PPV & NPV?', a: 'Sensitivitas = TP/(TP+FN) → tinggi untuk SKRINING (SnNout: bila negatif, menyingkirkan penyakit!). Spesifisitas = TN/(TN+FP) → tinggi untuk KONFIRMASI (SpPin: bila positif, menegakkan penyakit!). PPV & NPV dipengaruhi PREVALENS populasi (prevalens naik → PPV naik, NPV turun), sedangkan Sensitivitas/Spesifisitas TIDAK!' },
    { id: 'fd101', dept: 'Ilmu Kesehatan Masyarakat', cat: 'Surveilans & KLB', q: 'Sebutkan 7 kriteria KLB (Kejadian Luar Biasa) Kemenkes & langkah awal investigasi KLB!', a: 'Kriteria KLB: timbulnya penyakit menular yg sebelumnya tidak ada; peningkatan kejadian ≥2× lipat dibanding periode sebelumnya; CFR naik ≥50%; atau 1 kasus penyakit berpotensi wabah (Polio, Pes, Rabies, Difteri, Antraks, Keracunan Pangan). Langkah investigasi: verifikasi diagnosis → tetapkan definisi kasus → kurva epidemik (point vs propagated source) → hitung Attack Rate & cegah penularan!' },
    { id: 'fd102', dept: 'Ilmu Kesehatan Masyarakat', cat: 'Pencegahan Leavell & Clark', q: 'Bedakan 5 Tingkat Pencegahan Penyakit (Leavell & Clark) dengan contoh klinis nyata!', a: '1. Health Promotion (penyuluhan gizi/PHBS); 2. Specific Protection (imunisasi dasar, kelambu malaria, APD); 3. Early Diagnosis & Prompt Treatment (skrining IVA/Pap smear, tes dahak TB, terapi dini); 4. Disability Limitation (terapi OAT tuntas/insulin cegah amputasi); 5. Rehabilitation (fisioterapi pasca-stroke, prostesis)!' },
    { id: 'fd103', dept: 'Ilmu Radiologi', cat: 'Toraks (CXR)', q: 'Sebutkan syarat kelayakan foto toraks (RIPE) & beda Proyeksi PA vs AP pada CTR!', a: 'RIPE: Rotation (prosesus spinosus di tengah antara ujung medial klavikula), Inspiration (tampak iga 6 anterior / 9–10 posterior di atas diafragma), Penetration (korpus vertebra torakal samar di belakang jantung), Exposure/Extent (apeks sampai sinus kostofrenikus penuh). Foto PA: CTR normal <50%; Foto AP (bedside): jantung tampak membesar semu (magnifikasi), jangan langsung diagnosis kardiomegali!' },
    { id: 'fd104', dept: 'Ilmu Radiologi', cat: 'Abdomen (BNO 3 Posisi)', q: 'Bedakan gambaran Ileus Obstruktif vs Ileus Paralitik & Letak Tinggi vs Rendah pada BNO 3 Posisi!', a: 'Ileus Obstruktif: dilatasi usus proksimal, air-fluid level bertingkat (step-ladder / Herringbone), gas kolon/rektum MINIMAL/HILANG. Obstruksi usus halus: sentral, valvula conniventes melintang penuh; Usus besar: perifer, haustra tak penuh. Ileus Paralitik: dilatasi difus lambung-usus halus-kolon hingga rektum + air-fluid level sejajar panjang!' },
    { id: 'fd105', dept: 'Ilmu Radiologi', cat: 'Neuroradiologi', q: 'Bedakan gambaran CT Kepala NCCT: EDH, SDH, SAH, & Stroke Iskemik vs Hemoragik!', a: 'EDH: hiperdens BIKONVEKS (lensa), TIDAK melewati sutura (a. meningea media). SDH: hiperdens BULAN SABIT (konkaf-konveks), melewati sutura (bridging veins). SAH: hiperdens mengisi sisterna basalis/sulkus ("star sign"). Stroke Hemoragik: hiperdens intraparenkim akut; Iskemik akut (<6 jam): bisa tampak normal / hyperdense MCA sign → hipodens setelah 12–24 jam!' },
    { id: 'fd106', dept: 'Ilmu Radiologi', cat: 'Muskuloskeletal', q: 'Sebutkan 5 ciri radiologis Osteoartritis (LOSS) vs Osteosarkoma (Codman Triangle & Sunburst)!', a: 'Osteoartritis (LOSS): Loss of joint space (asimetris), Osteophytes, Subchondral Sclerosis, & Subchondral Cysts. Osteosarkoma (ganas metafisis tulang panjang remaja): reaksi periosteal agresif berbentuk Segitiga Codman (Codman triangle) & gambaran Sunburst / Onion-skin (Ewing sarcoma)!' },
    { id: 'fd107', dept: 'Ilmu Kedokteran Keluarga', cat: 'Diagnosis Holistik', q: 'Sebutkan 5 Aspek Diagnosis Holistik Kedokteran Keluarga & 3 alat penilaian fungsi keluarga!', a: '5 Aspek: (1) Personal (keluhan, harapan, kekhawatiran pasien), (2) Klinis (diagnosis kerja & DDx), (3) Risiko Internal (usia, genetik, gaya hidup), (4) Risiko Eksternal (lingkungan rumah, pekerjaan, dukungan keluarga), (5) Derajat Fungsional (1–5). Alat keluarga: Genogram (3 generasi), Family APGAR (fungsi), SCREEM (sumber daya), & Family Lifeline!' },
    { id: 'fd108', dept: 'Ilmu Kedokteran Keluarga', cat: 'Sistem Rujukan BPJS', q: 'Sebutkan TACC (Time, Age, Complication, Comorbidity) sebagai dasar rujukan kasus SKDI 4A dari FKTP!', a: 'Kasus SKDI 4A tuntas di FKTP, KECUALI memenuhi kriteria TACC: Time (perjalanan penyakit kronis/tidak membaik sesuai waktu), Age (usia ekstrem: bayi/lansia berisiko), Complication (muncul komplikasi berat), Comorbidity (penyakit penyerta berat yang mempersulit terapi di FKTP)!' },
    { id: 'fd109', dept: 'Ilmu Kedokteran Keluarga', cat: 'Konseling 5A', q: 'Sebutkan langkah Konseling Berhenti Merokok (5A) & 5R untuk pasien belum siap berubah!', a: '5A: Ask (tanyakan status merokok), Advise (anjurkan berhenti tegas & personal), Assess (nilai kesiapan berhenti dalam 30 hari), Assist (susun tanggal berhenti & terapi pengganti nikotin), Arrange (jadwalkan kontrol follow-up). Jika belum siap → 5R: Relevance, Risks, Rewards, Roadblocks, Repetition!' },
    { id: 'fd110', dept: 'Kepaniteraan Umum Dasar', cat: 'Patient Safety', q: 'Sebutkan 6 Sasaran Keselamatan Pasien (IPSG) & 5 Momen Cuci Tangan WHO!', a: '6 IPSG: (1) Identifikasi pasien benar (min 2 identitas), (2) Komunikasi efektif (SBAR + TBaK/Read-back), (3) Keamanan obat High-Alert/LASA, (4) Tepat lokasi-prosedur-pasien operasi (Time-Out), (5) Pencegahan risiko infeksi (hand hygiene), (6) Pencegahan risiko jatuh. 5 Momen WHO: Sebelum kontak pasien, Sebelum tindakan aseptik, Setelah paparan cairan tubuh, Setelah kontak pasien, Setelah kontak lingkungan pasien!' },
    { id: 'fd111', dept: 'Kepaniteraan Umum Komprehensif', cat: 'Triase IGD & Bencana', q: 'Sebutkan sistem Triase START (Simple Triage and Rapid Treatment) 4 warna saat bencana massal!', a: '1. HIJAU (Minor): bisa berjalan (walking wounded); 2. HITAM (Expectant/Meninggal): tidak bernapas meski jalan napas dibuka (reposisi airway); 3. MERAH (Immediate/Prioritas 1): RR >30x/m, CRT >2 dtk / nadi radial tak teraba, atau tidak bisa mengikuti perintah sederhana (RPM: 30-2-Can Do!); 4. KUNING (Delayed): tidak bisa jalan namun RPM normal!' },
    { id: 'fd112', dept: 'Tugas Akhir', cat: 'Biostatistik', q: 'Kapan memakai Uji T-Independen, Mann-Whitney, Chi-Square, Fisher Exact, ANOVA, & Kruskal-Wallis?', a: 'Numerik 2 kelompok tidak berpasangan: Normal → Independent T-test; Tidak normal → Mann-Whitney U. Berpasangan 2 waktu: Paired T-test vs Wilcoxon. >2 kelompok: One-Way ANOVA vs Kruskal-Wallis. Kategorik vs Kategorik (2×2): Chi-Square (bila sel dengan expected count <5 ada >20% → pakai Fisher Exact)!' },
    { id: 'fd113', dept: 'Elektif', cat: 'EBM & PICO', q: 'Sebutkan Hierarki Bukti Ilmiah (Evidence Pyramid) & rumus NNT (Number Needed to Treat)!', a: 'Hierarki tertinggi → terendah: Systematic Review & Meta-Analisis RCT > RCT tunggal > Cohort > Case-Control > Cross-Sectional / Case Series > Pendapat Ahli. Rumus ARR (Absolute Risk Reduction) = CER - EER; NNT = 1 / ARR (dibulatkan ke atas — semakin kecil NNT, semakin efektif intervensi klinis)!' },
    { id: 'fd114', dept: 'Ruhul Islam', cat: 'Bioetika & Fikih Medis', q: 'Sebutkan 4 Kaidah Dasar Bioetika (Beauchamp-Childress) & 5 Maqashid Syariah dalam Kedokteran!', a: '4 Kaidah Bioetika: Autonomy (hak pasien / informed consent), Beneficence (berbuat terbaik), Non-Maleficence (primum non nocere / tidak merugikan), Justice (keadilan akses). 5 Maqashid Syariah: Hifz al-Din (agama), Hifz al-Nafs (jiwa — prioritas penyelamatan nyawa/darurat!), Hifz al-Aql (akal), Hifz al-Nasl (keturunan), Hifz al-Mal (harta)!' },
    { id: 'fd115', dept: 'Kepaniteraan Umum Dasar', cat: 'K3 & Pajanan Jarum', q: 'Sebutkan langkah darurat Pasca Pajanan Jarum Suntik (Needlestick Injury) di RS!', a: '1. Segera cuci luka di bawah air mengalir + sabun (JANGAN dipencet/diisap keras atau diberi alkohol/pemutih iritatif!); 2. Laporkan segera ke K3RS/PPI & catat status sumber pasien (HIV, HBsAg, Anti-HCV); 3. Cek serologi awal petugas; 4. Mulai Profilaksis Pasca Pajanan (PEP) HIV sesegera mungkin (<2 jam, maks <72 jam selama 28 hari) & cek titer Anti-HBs / HBIG bila perlu!' }
  ];

  const DRILL_PROG_KEY = 'clined_coass_drill_prog_v1';
  function readDrillProg() {
    try {
      const raw = JSON.parse(localStorage.getItem(DRILL_PROG_KEY) || '{}');
      if (raw && typeof raw.items === 'object' && !Array.isArray(raw.items)) return raw;
    } catch {}
    return { items: {} };
  }
  function saveDrillProg(prog) {
    try { localStorage.setItem(DRILL_PROG_KEY, JSON.stringify(prog)); } catch {}
  }

  const ui = {
    aplusTab: 'dpjp',       // 'day1' | 'dpjp' | 'pjj'
    showGuideForm: false,
    showDpjpForm: false,
    editDpjpId: null,

    arsipCat: 'ALL',
    arsipDpjp: '',
    arsipAddMode: 'pdf',    // 'pdf' | 'link'

    lapjagSubTab: 'lapjag', // 'lapjag' | 'operan'
    showLapjagForm: false,
    lapjagTpl: '',

    taskFilterWeek: 'ALL',  // 'ALL' | '1' | '2' | '3' | '4' | 'pr'
    showTaskForm: false,

    jagaSubTab: 'malam',    // 'malam' | 'poli'
    poliWeek: 0,            // 0 = Pola Umum, 1..4 = Minggu 1..4
    showPoliForm: false,

    showQuickLog: false,
    showTtdRecap: false,

    // Feature 7a: 15-Minute Interview Exam Simulator
    osceSubTab: 'osce',     // 'osce' | 'interview15'
    intSec: 900,
    intTimerId: null,
    intWarned10: false,
    intChecks: {},
    intHierChecks: {},

    // Feature 7b: Flash-Drill Pro (Persisted Active Recall + Spaced Confidence)
    drillDept: 'ALL',
    drillFilter: 'all',     // 'all' | 'unmastered' | 'review'
    drillQuery: '',
    drillShuffled: false,
    drillOrder: [],
    drillIdx: 0,
    drillFlipped: false
  };

  function fmtMMSS(sec) {
    const s = Math.max(0, Number(sec) || 0);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function playAlertTone(freq = 740) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.48);
    } catch {}
  }

  function autoTemplateForDept(dept) {
    const d = String(dept || '').toLowerCase();
    if (d.includes('psikiatri') || d.includes('jiwa')) return 'psikiatri';
    if (d.includes('bedah')) return 'bedah';
    if (d.includes('obgyn')) return 'obgyn';
    if (d.includes('anak')) return 'anak';
    return 'umum';
  }

  function catMeta(id) {
    return DOC_CATEGORIES.find(c => c.id === id) || DOC_CATEGORIES[0];
  }

  function warnMeta(id) {
    return WARNING_TAGS.find(w => w.id === id) || WARNING_TAGS[0];
  }

  function statusMeta(id) {
    return TASK_STATUSES.find(s => s.id === id) || TASK_STATUSES[0];
  }

  /* ── FEATURE 1: BUKU APLUSAN RS & PROFIL DPJP ───────────────────────── */
  function renderAplusanView(ctx) {
    const room = ctx.activeRoom;
    const hosp = ctx.activeHospital;
    const dept = room?.department || ctx.aplusDept || 'Ilmu Kedokteran Jiwa';
    const hospName = hosp?.name || 'RS Jejaring';
    const guide = ctx.aplusGuide;
    const profiles = ctx.aplusDpjp || [];
    const tab = ui.aplusTab || 'dpjp';
    const checklist = Array.isArray(guide?.day1_checklist) ? guide.day1_checklist : [];
    const editObj = ui.editDpjpId ? profiles.find(p => String(p.id) === String(ui.editDpjpId)) : null;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-aplusan', 26, 'coass-ico coass-ico-lg')} Buku Aplusan RS — ${esc(hospName)} · ${esc(dept)}</h3>
          <small>Panduan serah-terima antar gelombang: Day-1, profil pembimbing/penguji, kuota poli, &amp; PJJ.</small>
        </div>
        <div class="coass-row-actions">
          ${guide?.updated_period ? `<span class="coass-badge coass-badge-green">Update: ${esc(guide.updated_period)}</span>` : ''}
        </div>
      </div>

      ${!hosp ? `<div class="coass-empty-cta">
        ${duo('hospital', 42, 'coass-ico')}
        <b>Pilih Room RS Dulu</b>
        <p>Masuk ke Room Stase agar Buku Aplusan otomatis tampil sesuai RS dan Stase kamu.</p>
        <button type="button" class="coass-btn" data-coass-act="go" data-view="rooms-list">Buka Daftar Room</button>
      </div>` : `
      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${tab === 'dpjp' ? 'active' : ''}" data-coass-act="rot-aplus-tab" data-tab="dpjp">Pembimbing &amp; Penguji (${profiles.length})</button>
        <button type="button" class="coass-seg-btn ${tab === 'day1' ? 'active' : ''}" data-coass-act="rot-aplus-tab" data-tab="day1">Day-1 &amp; Logistik</button>
        <button type="button" class="coass-seg-btn ${tab === 'pjj' ? 'active' : ''}" data-coass-act="rot-aplus-tab" data-tab="pjj">Panduan PJJ</button>
      </div>

      ${tab === 'dpjp' ? `
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>Direktori Pembimbing &amp; Penguji (${profiles.length})</b>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-dpjp-toggle">${ui.showDpjpForm ? 'Tutup Form' : '+ Tambah Profil DPJP'}</button>
        </div>

        ${ui.showDpjpForm ? `<form class="coass-list-item" data-coass-submit="aplus-dpjp-save">
          ${editObj ? `<input type="hidden" name="id" value="${esc(editObj.id)}">` : ''}
          <div class="coass-grid-2">
            <div class="coass-field"><label>Nama Dokter (DPJP)</label><input name="doctorName" class="coass-input" required value="${esc(editObj?.doctor_name || '')}" placeholder="dr. Nama Lengkap, Sp.KJ"></div>
            <div class="coass-field"><label>Peran</label>
              <select name="roleType" class="coass-select">
                ${[['keduanya', 'Pembimbing & Penguji'], ['pembimbing', 'Pembimbing'], ['penguji', 'Penguji'], ['pjj', 'Dosen PJJ']].map(([v, l]) => `<option value="${v}" ${(editObj?.role_type || 'keduanya') === v ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Jadwal &amp; Jam Poli</label><input name="poliSchedule" class="coass-input" value="${esc(editObj?.poli_schedule || '')}" placeholder="Senin-Jumat 08.00 (standby 07.30)"></div>
            <div class="coass-field"><label>Kuota Koas Poli / Hari</label><input name="poliQuota" type="number" min="0" max="30" class="coass-input" value="${Number(editObj?.poli_quota ?? 2)}"></div>
            <div class="coass-field"><label>Format Kumpul Tugas</label><input name="submissionFormat" class="coass-input" value="${esc(editObj?.submission_format || '')}" placeholder="Print Jilid + PPT / Zoom"></div>
          </div>
          <div class="coass-field">
            <label>Tugas yang Diminta (pilih yang berlaku)</label>
            <div class="coass-chip-bar">
              ${['Referat', 'Laporan Kasus', 'Journal Reading', 'Refreshing', 'Diskusi Topik', 'Mini-CEX', 'Lapjag', 'Poster Penyuluhan'].map(t => {
                const curTasks = Array.isArray(editObj?.required_tasks) ? editObj.required_tasks : [];
                return `<label class="coass-chip"><input type="checkbox" name="requiredTasks" value="${esc(t)}" ${curTasks.includes(t) ? 'checked' : ''}> ${esc(t)}</label>`;
              }).join('')}
            </div>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Gaya Bimbingan &amp; Ekspektasi Akademik</label><textarea name="guidanceStyle" class="coass-textarea" rows="2" placeholder="Contoh: Ajukan 2-3 judul dulu, Zoom wajib on-cam, harus ada penanya...">${esc(editObj?.guidance_style || '')}</textarea></div>
            <div class="coass-field"><label>Mekanisme &amp; Fokus Ujian</label><textarea name="examMechanism" class="coass-textarea" rows="2" placeholder="Wawancara 15 menit + Status Ujian 2 rangkap + map hijau, fokus kriteria PPDGJ-III...">${esc(editObj?.exam_mechanism || '')}</textarea></div>
          </div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Lokasi Ujian</label><input name="examLocation" class="coass-input" value="${esc(editObj?.exam_location || '')}" placeholder="RSJI Klender / RSUD Koja / RSIJ CP"></div>
            <div class="coass-field"><label>Gelombang Terakhir Verifikasi</label><input name="lastVerifiedPeriod" class="coass-input" value="${esc(editObj?.last_verified_period || room?.period_label || '')}" placeholder="Nov–Des 2026"></div>
            <div class="coass-field"><label>Tips Kating (Profesional)</label><input name="tips" class="coass-input" value="${esc(editObj?.tips || '')}" placeholder="Catat CPPT saat poli buat logbook..."></div>
          </div>
          <div class="coass-alert-amber" style="margin-bottom:8px;font-size:12px">
            ${duo('shield-safe', 14, 'coass-ico coass-ico-sm')} Etika Buku Aplusan: Fokus ke jadwal, alur bimbingan, tugas, &amp; ujian. Jangan mencantumkan nomor HP pribadi atau pelat kendaraan.
          </div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${duo('save-disk', 14, 'coass-ico coass-ico-sm')} Simpan Profil DPJP</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-dpjp-toggle">Batal</button>
          </div>
        </form>` : ''}

        ${profiles.map(p => {
          const rTasks = Array.isArray(p.required_tasks) ? p.required_tasks : [];
          return `<div class="coass-list-item">
            <div class="coass-card-head" style="margin-bottom:6px">
              <div>
                <b>${esc(p.doctor_name)}</b>
                <span class="coass-badge coass-badge-blue">${esc(p.role_type === 'keduanya' ? 'Pembimbing & Penguji' : p.role_type.toUpperCase())}</span>
                ${p.poli_quota ? `<span class="coass-badge coass-badge-amber">Kuota Poli: ${Number(p.poli_quota)}/hr</span>` : ''}
                ${p.last_verified_period ? `<span class="coass-badge coass-badge-slate">${esc(p.last_verified_period)}</span>` : ''}
              </div>
              <div class="coass-row-actions">
                ${rTasks.length ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-dpjp-to-tasks" data-id="${esc(p.id)}" title="Salin daftar tugas dokter ini ke Tracker Tugas pribadi">+ Ke Tugas Saya</button>` : ''}
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-dpjp-edit" data-id="${esc(p.id)}">Edit</button>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-dpjp-del" data-id="${esc(p.id)}">${duo('trash', 14, 'coass-ico coass-ico-sm')}</button>
              </div>
            </div>
            ${p.poli_schedule ? `<div class="coass-aplus-row"><b>Jadwal Poli:</b> ${esc(p.poli_schedule)}</div>` : ''}
            ${rTasks.length ? `<div class="coass-chip-bar" style="margin:6px 0">${rTasks.map(t => `<span class="coass-badge coass-badge-green">${esc(t)}</span>`).join('')}${p.submission_format ? `<span class="coass-badge coass-badge-slate">${esc(p.submission_format)}</span>` : ''}</div>` : ''}
            ${p.guidance_style ? `<div class="coass-aplus-row"><b>Bimbingan:</b> ${esc(p.guidance_style)}</div>` : ''}
            ${p.exam_mechanism || p.exam_location ? `<div class="coass-aplus-row"><b>Ujian${p.exam_location ? ` (${esc(p.exam_location)})` : ''}:</b> ${esc(p.exam_mechanism || '-')}</div>` : ''}
            ${p.tips ? `<div class="coass-aplus-tip">${duo('lightbulb', 14, 'coass-ico coass-ico-sm')} ${esc(p.tips)}</div>` : ''}
          </div>`;
        }).join('') || `<div class="coass-list-item">Belum ada profil pembimbing/penguji untuk <b>${esc(hospName)} · ${esc(dept)}</b>. Klik <b>+ Tambah Profil DPJP</b> untuk mulai membangun Buku Aplusan RS!</div>`}
      ` : ''}

      ${tab === 'day1' || tab === 'pjj' ? `
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>${tab === 'day1' ? 'Checklist Hari Pertama & Logistik RS' : 'Panduan PJJ Kampus & Bimbingan Daring'}</b>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-guide-toggle">${ui.showGuideForm ? 'Tutup Edit' : 'Edit Panduan'}</button>
        </div>

        ${ui.showGuideForm ? `<form class="coass-list-item" data-coass-submit="aplus-guide-save">
          <div class="coass-field"><label>Gelombang Update</label><input name="updatedPeriod" class="coass-input" value="${esc(guide?.updated_period || room?.period_label || '')}" placeholder="Nov–Des 2026"></div>
          <div class="coass-field"><label>Checklist Day-1 (1 poin per baris)</label><textarea name="day1Checklist" class="coass-textarea" rows="4" placeholder="Datang 07.45 standby di Ruang Diklat/Ruko&#10;Fingerprint &amp; Nametag di bagian Diklat&#10;Tes administrasi/MMPI jika dipersyaratkan&#10;Hospital tour &amp; pembagian DPJP">${esc(checklist.join('\n'))}</textarea></div>
          <div class="coass-field"><label>Logistik RS (Lokasi Ruko, Parkir, Ruang Poli, Berkas Ujian)</label><textarea name="logisticsNotes" class="coass-textarea" rows="3" placeholder="Lokasi ruang koas, aturan parkir motor/mobil, map hijau + lembar penilaian ujian...">${esc(guide?.logistics_notes || '')}</textarea></div>
          <div class="coass-field"><label>Panduan PJJ Kampus (Jadwal Zoom, Poster, Aturan On-Cam, Ujian Teori)</label><textarea name="pjjNotes" class="coass-textarea" rows="3" placeholder="Alur chat dosen PJJ, pembagian kelompok, jadwal Zoom rutin, format poster &amp; ujian PJJ...">${esc(guide?.pjj_notes || '')}</textarea></div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${duo('save-disk', 14, 'coass-ico coass-ico-sm')} Simpan Panduan Aplusan</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-guide-toggle">Batal</button>
          </div>
        </form>` : ''}

        ${tab === 'day1' ? `
          <div class="coass-list-item">
            <b>Checklist Hari Pertama (Day-1)</b>
            ${checklist.length ? `<ul class="coass-clean-ul">${checklist.map(c => `<li>${duo('check-circle', 14, 'coass-ico coass-ico-sm')} <span>${esc(c)}</span></li>`).join('')}</ul>`
              : '<div style="font-size:12.5px;color:var(--muted);margin-top:6px">Belum diisi. Klik <b>Edit Panduan</b> untuk menulis alur Day-1 (ruko, fingerprint, nametag, hospital tour).</div>'}
          </div>
          <div class="coass-list-item">
            <b>Logistik &amp; Aturan RS</b>
            <div style="white-space:pre-line;font-size:13px;margin-top:6px;line-height:1.55">${esc(guide?.logistics_notes || 'Belum ada catatan logistik (lokasi ruang koas, parkir motor/mobil, kelengkapan map ujian).')}</div>
          </div>
        ` : `
          <div class="coass-list-item">
            <b>Alur PJJ &amp; Bimbingan Kampus</b>
            <div style="white-space:pre-line;font-size:13px;margin-top:6px;line-height:1.55">${esc(guide?.pjj_notes || 'Belum ada panduan PJJ. Klik Edit Panduan untuk mencatat alur Zoom, poster, dan ujian PJJ kampus.')}</div>
          </div>
        `}
      ` : ''}
      `}
    </div>`;
  }

  /* ── FEATURE 2: ARSIP STASE 9 KATEGORI + FILTER DPJP + WARNING TAG ──── */
  function renderArsipStasePanel(ctx, showForm) {
    const room = ctx.activeRoom;
    const canApprove = room && ['chief', 'co_chief'].includes(room.role);
    const roomHospName = room?.hospital_name || ctx.activeHospital?.name || 'RS Aktif';
    const roomDept = room?.department || '';
    const scope = ctx.referatScope === 'rs' ? 'rs' : 'room';
    const allFiles = ctx.referatFiles || [];
    const dpjpChoices = [...new Set([
      ...(ctx.aplusDpjp || []).map(p => p.doctor_name),
      ...allFiles.map(f => f.dpjp_name)
    ].filter(Boolean))].sort();

    const filtered = allFiles.filter(f => {
      if (ui.arsipCat !== 'ALL' && (f.doc_category || 'referat') !== ui.arsipCat) return false;
      if (ui.arsipDpjp && String(f.dpjp_name || '').toLowerCase() !== ui.arsipDpjp.toLowerCase()) return false;
      return true;
    });

    const buildWa = t => `https://wa.me/?text=${encodeURIComponent(t)}`;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('document-pdf', 22, 'coass-ico coass-ico-lg')} Arsip Ilmiah &amp; Ujian — ${esc(roomHospName)}${scope === 'room' && roomDept ? ` · ${esc(roomDept)}` : ''}</h3>
          <small>9 kategori arsip stase, dikelompokkan per DPJP, lengkap dengan tag peringatan kating.</small>
        </div>
        ${room ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-referat-form">${showForm ? 'Tutup' : '+ Tambah Arsip'}</button>` : ''}
      </div>

      ${room && showForm ? `<div class="coass-list-item">
        <div class="coass-seg-tabs" style="margin-bottom:10px">
          <button type="button" class="coass-seg-btn ${ui.arsipAddMode === 'pdf' ? 'active' : ''}" data-coass-act="rot-arsip-mode" data-mode="pdf">Unggah PDF (Watermark)</button>
          <button type="button" class="coass-seg-btn ${ui.arsipAddMode === 'link' ? 'active' : ''}" data-coass-act="rot-arsip-mode" data-mode="link">Tautan PPT / Word / Drive / Audio</button>
        </div>
        <form data-coass-submit="${ui.arsipAddMode === 'pdf' ? 'referat-upload' : 'referat-link-add'}">
          <div class="coass-grid-3">
            <div class="coass-field"><label>Kategori Dokumen (9 Jenis)</label>
              <select name="category" class="coass-select">
                ${DOC_CATEGORIES.map(c => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="coass-field"><label>Nama DPJP (Pembimbing / Penguji)</label>
              <input name="dpjpName" list="coassDpjpList" class="coass-input" placeholder="dr. Nama DPJP, Sp.KJ">
              <datalist id="coassDpjpList">${dpjpChoices.map(d => `<option value="${esc(d)}"></option>`).join('')}</datalist>
            </div>
            <div class="coass-field"><label>Periode Gelombang</label><input name="periodLabel" class="coass-input" value="${esc(room.period_label || '')}" placeholder="Nov–Des 2026"></div>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Judul Berkas</label><input name="title" class="coass-input" required placeholder="Contoh: Laporan Kasus Skizofrenia Paranoid"></div>
            ${ui.arsipAddMode === 'pdf'
              ? `<div class="coass-field"><label>File PDF (Maks 15 MB)</label><input name="pdfFile" type="file" accept="application/pdf" class="coass-input" required></div>`
              : `<div class="coass-field"><label>Tautan HTTPS (Google Drive / Canva / PPT / Audio)</label><input name="externalUrl" type="url" class="coass-input" required placeholder="https://drive.google.com/..."></div>`}
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Status / Tag Peringatan Kating</label>
              <select name="warningTag" class="coass-select">
                ${WARNING_TAGS.map(w => `<option value="${esc(w.id)}">${esc(w.label)}</option>`).join('')}
              </select>
            </div>
            <div class="coass-field"><label>Catatan Kating (opsional)</label><input name="katingNote" class="coass-input" placeholder="Contoh: Sudah di-ACC / WD perlu dicek ulang"></div>
          </div>
          ${ui.arsipAddMode === 'pdf' ? `<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:8px">
            <input type="checkbox" name="optIn" required> Saya menyetujui PDF ini masuk ke arsip <b>${esc(roomHospName)} · ${esc(roomDept)}</b> secara sukarela.
          </label>` : ''}
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${ui.arsipAddMode === 'pdf' ? 'Unggah PDF' : 'Simpan Tautan Arsip'}</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-referat-form">Batal</button>
          </div>
        </form>
      </div>` : ''}

      <div class="coass-chip-bar" style="margin-bottom:8px">
        ${room ? `<button type="button" class="coass-pill-btn ${scope === 'room' ? 'active' : ''}" data-coass-act="referat-scope" data-scope="room">Stase ${esc(roomDept)}</button>
        <button type="button" class="coass-pill-btn ${scope === 'rs' ? 'active' : ''}" data-coass-act="referat-scope" data-scope="rs">Semua Stase RS Ini</button>` : ''}
        <select class="coass-room-select-inline" data-coass-change="rot-arsip-dpjp" aria-label="Filter DPJP">
          <option value="">Semua DPJP (${dpjpChoices.length})</option>
          ${dpjpChoices.map(d => `<option value="${esc(d)}" ${ui.arsipDpjp === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
      </div>

      <div class="coass-subnav" style="margin-bottom:10px">
        <button type="button" class="coass-pill-btn ${ui.arsipCat === 'ALL' ? 'active' : ''}" data-coass-act="rot-arsip-cat" data-cat="ALL">Semua (${allFiles.length})</button>
        ${DOC_CATEGORIES.map(c => {
          const cnt = allFiles.filter(f => (f.doc_category || 'referat') === c.id).length;
          return `<button type="button" class="coass-pill-btn ${ui.arsipCat === c.id ? 'active' : ''}" data-coass-act="rot-arsip-cat" data-cat="${esc(c.id)}">${esc(c.label)}${cnt ? ` (${cnt})` : ''}</button>`;
        }).join('')}
      </div>

      ${filtered.map(f => {
        const cm = catMeta(f.doc_category || 'referat');
        const wm = warnMeta(f.warning_tag || '');
        const isExt = Boolean(f.external_url && !Number(f.file_size_mb));
        const canOpen = isExt || Boolean(f.is_owner_room || f.has_approved_access);
        const shareUrl = room
          ? `${location.origin}${location.pathname}?coass_room=${encodeURIComponent(room.invite_code)}&coass_ref=${f.id}`
          : `${location.origin}${location.pathname}?coass_ref=${f.id}`;
        return `<div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:4px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
              <span class="coass-badge coass-badge-blue">${esc(cm.label)}</span>
              ${f.dpjp_name ? `<span class="coass-badge">${esc(f.dpjp_name)}</span>` : ''}
              ${f.warning_tag ? `<span class="coass-badge ${wm.cls}">${esc(wm.label)}</span>` : ''}
              <b>${esc(f.title)}</b>
            </div>
            <small>${isExt ? 'Tautan' : `${Number(f.file_size_mb || 0).toFixed(2)} MB`}${f.period_label ? ` · ${esc(f.period_label)}` : ''}</small>
          </div>
          ${f.kating_note ? `<div class="coass-aplus-tip" style="margin:5px 0">${duo('warning-triangle', 14, 'coass-ico coass-ico-sm')} Catatan Kating: ${esc(f.kating_note)}</div>` : ''}
          <div class="coass-row-actions">
            ${isExt
              ? `<a class="coass-btn coass-btn-sm" href="${esc(f.external_url)}" target="_blank" rel="noopener noreferrer">Buka Tautan ↗</a>`
              : (canOpen
                  ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="referat-open" data-id="${esc(f.id)}" data-title="${esc(f.title)}">Baca PDF</button>`
                  : `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="referat-request" data-id="${esc(f.id)}">Minta Akses</button>`)}
            ${!isExt ? `<a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(buildWa(`Izin Chief, mohon acc akses Arsip "${f.title}" di CLINED Co-Ass: ${shareUrl}`))}" target="_blank" rel="noopener noreferrer">WA Chief</a>` : ''}
            ${(f.is_owner_room || ctx.me?.role === 'admin') ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="referat-delete" data-id="${esc(f.id)}">Hapus</button>` : ''}
          </div>
        </div>`;
      }).join('') || `<div class="coass-list-item">Belum ada berkas pada filter ini di ${esc(roomHospName)}. Klik <b>+ Tambah Arsip</b> di atas.</div>`}

      ${canApprove && (ctx.referatRequests || []).length ? `<div class="coass-list-item" style="margin-top:10px">
        <b>Permintaan Akses Masuk (Chief/Co-Chief):</b>
        ${ctx.referatRequests.map(rq => `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line);margin-top:6px">
          <span style="font-size:12.5px"><b>${esc(rq.requester_name)}</b> (${esc(rq.requester_hospital_name || '')}) → <i>${esc(rq.referat_title)}</i> <span class="coass-badge">${esc(rq.status)}</span></span>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="referat-decide" data-id="${esc(rq.id)}" data-decision="approved">Setujui</button>
            <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="referat-decide" data-id="${esc(rq.id)}" data-decision="revoked">Tolak</button>
          </div>
        </div>`).join('')}
      </div>` : ''}
    </div>`;
  }

  /* ── FEATURE 3: LAPJAG KOLABORATIF + TEMPLATE STATUS PER STASE ──────── */
  function renderLapjagPanel(ctx, operanHtml) {
    const room = ctx.activeRoom;
    const hosp = ctx.activeHospital;
    const dept = room?.department || 'Ilmu Kedokteran Jiwa';
    const tpl = ui.lapjagTpl || autoTemplateForDept(dept);
    const entries = ctx.lapjagEntries || [];
    const sub = ui.lapjagSubTab === 'operan' ? 'operan' : 'lapjag';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('clipboard', 22, 'coass-ico coass-ico-lg')} LAPJAG &amp; Operan — ${esc(hosp?.name || 'RS Aktif')}</h3>
          <small>Laporan jaga lintas kampus terstruktur per stase dengan auto-sensor identitas pasien.</small>
        </div>
        ${sub === 'lapjag' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-lapjag-toggle">${ui.showLapjagForm ? 'Tutup Form' : '+ Tambah LAPJAG'}</button>` : ''}
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${sub === 'lapjag' ? 'active' : ''}" data-coass-act="rot-lapjag-sub" data-tab="lapjag">LAPJAG Terstruktur (${entries.length})</button>
        <button type="button" class="coass-seg-btn ${sub === 'operan' ? 'active' : ''}" data-coass-act="rot-lapjag-sub" data-tab="operan">Papan Operan Jaga</button>
      </div>

      ${sub === 'operan' ? operanHtml : `
        ${ui.showLapjagForm ? `<form class="coass-list-item" data-coass-submit="lapjag-add">
          <div class="coass-grid-3">
            <div class="coass-field"><label>Template Status Stase</label>
              <select name="templateType" class="coass-select" data-coass-change="rot-lapjag-tpl">
                <option value="psikiatri" ${tpl === 'psikiatri' ? 'selected' : ''}>Psikiatri (12 Poin Status Mental + Aksis I–V)</option>
                <option value="umum" ${tpl === 'umum' ? 'selected' : ''}>Umum / IPD / Neurologi</option>
                <option value="bedah" ${tpl === 'bedah' ? 'selected' : ''}>Bedah (Status Lokalis)</option>
                <option value="obgyn" ${tpl === 'obgyn' ? 'selected' : ''}>Obgyn (GPA / TFU / DJJ / VT)</option>
                <option value="anak" ${tpl === 'anak' ? 'selected' : ''}>Anak (Antropometri &amp; Imunisasi)</option>
              </select>
            </div>
            <div class="coass-field"><label>Universitas</label>
              <select name="universityTag" class="coass-select">
                <option value="YARSI">YARSI</option><option value="UMJ">UMJ</option><option value="UHAMKA">UHAMKA</option><option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div class="coass-field"><label>Tanggal Jaga</label><input name="entryDate" type="date" class="coass-input" value="${new Date().toISOString().slice(0, 10)}"></div>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Kode / Inisial Pasien (Auto-Sensor Nama/RM/NIK)</label><input name="patientCode" class="coass-input" required placeholder="Tn. M / 34 th / L · IGD"></div>
            <div class="coass-field"><label>Link PPT Lapjag (opsional, HTTPS)</label><input name="pptUrl" type="url" class="coass-input" placeholder="https://canva.com/... atau https://drive.google.com/..."></div>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>S — Keluhan Utama &amp; RPS</label><textarea name="subj_rps" class="coass-textarea" rows="3" required placeholder="Keluhan utama, onset, perjalanan penyakit, stresor..."></textarea></div>
            <div class="coass-field"><label>S — RPD / RPK / Riwayat Obat</label><textarea name="subj_rpd" class="coass-textarea" rows="3" placeholder="Riwayat episode sebelumnya, kepatuhan obat, keluarga..."></textarea></div>
          </div>
          ${tpl === 'psikiatri' ? `
            <div class="coass-grid-2">
              <div class="coass-field"><label>O — Status Mental (1–6: Penampilan, Psikomotor, Mood/Afek, Bicara, Persepsi, Pikir)</label><textarea name="obj_ms1" class="coass-textarea" rows="3" placeholder="Penampilan..., Psikomotor..., Mood/Afek..., Halusinasi..., Waham..."></textarea></div>
              <div class="coass-field"><label>O — Status Mental (7–12: Sensorium, Impuls, Daya Nilai, Tilikan 1–6, Dipercaya, RTA)</label><textarea name="obj_ms2" class="coass-textarea" rows="3" placeholder="Orientasi W/T/O..., Pengendalian impuls..., Tilikan derajat..., RTA..."></textarea></div>
            </div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>A — Aksis I (Klinis)</label><input name="ass_a1" class="coass-input" placeholder="F20.0 Skizofrenia Paranoid"></div>
              <div class="coass-field"><label>A — Aksis II &amp; III</label><input name="ass_a23" class="coass-input" placeholder="Aksis II: Z03.2 · Aksis III: GERD"></div>
              <div class="coass-field"><label>A — Aksis IV &amp; V (GAF)</label><input name="ass_a45" class="coass-input" placeholder="Konflik keluarga · GAF 30-21"></div>
            </div>
          ` : `
            <div class="coass-grid-2">
              <div class="coass-field"><label>O — TTV &amp; ${tpl === 'bedah' ? 'Status Lokalis (Look/Feel/Move)' : (tpl === 'obgyn' ? 'Status Obstetri (GPA/TFU/DJJ/VT)' : (tpl === 'anak' ? 'Antropometri &amp; Status Gizi' : 'Pemeriksaan Fisik &amp; Penunjang'))}</label><textarea name="obj_main" class="coass-textarea" rows="3" placeholder="TD, N, RR, S, SpO2, temuan fisik utama, lab/EKG/foto..."></textarea></div>
              <div class="coass-field"><label>A — Diagnosis Kerja &amp; Diagnosis Banding</label><textarea name="ass_main" class="coass-textarea" rows="3" placeholder="DK: ...&#10;DD: 1. ... 2. ..."></textarea></div>
            </div>
          `}
          <div class="coass-grid-2">
            <div class="coass-field"><label>P — Farmakologi</label><textarea name="plan_pharm" class="coass-textarea" rows="2" placeholder="Obat, dosis, rute, frekuensi..."></textarea></div>
            <div class="coass-field"><label>P — Non-Farmakologi &amp; Observasi</label><textarea name="plan_nonpharm" class="coass-textarea" rows="2" placeholder="Keamanan/observasi, edukasi keluarga, pemeriksaan lanjut..."></textarea></div>
          </div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${duo('shield-safe', 14, 'coass-ico coass-ico-sm')} Simpan LAPJAG (Auto-Sensor)</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-lapjag-toggle">Batal</button>
          </div>
        </form>` : ''}

        ${entries.map(e => {
          const s = e.subjective_json || {};
          const o = e.objective_json || {};
          const a = e.assessment_json || {};
          const p = e.planning_json || {};
          const diagSummary = e.template_type === 'psikiatri'
            ? `Aksis I: ${a.aksis1 || '-'} · Aksis IV/V: ${a.aksis45 || '-'}`
            : (a.main || '-');
          return `<div class="coass-list-item">
            <div class="coass-card-head" style="margin-bottom:4px">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
                <span class="coass-badge coass-badge-blue">${esc(e.university_tag || 'YARSI')}</span>
                <span class="coass-badge">${esc(String(e.entry_date || '').slice(0, 10))}</span>
                <span class="coass-badge coass-badge-slate">${esc(e.template_type)}</span>
                <b>${esc(e.patient_code)}</b>
              </div>
              <small>${esc(e.author_name || '')}</small>
            </div>
            <div style="font-size:12.5px;margin-top:4px"><b>S:</b> ${esc(s.rps || '-')}</div>
            ${o.ms1 || o.main ? `<div style="font-size:12px;margin-top:3px;color:var(--muted)"><b>O:</b> ${esc((o.ms1 || o.main || '').slice(0, 220))}</div>` : ''}
            <div style="font-size:12.5px;margin-top:3px"><b>A:</b> ${esc(diagSummary)}</div>
            <div style="font-size:12px;margin-top:3px"><b>P:</b> ${esc(p.pharm || '-')}${p.nonpharm ? ` · ${esc(p.nonpharm)}` : ''}</div>
            <div class="coass-row-actions" style="margin-top:8px">
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-lapjag-copy" data-id="${esc(e.id)}">${duo('clipboard', 14, 'coass-ico coass-ico-sm')} Salin Rapi</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-lapjag-doc" data-id="${esc(e.id)}">${duo('document-pdf', 14, 'coass-ico coass-ico-sm')} Export .doc</button>
              <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="rot-lapjag-to-skdi" data-id="${esc(e.id)}">+ Logbook SKDI</button>
              ${e.ppt_url ? `<a class="coass-btn coass-btn-sm" href="${esc(e.ppt_url)}" target="_blank" rel="noopener noreferrer">PPT Lapjag ↗</a>` : ''}
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-lapjag-del" data-id="${esc(e.id)}">${duo('trash', 14, 'coass-ico coass-ico-sm')}</button>
            </div>
          </div>`;
        }).join('') || '<div class="coass-list-item">Belum ada catatan LAPJAG di stase ini. Klik <b>+ Tambah LAPJAG</b> untuk mulai mengisi laporan jaga lintas kampus.</div>'}
      `}
    </div>`;
  }

  /* ── FEATURE 4: TASK & MILESTONE TRACKER STASE (MINGGU 1-4 + PR) ────── */
  function renderTasksView(ctx) {
    const room = ctx.activeRoom;
    const dept = room?.department || 'Ilmu Kedokteran Jiwa';
    const allTasks = ctx.staseTasks || [];
    const doneCnt = allTasks.filter(t => t.status === 'selesai').length;
    const pct = allTasks.length ? Math.round((doneCnt / allTasks.length) * 100) : 0;
    const prCount = allTasks.filter(t => t.task_type === 'pr_penguji' && t.status !== 'selesai').length;
    const filtered = allTasks.filter(t => {
      if (ui.taskFilterWeek === 'ALL') return true;
      if (ui.taskFilterWeek === 'pr') return t.task_type === 'pr_penguji';
      return String(t.week_target) === String(ui.taskFilterWeek);
    });

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('check-circle', 22, 'coass-ico coass-ico-lg')} Tugas &amp; PR Stase — ${esc(dept)}</h3>
          <small>Pipeline Minggu 1–4: Ajukan Judul → ACC → Maju → Jilid, plus PR penguji &amp; berkas ujian.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-task-preset">+ Paket 4 Minggu</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-task-toggle">${ui.showTaskForm ? 'Tutup' : '+ Tugas / PR'}</button>
        </div>
      </div>

      <div class="coass-list-item" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800">
          <span>Progres Stase (${doneCnt}/${allTasks.length} selesai · ${pct}%)</span>
          ${prCount ? `<span class="coass-badge coass-badge-red">${prCount} PR Penguji Aktif</span>` : '<span class="coass-badge coass-badge-green">0 PR Tertunggak</span>'}
        </div>
        <div class="coass-prog-track" style="margin-top:6px"><div class="coass-prog-fill" style="width:${pct}%"></div></div>
      </div>

      ${ui.showTaskForm ? `<form class="coass-list-item" data-coass-submit="stase-task-add">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Jenis Tugas</label>
            <select name="taskType" class="coass-select">
              ${TASK_TYPES.map(t => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Target Minggu</label>
            <select name="weekTarget" class="coass-select">
              <option value="1">Minggu 1</option><option value="2">Minggu 2</option><option value="3">Minggu 3</option><option value="4">Minggu 4 (Ujian)</option>
            </select>
          </div>
          <div class="coass-field"><label>DPJP / Penguji</label><input name="dpjpName" class="coass-input" placeholder="dr. Nama DPJP"></div>
        </div>
        <div class="coass-grid-2">
          <div class="coass-field"><label>Judul Tugas / PR</label><input name="title" class="coass-input" required placeholder="Contoh: PR Folio Antidotum NAPZA / Referat Bipolar"></div>
          <div class="coass-field"><label>Tenggat (opsional)</label><input name="dueDate" type="date" class="coass-input"></div>
        </div>
        <div class="coass-field"><label>Catatan (Jumlah judul diajukan, format jilid, map hijau, dll.)</label><input name="notes" class="coass-input" placeholder="Ajukan 3 jurnal, print 2 rangkap..."></div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Simpan Tugas</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-task-toggle">Batal</button>
        </div>
      </form>` : ''}

      <div class="coass-subnav" style="margin-bottom:10px">
        ${[['ALL', `Semua (${allTasks.length})`], ['1', 'Minggu 1'], ['2', 'Minggu 2'], ['3', 'Minggu 3'], ['4', 'Minggu 4'], ['pr', `PR Penguji (${prCount})`]].map(([id, lbl]) =>
          `<button type="button" class="coass-pill-btn ${ui.taskFilterWeek === id ? 'active' : ''}" data-coass-act="rot-task-week" data-week="${id}">${lbl}</button>`
        ).join('')}
      </div>

      ${filtered.map(t => {
        const sm = statusMeta(t.status);
        const typeLbl = TASK_TYPES.find(x => x.id === t.task_type)?.label || t.task_type;
        const idx = TASK_STATUSES.findIndex(s => s.id === t.status);
        const nextSt = TASK_STATUSES[(idx + 1) % TASK_STATUSES.length];
        return `<div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:4px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
              <span class="coass-badge ${t.task_type === 'pr_penguji' ? 'coass-badge-red' : 'coass-badge-slate'}">M${Number(t.week_target || 1)} · ${esc(typeLbl)}</span>
              <span class="coass-badge ${sm.cls}">${esc(sm.label)}</span>
              <b style="${t.status === 'selesai' ? 'text-decoration:line-through;opacity:.7' : ''}">${esc(t.title)}</b>
            </div>
            <small>${t.dpjp_name ? esc(t.dpjp_name) : ''}${t.due_date ? ` · ${esc(String(t.due_date).slice(0, 10))}` : ''}</small>
          </div>
          ${t.notes ? `<div style="font-size:12px;color:var(--muted);margin-bottom:6px">${esc(t.notes)}</div>` : ''}
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-task-status" data-id="${esc(t.id)}" data-status="${esc(nextSt.id)}">Lanjut → ${esc(nextSt.label)}</button>
            ${t.status !== 'selesai' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-task-status" data-id="${esc(t.id)}" data-status="selesai">Tandai Selesai</button>` : ''}
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-task-del" data-id="${esc(t.id)}">${duo('trash', 14, 'coass-ico coass-ico-sm')}</button>
          </div>
        </div>`;
      }).join('') || '<div class="coass-list-item">Belum ada tugas pada filter ini. Klik <b>+ Paket 4 Minggu</b> untuk membuat checklist lengkap rotasi otomatis!</div>'}
    </div>`;
  }

  /* ── FEATURE 5: MATRIKS JADWAL POLI & BANGSAL + KUOTA ───────────────── */
  function renderPoliBangsalPanel(ctx) {
    const room = ctx.activeRoom;
    const entries = (ctx.poliRoster || []).filter(e => Number(e.week_number || 0) === Number(ui.poliWeek));
    const conflicts = (ctx.poliConflicts || []).filter(c => Number(c.weekNumber || 0) === Number(ui.poliWeek));
    const days = [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab']];
    const dpjpNames = (ctx.aplusDpjp || []).map(p => p.doctor_name);

    // Group rows by member_name
    const byMember = new Map();
    for (const e of entries) {
      const k = e.member_name;
      if (!byMember.has(k)) byMember.set(k, { name: e.member_name, univ: e.university_tag || 'YARSI', slots: {} });
      byMember.get(k).slots[Number(e.day_of_week)] = e;
    }

    const badgeFor = a => a === 'P' ? 'coass-badge-blue' : (a === 'B' ? 'coass-badge-green' : (a === 'IGD' ? 'coass-badge-red' : (a === 'PJJ' ? 'coass-badge-amber' : 'coass-badge-slate')));

    return `
      <div class="coass-card-head" style="margin-bottom:8px">
        <div class="coass-subnav" style="margin:0">
          ${[[0, 'Pola Umum'], [1, 'Minggu 1'], [2, 'Minggu 2'], [3, 'Minggu 3'], [4, 'Minggu 4']].map(([w, l]) =>
            `<button type="button" class="coass-pill-btn ${ui.poliWeek === w ? 'active' : ''}" data-coass-act="rot-poli-week" data-week="${w}">${l}</button>`
          ).join('')}
        </div>
        <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-poli-toggle">${ui.showPoliForm ? 'Tutup' : '+ Isi Jadwal Poli/Bangsal'}</button>
      </div>

      ${conflicts.length ? `<div class="coass-alert-red" style="margin-bottom:10px">
        ${duo('warning-triangle', 15, 'coass-ico coass-ico-sm')} <b>Peringatan Kuota Poli Melebihi Batas:</b>
        ${conflicts.map(c => `<div>• ${days.find(d => d[0] === c.dayOfWeek)?.[1] || 'Hari ' + c.dayOfWeek} · <b>${esc(c.dpjp)}</b>: ${c.count}/${c.limit} koas (${esc(c.members.join(', '))})</div>`).join('')}
      </div>` : ''}

      ${ui.showPoliForm ? `<form class="coass-list-item" data-coass-submit="poli-roster-save">
        <input type="hidden" name="weekNumber" value="${Number(ui.poliWeek)}">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Nama Koas</label><input name="memberName" class="coass-input" required value="${esc(ctx.me?.name || '')}" placeholder="Nama Co-Ass"></div>
          <div class="coass-field"><label>Kampus</label>
            <select name="universityTag" class="coass-select"><option>YARSI</option><option>UMJ</option><option>UHAMKA</option><option>Lainnya</option></select>
          </div>
          <div class="coass-field"><label>Poli DPJP (untuk cek kuota)</label>
            <input name="poliDpjp" list="coassPoliDpjpList" class="coass-input" placeholder="dr. Nama DPJP (opsional)">
            <datalist id="coassPoliDpjpList">${dpjpNames.map(d => `<option value="${esc(d)}"></option>`).join('')}</datalist>
          </div>
        </div>
        <div class="coass-grid-6" style="margin-bottom:8px">
          ${days.map(([dNum, dLbl]) => `<div class="coass-field" style="margin:0"><label>${dLbl}</label>
            <select name="day_${dNum}" class="coass-select">
              <option value="P">P (Poli)</option><option value="B">B (Bangsal)</option><option value="IGD">IGD</option><option value="PJJ">PJJ</option><option value="OFF">OFF</option>
            </select>
          </div>`).join('')}
        </div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Simpan Baris Mingguan</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-poli-toggle">Batal</button>
        </div>
      </form>` : ''}

      <div class="coass-table-wrap">
        <table class="coass-table">
          <thead><tr><th>Koas (Kampus)</th>${days.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead>
          <tbody>
            ${[...byMember.values()].map(m => `<tr>
              <td><b>${esc(m.name)}</b> <span class="coass-badge coass-badge-slate">${esc(m.univ)}</span></td>
              ${days.map(([dNum]) => {
                const slot = m.slots[dNum];
                if (!slot) return '<td>—</td>';
                return `<td><span class="coass-badge ${badgeFor(slot.assignment)}" title="${esc(slot.poli_dpjp || '')}">${esc(slot.assignment)}</span>${slot.poli_dpjp ? `<div style="font-size:10px;color:var(--muted);margin-top:2px">${esc(slot.poli_dpjp.slice(0, 14))}</div>` : ''}</td>`;
              }).join('')}
            </tr>`).join('') || '<tr><td colspan="7">Belum ada matriks Poli &amp; Bangsal untuk minggu ini. Klik <b>+ Isi Jadwal Poli/Bangsal</b> di atas.</td></tr>'}
          </tbody>
        </table>
      </div>
      <div style="font-size:11.5px;color:var(--muted);margin-top:8px">Keterangan: <b>P</b> = Poli · <b>B</b> = Bangsal · <b>IGD</b> = Jaga IGD · <b>PJJ</b> = Daring Kampus · Kuota default maks 2 koas/hari per Poli DPJP (termasuk lintas kampus).</div>
    `;
  }

  /* ── FEATURE 6: QUICK-LOG POLI 15 DETIK + REKAP SIAP TTD PER DPJP ──── */
  function renderQuickLogAndTtd(ctx, activeDept, activeLogs) {
    const byDpjp = new Map();
    for (const row of activeLogs) {
      const k = String(row.supervisor_initial || 'Belum diisi DPJP').trim() || 'Belum diisi DPJP';
      if (!byDpjp.has(k)) byDpjp.set(k, []);
      byDpjp.get(k).push(row);
    }

    return `
      <div class="coass-row-actions" style="margin-bottom:10px">
        <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="rot-quicklog-toggle">${duo('xp-bolt', 14, 'coass-ico coass-ico-sm')} ${ui.showQuickLog ? 'Tutup Catat Cepat' : '+ Catat Cepat Poli (15 dtk)'}</button>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-ttd-toggle">${duo('pen-write', 14, 'coass-ico coass-ico-sm')} ${ui.showTtdRecap ? 'Tutup Rekap TTD' : `Rekap TTD per DPJP (${byDpjp.size})`}</button>
      </div>

      ${ui.showQuickLog ? `<form class="coass-list-item" data-coass-submit="quick-log-poli" style="margin-bottom:12px">
        <b>Catat Cepat Pasien Poli — Stase ${esc(activeDept)} (Zero-Patient-ID)</b>
        <div class="coass-grid-2" style="margin-top:8px">
          <div class="coass-field"><label>Inisial &amp; Usia (auto-sensor)</label><input name="patientInit" class="coass-input" required placeholder="Tn. A / 42 th"></div>
          <div class="coass-field"><label>DPJP Poli</label><input name="dpjp" class="coass-input" required placeholder="dr. Prasila, Sp.KJ"></div>
          <div class="coass-field"><label>Diagnosis Kerja</label><input name="diagnosis" class="coass-input" required placeholder="F20.0 Skizofrenia Paranoid / HT Stage 2"></div>
          <div class="coass-field"><label>Tatalaksana Singkat</label><input name="therapy" class="coass-input" placeholder="Risperidone 2x2 mg + THP 2x2 mg"></div>
        </div>
        <input type="hidden" name="department" value="${esc(activeDept)}">
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">${duo('save-disk', 14, 'coass-ico coass-ico-sm')} Simpan ke Logbook Poli</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-quicklog-toggle">Batal</button>
        </div>
      </form>` : ''}

      ${ui.showTtdRecap ? `<div class="coass-list-item" style="margin-bottom:12px">
        <div class="coass-card-head" style="margin-bottom:6px">
          <b>Rekap Logbook Siap Tanda Tangan per DPJP</b>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="export-print">Cetak / PDF</button>
        </div>
        ${[...byDpjp.entries()].map(([dpjp, rows]) => `<div style="border-top:1px solid var(--line);padding:8px 0">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b>${esc(dpjp)}</b>
            <span class="coass-badge coass-badge-green">${rows.length} pasien/tindakan</span>
          </div>
          <div style="font-size:12px;color:var(--muted);margin-top:4px">${rows.slice(0, 8).map(r => `${esc(String(r.logged_at || '').slice(0, 10))}: ${esc(r.skill_name || r.skdi_code)} ${r.technical_notes ? `(${esc(r.technical_notes.slice(0, 50))})` : ''}`).join(' · ')}${rows.length > 8 ? ` · +${rows.length - 8} lainnya` : ''}</div>
        </div>`).join('') || '<div style="font-size:12.5px;color:var(--muted)">Belum ada catatan logbook.</div>'}
      </div>` : ''}
    `;
  }

  /* ── FEATURE 7A: SIMULATOR UJIAN WAWANCARA 15 MENIT ─────────────────── */
  function renderInterview15Panel() {
    const msDone = MENTAL_STATUS_12.filter(m => ui.intChecks[m.id]).length;
    const hierDone = HIERARCHY_F0_F5.filter(h => ui.intHierChecks[h.code]).length;
    const isFinal5 = ui.intSec <= 300 && ui.intSec > 0;
    const isEnded = ui.intSec <= 0;

    return `
      <div class="coass-card-head" style="margin-bottom:8px">
        <div>
          <b>Timer Ujian Wawancara 15 Menit (Alert Otomatis Menit ke-10)</b>
          <div style="font-size:12px;color:var(--muted)">Latihan anamnesis berbatas waktu: 10 menit gali gejala &amp; hierarki F0–F5, 5 menit terakhir resume &amp; terminasi.</div>
        </div>
        <div class="coass-row-actions">
          <span class="coass-timer-big ${isFinal5 || isEnded ? 'is-urgent' : ''}" id="coassIntTimer">${fmtMMSS(ui.intSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-int-toggle">${ui.intTimerId ? 'Jeda' : 'Mulai 15:00'}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-int-reset">↺</button>
        </div>
      </div>

      ${isFinal5 ? `<div class="coass-alert-amber" style="margin-bottom:10px">${duo('alert-siren', 16, 'coass-ico')} <b>5 Menit Terakhir!</b> Mulai rangkum temuan kunci (Resume), singkirkan DD utama, &amp; lakukan terminasi wawancara dengan empatik.</div>` : ''}
      ${isEnded ? `<div class="coass-alert-red" style="margin-bottom:10px">${duo('timer-clock', 16, 'coass-ico')} <b>Waktu 15 Menit Habis!</b> Evaluasi kelengkapan checklist Status Mental &amp; Hierarki Diagnosis di bawah.</div>` : ''}

      <div class="coass-grid-2 coass-osce-grid">
        <div class="coass-list-item coass-check-panel">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title">Checklist 12 Poin Status Mental</div>
            <span class="coass-check-count">${msDone}/12</span>
          </div>
          <div class="coass-prog-track coass-check-prog"><div class="coass-prog-fill" style="width:${Math.round(msDone * 100 / 12)}%"></div></div>
          <div class="coass-check-list">
            ${MENTAL_STATUS_12.map(m => {
              const checked = !!ui.intChecks[m.id];
              return `<label class="coass-check-item ${checked ? 'is-checked' : ''}">
                <input type="checkbox" class="coass-check-box" data-coass-rot-ms="${esc(m.id)}" ${checked ? 'checked' : ''}>
                <span class="coass-check-body">
                  <span class="coass-check-text"><strong>${m.no}. ${esc(m.title)}</strong></span>
                  <span class="coass-check-hint">${esc(m.hint)}</span>
                </span>
              </label>`;
            }).join('')}
          </div>
        </div>
        <div class="coass-list-item coass-check-panel">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title">Alur Hierarki Diagnosis F0–F5</div>
            <span class="coass-check-count">${hierDone}/6</span>
          </div>
          <div class="coass-check-hint" style="margin-bottom:8px">Singkirkan diagnosis secara berurutan dari atas ke bawah agar tidak melompat:</div>
          <div class="coass-check-list">
            ${HIERARCHY_F0_F5.map(h => {
              const checked = !!ui.intHierChecks[h.code];
              return `<label class="coass-check-item ${checked ? 'is-checked' : ''}">
                <input type="checkbox" class="coass-check-box" data-coass-rot-hier="${esc(h.code)}" ${checked ? 'checked' : ''}>
                <span class="coass-check-body">
                  <span class="coass-domain-pill is-sky">${esc(h.code)}</span>
                  <span class="coass-check-text"><strong>${esc(h.label)}</strong></span>
                  <span class="coass-check-hint">${esc(h.q)}</span>
                </span>
              </label>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function getFilteredDrills() {
    const prog = readDrillProg().items || {};
    const q = String(ui.drillQuery || '').trim().toLowerCase();
    let list = FLASH_DRILLS.filter(d => {
      if (ui.drillDept !== 'ALL' && d.dept !== ui.drillDept) return false;
      const lvl = prog[d.id]?.level || '';
      if (ui.drillFilter === 'unmastered' && lvl === 'hafal') return false;
      if (ui.drillFilter === 'review' && lvl !== 'lupa' && lvl !== 'ragu') return false;
      if (q && !`${d.q} ${d.a} ${d.dept} ${d.cat}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (ui.drillShuffled && ui.drillOrder.length) {
      const rank = new Map(ui.drillOrder.map((id, i) => [id, i]));
      list = list.slice().sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
    }
    return list;
  }

  function shuffleDrillOrder() {
    const ids = FLASH_DRILLS.map(d => d.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    }
    ui.drillOrder = ids;
  }

  function rateDrillCard(id, level) {
    if (!id) return;
    const prog = readDrillProg();
    prog.items[id] = { level, at: Date.now() };
    saveDrillProg(prog);
  }

  function getDrillSummary() {
    const prog = readDrillProg().items || {};
    let mastered = 0, review = 0;
    for (const d of FLASH_DRILLS) {
      const lvl = prog[d.id]?.level;
      if (lvl === 'hafal') mastered++;
      else if (lvl === 'lupa' || lvl === 'ragu') review++;
    }
    return { mastered, review, total: FLASH_DRILLS.length };
  }

  /* ── FEATURE 7B: FLASH-DRILL PRO (57 KARTU · 19 STASE · SPACED RECALL) ── */
  function renderFlashDrillView() {
    const canonOrder = window.CLINED_COASS_DATA?.DEPARTMENTS || [];
    const avail = new Set(FLASH_DRILLS.map(d => d.dept));
    const ordered = canonOrder.filter(d => avail.has(d));
    const extra = [...avail].filter(d => !ordered.includes(d));
    const depts = ['ALL', ...ordered, ...extra];
    const prog = readDrillProg().items || {};
    const deptPool = ui.drillDept === 'ALL' ? FLASH_DRILLS : FLASH_DRILLS.filter(d => d.dept === ui.drillDept);
    const masteredCnt = deptPool.filter(d => prog[d.id]?.level === 'hafal').length;
    const reviewCnt = deptPool.filter(d => prog[d.id]?.level === 'lupa' || prog[d.id]?.level === 'ragu').length;
    const masteredPct = deptPool.length ? Math.round((masteredCnt / deptPool.length) * 100) : 0;
    const list = getFilteredDrills();
    const idx = Math.max(0, Math.min(ui.drillIdx, Math.max(0, list.length - 1)));
    const cur = list[idx];
    const curLvl = cur ? (prog[cur.id]?.level || '') : '';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('flashcards-deck', 22, 'coass-ico coass-ico-lg')} Flash-Drill Kriteria &amp; Obat Ujian (${FLASH_DRILLS.length} Kartu)</h3>
          <small>Active recall 19 stase: kriteria diagnosis terbaru, dosis emergensi, antidotum, &amp; jebakan penguji. Progres tersimpan otomatis!</small>
        </div>
        <span class="coass-badge coass-badge-green">${masteredCnt}/${deptPool.length} Hafal (${masteredPct}%)</span>
      </div>

      <div class="coass-prog-track" style="margin-bottom:10px"><div class="coass-prog-fill" style="width:${masteredPct}%"></div></div>

      <div class="coass-row-actions" style="margin-bottom:10px;justify-content:space-between;flex-wrap:wrap">
        <div class="coass-uk-filters">
          <button type="button" class="coass-pill-btn ${ui.drillFilter === 'all' ? 'active' : ''}" data-coass-act="rot-drill-filter" data-filter="all">Semua (${deptPool.length})</button>
          <button type="button" class="coass-pill-btn ${ui.drillFilter === 'unmastered' ? 'active' : ''}" data-coass-act="rot-drill-filter" data-filter="unmastered">Belum Hafal (${deptPool.length - masteredCnt})</button>
          <button type="button" class="coass-pill-btn ${ui.drillFilter === 'review' ? 'active' : ''}" data-coass-act="rot-drill-filter" data-filter="review">Perlu Ulang (${reviewCnt})</button>
          <button type="button" class="coass-pill-btn ${ui.drillShuffled ? 'active' : ''}" data-coass-act="rot-drill-shuffle">${ui.drillShuffled ? 'Acak ✓' : 'Acak'}</button>
        </div>
        <input type="search" class="coass-input" style="max-width:240px" data-coass-input="rot-drill-search" value="${esc(ui.drillQuery)}" placeholder="Cari obat / kriteria...">
      </div>

      <div class="coass-subnav" style="margin-bottom:10px">
        ${depts.map(d => `<button type="button" class="coass-pill-btn ${ui.drillDept === d ? 'active' : ''}" data-coass-act="rot-drill-dept" data-dept="${esc(d)}">${d === 'ALL' ? `Semua (${FLASH_DRILLS.length})` : esc(d)}</button>`).join('')}
      </div>

      ${cur ? `<div class="coass-drill-card">
        <div class="coass-card-head" style="margin-bottom:8px">
          <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
            <span class="coass-badge coass-badge-blue">${esc(cur.dept)}</span>
            <span class="coass-badge">${esc(cur.cat)}</span>
            ${curLvl === 'hafal' ? '<span class="coass-badge coass-badge-green">✓ Hafal</span>' : (curLvl === 'ragu' ? '<span class="coass-badge coass-badge-amber">Ragu</span>' : (curLvl === 'lupa' ? '<span class="coass-badge coass-badge-red">Ulangi</span>' : ''))}
          </div>
          <small>Kartu ${idx + 1} / ${list.length}</small>
        </div>
        <div class="coass-drill-q">${esc(cur.q)}</div>
        ${ui.drillFlipped
          ? `<div class="coass-result-box" style="margin-top:12px">
              <b>Jawaban Kunci Ujian:</b>
              <div style="margin-top:6px;line-height:1.6">${esc(cur.a)}</div>
            </div>
            <div class="coass-drill-rate-row" style="margin-top:12px">
              <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="rot-drill-rate" data-id="${esc(cur.id)}" data-level="lupa">1 · Lupa (Ulangi)</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-drill-rate" data-id="${esc(cur.id)}" data-level="ragu">2 · Masih Ragu</button>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-drill-rate" data-id="${esc(cur.id)}" data-level="hafal">3 · Hafal ✓</button>
            </div>`
          : `<div style="margin-top:12px;font-size:12.5px;color:var(--muted)">Ucapkan jawabanmu dulu seolah di depan penguji, lalu tekan <b>Spasi</b> atau klik <b>Buka Jawaban</b>.</div>`}
        <div class="coass-row-actions" style="margin-top:12px">
          <button type="button" class="coass-btn ${ui.drillFlipped ? 'coass-btn-ghost' : ''}" data-coass-act="rot-drill-flip">${ui.drillFlipped ? 'Sembunyikan' : 'Buka Jawaban (Spasi)'}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-drill-nav" data-dir="-1">‹ Sebelumnya</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rot-drill-nav" data-dir="1">Berikutnya ›</button>
        </div>
      </div>` : `<div class="coass-list-item">Semua kartu pada filter ini sudah tuntas! <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rot-drill-filter" data-filter="all">Tampilkan Semua Kartu</button></div>`}
    </div>`;
  }

  function handleAction(act, btn, rerender) {
    if (act === 'rot-aplus-tab') { ui.aplusTab = btn.dataset.tab || 'dpjp'; rerender(); return true; }
    if (act === 'rot-guide-toggle') { ui.showGuideForm = !ui.showGuideForm; rerender(); return true; }
    if (act === 'rot-dpjp-toggle') { ui.showDpjpForm = !ui.showDpjpForm; ui.editDpjpId = null; rerender(); return true; }
    if (act === 'rot-dpjp-edit') { ui.editDpjpId = btn.dataset.id || null; ui.showDpjpForm = true; rerender(); return true; }
    if (act === 'rot-arsip-mode') { ui.arsipAddMode = btn.dataset.mode === 'link' ? 'link' : 'pdf'; rerender(); return true; }
    if (act === 'rot-arsip-cat') { ui.arsipCat = btn.dataset.cat || 'ALL'; rerender(); return true; }
    if (act === 'rot-lapjag-sub') { ui.lapjagSubTab = btn.dataset.tab === 'operan' ? 'operan' : 'lapjag'; rerender(); return true; }
    if (act === 'rot-lapjag-toggle') { ui.showLapjagForm = !ui.showLapjagForm; rerender(); return true; }
    if (act === 'rot-task-toggle') { ui.showTaskForm = !ui.showTaskForm; rerender(); return true; }
    if (act === 'rot-task-week') { ui.taskFilterWeek = btn.dataset.week || 'ALL'; rerender(); return true; }
    if (act === 'rot-jaga-sub') { ui.jagaSubTab = btn.dataset.tab === 'poli' ? 'poli' : 'malam'; rerender(); return true; }
    if (act === 'rot-poli-week') { ui.poliWeek = Number(btn.dataset.week || 0); rerender(); return true; }
    if (act === 'rot-poli-toggle') { ui.showPoliForm = !ui.showPoliForm; rerender(); return true; }
    if (act === 'rot-quicklog-toggle') { ui.showQuickLog = !ui.showQuickLog; rerender(); return true; }
    if (act === 'rot-ttd-toggle') { ui.showTtdRecap = !ui.showTtdRecap; rerender(); return true; }
    if (act === 'rot-osce-sub') { ui.osceSubTab = btn.dataset.tab === 'interview15' ? 'interview15' : 'osce'; rerender(); return true; }
    if (act === 'rot-int-toggle') {
      if (ui.intTimerId) { clearInterval(ui.intTimerId); ui.intTimerId = null; }
      else {
        ui.intTimerId = setInterval(() => {
          ui.intSec = Math.max(0, ui.intSec - 1);
          const el = document.getElementById('coassIntTimer');
          if (el) el.textContent = fmtMMSS(ui.intSec);
          if (ui.intSec === 300 && !ui.intWarned10) {
            ui.intWarned10 = true;
            playAlertTone(880);
            window.showToast?.('Menit ke-10: 5 menit terakhir — mulai Resume & Terminasi!');
            rerender();
          }
          if (ui.intSec <= 0) {
            clearInterval(ui.intTimerId);
            ui.intTimerId = null;
            playAlertTone(520);
            rerender();
          }
        }, 1000);
      }
      rerender();
      return true;
    }
    if (act === 'rot-int-reset') {
      if (ui.intTimerId) clearInterval(ui.intTimerId);
      ui.intTimerId = null;
      ui.intSec = 900;
      ui.intWarned10 = false;
      ui.intChecks = {};
      ui.intHierChecks = {};
      rerender();
      return true;
    }
    if (act === 'rot-drill-dept') { ui.drillDept = btn.dataset.dept || 'ALL'; ui.drillIdx = 0; ui.drillFlipped = false; rerender(); return true; }
    if (act === 'rot-drill-filter') { ui.drillFilter = btn.dataset.filter || 'all'; ui.drillIdx = 0; ui.drillFlipped = false; rerender(); return true; }
    if (act === 'rot-drill-shuffle') {
      ui.drillShuffled = !ui.drillShuffled;
      if (ui.drillShuffled) shuffleDrillOrder();
      ui.drillIdx = 0;
      ui.drillFlipped = false;
      rerender();
      return true;
    }
    if (act === 'rot-drill-flip') { ui.drillFlipped = !ui.drillFlipped; rerender(); return true; }
    if (act === 'rot-drill-rate' || act === 'rot-drill-master') {
      const id = btn.dataset.id;
      const lvl = btn.dataset.level || 'hafal';
      if (id) {
        rateDrillCard(id, lvl);
        const list = getFilteredDrills();
        if (list.length > 1) {
          ui.drillIdx = (ui.drillIdx + 1) % list.length;
        } else {
          ui.drillIdx = 0;
        }
        ui.drillFlipped = false;
      }
      rerender();
      return true;
    }
    if (act === 'rot-drill-nav') {
      const list = getFilteredDrills();
      const dir = Number(btn.dataset.dir || 1);
      ui.drillIdx = (ui.drillIdx + dir + Math.max(1, list.length)) % Math.max(1, list.length);
      ui.drillFlipped = false;
      rerender();
      return true;
    }
    return false;
  }

  let drillSearchTimer = 0;
  function handleInput(el, rerender) {
    if (el.dataset.coassChange === 'rot-arsip-dpjp') { ui.arsipDpjp = el.value || ''; rerender(); return true; }
    if (el.dataset.coassChange === 'rot-lapjag-tpl') { ui.lapjagTpl = el.value || 'umum'; rerender(); return true; }
    if (el.dataset.coassRotMs) { ui.intChecks[el.dataset.coassRotMs] = el.checked; rerender(); return true; }
    if (el.dataset.coassRotHier) { ui.intHierChecks[el.dataset.coassRotHier] = el.checked; rerender(); return true; }
    if (el.dataset.coassInput === 'rot-drill-search') {
      ui.drillQuery = el.value || '';
      ui.drillIdx = 0;
      ui.drillFlipped = false;
      clearTimeout(drillSearchTimer);
      drillSearchTimer = setTimeout(() => {
        const pos = el.selectionStart;
        rerender();
        const nextEl = document.querySelector('[data-coass-input="rot-drill-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
      }, 140);
      return true;
    }
    return false;
  }

  function handleKeydown(e, rerender) {
    if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;
    const list = getFilteredDrills();
    if (!list.length) return false;
    const idx = Math.max(0, Math.min(ui.drillIdx, list.length - 1));
    const cur = list[idx];
    if (!cur) return false;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      ui.drillFlipped = !ui.drillFlipped;
      rerender();
      return true;
    }
    if (ui.drillFlipped && (e.key === '1' || e.key === '2' || e.key === '3')) {
      e.preventDefault();
      const lvl = e.key === '1' ? 'lupa' : (e.key === '2' ? 'ragu' : 'hafal');
      rateDrillCard(cur.id, lvl);
      const nextList = getFilteredDrills();
      ui.drillIdx = nextList.length > 1 ? (idx + 1) % nextList.length : 0;
      ui.drillFlipped = false;
      rerender();
      return true;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      ui.drillIdx = (idx + 1) % list.length;
      ui.drillFlipped = false;
      rerender();
      return true;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      ui.drillIdx = (idx - 1 + list.length) % list.length;
      ui.drillFlipped = false;
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_ROTATION = {
    DOC_CATEGORIES,
    WARNING_TAGS,
    TASK_TYPES,
    TASK_STATUSES,
    MENTAL_STATUS_12,
    HIERARCHY_F0_F5,
    FLASH_DRILLS,
    getUiState: () => ui,
    getDrillSummary,
    setDrillDept(dept) {
      ui.drillDept = dept || 'ALL';
      ui.drillFilter = 'all';
      ui.drillIdx = 0;
      ui.drillFlipped = false;
    },
    closeForm(which) {
      if (which === 'guide') ui.showGuideForm = false;
      if (which === 'dpjp') { ui.showDpjpForm = false; ui.editDpjpId = null; }
      if (which === 'lapjag') ui.showLapjagForm = false;
      if (which === 'task') ui.showTaskForm = false;
      if (which === 'poli') ui.showPoliForm = false;
      if (which === 'quicklog') ui.showQuickLog = false;
    },
    renderAplusanView,
    renderArsipStasePanel,
    renderLapjagPanel,
    renderTasksView,
    renderPoliBangsalPanel,
    renderQuickLogAndTtd,
    renderInterview15Panel,
    renderFlashDrillView,
    handleAction,
    handleInput,
    handleKeydown
  };
})();
