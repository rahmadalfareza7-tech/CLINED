// Pure domain logic for CLINED goes to CoAss (v12 FINAL) — zero I/O, 100% unit-testable.

export const COASS_STASE_META = Object.freeze([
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
  { no: 19, dept: 'Kepaniteraan Umum Komprehensif', sks: 3, type: 'Kepaniteraan Umum' },
]);

export const COASS_DEPARTMENTS = Object.freeze(COASS_STASE_META.map(s => s.dept));

const COASS_DEPT_ALIAS = Object.freeze({
  'kepaniteraan umum dasar': 'Kepaniteraan Umum Dasar',
  'panum dasar': 'Kepaniteraan Umum Dasar',
  'kud': 'Kepaniteraan Umum Dasar',
  'ipd': 'Ilmu Penyakit Dalam',
  'penyakit dalam': 'Ilmu Penyakit Dalam',
  'ilmu penyakit dalam': 'Ilmu Penyakit Dalam',
  'neurologi': 'Ilmu Penyakit Saraf',
  'saraf': 'Ilmu Penyakit Saraf',
  'ilmu penyakit saraf': 'Ilmu Penyakit Saraf',
  'psikiatri': 'Ilmu Kedokteran Jiwa',
  'jiwa': 'Ilmu Kedokteran Jiwa',
  'ilmu kedokteran jiwa': 'Ilmu Kedokteran Jiwa',
  'anak': 'Ilmu Kesehatan Anak',
  'ika': 'Ilmu Kesehatan Anak',
  'ilmu kesehatan anak': 'Ilmu Kesehatan Anak',
  'kulit & kelamin': 'Ilmu Kesehatan Kulit dan Kelamin',
  'kulit dan kelamin': 'Ilmu Kesehatan Kulit dan Kelamin',
  'ikkk': 'Ilmu Kesehatan Kulit dan Kelamin',
  'ilmu kesehatan kulit dan kelamin': 'Ilmu Kesehatan Kulit dan Kelamin',
  'radiologi': 'Ilmu Radiologi',
  'ilmu radiologi': 'Ilmu Radiologi',
  'bedah': 'Ilmu Penyakit Bedah',
  'ilmu penyakit bedah': 'Ilmu Penyakit Bedah',
  'mata': 'Ilmu Kesehatan Mata',
  'ilmu kesehatan mata': 'Ilmu Kesehatan Mata',
  'tht-kl': 'Ilmu Kes Telinga Hidung & Tenggorokan',
  'tht': 'Ilmu Kes Telinga Hidung & Tenggorokan',
  'ilmu kesehatan tht-kl': 'Ilmu Kes Telinga Hidung & Tenggorokan',
  'ilmu kes telinga hidung & tenggorokan': 'Ilmu Kes Telinga Hidung & Tenggorokan',
  'obgyn': 'Ilmu Obstetri dan Ginekologi',
  'obsgin': 'Ilmu Obstetri dan Ginekologi',
  'ilmu obstetri dan ginekologi': 'Ilmu Obstetri dan Ginekologi',
  'igd': 'Ilmu Anestesi',
  'anestesi': 'Ilmu Anestesi',
  'igd & anestesi': 'Ilmu Anestesi',
  'anestesi & igd': 'Ilmu Anestesi',
  'ilmu anestesi': 'Ilmu Anestesi',
  'forensik': 'Ilmu Kedokteran Forensik',
  'ilmu kedokteran forensik': 'Ilmu Kedokteran Forensik',
  'ikm': 'Ilmu Kesehatan Masyarakat',
  'ikm & kedkel': 'Ilmu Kesehatan Masyarakat',
  'ilmu kesehatan masyarakat': 'Ilmu Kesehatan Masyarakat',
  'kedkel': 'Ilmu Kedokteran Keluarga',
  'kedokteran keluarga': 'Ilmu Kedokteran Keluarga',
  'ilmu kedokteran keluarga': 'Ilmu Kedokteran Keluarga',
  'elektif': 'Elektif',
  'tugas akhir': 'Tugas Akhir',
  'ta': 'Tugas Akhir',
  'ruhul islam': 'Ruhul Islam',
  'kepaniteraan umum komprehensif': 'Kepaniteraan Umum Komprehensif',
  'panum komprehensif': 'Kepaniteraan Umum Komprehensif',
  'kuk': 'Kepaniteraan Umum Komprehensif',
});

