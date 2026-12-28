import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { Readable } from 'node:stream';
import {
  COASS_DEPARTMENTS,
  REFERAT_CATEGORIES,
  TASK_STATUS_PIPELINE,
  autoAnonymizePatientText,
  checkAplusanEthics,
  checkPoliQuotaConflicts,
  calcSyringePump,
  calcEgfrCkdEpi2021,
  interpretAbg,
  checkDrugInteractions,
  computeNextPearlReview,
  detectPatientIdentifier,
  generateJagaSchedule,
  buildJagaIcs,
  buildSkdiCsv,
  evaluateSbarBlocks,
  validateFornasPrescription,
  isPdfMagic
} from '../lib/coass-logic.mjs';
import { createCoass } from '../lib/coass.mjs';
import { isSingleSessionRole } from '../lib/session-policy.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

function loadBrowserScript(relPath, sandbox = {}) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const ctx = vm.createContext(Object.assign({ window: {} }, sandbox));
  ctx.window = ctx.window || {};
  vm.runInContext(code, ctx);
  return ctx.window;
}

function makeRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    chunks: [],
    writeHead(code, hdrs = {}) {
      this.statusCode = code;
      Object.assign(this.headers, hdrs);
    },
    write(chunk) {
      this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    },
    end(chunk) {
      if (chunk) this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      this.body = Buffer.concat(this.chunks).toString('utf8');
      this.ended = true;
      if (this._resolve) this._resolve();
    },
    on() { return this; },
    once() { return this; },
    emit() { return true; },
    done: null
  };
  res.done = new Promise(r => { res._resolve = r; });
  return res;
}

function makeReq(method, url, jsonBody, headers = {}) {
  const raw = jsonBody !== undefined ? JSON.stringify(jsonBody) : '';
  const req = Readable.from(raw ? [Buffer.from(raw)] : []);
  req.method = method;
  req.url = url;
  req.headers = headers;
  return req;
}

const helpers = {
  json(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  },
  fail(res, status, msg) {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: msg }));
  },
  async body(req) {
    const bufs = [];
    for await (const c of req) bufs.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    const s = Buffer.concat(bufs).toString('utf8');
    return s ? JSON.parse(s) : {};
  },
  origin() {},
  limit() { return true; }
};

test('Unlimited multi-device login enabled for all roles', () => {
  for (const role of ['member', 'donator', 'helper', 'admin', '']) {
    assert.equal(isSingleSessionRole(role), false);
  }
});

test('Zero-Patient-Identifier detector catches RM/NIK/Full Name and permits Bed/Initial', () => {
  assert.equal(detectPatientIdentifier('Bed 4 / Tn. A, KAD sedang H1, GDS 268').safe, true);
  assert.equal(detectPatientIdentifier('IGD-2 / Ny. S.R. post loading RL 1L').safe, true);
  assert.equal(detectPatientIdentifier('Pasien No RM: 00-12-34-56').safe, false);
  assert.equal(detectPatientIdentifier('NIK 3174051203990001').safe, false);
  assert.equal(detectPatientIdentifier('Tn. Budi Santoso dirawat di Bed 4').safe, false);
});

test('JagaSync Auto-Scheduler balances weights, avoids consecutive nights, and preserves locked slots', () => {
  const members = ['u1', 'u2', 'u3', 'u4'];
  const plan = generateJagaSchedule({
    startDate: '2026-12-01',
    endDate: '2026-12-14',
    members,
    posts: ['Jaga Malam'],
    holidays: ['2026-12-10'],
    lockedSchedules: [{ shiftDate: '2026-12-01', postName: 'Jaga Malam', assignedUserId: 'u2' }]
  });
  assert.ok(!plan.error);
  assert.equal(plan.schedules.length, 14);
  assert.equal(plan.schedules[0].assignedUserId, 'u2');
  assert.equal(plan.schedules[0].isLocked, true);

  // Anti 2-consecutive-nights cooldown
  for (let i = 1; i < plan.schedules.length; i++) {
    assert.notEqual(
      plan.schedules[i].assignedUserId,
      plan.schedules[i - 1].assignedUserId,
      `Consecutive shift detected on ${plan.schedules[i].shiftDate}`
    );
  }
  const weights = Object.values(plan.summary).map(s => s.weight);
  assert.ok(Math.max(...weights) - Math.min(...weights) <= 2.0, `Imbalanced weights: ${weights.join(', ')}`);
});

test('ICS, CSV, SBAR, Fornas & PDF magic helpers work accurately', () => {
  const ics = buildJagaIcs([{ id: '1', shift_date: '2026-12-25', post_name: 'IGD', assigned_name: 'Reza' }], 'Stase IPD');
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261225/);
  assert.match(ics, /SUMMARY:\[Jaga\] IGD — Reza/);

  const csv = buildSkdiCsv([{ logged_at: '2026-12-25', department: 'IGD', skdi_code: 'SKILL-IV-LINE', participation_level: 'hands_on', technical_notes: 'Abocath 20G, lancar' }]);
  assert.match(csv, /SKILL-IV-LINE/);
  assert.match(csv, /"Abocath 20G, lancar"/);

  const sbar = evaluateSbarBlocks(['onset', 'ekg'], ['onset', 'ekg', 'ttv']);
  assert.equal(sbar.passed, false);
  assert.deepEqual(sbar.missed, ['ttv']);

  const rxBad = validateFornasPrescription(
    { drug: 'Kaptopril', signa: 'S 2 dd tab I', qty: 30, durationDays: 30, patientFlag: 'hamil' },
    { expectedDrug: 'Kaptopril', minDays: 14, contraindication: 'hamil' }
  );
  assert.equal(rxBad.valid, false);

  assert.equal(isPdfMagic(Buffer.from('%PDF-1.7\n')), true);
  assert.equal(isPdfMagic(Buffer.from('NOTPDF')), false);
});

