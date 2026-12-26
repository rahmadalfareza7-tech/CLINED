// Pure domain logic for CLINED goes to CoAss (v12 FINAL) — zero I/O, 100% unit-testable.

export const COASS_DEPARTMENTS = Object.freeze([
  'IPD', 'Bedah', 'Anak', 'Obgyn', 'Neurologi', 'Psikiatri',
  'Mata', 'THT-KL', 'Kulit & Kelamin', 'IGD & Anestesi',
  'Forensik', 'IKM', 'Radiologi'
]);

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