export function normalizeCoassDepartment(dept) {
  const raw = String(dept || '').trim();
  if (!raw) return 'Ilmu Penyakit Dalam';
  return COASS_DEPT_ALIAS[raw.toLowerCase()] || raw;
}

export const COASS_UNITS = Object.freeze([
  'IGD', 'Bangsal', 'VK', 'OK', 'Poliklinik', 'ICU', 'NICU/PICU'
]);

export const PARTICIPATION_LEVELS = Object.freeze(['observe', 'assist', 'hands_on']);
export const HANDOVER_STATUSES = Object.freeze(['active', 'resolved', 'archived']);
export const PROTAP_STATUSES = Object.freeze(['active', 'pinned', 'archived']);
export const ROOM_ROLES = Object.freeze(['chief', 'co_chief', 'member']);
export const MAX_REFERAT_BYTES = 15 * 1024 * 1024; // 15 MB

export const REFERAT_CATEGORIES = Object.freeze([
  'referat', 'lapkas', 'jurding', 'refreshing', 'dt',
  'minicase', 'lapjag', 'penyuluhan', 'ujian_pjj'
]);

export const REFERAT_WARNING_TAGS = Object.freeze([
  '', 'verified_acc', 'needs_revision', 'exam_used', 'caution_wd'
]);

export const TASK_STATUS_PIPELINE = Object.freeze([
  'belum', 'ajukan_judul', 'acc', 'presentasi', 'revisi', 'selesai'
]);

export const LAPJAG_TEMPLATES = Object.freeze([
  'umum', 'psikiatri', 'bedah', 'obgyn', 'anak'
]);

export const POLI_ASSIGNMENTS = Object.freeze(['P', 'B', 'IGD', 'PJJ', 'OFF']);

/**
 * Automatically anonymize patient identifiers before storing LAPJAG / Quick-Log entries:
 * - "Tn. Budi Santoso" -> "Tn. B.S."
 * - 13-16 digit NIK/BPJS -> "[NIK-DISENSOR]"
 * - RM/MRN patterns -> "[RM-DISENSOR]"
 */
