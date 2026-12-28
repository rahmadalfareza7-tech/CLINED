// CLINED goes to CoAss — Backend Router (/api/coass/*) · v12 FINAL
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import {
  COASS_DEPARTMENTS,
  COASS_UNITS,
  HANDOVER_STATUSES,
  LAPJAG_TEMPLATES,
  MAX_REFERAT_BYTES,
  PARTICIPATION_LEVELS,
  POLI_ASSIGNMENTS,
  PROTAP_STATUSES,
  REFERAT_CATEGORIES,
  REFERAT_WARNING_TAGS,
  ROOM_ROLES,
  TASK_STATUS_PIPELINE,
  autoAnonymizePatientText,
  buildJagaIcs,
  buildSkdiCsv,
  checkAplusanEthics,
  checkPoliQuotaConflicts,
  cleanText,
  computeNextPearlReview,
  detectPatientIdentifier,
  generateJagaSchedule,
  isPdfMagic,
  isValidUuid,
  normalizeCode
} from './coass-logic.mjs';

function parseRange(rangeHeader, totalSize) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  const m = rangeHeader.trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!m || (!m[1] && !m[2])) return { invalid: true };
  let start, end;
  if (!m[1]) {
    const suf = Number(m[2]);
    if (!Number.isFinite(suf) || suf <= 0) return { invalid: true };
    start = Math.max(0, totalSize - suf);
    end = totalSize - 1;
  } else {
    start = Number(m[1]);
    end = m[2] ? Math.min(Number(m[2]), totalSize - 1) : totalSize - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || start > end) {
    return { invalid: true };
  }
  return { start, end, invalid: false };
}