test('Backend /api/coass enforces verification, Last-Chief-Standing, Zero-Patient-ID, & 206 Range PDF stream', async () => {
  const uid1 = '11111111-1111-4111-8111-111111111111';
  const uid2 = '22222222-2222-4222-8222-222222222222';
  const roomId = '33333333-3333-4333-8333-333333333333';
  const refId = '44444444-4444-4444-8444-444444444444';

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-coass-ref-'));
  const samplePdfPath = path.join(tmpDir, `${refId}.pdf`);
  fs.writeFileSync(samplePdfPath, Buffer.from('%PDF-1.7\n1 0 obj<<>>endobj\n%%EOF\n'));

  try {
    let allowStream = false;
    const mockClient = {
      async query(sql) {
        if (/SELECT user_id, role FROM room_members/i.test(sql)) {
          return { rows: [{ user_id: uid1, role: 'chief' }, { user_id: uid2, role: 'member' }] };
        }
        return { rows: [], rowCount: 1 };
      },
      release() {}
    };
    const mockPool = {
      async connect() { return mockClient; },
      async query(sql) {
        if (/FROM referat_files rf/i.test(sql)) {
          return {
            rows: [{ id: refId, room_id: roomId, title: 'Ref Test', storage_path: samplePdfPath, is_owner: false, is_approved: allowStream }]
          };
        }
        if (/INSERT INTO skdi_logs/i.test(sql)) {
          return { rows: [{ id: '99999999-9999-4999-8999-999999999999', skdi_code: 'SKILL-IV-LINE' }] };
        }
        return { rows: [], rowCount: 0 };
      }
    };

    const coass = createCoass({ ...helpers, getPool: () => mockPool, env: { COASS_REFERAT_DIR: tmpDir, COASS_ADMIN_ONLY: 'false' } });

    // 1. Unverified user blocked from creating room (403)
    const rUnver = makeRes();
    await coass.handle(makeReq('POST', '/api/coass/rooms', { department: 'IPD', hospitalId: 1, periodLabel: 'Gel 1' }), rUnver, { id: uid1, role: 'member', is_coass_verified: false }, '/rooms');
    assert.equal(rUnver.statusCode, 403);

    // 2. Last-Chief-Standing blocks Chief self-demotion (409)
    const rSelfDemote = makeRes();
    await coass.handle(makeReq('PATCH', `/api/coass/rooms/${roomId}/role`, { userId: uid1, role: 'member' }), rSelfDemote, { id: uid1, role: 'member', is_coass_verified: true }, `/rooms/${roomId}/role`);
    assert.equal(rSelfDemote.statusCode, 409);

    // 3. Atomic Chief transfer succeeds (200)
    const rTransfer = makeRes();
    await coass.handle(makeReq('PATCH', `/api/coass/rooms/${roomId}/role`, { userId: uid2, role: 'chief' }), rTransfer, { id: uid1, role: 'member', is_coass_verified: true }, `/rooms/${roomId}/role`);
    assert.equal(rTransfer.statusCode, 200);

    // 4. SKDI sync blocks patient identifier (422) & accepts clean data (200)
    const rPii = makeRes();
    await coass.handle(makeReq('POST', '/api/coass/skdi/sync', { items: [{ skdiCode: 'SKILL-IV-LINE', technicalNotes: 'Pasien Tn. Budi Santoso No RM 12-34-56' }] }), rPii, { id: uid1, role: 'member', is_coass_verified: true }, '/skdi/sync');
    assert.equal(rPii.statusCode, 422);

    const rClean = makeRes();
    await coass.handle(makeReq('POST', '/api/coass/skdi/sync', { items: [{ skdiCode: 'SKILL-IV-LINE', technicalNotes: 'Bed 4 / Tn. A abocath 20G' }] }), rClean, { id: uid1, role: 'member', is_coass_verified: true }, '/skdi/sync');
    assert.equal(rClean.statusCode, 200);

    // 5. Referat PDF stream: 403 when unapproved, 206 Partial Content when approved
    const rDeny = makeRes();
    await coass.handle(makeReq('GET', `/api/coass/referat/${refId}/stream`), rDeny, { id: uid2, role: 'member', is_coass_verified: true }, `/referat/${refId}/stream`);
    assert.equal(rDeny.statusCode, 403);

    allowStream = true;
    const rRange = makeRes();
    await coass.handle(makeReq('GET', `/api/coass/referat/${refId}/stream`, undefined, { range: 'bytes=0-7' }), rRange, { id: uid2, role: 'member', is_coass_verified: true }, `/referat/${refId}/stream`);
    await rRange.done;
    assert.equal(rRange.statusCode, 206);
    assert.equal(rRange.body, '%PDF-1.7');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Frontend datasets completeness (144 Knowledge Hub cases across 19 official stases, balanced drills/UKMPPD, 38 Flash-Drills) & CSS/CSP hygiene', () => {
  const wData = loadBrowserScript('js/coass-data.js');
  const wClin = loadBrowserScript('js/coass-data-clinical.js');
  const wLrn = loadBrowserScript('js/coass-learning.js', { localStorage: { getItem: () => null, setItem: () => {} } });
  const wRot = loadBrowserScript('js/coass-rotation.js');

  assert.equal(wData.CLINED_COASS_DATA.DEPARTMENTS.length, 19);
  assert.equal(wClin.CLINED_COASS_CLINICAL.TOPICS.length, 144);
  for (const dept of ['Ilmu Penyakit Dalam', 'Ilmu Penyakit Bedah', 'Ilmu Kesehatan Anak', 'Ilmu Obstetri dan Ginekologi']) {
    const n = wClin.CLINED_COASS_CLINICAL.TOPICS.filter(t => t.department === dept).length;
    assert.equal(n, 20, `Expected 20 topics for major stase ${dept}, got ${n}`);
  }
  for (const dept of [
    'Ilmu Penyakit Saraf', 'Ilmu Kedokteran Jiwa', 'Ilmu Kesehatan Kulit dan Kelamin',
    'Ilmu Radiologi', 'Ilmu Kesehatan Mata', 'Ilmu Kes Telinga Hidung & Tenggorokan',
    'Ilmu Anestesi', 'Ilmu Kedokteran Forensik', 'Ilmu Kesehatan Masyarakat', 'Ilmu Kedokteran Keluarga'
  ]) {
    const n = wClin.CLINED_COASS_CLINICAL.TOPICS.filter(t => t.department === dept).length;
    assert.equal(n, 5, `Expected 5 topics for minor stase ${dept}, got ${n}`);
  }
  for (const dept of ['Kepaniteraan Umum Dasar', 'Elektif', 'Tugas Akhir', 'Ruhul Islam', 'Kepaniteraan Umum Komprehensif']) {
    const n = wClin.CLINED_COASS_CLINICAL.TOPICS.filter(t => t.department === dept).length;
    assert.ok(n >= 2, `Expected >=2 topics for stase ${dept}, got ${n}`);
  }
  // Verify balanced A/B/C/D answer distribution on Penunjang Drills & UKMPPD Vignettes
  const drillAnswers = new Set(wData.CLINED_COASS_DATA.PENUNJANG_DRILLS.map(d => d.answer));
  assert.equal(drillAnswers.size, 4, 'Penunjang drills must distribute answers across all 4 options A/B/C/D');
  assert.equal(wLrn.CLINED_COASS_LEARNING.UKMPPD_VIGNETTES.length, 32);
  const ukAnswers = new Set(wLrn.CLINED_COASS_LEARNING.UKMPPD_VIGNETTES.map(v => v.ans));
  assert.equal(ukAnswers.size, 4, 'UKMPPD vignettes must distribute answers across all 4 options A/B/C/D');
  const ukDepts = new Set(wLrn.CLINED_COASS_LEARNING.UKMPPD_VIGNETTES.map(v => v.dept));
  assert.equal(ukDepts.size, 18, 'UKMPPD vignettes must cover all 18 exam-assessed stases');
  assert.ok(wRot.CLINED_COASS_ROTATION.FLASH_DRILLS.length >= 38, 'Flash-Drills must cover official stases (>=38 cards)');

  assert.equal(wData.CLINED_COASS_DATA.DDX_TREES.length, 15);
  assert.equal(wData.CLINED_COASS_DATA.SBAR_SCENARIOS.length, 16);
  assert.ok(wData.CLINED_COASS_DATA.FORNAS_DRUGS.length >= 30);
  assert.ok(wData.CLINED_COASS_DATA.PENUNJANG_DRILLS.length >= 32);
  assert.equal(wData.CLINED_COASS_DATA.KIE_VISUALS.length, 13);
  assert.ok(wData.CLINED_COASS_DATA.OSCE_STATIONS.length >= 14);

  // Zero !important in css/coass.css
  const coassCss = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.equal((coassCss.match(/!important/g) || []).length, 0);

  // Zero inline on*= handlers in Co-Ass frontend JS
  for (const f of ['js/coass-app.js', 'js/coass-clinical.js', 'js/coass-store.js']) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.equal((src.match(/\son(?:click|change|input|submit|keydown|keyup)\s*=/gi) || []).length, 0, `Inline handler found in ${f}`);
  }

  // Deduplication & double-submit guards in frontend Co-Ass store & controller
  const storeSrc = fs.readFileSync(path.join(ROOT, 'js/coass-store.js'), 'utf8');
  assert.match(storeSrc, /function dedupeAndStore\(/);
  assert.match(storeSrc, /const id = entry\.id \|\| mutId;/);
  const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  assert.match(appSrc, /let actionBusy = false/);
  assert.match(appSrc, /let formBusy = false/);
});

test('Backend /api/coass DELETE & leave routes enforce RBAC properly', async () => {
  const uidChief = '11111111-1111-4111-8111-111111111111';
  const uidMember = '22222222-2222-4222-8222-222222222222';
  const roomId = '33333333-3333-4333-8333-333333333333';
  const skdiId = '55555555-5555-4555-8555-555555555555';

  const mockPool = {
    async query(sql, params) {
      if (/FROM room_members rm/i.test(sql)) {
        const [, targetUid] = params || [];
        if (targetUid === uidChief) return { rows: [{ room_id: roomId, user_id: uidChief, role: 'chief' }] };
        if (targetUid === uidMember) return { rows: [{ room_id: roomId, user_id: uidMember, role: 'member' }] };
        return { rows: [] };
      }
      return { rows: [], rowCount: 1 };
    }
  };

  const coass = createCoass({ ...helpers, getPool: () => mockPool, env: { COASS_ADMIN_ONLY: 'false' } });

  // Non-chief cannot delete room (403)
  const rDelDeny = makeRes();
  await coass.handle(makeReq('DELETE', `/api/coass/rooms/${roomId}`), rDelDeny, { id: uidMember, role: 'member', is_coass_verified: true }, `/rooms/${roomId}`);
  assert.equal(rDelDeny.statusCode, 403);

  // Chief can delete room (200)
  const rDelOk = makeRes();
  await coass.handle(makeReq('DELETE', `/api/coass/rooms/${roomId}`), rDelOk, { id: uidChief, role: 'member', is_coass_verified: true }, `/rooms/${roomId}`);
  assert.equal(rDelOk.statusCode, 200);

  // Chief cannot leave directly (409); member can leave (200)
  const rChiefLeave = makeRes();
  await coass.handle(makeReq('POST', `/api/coass/rooms/${roomId}/leave`), rChiefLeave, { id: uidChief, role: 'member', is_coass_verified: true }, `/rooms/${roomId}/leave`);
  assert.equal(rChiefLeave.statusCode, 409);

  const rMemLeave = makeRes();
  await coass.handle(makeReq('POST', `/api/coass/rooms/${roomId}/leave`), rMemLeave, { id: uidMember, role: 'member', is_coass_verified: true }, `/rooms/${roomId}/leave`);
  assert.equal(rMemLeave.statusCode, 200);

  // Hard-delete SKDI log succeeds (200)
  const rSkdiDel = makeRes();
  await coass.handle(makeReq('DELETE', `/api/coass/skdi/${skdiId}`), rSkdiDel, { id: uidMember, role: 'member', is_coass_verified: true }, `/skdi/${skdiId}`);
  assert.equal(rSkdiDel.statusCode, 200);

  // Reset Jaga schedule blocked for member (403), allowed for chief (200)
  const rJagaDeny = makeRes();
  await coass.handle(makeReq('DELETE', `/api/coass/jaga?roomId=${roomId}`), rJagaDeny, { id: uidMember, role: 'member', is_coass_verified: true }, '/jaga');
  assert.equal(rJagaDeny.statusCode, 403);

  const rJagaOk = makeRes();
  await coass.handle(makeReq('DELETE', `/api/coass/jaga?roomId=${roomId}`), rJagaOk, { id: uidChief, role: 'member', is_coass_verified: true }, '/jaga');
  assert.equal(rJagaOk.statusCode, 200);
});

test('Arsip Referat strictly scopes GET list and POST upload per Hospital (RS)', async () => {
  const uidChief = '11111111-1111-4111-8111-111111111111';
  const roomId = '33333333-3333-4333-8333-333333333333';
  const queries = [];
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clined-coass-ref-rs-'));

  try {
    const mockPool = {
      async query(sql, params) {
        queries.push({ sql, params });
        if (/FROM room_members rm/i.test(sql)) {
          return { rows: [{ room_id: roomId, user_id: uidChief, role: 'chief', department: 'IPD', hospital_id: 3 }] };
        }
        if (/SELECT id FROM hospitals/i.test(sql)) {
          return { rows: [{ id: params[0] }], rowCount: 1 };
        }
        if (/INSERT INTO referat_files/i.test(sql)) {
          return { rows: [{ id: params[0], room_id: params[1], department: params[2], hospital_id: params[3], title: params[4] }], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }
    };
    const coass = createCoass({ ...helpers, getPool: () => mockPool, env: { COASS_REFERAT_DIR: tmpDir, COASS_ADMIN_ONLY: 'false' } });

    // GET /referat?hospitalId=3 filters strictly by hospital_id
    const rGet = makeRes();
    await coass.handle(makeReq('GET', '/api/coass/referat?hospitalId=3'), rGet, { id: uidChief, role: 'member', is_coass_verified: true }, '/referat');
    assert.equal(rGet.statusCode, 200);
    const listQuery = queries.find(q => /FROM referat_files rf/i.test(q.sql));
    assert.ok(listQuery && /rf\.hospital_id = \$2/.test(listQuery.sql) && listQuery.params[1] === 3);

    // POST /referat/upload inserts with matching hospital_id (room default or chosen RS)
    const pdfReq = Readable.from([Buffer.from('%PDF-1.7\n%%EOF\n')]);
    pdfReq.method = 'POST';
    pdfReq.url = `/api/coass/referat/upload?roomId=${roomId}&hospitalId=3&department=IPD&title=Referat+RSUD+Bekasi&optIn=1`;
    pdfReq.headers = { 'content-type': 'application/pdf' };
    const rUp = makeRes();
    await coass.handle(pdfReq, rUp, { id: uidChief, role: 'member', is_coass_verified: true }, '/referat/upload');
    assert.equal(rUp.statusCode, 201);
    const parsed = JSON.parse(rUp.body);
    assert.equal(parsed.referat.hospital_id, 3);
    assert.equal(parsed.referat.department, 'IPD');

    // Frontend automatically derives hospitalId & department from active Room (no redundant selects)
    const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
    assert.match(appSrc, /refQs\.set\('hospitalId'/);
    assert.match(appSrc, /referatScope/);
    const clinSrc = fs.readFileSync(path.join(ROOT, 'js/coass-clinical.js'), 'utf8');
    assert.match(clinSrc, /data-coass-act="referat-scope"/);
    assert.doesNotMatch(clinSrc, /Rumah Sakit Tujuan Arsip/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Room RS Directory returns active rooms without leaking invite_code to non-members', async () => {
  const uid = '11111111-1111-4111-8111-111111111111';
  let capturedSql = '';
  const mockPool = {
    async query(sql) {
      capturedSql = sql;
      return {
        rows: [{
          id: '33333333-3333-4333-8333-333333333333',
          department: 'IPD',
          hospital_id: 2,
          hospital_name: 'RSUD Pasar Rebo',
          period_label: 'Gel. 3',
          member_count: 5,
          chief_name: 'Reza',
          is_member: false
        }]
      };
    }
  };
  const coass = createCoass({ ...helpers, getPool: () => mockPool, env: { COASS_ADMIN_ONLY: 'false' } });
  const res = makeRes();
  await coass.handle(makeReq('GET', '/api/coass/rooms/directory?hospitalId=2'), res, { id: uid, role: 'member', is_coass_verified: true }, '/rooms/directory');
  assert.equal(res.statusCode, 200);
  assert.doesNotMatch(capturedSql, /invite_code/i, 'Directory query must never leak invite_code');
  const data = JSON.parse(res.body);
  assert.equal(data.rooms.length, 1);
  assert.equal(data.rooms[0].hospital_name, 'RSUD Pasar Rebo');
});

test('Official SKD/SKDI 2026 (KKI HK.01.02/KKI/2183/2026) per-stase catalog covers all 19 official stase (48 SKS) cleanly', () => {
  const wSkdi = loadBrowserScript('js/coass-skdi-2026.js');
  const s26 = wSkdi.CLINED_COASS_SKDI_2026;
  assert.ok(s26);
  assert.match(s26.META.regulation, /HK\.01\.02\/KKI\/2183\/2026/);
  assert.equal(s26.STASE_LIST.length, 19);
  assert.equal(s26.STASE_LIST.reduce((sum, s) => sum + (s.sks || 0), 0), 48);
  assert.equal(s26.STASE_LIST[0].dept, 'Kepaniteraan Umum Dasar');
  assert.equal(s26.STASE_LIST[18].dept, 'Kepaniteraan Umum Komprehensif');
  for (const st of s26.STASE_LIST) {
    assert.ok(st.diseasesTuntas.length >= 3, `${st.dept} must list Tuntas competencies`);
    assert.ok(st.diseasesRujuk.length >= 2, `${st.dept} must list Awal & Rujuk competencies`);
    assert.ok(st.procedures.length >= 2, `${st.dept} must list procedures`);
  }
  assert.equal(s26.normalizeDept('IPD'), 'Ilmu Penyakit Dalam');
  assert.equal(s26.normalizeDept('IGD'), 'Ilmu Anestesi');
  assert.equal(s26.normalizeDept('Anestesi'), 'Ilmu Anestesi');
  assert.equal(s26.normalizeDept('Jiwa'), 'Ilmu Kedokteran Jiwa');
  assert.equal(s26.normalizeDept('Psikiatri'), 'Ilmu Kedokteran Jiwa');
  assert.equal(s26.normalizeDept('THT-KL'), 'Ilmu Kes Telinga Hidung & Tenggorokan');
  assert.equal(s26.normalizeDept('Kedkel'), 'Ilmu Kedokteran Keluarga');
  assert.ok(s26.ALL_SKILLS.length >= 95);
});

test('Official Guidelines & Consensus dataset covers all 19 official stases with verified HTTPS sources', () => {
  const wGl = loadBrowserScript('js/coass-guidelines-data.js');
  const gl = wGl.CLINED_COASS_GUIDELINES;
  assert.ok(gl);
  assert.equal(gl.DEPARTMENTS.length, 19);
  assert.ok(gl.ITEMS.length >= 95, `Expected >=95 curated guidelines, got ${gl.ITEMS.length}`);
  const kdigoCount = gl.ITEMS.filter(i => /KDIGO/i.test(i.org || '')).length;
  assert.ok(kdigoCount >= 7, `Expected full KDIGO suite (>=7 guidelines), got ${kdigoCount}`);
  const counts = gl.countsByDept();
  for (const dept of gl.DEPARTMENTS) {
    assert.ok((counts[dept] || 0) >= 3, `Expected >=3 official guidelines for stase ${dept}, got ${counts[dept]}`);
  }
  const ids = new Set();
  for (const item of gl.ITEMS) {
    assert.ok(item.id && !ids.has(item.id), `Duplicate or missing guideline id: ${item.id}`);
    ids.add(item.id);
    assert.ok(gl.DEPARTMENTS.includes(item.dept), `Unknown stase ${item.dept} in ${item.id}`);
    assert.ok(['nasional', 'internasional'].includes(item.scope), `Invalid scope in ${item.id}`);
    assert.ok(item.title && item.org && item.year, `Missing metadata in ${item.id}`);
    assert.ok(Array.isArray(item.keyUpdates) && item.keyUpdates.length >= 3, `Need >=3 keyUpdates in ${item.id}`);
    assert.match(item.sourceUrl, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i, `Official HTTPS URL required in ${item.id}`);
    if (item.pdfUrl) {
      assert.equal(item.isOfficialPdf, true, `Generated/non-official PDF fallback forbidden in ${item.id}`);
      assert.doesNotMatch(item.pdfLabel || '', /Buku Saku/i, `Generated Buku Saku fallback forbidden in ${item.id}`);
      assert.match(item.pdfUrl, /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+\/view$/, `Valid Google Drive PDF URL required in ${item.id}`);
    }
  }
  const officialCount = gl.ITEMS.filter(i => i.isOfficialPdf && i.pdfUrl).length;
  assert.ok(officialCount >= 60, `Expected >=60 items backed by genuine publisher PDFs, got ${officialCount}`);
  for (const dept of gl.DEPARTMENTS) {
    assert.match(gl.DRIVE_STASE[dept]?.folderUrl || '', /^https:\/\/drive\.google\.com\/drive\/folders\//, `Drive folder URL required for ${dept}`);
    assert.equal(gl.DRIVE_STASE[dept]?.pocketPdfUrl, undefined, `Generated pocketPdfUrl must be removed for ${dept}`);
  }
  assert.equal(gl.normalizeDept('IGD'), 'Ilmu Anestesi');
  assert.equal(gl.normalizeDept('Jiwa'), 'Ilmu Kedokteran Jiwa');
  assert.equal(gl.normalizeDept('Kedkel'), 'Ilmu Kedokteran Keluarga');
});

test('Mode Co-Ass is strictly locked to Admin by default on both backend API and frontend UI', async () => {
  const mockPool = {
    async query(sql) {
      if (/FROM users WHERE id=/i.test(sql)) return { rows: [{ id: '1', name: 'Admin', username: 'developer', role: 'admin', is_coass_verified: true }] };
      return { rows: [] };
    }
  };
  const coassLocked = createCoass({ ...helpers, getPool: () => mockPool, env: {} });

  // Non-admin (member / helper / donator) gets 403 Forbidden across all /api/coass/* routes
  const rMember = makeRes();
  await coassLocked.handle(makeReq('GET', '/api/coass/profile'), rMember, { id: 'u2', role: 'member', is_coass_verified: true }, '/profile');
  assert.equal(rMember.statusCode, 403);

  const rDir = makeRes();
  await coassLocked.handle(makeReq('GET', '/api/coass/rooms/directory'), rDir, { id: 'u2', role: 'member', is_coass_verified: true }, '/rooms/directory');
  assert.equal(rDir.statusCode, 403);

  // Admin gets 200 OK
  const rAdmin = makeRes();
  await coassLocked.handle(makeReq('GET', '/api/coass/profile'), rAdmin, { id: '1', role: 'admin', is_coass_verified: true }, '/profile');
  assert.equal(rAdmin.statusCode, 200);

  // Frontend lock wiring in app.html, lazy-loader.js, coass-app.js
  const lazySrc = fs.readFileSync(path.join(ROOT, 'js/lazy-loader.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
  assert.match(lazySrc, /function isCoassAdmin\(/);
  assert.match(lazySrc, /syncCoassModeLockUI/);
  assert.match(appSrc, /function isAdminUser\(/);
  assert.match(htmlSrc, /id="coassModeSwitchBtn"[^>]*is-locked/);
});

test('Rotation Suite v371: auto-anonymizer, Aplusan ethics guardrail, Poli quota conflict detector, & 9-category archive constants', () => {
  assert.equal(REFERAT_CATEGORIES.length, 9);
  assert.equal(TASK_STATUS_PIPELINE.length, 6);

  // Auto-anonymize patient names, NIK, & RM numbers
  const raw = 'Tn. Budi Santoso No RM: 00-12-34-56 NIK 3174051203990001 datang gelisah';
  const safe = autoAnonymizePatientText(raw);
  assert.ok(safe.includes('Tn. B.S.'), `Expected initials Tn. B.S., got: ${safe}`);
  assert.ok(!safe.includes('Budi Santoso'));
  assert.ok(!safe.includes('3174051203990001'));
  assert.ok(!safe.includes('00-12-34-56'));

  // Aplusan ethics guardrail blocks phone numbers & license plates, permits academic tips
  assert.equal(checkAplusanEthics('Poli Senin-Jumat 08.00, kuota maks 2 koas, fokus PPDGJ-III.').safe, true);
  assert.equal(checkAplusanEthics('Hubungi WA pribadi 081234567890 untuk janjian').safe, false);
  assert.equal(checkAplusanEthics('Lihat mobil plat B 1869 WYP di parkiran').safe, false);

  // Poli quota conflict detection across universities
  const conflicts = checkPoliQuotaConflicts([
    { week_number: 1, day_of_week: 1, member_name: 'A (YARSI)', assignment: 'P', poli_dpjp: 'dr. Prasila' },
    { week_number: 1, day_of_week: 1, member_name: 'B (UMJ)', assignment: 'P', poli_dpjp: 'dr. Prasila' },
    { week_number: 1, day_of_week: 1, member_name: 'C (UHAMKA)', assignment: 'P', poli_dpjp: 'dr. Prasila' },
    { week_number: 1, day_of_week: 2, member_name: 'A (YARSI)', assignment: 'B', poli_dpjp: '' }
  ], { 'dr. prasila': 2 }, 2);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].count, 3);
  assert.equal(conflicts[0].limit, 2);
});

test('Rotation Suite v371: backend endpoints (/aplus, /referat/link, /lapjag, /tasks, /poli-roster) & frontend coass-rotation.js hygiene', async () => {
  const uid = '11111111-1111-4111-8111-111111111111';
  const roomId = '33333333-3333-4333-8333-333333333333';
  const mockPool = {
    async query(sql, params) {
      if (/FROM room_members rm/i.test(sql)) {
        return { rows: [{ room_id: roomId, user_id: uid, role: 'chief', department: 'Psikiatri', hospital_id: 9, period_label: 'Nov-Des 2026' }] };
      }
      if (/INSERT INTO aplus_dpjp_profiles/i.test(sql)) return { rows: [{ id: params[0], doctor_name: params[3] }], rowCount: 1 };
      if (/INSERT INTO referat_files/i.test(sql)) return { rows: [{ id: params[0], doc_category: params[6], dpjp_name: params[7], external_url: params[11] }], rowCount: 1 };
      if (/INSERT INTO lapjag_entries/i.test(sql)) return { rows: [{ id: params[0], patient_code: params[7], template_type: params[8] }], rowCount: 1 };
      if (/INSERT INTO stase_tasks/i.test(sql)) return { rows: [{ id: params[0], title: params[5], status: params[8] }], rowCount: 1 };
      if (/SELECT \* FROM poli_bangsal_roster/i.test(sql)) {
        return {
          rows: [
            { week_number: 0, day_of_week: 1, member_name: 'A', assignment: 'P', poli_dpjp: 'dr. X' },
            { week_number: 0, day_of_week: 1, member_name: 'B', assignment: 'P', poli_dpjp: 'dr. X' },
            { week_number: 0, day_of_week: 1, member_name: 'C', assignment: 'P', poli_dpjp: 'dr. X' }
          ]
        };
      }
      return { rows: [], rowCount: 1 };
    }
  };
  const coass = createCoass({ ...helpers, getPool: () => mockPool, env: { COASS_ADMIN_ONLY: 'false' } });

  // 1. Aplusan DPJP rejects phone number (422) and accepts clean academic profile (201)
  const rBadDpjp = makeRes();
  await coass.handle(makeReq('POST', '/api/coass/aplus/dpjp', { hospitalId: 9, department: 'Psikiatri', doctorName: 'dr. Test, Sp.KJ', tips: 'WA 081234567890' }), rBadDpjp, { id: uid, role: 'admin', is_coass_verified: true }, '/aplus/dpjp');
  assert.equal(rBadDpjp.statusCode, 422);

  const rOkDpjp = makeRes();
  await coass.handle(makeReq('POST', '/api/coass/aplus/dpjp', { hospitalId: 9, department: 'Psikiatri', doctorName: 'dr. Test, Sp.KJ', poliQuota: 2, requiredTasks: ['Referat', 'Laporan Kasus'] }), rOkDpjp, { id: uid, role: 'admin', is_coass_verified: true }, '/aplus/dpjp');
  assert.equal(rOkDpjp.statusCode, 201);

  // 2. Arsip Stase external link supports 9 categories & enforces HTTPS
  const rLink = makeRes();
  await coass.handle(makeReq('POST', '/api/coass/referat/link', { roomId, title: 'PPT Status Ujian Skizofrenia', externalUrl: 'https://drive.google.com/file/d/abc/view', category: 'ujian_pjj', dpjpName: 'dr. Metta, Sp.KJ', warningTag: 'caution_wd', katingNote: 'Cek ulang WD' }), rLink, { id: uid, role: 'admin', is_coass_verified: true }, '/referat/link');
  assert.equal(rLink.statusCode, 201);
  assert.equal(JSON.parse(rLink.body).referat.doc_category, 'ujian_pjj');

  // 3. LAPJAG auto-anonymizes patient names on save
  const rLap = makeRes();
  await coass.handle(makeReq('POST', '/api/coass/lapjag', { hospitalId: 9, department: 'Psikiatri', patientCode: 'Tn. Budi Santoso / 34 th', templateType: 'psikiatri', subjective: { rps: 'Gelisah 1 minggu' } }), rLap, { id: uid, role: 'admin', is_coass_verified: true }, '/lapjag');
  assert.equal(rLap.statusCode, 201);
  assert.equal(JSON.parse(rLap.body).entry.patient_code, 'Tn. B.S. / 34 th');

  // 4. Stase Tasks batch preset creation
  const rTask = makeRes();
  await coass.handle(makeReq('POST', '/api/coass/tasks', { department: 'Psikiatri', items: [{ title: 'Referat', weekTarget: 1 }, { title: 'PR Penguji', taskType: 'pr_penguji', weekTarget: 4 }] }), rTask, { id: uid, role: 'admin', is_coass_verified: true }, '/tasks');
  assert.equal(rTask.statusCode, 201);
  assert.equal(JSON.parse(rTask.body).tasks.length, 2);

  // 5. Poli & Bangsal roster returns quota conflict alerts
  const rPoli = makeRes();
  await coass.handle(makeReq('GET', `/api/coass/poli-roster?roomId=${roomId}`), rPoli, { id: uid, role: 'admin', is_coass_verified: true }, '/poli-roster');
  assert.equal(rPoli.statusCode, 200);
  assert.equal(JSON.parse(rPoli.body).conflicts.length, 1);

  // 6. Frontend js/coass-rotation.js completeness & strict CSP hygiene
  const wRot = loadBrowserScript('js/coass-rotation.js');
  assert.equal(wRot.CLINED_COASS_ROTATION.DOC_CATEGORIES.length, 9);
  assert.equal(wRot.CLINED_COASS_ROTATION.MENTAL_STATUS_12.length, 12);
  assert.equal(wRot.CLINED_COASS_ROTATION.HIERARCHY_F0_F5.length, 6);
  assert.ok(wRot.CLINED_COASS_ROTATION.FLASH_DRILLS.length >= 15);
  const rotSrc = fs.readFileSync(path.join(ROOT, 'js/coass-rotation.js'), 'utf8');
  assert.equal((rotSrc.match(/\son(?:click|change|input|submit|keydown|keyup)\s*=/gi) || []).length, 0);
  assert.ok(fs.existsSync(path.join(ROOT, 'db/migrations/066_coass_rotation_suite.sql')));
});

test('Clinical Suite v372: Syringe Pump, CKD-EPI 2021 eGFR, AGD/Winter/AG/Delta-Delta, Drug Interaction Checker, & Spaced Recall', () => {
  // 1. Norepinephrine 0.1 mcg/kg/min, 60 kg, 4 mg in 50 mL (80 mcg/mL) => (0.1*60*60)/80 = 4.5 mL/hr
  const ne = calcSyringePump({ weightKg: 60, doseVal: 0.1, doseUnit: 'mcg_kg_min', amountInSyringe: 4, amountUnit: 'mg', totalMl: 50 });
  assert.equal(ne.mlPerHour, 4.5);
  assert.equal(ne.concPerMl, 80);

  // Insulin KAD 6 U/hr, 50 U in 50 mL => 6 mL/hr
  const ins = calcSyringePump({ weightKg: 60, doseVal: 6, doseUnit: 'u_hr', amountInSyringe: 50, amountUnit: 'U', totalMl: 50 });
  assert.equal(ins.mlPerHour, 6);

  // 2. eGFR CKD-EPI 2021 race-free
  const g1 = calcEgfrCkdEpi2021({ scr: 0.8, age: 30, sex: 'M' });
  assert.ok(g1.egfr >= 100 && g1.stage.startsWith('G1'));
  const g4 = calcEgfrCkdEpi2021({ scr: 2.5, age: 65, sex: 'F' });
  assert.ok(g4.egfr >= 15 && g4.egfr < 30 && g4.stage.startsWith('G4'));
  const g5 = calcEgfrCkdEpi2021({ scr: 4.5, age: 65, sex: 'F' });
  assert.ok(g5.egfr < 15 && g5.stage.startsWith('G5'));

  // 3. AGD Interpreter: KAD HAGMA + Winter's + Delta-Delta
  const kad = interpretAbg({ ph: 7.18, paco2: 24, hco3: 10, na: 138, cl: 102, albumin: 4.0 });
  assert.equal(kad.primary, 'Asidosis Metabolik');
  assert.equal(kad.agRaw, 26);
  assert.equal(kad.agCorr, 26);
  assert.equal(kad.isHagma, true);
  assert.ok(kad.winter && kad.winter.low === 21 && kad.winter.high === 25);
  assert.equal(kad.deltaRatio.ratio, 1);

  // 4. Drug Interaction Checker
  const inter1 = checkDrugInteractions(['warfarin', 'nsaid', 'haloperidol', 'ondansetron']);
  assert.ok(inter1.some(i => /perdarahan/i.test(i.detail)));
  assert.ok(inter1.some(i => /QTc/i.test(i.detail)));
  const inter2 = checkDrugInteractions(['sildenafil', 'nitrat']);
  assert.ok(inter2.some(i => /KONTRAINDIKASI/i.test(i.sev)));

  // 5. Clinical Pearls spaced recall schedule (H+3 / H+7 / H+21 / H+45)
  assert.equal(computeNextPearlReview(0).intervalDays, 3);
  assert.equal(computeNextPearlReview(1).intervalDays, 7);
  assert.equal(computeNextPearlReview(2).intervalDays, 21);
  assert.equal(computeNextPearlReview(3).intervalDays, 45);
});

test('Clinical Suite v372: /pearls & /rotations API routes, frontend bedside/learning modules, .doc export, & strict CSP hygiene', async () => {
  const uid = '11111111-1111-4111-8111-111111111111';
  const pearlId = '44444444-4444-4444-8444-444444444444';
  const mockPool = {
    async query(sql, params) {
      if (/INSERT INTO coass_clinical_pearls/i.test(sql)) {
        return { rows: [{ id: params[0], department: params[2], case_topic: params[4], pearl_text: params[5], review_stage: 0 }], rowCount: 1 };
      }
      if (/SELECT review_stage FROM coass_clinical_pearls/i.test(sql)) {
        return { rows: [{ review_stage: 0 }], rowCount: 1 };
      }
      if (/UPDATE coass_clinical_pearls/i.test(sql)) {
        return { rows: [{ id: params[0], review_stage: params[2], next_review_at: params[3] }], rowCount: 1 };
      }
      if (/INSERT INTO coass_rotations/i.test(sql)) {
        return { rows: [{ id: params[0], department: params[2], status: params[3], hospital_name: params[4] }], rowCount: 1 };
      }
      return { rows: [], rowCount: 1 };
    }
  };
  const coass = createCoass({ ...helpers, getPool: () => mockPool, env: { COASS_ADMIN_ONLY: 'false' } });

  // POST /pearls auto-anonymizes patient names
  const rPearl = makeRes();
  await coass.handle(makeReq('POST', '/api/coass/pearls', {
    department: 'Psikiatri',
    dpjpName: 'dr. Metta, Sp.KJ',
    caseTopic: 'Distonia Akut Haloperidol',
    pearlText: 'Pasien Tn. Budi Santoso mengalami oculogyric crisis -> beri Triheksifenidil 2 mg.'
  }), rPearl, { id: uid, role: 'admin', is_coass_verified: true }, '/pearls');
  assert.equal(rPearl.statusCode, 201);
  assert.match(JSON.parse(rPearl.body).pearl.pearl_text, /Tn\. B\.S\./);

  // POST /pearls/:id/review advances spaced recall stage 0 -> 1 (H+7)
  const rRev = makeRes();
  await coass.handle(makeReq('POST', `/api/coass/pearls/${pearlId}/review`, { remembered: true }), rRev, { id: uid, role: 'admin', is_coass_verified: true }, `/pearls/${pearlId}/review`);
  assert.equal(rRev.statusCode, 200);
  assert.equal(JSON.parse(rRev.body).pearl.review_stage, 1);
  assert.equal(JSON.parse(rRev.body).intervalDays, 7);

  // PUT /rotations saves stase roadmap progress
  const rRot = makeRes();
  await coass.handle(makeReq('PUT', '/api/coass/rotations', {
    department: 'Psikiatri',
    status: 'active',
    hospitalName: 'RSJI Klender',
    examDate: '2026-12-18'
  }), rRot, { id: uid, role: 'admin', is_coass_verified: true }, '/rotations');
  assert.equal(rRot.statusCode, 200);
  assert.equal(JSON.parse(rRot.body).rotation.hospital_name, 'RSJI Klender');

  // Frontend modules load cleanly in VM, generate .doc status HTML, & keep 0 inline event handlers
  const wBed = loadBrowserScript('js/coass-bedside.js');
  assert.equal(wBed.CLINED_COASS_BEDSIDE.PUMP_PRESETS.length, 14);
  assert.equal(wBed.CLINED_COASS_BEDSIDE.CODE_CARDS.length, 15);
  assert.ok(wBed.CLINED_COASS_BEDSIDE.PF_MANEUVERS.length >= 18);
  assert.equal(wBed.CLINED_COASS_BEDSIDE.PROCEDURES.length, 12);

  const wLrn = loadBrowserScript('js/coass-learning.js', { localStorage: { getItem: () => null, setItem: () => {} } });
  assert.equal(wLrn.CLINED_COASS_LEARNING.STASE_19.length, 19);
  assert.equal(wLrn.CLINED_COASS_LEARNING.TOTAL_SKS, 48);
  assert.ok(wLrn.CLINED_COASS_LEARNING.UKMPPD_VIGNETTES.length >= 32);
  const docHtml = wLrn.CLINED_COASS_LEARNING.buildStatusDocHtml({
    department: 'Psikiatri',
    template_type: 'psikiatri',
    patient_code: 'Tn. M / 34 th',
    entry_date: '2026-12-20',
    subjective_json: { rps: 'Bicara sendiri 1 minggu' },
    objective_json: { ms1: 'Halusinasi auditorik (+)' },
    assessment_json: { aksis1: 'F20.0 Skizofrenia Paranoid' },
    planning_json: { pharm: 'Risperidon 2x2 mg' }
  }, { me: { name: 'Rahmad Alfareza', npm: '1102023232' }, activeHospital: { name: 'RSJI Klender' } });
  assert.match(docHtml, /STATUS KLINIS \/ LAPORAN KASUS/);
  assert.match(docHtml, /F20\.0 Skizofrenia Paranoid/);

  for (const rel of ['js/coass-bedside.js', 'js/coass-learning.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal((src.match(/\son(?:click|change|input|submit|keydown|keyup)\s*=/gi) || []).length, 0, `${rel} must have 0 inline event handlers`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'db/migrations/067_coass_clinical_suite.sql')));
});

test('PF-Guide & Real Stethoscope Heart/Lung Audio Auscultation v376: 19 sounds, 18 real MP3s, 5-valve map, 6 lung zones, 24 3-point PF tests, 12 CN, & CSP hygiene', () => {
  const wAusc = loadBrowserScript('js/coass-auscultation.js');
  const ausc = wAusc.CLINED_COASS_AUSCULTATION;
  assert.ok(ausc);
  assert.equal(ausc.SOUNDS.length, 19);
  assert.equal(ausc.SOUNDS.filter(s => s.cat === 'heart').length, 10);
  assert.equal(ausc.SOUNDS.filter(s => s.cat === 'lung').length, 9);
  assert.equal(ausc.CHEST_VALVES.length, 5);
  assert.equal(ausc.LUNG_ZONES.length, 6);
  assert.equal(ausc.COMPARE_PAIRS.length, 5);
  let realAudioCount = 0;
  for (const s of ausc.SOUNDS) {
    assert.ok(s.how && s.finding && s.meaning && s.site && s.phase, `Sound ${s.id} must have complete 3-point guidance`);
    if (s.audioSrc) {
      const full = path.join(ROOT, s.audioSrc);
      assert.ok(fs.existsSync(full), `Missing real stethoscope audio file: ${s.audioSrc}`);
      assert.ok(fs.statSync(full).size > 50_000, `Real stethoscope MP3 too small: ${s.audioSrc}`);
      realAudioCount += 1;
    }
  }
  assert.equal(realAudioCount, 18);
  const srvSrc = fs.readFileSync(path.join(ROOT, 'local-server.mjs'), 'utf8');
  assert.match(srvSrc, /'\.mp3':'audio\/mpeg'/);
  const html = ausc.renderPanel();
  assert.match(html, /Audio Auskultasi Jantung/);
  assert.match(html, /coass-ausc-chest-svg/);
  assert.match(html, /coass-ausc-wave-wrap/);

  const wBed = loadBrowserScript('js/coass-bedside.js');
  assert.ok(wBed.CLINED_COASS_BEDSIDE.PF_MANEUVERS.length >= 24);
  for (const m of wBed.CLINED_COASS_BEDSIDE.PF_MANEUVERS) {
    assert.ok(m.how && m.pos && m.meaning, `PF maneuver ${m.name} must have 3-point how/pos/meaning`);
  }
  assert.equal(wBed.CLINED_COASS_BEDSIDE.CRANIAL_NERVES_12.length, 12); // CN I-XII (each cranial nerve separate)

  const auscSrc = fs.readFileSync(path.join(ROOT, 'js/coass-auscultation.js'), 'utf8');
  assert.equal((auscSrc.match(/\son(?:click|change|input|submit|keydown|keyup)\s*=/gi) || []).length, 0);

  // Horizontal scroll ergonomics: visible slim scrollbar, scrollLeft persistence across render(), & universal wheel/drag assist
  const coassCss = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.doesNotMatch(coassCss, /scrollbar-width:\s*none/, 'Co-Ass horizontal strips must keep slim visible scrollbar for desktop');
  const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  assert.match(appSrc, /prevHScrolls/);
  const navSrc = fs.readFileSync(path.join(ROOT, 'js/floating-nav.js'), 'utf8');
  assert.match(navSrc, /initHorizontalScrollAssist/);
});

test('Verified Google Drive UKMPPD Bank integrity, 19-stase mapping, zero watermarks, & gzipped /api/coass/ukmppd-bank', async () => {
  const bankPath = path.join(ROOT, 'seed-data/coass-ukmppd-bank.json');
  assert.ok(fs.existsSync(bankPath), 'seed-data/coass-ukmppd-bank.json must exist');
  const data = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
  assert.ok(Array.isArray(data.questions), 'questions must be an array');
  assert.ok(data.questions.length >= 1500, `Expected >=1500 verified UKMPPD questions, got ${data.questions.length}`);
  assert.equal(data.total, data.questions.length);

  const validDepts = new Set(COASS_DEPARTMENTS);
  const seenIds = new Set();
  const seenStems = new Set();
  const ansDist = new Set();
  const watermarkRe = /futuredoctorindonesia|0821\s*4629|0813\s*3723|ukdi\s*corner|#hackyourbrain/i;

  let imgCount = 0;
  for (const q of data.questions) {
    assert.ok(q.id && !seenIds.has(q.id), `Duplicate or missing id: ${q.id}`);
    seenIds.add(q.id);
    assert.ok(validDepts.has(q.dept), `Invalid stase dept "${q.dept}" on ${q.id}`);
    assert.ok(typeof q.q === 'string' && q.q.length >= 30, `Short stem on ${q.id}`);
    const stemKey = q.q.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 140);
    assert.ok(!seenStems.has(stemKey), `Duplicate stem on ${q.id}`);
    seenStems.add(stemKey);
    assert.ok(Array.isArray(q.opts) && q.opts.length === 5, `Expected 5 options on ${q.id}`);
    for (const o of q.opts) {
      assert.ok(typeof o === 'string' && o.trim().length > 0, `Empty option on ${q.id}`);
      assert.doesNotMatch(o, watermarkRe, `Watermark leaked in option on ${q.id}`);
    }
    assert.ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < 5, `Invalid ans index ${q.ans} on ${q.id}`);
    ansDist.add(q.ans);
    assert.ok(typeof q.exp === 'string' && q.exp.length >= 40, `Missing/short explanation on ${q.id}`);
    assert.doesNotMatch(q.q, watermarkRe, `Watermark leaked in stem on ${q.id}`);
    assert.doesNotMatch(q.exp, watermarkRe, `Watermark leaked in exp on ${q.id}`);
    if (q.img) {
      imgCount++;
      assert.match(q.img, /^assets\/coass\/ukmppd-img\/[a-f0-9]+\.jpg$/);
      const imgDisk = path.join(ROOT, q.img);
      assert.ok(fs.existsSync(imgDisk), `Missing clinical image file: ${q.img}`);
      assert.ok(fs.statSync(imgDisk).size > 2000, `Clinical image file too small: ${q.img}`);
    }
  }
  assert.equal(ansDist.size, 5, 'UKMPPD bank must distribute answer keys across all 5 options A–E');
  assert.ok(imgCount >= 150, `Expected >=150 verified image-based UKMPPD questions, got ${imgCount}`);

  // Verify /api/coass/ukmppd-bank serves gzipped JSON to authenticated Co-Ass admin & blocks non-admin
  const coass = createCoass({ ...helpers, getPool: () => ({ query: async () => ({ rows: [] }) }), env: { COASS_ADMIN_ONLY: 'true' } });
  const r403 = makeRes();
  await coass.handle(makeReq('GET', '/api/coass/ukmppd-bank'), r403, { id: 'u1', role: 'member' }, '/ukmppd-bank');
  assert.equal(r403.statusCode, 403);

  const r200 = makeRes();
  await coass.handle(makeReq('GET', '/api/coass/ukmppd-bank', undefined, { 'accept-encoding': 'gzip' }), r200, { id: 'u1', role: 'admin' }, '/ukmppd-bank');
  assert.equal(r200.statusCode, 200);
  assert.equal(r200.headers['Content-Encoding'], 'gzip');
  assert.ok(r200.headers.ETag && r200.headers.ETag.startsWith('"ukb-'));

  // Verify 3-screen Lobby -> Session -> Summary flow (never dumps question immediately on open)
  const wLrn = loadBrowserScript('js/coass-learning.js', { localStorage: { getItem: () => null, setItem: () => {} }, scrollTo: () => {} });
  const lobbyHtml = wLrn.CLINED_COASS_LEARNING.renderUkmppdBridgeView({ activeRoom: { department: 'Ilmu Penyakit Dalam' } });
  assert.match(lobbyHtml, /Paket Latihan Cepat/);
  assert.match(lobbyHtml, /Pilih Berdasarkan Stase/);
  assert.doesNotMatch(lobbyHtml, /coass-uk-opt/, 'Lobby must let user choose stase/package before rendering question options');
  let rerendered = 0;
  wLrn.CLINED_COASS_LEARNING.handleAction('lrn-uk-start-stase', { dataset: { dept: 'Ilmu Penyakit Dalam' } }, () => { rerendered++; });
  assert.equal(rerendered, 1);
  const sessHtml = wLrn.CLINED_COASS_LEARNING.renderUkmppdBridgeView({});
  assert.match(sessHtml, /coass-uk-opt/, 'Session screen must render question options after selecting a stase');
  assert.match(sessHtml, /‹ Pilih Stase/);
});

test('Pro Clinical Calculators Suite: WHO/CDC growth, Pedz AAP 2017 BP, GIR + Dextrose mixer, Animated MAP/CO, & MDCalc accuracy', () => {
  const wCalc = loadBrowserScript('js/coass-calculators.js');
  const C = wCalc.CLINED_COASS_CALCS;

  // 1. WHO 2006 (<=5y) exact median = ~0.00 SD & wasted detection
  const gMed = C.calcGrowth({ standard: 'auto', sex: 'M', ageMonths: 24, weightKg: 12.15, heightCm: 87.1 });
  assert.equal(gMed.std, 'WHO');
  assert.ok(Math.abs(gMed.zWfa) < 0.1, `Expected ~0 SD at WHO median, got ${gMed.zWfa}`);
  assert.ok(Math.abs(gMed.zHfa) < 0.1, `Expected ~0 SD height at WHO median, got ${gMed.zHfa}`);

  const gWasted = C.calcGrowth({ standard: 'WHO', sex: 'M', ageMonths: 24, weightKg: 8.5, heightCm: 87 });
  assert.ok(gWasted.zWfh < -3, `Expected severely wasted <-3 SD, got ${gWasted.zWfh}`);
  assert.match(gWasted.nutStatus, /Gizi Buruk/);

  // 2. CDC 2000 (>5y) auto-select & obesity >=P95
  const gCdc = C.calcGrowth({ standard: 'auto', sex: 'M', ageMonths: 120, weightKg: 50, heightCm: 138 });
  assert.equal(gCdc.std, 'CDC');
  assert.ok(gCdc.primaryNutPct >= 95, `Expected CDC obesity >=P95, got P${gCdc.primaryNutPct}`);
  assert.match(gCdc.nutStatus, /Obesitas/);

  // 3. Pedz AAP 2017 Pediatric BP staging (child & adolescent >=13y)
  const bpNorm = C.calcPedzBp({ sex: 'M', ageYears: 8, heightCm: 128, sbp: 98, dbp: 60 });
  assert.equal(bpNorm.grade, 'Normal');
  const bpSt2 = C.calcPedzBp({ sex: 'M', ageYears: 8, heightCm: 128, sbp: 136, dbp: 88 });
  assert.match(bpSt2.grade, /Derajat 2/);
  const bpAdol = C.calcPedzBp({ sex: 'F', ageYears: 15, heightCm: 160, sbp: 132, dbp: 82 });
  assert.match(bpAdol.grade, /Derajat 1/);

  // 4. GIR formula: (10% * 3 mL/hr) / (6 * 1 kg) = 5.0 mg/kg/min + Dextrose alligation mixer
  const gir = C.calcGir({ weightKg: 1, dextPct: 10, rateMlHr: 3 });
  assert.equal(gir.gir, 5);
  assert.match(gir.zone, /Optimal/);
  const mix = C.calcDextroseMix({ targetPct: 12.5, totalVol: 500, lowPct: 10, highPct: 40 });
  assert.equal(mix.ok, true);
  assert.ok(Math.abs(mix.volHigh - 41.7) <= 0.2);
  assert.ok(Math.abs(mix.volLow - 458.3) <= 0.2);

  // 5. MAP, CO, CI, SVR & Shock profile detection + Animated Heart SVG
  const hemoNorm = C.calcHemodynamics({ sbp: 120, dbp: 80, hr: 75, sv: 70, cvp: 8, weightKg: 65, heightCm: 168 });
  assert.equal(hemoNorm.map, 93.3);
  assert.equal(hemoNorm.co, 5.25);
  assert.match(hemoNorm.profile, /Stabil/);
  const hemoCardio = C.calcHemodynamics({ sbp: 80, dbp: 54, hr: 118, sv: 28, cvp: 18, weightKg: 65, heightCm: 168 });
  assert.match(hemoCardio.profile, /Kardiogenik/);
  const hemoHtml = C.renderHemoTab();
  assert.match(hemoHtml, /data-hemo-card/);
  assert.match(hemoHtml, /coass-icu-monitor/);
  assert.match(hemoHtml, /servier_heart-vascularization\.svg/);
  assert.match(hemoHtml, /coass-hemo-heart/);
  assert.match(hemoHtml, /coass-hemo-flow/);
  assert.match(hemoHtml, /Kuadran Hemodinamik/);

  // Live in-place DOM patching on hemo range slider drag (never calls rerender mid-drag!)
  const mockNodes = new Map();
  const makeNode = () => ({
    textContent: '',
    innerHTML: '',
    attrs: {},
    style: { vars: {}, setProperty(k, v) { this.vars[k] = v; } },
    setAttribute(k, v) { this.attrs[k] = v; }
  });
  for (const sel of [
    '[data-hemo-stage]', '[data-hemo-led]', '[data-hemo-meta]', '[data-hemo-abp]',
    '[data-hemo-readout="hr"]', '[data-hemo-readout="sv"]', '[data-hemo-readout="bp"]',
    '[data-hemo-readout="mappp"]', '[data-hemo-readout="co"]', '[data-hemo-readout="cisvr"]',
    '[data-hemo-qx]', '[data-hemo-qy]', '[data-hemo-dot-halo]', '[data-hemo-dot]',
    '[data-hemo-label="hr"]', '[data-hemo-label="sv"]', '[data-hemo-badge]',
    '[data-hemo-metrics]', '[data-hemo-result]'
  ]) mockNodes.set(sel, makeNode());
  const mockHemoCard = { querySelector: sel => mockNodes.get(sel) || null };
  let hemoRerenderCalls = 0;
  C.handleInput({ type: 'range', dataset: { coassCalc: 'hemo.hr' }, value: '112', closest: sel => (sel === '[data-hemo-card]' ? mockHemoCard : null) }, () => { hemoRerenderCalls++; });
  C.handleInput({ type: 'range', dataset: { coassCalc: 'hemo.sv' }, value: '55', closest: sel => (sel === '[data-hemo-card]' ? mockHemoCard : null) }, () => { hemoRerenderCalls++; });
  assert.equal(hemoRerenderCalls, 0, 'Dragging HR/SV sliders must patch DOM in-place without calling rerender()');
  assert.equal(mockNodes.get('[data-hemo-label="hr"]').textContent, '112');
  assert.equal(mockNodes.get('[data-hemo-label="sv"]').textContent, '55');
  assert.equal(mockNodes.get('[data-hemo-readout="hr"]').textContent, '112');
  assert.equal(mockNodes.get('[data-hemo-readout="sv"]').textContent, 'SV 55 mL');
  assert.ok(mockNodes.get('[data-hemo-stage]').style.vars['--beat-dur'], 'Beat duration CSS var updates live');
  assert.ok(mockNodes.get('[data-hemo-dot]').attrs.cx, 'Forrester quadrant marker updates live');
  assert.match(mockNodes.get('[data-hemo-metrics]').innerHTML, /CO 6\.16 L\/mnt/);

  // Authentic WHO Z-score (+3/+2/0/-2/-3) & CDC Percentile (95th/85th/50th/5th) charts + AAP 2017 Pedz chart
  const whoHtml = C.renderGrowthTab();
  assert.match(whoHtml, /WHO 2006 \/ IDAI/);
  assert.match(whoHtml, /Weight-for-age BOYS/);
  assert.match(whoHtml, />\+3<\/text>/);
  assert.match(whoHtml, />-3<\/text>/);
  assert.match(whoHtml, /data-coass-act="calc-growth-chart"/);
  C.handleInput({ dataset: { coassCalc: 'growth.ageMonths' }, value: '120' }, () => {});
  C.handleAction('calc-growth-chart', { dataset: { kind: 'nut' } }, () => {});
  const cdcHtml = C.renderGrowthTab();
  assert.match(cdcHtml, /CDC \/ NCHS 2000/);
  assert.match(cdcHtml, /BMI-for-age BOYS/);
  assert.match(cdcHtml, />95th<\/text>/);
  assert.match(cdcHtml, />85th<\/text>/);
  assert.match(cdcHtml, />50th<\/text>/);
  const pedzHtml = C.renderPedzTab();
  assert.match(pedzHtml, /AAP 2017 Pediatric BP Chart/);

  // 6. MDCalc essentials: Corrected Ca/Na, Child-Pugh, Downes, HPL + single-mode rendering without nested sub-tab bar
  const labs = C.calcCorrectedLabs({ ca: 7.2, alb: 2.0, na: 130, gds: 500 });
  assert.equal(labs.caCorr, 8.8);
  assert.equal(labs.naCorr, 139.6);
  assert.equal(C.calcChildPugh({ bili: 4, alb: 2.5, inr: 2.5, ascites: 3, enceph: 3 }).pts, 15);
  assert.equal(C.calcDownes({ rr: 2, cyan: 2, retr: 2, grunt: 1, air: 1 }).score, 8);

  const singleDownes = C.renderMdcalcSingle('downes');
  assert.match(singleDownes, /Skor Downes \(Distress Napas Neonatus\)/);
  assert.doesNotMatch(singleDownes, /data-coass-act="calc-md-sub"/, 'Direct single MDCalc view must not render nested sub-tab strip');
  const singleCp = C.renderMdcalcSingle('cp');
  assert.match(singleCp, /Skor Child-Pugh/);
  assert.doesNotMatch(singleCp, /data-coass-act="calc-md-sub"/);

  // Categorized searchable Lobby default + 4-pillar ergonomic Beranda tabs in js/coass-app.js
  const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  assert.match(appSrc, /calcTab:\s*null/);
  assert.match(appSrc, /CALC_CATALOG/);
  assert.match(appSrc, /data-coass-input="calc-search"/);
  assert.match(appSrc, /data-coass-act="calc-back"/);
  assert.match(appSrc, /HOME_TABS/);
  assert.match(appSrc, /data-coass-act="home-tab"/);
  assert.match(appSrc, /data-coass-input="home-search"/);
  assert.match(appSrc, /getCardMeta/);
  const lazySrc = fs.readFileSync(path.join(ROOT, 'js/lazy-loader.js'), 'utf8');
  assert.match(lazySrc, /CLINED_MODE_TRANSITION/);
  assert.match(lazySrc, /playModeFlipTransition/);
  const dsCss = fs.readFileSync(path.join(ROOT, 'css/design-system.css'), 'utf8');
  assert.match(dsCss, /@keyframes cmfFlipToCoass/);
  assert.match(dsCss, /@keyframes cmfFlipToPre/);
  assert.match(dsCss, /@keyframes cmfCameraChoreo/);

  // Strict CSP: zero inline handlers in js/coass-calculators.js
  const calcSrc = fs.readFileSync(path.join(ROOT, 'js/coass-calculators.js'), 'utf8');
  assert.equal((calcSrc.match(/\son(?:click|change|input|submit|keydown|keyup)\s*=/gi) || []).length, 0);
});

test('Co-Ass Learning Pro v394: expanded Resep/Penunjang/OSCE/Flash-Drill datasets, UKMPPD Tryout+flags, Study Pulse & CRDT sync', async () => {
  const lsMap = new Map();
  const mockStorage = {
    getItem(k) { return lsMap.has(k) ? lsMap.get(k) : null; },
    setItem(k, v) { lsMap.set(k, String(v)); },
    removeItem(k) { lsMap.delete(k); }
  };
  const sharedWin = {
    showToast() {},
    scrollTo() {}
  };
  const sandbox = {
    window: sharedWin,
    localStorage: mockStorage,
    document: { querySelector: () => null, getElementById: () => null },
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {}
  };
  for (const rel of ['js/coass-skdi-2026.js', 'js/coass-data.js', 'js/coass-rotation.js', 'js/coass-learning.js', 'js/coass-clinical.js']) {
    loadBrowserScript(rel, sandbox);
  }

  const D = sharedWin.CLINED_COASS_DATA;
  const R = sharedWin.CLINED_COASS_ROTATION;
  const L = sharedWin.CLINED_COASS_LEARNING;
  const C = sharedWin.CLINED_COASS_CLINICAL_UI;

  // 1. Expanded datasets integrity
  assert.equal(D.RESEP_CASES.length, 17);
  const fornasIds = new Set(D.FORNAS_DRUGS.map(d => d.id));
  for (const rc of D.RESEP_CASES) {
    for (const rid of rc.requiredIds) assert.ok(fornasIds.has(rid), `Missing required Fornas ID ${rid} in ${rc.id}`);
    for (const fid of rc.forbiddenIds) assert.ok(fornasIds.has(fid), `Missing forbidden Fornas ID ${fid} in ${rc.id}`);
  }
  assert.equal(D.PENUNJANG_DRILLS.length, 32);
  assert.equal(D.PENUNJANG_DRILLS.filter(d => d.type === 'RADIOLOGI').length, 6);
  assert.equal(D.OSCE_STATIONS.length, 22);
  assert.equal(R.FLASH_DRILLS.length, 115);

  // 2. Flash-Drill persistence & 3-level active recall rating
  R.handleAction('rot-drill-rate', { dataset: { id: 'fd01', level: 'hafal' } }, () => {});
  R.handleAction('rot-drill-rate', { dataset: { id: 'fd02', level: 'ragu' } }, () => {});
  const drillSum = R.getDrillSummary();
  assert.equal(drillSum.mastered, 1);
  assert.equal(drillSum.review, 1);
  assert.equal(drillSum.total, 115);
  const savedDrill = JSON.parse(mockStorage.getItem('clined_coass_drill_prog_v1'));
  assert.equal(savedDrill.items.fd01.level, 'hafal');
  assert.equal(savedDrill.items.fd02.level, 'ragu');

  // 3. UKMPPD Pro: Tryout CBT timer mode, flagging/bookmarks, navigator map, summary breakdown & Study Pulse
  L.startUkmppdSession({ dept: 'ALL', count: 5, shuffle: false, mode: 'exam', label: 'Tryout Test 5 Soal' });
  const sessHtml = L.renderUkmppdBridgeView({});
  assert.match(sessHtml, /coassUkTimer/, 'Tryout CBT mode must render countdown timer');
  assert.match(sessHtml, /data-coass-act="lrn-uk-flag"/, 'Session must support flagging/bookmarking');
  assert.match(sessHtml, /data-coass-act="lrn-uk-nav-toggle"/, 'Session must support navigator map toggle');

  L.handleAction('lrn-uk-flag', { dataset: { qid: 'uk01' } }, () => {});
  L.handleAction('lrn-uk-pick', { dataset: { qid: 'uk01', idx: '1', ans: '1' } }, () => {});
  L.handleAction('lrn-uk-nav-toggle', { dataset: {} }, () => {});
  const navHtml = L.renderUkmppdBridgeView({});
  assert.match(navHtml, /coass-uk-navmap/, 'Navigator grid must render when toggled');
  assert.match(navHtml, /is-flag/, 'Flagged question must show flag indicator in navigator');

  L.handleAction('lrn-uk-finish', { dataset: {} }, () => {});
  const sumHtml = L.renderUkmppdBridgeView({});
  assert.match(sumHtml, /Peta Kekuatan &amp; Kelemahan per Stase/, 'Summary must render per-stase weakness breakdown');

  const pulse = L.getLearningPulse({ clinicalPearls: [] });
  assert.equal(pulse.dailyDone, 1);
  assert.equal(pulse.ukFlagged, 1);
  assert.equal(pulse.drillMastered, 1);
  assert.equal(pulse.penunjangTotal, 32);
  L.stopTimers();

  // 4. Penunjang Pro persistence + Radiologi SVG + Resep case evaluator + OSCE history
  C.handleClinicalAction('drill-cat', { dataset: { cat: 'RADIOLOGI' } }, () => {});
  const radHtml = C.renderMod03();
  assert.match(radHtml, /Tension Pneumothorax/, 'RADIOLOGI filter must display pneumothorax case');
  C.handleClinicalAction('drill-pick', { dataset: { opt: '0' } }, () => {});
  assert.equal(C.getPenunjangSummary().mastered, 1);

  C.handleClinicalAction('resep-add', { dataset: { id: 'ht-captopril' } }, () => {});
  C.handleClinicalAction('resep-case-check', { dataset: {} }, () => {});
  const rxFailHtml = C.renderMod02();
  assert.match(rxFailHtml, /KONTRAINDIKASI \/ TIDAK TEPAT/, 'Resep challenge must catch Kaptopril in pregnancy');

  C.handleClinicalAction('osce-save-hist', { dataset: {} }, () => {});
  assert.equal(C.getOsceHistoryCount(), 1);
  const osceHtml = C.renderMod11();
  assert.match(osceHtml, /Riwayat Latihan OSCE/, 'OSCE view must display saved session history');

  // 5. CRDT sync merge parity in lib/sync-merge.mjs
  const { mergeJsonKey } = await import('../lib/sync-merge.mjs');
  const mergedUk = JSON.parse(mergeJsonKey(
    'clined_coass_ukmppd_prog_v1',
    JSON.stringify({ items: { uk01: { ok: true, flagged: true, at: 200 } } }),
    JSON.stringify({ items: { uk01: { ok: false, at: 100 } } })
  ).value);
  assert.equal(mergedUk.items.uk01.ok, true);
  assert.equal(mergedUk.items.uk01.flagged, true);

  const mergedDrill = JSON.parse(mergeJsonKey(
    'clined_coass_drill_prog_v1',
    JSON.stringify({ items: { fd01: { level: 'hafal', at: 200 } } }),
    JSON.stringify({ items: { fd02: { level: 'ragu', at: 150 } } })
  ).value);
  assert.equal(mergedDrill.items.fd01.level, 'hafal');
  assert.equal(mergedDrill.items.fd02.level, 'ragu');

  const mergedPen = JSON.parse(mergeJsonKey(
    'clined_coass_penunjang_prog_v1',
    JSON.stringify({ items: { 'drill-rad-ptx': { seen: 2, correct: 1, ok: true, at: 200 } } }),
    JSON.stringify({ items: { 'drill-rad-ptx': { seen: 1, correct: 0, ok: false, at: 100 } } })
  ).value);
  assert.equal(mergedPen.items['drill-rad-ptx'].ok, true);
  assert.equal(mergedPen.items['drill-rad-ptx'].seen, 2);

  const mergedOsce = JSON.parse(mergeJsonKey(
    'clined_coass_osce_hist_v1',
    JSON.stringify([{ id: 'a', pct: 80, date: '2026-12-27T02:00:00Z' }]),
    JSON.stringify([{ id: 'b', pct: 70, date: '2026-12-26T02:00:00Z' }])
  ).value);
  assert.equal(mergedOsce.length, 2);
  assert.equal(mergedOsce[0].id, 'a');

  // 6. Strict CSP across all modified Co-Ass files
  for (const rel of ['js/coass-data.js', 'js/coass-rotation.js', 'js/coass-learning.js', 'js/coass-clinical.js', 'js/coass-app.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal((src.match(/\son(?:click|change|input|submit|keydown|keyup)\s*=/gi) || []).length, 0, `${rel} must have zero inline event handlers`);
  }
});

test('Co-Ass License Card v396: California/NJ Driver License UI, DMV print filters, pas foto API validation & 3D flip parity', async () => {
  const { isValidSyncKey } = await import('../lib/sync-merge.mjs');
  assert.equal(isValidSyncKey('clined_coass_card_meta_v1'), false, 'Local photo meta cache must stay excluded from learning_states sync');

  const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  const lazySrc = fs.readFileSync(path.join(ROOT, 'js/lazy-loader.js'), 'utf8');
  const mig68 = fs.readFileSync(path.join(ROOT, 'db/migrations/068_coass_id_card_photo.sql'), 'utf8');
  const mig69 = fs.readFileSync(path.join(ROOT, 'db/migrations/069_coass_card_identity_fields.sql'), 'utf8');

  assert.match(mig68, /coass_photo_url/);
  assert.match(mig68, /coass_photo_filter/);
  assert.match(mig68, /coass_signature/);
  assert.match(mig69, /coass_first_name/);
  assert.match(mig69, /coass_last_name/);
  assert.match(mig69, /coass_gender/);
  assert.match(mig69, /coass_signature_img/);
  assert.match(appSrc, /coass-dl-card/);
  assert.match(appSrc, /coass-dl-ghost/);
  assert.match(appSrc, /coassSigCanvas/);
  assert.match(appSrc, />JOIN</);
  assert.match(appSrc, />GENDER</);
  assert.doesNotMatch(appSrc, /4d NPM|4a JOIN|15 SEX/, 'Clean card labels must not show confusing US DMV numeric codes');
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/coass/dl-card-bg.jpg')), 'Classic archival card background asset must exist');
  assert.match(appSrc, /processPasFotoFile/);
  assert.match(appSrc, /data-coass-file="id-photo"/);
  assert.match(cssSrc, /dl-card-bg\.jpg/);
  assert.match(cssSrc, /\.coass-dl-photo-stage\.is-filter-dmv/);
  assert.match(cssSrc, /\.coass-dl-photo-stage\.is-filter-retro/);
  assert.match(cssSrc, /\.coass-dl-photo-stage\.is-filter-realid/);
  assert.match(cssSrc, /\.coass-dl-photo-stage\.is-filter-clean/);
  assert.match(cssSrc, /aspect-ratio:\s*1\.586\s*\/\s*1/);
  assert.match(cssSrc, /@container\s*\(max-width:\s*520px\)/);
  assert.equal((cssSrc.match(/!important/g) || []).length, 0, 'css/coass.css must contain zero !important rules');
  assert.match(lazySrc, /cmf-dl-face/);
  assert.match(lazySrc, /cmf-dl-ghost/);
  assert.match(lazySrc, /<em>JOIN<\/em>/);
  assert.match(lazySrc, /<em>GENDER<\/em>/);

  // Backend /api/coass/profile PATCH validation: accepts clean JPEG data URL, First/Last Name, Gender, Join Date & drawn signature
  const { createCoass } = await import('../lib/coass.mjs');
  let savedRow = {
    name: 'Rahmad Alfareza',
    username: 'reza',
    role: 'admin',
    mode_preference: 'coass',
    npm: '1102023232',
    angkatan: '2023',
    is_coass_verified: true,
    created_at: '2026-10-14T08:00:00Z',
    coass_photo_url: null,
    coass_photo_filter: 'dmv',
    coass_signature: null,
    coass_first_name: null,
    coass_last_name: null,
    coass_gender: null,
    coass_signature_img: null
  };
  const fakeClient = {
    async query(sql, params) {
      if (/^BEGIN|^COMMIT|^ROLLBACK/i.test(sql)) return { rows: [], rowCount: 0 };
      if (/UPDATE users/i.test(sql)) {
        if (params[6]) savedRow.coass_photo_url = params[7];
        if (params[8]) savedRow.coass_photo_filter = params[8];
        if (params[9]) savedRow.coass_signature = params[10];
        if (params[11]) savedRow.coass_first_name = params[12];
        if (params[13]) savedRow.coass_last_name = params[14];
        if (params[15]) savedRow.coass_gender = params[16];
        if (params[17]) savedRow.coass_signature_img = params[18];
        return { rows: [savedRow], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {}
  };
  const fakePool = {
    async query(sql) {
      if (/ALTER TABLE users/i.test(sql)) return { rows: [], rowCount: 0 };
      if (/FROM users WHERE/i.test(sql)) return { rows: [savedRow], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    async connect() { return fakeClient; }
  };
  const coass = createCoass({
    getPool: () => fakePool,
    json: (res, code, data) => { res.statusCode = code; res.body = data; },
    fail: (res, code, msg) => { res.statusCode = code; res.body = { error: msg }; },
    body: async req => req._body || {},
    origin: () => {},
    limit: () => true
  });
  const adminUser = { id: 'u1', name: 'Reza', username: 'reza', role: 'admin', is_coass_verified: true };

  const badRes = {};
  await coass.handle({ method: 'PATCH', url: '/api/coass/profile', _body: { coassPhotoUrl: 'javascript:alert(1)' } }, badRes, adminUser, '/profile');
  assert.equal(badRes.statusCode, 400);

  const okPhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==';
  const okSigImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const okRes = {};
  await coass.handle({
    method: 'PATCH',
    url: '/api/coass/profile',
    _body: {
      coassFirstName: 'Rahmad',
      coassLastName: 'Alfareza',
      coassGender: 'M',
      coassPhotoUrl: okPhoto,
      coassPhotoFilter: 'retro',
      coassSignature: 'Rahmad A.',
      coassSignatureImg: okSigImg
    }
  }, okRes, adminUser, '/profile');
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.profile.coassFirstName, 'Rahmad');
  assert.equal(okRes.body.profile.coassLastName, 'Alfareza');
  assert.equal(okRes.body.profile.coassGender, 'M');
  assert.equal(okRes.body.profile.joinedAt, '2026-10-14T08:00:00.000Z');
  assert.equal(okRes.body.profile.coassPhotoUrl, okPhoto);
  assert.equal(okRes.body.profile.coassPhotoFilter, 'retro');
  assert.equal(okRes.body.profile.coassSignature, 'Rahmad A.');
  assert.equal(okRes.body.profile.coassSignatureImg, okSigImg);
});

test('Co-Ass v407: dynamic Admin access control (admin/verified/all), cohort redeem unlock, exam countdown & weighted component grades', async () => {
  const mig70 = fs.readFileSync(path.join(ROOT, 'db/migrations/070_coass_access_and_grades.sql'), 'utf8');
  assert.match(mig70, /CREATE TABLE IF NOT EXISTS app_settings/i);
  assert.match(mig70, /coass_access_mode/);
  assert.match(mig70, /component_grades/);

  let storedMode = 'admin';
  let redeemed = false;
  let savedRotation = null;
  const mockClient = {
    async query(sql, params) {
      if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql.trim())) return { rows: [], rowCount: 0 };
      if (/FROM cohort_code_redemptions/i.test(sql)) return { rows: [], rowCount: redeemed ? 1 : 0 };
      if (/UPDATE cohort_codes/i.test(sql)) {
        if (params[0] === 'COASS2023') return { rows: [{ code: 'COASS2023', angkatan: '2023' }], rowCount: 1 };
        return { rows: [], rowCount: 0 };
      }
      if (/INSERT INTO cohort_code_redemptions/i.test(sql)) { redeemed = true; return { rows: [], rowCount: 1 }; }
      if (/UPDATE users/i.test(sql)) return { rows: [], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    release() {}
  };
  const mockPool = {
    async connect() { return mockClient; },
    async query(sql, params) {
      if (/FROM app_settings/i.test(sql)) return { rows: [{ value: storedMode }] };
      if (/INSERT INTO app_settings/i.test(sql)) { storedMode = params[0]; return { rows: [], rowCount: 1 }; }
      if (/INSERT INTO coass_rotations/i.test(sql)) {
        savedRotation = {
          id: params[0],
          department: params[2],
          status: params[3],
          hospital_name: params[4],
          start_date: params[5],
          exam_date: params[6],
          exam_title: params[7],
          target_grade: params[8],
          component_grades: JSON.parse(params[9]),
          grade: params[10],
          reflection: params[11]
        };
        return { rows: [savedRotation], rowCount: 1 };
      }
      if (/FROM coass_rotations/i.test(sql)) return { rows: savedRotation ? [savedRotation] : [] };
      return { rows: [], rowCount: 0 };
    }
  };

  const coass = createCoass({
    ...helpers,
    getPool: () => mockPool,
    body: async req => req._body || {},
    env: {}
  });
  const admin = { id: 'u-adm', role: 'admin', is_coass_verified: true };
  const memberUnver = { id: 'u-m1', role: 'member', is_coass_verified: false };
  const memberVer = { id: 'u-m2', role: 'member', is_coass_verified: true };

  // 1. Default admin mode: GET /access returns mode=admin, member blocked from PATCH /access (403)
  const rAcc1 = makeRes();
  await coass.handle(makeReq('GET', '/api/coass/access'), rAcc1, memberUnver, '/access');
  assert.equal(rAcc1.statusCode, 200);
  const acc1Body = JSON.parse(rAcc1.body);
  assert.equal(acc1Body.mode, 'admin');
  assert.equal(acc1Body.canAccess, false);

  const rMemPatch = makeRes();
  await coass.handle({ method: 'PATCH', url: '/api/coass/access', _body: { mode: 'all' } }, rMemPatch, memberUnver, '/access');
  assert.equal(rMemPatch.statusCode, 403);

  // 2. Admin switches mode to 'verified': verified member allowed, unverified member can redeem COASS2023
  const rAdmPatch = makeRes();
  await coass.handle({ method: 'PATCH', url: '/api/coass/access', _body: { mode: 'verified' } }, rAdmPatch, admin, '/access');
  assert.equal(rAdmPatch.statusCode, 200);
  assert.equal(JSON.parse(rAdmPatch.body).mode, 'verified');

  const rVerRot = makeRes();
  await coass.handle(makeReq('GET', '/api/coass/rotations'), rVerRot, memberVer, '/rotations');
  assert.equal(rVerRot.statusCode, 200);

  const rUnverRot = makeRes();
  await coass.handle(makeReq('GET', '/api/coass/rotations'), rUnverRot, memberUnver, '/rotations');
  assert.equal(rUnverRot.statusCode, 403);

  const rRedeem = makeRes();
  await coass.handle({ method: 'POST', url: '/api/coass/access/redeem', _body: { cohortCode: 'COASS2023' } }, rRedeem, memberUnver, '/access/redeem');
  assert.equal(rRedeem.statusCode, 200);
  assert.equal(JSON.parse(rRedeem.body).isCoassVerified, true);

  // 3. Weighted component grades calculation & persistence on PUT /api/coass/rotations
  const rSaveRot = makeRes();
  await coass.handle({
    method: 'PUT',
    url: '/api/coass/rotations',
    _body: {
      department: 'Ilmu Penyakit Dalam',
      status: 'active',
      hospitalName: 'RSUD Pasar Rebo',
      examDate: '2027-01-15',
      examTitle: 'Ujian Kasus & Lisan IPD',
      targetGrade: 'A',
      componentGrades: [
        { id: 'minicex', label: 'Mini-CEX', weight: 20, score: 85 },
        { id: 'cbd', label: 'CBD', weight: 20, score: 80 },
        { id: 'ujian', label: 'Ujian', weight: 60, score: 90 }
      ]
    }
  }, rSaveRot, admin, '/rotations');
  assert.equal(rSaveRot.statusCode, 200);
  const rotBody = JSON.parse(rSaveRot.body);
  assert.equal(rotBody.computedGrade.score, 87);
  assert.equal(rotBody.computedGrade.letter, 'A');
  assert.equal(rotBody.rotation.grade, 'A (87)');
  assert.equal(rotBody.rotation.component_grades.length, 3);

  // 4. Frontend helpers in coass-learning.js & Mode Co-Ass tab in main Admin Panel (content-manager.js)
  const wLrn = loadBrowserScript('js/coass-learning.js', { localStorage: { getItem: () => null, setItem: () => {} } });
  const futureDate = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  const nearest = wLrn.CLINED_COASS_LEARNING.getNearestExam([{ department: 'Ilmu Penyakit Dalam', status: 'active', exam_date: futureDate, exam_title: 'Ujian IPD' }], null);
  assert.equal(nearest.dept, 'Ilmu Penyakit Dalam');
  assert.ok(nearest.daysLeft >= 4 && nearest.daysLeft <= 6);
  const cmSrc = fs.readFileSync(path.join(ROOT, 'js/content-manager.js'), 'utf8');
  assert.match(cmSrc, /data-content-tab="coass"/);
  assert.match(cmSrc, /data-coass-set-mode="verified"/);
});

test('Co-Ass v409: Systematic Diagnostic Reader (EKG 8-step, CXR RIPE+CTR, CT NCCT ABC/2, Light/SAAG/CSF/UA)', () => {
  const wDx = loadBrowserScript('js/coass-diagnostics.js');
  const dx = wDx.CLINED_COASS_DIAGNOSTICS;
  assert.ok(dx);

  // 1. EKG 8-Langkah: Inferior STEMI (II, III, aVF) + Reciprocal ST↓ (I, aVL) + RV check + QTc Bazett
  const ecgInf = dx.analyzeEcg({
    calibOk: true, rhythm: 'sinus', regularity: 'reguler', hr: 60, axis: 'normo',
    pWave: 'normal', prBlock: 'normal', qrsDur: 'sempit', qrsMorph: 'normal',
    leads: { II: 'ste', III: 'ste', aVF: 'ste', I: 'std', aVL: 'std' },
    qtMs: 510, sex: 'M'
  });
  assert.equal(ecgInf.severity, 'danger');
  assert.ok(ecgInf.territories.some(t => t.area === 'Inferior' && /RCA/.test(t.artery)));
  assert.match(ecgInf.reportText, /ST depresi resiprokal/);
  assert.ok(ecgInf.alerts.some(a => /V3R–V4R/.test(a)));
  assert.equal(ecgInf.qtc, 510);
  assert.ok(ecgInf.alerts.some(a => /Torsades/.test(a)));
  assert.match(ecgInf.dpjpScript, /Izin lapor Dok/);

  // 2. EKG Anterior STEMI (V1-V4 -> LAD)
  const ecgAnt = dx.analyzeEcg({
    calibOk: true, rhythm: 'sinus', hr: 102,
    leads: { V1: 'ste', V2: 'ste', V3: 'ste', V4: 'ste' }
  });
  assert.ok(ecgAnt.territories.some(t => /Anterior/.test(t.area) && /LAD/.test(t.artery)));

  // 3. Foto Toraks RIPE + CTR + Tension PTX
  const cxr = dx.analyzeCxr({
    proj: 'PA', rotation: 'simetris', inspiration: 'cukup', penetration: 'cukup',
    ctrA: 5.5, ctrB: 9.5, ctrC: 28, trachea: 'kiri', vascular: 'normal',
    infiltrate: 'tidak', pneumothorax: 'kanan', tensionPtx: true, effusion: 'tidak',
    mediastinum: 'normal', diaphragm: 'licin', bone: 'intak', devices: []
  });
  assert.equal(cxr.ctrPct, 53.6);
  assert.equal(cxr.cardiomegaly, true);
  assert.equal(cxr.severity, 'danger');
  assert.ok(cxr.alerts.some(a => /Tension Pneumotoraks/.test(a)));
  assert.match(cxr.reportText, /RIPE/);

  // 4. CT Kepala Non-Kontras: EDH + ABC/2 >= 30 mL + Midline shift >= 5 mm
  const ct = dx.analyzeHeadCt({
    lesion: 'edh', side: 'kanan', region: 'temporal',
    volA: 5, volB: 4, volC: 4, cistern: 'menyempit',
    gwDiff: 'baik', sulci: 'edema', midlineShiftMm: 7, shiftDir: 'kiri',
    herniation: 'subfalsin', ventricle: 'terkompresi asimetris', bone: 'fraktur linear temporal kanan', softTissue: 'hematom subgaleal'
  });
  assert.equal(ct.volMl, 40);
  assert.equal(ct.severity, 'danger');
  assert.ok(ct.alerts.some(a => /Midline shift 7 mm/.test(a)));
  assert.ok(ct.alerts.some(a => /40 mL/.test(a)));

  // 5. Cairan Tubuh: Light's Criteria + Pseudo-exudate, SAAG + SBP, CSF Bacterial/TB/Viral, Urinalysis
  const lightEx = dx.analyzeLight({ pleuraProt: 4.5, serumProt: 6.5, pleuraLdh: 380, serumLdh: 200, serumLdhUln: 240, ph: 7.12, ada: 55 });
  assert.equal(lightEx.kind, 'EKSUDAT');
  assert.ok(lightEx.alerts.some(a => /WSD/.test(a)));
  assert.ok(lightEx.notes.some(n => /Pleuritis TB/.test(n)));

  const lightPseudo = dx.analyzeLight({ pleuraProt: 3.4, serumProt: 6.5, pleuraLdh: 100, serumLdh: 200, serumLdhUln: 240, serumAlb: 3.8, pleuraAlb: 2.1 });
  assert.match(lightPseudo.kind, /PSEUDO-EKSUDAT/);

  const saagSbp = dx.analyzeSaag({ serumAlb: 3.0, ascitesAlb: 1.2, ascitesProt: 1.5, pmn: 420 });
  assert.equal(saagSbp.saag, 1.8);
  assert.equal(saagSbp.isPortal, true);
  assert.equal(saagSbp.isSbp, true);
  assert.ok(saagSbp.alerts.some(a => /SBP/.test(a)));

  const csfBac = dx.analyzeCsf({ appearance: 'keruh/purulen', pressure: 28, wbc: 1200, predom: 'pmn', csfGlu: 22, serumGlu: 110, protein: 210 });
  assert.match(csfBac.pattern, /Bakterial/i);
  const csfTb = dx.analyzeCsf({ appearance: 'xantokrom', pressure: 24, wbc: 180, predom: 'mn', csfGlu: 30, serumGlu: 105, protein: 190 });
  assert.match(csfTb.pattern, /Tuberkulosis/i);
  const csfVir = dx.analyzeCsf({ appearance: 'jernih', pressure: 16, wbc: 65, predom: 'mn', csfGlu: 64, serumGlu: 100, protein: 62 });
  assert.match(csfVir.pattern, /Viral/i);

  const ua = dx.analyzeUrinalysis({ color: 'kuning keruh', sg: 1.020, ph: 6.5, leukEst: 'pos', nitrite: 'pos', protein: '1+', glucose: 'neg', ketone: 'neg', blood: 'neg', bilirubin: 'neg', cast: 'leukosit', crystal: 'tidak' });
  assert.ok(ua.impressions.some(x => /Pielonefritis/.test(x)));

  const html = dx.renderView();
  assert.match(html, /EKG 8-Langkah/);
  assert.doesNotMatch(html, /\sonclick=/i);
});

test('Co-Ass v409: 6-Stase Exam Status Generator (IPD/Bedah, Anak, Obgyn, Neuro, Kulit, Psikiatri) + Zero-Patient-ID + 2-Rangkap Print', () => {
  const wSg = loadBrowserScript('js/coass-status-gen.js', { localStorage: { getItem: () => '[]', setItem: () => {} } });
  const sg = wSg.CLINED_COASS_STATUS_GEN;
  assert.ok(sg);
  assert.equal(sg.TEMPLATES.length, 10);

  // Obgyn auto calculations: HPL Naegele + TBJ Johnson-Toshach + Bishop Score
  const obMetrics = sg.calcObgynMetrics({
    obHpht: '2026-01-01', examDate: '2026-09-24', obTfu: '32', obStation: '0',
    bishopDil: '2', bishopEff: '2', bishopSta: '2', bishopCon: '2', bishopPos: '1'
  });
  assert.equal(obMetrics.hpl, '2026-10-08');
  assert.equal(obMetrics.ukText, '38 minggu 0 hari');
  assert.equal(obMetrics.tbj, 3255);
  assert.equal(obMetrics.bishopTotal, 9);
  assert.match(obMetrics.bishopInterp, /matang/i);

  // Kulit efloresensi sentence auto-builder
  const dermSent = sg.buildDermSentence({
    dermRegio: 'Regio antebrachii bilateral',
    dermDist: ['Bilateral Simetris', 'Area Fleksor'],
    dermPrimer: ['Papul', 'Plak'],
    dermSekunder: ['Skuama', 'Likenifikasi'],
    dermUkuran: 'numular',
    dermBatas: 'sirkumskripta',
    dermConf: ['Konfluens'],
    dermWarna: 'eritematosa'
  });
  assert.match(dermSent, /bilateral simetris/i);
  assert.match(dermSent, /papul, plak/i);
  assert.match(dermSent, /likenifikasi/i);

  // Zero-Patient-ID check catches full name & RM, allows initials
  assert.equal(sg.detectPiiInForm({ initial: 'Tn. A', caseCode: 'Bed 4' }), null);
  assert.ok(sg.detectPiiInForm({ initial: 'Tn. Budi Santoso' }));
  assert.ok(sg.detectPiiInForm({ caseCode: 'No RM: 00-12-34-56' }));

  // All 6 templates generate official plain text + 2-rangkap printable HTML
  for (const t of sg.TEMPLATES) {
    const txt = sg.buildPlainText(t.id, { initial: 'Tn. A', age: '40 th', sex: 'Laki-laki', examDate: '2026-12-28', subStase: 'Ilmu Bedah', lokLook: 'Edema', gcsE: '4', gcsV: '5', gcsM: '6' });
    assert.match(txt, /ZERO-PATIENT-ID/);
    const print2 = sg.buildPrintableHtml(t.id, { initial: 'Tn. A', age: '40 th', sex: 'Laki-laki', examDate: '2026-12-28' }, { me: { name: 'Reza', npm: '1102023232' } }, 2);
    assert.match(print2, /Rangkap 1\/2/);
    assert.match(print2, /Rangkap 2\/2/);
    assert.match(print2, /page-break/);
  }

  // Wiring & CSS zero-!important + uniform form baseline alignment check
  const css = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.equal((css.match(/!important/g) || []).length, 0, 'css/coass.css must keep 0 !important');
  assert.match(css, /\.coass-grid-2 > \.coass-field > label[\s\S]*?align-items:\s*flex-end/);
  assert.match(css, /\.coass-input,\s*\.coass-select\s*\{[\s\S]*?height:\s*42px/);
  const styleCss = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  const dsCss = fs.readFileSync(path.join(ROOT, 'css/design-system.css'), 'utf8');
  assert.match(styleCss, /input:not\(\.coass-input\):not\(\[type="checkbox"\]\):not\(\[type="radio"\]\),select:not\(\.coass-select\),textarea:not\(\.coass-textarea\)/);
  assert.match(dsCss, /html body select:not\(\.coass-select\)/);
  const lazy = fs.readFileSync(path.join(ROOT, 'js/lazy-loader.js'), 'utf8');
  assert.match(lazy, /coass-diagnostics\.js\?v=\d+/);
  assert.match(lazy, /coass-status-gen\.js\?v=\d+/);
  assert.match(lazy, /coass-resep-buku\.js\?v=\d+/);
});

test('Co-Ass v412: Buku Saku Resep 100+ SKDI 4A, CRDT Draft Sync (HP<->Laptop), & Offline-Safe Jaga IGD Guard', async () => {
  // 1. Buku Saku Resep Cepat SKDI 4A
  const wRx = loadBrowserScript('js/coass-resep-buku.js');
  const rx = wRx.CLINED_COASS_RESEP_BUKU;
  assert.ok(rx);
  assert.ok(rx.FORMULARY.length >= 100, `Expected >=100 SKDI 4A recipes, got ${rx.FORMULARY.length}`);

  const iskBumil = rx.filterItems('ISK bumil', 'Semua', 'all');
  assert.ok(iskBumil.some(x => x.id === 'isk_bumil' && x.preg.status === 'safe'));

  const omaHits = rx.filterItems('OMA', 'Semua', 'pedi');
  assert.ok(omaHits.some(x => x.id === 'oma'));
  const omaItem = rx.FORMULARY.find(x => x.id === 'oma');
  const pedi14 = rx.calcPediDose(omaItem.pedi, 14);
  assert.equal(pedi14.perDoseMg, 560);
  assert.equal(pedi14.perDayMg, 1120);
  assert.equal(pedi14.mlPerDose, 22.4);

  const rxTxt = rx.formatCopyRx(omaItem, true, 14);
  assert.match(rxTxt, /PASIEN ANAK · BB 14 kg/);
  assert.match(rxTxt, /R\//);

  const rxHtml = rx.renderView();
  assert.match(rxHtml, /Buku Saku Resep Cepat SKDI 4A/);
  assert.doesNotMatch(rxHtml, /\sonclick=/i);

  // 2. CRDT Sync for clined_coass_status_drafts_v1 (HP <-> Laptop)
  const { isValidSyncKey, mergeJsonKey } = await import('../lib/sync-merge.mjs');
  assert.equal(isValidSyncKey('clined_coass_status_drafts_v1'), true);
  const hpDrafts = [
    { id: 'd1', tpl: 'ipd_bedah', title: 'IPD · Tn. A (edit HP)', updatedAt: 2000, deleted: false },
    { id: 'd2', tpl: 'obgyn', title: 'Obgyn · Ny. S', updatedAt: 1500, deleted: false },
    { id: 'd3', deleted: true, updatedAt: 3000 }
  ];
  const laptopDrafts = [
    { id: 'd1', tpl: 'ipd_bedah', title: 'IPD · Tn. A (lama)', updatedAt: 1000, deleted: false },
    { id: 'd3', tpl: 'neuro', title: 'Neuro · Tn. H', updatedAt: 1200, deleted: false },
    { id: 'd4', tpl: 'anak', title: 'Anak · An. M', updatedAt: 1800, deleted: false }
  ];
  const mergedRes = mergeJsonKey('clined_coass_status_drafts_v1', JSON.stringify(hpDrafts), JSON.stringify(laptopDrafts));
  const mergedArr = JSON.parse(mergedRes.value);
  const aliveIds = mergedArr.filter(x => !x.deleted).map(x => x.id);
  assert.ok(aliveIds.includes('d1') && aliveIds.includes('d2') && aliveIds.includes('d4'));
  assert.ok(!aliveIds.includes('d3'), 'Deleted tombstone d3 must not resurrect');
  assert.equal(mergedArr.find(x => x.id === 'd1').title, 'IPD · Tn. A (edit HP)');

  // 3. Offline-Safe Guard specifically for Tab Jaga IGD
  let coassActive = true;
  const mockDoc = {
    readyState: 'complete',
    body: { contains: () => false, appendChild() {} },
    head: { appendChild() {} },
    getElementById: id => id === 'coassPage' ? { classList: { contains: c => c === 'active' && coassActive } } : null,
    createElement: () => ({ setAttribute() {}, querySelector: () => ({ addEventListener() {} }), hidden: true })
  };
  const ogCtx = vm.createContext({
    window: { addEventListener() {}, CLINED_COASS_ACTIVE_VIEW: 'resep-buku' },
    document: mockDoc,
    navigator: { onLine: true },
    Set, String, Boolean
  });
  ogCtx.window.window = ogCtx.window;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/online-guard.js'), 'utf8'), ogCtx);
  const guard = ogCtx.window.CLINED_ONLINE_GUARD;
  assert.equal(guard.isCoassOfflineSafe('resep-buku'), true);
  assert.equal(guard.isCoassOfflineSafe('dx-reader'), true);
  assert.equal(guard.isCoassOfflineSafe('status-gen'), true);
  assert.equal(guard.isCoassOfflineSafe('ukmppd'), false);
  assert.equal(guard.isCoassOfflineSafe('rooms'), false);
  coassActive = false;
  assert.equal(guard.isCoassOfflineSafe('resep-buku'), false);
});

test('Co-Ass v418: Complete UX fixes, 11 deduplicated scores + transfusion, 12 CN/Procs, Puyer/Favorites, 10 Status templates, 7 Diagnostics & CRDT sync', async () => {
  const lsMap = new Map();
  let syncPushCount = 0;
  const mockStorage = {
    getItem(k) { return lsMap.has(k) ? lsMap.get(k) : null; },
    setItem(k, v) { lsMap.set(k, String(v)); },
    removeItem(k) { lsMap.delete(k); }
  };

  // 1. CSS clearance & zero-!important check
  const css = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.equal((css.match(/!important/g) || []).length, 0, 'css/coass.css must remain strictly 0 !important');
  assert.match(css, /padding:\s*4px 0 calc\(96px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(css, /\.coass-ausc-rate-wrap/);
  assert.match(css, /\.coass-rx-puyer-card/);
  assert.match(css, /\.coass-rx-fav-btn/);

  const makeWin = () => ({ localStorage: mockStorage, CLINED_ONLINE_SYNC: { schedulePush() { syncPushCount++; } }, showToast() {} });

  // 2. Bedside v418: 12 separate CN, 12 Procedures, deduplicated 11 Advanced Scores, Transfusion/Meylon/Neonatus, Form persistence, & LS persistence
  const wBed = loadBrowserScript('js/coass-bedside.js', {
    localStorage: mockStorage,
    window: makeWin()
  });
  const B = wBed.CLINED_COASS_BEDSIDE;
  assert.equal(B.CRANIAL_NERVES_12.length, 12);
  assert.ok(B.CRANIAL_NERVES_12.some(c => c.num === 'CN IX'));
  assert.ok(B.CRANIAL_NERVES_12.some(c => c.num === 'CN X'));
  assert.equal(B.PROCEDURES.length, 12);
  assert.ok(B.PROCEDURES.some(p => p.id === 'pr_nrp'));
  assert.ok(B.PROCEDURES.some(p => p.id === 'pr_apn'));

  const advHtml = B.renderAdvancedScoresTab();
  for (const sub of ['egfr', 'qsofa', 'news2', 'alvarado', 'centor', 'apgar', 'bishop', 'hasbled', 'heart', 'nihss', 'panss']) {
    assert.match(advHtml, new RegExp(`data-tab="${sub}"`), `Missing score tab ${sub}`);
  }
  assert.doesNotMatch(advHtml, /data-tab="(?:ca|cha2|child)"/, 'Duplicate MDCalc scores must not appear in Advanced Scores tab strip');

  // Form value persistence across submit + qSOFA calculation
  B.handleAction('bed-score-tab', { dataset: { tab: 'qsofa' } }, () => {});
  const fakeFd = (vals) => ({
    get: k => (Object.prototype.hasOwnProperty.call(vals, k) ? vals[k] : null)
  });
  B.handleSubmit('bed-score-qsofa', fakeFd({ rr: '1', ment: '1' }), () => {});
  const qsofaOut = B.renderAdvancedScoresTab();
  assert.match(qsofaOut, /qSOFA.*2\/3/i);

  // Transfusi PRC + Bikarbonat + Neonatus calculator
  B.handleSubmit('bed-transfuse-calc', fakeFd({
    prod: 'prc', kg: '50', hbNow: '7.0', hbTarget: '10.0',
    be: '-10', neoKg: '3.0', neoDay: '3'
  }), () => {});
  const tfHtml = B.renderTransfuseTab();
  assert.match(tfHtml, /600 mL/, 'PRC = 4 × 3 × 50 = 600 mL');
  assert.match(tfHtml, /150 mEq/, 'Bikarbonat total = 0.3 × 50 × 10 = 150 mEq');
  assert.match(tfHtml, /300 mL\/24 jam/, 'Neonatus hari 3 = 100 × 3 = 300 mL/24 jam');
  assert.match(tfHtml, /value="50"/, 'Submitted BB must persist in form input');

  // Bedside checklist persistence
  B.handleInput({ dataset: { coassBedPr: 'pr_nrp:0' }, checked: true }, () => {});
  const savedBed = JSON.parse(mockStorage.getItem('clined_coass_bedside_v1'));
  assert.equal(savedBed.procChecks['pr_nrp:0'], true);
  assert.ok(syncPushCount >= 1);

  // 3. Auscultation v418: BPM/RR slider live update without rerender & persistent blind quiz score
  const wAusc = loadBrowserScript('js/coass-auscultation.js', {
    localStorage: mockStorage,
    window: makeWin()
  });
  const A = wAusc.CLINED_COASS_AUSCULTATION;
  const rateLbl = { textContent: '' };
  let auscRerender = 0;
  A.handleInput({
    dataset: { coassAuscRate: '1' },
    value: '118',
    parentElement: { querySelector: sel => (sel === '[data-ausc-rate-lbl]' ? rateLbl : null) }
  }, () => { auscRerender++; });
  assert.equal(auscRerender, 0, 'Auscultation rate slider must update label in-place without calling rerender()');
  assert.match(rateLbl.textContent, /118/);

  // 4. Buku Saku Resep 4A v418: Favorites persistence + Pediatric Puyer calculator & live DOM patching
  const wRx = loadBrowserScript('js/coass-resep-buku.js', {
    localStorage: mockStorage,
    window: makeWin()
  });
  const RX = wRx.CLINED_COASS_RESEP_BUKU;
  const puyer = RX.calcPuyerRecipe({ drug: 'Parasetamol', kg: 14, mgKgDose: 12, freq: 3, packs: 10, tabMg: 500, signaNote: 'pc bila demam' });
  assert.equal(puyer.perPackMg, 170);
  assert.equal(puyer.totalMg, 1700);
  assert.equal(puyer.tabsNeeded, 3.4);
  assert.equal(puyer.tabsRoundUp, 3.5);
  assert.match(puyer.rxText, /m\.f\. pulv\. dtd No\. X/);

  const puyerOutNode = { innerHTML: '' };
  let rxRerender = 0;
  RX.handleInput({
    dataset: { rxPuyer: 'kg' },
    value: '20',
    closest: () => ({ querySelector: sel => (sel === '[data-rx-puyer-out]' ? puyerOutNode : null) })
  }, () => { rxRerender++; });
  assert.equal(rxRerender, 0, 'Puyer calculator inputs must patch output in-place without rerender()');
  assert.match(puyerOutNode.innerHTML, /240 mg/);

  RX.handleAction('rx-fav', { dataset: { id: 'oma' } }, () => {});
  const savedFav = JSON.parse(mockStorage.getItem('clined_coass_rx_fav_v1'));
  assert.ok(savedFav.ids.includes('oma'));
  const favFiltered = RX.filterItems('', 'Semua', 'fav');
  assert.equal(favFiltered.length, 1);
  assert.equal(favFiltered[0].id, 'oma');

  // 5. Status Pasien v418: 10 templates (+Mata, THT-KL, IGD/Anestesi, Forensik VeR) & zero-teardown live preview
  const wSg = loadBrowserScript('js/coass-status-gen.js', { localStorage: mockStorage, window: makeWin() });
  const SG = wSg.CLINED_COASS_STATUS_GEN;
  for (const tplId of ['mata', 'tht', 'igd_anestesi', 'forensik']) {
    SG.handleAction('sg-tpl', { dataset: { tpl: tplId } }, () => {});
    SG.handleAction('sg-fill-sample', { dataset: {} }, () => {});
    const viewHtml = SG.renderView({});
    assert.match(viewHtml, /data-sg-card/);
    assert.match(viewHtml, /data-sg-preview/);
    assert.doesNotMatch(viewHtml, /\son(?:click|change|input)=/i);
  }
  const previewNode = { textContent: '' };
  const piiNode = { innerHTML: '' };
  const stTitle = { textContent: '' };
  const stSub = { textContent: '' };
  const exportBtn = { disabled: false };
  const sgCard = {
    querySelector: sel => ({ '[data-sg-preview]': previewNode, '[data-sg-pii-slot]': piiNode, '[data-sg-sticky-title]': stTitle, '[data-sg-sticky-sub]': stSub }[sel] || null),
    querySelectorAll: () => [exportBtn]
  };
  let sgRerender = 0;
  SG.handleInput({ dataset: { sgInp: 'verLuka1' }, value: 'Luka robek regio frontal 3x1 cm tepi tidak rata', closest: () => sgCard }, () => { sgRerender++; });
  assert.equal(sgRerender, 0, 'Status Pasien typing must patch preview in-place without rebuilding DOM');
  assert.match(previewNode.textContent, /Luka robek regio frontal 3x1 cm/);

  // 6. Baca Penunjang v418: 7 modalities (+BNO 3 Posisi, Fraktur Ortopedi, CTG & Partograf)
  const wDx = loadBrowserScript('js/coass-diagnostics.js');
  const DX = wDx.CLINED_COASS_DIAGNOSTICS;
  const bno = DX.analyzeBno({ dilatation: 'small_bowel', rectalGas: 'kosong', stepLadder: true, freeAir: true, riglerSign: true, stone: 'ginjal_ureter' });
  assert.ok(bno.impressions.some(x => /PNEUMOPERITONEUM/.test(x)));
  assert.ok(bno.impressions.some(x => /Ileus Obstruktif Letak Tinggi/.test(x)));
  assert.ok(bno.alerts.some(a => /laparotomi cito/i.test(a)));

  const fx = DX.analyzeFracture({ bone: 'Tibia', side: 'Dextra', loc: '1/3 tengah', pattern: 'kominutif', displacement: 'displaced', openGrade: 'G3C', nvd: 'terganggu', compartment: true });
  assert.match(fx.reportText, /Gustilo-Anderson Derajat IIIC/);
  assert.ok(fx.alerts.some(a => /SINDROM KOMPARTEMEN/.test(a)));
  assert.ok(fx.alerts.some(a => /NVD TERGANGGU/.test(a)));

  const ctg = DX.analyzeCtg({ baseline: 95, variability: 'absent', accel: 'tidak', decel: 'lambat', his: 7, partograph: 'bertindak' });
  assert.match(ctg.cat, /KATEGORI III/);
  assert.ok(ctg.alerts.some(a => /TAKISISTOLE/.test(a)));
  assert.ok(ctg.alerts.some(a => /GARIS BERTINDAK/.test(a)));

  const dxHtml = DX.renderView();
  assert.match(dxHtml, /data-tab="bno"/);
  assert.match(dxHtml, /data-tab="fx"/);
  assert.match(dxHtml, /data-tab="ctg"/);

  // 7. CRDT sync parity in lib/sync-merge.mjs for the 3 new Co-Ass keys
  const { isValidSyncKey, mergeJsonKey } = await import('../lib/sync-merge.mjs');
  for (const k of ['clined_coass_bedside_v1', 'clined_coass_ausc_v1', 'clined_coass_rx_fav_v1']) {
    assert.equal(isValidSyncKey(k), true, `${k} must be a valid sync key`);
  }
  const mBed = JSON.parse(mergeJsonKey(
    'clined_coass_bedside_v1',
    JSON.stringify({ codeChecks: { 'cc_arrest:0': true }, procChecks: {}, updatedAt: 200 }),
    JSON.stringify({ codeChecks: {}, procChecks: { 'pr_iv:0': true }, updatedAt: 100 })
  ).value);
  assert.equal(mBed.codeChecks['cc_arrest:0'], true);

  const mAusc = JSON.parse(mergeJsonKey(
    'clined_coass_ausc_v1',
    JSON.stringify({ quizScore: 7, quizTotal: 10, updatedAt: 100 }),
    JSON.stringify({ quizScore: 9, quizTotal: 12, updatedAt: 200 })
  ).value);
  assert.equal(mAusc.quizScore, 9);
  assert.equal(mAusc.quizTotal, 12);

  const mFav = JSON.parse(mergeJsonKey(
    'clined_coass_rx_fav_v1',
    JSON.stringify({ ids: ['oma', 'cap'], updatedAt: 300 }),
    JSON.stringify({ ids: ['isk_bumil'], updatedAt: 100 })
  ).value);
  assert.deepEqual(mFav.ids, ['oma', 'cap']);
});

test('Co-Ass v419: rad_efusi/rad_sdh SVGs, sticky/modal clearance, dark mode + a11y, Quick-Switcher, offline media, 54 pedi Rx, 36 interactions, 36 PF, Landmark Quiz, 90 Drills, 16 SBAR & OSCE Circuit', async () => {
  const lsMap = new Map();
  const mockStorage = {
    getItem(k) { return lsMap.has(k) ? lsMap.get(k) : null; },
    setItem(k, v) { lsMap.set(k, String(v)); },
    removeItem(k) { lsMap.delete(k); }
  };
  const makeWin = () => ({ localStorage: mockStorage, CLINED_ONLINE_SYNC: { schedulePush() {} }, showToast() {} });

  // 1. CSS fixes: sticky bar clears floating nav, modal z-index > nav, style.css hides nav on .coass-modal-backdrop, dark mode parity, :focus-visible, 0 !important
  const coassCss = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.equal((coassCss.match(/!important/g) || []).length, 0, 'css/coass.css must remain strictly 0 !important');
  assert.match(coassCss, /\.coass-sticky-bar[\s\S]*?bottom:\s*calc\(76px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(coassCss, /\.coass-modal-backdrop[\s\S]*?z-index:\s*2147483100/);
  assert.match(coassCss, /:root\.dark \.coass-chart-sheet/);
  assert.match(coassCss, /:root\.dark \.coass-sig-pad-wrap/);
  assert.match(coassCss, /:root\.dark \.coass-aplus-tip/);
  assert.match(coassCss, /:root\.dark \.coass-empty-cta/);
  assert.match(coassCss, /:focus-visible/);
  const styleCss = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  assert.match(styleCss, /body:has\([^\n]*\.coass-modal-backdrop[^\n]*\)\s*#floatingDashboardNav/);

  // 2. Quick-Switcher, Compact ID Card, & True 100% Offline Jaga IGD (normal-values + SW COASS_OFFLINE_MEDIA)
  const appSrc = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  assert.match(appSrc, /coass-quick-switch/);
  assert.match(appSrc, /toggle-id-compact/);
  assert.match(appSrc, /coass-dl-compact-bar/);
  assert.match(appSrc, /WARM_COASS_MEDIA/);
  const ogSrc = fs.readFileSync(path.join(ROOT, 'js/online-guard.js'), 'utf8');
  assert.match(ogSrc, /'normal-values'/);
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(swSrc, /COASS_OFFLINE_MEDIA/);
  assert.match(swSrc, /h_normal\.mp3/);
  assert.match(swSrc, /ekg_pro_afib\.jpg/);

  // 3. Buku Saku Resep 4A pediatric expansion: 100% of Anak (IKA) + >=50 total pedi recipes
  const wRx = loadBrowserScript('js/coass-resep-buku.js', { localStorage: mockStorage, window: makeWin() });
  const RX = wRx.CLINED_COASS_RESEP_BUKU;
  const anakItems = RX.FORMULARY.filter(r => r.dept === 'Anak (IKA)');
  assert.equal(anakItems.filter(r => !r.pedi).length, 0, 'All Anak (IKA) recipes must have pediatric dosing');
  assert.ok(RX.FORMULARY.filter(r => r.pedi).length >= 50, 'At least 50 recipes must have pediatric dosing');
  const konjPedi = RX.calcPediDose(RX.FORMULARY.find(r => r.id === 'konj_bakteri').pedi, 12);
  assert.equal(konjPedi.perDoseMg, 150);

  // 4. Bedside v419: 40 drugs / 36 interactions (OAT Rifampisin, Triple Whammy, Allopurinol-Azatioprin) & 36 PF maneuvers (+6 Kulit, +3 Mata, +3 THT-KL)
  const wBed = loadBrowserScript('js/coass-bedside.js', { localStorage: mockStorage, window: makeWin() });
  const B = wBed.CLINED_COASS_BEDSIDE;
  assert.equal(B.DRUG_CATALOG.length, 40);
  assert.equal(B.INTERACTIONS.length, 36);
  assert.ok(B.INTERACTIONS.some(i => i.pair.includes('rifampisin') && i.pair.includes('warfarin')));
  assert.ok(B.INTERACTIONS.some(i => i.pair.includes('allopurinol') && i.pair.includes('azatioprin')));
  assert.ok(B.PF_MANEUVERS.length >= 36);
  assert.equal(B.PF_MANEUVERS.filter(m => m.dept === 'Kulit').length, 6);
  assert.equal(B.PF_MANEUVERS.filter(m => m.dept === 'Mata').length, 4);
  assert.equal(B.PF_MANEUVERS.filter(m => m.dept === 'THT-KL').length, 4);

  // 5. Auscultation Landmark Quiz (11 questions) + persistent lmScore CRDT merge
  const wAusc = loadBrowserScript('js/coass-auscultation.js', { localStorage: mockStorage, document: { getElementById: () => null, querySelector: () => null }, window: makeWin() });
  const A = wAusc.CLINED_COASS_AUSCULTATION;
  assert.equal(A.LANDMARK_QUIZ.length, 11);
  A.handleAction('ausc-cat', { dataset: { cat: 'landmark' } }, () => {});
  const lmHtml = A.renderPanel();
  assert.match(lmHtml, /Kuis Landmark Anatomi/);
  A.handleAction('ausc-lmpick', { dataset: { code: 'A' } }, () => {});
  const savedAusc = JSON.parse(mockStorage.getItem('clined_coass_ausc_v1'));
  assert.equal(savedAusc.lmScore, 1);
  assert.equal(savedAusc.lmTotal, 1);
  const { mergeJsonKey } = await import('../lib/sync-merge.mjs');
  const mergedLm = JSON.parse(mergeJsonKey(
    'clined_coass_ausc_v1',
    JSON.stringify({ quizScore: 2, quizTotal: 4, lmScore: 3, lmTotal: 4, updatedAt: 100 }),
    JSON.stringify({ quizScore: 5, quizTotal: 6, lmScore: 1, lmTotal: 2, updatedAt: 200 })
  ).value);
  assert.equal(mergedLm.lmScore, 3);
  assert.equal(mergedLm.lmTotal, 4);

  // 6. Clinical drills rad_efusi & rad_sdh SVGs + 16 SBAR + Flash-Drills + Multi-Station OSCE Circuit
  const sharedWin = makeWin();
  const sbox = { window: sharedWin, localStorage: mockStorage, document: { querySelector: () => null, getElementById: () => null }, setTimeout, clearTimeout, setInterval: () => 1, clearInterval: () => {} };
  for (const rel of ['js/coass-data.js', 'js/coass-rotation.js', 'js/coass-clinical.js']) loadBrowserScript(rel, sbox);
  const D = sharedWin.CLINED_COASS_DATA;
  const R = sharedWin.CLINED_COASS_ROTATION;
  const C = sharedWin.CLINED_COASS_CLINICAL_UI;
  assert.equal(D.SBAR_SCENARIOS.length, 16);
  assert.ok(D.SBAR_SCENARIOS.some(s => s.dept === 'Psikiatri'));
  assert.ok(D.SBAR_SCENARIOS.some(s => s.dept === 'Mata'));
  assert.ok(D.SBAR_SCENARIOS.some(s => s.dept === 'THT-KL'));
  assert.ok(D.SBAR_SCENARIOS.some(s => s.dept === 'Anestesi'));
  assert.ok(R.FLASH_DRILLS.length >= 90);

  // Verify rad_efusi & rad_sdh actually render SVGs in renderMod03!
  C.handleClinicalAction('drill-cat', { dataset: { cat: 'RADIOLOGI' } }, () => {});
  let sawEfusiSvg = false, sawSdhSvg = false;
  for (let step = 0; step < 6; step++) {
    const h = C.renderMod03();
    if (/Meniscus Sign/.test(h)) sawEfusiSvg = true;
    if (/SDH Bulan Sabit/.test(h)) sawSdhSvg = true;
    C.handleClinicalAction('drill-next', { dataset: {} }, () => {});
  }
  assert.equal(sawEfusiSvg, true, 'drill-rad-efusi must render CXR Meniscus Sign SVG');
  assert.equal(sawSdhSvg, true, 'drill-rad-sdh must render CT SDH Bulan Sabit SVG');

  // Verify OSCE Circuit 2-station flow & final summary report
  C.handleClinicalAction('osce-circuit-start', { dataset: { count: '2' } }, () => {});
  assert.match(C.renderMod11(), /Circuit OSCE Aktif — Stasiun 1 \/ 2/);
  C.handleClinicalAction('osce-circuit-next', { dataset: {} }, () => {});
  assert.match(C.renderMod11(), /Circuit OSCE Aktif — Stasiun 2 \/ 2/);
  C.handleClinicalAction('osce-circuit-next', { dataset: {} }, () => {});
  assert.match(C.renderMod11(), /Rapor Akhir Simulasi Circuit OSCE \(2 Stasiun\)/);
});

test('Co-Ass v420: privacy clearLocalData, offline views, Global Search, printable Rx + 62 pedi, 14 pump/KCl CVC, 46 PF, 22 OSCE, 17 Rx cases, 13 KIE, 115 drills & h_rub badge', async () => {
  const readRel = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const coassCss = readRel('css/coass.css');
  const guardJs = readRel('js/online-guard.js');
  const syncJs = readRel('js/online-sync.js');
  const storeJs = readRel('js/coass-store.js');
  const swJs = readRel('sw.js');
  const appJs = readRel('js/coass-app.js');
  const clinJs = readRel('js/coass-clinical.js');

  // 1. Zero !important, zero hardcoded #b91c1c/#b45309 in renderMod04, Global Search CSS present
  assert.equal((coassCss.match(/!important/g) || []).length, 0);
  assert.match(coassCss, /\.coass-gsearch-item/);
  assert.match(coassCss, /\.coass-ausc-synth-tag/);
  assert.doesNotMatch(clinJs, /color:#b91c1c|color:#b45309/);

  // 2. Account-switch privacy cleanup + Expanded Offline Views + dl-card-bg.jpg SW precache
  assert.match(storeJs, /async function clearLocalData\(/);
  assert.match(syncJs, /CLINED_COASS_STORE\?\.clearLocalData/);
  assert.match(syncJs, /clined_coass_id_compact_v1/);
  for (const v of ['mod01', 'mod02', 'mod03', 'mod04', 'mod05', 'mod07', 'mod09', 'mod11', 'drill', 'guidelines']) {
    assert.ok(guardJs.includes(`'${v}'`), `online-guard must allow offline view ${v}`);
  }
  assert.match(swJs, /assets\/coass\/dl-card-bg\.jpg/);

  // 3. Global Cross-Module Search, 10-tool Quick-Switcher, and / + Ctrl+K keyboard shortcuts
  assert.match(appJs, /function searchCoassContent\(/);
  assert.match(appJs, /act === 'home-jump-item'/);
  assert.match(appJs, /\['exam-atlas', 'PF-Guide'\]/);
  assert.match(appJs, /\['mod04', 'Alur DDx'\]/);
  assert.match(appJs, /e\.key === 'k' && \(e\.ctrlKey \|\| e\.metaKey\)/);

  const ls = new Map();
  const mockStorage = {
    getItem: k => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: k => ls.delete(k)
  };
  const makeWin = () => ({ localStorage: mockStorage, showToast: () => {}, addEventListener: () => {} });

  // 4. coass-store clearLocalData wipes fallback keys cleanly
  mockStorage.setItem('clined_coass_ls_v1_skdi_logs', '[{"id":"x"}]');
  const wStore = loadBrowserScript('js/coass-store.js', { localStorage: mockStorage, document: { addEventListener: () => {} }, window: makeWin() });
  await wStore.CLINED_COASS_STORE.clearLocalData();
  assert.equal(mockStorage.getItem('clined_coass_ls_v1_skdi_logs'), null);

  // 5. Resep Buku: 62 pediatric recipes, printable formal Rx HTML, and focusRecipe jump helper
  const wRx = loadBrowserScript('js/coass-resep-buku.js', { localStorage: mockStorage, window: makeWin() });
  const RX = wRx.CLINED_COASS_RESEP_BUKU;
  assert.equal(RX.FORMULARY.filter(r => r.pedi).length, 62);
  const printHtml = RX.buildPrintableRxHtml(RX.FORMULARY.find(r => r.id === 'pedikulosis'), 18);
  assert.match(printHtml, /BLANKO RESEP LATIHAN OSCE/);
  assert.match(printHtml, /Pedikulosis/);
  RX.focusRecipe('skabies');
  assert.match(RX.renderView(), /Cetak R\//);

  // 6. Bedside: 14 Syringe Pump presets (incl. Amiodaron mg/mnt & KCl >10 mEq/jam CVC warning) + 46 PF maneuvers
  const wBed = loadBrowserScript('js/coass-bedside.js', { localStorage: mockStorage, window: makeWin() });
  const B = wBed.CLINED_COASS_BEDSIDE;
  assert.equal(B.PUMP_PRESETS.length, 14);
  const fdAmio = new Map([['weightKg', '60'], ['doseVal', '1'], ['amt', '300'], ['totalMl', '50'], ['doseUnit', 'mg_min'], ['amtUnit', 'mg']]);
  B.handleSubmit('bed-pump-calc', { get: k => fdAmio.get(k) }, () => {});
  assert.match(B.renderSyringePumpTab(), /10\.00 mL\/jam/);
  const fdKcl = new Map([['weightKg', '60'], ['doseVal', '15'], ['amt', '25'], ['totalMl', '50'], ['doseUnit', 'meq_hr'], ['amtUnit', 'mEq']]);
  B.handleSubmit('bed-pump-calc', { get: k => fdKcl.get(k) }, () => {});
  assert.match(B.renderSyringePumpTab(), /Vena Sentral \(CVC\)/);
  assert.equal(B.PF_MANEUVERS.length, 46);
  assert.equal(B.PF_MANEUVERS.filter(m => m.dept === 'Anak').length, 6);
  assert.equal(B.PF_MANEUVERS.filter(m => m.dept === 'Obgyn').length, 5);
  assert.equal(B.PF_MANEUVERS.filter(m => m.dept === 'Psikiatri').length, 5);

  // 7. Data expansions: 22 OSCE stations, 17 Resep cases, 13 KIE visuals, 115 Flash-Drills, and h_rub synthesis badge
  const wData = loadBrowserScript('js/coass-data.js', { localStorage: mockStorage, window: makeWin() });
  const D = wData.CLINED_COASS_DATA;
  assert.equal(D.OSCE_STATIONS.length, 22);
  assert.equal(D.RESEP_CASES.length, 17);
  assert.equal(D.KIE_VISUALS.length, 13);
  assert.ok(D.KIE_VISUALS.some(k => k.id === 'kie-stroke'));
  assert.ok(D.KIE_VISUALS.some(k => k.id === 'kie-kejang-demam'));

  const wRot = loadBrowserScript('js/coass-rotation.js', { localStorage: mockStorage, window: makeWin() });
  assert.equal(wRot.CLINED_COASS_ROTATION.FLASH_DRILLS.length, 115);
  assert.ok(wRot.CLINED_COASS_ROTATION.FLASH_DRILLS.filter(f => f.dept === 'Ilmu Penyakit Dalam').length >= 13);

  const wAusc = loadBrowserScript('js/coass-auscultation.js', { localStorage: mockStorage, document: { getElementById: () => null, querySelector: () => null }, window: makeWin() });
  const A = wAusc.CLINED_COASS_AUSCULTATION;
  A.handleAction('ausc-pick', { dataset: { id: 'h_rub' } }, () => {});
  const rubHtml = A.renderPanel();
  assert.match(rubHtml, /coass-ausc-synth-tag/);
  assert.match(rubHtml, /Sintesis Web Audio/);
});