export function autoAnonymizePatientText(text) {
  let s = String(text || '');
  s = s.replace(/\b((?:[Tt]n|[Nn]y|[Nn]n|[Aa]n|[Bb]y|[Bb]pk|[Ii]bu)\.?)\s+([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})+)\b/g, (_, prefix, fullName) => {
    const initials = fullName.split(/\s+/).map(w => `${w[0].toUpperCase()}.`).join('');
    return `${prefix} ${initials}`;
  });
  s = s.replace(/\b(?:no\.?\s*)?(?:rm|rekam\s*medis|mrn|cm)\s*[:#.-]?\s*[0-9][0-9.\-\s]{4,}/gi, '[RM-DISENSOR]');
  s = s.replace(/\b\d{2}-\d{2}-\d{2}(?:-\d{2})?\b/g, '[RM-DISENSOR]');
  s = s.replace(/\b\d{13,16}\b/g, '[NIK-DISENSOR]');
  return s.trim();
}

/**
 * Ethical & privacy guardrail for Buku Aplusan / DPJP notes:
 * Blocks private phone numbers and vehicle license plates so notes remain strictly academic & professional.
 */
export function checkAplusanEthics(text) {
  const s = String(text || '');
  const warnings = [];
  if (/(?:\+62|62|0)8[1-9][0-9\-\s]{7,13}/.test(s)) {
    warnings.push('Jangan mencantumkan nomor HP/WhatsApp pribadi di Buku Aplusan. Simpan kontak di grup koordinasi internal saja.');
  }
  if (/\b[A-Z]{1,2}\s?\d{3,4}\s?[A-Z]{1,3}\b/.test(s) && /\b(?:plat|mobil|motor|parkir|sienta|byd|avanza|innova|brio)\b/i.test(s)) {
    warnings.push('Hindari mencantumkan nomor pelat kendaraan pribadi di Buku Aplusan. Fokus pada jadwal & ekspektasi akademik.');
  }
  return { safe: warnings.length === 0, warnings };
}

/**
 * Check daily Poli DPJP quota conflicts across room & cross-campus assignments.
 */
export function checkPoliQuotaConflicts(entries = [], quotaByDoctor = {}, defaultQuota = 2) {
  const buckets = new Map();
  for (const e of entries || []) {
    if (String(e.assignment || '').toUpperCase() !== 'P') continue;
    const dpjp = cleanText(e.poli_dpjp || e.poliDpjp || '', 120);
    if (!dpjp) continue;
    const wk = Number(e.week_number ?? e.weekNumber ?? 0);
    const dow = Number(e.day_of_week ?? e.dayOfWeek ?? 1);
    const key = `${wk}|${dow}|${dpjp.toLowerCase()}`;
    if (!buckets.has(key)) {
      buckets.set(key, { weekNumber: wk, dayOfWeek: dow, dpjp, count: 0, members: [] });
    }
    const b = buckets.get(key);
    b.count += 1;
    b.members.push(e.member_name || e.memberName || 'Co-Ass');
  }
  const conflicts = [];
  for (const b of buckets.values()) {
    const limit = Number(quotaByDoctor[b.dpjp] ?? quotaByDoctor[b.dpjp.toLowerCase()] ?? defaultQuota);
    if (limit > 0 && b.count > limit) {
      conflicts.push({ ...b, limit });
    }
  }
  return conflicts;
}

/**
 * Syringe Pump Rate Calculator (mL/hour):
 * Supports mcg/kg/min (NE, Dopamine, Dobutamine), mcg/min (NTG), mg/hr (Nicardipine), U/hr (Insulin), g/hr (MgSO4).
 */
export function calcSyringePump({ weightKg = 60, doseVal = 0.1, doseUnit = 'mcg_kg_min', amountInSyringe = 4, amountUnit = 'mg', totalMl = 50 }) {
  const w = Math.max(1, Number(weightKg) || 60);
  const d = Math.max(0, Number(doseVal) || 0);
  const amt = Math.max(0.001, Number(amountInSyringe) || 1);
  const vol = Math.max(1, Number(totalMl) || 50);

  let concPerMl = amt / vol; // in amountUnit per mL
  let mlPerHour = 0;

  if (doseUnit === 'mcg_kg_min') {
    const concMcgPerMl = amountUnit === 'mg' ? (amt * 1000) / vol : amt / vol;
    mlPerHour = (d * w * 60) / concMcgPerMl;
    concPerMl = concMcgPerMl;
  } else if (doseUnit === 'mcg_min') {
    const concMcgPerMl = amountUnit === 'mg' ? (amt * 1000) / vol : amt / vol;
    mlPerHour = (d * 60) / concMcgPerMl;
    concPerMl = concMcgPerMl;
  } else if (doseUnit === 'mg_hr') {
    const concMgPerMl = amountUnit === 'g' ? (amt * 1000) / vol : amt / vol;
    mlPerHour = d / concMgPerMl;
    concPerMl = concMgPerMl;
  } else if (doseUnit === 'u_hr' || doseUnit === 'g_hr') {
    mlPerHour = d / concPerMl;
  }

  return {
    mlPerHour: Number(mlPerHour.toFixed(2)),
    concPerMl: Number(concPerMl.toFixed(2))
  };
}

/**
 * Race-free CKD-EPI 2021 eGFR Calculator + KDIGO 2024 Staging (G1-G5)
 */
export function calcEgfrCkdEpi2021({ scr, age, sex = 'M' }) {
  const cr = Math.max(0.1, Number(scr) || 1.0);
  const a = Math.max(18, Math.min(110, Number(age) || 40));
  const isF = String(sex).toUpperCase() === 'F' || String(sex).toLowerCase() === 'p';
  const k = isF ? 0.7 : 0.9;
  const alpha = isF ? -0.241 : -0.302;
  const ratio = cr / k;
  const egfr = 142 * Math.pow(Math.min(ratio, 1), alpha) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, a) * (isF ? 1.012 : 1);
  const rounded = Math.round(egfr);
  const stage = rounded >= 90 ? 'G1 (Normal / Tinggi)' : (rounded >= 60 ? 'G2 (Penurunan Ringan)' : (rounded >= 45 ? 'G3a (Ringan–Sedang)' : (rounded >= 30 ? 'G3b (Sedang–Berat)' : (rounded >= 15 ? 'G4 (Penurunan Berat)' : 'G5 (Gagal Ginjal / Pertimbangkan RRT)'))));
  return { egfr: rounded, stage };
}