export function createCoass({ getPool, json, fail, body, origin, limit, env = process.env }) {
  const referatDir = resolve(env.COASS_REFERAT_DIR || (process.platform === 'linux' ? '/var/clined-storage/referat' : join(process.cwd(), 'storage', 'coass-referat')));
  const ukmppdBankPath = resolve(process.cwd(), 'seed-data', 'coass-ukmppd-bank.json');
  let ukmppdBankCache = null;

  async function loadUkmppdBank() {
    try {
      const st = await stat(ukmppdBankPath);
      if (ukmppdBankCache && ukmppdBankCache.mtimeMs === st.mtimeMs && ukmppdBankCache.size === st.size) {
        return ukmppdBankCache;
      }
      const raw = await readFile(ukmppdBankPath);
      const gz = gzipSync(raw, { level: 6 });
      const etag = `"ukb-${createHash('sha1').update(raw).digest('hex').slice(0, 16)}"`;
      ukmppdBankCache = { mtimeMs: st.mtimeMs, size: st.size, raw, gz, etag };
      return ukmppdBankCache;
    } catch {
      return null;
    }
  }

  async function ensureReferatDir() {
    await mkdir(referatDir, { recursive: true });
  }

  function safeReferatPath(filename) {
    if (!/^[a-zA-Z0-9_-]{8,80}\.pdf$/.test(String(filename || ''))) return null;
    const full = resolve(referatDir, filename);
    if (!full.startsWith(referatDir + sep)) return null;
    return full;
  }

  function isVerified(u) {
    return Boolean(u && (u.is_coass_verified || u.role === 'admin'));
  }

  async function getRoomMembership(db, roomId, userId) {
    if (!isValidUuid(roomId) || !userId) return null;
    const r = await db.query(
      `SELECT rm.room_id, rm.user_id, rm.role, rm.is_vouched, sr.department, sr.hospital_id, sr.period_label, sr.status AS room_status, sr.start_date, sr.end_date, sr.invite_code
         FROM room_members rm
         JOIN stase_rooms sr ON sr.id = rm.room_id
        WHERE rm.room_id = $1 AND rm.user_id = $2`,
      [roomId, userId]
    );
    return r.rows[0] || null;
  }

  const VALID_CARD_FILTERS = new Set(['dmv', 'retro', 'realid', 'clean']);
  const VALID_CARD_GENDERS = new Set(['M', 'F', '']);
  const VALID_ACCESS_MODES = new Set(['admin', 'verified', 'all']);
  let cardPhotoColsReady = false;
  let rotationGradeColsReady = false;
  let accessCache = { mode: null, fetchedAt: 0 };

  async function ensureCardPhotoCols(db) {
    if (cardPhotoColsReady) return;
    await db.query(
      `ALTER TABLE users
         ADD COLUMN IF NOT EXISTS coass_photo_url TEXT,
         ADD COLUMN IF NOT EXISTS coass_photo_filter VARCHAR(20) NOT NULL DEFAULT 'dmv',
         ADD COLUMN IF NOT EXISTS coass_signature VARCHAR(60),
         ADD COLUMN IF NOT EXISTS coass_first_name VARCHAR(60),
         ADD COLUMN IF NOT EXISTS coass_last_name VARCHAR(60),
         ADD COLUMN IF NOT EXISTS coass_gender VARCHAR(10),
         ADD COLUMN IF NOT EXISTS coass_signature_img TEXT`
    ).catch(() => {});
    cardPhotoColsReady = true;
  }

  async function ensureRotationGradeCols(db) {
    if (rotationGradeColsReady) return;
    await db.query(
      `ALTER TABLE coass_rotations
         ADD COLUMN IF NOT EXISTS component_grades JSONB NOT NULL DEFAULT '[]'::jsonb,
         ADD COLUMN IF NOT EXISTS exam_title VARCHAR(100),
         ADD COLUMN IF NOT EXISTS target_grade VARCHAR(4) DEFAULT 'A'`
    ).catch(() => {});
    rotationGradeColsReady = true;
  }

  async function getCoassAccessMode(db, { bypassCache = false } = {}) {
    if (String(env.COASS_ADMIN_ONLY ?? '').toLowerCase() === 'false') return 'all';
    const now = Date.now();
    if (!bypassCache && accessCache.mode && (now - accessCache.fetchedAt) < 15_000) {
      return accessCache.mode;
    }
    try {
      const r = await db.query("SELECT value FROM app_settings WHERE key = 'coass_access_mode' LIMIT 1");
      const raw = String(r?.rows?.[0]?.value || '').trim().toLowerCase();
      const mode = VALID_ACCESS_MODES.has(raw) ? raw : 'admin';
      accessCache = { mode, fetchedAt: now };
      return mode;
    } catch {
      return 'admin';
    }
  }

  async function setCoassAccessMode(db, mode, actorId) {
    const clean = VALID_ACCESS_MODES.has(String(mode || '').trim().toLowerCase())
      ? String(mode).trim().toLowerCase()
      : null;
    if (!clean) return null;
    await db.query(
      `CREATE TABLE IF NOT EXISTS app_settings (
         key TEXT PRIMARY KEY,
         value TEXT NOT NULL,
         updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
         updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`
    ).catch(() => {});
    await db.query(
      `INSERT INTO app_settings (key, value, updated_by, updated_at)
       VALUES ('coass_access_mode', $1, $2, NOW())
       ON CONFLICT (key) DO UPDATE
         SET value = EXCLUDED.value,
             updated_by = EXCLUDED.updated_by,
             updated_at = NOW()`,
      [clean, actorId || null]
    );
    accessCache = { mode: clean, fetchedAt: Date.now() };
    return clean;
  }

  function cleanComponentGrades(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw.slice(0, 12)) {
      if (!item || typeof item !== 'object') continue;
      const id = cleanText(item.id || `comp_${out.length + 1}`, 32).replace(/[^a-zA-Z0-9_-]/g, '') || `comp_${out.length + 1}`;
      const label = cleanText(item.label || '', 60);
      if (!label) continue;
      const wNum = Number(item.weight);
      const weight = Number.isFinite(wNum) ? Math.max(0, Math.min(100, Math.round(wNum * 10) / 10)) : 0;
      const rawScore = item.score;
      const hasScore = rawScore !== '' && rawScore !== null && rawScore !== undefined && Number.isFinite(Number(rawScore));
      const score = hasScore ? Math.max(0, Math.min(100, Math.round(Number(rawScore) * 10) / 10)) : null;
      out.push({ id, label, weight, score });
    }
    return out;
  }

  function scoreToLetterGrade(score) {
    if (!Number.isFinite(score)) return '';
    if (score >= 80) return 'A';
    if (score >= 75) return 'AB';
    if (score >= 70) return 'B';
    if (score >= 65) return 'BC';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'E';
  }

  function computeWeightedGrade(components) {
    const scored = (components || []).filter(c => typeof c.score === 'number' && Number.isFinite(c.score));
    if (!scored.length) return null;
    const sumW = scored.reduce((acc, c) => acc + (c.weight > 0 ? c.weight : 0), 0);
    const avg = sumW > 0
      ? scored.reduce((acc, c) => acc + c.score * c.weight, 0) / sumW
      : scored.reduce((acc, c) => acc + c.score, 0) / scored.length;
    const rounded = Math.round(avg * 10) / 10;
    return { score: rounded, letter: scoreToLetterGrade(rounded) };
  }

  function canUserAccessCoass(u, mode) {
    if (!u) return false;
    if (String(u.role || '').toLowerCase() === 'admin') return true;
    if (mode === 'all') return true;
    if (mode === 'verified') return Boolean(u.is_coass_verified);
    return false;
  }

  function cleanCardPhotoUrl(v) {
    if (v === null || v === '') return '';
    if (typeof v !== 'string') return null;
    const s = v.trim();
    if (!s) return '';
    if (s.length > 220_000) return null;
    if (!/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return null;
    return s;
  }

  function cleanCardSignatureImg(v) {
    if (v === null || v === '') return '';
    if (typeof v !== 'string') return null;
    const s = v.trim();
    if (!s) return '';
    if (s.length > 90_000) return null;
    if (!/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return null;
    return s;
  }

  function cleanCardGender(v) {
    const k = String(v ?? '').trim().toUpperCase();
    if (k === 'L' || k === 'LAKI-LAKI' || k === 'MALE' || k === 'M') return 'M';
    if (k === 'P' || k === 'PEREMPUAN' || k === 'FEMALE' || k === 'F') return 'F';
    if (k === '') return '';
    return VALID_CARD_GENDERS.has(k) ? k : null;
  }

  function cleanCardFilter(v) {
    const k = String(v || '').trim().toLowerCase();
    return VALID_CARD_FILTERS.has(k) ? k : null;
  }

  async function handle(req, res, u, subPath, urlObj) {
    if (!u) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    const db = getPool();
    const method = req.method;
    const url = urlObj || new URL(req.url, 'http://localhost');
    const sp = url.searchParams;

    if (method !== 'GET' && method !== 'HEAD') {
      origin(req);
      if (limit && !limit(req, res, 60)) return;
    }

    const accessMode = await getCoassAccessMode(db);
    const isAdmin = String(u.role || '').toLowerCase() === 'admin';
    const allowed = canUserAccessCoass(u, accessMode);

    // ── 0. CO-ASS ACCESS CONTROL & COHORT UNLOCK (PRE-GATE) ────────────────
    if (subPath === '/access' && method === 'GET') {
      return json(res, 200, {
        ok: true,
        mode: accessMode,
        canAccess: allowed,
        isAdmin,
        isCoassVerified: Boolean(u.is_coass_verified || isAdmin)
      });
    }

    if (subPath === '/access' && method === 'PATCH') {
      if (!isAdmin) return fail(res, 403, 'Hanya Admin yang dapat mengubah kontrol akses Mode Co-Ass.');
      const input = await body(req, 4_000);
      const nextMode = await setCoassAccessMode(db, input.mode, u.id);
      if (!nextMode) return fail(res, 400, 'Mode akses tidak valid (gunakan admin, verified, atau all).');
      const labels = {
        admin: 'Hanya Admin',
        verified: 'Khusus Kode Angkatan / Co-Ass Terverifikasi',
        all: 'Terbuka untuk Semua Member'
      };
      return json(res, 200, {
        ok: true,
        mode: nextMode,
        message: `Akses Mode Co-Ass diubah ke: ${labels[nextMode]}.`
      });
    }

    if (subPath === '/access/redeem' && method === 'POST') {
      if (accessMode === 'admin' && !isAdmin) {
        return fail(res, 403, 'Mode Co-Ass saat ini dikunci khusus Admin.');
      }
      const input = await body(req, 4_000);
      const cohortCode = normalizeCode(input.cohortCode || input.code || '', 32);
      if (cohortCode.length < 4) return fail(res, 400, 'Masukkan kode angkatan yang valid (minimal 4 karakter).');
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const already = await client.query(
          'SELECT 1 FROM cohort_code_redemptions WHERE code = $1 AND user_id = $2',
          [cohortCode, u.id]
        );
        let angkatan = '';
        if (!already.rowCount) {
          const cRes = await client.query(
            `UPDATE cohort_codes
                SET used_count = used_count + 1
              WHERE code = $1
                AND is_active = TRUE
                AND (expires_at IS NULL OR expires_at > NOW())
                AND used_count < max_uses
              RETURNING code, angkatan`,
            [cohortCode]
          );
          if (!cRes.rowCount) {
            await client.query('ROLLBACK');
            return fail(res, 400, 'Kode angkatan tidak valid, sudah kedaluwarsa, atau kuota habis.');
          }
          angkatan = String(cRes.rows[0].angkatan || '');
          await client.query(
            'INSERT INTO cohort_code_redemptions (code, user_id) VALUES ($1, $2)',
            [cohortCode, u.id]
          );
        }
        await client.query(
          `UPDATE users
              SET is_coass_verified = TRUE,
                  angkatan = COALESCE(NULLIF(angkatan, ''), NULLIF($2, '')),
                  updated_at = NOW()
            WHERE id = $1`,
          [u.id, angkatan]
        );
        await client.query('COMMIT');
        return json(res, 200, {
          ok: true,
          isCoassVerified: true,
          canAccess: true,
          mode: accessMode,
          message: angkatan
            ? `Verifikasi Co-Ass berhasil (Angkatan ${angkatan})! Mode Co-Ass terbuka.`
            : 'Akun kamu sudah terverifikasi! Mode Co-Ass terbuka.'
        });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    if (!allowed) {
      const msg = accessMode === 'verified'
        ? 'Mode Co-Ass khusus Co-Ass terverifikasi. Masukkan kode angkatan dari Admin/Chief untuk membuka akses.'
        : 'Mode Co-Ass saat ini dikunci khusus Admin.';
      return fail(res, 403, msg);
    }

    // ── 1. PROFILE & COHORT CODE REDEMPTION ────────────────────────────────
    if (subPath === '/profile' && method === 'GET') {
      await ensureCardPhotoCols(db);
      const [userRes, hospRes, roomRes] = await Promise.all([
        db.query('SELECT id, name, username, role, mode_preference, npm, angkatan, is_coass_verified, created_at, coass_photo_url, coass_photo_filter, coass_signature, coass_first_name, coass_last_name, coass_gender, coass_signature_img FROM users WHERE id=$1', [u.id]),
        db.query('SELECT id, name, code, city FROM hospitals ORDER BY id ASC'),
        db.query(
          `SELECT sr.id, sr.department, sr.hospital_id, h.name AS hospital_name, h.code AS hospital_code,
                  sr.period_label, sr.invite_code, sr.status, sr.start_date, sr.end_date,
                  rm.role, rm.is_vouched,
                  (SELECT COUNT(*)::int FROM room_members rm2 WHERE rm2.room_id = sr.id) AS member_count
             FROM room_members rm
             JOIN stase_rooms sr ON sr.id = rm.room_id
             JOIN hospitals h ON h.id = sr.hospital_id
            WHERE rm.user_id = $1
            ORDER BY CASE WHEN sr.status='active' THEN 0 ELSE 1 END, sr.created_at DESC`,
          [u.id]
        )
      ]);
      const row = userRes.rows[0] || {};
      return json(res, 200, {
        ok: true,
        profile: {
          modePreference: row.mode_preference === 'coass' ? 'coass' : 'preklinik',
          npm: row.npm || '',
          angkatan: row.angkatan || '',
          isCoassVerified: Boolean(row.is_coass_verified || row.role === 'admin'),
          name: row.name || u.name,
          username: row.username || u.username,
          joinedAt: row.created_at ? new Date(row.created_at).toISOString() : '',
          coassFirstName: row.coass_first_name || '',
          coassLastName: row.coass_last_name || '',
          coassGender: cleanCardGender(row.coass_gender) || '',
          coassPhotoUrl: row.coass_photo_url || '',
          coassPhotoFilter: cleanCardFilter(row.coass_photo_filter) || 'dmv',
          coassSignature: row.coass_signature || '',
          coassSignatureImg: row.coass_signature_img || ''
        },
        hospitals: hospRes.rows,
        rooms: roomRes.rows,
        departments: COASS_DEPARTMENTS,
        units: COASS_UNITS,
        accessMode
      });
    }

    if (subPath === '/profile' && method === 'PATCH') {
      await ensureCardPhotoCols(db);
      const input = await body(req, 360_000);
      const nextMode = input.modePreference !== undefined
        ? (String(input.modePreference).toLowerCase() === 'coass' ? 'coass' : 'preklinik')
        : null;
      const hasFirstUpdate = Object.prototype.hasOwnProperty.call(input, 'coassFirstName');
      const nextFirstName = hasFirstUpdate ? (cleanText(input.coassFirstName, 60) || null) : null;
      const hasLastUpdate = Object.prototype.hasOwnProperty.call(input, 'coassLastName');
      const nextLastName = hasLastUpdate ? (cleanText(input.coassLastName, 60) || null) : null;
      const hasGenderUpdate = Object.prototype.hasOwnProperty.call(input, 'coassGender');
      let nextGender = null;
      if (hasGenderUpdate) {
        const cleanedGender = cleanCardGender(input.coassGender);
        if (cleanedGender === null) return fail(res, 400, 'Gender tidak valid (gunakan M atau F).');
        nextGender = cleanedGender || null;
      }
      const combinedFromParts = [nextFirstName, nextLastName].filter(Boolean).join(' ').trim();
      const rawName = input.name !== undefined ? cleanText(input.name, 80) : (combinedFromParts.length >= 2 ? combinedFromParts : '');
      const nextName = rawName.length >= 2 ? rawName : null;
      const nextNpm = input.npm !== undefined ? cleanText(input.npm, 30) : null;
      const nextAngkatan = input.angkatan !== undefined ? cleanText(input.angkatan, 10) : null;
      const cohortCode = input.cohortCode ? normalizeCode(input.cohortCode, 32) : '';
      const hasPhotoUpdate = Object.prototype.hasOwnProperty.call(input, 'coassPhotoUrl');
      let nextPhotoUrl = null;
      if (hasPhotoUpdate) {
        const cleanedPhoto = cleanCardPhotoUrl(input.coassPhotoUrl);
        if (cleanedPhoto === null) {
          return fail(res, 400, 'Format pas foto harus JPG/PNG/WebP dan ukuran maksimal ~160 KB.');
        }
        nextPhotoUrl = cleanedPhoto || null;
      }
      const nextPhotoFilter = input.coassPhotoFilter !== undefined ? cleanCardFilter(input.coassPhotoFilter) : null;
      const hasSigUpdate = Object.prototype.hasOwnProperty.call(input, 'coassSignature');
      const nextSignature = hasSigUpdate ? (cleanText(input.coassSignature, 60) || null) : null;
      const hasSigImgUpdate = Object.prototype.hasOwnProperty.call(input, 'coassSignatureImg');
      let nextSignatureImg = null;
      if (hasSigImgUpdate) {
        const cleanedSigImg = cleanCardSignatureImg(input.coassSignatureImg);
        if (cleanedSigImg === null) {
          return fail(res, 400, 'Format gambar tanda tangan tidak valid.');
        }
        nextSignatureImg = cleanedSigImg || null;
      }

      const client = await db.connect();
      try {
        await client.query('BEGIN');
        let verifiedNow = Boolean(u.is_coass_verified || u.role === 'admin');
        let redeemedMsg = '';

        if (cohortCode) {
          const already = await client.query(
            'SELECT 1 FROM cohort_code_redemptions WHERE code=$1 AND user_id=$2',
            [cohortCode, u.id]
          );
          if (already.rowCount) {
            verifiedNow = true;
            redeemedMsg = 'Kode angkatan sudah pernah digunakan di akun kamu.';
          } else {
            const cRes = await client.query(
              `UPDATE cohort_codes
                  SET used_count = used_count + 1
                WHERE code = $1
                  AND is_active = TRUE
                  AND (expires_at IS NULL OR expires_at > NOW())
                  AND used_count < max_uses
                RETURNING code, angkatan`,
              [cohortCode]
            );
            if (!cRes.rowCount) {
              await client.query('ROLLBACK');
              return fail(res, 400, 'Kode angkatan tidak valid, sudah kedaluwarsa, atau kuota habis.');
            }
            await client.query(
              'INSERT INTO cohort_code_redemptions (code, user_id) VALUES ($1, $2)',
              [cohortCode, u.id]
            );
            verifiedNow = true;
            redeemedMsg = `Verifikasi Co-Ass berhasil (Angkatan ${cRes.rows[0].angkatan})!`;
          }
        }

        const r = await client.query(
          `UPDATE users
              SET mode_preference = COALESCE($2, mode_preference),
                  name = COALESCE($3, name),
                  npm = COALESCE($4, npm),
                  angkatan = COALESCE($5, angkatan),
                  is_coass_verified = CASE WHEN $6 THEN TRUE ELSE is_coass_verified END,
                  coass_photo_url = CASE WHEN $7 THEN $8 ELSE coass_photo_url END,
                  coass_photo_filter = COALESCE($9, coass_photo_filter),
                  coass_signature = CASE WHEN $10 THEN $11 ELSE coass_signature END,
                  coass_first_name = CASE WHEN $12 THEN $13 ELSE coass_first_name END,
                  coass_last_name = CASE WHEN $14 THEN $15 ELSE coass_last_name END,
                  coass_gender = CASE WHEN $16 THEN $17 ELSE coass_gender END,
                  coass_signature_img = CASE WHEN $18 THEN $19 ELSE coass_signature_img END,
                  updated_at = NOW()
            WHERE id = $1
            RETURNING name, username, mode_preference, npm, angkatan, is_coass_verified, role, created_at, coass_photo_url, coass_photo_filter, coass_signature, coass_first_name, coass_last_name, coass_gender, coass_signature_img`,
          [
            u.id, nextMode, nextName, nextNpm, nextAngkatan, verifiedNow,
            hasPhotoUpdate, nextPhotoUrl, nextPhotoFilter,
            hasSigUpdate, nextSignature,
            hasFirstUpdate, nextFirstName,
            hasLastUpdate, nextLastName,
            hasGenderUpdate, nextGender,
            hasSigImgUpdate, nextSignatureImg
          ]
        );
        await client.query('COMMIT');
        const row = r.rows[0];
        return json(res, 200, {
          ok: true,
          message: redeemedMsg || 'Profil Co-Ass berhasil diperbarui.',
          profile: {
            name: row.name || u.name,
            username: row.username || u.username,
            modePreference: row.mode_preference,
            npm: row.npm || '',
            angkatan: row.angkatan || '',
            isCoassVerified: Boolean(row.is_coass_verified || row.role === 'admin'),
            joinedAt: row.created_at ? new Date(row.created_at).toISOString() : '',
            coassFirstName: row.coass_first_name || '',
            coassLastName: row.coass_last_name || '',
            coassGender: cleanCardGender(row.coass_gender) || '',
            coassPhotoUrl: row.coass_photo_url || '',
            coassPhotoFilter: cleanCardFilter(row.coass_photo_filter) || 'dmv',
            coassSignature: row.coass_signature || '',
            coassSignatureImg: row.coass_signature_img || ''
          }
        });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    // ── 2. HOSPITALS & ADMIN COHORT CODES ──────────────────────────────────
    if (subPath === '/hospitals' && method === 'GET') {
      const r = await db.query('SELECT id, name, code, city FROM hospitals ORDER BY id ASC');
      return json(res, 200, { ok: true, hospitals: r.rows });
    }
    if (subPath === '/hospitals' && method === 'POST') {
      if (!isVerified(u)) return fail(res, 403, 'Hanya akun Co-Ass terverifikasi atau Admin yang dapat menambah RS jejaring.');
      const input = await body(req, 8_000);
      const name = cleanText(input.name, 150);
      const code = normalizeCode(input.code || name.replace(/\s+/g, '-'), 30);
      const city = cleanText(input.city || '', 100);
      if (name.length < 3 || code.length < 2) return fail(res, 400, 'Nama dan kode RS jejaring tidak valid.');
      const r = await db.query(
        `INSERT INTO hospitals (name, code, city) VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, city = EXCLUDED.city
         RETURNING id, name, code, city`,
        [name, code, city]
      );
      return json(res, 201, { ok: true, hospital: r.rows[0] });
    }
    if (subPath === '/cohort-codes') {
      if (u.role !== 'admin') return fail(res, 403, 'Akses admin diperlukan.');
      if (method === 'GET') {
        const r = await db.query('SELECT code, angkatan, max_uses, used_count, is_active, expires_at, created_at FROM cohort_codes ORDER BY created_at DESC LIMIT 50');
        return json(res, 200, { ok: true, codes: r.rows });
      }
      if (method === 'POST') {
        const input = await body(req, 8_000);
        const code = normalizeCode(input.code, 32);
        const angkatan = cleanText(input.angkatan, 10);
        const maxUses = Math.max(1, Math.min(2000, Math.trunc(Number(input.maxUses) || 200)));
        if (code.length < 4 || !angkatan) return fail(res, 400, 'Kode (min 4 karakter) dan angkatan wajib diisi.');
        const r = await db.query(
          `INSERT INTO cohort_codes (code, angkatan, max_uses, is_active, created_by)
           VALUES ($1, $2, $3, TRUE, $4)
           ON CONFLICT (code) DO UPDATE SET angkatan=EXCLUDED.angkatan, max_uses=EXCLUDED.max_uses, is_active=TRUE
           RETURNING code, angkatan, max_uses, used_count, is_active`,
          [code, angkatan, maxUses, u.id]
        );
        return json(res, 201, { ok: true, cohortCode: r.rows[0] });
      }
    }

    // ── 3. MULTI-RS STASE ROOMS & SINGLE-SOURCE-OF-TRUTH RBAC ──────────────
    if (subPath === '/rooms' && method === 'GET') {
      const r = await db.query(
        `SELECT sr.id, sr.department, sr.hospital_id, h.name AS hospital_name, h.code AS hospital_code, h.city AS hospital_city,
                sr.period_label, sr.invite_code, sr.status, sr.start_date, sr.end_date, sr.created_at,
                rm.role, rm.is_vouched,
                (SELECT COUNT(*)::int FROM room_members rm2 WHERE rm2.room_id = sr.id) AS member_count
           FROM room_members rm
           JOIN stase_rooms sr ON sr.id = rm.room_id
           JOIN hospitals h ON h.id = sr.hospital_id
          WHERE rm.user_id = $1
          ORDER BY CASE WHEN sr.status='active' THEN 0 ELSE 1 END, sr.created_at DESC`,
        [u.id]
      );
      return json(res, 200, { ok: true, rooms: r.rows });
    }

    if (subPath === '/rooms/directory' && method === 'GET') {
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || 0));
      const params = [u.id];
      let where = `1 = 1`;
      if (hospitalId > 0) {
        params.push(hospitalId);
        where += ` AND sr.hospital_id = $${params.length}`;
      }
      const r = await db.query(
        `SELECT sr.id, sr.department, sr.hospital_id, h.name AS hospital_name, h.city AS hospital_city,
                sr.period_label, sr.status, sr.start_date, sr.end_date, sr.created_at,
                (SELECT COUNT(*)::int FROM room_members rm2 WHERE rm2.room_id = sr.id) AS member_count,
                (SELECT COALESCE(u2.name, u2.username)
                   FROM room_members rm3 JOIN users u2 ON u2.id = rm3.user_id
                  WHERE rm3.room_id = sr.id AND rm3.role = 'chief' LIMIT 1) AS chief_name,
                EXISTS(SELECT 1 FROM room_members rm4 WHERE rm4.room_id = sr.id AND rm4.user_id = $1) AS is_member,
                (SELECT rm5.role FROM room_members rm5 WHERE rm5.room_id = sr.id AND rm5.user_id = $1 LIMIT 1) AS my_role
           FROM stase_rooms sr
           JOIN hospitals h ON h.id = sr.hospital_id
          WHERE ${where}
          ORDER BY CASE WHEN sr.status = 'active' THEN 0 ELSE 1 END, sr.created_at DESC
          LIMIT 200`,
        params
      );
      return json(res, 200, { ok: true, rooms: r.rows });
    }

    if (subPath === '/rooms' && method === 'POST') {
      if (!isVerified(u)) {
        return fail(res, 403, 'Verifikasi akun Co-Ass diperlukan (redeem kode angkatan atau vouching Chief) untuk membuat Room Stase.');
      }
      const input = await body(req, 16_000);
      const department = cleanText(input.department, 50);
      const hospitalId = Math.trunc(Number(input.hospitalId || input.hospital_id));
      const periodLabel = cleanText(input.periodLabel || input.period_label, 50);
      const startDate = input.startDate ? String(input.startDate).slice(0, 10) : null;
      const endDate = input.endDate ? String(input.endDate).slice(0, 10) : null;
      if (!department || !Number.isFinite(hospitalId) || hospitalId <= 0 || !periodLabel) {
        return fail(res, 400, 'Departemen, Rumah Sakit jejaring, dan periode wajib diisi.');
      }
      const inviteCode = `CO-${randomBytes(3).toString('hex').toUpperCase()}`;
      const roomId = randomUUID();
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const created = await client.query(
          `INSERT INTO stase_rooms (id, department, hospital_id, period_label, invite_code, created_by, status, start_date, end_date)
           VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8)
           RETURNING *`,
          [roomId, department, hospitalId, periodLabel, inviteCode, u.id, startDate, endDate]
        );
        await client.query(
          `INSERT INTO room_members (room_id, user_id, role, is_vouched)
           VALUES ($1, $2, 'chief', TRUE)`,
          [roomId, u.id]
        );
        await client.query('COMMIT');
        return json(res, 201, { ok: true, room: { ...created.rows[0], role: 'chief' } });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    if (subPath === '/rooms/join' && method === 'POST') {
      const input = await body(req, 8_000);
      const inviteCode = normalizeCode(input.inviteCode || input.invite_code, 16);
      const roomIdDirect = String(input.roomId || input.room_id || '').trim();
      const isAdmin = String(u.role || '').toLowerCase() === 'admin';
      let rRoom;
      if (inviteCode) {
        rRoom = await db.query(
          `SELECT sr.*, h.name AS hospital_name FROM stase_rooms sr JOIN hospitals h ON h.id = sr.hospital_id WHERE UPPER(sr.invite_code) = $1`,
          [inviteCode]
        );
      } else if (isAdmin && isValidUuid(roomIdDirect)) {
        rRoom = await db.query(
          `SELECT sr.*, h.name AS hospital_name FROM stase_rooms sr JOIN hospitals h ON h.id = sr.hospital_id WHERE sr.id = $1`,
          [roomIdDirect]
        );
      } else {
        return fail(res, 400, 'Kode undangan room wajib diisi.');
      }
      const room = rRoom.rows[0];
      if (!room) return fail(res, 404, 'Room atau kode undangan tidak ditemukan.');
      await db.query(
        `INSERT INTO room_members (room_id, user_id, role, is_vouched)
         VALUES ($1, $2, 'member', $3)
         ON CONFLICT (room_id, user_id) DO NOTHING`,
        [room.id, u.id, isVerified(u)]
      );
      return json(res, 200, { ok: true, room, message: `Berhasil bergabung ke ${room.department} — ${room.hospital_name}.` });
    }

    const roomMembersMatch = subPath.match(/^\/rooms\/([0-9a-f-]{36})\/members$/i);
    if (roomMembersMatch && method === 'GET') {
      const roomId = roomMembersMatch[1];
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Kamu bukan anggota room ini.');
      const r = await db.query(
        `SELECT rm.user_id, rm.role, rm.is_vouched, rm.joined_at, u.name, u.username, u.npm, u.angkatan, u.is_coass_verified
           FROM room_members rm
           JOIN users u ON u.id = rm.user_id
          WHERE rm.room_id = $1
          ORDER BY CASE rm.role WHEN 'chief' THEN 0 WHEN 'co_chief' THEN 1 ELSE 2 END, u.name ASC`,
        [roomId]
      );
      return json(res, 200, { ok: true, members: r.rows });
    }

    const roomRoleMatch = subPath.match(/^\/rooms\/([0-9a-f-]{36})\/role$/i);
    if (roomRoleMatch && method === 'PATCH') {
      const roomId = roomRoleMatch[1];
      const input = await body(req, 8_000);
      const targetUserId = String(input.userId || input.user_id || '');
      const nextRole = String(input.role || '').trim().toLowerCase();
      if (!isValidUuid(targetUserId) || !ROOM_ROLES.includes(nextRole)) {
        return fail(res, 400, 'Target anggota atau role tidak valid.');
      }
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const rows = (await client.query(
          'SELECT user_id, role FROM room_members WHERE room_id = $1 FOR UPDATE',
          [roomId]
        )).rows;
        const actor = rows.find(x => x.user_id === u.id);
        const target = rows.find(x => x.user_id === targetUserId);
        if (!actor && u.role !== 'admin') {
          await client.query('ROLLBACK');
          return fail(res, 403, 'Akses ditolak.');
        }
        if (actor?.role !== 'chief' && u.role !== 'admin') {
          await client.query('ROLLBACK');
          return fail(res, 403, 'Hanya Chief room yang dapat mengatur peran anggota.');
        }
        if (!target) {
          await client.query('ROLLBACK');
          return fail(res, 404, 'Anggota tidak ditemukan di room ini.');
        }
        // Last-Chief-Standing: Chief cannot demote self without transferring chief atomically
        if (target.role === 'chief' && nextRole !== 'chief') {
          await client.query('ROLLBACK');
          return fail(res, 409, 'Aturan Last-Chief-Standing: pilih anggota lain sebagai Chief terlebih dahulu untuk memindahkan peran Chief.');
        }
        if (nextRole === 'chief') {
          // Atomic Chief transfer: demote current chief to co_chief, promote target to chief
          await client.query(
            `UPDATE room_members SET role = 'co_chief' WHERE room_id = $1 AND role = 'chief' AND user_id <> $2`,
            [roomId, targetUserId]
          );
        }
        await client.query(
          'UPDATE room_members SET role = $3 WHERE room_id = $1 AND user_id = $2',
          [roomId, targetUserId, nextRole]
        );
        await client.query('COMMIT');
        return json(res, 200, { ok: true, message: `Role berhasil diperbarui menjadi ${nextRole}.` });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    const roomVouchMatch = subPath.match(/^\/rooms\/([0-9a-f-]{36})\/vouch$/i);
    if (roomVouchMatch && method === 'POST') {
      const roomId = roomVouchMatch[1];
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || !['chief', 'co_chief'].includes(mem.role)) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief atau Co-Chief terverifikasi yang dapat melakukan vouching.');
      }
      if (!isVerified(u)) return fail(res, 403, 'Akun Chief/Co-Chief harus terverifikasi untuk vouching.');
      const input = await body(req, 8_000);
      const targetUserId = String(input.userId || input.user_id || '');
      if (!isValidUuid(targetUserId)) return fail(res, 400, 'ID anggota tidak valid.');
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const upd = await client.query(
          'UPDATE room_members SET is_vouched = TRUE WHERE room_id = $1 AND user_id = $2 RETURNING user_id',
          [roomId, targetUserId]
        );
        if (!upd.rowCount) {
          await client.query('ROLLBACK');
          return fail(res, 404, 'Anggota tidak ditemukan di room ini.');
        }
        await client.query('UPDATE users SET is_coass_verified = TRUE, updated_at = NOW() WHERE id = $1', [targetUserId]);
        await client.query('COMMIT');
        return json(res, 200, { ok: true, message: 'Anggota berhasil di-vouch & terverifikasi sebagai Co-Ass.' });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    // ── 4. HANDOVER NOTES (MOD-06 — NO AUTO-DELETE, IDEMPOTENT + LWW + TRASH 30d) ─
    if (subPath === '/handover' && method === 'GET') {
      const roomId = sp.get('roomId') || '';
      const status = sp.get('status') || '';
      const includeTrash = sp.get('includeTrash') === '1';
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Kamu bukan anggota room ini.');
      const params = [roomId];
      let where = 'h.room_id = $1';
      if (includeTrash) where += ' AND h.deleted_at IS NOT NULL';
      else where += ' AND h.deleted_at IS NULL';
      if (HANDOVER_STATUSES.includes(status)) {
        params.push(status);
        where += ` AND h.status = $${params.length}`;
      }
      const r = await db.query(
        `SELECT h.*, u.name AS author_name, u.username AS author_username
           FROM handover_notes h
           JOIN users u ON u.id = h.created_by
          WHERE ${where}
          ORDER BY CASE h.status WHEN 'active' THEN 0 WHEN 'resolved' THEN 1 ELSE 2 END, h.updated_at DESC
          LIMIT 250`,
        params
      );
      return json(res, 200, { ok: true, notes: r.rows, roomStatus: mem?.room_status || 'active' });
    }

    if (subPath === '/handover' && (method === 'POST' || method === 'PATCH')) {
      const input = await body(req, 64_000);
      const roomId = String(input.roomId || input.room_id || '');
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId tidak valid.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Kamu bukan anggota room ini.');
      if (mem?.room_status === 'archived') return fail(res, 409, 'Room sudah berstatus Arsip (Read-Only). Data tetap tersimpan utuh.');

      if (method === 'PATCH' && isValidUuid(input.id)) {
        const nextStatus = input.status && HANDOVER_STATUSES.includes(input.status) ? input.status : null;
        const bedLabel = input.bedLabel !== undefined ? cleanText(input.bedLabel, 40) : null;
        const summaryText = input.summaryText !== undefined ? cleanText(input.summaryText, 4000) : null;
        if (bedLabel !== null || summaryText !== null) {
          const check = detectPatientIdentifier(`${bedLabel || ''} ${summaryText || ''}`);
          if (!check.safe && !input.ignoreWarning) {
            return json(res, 422, { ok: false, error: check.warnings[0], warnings: check.warnings, code: 'PATIENT_ID_WARNING' });
          }
        }
        const setDeleted = input.softDelete === true ? 'NOW()' : (input.restore === true ? 'NULL' : 'deleted_at');
        const r = await db.query(
          `UPDATE handover_notes
              SET status = COALESCE($3, status),
                  bed_label = COALESCE($4, bed_label),
                  summary_text = COALESCE($5, summary_text),
                  deleted_at = ${setDeleted},
                  updated_at = NOW()
            WHERE id = $1 AND room_id = $2
            RETURNING *`,
          [input.id, roomId, nextStatus, bedLabel, summaryText]
        );
        if (!r.rowCount) return fail(res, 404, 'Catatan handover tidak ditemukan.');
        return json(res, 200, { ok: true, note: r.rows[0] });
      }

      // POST (supports idempotent client_mutation_id + LWW)
      const bedLabel = cleanText(input.bedLabel || input.bed_label, 40);
      const summaryText = cleanText(input.summaryText || input.summary_text, 4000);
      if (!bedLabel || !summaryText) return fail(res, 400, 'Nomor bed/inisial dan ringkasan operan wajib diisi.');
      const check = detectPatientIdentifier(`${bedLabel} ${summaryText}`);
      if (!check.safe) {
        return json(res, 422, { ok: false, error: check.warnings[0], warnings: check.warnings, code: 'PATIENT_ID_WARNING' });
      }
      const status = HANDOVER_STATUSES.includes(input.status) ? input.status : 'active';
      const mutId = isValidUuid(input.clientMutationId || input.client_mutation_id) ? (input.clientMutationId || input.client_mutation_id) : randomUUID();
      const updatedIso = input.updatedAt && Number.isFinite(Date.parse(input.updatedAt)) ? new Date(input.updatedAt).toISOString() : new Date().toISOString();
      const r = await db.query(
        `INSERT INTO handover_notes (id, client_mutation_id, room_id, bed_label, summary_text, status, created_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz)
         ON CONFLICT (client_mutation_id) DO UPDATE
           SET bed_label = CASE WHEN handover_notes.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.bed_label ELSE handover_notes.bed_label END,
               summary_text = CASE WHEN handover_notes.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.summary_text ELSE handover_notes.summary_text END,
               status = CASE WHEN handover_notes.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.status ELSE handover_notes.status END,
               updated_at = GREATEST(handover_notes.updated_at, EXCLUDED.updated_at)
         RETURNING *`,
        [randomUUID(), mutId, roomId, bedLabel, summaryText, status, u.id, updatedIso]
      );
      return json(res, 201, { ok: true, note: r.rows[0] });
    }

    // ── 5. SKDI LOGBOOK & HANDS-ON HISTORY TRACKER (MOD-08) ────────────────
    if (subPath === '/skdi/sync' && method === 'POST') {
      const input = await body(req, 500_000);
      const items = Array.isArray(input.items) ? input.items : (input.item ? [input.item] : []);
      if (!items.length) return json(res, 200, { ok: true, synced: [], count: 0 });
      const synced = [];
      for (const it of items.slice(0, 100)) {
        const mutId = isValidUuid(it.clientMutationId || it.client_mutation_id) ? (it.clientMutationId || it.client_mutation_id) : randomUUID();
        const department = cleanText(it.department, 50) || 'IPD';
        const hospitalId = Number.isFinite(Number(it.hospitalId || it.hospital_id)) && Number(it.hospitalId || it.hospital_id) > 0
          ? Math.trunc(Number(it.hospitalId || it.hospital_id))
          : null;
        const unitLocation = cleanText(it.unitLocation || it.unit_location || 'IGD', 40);
        const skdiCode = cleanText(it.skdiCode || it.skdi_code, 30);
        const entryType = (it.entryType || it.entry_type) === 'skill' ? 'skill' : 'case';
        const level = PARTICIPATION_LEVELS.includes(it.participationLevel || it.participation_level)
          ? (it.participationLevel || it.participation_level)
          : 'observe';
        const techNotes = cleanText(it.technicalNotes ?? it.technical_notes ?? '', 2000);
        const reflection = cleanText(it.reflection ?? '', 2000);
        const supervisor = cleanText(it.supervisorInitial ?? it.supervisor_initial ?? '', 20);
        if (!skdiCode) continue;
        const check = detectPatientIdentifier(`${techNotes} ${reflection}`);
        if (!check.safe) {
          return json(res, 422, { ok: false, error: check.warnings[0], warnings: check.warnings, code: 'PATIENT_ID_WARNING', clientMutationId: mutId });
        }
        const loggedIso = it.loggedAt && Number.isFinite(Date.parse(it.loggedAt)) ? new Date(it.loggedAt).toISOString() : new Date().toISOString();
        const updatedIso = it.updatedAt && Number.isFinite(Date.parse(it.updatedAt)) ? new Date(it.updatedAt).toISOString() : new Date().toISOString();
        const deletedIso = it.deletedAt && Number.isFinite(Date.parse(it.deletedAt)) ? new Date(it.deletedAt).toISOString() : null;

        const r = await db.query(
          `INSERT INTO skdi_logs
             (id, client_mutation_id, user_id, department, hospital_id, unit_location, skdi_code, entry_type, participation_level, technical_notes, reflection, supervisor_initial, logged_at, updated_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::timestamptz, $14::timestamptz, $15::timestamptz)
           ON CONFLICT (client_mutation_id) DO UPDATE
             SET department = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.department ELSE skdi_logs.department END,
                 hospital_id = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.hospital_id ELSE skdi_logs.hospital_id END,
                 unit_location = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.unit_location ELSE skdi_logs.unit_location END,
                 participation_level = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.participation_level ELSE skdi_logs.participation_level END,
                 technical_notes = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.technical_notes ELSE skdi_logs.technical_notes END,
                 reflection = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.reflection ELSE skdi_logs.reflection END,
                 supervisor_initial = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.supervisor_initial ELSE skdi_logs.supervisor_initial END,
                 deleted_at = CASE WHEN skdi_logs.updated_at <= EXCLUDED.updated_at THEN EXCLUDED.deleted_at ELSE skdi_logs.deleted_at END,
                 updated_at = GREATEST(skdi_logs.updated_at, EXCLUDED.updated_at)
           WHERE skdi_logs.user_id = $3
           RETURNING *`,
          [randomUUID(), mutId, u.id, department, hospitalId, unitLocation, skdiCode, entryType, level, techNotes, reflection, supervisor, loggedIso, updatedIso, deletedIso]
        );
        if (r.rows[0]) synced.push(r.rows[0]);
      }
      return json(res, 200, { ok: true, synced, count: synced.length });
    }

    if (subPath === '/skdi/history' && method === 'GET') {
      const params = [u.id];
      const includeTrash = sp.get('includeTrash') === '1';
      let where = includeTrash ? 's.user_id = $1 AND s.deleted_at IS NOT NULL' : 's.user_id = $1 AND s.deleted_at IS NULL';
      const addFilter = (col, val) => {
        if (!val) return;
        params.push(val);
        where += ` AND ${col} = $${params.length}`;
      };
      addFilter('s.skdi_code', sp.get('skdi_code') || sp.get('skdiCode'));
      addFilter('s.participation_level', sp.get('participation_level') || sp.get('level'));
      addFilter('s.department', sp.get('department'));
      addFilter('s.unit_location', sp.get('unit_location') || sp.get('unit'));
      addFilter('s.entry_type', sp.get('entry_type') || sp.get('type'));
      const hid = Number(sp.get('hospital_id') || sp.get('hospitalId'));
      if (Number.isFinite(hid) && hid > 0) addFilter('s.hospital_id', Math.trunc(hid));

      const r = await db.query(
        `SELECT s.*, h.name AS hospital_name, h.code AS hospital_code
           FROM skdi_logs s
           LEFT JOIN hospitals h ON h.id = s.hospital_id
          WHERE ${where}
          ORDER BY s.logged_at DESC
          LIMIT 500`,
        params
      );
      return json(res, 200, { ok: true, logs: r.rows });
    }

    // ── 5b. RADAR OPER KASUS LANGKA PER RS (MOD-08 KELOMPOK) ───────────────
    if (subPath === '/radar' && method === 'GET') {
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || sp.get('hospital_id') || 0));
      const roomId = sp.get('roomId') || '';
      const params = [];
      let where = '1=1';
      if (hospitalId > 0) { params.push(hospitalId); where += ` AND r.hospital_id = $${params.length}`; }
      if (isValidUuid(roomId)) { params.push(roomId); where += ` AND r.room_id = $${params.length}`; }
      const q = await db.query(
        `SELECT r.*, h.name AS hospital_name, u.name AS author_name, u.username AS author_username,
                cu.name AS claimed_name
           FROM case_radar_posts r
           JOIN hospitals h ON h.id = r.hospital_id
           JOIN users u ON u.id = r.created_by
           LEFT JOIN users cu ON cu.id = r.claimed_by
          WHERE ${where}
          ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'claimed' THEN 1 ELSE 2 END, r.created_at DESC
          LIMIT 60`,
        params
      );
      return json(res, 200, { ok: true, posts: q.rows });
    }
    if (subPath === '/radar' && method === 'POST') {
      const input = await body(req, 16_000);
      const roomId = String(input.roomId || input.room_id || '');
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Hanya anggota room yang bisa posting radar kasus.');
      const caseLabel = cleanText(input.caseLabel || input.case_label, 140);
      const unitLocation = cleanText(input.unitLocation || input.unit_location || 'IGD', 40);
      const skdiCode = cleanText(input.skdiCode || input.skdi_code || '', 30);
      const notes = cleanText(input.notes || '', 600);
      if (!caseLabel) return fail(res, 400, 'Nama kasus/tindakan wajib diisi.');
      const check = detectPatientIdentifier(`${caseLabel} ${notes}`);
      if (!check.safe) return json(res, 422, { ok: false, error: check.warnings[0], warnings: check.warnings, code: 'PATIENT_ID_WARNING' });
      const r = await db.query(
        `INSERT INTO case_radar_posts (id, room_id, hospital_id, department, unit_location, skdi_code, case_label, notes, status, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'open', $9)
         RETURNING *`,
        [randomUUID(), roomId, mem.hospital_id, mem.department, unitLocation, skdiCode, caseLabel, notes, u.id]
      );
      return json(res, 201, { ok: true, post: r.rows[0] });
    }
    if (subPath === '/radar' && method === 'PATCH') {
      const input = await body(req, 8_000);
      const id = String(input.id || '');
      const status = ['open', 'claimed', 'closed'].includes(input.status) ? input.status : 'claimed';
      if (!isValidUuid(id)) return fail(res, 400, 'ID radar tidak valid.');
      const r = await db.query(
        `UPDATE case_radar_posts
            SET status = $2,
                claimed_by = CASE WHEN $2 = 'claimed' THEN $3 ELSE claimed_by END,
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [id, status, u.id]
      );
      if (!r.rowCount) return fail(res, 404, 'Radar kasus tidak ditemukan.');
      return json(res, 200, { ok: true, post: r.rows[0] });
    }

    // ── 6. EXPORT MY DATA (JSON / CSV) ─────────────────────────────────────
    if (subPath === '/export/my-data' && method === 'GET') {
      const fmt = String(sp.get('format') || 'json').toLowerCase();
      const [skdiRes, appRes, hoRes] = await Promise.all([
        db.query(
          `SELECT s.*, h.name AS hospital_name FROM skdi_logs s LEFT JOIN hospitals h ON h.id = s.hospital_id
            WHERE s.user_id = $1 AND s.deleted_at IS NULL ORDER BY s.logged_at DESC`,
          [u.id]
        ),
        db.query(
          `SELECT a.*, h.name AS hospital_name FROM appraise_notes a LEFT JOIN hospitals h ON h.id = a.hospital_id
            WHERE a.user_id = $1 AND a.deleted_at IS NULL ORDER BY a.updated_at DESC`,
          [u.id]
        ),
        db.query(
          `SELECT h.*, sr.department, sr.period_label FROM handover_notes h JOIN stase_rooms sr ON sr.id = h.room_id
            WHERE h.created_by = $1 AND h.deleted_at IS NULL ORDER BY h.updated_at DESC LIMIT 300`,
          [u.id]
        )
      ]);
      if (fmt === 'csv') {
        const csv = buildSkdiCsv(skdiRes.rows);
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="CLINED-CoAss-Logbook-${u.username || 'user'}.csv"`,
          'Cache-Control': 'private, no-store'
        });
        return res.end('\ufeff' + csv);
      }
      return json(res, 200, {
        ok: true,
        exportedAt: new Date().toISOString(),
        user: { name: u.name, username: u.username, npm: u.npm || '', angkatan: u.angkatan || '' },
        skdiLogs: skdiRes.rows,
        appraiseNotes: appRes.rows,
        handoverNotes: hoRes.rows
      });
    }

    // ── 7. SHARED PROTAP RS (MOD-09) ───────────────────────────────────────
    if (subPath === '/protap' && method === 'GET') {
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || sp.get('hospital_id') || 0));
      const department = cleanText(sp.get('department') || '', 50);
      const topicSlug = cleanText(sp.get('topicSlug') || sp.get('topic_slug') || '', 120);
      const params = [u.id];
      let where = '1=1';
      if (hospitalId > 0) { params.push(hospitalId); where += ` AND p.hospital_id = $${params.length}`; }
      if (department) { params.push(department); where += ` AND p.department = $${params.length}`; }
      if (topicSlug) { params.push(topicSlug); where += ` AND p.topic_slug = $${params.length}`; }
      const r = await db.query(
        `SELECT p.*, h.name AS hospital_name, cu.name AS created_by_name, uu.name AS updated_by_name,
                pv.vote AS my_vote
           FROM shared_protap_notes p
           JOIN hospitals h ON h.id = p.hospital_id
           JOIN users cu ON cu.id = p.created_by
           JOIN users uu ON uu.id = p.updated_by
           LEFT JOIN protap_votes pv ON pv.protap_id = p.id AND pv.user_id = $1
          WHERE ${where}
          ORDER BY CASE p.status WHEN 'pinned' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, p.updated_at DESC
          LIMIT 150`,
        params
      );
      return json(res, 200, { ok: true, notes: r.rows });
    }

    if (subPath === '/protap' && method === 'POST') {
      const input = await body(req, 32_000);
      const hospitalId = Math.trunc(Number(input.hospitalId || input.hospital_id));
      const department = cleanText(input.department, 50);
      const topicSlug = cleanText(input.topicSlug || input.topic_slug, 120);
      const content = cleanText(input.content, 4000);
      if (!Number.isFinite(hospitalId) || hospitalId <= 0 || !department || !topicSlug || content.length < 5) {
        return fail(res, 400, 'RS, departemen, topik, dan isi protap (min 5 karakter) wajib diisi.');
      }
      const r = await db.query(
        `INSERT INTO shared_protap_notes (id, hospital_id, department, topic_slug, content, created_by, updated_by, status)
         VALUES ($1, $2, $3, $4, $5, $6, $6, 'active')
         RETURNING *`,
        [randomUUID(), hospitalId, department, topicSlug, content, u.id]
      );
      return json(res, 201, { ok: true, note: r.rows[0] });
    }

    if (subPath === '/protap' && method === 'PATCH') {
      const input = await body(req, 16_000);
      const id = String(input.id || '');
      if (!isValidUuid(id)) return fail(res, 400, 'ID protap tidak valid.');
      const nextStatus = input.status && PROTAP_STATUSES.includes(input.status) ? input.status : null;
      const content = input.content !== undefined ? cleanText(input.content, 4000) : null;
      if (nextStatus && ['pinned', 'archived'].includes(nextStatus) && !isVerified(u)) {
        return fail(res, 403, 'Hanya Chief/akun terverifikasi atau Admin yang dapat Pin/Archive protap.');
      }
      const r = await db.query(
        `UPDATE shared_protap_notes
            SET status = COALESCE($2, status),
                content = COALESCE($3, content),
                updated_by = $4,
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [id, nextStatus, content, u.id]
      );
      if (!r.rowCount) return fail(res, 404, 'Catatan protap tidak ditemukan.');
      return json(res, 200, { ok: true, note: r.rows[0] });
    }

    const protapVoteMatch = subPath.match(/^\/protap\/([0-9a-f-]{36})\/vote$/i);
    if (protapVoteMatch && method === 'POST') {
      const protapId = protapVoteMatch[1];
      const input = await body(req, 4_000);
      const vote = input.vote === 'outdated' ? 'outdated' : 'valid';
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        await client.query(
          `INSERT INTO protap_votes (protap_id, user_id, vote, updated_at)
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (protap_id, user_id) DO UPDATE SET vote = EXCLUDED.vote, updated_at = NOW()`,
          [protapId, u.id, vote]
        );
        const r = await client.query(
          `UPDATE shared_protap_notes
              SET valid_votes = (SELECT COUNT(*)::int FROM protap_votes WHERE protap_id = $1 AND vote = 'valid'),
                  outdated_flags = (SELECT COUNT(*)::int FROM protap_votes WHERE protap_id = $1 AND vote = 'outdated'),
                  updated_at = NOW()
            WHERE id = $1
            RETURNING *`,
          [protapId]
        );
        await client.query('COMMIT');
        if (!r.rowCount) return fail(res, 404, 'Protap tidak ditemukan.');
        return json(res, 200, { ok: true, note: r.rows[0], myVote: vote });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    // ── 8. APPRAISEKIT & REFERAT PRIVATE STREAM (MOD-07) ───────────────────
    if (subPath === '/appraise' && method === 'GET') {
      const roomId = sp.get('roomId') || '';
      const r = isValidUuid(roomId)
        ? await db.query(
            `SELECT a.*, u.name AS author_name FROM appraise_notes a JOIN users u ON u.id = a.user_id
              WHERE (a.user_id = $1 OR a.room_id = $2) AND a.deleted_at IS NULL
              ORDER BY a.updated_at DESC LIMIT 100`,
            [u.id, roomId]
          )
        : await db.query(
            `SELECT a.*, u.name AS author_name FROM appraise_notes a JOIN users u ON u.id = a.user_id
              WHERE a.user_id = $1 AND a.deleted_at IS NULL
              ORDER BY a.updated_at DESC LIMIT 100`,
            [u.id]
          );
      return json(res, 200, { ok: true, notes: r.rows });
    }
    if (subPath === '/appraise' && (method === 'POST' || method === 'PATCH')) {
      const input = await body(req, 64_000);
      const title = cleanText(input.title, 200);
      if (!title) return fail(res, 400, 'Judul jurnal / referat wajib diisi.');
      const mutId = isValidUuid(input.clientMutationId) ? input.clientMutationId : randomUUID();
      const roomId = isValidUuid(input.roomId) ? input.roomId : null;
      const hospitalId = Number(input.hospitalId) > 0 ? Math.trunc(Number(input.hospitalId)) : null;
      const dept = cleanText(input.department || '', 50);
      const studyDesign = cleanText(input.studyDesign || 'RCT', 60);
      const pico = input.pico && typeof input.pico === 'object' ? input.pico : {};
      const via = input.via && typeof input.via === 'object' ? input.via : {};
      const notes = cleanText(input.notes || '', 4000);
      const deletedIso = input.softDelete ? new Date().toISOString() : null;
      const r = await db.query(
        `INSERT INTO appraise_notes (id, client_mutation_id, user_id, room_id, hospital_id, department, title, study_design, pico_json, via_json, notes, deleted_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11, $12::timestamptz, NOW())
         ON CONFLICT (client_mutation_id) DO UPDATE
           SET title = EXCLUDED.title, study_design = EXCLUDED.study_design, pico_json = EXCLUDED.pico_json,
               via_json = EXCLUDED.via_json, notes = EXCLUDED.notes, deleted_at = EXCLUDED.deleted_at, updated_at = NOW()
         WHERE appraise_notes.user_id = $3
         RETURNING *`,
        [randomUUID(), mutId, u.id, roomId, hospitalId, dept, title, studyDesign, JSON.stringify(pico), JSON.stringify(via), notes, deletedIso]
      );
      return json(res, 201, { ok: true, note: r.rows[0] });
    }

    if (subPath === '/examiner-qa' && method === 'GET') {
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || 0));
      const department = cleanText(sp.get('department') || '', 50);
      const params = [];
      let where = 'q.deleted_at IS NULL';
      if (hospitalId > 0) { params.push(hospitalId); where += ` AND q.hospital_id = $${params.length}`; }
      if (department) { params.push(department); where += ` AND q.department = $${params.length}`; }
      const r = await db.query(
        `SELECT q.*, h.name AS hospital_name, u.name AS author_name
           FROM examiner_questions q
           JOIN hospitals h ON h.id = q.hospital_id
           JOIN users u ON u.id = q.created_by
          WHERE ${where}
          ORDER BY q.created_at DESC LIMIT 120`,
        params
      );
      return json(res, 200, { ok: true, questions: r.rows });
    }
    if (subPath === '/examiner-qa' && method === 'POST') {
      const input = await body(req, 16_000);
      const hospitalId = Math.trunc(Number(input.hospitalId || input.hospital_id));
      const department = cleanText(input.department, 50);
      const studyDesign = cleanText(input.studyDesign || 'Umum', 60);
      const questionText = cleanText(input.questionText || input.question_text, 1000);
      const suggestedAnswer = cleanText(input.suggestedAnswer || input.suggested_answer || '', 2000);
      if (!hospitalId || !department || questionText.length < 5) {
        return fail(res, 400, 'RS, departemen, dan pertanyaan penguji wajib diisi.');
      }
      const r = await db.query(
        `INSERT INTO examiner_questions (id, hospital_id, department, study_design, question_text, suggested_answer, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [randomUUID(), hospitalId, department, studyDesign, questionText, suggestedAnswer, u.id]
      );
      return json(res, 201, { ok: true, question: r.rows[0] });
    }

    if (subPath === '/referat' && method === 'GET') {
      const department = cleanText(sp.get('department') || '', 50);
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || 0));
      const category = cleanText(sp.get('category') || '', 40).toLowerCase();
      const dpjp = cleanText(sp.get('dpjp') || '', 120);
      const params = [u.id];
      let where = 'rf.deleted_at IS NULL AND rf.author_opt_in = TRUE';
      if (department) { params.push(department); where += ` AND rf.department = $${params.length}`; }
      if (hospitalId > 0) { params.push(hospitalId); where += ` AND rf.hospital_id = $${params.length}`; }
      if (category && REFERAT_CATEGORIES.includes(category)) { params.push(category); where += ` AND rf.doc_category = $${params.length}`; }
      if (dpjp) { params.push(`%${dpjp}%`); where += ` AND rf.dpjp_name ILIKE $${params.length}`; }

      const [filesRes, reqsRes] = await Promise.all([
        db.query(
          `SELECT rf.id, rf.room_id, rf.department, rf.hospital_id, h.name AS hospital_name,
                  COALESCE(NULLIF(rf.period_label, ''), sr.period_label) AS period_label,
                  rf.title, rf.file_size_mb, rf.created_at,
                  rf.doc_category, rf.dpjp_name, rf.warning_tag, rf.kating_note, rf.external_url,
                  u.name AS uploader_name,
                  EXISTS(SELECT 1 FROM room_members rm WHERE rm.room_id = rf.room_id AND rm.user_id = $1) AS is_owner_room,
                  EXISTS(
                    SELECT 1 FROM referat_access_requests rar
                    JOIN room_members rm2 ON rm2.room_id = rar.requester_room_id AND rm2.user_id = $1
                    WHERE rar.referat_id = rf.id AND rar.status = 'approved' AND (rar.expires_at IS NULL OR rar.expires_at > NOW())
                  ) AS has_approved_access
             FROM referat_files rf
             JOIN hospitals h ON h.id = rf.hospital_id
             JOIN stase_rooms sr ON sr.id = rf.room_id
             JOIN users u ON u.id = rf.uploaded_by
            WHERE ${where}
            ORDER BY rf.created_at DESC
            LIMIT 150`,
          params
        ),
        db.query(
          `SELECT rar.*, rf.title AS referat_title, rf.department, sr.period_label AS requester_period,
                  h.name AS requester_hospital_name, ru.name AS requester_name
             FROM referat_access_requests rar
             JOIN referat_files rf ON rf.id = rar.referat_id
             JOIN stase_rooms sr ON sr.id = rar.requester_room_id
             JOIN hospitals h ON h.id = sr.hospital_id
             JOIN users ru ON ru.id = rar.requested_by
            WHERE EXISTS(
              SELECT 1 FROM room_members rm WHERE rm.room_id = rf.room_id AND rm.user_id = $1 AND rm.role IN ('chief', 'co_chief')
            ) OR EXISTS(
              SELECT 1 FROM room_members rm2 WHERE rm2.room_id = rar.requester_room_id AND rm2.user_id = $1
            )
            ORDER BY rar.updated_at DESC
            LIMIT 100`,
          [u.id]
        )
      ]);
      return json(res, 200, { ok: true, referats: filesRes.rows, requests: reqsRes.rows });
    }

    if (subPath === '/referat/upload' && method === 'POST') {
      const roomId = sp.get('roomId') || '';
      const title = cleanText(sp.get('title') || '', 255);
      const optIn = sp.get('optIn') !== '0';
      if (!isValidUuid(roomId) || title.length < 3) {
        return fail(res, 400, 'roomId dan judul referat (min 3 karakter) wajib diisi.');
      }
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || !['chief', 'co_chief'].includes(mem.role)) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief atau Co-Chief room yang dapat mengunggah arsip referat.');
      }
      let targetDept = cleanText(sp.get('department') || mem?.department || '', 50);
      let targetHospitalId = Math.trunc(Number(sp.get('hospitalId') || 0));
      if (!mem) {
        const roomRow = (await db.query('SELECT department, hospital_id FROM stase_rooms WHERE id = $1', [roomId])).rows[0];
        if (!roomRow) return fail(res, 404, 'Room stase tidak ditemukan.');
        if (!targetDept) targetDept = roomRow.department;
        if (!targetHospitalId) targetHospitalId = Number(roomRow.hospital_id);
      } else {
        if (!targetDept) targetDept = mem.department;
        if (!targetHospitalId) targetHospitalId = Number(mem.hospital_id);
      }
      if (targetHospitalId > 0) {
        const hospCheck = await db.query('SELECT id FROM hospitals WHERE id = $1', [targetHospitalId]);
        if (!hospCheck.rowCount) {
          targetHospitalId = Number(mem?.hospital_id || 0);
        }
      }
      if (!targetHospitalId) return fail(res, 400, 'Rumah Sakit tujuan arsip tidak valid.');
      const chunks = [];
      let totalSize = 0;
      for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalSize += buf.length;
        if (totalSize > MAX_REFERAT_BYTES) return fail(res, 413, 'Ukuran PDF referat maksimal 15 MB (kompres terlebih dahulu).');
        chunks.push(buf);
      }
      const full = Buffer.concat(chunks);
      if (!isPdfMagic(full)) return fail(res, 400, 'File harus berupa PDF yang valid.');

      await ensureReferatDir();
      const id = randomUUID();
      const filename = `${id}.pdf`;
      const fullPath = safeReferatPath(filename);
      if (!fullPath) return fail(res, 400, 'Nama file tidak valid.');
      await writeFile(fullPath, full);
      const sizeMb = Math.max(0.01, Number((full.length / (1024 * 1024)).toFixed(2)));
      const rawCat = cleanText(sp.get('category') || 'referat', 40).toLowerCase();
      const docCategory = REFERAT_CATEGORIES.includes(rawCat) ? rawCat : 'referat';
      const dpjpName = cleanText(sp.get('dpjpName') || '', 120);
      const periodLabel = cleanText(sp.get('periodLabel') || mem?.period_label || '', 60);
      const rawWarn = cleanText(sp.get('warningTag') || '', 40).toLowerCase();
      const warningTag = REFERAT_WARNING_TAGS.includes(rawWarn) ? rawWarn : '';
      const katingNote = cleanText(sp.get('katingNote') || '', 500);
      try {
        const r = await db.query(
          `INSERT INTO referat_files (id, room_id, department, hospital_id, title, storage_path, file_size_mb, author_opt_in, uploaded_by, doc_category, dpjp_name, period_label, warning_tag, kating_note)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           RETURNING id, room_id, department, hospital_id, title, file_size_mb, author_opt_in, doc_category, dpjp_name, period_label, warning_tag, kating_note, created_at`,
          [id, roomId, targetDept, targetHospitalId, title, fullPath, sizeMb, optIn, u.id, docCategory, dpjpName, periodLabel, warningTag, katingNote]
        );
        return json(res, 201, { ok: true, referat: r.rows[0], message: 'PDF berhasil diunggah ke Arsip Stase RS.' });
      } catch (err) {
        try { await unlink(fullPath); } catch {}
        throw err;
      }
    }

    if (subPath === '/referat/link' && method === 'POST') {
      const input = await body(req, 16_000);
      const roomId = String(input.roomId || '');
      const title = cleanText(input.title || '', 255);
      const externalUrl = cleanText(input.externalUrl || input.url || '', 600);
      if (!isValidUuid(roomId) || title.length < 3) {
        return fail(res, 400, 'roomId dan judul arsip (min 3 karakter) wajib diisi.');
      }
      if (!/^https:\/\//i.test(externalUrl)) {
        return fail(res, 400, 'Tautan arsip eksternal harus menggunakan HTTPS yang valid.');
      }
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Kamu harus tergabung di Room ini untuk menambah tautan arsip.');
      const targetDept = cleanText(input.department || mem?.department || 'IPD', 50);
      const targetHospitalId = Math.trunc(Number(input.hospitalId || mem?.hospital_id || 0));
      if (!targetHospitalId) return fail(res, 400, 'Rumah sakit tujuan tidak valid.');
      const rawCat = cleanText(input.category || 'referat', 40).toLowerCase();
      const docCategory = REFERAT_CATEGORIES.includes(rawCat) ? rawCat : 'referat';
      const dpjpName = cleanText(input.dpjpName || '', 120);
      const periodLabel = cleanText(input.periodLabel || mem?.period_label || '', 60);
      const rawWarn = cleanText(input.warningTag || '', 40).toLowerCase();
      const warningTag = REFERAT_WARNING_TAGS.includes(rawWarn) ? rawWarn : '';
      const katingNote = cleanText(input.katingNote || '', 500);
      const r = await db.query(
        `INSERT INTO referat_files (id, room_id, department, hospital_id, title, storage_path, file_size_mb, author_opt_in, uploaded_by, doc_category, dpjp_name, period_label, warning_tag, kating_note, external_url)
         VALUES ($1, $2, $3, $4, $5, '', 0, TRUE, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id, room_id, department, hospital_id, title, file_size_mb, doc_category, dpjp_name, period_label, warning_tag, kating_note, external_url, created_at`,
        [randomUUID(), roomId, targetDept, targetHospitalId, title, u.id, docCategory, dpjpName, periodLabel, warningTag, katingNote, externalUrl]
      );
      return json(res, 201, { ok: true, referat: r.rows[0], message: 'Tautan arsip stase berhasil disimpan.' });
    }

    const patchRefMatch = subPath.match(/^\/referat\/([0-9a-f-]{36})$/i);
    if (patchRefMatch && method === 'PATCH') {
      const id = patchRefMatch[1];
      const cur = (await db.query('SELECT room_id, uploaded_by FROM referat_files WHERE id = $1 AND deleted_at IS NULL', [id])).rows[0];
      if (!cur) return fail(res, 404, 'Berkas arsip tidak ditemukan.');
      const mem = await getRoomMembership(db, cur.room_id, u.id);
      if (cur.uploaded_by !== u.id && !['chief', 'co_chief'].includes(mem?.role) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya pengunggah, Chief/Co-Chief, atau Admin yang dapat memperbarui tag catatan.');
      }
      const input = await body(req, 8_000);
      const rawWarn = input.warningTag !== undefined ? cleanText(input.warningTag, 40).toLowerCase() : null;
      const warningTag = rawWarn !== null && REFERAT_WARNING_TAGS.includes(rawWarn) ? rawWarn : null;
      const katingNote = input.katingNote !== undefined ? cleanText(input.katingNote, 500) : null;
      const dpjpName = input.dpjpName !== undefined ? cleanText(input.dpjpName, 120) : null;
      const rawCat = input.category !== undefined ? cleanText(input.category, 40).toLowerCase() : null;
      const docCategory = rawCat !== null && REFERAT_CATEGORIES.includes(rawCat) ? rawCat : null;
      const upd = await db.query(
        `UPDATE referat_files
            SET warning_tag = COALESCE($2, warning_tag),
                kating_note = COALESCE($3, kating_note),
                dpjp_name = COALESCE($4, dpjp_name),
                doc_category = COALESCE($5, doc_category)
          WHERE id = $1
          RETURNING id, title, doc_category, dpjp_name, warning_tag, kating_note`,
        [id, warningTag, katingNote, dpjpName, docCategory]
      );
      return json(res, 200, { ok: true, referat: upd.rows[0] });
    }

    if (subPath === '/referat/request' && method === 'POST') {
      if (!isVerified(u)) return fail(res, 403, 'Hanya akun Co-Ass terverifikasi yang dapat mengajukan Request Access referat.');
      const input = await body(req, 8_000);
      const referatId = String(input.referatId || input.referat_id || '');
      const requesterRoomId = String(input.requesterRoomId || input.requester_room_id || '');
      if (!isValidUuid(referatId) || !isValidUuid(requesterRoomId)) {
        return fail(res, 400, 'referatId dan requesterRoomId wajib valid.');
      }
      const mem = await getRoomMembership(db, requesterRoomId, u.id);
      if (!mem) return fail(res, 403, 'Kamu harus tergabung di room pemohon untuk mengajukan akses.');
      const r = await db.query(
        `INSERT INTO referat_access_requests (id, referat_id, requester_room_id, requested_by, status, updated_at)
         VALUES ($1, $2, $3, $4, 'pending', NOW())
         ON CONFLICT (referat_id, requester_room_id) DO UPDATE
           SET status = CASE WHEN referat_access_requests.status IN ('rejected', 'expired', 'revoked') THEN 'pending' ELSE referat_access_requests.status END,
               requested_by = EXCLUDED.requested_by,
               updated_at = NOW()
         RETURNING *`,
        [randomUUID(), referatId, requesterRoomId, u.id]
      );
      return json(res, 201, { ok: true, request: r.rows[0], message: 'Permintaan akses 1 kelompok berhasil dikirim ke Chief/Co-Chief pemilik.' });
    }

    const refReqMatch = subPath.match(/^\/referat\/request\/([0-9a-f-]{36})$/i);
    if (refReqMatch && method === 'PATCH') {
      const reqId = refReqMatch[1];
      const input = await body(req, 8_000);
      const action = String(input.status || input.action || '').toLowerCase();
      if (!['approved', 'rejected', 'revoked'].includes(action)) {
        return fail(res, 400, 'Status harus approved, rejected, atau revoked.');
      }
      const cur = await db.query(
        `SELECT rar.*, rf.room_id AS owner_room_id, sr.end_date AS req_end_date
           FROM referat_access_requests rar
           JOIN referat_files rf ON rf.id = rar.referat_id
           JOIN stase_rooms sr ON sr.id = rar.requester_room_id
          WHERE rar.id = $1`,
        [reqId]
      );
      const row = cur.rows[0];
      if (!row) return fail(res, 404, 'Permintaan akses tidak ditemukan.');
      const ownerMem = await getRoomMembership(db, row.owner_room_id, u.id);
      if ((!ownerMem || !['chief', 'co_chief'].includes(ownerMem.role)) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief atau Co-Chief pemilik arsip yang dapat menyetujui/mencabut akses.');
      }
      let expiresAt = null;
      if (action === 'approved') {
        const endMs = row.req_end_date ? Date.parse(`${String(row.req_end_date).slice(0, 10)}T23:59:59Z`) : 0;
        expiresAt = new Date(Math.max(endMs, Date.now() + 30 * 86_400_000)).toISOString();
      }
      const upd = await db.query(
        `UPDATE referat_access_requests
            SET status = $2,
                approved_by = $3,
                expires_at = COALESCE($4::timestamptz, expires_at),
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [reqId, action, u.id, expiresAt]
      );
      return json(res, 200, { ok: true, request: upd.rows[0] });
    }

    const refStreamMatch = subPath.match(/^\/referat\/([0-9a-f-]{36})\/stream$/i);
    if (refStreamMatch && (method === 'GET' || method === 'HEAD')) {
      const refId = refStreamMatch[1];
      const r = await db.query(
        `SELECT rf.id, rf.room_id, rf.title, rf.storage_path,
                EXISTS(SELECT 1 FROM room_members rm WHERE rm.room_id = rf.room_id AND rm.user_id = $2) AS is_owner,
                EXISTS(
                  SELECT 1 FROM referat_access_requests rar
                  JOIN room_members rm2 ON rm2.room_id = rar.requester_room_id AND rm2.user_id = $2
                  WHERE rar.referat_id = rf.id AND rar.status = 'approved' AND (rar.expires_at IS NULL OR rar.expires_at > NOW())
                ) AS is_approved
           FROM referat_files rf
          WHERE rf.id = $1 AND rf.deleted_at IS NULL`,
        [refId, u.id]
      );
      const file = r.rows[0];
      if (!file) return fail(res, 404, 'File referat tidak ditemukan.');
      if (!file.is_owner && !file.is_approved && u.role !== 'admin') {
        return fail(res, 403, 'Akses referat belum disetujui atau masa akses kelompok telah berakhir.');
      }
      const fullPath = resolve(file.storage_path);
      if (!fullPath.startsWith(referatDir + sep)) return fail(res, 403, 'Path file tidak valid.');
      let st;
      try { st = await stat(fullPath); } catch { return fail(res, 404, 'Berkas PDF tidak ditemukan di storage.'); }

      const rng = parseRange(req.headers?.range, st.size);
      if (rng?.invalid) {
        res.writeHead(416, { 'Content-Range': `bytes */${st.size}` });
        return res.end();
      }
      const baseHdrs = {
        'Content-Type': 'application/pdf',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, no-store, no-transform',
        'X-Content-Type-Options': 'nosniff',
        'X-Accel-Buffering': 'no',
        'Content-Disposition': 'inline'
      };
      if (rng) {
        res.writeHead(206, { ...baseHdrs, 'Content-Range': `bytes ${rng.start}-${rng.end}/${st.size}`, 'Content-Length': rng.end - rng.start + 1 });
        if (method === 'HEAD') return res.end();
        createReadStream(fullPath, { start: rng.start, end: rng.end }).pipe(res);
        return;
      }
      res.writeHead(200, { ...baseHdrs, 'Content-Length': st.size });
      if (method === 'HEAD') return res.end();
      createReadStream(fullPath).pipe(res);
      return;
    }

    // ── 9. JAGASYNC: SCHEDULE GENERATOR, HOLIDAYS, & ATOMIC 1/2-WAY SWAP ───
    if (subPath === '/jaga' && method === 'GET') {
      const roomId = sp.get('roomId') || '';
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Kamu bukan anggota room ini.');
      const [schedRes, holRes, swapRes, memRes] = await Promise.all([
        db.query(
          `SELECT js.*, u.name AS assigned_name, u.username AS assigned_username
             FROM jaga_schedules js
             JOIN users u ON u.id = js.assigned_user_id
            WHERE js.room_id = $1
            ORDER BY js.shift_date ASC, js.post_name ASC`,
          [roomId]
        ),
        db.query('SELECT holiday_date, label FROM jaga_holidays WHERE room_id = $1 ORDER BY holiday_date ASC', [roomId]),
        db.query(
          `SELECT sr.*,
                  s1.shift_date AS source_date, s1.post_name AS source_post,
                  s2.shift_date AS target_date, s2.post_name AS target_post,
                  ru.name AS requester_name, tu.name AS target_name
             FROM jaga_swap_requests sr
             JOIN jaga_schedules s1 ON s1.id = sr.schedule_id
             LEFT JOIN jaga_schedules s2 ON s2.id = sr.target_schedule_id
             JOIN users ru ON ru.id = sr.requester_id
             JOIN users tu ON tu.id = sr.target_user_id
            WHERE s1.room_id = $1
            ORDER BY CASE sr.status WHEN 'pending' THEN 0 ELSE 1 END, sr.created_at DESC
            LIMIT 80`,
          [roomId]
        ),
        db.query(
          `SELECT rm.user_id, rm.role, u.name, u.username FROM room_members rm JOIN users u ON u.id = rm.user_id WHERE rm.room_id = $1 ORDER BY u.name ASC`,
          [roomId]
        )
      ]);
      return json(res, 200, {
        ok: true,
        myRole: mem?.role || 'member',
        schedules: schedRes.rows,
        holidays: holRes.rows,
        swaps: swapRes.rows,
        members: memRes.rows
      });
    }

    if (subPath === '/jaga/ics' && method === 'GET') {
      const roomId = sp.get('roomId') || '';
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Akses ditolak.');
      const r = await db.query(
        `SELECT js.*, u.name AS assigned_name, u.username AS assigned_username
           FROM jaga_schedules js JOIN users u ON u.id = js.assigned_user_id
          WHERE js.room_id = $1 ORDER BY js.shift_date ASC`,
        [roomId]
      );
      const ics = buildJagaIcs(r.rows, `JagaSync ${mem.department} (${mem.period_label})`);
      res.writeHead(200, {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="JagaSync-${mem.department.replace(/\W+/g, '_')}.ics"`,
        'Cache-Control': 'private, no-store'
      });
      return res.end(ics);
    }

    if (subPath === '/jaga/holidays' && method === 'POST') {
      const input = await body(req, 16_000);
      const roomId = String(input.roomId || '');
      const holidayDate = String(input.holidayDate || '').slice(0, 10);
      const label = cleanText(input.label || 'Tanggal Merah', 100);
      if (!isValidUuid(roomId) || !/^\d{4}-\d{2}-\d{2}$/.test(holidayDate)) return fail(res, 400, 'Tanggal libur tidak valid.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || !['chief', 'co_chief'].includes(mem.role)) && u.role !== 'admin') return fail(res, 403, 'Hanya Chief/Co-Chief yang dapat mengatur tanggal merah.');
      if (input.remove) {
        await db.query('DELETE FROM jaga_holidays WHERE room_id=$1 AND holiday_date=$2', [roomId, holidayDate]);
        return json(res, 200, { ok: true, removed: true });
      }
      await db.query(
        `INSERT INTO jaga_holidays (room_id, holiday_date, label) VALUES ($1, $2, $3)
         ON CONFLICT (room_id, holiday_date) DO UPDATE SET label = EXCLUDED.label`,
        [roomId, holidayDate, label]
      );
      return json(res, 201, { ok: true });
    }

    if (subPath === '/jaga/generate' && method === 'POST') {
      const input = await body(req, 32_000);
      const roomId = String(input.roomId || '');
      const startDate = String(input.startDate || '').slice(0, 10);
      const endDate = String(input.endDate || '').slice(0, 10);
      const posts = Array.isArray(input.posts) && input.posts.length ? input.posts : ['Jaga Malam'];
      const lockPast = input.lockPast !== false;
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib valid.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || !['chief', 'co_chief'].includes(mem.role)) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief atau Co-Chief yang dapat membuat/menghitung ulang jadwal jaga.');
      }

      const client = await db.connect();
      try {
        await client.query('BEGIN');
        if (lockPast) {
          await client.query(
            `UPDATE jaga_schedules SET is_locked = TRUE WHERE room_id = $1 AND shift_date < CURRENT_DATE`,
            [roomId]
          );
        }
        const [memRes, holRes, lockedRes] = await Promise.all([
          client.query('SELECT user_id FROM room_members WHERE room_id = $1 ORDER BY joined_at ASC', [roomId]),
          client.query('SELECT holiday_date FROM jaga_holidays WHERE room_id = $1', [roomId]),
          client.query('SELECT shift_date, post_name, assigned_user_id FROM jaga_schedules WHERE room_id = $1 AND is_locked = TRUE', [roomId])
        ]);
        const memberIds = (Array.isArray(input.memberIds) && input.memberIds.length)
          ? input.memberIds.filter(id => memRes.rows.some(r => r.user_id === id))
          : memRes.rows.map(r => r.user_id);

        const plan = generateJagaSchedule({
          startDate,
          endDate,
          members: memberIds,
          posts,
          holidays: holRes.rows.map(r => new Date(r.holiday_date).toISOString().slice(0, 10)),
          lockedSchedules: lockedRes.rows.map(r => ({
            shiftDate: new Date(r.shift_date).toISOString().slice(0, 10),
            postName: r.post_name,
            assignedUserId: r.assigned_user_id
          }))
        });
        if (plan.error) {
          await client.query('ROLLBACK');
          return fail(res, 400, plan.error);
        }
        await client.query('DELETE FROM jaga_schedules WHERE room_id = $1 AND is_locked = FALSE', [roomId]);
        for (const s of plan.schedules) {
          if (s.isLocked) continue;
          await client.query(
            `INSERT INTO jaga_schedules (id, room_id, shift_date, post_name, assigned_user_id, is_locked)
             VALUES ($1, $2, $3, $4, $5, FALSE)`,
            [randomUUID(), roomId, s.shiftDate, s.postName, s.assignedUserId]
          );
        }
        await client.query('COMMIT');
        return json(res, 200, { ok: true, count: plan.schedules.length, summary: plan.summary });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    if (subPath === '/jaga/swap' && method === 'POST') {
      const input = await body(req, 8_000);
      const scheduleId = String(input.scheduleId || '');
      const targetScheduleId = input.targetScheduleId ? String(input.targetScheduleId) : null;
      const targetUserId = String(input.targetUserId || '');
      if (!isValidUuid(scheduleId) || !isValidUuid(targetUserId)) {
        return fail(res, 400, 'Jadwal asal dan anggota tujuan wajib dipilih.');
      }
      if (targetScheduleId && !isValidUuid(targetScheduleId)) return fail(res, 400, 'targetScheduleId tidak valid.');
      const s1 = (await db.query('SELECT * FROM jaga_schedules WHERE id = $1', [scheduleId])).rows[0];
      if (!s1) return fail(res, 404, 'Jadwal jaga asal tidak ditemukan.');
      if (s1.assigned_user_id !== u.id && u.role !== 'admin') return fail(res, 403, 'Hanya pemilik jadwal yang bisa mengajukan oper/tukar.');
      if (s1.is_locked) return fail(res, 409, 'Jadwal yang sudah dikunci tidak dapat ditukar.');
      if (targetUserId === u.id) return fail(res, 400, 'Tidak bisa tukar jaga dengan diri sendiri.');
      if (targetScheduleId) {
        const s2 = (await db.query('SELECT * FROM jaga_schedules WHERE id = $1', [targetScheduleId])).rows[0];
        if (!s2 || s2.room_id !== s1.room_id || s2.assigned_user_id !== targetUserId) {
          return fail(res, 400, 'Jadwal tujuan tidak cocok dengan anggota yang dipilih.');
        }
        if (s2.is_locked) return fail(res, 409, 'Jadwal tujuan sudah dikunci.');
      }
      const r = await db.query(
        `INSERT INTO jaga_swap_requests (id, schedule_id, target_schedule_id, requester_id, target_user_id, status)
         VALUES ($1, $2, $3, $4, $5, 'pending')
         RETURNING *`,
        [randomUUID(), scheduleId, targetScheduleId, u.id, targetUserId]
      );
      return json(res, 201, { ok: true, swap: r.rows[0] });
    }

    const swapActionMatch = subPath.match(/^\/jaga\/swap\/([0-9a-f-]{36})$/i);
    if (swapActionMatch && method === 'PATCH') {
      const swapId = swapActionMatch[1];
      const input = await body(req, 8_000);
      const decision = String(input.status || input.decision || '').toLowerCase();
      if (!['accepted', 'rejected', 'cancelled'].includes(decision)) {
        return fail(res, 400, 'Keputusan harus accepted, rejected, atau cancelled.');
      }
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const reqRow = (await client.query(
          'SELECT * FROM jaga_swap_requests WHERE id = $1 FOR UPDATE',
          [swapId]
        )).rows[0];
        if (!reqRow) { await client.query('ROLLBACK'); return fail(res, 404, 'Permintaan tukar jaga tidak ditemukan.'); }
        if (reqRow.status !== 'pending') { await client.query('ROLLBACK'); return fail(res, 409, 'Permintaan tukar jaga sudah diproses sebelumnya.'); }

        if (decision === 'cancelled') {
          if (reqRow.requester_id !== u.id && u.role !== 'admin') { await client.query('ROLLBACK'); return fail(res, 403, 'Hanya pemohon yang dapat membatalkan.'); }
          await client.query(`UPDATE jaga_swap_requests SET status = 'cancelled' WHERE id = $1`, [swapId]);
          await client.query('COMMIT');
          return json(res, 200, { ok: true, status: 'cancelled' });
        }

        if (reqRow.target_user_id !== u.id && u.role !== 'admin') {
          await client.query('ROLLBACK');
          return fail(res, 403, 'Hanya rekan tujuan yang dapat menerima/menolak permintaan tukar jaga.');
        }
        if (decision === 'rejected') {
          await client.query(`UPDATE jaga_swap_requests SET status = 'rejected' WHERE id = $1`, [swapId]);
          await client.query('COMMIT');
          return json(res, 200, { ok: true, status: 'rejected' });
        }

        // ACCEPT: Lock involved schedule rows in deterministic ORDER BY id ASC to prevent deadlocks & double-swaps
        const lockIds = reqRow.target_schedule_id
          ? [reqRow.schedule_id, reqRow.target_schedule_id].sort()
          : [reqRow.schedule_id];
        const locked = (await client.query(
          `SELECT * FROM jaga_schedules WHERE id = ANY($1::uuid[]) ORDER BY id ASC FOR UPDATE`,
          [lockIds]
        )).rows;
        const s1 = locked.find(x => x.id === reqRow.schedule_id);
        const s2 = reqRow.target_schedule_id ? locked.find(x => x.id === reqRow.target_schedule_id) : null;
        if (!s1 || s1.is_locked || s1.assigned_user_id !== reqRow.requester_id) {
          await client.query(`UPDATE jaga_swap_requests SET status = 'cancelled' WHERE id = $1`, [swapId]);
          await client.query('COMMIT');
          return fail(res, 409, 'Jadwal asal sudah berubah atau terkunci; permintaan otomatis dibatalkan.');
        }
        if (reqRow.target_schedule_id && (!s2 || s2.is_locked || s2.assigned_user_id !== reqRow.target_user_id)) {
          await client.query(`UPDATE jaga_swap_requests SET status = 'cancelled' WHERE id = $1`, [swapId]);
          await client.query('COMMIT');
          return fail(res, 409, 'Jadwal tujuan sudah berubah atau terkunci; permintaan otomatis dibatalkan.');
        }

        if (s2) {
          // 2-way swap
          await client.query('UPDATE jaga_schedules SET assigned_user_id = $2 WHERE id = $1', [s1.id, reqRow.target_user_id]);
          await client.query('UPDATE jaga_schedules SET assigned_user_id = $2 WHERE id = $1', [s2.id, reqRow.requester_id]);
        } else {
          // 1-way oper shift
          await client.query('UPDATE jaga_schedules SET assigned_user_id = $2 WHERE id = $1', [s1.id, reqRow.target_user_id]);
        }

        await client.query(`UPDATE jaga_swap_requests SET status = 'accepted' WHERE id = $1`, [swapId]);
        // Auto-cancel all sibling pending requests touching either schedule
        await client.query(
          `UPDATE jaga_swap_requests
              SET status = 'cancelled'
            WHERE id <> $1
              AND status = 'pending'
              AND (schedule_id = ANY($2::uuid[]) OR target_schedule_id = ANY($2::uuid[]))`,
          [swapId, lockIds]
        );
        await client.query('COMMIT');
        return json(res, 200, { ok: true, status: 'accepted', message: s2 ? 'Tukar jaga 2 arah berhasil dieksekusi!' : 'Oper jaga berhasil dieksekusi!' });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    // ── 10. DELETE / LEAVE ENDPOINTS (User Error Recovery Across All Modules) ──
    const delRoomMatch = subPath.match(/^\/rooms\/([0-9a-f-]{36})$/i);
    if (delRoomMatch && method === 'DELETE') {
      const roomId = delRoomMatch[1];
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || mem.role !== 'chief') && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief atau Admin yang dapat menghapus Room Stase.');
      }
      await db.query('DELETE FROM stase_rooms WHERE id = $1', [roomId]);
      return json(res, 200, { ok: true, message: 'Room Stase berhasil dihapus.' });
    }

    const leaveRoomMatch = subPath.match(/^\/rooms\/([0-9a-f-]{36})\/leave$/i);
    if (leaveRoomMatch && method === 'POST') {
      const roomId = leaveRoomMatch[1];
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem) return fail(res, 404, 'Kamu bukan anggota room ini.');
      if (mem.role === 'chief') {
        return fail(res, 409, 'Chief tidak bisa keluar langsung. Transfer Chief ke anggota lain dulu atau hapus Room.');
      }
      await db.query('DELETE FROM room_members WHERE room_id = $1 AND user_id = $2', [roomId, u.id]);
      return json(res, 200, { ok: true, message: 'Berhasil keluar dari Room Stase.' });
    }

    const delMemberMatch = subPath.match(/^\/rooms\/([0-9a-f-]{36})\/members\/([0-9a-f-]{36})$/i);
    if (delMemberMatch && method === 'DELETE') {
      const [, roomId, targetUid] = delMemberMatch;
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || !['chief', 'co_chief'].includes(mem.role)) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief/Co-Chief yang dapat mengeluarkan anggota.');
      }
      if (targetUid === u.id) return fail(res, 400, 'Gunakan tombol Keluar Room untuk diri sendiri.');
      const targetMem = await getRoomMembership(db, roomId, targetUid);
      if (targetMem?.role === 'chief') return fail(res, 409, 'Tidak dapat mengeluarkan Chief.');
      await db.query('DELETE FROM room_members WHERE room_id = $1 AND user_id = $2', [roomId, targetUid]);
      return json(res, 200, { ok: true, message: 'Anggota dikeluarkan dari Room.' });
    }

    const delSkdiMatch = subPath.match(/^\/skdi\/([0-9a-f-]{36})$/i);
    if (delSkdiMatch && method === 'DELETE') {
      const id = delSkdiMatch[1];
      await db.query('DELETE FROM skdi_logs WHERE (id = $1 OR client_mutation_id = $1) AND user_id = $2', [id, u.id]);
      return json(res, 200, { ok: true });
    }

    const delHandoverMatch = subPath.match(/^\/handover\/([0-9a-f-]{36})$/i);
    if (delHandoverMatch && method === 'DELETE') {
      const id = delHandoverMatch[1];
      const roomId = sp.get('roomId') || '';
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Akses ditolak.');
      await db.query('DELETE FROM handover_notes WHERE (id = $1 OR client_mutation_id = $1) AND room_id = $2', [id, roomId]);
      return json(res, 200, { ok: true });
    }

    const delRadarMatch = subPath.match(/^\/radar\/([0-9a-f-]{36})$/i);
    if (delRadarMatch && method === 'DELETE') {
      const id = delRadarMatch[1];
      const cur = (await db.query('SELECT created_by, room_id FROM case_radar_posts WHERE id = $1', [id])).rows[0];
      if (!cur) return fail(res, 404, 'Radar kasus tidak ditemukan.');
      const mem = await getRoomMembership(db, cur.room_id, u.id);
      if (cur.created_by !== u.id && !['chief', 'co_chief'].includes(mem?.role) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya pembuat atau Chief yang dapat menghapus radar kasus.');
      }
      await db.query('DELETE FROM case_radar_posts WHERE id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    const delProtapMatch = subPath.match(/^\/protap\/([0-9a-f-]{36})$/i);
    if (delProtapMatch && method === 'DELETE') {
      const id = delProtapMatch[1];
      const cur = (await db.query('SELECT created_by FROM shared_protap_notes WHERE id = $1', [id])).rows[0];
      if (!cur) return fail(res, 404, 'Protap tidak ditemukan.');
      if (cur.created_by !== u.id && u.role !== 'admin') {
        return fail(res, 403, 'Hanya penulis atau Admin yang dapat menghapus catatan protap.');
      }
      await db.query('DELETE FROM shared_protap_notes WHERE id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    const delAppraiseMatch = subPath.match(/^\/appraise\/([0-9a-f-]{36})$/i);
    if (delAppraiseMatch && method === 'DELETE') {
      const id = delAppraiseMatch[1];
      await db.query('DELETE FROM appraise_notes WHERE id = $1 AND (user_id = $2 OR $3 = TRUE)', [id, u.id, u.role === 'admin']);
      return json(res, 200, { ok: true });
    }

    const delExaminerMatch = subPath.match(/^\/examiner-qa\/([0-9a-f-]{36})$/i);
    if (delExaminerMatch && method === 'DELETE') {
      const id = delExaminerMatch[1];
      await db.query('DELETE FROM examiner_questions WHERE id = $1 AND (created_by = $2 OR $3 = TRUE)', [id, u.id, u.role === 'admin']);
      return json(res, 200, { ok: true });
    }

    const delReferatMatch = subPath.match(/^\/referat\/([0-9a-f-]{36})$/i);
    if (delReferatMatch && method === 'DELETE') {
      const id = delReferatMatch[1];
      const cur = (await db.query('SELECT room_id, uploaded_by, storage_path FROM referat_files WHERE id = $1', [id])).rows[0];
      if (!cur) return fail(res, 404, 'Referat tidak ditemukan.');
      const mem = await getRoomMembership(db, cur.room_id, u.id);
      if (cur.uploaded_by !== u.id && !['chief', 'co_chief'].includes(mem?.role) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya pengunggah atau Chief/Co-Chief yang dapat menghapus Referat.');
      }
      await db.query('DELETE FROM referat_files WHERE id = $1', [id]);
      if (cur.storage_path) {
        const full = resolve(cur.storage_path);
        if (full.startsWith(referatDir + sep)) { try { await unlink(full); } catch {} }
      }
      return json(res, 200, { ok: true });
    }

    if (subPath === '/jaga' && method === 'DELETE') {
      const roomId = sp.get('roomId') || '';
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if ((!mem || !['chief', 'co_chief'].includes(mem.role)) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief/Co-Chief yang dapat mereset jadwal jaga.');
      }
      await db.query('DELETE FROM jaga_schedules WHERE room_id = $1 AND is_locked = FALSE', [roomId]);
      return json(res, 200, { ok: true, message: 'Jadwal yang belum terkunci berhasil dihapus.' });
    }

    // ── 11. BUKU APLUSAN RS & PROFIL DPJP ──────────────────────────────────
    if (subPath === '/aplus' && method === 'GET') {
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || 0));
      const department = cleanText(sp.get('department') || '', 50);
      if (!hospitalId || !department) return fail(res, 400, 'hospitalId dan department wajib diisi.');
      const [guideRes, dpjpRes] = await Promise.all([
        db.query(
          `SELECT g.*, u.name AS updated_by_name
             FROM aplus_guides g
             LEFT JOIN users u ON u.id = g.updated_by
            WHERE g.hospital_id = $1 AND g.department = $2
            LIMIT 1`,
          [hospitalId, department]
        ),
        db.query(
          `SELECT p.*, u.name AS author_name
             FROM aplus_dpjp_profiles p
             LEFT JOIN users u ON u.id = p.created_by
            WHERE p.hospital_id = $1 AND p.department = $2
            ORDER BY p.doctor_name ASC`,
          [hospitalId, department]
        )
      ]);
      return json(res, 200, { ok: true, guide: guideRes.rows[0] || null, dpjpProfiles: dpjpRes.rows });
    }

    if (subPath === '/aplus/guide' && (method === 'PUT' || method === 'POST')) {
      const input = await body(req, 32_000);
      const hospitalId = Math.trunc(Number(input.hospitalId || input.hospital_id || 0));
      const department = cleanText(input.department || '', 50);
      if (!hospitalId || !department) return fail(res, 400, 'RS dan stase wajib dipilih.');
      const day1Checklist = Array.isArray(input.day1Checklist)
        ? input.day1Checklist.map(x => cleanText(x, 200)).filter(Boolean).slice(0, 30)
        : [];
      const logisticsNotes = cleanText(input.logisticsNotes || '', 4000);
      const pjjNotes = cleanText(input.pjjNotes || '', 4000);
      const updatedPeriod = cleanText(input.updatedPeriod || '', 60);
      const ethics = checkAplusanEthics(`${day1Checklist.join(' ')} ${logisticsNotes} ${pjjNotes}`);
      if (!ethics.safe) return fail(res, 422, ethics.warnings[0]);
      const r = await db.query(
        `INSERT INTO aplus_guides (id, hospital_id, department, day1_checklist, logistics_notes, pjj_notes, updated_period, updated_by, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, NOW())
         ON CONFLICT (hospital_id, department) DO UPDATE
           SET day1_checklist = EXCLUDED.day1_checklist,
               logistics_notes = EXCLUDED.logistics_notes,
               pjj_notes = EXCLUDED.pjj_notes,
               updated_period = EXCLUDED.updated_period,
               updated_by = EXCLUDED.updated_by,
               updated_at = NOW()
         RETURNING *`,
        [randomUUID(), hospitalId, department, JSON.stringify(day1Checklist), logisticsNotes, pjjNotes, updatedPeriod, u.id]
      );
      return json(res, 200, { ok: true, guide: r.rows[0] });
    }

    if (subPath === '/aplus/dpjp' && method === 'POST') {
      const input = await body(req, 32_000);
      const hospitalId = Math.trunc(Number(input.hospitalId || input.hospital_id || 0));
      const department = cleanText(input.department || '', 50);
      const doctorName = cleanText(input.doctorName || input.doctor_name || '', 140);
      if (!hospitalId || !department || doctorName.length < 3) {
        return fail(res, 400, 'RS, stase, dan nama DPJP (min 3 karakter) wajib diisi.');
      }
      const roleType = ['pembimbing', 'penguji', 'keduanya', 'pjj'].includes(String(input.roleType || ''))
        ? String(input.roleType) : 'keduanya';
      const poliSchedule = cleanText(input.poliSchedule || '', 500);
      const poliQuota = Math.max(0, Math.min(30, Math.trunc(Number(input.poliQuota ?? 2))));
      const guidanceStyle = cleanText(input.guidanceStyle || '', 1500);
      const requiredTasks = Array.isArray(input.requiredTasks)
        ? input.requiredTasks.map(x => cleanText(x, 60)).filter(Boolean).slice(0, 15)
        : [];
      const submissionFormat = cleanText(input.submissionFormat || '', 120);
      const examMechanism = cleanText(input.examMechanism || '', 2000);
      const examLocation = cleanText(input.examLocation || '', 140);
      const tips = cleanText(input.tips || '', 2000);
      const lastVerifiedPeriod = cleanText(input.lastVerifiedPeriod || '', 60);
      const ethics = checkAplusanEthics(`${poliSchedule} ${guidanceStyle} ${examMechanism} ${tips}`);
      if (!ethics.safe) return fail(res, 422, ethics.warnings[0]);

      const editId = isValidUuid(input.id) ? input.id : null;
      if (editId) {
        const upd = await db.query(
          `UPDATE aplus_dpjp_profiles
              SET doctor_name=$2, role_type=$3, poli_schedule=$4, poli_quota=$5, guidance_style=$6,
                  required_tasks=$7::jsonb, submission_format=$8, exam_mechanism=$9, exam_location=$10,
                  tips=$11, last_verified_period=$12, updated_at=NOW()
            WHERE id=$1
            RETURNING *`,
          [editId, doctorName, roleType, poliSchedule, poliQuota, guidanceStyle, JSON.stringify(requiredTasks), submissionFormat, examMechanism, examLocation, tips, lastVerifiedPeriod]
        );
        if (upd.rowCount) return json(res, 200, { ok: true, profile: upd.rows[0] });
      }
      const r = await db.query(
        `INSERT INTO aplus_dpjp_profiles (id, hospital_id, department, doctor_name, role_type, poli_schedule, poli_quota, guidance_style, required_tasks, submission_format, exam_mechanism, exam_location, tips, last_verified_period, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, $13, $14, $15)
         RETURNING *`,
        [randomUUID(), hospitalId, department, doctorName, roleType, poliSchedule, poliQuota, guidanceStyle, JSON.stringify(requiredTasks), submissionFormat, examMechanism, examLocation, tips, lastVerifiedPeriod, u.id]
      );
      return json(res, 201, { ok: true, profile: r.rows[0] });
    }

    const delDpjpMatch = subPath.match(/^\/aplus\/dpjp\/([0-9a-f-]{36})$/i);
    if (delDpjpMatch && method === 'DELETE') {
      const id = delDpjpMatch[1];
      await db.query('DELETE FROM aplus_dpjp_profiles WHERE id = $1 AND (created_by = $2 OR $3 = TRUE)', [id, u.id, u.role === 'admin']);
      return json(res, 200, { ok: true });
    }

    // ── 12. LAPJAG KOLABORATIF + TEMPLATE STATUS KLINIS PER STASE ──────────
    if (subPath === '/lapjag' && method === 'GET') {
      const hospitalId = Math.trunc(Number(sp.get('hospitalId') || 0));
      const department = cleanText(sp.get('department') || '', 50);
      const roomId = isValidUuid(sp.get('roomId')) ? sp.get('roomId') : '';
      const params = [];
      let where = 'l.deleted_at IS NULL';
      if (hospitalId > 0) { params.push(hospitalId); where += ` AND l.hospital_id = $${params.length}`; }
      if (department) { params.push(department); where += ` AND l.department = $${params.length}`; }
      if (roomId && !hospitalId) { params.push(roomId); where += ` AND l.room_id = $${params.length}`; }
      const r = await db.query(
        `SELECT l.*, h.name AS hospital_name, u.name AS author_name
           FROM lapjag_entries l
           JOIN hospitals h ON h.id = l.hospital_id
           JOIN users u ON u.id = l.created_by
          WHERE ${where}
          ORDER BY l.entry_date DESC, l.created_at DESC
          LIMIT 100`,
        params
      );
      return json(res, 200, { ok: true, entries: r.rows });
    }

    if (subPath === '/lapjag' && method === 'POST') {
      const input = await body(req, 64_000);
      const hospitalId = Math.trunc(Number(input.hospitalId || input.hospital_id || 0));
      const roomId = isValidUuid(input.roomId) ? input.roomId : null;
      const department = cleanText(input.department || 'IPD', 50);
      const universityTag = cleanText(input.universityTag || 'YARSI', 40);
      const periodLabel = cleanText(input.periodLabel || '', 60);
      const entryDate = /^\d{4}-\d{2}-\d{2}$/.test(String(input.entryDate || ''))
        ? String(input.entryDate).slice(0, 10)
        : new Date().toISOString().slice(0, 10);
      const rawPatient = cleanText(input.patientCode || '', 80);
      if (!hospitalId || rawPatient.length < 2) {
        return fail(res, 400, 'RS dan kode/inisial pasien wajib diisi.');
      }
      const patientCode = autoAnonymizePatientText(rawPatient);
      const templateType = LAPJAG_TEMPLATES.includes(String(input.templateType || ''))
        ? String(input.templateType)
        : (department.toLowerCase().includes('psikiatri') || department.toLowerCase().includes('jiwa') ? 'psikiatri' : 'umum');
      const sanitizeObj = obj => {
        const out = {};
        if (!obj || typeof obj !== 'object') return out;
        for (const [k, v] of Object.entries(obj)) {
          out[cleanText(k, 40)] = autoAnonymizePatientText(cleanText(v, 3000));
        }
        return out;
      };
      const subj = sanitizeObj(input.subjective);
      const obj = sanitizeObj(input.objective);
      const assess = sanitizeObj(input.assessment);
      const plan = sanitizeObj(input.planning);
      const pptUrl = cleanText(input.pptUrl || '', 500);
      if (pptUrl && !/^https:\/\//i.test(pptUrl)) {
        return fail(res, 400, 'Link PPT Lapjag harus menggunakan tautan HTTPS yang valid.');
      }
      const r = await db.query(
        `INSERT INTO lapjag_entries (id, room_id, hospital_id, department, university_tag, period_label, entry_date, patient_code, template_type, subjective_json, objective_json, assessment_json, planning_json, ppt_url, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15)
         RETURNING *`,
        [randomUUID(), roomId, hospitalId, department, universityTag, periodLabel, entryDate, patientCode, templateType, JSON.stringify(subj), JSON.stringify(obj), JSON.stringify(assess), JSON.stringify(plan), pptUrl, u.id]
      );
      return json(res, 201, { ok: true, entry: r.rows[0], anonymized: patientCode !== rawPatient });
    }

    const delLapjagMatch = subPath.match(/^\/lapjag\/([0-9a-f-]{36})$/i);
    if (delLapjagMatch && method === 'DELETE') {
      const id = delLapjagMatch[1];
      await db.query('DELETE FROM lapjag_entries WHERE id = $1 AND (created_by = $2 OR $3 = TRUE)', [id, u.id, u.role === 'admin']);
      return json(res, 200, { ok: true });
    }

    // ── 13. TASK & MILESTONE TRACKER STASE (MINGGU 1-4 + PR PENGUJI) ───────
    if (subPath === '/tasks' && method === 'GET') {
      const department = cleanText(sp.get('department') || '', 50);
      const params = [u.id];
      let where = 'user_id = $1';
      if (department) { params.push(department); where += ` AND department = $${params.length}`; }
      const r = await db.query(
        `SELECT * FROM stase_tasks WHERE ${where} ORDER BY week_target ASC, created_at ASC LIMIT 200`,
        params
      );
      return json(res, 200, { ok: true, tasks: r.rows });
    }

    if (subPath === '/tasks' && method === 'POST') {
      const input = await body(req, 32_000);
      const rawItems = Array.isArray(input.items) ? input.items.slice(0, 20) : [input];
      const created = [];
      for (const it of rawItems) {
        const title = cleanText(it.title || '', 200);
        const department = cleanText(it.department || input.department || 'IPD', 50);
        if (title.length < 2) continue;
        const roomId = isValidUuid(it.roomId || input.roomId) ? (it.roomId || input.roomId) : null;
        const taskType = cleanText(it.taskType || it.task_type || 'referat', 40);
        const dpjpName = cleanText(it.dpjpName || it.dpjp_name || '', 120);
        const weekTarget = Math.max(1, Math.min(12, Math.trunc(Number(it.weekTarget || it.week_target || 1))));
        const rawStatus = cleanText(it.status || 'belum', 30).toLowerCase();
        const status = TASK_STATUS_PIPELINE.includes(rawStatus) ? rawStatus : 'belum';
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(it.dueDate || '')) ? String(it.dueDate).slice(0, 10) : null;
        const notes = cleanText(it.notes || '', 1000);
        const r = await db.query(
          `INSERT INTO stase_tasks (id, user_id, room_id, department, task_type, title, dpjp_name, week_target, status, due_date, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
          [randomUUID(), u.id, roomId, department, taskType, title, dpjpName, weekTarget, status, dueDate, notes]
        );
        created.push(r.rows[0]);
      }
      if (!created.length) return fail(res, 400, 'Judul tugas wajib diisi.');
      return json(res, 201, { ok: true, task: created[0], tasks: created });
    }

    const patchTaskMatch = subPath.match(/^\/tasks\/([0-9a-f-]{36})$/i);
    if (patchTaskMatch && method === 'PATCH') {
      const id = patchTaskMatch[1];
      const input = await body(req, 16_000);
      const rawStatus = input.status !== undefined ? cleanText(input.status, 30).toLowerCase() : null;
      const status = rawStatus !== null && TASK_STATUS_PIPELINE.includes(rawStatus) ? rawStatus : null;
      const title = input.title !== undefined ? cleanText(input.title, 200) : null;
      const notes = input.notes !== undefined ? cleanText(input.notes, 1000) : null;
      const dpjpName = input.dpjpName !== undefined ? cleanText(input.dpjpName, 120) : null;
      const weekTarget = input.weekTarget !== undefined ? Math.max(1, Math.min(12, Math.trunc(Number(input.weekTarget) || 1))) : null;
      const dueDate = input.dueDate !== undefined ? (/^\d{4}-\d{2}-\d{2}$/.test(String(input.dueDate || '')) ? String(input.dueDate).slice(0, 10) : null) : undefined;
      const upd = await db.query(
        `UPDATE stase_tasks
            SET status = COALESCE($3, status),
                title = COALESCE($4, title),
                notes = COALESCE($5, notes),
                dpjp_name = COALESCE($6, dpjp_name),
                week_target = COALESCE($7, week_target),
                due_date = CASE WHEN $8::boolean THEN $9::date ELSE due_date END,
                updated_at = NOW()
          WHERE id = $1 AND user_id = $2
          RETURNING *`,
        [id, u.id, status, title, notes, dpjpName, weekTarget, dueDate !== undefined, dueDate || null]
      );
      if (!upd.rowCount) return fail(res, 404, 'Tugas tidak ditemukan.');
      return json(res, 200, { ok: true, task: upd.rows[0] });
    }

    const delTaskMatch = subPath.match(/^\/tasks\/([0-9a-f-]{36})$/i);
    if (delTaskMatch && method === 'DELETE') {
      const id = delTaskMatch[1];
      await db.query('DELETE FROM stase_tasks WHERE id = $1 AND user_id = $2', [id, u.id]);
      return json(res, 200, { ok: true });
    }

    // ── 14. MATRIKS JADWAL POLI & BANGSAL SENIN-SABTU + KUOTA ──────────────
    if (subPath === '/poli-roster' && method === 'GET') {
      const roomId = sp.get('roomId') || '';
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Akses ditolak.');
      const [rosterRes, dpjpRes] = await Promise.all([
        db.query(
          `SELECT * FROM poli_bangsal_roster WHERE room_id = $1 ORDER BY week_number ASC, member_name ASC, day_of_week ASC`,
          [roomId]
        ),
        mem
          ? db.query('SELECT doctor_name, poli_quota FROM aplus_dpjp_profiles WHERE hospital_id = $1 AND department = $2', [mem.hospital_id, mem.department])
          : Promise.resolve({ rows: [] })
      ]);
      const quotaMap = {};
      for (const d of dpjpRes.rows) {
        if (d.doctor_name) quotaMap[d.doctor_name.toLowerCase()] = Number(d.poli_quota || 2);
      }
      const conflicts = checkPoliQuotaConflicts(rosterRes.rows, quotaMap, 2);
      return json(res, 200, { ok: true, entries: rosterRes.rows, conflicts });
    }

    if (subPath === '/poli-roster' && method === 'POST') {
      const input = await body(req, 32_000);
      const roomId = String(input.roomId || '');
      if (!isValidUuid(roomId)) return fail(res, 400, 'roomId wajib diisi.');
      const mem = await getRoomMembership(db, roomId, u.id);
      if (!mem && u.role !== 'admin') return fail(res, 403, 'Kamu bukan anggota room ini.');
      const items = Array.isArray(input.entries) ? input.entries.slice(0, 60) : [input];
      const saved = [];
      for (const it of items) {
        const weekNumber = Math.max(0, Math.min(8, Math.trunc(Number(it.weekNumber ?? input.weekNumber ?? 0))));
        const dayOfWeek = Math.max(1, Math.min(6, Math.trunc(Number(it.dayOfWeek || 1))));
        const memberName = cleanText(it.memberName || input.memberName || u.name || u.username || 'Co-Ass', 100);
        const universityTag = cleanText(it.universityTag || input.universityTag || 'YARSI', 40);
        const rawAssign = cleanText(it.assignment || 'P', 20).toUpperCase();
        const assignment = POLI_ASSIGNMENTS.includes(rawAssign) ? rawAssign : 'P';
        const poliDpjp = cleanText(it.poliDpjp || input.poliDpjp || '', 120);
        const notes = cleanText(it.notes || '', 160);
        const targetUid = isValidUuid(it.userId) ? it.userId : (memberName === (u.name || '') ? u.id : null);
        // Replace existing slot for same member + week + day cleanly
        await db.query(
          `DELETE FROM poli_bangsal_roster WHERE room_id = $1 AND week_number = $2 AND day_of_week = $3 AND LOWER(member_name) = LOWER($4)`,
          [roomId, weekNumber, dayOfWeek, memberName]
        );
        const r = await db.query(
          `INSERT INTO poli_bangsal_roster (id, room_id, week_number, day_of_week, user_id, member_name, university_tag, assignment, poli_dpjp, notes, updated_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
          [randomUUID(), roomId, weekNumber, dayOfWeek, targetUid, memberName, universityTag, assignment, poliDpjp, notes, u.id]
        );
        saved.push(r.rows[0]);
      }
      return json(res, 201, { ok: true, entries: saved });
    }

    const delRosterMatch = subPath.match(/^\/poli-roster\/([0-9a-f-]{36})$/i);
    if (delRosterMatch && method === 'DELETE') {
      const id = delRosterMatch[1];
      const cur = (await db.query('SELECT room_id, user_id FROM poli_bangsal_roster WHERE id = $1', [id])).rows[0];
      if (!cur) return fail(res, 404, 'Slot jadwal tidak ditemukan.');
      const mem = await getRoomMembership(db, cur.room_id, u.id);
      if (cur.user_id !== u.id && !['chief', 'co_chief'].includes(mem?.role) && u.role !== 'admin') {
        return fail(res, 403, 'Hanya Chief/Co-Chief atau pemilik slot yang dapat menghapus.');
      }
      await db.query('DELETE FROM poli_bangsal_roster WHERE id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    // ── 15. JURNAL CLINICAL PEARLS ("1 KASUS 1 HARI" + SPACED RECALL) ──────
    if (subPath === '/pearls' && method === 'GET') {
      const department = cleanText(sp.get('department') || '', 50);
      const params = [u.id];
      let where = 'user_id = $1';
      if (department) { params.push(department); where += ` AND department = $${params.length}`; }
      const r = await db.query(
        `SELECT * FROM coass_clinical_pearls WHERE ${where} ORDER BY next_review_at ASC, created_at DESC LIMIT 200`,
        params
      );
      return json(res, 200, { ok: true, pearls: r.rows });
    }

    if (subPath === '/pearls' && method === 'POST') {
      const input = await body(req, 16_000);
      const department = cleanText(input.department || 'IPD', 50);
      const dpjpName = cleanText(input.dpjpName || input.dpjp_name || '', 120);
      const caseTopic = cleanText(input.caseTopic || input.case_topic || '', 160);
      const pearlText = autoAnonymizePatientText(cleanText(input.pearlText || input.pearl_text || '', 2000));
      if (caseTopic.length < 2 || pearlText.length < 5) {
        return fail(res, 400, 'Topik kasus dan poin pelajaran klinis wajib diisi.');
      }
      const sched = computeNextPearlReview(0);
      const r = await db.query(
        `INSERT INTO coass_clinical_pearls (id, user_id, department, dpjp_name, case_topic, pearl_text, review_stage, next_review_at)
         VALUES ($1, $2, $3, $4, $5, $6, 0, $7::timestamptz)
         RETURNING *`,
        [randomUUID(), u.id, department, dpjpName, caseTopic, pearlText, sched.nextReviewAt]
      );
      return json(res, 201, { ok: true, pearl: r.rows[0] });
    }

    const pearlReviewMatch = subPath.match(/^\/pearls\/([0-9a-f-]{36})\/review$/i);
    if (pearlReviewMatch && method === 'POST') {
      const id = pearlReviewMatch[1];
      const input = await body(req, 4_000);
      const remembered = input.remembered !== false;
      const cur = (await db.query('SELECT review_stage FROM coass_clinical_pearls WHERE id = $1 AND user_id = $2', [id, u.id])).rows[0];
      if (!cur) return fail(res, 404, 'Clinical pearl tidak ditemukan.');
      const nextStage = remembered ? Math.min(4, Number(cur.review_stage || 0) + 1) : 0;
      const sched = remembered
        ? computeNextPearlReview(nextStage)
        : { nextReviewAt: new Date(Date.now() + 86_400_000).toISOString(), intervalDays: 1 };
      const upd = await db.query(
        `UPDATE coass_clinical_pearls
            SET review_stage = $3,
                next_review_at = $4::timestamptz,
                last_reviewed_at = NOW(),
                updated_at = NOW()
          WHERE id = $1 AND user_id = $2
          RETURNING *`,
        [id, u.id, nextStage, sched.nextReviewAt]
      );
      return json(res, 200, { ok: true, pearl: upd.rows[0], intervalDays: sched.intervalDays });
    }

    const delPearlMatch = subPath.match(/^\/pearls\/([0-9a-f-]{36})$/i);
    if (delPearlMatch && method === 'DELETE') {
      const id = delPearlMatch[1];
      await db.query('DELETE FROM coass_clinical_pearls WHERE id = $1 AND user_id = $2', [id, u.id]);
      return json(res, 200, { ok: true });
    }

    // ── 16. PETA ROTASI 19 STASE (48 SKS ROADMAP + NILAI KOMPONEN & COUNTDOWN) ──
    if (subPath === '/rotations' && method === 'GET') {
      await ensureRotationGradeCols(db);
      const r = await db.query(
        `SELECT * FROM coass_rotations WHERE user_id = $1 ORDER BY updated_at DESC`,
        [u.id]
      );
      return json(res, 200, { ok: true, rotations: r.rows });
    }

    if (subPath === '/rotations' && (method === 'PUT' || method === 'POST')) {
      await ensureRotationGradeCols(db);
      const input = await body(req, 24_000);
      const department = cleanText(input.department || '', 50);
      const rawStatus = cleanText(input.status || 'upcoming', 20).toLowerCase();
      const status = ['upcoming', 'active', 'completed'].includes(rawStatus) ? rawStatus : 'upcoming';
      const hospitalName = cleanText(input.hospitalName || input.hospital_name || '', 140);
      const startDate = /^\d{4}-\d{2}-\d{2}$/.test(String(input.startDate || '')) ? String(input.startDate).slice(0, 10) : null;
      const examDate = /^\d{4}-\d{2}-\d{2}$/.test(String(input.examDate || '')) ? String(input.examDate).slice(0, 10) : null;
      const examTitle = cleanText(input.examTitle || input.exam_title || '', 100);
      const rawTarget = cleanText(input.targetGrade || input.target_grade || 'A', 4).toUpperCase();
      const targetGrade = ['A', 'AB', 'B', 'BC', 'C'].includes(rawTarget) ? rawTarget : 'A';
      const componentGrades = cleanComponentGrades(input.componentGrades || input.component_grades || []);
      const computed = computeWeightedGrade(componentGrades);
      const manualGrade = cleanText(input.grade || '', 20);
      const grade = manualGrade || (computed ? `${computed.letter} (${computed.score})` : '');
      const reflection = cleanText(input.reflection || '', 1000);
      if (!department) return fail(res, 400, 'Nama stase wajib diisi.');
      const r = await db.query(
        `INSERT INTO coass_rotations (id, user_id, department, status, hospital_name, start_date, exam_date, exam_title, target_grade, component_grades, grade, reflection, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, NOW())
         ON CONFLICT (user_id, department) DO UPDATE
           SET status = EXCLUDED.status,
               hospital_name = EXCLUDED.hospital_name,
               start_date = EXCLUDED.start_date,
               exam_date = EXCLUDED.exam_date,
               exam_title = EXCLUDED.exam_title,
               target_grade = EXCLUDED.target_grade,
               component_grades = EXCLUDED.component_grades,
               grade = EXCLUDED.grade,
               reflection = EXCLUDED.reflection,
               updated_at = NOW()
         RETURNING *`,
        [randomUUID(), u.id, department, status, hospitalName, startDate, examDate, examTitle, targetGrade, JSON.stringify(componentGrades), grade, reflection]
      );
      return json(res, 200, { ok: true, rotation: r.rows[0], computedGrade: computed });
    }

    if (subPath === '/rotations' && method === 'DELETE') {
      await ensureRotationGradeCols(db);
      const qDept = cleanText(url.searchParams.get('department') || '', 50);
      if (qDept) {
        const r = await db.query(
          `DELETE FROM coass_rotations WHERE user_id = $1 AND LOWER(department) = LOWER($2)`,
          [u.id, qDept]
        );
        return json(res, 200, { ok: true, deleted: r.rowCount || 0, department: qDept });
      }
      const r = await db.query(
        `DELETE FROM coass_rotations WHERE user_id = $1`,
        [u.id]
      );
      return json(res, 200, { ok: true, deleted: r.rowCount || 0, all: true });
    }

    // ── 17. BANK SOAL UKMPPD TERVERIFIKASI (LAZY-LOADED GZIPPED JSON) ──────
    if (subPath === '/ukmppd-bank' && (method === 'GET' || method === 'HEAD')) {
      const cached = await loadUkmppdBank();
      if (!cached) {
        return json(res, 200, { version: 'empty', total: 0, staseCounts: {}, questions: [] });
      }
      if (String(req.headers['if-none-match'] || '').trim() === cached.etag) {
        res.writeHead(304, { ETag: cached.etag, 'Cache-Control': 'private, no-cache' });
        return res.end();
      }
      const acceptGz = /\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''));
      if (acceptGz) {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Encoding': 'gzip',
          'Content-Length': cached.gz.length,
          'Cache-Control': 'private, no-cache',
          ETag: cached.etag,
          Vary: 'Accept-Encoding'
        });
        return res.end(method === 'GET' ? cached.gz : undefined);
      }
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': cached.raw.length,
        'Cache-Control': 'private, no-cache',
        ETag: cached.etag,
        Vary: 'Accept-Encoding'
      });
      return res.end(method === 'GET' ? cached.raw : undefined);
    }

    return fail(res, 404, 'Endpoint Co-Ass tidak ditemukan.');
  }

  return { handle };
}
