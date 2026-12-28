/* CLINED Goes to Co-Ass · Buku Saku Resep Cepat 110+ Penyakit SKDI 4A (Bedside Poli & IGD)
   Dilengkapi:
   - Pencarian instan per diagnosis / keluhan / obat (mis. "ISK bumil", "OMA anak", "CAP", "tifoid", "skabies")
   - Filter Stase & Mode Pasien (Semua, Dewasa, Anak + Auto-Hitung mg/kg → mL Sirup, Ibu Hamil, CKD/eGFR <30)
   - Format Resep Resmi R/ siap salin (generik, sediaan, signa, jumlah, alternatif alergi)
   - Status keamanan Ibu Hamil & Penyesuaian Ginjal (CKD) berdasarkan PPK IDI / PAPDI / IDAI / POGI / WHO / CDC 2024–2026.
   Strict CSP: ZERO inline event handlers. Zero raw OS emojis. 100% Offline-Ready. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const DEPTS = [
    'Semua', 'Respirasi & THT', 'Gastro & Hepar', 'Kardio & Metabolik',
    'Ginjal & Obgyn', 'Infeksi Tropis', 'Anak (IKA)', 'Neuro & Muskulo',
    'Kulit (DV)', 'Mata', 'Psikiatri'
  ];

  // Compact builder for clean, maintainable clinical entries
  // rx: [ [drug, sig, qty], ... ]
  // pedi: { drug, mgKgDose, mgKgDay, freq, maxDose, maxDay, concMg5ml, note }
  // preg: ['safe'|'caution'|'avoid', text]
  // ckd:  ['safe'|'adjust'|'avoid', text]
  const mk = (id, dept, title, skdi, kw, rx, allergy, preg, ckd, edu, pedi = null) => ({
    id, dept, title, skdi, kw, rx, allergy,
    preg: { status: preg[0], text: preg[1] },
    ckd: { status: ckd[0], text: ckd[1] },
    edu, pedi
  });

  const FORMULARY = [
    /* ── 1. RESPIRASI & THT (15) ─────────────────────────────────────── */
    mk('cap_sehat', 'Respirasi & THT', 'Pneumonia Komunitas (CAP) Rawat Jalan — Sehat', '4A', 'cap paru batuk demam sesak amoksisilin',
      [['Amoksisilin tab 500 mg', 'S 3 dd tab II (1000 mg/kali) selama 5 hari', 'No. XXX'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam', 'No. X']],
      'Alergi penisilin: Doksisiklin 100 mg S 2 dd cap I (5 hari) atau Azitromisin 500 mg H1 → 250 mg H2–5.',
      ['safe', 'Amoksisilin aman di semua trimester. Hindari Doksisiklin pada ibu hamil!'],
      ['adjust', 'eGFR <30: Amoksisilin 500 mg tiap 12 jam (jangan 3×1000 mg).'],
      'Evaluasi klinis 48–72 jam; red flag: RR ≥30, SpO2 <92%, hipotensi, bingung (CURB-65 ≥2 → rawat inap).',
      { drug: 'Amoksisilin sirup 125 mg/5 mL (High-Dose MTBS)', mgKgDay: 80, freq: 2, maxDay: 3000, concMg5ml: 125, note: 'MTBS/IDAI: 80–90 mg/kg/hari dibagi 2 dosis (5 hari).' }),

    mk('cap_komorbid', 'Respirasi & THT', 'Pneumonia Komunitas (CAP) — Dengan Komorbid', '4A', 'cap dm ppok gagal jantung lansia amoxclav',
      [['Amoksisilin-Klavulanat tab 625 mg', 'S 3 dd tab I (5–7 hari)', 'No. XV'], ['Azitromisin tab 500 mg', 'S 1 dd tab I H1, lanjut 250 mg H2–5', 'No. IV']],
      'Alergi beta-laktam berat: Levofloksasin 750 mg S 1 dd tab I (5 hari) — singkirkan TB dulu!',
      ['safe', 'Amoksisilin-Klavulanat + Azitromisin aman untuk bumil. Hindari fluorokuinolon!'],
      ['adjust', 'eGFR <30: Amox-Clav 625 mg tiap 12 jam; hindari formula 875 mg.'],
      'Jangan pakai fluorokuinolon empiris bila curiga TB paru (menyamarkan & picu resistensi).',
      null),

    mk('faringitis_strep', 'Respirasi & THT', 'Faringitis Bakterial (GAS / Centor ≥3)', '4A', 'sakit tenggorokan nyeri telan radang centor strep',
      [['Amoksisilin tab 500 mg', 'S 2 dd tab I (atau 1×1000 mg) selama 10 hari', 'No. XX'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn nyeri/demam', 'No. X']],
      'Alergi penisilin non-anafilaksis: Sefadroksil 500 mg 2×1 (10 hr). Anafilaksis: Azitromisin 500 mg H1 → 250 mg H2–5.',
      ['safe', 'Amoksisilin & Parasetamol aman untuk ibu hamil.'],
      ['adjust', 'eGFR <30: Amoksisilin 500 mg tiap 12–24 jam.'],
      'Habiskan antibiotik 10 hari untuk cegah Demam Rematik Akut; kumur air garam hangat.',
      { drug: 'Amoksisilin sirup 125 mg/5 mL', mgKgDay: 50, freq: 2, maxDay: 1000, concMg5ml: 125, note: '50 mg/kg/hari dibagi 2 dosis selama 10 hari (maks 1000 mg/hari).' }),

    mk('tonsilitis_akut', 'Respirasi & THT', 'Tonsilitis Akut Bakterial', '4A', 'amandel detritus nyeri telan faringotonsilitis',
      [['Amoksisilin tab 500 mg', 'S 3 dd tab I selama 7–10 hari', 'No. XXI'], ['Ibuprofen tab 400 mg', 'S 3 dd tab I pc prn nyeri', 'No. X']],
      'Alergi penisilin: Eritromisin 500 mg 4×1 atau Klindamisin 300 mg 3×1 (7–10 hari).',
      ['caution', 'Amoksisilin aman; GANTI Ibuprofen ke Parasetamol 500 mg (NSAID hindari TM3!).'],
      ['caution', 'Hindari Ibuprofen pada CKD; gunakan Parasetamol & sesuaikan interval Amoksisilin bila eGFR <30.'],
      'Red flag abses peritonsil (trismus, uvula terdorong, hot potato voice) → rujuk THT CITO.',
      { drug: 'Amoksisilin sirup 125 mg/5 mL', mgKgDay: 50, freq: 3, maxDay: 1500, concMg5ml: 125, note: '40–50 mg/kg/hari dibagi 3 dosis.' }),

    mk('sinusitis_akut', 'Respirasi & THT', 'Rinosinusitis Bakterial Akut (>10 hari / Double Sickening)', '4A', 'sinusitis pilek kental nyeri wajah hidung tersumbat',
      [['Amoksisilin-Klavulanat tab 625 mg', 'S 3 dd tab I selama 5–7 hari', 'No. XXI'], ['NaCl 0,9% Nasal Spray / Cuci Hidung', 'S 2 dd semprot tiap lubang hidung', 'No. I'], ['Oksimetazolin 0,05% Nasal Spray', 'S 2 dd 1–2 semprot (MAKS 3–5 hari!)', 'No. I']],
      'Alergi penisilin: Doksisiklin 100 mg S 2 dd cap I (5–7 hari).',
      ['safe', 'Amox-Clav & cuci hidung NaCl 0,9% aman; hindari Doksisiklin & dekongestan oral TM1.'],
      ['adjust', 'eGFR <30: Amox-Clav 625 mg tiap 12 jam.'],
      'Oksimetazolin maksimal 3–5 hari (cegah rinitis medikamentosa). Red flag: bengkak orbita/diplopia.',
      { drug: 'Amoksisilin-Klavulanat sirup 125/31,25 mg per 5 mL', mgKgDay: 45, freq: 2, maxDay: 1750, concMg5ml: 125, note: '45 mg/kg/hari komponen Amoksisilin dibagi 2 dosis.' }),

    mk('rinitis_alergi', 'Respirasi & THT', 'Rinitis Alergi (Intermiten & Persisten)', '4A', 'bersin pagi pilek alergi gatal hidung cetirizine',
      [['Cetirizine tab 10 mg', 'S 1 dd tab I malam hari', 'No. X'], ['Flutikason propionat / Mometason Nasal Spray', 'S 1 dd 2 semprot tiap lubang hidung (bila sedang-berat)', 'No. I']],
      'Alternatif antihistamin non-sedatif: Loratadin 10 mg S 1 dd tab I atau Feksofenadin 120 mg 1×1.',
      ['safe', 'Cetirizine, Loratadin, & Budesonide nasal spray aman pada kehamilan.'],
      ['adjust', 'eGFR <30: Cetirizine 5 mg 1×1 (atau ganti Loratadin 10 mg 1×1).'],
      'Hindari pencetus (tungau debu rumah, bulu hewan); cuci hidung NaCl 0,9% rutin.',
      { drug: 'Cetirizine sirup 5 mg/5 mL', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: '2–5 th: 2,5–5 mg/hari; ≥6 th: 5–10 mg/hari sekali minum malam.' }),

    mk('common_cold', 'Respirasi & THT', 'ISPA / Nasofaringitis Akut (Common Cold — Viral)', '4A', 'pilek batuk flu demam ispa selesma',
      [['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam/nyeri', 'No. X'], ['Pseudoefedrin 60 mg / CTM 4 mg (atau cuci hidung NaCl 0,9%)', 'S 3 dd tab I prn pilek (maks 5 hari)', 'No. IX']],
      'TIDAK PERLU ANTIBIOTIK! Bila hipertensi, hindari pseudoefedrin → pakai cuci hidung NaCl 0,9%.',
      ['caution', 'Parasetamol & NaCl nasal aman; hindari Pseudoefedrin pada TM1 & hipertensi kehamilan.'],
      ['safe', 'Parasetamol aman pada CKD; hindari kombinasi NSAID.'],
      'Self-limiting 5–7 hari; istirahat & hidrasi cukup. Edukasi kenapa antibiotik tidak diberikan.',
      { drug: 'Parasetamol sirup 120 mg/5 mL', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: '10–15 mg/kg/kali tiap 4–6 jam bila demam ≥38°C.' }),

    mk('bronkitis_akut', 'Respirasi & THT', 'Bronkitis Akut (Viral — Tanpa Pneumonia)', '4A', 'batuk berdahak bronkitis akut n-asetilsistein',
      [['N-Asetilsistein (NAC) cap 200 mg', 'S 3 dd cap I pc', 'No. XV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam', 'No. X']],
      'Alternatif mukolitik: Ambroksol 30 mg S 3 dd tab I; bila wheezing tambah Salbutamol inhaler prn. Tanpa antibiotik rutin!',
      ['safe', 'NAC & Parasetamol aman; hindari Kodein pada ibu hamil.'],
      ['safe', 'NAC & Parasetamol aman tanpa penyesuaian dosis CKD.'],
      'Batuk pasca-viral dapat berlangsung 2–3 minggu; bila demam tinggi/sesak/ronki basah → evaluasi pneumonia.',
      null),

    mk('asma_stabil', 'Respirasi & THT', 'Asma Bronkial Stabil & Serangan Ringan (GINA 2024)', '4A', 'asma sesak mengi wheezing salbutamol budesonide',
      [['Budesonide-Formoterol 160/4,5 mcg DPI (MART — Track 1)', 'S 1–2 dd puff I + prn sesak (maks 8–12 puff/hari)', 'No. I'], ['Salbutamol 100 mcg MDI (Track 2 Reliever)', 'S prn 2 puff tiap 4–6 jam bila sesak (selalu kombinasikan ICS!)', 'No. I']],
      'Serangan ringan-sedang di poli/IGD: Nebulisasi Salbutamol 2,5 mg + Prednison 40–50 mg PO 1×1 selama 5 hari.',
      ['safe', 'Budesonide (ICS pilihan utama bumil) & Salbutamol aman — asma tak terkontrol jauh lebih berbahaya bagi janin!'],
      ['safe', 'Inhaler & Prednison tidak memerlukan penyesuaian dosis CKD.'],
      'Ajarkan teknik inhaler + kumur setelah ICS (cegah kandidiasis oral); hindari SABA tunggal tanpa ICS.',
      { drug: 'Prednison / Prednisolon (eksaserbasi anak)', mgKgDay: 1.5, freq: 1, maxDay: 40, concMg5ml: 5, note: '1–2 mg/kg/hari (maks 40 mg) selama 3–5 hari saat serangan sedang.' }),

    mk('ppok_stabil', 'Respirasi & THT', 'PPOK Stabil (GOLD 2024 — Grup A/B)', '4A', 'ppok copd perokok sesak kronik tiotropium ipratropium',
      [['Tiotropium 18 mcg / Ipratropium-Salbutamol MDI', 'S 1 dd inhalasi I (LAMA) atau 3–4 dd 2 puff', 'No. I'], ['Salbutamol 100 mcg MDI', 'S prn 2 puff bila sesak', 'No. I']],
      'Eksaserbasi akut purulen (Anthonisen): + Prednison 40 mg 1×1 (5 hr) + Amox-Clav 625 mg 3×1 atau Azitromisin (5 hr).',
      ['caution', 'Jarang pada bumil; Ipratropium & Salbutamol inhalasi relatif aman bila indikasi jelas.'],
      ['safe', 'Bronkodilator inhalasi aman pada CKD.'],
      'Berhenti merokok = satu-satunya intervensi paling efektif memperlambat penurunan FEV1; vaksin influenza/pneumokokus.',
      null),

    mk('tb_paru_baru', 'Respirasi & THT', 'TB Paru Sensitif Obat Kasus Baru (2HRZE / 4HR)', '4A', 'tb tbc tuberkulosis batuk lama oat fdc kdt',
      [['OAT KDT Kategori 1 Fase Intensif (R150/H75/Z400/E275)', 'S 1 dd tab III (BB 38–54 kg) / tab IV (BB 55–70 kg) ac pagi — 2 bulan', 'No. LX'], ['Piridoksin (Vitamin B6) tab 25–50 mg', 'S 1 dd tab I (wajib pada bumil/DM/HIV/malnutrisi/CKD)', 'No. XXX']],
      'Fase Lanjutan (4 bulan): KDT R150/H75 harian sesuai berat badan (Kemenkes 2024: paduan harian lebih dianjurkan).',
      ['safe', '2HRZE/4HR AMAN untuk ibu hamil (+ wajib Vit B6 50 mg/hari)! Hindari Streptomisin (ototoksik janin).'],
      ['adjust', 'eGFR <30: Rifampisin & INH dosis normal harian; Pirazinamid (25–35 mg/kg) & Etambutol (15–25 mg/kg) ubah jadi 3×/minggu!'],
      'Konsumsi 1 jam sebelum makan pagi; pantau efek samping ikterus/mual hebat (DILI), penglihatan warna (Etambutol), & urin kemerahan (normal).',
      { drug: 'OAT KDT Anak (RHZ 75/50/150) — contoh BB 12–15 kg: 3 tab/hari', mgKgDay: 15, freq: 1, maxDay: 300, concMg5ml: 100, note: 'Rifampisin 10–20, INH 7–15, Pirazinamid 30–40 mg/kg/hari (lihat tabel KDT Kemenkes).' }),

    mk('oma', 'Respirasi & THT', 'Otitis Media Akut (OMA — Stadium Supurasi/Hiperemis)', '4A', 'oma nyeri telinga otalgia keluar cairan telinga anak amoksisilin',
      [['Amoksisilin tab 500 mg', 'S 3 dd tab I selama 5–7 hari (stadium perforasi + H2O2 3% tetes cuci telinga)', 'No. XXI'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn nyeri/demam', 'No. X']],
      'Gagal 48–72 jam: ganti Amoksisilin-Klavulanat 625 mg 3×1. Alergi penisilin: Sefdinir / Azitromisin.',
      ['safe', 'Amoksisilin & Parasetamol aman pada semua trimester kehamilan.'],
      ['adjust', 'eGFR <30: Amoksisilin 500 mg tiap 12 jam.'],
      'Pada stadium perforasi: cuci telinga H2O2 3% + Ofloksasin tetes telinga 2×5 tetes (jangan pakai tetes aminoglikosida ototoksik!).',
      { drug: 'Amoksisilin sirup 125 mg/5 mL (High-Dose OMA)', mgKgDay: 80, freq: 2, maxDay: 3000, concMg5ml: 125, note: '80–90 mg/kg/hari dibagi 2 dosis (5–7 hari; <2 tahun 10 hari).' }),

    mk('otitis_eksterna', 'Respirasi & THT', 'Otitis Eksterna Difusa Akut (Swimmer\'s Ear)', '4A', 'nyeri tragus telinga bengkak gatal otitis eksterna',
      [['Ofloksasin 0,3% Tetes Telinga (atau Polimiksin B-Neomisin-Hidrokortison)', 'S 2 dd gtt IV telinga sakit selama 7 hari', 'No. I'], ['Ibuprofen tab 400 mg', 'S 3 dd tab I pc prn nyeri', 'No. X']],
      'Bila membran timpani perforasi / tidak terlihat: WAJIB Ofloksasin/Siprofloksasin tetes telinga (non-ototoksik).',
      ['safe', 'Ofloksasin tetes telinga topikal aman; ganti Ibuprofen ke Parasetamol pada bumil.'],
      ['safe', 'Tetes telinga topikal aman pada CKD; pakai Parasetamol untuk analgesik.'],
      'Jaga telinga tetap kering saat mandi; jangan korek telinga dengan cotton bud. Waspada DM/lansia (otitis eksterna maligna!).',
      null),

    mk('otomikosis', 'Respirasi & THT', 'Otomikosis (Jamur Liang Telinga)', '4A', 'telinga gatal sekali jamur klotrimazol aspergillus',
      [['Klotrimazol 1% Tetes Telinga', 'S 2 dd gtt IV telinga sakit selama 14 hari (setelah ear toilet)', 'No. I']],
      'Alternatif: Mikonazol krim oles liang telinga oleh dokter atau Asam Asetat 2% tetes telinga.',
      ['safe', 'Klotrimazol tetes telinga topikal aman selama kehamilan.'],
      ['safe', 'Topikal aman pada semua stadium CKD.'],
      'Aural toilet (pembersihan debris jamur) adalah kunci utama kesembuhan; jaga telinga kering.',
      null),

    mk('serumen_prop', 'Respirasi & THT', 'Serumen Prop (Impaksi Serumen)', '4A', 'telinga tersumbat kotoran telinga karbogliserin',
      [['Karbogliserin 10% (atau Natrium Dokusat) Tetes Telinga', 'S 2 dd gtt III–V selama 3 hari → kontrol untuk ekstraksi/irigasi', 'No. I']],
      'Pastikan TIDAK ada riwayat perforasi membran timpani sebelum tetes pelunak/irigasi.',
      ['safe', 'Aman untuk ibu hamil.'],
      ['safe', 'Aman untuk pasien CKD.'],
      'Jangan gunakan cotton bud karena mendorong serumen makin dalam.',
      null),

    /* ── 2. GASTROINTESTINAL & HEPATOLOGI (12) ───────────────────────── */
    mk('dispepsia_gastritis', 'Gastro & Hepar', 'Dispepsia Fungsional / Gastritis Akut', '4A', 'maag nyeri ulu hati epigastrium mual omeprazol antasida',
      [['Omeprazol cap 20 mg', 'S 1 dd cap I ac 30 mnt pagi (14 hari)', 'No. XIV'], ['Antasida Doen tab kunyah', 'S 3 dd tab I ac/prn nyeri', 'No. XV']],
      'Alternatif: Lansoprazol 30 mg 1×1 ac atau Famotidin 20 mg 2×1; bila kembung/cepat kenyang + Domperidon 10 mg 3×1 ac (cek QTc).',
      ['safe', 'Antasida, Sukralfat, & Omeprazol relatif aman pada kehamilan.'],
      ['caution', 'PPI aman pada CKD; hindari Antasida tinggi Magnesium pada CKD G4–G5!'],
      'Makan porsi kecil sering, hindari NSAID/kopi/pedas. Red flag usia >50 th, BB turun, melena, disfagia → endoskopi.',
      null),

    mk('gerd', 'Gastro & Hepar', 'GERD (Gastroesophageal Reflux Disease)', '4A', 'asam lambung naik dada panas heartburn regurgitasi',
      [['Omeprazol cap 20 mg (atau Lansoprazol 30 mg)', 'S 1–2 dd cap I ac 30–60 mnt sebelum makan (4–8 minggu)', 'No. XXVIII'], ['Sukralfat suspensi 500 mg/5 mL (opsional)', 'S 3 dd C I ac bila iritasi berat', 'No. I']],
      'Alternatif: Esomeprazol 40 mg 1×1 atau Pantoprazol 40 mg 1×1 (pilihan utama bila pasien minum Clopidogrel!).',
      ['safe', 'Antasida/Alginat lini-1 bumil; bila gagal, Omeprazol/Lansoprazol aman.'],
      ['safe', 'PPI aman pada CKD; hindari sukralfat jangka panjang pada CKD G5 (akumulasi aluminium).'],
      'Jangan berbaring <2–3 jam setelah makan, tinggikan kepala tempat tidur 15–20 cm, turunkan BB bila obesitas.',
      null),

    mk('h_pylori', 'Gastro & Hepar', 'Eradikasi Helicobacter pylori (ACG 2024 — BQT 14 Hari)', '4A', 'ulkus peptikum tukak lambung h pylori bismut tetrasiklin',
      [['Omeprazol cap 20 mg', 'S 2 dd cap I ac (14 hari)', 'No. XXVIII'], ['Bismut Subsalisilat tab 262 mg', 'S 4 dd tab II (14 hari)', 'No. CXII'], ['Tetrasiklin cap 500 mg', 'S 4 dd cap I (14 hari)', 'No. LVI'], ['Metronidazol tab 500 mg', 'S 3 dd tab I pc (14 hari)', 'No. XLII']],
      'Bila Bismut tidak tersedia (Triple Clarithromycin hanya jika resistensi <15%): PPI 2×1 + Amoksisilin 1000 mg 2×1 + Klaritromisin 500 mg 2×1 (14 hr).',
      ['avoid', 'TUNDA eradikasi H. pylori selama kehamilan & menyusui (Tetrasiklin & Bismut kontraindikasi!).'],
      ['adjust', 'eGFR <30: Hindari Tetrasiklin & Bismut → konsultasi Sp.PD-KGEH untuk regimen berbasis Amoksisilin/Klaritromisin yang disesuaikan.'],
      'Konfirmasi eradikasi ≥4 minggu setelah selesai terapi (stop PPI minimal 2 minggu sebelum UBT/Stool Ag).',
      null),

    mk('diare_dewasa', 'Gastro & Hepar', 'Diare Akut Cair Dewasa (Non-Disentri)', '4A', 'diare mencret bab cair oralit attapulgit',
      [['Oralit 200 mL sachet', 'S prn tiap kali BAB cair 1–2 gelas', 'No. X'], ['Attapulgit tab 600 mg (atau Loperamid 2 mg bila tidak demam/darah)', 'S 2 tab tiap BAB cair (maks 12 tab/hari)', 'No. XII']],
      'Bila mual muntah: Ondansetron 4–8 mg prn. Tidak perlu antibiotik pada diare cair tanpa demam tinggi/darah.',
      ['safe', 'Oralit & Attapulgit aman; hindari Loperamid pada TM1.'],
      ['safe', 'Oralit aman namun pantau kalium & overload cairan pada CKD G4–G5/oliguria.'],
      'Red flag: demam >38,5°C, BAB darah/lendir, dehidrasi berat (mata cekung, takikardia, hipotensi) → rehidrasi IV.',
      null),

    mk('disentri_basiler', 'Gastro & Hepar', 'Disentri Basiler (Shigellosis — BAB Lendir Darah + Demam)', '4A', 'disentri bab darah lendir tenesmus shigella ciprofloxacin',
      [['Siprofloksasin tab 500 mg', 'S 2 dd tab I selama 3 hari', 'No. VI'], ['Oralit 200 mL sachet', 'S prn tiap BAB cair', 'No. X']],
      'Alternatif / Bumil / Anak: Azitromisin 500 mg 1×1 (3 hari) atau Sefiksim 200 mg 2×1 (5 hari).',
      ['avoid', 'HINDARI Siprofloksasin pada bumil! Ganti Azitromisin 500 mg 1×1 (3 hr) atau Sefiksim 400 mg/hr.'],
      ['adjust', 'eGFR <30: Siprofloksasin 500 mg tiap 24 jam (atau ganti Azitromisin tanpa penyesuaian).'],
      'JANGAN beri Loperamid/antimotilitas pada disentri berdarah (risiko megakolon toksik & HUS)!',
      { drug: 'Azitromisin sirup 200 mg/5 mL (Disentri Anak)', mgKgDay: 10, freq: 1, maxDay: 500, concMg5ml: 200, note: '10 mg/kg/hari 1×/hari selama 3 hari (atau Sefiksim 8 mg/kg/hari 5 hari).' }),

    mk('disentri_amuba', 'Gastro & Hepar', 'Amebiasis Intestinal (Disentri Amuba — E. histolytica)', '4A', 'amuba amoeba trofozoit metronidazol bab darah',
      [['Metronidazol tab 500 mg', 'S 3 dd tab I pc selama 7–10 hari', 'No. XXI'], ['Oralit 200 mL sachet', 'S prn tiap BAB cair', 'No. X']],
      'Lanjutkan luminal amebisida (Paromomisin/Diloksanid) bila tersedia untuk eradikasi kista.',
      ['caution', 'Metronidazol dapat digunakan pada TM2–3; hindari dosis tinggi di TM1 kecuali indikasi kuat.'],
      ['safe', 'Metronidazol umumnya aman pada CKD (pada eGFR <10 kurangi 50% bila terapi lama).'],
      'Hindari alkohol selama minum Metronidazol hingga 48 jam setelah selesai (reaksi disulfiram).',
      { drug: 'Metronidazol sirup 125 mg/5 mL', mgKgDay: 35, freq: 3, maxDay: 1500, concMg5ml: 125, note: '35–50 mg/kg/hari dibagi 3 dosis selama 7–10 hari.' }),

    mk('konstipasi', 'Gastro & Hepar', 'Konstipasi Fungsional', '4A', 'sembelit susah bab laktulosa bisakodil serat',
      [['Laktulosa sirup 3,335 g/5 mL', 'S 1–2 dd 15 mL (1 sdm) malam', 'No. I'], ['Bisakodil tab 5 mg (rescue jangka pendek)', 'S 1 dd tab I–II malam prn', 'No. VI']],
      'Alternatif osmotik lini-1: Polietilen Glikol (PEG 3350) 17 g/hari dilarutkan dalam air.',
      ['safe', 'Serat, PEG, & Laktulosa aman untuk ibu hamil.'],
      ['safe', 'Laktulosa & PEG aman pada CKD; hindari laksatif berbasis Magnesium/Fosfat pada CKD berat!'],
      'Tingkatkan asupan serat 25–30 g/hari, minum 2 L/hari, aktivitas fisik; red flag: BAB darah, BB turun, onset >50 th.',
      null),

    mk('hemoroid', 'Gastro & Hepar', 'Hemoroid Interna/Eksterna Grade I–II', '4A', 'wasir ambeien bab berdarah segar diosmin',
      [['Diosmin-Hesperidin (MPFF) tab 500 mg', 'S 3 dd tab II (4 hari) → 2 dd tab II (3 hari)', 'No. XXXVI'], ['Laktulosa sirup', 'S 1 dd 15 mL malam (pelunak feses)', 'No. I'], ['Antihemoroid Supositoria (Bismut/Lidokain/Zinc)', 'S 2 dd supp I malam & setelah BAB (maks 7 hari)', 'No. VI']],
      'Rendam duduk (sitz bath) air hangat 10–15 menit 2–3×/hari membantu meredakan nyeri & edema.',
      ['caution', 'Pelunak feses & sitz bath lini-1 bumil; MPFF boleh di TM2–3 atas pertimbangan dokter.'],
      ['safe', 'MPFF & Laktulosa aman pada CKD.'],
      'Hindari mengedan lama / duduk >5 menit di toilet; Grade III–IV atau trombosis berat → rujuk Bedah.',
      null),

    mk('tifoid', 'Gastro & Hepar', 'Demam Tifoid Rawat Jalan (Tanpa Komplikasi)', '4A', 'tifus tipes salmonella typhi demam sore lidah kotor',
      [['Siprofloksasin tab 500 mg (atau Azitromisin 500 mg 1×1 / 7 hr)', 'S 2 dd tab I selama 7 hari', 'No. XIV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam', 'No. XV']],
      'Alternatif / Anak / Bumil: Sefiksim 200 mg 2×1 (7–14 hr) atau Azitromisin 500 mg 1×1 (7 hr); hindari Kloramfenikol pada bumil.',
      ['avoid', 'HINDARI Siprofloksasin & Kloramfenikol pada bumil! Pilihan aman: Sefiksim PO atau Ceftriaxone IV, atau Azitromisin.'],
      ['adjust', 'eGFR <30: Siprofloksasin 500 mg tiap 24 jam, atau ganti Azitromisin (tanpa penyesuaian ginjal).'],
      'Diet lunak rendah serat kasar sementara, tirah baring; red flag: nyeri perut hebat/melena/delirium → IGD (perforasi/perdarahan).',
      { drug: 'Sefiksim sirup 100 mg/5 mL (atau Azitromisin)', mgKgDay: 20, freq: 2, maxDay: 400, concMg5ml: 100, note: 'Sefiksim 15–20 mg/kg/hari dibagi 2 dosis selama 7–14 hari (IDAI).' }),

    mk('giardiasis', 'Gastro & Hepar', 'Giardiasis (Diare Berlemak/Steatorea)', '4A', 'giardia lamblia diare bau busuk metronidazol',
      [['Metronidazol tab 250 mg', 'S 3 dd tab I pc selama 5–7 hari', 'No. XXI']],
      'Alternatif dosis tunggal: Tinidazol 2 g PO dosis tunggal.',
      ['caution', 'TM1: Paromomisin jika tersedia; TM2–3: Metronidazol 250 mg 3×1 (5 hari).'],
      ['safe', 'Aman pada CKD tanpa penyesuaian bermakna untuk durasi pendek.'],
      'Perbaiki sanitasi air minum & cuci tangan pakai sabun.',
      { drug: 'Metronidazol sirup 125 mg/5 mL', mgKgDay: 15, freq: 3, maxDay: 750, concMg5ml: 125, note: '15 mg/kg/hari dibagi 3 dosis selama 5–7 hari.' }),

    mk('ibs', 'Gastro & Hepar', 'Sindrom Iritasi Usus (IBS)', '4A', 'ibs nyeri perut kram kembung hiosin mebeverin',
      [['Hiosin-N-Butilbromida tab 10 mg (atau Mebeverin 135 mg)', 'S 3 dd tab I prn kram perut', 'No. XV']],
      'IBS-C: tambah serat larut (Psyllium) / PEG. IBS-D: Loperamid prn.',
      ['caution', 'Utamakan diet rendah FODMAP & serat pada ibu hamil.'],
      ['safe', 'Antispasmodik umumnya aman pada CKD.'],
      'Edukasi manajemen stres & diet rendah FODMAP; singkirkan red flag (anemia, melena, BB turun).',
      null),

    mk('hep_a', 'Gastro & Hepar', 'Hepatitis A Akut (Tanpa Gagal Hati)', '4A', 'hepatitis a ikterus kuning urin teh mual',
      [['Ondansetron tab 4 mg (atau Domperidon 10 mg)', 'S 2–3 dd tab I prn mual muntah', 'No. X'], ['Vitamin B Kompleks tab', 'S 1 dd tab I pc', 'No. X']],
      'Terapi bersifat suportif; HINDARI obat hepatotoksik (Parasetamol dosis tinggi, NSAID, jamu/herbal).',
      ['safe', 'Suportif & hidrasi aman; pantau ketat tanda kolestasis/gagal hati.'],
      ['safe', 'Aman pada CKD.'],
      'Isolasi alat makan, istirahat, nutrisi tinggi kalori mudah cerna; red flag: ensefalopati, INR >1,5, muntah tak terkontrol → rawat inap.',
      null),

    /* ── 3. KARDIOLOGI & METABOLIK-ENDOKRIN (12) ─────────────────────── */
    mk('ht_esensial', 'Kardio & Metabolik', 'Hipertensi Esensial Stage 1–2 (ESC 2024 / AHA 2025)', '4A', 'hipertensi darah tinggi amlodipin candesartan ramipril',
      [['Amlodipin tab 5–10 mg', 'S 1 dd tab I pagi', 'No. XXX'], ['Candesartan tab 8–16 mg (atau Ramipril 5–10 mg — kombinasi jika ≥150/95 atau DM/CKD)', 'S 1 dd tab I pagi', 'No. XXX']],
      'Bila batuk kering karena ACEi (Ramipril/Captopril) → ganti ARB (Candesartan/Valsartan). JANGAN gabung ACEi + ARB!',
      ['avoid', 'KONTRAINDIKASI ACEi/ARB pada ibu hamil! Ganti Nifedipin OROS 30 mg 1×1 atau Metildopa 250–500 mg 2–3×1.'],
      ['safe', 'ACEi/ARB justru NEFROPROTEKTIF pada CKD albuminuria! Cek Cr & K+ 2 minggu setelah mulai (stop jika Cr naik >30% atau K+ >5,5).'],
      'Target TD 120–129/70–79 mmHg bila ditoleransi; diet DASH (garam <5 g/hr), olahraga 150 mnt/mgg.',
      null),

    mk('ht_urgensi', 'Kardio & Metabolik', 'Hipertensi Berat Tanpa Kerusakan Organ (Severe HTN / Urgensi)', '4A', 'hipertensi urgensi td 180 captopril amlodipin',
      [['Amlodipin tab 10 mg (atau Captopril 25 mg PO — JANGAN sublingual!)', 'S 1 dd tab I segera → observasi 30–60 mnt, lanjutkan obat rutin', 'No. XXX']],
      'Evaluasi dulu apakah pasien lupa minum obat rutin; turunkan TD bertahap dalam 24–48 jam (jangan diturunkan drastis di IGD!).',
      ['avoid', 'Bila hamil TD ≥160/110 (PEB/HT emergensi): Nifedipin 10 mg PO ulang 20 mnt + MgSO4 bila PEB! Hindari Captopril!'],
      ['adjust', 'Amlodipin aman pada CKD; hindari penurunan TD mendadak >25% (risiko hipoperfusi ginjal/otak).'],
      'Pastikan TIDAK ada kerusakan organ target (nyeri dada, sesak edema paru, defisit neurologis, AKI) — jika ada = Emergensi (Nikardipin IV)!',
      null),

    mk('angina_stabil', 'Kardio & Metabolik', 'Angina Pektoris Stabil / PJK Kronik', '4A', 'nyeri dada pjk koroner aspirin isdn atorvastatin bisoprolol',
      [['Aspirin (Asetosal) tab 80 mg', 'S 1 dd tab I pc', 'No. XXX'], ['Atorvastatin tab 40 mg', 'S 1 dd tab I malam', 'No. XXX'], ['Bisoprolol tab 2,5–5 mg', 'S 1 dd tab I pagi', 'No. XXX'], ['ISDN tab 5 mg sublingual', 'S prn 1 tab di bawah lidah bila nyeri dada (maks 3 tab jeda 5 mnt)', 'No. X']],
      'Alergi Aspirin: Clopidogrel 75 mg 1×1. Kontraindikasi nitrat: penggunaan Sildenafil <24–48 jam!',
      ['avoid', 'Atorvastatin KONTRAINDIKASI hamil! Konsul Kardiologi untuk PJK pada kehamilan.'],
      ['safe', 'Atorvastatin, Aspirin, & Bisoprolol relatif aman pada CKD; pantau HR/TD.'],
      'Bila nyeri dada >20 menit atau tidak membaik setelah 3 tablet ISDN sublingual → segera ke IGD (curiga SKA)!',
      null),

    mk('hf_gdmt', 'Kardio & Metabolik', 'Gagal Jantung Kronik (HFrEF — 4 Pilar GDMT)', '4A', 'gagal jantung hf sesak bengkak furosemid bisoprolol spironolakton',
      [['Ramipril tab 2,5–5 mg (atau Valsartan / ARNI)', 'S 1 dd tab I', 'No. XXX'], ['Bisoprolol tab 1,25–2,5 mg (mulai saat euvolemik)', 'S 1 dd tab I pagi', 'No. XXX'], ['Spironolakton tab 25 mg', 'S 1 dd tab I pagi', 'No. XXX'], ['Dapagliflozin / Empagliflozin tab 10 mg', 'S 1 dd tab I pagi', 'No. XXX'], ['Furosemide tab 40 mg (bila kongesti)', 'S 1 dd tab I pagi', 'No. XXX']],
      'Titrasi dosis perlahan tiap 2 minggu sambil cek TD, HR, kreatinin, dan kalium.',
      ['avoid', 'ACEi/ARB, Spironolakton, & SGLT2i KONTRAINDIKASI hamil — rujuk Sp.JP!'],
      ['adjust', 'eGFR <30: HINDARI Spironolakton (risiko hiperkalemia!); SGLT2i aman dimulai hingga eGFR ≥20 (KDIGO 2024).'],
      'Timbang BB tiap pagi, batasi garam <2 g/hari & cairan 1–1,5 L/hari bila kongesti.',
      null),

    mk('dislipidemia', 'Kardio & Metabolik', 'Dislipidemia / Hiperkolesterolemia', '4A', 'kolesterol tinggi ldl statin atorvastatin simvastatin',
      [['Atorvastatin tab 20–40 mg (atau Simvastatin 20 mg malam)', 'S 1 dd tab I malam hari', 'No. XXX']],
      'Bila target LDL belum tercapai: + Ezetimibe 10 mg 1×1. Ingat: jika minum Amlodipin, batas maks Simvastatin 20 mg!',
      ['avoid', 'STATIN KONTRAINDIKASI ABSOLUT pada kehamilan & menyusui!'],
      ['safe', 'Atorvastatin aman di semua stadium CKD (termasuk HD) tanpa penyesuaian dosis!'],
      'Evaluasi profil lipid 6–12 minggu; pantau nyeri otot berat (miopati) & SGOT/SGPT bila bergejala.',
      null),

    mk('hipertrigliserida', 'Kardio & Metabolik', 'Hipertrigliseridemia Berat (TG ≥500 mg/dL)', '4A', 'trigliserida tinggi fenofibrat pankreatitis',
      [['Fenofibrat cap 160–200 mg', 'S 1 dd cap I bersama makan', 'No. XXX']],
      'Prioritas utama cegah pankreatitis akut; jangan gabung Gemfibrozil + Statin (risiko rabdomiolisis tinggi!).',
      ['avoid', 'Hindari fibrat selama kehamilan (prioritaskan diet ketat & omega-3).'],
      ['avoid', 'eGFR <30: KONTRAINDIKASI Fenofibrat! (eGFR 30–59: kurangi dosis 50–67 mg).'],
      'Stop alkohol mutlak, kurangi gula/karbohidrat sederhana & lemak jenuh, kontrol gula darah bila DM.',
      null),

    mk('dm_t2', 'Kardio & Metabolik', 'Diabetes Melitus Tipe 2 (PERKENI / ADA 2024)', '4A', 'dm diabetes gula darah metformin glimepirid empagliflozin',
      [['Metformin tab 500 mg', 'S 2 dd tab I bersama/sesudah makan (titrasi hingga 2000 mg/hr)', 'No. LX'], ['Empagliflozin 10 mg / Glimepirid 1–2 mg (kombinasi bila HbA1c ≥7,5% atau ada ASCVD/HF/CKD)', 'S 1 dd tab I pagi', 'No. XXX']],
      'Bila keluhan GI berat pada Metformin: ganti Metformin XR 500–1000 mg malam. Bila HbA1c >9% + katabolik → Insulin.',
      ['caution', 'DM pada kehamilan: INSULIN adalah lini-1 (Metformin alternatif tertentu; HINDARI Sulfonilurea/SGLT2i).'],
      ['avoid', 'eGFR <30: KONTRAINDIKASI Metformin (risiko asidosis laktat)! eGFR 30–44 maks 1000 mg/hr. Pilih SGLT2i (eGFR ≥20), Linagliptin, atau Insulin!'],
      'Target HbA1c <7%; edukasi gejala hipoglikemia (bila pakai sulfonilurea/insulin) & perawatan kaki diabetik.',
      null),

    mk('hipoglikemia_sadar', 'Kardio & Metabolik', 'Hipoglikemia Ringan-Sedang (Pasien Sadar · Rule of 15)', '4A', 'gula rendah hipoglikemia gemetar keringat dingin',
      [['Glukosa Murni / Teh Manis 15–20 gram karbohidrat (2–3 sdm gula pasir)', 'Minum segera → cek ulang GDS 15 menit lagi; ulangi jika masih <70 mg/dL', 'No. I']],
      'Bila pasien TIDAK SADAR / muntah: D40% 50 mL IV bolus (2 flakon) → cek GDS tiap 15 mnt + infus D10% rumatan.',
      ['safe', 'Aman & wajib koreksi segera pada ibu hamil!'],
      ['safe', 'Aman; pada CKD, risiko hipoglikemia berulang tinggi (klirens insulin/sulfonilurea melambat) → observasi lebih lama!'],
      'Setelah GDS ≥70 mg/dL, berikan makan utama/snack karbohidrat kompleks + evaluasi ulang dosis insulin/sulfonilurea.',
      { drug: 'D10% IV (anak tidak sadar) — 2 mL/kg IV pelan', mgKgDose: 200, freq: 1, maxDose: 10000, maxDay: 20000, concMg5ml: 500, note: 'Anak sadar: jus/larutan gula 0,3 g/kg PO; tidak sadar: D10% 2–5 mL/kg IV.' }),

    mk('hipotiroid', 'Kardio & Metabolik', 'Hipotiroidisme Primer', '4A', 'hipotiroid lemas kedinginan levotiroksin tsh tinggi',
      [['Levotiroksin tab 50–100 mcg (lansia/PJK mulai 12,5–25 mcg)', 'S 1 dd tab I pagi 30–60 mnt sebelum sarapan (perut kosong)', 'No. XXX']],
      'Jarakkan minimal 4 jam dari suplemen Besi (Fe), Kalsium, & Antasida karena mengganggu absorpsi.',
      ['safe', 'AMAN & WAJIB dilanjutkan! Pada ibu hamil biasanya dosis perlu NAIK 25–30% sejak awal kehamilan (pantau TSH tiap 4 mgg).'],
      ['safe', 'Aman pada CKD tanpa penyesuaian dosis khusus.'],
      'Evaluasi TSH & FT4 tiap 6–8 minggu hingga eutiroid.',
      null),

    mk('hipertiroid', 'Kardio & Metabolik', 'Hipertiroidisme / Penyakit Graves (Rawat Jalan)', '4A', 'hipertiroid berdebar gondok metimazol ptu propranolol',
      [['Metimazol (Tiamazol) tab 10–20 mg', 'S 1 dd tab I', 'No. XXX'], ['Propranolol tab 10–20 mg (kontrol berdebar/tremor)', 'S 3 dd tab I', 'No. XXX']],
      'Bila asma/PPOK (kontraindikasi Propranolol): ganti Bisoprolol 2,5–5 mg atau Diltiazem.',
      ['avoid', 'TM1 Kehamilan: HINDARI Metimazol (embriopati)! WAJIB pakai PTU 100 mg 3×1 di TM1 → ganti Metimazol di TM2–3!'],
      ['safe', 'Metimazol & Propranolol aman pada CKD.'],
      'RED FLAG agranulositosis: bila demam tinggi + nyeri tenggorokan → STOP obat & cek leukosit/ANC CITO!',
      null),

    mk('gout_akut', 'Kardio & Metabolik', 'Artritis Gout Akut (Serangan Nyeri Sendi)', '4A', 'asam urat gout podagra bengkak jempol kolkisin',
      [['Kolkisin tab 0,5 mg', 'S 2 tab (1 mg) segera, 1 jam kemudian 1 tab (0,5 mg), lanjut 1×0,5 mg s/d reda', 'No. X'], ['Natrium Diklofenak 50 mg (atau Prednison 30–40 mg 1×1 5 hr bila kontraindikasi NSAID)', 'S 2 dd tab I pc (3–5 hari)', 'No. X']],
      'JANGAN mulai atau menghentikan Allopurinol mendadak saat serangan akut! Mulai Allopurinol setelah serangan mereda.',
      ['caution', 'Gunakan Prednison jangka pendek bila diperlukan pada kehamilan; hindari Kolkisin/NSAID TM3.'],
      ['avoid', 'eGFR <30: HINDARI NSAID & Kolkisin dosis penuh! PILIHAN TERAMAN di CKD: Prednison 30–40 mg PO 1×1 selama 5 hari!'],
      'Kompres dingin sendi, istirahatkan; setelah akut reda, evaluasi terapi penurun asam urat (Allopurinol).',
      null),

    mk('gout_kronik', 'Kardio & Metabolik', 'Hiperurisemia / Profilaksis Gout Kronik', '4A', 'allopurinol asam urat tofus kronik',
      [['Allopurinol tab 100 mg', 'S 1 dd tab I pc (titrasi tiap 2–4 mgg hingga target asam urat <6 mg/dL)', 'No. XXX'], ['Kolkisin tab 0,5 mg (profilaksis flare 3–6 bln pertama)', 'S 1 dd tab I', 'No. XXX']],
      'Alternatif (bila alergi Allopurinol / CKD): Febuxostat 40 mg 1×1.',
      ['avoid', 'Hindari Allopurinol pada ibu hamil.'],
      ['adjust', 'CKD: Mulai Allopurinol dosis rendah 50–100 mg/hari (titrasi perlahan); waspada sindrom hipersensitivitas (DRESS/SJS).'],
      'Bila muncul ruam kulit/gatal/demam setelah mulai Allopurinol → STOP SEGERA & ke dokter!',
      null),

    /* ── 4. GINJAL, UROLOGI & OBGYN (13) ─────────────────────────────── */
    mk('isk_bawah', 'Ginjal & Obgyn', 'ISK Bawah Tanpa Komplikasi (Sistitis Akut Wanita)', '4A', 'isk anyang anyangan nyeri bak sistitis fosfomisin nitrofurantoin',
      [['Nitrofurantoin MR cap 100 mg (atau Fosfomisin 3 g SD)', 'S 2 dd cap I pc selama 5 hari', 'No. X'], ['Parasetamol tab 500 mg (atau Fenazopiridin 2 hr)', 'S 3 dd tab I prn nyeri', 'No. VI']],
      'Alternatif: Sefiksim 200 mg 2×1 (3–5 hari) atau Kotrimoksazol 960 mg 2×1 (3 hari bila resistensi lokal <20%).',
      ['safe', 'Nitrofurantoin aman di TM1–TM2 (hindari >38 mgg/aterm!), Fosfomisin 3 g SD & Sefiksim aman!'],
      ['avoid', 'eGFR <30: KONTRAINDIKASI Nitrofurantoin (tidak mencapai kadar urin & neurotoksik)! Ganti Sefiksim/Amox-Clav!'],
      'Minum air cukup, jangan menahan BAK, cebok dari depan ke belakang; bila demam/nyeri pinggang = pielonefritis.',
      null),

    mk('isk_bumil', 'Ginjal & Obgyn', 'ISK pada Ibu Hamil (Sistitis / Bakteriuria Asimtomatik)', '4A', 'isk bumil ibu hamil nyeri bak sefiksim amoksisilin',
      [['Sefiksim cap 200 mg (atau Sefaleksin 500 mg 2×1 / Amoksisilin-Klavulanat 625 mg 3×1)', 'S 2 dd cap I selama 5–7 hari', 'No. XIV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn nyeri/demam', 'No. X']],
      'Alternatif: Fosfomisin 3 g PO dosis tunggal atau Nitrofurantoin 100 mg 2×1 (5 hr — hindari usia kehamilan ≥38 minggu!).',
      ['safe', 'REGIMEN KHUSUS AMAN IBU HAMIL! HINDARI Fluorokuinolon, Tetrasiklin, & Kotrimoksazol (TM1/TM3)!'],
      ['adjust', 'eGFR <30: Sefiksim 200 mg tiap 24 jam (atau Amox-Clav 625 mg tiap 12 jam).'],
      'Wajib kultur urin ulang 1–2 minggu pasca-terapi untuk memastikan sterilitas (cegah pielonefritis & persalinan prematur).',
      null),

    mk('pielonefritis_ringan', 'Ginjal & Obgyn', 'Pielonefritis Akut Ringan (Rawat Jalan — Non-Hamil)', '4A', 'nyeri pinggang cva demam menggigil isk atas',
      [['Siprofloksasin tab 500 mg (atau Levofloksasin 750 mg 1×1 5 hr)', 'S 2 dd tab I selama 7 hari', 'No. XIV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam', 'No. XV']],
      'Bila resistensi kuinolon tinggi: Ceftriaxone 1 g IV dosis awal → lanjut Sefiksim 200 mg 2×1 (10–14 hari).',
      ['avoid', 'Pielonefritis pada IBU HAMIL wajib RAWAT INAP + Ceftriaxone 1–2 g IV/24 jam!'],
      ['adjust', 'eGFR <30: Siprofloksasin 500 mg tiap 24 jam; evaluasi rawat inap bila AKI/muntah/sepsis.'],
      'Red flag sepsis, muntah hebat tidak bisa minum, batu obstruksi, atau tidak membaik 48 jam → IGD rawat inap!',
      null),

    mk('uretritis_go_ngo', 'Ginjal & Obgyn', 'Uretritis / Servisitis Gonore + Klamidia (CDC 2024 Dual Therapy)', '4A', 'kencing nanah duh tubuh gonore klamidia ceftriaxone doksisiklin',
      [['Ceftriaxone inj 500 mg IM (1 g bila BB ≥150 kg)', 'Dosis tunggal IM (dilarutkan lidokain 1%)', 'No. I'], ['Doksisiklin cap 100 mg', 'S 2 dd cap I selama 7 hari (eradikasi Chlamydia)', 'No. XIV']],
      'Bila IM tidak tersedia: Sefiksim 800 mg PO dosis tunggal + Doksisiklin 100 mg 2×1 (7 hr). Alergi/Bumil: ganti Doksisiklin → Azitromisin 1 g PO SD!',
      ['avoid', 'BUMIL: Ceftriaxone 500 mg IM SD + AZITROMISIN 1 g PO dosis tunggal (HINDARI Doksisiklin!).'],
      ['safe', 'Ceftriaxone & Doksisiklin keduanya aman tanpa penyesuaian dosis CKD!'],
      'WAJIB obati pasangan seksual (EPT), abstain 7 hari, & skrining HIV/Sifilis.',
      null),

    mk('bv', 'Ginjal & Obgyn', 'Bakterial Vaginosis (BV — Clue Cells / Bau Amis)', '4A', 'keputihan bau amis bv metronidazol klindamisin',
      [['Metronidazol tab 500 mg', 'S 2 dd tab I pc selama 7 hari', 'No. XIV']],
      'Alternatif: Klindamisin 300 mg S 2 dd cap I selama 7 hari (atau Metronidazol gel intravagina 0,75% 5 hari).',
      ['safe', 'Metronidazol 500 mg 2×1 (7 hari) atau Klindamisin 300 mg 2×1 aman untuk BV simtomatik pada bumil.'],
      ['safe', 'Aman pada CKD tanpa penyesuaian.'],
      'Hindari douching vagina & alkohol selama minum Metronidazol; pasangan pria tidak perlu terapi rutin.',
      null),

    mk('kvv', 'Ginjal & Obgyn', 'Kandidiasis Vulvovaginalis (Keputihan Gatal Bergumpal)', '4A', 'keputihan gatal seperti susu basi jamur flukonazol klotrimazol',
      [['Flukonazol cap 150 mg', 'S 1 dd cap I dosis tunggal (Single Dose)', 'No. I']],
      'Alternatif topikal / Bumil: Klotrimazol 500 mg tablet vagina dosis tunggal (atau 100 mg 6 malam).',
      ['avoid', 'HINDARI Flukonazol oral pada ibu hamil! WAJIB pakai Klotrimazol / Mikonazol intravagina 7 hari.'],
      ['safe', 'Flukonazol 150 mg dosis tunggal tidak memerlukan penyesuaian pada CKD.'],
      'Jaga area genital kering, pakaian dalam katun longgar; bila berulang ≥4×/tahun → skrining DM & HIV.',
      null),

    mk('trikomoniasis', 'Ginjal & Obgyn', 'Trikomoniasis (Keputihan Kuning Hijau Berbusa)', '4A', 'keputihan berbusa strawberry cervix trichomonas metronidazol',
      [['Metronidazol tab 500 mg', 'S 2 dd tab I pc selama 7 hari (wanita — CDC: 7 hari lebih efektif dari SD 2 g!)', 'No. XIV']],
      'Pria: Metronidazol 2 g PO dosis tunggal.',
      ['safe', 'Metronidazol 500 mg 2×1 (7 hari) aman pada semua trimester untuk trikomoniasis simtomatik.'],
      ['safe', 'Aman pada CKD.'],
      'WAJIB obati pasangan seksual bersamaan & tunda hubungan hingga keduanya selesai terapi.',
      null),

    mk('sifilis_dini', 'Ginjal & Obgyn', 'Sifilis Primer / Sekunder (Ulkus Durum / Ruam Palmoplantar)', '4A', 'sifilis raja singa ulkus durum tidak nyeri benzatin penisilin',
      [['Benzatin Penisilin G inj 2,4 juta IU IM', 'Dosis tunggal IM (1,2 juta IU bokong kanan + 1,2 juta IU bokong kiri)', 'No. I']],
      'Alergi penisilin (NON-HAMIL): Doksisiklin 100 mg S 2 dd cap I selama 14 hari. BUMIL alergi penisilin → desensitisasi penisilin!',
      ['safe', 'Benzatin Penisilin G adalah SATU-SATUNYA terapi efektif mencegah sifilis kongenital!'],
      ['safe', 'Aman tanpa penyesuaian dosis CKD.'],
      'Edukasi reaksi Jarisch-Herxheimer (demam 24 jam pertama, bukan alergi); follow-up titer RPR/VDRL bulan ke-3, 6, 12.',
      null),

    mk('he_ringan', 'Ginjal & Obgyn', 'Emesis / Hiperemesis Gravidarum Ringan', '4A', 'mual muntah hamil emesis piridoksin doxylamine ondansetron',
      [['Piridoksin (Vitamin B6) tab 10–25 mg', 'S 3 dd tab I', 'No. XXX'], ['Doksilamin 10 mg (atau Metoklopramid 10 mg / Ondansetron 4 mg prn)', 'S 1–3 dd tab I bila mual berat', 'No. XV']],
      'Bila dehidrasi/ketonuria ≥2+ tidak masuk oral → rawat inap RL/NaCl + Tiamin 100 mg IV (SEBELUM dekstrosa, cegah Wernicke!).',
      ['safe', 'Piridoksin (B6) + Doksilamin adalah lini-1 aman kehamilan (ACOG/POGI).'],
      ['safe', 'Aman pada CKD.'],
      'Makan porsi kecil sering (biskuit kering pagi hari), hindari makanan berlemak/berbau tajam.',
      null),

    mk('anemia_bumil', 'Ginjal & Obgyn', 'Anemia Defisiensi Besi pada Ibu Hamil (Hb <11 g/dL)', '4A', 'anemia bumil hb rendah tablet tambah darah fe folat',
      [['Ferrous Sulfat / Fumarat (setara 60–120 mg besi elemental)', 'S 1–2 dd tab I (selang-seling / pagi perut kosong + vit C)', 'No. XXX'], ['Asam Folat tab 400 mcg', 'S 1 dd tab I', 'No. XXX']],
      'Bila mual berat dengan sulfat: ganti besi fumarat/polimaltosa atau konsumsi selang sehari (alternate-day dosing meningkatkan absorpsi!).',
      ['safe', 'Terapi wajib untuk ibu hamil anemia.'],
      ['safe', 'Aman pada CKD; evaluasi respons Hb dalam 2–4 minggu.'],
      'Hindari minum bersamaan teh/kopi/susu/kalsium (jarak ≥2 jam); feses gelap kehitaman adalah efek normal.',
      null),

    mk('pe_profilaksis', 'Ginjal & Obgyn', 'Hipertensi Kronik Kehamilan / Profilaksis Preeklampsia', '4A', 'preeklampsia hipertensi hamil metildopa nifedipin aspirin',
      [['Nifedipin OROS tab 30 mg (atau Metildopa 250–500 mg 2–3×1)', 'S 1 dd tab I (target TD <140/90)', 'No. XXX'], ['Aspirin dosis rendah 80–160 mg (profilaksis PE risiko tinggi, mulai UK 12–16 mgg)', 'S 1 dd tab I malam', 'No. XXX'], ['Kalsium Karbonat tab 500 mg', 'S 2–3 dd tab I (1–1,5 g/hr)', 'No. LX']],
      'HINDARI ACEi/ARB & Atenolol selama kehamilan!',
      ['safe', 'Nifedipin, Metildopa, Labetalol, & Aspirin dosis rendah aman untuk kehamilan!'],
      ['safe', 'Nifedipin & Metildopa aman pada CKD.'],
      'Red flag PEB: nyeri kepala hebat, pandangan kabur, nyeri epigastrium, TD ≥160/110 → segera IGD (MgSO4!).',
      null),

    mk('mastitis', 'Ginjal & Obgyn', 'Mastitis Laktasi (Infeksi Payudara Menyusui)', '4A', 'payudara bengkak merah demam menyusui mastitis kloksasilin',
      [['Sefaleksin cap 500 mg (atau Dikloksasilin / Kloksasilin 500 mg 4×1)', 'S 4 dd cap I selama 10–14 hari', 'No. XL'], ['Ibuprofen tab 400 mg (atau Parasetamol 500 mg)', 'S 3 dd tab I pc', 'No. XV']],
      'Alergi beta-laktam: Klindamisin 300 mg S 3 dd cap I (10 hari).',
      ['safe', 'Sefaleksin, Kloksasilin, Ibuprofen, & Parasetamol AMAN untuk ibu menyusui!'],
      ['adjust', 'eGFR <30: Sefaleksin 500 mg tiap 12 jam; ganti Ibuprofen → Parasetamol.'],
      'WAJIB teruskan menyusui / pompa ASI agar saluran susu tidak tersumbat! Bila teraba fluktuasi (abses) → rujuk insisi drainase.',
      null),

    mk('dismenore', 'Ginjal & Obgyn', 'Dismenore Primer (Nyeri Haid)', '4A', 'nyeri haid menstruasi asam mefenamat ibuprofen',
      [['Asam Mefenamat tab 500 mg (atau Ibuprofen 400 mg)', 'S 3 dd tab I pc saat nyeri (1–3 hari pertama haid)', 'No. IX']],
      'Bila gastritis/alergi NSAID: Parasetamol 500–1000 mg 3×1 + kompres hangat perut bawah.',
      ['avoid', 'Tidak relevan pada kehamilan; pastikan bukan kehamilan ektopik bila telat haid!'],
      ['avoid', 'CKD: hindari NSAID, gunakan Parasetamol + kompres hangat.'],
      'Paling efektif diminum sejak hari pertama mulai nyeri/haid; bila nyeri progresif berat → evaluasi endometriosis.',
      null),

    /* ── 5. INFEKSI TROPIS, PARASIT & HEMATOLOGI (12) ────────────────── */
    mk('dbd_rj', 'Infeksi Tropis', 'Demam Dengue / DBD Tanpa Warning Signs (Rawat Jalan)', '4A', 'dbd dengue demam berdarah trombosit turun parasetamol',
      [['Parasetamol tab 500 mg', 'S 3–4 dd tab I prn demam ≥38°C (JANGAN NSAID/Aspirin!)', 'No. XV'], ['Oralit / Cairan Isotonik', 'Minum 2–2,5 L/hari (susu, jus, oralit, sup)', 'No. X']],
      'KONTRAINDIKASI MUTLAK: Aspirin, Ibuprofen, Asam Mefenamat, Ketorolac, & Steroid (risiko perdarahan GI & Reye)!',
      ['safe', 'Parasetamol & hidrasi oral aman; ibu hamil dengan dengue sebaiknya diawasi ketat/rawat inap.'],
      ['safe', 'Parasetamol aman pada CKD; sesuaikan volume cairan bila CKD oliguria.'],
      'Cek darah rutin (Hb/Ht/PLT) tiap hari sejak hari demam ke-3! RED FLAG (ke IGD segera): nyeri perut hebat, muntah persisten, mimisan/gusi berdarah, letargi, Ht naik ≥20% + PLT <100.000.',
      { drug: 'Parasetamol sirup 120 mg/5 mL', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: '10–15 mg/kg/kali tiap 4–6 jam (maks 60 mg/kg/hari). JANGAN beri Ibuprofen!' }),

    mk('malaria_vivax', 'Infeksi Tropis', 'Malaria Plasmodium vivax / ovale (Kemenkes / WHO)', '4A', 'malaria vivax menggigil dhp primakuin',
      [['Dihidroartemisinin-Piperakuin (DHP 40/320 mg)', 'S 1 dd tab III (BB 41–59 kg) / tab IV (≥60 kg) selama 3 hari', 'No. IX–XII'], ['Primakuin tab 15 mg (cegah relaps hipnozoit)', 'S 1 dd tab I (0,25 mg/kg/hr) selama 14 hari', 'No. XIV']],
      'Konsumsi DHP sesudah makan (lemak meningkatkan absorpsi Piperakuin).',
      ['avoid', 'BUMIL: DHP 3 hari AMAN (TM1–3 WHO 2024!), tetapi KONTRAINDIKASI MUTLAK PRIMAKUIN (risiko hemolisis G6PD janin)!'],
      ['safe', 'DHP & Primakuin umumnya tidak butuh penyesuaian dosis pada CKD.'],
      'Evaluasi G6PD sebelum Primakuin bila memungkinkan; pantau urin gelap (hemolisis) & cek ulang apus darah H3/H7/H28.',
      null),

    mk('malaria_falciparum', 'Infeksi Tropis', 'Malaria Plasmodium falciparum Tanpa Komplikasi', '4A', 'malaria falciparum dhp primakuin dosis tunggal',
      [['Dihidroartemisinin-Piperakuin (DHP 40/320 mg)', 'S 1 dd tab III (BB 41–59 kg) / tab IV (≥60 kg) selama 3 hari', 'No. IX–XII'], ['Primakuin tab 15 mg (gametosida)', 'S 1 dd tab I (0,25 mg/kg) DOSIS TUNGGAL hari ke-1 saja', 'No. I']],
      'Bila malaria berat (penurunan kesadaran, ikterus, anemia berat, AKI, parasitemia >5%) → Artesunat IV 2,4 mg/kg (<20 kg: 3,0 mg/kg) CITO!',
      ['avoid', 'BUMIL: DHP 3 hari aman (WHO 2024), TAPI HINDARI Primakuin!'],
      ['safe', 'Aman pada CKD tanpa penyesuaian dosis.'],
      'Minum bersama makanan; bila muntah <30 menit ulangi dosis penuh.',
      null),

    mk('leptospirosis', 'Infeksi Tropis', 'Leptospirosis Ringan (Pasca-Banjir, Nyeri Betis, Mata Merah)', '4A', 'leptospirosis banjir nyeri gastroknemius doksisiklin',
      [['Doksisiklin cap 100 mg', 'S 2 dd cap I pc dengan air banyak selama 7 hari', 'No. XIV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam', 'No. X']],
      'Alternatif / Anak <8 th / Bumil: Amoksisilin 500 mg 3×1 (7 hari) atau Azitromisin 500 mg 1×1 (3 hari).',
      ['avoid', 'HINDARI Doksisiklin pada bumil & anak <8 tahun! Ganti Amoksisilin 500 mg 3×1 atau Azitromisin!'],
      ['safe', 'Doksisiklin aman pada CKD! Bila ikterus + AKI + perdarahan (Weil\'s disease) → rawat inap Ceftriaxone IV!'],
      'Minum Doksisiklin posisi tegak + air penuh (cegah esofagitis). Pantau volume urin & warna sklera.',
      { drug: 'Amoksisilin sirup 125 mg/5 mL (Leptospirosis Anak <8 th)', mgKgDay: 45, freq: 3, maxDay: 1500, concMg5ml: 125, note: '30–50 mg/kg/hari dibagi 3 dosis selama 7 hari.' }),

    mk('filariasis', 'Infeksi Tropis', 'Filariasis Limfatik (W. bancrofti / B. malayi)', '4A', 'kaki gajah filaria dec albendazol',
      [['Dietilkarbamazin (DEC) tab 100 mg', 'S 3 dd 2 mg/kg (6 mg/kg/hari) selama 12 hari', 'No. XXXVI'], ['Parasetamol tab 500 mg (redakan reaksi demam mati cacing)', 'S 3 dd tab I prn', 'No. XV']],
      'Bila program POPM (eliminasi massal): DEC 6 mg/kg + Albendazol 400 mg dosis tunggal.',
      ['avoid', 'Tunda DEC & Albendazol selama kehamilan & anak <2 tahun.'],
      ['adjust', 'CKD berat: turunkan dosis DEC sesuai klirens ginjal (ekskresi renal).'],
      'Perawatan kaki bengkak (cuci sabun harian, elevasi, cegah infeksi sekunder bakteri).',
      null),

    mk('cacing_soil', 'Infeksi Tropis', 'Askariasis / Trikuriasis / Cacing Tambang (STH)', '4A', 'cacingan ascaris trichuris ankilostoma albendazol pirantel',
      [['Albendazol tab 400 mg', 'S 1 dd tab I dosis tunggal (Trikuriasis: 3 hari berturut-turut!)', 'No. I–III']],
      'Alternatif: Mebendazol 500 mg SD (atau 100 mg 2×1 selama 3 hr) atau Pirantel Pamoat 10 mg/kg SD (aman bumil/anak <2 th).',
      ['caution', 'Hindari Albendazol di TM1 (boleh TM2–3 bila anemia/beban berat); Pirantel Pamoat lebih aman.'],
      ['safe', 'Albendazol dosis singkat aman pada CKD.'],
      'Obati anggota keluarga serumah, potong kuku, cuci tangan, pakai alas kaki (cegah cacing tambang).',
      null),

    mk('enterobiasis', 'Infeksi Tropis', 'Enterobiasis (Cacing Kremi — Gatal Anus Malam Hari)', '4A', 'cacing kremi gatal dubur malam enterobius pirantel albendazol',
      [['Albendazol tab 400 mg (atau Pirantel Pamoat 10 mg/kg)', 'S 1 dd tab I dosis tunggal — ULANG 2 minggu kemudian!', 'No. II']],
      'Alternatif: Mebendazol 100 mg dosis tunggal, ulang 2 minggu kemudian.',
      ['caution', 'Pilih Pirantel Pamoat pada kehamilan.'],
      ['safe', 'Aman pada CKD.'],
      'WAJIB ulang dosis hari ke-14 (mencegah autoinfeksi telur), obati seluruh penghuni rumah, cuci sprei air panas.',
      null),

    mk('taeniasis', 'Infeksi Tropis', 'Taeniasis (Cacing Pita — T. saginata / T. solium)', '4A', 'cacing pita praziquantel taenia',
      [['Praziquantel tab 600 mg', 'S 1 dd 5–10 mg/kgBB dosis tunggal sesudah makan', 'No. I']],
      'Alternatif: Niklosamid 2 g kunyah dosis tunggal (tidak diserap usus).',
      ['safe', 'WHO: Praziquantel aman pada kehamilan >TM1 & menyusui (hindari bila curiga neurosistiserkosis tanpa rawat!).'],
      ['safe', 'Aman pada CKD.'],
      'Masak daging sapi/babi matang sempurna; periksa gejala kejang sebelum terapi (singkirkan sistiserkosis).',
      null),

    mk('adb_dewasa', 'Infeksi Tropis', 'Anemia Defisiensi Besi (ADB) Dewasa', '4A', 'anemia pucat lemas hb rendah mikrositik sulfas ferosus',
      [['Ferrous Sulfat tab 300 mg (60 mg elemental Fe)', 'S 1–2 dd tab I perut kosong (atau selang sehari + Vit C 250 mg)', 'No. XXX']],
      'Lanjutkan 3–6 bulan SETELAH Hb normal untuk mengisi cadangan Feritin!',
      ['safe', 'Aman & esensial pada ibu hamil anemia.'],
      ['safe', 'Aman pada CKD (pada CKD G4–G5 bila absorpsi buruk pertimbangkan besi IV).'],
      'WAJIB cari sumber perdarahan kronis (menoragia, tukak lambung/NSAID, cacing tambang, keganasan kolon pada >50 th)!',
      { drug: 'Besi Elemental Drop / Sirup Anak', mgKgDay: 4, freq: 1, maxDay: 60, concMg5ml: 15, note: 'IDAI: 3–6 mg/kg/hari besi elemental selama 2–3 bulan pasca Hb normal.' }),

    mk('varisela', 'Infeksi Tropis', 'Varisela (Cacar Air — Onset <24–48 Jam Dewasa/Remaja)', '4A', 'cacar air vesikel lenting gatal asiklovir',
      [['Asiklovir tab 800 mg', 'S 5 dd tab I selama 7 hari (mulai <24–48 jam ruam!)', 'No. XXXV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn demam (JANGAN Aspirin!)', 'No. X'], ['Bedak Salisil / Kalami Lotion', 'S ue oles tipis pada lesi belum pecah', 'No. I']],
      'Alternatif: Valasiklovir 1000 mg S 3 dd tab I selama 7 hari (lebih praktis).',
      ['safe', 'Asiklovir aman pada kehamilan & direkomendasikan bila onset <24 jam (cegah pneumonia varisela)!'],
      ['adjust', 'eGFR 10–25: Asiklovir 800 mg tiap 8 jam; eGFR <10: 800 mg tiap 12 jam! (Hidrasi cukup cegah nefropati kristal).'],
      'Isolasi hingga semua lesi menjadi krusta kering; JANGAN garuk (cegah infeksi sekunder & skar).',
      { drug: 'Asiklovir (Anak risiko tinggi / remaja >12 th)', mgKgDose: 20, freq: 4, maxDose: 800, maxDay: 3200, concMg5ml: 200, note: '20 mg/kg/kali 4×/hari (5 hari); anak sehat <12 th umumnya cukup suportif.' }),

    mk('herpes_zoster', 'Infeksi Tropis', 'Herpes Zoster (Ruam Dermatomal Nyeri — <72 Jam)', '4A', 'cacar ular dampa dermatomal vesikel berkelompok asiklovir valasiklovir',
      [['Valasiklovir tab 1000 mg (atau Asiklovir 800 mg 5×1)', 'S 3 dd tab I selama 7 hari (mulai <72 jam)', 'No. XXI'], ['Parasetamol 500 mg / Gabapentin 300 mg malam (bila nyeri neuropatik berat)', 'S 3 dd tab I prn nyeri', 'No. XV']],
      'Bila mengenai ujung hidung (Hutchinson sign / HZO) → rujuk Mata CITO!',
      ['safe', 'Asiklovir / Valasiklovir aman pada kehamilan; hindari Gabapentin kecuali indikasi kuat.'],
      ['adjust', 'eGFR 10–29: Valasiklovir 1000 mg tiap 24 jam (atau Asiklovir 800 mg tiap 8–12 jam)!'],
      'Kompres dingin NaCl 0,9% pada vesikel pecah; terapi dini <72 jam menurunkan risiko Neuralgia Pascaherpes (NPH).',
      null),

    mk('demam_viral', 'Infeksi Tropis', 'Chikungunya / Demam Viral Akut dengan Artralgia', '4A', 'chikungunya nyeri sendi demam parasetamol',
      [['Parasetamol tab 500 mg', 'S 3–4 dd tab I prn demam/nyeri sendi', 'No. XV'], ['Oralit / Cairan Cukup', 'Minum minimal 2 L/hari', 'No. VI']],
      'TUNDA NSAID sampai DBD benar-benar tersingkirkan (trombosit & hematokrit aman)!',
      ['safe', 'Parasetamol aman pada kehamilan.'],
      ['safe', 'Parasetamol aman pada CKD.'],
      'Istirahat sendi & kompres hangat/dingin; bila artralgia menetap >2 minggu setelah fase akut aman → baru pertimbangkan NSAID.',
      null),

    /* ── 6. ANAK / PEDIATRI KHUSUS (10) ──────────────────────────────── */
    mk('diare_anak', 'Anak (IKA)', 'Diare Akut Anak (5 Pilar Lintas Diare — IDAI)', '4A', 'diare anak mencret bayi oralit zinc dehidrasi',
      [['Oralit 200 mL (Rencana A: <2 th 50–100 mL; ≥2 th 100–200 mL tiap BAB; Rencana B: 75 mL/kg dalam 3 jam)', 'S prn tiap kali BAB cair / muntah', 'No. X'], ['Zinc tab dispersibel 20 mg (<6 bln: 10 mg)', 'S 1 dd tab I dilarutkan air/ASI selama 10 HARI PENUH!', 'No. X']],
      'JANGAN berikan Loperamid, Attapulgit, atau antibiotik rutin pada diare cair anak! Lanjutkan ASI & makanan.',
      ['safe', 'Khusus pasien anak.'],
      ['safe', 'Pantau tanda overhidrasi bila ada kelainan ginjal anak.'],
      'Ajarkan ibu tanda bahaya: anak letargi/tidak mau minum, mata sangat cekung, cubitan perut kembali sangat lambat, BAB darah.',
      { drug: 'Oralit Rencana B (Dehidrasi Ringan-Sedang — total 3 jam)', mgKgDose: 75, freq: 1, maxDose: 2000, maxDay: 3000, concMg5ml: 5, note: '75 mL/kgBB dalam 3 jam pertama + Zinc 20 mg 1×1 (10 hr) [10 mg bila <6 bln].' }),

    mk('pneumonia_anak', 'Anak (IKA)', 'Pneumonia Anak Rawat Jalan (MTBS — Napas Cepat Tanpa Tarikan Dinding Dada)', '4A', 'pneumonia anak batuk napas cepat mtbs amoksisilin',
      [['Amoksisilin sirup 125 mg/5 mL atau 250 mg/5 mL', '80–90 mg/kg/hari dibagi 2 dosis selama 5 hari (gunakan kalkulator BB di atas!)', 'No. II fls'], ['Parasetamol sirup 120 mg/5 mL', '10–15 mg/kg/kali prn demam ≥38°C', 'No. I fls']],
      'Alergi penisilin: Azitromisin 10 mg/kg H1 → 5 mg/kg H2–5.',
      ['safe', 'Khusus pasien anak.'],
      ['adjust', 'Sesuaikan interval Amoksisilin bila ada gangguan ginjal.'],
      'Kontrol wajib dalam 2 hari! Red flag rawat inap: SpO2 <92%, tarikan dinding dada ke dalam berat, stridor, tidak bisa minum/menyusu.',
      { drug: 'Amoksisilin sirup 250 mg/5 mL (High-Dose MTBS)', mgKgDay: 80, freq: 2, maxDay: 3000, concMg5ml: 250, note: '80–90 mg/kg/hari dibagi 2 dosis selama 5 hari.' }),

    mk('kejang_demam', 'Anak (IKA)', 'Kejang Demam Sederhana Anak (IDAI)', '4A', 'kejang demam anak diazepam rektal parasetamol',
      [['Parasetamol sirup 120 mg/5 mL', '10–15 mg/kg/kali tiap 4–6 jam saat demam', 'No. I fls'], ['Diazepam Rektal 5 mg (<12 kg) atau 10 mg (≥12 kg)', 'S prn masukkan rektal bila kejang >5 menit di rumah (maks 2× jarak 5 mnt)', 'No. II tube']],
      'Saat demam (profilaksis intermiten kasus tertentu): Diazepam PO 0,3 mg/kg/kali tiap 8 jam selama 48 jam pertama demam.',
      ['safe', 'Khusus pasien anak.'],
      ['safe', 'Aman untuk dosis akut.'],
      'Edukasi orang tua: JANGAN masukkan sendok/kopi ke mulut saat kejang, miringkan anak, bawa ke IGD bila kejang >5 mnt atau berulang.',
      { drug: 'Parasetamol sirup 120 mg/5 mL', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Diazepam rektal: BB <12 kg = 5 mg; BB ≥12 kg = 10 mg.' }),

    mk('croup_anak', 'Anak (IKA)', 'Croup / Laringotrakeobronkitis Ringan-Sedang (Batuk Menggonggong)', '4A', 'croup batuk menggonggong stridor deksametason anak',
      [['Deksametason tab/sirup (0,15–0,6 mg/kgBB)', 'Dosis tunggal PO (maks 10–16 mg)', 'No. I']],
      'Bila stridor saat istirahat (sedang-berat): tambah Nebulisasi Epinefrin rasemik/L-epinefrin di IGD & observasi 3–4 jam!',
      ['safe', 'Khusus pasien anak.'],
      ['safe', 'Dosis tunggal steroid aman.'],
      'Tenangkan anak (tangisan memperburuk stridor); red flag: sianosis, retraksi berat, drooling (singkirkan epiglotitis!).',
      { drug: 'Deksametason PO (0,6 mg/kg dosis tunggal)', mgKgDose: 0.6, freq: 1, maxDose: 12, maxDay: 12, concMg5ml: 0.5, note: '0,15–0,6 mg/kg dosis tunggal PO (umumnya pakai tablet gerus 0,5 mg karena sediaan sirup rendah).' }),

    mk('bronkiolitis', 'Anak (IKA)', 'Bronkiolitis Ringan Bayi (<2 Tahun · RSV)', '4A', 'bronkiolitis bayi mengi pilek nacl suportif',
      [['NaCl 0,9% Tetes Hidung (Saline Drops)', 'S prn 2–3 tetes sebelum menyusu/tidur + suction lembut', 'No. I'], ['Parasetamol Drop 100 mg/mL (bila demam)', '10–15 mg/kg/kali prn demam', 'No. I']],
      'IDAI/AAP: TIDAK direkomendasikan rutin salbutamol, kortikosteroid, maupun antibiotik pada bronkiolitis viral!',
      ['safe', 'Khusus bayi/anak <2 tahun.'],
      ['safe', 'Suportif aman.'],
      'Pastikan hidrasi/ASI adekuat (porsi kecil sering); rawat inap bila SpO2 <92%, apnea, retraksi berat, atau dehidrasi.',
      null),

    mk('kandidiasis_oral_bayi', 'Anak (IKA)', 'Kandidiasis Oral Bayi (Oral Thrush)', '4A', 'sariawan putih lidah bayi jamur nistatin drop',
      [['Nistatin Suspensi Oral 100.000 IU/mL', 'S 4 dd 1–2 mL (diteteskan di kiri-kanan mukosa mulut) selama 7–14 hari', 'No. I fls']],
      'Alternatif: Mikonazol oral gel 2% oles tipis 4×/hari (HATI-HATI pada bayi <4–6 bulan: risiko tersedak!).',
      ['safe', 'Nistatin tidak diserap sistemik — sangat aman untuk bayi & ibu menyusui (oles juga puting bila nyeri).'],
      ['safe', 'Aman tanpa efek renal.'],
      'Sterilkan dot/botol susu & lanjutkan Nistatin 2 hari setelah bercak putih menghilang.',
      null),

    mk('impetigo_anak', 'Anak (IKA)', 'Impetigo Krustosa / Bulosa Anak', '4A', 'koreng madu impetigo kulit anak mupirosin sefaleksin',
      [['Mupirosin 2% Salep (lesi terbatas ≤3 lesi)', 'S 3 dd ue oles tipis selama 5–7 hari (setelah kompres NaCl 0,9% lepas krusta)', 'No. I tube'], ['Sefaleksin sirup (bila lesi luas / bullosa / demam)', '25–50 mg/kg/hari dibagi 3–4 dosis (7 hari)', 'No. I fls']],
      'Alternatif topikal: Asam Fusidat 2% krim 3×/hari. Curiga MRSA luas: Klindamisin atau Kotrimoksazol.',
      ['safe', 'Mupirosin & Sefaleksin aman.'],
      ['safe', 'Topikal aman.'],
      'Sangat menular: pisahkan handuk, potong kuku anak, cuci tangan; pantau urin keruh 1–3 mgg kemudian (GNAPS).',
      { drug: 'Sefaleksin sirup 125 mg/5 mL (Impetigo Luas)', mgKgDay: 40, freq: 3, maxDay: 2000, concMg5ml: 125, note: '25–50 mg/kg/hari dibagi 3 dosis selama 7 hari.' }),

    mk('faringitis_anak', 'Anak (IKA)', 'Faringotonsilitis Bakterial Anak (GAS)', '4A', 'radang tenggorokan anak amandel amoksisilin sirup',
      [['Amoksisilin sirup 125 mg/5 mL', '50 mg/kg/hari dibagi 2 dosis selama 10 hari (maks 1000 mg/hari)', 'No. II fls'], ['Parasetamol sirup 120 mg/5 mL', '10–15 mg/kg/kali prn demam/nyeri', 'No. I fls']],
      'Alergi penisilin: Azitromisin 12 mg/kg 1×1 selama 5 hari.',
      ['safe', 'Khusus pasien anak.'],
      ['adjust', 'Sesuaikan interval bila eGFR anak menurun.'],
      'Konsumsi penuh 10 hari mencegah komplikasi Demam Rematik Akut.',
      { drug: 'Amoksisilin sirup 125 mg/5 mL', mgKgDay: 50, freq: 2, maxDay: 1000, concMg5ml: 125, note: '50 mg/kg/hari dibagi 2 dosis (10 hari).' }),

    mk('isk_anak', 'Anak (IKA)', 'ISK Anak Rawat Jalan (≥3 Bulan, Tanpa Tanda Sepsis)', '4A', 'isk anak nyeri pipis demam sefiksim amoxclav',
      [['Sefiksim sirup 100 mg/5 mL (atau Amoksisilin-Klavulanat)', '8 mg/kg/hari dibagi 2 dosis selama 7–10 hari', 'No. I fls'], ['Parasetamol sirup 120 mg/5 mL', '10–15 mg/kg/kali prn demam', 'No. I fls']],
      'Bayi <3 bulan atau tampak toksik/muntah → WAJIB rawat inap + antibiotik IV!',
      ['safe', 'Khusus pasien anak.'],
      ['adjust', 'Evaluasi USG ginjal & saluran kemih pada ISK febril pertama anak.'],
      'Ambil sampel urin (clean catch) sebelum antibiotik bila memungkinkan; edukasi higiene & atasi konstipasi.',
      { drug: 'Sefiksim sirup 100 mg/5 mL', mgKgDay: 8, freq: 2, maxDay: 400, concMg5ml: 100, note: '8 mg/kg/hari dibagi 2 dosis (7–10 hari).' }),

    mk('def_vit_a', 'Anak (IKA)', 'Suplementasi & Terapi Defisiensi Vitamin A (Xeroftalmia)', '4A', 'vitamin a rabun senja bitot anak biru merah',
      [['Vitamin A Kapsul Biru 100.000 IU (6–11 bln) / Merah 200.000 IU (≥12 bln)', 'Terapi Xeroftalmia/Campak: beri Hari 1, Hari 2, & Hari 15!', 'No. III']],
      'Profilaksis rutin Posyandu: Februari & Agustus setiap tahun.',
      ['avoid', 'Dosis tinggi Vitamin A teratogenik pada ibu hamil! (Khusus anak).'],
      ['safe', 'Aman untuk dosis standar anak.'],
      'Wajib berikan 2 dosis (H1 & H2) pada semua anak dengan Campak (Morbili)!',
      null),

    /* ── 7. NEUROLOGI & MUSKULOSKELETAL (11) ─────────────────────────── */
    mk('tth', 'Neuro & Muskulo', 'Tension-Type Headache (Nyeri Kepala Tegang)', '4A', 'sakit kepala tegang tth seperti diikat parasetamol ibuprofen',
      [['Parasetamol tab 500–1000 mg (atau Ibuprofen 400 mg)', 'S 3 dd tab I pc prn nyeri kepala (maks 10–14 hari/bulan)', 'No. X']],
      'TTH kronik (profilaksis): Amitriptilin 10–25 mg 1×1 malam hari.',
      ['safe', 'Parasetamol lini-1 aman untuk bumil; hindari NSAID TM3.'],
      ['safe', 'Parasetamol aman pada CKD; hindari NSAID.'],
      'Batasi analgesik agar tidak terjadi Medication-Overuse Headache (MOH); relaksasi otot leher & tidur teratur.',
      null),

    mk('migrain', 'Neuro & Muskulo', 'Migrain Akut (Berdenyut Unilateral ± Aura)', '4A', 'migrain sakit kepala sebelah berdenyut sumatriptan ibuprofen',
      [['Ibuprofen tab 400–600 mg (atau Parasetamol 1000 mg)', 'S 1 tab segera saat onset nyeri (ulang 6–8 jam bila perlu)', 'No. X'], ['Sumatriptan tab 50 mg (bila serangan sedang-berat & gagal NSAID)', 'S 1 tab saat onset (boleh ulang 1× setelah 2 jam, maks 200 mg/hr)', 'No. IV'], ['Metoklopramid tab 10 mg (bila mual)', 'S 3 dd tab I prn mual', 'No. VI']],
      'Kontraindikasi Sumatriptan: PJK, hipertensi tidak terkontrol, riwayat stroke! Profilaksis (≥4 hari/bln): Propranolol 40–80 mg atau Amitriptilin.',
      ['caution', 'Bumil: Parasetamol 1000 mg + Metoklopramid 10 mg adalah lini-1; hindari Ergotamin (kontraindikasi mutlak!).'],
      ['caution', 'CKD: gunakan Parasetamol ± Sumatriptan (hindari NSAID!).'],
      'Minum obat segera saat awal nyeri di ruangan gelap tenang; catat pemicu migrain.',
      null),

    mk('bppv', 'Neuro & Muskulo', 'Vertigo Perifer / BPPV (Pusing Berputar Posisional)', '4A', 'vertigo pusing berputar bppv betahistin dimenhidrinat',
      [['Betahistin Mesilat tab 6 mg (atau 24 mg SR 2×1)', 'S 3 dd tab I–II pc selama 7–14 hari', 'No. XXI'], ['Dimenhidrinat tab 50 mg (bila mual muntah akut berat — maks 3 hari!)', 'S 3 dd tab I prn (jangan lama, menghambat kompensasi sentral)', 'No. IX']],
      'TERAPI UTAMA BPPV adalah Manuver Epley (canalith repositioning) + latihan Brandt-Daroff di rumah!',
      ['caution', 'Utamakan Manuver Epley tanpa obat pada ibu hamil; Dimenhidrinat prn jangka pendek relatif aman.'],
      ['safe', 'Betahistin & Dimenhidrinat aman pada CKD.'],
      'Singkirkan Vertigo Sentral (HINTS exam + defisit neurologis fokal/ataksia berat → stroke batang otak/serebelum CITO!).',
      null),

    mk('bells_palsy', 'Neuro & Muskulo', 'Bell\'s Palsy (Paresis N. VII Perifer Akut — <72 Jam)', '4A', 'wajah mencong mulut miring mata tidak menutup prednison',
      [['Prednison tab 5 mg (dosis 60 mg/hari = 12 tab/hari dibagi pagi-siang)', 'S 60 mg/hr × 5 hari → tapering 10 mg/hari (total 10 hari)', 'No. XC'], ['Artificial Tears (Carboxymethylcellulose) Tetes Mata', 'S 6 dd gtt I–II mata sakit + salep mata malam & plester kelopak saat tidur!', 'No. I']],
      'Bila sangat berat (House-Brackmann IV–VI): pertimbangkan tambahan Valasiklovir 1000 mg 3×1 (7 hari) BERSAMA Prednison.',
      ['caution', 'Prednison boleh dipertimbangkan (terutama TM2–3) bersama Sp.OG/Sp.N + proteksi kornea mutlak!'],
      ['safe', 'Prednison jangka pendek aman pada CKD (pantau GDS & TD).'],
      'Proteksi kornea (cegah ulkus kornea karena lagoftalmos!) & pastikan dahi ikut lumpuh (bedakan dari stroke sentral!).',
      null),

    mk('nyeri_neuropatik', 'Neuro & Muskulo', 'Nyeri Neuropatik / Neuropati Diabetik (Kesemutan Terbakar)', '4A', 'kesemutan baal nyeri saraf neuropati gabapentin pregabalin amitriptilin',
      [['Gabapentin cap 300 mg (mulai 100–300 mg malam, titrasi bertahap)', 'S 1–3 dd cap I (titrasi bertahap cegah pusing/ngantuk)', 'No. XXX'], ['Vitamin B1-B6-B12 (Neurotropik)', 'S 1 dd tab I pc', 'No. XXX']],
      'Alternatif lini-1: Amitriptilin 10–25 mg malam atau Pregabalin 75 mg 2×1 atau Duloksetin 30–60 mg 1×1.',
      ['caution', 'Hindari Gabapentin/Pregabalin rutin pada kehamilan kecuali manfaat > risiko.'],
      ['adjust', 'WAJIB SESUAIKAN DI CKD! eGFR 30–59: maks Gabapentin 200–700 mg/hr; eGFR 15–29: 200–300 mg/hr; eGFR <15: 100–300 mg tiap 48 jam!'],
      'Kontrol ketat HbA1c & periksa telapak kaki tiap hari (cegah ulkus diabetikum).',
      null),

    mk('lbp_mekanik', 'Neuro & Muskulo', 'Low Back Pain (LBP) Mekanik Akut Tanpa Red Flags', '4A', 'nyeri pinggang bawah lbp pegal pinggang ibuprofen eperison',
      [['Ibuprofen tab 400 mg (atau Natrium Diklofenak 50 mg 2×1 + Omeprazol bila risiko GI)', 'S 3 dd tab I pc (5–7 hari)', 'No. XV'], ['Eperison HCl tab 50 mg (opsional bila spasme otot berat)', 'S 3 dd tab I pc (maks 7 hari)', 'No. XV']],
      'Alternatif aman lambung/CKD: Parasetamol 500–1000 mg 3×1 + Natrium Diklofenak gel topikal.',
      ['avoid', 'HINDARI NSAID TM3 & Eperison pada bumil! Gunakan Parasetamol + kompres hangat & fisioterapi.'],
      ['avoid', 'CKD: HINDARI NSAID oral! Gunakan Parasetamol + topikal gel + fisioterapi.'],
      'Tetap aktif bergerak ringan (jangan tirah baring lama >2 hari!). RED FLAG (MRI/IGD): sindrom kauda ekuina (retensi urin/anestesi sadel), kelemahan tungkai progresif, demam/kanker.',
      null),

    mk('oa_lutut', 'Neuro & Muskulo', 'Osteoartritis (OA) Lutut Ringan-Sedang', '4A', 'nyeri lutut pengapuran sendi kaku pagi oa diklofenak gel',
      [['Natrium Diklofenak 1% Gel Topikal (Lini-1 OARSI/ACR!)', 'S 3–4 dd ue oles di sendi lutut', 'No. I tube'], ['Parasetamol tab 500 mg (atau Meloksikam 7,5–15 mg 1×1 + Omeprazol 20 mg bila nyeri berat)', 'S 3 dd tab I prn nyeri', 'No. XV']],
      'Bila risiko GI/kardiovaskular/CKD tinggi: utamakan NSAID topikal + Parasetamol (hindari NSAID oral jangka panjang!).',
      ['avoid', 'Hindari NSAID oral TM3.'],
      ['avoid', 'CKD: HINDARI NSAID oral! Gel topikal lokal + Parasetamol + penurunan BB & penguatan quadriceps.'],
      'Penurunan BB 5–10% + latihan penguatan otot paha depan (quadriceps) adalah terapi inti jangka panjang.',
      null),

    mk('ra_jembatan', 'Neuro & Muskulo', 'Artritis Reumatoid (Kontrol Nyeri Jembatan Sebelum DMARD Sp.PD-KR)', '4A', 'rematik sendi jari kaku pagi simetris metotreksat prednison',
      [['Meloksikam tab 7,5–15 mg (atau Prednison 5–10 mg pagi jangka pendek)', 'S 1 dd tab I pc sambil rujuk Sp.PD-KR untuk inisiasi Metotreksat!', 'No. XIV'], ['Omeprazol cap 20 mg (proteksi lambung)', 'S 1 dd cap I ac pagi', 'No. XIV']],
      'Diagnosis dini & inisiasi DMARD (Metotreksat + Asam Folat) oleh Sp.PD-KR mencegah erosi sendi permanen!',
      ['avoid', 'Metotreksat KONTRAINDIKASI MUTLAK hamil! Steroid dosis rendah & Hidroksiklorokuin aman di bawah supervisi.'],
      ['avoid', 'CKD: pilih Prednison dosis rendah jangka pendek (hindari NSAID!).'],
      'Kaku sendi pagi >1 jam simetris di MCP/PIP + RF/anti-CCP (+) → segera rujuk untuk DMARD.',
      null),

    mk('cts', 'Neuro & Muskulo', 'Carpal Tunnel Syndrome (CTS) Ringan-Sedang', '4A', 'kesemutan jari 1 2 3 malam hari phalen tinel',
      [['Wrist Splint Posisi Netral (Bidai Pergelangan Tangan)', 'Dipakai setiap malam saat tidur minimal 4–6 minggu', 'No. I'], ['Vitamin B6 / Neurotropik + Parasetamol / Ibuprofen jangka pendek', 'S 1 dd tab I pc', 'No. XV']],
      'Bila tidak membaik dengan splint 6 minggu → rujuk untuk injeksi steroid lokal / dekompresi.',
      ['safe', 'CTS kehamilan sangat sering (retensi cairan) — pakai Wrist Splint malam, biasanya membaik pascapersalinan!'],
      ['safe', 'Splint & Parasetamol aman pada CKD.'],
      'Kurangi fleksi/ekstensi pergelangan berulang; red flag: atrofi otot tenar → perlu evaluasi bedah.',
      null),

    mk('epilepsi_rumatan', 'Neuro & Muskulo', 'Epilepsi Umum — Pengawasan Rumatan Rawat Jalan', '4A', 'epilepsi ayan kejang berulang valproat levetirasetam',
      [['Asam Valproat ER 500 mg (atau Levetirasetam 500 mg 2×1 — pilihan lebih aman wanita usia subur!)', 'S 1–2 dd tab I rutin JANGAN putus mendadak!', 'No. LX']],
      'INGAT: Karbapenem (Meropenem) MENURUNKAN kadar Asam Valproat drastis 60–90% → bahaya status epileptikus!',
      ['avoid', 'ASAM VALPROAT KONTRAINDIKASI pada wanita hamil (Neural Tube Defect)! Pilih Levetirasetam atau Lamotrigin + Asam Folat 4 mg/hr!'],
      ['adjust', 'Levetirasetam perlu penyesuaian dosis pada CKD (eGFR <50); Asam Valproat tidak butuh penyesuaian renal.'],
      'Kepatuhan obat 100%, tidur cukup, hindari berenang/mengemudi sendiri sebelum bebas kejang sesuai aturan.',
      null),

    mk('luka_tetanus', 'Neuro & Muskulo', 'Perawatan Luka Akut & Profilaksis Tetanus (IGD/Poli)', '4A', 'luka robek hecting tetanus tt ats amoksisilin',
      [['Vaksin TT / Td 0,5 mL IM (bila imunisasi <3 dosis atau booster >5 th luka kotor / >10 th luka bersih)', 'Dosis tunggal IM di m. deltoideus (+ HTIG 250 IU IM bila luka kotor & riwayat <3 dosis!)', 'No. I'], ['Sefadroksil 500 mg / Amoksisilin-Klavulanat 625 mg (khusus luka kotor/gigitan/DM)', 'S 2–3 dd tab I selama 5 hari', 'No. XV'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn nyeri', 'No. X']],
      'Luka bersih minor jahit primer umumnya TIDAK butuh antibiotik oral rutin; cuci irigasi NaCl 0,9% berlimpah adalah kunci!',
      ['safe', 'Vaksin Td/TT, HTIG, Amox-Clav, & Parasetamol aman untuk ibu hamil!'],
      ['adjust', 'eGFR <30: sesuaikan interval Amox-Clav / Sefadroksil tiap 12–24 jam.'],
      'Jaga luka kering & bersih, kontrol ganti balutan H+2/3, angkat jahitan wajah 5 hr / tubuh 7–10 hr / sendi 10–14 hr.',
      null),

    /* ── 8. KULIT & KELAMIN — DV (14) ────────────────────────────────── */
    mk('dermatitis_atopik', 'Kulit (DV)', 'Dermatitis Atopik (Eksim — Fase Akut & Rumatan)', '4A', 'eksim atopik gatal lipat siku hidrokortison mometason pelembap',
      [['Mometason Furoat 0,1% Krim (tubuh/ekstremitas) atau Hidrokortison 1–2,5% Krim (wajah/lipatan/bayi)', 'S 1–2 dd ue oles tipis pada lesi merah (maks 2 minggu)', 'No. I tube'], ['Emolien / Pelembap Ceramide/Vaselin (WAJIB!)', 'S 2–3 dd ue oles seluruh tubuh segera (<3 mnt) setelah mandi', 'No. I pot'], ['Cetirizine tab 10 mg', 'S 1 dd tab I malam prn gatal', 'No. X']],
      'Bila lesi basah/eksudatif: kompres terbuka NaCl 0,9% 15 menit 2×/hari sebelum oles krim.',
      ['safe', 'Hidrokortison topikal, emolien, & Cetirizine aman untuk ibu hamil!'],
      ['adjust', 'Topikal aman pada CKD; eGFR <30 Cetirizine 5 mg 1×1.'],
      'Mandi air suam-suam kuku singkat <10 mnt dengan sabun lembut tanpa pewangi; hindari garukan.',
      { drug: 'Cetirizine sirup 5 mg/5 mL (prn gatal anak)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Topikal bayi/anak: Hidrokortison 1% atau Desonid 0,05% krim + emolien rutin.' }),

    mk('dka_dki', 'Kulit (DV)', 'Dermatitis Kontak Alergi / Iritan (DKA / DKI)', '4A', 'alergi kulit detergen jam tangan gatal merah betametason',
      [['Betametason Valerat 0,1% / Mometason 0,1% Krim (wajah: Hidrokortison 1%)', 'S 2 dd ue oles tipis selama 7–14 hari', 'No. I tube'], ['Cetirizine tab 10 mg', 'S 1 dd tab I malam', 'No. X']],
      'Bila lesi sangat luas (>20% tubuh) / bula berat: + Prednison 0,5 mg/kg/hari (tapering 10–14 hari).',
      ['safe', 'Steroid topikal potensi ringan-sedang terbatas & Cetirizine aman pada kehamilan.'],
      ['adjust', 'Topikal aman; eGFR <30 Cetirizine 5 mg 1×1.'],
      'KUNCI UTAMA: identifikasi & hindari 100% bahan iritan/alergen (pakai sarung tangan saat mencuci, ganti produk).',
      null),

    mk('dermatitis_seboroik', 'Kulit (DV)', 'Dermatitis Seboroik (Ketombe Berat / Lipatan Nasolabial)', '4A', 'ketombe sisik berminyak alis wajah ketokonazol sampo',
      [['Ketokonazol 2% Sampo (kulit kepala)', 'Keramas 2×/minggu, diamkan 5 menit lalu bilas (4 minggu)', 'No. I fls'], ['Ketokonazol 2% Krim + Hidrokortison 1% Krim (wajah/alis)', 'S 2 dd ue oles tipis 1–2 minggu', 'No. I tube']],
      'Alternatif sampo: Selenium Sulfida 2,5% atau Zinc Pyrithione.',
      ['safe', 'Ketokonazol topikal/sampo & Hidrokortison 1% aman pada ibu hamil.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Bersifat kronis-residif; kelola stres & gunakan sampo antijamur 1×/minggu sebagai rumatan.',
      null),

    mk('lsk', 'Kulit (DV)', 'Neurodermatitis / Liken Simpleks Kronikus (Plak Tebal Garukan)', '4A', 'gatal kronik kulit menebal punggung kaki tengkuk klobetasol',
      [['Klobetasol Propionat 0,05% Salep (steroid potensi sangat kuat)', 'S 2 dd ue oles tipis pada plak tebal (maks 2 minggu!)', 'No. I tube'], ['Klorfeniramin Maleat (CTM) 4 mg / Hidroksizin malam', 'S 1 dd tab I malam (membantu putus siklus gatal-garuk saat tidur)', 'No. X']],
      'Bila kulit sangat tebal (hiperkeratotik): pertimbangkan oklusi atau asam salisilat 3% + steroid.',
      ['caution', 'Pada bumil hindari Klobetasol luas/lama; pakai Mometason tipis terbatas.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Putuskan siklus gatal-garuk (potong kuku pendek, tutup plak saat tidur, atasi stres/kecemasan).',
      null),

    mk('urtikaria', 'Kulit (DV)', 'Urtikaria Akut (Biduran / Kaligata Tanpa Anafilaksis)', '4A', 'biduran bentol gatal pindah pindah urtikaria cetirizine',
      [['Cetirizine tab 10 mg (atau Loratadin 10 mg)', 'S 1 dd tab I (boleh ditingkatkan hingga 2–4× dosis pada urtikaria refrakter)', 'No. X']],
      'Bila sangat luas/angioedema bibir ringan tanpa sesak: + Prednison 30–40 mg PO 1×1 selama 3–5 hari.',
      ['safe', 'Cetirizine & Loratadin adalah antihistamin lini-1 aman pada kehamilan.'],
      ['adjust', 'eGFR <30: pilih Loratadin 10 mg 1×1 (atau Cetirizine 5 mg 1×1).'],
      'RED FLAG ANAFILAKSIS: sesak, suara serak/stridor, bengkak lidah, pusing/hipotensi → Epinefrin 0,3–0,5 mg IM CITO!',
      { drug: 'Cetirizine sirup 5 mg/5 mL', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: '2–5 th: 2,5–5 mg/hari; ≥6 th: 5–10 mg/hari.' }),

    mk('tinea_korporis', 'Kulit (DV)', 'Tinea Korporis / Tinea Kruris (Kurap — Central Healing)', '4A', 'kurap jamur kulit gatal tepi aktif ketokonazol mikonazol terbinafin',
      [['Terbinafin 1% Krim (atau Mikonazol 2% / Ketokonazol 2% Krim)', 'S 2 dd ue oles 2 cm melebihi tepi lesi selama 2–4 minggu (lanjut 1 mgg setelah sembuh!)', 'No. I tube']],
      'Lesi sangat luas / gagal topikal: Terbinafin 250 mg 1×1 (2 minggu) atau Itrakonazol 100–200 mg/hr (1–2 minggu). JANGAN beri steroid tunggal!',
      ['safe', 'Klotrimazol / Mikonazol topikal aman untuk bumil; hindari antijamur oral kecuali sangat mendesak.'],
      ['safe', 'Antijamur topikal aman pada CKD.'],
      'Jaga kulit kering (lipat paha), ganti pakaian saat berkeringat, jangan pakai krim kombinasi steroid-antijamur (tinea incognito!).',
      null),

    mk('tinea_kapitis', 'Kulit (DV)', 'Tinea Kapitis (Jamur Kulit Kepala — Wajib Sistemik!)', '4A', 'jamur kepala rambut rontok kerion griseofulvin',
      [['Griseofulvin Microsize tab 500 mg (atau Terbinafin 250 mg 1×1 4 mgg untuk Trichophyton)', 'S 1 dd tab I bersama makanan berlemak selama 6–8 minggu', 'No. LX'], ['Ketokonazol 2% Sampo (adjuvan cegah penularan spora)', 'Keramas 2×/minggu', 'No. I fls']],
      'Topikal saja TIDAK mempan karena jamur masuk ke folikel rambut!',
      ['avoid', 'Griseofulvin KONTRAINDIKASI kehamilan!'],
      ['safe', 'Griseofulvin umumnya aman pada CKD; pantau fungsi hati bila terapi lama.'],
      'Jangan berbagi sisir/topi/bantal; periksa anggota keluarga & hewan peliharaan.',
      { drug: 'Griseofulvin Microsize Anak (20–25 mg/kg/hari)', mgKgDay: 20, freq: 1, maxDay: 500, concMg5ml: 125, note: '20–25 mg/kg/hari bersama susu/makanan berlemak selama 6–8 minggu.' }),

    mk('tinea_pedis', 'Kulit (DV)', 'Tinea Pedis (Kutu Air — Sela Jari Kaki)', '4A', 'kutu air jamur kaki sela jari maserasi terbinafin',
      [['Terbinafin 1% Krim (atau Mikonazol 2% Krim)', 'S 2 dd ue oles sela jari & telapak kaki selama 2–4 minggu', 'No. I tube']],
      'Bila maserasi basah/infeksi sekunder bakteri: kompres NaCl 0,9% dulu + antibiotik bila selulitis.',
      ['safe', 'Mikonazol / Klotrimazol topikal aman untuk bumil.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Keringkan sela jari kaki setelah mandi/wudhu, pakai kaus kaki katun bersih tiap hari, hindari sepatu lembap.',
      null),

    mk('panu', 'Kulit (DV)', 'Pitiriasis Versikolor (Panu — Malassezia)', '4A', 'panu bercak putih gatal berkeringat ketokonazol selenium',
      [['Ketokonazol 2% Sampo / Selenium Sulfida 2,5% Losio', 'Oles seluruh area bercak, diamkan 10 menit lalu bilas — 1×/hari selama 5–7 hari', 'No. I fls']],
      'Lesi sangat luas / rekuren: Itrakonazol 200 mg 1×1 (5–7 hr) atau Flukonazol 300 mg 1×/mgg (2 mgg).',
      ['safe', 'Ketokonazol / Klotrimazol topikal aman untuk bumil; hindari azol oral.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Edukasi penting: warna kulit hipopigmentasi butuh berminggu-minggu hingga berbulan-bulan kembali normal meski jamurnya sudah mati!',
      null),

    mk('kandidiasis_kutis', 'Kulit (DV)', 'Kandidiasis Kutis / Intertrigo (Lesi Satelit di Lipatan)', '4A', 'jamur lipatan merah lesi satelit mikonazol nistatin',
      [['Mikonazol 2% Krim (atau Nistatin Salep / Klotrimazol 1% Krim)', 'S 2 dd ue oles tipis selama 2 minggu', 'No. I tube']],
      'Jaga lipatan tetap kering; pada pasien obesitas/DM kontrol gula darah wajib!',
      ['safe', 'Nistatin, Mikonazol, & Klotrimazol topikal aman untuk bumil.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Keringkan lipatan setelah mandi, hindari pakaian ketat/lembap; skrining DM bila berulang.',
      null),

    mk('skabies', 'Kulit (DV)', 'Skabies (Gudik — Gatal Malam + Sekelompok Serumah)', '4A', 'skabies gudik gatal malam sela jari permetrin 5%',
      [['Permetrin 5% Krim', 'Oles SELURUH tubuh dari leher ke ujung kaki malam hari, diamkan 8–12 jam lalu bilas — ULANG 7 HARI KEMUDIAN!', 'No. I–II tube'], ['Cetirizine tab 10 mg', 'S 1 dd tab I malam prn gatal', 'No. X']],
      'Alternatif (bayi <2 bulan): Salep Sulfur Presipitatum 5–10% (2-4 salep) oles 3 malam berturut-turut.',
      ['safe', 'PERMETRIN 5% KRIM adalah lini-1 AMAN untuk ibu hamil, menyusui, & anak ≥2 bulan!'],
      ['safe', 'Permetrin topikal aman pada CKD.'],
      'WAJIB obati SELURUH penghuni rumah/asrama bersamaan pada malam yang sama! Cuci sprei/handuk/baju dengan air panas ≥60°C atau masukkan plastik tertutup 3 hari.',
      null),

    mk('pedikulosis', 'Kulit (DV)', 'Pedikulosis Kapitis (Kutu Rambut)', '4A', 'kutu rambut gatal kepala permetrin 1%',
      [['Permetrin 1% Losio/Krim Bilas', 'Oles rambut basah, diamkan 10 menit lalu bilas — ULANG hari ke-7–9!', 'No. I fls']],
      'Gunakan sisir serit rapat tiap 2–3 hari untuk membersihkan telur kutu (nits).',
      ['safe', 'Permetrin 1% aman untuk ibu hamil & menyusui.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Cuci sarung bantal, sisir, dan jilbab/topi dengan air panas; periksa kontak serumah.',
      null),

    mk('akne_vulgaris', 'Kulit (DV)', 'Akne Vulgaris Ringan–Sedang (Jerawat)', '4A', 'jerawat komedo akne benzoil peroksida adapalen doksisiklin',
      [['Benzoil Peroksida 2,5–5% Gel', 'S 1 dd ue pagi tipis', 'No. I tube'], ['Adapalen 0,1% Gel (Retinoid Topikal)', 'S 1 dd ue malam tipis (mulai 2–3×/mgg lalu tiap malam)', 'No. I tube'], ['Klindamisin 1% Gel (atau Doksisiklin 100 mg 1×1 maks 3 bln bila sedang-inflamasi)', 'S 1–2 dd ue bersama BPO (jangan antibiotik tunggal!)', 'No. I']],
      'SELALU kombinasikan antibiotik dengan Benzoil Peroksida untuk mencegah resistensi C. acnes!',
      ['avoid', 'HINDARI Retinoid (Adapalen/Tretinoin/Isotretinoin) & Doksisiklin pada bumil! Pilihan aman bumil: Asam Azaleat 20% + BPO 2,5% / Eritromisin topikal!'],
      ['safe', 'Topikal aman pada CKD; Doksisiklin juga aman bila diperlukan.'],
      'Pakai sunscreen non-komedogenik pagi hari, jangan memencet jerawat; evaluasi hasil butuh 6–8 minggu.',
      null),

    mk('selulitis_furunkel', 'Kulit (DV)', 'Erisipelas / Selulitis Ringan & Furunkel', '4A', 'bisul furunkel selulitis merah bengkak hangat sefaleksin klindamisin',
      [['Sefaleksin cap 500 mg (atau Amoksisilin-Klavulanat 625 mg 3×1)', 'S 4 dd cap I selama 5–7 hari', 'No. XXVIII'], ['Parasetamol tab 500 mg', 'S 3 dd tab I prn nyeri/demam', 'No. X']],
      'Curiga MRSA / purulen / abses: Insisi & Drainase (kunci utama!) + Klindamisin 300 mg 3×1 atau Kotrimoksazol 960 mg 2×1 (5–7 hr).',
      ['safe', 'Sefaleksin, Amox-Clav, & Klindamisin aman untuk ibu hamil!'],
      ['adjust', 'eGFR <30: Sefaleksin 500 mg tiap 12 jam; Klindamisin tidak perlu penyesuaian CKD!'],
      'Tandai batas kemerahan dengan spidol (pantau perluasan), elevasi tungkai; bila demam tinggi/krepitasi/bula hemoragik → IGD (curiga necrotizing fasciitis)!',
      { drug: 'Sefaleksin sirup 125 mg/5 mL', mgKgDay: 40, freq: 3, maxDay: 2000, concMg5ml: 125, note: '25–50 mg/kg/hari dibagi 3–4 dosis selama 5–7 hari.' }),

    /* ── 9. MATA — OFTALMOLOGI (8) ───────────────────────────────────── */
    mk('konj_bakteri', 'Mata', 'Konjungtivitis Bakterial Akut (Belek Mukopurulen)', '4A', 'mata merah belekan purulen kloramfenikol levofloksasin tetes mata',
      [['Kloramfenikol 0,5% Tetes Mata (atau Levofloksasin 0,5% Tetes Mata)', 'S 6 dd gtt I mata sakit selama 5–7 hari', 'No. I fls'], ['Kloramfenikol 1% Salep Mata (malam sebelum tidur)', 'S 1 dd ue malam', 'No. I tube']],
      'Pengguna lensa kontak: WAJIB Levofloksasin / Ofloksasin tetes mata (cover Pseudomonas!) & stop lensa kontak segera!',
      ['safe', 'Eritromisin salep mata atau Polimiksin B-Trimetoprim aman untuk bumil.'],
      ['safe', 'Tetes mata topikal aman pada CKD.'],
      'Cuci tangan, jangan kucek mata/berbagi handuk; RED FLAG (rujuk Mata): nyeri mata hebat, visus turun, fotofobia, kornea keruh!',
      null),

    mk('konj_alergi', 'Mata', 'Konjungtivitis Alergi (Mata Gatal, Berair, Kemosis)', '4A', 'mata gatal berair alergi olopatadin natrium kromoglikat',
      [['Olopatadin 0,1% Tetes Mata (atau Natrium Kromoglikat 2% 4×1)', 'S 2 dd gtt I kedua mata', 'No. I fls'], ['Artificial Tears (Air Mata Buatan)', 'S 4–6 dd gtt I (membilas alergen)', 'No. I fls']],
      'Kompres dingin kelopak mata 10 menit; hindari tetes mata steroid rutin di FKTP (risiko glaukoma & katarak!).',
      ['safe', 'Artificial tears, kompres dingin, & Natrium Kromoglikat aman untuk ibu hamil.'],
      ['safe', 'Tetes mata aman pada CKD.'],
      'Jangan mengucek mata (memicu pelepasan histamin lebih banyak).',
      null),

    mk('konj_viral', 'Mata', 'Konjungtivitis Viral (Mata Merah Berair + Pembesaran KGB Preaurikular)', '4A', 'mata merah berair beleken viral artificial tears',
      [['Artificial Tears (Carboxymethylcellulose / Natrium Hialuronat)', 'S 4–6 dd gtt I kedua mata', 'No. I fls']],
      'Self-limiting 7–14 hari; TIDAK butuh antibiotik atau steroid tetes mata!',
      ['safe', 'Artificial tears & kompres dingin 100% aman.'],
      ['safe', 'Aman pada CKD.'],
      'Sangat menular 1–2 minggu: cuci tangan rutin, pisahkan bantal/handuk; rujuk bila visus turun/silau (keratitis).',
      null),

    mk('blefaritis', 'Mata', 'Blefaritis (Radang Tepi Kelopak Mata / Krusta Bulu Mata)', '4A', 'kelopak mata gatal berminyak ketombe bulu mata kompres hangat',
      [['Kompres Hangat Kelopak + Lid Scrub (Sabun Bayi Encer)', '2×/hari selama 5–10 menit (terapi utama!)', 'No. I'], ['Eritromisin / Kloramfenikol Salep Mata (bila infeksi bakteri aktif)', 'S 2 dd ue tepi kelopak selama 7–14 hari', 'No. I tube']],
      'Tambah Artificial Tears bila disertai mata kering.',
      ['safe', 'Kompres hangat & Eritromisin salep mata aman untuk bumil.'],
      ['safe', 'Topikal aman pada CKD.'],
      'Higiene kelopak mata rutin mencegah kekambuhan & hordeolum/kalazion.',
      null),

    mk('hordeolum', 'Mata', 'Hordeolum (Bintitan Kelopak Mata — Nyeri & Merah)', '4A', 'bintitan benjolan kelopak nyeri hordeolum kompres hangat',
      [['Kompres Hangat', 'S 4 dd 10–15 menit (kunci drainase spontan!)', 'No. I'], ['Kloramfenikol 1% / Oksitetrasiklin Salep Mata', 'S 3 dd ue pada benjolan selama 7 hari', 'No. I tube'], ['Parasetamol tab 500 mg (prn nyeri)', 'S 3 dd tab I prn', 'No. VI']],
      'JANGAN memencet bintitan! Bila menetap >2–4 minggu tanpa nyeri (kalazion) → rujuk Sp.M.',
      ['safe', 'Kompres hangat & Eritromisin salep mata aman untuk bumil.'],
      ['safe', 'Aman pada CKD.'],
      'Stop makeup mata & lensa kontak hingga sembuh total; bila seluruh kelopak bengkak + demam (selulitis preseptal) → antibiotik oral.',
      null),

    mk('dry_eye', 'Mata', 'Dry Eye Syndrome (Mata Kering / Mengganjal)', '4A', 'mata kering perih mengganjal layar hp artificial tears',
      [['Carboxymethylcellulose 0,5% / Natrium Hialuronat 0,1% Tetes Mata (pilih preservative-free bila pakai >4×/hari)', 'S 4–6 dd gtt I kedua mata', 'No. I fls']],
      'Bila sangat kering saat bangun tidur: tambah gel/salep lubrikan malam.',
      ['safe', '100% aman untuk ibu hamil.'],
      ['safe', '100% aman pada CKD.'],
      'Aturan 20-20-20 saat menatap layar, hindari angin AC langsung ke mata, perbanyak berkedip.',
      null),

    mk('episkleritis', 'Mata', 'Episkleritis (Mata Merah Sektoral, Nyeri Ringan, Hilang dengan Fenilefrin)', '4A', 'mata merah lokal sektoral tidak nyeri hebat episkleritis',
      [['Artificial Tears Dingin', 'S 4–6 dd gtt I mata sakit', 'No. I fls'], ['Ibuprofen tab 400 mg (bila tidak nyaman/rekuren)', 'S 3 dd tab I pc selama 5–7 hari', 'No. XV']],
      'WAJIB bedakan dari SKLERITIS (nyeri dalam menusuk membangunkan tidur, warna kebiruan, tidak memucat dengan fenilefrin 2,5% → rujuk Sp.M!).',
      ['safe', 'Artificial tears aman; hindari NSAID oral TM3.'],
      ['safe', 'Gunakan Artificial tears (hindari NSAID oral pada CKD).'],
      'Umumnya sembuh sendiri dalam 1–3 minggu; bila berulang evaluasi penyakit autoimun sistemik.',
      null),

    mk('erosi_kornea', 'Mata', 'Erosi Kornea Superfisial / Trauma Benda Asing Ringan', '4A', 'mata kelilipan tergores perih air mata levofloksasin',
      [['Levofloksasin 0,5% Tetes Mata (atau Kloramfenikol Salep Mata — profilaksis infeksi)', 'S 4–6 dd gtt I selama 5 hari', 'No. I fls'], ['Parasetamol tab 500 mg (JANGAN beri tetes anestesi topikal dibawa pulang!)', 'S 3 dd tab I prn nyeri', 'No. X']],
      'KONTRAINDIKASI MUTLAK: JANGAN pernah meresepkan tetes mata anestesi (Pantokain) atau steroid untuk dibawa pulang (memicu ulkus/perforasi kornea)!',
      ['safe', 'Eritromisin salep mata & Parasetamol aman pada bumil.'],
      ['safe', 'Aman pada CKD.'],
      'Kontrol wajib 24 jam! Bila trauma bahan organik/tumbuhan, ukuran luas, atau infiltrat putih → rujuk Sp.M segera.',
      null),

    /* ── 10. PSIKIATRI (6) ───────────────────────────────────────────── */
    mk('insomnia', 'Psikiatri', 'Insomnia Akut / Primer', '4A', 'susah tidur insomnia cbt-i zolpidem lorazepam',
      [['Edukasi Sleep Hygiene & CBT-I (LINI-1 MUTLAK!)', 'Jadwal tidur tetap, stop kafein >14.00, stop layar 1 jam sebelum tidur', 'No. I'], ['Lorazepam tab 0,5–1 mg atau Zolpidem 5–10 mg (HANYA bila akut berat, MAKS 1–2 minggu!)', 'S 1 dd tab I 30 mnt sebelum tidur (prn)', 'No. VII']],
      'Hindari benzodiazepin jangka panjang (risiko ketergantungan & jatuh pada lansia!).',
      ['avoid', 'HINDARI Benzodiazepin & Zolpidem pada ibu hamil! Fokus CBT-I & sleep hygiene.'],
      ['safe', 'Lorazepam relatif lebih aman dibanding Diazepam pada CKD/gangguan hati.'],
      'Skrining penyebab sekunder: depresi, ansietas, hipertiroid, nyeri kronis, atau OSA.',
      null),

    mk('gad', 'Psikiatri', 'Gangguan Ansietas Menyeluruh (GAD)', '4A', 'cemas berlebihan khawatir gelisah sertralin fluoksetin',
      [['Sertraline tab 50 mg (mulai 25 mg × 1 minggu → 50 mg)', 'S 1 dd tab I pagi/malam (efek penuh 4–6 minggu)', 'No. XXX']],
      'Alternatif SSRI: Escitalopram 10 mg 1×1 atau Fluoksetin 20 mg 1×1. Bila panik akut berat: Lorazepam 0,5 mg jangka sangat pendek (jembatan 1–2 mgg).',
      ['safe', 'Sertraline adalah SSRI pilihan relatif paling aman pada kehamilan & menyusui!'],
      ['safe', 'Sertraline aman pada CKD tanpa penyesuaian dosis.'],
      'Edukasi efek terapeutik SSRI butuh 2–4 minggu; JANGAN stop mendadak; kombinasikan CBT & teknik relaksasi napas.',
      null),

    mk('panik', 'Psikiatri', 'Gangguan Panik (Serangan Panik Berulang)', '4A', 'serangan panik berdebar takut mati sesak sertralin alprazolam',
      [['Sertraline tab 25–50 mg (terapi rumatan lini-1)', 'S 1 dd tab I (titrasi bertahap dari 25 mg untuk cegah agitasi awal)', 'No. XXX'], ['Alprazolam tab 0,25–0,5 mg (jembatan singkat maks 2 minggu prn serangan berat)', 'S 1–2 dd tab I prn panik akut', 'No. X']],
      'Pastikan singkirkan penyebab organik dulu (EKG, tiroid, asma, hipoglikemia)!',
      ['caution', 'Sertraline lini-1; hindari Alprazolam rutin selama kehamilan.'],
      ['safe', 'Sertraline aman pada CKD.'],
      'Ajarkan teknik grounding 5-4-3-2-1 & pernapasan diafragma lambat saat serangan.',
      null),

    mk('depresi', 'Psikiatri', 'Episode Depresi Ringan–Sedang (F32.0 / F32.1)', '4A', 'depresi sedih hilang minat fluoksetin sertralin ssri',
      [['Fluoksetin cap 20 mg (atau Sertraline 50 mg)', 'S 1 dd cap I pagi pc (evaluasi respons 4–6 minggu; lanjut ≥6–9 bln setelah remisi)', 'No. XXX']],
      'WAJIB skrining riwayat mania/hipomania (singkirkan Bipolar!) & risiko bunuh diri sebelum mulai SSRI!',
      ['safe', 'Sertraline pilihan utama bila depresi pada ibu hamil/postpartum.'],
      ['safe', 'Fluoksetin & Sertraline aman pada CKD.'],
      'RED FLAG: ide/rencana bunuh diri atau gejala psikotik → rujuk Psikiatri / rawat inap segera!',
      null),

    mk('skizofrenia_rumatan', 'Psikiatri', 'Skizofrenia — Pengawasan Rumatan Rawat Jalan', '4A', 'skizofrenia halusinasi waham risperidon haloperidol',
      [['Risperidon tab 2 mg (atau Haloperidol 2–5 mg)', 'S 2 dd tab I (titrasi bertahap, target 2–6 mg/hari)', 'No. LX'], ['Triheksifenidil (THP) tab 2 mg (HANYA bila muncul gejala EPS!)', 'S 1–2 dd tab I prn kaku/tremor', 'No. XX']],
      'Alternatif bila sedasi dibutuhkan: Olanzapin 5–10 mg malam (pantau BB, GDS, & profil lipid!).',
      ['caution', 'Diskusikan dengan Sp.KJ; hindari menghentikan antipsikotik mendadak (risiko relaps tinggi).'],
      ['adjust', 'eGFR <30: kurangi dosis awal Risperidon 50% (mulai 0,5 mg 2×1) dan titrasi perlahan.'],
      'Pantau sindrom metabolik (LP, GDS, lipid), QTc EKG, & tanda Sindrom Neuroleptik Maligna (demam + kaku lead-pipe).',
      null),

    mk('eps_akut', 'Psikiatri', 'Gejala Ekstrapiramidal (EPS / Distonia Akut / Akatisia)', '4A', 'kaku leher mata mendelik distonia eps triheksifenidil difenhidramin',
      [['Triheksifenidil (THP) tab 2 mg', 'S 2–3 dd tab I pc', 'No. XV'], ['Difenhidramin inj 25–50 mg IM/IV (bila distonia akut berat di IGD)', 'Dosis tunggal IM/IV (perbaikan dramatis dalam 10–30 mnt!)', 'No. I']],
      'Untuk Akatisia (gelisah tak bisa duduk diam): Propranolol 10–20 mg 2–3×1 lebih efektif dari THP!',
      ['caution', 'Gunakan Difenhidramin bila distonia akut pada ibu hamil.'],
      ['safe', 'Aman untuk dosis akut.'],
      'Evaluasi penurunan dosis antipsikotik atau alih ke antipsikotik atipikal dengan risiko EPS lebih rendah.',
      null)
  ];

  /* ── PEDIATRIC DOSING SUPPLEMENTS (IDAI / WHO — 100% Anak + lintas stase) ── */
  const PEDI_SUPPLEMENTS = {
    bronkiolitis: { drug: 'Parasetamol sirup/drop 120 mg/5 mL (prn demam)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Utama: NaCl 0,9% tetes hidung + suction lembut & hidrasi. Hindari salbutamol/steroid rutin!' },
    kandidiasis_oral_bayi: { drug: 'Nistatin suspensi oral 100.000 IU/mL', mgKgDose: 20, freq: 4, maxDose: 200, maxDay: 800, concMg5ml: 500, note: 'Praktis: Neonatus 1 mL (100.000 IU) 4×/hari; Bayi/Anak 2 mL (200.000 IU) 4×/hari tetes mukosa mulut 7–14 hari.' },
    def_vit_a: { drug: 'Vitamin A Kapsul (Suplementasi/Xeroftalmia)', mgKgDose: 10, freq: 1, maxDose: 200, maxDay: 200, concMg5ml: 100, note: 'Dosis berbasis usia (Kemenkes/WHO): 6–11 bln = 100.000 IU (Kapsul Biru); ≥12 bln = 200.000 IU (Kapsul Merah). Xeroftalmia/Campak: Hari 1, 2, & 15!' },
    otitis_eksterna: { drug: 'Parasetamol sirup 120 mg/5 mL (+ Ofloksasin 0,3% ear drop)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Tetes telinga Ofloksasin 0,3% 5 tetes 2×/hari aman anak (termasuk bila perforasi MT).' },
    dispepsia_gastritis: { drug: 'Omeprazol anak (1 mg/kg/hari · maks 20–40 mg)', mgKgDay: 1, freq: 1, maxDay: 40, concMg5ml: 10, note: '1 mg/kg/hari 1×1 ac pagi (kapsul/pellet enterik dibuka di jus/makanan lunak; jangan digerus!).' },
    gerd: { drug: 'Omeprazol anak (1 mg/kg/hari · GERD simtomatik)', mgKgDay: 1, freq: 1, maxDay: 40, concMg5ml: 10, note: 'Edukasi porsi kecil-sering & tegak 30 mnt pasca-makan; PPI 1 mg/kg/hari selama 4–8 minggu.' },
    konstipasi: { drug: 'Laktulosa sirup 3,33 g/5 mL (1–3 mL/kg/hari)', mgKgDay: 1000, freq: 2, maxDay: 20000, concMg5ml: 3330, note: 'Praktis: 1–3 mL/kg/hari dibagi 1–2 dosis (titrasi hingga feses lunak Bristol 4).' },
    hep_a: { drug: 'Parasetamol sirup 120 mg/5 mL (prn demam tinggi saja)', mgKgDose: 10, freq: 3, maxDose: 500, maxDay: 1500, concMg5ml: 120, note: 'Batasi Parasetamol maks 40–60 mg/kg/hari saat hepatitis akut; fokus rehidrasi oral & nutrisi.' },
    isk_bawah: { drug: 'Sefiksim sirup 100 mg/5 mL (ISK Anak)', mgKgDay: 8, freq: 2, maxDay: 400, concMg5ml: 100, note: '8 mg/kg/hari dibagi 2 dosis 7–10 hari (alternatif: Amoksisilin-Klavulanat 25–45 mg/kg/hari).' },
    malaria_vivax: { drug: 'Primakuin (pendamping DHP 3 hari · usia >6 bln)', mgKgDay: 0.25, freq: 1, maxDay: 15, concMg5ml: 15, note: 'DHP 3 hari sesuai tabel BB Kemenkes + Primakuin 0,25 mg/kg/hari selama 14 hari (kontraindikasi bayi <6 bln & defisiensi G6PD berat!).' },
    malaria_falciparum: { drug: 'Dihidroartemisinin (DHP 4 mg/kg/hari × 3 hari)', mgKgDay: 4, freq: 1, maxDay: 160, concMg5ml: 40, note: 'DHP 1×/hari selama 3 hari + Primakuin dosis tunggal 0,25 mg/kg Hari 1 (usia >6 bln).' },
    cacing_soil: { drug: 'Albendazol suspensi 200 mg/5 mL (STH Anak)', mgKgDose: 15, freq: 1, maxDose: 400, maxDay: 400, concMg5ml: 200, note: 'Praktis WHO/IDAI: Usia 1–2 th = 200 mg dosis tunggal; Usia ≥2 th = 400 mg dosis tunggal (Trikuriasis: 3 hari).' },
    enterobiasis: { drug: 'Pirantel Pamoat suspensi 125 mg/5 mL (Cacing Kremi)', mgKgDose: 10, freq: 1, maxDose: 1000, maxDay: 1000, concMg5ml: 125, note: '10 mg/kg dosis tunggal (maks 1 g), ulangi 2 minggu kemudian + obati seluruh anggota serumah!' },
    demam_viral: { drug: 'Parasetamol sirup 120 mg/5 mL (Demam Viral/Chikungunya)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Hindari Aspirin (Sindrom Reye) & tunda NSAID sampai DBD benar-benar disingkirkan!' },
    tth: { drug: 'Parasetamol sirup 120 mg/5 mL (Nyeri Kepala Anak)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Alternatif: Ibuprofen 10 mg/kg/kali tiap 6–8 jam (usia ≥6 bln).' },
    migrain: { drug: 'Ibuprofen sirup 100 mg/5 mL (Migrain Akut Anak)', mgKgDose: 10, freq: 3, maxDose: 400, maxDay: 1200, concMg5ml: 100, note: 'Berikan segera saat nyeri kepala dimulai + istirahat di ruang gelap tenang.' },
    bells_palsy: { drug: 'Prednison (Bell\'s Palsy Anak <72 Jam)', mgKgDay: 1.5, freq: 1, maxDay: 60, concMg5ml: 5, note: '1–2 mg/kg/hari (maks 60 mg) selama 5–7 hari lalu tapering off + artificial tears proteksi kornea!' },
    epilepsi_rumatan: { drug: 'Asam Valproat sirup 250 mg/5 mL (Rumatan Epilepsi)', mgKgDay: 20, freq: 2, maxDay: 1500, concMg5ml: 250, note: 'Dosis awal 10–15 mg/kg/hari → rumatan 20–30 mg/kg/hari dibagi 2 dosis; kontrol rutin Sp.A(K).' },
    luka_tetanus: { drug: 'Parasetamol sirup 120 mg/5 mL (Analgetik Luka Anak)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Cek buku KIA/imunisasi DPT/Td: bila <3 dosis atau luka kotor >5 th sejak booster → beri Td/DPT ± HTIG 250 IU IM.' },
    dka_dki: { drug: 'Setirizin sirup 5 mg/5 mL (+ Hidrokortison 1% krim)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: '2–5 th: 2,5–5 mg 1×1; ≥6 th: 5–10 mg 1×1. Gunakan steroid topikal potensi rendah (Hidrokortison 1%) pada anak!' },
    tinea_korporis: { drug: 'Griseofulvin (bila tinea luas/kapitis · + Mikonazol 2% topikal)', mgKgDay: 15, freq: 1, maxDay: 500, concMg5ml: 125, note: 'Lesi terbatas cukup topikal Mikonazol/Ketokonazol 2% 2×1 selama 2–4 mgg; Griseofulvin 10–20 mg/kg/hari bersama makanan berlemak.' },
    skabies: { drug: 'Setirizin sirup 5 mg/5 mL (+ Permetrin 5% krim ≥2 bln)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Permetrin 5% aman anak ≥2 bln (oles seluruh badan termasuk wajah/kepala pada bayi <2 th, bilas 8–12 jam); bayi <2 bln: Sulfur presipitatum 5–10%!' },
    konj_bakteri: { drug: 'Parasetamol sirup 120 mg/5 mL (+ Kloramfenikol 0,5% / Tobramisin 0,3% ED)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Tetes mata antibiotik 1 tetes 4–6×/hari pada mata sakit + kompres hangat bersihkan sekret. Neonatus (<28 hr) dengan sekret purulen masif = curiga Gonore (rujuk/Seftriakson IV/IM CITO!).' },
    konj_alergi: { drug: 'Setirizin sirup 5 mg/5 mL (Konjungtivitis Alergi Anak)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Kompres dingin + tetes air mata buatan bebas pengawet; Olopatadin tetes aman usia ≥3 tahun.' },
    hordeolum: { drug: 'Parasetamol sirup 120 mg/5 mL (bila nyeri + kompres hangat)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Kompres hangat 10–15 mnt 3–4×/hari + salep mata Kloramfenikol 1% / Eritromisin 0,5% 3×/hari. JANGAN dipencet!' },
    pedikulosis: { drug: 'Setirizin sirup 5 mg/5 mL (+ Permetrin 1% losio ≥2 bln)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Permetrin 1% losio/krim bilas di kulit kepala 10 menit lalu sisir serit; ulangi hari ke-7–9 + rendam sisir/sprei air panas.' },
    dermatitis_seboroik: { drug: 'Setirizin sirup 5 mg/5 mL (+ Hidrokortison 1% / Ketokonazol 2% topikal)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Bayi (Cradle Cap): lunakkan krusta dengan baby oil/mineral oil sebelum sampo lembut; bila meradang berat oles Hidrokortison 1% tipis jangka pendek.' },
    kandidiasis_kutis: { drug: 'Setirizin sirup 5 mg/5 mL (+ Mikonazol 2% / Nistatin krim ruam popok)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Ruam popok kandida (lesi satelit + lipatan ikut merah): Nistatin/Mikonazol 2% krim 2–3×/hari + zinc oxide barrier + sering ganti popok.' },
    panu: { drug: 'Setirizin sirup 5 mg/5 mL (+ Ketokonazol 2% sampo/krim topikal)', mgKgDay: 0.25, freq: 1, maxDay: 10, concMg5ml: 5, note: 'Topikal lini pertama anak: Ketokonazol 2% krim 1–2×/hari 2 minggu atau sampo Selenium Sulfida 2,5% diamkan 10 menit sebelum bilas.' },
    konj_viral: { drug: 'Parasetamol sirup 120 mg/5 mL (prn demam/nyeri + artificial tears)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Self-limiting (7–14 hari): kompres dingin, air mata buatan bebas pengawet, edukasi cuci tangan & pisahkan handuk agar tidak menulari teman sekolah.' },
    blefaritis: { drug: 'Parasetamol sirup 120 mg/5 mL (bila nyeri + lid hygiene hangat)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Kunci terapi anak: kompres hangat 5–10 mnt + bersihkan krusta tepi kelopak dengan baby shampoo encer; bila purulen tambah salep Eritromisin 0,5%.' },
    serumen_prop: { drug: 'Parasetamol sirup 120 mg/5 mL (+ Karbogliserin 10% / NaCl tetes telinga)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Tetes pelunak serumen 3–5 tetes 2–3×/hari selama 3–5 hari sebelum irigasi lembut dengan air hangat (PASTIKAN membran timpani intak!).' },
    otomikosis: { drug: 'Parasetamol sirup 120 mg/5 mL (+ Klotrimazol 1% ear drop)', mgKgDose: 12.5, freq: 4, maxDose: 500, maxDay: 2000, concMg5ml: 120, note: 'Aural toilet bersih + Klotrimazol 1% 3–4 tetes 2–3×/hari 14 hari; edukasi jaga liang telinga kering (hindari cotton bud & berenang sementara).' }
  };
  FORMULARY.forEach(item => {
    if (!item.pedi && PEDI_SUPPLEMENTS[item.id]) item.pedi = PEDI_SUPPLEMENTS[item.id];
  });

  const RX_FAV_LS_KEY = 'clined_coass_rx_fav_v1';
  function readRxFavs() {
    try {
      const raw = window.localStorage?.getItem(RX_FAV_LS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.ids) ? parsed.ids : []);
      return arr.filter(x => typeof x === 'string' && x);
    } catch { return []; }
  }
  function saveRxFavs(ids) {
    try {
      const uniq = [...new Set(ids.filter(Boolean))];
      window.localStorage?.setItem(RX_FAV_LS_KEY, JSON.stringify({ ids: uniq, updatedAt: Date.now() }));
      window.CLINED_ONLINE_SYNC?.schedulePush?.();
    } catch {}
  }

  let ui = {
    query: '',
    dept: 'Semua',
    patientMode: 'all', // 'all' | 'fav' | 'pedi' | 'preg' | 'ckd'
    childKg: 14,
    expandedId: null,
    favIds: readRxFavs(),
    showPuyer: false,
    puyer: {
      drug: 'Parasetamol',
      kg: '14',
      mgKgDose: '12',
      freq: '3',
      packs: '10',
      tabMg: '500',
      signaNote: 'pc bila demam'
    }
  };
  let rxSearchTimer = null;

  function calcPediDose(pedi, kg) {
    const w = Number(kg);
    if (!pedi || !(w > 0 && w <= 80)) return null;
    const freq = Math.max(1, Number(pedi.freq) || 1);
    let perDoseMg = 0;
    if (pedi.mgKgDose) {
      perDoseMg = w * pedi.mgKgDose;
    } else if (pedi.mgKgDay) {
      perDoseMg = (w * pedi.mgKgDay) / freq;
    }
    if (pedi.maxDose) perDoseMg = Math.min(perDoseMg, pedi.maxDose);
    let perDayMg = perDoseMg * freq;
    if (pedi.maxDay && perDayMg > pedi.maxDay) {
      perDayMg = pedi.maxDay;
      perDoseMg = perDayMg / freq;
    }
    const perDoseRound = perDoseMg >= 50 ? Math.round(perDoseMg / 5) * 5 : +(perDoseMg.toFixed(1));
    const perDayRound = perDayMg >= 50 ? Math.round(perDayMg / 5) * 5 : +(perDayMg.toFixed(1));
    const mlPerDose = pedi.concMg5ml > 0 ? +((perDoseRound * 5) / pedi.concMg5ml).toFixed(1) : null;
    return {
      drug: pedi.drug,
      kg: w,
      freq,
      perDoseMg: perDoseRound,
      perDayMg: perDayRound,
      mlPerDose,
      concMg5ml: pedi.concMg5ml,
      note: pedi.note || ''
    };
  }

  function toRoman(n) {
    const num = Math.max(1, Math.min(60, Math.round(Number(n) || 10)));
    const map = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let r = num, out = '';
    for (const [v, s] of map) { while (r >= v) { out += s; r -= v; } }
    return out;
  }

  function calcPuyerRecipe(p = ui.puyer) {
    const drug = String(p.drug || 'Obat').trim() || 'Obat';
    const kg = Math.max(1, Math.min(80, Number(p.kg) || 14));
    const mgKg = Math.max(0.05, Number(p.mgKgDose) || 10);
    const freq = Math.max(1, Math.min(6, Math.round(Number(p.freq) || 3)));
    const packs = Math.max(1, Math.min(60, Math.round(Number(p.packs) || 10)));
    const tabMg = Math.max(0.5, Number(p.tabMg) || 500);
    const signaNote = String(p.signaNote || 'pc').trim();

    const perPackRaw = kg * mgKg;
    const perPackMg = perPackRaw >= 50 ? Math.round(perPackRaw / 5) * 5 : +(perPackRaw.toFixed(1));
    const totalMg = +(perPackMg * packs).toFixed(1);
    const tabsNeeded = +(totalMg / tabMg).toFixed(2);
    const tabsRoundUp = Math.ceil(tabsNeeded * 2) / 2;
    const roman = toRoman(packs);
    const rxText = [
      `R/ ${drug} ${perPackMg} mg`,
      `   SL q.s.`,
      `   m.f. pulv. dtd No. ${roman}`,
      `   S ${freq} dd pulv I${signaNote ? ' ' + signaNote : ''}`,
      `---`,
      `Catatan Farmasi: BB ${kg} kg × ${mgKg} mg/kg/kali = ${perPackMg} mg/bungkus · Total ${totalMg} mg = ${tabsNeeded} tab @${tabMg} mg (siapkan ±${tabsRoundUp} tab).`
    ].join('\n');

    return { drug, kg, mgKg, freq, packs, roman, tabMg, perPackMg, totalMg, tabsNeeded, tabsRoundUp, rxText };
  }

  function renderPuyerOutputHtml(res) {
    return `<div class="coass-rx-pad" style="margin-top:8px">
      <div class="coass-rx-line">
        <span class="coass-rx-r">R/</span>
        <div class="coass-rx-drug">
          <div><b>${esc(res.drug)} ${res.perPackMg} mg</b> · <span class="coass-rx-qty">m.f. pulv. dtd No. ${res.roman}</span></div>
          <div class="coass-rx-sig">S ${res.freq} dd pulv I ${esc(ui.puyer.signaNote || '')}</div>
        </div>
      </div>
    </div>
    <div style="font-size:12px;margin-top:6px;line-height:1.45">
      <b>Kebutuhan Gerus Farmasi:</b> ${res.perPackMg} mg/bungkus × ${res.packs} bungkus = <b>${res.totalMg} mg total</b> → <b>${res.tabsNeeded} tablet</b> @${res.tabMg} mg (siapkan ±<b>${res.tabsRoundUp} tab</b>).
    </div>`;
  }

  function filterItems(query = ui.query, dept = ui.dept, mode = ui.patientMode) {
    const q = String(query || '').trim().toLowerCase();
    const toks = q ? q.split(/\s+/).filter(Boolean) : [];
    const favSet = new Set(ui.favIds || []);
    return FORMULARY.filter(item => {
      if (mode === 'fav' && !favSet.has(item.id)) return false;
      if (dept && dept !== 'Semua' && item.dept !== dept) return false;
      if (mode === 'pedi' && !item.pedi && item.dept !== 'Anak (IKA)') return false;
      if (!toks.length) return true;
      const rxTxt = item.rx.map(r => r.join(' ')).join(' ');
      const pediTxt = item.pedi ? `${item.pedi.drug} ${item.pedi.note || ''}` : '';
      const hay = `${item.title} ${item.dept} ${item.kw} ${rxTxt} ${pediTxt} ${item.allergy} ${item.preg.text} ${item.ckd.text}`.toLowerCase();
      return toks.every(t => hay.includes(t));
    });
  }

  function formatCopyRx(item, asPedi = false, childKg = 14) {
    const lines = [
      `RESEP PRAKTIS — ${item.title} (SKDI ${item.skdi})`,
      `Stase: ${item.dept} | Referensi Belajar Co-Ass (Verifikasi DPJP)`,
      '--------------------------------------------------'
    ];
    if (asPedi && item.pedi) {
      const p = calcPediDose(item.pedi, childKg);
      if (p) {
        lines.push(`PASIEN ANAK · BB ${p.kg} kg:`);
        lines.push(`R/ ${p.drug}`);
        lines.push(`   S ${p.freq} dd ${p.mlPerDose !== null ? `${p.mlPerDose} mL` : `${p.perDoseMg} mg`} (${p.perDoseMg} mg/kali; total ${p.perDayMg} mg/hari)`);
        if (p.note) lines.push(`   Catatan: ${p.note}`);
      }
    } else {
      for (const [drug, sig, qty] of item.rx) {
        lines.push(`R/ ${drug}   ${qty}`);
        lines.push(`   ${sig}`);
      }
    }
    lines.push('');
    lines.push(`Alternatif / Alergi: ${item.allergy}`);
    lines.push(`Ibu Hamil: ${item.preg.text}`);
    lines.push(`CKD / Ginjal: ${item.ckd.text}`);
    lines.push(`Edukasi & Red Flags: ${item.edu}`);
    return lines.join('\n');
  }

  function badgeHtml(status, label) {
    const cls = status === 'safe' ? 'coass-badge-green' : (status === 'avoid' ? 'coass-badge-red' : 'coass-badge-amber');
    return `<span class="coass-badge ${cls}">${esc(label)}</span>`;
  }

  function renderView() {
    const hits = filterItems(ui.query, ui.dept, ui.patientMode);
    const kg = Number(ui.childKg) || 14;
    const favSet = new Set(ui.favIds || []);
    const puyerRes = ui.showPuyer ? calcPuyerRecipe(ui.puyer) : null;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-rx-book', 26, 'coass-ico coass-ico-lg')} Buku Saku Resep Cepat SKDI 4A (${FORMULARY.length} Penyakit)</h3>
          <small>Cari cepat diagnosis atau nama obat saat jaga poli/IGD → langsung tampil resep jadi <b>R/</b> generik, favorit jaga, puyer anak, dosis otomatis anak (mg/kg → mL), &amp; keamanan Hamil/CKD.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-sm ${ui.showPuyer ? '' : 'coass-btn-ghost'}" data-coass-act="rx-toggle-puyer">${ui.showPuyer ? 'Tutup Puyer' : 'Kalkulator Puyer Anak'}</button>
        </div>
      </div>

      ${ui.showPuyer ? `<div class="coass-list-item coass-rx-puyer-card" data-rx-puyer-box style="margin-bottom:10px">
        <div class="coass-card-head" style="margin-bottom:6px">
          <div>
            <b>Kalkulator Racikan Puyer Anak (m.f. pulv. dtd)</b>
            <div style="font-size:12px;color:var(--muted)">Konversi otomatis mg/kg/kali → jumlah bungkus &amp; total tablet sediaan yang digerus farmasi.</div>
          </div>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rx-copy-puyer">Salin Resep Puyer</button>
        </div>
        <div class="coass-grid-3" style="margin-bottom:6px">
          <div class="coass-field"><label>Nama Obat</label><input type="text" class="coass-input" data-rx-puyer="drug" value="${esc(ui.puyer.drug)}" placeholder="Amoksisilin / Parasetamol"></div>
          <div class="coass-field"><label>BB Anak (kg)</label><input type="number" step="0.5" min="1" max="80" class="coass-input" data-rx-puyer="kg" value="${esc(ui.puyer.kg)}"></div>
          <div class="coass-field"><label>Dosis (mg/kg/kali)</label><input type="number" step="0.5" min="0.1" class="coass-input" data-rx-puyer="mgKgDose" value="${esc(ui.puyer.mgKgDose)}"></div>
          <div class="coass-field"><label>Frekuensi (×/hari)</label><input type="number" min="1" max="6" class="coass-input" data-rx-puyer="freq" value="${esc(ui.puyer.freq)}"></div>
          <div class="coass-field"><label>Jumlah Bungkus (No.)</label><input type="number" min="1" max="60" class="coass-input" data-rx-puyer="packs" value="${esc(ui.puyer.packs)}"></div>
          <div class="coass-field"><label>Kekuatan Tablet Sediaan (mg)</label><input type="number" step="1" min="1" class="coass-input" data-rx-puyer="tabMg" value="${esc(ui.puyer.tabMg)}"></div>
        </div>
        <div data-rx-puyer-out>${renderPuyerOutputHtml(puyerRes)}</div>
      </div>` : ''}

      <div class="coass-rx-toolbar">
        <div class="coass-calc-search-row" style="margin-bottom:8px">
          <span class="coass-calc-search-ico" aria-hidden="true">${duo('search-lens', 18)}</span>
          <input type="search" class="coass-calc-search-inp" data-rx-inp="query" value="${esc(ui.query)}" placeholder="Cari penyakit atau nama obat (mis. Amoksisilin, ISK bumil, OMA, CAP, tifoid, skabies)..." autocomplete="off">
          ${ui.query ? '<button type="button" class="coass-calc-search-clr" data-coass-act="rx-clear" aria-label="Hapus pencarian">✕</button>' : ''}
        </div>

        <div class="coass-rx-mode-bar">
          <div class="coass-row-actions">
            ${[
              ['all', 'Semua Mode'],
              ['fav', `★ Favorit (${favSet.size})`],
              ['pedi', 'Anak (Auto mg/kg)'],
              ['preg', 'Sorot Ibu Hamil'],
              ['ckd', 'Sorot CKD / eGFR']
            ].map(([m, lbl]) => `<button type="button" class="coass-pill-btn ${ui.patientMode === m ? 'active' : ''}" data-coass-act="rx-mode" data-mode="${m}">${lbl}</button>`).join('')}
          </div>
          <div class="coass-rx-kg-wrap">
            <label for="coassRxChildKg">BB Anak (kg):</label>
            <input id="coassRxChildKg" type="number" step="0.5" min="2" max="60" class="coass-input coass-rx-kg-inp" data-rx-inp="childKg" value="${esc(ui.childKg)}">
          </div>
        </div>

        <div class="coass-subnav" role="tablist" aria-label="Filter Stase Buku Resep">
          ${DEPTS.map(d => `<button type="button" class="coass-pill-btn ${ui.dept === d ? 'active' : ''}" data-coass-act="rx-dept" data-dept="${esc(d)}">${esc(d)}</button>`).join('')}
        </div>
      </div>

      <div style="font-size:12px;font-weight:800;color:var(--muted);margin-bottom:8px">
        Menampilkan <b>${hits.length}</b> dari ${FORMULARY.length} penyakit SKDI 4A${ui.patientMode === 'pedi' ? ` · Dosis anak dihitung otomatis untuk BB <b>${kg} kg</b>` : ''}${ui.patientMode === 'fav' ? ' · Daftar resep favorit jaga tersimpan' : ''}.
      </div>

      <div class="coass-rx-list">
        ${hits.map(it => {
          const pediCalc = it.pedi ? calcPediDose(it.pedi, kg) : null;
          const isFav = favSet.has(it.id);
          const pregLbl = it.preg.status === 'safe' ? 'Hamil: Aman' : (it.preg.status === 'avoid' ? 'Hamil: Hindari/Ganti' : 'Hamil: Hati-hati');
          const ckdLbl = it.ckd.status === 'safe' ? 'CKD: Aman' : (it.ckd.status === 'avoid' ? 'CKD: Hindari/Ganti' : 'CKD: Sesuaikan');
          return `<article class="coass-rx-card">
            <div class="coass-rx-head">
              <div>
                <div class="coass-rx-badges">
                  <span class="coass-badge coass-badge-blue">${esc(it.dept)}</span>
                  <span class="coass-badge coass-badge-green">SKDI ${esc(it.skdi)}</span>
                  ${badgeHtml(it.preg.status, pregLbl)}
                  ${badgeHtml(it.ckd.status, ckdLbl)}
                </div>
                <h4 class="coass-rx-title">${esc(it.title)}</h4>
              </div>
              <div class="coass-row-actions">
                <button type="button" class="coass-pill-btn coass-rx-fav-btn ${isFav ? 'active' : ''}" data-coass-act="rx-fav" data-id="${esc(it.id)}" aria-pressed="${isFav}" title="Simpan ke Favorit Jaga">${isFav ? '★ Favorit' : '☆ Pin'}</button>
                <button type="button" class="coass-btn coass-btn-sm" data-coass-act="rx-copy" data-id="${esc(it.id)}">Salin R/</button>
                ${pediCalc ? `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="rx-copy-pedi" data-id="${esc(it.id)}">Salin Anak (${kg} kg)</button>` : ''}
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rx-print" data-id="${esc(it.id)}" title="Pratinjau & Cetak Blanko Resep Latihan OSCE">Cetak R/</button>
              </div>
            </div>

            <div class="coass-rx-pad">
              ${it.rx.map(([drug, sig, qty]) => `<div class="coass-rx-line">
                <span class="coass-rx-r">R/</span>
                <div class="coass-rx-drug">
                  <div><b>${esc(drug)}</b> <span class="coass-rx-qty">${esc(qty)}</span></div>
                  <div class="coass-rx-sig">${esc(sig)}</div>
                </div>
              </div>`).join('')}
            </div>

            ${pediCalc ? `<div class="coass-rx-pedi-box">
              <b>Dosis Otomatis Anak (BB ${pediCalc.kg} kg):</b> ${esc(pediCalc.drug)} →
              <b>${pediCalc.mlPerDose !== null ? `${pediCalc.mlPerDose} mL/kali` : `${pediCalc.perDoseMg} mg/kali`}</b> (${pediCalc.freq}×/hari · ${pediCalc.perDoseMg} mg/kali · total ${pediCalc.perDayMg} mg/hari).
              ${pediCalc.note ? `<small>${esc(pediCalc.note)}</small>` : ''}
            </div>` : ''}

            <div class="coass-rx-notes">
              <div><b>Alternatif / Alergi:</b> ${esc(it.allergy)}</div>
              <div class="${ui.patientMode === 'preg' ? 'is-hl' : ''}"><b>Ibu Hamil:</b> ${esc(it.preg.text)}</div>
              <div class="${ui.patientMode === 'ckd' ? 'is-hl' : ''}"><b>CKD / Ginjal:</b> ${esc(it.ckd.text)}</div>
              <div><b>Edukasi &amp; Red Flags:</b> ${esc(it.edu)}</div>
            </div>
          </article>`;
        }).join('') || `<div class="coass-empty-box">
          <b>${ui.patientMode === 'fav' ? 'Belum ada resep yang di-pin ke Favorit Jaga.' : `Tidak ada penyakit yang cocok dengan "${esc(ui.query)}".`}</b>
          <div style="margin-top:8px"><button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="rx-clear">Tampilkan Semua ${FORMULARY.length} Resep</button></div>
        </div>`}
      </div>
    </div>`;
  }

  function handleAction(act, btn, rerender) {
    if (act === 'rx-dept') {
      ui.dept = btn.dataset.dept || 'Semua';
      rerender();
      return true;
    }
    if (act === 'rx-mode') {
      ui.patientMode = btn.dataset.mode || 'all';
      rerender();
      return true;
    }
    if (act === 'rx-clear') {
      ui.query = '';
      ui.dept = 'Semua';
      ui.patientMode = 'all';
      rerender();
      return true;
    }
    if (act === 'rx-fav') {
      const id = btn.dataset.id;
      if (id) {
        const set = new Set(ui.favIds || []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        ui.favIds = [...set];
        saveRxFavs(ui.favIds);
        rerender();
      }
      return true;
    }
    if (act === 'rx-toggle-puyer') {
      ui.showPuyer = !ui.showPuyer;
      if (ui.showPuyer && ui.childKg) ui.puyer.kg = String(ui.childKg);
      rerender();
      return true;
    }
    if (act === 'rx-copy-puyer') {
      const res = calcPuyerRecipe(ui.puyer);
      navigator.clipboard?.writeText(res.rxText).catch(() => {});
      window.showToast?.('Resep Puyer (m.f. pulv. dtd) disalin ke clipboard!');
      return true;
    }
    if (act === 'rx-copy' || act === 'rx-copy-pedi') {
      const item = FORMULARY.find(x => x.id === btn.dataset.id);
      if (item) {
        const txt = formatCopyRx(item, act === 'rx-copy-pedi', ui.childKg);
        navigator.clipboard?.writeText(txt).catch(() => {});
        window.showToast?.(act === 'rx-copy-pedi' ? `Resep Anak (${ui.childKg} kg) disalin!` : 'Format Resep R/ disalin ke clipboard!');
      }
      return true;
    }
    if (act === 'rx-print') {
      const item = FORMULARY.find(x => x.id === btn.dataset.id);
      if (item) {
        const w = window.open?.('', '_blank', 'noopener,noreferrer');
        if (w) {
          w.document.write(buildPrintableRxHtml(item, ui.childKg));
          w.document.close();
          w.focus();
          setTimeout(() => { try { w.print(); } catch {} }, 220);
        } else {
          window.showToast?.('Izinkan pop-up browser untuk mencetak blanko resep.');
        }
      }
      return true;
    }
    return false;
  }

  function buildPrintableRxHtml(item, childKg) {
    if (!item) return '';
    const isPedi = Boolean(item.pedi && ui.patientMode === 'pedi');
    const pedi = item.pedi ? calcPediDose(item.pedi, childKg) : null;
    const today = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const rxRows = (isPedi && pedi)
      ? `<div class="rx-item"><div class="rx-line"><b>R/</b> ${esc(pedi.drug)} <span class="rx-qty">fls No. I</span></div><div class="rx-sig">S ${pedi.freq} dd ${pedi.mlPerDose ? `${pedi.mlPerDose} mL` : `${pedi.perDoseMg} mg`}</div><div class="rx-sep">——————————————— <i>paraf</i></div></div>`
      : item.rx.map(([drug, sig, qty]) => `<div class="rx-item"><div class="rx-line"><b>R/</b> ${esc(drug)} <span class="rx-qty">${esc(qty)}</span></div><div class="rx-sig">${esc(sig)}</div><div class="rx-sep">——————————————— <i>paraf</i></div></div>`).join('');
    return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Blanko Resep Latihan — ${esc(item.title)}</title>
<style>body{font-family:"Times New Roman",Georgia,serif;color:#111;margin:18mm auto;max-width:135mm;padding:16px 20px;border:1.5px solid #222;line-height:1.45}.kop{text-align:center;border-bottom:2px double #111;padding-bottom:8px;margin-bottom:10px}.kop h1{margin:0;font-size:15pt;letter-spacing:.4px}.kop p{margin:2px 0 0;font-size:9.5pt;color:#333}.meta{display:flex;justify-content:space-between;font-size:10pt;margin-bottom:12px}.rx-item{margin:12px 0}.rx-line{font-size:12pt;display:flex;justify-content:space-between}.rx-sig{padding-left:22px;font-size:11.5pt;margin-top:2px}.rx-sep{text-align:right;font-size:9pt;color:#444;margin-top:6px}.pro{border-top:1px solid #444;margin-top:18px;padding-top:10px;font-size:10.5pt}.kie{margin-top:12px;padding:8px 10px;background:#f7f7f7;border-left:3px solid #333;font-size:9.5pt}.warn{margin-top:10px;font-size:8.5pt;color:#555;text-align:center;font-style:italic}@media print{body{margin:8mm auto;border:1px solid #000}}</style>
</head><body>
<div class="kop"><h1>BLANKO RESEP LATIHAN OSCE · CLINED</h1><p>Simulasi Peresepan Rasional SKDI 4A · Di Bawah Supervisi DPJP</p></div>
<div class="meta"><span>Dx: <b>${esc(item.title)}</b> (${esc(item.dept)})</span><span>Tanggal: ${esc(today)}</span></div>
${rxRows}
<div class="pro">
  <div><b>Pro</b> : Inisial Pasien (Tn./Ny./An. ___) &nbsp;|&nbsp; <b>Usia</b> : ___ th &nbsp;|&nbsp; <b>BB</b> : ${isPedi ? `${esc(childKg)} kg` : '___ kg'}</div>
  <div style="margin-top:4px"><b>Alergi Obat</b> : Tidak ada / _____________</div>
</div>
<div class="kie"><b>KIE Singkat:</b> ${esc(item.kie)}</div>
<div class="warn">Lembar latihan edukasi Co-Ass — jangan menulis nama lengkap/NIK/No. RM pasien.</div>
</body></html>`;
  }

  function focusRecipe(id) {
    const item = FORMULARY.find(x => x.id === id);
    if (!item) return;
    ui.dept = 'Semua';
    ui.patientMode = 'all';
    ui.query = item.title;
    ui.expandedId = item.id;
  }

  function handleInput(el, rerender) {
    if (!el || !el.dataset) return false;
    if (el.dataset.rxPuyer) {
      const k = el.dataset.rxPuyer;
      ui.puyer[k] = el.value;
      const box = typeof el.closest === 'function' ? el.closest('[data-rx-puyer-box]') : null;
      const out = box?.querySelector?.('[data-rx-puyer-out]');
      if (out) {
        out.innerHTML = renderPuyerOutputHtml(calcPuyerRecipe(ui.puyer));
        return true;
      }
      rerender();
      return true;
    }
    if (!el.dataset.rxInp) return false;
    const key = el.dataset.rxInp;
    ui[key] = el.value;
    const pos = typeof el.selectionStart === 'number' ? el.selectionStart : null;
    if (key === 'query') {
      clearTimeout(rxSearchTimer);
      rxSearchTimer = setTimeout(() => {
        rerender();
        const nextEl = document.querySelector('[data-rx-inp="query"]');
        if (nextEl) {
          nextEl.focus();
          try { if (pos !== null) nextEl.setSelectionRange(pos, pos); } catch {}
        }
      }, 130);
      return true;
    }
    rerender();
    const nextEl = document.querySelector(`[data-rx-inp="${key}"]`);
    if (nextEl) {
      nextEl.focus();
      try { if (pos !== null && nextEl.type !== 'number') nextEl.setSelectionRange(pos, pos); } catch {}
    }
    return true;
  }

  window.CLINED_COASS_RESEP_BUKU = {
    DEPTS,
    FORMULARY,
    calcPediDose,
    calcPuyerRecipe,
    filterItems,
    formatCopyRx,
    buildPrintableRxHtml,
    focusRecipe,
    renderView,
    handleAction,
    handleInput
  };
})();