/**
 * Clinical ABG / AGD Interpreter:
 * Computes primary disorder, Winter's compensation, albumin-corrected Anion Gap, and Delta-Delta ratio.
 */
export function interpretAbg({ ph, paco2, hco3, na = 140, cl = 104, albumin = 4.0 }) {
  const pH = Number(ph);
  const co2 = Number(paco2);
  const bicarb = Number(hco3);
  const notes = [];
  let primary = 'Normal';

  if (pH < 7.35) {
    if (bicarb < 22 && co2 > 45) primary = 'Asidosis Campuran (Metabolik + Respiratorik)';
    else if (bicarb < 22) primary = 'Asidosis Metabolik';
    else if (co2 > 45) primary = 'Asidosis Respiratorik';
    else primary = 'Asidemia Ringan / Evaluasi Ulang';
  } else if (pH > 7.45) {
    if (bicarb > 26 && co2 < 35) primary = 'Alkalosis Campuran (Metabolik + Respiratorik)';
    else if (bicarb > 26) primary = 'Alkalosis Metabolik';
    else if (co2 < 35) primary = 'Alkalosis Respiratorik';
    else primary = 'Alkalemia Ringan / Evaluasi Ulang';
  } else {
    if (bicarb < 22 && co2 < 35) primary = 'Asidosis Metabolik Terkompensasi Penuh (atau Alkalosis Respiratorik Terkompensasi)';
    else if (bicarb > 26 && co2 > 45) primary = 'Alkalosis Metabolik Terkompensasi / Asidosis Respiratorik Kronis Terkompensasi';
  }

  let winter = null;
  if (bicarb < 22) {
    const exp = 1.5 * bicarb + 8;
    const lo = Number((exp - 2).toFixed(1));
    const hi = Number((exp + 2).toFixed(1));
    const compStatus = co2 < lo
      ? 'Kompensasi berlebih → curiga Alkalosis Respiratorik penyerta'
      : (co2 > hi ? 'Kompensasi tidak adekuat → curiga Asidosis Respiratorik penyerta' : 'Kompensasi respiratorik adekuat (sesuai Rumus Winter)');
    winter = { expected: Number(exp.toFixed(1)), low: lo, high: hi, status: compStatus };
    notes.push(`Rumus Winter: PaCO2 diharapkan ${lo}–${hi} mmHg (aktual ${co2}) → ${compStatus}.`);
  }

  const agRaw = Number((Number(na) - (Number(cl) + bicarb)).toFixed(1));
  const alb = Math.max(0.5, Number(albumin) || 4.0);
  const agCorr = Number((agRaw + 2.5 * (4 - alb)).toFixed(1));
  const isHagma = agCorr > 12;
  notes.push(`Anion Gap: ${agRaw} mEq/L · Terkoreksi Albumin (${alb} g/dL): ${agCorr} mEq/L (${isHagma ? 'HAGMA >12: GOLDMARK / KAD / Laktat / Uremia / Toksin' : 'Normal / NAGMA ≤12: Diare / RTA / NaCl masif'}).`);

  let deltaRatio = null;
  if (isHagma && bicarb < 24) {
    const denom = Math.max(0.5, 24 - bicarb);
    const dr = Number(((agCorr - 12) / denom).toFixed(2));
    const drInterp = dr < 1 ? 'HAGMA + NAGMA penyerta' : (dr > 2 ? 'HAGMA + Alkalosis Metabolik (atau retensi HCO3 kronis) penyerta' : 'HAGMA murni (1–2)');
    deltaRatio = { ratio: dr, interpretation: drInterp };
    notes.push(`Delta-Delta Ratio: ${dr} → ${drInterp}.`);
  }

  return { primary, winter, agRaw, agCorr, isHagma, deltaRatio, notes };
}

/**
 * Major Drug-Drug Interaction Checker for Co-Ass Bedside Prescribing
 */
