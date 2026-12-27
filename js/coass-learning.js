/* CLINED Goes to Co-Ass · Clinical Learning, UKMPPD Bridge, Export .doc & 19-Stase Roadmap
   Features:
   4. Export Status Ujian / Laporan Kasus Siap Print (.doc Word + Print PDF) dari LAPJAG
   5. Jurnal Clinical Pearls ("1 Kasus 1 Hari") + Spaced Recall (H+3 / H+7 / H+21)
   7. Bridge "UKMPPD Harian per Stase" (Vignette Harian 10 Soal + Link CBT & Flash-Drill)
   8. Peta Rotasi 19 Stase (48 SKS Co-Ass Roadmap + Mode Persiapan H-7 Stase Berikutnya)
   Strict CSP: ZERO inline event handlers. 100% Duolingo 2D SVG icons. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;
  const normDept = d => (window.CLINED_COASS_SKDI_2026?.normalizeDept ? window.CLINED_COASS_SKDI_2026.normalizeDept(d) : String(d || '').trim());

  const STASE_19 = [
    { no: 1, dept: 'Kepaniteraan Umum Dasar', type: 'Kepaniteraan Umum', sks: 3, weeks: 3, topDrugs: ['6 SKP Keselamatan Pasien', '5 Moments Hand Hygiene', 'Rekam Medis SOAP', 'Komunikasi SBAR & SPIKES', 'BHD / BLS & Resep Dasar'] },
    { no: 2, dept: 'Ilmu Penyakit Dalam', type: 'Mayor', sks: 4, weeks: 10, topDrugs: ['Metformin / Insulin', 'Amlodipin / ACEi', 'Furosemid', 'Ceftriaxone', 'Omeprazol'] },
    { no: 3, dept: 'Ilmu Penyakit Saraf', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Alteplase / Tenecteplase', 'Aspirin / Atorvastatin', 'Nikardipin IV', 'Diazepam / Fenitoin / Levetirasetam', 'Manitol 20% / NaCl 3%'] },
    { no: 4, dept: 'Ilmu Kedokteran Jiwa', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Haloperidol + THP', 'Risperidone', 'Clozapine', 'Sertraline / Fluoxetine', 'Asam Valproat / Lorazepam'] },
    { no: 5, dept: 'Ilmu Kesehatan Anak', type: 'Mayor', sks: 4, weeks: 10, topDrugs: ['Oralit + Zinc', 'Parasetamol 10-15 mg/kg', 'Amoksisilin 40-50 mg/kg', 'Diazepam Rektal/IV', 'Fenitoin 20 mg/kg'] },
    { no: 6, dept: 'Ilmu Kesehatan Kulit dan Kelamin', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Permetrin 5%', 'Ketokonazol / Terbinafin', 'Asiklovir 5x800 mg', 'Hidrokortison / Mometason', 'Benzatin Penisilin / Doksisiklin'] },
    { no: 7, dept: 'Ilmu Radiologi', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Foto Toraks ABCDEF', 'BNO 3 Posisi (Ileus/Perforasi)', 'CT Kepala (EDH vs SDH vs ICH)', 'USG FAST Trauma', 'Proteksi Radiasi ALARA & ACR'] },
    { no: 8, dept: 'Ilmu Penyakit Bedah', type: 'Mayor', sks: 4, weeks: 10, topDrugs: ['RL / NaCl 0.9%', 'Ceftriaxone + Metronidazol', 'Ketorolac / Parasetamol IV', 'TT / TIG', 'Asam Traneksamat'] },
    { no: 9, dept: 'Ilmu Kesehatan Mata', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Timolol / Asetazolamid', 'Kloramfenikol / Levofloksasin ED', 'Air Mata Buatan', 'Irigasi NaCl >=2 L (Trauma Kimia)', 'Asiklovir Salep Mata'] },
    { no: 10, dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Amoksisilin-Klavulanat', 'Oksimetazolin / Mometason', 'H2O2 3% / Karbogliserin', 'Betahistin', 'Cetirizin'] },
    { no: 11, dept: 'Ilmu Obstetri dan Ginekologi', type: 'Mayor', sks: 4, weeks: 10, topDrugs: ['MgSO4 40%', 'Oksitosin', 'Nifedipin / Metildopa', 'Asam Traneksamat (E-MOTIVE)', 'Tablet Tambah Darah'] },
    { no: 12, dept: 'Ilmu Anestesi', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Epinefrin 1:1000 / 1:10.000', 'Norepinefrin', 'Sulfas Atropin', 'Amiodaron', 'Propofol / Rokuronium / BVM-ETT'] },
    { no: 13, dept: 'Ilmu Kedokteran Forensik', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Visum et Repertum (VeR)', 'Klasifikasi Luka KUHP/UU 1/2023', 'Tanatologi (Algor/Rigor/Livor)', 'Toksikologi Forensik', 'Identifikasi DVI & SKK'] },
    { no: 14, dept: 'Ilmu Kesehatan Masyarakat', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['6 Program Dasar Puskesmas', 'Surveilans KLB (W1 <24 Jam)', '7 Langkah PAK / K3', 'Biostatistik & Epidemiologi', 'Promkes & Manajemen Bencana'] },
    { no: 15, dept: 'Ilmu Kedokteran Keluarga', type: 'Minor', sks: 2, weeks: 4, topDrugs: ['Diagnosis Holistik 5 Aspek', 'Genogram & Family APGAR/SCREEM', 'Kunjungan Rumah (INHOMESSS)', 'PROLANIS & PRB BPJS (TACC)', 'Asuhan Paliatif Primer'] },
    { no: 16, dept: 'Elektif', type: 'Pendukung', sks: 2, weeks: 4, topDrugs: ['Target Belajar SMART', 'Observasi Subspesialistik', 'Alur Rujukan FKTP-FKRTL', 'Kesehatan Digital / Telemedisin', 'Refleksi Kasus & CPD'] },
    { no: 17, dept: 'Tugas Akhir', type: 'Akademik', sks: 2, weeks: 4, topDrugs: ['Formulasi PICO & PubMed', 'Telaah Kritis Jurnal (VIA)', 'ARR / RRR / NNT / Sens-Spes', 'EQUATOR (CONSORT/STROBE/PRISMA)', 'Etika KEPK & Sidang Ilmiah'] },
    { no: 18, dept: 'Ruhul Islam', type: 'Keislaman', sks: 2, weeks: 4, topDrugs: ['5 Maqashid Syariah Medis', 'Fiqih Ibadah Pasien Sakit', 'Puasa DM (IDF-DAR & Rukhsah)', 'Fatwa MUI Obat/Vaksin/MBO', 'Adab Aurat & Bimbingan Talqin'] },
    { no: 19, dept: 'Kepaniteraan Umum Komprehensif', type: 'Kepaniteraan Umum', sks: 3, weeks: 4, topDrugs: ['Simulasi OSCE 12 Stasion', 'Tryout CBT UKMPPD 200 Soal', 'Stabilisasi Emergensi X-ABCDE', 'Peresepan Rasional FORNAS', 'Integrasi 144 Diagnosis SKDI 4A'] }
  ];
  const TOTAL_SKS = STASE_19.reduce((s, x) => s + x.sks, 0);

  /* ── FEATURE 7 DATA: CURATED 2024–2026 UKMPPD VIGNETTES (32 SOAL · 19 STASE) ── */
  const UKMPPD_VIGNETTES = [
    { id: 'uk01', dept: 'Ilmu Kedokteran Jiwa', ref: 'PNPK Skizofrenia 2025 / PPDGJ-III', q: 'Laki-laki 26 th dibawa keluarga karena berbicara sendiri, merasa pikirannya disiarkan lewat TV (thought broadcasting), dan mendengar suara berkomentar sejak 2 bulan terakhir. Tidak ada demam/riwayat zat. Diagnosis & terapi lini-1?', opts: ['Gangguan Psikotik Akut · Lorazepam saja', 'Skizofrenia Paranoid · Risperidone 2x2 mg PO', 'Gangguan Bipolar Episode Manik · Lithium', 'Delirium · Haloperidol IV'], ans: 1, exp: 'Gejala Schneider first-rank (thought broadcasting + halusinasi berkomentar) berlangsung ≥1 bulan tanpa organik/zat → Skizofrenia (F20.0). Antipsikotik atipikal (Risperidone) lini pertama sesuai PNPK 2025.' },
    { id: 'uk02', dept: 'Ilmu Kedokteran Jiwa', ref: 'PDSKJI 2024', q: 'Pasien 30 th datang ke IGD dengan leher menengok kaku ke kanan dan mata melirik ke atas (krisis okulogirik) 6 jam setelah mendapat injeksi Haloperidol IM. Tatalaksana segera?', opts: ['Naikkan dosis Haloperidol', 'Nalokson 0.4 mg IV', 'Difenhidramin 25–50 mg IM/IV atau Triheksifenidil', 'Propranolol 10 mg PO'], ans: 2, exp: 'Gambaran Distonia Akut (EPS dini akibat blokade D2 nigrostriatal). Terapi cepat: antikolinergik/antihistamin Difenhidramin 25–50 mg IM/IV atau Sulfas Atropin / THP.' },
    { id: 'uk03', dept: 'Ilmu Penyakit Dalam', ref: 'ADA/EASD 2024 & PERKENI 2024', q: 'Laki-laki 48 th DM tipe 2 datang lemas, napas cepat dalam (Kussmaul). GDS 430 mg/dL, keton urin 3+, pH 7.18, HCO3 11, K+ serum 3.1 mEq/L. Langkah paling tepat SEBELUM memberi insulin IV?', opts: ['Resusitasi NaCl 0.9% + koreksi KCl IV dulu (tunda insulin)', 'Langsung bolus Insulin 0.1 U/kg IV', 'Berikan NaHCO3 100 mEq segera', 'Ganti ke D5% segera'], ans: 0, exp: 'ADA/EASD 2024: Bila K+ <3.5 mEq/L, insulin WAJIB ditunda karena insulin mendorong K+ ke intraseluler → risiko hipokalemia fatal & aritmia! Resusitasi cairan + koreksi KCl dulu.' },
    { id: 'uk04', dept: 'Ilmu Penyakit Dalam', ref: 'ESC HF / PERKI', q: 'Wanita 56 th sesak memberat saat berbaring, bengkak tungkai, JVP 5+4 cmH2O, ronki basah basal bilateral, TD 150/90 mmHg, SpO2 89%. Tatalaksana awal paling tepat di IGD?', opts: ['Loading RL 1000 mL cepat', 'Beta-bloker IV dosis tinggi', 'Salbutamol nebulisasi saja', 'Posisi duduk + O2 + Furosemid IV + Nitrat (ISDN)'], ans: 3, exp: 'Edema Paru Akut Kardiogenik tipe wet-warm (TD 150/90): duduk tegak, O2/NIV, vasodilator nitrat (turunkan preload/afterload), dan diuretik Furosemid IV.' },
    { id: 'uk05', dept: 'Ilmu Penyakit Bedah', ref: 'WSES Jerusalem 2025', q: 'Pria 22 th nyeri awalnya di ulu hati 12 jam lalu kini berpindah ke perut kanan bawah, mual, suhu 37.9°C, nyeri tekan & lepas McBurney (+), leukosit 14.200/µL. Berapa Skor Alvarado & langkahnya?', opts: ['Skor 3 → Pulangkan dengan antasida', 'Skor ≥7 (Apendisitis Akut) → Puasa, IV RL, konsul Bedah', 'Skor 4 → Endoskopi cito', 'Skor 10 → Kolonoskopi elektif'], ans: 1, exp: 'Migrasi (1) + Mual (1) + NT RLQ (2) + Rebound (1) + Demam (1) + Leukositosis (2) = 8/10 → sangat sugestif Apendisitis Akut, puasakan, cairan IV, antibiotik & konsul Bedah.' },
    { id: 'uk06', dept: 'Ilmu Penyakit Bedah', ref: 'PNPK Luka Bakar / ABA & ATLS 11th', q: 'Pria 35 th BB 60 kg terkena luka bakar api 30% TBSA derajat II–III pukul 08.00, tiba di IGD pukul 10.00. Dengan rumus Parkland (4 mL/kg/%), berapa volume RL 8 jam pertama & batas waktunya?', opts: ['3.600 mL diberikan dalam 8 jam sejak tiba (s.d. pukul 18.00)', '7.200 mL dalam 4 jam pertama', '3.600 mL diberikan dalam 6 jam tersisa (s.d. pukul 16.00)', '1.800 mL dalam 24 jam'], ans: 2, exp: 'Total 24 jam (Parkland 4 mL; ABA 2–4 mL/kg/%) = 4 × 60 × 30 = 7.200 mL. Separuhnya (3.600 mL) wajib selesai dalam 8 jam SEJAK KEJADIAN (08.00 → 16.00), sehingga tersisa 6 jam (600 mL/jam), titrasi sesuai urin 0.5 mL/kg/jam.' },
    { id: 'uk07', dept: 'Ilmu Kesehatan Anak', ref: 'IDAI Neurologi', q: 'Balita 2 th BB 11 kg kejang kelojotan seluruh tubuh 8 menit di IGD disertai demam 39.4°C. Belum terpasang akses IV. Obat & dosis lini pertama sesuai IDAI?', opts: ['Diazepam rektal 5 mg', 'Diazepam rektal 10 mg', 'Fenitoin oral 100 mg', 'Parasetamol suppositoria saja'], ans: 0, exp: 'IDAI: Batas berat badan Diazepam rektal adalah 12 kg (<12 kg → 5 mg; ≥12 kg → 10 mg). Setelah kejang berhenti, pasang akses IV & evaluasi sumber demam.' },
    { id: 'uk08', dept: 'Ilmu Kesehatan Anak', ref: 'WHO / IDAI Diare', q: 'Bayi 10 bulan diare cair 10x/hari sejak 2 hari, tampak letargis, mata sangat cekung, malas minum, cubitan kulit perut kembali sangat lambat (>2 dtk). Rencana Terapi WHO?', opts: ['Rencana Terapi A: Oralit di rumah', 'Rencana Terapi B: Oralit 75 mL/kg dlm 3 jam', 'Loperamid oral 2 mg', 'Rencana Terapi C: RL 30 mL/kg dlm 1 jam → 70 mL/kg dlm 5 jam'], ans: 3, exp: 'Dehidrasi Berat pada bayi <12 bulan: Rencana Terapi C = 100 mL/kg RL/NaCl 0.9% (30 mL/kg dalam 1 jam pertama, lanjut 70 mL/kg dalam 5 jam berikutnya) + Zinc 10–20 mg 10 hari.' },
    { id: 'uk09', dept: 'Ilmu Obstetri dan Ginekologi', ref: 'PNPK Preeklamsia / POGI', q: 'Ibu G1P0A0 hamil 36 minggu datang kejang tonik-klonik 1x, TD 170/110 mmHg, proteinuria +3. Obat lini pertama untuk mencegah kejang berulang & syarat pemberiannya?', opts: ['Diazepam IV rutin sebagai lini pertama', 'MgSO4 40% loading 4 g IV pelan · syarat RR ≥16, patella (+), urin ≥30 mL/jam', 'Captopril 25 mg SL segera', 'Fenitoin IV loading'], ans: 1, exp: 'PNPK POGI: MgSO4 adalah drug of choice Eklampsia/PEB (loading 4 g IV pelan 15–20 mnt, maintenance 1 g/jam, sedia antidotum Ca Glukonas 10%). Captopril KONTRAINDIKASI pada kehamilan!' },
    { id: 'uk10', dept: 'Ilmu Obstetri dan Ginekologi', ref: 'WHO PPH E-MOTIVE 2023–2025', q: 'Ibu pasca melahirkan 30 menit lalu mengalami perdarahan aktif >700 mL, uterus teraba lembek di atas pusat, plasenta sudah lahir lengkap. Tindakan segera?', opts: ['Observasi 2 jam dulu', 'Kuretase tajam langsung', 'Masase fundus uteri + Oksitosin IV/IM + Asam Traneksamat 1 g IV (E-MOTIVE)', 'Berikan Nifedipin 10 mg'], ans: 2, exp: 'Atonia uteri (Tone = 70% penyebab HPP): paket serentak E-MOTIVE WHO — masase uterus, Oksitosin, Asam Traneksamat 1 g IV (<3 jam), resusitasi 2 jalur IV, & pemeriksaan jalan lahir.' },
    { id: 'uk11', dept: 'Ilmu Penyakit Saraf', ref: 'AHA/ASA Stroke 2026 / PNPK Stroke 2026', q: 'Pria 62 th mendadak pelo & lemah sisi kanan 2 jam lalu. TD 175/100, GDS 118, CT-scan kepala non-kontras tidak tampak perdarahan. Tatalaksana reperfusi yang memenuhi syarat?', opts: ['Trombolisis IV Alteplase 0.9 mg/kg atau Tenecteplase 0.25 mg/kg', 'Turunkan TD segera ke 120/80 dengan Nikardipin', 'Berikan Manitol 20% rutin', 'Tunggu 24 jam baru CT ulang'], ans: 0, exp: 'AHA/ASA 2026: Stroke Iskemik Akut dalam window ≤4.5 jam, CT bebas perdarahan, GDS normal, & TD <185/110 mmHg → kandidat kuat trombolisis IV (Alteplase 0.9 mg/kg atau Tenecteplase 0.25 mg/kg bolus tunggal)!' },
    { id: 'uk12', dept: 'Ilmu Penyakit Saraf', ref: 'AAN / PERDOSNI', q: 'Wanita 34 th bangun tidur dengan mulut mencong ke kiri, kelopak mata kanan tidak bisa menutup rapat, dan DAHI KANAN licin tidak bisa dikerutkan sejak 18 jam lalu. Telinga & ekstremitas normal. Terapi lini-1?', opts: ['Aspirin 320 mg + rujuk stroke unit', 'Fisioterapi saja tanpa obat', 'Karbamazepin 2x200 mg tunggal', 'Prednison 60 mg/hr (tapering 10 hr) + air mata buatan & proteksi mata'], ans: 3, exp: 'Kelumpuhan N. VII perifer (dahi ikut lumpuh + lagoftalmos) akut <72 jam tanpa lesi telinga/SSP = Bell\'s Palsy. Kortikosteroid oral dini (<72 jam) + lubrikan mata adalah terapi lini pertama yang terbukti memperbaiki pemulihan.' },
    { id: 'uk13', dept: 'Ilmu Kesehatan Mata', ref: 'PNPK Glaukoma Kemenkes', q: 'Wanita 58 th nyeri mata kanan hebat mendadak, mual muntah, pandangan buram melihat halo, injeksi siliar, kornea edema, bilik mata depan dangkal, pupil mid-dilatasi non-reaktif, TIO palpasi keras. Terapi awal?', opts: ['Salep kortikosteroid potensi tinggi saja', 'Asetazolamid 500 mg PO/IV + Timolol 0.5% ED + Pilokarpin + rujuk Sp.M', 'Atropin tetes mata untuk dilatasi pupil', 'Kompres hangat & observasi'], ans: 1, exp: 'Glaukoma Akut Sudut Tertutup (kegawatan mata): turunkan TIO segera dengan Asetazolamid + Timolol + miotik (Pilokarpin); KONTRAINDIKASI midriatik (Atropin)!' },
    { id: 'uk14', dept: 'Ilmu Kesehatan Mata', ref: 'AAO PPP Ocular Trauma', q: 'Pekerja bangunan terciprat adukan semen kapur (basa kuat) ke mata kanan 15 menit lalu. Mata merah hebat dan sangat nyeri. Tindakan PERTAMA paling krusial di IGD?', opts: ['Periksa visus Snellen & funduskopi lengkap dulu', 'Berikan salep kortikosteroid dan tutup mata rapat', 'Irigasi melimpah NaCl 0.9%/RL >=2 L selama >=30 menit sambil eversi kelopak hingga pH netral', 'Beri tetes asam lemah untuk menetralkan basa'], ans: 2, exp: 'Trauma kimia basa menyebabkan nekrosis likuefaksi progresif! Irigasi segera melimpah (≥2 L, ≥30 mnt) JANGAN ditunda untuk visus; JANGAN pernah menetralkan basa dengan zat asam (reaksi eksotermik!).' },
    { id: 'uk15', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', ref: 'PPK PERHATI-KL 2024', q: 'Pria 40 th telinga kanan terasa penuh & pendengaran menurun 3 hari pasca berenang. Rinne telinga kanan negatif, kiri positif, Weber lateralisasi ke kanan. Jenis ketulian?', opts: ['Tuli Konduktif telinga kanan', 'Tuli Sensorineural telinga kanan', 'Tuli Sensorineural telinga kiri', 'Pendengaran normal'], ans: 0, exp: 'Rinne negatif (BC > AC) di kanan + Weber lateralisasi ke telinga sakit (kanan) = Tuli Konduktif telinga kanan (mis. serumen prop / OMA).' },
    { id: 'uk16', dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', ref: 'AAO-HNS Epistaxis', q: 'Pria 54 th dengan riwayat hipertensi datang ke IGD dengan mimisan aktif dari hidung kiri sejak 20 menit. Hemodinamik stabil, tampak perdarahan anterior dari septum nasi. Posisi & langkah awal paling tepat?', opts: ['Baringkan terlentang dengan kepala mendongak ke belakang', 'Langsung pasang tampon posterior Belloq', 'Biarkan darah keluar sampai berhenti sendiri tanpa penekanan', 'Duduk condong ke depan + tekan cuping hidung 10–15 menit + kapas vasokonstriktor'], ans: 3, exp: 'Posisi wajib epistaksis: duduk condong KE DEPAN (cegah aspirasi/tertelan darah) + kompresi cuping hidung (Trotter) 10–15 menit + dekongestan topikal (oksimetazolin/adrenalin).' },
    { id: 'uk17', dept: 'Ilmu Kesehatan Kulit dan Kelamin', ref: 'PPK PERDOSKI 2024', q: 'Anak 8 th gatal hebat malam hari di sela jari tangan, pergelangan, dan lipat bokong; adik & ibu ikut gatal. Tampak papul & kanalikuli. Terapi lini pertama SKDI 4A?', opts: ['Ketokonazol krim 2%', 'Krim Permetrin 5% oles seluruh tubuh 8–12 jam + obati seluruh anggota serumah', 'Hidrokortison 1% saja', 'Asiklovir oral'], ans: 1, exp: 'Skabies (Sarcoptes scabiei): Permetrin 5% krim lini-1 (aman usia ≥2 bulan & hamil), bilas setelah 8–12 jam, ulang hari ke-7 bila perlu, dan obati semua kontak serumah + cuci sprei air panas.' },
    { id: 'uk18', dept: 'Ilmu Kesehatan Kulit dan Kelamin', ref: 'CDC STI 2024 / PERDOSKI 2024', q: 'Pria 28 th mengeluh kencing nanah kental 4 hari setelah hubungan seksual berisiko. Gram duh uretra menunjukkan diplokokus Gram negatif intraseluler. Regimen oral lini-1 untuk GO + koinfeksi Klamidia?', opts: ['Amoksisilin 3x500 mg 5 hari tunggal', 'Benzatin Penisilin G 2.4 juta IU IM', 'Sefiksim 400 mg PO tunggal (atau Ceftriaxone 500 mg IM) + Doksisiklin 2x100 mg PO 7 hari', 'Metronidazol 2 g dosis tunggal'], ans: 2, exp: 'CDC STI 2024 & PERDOSKI 2024: Terapi GO (Sefiksim 400 mg PO / Ceftriaxone 500 mg IM) wajib dikombinasi terapi Klamidia lini-1 (Doksisiklin 2x100 mg PO 7 hari) + obati pasangan.' },
    { id: 'uk19', dept: 'Ilmu Anestesi', ref: 'WAO / AHA Anaphylaxis', q: 'Pasien pasca disengat lebah tiba-tiba bentol seluruh tubuh, sesak mengi, suara serak, TD 75/45 mmHg, HR 132x/mnt. Obat & rute paling krusial pertama kali?', opts: ['Epinefrin 1:1000 0.3–0.5 mg IM di paha anterolateral', 'Deksametason 5 mg IV dulu', 'Difenhidramin 25 mg PO', 'Nebulisasi Salbutamol saja'], ans: 0, exp: 'Syok Anafilaksis: Epinefrin 1:1000 IM di m. vastus lateralis adalah satu-satunya obat penyelamat nyawa lini-1; antihistamin & steroid hanyalah adjuvan.' },
    { id: 'uk20', dept: 'Ilmu Anestesi', ref: 'AHA CPR/ECC 2025', q: 'Pasien henti jantung berhasil ROSC setelah 2 kali defibrilasi. Saat ini terintubasi, TD 108/70, SpO2 100% dengan FiO2 100%, suhu 37.8°C. Target oksigenasi & suhu Post-ROSC sesuai AHA 2025?', opts: ['Pertahankan FiO2 100% terus agar SpO2 selalu 100%', 'Biarkan demam ringan karena normal pasca RJP', 'Berikan bolus Epinefrin rutin walau TD normal', 'Titrasi O2 target SpO2 90–98% + cegah demam aktif (32–37.5°C minimal 36 jam)'], ans: 3, exp: 'AHA 2025 Post-ROSC: Hindari hiperoksia (titrasi SpO2 90–98%) & lakukan pengendalian suhu ketat mencegah demam (32–37.5°C selama ≥36 jam) + EKG 12-lead segera.' },
    { id: 'uk21', dept: 'Ilmu Kedokteran Forensik', ref: 'KUHAP Ps. 133 / UU No. 1/2023', q: 'Korban perkelahian datang membawa Surat Permintaan Visum (SPV) dengan luka terbuka di lengan sepanjang 6 cm, tepi rata, sudut lancip, dasar otot, tanpa jembatan jaringan. Bagaimana penulisan yang benar pada bagian PEMBERITAAN VeR?', opts: ['"Ditemukan luka bacok parang sepanjang 6 cm akibat tindak penganiayaan"', '"Ditemukan luka terbuka 6 cm, tepi rata, sudut lancip, tanpa jembatan jaringan"', '"Korban mengalami luka berat Pasal 90 KUHP karena ditusuk pelaku"', 'Tidak perlu menulis ukuran luka cukup tulis luka tajam'], ans: 1, exp: 'Bagian Pemberitaan VeR HANYA memuat fakta medis objektif (ukuran, tepi, sudut, jembatan jaringan) tanpa menyimpulkan senjata/motif; kesimpulan kekerasan tajam & derajat luka diletakkan di bagian Kesimpulan.' },
    { id: 'uk22', dept: 'Ilmu Kedokteran Forensik', ref: 'Tanatologi Forensik', q: 'Jenazah ditemukan terlentang di kamar tertutup dengan pemanas gas menyala. Pemeriksaan luar menunjukkan lebam mayat (livor mortis) berwarna merah terang (cherry-red) di punggung yang hilang saat ditekan, dan kaku mayat belum terbentuk. Dugaan mekanisme & perkiraan waktu kematian?', opts: ['Tenggelam · kematian >24 jam', 'Keracunan sianida/CO · kematian sudah >18 jam', 'Keracunan Karbon Monoksida (CO) · perkiraan kematian <2–4 jam', 'Kematian wajar infark miokard · kematian 12 jam'], ans: 2, exp: 'Lebam cherry-red khas karboksihemoglobin (keracunan CO). Lebam masih hilang ditekan (<8–12 jam) dan rigor mortis belum muncul (<2–4 jam) menandakan kematian masih sangat dini (<2–4 jam).' },
    { id: 'uk23', dept: 'Ilmu Kesehatan Masyarakat', ref: 'Biostatistik & EBM', q: 'Sebuah studi meneliti hubungan merokok dengan kanker paru dengan mengambil 100 pasien kanker paru dan 100 kontrol sehat, lalu menelusuri riwayat merokok mereka ke belakang. Ukuran asosiasi yang paling tepat digunakan adalah?', opts: ['Odds Ratio (OR)', 'Relative Risk (RR)', 'Incidence Rate Ratio (IRR)', 'Number Needed to Treat (NNT)'], ans: 0, exp: 'Desain kasus-kontrol (Case-Control) berangkat dari status penyakit (outcome) lalu menelusuri paparan ke belakang → tidak bisa menghitung insidens/RR langsung; ukuran asosiasi yang tepat adalah Odds Ratio (OR).' },
    { id: 'uk24', dept: 'Ilmu Kesehatan Masyarakat', ref: 'SKDR & Permenkes KLB', q: 'Di wilayah kerja Puskesmas ditemukan 1 kasus suspek Difteri pada anak sekolah yang sebelumnya nol kasus dalam 2 tahun terakhir. Status kejadian & batas waktu pelaporan W1 ke Dinkes?', opts: ['Bukan KLB karena baru 1 kasus · lapor akhir bulan', 'Observasi 1 minggu dulu sampai ada ≥5 kasus', 'Tunggu hasil kultur 14 hari sebelum isolasi', 'Memenuhi kriteria KLB · WAJIB lapor cepat W1 dalam <24 jam + PE & ORI'], ans: 3, exp: 'Sesuai Permenkes & Pedoman SKDR: 1 kasus penyakit tertentu yang sangat potensial wabah (Difteri, Polio, Rabies, Avian Flu) langsung ditetapkan sebagai KLB dan wajib dilaporkan <24 jam (W1) disertai penanggulangan segera.' },
    { id: 'uk25', dept: 'Ilmu Radiologi', ref: 'ACR / NICE NG232 Head Trauma', q: 'Pria 29 th korban KLL sempat sadar 30 menit lalu mendadak koma (lucid interval). CT kepala non-kontras menunjukkan lesi hiperdens berbentuk bikonveks (lentiform) di temporal kanan yang TIDAK melewati sutura. Diagnosis & pembuluh darah yang pecah?', opts: ['Subdural Hematoma (SDH) · Bridging veins', 'Epidural Hematoma (EDH) · Arteri Meningea Media', 'Subarachnoid Hemorrhage (SAH) · Aneurisma Berry', 'Intracerebral Hemorrhage (ICH) · A. Lentikulostriata'], ans: 1, exp: 'Lucid interval + lesi hiperdens bikonveks/lentiform yang dibatasi garis sutura = Epidural Hematoma (EDH), paling sering akibat ruptur Arteri Meningea Media.' },
    { id: 'uk26', dept: 'Ilmu Radiologi', ref: 'ACR Abdomen 2026', q: 'Pria 52 th riwayat konsumsi jamu pegal linu kronis datang dengan nyeri perut mendadak hebat, perut papan (defans muskular difus), takikardia. Pasien tidak mampu berdiri tegak. Proyeksi foto abdomen terbaik untuk mendeteksi udara bebas (pneumoperitoneum)?', opts: ['Foto BNO Supine saja', 'Foto Pelvis AP', 'Foto Abdomen Left Lateral Decubitus (LLD) — udara bebas tampak di atas hepar', 'Foto BNO dengan kontras Barium oral'], ans: 2, exp: 'Bila pasien tidak kuat berdiri (Foto Thorax/BNO erect), proyeksi Left Lateral Decubitus (LLD) memposisikan sisi kanan di atas sehingga udara bebas terkumpul jelas di antara dinding lateral abdomen dan hepar! (Barium KONTRAINDIKASI pada curiga perforasi!).' },
    { id: 'uk27', dept: 'Kepaniteraan Umum Dasar', ref: 'PMK 11/2017 SKP & WHO PPI', q: 'Seorang Co-Ass hendak mengambil sampel darah vena pasien di bangsal bedah. Berdasarkan 6 Sasaran Keselamatan Pasien (SKP), cara identifikasi pasien yang paling benar sebelum flebotomi adalah?', opts: ['Menyebutkan nomor kamar dan nomor tempat tidur pasien', 'Menanyakan langsung minimal 2 identitas (nama lengkap + tanggal lahir) lalu cocokkan dengan gelang identitas', 'Melihat papan nama di depan pintu kamar saja', 'Bertanya "Apakah benar Bapak pasien bedah?" tanpa mencocokkan gelang'], ans: 1, exp: 'SKP 1 (Ketepatan Identifikasi Pasien): WAJIB verifikasi aktif minimal 2 identitas (nama lengkap & tanggal lahir/No. RM) dengan pertanyaan terbuka + cocokkan gelang identitas; nomor kamar/bed DILARANG digunakan sebagai identitas.' },
    { id: 'uk28', dept: 'Ilmu Kedokteran Keluarga', ref: 'PDKI Standar Dokter Keluarga', q: 'Seorang pasien DM tipe 2 kontrol rutin dengan keluhan "takut diamputasi seperti kakaknya" dan berharap gula darahnya bisa turun tanpa harus disuntik insulin. Dalam Diagnosis Holistik 5 Aspek, temuan ini masuk ke aspek mana?', opts: ['Aspek Personal (keluhan, harapan, kekhawatiran, persepsi sakit)', 'Aspek Klinis', 'Aspek Risiko Eksternal', 'Derajat Fungsional'], ans: 0, exp: 'Aspek 1 (Personal) dalam Diagnosis Holistik Kedokteran Keluarga mencakup alasan kedatangan, harapan (expectations), kekhawatiran (fears/concerns), dan persepsi pasien terhadap penyakitnya.' },
    { id: 'uk29', dept: 'Ilmu Kedokteran Keluarga', ref: 'PDKI / Family Assessment', q: 'Pada kunjungan rumah pasien TB paru yang sering mangkir obat, dokter keluarga melakukan penilaian Family APGAR dan memperoleh skor total 2. Apa interpretasi skor tersebut?', opts: ['Keluarga sangat fungsional (normal)', 'Disfungsi keluarga ringan', 'Disfungsi keluarga berat — perlu intervensi konseling keluarga & dukungan PMO', 'Tidak dapat diinterpretasi tanpa pemeriksaan CT-scan'], ans: 2, exp: 'Interpretasi Family APGAR: 7–10 = sangat fungsional; 4–6 = disfungsi sedang; 0–3 = disfungsi keluarga berat, sehingga dokter perlu menggali hambatan dukungan keluarga dan menetapkan PMO yang efektif.' },
    { id: 'uk30', dept: 'Tugas Akhir', ref: 'Oxford CEBM / EBM', q: 'Suatu RCT membandingkan obat baru X dengan plasebo untuk mencegah stroke berulang selama 2 tahun. Kejadian stroke pada plasebo (CER) = 10% dan pada obat X (EER) = 5%. Berapakah Number Needed to Treat (NNT)?', opts: ['5 pasien', '10 pasien', '20 pasien', '50 pasien'], ans: 2, exp: 'Absolute Risk Reduction (ARR) = CER - EER = 10% - 5% = 5% (0,05). NNT = 1 / ARR = 1 / 0,05 = 20 pasien (perlu mengobati 20 pasien selama 2 tahun untuk mencegah 1 kejadian stroke tambahan).' },
    { id: 'uk31', dept: 'Ruhul Islam', ref: 'IDF-DAR / Fatwa MUI Kesehatan', q: 'Pasien DM tipe 1 dengan riwayat episode hipoglikemia berat berulang bulan lalu tetap ingin berpuasa Ramadan. Berdasarkan panduan IDF-DAR & Maqashid Syariah (Hifdz an-Nafs), edukasi yang paling tepat adalah?', opts: ['Wajib tetap berpuasa penuh tanpa memeriksa gula darah', 'Menjelaskan bahwa pasien termasuk kategori Risiko Tinggi sehingga sangat dianjurkan mengambil rukhsah tidak berpuasa (fidyah/qadha) demi menjaga nyawa', 'Menghentikan seluruh suntikan insulin selama Ramadan agar tidak batal puasa', 'Melarang pasien beribadah sama sekali selama bulan Ramadan'], ans: 1, exp: 'Sesuai IDF-DAR dan Maqashid Syariah (Hifdz an-Nafs), pasien DM risiko tinggi sangat dianjurkan mengambil rukhsah tidak berpuasa; bila tetap berpuasa harus pemantauan GDS ketat & segera berbuka bila GDS <70 atau >300 mg/dL.' },
    { id: 'uk32', dept: 'Kepaniteraan Umum Komprehensif', ref: 'PNUKMPPD / WHO BEC', q: 'Di IGD Puskesmas datang 3 pasien bersamaan: (1) Pria 50 th nyeri dada tipikal + keringat dingin + TD 85/55, (2) Anak 6 th luka lecet lutut aktif bermain, (3) Ibu 30 th pilek 2 hari tanpa sesak. Pasien mana prioritas triase merah (resusitasi segera)?', opts: ['Pasien (1) — curiga SKA dengan syok kardiogenik/hipotensi', 'Pasien (2) — karena anak-anak', 'Pasien (3) — karena batuk pilek menular', 'Semua pasien ditangani sesuai urutan nomor antrean'], ans: 0, exp: 'Triase IGD memprioritaskan ancaman nyawa (Kategori Merah/Emergensi): Pasien (1) mengalami sindrom koroner akut disertai hipotensi/syok yang memerlukan EKG <10 mnt, oksigen, akses IV, & stabilisasi segera!' }
  ];

  const DAILY_KEY = 'clined_coass_ukmppd_daily_v1';
  const PROG_KEY = 'clined_coass_ukmppd_prog_v1';
  function todayIso() { return new Date().toISOString().slice(0, 10); }
  function yesterdayIso() { return new Date(Date.now() - 86_400_000).toISOString().slice(0, 10); }
  function readDailyStats() {
    const today = todayIso();
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}');
      const streak = Number(raw.streak || 0);
      const lastDate = String(raw.lastDate || raw.date || '');
      if (raw.date === today) {
        return { date: today, doneIds: Array.isArray(raw.doneIds) ? raw.doneIds : [], correctIds: Array.isArray(raw.correctIds) ? raw.correctIds : [], streak, lastDate };
      }
      const keepStreak = (lastDate === yesterdayIso()) ? streak : 0;
      return { date: today, doneIds: [], correctIds: [], streak: keepStreak, lastDate };
    } catch {}
    return { date: today, doneIds: [], correctIds: [], streak: 0, lastDate: '' };
  }
  function saveDailyStats(st) {
    const today = todayIso();
    const out = { ...st, date: today };
    if (out.doneIds.length > 0 && out.lastDate !== today) {
      out.streak = (out.lastDate === yesterdayIso() ? Number(out.streak || 0) : 0) + 1;
      out.lastDate = today;
    }
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(out)); } catch {}
    return out;
  }
  function readBankProg() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROG_KEY) || '{}');
      if (raw && typeof raw.items === 'object' && !Array.isArray(raw.items)) return raw;
    } catch {}
    return { items: {} };
  }
  function saveBankProg(prog) {
    try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch {}
  }
  function isFlagged(progMap, qid) {
    return Boolean(progMap && progMap[qid] && progMap[qid].flagged);
  }
  function hasAnswered(progMap, qid) {
    return Boolean(progMap && progMap[qid] && typeof progMap[qid].ok === 'boolean');
  }
  function fmtTimer(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  /* ── LAZY-LOADED VERIFIED UKMPPD BANK (GZIPPED JSON FROM /api/coass/ukmppd-bank) ── */
  const bankState = {
    status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
    extra: [],
    version: ''
  };
  let bankPromise = null;

  function getAllUkmppdQuestions() {
    if (!bankState.extra.length) return UKMPPD_VIGNETTES;
    return UKMPPD_VIGNETTES.concat(bankState.extra);
  }

  function ensureBankLoaded(onReady) {
    if (bankState.status === 'ready') return Promise.resolve(bankState.extra);
    if (bankPromise) {
      if (typeof onReady === 'function') bankPromise.then(() => onReady());
      return bankPromise;
    }
    bankState.status = 'loading';
    bankPromise = fetch('/api/coass/ukmppd-bank?v=384', { credentials: 'include', cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && Array.isArray(data.questions) && data.questions.length) {
          bankState.extra = data.questions.map(q => ({
            ...q,
            dept: normDept(q.dept)
          }));
          bankState.version = String(data.version || '');
        }
        bankState.status = 'ready';
        if (typeof onReady === 'function') onReady();
        return bankState.extra;
      })
      .catch(() => {
        bankState.status = 'error';
        bankPromise = null;
        if (typeof onReady === 'function') onReady();
        return [];
      });
    return bankPromise;
  }

  const ui = {
    pearlTab: 'due',       // 'due' | 'all'
    pearlDept: 'ALL',
    pearlQuery: '',
    showPearlForm: false,
    revealedPearls: {},

    ukScreen: 'lobby',     // 'lobby' | 'session' | 'summary'
    ukDept: 'ALL',
    ukFilter: 'all',       // 'all' | 'todo' | 'wrong' | 'img' | 'flagged'
    ukQuery: '',
    ukCount: 25,           // 10 | 25 | 50 | 0 (0 = semua)
    ukShuffle: true,
    ukMode: 'study',       // 'study' (pembahasan langsung) | 'exam' (tryout berwaktu 1 mnt/soal)
    ukTimerSec: 0,
    ukTimerTotal: 0,
    ukTimerId: null,
    ukExamSubmitted: false,
    ukShowNav: false,
    ukSavedPearls: {},     // { [qid]: true }
    ukSessionIds: [],
    ukSessionLabel: '',
    ukSessionAnswers: {},  // { [qid]: { picked, ok } }
    ukIdx: 0,
    ukPicked: null,
    ukZoomImg: null,

    editRotDept: null,
    prepH7Dept: null
  };

  function stopUkTimer() {
    if (ui.ukTimerId) {
      clearInterval(ui.ukTimerId);
      ui.ukTimerId = null;
    }
  }

  function startUkTimer(rerender) {
    stopUkTimer();
    if (ui.ukMode !== 'exam' || ui.ukExamSubmitted || ui.ukTimerSec <= 0) return;
    ui.ukTimerId = setInterval(() => {
      ui.ukTimerSec = Math.max(0, ui.ukTimerSec - 1);
      const el = document.getElementById('coassUkTimer');
      if (el) {
        el.textContent = fmtTimer(ui.ukTimerSec);
        el.classList.toggle('is-urgent', ui.ukTimerSec <= 60);
      }
      if (ui.ukTimerSec === 300) {
        window.showToast?.('Sisa waktu Tryout 5 menit lagi — periksa soal yang ditandai ragu!');
      }
      if (ui.ukTimerSec <= 0) {
        stopUkTimer();
        ui.ukExamSubmitted = true;
        ui.ukScreen = 'summary';
        window.showToast?.('Waktu Tryout habis! Menampilkan hasil & pembahasan lengkap.');
        if (typeof rerender === 'function') rerender();
      }
    }, 1000);
  }

  function filterUkmppdPool({ dept = 'ALL', filter = 'all', query = '' } = {}) {
    const all = getAllUkmppdQuestions();
    const curDept = dept === 'ALL' ? 'ALL' : normDept(dept);
    const prog = readBankProg().items || {};
    const qNorm = String(query || '').trim().toLowerCase();

    let list = curDept === 'ALL' ? all : all.filter(v => v.dept === curDept);
    if (filter === 'todo') list = list.filter(v => !hasAnswered(prog, v.id));
    else if (filter === 'wrong') list = list.filter(v => hasAnswered(prog, v.id) && !prog[v.id].ok);
    else if (filter === 'img') list = list.filter(v => Boolean(v.img));
    else if (filter === 'flagged') list = list.filter(v => isFlagged(prog, v.id));

    if (qNorm) {
      list = list.filter(v =>
        (v.q && v.q.toLowerCase().includes(qNorm)) ||
        (v.exp && v.exp.toLowerCase().includes(qNorm)) ||
        (v.kw && v.kw.toLowerCase().includes(qNorm)) ||
        (v.dept && v.dept.toLowerCase().includes(qNorm)) ||
        (Array.isArray(v.opts) && v.opts.some(o => String(o).toLowerCase().includes(qNorm)))
      );
    }
    return list;
  }

  function shuffleCopy(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function startUkmppdSession({ dept = 'ALL', filter = 'all', query = '', count = 25, shuffle = true, label = '', explicitIds = null, mode = null, rerender = null } = {}) {
    stopUkTimer();
    let list;
    if (Array.isArray(explicitIds) && explicitIds.length) {
      const byId = new Map(getAllUkmppdQuestions().map(q => [q.id, q]));
      list = explicitIds.map(id => byId.get(id)).filter(Boolean);
    } else {
      list = filterUkmppdPool({ dept, filter, query });
      if (shuffle) list = shuffleCopy(list);
      if (count > 0 && list.length > count) list = list.slice(0, count);
    }
    if (!list.length) {
      window.showToast?.('Tidak ada soal yang cocok dengan pilihan ini. Coba ganti filter.');
      return false;
    }
    const chosenMode = mode || ui.ukMode || 'study';
    ui.ukMode = chosenMode;
    ui.ukDept = dept;
    ui.ukSessionIds = list.map(q => q.id);
    ui.ukSessionLabel = label || `${dept === 'ALL' ? 'Semua Stase' : dept} · ${list.length} Soal`;
    ui.ukSessionAnswers = {};
    ui.ukExamSubmitted = false;
    ui.ukShowNav = false;
    ui.ukIdx = 0;
    ui.ukPicked = null;
    ui.ukZoomImg = null;
    ui.ukTimerTotal = chosenMode === 'exam' ? list.length * 60 : 0;
    ui.ukTimerSec = ui.ukTimerTotal;
    ui.ukScreen = 'session';
    if (chosenMode === 'exam') startUkTimer(rerender);
    window.scrollTo?.(0, 0);
    return true;
  }

  function getActiveSessionQuestions() {
    const byId = new Map(getAllUkmppdQuestions().map(q => [q.id, q]));
    return ui.ukSessionIds.map(id => byId.get(id)).filter(Boolean);
  }

  function recordUkAnswer(qid, picked, ans) {
    if (!qid) return false;
    const isOk = picked === ans;
    ui.ukPicked = picked;
    ui.ukSessionAnswers[qid] = { picked, ok: isOk };
    const daily = readDailyStats();
    if (!daily.doneIds.includes(qid)) {
      daily.doneIds.push(qid);
      if (isOk && !daily.correctIds.includes(qid)) daily.correctIds.push(qid);
      saveDailyStats(daily);
    }
    const prog = readBankProg();
    const prev = prog.items[qid] || {};
    prog.items[qid] = { ...prev, ok: isOk, at: Date.now() };
    saveBankProg(prog);
    return isOk;
  }

  function toggleUkFlag(qid) {
    if (!qid) return false;
    const prog = readBankProg();
    const prev = prog.items[qid] || {};
    const next = !prev.flagged;
    prog.items[qid] = { ...prev, flagged: next, at: prev.at || Date.now() };
    saveBankProg(prog);
    return next;
  }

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
    const masteredCnt = pearls.filter(p => Number(p.review_stage || 0) >= 4).length;
    const activeDept = normDept(ctx.activeRoom?.department || 'Ilmu Penyakit Dalam');
    const depts = ['ALL', ...STASE_19.map(s => s.dept)];
    const q = String(ui.pearlQuery || '').trim().toLowerCase();
    const shown = (ui.pearlTab === 'due' ? dueList : pearls).filter(p => {
      if (ui.pearlDept !== 'ALL' && normDept(p.department) !== ui.pearlDept) return false;
      if (q && !`${p.case_topic || ''} ${p.pearl_text || ''} ${p.department || ''} ${p.dpjp_name || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const stageLabels = ['Baru (H+3)', 'Review 1 (H+7)', 'Review 2 (H+21)', 'Review 3 (H+45)', 'Kuat / Hafal'];

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('lightbulb', 22, 'coass-ico coass-ico-lg')} Jurnal Clinical Pearls (1 Kasus 1 Hari)</h3>
          <small>Catat pelajaran dari pasien, DPJP, atau soal salah UKMPPD → otomatis diingatkan review H+3, H+7, &amp; H+21!</small>
        </div>
        <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-pearl-toggle">${ui.showPearlForm ? 'Tutup' : '+ Catat Pearl Hari Ini'}</button>
      </div>

      <div class="coass-pulse-metrics" style="margin-bottom:12px">
        <div class="coass-pulse-stat"><b>${pearls.length}</b><small>Total Pearls</small></div>
        <div class="coass-pulse-stat is-amber"><b>${dueList.length}</b><small>Jatuh Tempo</small></div>
        <div class="coass-pulse-stat is-green"><b>${masteredCnt}</b><small>Sudah Kuat</small></div>
      </div>

      ${ui.showPearlForm ? `<form class="coass-list-item" data-coass-submit="pearl-add" style="margin-bottom:10px">
        <div class="coass-grid-2">
          <div class="coass-field"><label>Stase</label>
            <select name="department" class="coass-select">
              ${STASE_19.map(s => `<option value="${esc(s.dept)}" ${s.dept === activeDept ? 'selected' : ''}>${s.no}. ${esc(s.dept)} (${s.sks} SKS)</option>`).join('')}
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

      <div class="coass-field" style="margin-bottom:8px">
        <input type="search" class="coass-input" data-coass-input="lrn-pearl-search" value="${esc(ui.pearlQuery)}" placeholder="Cari topik, obat, atau nama DPJP di Clinical Pearls...">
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
      }).join('') || `<div class="coass-list-item">${ui.pearlTab === 'due' ? 'Semua Clinical Pearls sudah direview! Klik <b>+ Catat Pearl Hari Ini</b> setelah poli/visite atau simpan langsung dari pembahasan soal UKMPPD.' : 'Belum ada catatan Clinical Pearls yang cocok. Mulai kebiasaan 1 Kasus 1 Hari sekarang!'}</div>`}
    </div>`;
  }

  /* ── FEATURE 7: BANK SOAL UKMPPD (LOBBY → SESI BELAJAR/TRYOUT → ANALITIK) ── */
  function renderUkmppdBridgeView(ctx) {
    const activeDept = ctx.activeRoom?.department ? normDept(ctx.activeRoom.department) : '';
    const all = getAllUkmppdQuestions();
    const daily = readDailyStats();
    const dailyDone = daily.doneIds.length;
    const dailyPct = Math.min(100, Math.round((dailyDone / 10) * 100));
    const progMap = readBankProg().items || {};

    // Aggregate global & per-stase stats
    const staseStats = new Map();
    let totalDone = 0, totalOk = 0, totalWrong = 0, totalImg = 0, totalFlagged = 0;
    for (const v of all) {
      let s = staseStats.get(v.dept);
      if (!s) { s = { total: 0, img: 0, done: 0, ok: 0, wrong: 0, flagged: 0 }; staseStats.set(v.dept, s); }
      s.total++;
      if (v.img) { s.img++; totalImg++; }
      const p = progMap[v.id];
      if (p) {
        if (p.flagged) { s.flagged++; totalFlagged++; }
        if (typeof p.ok === 'boolean') {
          s.done++; totalDone++;
          if (p.ok) { s.ok++; totalOk++; } else { s.wrong++; totalWrong++; }
        }
      }
    }
    const accPct = totalDone ? Math.round((totalOk / totalDone) * 100) : 0;

    /* ── SCREEN 3: RINGKASAN SESI + ANALITIK PER STASE ──────────────────── */
    if (ui.ukScreen === 'summary') {
      const sList = getActiveSessionQuestions();
      const entries = sList.map((q, i) => ({ q, i, rec: ui.ukSessionAnswers[q.id] || null }));
      const answered = entries.filter(e => e.rec);
      const correct = answered.filter(e => e.rec.ok);
      const wrong = answered.filter(e => !e.rec.ok);
      const pct = sList.length ? Math.round((correct.length / Math.max(1, ui.ukMode === 'exam' ? sList.length : answered.length)) * 100) : 0;
      const elapsedSec = ui.ukTimerTotal > 0 ? Math.max(0, ui.ukTimerTotal - ui.ukTimerSec) : 0;

      // Per-stase breakdown sorted weakest → strongest
      const deptMap = new Map();
      for (const e of entries) {
        const d = e.q.dept || 'Umum';
        const curD = deptMap.get(d) || { dept: d, total: 0, answered: 0, ok: 0 };
        curD.total++;
        if (e.rec) {
          curD.answered++;
          if (e.rec.ok) curD.ok++;
        }
        deptMap.set(d, curD);
      }
      const deptBreakdown = [...deptMap.values()]
        .map(d => ({ ...d, pct: d.answered ? Math.round((d.ok / d.answered) * 100) : 0 }))
        .sort((a, b) => a.pct - b.pct || b.total - a.total);

      return `<div class="coass-card">
        <div class="coass-card-head">
          <div>
            <h3>${duo('medal-badge', 22, 'coass-ico coass-ico-lg')} Ringkasan &amp; Analisis Sesi</h3>
            <small>${esc(ui.ukSessionLabel)}${ui.ukMode === 'exam' && elapsedSec ? ` · Waktu: ${fmtTimer(elapsedSec)}` : ''}</small>
          </div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-lobby">‹ Pilih Stase / Paket</button>
        </div>

        <div class="coass-uk-summary-hero">
          <div class="coass-uk-summary-score">${pct}%</div>
          <div>
            <div style="font-size:15px;font-weight:900">${pct >= 66 ? 'Lulus Batas UKMPPD (≥66%)! Mantap!' : 'Belum Capai 66% — Evaluasi Soal Salah & Stase Lemah'}</div>
            <div style="font-size:13px;color:var(--muted);margin-top:3px">Dijawab: <b>${answered.length}/${sList.length}</b> · Benar: <b style="color:#16a34a">${correct.length}</b> · Salah: <b style="color:#dc2626">${wrong.length}</b></div>
          </div>
        </div>

        <div class="coass-row-actions" style="margin:12px 0">
          ${wrong.length ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-retry-wrong">Ulangi ${wrong.length} Soal Salah Sesi Ini ›</button>` : ''}
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="lrn-uk-resume-session">Review Pembahasan Soal</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-lobby">Pilih Paket Lain</button>
        </div>

        ${deptBreakdown.length > 1 ? `<div class="coass-list-item" style="margin-bottom:10px">
          <div style="font-size:12.5px;font-weight:900;margin-bottom:8px">Peta Kekuatan &amp; Kelemahan per Stase (Urut Terlemah):</div>
          <div class="coass-uk-breakdown">
            ${deptBreakdown.map(d => `<div class="coass-uk-bd-row">
              <div class="coass-uk-bd-head">
                <b>${esc(d.dept)}</b>
                <span class="coass-badge ${d.pct >= 70 ? 'coass-badge-green' : (d.pct >= 50 ? 'coass-badge-amber' : 'coass-badge-red')}">${d.ok}/${d.answered || d.total} (${d.pct}%)</span>
              </div>
              <div class="coass-prog-track" style="height:6px;margin:4px 0 0"><div class="coass-prog-fill" style="width:${d.pct}%"></div></div>
            </div>`).join('')}
          </div>
        </div>` : ''}

        ${wrong.length ? `<div class="coass-list-item">
          <div style="font-size:12.5px;font-weight:900;margin-bottom:8px">Daftar Soal yang Masih Keliru (${wrong.length}) — Klik untuk Review atau Simpan ke Clinical Pearls:</div>
          <div style="display:grid;gap:8px">
            ${wrong.slice(0, 20).map(e => {
              const saved = Boolean(ui.ukSavedPearls[e.q.id]);
              return `<div class="coass-uk-optexp-row">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:3px;align-items:center">
                  <span class="coass-badge coass-badge-blue">#${e.i + 1} · ${esc(e.q.dept)}</span>
                  <small>Kunci: <b>${String.fromCharCode(65 + e.q.ans)}. ${esc(e.q.opts[e.q.ans] || '')}</b></small>
                </div>
                <div style="font-size:12.5px;margin-bottom:6px">${esc(e.q.q.slice(0, 155))}${e.q.q.length > 155 ? '…' : ''}</div>
                <div class="coass-row-actions">
                  <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-jump-review" data-idx="${e.i}">Buka Pembahasan ›</button>
                  <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-to-pearl" data-qid="${esc(e.q.id)}" ${saved ? 'disabled' : ''}>${saved ? 'Tersimpan di Pearls ✓' : '+ Simpan ke Pearls'}</button>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>` : ''}
      </div>`;
    }

    /* ── SCREEN 2: SESI LATIHAN / TRYOUT SOAL ───────────────────────────── */
    if (ui.ukScreen === 'session') {
      const list = getActiveSessionQuestions();
      const idx = Math.max(0, Math.min(ui.ukIdx, Math.max(0, list.length - 1)));
      const cur = list[idx];
      const curAnsRec = cur ? ui.ukSessionAnswers[cur.id] : null;
      const effectivePicked = ui.ukPicked !== null ? ui.ukPicked : (curAnsRec ? curAnsRec.picked : null);
      const isLiveExam = ui.ukMode === 'exam' && !ui.ukExamSubmitted;
      const showExplain = !isLiveExam && effectivePicked !== null;
      const sessVals = Object.values(ui.ukSessionAnswers);
      const sessOk = sessVals.filter(v => v.ok).length;
      const curProg = cur ? progMap[cur.id] : null;
      const curFlagged = cur ? isFlagged(progMap, cur.id) : false;
      const curPearlSaved = cur ? Boolean(ui.ukSavedPearls[cur.id]) : false;

      return `<div class="coass-card">
        <div class="coass-uk-sess-bar">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-lobby">‹ Pilih Stase</button>
          <div class="coass-uk-sess-meta">
            <b>${esc(ui.ukSessionLabel)}</b>
            <small>${isLiveExam ? `Mode Tryout CBT · Dijawab ${sessVals.length}/${list.length}` : `Sesi ini: Benar ${sessOk}/${sessVals.length}`} · Target Harian ${dailyDone}/10</small>
          </div>
          <div class="coass-row-actions">
            ${isLiveExam ? `<span class="coass-timer-big ${ui.ukTimerSec <= 60 ? 'is-urgent' : ''}" id="coassUkTimer">${fmtTimer(ui.ukTimerSec)}</span>` : ''}
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-nav-toggle">${ui.ukShowNav ? 'Tutup Peta' : `Peta (${sessVals.length}/${list.length})`}</button>
            <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="lrn-uk-finish">${isLiveExam ? 'Selesai & Nilai' : 'Ringkasan'}</button>
          </div>
        </div>

        <div class="coass-prog-track" style="margin-bottom:10px"><div class="coass-prog-fill" style="width:${list.length ? Math.round(((idx + 1) / list.length) * 100) : 0}%"></div></div>

        ${ui.ukShowNav ? `<div class="coass-uk-navmap" role="navigation" aria-label="Peta Nomor Soal">
          ${list.map((qItem, qi) => {
            const rec = ui.ukSessionAnswers[qItem.id];
            const flg = isFlagged(progMap, qItem.id);
            let cls = 'coass-uk-navcell';
            if (qi === idx) cls += ' is-cur';
            if (rec) cls += isLiveExam ? ' is-ans' : (rec.ok ? ' is-ok' : ' is-bad');
            if (flg) cls += ' is-flag';
            return `<button type="button" class="${cls}" data-coass-act="lrn-uk-goto" data-idx="${qi}">${qi + 1}</button>`;
          }).join('')}
        </div>` : ''}

        ${cur ? `<div class="coass-drill-card">
          <div class="coass-card-head" style="margin-bottom:8px">
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
              <span class="coass-badge coass-badge-blue">${esc(cur.dept)}</span>
              ${cur.skdi ? `<span class="coass-badge coass-badge-amber">SKDI ${esc(cur.skdi)}</span>` : '<span class="coass-badge">Vignette UKMPPD</span>'}
              ${cur.img ? '<span class="coass-badge coass-badge-green">Soal Bergambar</span>' : ''}
              ${curFlagged ? '<span class="coass-badge coass-badge-amber">★ Ditandai / Ragu</span>' : ''}
              ${!isLiveExam && curProg && typeof curProg.ok === 'boolean' ? `<span class="coass-badge ${curProg.ok ? 'coass-badge-green' : 'coass-badge-amber'}">${curProg.ok ? 'Sudah Benar ✓' : 'Perlu Ulang'}</span>` : ''}
            </div>
            <div class="coass-uk-jump-wrap">
              <button type="button" class="coass-study-chip ${curFlagged ? 'is-on' : ''}" data-coass-act="lrn-uk-flag" data-qid="${esc(cur.id)}" title="Tandai ragu / bookmark (tombol F)">${curFlagged ? '★ Ditandai' : '☆ Tandai'}</button>
              <small>Soal</small>
              <input type="number" min="1" max="${list.length}" class="coass-input coass-uk-jump" data-coass-input="lrn-uk-jump" value="${idx + 1}" aria-label="Lompat ke nomor soal">
              <small>/ ${list.length.toLocaleString('id-ID')}</small>
            </div>
          </div>
          <div class="coass-drill-q" style="margin-bottom:12px;font-size:14.2px;line-height:1.65">${esc(cur.q)}</div>
          ${cur.img ? `<figure class="coass-uk-figure">
            <button type="button" class="coass-uk-img-btn" data-coass-act="lrn-uk-zoom" data-src="${esc(cur.img)}" aria-label="Perbesar gambar klinis">
              <img class="coass-uk-img" src="${esc(cur.img)}" alt="Gambar klinis soal UKMPPD ${esc(cur.dept)}" loading="lazy">
              <span class="coass-uk-zoom-badge">Klik untuk perbesar</span>
            </button>
          </figure>` : ''}
          <div style="display:grid;gap:7px">
            ${cur.opts.map((opt, i) => {
              const picked = effectivePicked === i;
              const isAns = i === cur.ans;
              let cls = 'coass-uk-opt';
              if (showExplain) {
                if (isAns) cls += ' is-correct';
                else if (picked) cls += ' is-wrong';
              } else if (picked) {
                cls += ' is-picked';
              }
              return `<button type="button" class="${cls}" data-coass-act="lrn-uk-pick" data-idx="${i}" data-qid="${esc(cur.id)}" data-ans="${cur.ans}">
                <b>${String.fromCharCode(65 + i)}.</b> <span>${esc(opt)}</span>
              </button>`;
            }).join('')}
          </div>
          ${showExplain ? `<div class="coass-result-box" style="margin-top:12px">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;align-items:center">
              <b>${effectivePicked === cur.ans ? 'Benar!' : `Belum tepat (Kunci: ${String.fromCharCode(65 + cur.ans)})`} — Pembahasan Klinis</b>
              ${cur.ref ? `<span class="coass-badge coass-badge-green">✓ ${esc(cur.ref.slice(0, 72))}</span>` : ''}
            </div>
            ${cur.kw ? `<div class="coass-uk-kw"><b>Kata Kunci:</b> ${esc(cur.kw)}</div>` : ''}
            <div style="margin-top:6px;line-height:1.6">${esc(cur.exp)}</div>
            ${Array.isArray(cur.optExp) && cur.optExp.some((t, oi) => oi !== cur.ans && t) ? `<div class="coass-uk-optexp">
              <div class="coass-uk-optexp-title">Kenapa Opsi Lain Kurang Tepat:</div>
              ${cur.optExp.map((t, oi) => (oi !== cur.ans && t)
                ? `<div class="coass-uk-optexp-row"><b>${String.fromCharCode(65 + oi)}. ${esc(cur.opts[oi] || '')}:</b> ${esc(t)}</div>`
                : '').join('')}
            </div>` : ''}
            <div class="coass-row-actions" style="margin-top:10px">
              <button type="button" class="coass-study-chip ${curPearlSaved ? 'is-on-green' : ''}" data-coass-act="lrn-uk-to-pearl" data-qid="${esc(cur.id)}" ${curPearlSaved ? 'disabled' : ''}>${curPearlSaved ? '✓ Tersimpan di Clinical Pearls' : '+ Simpan ke Clinical Pearls (H+3)'}</button>
              <button type="button" class="coass-study-chip" data-coass-act="coass-jump-stase" data-target="mod09" data-dept="${esc(cur.dept)}">Pelajari Materi ${esc(cur.dept)} ›</button>
            </div>
          </div>` : `<div class="coass-uk-hint">${isLiveExam ? 'Mode Tryout CBT: kamu bisa mengganti jawaban sebelum klik <b>Selesai &amp; Nilai</b>. Tekan <b>1–5 / A–E</b> pilih, <b>F</b> tandai ragu, <b>N</b> peta soal.' : 'Tip: Tekan <b>1–5 / A–E</b> pilih cepat, <b>F</b> tandai soal, <b>N</b> peta soal, lalu <b>Enter / →</b> lanjut.'}</div>`}
          <div class="coass-row-actions" style="margin-top:12px">
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-nav" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>‹ Sebelumnya</button>
            ${idx + 1 < list.length
              ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-nav" data-dir="1">Soal Berikutnya ›</button>`
              : `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-finish">${isLiveExam ? 'Selesai &amp; Nilai Tryout ✓' : 'Lihat Ringkasan Sesi ✓'}</button>`}
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-lobby">Ganti Stase</button>
          </div>
        </div>` : `<div class="coass-list-item">Sesi kosong. <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-lobby">Kembali ke Pilih Stase</button></div>`}
        ${ui.ukZoomImg ? `<div class="coass-uk-lightbox" data-coass-act="lrn-uk-zoom-close" role="dialog" aria-modal="true" aria-label="Perbesar gambar klinis">
          <div class="coass-uk-lightbox-inner">
            <button type="button" class="coass-uk-lightbox-close" data-coass-act="lrn-uk-zoom-close" aria-label="Tutup">&times;</button>
            <img class="coass-uk-lightbox-img" src="${esc(ui.ukZoomImg)}" alt="Perbesaran gambar klinis UKMPPD">
            <div class="coass-uk-lightbox-cap">Klik di luar gambar atau tekan Esc untuk menutup</div>
          </div>
        </div>` : ''}
      </div>`;
    }

    /* ── SCREEN 1: LOBBY PILIH STASE & PAKET LATIHAN (DEFAULT) ─────────── */
    const customMatch = filterUkmppdPool({ dept: 'ALL', filter: ui.ukFilter, query: ui.ukQuery });
    const staseCards = STASE_19.filter(s => staseStats.has(s.dept));

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('medal-badge', 22, 'coass-ico coass-ico-lg')} Bank Soal UKMPPD</h3>
          <small>Pilih mode belajar atau tryout berwaktu · ${all.length.toLocaleString('id-ID')} soal terverifikasi (${totalImg} bergambar).</small>
        </div>
        <div class="coass-row-actions">
          ${daily.streak > 0 ? `<span class="coass-badge coass-badge-amber">${duo('xp-bolt', 13, 'coass-ico coass-ico-sm')} Streak ${daily.streak} Hari</span>` : ''}
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="lrn-open-cbt">Simulasi CBT Penuh ›</button>
        </div>
      </div>

      ${bankState.status === 'loading' ? `<div class="coass-list-item" style="margin-bottom:10px;font-size:12.5px">Memuat ribuan soal UKMPPD terverifikasi dari bank soal…</div>` : ''}

      <div class="coass-list-item" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;font-weight:800">
          <span>Target Harian (${dailyDone}/10 · Benar: ${daily.correctIds.length}) · Bank: ${totalDone.toLocaleString('id-ID')}/${all.length.toLocaleString('id-ID')} (${accPct}% akurat)${totalFlagged ? ` · ★ ${totalFlagged} ditandai` : ''}</span>
          <span class="coass-badge ${dailyDone >= 10 ? 'coass-badge-green' : 'coass-badge-amber'}">${dailyDone >= 10 ? 'Target Harian Tercapai ✓' : `Sisa ${Math.max(0, 10 - dailyDone)} soal`}</span>
        </div>
        <div class="coass-prog-track" style="margin-top:6px"><div class="coass-prog-fill" style="width:${dailyPct}%"></div></div>
      </div>

      <div class="coass-uk-section-title">Paket Latihan Cepat</div>
      <div class="coass-uk-quick-grid">
        <button type="button" class="coass-uk-quick-card is-brand" data-coass-act="lrn-uk-quick" data-preset="daily">
          <div class="coass-uk-quick-top">
            <span class="coass-badge coass-badge-green">10 Soal</span>
            <span class="coass-uk-quick-chev">›</span>
          </div>
          <b>Latihan Harian Cepat</b>
          <small>10 soal acak prioritas belum dikerjakan + pembahasan klinis langsung.</small>
        </button>

        <button type="button" class="coass-uk-quick-card is-sky" data-coass-act="lrn-uk-quick" data-preset="tryout50">
          <div class="coass-uk-quick-top">
            <span class="coass-badge coass-badge-blue">50 Soal · 50 Mnt</span>
            <span class="coass-uk-quick-chev">›</span>
          </div>
          <b>Tryout CBT Berwaktu</b>
          <small>Simulasi realistis 1 menit/soal lintas 19 stase + peta analitik kelemahan.</small>
        </button>

        <button type="button" class="coass-uk-quick-card is-amber" data-coass-act="lrn-uk-quick" data-preset="wrong" ${totalWrong ? '' : 'disabled'}>
          <div class="coass-uk-quick-top">
            <span class="coass-badge coass-badge-amber">${totalWrong} Soal</span>
            <span class="coass-uk-quick-chev">›</span>
          </div>
          <b>Ulangi Soal Salah</b>
          <small>${totalWrong ? 'Fokus perbaiki soal yang sebelumnya masih keliru.' : 'Belum ada soal salah — mulai latihan dulu!'}</small>
        </button>

        <button type="button" class="coass-uk-quick-card" data-coass-act="lrn-uk-quick" data-preset="img" ${totalImg ? '' : 'disabled'}>
          <div class="coass-uk-quick-top">
            <span class="coass-badge">${totalImg} Soal Visual</span>
            <span class="coass-uk-quick-chev">›</span>
          </div>
          <b>Khusus Soal Bergambar</b>
          <small>EKG 12-lead, Foto Toraks, USG/CT, Lesi Kulit, Fundus &amp; Parasitologi.</small>
        </button>
      </div>

      <div class="coass-uk-config-box">
        <div class="coass-uk-config-row">
          <span class="coass-uk-config-lbl">Mode Sesi:</span>
          <div class="coass-uk-filters">
            <button type="button" class="coass-pill-btn ${ui.ukMode === 'study' ? 'active' : ''}" data-coass-act="lrn-uk-mode" data-mode="study">Mode Belajar (Langsung Bahas)</button>
            <button type="button" class="coass-pill-btn ${ui.ukMode === 'exam' ? 'active' : ''}" data-coass-act="lrn-uk-mode" data-mode="exam">Mode Tryout CBT (Timer 1 mnt/soal)</button>
          </div>
        </div>
        <div class="coass-uk-config-row">
          <span class="coass-uk-config-lbl">Jumlah / Sesi:</span>
          <div class="coass-uk-filters">
            ${[10, 25, 50, 0].map(n => `<button type="button" class="coass-pill-btn ${ui.ukCount === n ? 'active' : ''}" data-coass-act="lrn-uk-count" data-count="${n}">${n === 0 ? 'Semua' : `${n} Soal`}</button>`).join('')}
          </div>
        </div>
        <div class="coass-uk-config-row">
          <span class="coass-uk-config-lbl">Filter &amp; Urutan:</span>
          <div class="coass-uk-filters">
            <button type="button" class="coass-pill-btn ${ui.ukFilter === 'all' ? 'active' : ''}" data-coass-act="lrn-uk-filter" data-filter="all">Semua</button>
            <button type="button" class="coass-pill-btn ${ui.ukFilter === 'todo' ? 'active' : ''}" data-coass-act="lrn-uk-filter" data-filter="todo">Belum</button>
            <button type="button" class="coass-pill-btn ${ui.ukFilter === 'wrong' ? 'active' : ''}" data-coass-act="lrn-uk-filter" data-filter="wrong">Salah (${totalWrong})</button>
            <button type="button" class="coass-pill-btn ${ui.ukFilter === 'flagged' ? 'active' : ''}" data-coass-act="lrn-uk-filter" data-filter="flagged">★ Ditandai (${totalFlagged})</button>
            <button type="button" class="coass-pill-btn ${ui.ukFilter === 'img' ? 'active' : ''}" data-coass-act="lrn-uk-filter" data-filter="img">Bergambar</button>
            <button type="button" class="coass-pill-btn ${ui.ukShuffle ? 'active' : ''}" data-coass-act="lrn-uk-shuffle">${ui.ukShuffle ? 'Acak ✓' : 'Berurutan'}</button>
          </div>
        </div>
        <div class="coass-uk-toolbar" style="margin-bottom:0">
          <input type="search" class="coass-input coass-uk-search" data-coass-input="lrn-uk-search" value="${esc(ui.ukQuery)}" placeholder="Cari topik/penyakit tertentu lalu mulai (mis. KAD, Preeklamsia, EKG, Visum)...">
          ${(ui.ukQuery.trim() || ui.ukFilter === 'flagged') ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-start-custom" ${customMatch.length ? '' : 'disabled'}>Mulai (${customMatch.length} Soal) ›</button>` : ''}
        </div>
      </div>

      <div class="coass-uk-section-title" style="margin-top:14px">Pilih Berdasarkan Stase (${staseCards.length} Stase)</div>
      <div class="coass-uk-stase-grid">
        ${staseCards.map(st => {
          const s = staseStats.get(st.dept);
          const donePct = s.total ? Math.round((s.done / s.total) * 100) : 0;
          const stAcc = s.done ? Math.round((s.ok / s.done) * 100) : 0;
          const isAct = st.dept === activeDept;
          const matchCnt = filterUkmppdPool({ dept: st.dept, filter: ui.ukFilter, query: ui.ukQuery }).length;
          return `<div class="coass-uk-stase-card ${isAct ? 'is-active-stase' : ''}">
            <div class="coass-uk-stase-head">
              <div>
                <div class="coass-uk-stase-name">${st.no}. ${esc(st.dept)}</div>
                <div class="coass-uk-stase-sub">${s.total} soal${s.img ? ` · ${s.img} bergambar` : ''}${s.done ? ` · ${s.done} dikerjakan (${stAcc}%)` : ''}</div>
              </div>
              ${isAct ? `<span class="coass-badge coass-badge-blue">${duo('xp-bolt', 12, 'coass-ico coass-ico-sm')} Aktif</span>` : ''}
            </div>
            <div class="coass-prog-track" style="height:6px;margin:7px 0 9px"><div class="coass-prog-fill" style="width:${donePct}%"></div></div>
            <div class="coass-row-actions">
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="lrn-uk-start-stase" data-dept="${esc(st.dept)}" ${matchCnt ? '' : 'disabled'}>Latihan (${ui.ukCount > 0 ? Math.min(ui.ukCount, matchCnt) : matchCnt}) ›</button>
              ${s.img ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-uk-start-stase-img" data-dept="${esc(st.dept)}">Bergambar (${s.img})</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  /* ── FEATURE 8: PETA ROTASI 19 STASE (48 SKS ROADMAP + NILAI KOMPONEN & COUNTDOWN) ── */
  const DEFAULT_GRADE_COMPONENTS = [
    { id: 'minicex', label: 'Mini-CEX', weight: 15 },
    { id: 'cbd', label: 'CBD / Diskusi Kasus', weight: 15 },
    { id: 'dops', label: 'DOPS / Prosedur', weight: 10 },
    { id: 'referat', label: 'Referat / Jurnal', weight: 15 },
    { id: 'lapkas', label: 'Lapkas & Visite', weight: 15 },
    { id: 'ujian', label: 'Ujian Kasus & Lisan', weight: 30 }
  ];

  function scoreToLetter(score) {
    if (!Number.isFinite(score)) return '';
    if (score >= 80) return 'A';
    if (score >= 75) return 'AB';
    if (score >= 70) return 'B';
    if (score >= 65) return 'BC';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'E';
  }

  function letterToGpa(letter) {
    const k = String(letter || '').trim().toUpperCase().split(/[\s(]/)[0];
    const map = { A: 4.0, 'A-': 3.7, AB: 3.5, 'B+': 3.3, B: 3.0, BC: 2.5, C: 2.0, D: 1.0, E: 0 };
    if (Object.prototype.hasOwnProperty.call(map, k)) return map[k];
    const num = Number(String(letter || '').replace(',', '.'));
    if (Number.isFinite(num) && num >= 0 && num <= 100) return map[scoreToLetter(num)] ?? null;
    return null;
  }

  function resolveRowComponents(row) {
    const saved = Array.isArray(row?.component_grades) ? row.component_grades : [];
    const byId = new Map(saved.map(c => [String(c?.id || ''), c]));
    return DEFAULT_GRADE_COMPONENTS.map(def => {
      const hit = byId.get(def.id);
      return {
        id: def.id,
        label: hit?.label || def.label,
        weight: hit && Number.isFinite(Number(hit.weight)) ? Number(hit.weight) : def.weight,
        score: (hit && hit.score !== null && hit.score !== '' && Number.isFinite(Number(hit.score))) ? Number(hit.score) : ''
      };
    });
  }

  function summarizeComponentGrades(components) {
    const list = Array.isArray(components) ? components : [];
    const scored = list.filter(c => c && c.score !== '' && c.score !== null && c.score !== undefined && Number.isFinite(Number(c.score)));
    if (!scored.length) return null;
    const sumW = scored.reduce((s, c) => s + (Number(c.weight) > 0 ? Number(c.weight) : 0), 0);
    const totalW = list.reduce((s, c) => s + (Number(c.weight) > 0 ? Number(c.weight) : 0), 0);
    const avg = sumW > 0
      ? scored.reduce((s, c) => s + Number(c.score) * Number(c.weight), 0) / sumW
      : scored.reduce((s, c) => s + Number(c.score), 0) / scored.length;
    const rounded = Math.round(avg * 10) / 10;
    const letter = scoreToLetter(rounded);
    return {
      filled: scored.length,
      total: list.length || DEFAULT_GRADE_COMPONENTS.length,
      weightUsed: Math.round(sumW),
      totalWeight: Math.round(totalW || 100),
      score: rounded,
      letter,
      gpa: letterToGpa(letter)
    };
  }

  function getExamDaysLeft(examDateStr) {
    if (!examDateStr) return null;
    const iso = String(examDateStr).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const today = new Date();
    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const targetUtc = Date.parse(`${iso}T00:00:00Z`);
    if (!Number.isFinite(targetUtc)) return null;
    return Math.round((targetUtc - todayUtc) / 86_400_000);
  }

  function getNearestExam(rotations, activeRoom) {
    const list = Array.isArray(rotations) ? rotations : [];
    const candidates = [];
    for (const r of list) {
      if (!r || r.status === 'completed' || !r.exam_date) continue;
      const daysLeft = getExamDaysLeft(r.exam_date);
      if (daysLeft === null || daysLeft < -1) continue;
      const compSum = summarizeComponentGrades(r.component_grades);
      candidates.push({
        dept: normDept(r.department),
        hospitalName: r.hospital_name || '',
        examDate: String(r.exam_date).slice(0, 10),
        examTitle: r.exam_title || 'Ujian Stase',
        targetGrade: r.target_grade || 'A',
        daysLeft,
        gradeSummary: compSum
      });
    }
    candidates.sort((a, b) => a.daysLeft - b.daysLeft);
    if (candidates.length) return candidates[0];
    if (activeRoom?.department) {
      const dept = normDept(activeRoom.department);
      const match = list.find(r => normDept(r.department) === dept);
      return {
        dept,
        hospitalName: match?.hospital_name || activeRoom.hospital_name || '',
        examDate: '',
        examTitle: 'Belum atur tanggal ujian',
        targetGrade: match?.target_grade || 'A',
        daysLeft: null,
        gradeSummary: summarizeComponentGrades(match?.component_grades)
      };
    }
    return null;
  }

  function renderRoadmapView(ctx) {
    const saved = ctx.coassRotations || [];
    const byDept = new Map();
    for (const r of saved) {
      const key = normDept(r.department);
      if (!byDept.has(key) || (r.updated_at && String(r.updated_at) > String(byDept.get(key)?.updated_at || ''))) {
        byDept.set(key, r);
      }
    }
    const activeRoomDept = ctx.activeRoom?.department ? normDept(ctx.activeRoom.department) : '';
    const completedList = STASE_19.filter(s => byDept.get(s.dept)?.status === 'completed');
    const completedCnt = completedList.length;
    const completedSks = completedList.reduce((sum, s) => sum + s.sks, 0);
    const activeCnt = STASE_19.filter(s => {
      const st = byDept.get(s.dept)?.status;
      return st === 'active' || (!st && activeRoomDept === s.dept);
    }).length;
    const pct = Math.round((completedCnt / STASE_19.length) * 100);

    // Cumulative Profesi GPA weighted by SKS across graded rotations
    let gpaNum = 0, gpaSks = 0;
    for (const st of STASE_19) {
      const row = byDept.get(st.dept);
      if (!row) continue;
      const compSum = summarizeComponentGrades(row.component_grades);
      const pts = row.grade ? letterToGpa(row.grade) : (compSum ? compSum.gpa : null);
      if (pts !== null && (row.status === 'completed' || compSum)) {
        gpaNum += pts * st.sks;
        gpaSks += st.sks;
      }
    }
    const profesiGpa = gpaSks > 0 ? (gpaNum / gpaSks).toFixed(2) : null;
    const nearestExam = getNearestExam(saved, ctx.activeRoom);

    const editMeta = ui.editRotDept ? STASE_19.find(s => s.dept === normDept(ui.editRotDept)) : null;
    const editRow = editMeta ? byDept.get(editMeta.dept) : null;
    const editComps = editMeta ? resolveRowComponents(editRow) : [];
    const editCompSum = editMeta ? summarizeComponentGrades(editComps) : null;
    const prepMeta = ui.prepH7Dept ? STASE_19.find(s => s.dept === normDept(ui.prepH7Dept)) : null;

    let prepHtml = '';
    if (prepMeta) {
      const s26 = window.CLINED_COASS_SKDI_2026?.getStase?.(prepMeta.dept);
      const glItems = (window.CLINED_COASS_GUIDELINES?.ITEMS || []).filter(g => g.dept === prepMeta.dept).slice(0, 4);
      const topDis = (s26?.diseasesTuntas || []).slice(0, 8);
      prepHtml = `<div class="coass-list-item" style="margin-bottom:12px;border-color:var(--sky,#1cb0f6)">
        <div class="coass-card-head" style="margin-bottom:6px">
          <div>${duo('compass-radar', 18, 'coass-ico')} <b>Starter Pack Persiapan H-7 — #${prepMeta.no} ${esc(prepMeta.dept)} (${prepMeta.sks} SKS)</b></div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-prep-close">Tutup</button>
        </div>
        <div style="font-size:12.5px;margin-bottom:6px"><b>Top Kompetensi / SKDI 4A Wajib Kuasai:</b> ${topDis.length ? topDis.map(d => `<span class="coass-badge coass-badge-green" style="margin:2px">${esc(d)}</span>`).join('') : 'Lihat katalog SKDI 2026'}</div>
        <div style="font-size:12.5px;margin-bottom:6px"><b>5 Obat / Skill Kunci Stase:</b> ${prepMeta.topDrugs.map(d => `<span class="coass-badge coass-badge-blue" style="margin:2px">${esc(d)}</span>`).join('')}</div>
        ${glItems.length ? `<div style="font-size:12.5px;margin-bottom:8px"><b>Guideline Prioritas:</b> ${glItems.map(g => `${esc(g.title)} (${esc(g.org)} ${esc(g.year)})`).join(' · ')}</div>` : ''}
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="coass-jump-stase" data-target="mod09" data-dept="${esc(prepMeta.dept)}">Panduan Kasus ›</button>
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="coass-jump-stase" data-target="guidelines" data-dept="${esc(prepMeta.dept)}">PDF Guideline ›</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="coass-jump-stase" data-target="ukmppd" data-dept="${esc(prepMeta.dept)}">Soal UKMPPD ›</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="coass-jump-stase" data-target="drill" data-dept="${esc(prepMeta.dept)}">Flash-Drill ›</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="aplus">Buku Aplusan ›</button>
        </div>
      </div>`;
    }

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('compass-radar', 22, 'coass-ico coass-ico-lg')} Peta Rotasi 19 Stase Profesi (${TOTAL_SKS} SKS)</h3>
          <small>Lacak status lulus, SKS, countdown ujian stase, rekap nilai komponen (Mini-CEX, CBD, DOPS, Referat, Ujian), &amp; IPK profesi.</small>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          ${profesiGpa ? `<span class="coass-badge coass-badge-blue">IPK Profesi: ${esc(profesiGpa)}</span>` : ''}
          <span class="coass-badge coass-badge-green">${completedCnt}/19 Stase · ${completedSks}/${TOTAL_SKS} SKS</span>
        </div>
      </div>

      <div class="coass-list-item" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:12.5px;font-weight:800">
          <span>Lulus: ${completedCnt} · Berjalan: ${activeCnt} · Belum: ${Math.max(0, STASE_19.length - completedCnt - activeCnt)}</span>
          <span>${nearestExam && nearestExam.daysLeft !== null
            ? `<b style="color:${nearestExam.daysLeft <= 3 ? '#dc2626' : (nearestExam.daysLeft <= 7 ? '#d97706' : '#0284c7')}">H-${nearestExam.daysLeft} ${esc(nearestExam.dept)}</b> · `
            : ''}${pct}% (${completedSks}/${TOTAL_SKS} SKS)</span>
        </div>
        <div class="coass-prog-track" style="margin-top:6px"><div class="coass-prog-fill" style="width:${pct}%"></div></div>
      </div>

      ${prepHtml}

      ${editMeta ? `<form class="coass-list-item coass-grade-editor" data-coass-submit="rotation-save" style="margin-bottom:12px">
        <div class="coass-card-head" style="margin-bottom:6px">
          <div>
            <b>Atur Stase &amp; Nilai Komponen — #${editMeta.no} ${esc(editMeta.dept)} (${editMeta.sks} SKS)</b>
            <small style="display:block;color:var(--muted)">Isi tanggal ujian untuk countdown otomatis di Beranda + nilai komponen untuk proyeksi nilai akhir.</small>
          </div>
          ${editCompSum ? `<span class="coass-badge coass-badge-green">Proyeksi: ${editCompSum.score} (${esc(editCompSum.letter)})</span>` : ''}
        </div>
        <input type="hidden" name="department" value="${esc(editMeta.dept)}">
        <div class="coass-grid-3" style="margin-top:8px">
          <div class="coass-field"><label>Status</label>
            <select name="status" class="coass-select">
              ${[['upcoming', 'Belum Lulus / Akan Datang'], ['active', 'Sedang Berjalan'], ['completed', 'Lulus / Selesai']].map(([v, l]) => `<option value="${v}" ${(editRow?.status || 'upcoming') === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Rumah Sakit Jejaring</label><input name="hospitalName" class="coass-input" value="${esc(editRow?.hospital_name || '')}" placeholder="RSJI Klender / RSUD Pasar Rebo"></div>
          <div class="coass-field"><label>Target Nilai</label>
            <select name="targetGrade" class="coass-select">
              ${['A', 'AB', 'B'].map(g => `<option value="${g}" ${(editRow?.target_grade || 'A') === g ? 'selected' : ''}>Target ${g}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Tanggal Mulai</label><input name="startDate" type="date" class="coass-input" value="${esc(String(editRow?.start_date || '').slice(0, 10))}"></div>
          <div class="coass-field"><label>Tanggal Ujian Stase</label><input name="examDate" type="date" class="coass-input" value="${esc(String(editRow?.exam_date || '').slice(0, 10))}"></div>
          <div class="coass-field"><label>Keterangan Ujian (opsional)</label><input name="examTitle" class="coass-input" value="${esc(editRow?.exam_title || '')}" placeholder="Ujian Kasus &amp; Lisan DPJP"></div>
        </div>

        <div class="coass-comp-box">
          <div class="coass-comp-head">
            <b>Rekap Nilai Komponen Stase (0–100)</b>
            <small>Kosongkan yang belum keluar · Nilai akhir otomatis dihitung tertimbang bobot.</small>
          </div>
          <div class="coass-comp-grid">
            ${editComps.map(c => `<div class="coass-comp-row">
              <span class="coass-comp-lbl">${esc(c.label)}</span>
              <input type="hidden" name="comp_label_${esc(c.id)}" value="${esc(c.label)}">
              <div class="coass-comp-inputs">
                <label class="coass-comp-mini"><span>Bobot%</span><input name="comp_weight_${esc(c.id)}" type="number" min="0" max="100" step="1" class="coass-input" value="${esc(c.weight)}"></label>
                <label class="coass-comp-mini"><span>Nilai</span><input name="comp_score_${esc(c.id)}" type="number" min="0" max="100" step="0.5" class="coass-input" value="${esc(c.score)}" placeholder="—"></label>
              </div>
            </div>`).join('')}
          </div>
        </div>

        <div class="coass-grid-2" style="margin-top:8px">
          <div class="coass-field"><label>Override Nilai Akhir (kosongkan = hitung otomatis)</label><input name="grade" class="coass-input" value="${esc(editRow?.grade || '')}" placeholder="Otomatis dari komponen (mis. A / 86.5)"></div>
          <div class="coass-field"><label>Refleksi / Pelajaran Utama</label><input name="reflection" class="coass-input" value="${esc(editRow?.reflection || '')}" placeholder="Catatan penting dari stase ini..."></div>
        </div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">${duo('save-disk', 14, 'coass-ico coass-ico-sm')} Simpan Progres &amp; Nilai</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-rot-cancel">Batal</button>
        </div>
      </form>` : ''}

      <div class="coass-grid-2">
        ${STASE_19.map(st => {
          const row = byDept.get(st.dept);
          const status = row?.status || (activeRoomDept === st.dept ? 'active' : 'upcoming');
          const badge = status === 'completed' ? '<span class="coass-badge coass-badge-green">Lulus</span>'
            : (status === 'active' ? '<span class="coass-badge coass-badge-blue">Berjalan</span>' : '<span class="coass-badge coass-badge-slate">Belum</span>');
          const daysLeft = (row?.exam_date && status !== 'completed') ? getExamDaysLeft(row.exam_date) : null;
          const countdown = daysLeft === null ? ''
            : (daysLeft === 0 ? 'Ujian HARI INI!' : (daysLeft > 0 ? `H-${daysLeft} Ujian` : 'Lewat jadwal ujian'));
          const cdColor = daysLeft !== null && daysLeft <= 3 ? '#dc2626' : '#d97706';
          const compList = Array.isArray(row?.component_grades) ? row.component_grades : [];
          const scoredChips = compList.filter(c => c && c.score !== null && c.score !== '' && Number.isFinite(Number(c.score)));
          const compSum = summarizeComponentGrades(compList);
          return `<div class="coass-list-item" style="margin:0">
            <div class="coass-card-head" style="margin-bottom:4px">
              <div><b>${st.no}. ${esc(st.dept)}</b> <span class="coass-badge">${st.sks} SKS · ${esc(st.type)}</span></div>
              ${badge}
            </div>
            <div style="font-size:12px;color:var(--muted)">
              ${row?.hospital_name ? `${esc(row.hospital_name)}` : 'Belum pilih RS'}
              ${row?.grade ? ` · Nilai: <b>${esc(row.grade)}</b>` : (compSum ? ` · Proyeksi: <b>${compSum.score} (${esc(compSum.letter)})</b>` : '')}
              ${countdown ? ` · <b style="color:${cdColor}">${esc(countdown)}</b>` : ''}
            </div>
            ${scoredChips.length ? `<div class="coass-comp-pills">${scoredChips.map(c => `<span class="coass-comp-pill">${esc(c.label.split(' ')[0])} <b>${esc(c.score)}</b></span>`).join('')}</div>` : ''}
            ${row?.reflection ? `<div style="font-size:11.5px;margin-top:4px;font-style:italic">"${esc(row.reflection)}"</div>` : ''}
            <div class="coass-row-actions" style="margin-top:8px">
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="lrn-rot-edit" data-dept="${esc(st.dept)}">Atur &amp; Nilai</button>
              <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="lrn-prep-open" data-dept="${esc(st.dept)}">Persiapan H-7</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  /* ── LEARNING PULSE SUMMARY (FOR BERANDA CO-ASS) ────────────────────── */
  function getLearningPulse(ctx = {}) {
    const daily = readDailyStats();
    const progMap = readBankProg().items || {};
    const all = getAllUkmppdQuestions();
    let ukDone = 0, ukOk = 0, ukWrong = 0, ukFlagged = 0;
    const deptAcc = new Map();
    for (const v of all) {
      const p = progMap[v.id];
      if (!p) continue;
      if (p.flagged) ukFlagged++;
      if (typeof p.ok === 'boolean') {
        ukDone++;
        if (p.ok) ukOk++; else ukWrong++;
        const d = deptAcc.get(v.dept) || { dept: v.dept, done: 0, ok: 0 };
        d.done++;
        if (p.ok) d.ok++;
        deptAcc.set(v.dept, d);
      }
    }
    const weakestStase = [...deptAcc.values()]
      .filter(d => d.done >= 3)
      .map(d => ({ ...d, pct: Math.round((d.ok / d.done) * 100) }))
      .sort((a, b) => a.pct - b.pct || b.done - a.done)[0] || null;

    const pearls = Array.isArray(ctx.clinicalPearls) ? ctx.clinicalPearls : [];
    const nowMs = Date.now();
    const pearlsDue = pearls.filter(p => Date.parse(p.next_review_at || 0) <= nowMs && Number(p.review_stage || 0) < 4).length;

    let casesDone = 0, glDone = 0;
    try {
      const m = JSON.parse(localStorage.getItem('clined_coass_study_mastery_v1') || '{}');
      casesDone = Object.values(m?.cases || {}).filter(Boolean).length;
      glDone = Object.values(m?.gl || {}).filter(Boolean).length;
    } catch {}

    const drillStats = window.CLINED_COASS_ROTATION?.getDrillSummary?.() || { mastered: 0, total: 57 };
    const penunjangStats = window.CLINED_COASS_CLINICAL_UI?.getPenunjangSummary?.() || { mastered: 0, total: 22 };
    const osceCount = window.CLINED_COASS_CLINICAL_UI?.getOsceHistoryCount?.() || 0;

    let focusAction = {
      title: `Kejar Target Harian UKMPPD (${daily.doneIds.length}/10 soal)`,
      cta: 'Mulai 10 Soal ›',
      act: 'pulse-daily-uk'
    };
    if (pearlsDue > 0) {
      focusAction = {
        title: `${pearlsDue} Clinical Pearls jatuh tempo review hari ini`,
        cta: 'Review Pearls ›',
        act: 'go',
        view: 'pearls'
      };
    } else if (ukWrong >= 3) {
      focusAction = {
        title: `Perbaiki ${ukWrong} soal UKMPPD yang masih salah`,
        cta: 'Ulangi Salah ›',
        act: 'pulse-wrong-uk'
      };
    } else if (weakestStase && weakestStase.pct < 70) {
      focusAction = {
        title: `Perkuat ${weakestStase.dept} (akurasi ${weakestStase.pct}%)`,
        cta: 'Latihan Stase ›',
        act: 'coass-jump-stase',
        target: 'ukmppd',
        dept: weakestStase.dept
      };
    } else if (daily.doneIds.length >= 10) {
      focusAction = {
        title: 'Target harian tercapai! Uji hafalan cepat di Flash-Drill',
        cta: 'Buka Flash-Drill ›',
        act: 'go',
        view: 'drill'
      };
    }

    return {
      dailyDone: daily.doneIds.length,
      dailyCorrect: daily.correctIds.length,
      streak: daily.streak || 0,
      ukDone,
      ukOk,
      ukWrong,
      ukFlagged,
      ukAcc: ukDone ? Math.round((ukOk / ukDone) * 100) : 0,
      pearlsTotal: pearls.length,
      pearlsDue,
      casesDone,
      casesTotal: (window.CLINED_COASS_CLINICAL?.TOPICS || []).length || 144,
      glDone,
      glTotal: (window.CLINED_COASS_GUIDELINES?.ITEMS || []).length || 99,
      drillMastered: drillStats.mastered,
      drillTotal: drillStats.total,
      penunjangMastered: penunjangStats.mastered,
      penunjangTotal: penunjangStats.total,
      osceCount,
      weakestStase,
      focusAction
    };
  }

  function handleAction(act, btn, rerender) {
    if (act === 'lrn-pearl-toggle') { ui.showPearlForm = !ui.showPearlForm; rerender(); return true; }
    if (act === 'lrn-pearl-tab') { ui.pearlTab = btn.dataset.tab === 'all' ? 'all' : 'due'; rerender(); return true; }
    if (act === 'lrn-pearl-dept') { ui.pearlDept = btn.dataset.dept || 'ALL'; rerender(); return true; }
    if (act === 'lrn-pearl-reveal') { ui.revealedPearls[btn.dataset.id] = true; rerender(); return true; }
    if (act === 'lrn-uk-lobby') { stopUkTimer(); ui.ukScreen = 'lobby'; ui.ukZoomImg = null; ui.ukShowNav = false; window.scrollTo?.(0, 0); rerender(); return true; }
    if (act === 'lrn-uk-finish') { stopUkTimer(); ui.ukExamSubmitted = true; ui.ukScreen = 'summary'; ui.ukZoomImg = null; ui.ukShowNav = false; window.scrollTo?.(0, 0); rerender(); return true; }
    if (act === 'lrn-uk-resume-session') { ui.ukScreen = 'session'; ui.ukPicked = null; rerender(); return true; }
    if (act === 'lrn-uk-jump-review') {
      ui.ukExamSubmitted = true;
      ui.ukIdx = Math.max(0, Number(btn.dataset.idx || 0));
      ui.ukPicked = null;
      ui.ukScreen = 'session';
      window.scrollTo?.(0, 0);
      rerender();
      return true;
    }
    if (act === 'lrn-uk-nav-toggle') { ui.ukShowNav = !ui.ukShowNav; rerender(); return true; }
    if (act === 'lrn-uk-goto') {
      const list = getActiveSessionQuestions();
      ui.ukIdx = Math.max(0, Math.min(list.length - 1, Number(btn.dataset.idx || 0)));
      ui.ukPicked = null;
      ui.ukZoomImg = null;
      ui.ukShowNav = false;
      rerender();
      return true;
    }
    if (act === 'lrn-uk-mode') { ui.ukMode = btn.dataset.mode === 'exam' ? 'exam' : 'study'; rerender(); return true; }
    if (act === 'lrn-uk-count') { ui.ukCount = Number(btn.dataset.count || 0); rerender(); return true; }
    if (act === 'lrn-uk-filter') { ui.ukFilter = btn.dataset.filter || 'all'; rerender(); return true; }
    if (act === 'lrn-uk-shuffle') { ui.ukShuffle = !ui.ukShuffle; rerender(); return true; }
    if (act === 'lrn-uk-zoom') { ui.ukZoomImg = btn.dataset.src || null; rerender(); return true; }
    if (act === 'lrn-uk-zoom-close') { ui.ukZoomImg = null; rerender(); return true; }
    if (act === 'lrn-uk-flag') {
      const qid = btn.dataset.qid;
      if (qid) {
        const flagged = toggleUkFlag(qid);
        window.showToast?.(flagged ? 'Soal ditandai (bookmark/ragu)!' : 'Tanda soal dihapus.');
        rerender();
      }
      return true;
    }
    if (act === 'lrn-uk-quick') {
      const p = btn.dataset.preset;
      if (p === 'daily') {
        const todo = filterUkmppdPool({ dept: 'ALL', filter: 'todo' });
        startUkmppdSession({ dept: 'ALL', filter: todo.length >= 10 ? 'todo' : 'all', count: 10, shuffle: true, mode: 'study', label: 'Latihan Harian · 10 Soal Acak', rerender });
      } else if (p === 'img') {
        const cnt = ui.ukCount > 0 ? ui.ukCount : 0;
        startUkmppdSession({ dept: 'ALL', filter: 'img', count: cnt, shuffle: ui.ukShuffle, mode: ui.ukMode, label: `Khusus Soal Bergambar · ${cnt ? `${cnt} Soal` : 'Semua'}`, rerender });
      } else if (p === 'wrong') {
        startUkmppdSession({ dept: 'ALL', filter: 'wrong', count: 0, shuffle: true, mode: 'study', label: 'Ulangi Soal Salah', rerender });
      } else if (p === 'tryout50') {
        startUkmppdSession({ dept: 'ALL', filter: 'all', count: 50, shuffle: true, mode: 'exam', label: 'Tryout CBT UKMPPD · 50 Soal (50 Mnt)', rerender });
      }
      rerender();
      return true;
    }
    if (act === 'lrn-uk-start-custom') {
      const lbl = ui.ukQuery.trim()
        ? `Pencarian "${ui.ukQuery.trim()}"`
        : (ui.ukFilter === 'flagged' ? 'Soal Ditandai (Bookmark)' : 'Latihan Kustom');
      startUkmppdSession({ dept: 'ALL', filter: ui.ukFilter, query: ui.ukQuery, count: ui.ukCount, shuffle: ui.ukShuffle, mode: ui.ukMode, label: lbl, rerender });
      rerender();
      return true;
    }
    if (act === 'lrn-uk-start-stase') {
      const d = btn.dataset.dept || 'ALL';
      const cnt = ui.ukCount;
      startUkmppdSession({ dept: d, filter: ui.ukFilter, query: ui.ukQuery, count: cnt, shuffle: ui.ukShuffle, mode: ui.ukMode, label: `${d} · ${cnt ? `${cnt} Soal` : 'Semua Soal'}`, rerender });
      rerender();
      return true;
    }
    if (act === 'lrn-uk-start-stase-img') {
      const d = btn.dataset.dept || 'ALL';
      startUkmppdSession({ dept: d, filter: 'img', count: 0, shuffle: ui.ukShuffle, mode: 'study', label: `${d} · Khusus Bergambar`, rerender });
      rerender();
      return true;
    }
    if (act === 'lrn-uk-retry-wrong') {
      const wrongIds = ui.ukSessionIds.filter(id => ui.ukSessionAnswers[id] && !ui.ukSessionAnswers[id].ok);
      startUkmppdSession({ explicitIds: wrongIds, mode: 'study', label: `Ulangi ${wrongIds.length} Soal Salah Sesi Ini`, rerender });
      rerender();
      return true;
    }
    if (act === 'lrn-uk-pick') {
      const picked = Number(btn.dataset.idx);
      const ans = Number(btn.dataset.ans);
      const qid = btn.dataset.qid;
      const isLiveExam = ui.ukMode === 'exam' && !ui.ukExamSubmitted;
      if (!isLiveExam && (ui.ukPicked !== null || (qid && ui.ukSessionAnswers[qid]))) return true;
      recordUkAnswer(qid, picked, ans);
      rerender();
      return true;
    }
    if (act === 'lrn-uk-nav') {
      const list = getActiveSessionQuestions();
      const dir = Number(btn.dataset.dir || 1);
      ui.ukIdx = Math.max(0, Math.min(list.length - 1, ui.ukIdx + dir));
      ui.ukPicked = null;
      ui.ukZoomImg = null;
      rerender();
      return true;
    }
    if (act === 'lrn-open-cbt') {
      stopUkTimer();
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

  let searchTimer = 0;
  function handleInput(el, rerender) {
    if (!el || !el.dataset) return false;
    if (el.dataset.coassInput === 'lrn-pearl-search') {
      ui.pearlQuery = el.value || '';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        const pos = el.selectionStart;
        rerender();
        const nextEl = document.querySelector('[data-coass-input="lrn-pearl-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
      }, 140);
      return true;
    }
    if (el.dataset.coassInput === 'lrn-uk-search') {
      ui.ukQuery = el.value || '';
      ui.ukIdx = 0;
      ui.ukPicked = null;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        const pos = el.selectionStart;
        rerender();
        const nextEl = document.querySelector('[data-coass-input="lrn-uk-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
      }, 140);
      return true;
    }
    if (el.dataset.coassInput === 'lrn-uk-jump') {
      const n = parseInt(el.value, 10);
      const list = getActiveSessionQuestions();
      if (Number.isFinite(n) && n >= 1 && n <= list.length) {
        ui.ukIdx = n - 1;
        ui.ukPicked = null;
        ui.ukZoomImg = null;
        rerender();
      }
      return true;
    }
    return false;
  }

  function handleKeydown(e, rerender) {
    if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (ui.ukScreen !== 'session') return false;
    if (e.key === 'Escape') {
      if (ui.ukZoomImg) { e.preventDefault(); ui.ukZoomImg = null; rerender(); return true; }
      if (ui.ukShowNav) { e.preventDefault(); ui.ukShowNav = false; rerender(); return true; }
      return false;
    }
    const list = getActiveSessionQuestions();
    if (!list.length) return false;
    const idx = Math.max(0, Math.min(ui.ukIdx, list.length - 1));
    const cur = list[idx];
    if (!cur) return false;
    const isLiveExam = ui.ukMode === 'exam' && !ui.ukExamSubmitted;
    const alreadyPicked = ui.ukPicked !== null || Boolean(ui.ukSessionAnswers[cur.id]);
    const kLower = String(e.key || '').toLowerCase();
    if (kLower === 'f') {
      e.preventDefault();
      toggleUkFlag(cur.id);
      rerender();
      return true;
    }
    if (kLower === 'n') {
      e.preventDefault();
      ui.ukShowNav = !ui.ukShowNav;
      rerender();
      return true;
    }
    let optIdx = -1;
    if (/^[1-5]$/.test(e.key)) optIdx = Number(e.key) - 1;
    else if (/^[a-e]$/.test(kLower)) optIdx = kLower.charCodeAt(0) - 97;
    if (optIdx >= 0 && optIdx < cur.opts.length && (isLiveExam || !alreadyPicked)) {
      e.preventDefault();
      recordUkAnswer(cur.id, optIdx, cur.ans);
      rerender();
      return true;
    }
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && (isLiveExam || alreadyPicked))) {
      e.preventDefault();
      if (idx + 1 < list.length) {
        ui.ukIdx = idx + 1;
        ui.ukPicked = null;
        ui.ukZoomImg = null;
      } else {
        stopUkTimer();
        ui.ukExamSubmitted = true;
        ui.ukScreen = 'summary';
      }
      rerender();
      return true;
    }
    if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      ui.ukIdx = idx - 1;
      ui.ukPicked = null;
      ui.ukZoomImg = null;
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_LEARNING = {
    STASE_19,
    STASE_13: STASE_19,
    TOTAL_SKS,
    UKMPPD_VIGNETTES,
    getAllUkmppdQuestions,
    ensureBankLoaded,
    getLearningPulse,
    startUkmppdSession,
    findQuestionById(qid) {
      return getAllUkmppdQuestions().find(q => String(q.id) === String(qid)) || null;
    },
    markPearlSaved(qid) {
      if (qid) ui.ukSavedPearls[qid] = true;
    },
    stopTimers() {
      stopUkTimer();
    },
    openUkmppdLobby() {
      stopUkTimer();
      ui.ukScreen = 'lobby';
      ui.ukZoomImg = null;
      ui.ukShowNav = false;
    },
    openUkmppdForDept(dept, rerender) {
      const target = normDept(dept || 'ALL');
      ensureBankLoaded(() => {
        startUkmppdSession({ dept: target, filter: 'all', count: 25, shuffle: true, mode: 'study', label: `${target} · 25 Soal`, rerender });
        if (typeof rerender === 'function') rerender();
      });
      startUkmppdSession({ dept: target, filter: 'all', count: 25, shuffle: true, mode: 'study', label: `${target} · Latihan Stase`, rerender });
    },
    closeForm(which) {
      if (which === 'pearl') ui.showPearlForm = false;
      if (which === 'rot') ui.editRotDept = null;
    },
    openRotEditor(dept) {
      ui.editRotDept = dept ? normDept(dept) : null;
      ui.prepH7Dept = null;
    },
    DEFAULT_GRADE_COMPONENTS,
    summarizeComponentGrades,
    getNearestExam,
    buildStatusDocHtml,
    downloadStatusDoc,
    renderPearlsView,
    renderUkmppdBridgeView,
    renderRoadmapView,
    handleAction,
    handleInput,
    handleKeydown
  };
})();
