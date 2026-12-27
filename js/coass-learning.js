/* CLINED Goes to Co-Ass · Clinical Learning, UKMPPD Bridge, Export .doc & 13-Stase Roadmap
   Features:
   4. Export Status Ujian / Laporan Kasus Siap Print (.doc Word + Print PDF) dari LAPJAG
   5. Jurnal Clinical Pearls ("1 Kasus 1 Hari") + Spaced Recall (H+3 / H+7 / H+21)
   7. Bridge "UKMPPD Harian per Stase" (Vignette Harian 10 Soal + Link CBT & Flash-Drill)
   8. Peta Rotasi 13 Stase (2-Year Co-Ass Roadmap + Mode Persiapan H-7 Stase Berikutnya)
   Strict CSP: ZERO inline event handlers. 100% Duolingo 2D SVG icons. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const STASE_13 = [
    { dept: 'IPD', type: 'Major', weeks: 10, topDrugs: ['Metformin / Insulin', 'Amlodipin / ACEi', 'Furosemid', 'Ceftriaxone', 'Omeprazol'] },
    { dept: 'Bedah', type: 'Major', weeks: 10, topDrugs: ['RL / NaCl 0.9%', 'Ceftriaxone + Metronidazol', 'Ketorolac / Parasetamol IV', 'TT / TIG', 'Asam Traneksamat'] },
    { dept: 'Anak', type: 'Major', weeks: 10, topDrugs: ['Oralit + Zinc', 'Parasetamol 10-15 mg/kg', 'Amoksisilin 40-50 mg/kg', 'Diazepam Rektal/IV', 'Fenitoin 20 mg/kg'] },
    { dept: 'Obgyn', type: 'Major', weeks: 10, topDrugs: ['MgSO4 40%', 'Oksitosin', 'Nifedipin / Metildopa', 'Asam Traneksamat', 'Tablet Tambah Darah'] },
    { dept: 'Neurologi', type: 'Minor', weeks: 4, topDrugs: ['Alteplase / Tenecteplase', 'Aspirin / Atorvastatin', 'Nikardipin IV', 'Diazepam / Fenitoin / Levetirasetam', 'Manitol 20% / NaCl 3%'] },
    { dept: 'Psikiatri', type: 'Minor', weeks: 4, topDrugs: ['Haloperidol + THP', 'Risperidone', 'Clozapine', 'Sertraline / Fluoxetine', 'Asam Valproat / Lorazepam'] },
    { dept: 'Mata', type: 'Minor', weeks: 4, topDrugs: ['Timolol / Asetazolamid', 'Kloramfenikol / Levofloksasin ED', 'Air Mata Buatan', 'Atropin / Tropikamid', 'Asiklovir Salep Mata'] },
    { dept: 'THT-KL', type: 'Minor', weeks: 4, topDrugs: ['Amoksisilin-Klavulanat', 'Oksimetazolin / Nasonex', 'H2O2 3% / Karbogliserin', 'Betahistin', 'Cetirizin'] },
    { dept: 'Kulit & Kelamin', type: 'Minor', weeks: 4, topDrugs: ['Permetrin 5%', 'Ketokonazol / Terbinafin', 'Asiklovir 5x800 mg', 'Hidrokortison / Mometason', 'Benzatin Penisilin / Doksisiklin'] },
    { dept: 'IGD & Anestesi', type: 'Minor', weeks: 4, topDrugs: ['Epinefrin 1:1000', 'Norepinefrin', 'Sulfas Atropin', 'Amiodaron', 'Propofol / Rokuronium'] },
    { dept: 'Forensik', type: 'Minor', weeks: 4, topDrugs: ['Visum et Repertum (VeR)', 'Klasifikasi Luka KUHP', 'Tanatologi & Algor/Rigor/Livor', 'Toksikologi Forensik', 'Identifikasi DVI'] },
    { dept: 'IKM', type: 'Minor', weeks: 4, topDrugs: ['Program KIA & Imunisasi', 'Surveilans KLB', 'Five-Star Doctor & Promkes', 'BPJS / Kapitasi FKTP', 'Biostatistik & Epidemiologi'] },
    { dept: 'Radiologi', type: 'Minor', weeks: 4, topDrugs: ['Foto Toraks ABCDE', 'BNO 3 Posisi (Ileus/Pneumoperitoneum)', 'CT Kepala (EDH vs SDH vs ICH)', 'USG FAST Trauma', 'Prinsip Proteksi Radiasi ALARA'] }
  ];

  /* ── FEATURE 7 DATA: CURATED 2024–2026 UKMPPD VIGNETTES (26 SOAL · 13 STASE) ── */
  const UKMPPD_VIGNETTES = [
    { id: 'uk01', dept: 'Psikiatri', ref: 'PNPK Skizofrenia 2025 / PPDGJ-III', q: 'Laki-laki 26 th dibawa keluarga karena berbicara sendiri, merasa pikirannya disiarkan lewat TV (thought broadcasting), dan mendengar suara berkomentar sejak 2 bulan terakhir. Tidak ada demam/riwayat zat. Diagnosis & terapi lini-1?', opts: ['Gangguan Psikotik Akut · Lorazepam saja', 'Skizofrenia Paranoid · Risperidone 2x2 mg PO', 'Gangguan Bipolar Episode Manik · Lithium', 'Delirium · Haloperidol IV'], ans: 1, exp: 'Gejala Schneider first-rank (thought broadcasting + halusinasi berkomentar) berlangsung ≥1 bulan tanpa organik/zat → Skizofrenia (F20.0). Antipsikotik atipikal (Risperidone) lini pertama sesuai PNPK 2025.' },
    { id: 'uk02', dept: 'Psikiatri', ref: 'PDSKJI 2024', q: 'Pasien 30 th datang ke IGD dengan leher menengok kaku ke kanan dan mata melirik ke atas (krisis okulogirik) 6 jam setelah mendapat injeksi Haloperidol IM. Tatalaksana segera?', opts: ['Naikkan dosis Haloperidol', 'Nalokson 0.4 mg IV', 'Difenhidramin 25–50 mg IM/IV atau Triheksifenidil', 'Propranolol 10 mg PO'], ans: 2, exp: 'Gambaran Distonia Akut (EPS dini akibat blokade D2 nigrostriatal). Terapi cepat: antikolinergik/antihistamin Difenhidramin 25–50 mg IM/IV atau Sulfas Atropin / THP.' },
    { id: 'uk03', dept: 'IPD', ref: 'ADA/EASD 2024 & PERKENI 2024', q: 'Laki-laki 48 th DM tipe 2 datang lemas, napas cepat dalam (Kussmaul). GDS 430 mg/dL, keton urin 3+, pH 7.18, HCO3 11, K+ serum 3.1 mEq/L. Langkah paling tepat SEBELUM memberi insulin IV?', opts: ['Resusitasi NaCl 0.9% + koreksi KCl IV dulu (tunda insulin)', 'Langsung bolus Insulin 0.1 U/kg IV', 'Berikan NaHCO3 100 mEq segera', 'Ganti ke D5% segera'], ans: 0, exp: 'ADA/EASD 2024: Bila K+ <3.5 mEq/L, insulin WAJIB ditunda karena insulin mendorong K+ ke intraseluler → risiko hipokalemia fatal & aritmia! Resusitasi cairan + koreksi KCl dulu.' },
    { id: 'uk04', dept: 'IPD', ref: 'ESC HF / PERKI', q: 'Wanita 56 th sesak memberat saat berbaring, bengkak tungkai, JVP 5+4 cmH2O, ronki basah basal bilateral, TD 150/90 mmHg, SpO2 89%. Tatalaksana awal paling tepat di IGD?', opts: ['Loading RL 1000 mL cepat', 'Beta-bloker IV dosis tinggi', 'Salbutamol nebulisasi saja', 'Posisi duduk + O2 + Furosemid IV + Nitrat (ISDN)'], ans: 3, exp: 'Edema Paru Akut Kardiogenik tipe wet-warm (TD 150/90): duduk tegak, O2/NIV, vasodilator nitrat (turunkan preload/afterload), dan diuretik Furosemid IV.' },
    { id: 'uk05', dept: 'Bedah', ref: 'WSES Jerusalem 2025', q: 'Pria 22 th nyeri awalnya di ulu hati 12 jam lalu kini berpindah ke perut kanan bawah, mual, suhu 37.9°C, nyeri tekan & lepas McBurney (+), leukosit 14.200/µL. Berapa Skor Alvarado & langkahnya?', opts: ['Skor 3 → Pulangkan dengan antasida', 'Skor ≥7 (Apendisitis Akut) → Puasa, IV RL, konsul Bedah', 'Skor 4 → Endoskopi cito', 'Skor 10 → Kolonoskopi elektif'], ans: 1, exp: 'Migrasi (1) + Mual (1) + NT RLQ (2) + Rebound (1) + Demam (1) + Leukositosis (2) = 8/10 → sangat sugestif Apendisitis Akut, puasakan, cairan IV, antibiotik & konsul Bedah.' },
    { id: 'uk06', dept: 'Bedah', ref: 'PNPK Luka Bakar / ABA & ATLS 11th', q: 'Pria 35 th BB 60 kg terkena luka bakar api 30% TBSA derajat II–III pukul 08.00, tiba di IGD pukul 10.00. Dengan rumus Parkland (4 mL/kg/%), berapa volume RL 8 jam pertama & batas waktunya?', opts: ['3.600 mL diberikan dalam 8 jam sejak tiba (s.d. pukul 18.00)', '7.200 mL dalam 4 jam pertama', '3.600 mL diberikan dalam 6 jam tersisa (s.d. pukul 16.00)', '1.800 mL dalam 24 jam'], ans: 2, exp: 'Total 24 jam (Parkland 4 mL; ABA 2–4 mL/kg/%) = 4 × 60 × 30 = 7.200 mL. Separuhnya (3.600 mL) wajib selesai dalam 8 jam SEJAK KEJADIAN (08.00 → 16.00), sehingga tersisa 6 jam (600 mL/jam), titrasi sesuai urin 0.5 mL/kg/jam.' },
    { id: 'uk07', dept: 'Anak', ref: 'IDAI Neurologi', q: 'Balita 2 th BB 11 kg kejang kelojotan seluruh tubuh 8 menit di IGD disertai demam 39.4°C. Belum terpasang akses IV. Obat & dosis lini pertama sesuai IDAI?', opts: ['Diazepam rektal 5 mg', 'Diazepam rektal 10 mg', 'Fenitoin oral 100 mg', 'Parasetamol suppositoria saja'], ans: 0, exp: 'IDAI: Batas berat badan Diazepam rektal adalah 12 kg (<12 kg → 5 mg; ≥12 kg → 10 mg). Setelah kejang berhenti, pasang akses IV & evaluasi sumber demam.' },
    { id: 'uk08', dept: 'Anak', ref: 'WHO / IDAI Diare', q: 'Bayi 10 bulan diare cair 10x/hari sejak 2 hari, tampak letargis, mata sangat cekung, malas minum, cubitan kulit perut kembali sangat lambat (>2 dtk). Rencana Terapi WHO?', opts: ['Rencana Terapi A: Oralit di rumah', 'Rencana Terapi B: Oralit 75 mL/kg dlm 3 jam', 'Loperamid oral 2 mg', 'Rencana Terapi C: RL 30 mL/kg dlm 1 jam → 70 mL/kg dlm 5 jam'], ans: 3, exp: 'Dehidrasi Berat pada bayi <12 bulan: Rencana Terapi C = 100 mL/kg RL/NaCl 0.9% (30 mL/kg dalam 1 jam pertama, lanjut 70 mL/kg dalam 5 jam berikutnya) + Zinc 10–20 mg 10 hari.' },
    { id: 'uk09', dept: 'Obgyn', ref: 'PNPK Preeklamsia / POGI', q: 'Ibu G1P0A0 hamil 36 minggu datang kejang tonik-klonik 1x, TD 170/110 mmHg, proteinuria +3. Obat lini pertama untuk mencegah kejang berulang & syarat pemberiannya?', opts: ['Diazepam IV rutin sebagai lini pertama', 'MgSO4 40% loading 4 g IV pelan · syarat RR ≥16, patella (+), urin ≥30 mL/jam', 'Captopril 25 mg SL segera', 'Fenitoin IV loading'], ans: 1, exp: 'PNPK POGI: MgSO4 adalah drug of choice Eklampsia/PEB (loading 4 g IV pelan 15–20 mnt, maintenance 1 g/jam, sedia antidotum Ca Glukonas 10%). Captopril KONTRAINDIKASI pada kehamilan!' },
    { id: 'uk10', dept: 'Obgyn', ref: 'WHO PPH E-MOTIVE 2023–2025', q: 'Ibu pasca melahirkan 30 menit lalu mengalami perdarahan aktif >700 mL, uterus teraba lembek di atas pusat, plasenta sudah lahir lengkap. Tindakan segera?', opts: ['Observasi 2 jam dulu', 'Kuretase tajam langsung', 'Masase fundus uteri + Oksitosin IV/IM + Asam Traneksamat 1 g IV (E-MOTIVE)', 'Berikan Nifedipin 10 mg'], ans: 2, exp: 'Atonia uteri (Tone = 70% penyebab HPP): paket serentak E-MOTIVE WHO — masase uterus, Oksitosin, Asam Traneksamat 1 g IV (<3 jam), resusitasi 2 jalur IV, & pemeriksaan jalan lahir.' },
    { id: 'uk11', dept: 'Neurologi', ref: 'AHA/ASA Stroke 2026 / PNPK Stroke 2026', q: 'Pria 62 th mendadak pelo & lemah sisi kanan 2 jam lalu. TD 175/100, GDS 118, CT-scan kepala non-kontras tidak tampak perdarahan. Tatalaksana reperfusi yang memenuhi syarat?', opts: ['Trombolisis IV Alteplase 0.9 mg/kg atau Tenecteplase 0.25 mg/kg', 'Turunkan TD segera ke 120/80 dengan Nikardipin', 'Berikan Manitol 20% rutin', 'Tunggu 24 jam baru CT ulang'], ans: 0, exp: 'AHA/ASA 2026: Stroke Iskemik Akut dalam window ≤4.5 jam, CT bebas perdarahan, GDS normal, & TD <185/110 mmHg → kandidat kuat trombolisis IV (Alteplase 0.9 mg/kg atau Tenecteplase 0.25 mg/kg bolus tunggal)!' },
    { id: 'uk12', dept: 'Neurologi', ref: 'AAN / PERDOSNI', q: 'Wanita 34 th bangun tidur dengan mulut mencong ke kiri, kelopak mata kanan tidak bisa menutup rapat, dan DAHI KANAN licin tidak bisa dikerutkan sejak 18 jam lalu. Telinga & ekstremitas normal. Terapi lini-1?', opts: ['Aspirin 320 mg + rujuk stroke unit', 'Fisioterapi saja tanpa obat', 'Karbamazepin 2x200 mg tunggal', 'Prednison 60 mg/hr (tapering 10 hr) + air mata buatan & proteksi mata'], ans: 3, exp: 'Kelumpuhan N. VII perifer (dahi ikut lumpuh + lagoftalmos) akut <72 jam tanpa lesi telinga/SSP = Bell\'s Palsy. Kortikosteroid oral dini (<72 jam) + lubrikan mata adalah terapi lini pertama yang terbukti memperbaiki pemulihan.' },
    { id: 'uk13', dept: 'Mata', ref: 'PNPK Glaukoma Kemenkes', q: 'Wanita 58 th nyeri mata kanan hebat mendadak, mual muntah, pandangan buram melihat halo, injeksi siliar, kornea edema, bilik mata depan dangkal, pupil mid-dilatasi non-reaktif, TIO palpasi keras. Terapi awal?', opts: ['Salep kortikosteroid potensi tinggi saja', 'Asetazolamid 500 mg PO/IV + Timolol 0.5% ED + Pilokarpin + rujuk Sp.M', 'Atropin tetes mata untuk dilatasi pupil', 'Kompres hangat & observasi'], ans: 1, exp: 'Glaukoma Akut Sudut Tertutup (kegawatan mata): turunkan TIO segera dengan Asetazolamid + Timolol + miotik (Pilokarpin); KONTRAINDIKASI midriatik (Atropin)!' },
    { id: 'uk14', dept: 'Mata', ref: 'AAO PPP Ocular Trauma', q: 'Pekerja bangunan terciprat adukan semen kapur (basa kuat) ke mata kanan 15 menit lalu. Mata merah hebat dan sangat nyeri. Tindakan PERTAMA paling krusial di IGD?', opts: ['Periksa visus Snellen & funduskopi lengkap dulu', 'Berikan salep kortikosteroid dan tutup mata rapat', 'Irigasi melimpah NaCl 0.9%/RL >=2 L selama >=30 menit sambil eversi kelopak hingga pH netral', 'Beri tetes asam lemah untuk menetralkan basa'], ans: 2, exp: 'Trauma kimia basa menyebabkan nekrosis likuefaksi progresif! Irigasi segera melimpah (≥2 L, ≥30 mnt) JANGAN ditunda untuk visus; JANGAN pernah menetralkan basa dengan zat asam (reaksi eksotermik!).' },
    { id: 'uk15', dept: 'THT-KL', ref: 'PPK PERHATI-KL 2024', q: 'Pria 40 th telinga kanan terasa penuh & pendengaran menurun 3 hari pasca berenang. Rinne telinga kanan negatif, kiri positif, Weber lateralisasi ke kanan. Jenis ketulian?', opts: ['Tuli Konduktif telinga kanan', 'Tuli Sensorineural telinga kanan', 'Tuli Sensorineural telinga kiri', 'Pendengaran normal'], ans: 0, exp: 'Rinne negatif (BC > AC) di kanan + Weber lateralisasi ke telinga sakit (kanan) = Tuli Konduktif telinga kanan (mis. serumen prop / OMA).' },
    { id: 'uk16', dept: 'THT-KL', ref: 'AAO-HNS Epistaxis', q: 'Pria 54 th dengan riwayat hipertensi datang ke IGD dengan mimisan aktif dari hidung kiri sejak 20 menit. Hemodinamik stabil, tampak perdarahan anterior dari septum nasi. Posisi & langkah awal paling tepat?', opts: ['Baringkan terlentang dengan kepala mendongak ke belakang', 'Langsung pasang tampon posterior Belloq', 'Biarkan darah keluar sampai berhenti sendiri tanpa penekanan', 'Duduk condong ke depan + tekan cuping hidung 10–15 menit + kapas vasokonstriktor'], ans: 3, exp: 'Posisi wajib epistaksis: duduk condong KE DEPAN (cegah aspirasi/tertelan darah) + kompresi cuping hidung (Trotter) 10–15 menit + dekongestan topikal (oksimetazolin/adrenalin).' },
    { id: 'uk17', dept: 'Kulit & Kelamin', ref: 'PPK PERDOSKI 2024', q: 'Anak 8 th gatal hebat malam hari di sela jari tangan, pergelangan, dan lipat bokong; adik & ibu ikut gatal. Tampak papul & kanalikuli. Terapi lini pertama SKDI 4A?', opts: ['Ketokonazol krim 2%', 'Krim Permetrin 5% oles seluruh tubuh 8–12 jam + obati seluruh anggota serumah', 'Hidrokortison 1% saja', 'Asiklovir oral'], ans: 1, exp: 'Skabies (Sarcoptes scabiei): Permetrin 5% krim lini-1 (aman usia ≥2 bulan & hamil), bilas setelah 8–12 jam, ulang hari ke-7 bila perlu, dan obati semua kontak serumah + cuci sprei air panas.' },
    { id: 'uk18', dept: 'Kulit & Kelamin', ref: 'CDC STI 2024 / PERDOSKI 2024', q: 'Pria 28 th mengeluh kencing nanah kental 4 hari setelah hubungan seksual berisiko. Gram duh uretra menunjukkan diplokokus Gram negatif intraseluler. Regimen oral lini-1 untuk GO + koinfeksi Klamidia?', opts: ['Amoksisilin 3x500 mg 5 hari tunggal', 'Benzatin Penisilin G 2.4 juta IU IM', 'Sefiksim 400 mg PO tunggal (atau Ceftriaxone 500 mg IM) + Doksisiklin 2x100 mg PO 7 hari', 'Metronidazol 2 g dosis tunggal'], ans: 2, exp: 'CDC STI 2024 & PERDOSKI 2024: Terapi GO (Sefiksim 400 mg PO / Ceftriaxone 500 mg IM) wajib dikombinasi terapi Klamidia lini-1 (Doksisiklin 2x100 mg PO 7 hari) + obati pasangan.' },
    { id: 'uk19', dept: 'IGD & Anestesi', ref: 'WAO / AHA Anaphylaxis', q: 'Pasien pasca disengat lebah tiba-tiba bentol seluruh tubuh, sesak mengi, suara serak, TD 75/45 mmHg, HR 132x/mnt. Obat & rute paling krusial pertama kali?', opts: ['Epinefrin 1:1000 0.3–0.5 mg IM di paha anterolateral', 'Deksametason 5 mg IV dulu', 'Difenhidramin 25 mg PO', 'Nebulisasi Salbutamol saja'], ans: 0, exp: 'Syok Anafilaksis: Epinefrin 1:1000 IM di m. vastus lateralis adalah satu-satunya obat penyelamat nyawa lini-1; antihistamin & steroid hanyalah adjuvan.' },
    { id: 'uk20', dept: 'IGD & Anestesi', ref: 'AHA CPR/ECC 2025', q: 'Pasien henti jantung berhasil ROSC setelah 2 kali defibrilasi. Saat ini terintubasi, TD 108/70, SpO2 100% dengan FiO2 100%, suhu 37.8°C. Target oksigenasi & suhu Post-ROSC sesuai AHA 2025?', opts: ['Pertahankan FiO2 100% terus agar SpO2 selalu 100%', 'Biarkan demam ringan karena normal pasca RJP', 'Berikan bolus Epinefrin rutin walau TD normal', 'Titrasi O2 target SpO2 90–98% + cegah demam aktif (32–37.5°C minimal 36 jam)'], ans: 3, exp: 'AHA 2025 Post-ROSC: Hindari hiperoksia (titrasi SpO2 90–98%) & lakukan pengendalian suhu ketat mencegah demam (32–37.5°C selama ≥36 jam) + EKG 12-lead segera.' },
    { id: 'uk21', dept: 'Forensik', ref: 'KUHAP Ps. 133 / UU No. 1/2023', q: 'Korban perkelahian datang membawa Surat Permintaan Visum (SPV) dengan luka terbuka di lengan sepanjang 6 cm, tepi rata, sudut lancip, dasar otot, tanpa jembatan jaringan. Bagaimana penulisan yang benar pada bagian PEMBERITAAN VeR?', opts: ['"Ditemukan luka bacok parang sepanjang 6 cm akibat tindak penganiayaan"', '"Ditemukan luka terbuka 6 cm, tepi rata, sudut lancip, tanpa jembatan jaringan"', '"Korban mengalami luka berat Pasal 90 KUHP karena ditusuk pelaku"', 'Tidak perlu menulis ukuran luka cukup tulis luka tajam'], ans: 1, exp: 'Bagian Pemberitaan VeR HANYA memuat fakta medis objektif (ukuran, tepi, sudut, jembatan jaringan) tanpa menyimpulkan senjata/motif; kesimpulan kekerasan tajam & derajat luka diletakkan di bagian Kesimpulan.' },
    { id: 'uk22', dept: 'Forensik', ref: 'Tanatologi Forensik', q: 'Jenazah ditemukan terlentang di kamar tertutup dengan pemanas gas menyala. Pemeriksaan luar menunjukkan lebam mayat (livor mortis) berwarna merah terang (cherry-red) di punggung yang hilang saat ditekan, dan kaku mayat belum terbentuk. Dugaan mekanisme & perkiraan waktu kematian?', opts: ['Tenggelam · kematian >24 jam', 'Keracunan sianida/CO · kematian sudah >18 jam', 'Keracunan Karbon Monoksida (CO) · perkiraan kematian <2–4 jam', 'Kematian wajar infark miokard · kematian 12 jam'], ans: 2, exp: 'Lebam cherry-red khas karboksihemoglobin (keracunan CO). Lebam masih hilang ditekan (<8–12 jam) dan rigor mortis belum muncul (<2–4 jam) menandakan kematian masih sangat dini (<2–4 jam).' },
    { id: 'uk23', dept: 'IKM', ref: 'Biostatistik & EBM', q: 'Sebuah studi meneliti hubungan merokok dengan kanker paru dengan mengambil 100 pasien kanker paru dan 100 kontrol sehat, lalu menelusuri riwayat merokok mereka ke belakang. Ukuran asosiasi yang paling tepat digunakan adalah?', opts: ['Odds Ratio (OR)', 'Relative Risk (RR)', 'Incidence Rate Ratio (IRR)', 'Number Needed to Treat (NNT)'], ans: 0, exp: 'Desain kasus-kontrol (Case-Control) berangkat dari status penyakit (outcome) lalu menelusuri paparan ke belakang → tidak bisa menghitung insidens/RR langsung; ukuran asosiasi yang tepat adalah Odds Ratio (OR).' },
    { id: 'uk24', dept: 'IKM', ref: 'SKDR & Permenkes KLB', q: 'Di wilayah kerja Puskesmas ditemukan 1 kasus suspek Difteri pada anak sekolah yang sebelumnya nol kasus dalam 2 tahun terakhir. Status kejadian & batas waktu pelaporan W1 ke Dinkes?', opts: ['Bukan KLB karena baru 1 kasus · lapor akhir bulan', 'Observasi 1 minggu dulu sampai ada ≥5 kasus', 'Tunggu hasil kultur 14 hari sebelum isolasi', 'Memenuhi kriteria KLB · WAJIB lapor cepat W1 dalam <24 jam + PE & ORI'], ans: 3, exp: 'Sesuai Permenkes & Pedoman SKDR: 1 kasus penyakit tertentu yang sangat potensial wabah (Difteri, Polio, Rabies, Avian Flu) langsung ditetapkan sebagai KLB dan wajib dilaporkan <24 jam (W1) disertai penanggulangan segera.' },
    { id: 'uk25', dept: 'Radiologi', ref: 'ACR / NICE NG232 Head Trauma', q: 'Pria 29 th korban KLL sempat sadar 30 menit lalu mendadak koma (lucid interval). CT kepala non-kontras menunjukkan lesi hiperdens berbentuk bikonveks (lentiform) di temporal kanan yang TIDAK melewati sutura. Diagnosis & pembuluh darah yang pecah?', opts: ['Subdural Hematoma (SDH) · Bridging veins', 'Epidural Hematoma (EDH) · Arteri Meningea Media', 'Subarachnoid Hemorrhage (SAH) · Aneurisma Berry', 'Intracerebral Hemorrhage (ICH) · A. Lentikulostriata'], ans: 1, exp: 'Lucid interval + lesi hiperdens bikonveks/lentiform yang dibatasi garis sutura = Epidural Hematoma (EDH), paling sering akibat ruptur Arteri Meningea Media.' },
    { id: 'uk26', dept: 'Radiologi', ref: 'ACR Abdomen 2026', q: 'Pria 52 th riwayat konsumsi jamu pegal linu kronis datang dengan nyeri perut mendadak hebat, perut papan (defans muskular difus), takikardia. Pasien tidak mampu berdiri tegak. Proyeksi foto abdomen terbaik untuk mendeteksi udara bebas (pneumoperitoneum)?', opts: ['Foto BNO Supine saja', 'Foto Pelvis AP', 'Foto Abdomen Left Lateral Decubitus (LLD) — udara bebas tampak di atas hepar', 'Foto BNO dengan kontras Barium oral'], ans: 2, exp: 'Bila pasien tidak kuat berdiri (Foto Thorax/BNO erect), proyeksi Left Lateral Decubitus (LLD) memposisikan sisi kanan di atas sehingga udara bebas terkumpul jelas di antara dinding lateral abdomen dan hepar! (Barium KONTRAINDIKASI pada curiga perforasi!).' }
  ];

  const DAILY_KEY = 'clined_coass_ukmppd_daily_v1';
  function readDailyStats() {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}');
      if (raw.date === today) return raw;
    } catch {}
    return { date: today, doneIds: [], correctIds: [] };
  }
  function saveDailyStats(st) {
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(st)); } catch {}
  }

  const ui = {
    pearlTab: 'due',       // 'due' | 'all'
    pearlDept: 'ALL',
    showPearlForm: false,
    revealedPearls: {},

    ukDept: 'ALL',
    ukIdx: 0,
    ukPicked: null,

    editRotDept: null,
    prepH7Dept: null
  };

  /* ── FEATURE 4: EXPORT STATUS UJIAN / LAPORAN KASUS (.DOC & PRINT) ──── */
  function buildStatusDocHtml(entry, ctx = {}) {
    const s = entry.subjective_json || {};
    const o = entry.objective_json || {};
    const a = entry.assessment_json || {};
    const p = entry.planning_json || {};
    const isPsik = entry.template_type === 'psikiatri';
    const hospName = entry.hospital_name || ctx.activeHospital?.name || 'Rumah Sakit Pendidikan';
    const author = ctx.me?.name || entry.author_name || 'Dokter Muda';
    const npm = ctx.me?.npm || '-';
    const dt = String(entry.entry_date || new Date().toISOString().slice(0, 10)).slice(0, 10);

    return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Status Ujian - ${esc(entry.department)} - ${esc(entry.patient_code)}</title>
    <style>
      body{font-family:'Times New Roman',serif;font-size:12pt;line-height:1.45;color:#111;margin:24mm 20mm}
      h1{font-size:14pt;text-align:center;margin:0 0 4px;text-transform:uppercase}
      h2{font-size:12pt;text-align:center;margin:0 0 14px;font-weight:normal}
      h3{font-size:12pt;margin:14px 0 6px;border-bottom:1px solid #222;padding-bottom:2px;text-transform:uppercase}
      table{width:100%;border-collapse:collapse;margin:8px 0}
      td{padding:4px 6px;vertical-align:top;border:1px solid #444}
      .meta td{border:0;padding:2px 6px}
      p{margin:4px 0 8px;white-space:pre-line}
    </style></head><body>
      <h1>STATUS KLINIS / LAPORAN KASUS KEPANITERAAN KLINIK</h1>
      <h2>SMF ${esc(entry.department)} — ${esc(hospName)} (${esc(entry.university_tag || 'YARSI')})</h2>
      <table class="meta">
        <tr><td style="width:180px"><b>Nama Dokter Muda</b></td><td>: ${esc(author)} (NPM: ${esc(npm)})</td></tr>
        <tr><td><b>Tanggal Pemeriksaan</b></td><td>: ${esc(dt)} ${entry.period_label ? `(${esc(entry.period_label)})` : ''}</td></tr>
        <tr><td><b>Identitas Pasien (Anonim)</b></td><td>: ${esc(entry.patient_code)}</td></tr>
      </table>

      <h3>I. ANAMNESIS (SUBJECTIVE)</h3>
      <p><b>Keluhan Utama &amp; Riwayat Penyakit Sekarang (RPS):</b>\n${esc(s.rps || '-')}</p>
      <p><b>Riwayat Penyakit Dahulu / Keluarga / Pengobatan (RPD/RPK):</b>\n${esc(s.rpd || '-')}</p>

      <h3>II. PEMERIKSAAN OBJEKTIF (${isPsik ? 'STATUS MENTAL 12 POIN' : 'STATUS GENERALIS & KHUSUS'})</h3>
      ${isPsik
        ? `<p><b>Status Mental (Poin 1–6 — Penampilan, Psikomotor, Mood/Afek, Pembicaraan, Persepsi, Proses &amp; Isi Pikir):</b>\n${esc(o.ms1 || '-')}</p>
           <p><b>Status Mental (Poin 7–12 — Sensorium/Kognitif, Impuls, Daya Nilai, Tilikan, Taraf Dapat Dipercaya, RTA):</b>\n${esc(o.ms2 || '-')}</p>`
        : `<p>${esc(o.main || '-')}</p>`}

      <h3>III. ${isPsik ? 'DIAGNOSIS MULTIAKSIAL (PPDGJ-III)' : 'DIAGNOSIS KERJA & DIAGNOSIS BANDING'}</h3>
      ${isPsik
        ? `<table>
             <tr><td style="width:160px"><b>Aksis I</b></td><td>${esc(a.aksis1 || '-')}</td></tr>
             <tr><td><b>Aksis II &amp; III</b></td><td>${esc(a.aksis23 || '-')}</td></tr>
             <tr><td><b>Aksis IV &amp; V (GAF)</b></td><td>${esc(a.aksis45 || '-')}</td></tr>
           </table>`
        : `<p>${esc(a.main || '-')}</p>`}

      <h3>IV. PENATALAKSANAAN (PLANNING)</h3>
      <p><b>Farmakologi:</b>\n${esc(p.pharm || '-')}</p>
      <p><b>Non-Farmakologi, Observasi &amp; Edukasi:</b>\n${esc(p.nonpharm || '-')}</p>

      <h3>V. PROGNOSIS</h3>
      <table>
        <tr><td style="width:180px"><b>Quo ad vitam</b></td><td>Dubia ad bonam</td></tr>
        <tr><td><b>Quo ad functionam</b></td><td>Dubia ad bonam</td></tr>
        <tr><td><b>Quo ad sanationam</b></td><td>Dubia</td></tr>
      </table>
    </body></html>`;
  }

  function downloadStatusDoc(entry, ctx) {
    const html = buildStatusDocHtml(entry, ctx);
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeDept = String(entry.department || 'Stase').replace(/[^a-z0-9]+/gi, '_');
    const safeDt = String(entry.entry_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    a.href = url;
    a.download = `Status_Ujian_${safeDept}_${safeDt}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    window.showToast?.('Dokumen Status Ujian (.doc) siap dibuka di Word & dicetak 2 rangkap!');
  }

  /* ── FEATURE 5: JURNAL CLINICAL PEARLS ("1 KASUS 1 HARI" + SPACED RECALL) */
  function renderPearlsView(ctx) {
    const pearls = ctx.clinicalPearls || [];
    const nowMs = Date.now();
    const dueList = pearls.filter(p => Date.parse(p.next_review_at || 0) <= nowMs && Number(p.review_stage || 0) < 4);
    const activeDept = ctx.activeRoom?.department || 'IPD';
    const depts = ['ALL', ...STASE_13.map(s => s.dept)];
    const shown = (ui.pearlTab === 'due' ? dueList : pearls).filter(p => ui.pearlDept === 'ALL' || p.department === ui.pearlDept);
    const stageLabels = ['Baru (H+3)', 'Review 1 (H+7)', 'Review 2 (H+21)', 'Review 3 (H+45)', 'Kuat / Hafal'];

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('lightbulb', 22, 'coass-ico coass-ico-lg')} Jurnal Clinical Pearls (1 Kasus 1 Hari)</h3>
          <small>Catat pelajaran dari pasien/DPJP hari ini → otomatis diingatkan review H+3, H+7, &amp; H+21 sebelum ujian!</small>
        </div>
        <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-pearl-toggle">${ui.showPearlForm ? 'Tutup' : '+ Catat Pearl Hari Ini'}</button>
      </div>

      ${ui.showPearlForm ? `<form class="coass-list-item" data-coass-submit="pearl-add" style="margin-bottom:10px">
        <div class="coass-grid-2">
          <div class="coass-field"><label>Stase</label>
            <select name="department" class="coass-select">
              ${STASE_13.map(s => `<option value="${esc(s.dept)}" ${s.dept === activeDept ? 'selected' : ''}>${esc(s.dept)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>DPJP / Sumber (opsional)</label><input name="dpjpName" class="coass-input" placeholder="dr. Nama DPJP / Visite Bangsal"></div>
        </div>
        <div class="coass-field"><label>Topik Kasus / Pertanyaan</label><input name="caseTopic" class="coass-input" required placeholder="Contoh: Bedakan RPS vs RPD pada Skizofrenia / Tatalaksana Distonia Akut"></div>
        <div class="coass-field"><label>Poin Kunci (Clinical Pearl — otomatis sensor identitas pasien)</label><textarea name="pearlText" class="coass-textarea" rows="3" required placeholder="Tulis 1–3 kalimat penting yang disampaikan DPJP atau kamu pelajari dari pasien hari ini..."></textarea></div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">${duo('save-disk', 14, 'coass-ico coass-ico-sm')} Simpan &amp; Jadwalkan H+3</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-pearl-toggle">Batal</button>
        </div>
      </form>` : ''}

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.pearlTab === 'due' ? 'active' : ''}" data-coass-act="lrn-pearl-tab" data-tab="due">Jatuh Tempo Review (${dueList.length})</button>
        <button type="button" class="coass-seg-btn ${ui.pearlTab === 'all' ? 'active' : ''}" data-coass-act="lrn-pearl-tab" data-tab="all">Semua Pearls (${pearls.length})</button>
      </div>

      <div class="coass-subnav" style="margin-bottom:10px">
        ${depts.map(d => `<button type="button" class="coass-pill-btn ${ui.pearlDept === d ? 'active' : ''}" data-coass-act="lrn-pearl-dept" data-dept="${esc(d)}">${d === 'ALL' ? 'Semua Stase' : esc(d)}</button>`).join('')}
      </div>

      ${shown.map(p => {
        const isDue = Date.parse(p.next_review_at || 0) <= nowMs;
        const stLbl = stageLabels[Math.min(4, Number(p.review_stage || 0))];
        const revealed = ui.pearlTab === 'all' || Boolean(ui.revealedPearls[p.id]);
        return `<div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:4px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
              <span class="coass-badge coass-badge-blue">${esc(p.department)}</span>
              <span class="coass-badge ${isDue ? 'coass-badge-amber' : 'coass-badge-green'}">${esc(stLbl)}</span>
              <b>${esc(p.case_topic)}</b>
            </div>
            <small>${p.dpjp_name ? esc(p.dpjp_name) + ' · ' : ''}Review: ${esc(String(p.next_review_at || '').slice(0, 10))}</small>
          </div>
          ${revealed
            ? `<div style="font-size:13px;line-height:1.5;margin:6px 0">${esc(p.pearl_text)}</div>`
            : `<div style="font-size:12.5px;color:var(--muted);margin:6px 0">Coba ingat dulu poin kunci kasus ini sebelum membuka catatan...</div>`}
          <div class="coass-row-actions">
            ${!revealed ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-pearl-reveal" data-id="${esc(p.id)}">Buka Jawaban</button>` : `
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-pearl-review" data-id="${esc(p.id)}" data-ok="1">Sudah Ingat → Jadwalkan Berikutnya</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-pearl-review" data-id="${esc(p.id)}" data-ok="0">Ulangi Besok</button>`}
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-pearl-del" data-id="${esc(p.id)}">${duo('trash', 14, 'coass-ico coass-ico-sm')}</button>
          </div>
        </div>`;
      }).join('') || `<div class="coass-list-item">${ui.pearlTab === 'due' ? 'Semua Clinical Pearls sudah direview! Klik <b>+ Catat Pearl Hari Ini</b> setelah poli/visite.' : 'Belum ada catatan Clinical Pearls. Mulai kebiasaan 1 Kasus 1 Hari sekarang!'}</div>`}
    </div>`;
  }

  /* ── FEATURE 7: BRIDGE UKMPPD HARIAN PER STASE ──────────────────────── */
  function renderUkmppdBridgeView(ctx) {
    const activeDept = ctx.activeRoom?.department || 'ALL';
    const curDept = ui.ukDept === 'ALL' ? 'ALL' : ui.ukDept;
    const depts = ['ALL', ...new Set(UKMPPD_VIGNETTES.map(v => v.dept))];
    const list = curDept === 'ALL' ? UKMPPD_VIGNETTES : UKMPPD_VIGNETTES.filter(v => v.dept === curDept);
    const idx = Math.max(0, Math.min(ui.ukIdx, Math.max(0, list.length - 1)));
    const cur = list[idx];
    const daily = readDailyStats();
    const dailyDone = daily.doneIds.length;
    const dailyPct = Math.min(100, Math.round((dailyDone / 10) * 100));

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('medal-badge', 22, 'coass-ico coass-ico-lg')} UKMPPD Harian per Stase</h3>
          <small>Cicil 10 soal vignette UKMPPD setiap hari sesuai stase aktif agar lulus UKMPPD one-shot!</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="lrn-open-cbt">Simulasi CBT Penuh ›</button>
        </div>
      </div>

      <div class="coass-list-item" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800">
          <span>Target Harian UKMPPD (${dailyDone}/10 soal hari ini · Benar: ${daily.correctIds.length})</span>
          <span class="coass-badge ${dailyDone >= 10 ? 'coass-badge-green' : 'coass-badge-amber'}">${dailyDone >= 10 ? 'Target Tercapai ✓' : `Sisa ${Math.max(0, 10 - dailyDone)} soal`}</span>
        </div>
        <div class="coass-prog-track" style="margin-top:6px"><div class="coass-prog-fill" style="width:${dailyPct}%"></div></div>
      </div>

      <div class="coass-subnav" style="margin-bottom:10px">
        ${depts.map(d => `<button type="button" class="coass-pill-btn ${curDept === d ? 'active' : ''}" data-coass-act="lrn-uk-dept" data-dept="${esc(d)}">${d === 'ALL' ? `Semua Stase (${UKMPPD_VIGNETTES.length})` : `${d === activeDept ? `${duo('xp-bolt', 12, 'coass-ico coass-ico-sm')} ` : ''}${esc(d)}`}</button>`).join('')}
      </div>

      ${cur ? `<div class="coass-drill-card">
        <div class="coass-card-head" style="margin-bottom:8px">
          <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
            <span class="coass-badge coass-badge-blue">${esc(cur.dept)}</span>
            <span class="coass-badge">Vignette UKMPPD</span>
            ${cur.ref ? `<span class="coass-badge coass-badge-green">✓ ${esc(cur.ref)}</span>` : ''}
          </div>
          <small>Soal ${idx + 1} / ${list.length}</small>
        </div>
        <div class="coass-drill-q" style="margin-bottom:12px;font-size:14.2px;line-height:1.62">${esc(cur.q)}</div>
        <div style="display:grid;gap:7px">
          ${cur.opts.map((opt, i) => {
            const picked = ui.ukPicked === i;
            const isAns = i === cur.ans;
            let cls = 'coass-uk-opt';
            if (ui.ukPicked !== null) {
              if (isAns) cls += ' is-correct';
              else if (picked) cls += ' is-wrong';
            }
            return `<button type="button" class="${cls}" data-coass-act="lrn-uk-pick" data-idx="${i}" data-qid="${esc(cur.id)}" data-ans="${cur.ans}">
              <b>${String.fromCharCode(65 + i)}.</b> <span>${esc(opt)}</span>
            </button>`;
          }).join('')}
        </div>
        ${ui.ukPicked !== null ? `<div class="coass-result-box" style="margin-top:12px">
          <b>${ui.ukPicked === cur.ans ? 'Benar!' : 'Perlu Penguatan:'} Pembahasan Klinis:</b>
          <div style="margin-top:4px;line-height:1.55">${esc(cur.exp)}</div>
        </div>` : ''}
        <div class="coass-row-actions" style="margin-top:12px">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-nav" data-dir="-1">‹ Sebelumnya</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-nav" data-dir="1">Soal Berikutnya ›</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="drill">Flash-Drill Obat ›</button>
        </div>
      </div>` : ''}
    </div>`;
  }

  /* ── FEATURE 8: PETA ROTASI 13 STASE (2-YEAR ROADMAP + PERSIAPAN H-7) ── */
  function renderRoadmapView(ctx) {
    const saved = ctx.coassRotations || [];
    const byDept = new Map(saved.map(r => [r.department, r]));
    const completedCnt = STASE_13.filter(s => byDept.get(s.dept)?.status === 'completed').length;
    const activeCnt = STASE_13.filter(s => byDept.get(s.dept)?.status === 'active').length;
    const pct = Math.round((completedCnt / STASE_13.length) * 100);
    const editMeta = ui.editRotDept ? STASE_13.find(s => s.dept === ui.editRotDept) : null;
    const editRow = ui.editRotDept ? byDept.get(ui.editRotDept) : null;
    const prepMeta = ui.prepH7Dept ? STASE_13.find(s => s.dept === ui.prepH7Dept) : null;

    let prepHtml = '';
    if (prepMeta) {
      const s26 = window.CLINED_COASS_SKDI_2026?.getStase?.(prepMeta.dept);
      const glItems = (window.CLINED_COASS_GUIDELINES?.ITEMS || []).filter(g => g.dept === prepMeta.dept).slice(0, 4);
      const topDis = (s26?.diseasesTuntas || []).slice(0, 8);
      prepHtml = `<div class="coass-list-item" style="margin-bottom:12px;border-color:var(--sky,#1cb0f6)">
        <div class="coass-card-head" style="margin-bottom:6px">
          <div>${duo('compass-radar', 18, 'coass-ico')} <b>Starter Pack Persiapan H-7 — Stase ${esc(prepMeta.dept)}</b></div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-prep-close">Tutup</button>
        </div>
        <div style="font-size:12.5px;margin-bottom:6px"><b>Top Penyakit SKDI 4A Wajib Kuasai:</b> ${topDis.length ? topDis.map(d => `<span class="coass-badge coass-badge-green" style="margin:2px">${esc(d)}</span>`).join('') : 'Lihat katalog SKDI 2026'}</div>
        <div style="font-size:12.5px;margin-bottom:6px"><b>5 Obat / Skill Kunci Stase:</b> ${prepMeta.topDrugs.map(d => `<span class="coass-badge coass-badge-blue" style="margin:2px">${esc(d)}</span>`).join('')}</div>
        ${glItems.length ? `<div style="font-size:12.5px;margin-bottom:8px"><b>Guideline Prioritas:</b> ${glItems.map(g => `${esc(g.title)} (${esc(g.org)} ${esc(g.year)})`).join(' · ')}</div>` : ''}
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="go" data-view="aplus">Buka Buku Aplusan ›</button>
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="go" data-view="guidelines">Buka PDF Guideline ›</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="ukmppd">Latihan UKMPPD ›</button>
        </div>
      </div>`;
    }

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('compass-radar', 22, 'coass-ico coass-ico-lg')} Peta Rotasi 13 Stase (Roadmap 2 Tahun)</h3>
          <small>Lacak progres seluruh stase Major &amp; Minor, countdown ujian, nilai, serta Starter Pack H-7 sebelum masuk RS baru.</small>
        </div>
        <span class="coass-badge coass-badge-green">${completedCnt}/13 Selesai (${pct}%)</span>
      </div>

      <div class="coass-list-item" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800">
          <span>Selesai: ${completedCnt} · Berjalan: ${activeCnt} · Akan Datang: ${13 - completedCnt - activeCnt}</span>
          <span>${pct}% menuju UKMPPD</span>
        </div>
        <div class="coass-prog-track" style="margin-top:6px"><div class="coass-prog-fill" style="width:${pct}%"></div></div>
      </div>

      ${prepHtml}

      ${editMeta ? `<form class="coass-list-item" data-coass-submit="rotation-save" style="margin-bottom:12px">
        <b>Update Status Stase — ${esc(editMeta.dept)} (${editMeta.type} · ${editMeta.weeks} minggu)</b>
        <input type="hidden" name="department" value="${esc(editMeta.dept)}">
        <div class="coass-grid-3" style="margin-top:8px">
          <div class="coass-field"><label>Status</label>
            <select name="status" class="coass-select">
              ${[['upcoming', 'Akan Datang'], ['active', 'Sedang Berjalan'], ['completed', 'Selesai']].map(([v, l]) => `<option value="${v}" ${(editRow?.status || 'upcoming') === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Rumah Sakit Jejaring</label><input name="hospitalName" class="coass-input" value="${esc(editRow?.hospital_name || '')}" placeholder="RSJI Klender / RSUD Pasar Rebo"></div>
          <div class="coass-field"><label>Nilai Akhir (opsional)</label><input name="grade" class="coass-input" value="${esc(editRow?.grade || '')}" placeholder="A / AB / 88"></div>
          <div class="coass-field"><label>Tanggal Mulai</label><input name="startDate" type="date" class="coass-input" value="${esc(String(editRow?.start_date || '').slice(0, 10))}"></div>
          <div class="coass-field"><label>Tanggal Ujian Stase</label><input name="examDate" type="date" class="coass-input" value="${esc(String(editRow?.exam_date || '').slice(0, 10))}"></div>
          <div class="coass-field"><label>Refleksi / Pelajaran Utama</label><input name="reflection" class="coass-input" value="${esc(editRow?.reflection || '')}" placeholder="Kuasai PPDGJ-III & anamnesis 15 mnt..."></div>
        </div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">${duo('save-disk', 14, 'coass-ico coass-ico-sm')} Simpan Progres Stase</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-rot-cancel">Batal</button>
        </div>
      </form>` : ''}

      <div class="coass-grid-2">
        ${STASE_13.map(st => {
          const row = byDept.get(st.dept);
          const status = row?.status || (ctx.activeRoom?.department === st.dept ? 'active' : 'upcoming');
          const badge = status === 'completed' ? '<span class="coass-badge coass-badge-green">Selesai</span>'
            : (status === 'active' ? '<span class="coass-badge coass-badge-blue">Berjalan</span>' : '<span class="coass-badge coass-badge-slate">Akan Datang</span>');
          let countdown = '';
          if (row?.exam_date && status !== 'completed') {
            const diff = Math.ceil((Date.parse(`${String(row.exam_date).slice(0, 10)}T00:00:00Z`) - Date.now()) / 86_400_000);
            countdown = diff >= 0 ? `H-${diff} Ujian` : 'Lewat jadwal ujian';
          }
          return `<div class="coass-list-item" style="margin:0">
            <div class="coass-card-head" style="margin-bottom:4px">
              <div><b>${esc(st.dept)}</b> <span class="coass-badge">${esc(st.type)} · ${st.weeks}mgg</span></div>
              ${badge}
            </div>
            <div style="font-size:12px;color:var(--muted)">
              ${row?.hospital_name ? `${esc(row.hospital_name)}` : 'Belum pilih RS'}
              ${row?.grade ? ` · Nilai: <b>${esc(row.grade)}</b>` : ''}
              ${countdown ? ` · <b style="color:#d97706">${esc(countdown)}</b>` : ''}
            </div>
            ${row?.reflection ? `<div style="font-size:11.5px;margin-top:4px;font-style:italic">"${esc(row.reflection)}"</div>` : ''}
            <div class="coass-row-actions" style="margin-top:8px">
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-rot-edit" data-dept="${esc(st.dept)}">Atur</button>
              <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="lrn-prep-open" data-dept="${esc(st.dept)}">Persiapan H-7</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  function handleAction(act, btn, rerender) {
    if (act === 'lrn-pearl-toggle') { ui.showPearlForm = !ui.showPearlForm; rerender(); return true; }
    if (act === 'lrn-pearl-tab') { ui.pearlTab = btn.dataset.tab === 'all' ? 'all' : 'due'; rerender(); return true; }
    if (act === 'lrn-pearl-dept') { ui.pearlDept = btn.dataset.dept || 'ALL'; rerender(); return true; }
    if (act === 'lrn-pearl-reveal') { ui.revealedPearls[btn.dataset.id] = true; rerender(); return true; }
    if (act === 'lrn-uk-dept') { ui.ukDept = btn.dataset.dept || 'ALL'; ui.ukIdx = 0; ui.ukPicked = null; rerender(); return true; }
    if (act === 'lrn-uk-pick') {
      const picked = Number(btn.dataset.idx);
      const ans = Number(btn.dataset.ans);
      const qid = btn.dataset.qid;
      ui.ukPicked = picked;
      const daily = readDailyStats();
      if (qid && !daily.doneIds.includes(qid)) {
        daily.doneIds.push(qid);
        if (picked === ans && !daily.correctIds.includes(qid)) daily.correctIds.push(qid);
        saveDailyStats(daily);
      }
      rerender();
      return true;
    }
    if (act === 'lrn-uk-nav') {
      const list = ui.ukDept === 'ALL' ? UKMPPD_VIGNETTES : UKMPPD_VIGNETTES.filter(v => v.dept === ui.ukDept);
      const dir = Number(btn.dataset.dir || 1);
      ui.ukIdx = (ui.ukIdx + dir + list.length) % Math.max(1, list.length);
      ui.ukPicked = null;
      rerender();
      return true;
    }
    if (act === 'lrn-open-cbt') {
      window.CLINED_COASS?.setMode?.('preklinik');
      setTimeout(() => window.CLINED_CBT_TRYOUT?.open?.(), 150);
      return true;
    }
    if (act === 'lrn-rot-edit') { ui.editRotDept = btn.dataset.dept || null; rerender(); return true; }
    if (act === 'lrn-rot-cancel') { ui.editRotDept = null; rerender(); return true; }
    if (act === 'lrn-prep-open') { ui.prepH7Dept = btn.dataset.dept || null; window.scrollTo(0, 0); rerender(); return true; }
    if (act === 'lrn-prep-close') { ui.prepH7Dept = null; rerender(); return true; }
    return false;
  }

  window.CLINED_COASS_LEARNING = {
    STASE_13,
    UKMPPD_VIGNETTES,
    closeForm(which) {
      if (which === 'pearl') ui.showPearlForm = false;
      if (which === 'rot') ui.editRotDept = null;
    },
    buildStatusDocHtml,
    downloadStatusDoc,
    renderPearlsView,
    renderUkmppdBridgeView,
    renderRoadmapView,
    handleAction
  };
})();