export const MAJOR_DRUG_INTERACTIONS = Object.freeze([
  { pair: ['warfarin', 'nsaid'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Risiko perdarahan GI & intrakranial meningkat tajam + INR melonjak. Ganti analgesik ke Parasetamol.' },
  { pair: ['warfarin', 'aspirin'], sev: 'MAYOR', detail: 'Risiko perdarahan serius meningkat; hanya kombinasi bila ada indikasi kardiologi ketat + PPI.' },
  { pair: ['acei', 'spironolakton'], sev: 'MAYOR', detail: 'Risiko hiperkalemia berat & perburukan fungsi ginjal. Monitor K+ & kreatinin ketat.' },
  { pair: ['acei', 'nsaid'], sev: 'MAYOR', detail: 'Efek "Triple Whammy" (terutama + diuretik): menurunkan LFG & memicu AKI prerenal.' },
  { pair: ['haloperidol', 'ondansetron'], sev: 'MAYOR', detail: 'Risiko pemanjangan interval QTc → Torsades de Pointes! Pantau EKG / pilih antiemetik alternatif.' },
  { pair: ['haloperidol', 'amiodaron'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Risiko aritmia ventrikel / pemanjangan QTc sangat tinggi.' },
  { pair: ['ssri', 'tramadol'], sev: 'MAYOR', detail: 'Risiko Sindrom Serotonin (demam, klonus, agitasi, hiperrefleksia) & penurunan ambang kejang.' },
  { pair: ['ssri', 'nsaid'], sev: 'SEDANG–MAYOR', detail: 'SSRI menghambat agregasi trombosit → risiko perdarahan saluran cerna meningkat; pertimbangkan PPI.' },
  { pair: ['lithium', 'nsaid'], sev: 'MAYOR', detail: 'NSAID menurunkan klirens ginjal Lithium → toksisitas Lithium (tremor kasar, ataksia, kejang, aritmia)!' },
  { pair: ['lithium', 'acei'], sev: 'MAYOR', detail: 'ACEi/ARB menaikkan kadar serum Lithium secara signifikan; monitor ketat kadar Lithium.' },
  { pair: ['benzodiazepin', 'opioid'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Depresi SSP & depresi napas fatal! Hindari ko-preskripsi kecuali pemantauan ketat IGD/ICU.' },
  { pair: ['simvastatin', 'amlodipin'], sev: 'SEDANG–MAYOR', detail: 'Amlodipin meningkatkan paparan Simvastatin (risiko miopati/rabdomiolisis) → batas maks Simvastatin 20 mg/hr.' },
  { pair: ['simvastatin', 'klaritromisin'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Inhibisi kuat CYP3A4 → risiko rabdomiolisis akut! Tunda statin atau ganti Azitromisin.' },
  { pair: ['metformin', 'kontras_iv'], sev: 'MAYOR', detail: 'Risiko asidosis laktat bila terjadi AKI pasca-kontras; tunda Metformin 48 jam bila eGFR <30–45.' },
  { pair: ['clopidogrel', 'omeprazol'], sev: 'SEDANG–MAYOR', detail: 'Omeprazol menghambat CYP2C19 yang mengaktivasi Clopidogrel → ganti ke Pantoprazol.' },
  { pair: ['sildenafil', 'nitrat'], sev: 'KONTRAINDIKASI ABSOLUT', detail: 'Hipotensi refrakter fatal! Jeda minimal 24–48 jam sebelum pemberian nitrat (ISDN/NTG).' },
  { pair: ['valproat', 'meropenem'], sev: 'KONTRAINDIKASI / MAYOR', detail: 'Karbapenem menurunkan kadar Asam Valproat hingga 60–90% dalam 24 jam → risiko status epileptikus!' },
  { pair: ['ciprofloxacin', 'antasida'], sev: 'SEDANG', detail: 'Kation Al/Mg/Ca membentuk kelat yang menghambat absorpsi kuinolon → beri jarak minimal 2–4 jam.' }
]);

export function checkDrugInteractions(selectedIds = []) {
  const set = new Set((selectedIds || []).map(x => String(x || '').toLowerCase().trim()).filter(Boolean));
  const hits = [];
  for (const rule of MAJOR_DRUG_INTERACTIONS) {
    if (set.has(rule.pair[0]) && set.has(rule.pair[1])) {
      hits.push(rule);
    }
  }
  return hits;
}

/**
 * Spaced Recall Scheduler for Clinical Pearls ("1 Kasus 1 Hari"):
 * Stage 0 -> H+3, Stage 1 -> H+7, Stage 2 -> H+21, Stage 3+ -> H+45 (Mastered)
 */
export function computeNextPearlReview(stage = 0, fromMs = Date.now()) {
  const daysByStage = [3, 7, 21, 45];
  const s = Math.max(0, Math.min(3, Math.trunc(Number(stage) || 0)));
  const days = daysByStage[s] || 45;
  return {
    nextStage: Math.min(4, s + 1),
    intervalDays: days,
    nextReviewAt: new Date(fromMs + days * 86_400_000).toISOString()
  };
}

export function cleanText(v, maxLen = 500) {
  return String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

export function normalizeCode(v, maxLen = 32) {
  return String(v ?? '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, maxLen);
}

export function isValidUuid(v) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));
}

export function isPdfMagic(buf) {
  if (!buf || buf.length < 5) return false;
  return buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d;
}

/**
 * Zero Patient Identifier Guardrail:
 * Detects RM/MRN numbers, 13-16 digit NIK/BPJS numbers, or full patient names
 * (e.g. "Tn. Budi Santoso", "Ny. Siti Rahmawati") while permitting bed/initials
 * like "Bed 4 / Tn. A" or "IGD-2 / Ny. S.R.".
 */
export function detectPatientIdentifier(text) {
  const s = String(text || '');
  const warnings = [];
  if (/\b(?:no\.?\s*)?(?:rm|rekam\s*medis|mrn|cm)\s*[:#.-]?\s*[0-9][0-9.\-\s]{4,}/i.test(s) || /\b\d{2}-\d{2}-\d{2}(?:-\d{2})?\b/.test(s)) {
    warnings.push('Terdeteksi pola nomor Rekam Medis (RM/MRN). Hapus nomor RM dan gunakan nomor bed/inisial saja.');
  }
  if (/\b\d{13,16}\b/.test(s)) {
    warnings.push('Terdeteksi deretan 13–16 digit (diduga NIK/No. BPJS). Dilarang menyimpan identitas pasien.');
  }
  if (/\b(?:[Tt]n|[Nn]y|[Nn]n|[Aa]n|[Bb]y|[Bb]pk|[Ii]bu)\.?\s+[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})+\b/.test(s)) {
    warnings.push('Terdeteksi pola nama lengkap pasien. Ganti dengan inisial saja (mis. "Bed 4 / Tn. A").');
  }
  if (/\b(?:nama\s*pasien|identitas\s*pasien)\s*[:=]\s*[A-Za-z]{3,}/i.test(s)) {
    warnings.push('Hindari menulis label "Nama Pasien". Gunakan nomor bed atau inisial 1–2 huruf.');
  }
  return { safe: warnings.length === 0, warnings };
}

/**
 * JagaSync Auto-Scheduler:
 * - Balances total weighted shift load (Holiday = 2.0, Weekend = 1.5, Weekday = 1.0)
 * - Enforces no 2-consecutive-nights cooldown whenever >= 2 members exist
 * - Supports partial re-scheduling by preserving `lockedSchedules` (`is_locked = true`)
 */
export function generateJagaSchedule({
  startDate,
  endDate,
  members = [],
  posts = ['Jaga Malam'],
  holidays = [],
  lockedSchedules = []
}) {
  const memberIds = [...new Set(members.map(m => String(m || '')).filter(Boolean))];
  if (!memberIds.length) return { error: 'Minimal 1 anggota room diperlukan untuk membuat jadwal jaga.' };

  const cleanPosts = [...new Set((posts || []).map(p => cleanText(p, 50)).filter(Boolean))];
  const postList = cleanPosts.length ? cleanPosts : ['Jaga Malam'];

  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return { error: 'Rentang tanggal jadwal jaga tidak valid.' };
  }
  const totalDays = Math.floor((endMs - startMs) / 86_400_000) + 1;
  if (totalDays > 120) return { error: 'Maksimal rentang generate jadwal jaga adalah 120 hari.' };

  const holidaySet = new Set((holidays || []).map(d => String(d).slice(0, 10)));
  const lockedBySlot = new Map();
  const lockedByDate = new Map();

  for (const row of lockedSchedules || []) {
    const dt = String(row.shift_date || row.shiftDate || '').slice(0, 10);
    const post = cleanText(row.post_name || row.postName || postList[0], 50);
    const uid = String(row.assigned_user_id || row.assignedUserId || '');
    if (!dt || !uid) continue;
    lockedBySlot.set(`${dt}|${post}`, uid);
    if (!lockedByDate.has(dt)) lockedByDate.set(dt, new Set());
    lockedByDate.get(dt).add(uid);
  }

  const weightOfDate = dtStr => {
    if (holidaySet.has(dtStr)) return 2.0;
    const dow = new Date(`${dtStr}T00:00:00Z`).getUTCDay();
    if (dow === 0 || dow === 6) return 1.5;
    return 1.0;
  };

  const stats = new Map(memberIds.map(id => [id, { weight: 0, count: 0, weekendHoliday: 0, lastDayIdx: -99 }]));
  const result = [];
  const dates = [];
  for (let i = 0; i < totalDays; i++) {
    dates.push(new Date(startMs + i * 86_400_000).toISOString().slice(0, 10));
  }

  // Pre-account for locked slots so re-scheduling remains balanced across remaining dates
  for (let dayIdx = 0; dayIdx < dates.length; dayIdx++) {
    const dt = dates[dayIdx];
    const w = weightOfDate(dt);
    for (const post of postList) {
      const uid = lockedBySlot.get(`${dt}|${post}`);
      if (uid && stats.has(uid)) {
        const st = stats.get(uid);
        st.weight += w;
        st.count += 1;
        if (w >= 1.5) st.weekendHoliday += 1;
      }
    }
  }

  // Track daily assignments for cooldown checks
  const assignedByDay = dates.map(dt => new Set(lockedByDate.get(dt) || []));

  for (let dayIdx = 0; dayIdx < dates.length; dayIdx++) {
    const dt = dates[dayIdx];
    const w = weightOfDate(dt);
    const prevDaySet = dayIdx > 0 ? assignedByDay[dayIdx - 1] : new Set();
    const nextDaySet = dayIdx + 1 < dates.length ? assignedByDay[dayIdx + 1] : new Set();

    for (const post of postList) {
      const slotKey = `${dt}|${post}`;
      if (lockedBySlot.has(slotKey)) {
        result.push({
          shiftDate: dt,
          postName: post,
          assignedUserId: lockedBySlot.get(slotKey),
          isLocked: true,
          weight: w
        });
        continue;
      }

      const todaySet = assignedByDay[dayIdx];
      // Prefer candidates not assigned today, not assigned yesterday, and not locked tomorrow
      const ranked = memberIds.slice().sort((a, b) => {
        const sa = stats.get(a);
        const sb = stats.get(b);
        const penA = (todaySet.has(a) ? 1000 : 0) + (prevDaySet.has(a) || nextDaySet.has(a) ? 100 : 0);
        const penB = (todaySet.has(b) ? 1000 : 0) + (prevDaySet.has(b) || nextDaySet.has(b) ? 100 : 0);
        if (penA !== penB) return penA - penB;
        if (Math.abs(sa.weight - sb.weight) > 0.001) return sa.weight - sb.weight;
        if (w >= 1.5 && sa.weekendHoliday !== sb.weekendHoliday) return sa.weekendHoliday - sb.weekendHoliday;
        if (sa.count !== sb.count) return sa.count - sb.count;
        return sa.lastDayIdx - sb.lastDayIdx;
      });

      const chosen = ranked[0];
      const st = stats.get(chosen);
      st.weight += w;
      st.count += 1;
      if (w >= 1.5) st.weekendHoliday += 1;
      st.lastDayIdx = dayIdx;
      todaySet.add(chosen);

      result.push({
        shiftDate: dt,
        postName: post,
        assignedUserId: chosen,
        isLocked: false,
        weight: w
      });
    }
  }

  return { schedules: result, summary: Object.fromEntries(stats) };
}

export function buildJagaIcs(schedules = [], roomTitle = 'Jadwal Jaga CLINED Co-Ass') {
  const escIcs = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CLINED//CoAss JagaSync v12//ID',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escIcs(roomTitle)}`
  ];
  for (const s of schedules) {
    const dt = String(s.shift_date || s.shiftDate || '').slice(0, 10).replace(/-/g, '');
    if (!/^\d{8}$/.test(dt)) continue;
    const nextDate = new Date(Date.parse(`${String(s.shift_date || s.shiftDate).slice(0, 10)}T00:00:00Z`) + 86_400_000)
      .toISOString().slice(0, 10).replace(/-/g, '');
    const who = s.assigned_name || s.assignedName || s.assigned_username || 'Co-Ass';
    const post = s.post_name || s.postName || 'Jaga Malam';
    lines.push(
      'BEGIN:VEVENT',
      `UID:clined-jaga-${s.id || `${dt}-${post.replace(/\W+/g, '')}`}@clined.web.id`,
      `DTSTART;VALUE=DATE:${dt}`,
      `DTEND;VALUE=DATE:${nextDate}`,
      `SUMMARY:${escIcs(`[Jaga] ${post} — ${who}`)}`,
      `DESCRIPTION:${escIcs(`${roomTitle} | Pos: ${post} | Petugas: ${who}`)}`,
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function csvEscape(v) {
  const s = String(v ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildSkdiCsv(logs = []) {
  const header = ['Tanggal', 'Departemen', 'Rumah Sakit', 'Unit', 'Kode SKDI', 'Tipe', 'Level Keterlibatan', 'Supervisor', 'Catatan Teknis', 'Refleksi'];
  const rows = [header.map(csvEscape).join(',')];
  for (const r of logs) {
    rows.push([
      r.logged_at || r.loggedAt || '',
      r.department || '',
      r.hospital_name || r.hospitalName || r.hospital_id || '',
      r.unit_location || r.unitLocation || '',
      r.skdi_code || r.skdiCode || '',
      r.entry_type || r.entryType || '',
      r.participation_level || r.participationLevel || '',
      r.supervisor_initial || r.supervisorInitial || '',
      r.technical_notes || r.technicalNotes || '',
      r.reflection || ''
    ].map(csvEscape).join(','));
  }
  return rows.join('\r\n');
}

export function evaluateSbarBlocks(selectedIds = [], requiredIds = []) {
  const sel = new Set(selectedIds.map(String));
  const req = requiredIds.map(String);
  const hit = req.filter(id => sel.has(id));
  const missed = req.filter(id => !sel.has(id));
  const pct = req.length ? Math.round((hit.length / req.length) * 100) : 100;
  return { hit, missed, pct, passed: missed.length === 0 };
}

export function validateFornasPrescription(input = {}, rule = {}) {
  const errors = [];
  const warnings = [];
  const drug = String(input.drug || '').trim().toLowerCase();
  const signa = String(input.signa || '').trim().toLowerCase();
  const qty = Number(input.qty) || 0;
  const durationDays = Number(input.durationDays) || 0;

  if (!drug) errors.push('Nama sediaan obat wajib diisi.');
  else if (rule.expectedDrug && !drug.includes(rule.expectedDrug.toLowerCase())) {
    errors.push(`Sediaan tidak sesuai pilihan lini pertama Fornas (${rule.expectedDrug}).`);
  }
  if (!/^s\s*\d+\s*dd\s*/i.test(signa) && !/\b\d+\s*x\s*\d+/i.test(signa)) {
    errors.push('Format signa belum standar (contoh: "S 3 dd tab I pc" atau "S 2 dd 1 tab").');
  }
  if (qty <= 0 || qty > 120) errors.push('Jumlah sediaan (No. Romawi) tidak wajar.');
  if (rule.minDays && durationDays < rule.minDays) {
    errors.push(`Durasi terlalu singkat (minimal ${rule.minDays} hari untuk terapi adekuat).`);
  }
  if (rule.maxDays && durationDays > rule.maxDays) {
    warnings.push(`Durasi melebihi standar lazim (${rule.maxDays} hari); evaluasi ulang kebutuhan terapi.`);
  }
  if (rule.contraindication && input.patientFlag && String(input.patientFlag).toLowerCase().includes(rule.contraindication.toLowerCase())) {
    errors.push(`KONTRAINDIKASI MAYOR: hindari obat ini pada kondisi ${rule.contraindication}!`);
  }
  return { valid: errors.length === 0, errors, warnings };
}
