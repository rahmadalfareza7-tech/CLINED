/* CLINED Goes to Co-Ass · Ward Visite, IV Reconstitution/Y-Site & SKDI Clinical Skills Suite
   100% Offline-Safe, Zero-Patient-ID, Cross-Device Synced (CLINED_ONLINE_SYNC), Strict CSP. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 18, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const WARD_KEY = 'clined_coass_ward_v1';
  const SKILLS_KEY = 'clined_coass_skills_v1';

  /* ── FLUID BALANCE & IWL ENGINE (SHARED WITH CALCULATORS) ─────────────── */
  function calcFluidBalance({
    ageType = 'adult', // 'adult' | 'pedi'
    weightKg = 60,
    ageYears = 30,
    tempC = 37.0,
    inIv = 1500,
    inOral = 600,
    inOther = 0,
    outUrine = 1200,
    outDrain = 0,
    hours = 24
  }) {
    const w = Math.max(1, Number(weightKg) || 60);
    const hrs = Math.max(1, Math.min(24, Number(hours) || 24));
    const temp = Number(tempC) || 37.0;
    const isPedi = ageType === 'pedi';
    const ageY = Math.max(0, Number(ageYears) || (isPedi ? 5 : 30));

    // Base IWL per 24h:
    // Dewasa: 15 mL/kg/24 jam (rentang 10-15; standar bangsal Indonesia 15 mL/kg/24 jam)
    // Anak: (30 - usia tahun) x BB kg / 24 jam (min 15 mL/kg)
    const baseIwlPerKg = isPedi ? Math.max(15, 30 - Math.min(15, ageY)) : 15;
    const feverDiff = Math.max(0, temp - 37.5);
    // Koreksi demam: +10% dari kebutuhan cairan/IWL per kenaikan 1 C di atas 37.5 C
    // Rumus standar keperawatan/IPD Indonesia: IWL_demam = IWL_basal + (200 x deltaT) untuk dewasa, atau +12% per C
    const baseIwl24 = baseIwlPerKg * w;
    const iwl24 = feverDiff > 0 ? Math.round(baseIwl24 * (1 + 0.12 * feverDiff)) : Math.round(baseIwl24);
    const iwlPeriod = Math.round(iwl24 * (hrs / 24));

    const totalIn = Math.max(0, (Number(inIv) || 0) + (Number(inOral) || 0) + (Number(inOther) || 0));
    const urine = Math.max(0, Number(outUrine) || 0);
    const drain = Math.max(0, Number(outDrain) || 0);
    const totalOut = urine + drain + iwlPeriod;
    const balance = Math.round(totalIn - totalOut);

    const diuresis = +(urine / (w * hrs)).toFixed(2);
    let diuresisStatus = 'Diuresis Adekuat (0,5–1,5 mL/kg/jam)', diuresisTone = 'green';
    const minTarget = isPedi ? 1.0 : 0.5;
    if (diuresis < 0.1) {
      diuresisStatus = 'ANURIA (<0,1 mL/kg/jam) — Evaluasi Obstruksi Kateter / AKI KDIGO Stage 3!';
      diuresisTone = 'red';
    } else if (diuresis < minTarget) {
      diuresisStatus = `OLIGURIA (<${minTarget} mL/kg/jam) — Waspada Hipoperfusi / AKI Prerenal!`;
      diuresisTone = 'red';
    } else if (diuresis > 3.0) {
      diuresisStatus = 'POLIURIA (>3,0 mL/kg/jam) — Evaluasi Diuretik, Hiperglikemia, atau Diabetes Insipidus';
      diuresisTone = 'amber';
    }

    let balStatus = 'Balance Seimbang (-500 s/d +500 mL)', balTone = 'green';
    if (balance > 1000) {
      balStatus = 'Positif Bermakna (>+1000 mL) — Waspada Overload Cairan / Edema Paru (cek JVP & ronki)';
      balTone = 'amber';
    } else if (balance < -1000) {
      balStatus = 'Negatif Bermakna (<-1000 mL) — Waspada Defisit Volume / Dehidrasi (kecuali target diuresis ADHF)';
      balTone = 'amber';
    }

    return {
      ageType, weightKg: w, ageYears: ageY, tempC: temp, hours: hrs,
      baseIwl24: Math.round(baseIwl24), iwl24, iwlPeriod, feverDiff: +feverDiff.toFixed(1),
      totalIn: Math.round(totalIn), urine: Math.round(urine), drain: Math.round(drain),
      totalOut: Math.round(totalOut), balance, diuresis, diuresisStatus, diuresisTone, balStatus, balTone
    };
  }

  /* ── DATA #2: 24 OBAT INJEKSI BANGSAL / IGD & KOMPATIBILITAS Y-SITE ────── */
  const IV_DRUGS = [
    { id: 'ceftri', name: 'Ceftriaxone 1 g Vial', cat: 'Antibiotik', prep: 'Larutkan 1 g dalam 10 mL WFI (bolus IV pelan 2–4 mnt) atau encerkan dalam 50–100 mL NaCl 0,9% / D5% drip 30 mnt.', allow: 'NaCl 0,9%, D5%, WFI', forbid: 'DILARANG RL / Ringer Asetat / larutan mengandung Kalsium (presipitasi fatal di paru & ginjal, terutama neonatus!).', rate: 'Bolus IV pelan 2–4 mnt atau Drip 30 mnt', stab: '6 jam suhu ruang / 24 jam kulkas' },
    { id: 'cefota', name: 'Cefotaxime 1 g Vial', cat: 'Antibiotik', prep: 'Larutkan 1 g dalam 10 mL WFI (bolus 3–5 mnt) atau 50–100 mL NaCl 0,9% / D5% drip 20–30 mnt.', allow: 'NaCl 0,9%, D5%, WFI, RL', forbid: 'Jangan campur satu spuit/jalur dengan Aminoglikosida (Gentamisin/Amikasin) atau NaHCO3.', rate: 'Bolus 3–5 mnt / Drip 20–30 mnt', stab: '12 jam suhu ruang / 24 jam kulkas' },
    { id: 'mero', name: 'Meropenem 1 g Vial', cat: 'Antibiotik', prep: 'Larutkan 1 g dengan 20 mL WFI (bolus 3–5 mnt) atau encerkan dalam 50–100 mL NaCl 0,9% drip 15–30 mnt (extended infusion 3 jam untuk sepsis berat/ICU).', allow: 'NaCl 0,9% (paling stabil), WFI', forbid: 'Hindari D5% bila dibiarkan lama (stabilitas hanya 1 jam di D5%!). Jangan gabung dengan Valproat.', rate: 'Drip 15–30 mnt (atau 3 jam extended)', stab: '4 jam di NaCl 0,9% suhu ruang' },
    { id: 'ampsul', name: 'Ampicillin-Sulbactam 1,5 g Vial', cat: 'Antibiotik', prep: 'Rekonstitusi 1,5 g dengan 3,2 mL WFI lalu encerkan ke 50–100 mL NaCl 0,9% drip 15–30 mnt.', allow: 'NaCl 0,9% (pilihan utama), WFI', forbid: 'Hindari D5% (cepat terhidrolisis) dan jangan campur dengan Aminoglikosida dalam 1 jalur.', rate: 'IV pelan 10–15 mnt / Drip 15–30 mnt', stab: '8 jam di NaCl 0,9% (segera pakai)' },
    { id: 'levo', name: 'Levofloxacin 500–750 mg Infus', cat: 'Antibiotik', prep: 'Sediaan premix siap infus (100–150 mL). JANGAN diberikan bolus cepat!', allow: 'Premix siap pakai (NaCl 0,9% / D5%)', forbid: 'JANGAN campur jalur Y-site dengan larutan kation multivalen (MgSO4, Ca Glukonas) atau Heparin.', rate: '500 mg ≥60 mnt · 750 mg ≥90 mnt (cegah hipotensi & flebitis!)', stab: 'Segera habiskan setelah segel dibuka' },
    { id: 'metro', name: 'Metronidazole 500 mg Infus', cat: 'Antibiotik', prep: 'Sediaan premix 500 mg/100 mL siap drip. Tidak perlu pengenceran tambahan.', allow: 'Premix siap pakai', forbid: 'Jangan tambahkan obat lain ke dalam botol infus Metronidazole; jangan pakai jarum aluminium.', rate: 'Drip 30–60 menit', stab: 'Lindungi dari cahaya langsung; jangan disimpan di kulkas (kristalisasi)' },
    { id: 'omep', name: 'Omeprazole 40 mg Vial', cat: 'Gastro', prep: 'Larutkan 40 mg dengan 10 mL pelarut bawaan/NaCl 0,9% untuk bolus, atau 100 mL NaCl 0,9% / D5% untuk drip.', allow: 'NaCl 0,9% (stabil 12 jam), D5% (stabil 6 jam)', forbid: 'Jangan gunakan larutan lain; jangan dicampur Y-site dengan obat asam (Midazolam, Vancomycin, Ondansetron).', rate: 'Bolus pelan ≥2,5–5 mnt (maks 4 mL/mnt) atau Drip 20–30 mnt', stab: '4 jam setelah rekonstitusi bolus' },
    { id: 'panto', name: 'Pantoprazole 40 mg Vial', cat: 'Gastro', prep: 'Larutkan 40 mg dengan 10 mL NaCl 0,9% (bolus ≥2 mnt) atau 100 mL NaCl 0,9% / D5% / RL untuk drip UGIB (bolus 80 mg → drip 8 mg/jam).', allow: 'NaCl 0,9%, D5%, RL', forbid: 'Inkompatibel Y-site dengan Midazolam, Zinc, & beberapa antibiotik (bilas NaCl 0,9% sebelum-sesudah!).', rate: 'Bolus ≥2 mnt / Drip 15 mnt (UGIB: 8 mg/jam)', stab: '12–24 jam suhu ruang dalam NaCl 0,9%' },
    { id: 'rani', name: 'Ranitidine 50 mg/2 mL Ampul', cat: 'Gastro', prep: 'Encerkan 50 mg (2 mL) dalam 20 mL NaCl 0,9% atau D5% (total 20 mL) sebelum dorong IV.', allow: 'NaCl 0,9%, D5%, RL', forbid: 'JANGAN dorong murni terlalu cepat (risiko bradikardia/hipotensi!).', rate: 'IV pelan ≥2–5 menit atau drip 15–20 mnt', stab: '24 jam setelah diencerkan' },
    { id: 'ondan', name: 'Ondansetron 4–8 mg Ampul', cat: 'Gastro', prep: 'Dosis 4 mg boleh IV pelan tak diencerkan ≥2–5 mnt; dosis 8 mg encerkan dalam 50 mL NaCl 0,9%/D5% drip 15 mnt.', allow: 'NaCl 0,9%, D5%, RL', forbid: 'Inkompatibel dengan larutan alkali (NaHCO3, Furosemide, Omeprazole, Ampicillin). Pantau QTc bila >16 mg!', rate: 'IV pelan 2–5 mnt (4 mg) / Drip 15 mnt (8 mg)', stab: '48 jam setelah diencerkan' },
    { id: 'metoc', name: 'Metoclopramide 10 mg/2 mL Ampul', cat: 'Gastro', prep: 'Dosis 10 mg dorong IV pelan 1–2 menit; bila >10 mg encerkan dalam 50 mL NaCl 0,9% drip 15 menit.', allow: 'NaCl 0,9%, D5%, RL', forbid: 'Inkompatibel Y-site dengan Furosemide, NaHCO3, & Cefepime. Waspada distonia akut (EPS)!', rate: 'IV pelan 1–2 menit (cegah agitasi/akathisia!)', stab: '24 jam terlindung cahaya' },
    { id: 'keto', name: 'Ketorolac 30 mg/1 mL Ampul', cat: 'Analgesik', prep: 'Berikan 15–30 mg IV pelan ≥15 detik (lebih nyaman diencerkan 5–10 mL NaCl 0,9%). Maks 5 hari!', allow: 'NaCl 0,9%, D5%, RL', forbid: 'JANGAN campur dalam 1 spuit dengan Morfin, Pethidin, Haloperidol, atau Prometazin (mengendap!). Kontraindikasi CKD/UGIB/TM3.', rate: 'Bolus IV pelan ≥15–30 detik', stab: 'Gunakan segera; lindungi cahaya' },
    { id: 'pct_iv', name: 'Paracetamol 1000 mg/100 mL Infus', cat: 'Analgesik', prep: 'Botol premix 1 g/100 mL siap pakai (BB <50 kg: 15 mg/kg/kali, maks 60 mg/kg/hr).', allow: 'Premix siap pakai', forbid: 'Jangan campur obat lain dalam botol infus Paracetamol; hindari bolus cepat (hipotensi sementara).', rate: 'Drip tepat 15 menit', stab: 'Sekali pakai (buang sisa)' },
    { id: 'txa', name: 'Asam Traneksamat 500 mg/5 mL Ampul', cat: 'Hemostasis', prep: 'Dosis 500–1000 mg IV pelan (maks 100 mg/mnt = 1 mL/mnt) atau encerkan 1 g dalam 100 mL NaCl 0,9% drip 10–15 mnt (HPP/trauma <3 jam).', allow: 'NaCl 0,9%, D5%, RL', forbid: 'JANGAN dicampur langsung dengan transfusi darah (PRC/WB) atau Penisilin! Bolus cepat memicu hipotensi berat.', rate: 'Maks 100 mg/mnt (1 g butuh ≥10 menit!)', stab: 'Gunakan segera' },
    { id: 'furo', name: 'Furosemide 20 mg/2 mL Ampul', cat: 'Kardio/Ginjal', prep: 'Dosis 20–40 mg boleh IV pelan 1–2 mnt; dosis tinggi (>40–80 mg) encerkan dalam NaCl 0,9% kecepatan maks 4 mg/mnt (cegah ototoksisitas!).', allow: 'NaCl 0,9% (pilihan utama), RL', forbid: 'Bersifat BASA (pH ~9) → mengendap bila bertemu obat asam (Dobutamin, Dopamin, Midazolam, Morfin, Ondansetron, Metoclopramide, Ciprofloxacin)!', rate: '20–40 mg dalam 1–2 mnt; dosis tinggi ≤4 mg/mnt', stab: '24 jam di NaCl 0,9% (lindungi cahaya)' },
    { id: 'dexa', name: 'Deksametason 5 mg/1 mL Ampul', cat: 'Steroid', prep: 'Dosis 4–10 mg encerkan 5–10 mL NaCl 0,9% lalu dorong IV pelan 2–5 mnt (atau drip 15 mnt) untuk mencegah pruritus perineal mendadak!', allow: 'NaCl 0,9%, D5%', forbid: 'Inkompatibel Y-site dengan Ciprofloxacin, Midazolam, & Vancomycin.', rate: 'IV pelan 2–5 menit / Drip 15 menit', stab: '24 jam setelah diencerkan' },
    { id: 'mp', name: 'Metilprednisolon 125–500 mg Vial', cat: 'Steroid', prep: 'Larutkan dengan pelarut bawaan. Dosis ≤125 mg: IV pelan ≥5 mnt. Dosis pulse (250–1000 mg): encerkan dalam 100–250 mL NaCl 0,9%/D5% drip 30–60 mnt!', allow: 'NaCl 0,9%, D5%', forbid: 'JANGAN bolus cepat dosis ≥250 mg (risiko aritmia & henti jantung mendadak!). Inkompatibel dengan Kalsium Glukonas & Ciprofloxacin.', rate: '≤125 mg ≥5 mnt · ≥250 mg drip 30–60 mnt', stab: '24–48 jam setelah rekonstitusi' },
    { id: 'pheny', name: 'Fenitoin (Phenytoin) 100 mg/2 mL Ampul', cat: 'Neuro/IGD', prep: 'Loading 15–20 mg/kg HANYA encerkan dalam NaCl 0,9% (konsentrasi ≤5–10 mg/mL) + bilas jalur dengan NaCl 0,9% sebelum & sesudah!', allow: 'HANYA NaCl 0,9%!', forbid: 'DILARANG KERAS D5% / Dekstrosa / RL (langsung mengkristal & menyumbat vena!). Jangan campur Y-site dengan obat APA PUN!', rate: 'Maks 50 mg/mnt (dewasa) · 1 mg/kg/mnt (anak) + monitor EKG & TD!', stab: 'Gunakan segera (<1–4 jam), cek kejernihan' },
    { id: 'diaz', name: 'Diazepam 10 mg/2 mL Ampul', cat: 'Neuro/IGD', prep: 'Berikan IV murni pelan ke vena besar (atau rektal pada anak) — JANGAN diencerkan dalam botol infus kecil karena mengendap & menempel di plastik PVC!', allow: 'Vena besar tanpa pengenceran (bilas NaCl 0,9%)', forbid: 'DILARANG campur dalam spuit/jalur dengan obat lain (langsung keruh/presipitasi!). Siapkan BVM (depresi napas).', rate: 'Maks 2–5 mg/mnt (anak maks 2 mg/mnt)', stab: 'Langsung berikan setelah ditarik ke spuit' },
    { id: 'cagluc', name: 'Kalsium Glukonas 10% (1 g/10 mL)', cat: 'Elektrolit/IGD', prep: 'Hiperkalemia / intoksikasi MgSO4: 10 mL (1 g) encerkan dengan 10–50 mL D5% atau NaCl 0,9% IV pelan 3–5 mnt (hipokalsemia: 10 mnt) + monitor EKG!', allow: 'NaCl 0,9%, D5%', forbid: 'DILARANG campur dengan Ceftriaxone, NaHCO3 (Meylon), atau Fosfat (langsung mengendap!).', rate: '3–5 mnt (emergensi hiperkalemia) / 10 mnt (hipokalsemia)', stab: 'Gunakan segera' },
    { id: 'mgso4', name: 'MgSO4 40% (10 g/25 mL Flacon)', cat: 'Obgyn/IGD', prep: 'PEB/Eklampsia Loading: 4 g (10 mL MgSO4 40%) + 10 mL aquabides/NaCl 0,9% IV pelan 15–20 mnt. Maintenance: 6 g dalam 500 mL RL (28 tpm = 1 g/jam).', allow: 'NaCl 0,9%, D5%, RL, WFI', forbid: 'Jangan gabung Y-site dengan Ceftriaxone, Kalsium Glukonas, atau NaHCO3. Cek refleks patella, RR ≥16, & urin ≥30 mL/jam!', rate: 'Loading 15–20 mnt · Maint 1–2 g/jam', stab: '24 jam setelah diencerkan' },
    { id: 'kcl', name: 'KCl 7,46% (25 mEq/25 mL Otsu)', cat: 'Elektrolit/IGD', prep: 'JANGAN PERNAH BOLUS IV! Vena perifer: encerkan 25 mEq dalam ≥500–1000 mL NaCl 0,9% (konsentrasi ≤40 mEq/L, kecepatan ≤10 mEq/jam). Konsentrasi >40 mEq/L WAJIB CVC!', allow: 'NaCl 0,9% (utama pada hipokalemia), RL, D5%', forbid: 'DILARANG bolus murni (henti jantung VF/asistol fatal!). Jangan campur dengan Amiodaron atau Diazepam.', rate: 'Perifer ≤10 mEq/jam (≤40 mEq/L) · CVC ≤20 mEq/jam + EKG', stab: 'Kocok kolf infus merata setelah dicampur (cegah layering!)' },
    { id: 'amio', name: 'Amiodaron 150 mg/3 mL Ampul', cat: 'Kardio/ICU', prep: 'VT stabil/AF: 150 mg encerkan dalam 100 mL D5% drip 10 mnt → lanjut drip 300–450 mg dalam 50–250 mL D5% (1 mg/mnt 6 jam → 0,5 mg/mnt 18 jam).', allow: 'HANYA D5% (rekomendasi utama)!', forbid: 'Hindari NaCl 0,9% (presipitasi/tidak stabil). Inkompatibel Y-site dengan Heparin, NaHCO3, Furosemide, Aminofilin, Ceftriaxone!', rate: '150 mg / 10 mnt → 1 mg/mnt (6 jam) → 0,5 mg/mnt', stab: 'Konsentrasi >2 mg/mL WAJIB jalur vena sentral (flebitis berat)' },
    { id: 'alb', name: 'Albumin 20% / 25% (100 mL Botol)', cat: 'IPD/ICU', prep: 'Siap infus dengan set infus khusus (ventilasi udara bila botol kaca). Hati-hati TACO/edema paru pada gagal jantung!', allow: 'Premix siap pakai (boleh dibilas NaCl 0,9% / D5%)', forbid: 'DILARANG encerkan dengan WFI/Aquabides (menyebabkan hemolisis hipotonik fatal!). Jangan campur obat lain di jalur yang sama.', rate: 'Albumin 20%: 1–2 mL/mnt (100 mL habis 1–2 jam)', stab: 'Habiskan dalam 4 jam setelah tutup ditusuk' }
  ];

  // Y-Site incompatibility rules (checked bidirectionally)
  const YSITE_RULES = [
    { a: 'ceftri', b: 'cagluc', sev: 'INKOMPATIBEL FATAL', msg: 'Ceftriaxone + Kalsium membentuk presipitat garam kalsium-ceftriaxone yang dapat fatal! Wajib jalur terpisah atau bilas NaCl 0,9% menyeluruh (kontraindikasi mutlak pada neonatus!).' },
    { a: 'ceftri', b: 'mgso4', sev: 'INKOMPATIBEL', msg: 'Ceftriaxone tidak kompatibel dengan MgSO4 dalam jalur Y-site yang sama → gunakan jalur terpisah atau bilas NaCl 0,9%.' },
    { a: 'ceftri', b: 'amio', sev: 'INKOMPATIBEL', msg: 'Ceftriaxone + Amiodaron membentuk kekeruhan/endapan → wajib jalur terpisah.' },
    { a: 'pheny', b: '*', sev: 'INKOMPATIBEL MUTLAK', msg: 'Fenitoin (pH ~12) sangat mudah mengkristal bila bertemu obat lain atau dekstrosa! WAJIB jalur tunggal & bilas NaCl 0,9% sebelum-sesudah.' },
    { a: 'diaz', b: '*', sev: 'INKOMPATIBEL MUTLAK', msg: 'Diazepam injeksi langsung mengendap bila dicampur dengan obat IV lain → berikan tunggal lewat vena besar & bilas NaCl 0,9%.' },
    { a: 'alb', b: '*', sev: 'JALUR TERPISAH', msg: 'Albumin 20%/25% sebaiknya diberikan pada jalur tersendiri dan JANGAN dicampur obat/WFI dalam jalur yang sama.' },
    { a: 'furo', b: 'ondan', sev: 'INKOMPATIBEL', msg: 'Furosemide (basa) + Ondansetron (asam) membentuk endapan putih segera → bilas NaCl 0,9% antar pemberian.' },
    { a: 'furo', b: 'metoc', sev: 'INKOMPATIBEL', msg: 'Furosemide + Metoclopramide membentuk endapan → pisahkan jalur atau bilas NaCl 0,9%.' },
    { a: 'furo', b: 'amio', sev: 'INKOMPATIBEL', msg: 'Furosemide + Amiodaron membentuk presipitat segera → wajib jalur terpisah!' },
    { a: 'furo', b: 'levo', sev: 'INKOMPATIBEL', msg: 'Furosemide + Levofloxacin inkompatibel di Y-site → bilas NaCl 0,9% sebelum & sesudah.' },
    { a: 'omep', b: 'ondan', sev: 'INKOMPATIBEL', msg: 'Omeprazole (basa kuat) + Ondansetron mengendap/berubah warna → bilas NaCl 0,9%.' },
    { a: 'omep', b: 'metoc', sev: 'INKOMPATIBEL', msg: 'Omeprazole + Metoclopramide tidak kompatibel dalam satu jalur → bilas NaCl 0,9%.' },
    { a: 'panto', b: 'ondan', sev: 'HATI-HATI / BILAS', msg: 'Pantoprazole bersifat basa — sangat disarankan bilas NaCl 0,9% sebelum & sesudah agar tidak mengendap dengan obat lain.' },
    { a: 'cagluc', b: 'mp', sev: 'INKOMPATIBEL', msg: 'Kalsium Glukonas + Metilprednisolon membentuk presipitat → wajib bilas atau jalur terpisah.' },
    { a: 'cagluc', b: 'mgso4', sev: 'HATI-HATI / ANTAGONIS', msg: 'Kalsium adalah antagonis fisiologis Magnesium (antidotum intoksikasi MgSO4) — jangan diberikan bersamaan di 1 jalur!' },
    { a: 'levo', b: 'mgso4', sev: 'INKOMPATIBEL', msg: 'Kation Mg²⁺ mengkelat/mengendapkan Levofloxacin di jalur Y-site → pisahkan jalur!' },
    { a: 'levo', b: 'cagluc', sev: 'INKOMPATIBEL', msg: 'Kation Ca²⁺ mengkelat Levofloxacin → wajib jalur terpisah.' },
    { a: 'amio', b: 'kcl', sev: 'HATI-HATI', msg: 'Gunakan jalur sentral khusus untuk Amiodaron drip agar tidak tercampur bolus/infus KCl pekat.' },
    { a: 'keto', b: 'ondan', sev: 'KOMPATIBEL', msg: 'Ketorolac & Ondansetron umumnya kompatibel pada Y-site, namun tetap bilas ringan NaCl 0,9% setelah bolus.' },
    { a: 'ceftri', b: 'metro', sev: 'KOMPATIBEL', msg: 'Ceftriaxone & Metronidazole kompatibel dalam NaCl 0,9% (kombinasi klasik infeksi intra-abdomen), namun tetap beri jeda/bilas standar.' }
  ];

  function checkYSite(idA, idB) {
    if (!idA || !idB || idA === idB) return null;
    const hit = YSITE_RULES.find(r =>
      (r.a === idA && r.b === idB) || (r.a === idB && r.b === idA) ||
      (r.b === '*' && (r.a === idA || r.a === idB))
    );
    if (hit) {
      const tone = hit.sev.includes('KOMPATIBEL') && !hit.sev.includes('INKOMPATIBEL') ? 'green'
        : (hit.sev.includes('HATI-HATI') || hit.sev.includes('TERPISAH') ? 'amber' : 'red');
      return { sev: hit.sev, msg: hit.msg, tone };
    }
    return {
      sev: 'BELUM ADA KONFLIK MAYOR TERCATAT (TETAP BILAS NaCl 0,9%)',
      msg: 'Tidak tercatat inkompatibilitas mayor dalam tabel inti ini. Praktik aman bangsal: bilas jalur dengan 5–10 mL NaCl 0,9% sebelum dan sesudah tiap obat IV, serta hindari mencampur 2 obat dalam 1 spuit.',
      tone: 'green'
    };
  }

  /* ── DATA #4: 36 KETERAMPILAN KLINIS SKDI 2026 & CHEAT SHEET UKURAN ALAT ── */
  const SKDI_SKILLS = [
    { id: 'sk_infus', dept: 'IGD / IPD', name: 'Pemasangan Akses Vena Perifer (Infus)', skdi: '4A', target: 5, tip: 'Pilih vena distal lurus; sudut 15–30°; flashback → turunkan sudut & dorong kanula.' },
    { id: 'sk_vena', dept: 'IGD / IPD', name: 'Pungsi Vena & Pengambilan Sampel Darah', skdi: '4A', target: 5, tip: 'Torniket maks 1 mnt (cegah hemokonsentrasi/pseudo-hiperkalemia); isi tabung sesuai urutan.' },
    { id: 'sk_agd', dept: 'IGD / IPD', name: 'Pungsi Arteri Radialis (AGD + Modified Allen Test)', skdi: '4A', target: 3, tip: 'WAJIB Modified Allen Test dulu! Sudut 30–45°, spuit heparin, tekan ≥5 mnt pascapungsi.' },
    { id: 'sk_ekg', dept: 'Kardiologi', name: 'Pemasangan & Perekaman EKG 12-Sadapan', skdi: '4A', target: 5, tip: 'V1-V2 ICS 4 sternal, V4 ICS 5 midklavikula, V5-V6 sejajar V4 aksila anterior-mid; cek kalibrasi 25 mm/s.' },
    { id: 'sk_ngt', dept: 'IGD / IPD', name: 'Pemasangan Nasogastric Tube (NGT)', skdi: '4A', target: 3, tip: 'Ukur NEX (Nose–Ear–Xiphoid); fleksi leher + minta menelan; konfirmasi aspirasi/auskultasi.' },
    { id: 'sk_kateter', dept: 'Bedah / IPD', name: 'Kateterisasi Uretra (Foley Catheter Pria & Wanita)', skdi: '4A', target: 4, tip: 'Aseptik penuh + jelly lidokain; pada pria masukkan sampai pangkal Y sebelum kembangkan balon 10 mL!' },
    { id: 'sk_nebu', dept: 'Respirasi', name: 'Terapi Inhalasi / Nebulisasi & Oksigenasi', skdi: '4A', target: 3, tip: 'Aliran O2 6–8 L/mnt untuk nebulisasi; nasal kanul 1–6 L/mnt, NRM 10–15 L/mnt.' },
    { id: 'sk_rjp', dept: 'IGD / Anestesi', name: 'Bantuan Hidup Dasar (RJP) & Ventilasi BVM', skdi: '4A', target: 3, tip: '100–120x/mnt, kedalaman 5–6 cm, C-E clamp pada BVM, rasio 30:2.' },
    { id: 'sk_inj', dept: 'IGD / IKM', name: 'Injeksi Intrakutan (IC), Subkutan (SC), IM, & IV', skdi: '4A', target: 5, tip: 'IC 10–15° (skin test/Mantoux), SC 45–90° (insulin), IM 90° (deltoid/vastus lateralis).' },
    { id: 'sk_hecting', dept: 'Bedah', name: 'Penjahitan Luka Sederhana (Simple Interrupted / Mattress)', skdi: '4A', target: 5, tip: 'Anestesi infiltrasi lidokain (tanpa epinefrin di jari/telinga/hidung/penis!), irigasi NaCl 0,9% melimpah.' },
    { id: 'sk_aff_hect', dept: 'Bedah', name: 'Angkat Jahitan (Aff Hecting) & Perawatan Luka', skdi: '4A', target: 4, tip: 'Potong benang dekat kulit agar bagian luar yang kotor tidak tertarik masuk ke jaringan.' },
    { id: 'sk_debride', dept: 'Bedah', name: 'Debridemen & Perawatan Luka / Luka Bakar', skdi: '4A', target: 3, tip: 'Buang jaringan nekrotik, irigasi steril, balut lembap sesuai eksudat.' },
    { id: 'sk_abses', dept: 'Bedah', name: 'Insisi & Drainase Abses Superfisial', skdi: '4A', target: 2, tip: 'Pastikan fluktuasi (+), insisi sejajar garis Langer, pecahkan lokulasi, pasang tampon kasa.' },
    { id: 'sk_sirkum', dept: 'Bedah', name: 'Sirkumsisi (Dorsumsisi)', skdi: '4A', target: 2, tip: 'Blok dorsal penis lidokain TANPA epinefrin; bebaskan perlengketan smegma; jaga frenulum!' },
    { id: 'sk_bidai', dept: 'Bedah / Orto', name: 'Pemasangan Bidai (Splinting) & Bebat Tekan', skdi: '4A', target: 3, tip: 'Melewati 2 sendi (proksimal & distal fraktur); WAJIB cek NVD (nadi, CRT, motorik, sensorik) sebelum & sesudah!' },
    { id: 'sk_ekstr_kuku', dept: 'Bedah', name: 'Ekstraksi Kuku (Rosser Plasty / Paronikia)', skdi: '4A', target: 2, tip: 'Blok cincin (digital block) lidokain plain; elevasi lempeng kuku hati-hati dari nail bed.' },
    { id: 'sk_vt', dept: 'Obgyn', name: 'Pemeriksaan Dalam (VT) & Penilaian Skor Bishop', skdi: '4A', target: 4, tip: 'Aseptik; nilai portio, pembukaan, effacement, ketuban, presentasi, denominator, Hodge/station.' },
    { id: 'sk_apn', dept: 'Obgyn', name: 'Pertolongan Persalinan Normal (APN 60 Langkah) & Partograf', skdi: '4A', target: 3, tip: 'Pimpin meneran saat pembukaan lengkap; manajemen aktif kala III (Oksitosin 10 IU IM, PTT, masase).' },
    { id: 'sk_episiotomi', dept: 'Obgyn', name: 'Penjahitan Ruptur Perineum Grade I–II', skdi: '4A', target: 2, tip: 'Identifikasi puncak robekan mukosa vagina (1 cm di atas apeks), jahit kontinu → otot → kulit.' },
    { id: 'sk_iva', dept: 'Obgyn', name: 'Pemeriksaan Inspekulo, IVA & Pengambilan Pap Smear', skdi: '4A', target: 3, tip: 'Asam asetat 3–5% tunggu 1 menit → plak putih acetowhite di SSK = IVA positif.' },
    { id: 'sk_iud', dept: 'Obgyn', name: 'Pemasangan & Pencabutan AKDR (IUD) / Implan', skdi: '4A', target: 2, tip: 'Bimanual dulu tentukan posisi uterus; ukur kedalaman kavum uteri dengan sonde (6–9 cm).' },
    { id: 'sk_nrp', dept: 'Anak', name: 'Resusitasi Neonatus (NRP: Langkah Awal & VTP)', skdi: '4A', target: 3, tip: 'Golden Minute 60 dtk: hangatkan, posisikan, bersihkan, keringkan, rangsang → VTP 40–60x/mnt bila apnu/LDJ <100.' },
    { id: 'sk_imun', dept: 'Anak', name: 'Pemberian Imunisasi Anak (BCG, DPT, MR, Polio)', skdi: '4A', target: 4, tip: 'BCG 0,05 mL IC deltoid kanan; DPT/PCV IM paha anterolateral (<2 th); MR 0,5 mL SC.' },
    { id: 'sk_antro', dept: 'Anak', name: 'Pengukuran Antropometri & Plotting Kurva WHO/CDC', skdi: '4A', target: 5, tip: '<24 bln ukur Panjang Badan telentang (infantometer); ≥24 bln Tinggi Badan berdiri (stadiometer).' },
    { id: 'sk_rumple', dept: 'Anak / IPD', name: 'Uji Torniket (Rumple Leede) pada Suspek DBD', skdi: '4A', target: 3, tip: 'Pompa manset di tengah (SBP+DBP)/2 tahan 5 mnt → positif bila ≥10 petekie dalam diameter 2,5 cm (1 inci).' },
    { id: 'sk_tampon', dept: 'THT-KL', name: 'Tampon Hidung Anterior (Bellocq / Kasa Vaselin)', skdi: '4A', target: 2, tip: 'Susun berlapis seperti akordeon dari dasar kavum nasi ke atas; lepas dalam 24–48 jam + antibiotik profilaksis.' },
    { id: 'sk_serumen', dept: 'THT-KL', name: 'Ekstraksi Serumen / Benda Asing Liang Telinga', skdi: '4A', target: 3, tip: 'Pastikan membran timpani intak sebelum irigasi air hangat (37°C); serumen keras lunak dulu dgn karbogliserin.' },
    { id: 'sk_otoskopi', dept: 'THT-KL', name: 'Otoskopi & Rinoskopi Anterior', skdi: '4A', target: 4, tip: 'Tarik pinna posterosuperior (dewasa) / posteroinferior (bayi); tumpu jari kelingking di pipi pasien.' },
    { id: 'sk_visus', dept: 'Mata', name: 'Pemeriksaan Visus Snellen, Pinhole & Refleks Pupil', skdi: '4A', target: 4, tip: 'Jarak 6 m; pinhole membaik = kelainan refraksi; cek RAPD (Swinging Flashlight).' },
    { id: 'sk_fluro', dept: 'Mata', name: 'Tes Fluorescein Kornea & Irigasi Mata Trauma Kimia', skdi: '4A', target: 2, tip: 'Trauma kimia: IRIGASI SEGERA dengan RL/NaCl 0,9% minimal 1–2 L selama 15–30 mnt sebelum cek visus!' },
    { id: 'sk_tono', dept: 'Mata', name: 'Tonometri Digital / Schiotz & Eversi Kelopak Mata', skdi: '4A', target: 2, tip: 'Eversi kelopak atas wajib dilakukan bila pasien merasa kelilipan (benda asing tarsus superior).' },
    { id: 'sk_koh', dept: 'Kulit', name: 'Kerokan Kulit (KOH 10–20%) & Pewarnaan Gram/Ziehl-Neelsen', skdi: '4A', target: 3, tip: 'Ambil skuama dari TEPI lesi aktif; KOH 10% kulit / 20% kuku → hifa panjang bersepta + artrospora.' },
    { id: 'sk_neuro', dept: 'Neurologi', name: 'Pemeriksaan 12 Saraf Kranial, Motorik, & Tanda Meningeal', skdi: '4A', target: 4, tip: 'Skala kekuatan otot MRC 0–5; refleks fisiologis BPR/TPR/KPR/APR + patologis Babinski/Chaddock.' },
    { id: 'sk_mmse', dept: 'Psikiatri', name: 'Wawancara Psikiatri, Status Mental 12 Poin & MMSE', skdi: '4A', target: 3, tip: 'Selalu skrining risiko bunuh diri/kekerasan, halusinasi perintah, & penyebab organik (delirium).' },
    { id: 'sk_intub', dept: 'Anestesi', name: 'Intubasi Endotrakeal (ETT) & Pemasangan LMA', skdi: '3', target: 2, tip: 'Pre-oksigenasi 3 mnt; posisi sniffing; cek 5 titik auskultasi (epigastrium + 4 lapang paru) + EtCO2.' },
    { id: 'sk_visum', dept: 'Forensik', name: 'Pemeriksaan Luka & Penyusunan Visum et Repertum (VeR)', skdi: '4A', target: 2, tip: 'Deskripsikan luka secara objektif (lokasi anatomis, koordinat, ukuran, tepi, jembatan jaringan, dasar, derajat luka).' }
  ];

  const TOOL_SIZES = {
    suture: [
      { area: 'Wajah & Kelopak Mata', size: '5-0 atau 6-0 (Nylon/Prolene)', remove: '3–5 hari', note: 'Hindari bekas jahitan (railroad track); lepas cepat.' },
      { area: 'Kulit Kepala (Scalp)', size: '3-0 atau 4-0 (Nylon/Silk)', remove: '7–10 hari', note: 'Vaskularisasi tinggi; pakai benang kontras (biru/hitam) agar mudah dicari.' },
      { area: 'Badan, Lengan, & Tungkai', size: '3-0 atau 4-0 (Nylon/Prolene)', remove: '7–10 hari', note: 'Gunakan jahitan subkutis (Vicryl/Catgut Chromic 3-0/4-0) bila luka dalam.' },
      { area: 'Daerah Sendi, Punggung, Telapak', size: '3-0 atau 4-0 (Nylon)', remove: '10–14 hari', note: 'Tegangan kulit tinggi → lepas lebih lama agar tidak dehisensi.' },
      { area: 'Mukosa / Subkutis / Episiotomi', size: '2-0 atau 3-0 (Vicryl / Chromic Catgut)', remove: 'Absorbable (tidak perlu angkat)', note: 'Menyerap sendiri dalam 2–8 minggu.' }
    ],
    abocath: [
      { g: '14G', col: 'Oranye', flow: '~240–300 mL/mnt', use: 'Trauma mayor, syok hemoragik masif, resusitasi cepat' },
      { g: '16G', col: 'Abu-abu', flow: '~180–200 mL/mnt', use: 'Operasi besar, transfusi cepat, HPP/trauma IGD' },
      { g: '18G', col: 'Hijau', flow: '~90–105 mL/mnt', use: 'Transfusi darah PRC/WB dewasa, Obgyn, CT Kontras' },
      { g: '20G', col: 'Merah Muda (Pink)', flow: '~60 mL/mnt', use: 'Infus rutin dewasa, antibiotik & cairan bangsal' },
      { g: '22G', col: 'Biru', flow: '~35 mL/mnt', use: 'Anak-anak, lansia, vena kecil/rapuh' },
      { g: '24G', col: 'Kuning', flow: '~20 mL/mnt', use: 'Bayi, neonatus, vena sangat halus' }
    ],
    catheter: [
      { group: 'Neonatus / Bayi', foley: '5–8 Fr (Feeding tube / Foley 6–8 Fr)', ngt: '5–8 Fr', ett: '3,0–3,5 mm (Uncuffed/Microcuff)' },
      { group: 'Anak 1–5 Tahun', foley: '8–10 Fr', ngt: '8–10 Fr', ett: '4,0–5,0 mm (Usia/4 + 4)' },
      { group: 'Anak 6–12 Tahun', foley: '10–12 Fr', ngt: '10–12 Fr', ett: '5,5–6,5 mm (Cuffed: Usia/4 + 3,5)' },
      { group: 'Dewasa Wanita', foley: '14–16 Fr (Balon 10 mL)', ngt: '14–16 Fr', ett: '7,0–7,5 mm (Kedalaman ~20–21 cm)' },
      { group: 'Dewasa Pria', foley: '16–18 Fr (Balon 10 mL)', ngt: '16–18 Fr', ett: '7,5–8,0 mm (Kedalaman ~22–23 cm)' },
      { group: 'Retensi Urin / BPH / Hematuria', foley: '18–22 Fr (3-Way untuk irigasi kandung kemih)', ngt: '16–18 Fr (Bilas lambung)', ett: 'LMA Dewasa: #3 (30–50kg), #4 (50–70kg), #5 (>70kg)' }
    ]
  };

  /* ── STORAGE & SYNC HELPERS ─────────────────────────────────────────── */
  function readWardData() {
    try {
      const raw = JSON.parse(localStorage.getItem(WARD_KEY) || 'null');
      if (raw && Array.isArray(raw.patients)) return raw;
    } catch {}
    return {
      updatedAt: 0,
      patients: [
        {
          id: 'demo_bed4',
          bed: 'Bed 4 · Tn. A (Contoh)',
          dept: 'IPD',
          ageSex: '56 th / L',
          weightKg: 65,
          dx: 'ADHF + Efusi Pleura Bilateral + Hipertensi',
          logs: [
            {
              id: 'log_d1',
              day: 1,
              date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
              td: '160/95', hr: 108, rr: 26, temp: 36.8, spo2: 92,
              inIv: 500, inOral: 700, inOther: 0, outUrine: 900, outDrain: 0,
              s: 'Sesak napas memberat saat berbaring (ortopnea), kedua kaki bengkak.',
              o: 'JVP 5+4 cmH2O, ronki basah halus basal paru bilateral, pitting edema +2/+2.',
              a: 'ADHF wet-warm + HT stage 2.',
              p: 'O2 NC 3 Lpm, Furosemide 40 mg IV 2x1, restriksi cairan 1 L/24 jam, pantau balance & K+.',
              lab: 'Cr 1,4 · K 3,8 · Na 135 · NT-proBNP meningkat'
            },
            {
              id: 'log_d2',
              day: 2,
              date: new Date().toISOString().slice(0, 10),
              td: '138/84', hr: 88, rr: 20, temp: 36.7, spo2: 97,
              inIv: 500, inOral: 600, inOther: 0, outUrine: 1850, outDrain: 0,
              s: 'Sesak jauh berkurang, sudah bisa tidur 1 bantal.',
              o: 'JVP 5+2 cmH2O, ronki berkurang di basal, edema tungkai +1/+1.',
              a: 'ADHF perbaikan klinis (respons diuretik baik).',
              p: 'Lanjut Furosemide 20 mg IV 2x1, mulai Ramipril 2,5 mg + Bisoprolol 1,25 mg bila euvolemik, cek K+ ulang.',
              lab: 'K 3,6 · Cr 1,3'
            }
          ]
        }
      ]
    };
  }

  function saveWardData(data) {
    try {
      data.updatedAt = Date.now();
      localStorage.setItem(WARD_KEY, JSON.stringify(data));
      window.CLINED_ONLINE_SYNC?.schedulePush?.();
    } catch {}
  }

  function readSkillsData() {
    try {
      const raw = JSON.parse(localStorage.getItem(SKILLS_KEY) || 'null');
      if (raw && raw.items && typeof raw.items === 'object') return raw;
    } catch {}
    return { updatedAt: 0, items: {} };
  }

  function saveSkillsData(data) {
    try {
      data.updatedAt = Date.now();
      localStorage.setItem(SKILLS_KEY, JSON.stringify(data));
      window.CLINED_ONLINE_SYNC?.schedulePush?.();
    } catch {}
  }

  /* ── UI STATE ───────────────────────────────────────────────────────── */
  const ui = {
    selectedPatientId: '',
    showAddPatient: false,
    showAddLog: false,
    ivQuery: '',
    ivCat: 'ALL',
    ysiteA: 'ceftri',
    ysiteB: 'cagluc',
    skillsTab: 'log', // 'log' | 'sizes'
    skillsDept: 'ALL',
    skillsQuery: '',
    ettAgeYr: 5,
    ettKg: 18
  };

  function buildVisiteScript(pat) {
    if (!pat) return '';
    const logs = pat.logs || [];
    const cur = logs[logs.length - 1];
    const prev = logs.length >= 2 ? logs[logs.length - 2] : null;
    if (!cur) return `Izin melaporkan Dok, pasien ${pat.bed} (${pat.ageSex}, BB ${pat.weightKg} kg) dengan diagnosis ${pat.dx}. Belum ada catatan follow-up harian.`;
    const bal = calcFluidBalance({
      ageType: pat.dept === 'Anak' ? 'pedi' : 'adult',
      weightKg: pat.weightKg,
      tempC: cur.temp,
      inIv: cur.inIv,
      inOral: cur.inOral,
      inOther: cur.inOther,
      outUrine: cur.outUrine,
      outDrain: cur.outDrain
    });
    const trendNote = prev
      ? `Dibanding Hari ke-${prev.day} (TD ${prev.td}, N ${prev.hr}, S ${prev.temp}°C), hari ini TD ${cur.td}, N ${cur.hr}, RR ${cur.rr}, S ${cur.temp}°C, SpO2 ${cur.spo2}%.`
      : `TTV saat ini TD ${cur.td}, N ${cur.hr}x/mnt, RR ${cur.rr}x/mnt, S ${cur.temp}°C, SpO2 ${cur.spo2}%.`;
    return [
      `SKRIP VISITE DPJP (60–90 DETIK) — ${pat.bed} (${pat.dept})`,
      `"Selamat pagi Dok, izin melaporkan pasien ${pat.bed}, ${pat.ageSex} (BB ${pat.weightKg} kg), perawatan Hari ke-${cur.day} dengan diagnosis ${pat.dx}.`,
      `• Subjektif: ${cur.s || '-'}`,
      `• Objektif & Tren: ${trendNote} Pemeriksaan fokus: ${cur.o || '-'}`,
      `• Balance Cairan 24 Jam: Input ${bal.totalIn} mL, Output ${bal.totalOut} mL (Urin ${bal.urine} mL + IWL ${bal.iwlPeriod} mL${bal.drain ? ` + Drain ${bal.drain} mL` : ''}) → Balance ${bal.balance >= 0 ? '+' : ''}${bal.balance} mL · Diuresis ${bal.diuresis} mL/kg/jam.`,
      cur.lab ? `• Lab Terbaru: ${cur.lab}` : '',
      `• Assessment: ${cur.a || pat.dx}`,
      `• Plan Hari Ini: ${cur.p || '-'}`,
      `Mohon arahan dan evaluasi lanjut Dok."`
    ].filter(Boolean).join('\n');
  }

  /* ── VIEW #1: VISITE BANGSAL HARIAN & BALANCE CAIRAN / IWL ────────────── */
  function renderWardVisiteView() {
    const data = readWardData();
    const patients = data.patients || [];
    const active = patients.find(p => p.id === ui.selectedPatientId) || patients[0] || null;
    if (active) ui.selectedPatientId = active.id;

    const latestLog = active && active.logs?.length ? active.logs[active.logs.length - 1] : null;
    const latestBal = (active && latestLog) ? calcFluidBalance({
      ageType: active.dept === 'Anak' ? 'pedi' : 'adult',
      weightKg: active.weightKg,
      tempC: latestLog.temp,
      inIv: latestLog.inIv,
      inOral: latestLog.inOral,
      inOther: latestLog.inOther,
      outUrine: latestLog.outUrine,
      outDrain: latestLog.outDrain
    }) : null;
    const scriptText = active ? buildVisiteScript(active) : '';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-ward-visite', 26, 'coass-ico coass-ico-lg')} Visite Bangsal Harian &amp; Balance Cairan / IWL</h3>
          <small>Catat SOAP follow-up multi-hari (tanpa identitas pasien), hitung Balance Cairan + IWL + diuresis otomatis, &amp; buat skrip presentasi visite 90 detik.</small>
        </div>
        <button type="button" class="coass-btn coass-btn-sm" data-coass-act="ward-toggle-add">+ Pasien Bangsal</button>
      </div>

      ${ui.showAddPatient ? `<form class="coass-list-item" data-coass-submit="ward-add-patient" style="margin-bottom:12px">
        <b style="display:block;margin-bottom:8px">Tambah Pasien Bangsal Baru (Anonim · Zero-Patient-ID)</b>
        <div class="coass-grid-3">
          <div class="coass-field"><label>Kode Bed / Inisial (1 huruf)</label><input name="bed" class="coass-input" placeholder="Bed 7 · Ny. S" required></div>
          <div class="coass-field"><label>Stase</label><select name="dept" class="coass-select">
            ${['IPD', 'Bedah', 'Anak', 'Obgyn', 'Neurologi', 'Kardiologi', 'Respirasi', 'ICU/Anestesi', 'Psikiatri'].map(d => `<option value="${d}">${d}</option>`).join('')}
          </select></div>
          <div class="coass-field"><label>Usia / JK</label><input name="ageSex" class="coass-input" placeholder="48 th / P" required></div>
          <div class="coass-field"><label>Berat Badan (kg)</label><input name="weightKg" type="number" step="0.5" min="1" class="coass-input" value="60" required></div>
          <div class="coass-field" style="grid-column:span 2"><label>Diagnosis Kerja Utama</label><input name="dx" class="coass-input" placeholder="mis. Sepsis ec CAP + AKI Stage 1" required></div>
        </div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Simpan Pasien</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ward-toggle-add">Batal</button>
        </div>
      </form>` : ''}

      <div class="coass-subnav" style="margin-bottom:12px">
        ${patients.map(p => `<button type="button" class="coass-pill-btn ${active && p.id === active.id ? 'active' : ''}" data-coass-act="ward-pick" data-id="${esc(p.id)}">${esc(p.bed)} (${esc(p.dept)})</button>`).join('')}
      </div>

      ${active ? `
        <div class="coass-list-item" style="margin-bottom:12px">
          <div class="coass-card-head" style="margin-bottom:8px">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                <span class="coass-badge coass-badge-blue">${esc(active.dept)}</span>
                <span class="coass-badge">${esc(active.ageSex)} · BB ${esc(active.weightKg)} kg</span>
                <span class="coass-badge coass-badge-green">${(active.logs || []).length} Hari Rawat</span>
              </div>
              <b style="font-size:15px">${esc(active.bed)} — ${esc(active.dx)}</b>
            </div>
            <div class="coass-row-actions">
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="ward-toggle-log">+ Catat Follow-Up Hari ke-${(active.logs || []).length + 1}</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ward-del-patient" data-id="${esc(active.id)}">Hapus</button>
            </div>
          </div>

          ${latestBal ? `<div class="coass-calc-metrics" style="margin-bottom:10px">
            <div class="coass-calc-metric">
              <small>Balance Cairan 24 Jam (Hari ke-${latestLog.day})</small>
              <b>${latestBal.balance >= 0 ? '+' : ''}${latestBal.balance} mL</b>
              <span>In ${latestBal.totalIn} mL · Out ${latestBal.totalOut} mL (IWL ${latestBal.iwlPeriod} mL)</span>
            </div>
            <div class="coass-calc-metric">
              <small>Diuresis · Status Ginjal</small>
              <b>${latestBal.diuresis} mL/kg/jam</b>
              <span>${esc(latestBal.diuresisStatus)}</span>
            </div>
            <div class="coass-calc-metric">
              <small>TTV Hari ke-${latestLog.day}</small>
              <b>TD ${esc(latestLog.td)} · N ${esc(latestLog.hr)}</b>
              <span>RR ${esc(latestLog.rr)} · S ${esc(latestLog.temp)}°C · SpO2 ${esc(latestLog.spo2)}%</span>
            </div>
          </div>` : ''}

          ${ui.showAddLog ? `<form class="coass-list-item" data-coass-submit="ward-add-log" style="margin:10px 0">
            <input type="hidden" name="patientId" value="${esc(active.id)}">
            <b style="display:block;margin-bottom:8px">Catat Follow-Up SOAP &amp; Balance Cairan — Hari ke-${(active.logs || []).length + 1}</b>
            <div class="coass-grid-3">
              <div class="coass-field"><label>TD (mmHg)</label><input name="td" class="coass-input" value="${esc(latestLog?.td || '120/80')}" required></div>
              <div class="coass-field"><label>Nadi (x/mnt)</label><input name="hr" type="number" class="coass-input" value="${esc(latestLog?.hr || 84)}"></div>
              <div class="coass-field"><label>RR (x/mnt)</label><input name="rr" type="number" class="coass-input" value="${esc(latestLog?.rr || 20)}"></div>
              <div class="coass-field"><label>Suhu (°C)</label><input name="temp" type="number" step="0.1" class="coass-input" value="${esc(latestLog?.temp || 36.8)}"></div>
              <div class="coass-field"><label>SpO2 (%)</label><input name="spo2" type="number" class="coass-input" value="${esc(latestLog?.spo2 || 98)}"></div>
              <div class="coass-field"><label>Lab Singkat (opsional)</label><input name="lab" class="coass-input" placeholder="Hb 10,5 · Cr 1,2 · K 3,8"></div>
            </div>
            <div class="coass-grid-3">
              <div class="coass-field"><label>Input IV (mL/24j)</label><input name="inIv" type="number" class="coass-input" value="1000"></div>
              <div class="coass-field"><label>Input Oral / NGT (mL)</label><input name="inOral" type="number" class="coass-input" value="600"></div>
              <div class="coass-field"><label>Input Lain/Transfusi (mL)</label><input name="inOther" type="number" class="coass-input" value="0"></div>
              <div class="coass-field"><label>Output Urin (mL/24j)</label><input name="outUrine" type="number" class="coass-input" value="1200"></div>
              <div class="coass-field"><label>Drain / Muntah / Diare (mL)</label><input name="outDrain" type="number" class="coass-input" value="0"></div>
              <div class="coass-field"><label>IWL Otomatis</label><div class="coass-calc-stat-pill">Dihitung otomatis dari BB &amp; Suhu</div></div>
            </div>
            <div class="coass-grid-2">
              <div class="coass-field"><label>S (Subjektif)</label><textarea name="s" class="coass-textarea" rows="2" placeholder="Keluhan pasien hari ini..." required></textarea></div>
              <div class="coass-field"><label>O (Objektif Fokus)</label><textarea name="o" class="coass-textarea" rows="2" placeholder="PF fokus, JVP, paru, abdomen..."></textarea></div>
              <div class="coass-field"><label>A (Assessment)</label><textarea name="a" class="coass-textarea" rows="2" placeholder="Diagnosis kerja & respons terapi..."></textarea></div>
              <div class="coass-field"><label>P (Plan Hari Ini)</label><textarea name="p" class="coass-textarea" rows="2" placeholder="Rencana terapi, cek lab, edukasi..."></textarea></div>
            </div>
            <div class="coass-row-actions">
              <button type="submit" class="coass-btn coass-btn-sm">Simpan Follow-Up</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ward-toggle-log">Batal</button>
            </div>
          </form>` : ''}

          <div class="coass-table-wrap" style="margin-top:8px">
            <table class="coass-table">
              <thead><tr><th>Hari</th><th>TTV (TD · N · RR · S · SpO2)</th><th>Balance 24j &amp; Diuresis</th><th>Ringkasan SOAP &amp; Lab</th></tr></thead>
              <tbody>
                ${(active.logs || []).slice().reverse().map(lg => {
                  const b = calcFluidBalance({
                    ageType: active.dept === 'Anak' ? 'pedi' : 'adult',
                    weightKg: active.weightKg,
                    tempC: lg.temp,
                    inIv: lg.inIv, inOral: lg.inOral, inOther: lg.inOther,
                    outUrine: lg.outUrine, outDrain: lg.outDrain
                  });
                  return `<tr>
                    <td><b>H-${lg.day}</b><div style="font-size:11px;color:var(--muted)">${esc(lg.date || '')}</div></td>
                    <td><b>${esc(lg.td)}</b> · N ${esc(lg.hr)}<br><small>RR ${esc(lg.rr)} · ${esc(lg.temp)}°C · ${esc(lg.spo2)}%</small></td>
                    <td><b>${b.balance >= 0 ? '+' : ''}${b.balance} mL</b><br><small>Urin ${b.urine} (${b.diuresis} mL/kg/j) · IWL ${b.iwlPeriod}</small></td>
                    <td style="font-size:12px"><b>S:</b> ${esc(lg.s)}<br><b>O:</b> ${esc(lg.o)}<br><b>A:</b> ${esc(lg.a)} · <b>P:</b> ${esc(lg.p)}${lg.lab ? `<br><span class="coass-badge coass-badge-blue">${esc(lg.lab)}</span>` : ''}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="coass-result-box">
          <div class="coass-card-head" style="margin-bottom:6px">
            <b>${duo('coass-sbar-call', 16)} Skrip Presentasi Visite DPJP (60–90 Detik)</b>
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="ward-copy-script">Salin Skrip Visite</button>
          </div>
          <pre class="coass-pre-script">${esc(scriptText)}</pre>
        </div>
      ` : '<div class="coass-empty-box"><b>Belum ada pasien bangsal.</b> Klik "+ Pasien Bangsal" untuk mulai mencatat follow-up visite harian.</div>'}
    </div>`;
  }

  /* ── VIEW #2: PANDUAN PENGOPLOSAN OBAT INJEKSI & KOMPATIBILITAS IV ─────── */
  function renderIvGuideView() {
    const cats = ['ALL', ...new Set(IV_DRUGS.map(d => d.cat))];
    const q = ui.ivQuery.trim().toLowerCase();
    const list = IV_DRUGS.filter(d => {
      if (ui.ivCat !== 'ALL' && d.cat !== ui.ivCat) return false;
      if (q && !`${d.name} ${d.cat} ${d.prep} ${d.allow} ${d.forbid} ${d.rate}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const yRes = checkYSite(ui.ysiteA, ui.ysiteB);

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-iv-drip', 26, 'coass-ico coass-ico-lg')} Panduan Pengoplosan Obat IV &amp; Kompatibilitas Y-Site</h3>
          <small>${IV_DRUGS.length} obat injeksi utama IGD/bangsal RS Indonesia: pelarut yang boleh/dilarang, kecepatan bolus vs drip, stabilitas, &amp; cek Y-site.</small>
        </div>
      </div>

      <div class="coass-list-item" style="margin-bottom:12px">
        <b style="display:block;margin-bottom:8px">${duo('shield-safe', 16)} Cek Kompatibilitas Jalur IV (Y-Site Checker)</b>
        <div class="coass-grid-2">
          <div class="coass-field"><label>Obat IV Pertama</label>
            <select class="coass-select" data-coass-ward-inp="ysiteA">
              ${IV_DRUGS.map(d => `<option value="${esc(d.id)}" ${ui.ysiteA === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Obat IV Kedua (di jalur sama)</label>
            <select class="coass-select" data-coass-ward-inp="ysiteB">
              ${IV_DRUGS.map(d => `<option value="${esc(d.id)}" ${ui.ysiteB === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        ${yRes ? `<div class="${yRes.tone === 'red' ? 'coass-alert-red' : (yRes.tone === 'amber' ? 'coass-alert-amber' : 'coass-result-box')}" style="margin-top:8px">
          <b>${esc(yRes.sev)}:</b> ${esc(yRes.msg)}
        </div>` : '<div style="font-size:12px;color:var(--muted);margin-top:6px">Pilih 2 obat IV berbeda untuk memeriksa keamanan jalur Y-site.</div>'}
      </div>

      <div class="coass-field" style="margin-bottom:8px">
        <input type="search" class="coass-input" data-coass-ward-inp="ivQuery" value="${esc(ui.ivQuery)}" placeholder="Cari obat injeksi (mis. Ceftriaxone, Fenitoin, Amiodaron, Omeprazole, KCl, Furosemide)...">
      </div>
      <div class="coass-subnav" style="margin-bottom:10px">
        ${cats.map(c => `<button type="button" class="coass-pill-btn ${ui.ivCat === c ? 'active' : ''}" data-coass-act="iv-cat" data-cat="${esc(c)}">${c === 'ALL' ? `Semua (${IV_DRUGS.length})` : esc(c)}</button>`).join('')}
      </div>

      <div class="coass-study-stack">
        ${list.map(d => `<article class="coass-study-card">
          <div class="coass-study-badges">
            <span class="coass-badge coass-badge-blue">${esc(d.cat)}</span>
            <span class="coass-badge coass-badge-green">${esc(d.rate)}</span>
          </div>
          <div class="coass-study-title" style="margin-bottom:8px">${esc(d.name)}</div>
          <div class="coass-pf-3pt">
            <div class="coass-study-box is-teal">
              <div class="coass-study-lbl"><span>Cara Oplos &amp; Pemberian</span></div>
              <div>${esc(d.prep)}</div>
            </div>
            <div class="coass-study-grid">
              <div class="coass-study-box is-green">
                <div class="coass-study-lbl"><span>Pelarut Boleh &amp; Stabilitas</span></div>
                <div><b>Boleh:</b> ${esc(d.allow)}<br><small>Stabilitas: ${esc(d.stab)}</small></div>
              </div>
              <div class="coass-study-box is-rose">
                <div class="coass-study-lbl"><span>Dilarang / Peringatan Kritis</span></div>
                <div>${esc(d.forbid)}</div>
              </div>
            </div>
          </div>
        </article>`).join('') || '<div class="coass-empty-box">Tidak ada obat injeksi yang cocok.</div>'}
      </div>
    </div>`;
  }

  /* ── VIEW #4: LOGBOOK KETERAMPILAN KLINIS SKDI 2026 & UKURAN ALAT ─────── */
  function renderSkillsLogView() {
    const store = readSkillsData();
    const items = store.items || {};
    const depts = ['ALL', ...new Set(SKDI_SKILLS.map(s => s.dept))];
    const q = ui.skillsQuery.trim().toLowerCase();
    const list = SKDI_SKILLS.filter(s => {
      if (ui.skillsDept !== 'ALL' && s.dept !== ui.skillsDept) return false;
      if (q && !`${s.name} ${s.dept} ${s.tip} ${s.skdi}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const totalSkills = SKDI_SKILLS.length;
    const mandiriSkills = SKDI_SKILLS.filter(s => (items[s.id]?.mandiri || 0) >= 1).length;
    const targetMetSkills = SKDI_SKILLS.filter(s => (items[s.id]?.mandiri || 0) >= s.target).length;
    const pct = Math.round((mandiriSkills / totalSkills) * 100);

    // Pediatric ETT & Foley quick calc
    const yr = Math.max(0.5, Math.min(16, Number(ui.ettAgeYr) || 5));
    const kg = Math.max(3, Math.min(70, Number(ui.ettKg) || 18));
    const ettUncuffed = +(yr / 4 + 4).toFixed(1);
    const ettCuffed = +(yr / 4 + 3.5).toFixed(1);
    const ettDepth = +(ettCuffed * 3).toFixed(1);
    const foleyPed = Math.max(6, Math.min(14, Math.round(ettCuffed * 2)));
    const lmaPed = kg < 5 ? '#1' : (kg < 10 ? '#1,5' : (kg < 20 ? '#2' : (kg < 30 ? '#2,5' : (kg < 50 ? '#3' : '#4'))));

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-skills-kit', 26, 'coass-ico coass-ico-lg')} Keterampilan Klinis SKDI 2026 &amp; Ukuran Alat</h3>
          <small>Lacak target prosedur klinis (Observasi · Asistensi · Mandiri) + tabel cepat ukuran benang, Abocath, Foley, NGT, &amp; ETT.</small>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.skillsTab === 'log' ? 'active' : ''}" data-coass-act="skills-tab" data-tab="log">Logbook Prosedur (${mandiriSkills}/${totalSkills})</button>
        <button type="button" class="coass-seg-btn ${ui.skillsTab === 'sizes' ? 'active' : ''}" data-coass-act="skills-tab" data-tab="sizes">Cheat Sheet Ukuran Alat &amp; Benang</button>
      </div>

      ${ui.skillsTab === 'log' ? `
        <div class="coass-list-item" style="margin-bottom:10px">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title">Capaian Prosedur Mandiri SKDI 2026</div>
            <div class="coass-check-panel-badges">
              <span class="coass-check-count">${mandiriSkills}/${totalSkills} Pernah Mandiri</span>
              <span class="coass-check-pct ${pct >= 75 ? 'is-pass' : (pct > 0 ? 'is-mid' : '')}">${pct}%</span>
            </div>
          </div>
          <div class="coass-prog-track coass-check-prog"><div class="coass-prog-fill" style="width:${pct}%"></div></div>
          <small style="color:var(--muted)">Target penuh tercapai: <b>${targetMetSkills}/${totalSkills}</b> prosedur · Tersinkron otomatis lintas perangkat.</small>
        </div>

        <div class="coass-field" style="margin-bottom:8px">
          <input type="search" class="coass-input" data-coass-ward-inp="skillsQuery" value="${esc(ui.skillsQuery)}" placeholder="Cari prosedur (mis. Hecting, Kateter, NGT, AGD, APN, NRP, Tampon, KOH)...">
        </div>
        <div class="coass-subnav" style="margin-bottom:10px">
          ${depts.map(d => `<button type="button" class="coass-pill-btn ${ui.skillsDept === d ? 'active' : ''}" data-coass-act="skills-dept" data-dept="${esc(d)}">${d === 'ALL' ? 'Semua Stase' : esc(d)}</button>`).join('')}
        </div>

        <div class="coass-skill-list">
          ${list.map(s => {
            const st = items[s.id] || { obs: 0, asst: 0, mandiri: 0 };
            const met = st.mandiri >= s.target;
            return `<div class="coass-skill-row ${met ? 'is-met' : ''}">
              <div class="coass-skill-main">
                <div class="coass-study-badges">
                  <span class="coass-badge coass-badge-blue">${esc(s.dept)}</span>
                  <span class="coass-badge ${s.skdi === '4A' ? 'coass-badge-green' : 'coass-badge-amber'}">SKDI ${esc(s.skdi)}</span>
                  <span class="coass-badge">Target Mandiri: ${st.mandiri}/${s.target}</span>
                </div>
                <div class="coass-skill-name">${esc(s.name)}</div>
                <div class="coass-check-hint">${esc(s.tip)}</div>
              </div>
              <div class="coass-skill-counters">
                <div class="coass-skill-ctr">
                  <small>Observasi</small>
                  <div>
                    <button type="button" class="coass-ctr-btn" data-coass-act="skill-step" data-id="${esc(s.id)}" data-field="obs" data-delta="-1">−</button>
                    <b>${st.obs}</b>
                    <button type="button" class="coass-ctr-btn" data-coass-act="skill-step" data-id="${esc(s.id)}" data-field="obs" data-delta="1">+</button>
                  </div>
                </div>
                <div class="coass-skill-ctr">
                  <small>Asistensi</small>
                  <div>
                    <button type="button" class="coass-ctr-btn" data-coass-act="skill-step" data-id="${esc(s.id)}" data-field="asst" data-delta="-1">−</button>
                    <b>${st.asst}</b>
                    <button type="button" class="coass-ctr-btn" data-coass-act="skill-step" data-id="${esc(s.id)}" data-field="asst" data-delta="1">+</button>
                  </div>
                </div>
                <div class="coass-skill-ctr is-primary">
                  <small>Mandiri</small>
                  <div>
                    <button type="button" class="coass-ctr-btn" data-coass-act="skill-step" data-id="${esc(s.id)}" data-field="mandiri" data-delta="-1">−</button>
                    <b>${st.mandiri}</b>
                    <button type="button" class="coass-ctr-btn" data-coass-act="skill-step" data-id="${esc(s.id)}" data-field="mandiri" data-delta="1">+</button>
                  </div>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
      ` : `
        <div class="coass-list-item" style="margin-bottom:12px">
          <b style="display:block;margin-bottom:8px">Kalkulator Cepat Ukuran ETT, LMA &amp; Foley Anak</b>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Usia Anak (Tahun)</label><input type="number" step="0.5" min="0.5" max="16" class="coass-input" data-coass-ward-inp="ettAgeYr" value="${esc(ui.ettAgeYr)}"></div>
            <div class="coass-field"><label>Berat Badan Anak (kg)</label><input type="number" step="0.5" min="3" max="70" class="coass-input" data-coass-ward-inp="ettKg" value="${esc(ui.ettKg)}"></div>
          </div>
          <div class="coass-calc-metrics" style="margin-top:8px">
            <div class="coass-calc-metric"><small>ETT Cuffed / Uncuffed</small><b>${ettCuffed} / ${ettUncuffed} mm</b><span>Kedalaman bibir: ~${ettDepth} cm (3 × ID)</span></div>
            <div class="coass-calc-metric"><small>LMA · Kateter Foley / NGT</small><b>LMA ${lmaPed} · ${foleyPed} Fr</b><span>Foley/NGT anak ≈ 2 × ID ETT</span></div>
          </div>
        </div>

        <div class="coass-list-item" style="margin-bottom:12px">
          <b style="display:block;margin-bottom:8px">1. Ukuran Benang Jahit &amp; Jadwal Angkat Jahitan (Aff Hecting)</b>
          <div class="coass-table-wrap"><table class="coass-table">
            <thead><tr><th>Lokasi Luka</th><th>Ukuran &amp; Jenis Benang</th><th>Angkat Jahitan</th><th>Catatan Klinis</th></tr></thead>
            <tbody>${TOOL_SIZES.suture.map(r => `<tr><td><b>${esc(r.area)}</b></td><td>${esc(r.size)}</td><td><span class="coass-badge coass-badge-green">${esc(r.remove)}</span></td><td>${esc(r.note)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>

        <div class="coass-list-item" style="margin-bottom:12px">
          <b style="display:block;margin-bottom:8px">2. Kode Warna IV Catheter (Abocath) &amp; Laju Aliran</b>
          <div class="coass-table-wrap"><table class="coass-table">
            <thead><tr><th>Ukuran</th><th>Warna</th><th>Laju Aliran Maks</th><th>Indikasi Utama</th></tr></thead>
            <tbody>${TOOL_SIZES.abocath.map(r => `<tr><td><b>${esc(r.g)}</b></td><td>${esc(r.col)}</td><td><b>${esc(r.flow)}</b></td><td>${esc(r.use)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>

        <div class="coass-list-item">
          <b style="display:block;margin-bottom:8px">3. Ukuran Kateter Foley, NGT, &amp; ETT / LMA</b>
          <div class="coass-table-wrap"><table class="coass-table">
            <thead><tr><th>Kelompok Pasien</th><th>Foley Catheter</th><th>NGT</th><th>ETT / LMA</th></tr></thead>
            <tbody>${TOOL_SIZES.catheter.map(r => `<tr><td><b>${esc(r.group)}</b></td><td>${esc(r.foley)}</td><td>${esc(r.ngt)}</td><td>${esc(r.ett)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>
      `}
    </div>`;
  }

  /* ── ACTION / INPUT / SUBMIT HANDLERS ───────────────────────────────── */
  function handleAction(act, btn, rerender) {
    if (act === 'ward-toggle-add') { ui.showAddPatient = !ui.showAddPatient; rerender(); return true; }
    if (act === 'ward-toggle-log') { ui.showAddLog = !ui.showAddLog; rerender(); return true; }
    if (act === 'ward-pick') { ui.selectedPatientId = btn.dataset.id || ''; ui.showAddLog = false; rerender(); return true; }
    if (act === 'ward-del-patient') {
      const id = btn.dataset.id;
      const d = readWardData();
      d.patients = (d.patients || []).filter(p => p.id !== id);
      saveWardData(d);
      if (ui.selectedPatientId === id) ui.selectedPatientId = d.patients[0]?.id || '';
      rerender();
      return true;
    }
    if (act === 'ward-copy-script') {
      const d = readWardData();
      const pat = (d.patients || []).find(p => p.id === ui.selectedPatientId) || d.patients[0];
      const txt = buildVisiteScript(pat);
      navigator.clipboard?.writeText(txt).catch(() => {});
      window.showToast?.('Skrip visite 60–90 detik disalin ke clipboard!');
      return true;
    }
    if (act === 'iv-cat') { ui.ivCat = btn.dataset.cat || 'ALL'; rerender(); return true; }
    if (act === 'skills-tab') { ui.skillsTab = btn.dataset.tab === 'sizes' ? 'sizes' : 'log'; rerender(); return true; }
    if (act === 'skills-dept') { ui.skillsDept = btn.dataset.dept || 'ALL'; rerender(); return true; }
    if (act === 'skill-step') {
      const id = btn.dataset.id, field = btn.dataset.field, delta = Number(btn.dataset.delta) || 0;
      if (id && ['obs', 'asst', 'mandiri'].includes(field)) {
        const d = readSkillsData();
        const cur = d.items[id] || { obs: 0, asst: 0, mandiri: 0 };
        cur[field] = Math.max(0, Math.min(99, (Number(cur[field]) || 0) + delta));
        d.items[id] = cur;
        saveSkillsData(d);
        rerender();
      }
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    const key = el?.dataset?.coassWardInp;
    if (!key) return false;
    ui[key] = el.value;
    const isText = el.type === 'search' || el.type === 'number';
    const pos = typeof el.selectionStart === 'number' ? el.selectionStart : null;
    rerender();
    if (isText) {
      const next = document.querySelector(`[data-coass-ward-inp="${key}"]`);
      if (next) {
        next.focus();
        try { if (pos !== null && next.type !== 'number') next.setSelectionRange(pos, pos); } catch {}
      }
    }
    return true;
  }

  function handleSubmit(kind, fd, rerender) {
    if (kind === 'ward-add-patient') {
      const bed = String(fd.get('bed') || '').trim();
      const dx = String(fd.get('dx') || '').trim();
      const bad = window.CLINED_COASS_STORE?.detectPatientIdentifier?.(`${bed} ${dx}`);
      if (bad) { window.showToast?.(bad); return true; }
      const d = readWardData();
      const id = 'wp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      d.patients.unshift({
        id,
        bed,
        dept: String(fd.get('dept') || 'IPD'),
        ageSex: String(fd.get('ageSex') || '-').trim(),
        weightKg: Math.max(1, Number(fd.get('weightKg')) || 60),
        dx,
        logs: []
      });
      saveWardData(d);
      ui.selectedPatientId = id;
      ui.showAddPatient = false;
      ui.showAddLog = true;
      window.showToast?.('Pasien bangsal ditambahkan! Silakan catat follow-up Hari ke-1.');
      rerender();
      return true;
    }
    if (kind === 'ward-add-log') {
      const pid = String(fd.get('patientId') || '');
      const s = String(fd.get('s') || '').trim();
      const o = String(fd.get('o') || '').trim();
      const a = String(fd.get('a') || '').trim();
      const p = String(fd.get('p') || '').trim();
      const lab = String(fd.get('lab') || '').trim();
      const bad = window.CLINED_COASS_STORE?.detectPatientIdentifier?.(`${s} ${o} ${a} ${p} ${lab}`);
      if (bad) { window.showToast?.(bad); return true; }
      const d = readWardData();
      const pat = (d.patients || []).find(x => x.id === pid);
      if (pat) {
        pat.logs = pat.logs || [];
        pat.logs.push({
          id: 'lg_' + Date.now().toString(36),
          day: pat.logs.length + 1,
          date: new Date().toISOString().slice(0, 10),
          td: String(fd.get('td') || '120/80').trim(),
          hr: Number(fd.get('hr')) || 80,
          rr: Number(fd.get('rr')) || 20,
          temp: Number(fd.get('temp')) || 36.8,
          spo2: Number(fd.get('spo2')) || 98,
          inIv: Number(fd.get('inIv')) || 0,
          inOral: Number(fd.get('inOral')) || 0,
          inOther: Number(fd.get('inOther')) || 0,
          outUrine: Number(fd.get('outUrine')) || 0,
          outDrain: Number(fd.get('outDrain')) || 0,
          s, o, a, p, lab
        });
        saveWardData(d);
        ui.showAddLog = false;
        window.showToast?.(`Follow-up Hari ke-${pat.logs.length} tersimpan & disinkronkan!`);
      }
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_WARD = {
    IV_DRUGS,
    YSITE_RULES,
    SKDI_SKILLS,
    TOOL_SIZES,
    calcFluidBalance,
    checkYSite,
    buildVisiteScript,
    renderWardVisiteView,
    renderIvGuideView,
    renderSkillsLogView,
    handleAction,
    handleInput,
    handleSubmit
  };
})();
