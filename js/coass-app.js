/* CLINED Goes to Co-Ass · Main Application Shell, MOD-06 Shift Copilot, MOD-08 SKDI/Hands-On & Group Rooms
   3 Main Tabs:
   1. Alat Jaga & Latihan (MOD-06 Shift Copilot, MOD-04 DDx-Tree, MOD-01 SBAR, MOD-02 ResepLab, MOD-03 PenunjangDrill, MOD-05 KIE-Visual)
   2. Workspace Stase (MOD-08 SkillTracker SKDI & Hands-On, MOD-09 Clinical Knowledge Hub 80 Kasus + Protap Lokal, MOD-07 AppraiseKit & Referat Vault)
   3. Grup Stase (Multi-RS Rooms, Chief Vouch/Transfer, MOD-06 Handover Board, MOD-10 JagaSync, MOD-08 Radar Kasus, MOD-11 OSCE-Partner)
   Strict CSP: ZERO inline event handlers. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const state = {
    view: 'home',       // 'home' | 'mod06' | 'mod04' | 'mod01' | 'mod02' | 'mod03' | 'mod05' | 'mod08' | 'mod09' | 'mod07' | 'rooms' | 'handover' | 'mod10' | 'radar' | 'mod11'
    homeSearch: '',

    me: null,
    hospitals: [],
    rooms: [],
    directoryRooms: [],
    activeRoomId: null,
    roomListHospitalFilter: 'all',
    roomModal: null, // 'join' | 'create' | null
    roomModalHint: '',
    roomMembers: [],
    handovers: [],
    skdiLogs: [],
    radarPosts: [],
    protaps: [],
    appraiseNotes: [],
    examinerQuestions: [],
    referatFiles: [],
    referatRequests: [],
    referatScope: 'room', // 'room' (RS + Stase Room aktif) | 'rs' (Semua stase di RS aktif)
    roomShowAddPanel: false,
    roomAddTab: 'join',
    handoverShowForm: false,
    radarShowForm: false,
    jagaHolidays: [],
    jagaSchedules: [],
    jagaSwaps: [],

    // MOD-06 Copilot local state
    copilotTab: 'calc', // 'calc' | 'soap' | 'alarm'
    calcTab: 'pedi',
    calcOut: '',
    nightShiftMode: false,
    soapDraft: { bed: '', s: '', o: '', a: '', p: '' },
    soapWarning: null,
    alarms: [],
    alarmTimerId: null,
    swapDraft: null,

    // MOD-08 Filters & SKDI 2026 Per-Stase Catalog
    skdiTab: 'logbook', // 'logbook' | 'catalog'
    skdiShowForm: false,
    skdiFormDept: '',
    skdiFormPreset: null,
    skdiCatalogDept: '',
    skdiCatalogQuery: '',
    skdiFilterSkill: 'ALL',
    skdiFilterDept: 'ALL',
    skdiShowTrash: false,

    // Onboarding guide
    guideDismissed: (() => { try { return localStorage.getItem('clined_coass_guide_done_v1') === '1'; } catch { return false; } })(),

    // Handover filter
    handoverFilter: 'active',

    // Sync badge
    syncStatus: { online: true, syncing: false, pendingCount: 0, label: 'Tersimpan di Server' },
    booted: false,
    showVerifyModal: false
  };

  function store() { return window.CLINED_COASS_STORE; }
  function clinicalUI() { return window.CLINED_COASS_CLINICAL_UI; }
  function coassData() { return window.CLINED_COASS_DATA || {}; }
  function skdi2026() { return window.CLINED_COASS_SKDI_2026 || null; }

  function normDept(d) {
    return skdi2026()?.normalizeDept ? skdi2026().normalizeDept(d) : String(d || 'IPD');
  }

  function getAllSkdiSkills() {
    const s26 = skdi2026();
    if (s26?.ALL_SKILLS?.length) return s26.ALL_SKILLS;
    return coassData().SKDI_4A_SKILLS || [];
  }

  function activeRoom() {
    return state.rooms.find(r => String(r.id) === String(state.activeRoomId)) || state.rooms[0] || null;
  }

  function roomLabel(r) {
    if (!r) return '';
    return `${r.department} — ${r.hospital_name || 'RS'} (${r.period_label || ''})`;
  }

  function activeHospital() {
    const r = activeRoom();
    if (!r) return state.hospitals[0] || null;
    return state.hospitals.find(h => Number(h.id) === Number(r.hospital_id)) || { id: r.hospital_id, name: r.hospital_name || 'RS Jejaring' };
  }

  function playChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.52);
    } catch {}
  }

  /* ── Data Loaders ───────────────────────────────────────────────────── */
  async function loadCore() {
    const st = store();
    if (!st) return;
    try {
      const [profRes, dirRes] = await Promise.all([
        st.apiFetch('/api/coass/profile').catch(() => null),
        st.apiFetch('/api/coass/rooms/directory').catch(() => null)
      ]);
      if (profRes) {
        const curUser = window.authCurrentUser?.() || {};
        state.me = Object.assign({ id: curUser.id }, profRes.profile || {});
        if (Array.isArray(profRes.hospitals)) state.hospitals = profRes.hospitals;
        if (Array.isArray(profRes.rooms)) {
          state.rooms = profRes.rooms;
          if (state.activeRoomId && !state.rooms.some(r => String(r.id) === String(state.activeRoomId))) {
            state.activeRoomId = null;
          }
          if (!state.activeRoomId && state.rooms.length) state.activeRoomId = state.rooms[0].id;
        }
      }
      if (Array.isArray(dirRes?.rooms)) state.directoryRooms = dirRes.rooms;
    } catch {}
    state.skdiLogs = await st.pullSkdiFromServer();
    await loadRoomScoped();
  }

  async function loadRoomScoped() {
    const st = store();
    const room = activeRoom();
    const hosp = activeHospital();
    if (!st) return;
    if (hosp) {
      const [protRes, radRes, exRes] = await Promise.all([
        st.apiFetch(`/api/coass/protap?hospitalId=${hosp.id}`).catch(() => null),
        st.apiFetch(`/api/coass/radar?hospitalId=${hosp.id}`).catch(() => null),
        st.apiFetch(`/api/coass/examiner-qa?hospitalId=${hosp.id}`).catch(() => null)
      ]);
      if (Array.isArray(protRes?.notes)) state.protaps = protRes.notes;
      if (Array.isArray(radRes?.posts)) state.radarPosts = radRes.posts;
      if (Array.isArray(exRes?.questions)) state.examinerQuestions = exRes.questions;
    }
    const refQs = new URLSearchParams();
    if (hosp?.id) refQs.set('hospitalId', String(hosp.id));
    if (room && state.referatScope !== 'rs' && room.department) {
      refQs.set('department', String(room.department));
    }
    const refUrl = refQs.toString() ? `/api/coass/referat?${refQs.toString()}` : '/api/coass/referat';
    const [appRes, refRes] = await Promise.all([
      st.apiFetch(room ? `/api/coass/appraise?roomId=${encodeURIComponent(room.id)}` : '/api/coass/appraise').catch(() => null),
      st.apiFetch(refUrl).catch(() => null)
    ]);
    if (Array.isArray(appRes?.notes)) state.appraiseNotes = appRes.notes;
    if (Array.isArray(refRes?.referats)) state.referatFiles = refRes.referats;
    if (Array.isArray(refRes?.requests)) state.referatRequests = refRes.requests;

    if (room) {
      state.handovers = await st.pullHandoverFromServer(room.id);
      const [memRes, jagaRes] = await Promise.all([
        st.apiFetch(`/api/coass/rooms/${encodeURIComponent(room.id)}/members`).catch(() => null),
        st.apiFetch(`/api/coass/jaga?roomId=${encodeURIComponent(room.id)}`).catch(() => null)
      ]);
      if (Array.isArray(memRes?.members)) state.roomMembers = memRes.members;
      if (jagaRes) {
        state.jagaHolidays = jagaRes.holidays || [];
        state.jagaSchedules = jagaRes.schedules || [];
        state.jagaSwaps = jagaRes.swaps || [];
      }
    }
  }

  /* ── MOD-06: Shift Copilot (3 Clean Segmented Tabs: 1 Task per Screen) ─ */
  function renderMod06() {
    return `<div class="coass-card-night ${state.nightShiftMode ? 'is-night' : ''}">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/ambulance-igd.svg" alt="" width="22" height="22"> Kalkulator &amp; Catatan Jaga</h3>
          <small>Pilih 1 alat di bawah. Semua langsung jalan tanpa sinyal (100% offline).</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-night">${state.nightShiftMode ? '☀️ Terang' : '🌙 Gelap'}</button>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'calc' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="calc">🧮 Kalkulator</button>
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'soap' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="soap">📝 Catatan SOAP</button>
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'alarm' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="alarm">⏰ Alarm${state.alarms.length ? ` (${state.alarms.length})` : ''}</button>
      </div>

      ${state.copilotTab === 'calc' ? `
        <div class="coass-howto">💡 <span><b>Cara pakai:</b> Pilih jenis hitungan di bawah → masukkan angka pasien → klik <b>Hitung</b>.</span></div>
        <div class="coass-subnav">
          ${[
            ['pedi', '👶 Dosis Anak'],
            ['fluid', '💧 Cairan Infus'],
            ['elec', '⚗️ Natrium / Kalium'],
            ['scores', '📊 GCS · CURB · Wells']
          ].map(([id, lbl]) => `<button type="button" class="coass-pill-btn ${state.calcTab === id ? 'active' : ''}" data-coass-act="calc-tab" data-tab="${id}">${lbl}</button>`).join('')}
        </div>

        ${state.calcTab === 'pedi' ? `<form class="coass-list-item" data-coass-submit="calc-pedi">
          <div class="coass-grid-3">
            <div class="coass-field"><label>Berat Badan Anak (kg)</label><input name="kg" type="number" step="0.1" min="1" max="100" class="coass-input" value="12" required></div>
            <div class="coass-field"><label>Pilih Obat</label>
              <select name="drug" class="coass-select">
                <option value="pct">Parasetamol (10-15 mg/kg/kali)</option>
                <option value="amox">Amoksisilin (40-50 mg/kg/hr)</option>
                <option value="ceftri">Ceftriaxone IV (50-100 mg/kg/hr)</option>
                <option value="diaz">Diazepam IV Kejang (0.3-0.5 mg/kg)</option>
                <option value="fenitoin">Fenitoin Loading IV (20 mg/kg)</option>
              </select>
            </div>
            <div class="coass-field"><label>Sirup (mg per 5 mL)</label><input name="conc" type="number" step="1" class="coass-input" value="120"></div>
          </div>
          <button type="submit" class="coass-btn">Hitung Dosis Aman</button>
        </form>` : ''}

        ${state.calcTab === 'fluid' ? `<form class="coass-list-item" data-coass-submit="calc-fluid">
          <div class="coass-grid-3">
            <div class="coass-field"><label>Berat Badan (kg)</label><input name="kg" type="number" step="0.5" min="1" class="coass-input" value="60" required></div>
            <div class="coass-field"><label>% Luka Bakar (kosongkan = Rumatan)</label><input name="tbsa" type="number" step="1" min="0" max="100" class="coass-input" placeholder="0 = Holliday-Segar"></div>
            <div class="coass-field"><label>Set Infus</label><select name="drop" class="coass-select"><option value="20">Makro (20 tpm/mL)</option><option value="60">Mikro (60 tpm/mL)</option></select></div>
          </div>
          <button type="submit" class="coass-btn">Hitung Cairan &amp; Tetes/Menit</button>
        </form>` : ''}

        ${state.calcTab === 'elec' ? `<form class="coass-list-item" data-coass-submit="calc-elec">
          <div class="coass-grid-3">
            <div class="coass-field"><label>Berat Badan (kg)</label><input name="kg" type="number" step="0.5" class="coass-input" value="60" required></div>
            <div class="coass-field"><label>Natrium (mEq/L)</label><input name="na" type="number" step="0.5" class="coass-input" value="118"></div>
            <div class="coass-field"><label>Kalium (mEq/L)</label><input name="k" type="number" step="0.1" class="coass-input" value="2.7"></div>
          </div>
          <button type="submit" class="coass-btn">Hitung Koreksi Aman</button>
        </form>` : ''}

        ${state.calcTab === 'scores' ? `<form class="coass-list-item" data-coass-submit="calc-scores">
          <div class="coass-grid-3">
            <div class="coass-field"><label>GCS Eye (1-4)</label><input name="e" type="number" min="1" max="4" class="coass-input" value="4"></div>
            <div class="coass-field"><label>GCS Verbal (1-5)</label><input name="v" type="number" min="1" max="5" class="coass-input" value="5"></div>
            <div class="coass-field"><label>GCS Motor (1-6)</label><input name="m" type="number" min="1" max="6" class="coass-input" value="6"></div>
          </div>
          <div style="font-size:12px;font-weight:800;margin:6px 0 4px">CURB-65 (Pneumonia):</div>
          <div class="coass-row-actions" style="font-size:12.5px;margin-bottom:8px">
            <label><input type="checkbox" name="c_conf"> Confusion</label>
            <label><input type="checkbox" name="c_urea"> Urea &gt;42</label>
            <label><input type="checkbox" name="c_rr"> RR &ge;30</label>
            <label><input type="checkbox" name="c_bp"> BP &lt;90/60</label>
            <label><input type="checkbox" name="c_age"> Usia &ge;65</label>
          </div>
          <div style="font-size:12px;font-weight:800;margin:6px 0 4px">Wells Score (Emboli Paru):</div>
          <div class="coass-row-actions" style="font-size:12px;margin-bottom:8px">
            <label><input type="checkbox" name="w_dvt"> Tanda DVT (+3)</label>
            <label><input type="checkbox" name="w_alt"> PE Paling Mungkin (+3)</label>
            <label><input type="checkbox" name="w_hr"> HR &gt;100 (+1.5)</label>
            <label><input type="checkbox" name="w_immob"> Imobilisasi/Op (+1.5)</label>
            <label><input type="checkbox" name="w_prev"> Riwayat DVT/PE (+1.5)</label>
            <label><input type="checkbox" name="w_hemo"> Hemoptisis (+1)</label>
            <label><input type="checkbox" name="w_malig"> Keganasan (+1)</label>
          </div>
          <button type="submit" class="coass-btn">Hitung Skor Klinis</button>
        </form>` : ''}

        ${state.calcOut ? `<div class="coass-result-box">${state.calcOut}</div>` : ''}
      ` : ''}

      ${state.copilotTab === 'soap' ? `
        <div class="coass-howto">💡 <span><b>Cara pakai:</b> Tulis pakai inisial/Bed saja (tanpa nama lengkap / No. RM), lalu klik <b>Salin SOAP</b> untuk ditempel ke WA/EMR.</span></div>
        <div class="coass-list-item">
          ${state.soapWarning ? `<div class="coass-alert-red">🚨 ${esc(state.soapWarning)}</div>` : ''}
          <div class="coass-field"><label>Bed / Inisial Pasien</label><input class="coass-input" data-coass-soap="bed" value="${esc(state.soapDraft.bed)}" placeholder="Contoh: Bed 4 / Tn. A"></div>
          <div class="coass-field"><label>S — Keluhan Pasien (Subjective)</label><textarea class="coass-textarea" rows="2" data-coass-soap="s" placeholder="Sesak berkurang, demam turun...">${esc(state.soapDraft.s)}</textarea></div>
          <div class="coass-field"><label>O — TTV, PF &amp; Lab (Objective)</label><textarea class="coass-textarea" rows="2" data-coass-soap="o" placeholder="GCS 15, TD 120/80, N 84, RR 20, SpO2 98%...">${esc(state.soapDraft.o)}</textarea></div>
          <div class="coass-field"><label>A — Diagnosis Kerja (Assessment)</label><input class="coass-input" data-coass-soap="a" value="${esc(state.soapDraft.a)}" placeholder="Contoh: CAP perbaikan hari ke-2"></div>
          <div class="coass-field"><label>P — Rencana Terapi &amp; Follow-up (Plan)</label><textarea class="coass-textarea" rows="2" data-coass-soap="p" placeholder="Lanjut antibiotik, cek DPL ulang besok...">${esc(state.soapDraft.p)}</textarea></div>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-wa" data-coass-act="soap-copy">📋 Salin Teks SOAP</button>
            <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="soap-clear">🗑️ Bersihkan</button>
          </div>
        </div>
      ` : ''}

      ${state.copilotTab === 'alarm' ? `
        <div class="coass-howto">💡 <span><b>Cara pakai:</b> Buat pengingat cepat saat jaga (misal cek GDS ulang 15 menit lagi atau cek lab Bed 3).</span></div>
        <div class="coass-list-item">
          <form data-coass-submit="alarm-add">
            <div class="coass-grid-2">
              <div class="coass-field"><label>Tugas Pengingat (Pakai Bed/Inisial)</label><input name="label" class="coass-input" required placeholder="Contoh: Bed 3 · Cek GDS ulang"></div>
              <div class="coass-field"><label>Bunyikan dalam (menit)</label><input name="minutes" type="number" min="1" max="480" class="coass-input" value="15" required></div>
            </div>
            <button type="submit" class="coass-btn">+ Pasang Alarm Jaga</button>
          </form>
          <div style="margin-top:12px" id="coassAlarmList">
            ${state.alarms.map(al => {
              const rem = Math.max(0, Math.ceil((al.endsAt - Date.now()) / 1000));
              return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line)">
                <span style="font-size:13px"><b>${esc(al.label)}</b> · <span class="coass-badge ${rem === 0 ? 'coass-badge-red' : 'coass-badge-amber'}">${rem === 0 ? 'WAKTUNYA CEK!' : `${Math.floor(rem / 60)}m ${rem % 60}d`}</span></span>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="alarm-del" data-id="${esc(al.id)}">✕</button>
              </div>`;
            }).join('') || '<div style="font-size:12.5px;color:var(--muted);margin-top:8px">Belum ada alarm aktif.</div>'}
          </div>
        </div>
      ` : ''}
    </div>`;
  }

  /* ── MOD-08: Logbook & Kompetensi SKDI 2026 per Stase (KKI 2183/2026) ─ */
  function slugCode(prefix, text) {
    return `${prefix}-${String(text || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 22)}`;
  }

  function renderMod08() {
    const s26 = skdi2026();
    const staseList = s26?.STASE_LIST || [];
    const catalog = getAllSkdiSkills();
    const depts = s26?.DEPARTMENTS || coassData().DEPARTMENTS || ['IPD', 'Bedah', 'Anak', 'Obgyn'];
    const units = coassData().UNITS || ['IGD', 'Bangsal', 'Poli Rawat Jalan', 'OK', 'VK/Kamar Bersalin'];
    const levels = coassData().PARTICIPATION_LEVELS || [];
    const room = activeRoom();
    const activeStaseDept = room ? normDept(room.department) : '';
    const visibleLogs = state.skdiLogs.filter(x => state.skdiShowTrash ? !!x.deleted_at : !x.deleted_at);
    const activeLogs = state.skdiLogs.filter(x => !x.deleted_at);

    const filteredLogs = visibleLogs.filter(x => {
      if (state.skdiFilterDept !== 'ALL' && normDept(x.department) !== state.skdiFilterDept) return false;
      if (state.skdiFilterSkill !== 'ALL' && (x.skdi_code || x.skill_code) !== state.skdiFilterSkill) return false;
      return true;
    }).sort((a, b) => new Date(b.logged_at || b.updated_at || 0) - new Date(a.logged_at || a.updated_at || 0));

    const handsOnTotal = activeLogs.filter(x => x.participation_level === 'hands_on').length;
    const uniqueSkills = new Set(activeLogs.filter(x => x.entry_type !== 'case').map(x => x.skdi_code || x.skill_code)).size;
    const orderedStases = [...staseList].sort((a, b) => (a.dept === activeStaseDept ? -1 : (b.dept === activeStaseDept ? 1 : 0)));
    const deptGroups = orderedStases.map(st => {
      const doneSkills = st.procedures.filter(p => activeLogs.some(l => (l.skdi_code || l.skill_code) === p.code)).length;
      const loggedCases = activeLogs.filter(l => normDept(l.department) === st.dept && l.entry_type === 'case').length;
      const pct = st.procedures.length ? Math.round((doneSkills / st.procedures.length) * 100) : 0;
      return { dept: st.dept, label: st.label, done: doneSkills, total: st.procedures.length, cases: loggedCases, pct, isActive: st.dept === activeStaseDept };
    });

    const formDept = normDept(state.skdiFormPreset?.dept || state.skdiFormDept || (state.skdiFilterDept !== 'ALL' ? state.skdiFilterDept : (activeStaseDept || 'IPD')));
    const formStase = s26?.getStase ? s26.getStase(formDept) : (staseList[0] || { dept: formDept, procedures: [], diseasesTuntas: [], diseasesRujuk: [] });
    const presetCode = state.skdiFormPreset?.code || '';

    const catDept = normDept(state.skdiCatalogDept || (state.skdiFilterDept !== 'ALL' ? state.skdiFilterDept : (activeStaseDept || 'IPD')));
    const catStase = s26?.getStase ? s26.getStase(catDept) : formStase;
    const cq = String(state.skdiCatalogQuery || '').trim().toLowerCase();
    const matchQ = txt => !cq || String(txt || '').toLowerCase().includes(cq);
    const catProcs = (catStase.procedures || []).filter(p => matchQ(`${p.name} ${p.icd10 || ''}`));
    const catTuntas = (catStase.diseasesTuntas || []).filter(matchQ);
    const catRujuk = (catStase.diseasesRujuk || []).filter(matchQ);

    const logCountByCode = code => activeLogs.filter(l => (l.skdi_code || l.skill_code) === code).length;
    const tab = state.skdiTab === 'catalog' ? 'catalog' : 'logbook';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/analytics-chart.svg" alt="" width="22" height="22"> Logbook &amp; Target SKDI 2026</h3>
          <small>Sesuai <b>KKI No. HK.01.02/KKI/2183/2026</b> (13 Stase) · Tercatat: <b>${activeLogs.length}</b> · Hands-On: <b>${handsOnTotal}</b> · Prosedur: <b>${uniqueSkills}/${catalog.length}</b>.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="skdi-toggle-form">${state.skdiShowForm ? '✕ Tutup Form' : '+ Catat'}</button>
          <a class="coass-btn coass-btn-blue coass-btn-sm" href="https://drive.google.com/file/d/1YG0JI8GgcoMn_dp-Nl9nUGwJFcQJxPxL/view" target="_blank" rel="noopener noreferrer">📄 PDF SKDI</a>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="export-csv">📊 CSV</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="export-print">🖨️ PDF</button>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${tab === 'logbook' ? 'active' : ''}" data-coass-act="skdi-tab" data-tab="logbook">📋 Logbook Saya (${activeLogs.length})</button>
        <button type="button" class="coass-seg-btn ${tab === 'catalog' ? 'active' : ''}" data-coass-act="skdi-tab" data-tab="catalog">📖 Kompetensi per Stase (SKDI 2026)</button>
      </div>

      ${state.skdiShowForm ? `<form class="coass-list-item" data-coass-submit="skdi-add" style="margin-bottom:12px">
        <b>+ Catat Prosedur / Kasus SKDI 2026 — Stase ${esc(formDept)}</b>
        <div class="coass-grid-3" style="margin-top:8px">
          <div class="coass-field"><label>Stase (13 Stase SKDI 2026)</label>
            <select name="department" class="coass-select" data-coass-change="skdi-form-dept">
              ${depts.map(d => `<option value="${esc(d)}" ${d === formDept ? 'selected' : ''}>${esc(d)}${d === activeStaseDept ? ' (Stase Room Aktif)' : ''}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Prosedur / Penyakit SKDI 2026</label>
            <select name="skillCode" class="coass-select">
              <optgroup label="🛠️ Prosedur (${esc(formDept)})">
                ${(formStase.procedures || []).map(p => `<option value="${esc(p.code)}" ${presetCode === p.code ? 'selected' : ''}>${esc(p.name)}${p.icd10 ? ` [${esc(p.icd10)}]` : ''}</option>`).join('')}
              </optgroup>
              <optgroup label="✅ SKDI 4A (${esc(formDept)})">
                ${(formStase.diseasesTuntas || []).map(dis => {
                  const c = slugCode('TUNTAS', dis);
                  return `<option value="${esc(c)}" data-entry-type="case" ${presetCode === c ? 'selected' : ''}>[SKDI 4A] ${esc(dis)}</option>`;
                }).join('')}
              </optgroup>
              <optgroup label="🚑 SKDI 3A/3B (${esc(formDept)})">
                ${(formStase.diseasesRujuk || []).map(dis => {
                  const c = slugCode('RUJUK', dis);
                  return `<option value="${esc(c)}" data-entry-type="case" ${presetCode === c ? 'selected' : ''}>[SKDI 3A/3B] ${esc(dis)}</option>`;
                }).join('')}
              </optgroup>
              <option value="CUSTOM">Lainnya (Ketik di Catatan)</option>
            </select>
          </div>
          <div class="coass-field"><label>Peran Kamu</label>
            <select name="participationLevel" class="coass-select">
              ${levels.map(l => `<option value="${esc(l.value)}" ${l.value === 'hands_on' ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Lokasi Unit</label>
            <select name="unitLocation" class="coass-select">
              ${units.map(u => `<option value="${esc(u)}">${esc(u)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Inisial Pembimbing (opsional)</label><input name="supervisorInitial" class="coass-input" placeholder="dr. R / Ns. D"></div>
          <div class="coass-field"><label>Tanggal</label><input name="performedAt" type="date" class="coass-input" value="${new Date().toISOString().slice(0, 10)}"></div>
        </div>
        <div class="coass-grid-2">
          <div class="coass-field"><label>Catatan Teknis (tanpa nama/No. RM pasien)</label><input name="technicalNotes" class="coass-input" placeholder="Contoh: IV line 20G 1x tusuk berhasil / pasien KAD GDS 410"></div>
          <div class="coass-field"><label>Refleksi Belajar (opsional)</label><input name="reflection" class="coass-input" placeholder="Hal yang perlu diingat untuk berikutnya..."></div>
        </div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">💾 Simpan ke Logbook</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-toggle-form">Batal</button>
        </div>
      </form>` : ''}

      ${tab === 'logbook' ? `
        <div class="coass-grid-3" style="margin-bottom:12px">
          ${deptGroups.map(g => `<button type="button" class="coass-list-item" style="margin:0;padding:10px 12px;text-align:left;cursor:pointer;${state.skdiFilterDept === g.dept ? 'border-color:var(--sky)' : ''}" data-coass-act="skdi-pick-dept" data-dept="${esc(g.dept)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:12px;font-weight:800">
              <span>${g.isActive ? '★ ' : ''}${esc(g.dept)}</span>
              <span>${g.done}/${g.total}</span>
            </div>
            <div class="coass-prog-track"><div class="coass-prog-fill" style="width:${g.pct}%"></div></div>
            ${g.cases ? `<div style="font-size:10.5px;color:var(--muted);margin-top:3px">+ ${g.cases} kasus penyakit</div>` : ''}
          </button>`).join('')}
        </div>

        <div class="coass-card-head" style="margin-bottom:8px">
          <div class="coass-row-actions">
            <select class="coass-room-select-inline" data-coass-change="skdi-filter-dept" aria-label="Filter Stase">
              <option value="ALL" ${state.skdiFilterDept === 'ALL' ? 'selected' : ''}>Semua Stase (13)</option>
              ${depts.map(d => `<option value="${esc(d)}" ${state.skdiFilterDept === d ? 'selected' : ''}>Stase ${esc(d)}</option>`).join('')}
            </select>
            <select class="coass-room-select-inline" data-coass-change="skdi-filter-skill" aria-label="Filter Prosedur">
              <option value="ALL">Semua Prosedur</option>
              ${catalog.filter(s => state.skdiFilterDept === 'ALL' || s.dept === state.skdiFilterDept).map(s => `<option value="${esc(s.code)}" ${state.skdiFilterSkill === s.code ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-toggle-trash">${state.skdiShowTrash ? '← Aktif' : '🗑️ Sampah'}</button>
        </div>

        <div>
          ${filteredLogs.map(row => {
            const lvlBadge = row.participation_level === 'hands_on' ? 'coass-badge-green' : (row.participation_level === 'assist' ? 'coass-badge-amber' : 'coass-badge-slate');
            const rowCode = String(row.skdi_code || row.skill_code || '');
            const catMatch = catalog.find(s => s.code === rowCode);
            const displaySkill = row.skill_name || catMatch?.name || rowCode || 'Tindakan Klinik';
            const skdiBadge = rowCode.startsWith('TUNTAS-')
              ? '<span class="coass-badge coass-badge-green">SKDI 4A</span>'
              : (rowCode.startsWith('RUJUK-')
                ? '<span class="coass-badge coass-badge-amber">SKDI 3A/3B</span>'
                : (catMatch ? '<span class="coass-badge">SKDI</span>' : ''));
            return `<div class="coass-list-item">
              <div class="coass-card-head" style="margin-bottom:4px">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
                  <span class="coass-badge ${lvlBadge}">${esc(row.participation_level)}</span>
                  <span class="coass-badge">${esc(normDept(row.department))} · ${esc(row.unit_location)}</span>
                  ${skdiBadge}
                  ${catMatch?.icd10 ? `<span class="coass-badge coass-badge-slate">ICD-10: ${esc(catMatch.icd10)}</span>` : ''}
                  <b>${esc(displaySkill)}</b>
                </div>
                <small>${esc(String(row.logged_at || row.updated_at || '').slice(0, 10))}${row.supervisor_initial ? ` · ${esc(row.supervisor_initial)}` : ''}</small>
              </div>
              ${row.technical_notes ? `<div style="font-size:12.5px"><b>Teknis:</b> ${esc(row.technical_notes)}</div>` : ''}
              ${row.reflection ? `<div style="font-size:12px;opacity:.85;margin-top:2px"><b>Refleksi:</b> ${esc(row.reflection)}</div>` : ''}
              <div class="coass-row-actions" style="margin-top:6px">
                ${row.deleted_at
                  ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="skdi-restore" data-id="${esc(row.id)}">♻️ Pulihkan</button>
                     <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="skdi-hard-delete" data-id="${esc(row.id)}">✕ Hapus Permanen</button>`
                  : `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-delete" data-id="${esc(row.id)}">🗑️ Sampah</button>`}
              </div>
            </div>`;
          }).join('') || `<div class="coass-list-item">${state.skdiShowTrash ? 'Tempat sampah kosong.' : 'Belum ada catatan pada filter ini. Klik <b>+ Catat</b> di atas atau pilih langsung dari tab <b>Kompetensi per Stase</b>.'}</div>`}
        </div>
      ` : `
        <div class="coass-subnav" style="margin-bottom:10px">
          ${orderedStases.map(st => `<button type="button" class="coass-pill-btn ${catDept === st.dept ? 'active' : ''}" data-coass-act="skdi-cat-dept" data-dept="${esc(st.dept)}">${st.dept === activeStaseDept ? '★ ' : ''}${esc(st.dept)}</button>`).join('')}
        </div>

        <div class="coass-list-item" style="margin-bottom:10px">
          <b>${esc(catStase.label || catDept)}</b>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
            <span class="coass-badge coass-badge-green">SKDI 4A · ${(catStase.diseasesTuntas || []).length}</span>
            <span class="coass-badge coass-badge-amber">SKDI 3A/3B · ${(catStase.diseasesRujuk || []).length}</span>
            <span class="coass-badge">Prosedur · ${(catStase.procedures || []).length}</span>
          </div>
        </div>

        <div class="coass-field">
          <input type="search" class="coass-input" data-coass-input="skdi-cat-search" value="${esc(state.skdiCatalogQuery)}" placeholder="Cari penyakit, prosedur, atau kode ICD-10 di stase ${esc(catDept)}...">
        </div>

        <details class="coass-list-item" open>
          <summary style="cursor:pointer;font-weight:900;font-size:13.5px">🛠️ Prosedur Klinis (${catProcs.length})</summary>
          <div style="margin-top:8px">
            ${catProcs.map(p => {
              const cnt = logCountByCode(p.code);
              return `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--line)">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px">
                  <b>${esc(p.name)}</b>
                  <span class="coass-badge">SKDI</span>
                  ${p.icd10 ? `<span class="coass-badge coass-badge-slate">${esc(p.icd10)}</span>` : ''}
                  <span class="coass-badge ${cnt >= (p.target || 1) ? 'coass-badge-green' : 'coass-badge-amber'}">${cnt}/${p.target || 3}</span>
                </div>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-quick-log" data-dept="${esc(catDept)}" data-code="${esc(p.code)}" data-name="${esc(p.name)}" data-type="skill">+ Catat</button>
              </div>`;
            }).join('') || '<div style="font-size:12px;color:var(--muted);margin-top:6px">Tidak ada prosedur cocok.</div>'}
          </div>
        </details>

        <details class="coass-list-item" open>
          <summary style="cursor:pointer;font-weight:900;font-size:13.5px">✅ SKDI 4A (${catTuntas.length})</summary>
          <div style="margin-top:8px">
            ${catTuntas.map(dis => {
              const c = slugCode('TUNTAS', dis);
              const cnt = logCountByCode(c);
              return `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px">
                  <span>${cnt ? '✅ ' : ''}<b>${esc(dis)}</b></span>
                  <span class="coass-badge coass-badge-green">SKDI 4A</span>
                  ${cnt ? `<span class="coass-badge coass-badge-green">${cnt}×</span>` : ''}
                </div>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-quick-log" data-dept="${esc(catDept)}" data-code="${esc(c)}" data-name="[SKDI 4A] ${esc(dis)}" data-type="case">+ Catat</button>
              </div>`;
            }).join('') || '<div style="font-size:12px;color:var(--muted);margin-top:6px">Tidak ada penyakit cocok.</div>'}
          </div>
        </details>

        <details class="coass-list-item" ${cq ? 'open' : ''}>
          <summary style="cursor:pointer;font-weight:900;font-size:13.5px">🚑 SKDI 3A/3B (${catRujuk.length})</summary>
          <div style="margin-top:8px">
            ${catRujuk.map(dis => {
              const c = slugCode('RUJUK', dis);
              const cnt = logCountByCode(c);
              return `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px">
                  <span>${cnt ? '✅ ' : ''}<b>${esc(dis)}</b></span>
                  <span class="coass-badge coass-badge-amber">SKDI 3A/3B</span>
                  ${cnt ? `<span class="coass-badge coass-badge-amber">${cnt}×</span>` : ''}
                </div>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-quick-log" data-dept="${esc(catDept)}" data-code="${esc(c)}" data-name="[SKDI 3A/3B] ${esc(dis)}" data-type="case">+ Catat</button>
              </div>`;
            }).join('') || '<div style="font-size:12px;color:var(--muted);margin-top:6px">Tidak ada penyakit cocok.</div>'}
          </div>
        </details>
      `}
    </div>`;
  }

  /* ── Level 1: Daftar Room RS (Lobby List — Like Classroom / WA) ─────── */
  function renderRoomList() {
    const active = activeRoom();
    const filterHosp = state.roomListHospitalFilter || 'all';
    const otherRooms = (state.directoryRooms || []).filter(r => {
      if (r.is_member) return false;
      if (filterHosp !== 'all' && String(r.hospital_id) !== String(filterHosp)) return false;
      return true;
    });
    const myRoomsFiltered = (state.rooms || []).filter(r =>
      filterHosp === 'all' || String(r.hospital_id) === String(filterHosp)
    );

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>🏥 Daftar Room RS</h3>
          <small>Pilih Room untuk masuk ke Arsip Referat, Operan Jaga, Jadwal Jaga, &amp; Radar Kasus.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="join">🔑 Gabung Kode</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-room-modal" data-mode="create">+ Buat Room</button>
        </div>
      </div>

      <div class="coass-field" style="margin-bottom:12px">
        <label>Filter Rumah Sakit</label>
        <select class="coass-select" data-coass-change="room-list-hosp">
          <option value="all" ${filterHosp === 'all' ? 'selected' : ''}>Semua Rumah Sakit (${state.rooms.length} Room Saya)</option>
          ${state.hospitals.map(h => `<option value="${esc(h.id)}" ${String(h.id) === String(filterHosp) ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}
        </select>
      </div>

      <div class="coass-section-title" style="font-size:13.5px;margin-bottom:8px">
        <span>Room Saya (${myRoomsFiltered.length})</span>
      </div>
      ${myRoomsFiltered.length ? `<div class="coass-room-card-list">
        ${myRoomsFiltered.map(r => {
          const isCur = active && String(active.id) === String(r.id);
          return `<div class="coass-room-card ${isCur ? 'is-active' : ''}">
            <div class="coass-room-card-main">
              <span class="coass-room-card-ico" aria-hidden="true">🏥</span>
              <div class="coass-room-card-body">
                <div class="coass-room-card-title">
                  <span>${esc(r.hospital_name || 'RS Jejaring')}</span>
                  <span class="coass-badge">${esc(r.department)}</span>
                  <span class="coass-badge ${r.role === 'chief' ? 'coass-badge-green' : 'coass-badge-slate'}">${esc(r.role)}</span>
                </div>
                <div class="coass-room-card-meta">
                  ${esc(r.period_label || 'Stase Aktif')} · 👥 ${Number(r.member_count || 1)} anggota · Kode: <code>${esc(r.invite_code)}</code>
                </div>
              </div>
            </div>
            <div class="coass-room-card-actions">
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="room-copy-code" data-code="${esc(r.invite_code)}">📋</button>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="room-enter" data-id="${esc(r.id)}">Masuk ›</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : `<div class="coass-empty-cta">
        <b>Belum Ada Room RS</b>
        <p>Klik <b>+ Buat Room</b> kalau kamu Chief kelompok, atau <b>🔑 Gabung Kode</b> untuk masuk ke Room teman se-stase.</p>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="join">🔑 Gabung Pakai Kode</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-room-modal" data-mode="create">+ Buat Room Baru</button>
        </div>
      </div>`}

      ${otherRooms.length ? `<div style="margin-top:18px">
        <div class="coass-section-title" style="font-size:13.5px;margin-bottom:8px">
          <span>Room Aktif Lainnya di RS Jejaring (${otherRooms.length})</span>
        </div>
        <div class="coass-room-card-list">
          ${otherRooms.map(r => `<div class="coass-room-card">
            <div class="coass-room-card-main">
              <span class="coass-room-card-ico" aria-hidden="true">🩺</span>
              <div class="coass-room-card-body">
                <div class="coass-room-card-title">
                  <span>${esc(r.hospital_name || 'RS Jejaring')}</span>
                  <span class="coass-badge">${esc(r.department)}</span>
                </div>
                <div class="coass-room-card-meta">
                  ${esc(r.period_label || 'Stase Aktif')} · Chief: ${esc(r.chief_name || 'Co-Ass')} · 👥 ${Number(r.member_count || 1)} anggota
                </div>
              </div>
            </div>
            <div class="coass-room-card-actions">
              <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="join" data-hint="${esc(`${r.hospital_name} · ${r.department} (${r.period_label})`)}">🔑 Gabung</button>
            </div>
          </div>`).join('')}
        </div>
      </div>` : ''}
    </div>`;
  }

  /* ── Level 2: Inside 1 Active Room (Clean 1-Line Header) ────────────── */
  function renderRoomTopBar() {
    const room = activeRoom();
    if (!room) return '';
    return `<div class="coass-room-topbar">
      <div class="coass-room-topbar-row">
        <div>
          <div class="coass-eyebrow">ROOM AKTIF · ${esc(room.period_label || 'STASE')}</div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:3px">
            <b style="font-size:15.5px">🏥 ${esc(room.hospital_name || 'RS Jejaring')}</b>
            <span class="coass-badge">${esc(room.department)}</span>
            <span class="coass-badge coass-badge-green">${esc(room.role)}</span>
          </div>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="room-copy-code" data-code="${esc(room.invite_code)}">📋 ${esc(room.invite_code)}</button>
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="go" data-view="rooms-list">⇄ Ganti Room</button>
        </div>
      </div>
    </div>`;
  }

  function renderRoomModal() {
    if (!state.roomModal) return '';
    const depts = coassData().DEPARTMENTS || ['IPD', 'Bedah', 'Anak', 'Obgyn'];
    const isCreate = state.roomModal === 'create';
    return `<div class="coass-modal-backdrop" id="coassRoomModal">
      <div class="coass-modal-card" style="max-width:500px">
        <div class="coass-card-head">
          <h3>${isCreate ? '➕ Buat Room RS Baru' : '🔑 Gabung Room RS'}</h3>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-room-modal">✕</button>
        </div>
        <div class="coass-seg-tabs" role="tablist">
          <button type="button" class="coass-seg-btn ${!isCreate ? 'active' : ''}" data-coass-act="open-room-modal" data-mode="join">🔑 Gabung Kode</button>
          <button type="button" class="coass-seg-btn ${isCreate ? 'active' : ''}" data-coass-act="open-room-modal" data-mode="create">➕ Buat Room Baru</button>
        </div>
        ${!isCreate ? `<form data-coass-submit="room-join">
          ${state.roomModalHint ? `<div class="coass-howto">🏥 <span>Minta kode undangan ke Chief untuk masuk ke <b>${esc(state.roomModalHint)}</b>.</span></div>` : ''}
          <div class="coass-field"><label>Kode Undangan Room (Contoh: CO-AB12CD)</label><input name="inviteCode" class="coass-input" required placeholder="Masukkan kode dari Chief..."></div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-blue">🚪 Gabung Room</button>
            <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="close-room-modal">Batal</button>
          </div>
        </form>` : `<form data-coass-submit="room-create">
          ${!state.me?.isCoassVerified ? `<div class="coass-alert-red">Akun belum terverifikasi Co-Ass. <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-verify" style="margin-left:6px">Verifikasi Dulu</button></div>` : ''}
          <div class="coass-field"><label>Rumah Sakit</label>
            <select name="hospitalId" class="coass-select">
              ${state.hospitals.map(h => `<option value="${h.id}">${esc(h.name)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Departemen / Stase</label>
              <select name="department" class="coass-select">${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
            </div>
            <div class="coass-field"><label>Periode / Gelombang</label><input name="periodLabel" class="coass-input" required placeholder="Gel. 3 · Des 2026"></div>
            <div class="coass-field"><label>Mulai Stase</label><input name="startDate" type="date" class="coass-input" value="${new Date().toISOString().slice(0, 10)}" required></div>
            <div class="coass-field"><label>Selesai Stase</label><input name="endDate" type="date" class="coass-input" value="${new Date(Date.now() + 27 * 86400000).toISOString().slice(0, 10)}" required></div>
          </div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn">+ Buat Room (Jadi Chief)</button>
            <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="close-room-modal">Batal</button>
          </div>
        </form>`}
      </div>
    </div>`;
  }

  function renderGroupRooms() {
    const room = activeRoom();
    if (!room) {
      return `<div class="coass-card"><div class="coass-empty-cta">
        <b>Mulai dari Room RS di Atas</b>
        <p>Masukkan kode undangan dari Chief atau buat Room RS baru di kotak atas untuk membuka Arsip Referat, Operan Jaga, Jadwal Jaga, dan Radar Kasus.</p>
      </div></div>`;
    }
    const isChief = room.role === 'chief';
    const isCoChief = ['chief', 'co_chief'].includes(room.role);
    const inviteUrl = `${location.origin}${location.pathname}?coass_room=${encodeURIComponent(room.invite_code)}`;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>👥 Anggota Room (${state.roomMembers.length})</h3>
          <small>Kode undangan: <code>${esc(room.invite_code)}</code> · Status: ${esc(room.status)}</small>
        </div>
        <div class="coass-row-actions">
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(clinicalUI().buildWaUrl(`Yuk gabung Room Stase ${roomLabel(room)} di CLINED Co-Ass!\nKode Room: ${room.invite_code}\nLink langsung: ${inviteUrl}`))}" target="_blank" rel="noopener noreferrer">📲 Undang WA</a>
          ${isChief
            ? `<button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="room-delete" data-id="${esc(room.id)}">🗑️ Hapus Room</button>`
            : `<button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="room-leave" data-id="${esc(room.id)}">🚪 Keluar Room</button>`}
        </div>
      </div>
      <div class="coass-table-wrap">
        <table class="coass-table">
          <thead><tr><th>Anggota</th><th>NPM</th><th>Role</th><th>Verifikasi</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.roomMembers.map(m => `<tr>
              <td><b>${esc(m.name || m.username)}</b></td>
              <td>${esc(m.npm || '-')}</td>
              <td><span class="coass-badge">${esc(m.role)}</span></td>
              <td>${m.is_coass_verified ? '✅ Co-Ass' : '⏳ Pending'}</td>
              <td class="coass-row-actions">
                ${isCoChief && !m.is_coass_verified ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="member-vouch" data-uid="${esc(m.user_id)}">✓ Vouch</button>` : ''}
                ${isChief && m.role !== 'chief' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="member-role" data-uid="${esc(m.user_id)}" data-role="${m.role === 'co_chief' ? 'member' : 'co_chief'}">${m.role === 'co_chief' ? 'Member' : 'Co-Chief'}</button>
                <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="member-role" data-uid="${esc(m.user_id)}" data-role="chief">👑 Chief</button>
                <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="member-remove" data-uid="${esc(m.user_id)}">✕</button>` : ''}
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  function renderGroupHandover() {
    const room = activeRoom();
    if (!room) {
      return `<div class="coass-card"><div class="coass-empty-cta">
        <b>Belum Ada Room RS Aktif</b>
        <p>Gabung atau buat Room RS di atas untuk mencatat operan jaga bareng teman 1 stase.</p>
      </div></div>`;
    }
    const items = state.handovers.filter(n => state.handoverFilter === 'trash'
      ? !!n.deleted_at
      : (!n.deleted_at && (state.handoverFilter === 'all' || n.status === state.handoverFilter)));
    const waText = `Operan Jaga ${roomLabel(room)} (${new Date().toLocaleDateString('id-ID')}):\n` +
      items.map(n => `• ${n.bed_label}: ${n.summary_text}`).join('\n');

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>🔄 Operan Jaga — ${esc(room.department)}</h3>
          <small>Tulis pakai Bed / inisial saja (tanpa nama lengkap atau No. RM pasien).</small>
        </div>
        <div class="coass-row-actions">
          ${room.status !== 'archived' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-handover-form">${state.handoverShowForm ? '✕ Tutup' : '+ Tambah Operan'}</button>` : ''}
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(clinicalUI().buildWaUrl(waText))}" target="_blank" rel="noopener noreferrer">📲 WA</a>
        </div>
      </div>

      ${room.status !== 'archived' && state.handoverShowForm ? `<form class="coass-list-item" data-coass-submit="handover-add">
        <div class="coass-field"><label>Bed / Inisial Pasien</label><input name="bedLabel" class="coass-input" required placeholder="Contoh: Bed 4 / Tn. A"></div>
        <div class="coass-field"><label>Ringkasan Klinis, TTV &amp; Tugas Follow-up</label><textarea name="summaryText" class="coass-textarea" rows="3" required placeholder="KAD sedang H1 perbaikan | TD 118/76, GDS 268 | PR: Cek GDS jam 02.00"></textarea></div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">💾 Simpan Operan</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-handover-form">Batal</button>
        </div>
      </form>` : (room.status === 'archived' ? '<div class="coass-alert-red">Room berstatus Arsip (hanya baca).</div>' : '')}

      <div class="coass-subnav">
        ${[['active', 'Aktif'], ['resolved', 'Selesai'], ['archived', 'Arsip'], ['all', 'Semua'], ['trash', '🗑️ Sampah']].map(([v, lbl]) =>
          `<button type="button" class="coass-pill-btn ${state.handoverFilter === v ? 'active' : ''}" data-coass-act="handover-filter" data-val="${v}">${lbl}</button>`
        ).join('')}
      </div>

      ${items.map(n => `<div class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:4px">
          <div><b>${esc(n.bed_label)}</b></div>
          <span class="coass-badge ${n.status === 'active' ? 'coass-badge-amber' : 'coass-badge-green'}">${esc(n.status)}</span>
        </div>
        <div style="font-size:13px;white-space:pre-wrap">${esc(n.summary_text)}</div>
        <div class="coass-row-actions" style="margin-top:8px">
          ${n.deleted_at
            ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="handover-restore" data-id="${esc(n.id)}">♻️ Pulihkan</button>
               <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="handover-hard-delete" data-id="${esc(n.id)}">✕ Hapus Permanen</button>`
            : `${n.status === 'active' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="handover-status" data-id="${esc(n.id)}" data-status="resolved">✓ Selesai</button>` : ''}
               ${n.status === 'resolved' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="handover-status" data-id="${esc(n.id)}" data-status="archived">📦 Arsip</button>` : ''}
               <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="handover-to-skdi" data-id="${esc(n.id)}">📋 Ke Logbook</button>
               <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="handover-delete" data-id="${esc(n.id)}">🗑️ Hapus</button>`}
        </div>
      </div>`).join('') || '<div class="coass-list-item">Belum ada catatan operan pada tab ini. Klik <b>+ Tambah Operan</b> di atas.</div>'}
    </div>`;
  }

  function renderGroupRadar() {
    const hosp = activeHospital();
    const room = activeRoom();
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>📡 Radar Kasus — ${esc(hosp?.name || 'RS Jejaring')}</h3>
          <small>Saling info kasus tindakan SKDI langka di RS ini (tanpa identitas pasien).</small>
        </div>
        ${room ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-radar-form">${state.radarShowForm ? '✕ Tutup' : '+ Kirim Radar'}</button>` : ''}
      </div>
      ${room && state.radarShowForm ? `<form class="coass-list-item" data-coass-submit="radar-add">
        <div class="coass-grid-2">
          <div class="coass-field"><label>Unit Lokasi</label><input name="unitLocation" class="coass-input" required placeholder="IGD / Poli Bedah / VK"></div>
          <div class="coass-field"><label>Kasus / Tindakan Tersedia</label><input name="caseLabel" class="coass-input" required placeholder="Contoh: Pasien Hecting / Partus"></div>
        </div>
        <div class="coass-field"><label>Catatan Singkat (Tanpa Identitas Pasien)</label><input name="notes" class="coass-input" placeholder="Yang masih kurang target SKDI boleh merapat..."></div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">📡 Kirim Radar</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-radar-form">Batal</button>
        </div>
      </form>` : ''}
      ${state.radarPosts.map(p => `<div class="coass-list-item">
        <div class="coass-card-head" style="margin-bottom:4px">
          <div><span class="coass-badge">${esc(p.department)} · ${esc(p.unit_location)}</span> <b>${esc(p.case_label)}</b> <span class="coass-badge ${p.status === 'open' ? 'coass-badge-green' : 'coass-badge-slate'}">${esc(p.status)}${p.claimed_name ? ` (${esc(p.claimed_name)})` : ''}</span></div>
          <small>oleh ${esc(p.author_name || 'Co-Ass')}</small>
        </div>
        ${p.notes ? `<div style="font-size:12.5px;margin-bottom:6px">${esc(p.notes)}</div>` : ''}
        <div class="coass-row-actions">
          ${p.status === 'open' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="radar-claim" data-id="${esc(p.id)}" data-status="claimed">🙋 Klaim</button>` : ''}
          ${p.status !== 'closed' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="radar-claim" data-id="${esc(p.id)}" data-status="closed">✓ Selesai</button>` : ''}
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(clinicalUI().buildWaUrl(`📡 Radar Kasus CLINED (${p.hospital_name || hosp?.name || 'RS'}): [${p.department} - ${p.unit_location}] ${p.case_label}. ${p.notes || ''}`))}" target="_blank" rel="noopener noreferrer">📲 WA</a>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="radar-delete" data-id="${esc(p.id)}">🗑️ Hapus</button>
        </div>
      </div>`).join('') || '<div class="coass-list-item">Belum ada radar kasus aktif di RS ini.</div>'}
    </div>`;
  }

  /* ── Verify / Profile Modal ─────────────────────────────────────────── */
  function renderVerifyModal() {
    if (!state.showVerifyModal) return '';
    return `<div class="coass-modal-backdrop" id="coassVerifyModal">
      <div class="coass-modal-card" style="max-width:520px">
        <div class="coass-card-head">
          <h3>🎓 Profil Co-Ass &amp; Verifikasi Angkatan</h3>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-verify">✕</button>
        </div>
        <form class="coass-list-item" data-coass-submit="profile-save">
          <div class="coass-grid-2">
            <div class="coass-field"><label>NPM (Dipakai untuk Watermark Referat PDF)</label><input name="npm" class="coass-input" value="${esc(state.me?.npm || '')}" placeholder="1102023xxx"></div>
            <div class="coass-field"><label>Angkatan</label><input name="angkatan" class="coass-input" value="${esc(state.me?.angkatan || '')}" placeholder="2023"></div>
          </div>
          <button type="submit" class="coass-btn coass-btn-sm">💾 Simpan Profil Co-Ass</button>
        </form>
        <form class="coass-list-item" data-coass-submit="cohort-redeem">
          <b>Redeem Kode Angkatan (Verifikasi Otomatis)</b>
          <div class="coass-field" style="margin-top:6px"><label>Kode Angkatan (contoh: COASS2023 / COASS2024 / COASS2025 / COASS2026)</label><input name="code" class="coass-input" required placeholder="COASS2023"></div>
          <button type="submit" class="coass-btn coass-btn-blue coass-btn-sm">✅ Verifikasi Akun Co-Ass</button>
        </form>
      </div>
    </div>`;
  }

  function renderSwapModal() {
    if (!state.swapDraft) return '';
    const others = state.roomMembers.filter(m => String(m.user_id) !== String(state.me?.id || ''));
    const otherScheds = state.jagaSchedules.filter(s => String(s.assigned_user_id) !== String(state.me?.id || '') && !s.is_locked);
    return `<div class="coass-modal-backdrop" id="coassSwapModal">
      <div class="coass-modal-card" style="max-width:520px">
        <div class="coass-card-head">
          <h3>🔄 Oper / Tukar Jaga (${esc(state.swapDraft.date)})</h3>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-swap">✕</button>
        </div>
        <form data-coass-submit="jaga-swap-send">
          <div class="coass-field"><label>Pilih Rekan Tujuan</label>
            <select name="targetUserId" class="coass-select" required>
              ${others.map(m => `<option value="${esc(m.user_id)}">${esc(m.name || m.username)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Jadwal Rekan (Kosongkan = Oper 1-Arah, Pilih = Tukar 2-Arah Atomik)</label>
            <select name="targetScheduleId" class="coass-select">
              <option value="">— Oper 1-Arah Saja (Tanpa Tukar Balik) —</option>
              ${otherScheds.map(s => `<option value="${esc(s.id)}">${esc(String(s.shift_date).slice(0, 10))} · ${esc(s.post_name || 'Jaga')} (${esc(s.assigned_name || '')})</option>`).join('')}
            </select>
          </div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">✅ Kirim Permintaan</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-swap">Batal</button>
          </div>
        </form>
      </div>
    </div>`;
  }

  /* ── Co-Ass Beranda Hub (Clean 3-Section Layout — Zero Clutter) ──────── */
  function renderCoassHome(room, syncCls) {
    const catalog = getAllSkdiSkills();
    const activeLogs = state.skdiLogs.filter(x => !x.deleted_at);
    const uniqueSkills = new Set(activeLogs.filter(x => x.entry_type !== 'case').map(x => x.skdi_code || x.skill_code)).size;
    const handsOnTotal = activeLogs.filter(x => x.participation_level === 'hands_on').length;
    const skdiPct = catalog.length ? Math.min(100, Math.round((uniqueSkills / catalog.length) * 100)) : 0;
    const curUser = window.authCurrentUser?.() || {};
    const displayName = state.me?.name || curUser.name || curUser.username || 'Dokter Muda';
    const charSrc = document.querySelector('#homeCharacterCard img.char-skin-img')?.getAttribute('src') || '';

    return `
      <div class="coass-player-card">
        <div class="coass-player-main">
          <div class="coass-player-left">
            <div class="coass-player-top">
              <div>
                <div class="coass-eyebrow">CO-ASS CLINICAL PROGRESS</div>
                <div class="coass-player-name-row">
                  <span class="coass-level-pill">${state.me?.isCoassVerified ? 'Co-Ass ✓' : 'Dokter Muda'}</span>
                  <span class="coass-player-name">${esc(displayName)}</span>
                </div>
              </div>
              <span class="coass-sync-badge ${syncCls}" id="coassSyncBadge">● ${esc(state.syncStatus.label)}</span>
            </div>

            <div class="coass-xp-track"><i class="coass-xp-bar" style="width:${skdiPct}%"></i></div>
            <div class="coass-xp-meta">
              <span><b>${uniqueSkills} / ${catalog.length}</b> prosedur SKDI 2026</span>
              <span><b>${handsOnTotal}</b> Hands-On</span>
            </div>

            ${!state.me?.isCoassVerified ? `<div class="coass-inline-verify">
              <span>🎓 Masukkan kode angkatan (mis. COASS2023) untuk verifikasi Co-Ass</span>
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-verify">Verifikasi</button>
            </div>` : ''}
          </div>

          <aside class="coass-char-dock" aria-label="Karakter Co-Ass">
            <button type="button" class="coass-char-stage" data-coass-act="open-verify" title="Profil & Verifikasi Co-Ass">
              ${charSrc
                ? `<img class="is-avatar" src="${esc(charSrc)}" alt="Karakter Co-Ass">`
                : '<img class="is-fallback" src="assets/icons/duo/cbt-stethoscope.svg" alt="Co-Ass">'}
            </button>
            <button type="button" class="coass-char-btn" data-coass-act="open-verify">${state.me?.isCoassVerified ? 'Profil Co-Ass' : 'Verifikasi'}</button>
          </aside>
        </div>
      </div>

      <form class="coass-search-bar" data-coass-submit="home-search" role="search">
        <span aria-hidden="true">⌕</span>
        <input name="q" type="search" value="${esc(state.homeSearch)}" placeholder="Cari 80 kasus klinis, obat, atau tanda bahaya..." autocomplete="off">
        <button type="submit">Cari</button>
      </form>

      <section class="coass-room-home-card" aria-label="Room RS dan Tim Stase">
        <div class="coass-room-home-head">
          <div class="coass-room-home-title">
            <span class="coass-room-home-ico" aria-hidden="true">🏥</span>
            <div>
              <b>Room RS &amp; Tim Stase</b>
              <small>${state.rooms.length ? `${state.rooms.length} Room aktif · Referat, Operan, Jadwal, &amp; Radar` : 'Gabung atau buat Room RS untuk tim stasemu'}</small>
            </div>
          </div>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="rooms-list">Daftar Room (${state.rooms.length})</button>
            <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="${state.rooms.length ? 'join' : 'create'}">+ Room</button>
          </div>
        </div>
        ${state.rooms.length ? `<div class="coass-room-card-list" style="margin-bottom:10px">
          ${state.rooms.slice(0, 3).map(r => `<div class="coass-room-card ${room && String(room.id) === String(r.id) ? 'is-active' : ''}">
            <div class="coass-room-card-main">
              <span class="coass-room-card-ico" aria-hidden="true">🏥</span>
              <div class="coass-room-card-body">
                <div class="coass-room-card-title">
                  <span>${esc(r.hospital_name || 'RS Jejaring')}</span>
                  <span class="coass-badge">${esc(r.department)}</span>
                </div>
                <div class="coass-room-card-meta">${esc(r.period_label || '')} · 👥 ${Number(r.member_count || 1)} anggota · ${esc(r.role)}</div>
              </div>
            </div>
            <div class="coass-room-card-actions">
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="room-enter" data-id="${esc(r.id)}">Masuk ›</button>
            </div>
          </div>`).join('')}
        </div>
        <div class="coass-room-shortcuts">
          <button type="button" class="coass-room-shortcut" data-coass-act="go" data-view="referat"><span class="ico">📄</span><span>Referat RS</span></button>
          <button type="button" class="coass-room-shortcut" data-coass-act="go" data-view="handover"><span class="ico">🔄</span><span>Operan</span></button>
          <button type="button" class="coass-room-shortcut" data-coass-act="go" data-view="mod10"><span class="ico">📅</span><span>Jadwal</span></button>
          <button type="button" class="coass-room-shortcut" data-coass-act="go" data-view="radar"><span class="ico">📡</span><span>Radar RS</span></button>
          <button type="button" class="coass-room-shortcut" data-coass-act="go" data-view="rooms"><span class="ico">👥</span><span>Anggota</span></button>
        </div>` : `<div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="join">🔑 Gabung Pakai Kode</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-room-modal" data-mode="create">+ Buat Room Baru</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="rooms-list">Lihat Direktori RS</button>
        </div>`}
      </section>

      <section class="coass-launcher-card" aria-label="Alat Jaga Cepat">
        <div class="coass-section-title">
          <span>🩺 Alat Jaga Cepat (Bisa Offline)</span>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sync-now">↻ Sync</button>
        </div>
        <div class="coass-hero-grid">
          <button type="button" class="coass-hero-tile is-green" data-coass-act="go" data-view="mod06">
            <span class="coass-hero-tile-ico"><img src="assets/icons/duo/ambulance-igd.svg" alt="" width="28" height="28"></span>
            <b>Kalkulator &amp; SOAP</b>
            <small>Dosis · Cairan · Skor · Alarm</small>
          </button>
          <button type="button" class="coass-hero-tile is-sky" data-coass-act="go" data-view="mod09">
            <span class="coass-hero-tile-ico"><img src="assets/icons/duo/materials-books.svg" alt="" width="28" height="28"></span>
            <b>Panduan Klinis</b>
            <small>80 Kasus · Guideline · Protap · KIE</small>
          </button>
        </div>
        <button type="button" class="coass-spotlight-banner" data-coass-act="go" data-view="guidelines" style="margin-bottom:8px">
          <span class="coass-spotlight-lead">
            <span class="coass-spotlight-ico"><img src="assets/icons/duo/materials-books.svg" alt="" width="26" height="26"></span>
            <span class="coass-spotlight-txt">
              <b>Guideline &amp; Konsensus per Stase</b>
              <small>13 Stase · PNPK/Perhimpunan &amp; Internasional 2023–2026</small>
            </span>
          </span>
          <span class="coass-spotlight-pill">TERBARU</span>
        </button>
        <button type="button" class="coass-spotlight-banner" data-coass-act="go" data-view="mod08">
          <span class="coass-spotlight-lead">
            <span class="coass-spotlight-ico"><img src="assets/icons/duo/analytics-chart.svg" alt="" width="26" height="26"></span>
            <span class="coass-spotlight-txt">
              <b>Logbook &amp; Target SKDI 2026</b>
              <small>13 Stase SKDI · Ekspor PDF/CSV</small>
            </span>
          </span>
          <span class="coass-spotlight-pill">LOGBOOK</span>
        </button>
      </section>

      <section class="coass-menu-card" aria-label="Latihan dan Bimbingan">
        <div class="coass-section-title"><span>🎯 Latihan &amp; Bimbingan</span></div>
        <div class="coass-menu-grid">
          <button type="button" class="coass-menu-tile" data-coass-act="go" data-view="mod04">
            <span class="coass-menu-tile-ico"><img src="assets/icons/duo/study-lab-brain.svg" alt="" width="24" height="24"></span>
            <b>Alur Diagnosis</b>
            <small>Cek gejala &amp; red flag</small>
          </button>
          <button type="button" class="coass-menu-tile" data-coass-act="go" data-view="mod01">
            <span class="coass-menu-tile-ico"><img src="assets/icons/duo/cbt-stethoscope.svg" alt="" width="24" height="24"></span>
            <b>Latihan Konsul</b>
            <small>Susun SBAR ke DPJP</small>
          </button>
          <button type="button" class="coass-menu-tile" data-coass-act="go" data-view="mod02">
            <span class="coass-menu-tile-ico"><img src="assets/icons/duo/lab-flask.svg" alt="" width="24" height="24"></span>
            <b>Latihan Resep</b>
            <small>Obat BPJS &amp; dosis</small>
          </button>
          <button type="button" class="coass-menu-tile" data-coass-act="go" data-view="mod03">
            <span class="coass-menu-tile-ico"><img src="assets/icons/duo/xp-bolt.svg" alt="" width="24" height="24"></span>
            <b>Kuis EKG &amp; AGD</b>
            <small>Baca cepat 60 detik</small>
          </button>
          <button type="button" class="coass-menu-tile" data-coass-act="go" data-view="mod07">
            <span class="coass-menu-tile-ico"><img src="assets/icons/duo/bookmark-ribbon.svg" alt="" width="24" height="24"></span>
            <b>Bedah Jurnal</b>
            <small>PICO &amp; Bank Penguji</small>
          </button>
          <button type="button" class="coass-menu-tile" data-coass-act="go" data-view="mod11">
            <span class="coass-menu-tile-ico"><img src="assets/icons/duo/timer-clock.svg" alt="" width="24" height="24"></span>
            <b>Simulasi OSCE</b>
            <small>Timer 15 mnt &amp; rubrik</small>
          </button>
        </div>
      </section>

      <aside class="coass-legal-footer" aria-label="Disclaimer Supervisi Klinis">
        <div>⚕️ <b>Catatan Privasi:</b> Alat bantu pembelajaran di bawah supervisi DPJP. Jangan pernah menulis Nama Lengkap Pasien, No. RM, atau NIK.</div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="switch-preklinik">‹ Mode Preklinik</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="open-verify">🎓 Profil Co-Ass</button>
        </div>
      </aside>
    `;
  }

  /* ── Main Render ────────────────────────────────────────────────────── */
  function render() {
    const host = document.getElementById('coassHost');
    if (!host) return;
    const ui = clinicalUI();
    const room = activeRoom();
    const ctx = {
      me: state.me,
      activeRoom: room,
      activeHospital: activeHospital(),
      hospitals: state.hospitals,
      protaps: state.protaps,
      appraiseNotes: state.appraiseNotes,
      examinerQuestions: state.examinerQuestions,
      referatFiles: state.referatFiles,
      referatRequests: state.referatRequests,
      referatScope: state.referatScope,
      jagaHolidays: state.jagaHolidays,
      jagaSchedules: state.jagaSchedules,
      jagaSwaps: state.jagaSwaps
    };

    const syncCls = !state.syncStatus.online
      ? 'is-offline'
      : (state.syncStatus.pendingCount > 0 ? 'is-pending' : '');

    let contentHtml = '';
    if (state.view === 'home') {
      contentHtml = renderCoassHome(room, syncCls);
    } else {
      const isRoomHub = ['referat', 'handover', 'mod10', 'radar', 'rooms'].includes(state.view);
      const inActiveRoom = isRoomHub && Boolean(room);
      const roomTabs = [
        ['referat', '📄 Referat'],
        ['handover', '🔄 Operan'],
        ['mod10', '📅 Jadwal'],
        ['radar', '📡 Radar'],
        ['rooms', '👥 Anggota']
      ];
      let modHtml = '';
      if (state.view === 'rooms-list' || (isRoomHub && !room)) {
        modHtml = renderRoomList();
      } else if (state.view === 'mod06') modHtml = renderMod06();
      else if (state.view === 'mod08') modHtml = renderMod08();
      else if (state.view === 'rooms') modHtml = renderGroupRooms();
      else if (state.view === 'handover') modHtml = renderGroupHandover();
      else if (state.view === 'radar') modHtml = renderGroupRadar();
      else if (ui) {
        if (state.view === 'referat') modHtml = ui.renderReferatPanel(ctx);
        else if (state.view === 'mod01') modHtml = ui.renderMod01();
        else if (state.view === 'mod02') modHtml = ui.renderMod02();
        else if (state.view === 'mod03') modHtml = ui.renderMod03();
        else if (state.view === 'mod04') modHtml = ui.renderMod04();
        else if (state.view === 'mod05') { ui.setKhTab('kie'); modHtml = ui.renderMod09(ctx); }
        else if (state.view === 'mod07') modHtml = ui.renderMod07(ctx);
        else if (state.view === 'mod09') modHtml = ui.renderMod09(ctx);
        else if (state.view === 'guidelines') modHtml = ui.renderGuidelinesPage(ctx);
        else if (state.view === 'mod10') modHtml = ui.renderMod10(ctx);
        else if (state.view === 'mod11') modHtml = ui.renderMod11();
      }
      contentHtml = `
        <div class="coass-subpage-bar">
          <div class="coass-row-actions">
            ${inActiveRoom
              ? `<button type="button" class="coass-back-btn" data-coass-act="go" data-view="rooms-list">‹ Daftar Room</button>
                 <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="home">🏠 Beranda</button>`
              : `<button type="button" class="coass-back-btn" data-coass-act="go" data-view="home">‹ Beranda Co-Ass</button>`}
          </div>
          <div class="coass-row-actions">
            <span class="coass-sync-badge ${syncCls}" id="coassSyncBadge">● ${esc(state.syncStatus.label)}</span>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sync-now">↻</button>
          </div>
        </div>
        ${inActiveRoom ? `${renderRoomTopBar()}<div class="coass-room-tabs" role="tablist">${roomTabs.map(([v, l]) => `<button type="button" class="coass-room-tab ${state.view === v ? 'active' : ''}" data-coass-act="go" data-view="${v}">${l}</button>`).join('')}</div>` : ''}
        ${modHtml}
      `;
    }

    host.innerHTML = `<div class="coass-shell">
      ${contentHtml}
      ${renderRoomModal()}
      ${renderVerifyModal()}
      ${renderSwapModal()}
    </div>`;
  }

  /* ── Delegated Event Handlers (Zero Inline Handlers + Anti-Double-Submit) ─ */
  let actionBusy = false;
  function bindEvents() {
    const host = document.getElementById('coassHost');
    if (!host || host.dataset.coassBound === '1') return;
    host.dataset.coassBound = '1';

    host.addEventListener('click', async e => {
      const btn = e.target.closest('[data-coass-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.coassAct;

      if (clinicalUI()?.handleClinicalAction(act, btn, render)) return;

      if (act === 'go') {
        state.view = btn.dataset.view || 'home';
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'copilot-tab') { state.copilotTab = btn.dataset.tab; render(); return; }
      if (act === 'calc-tab') { state.calcTab = btn.dataset.tab; state.calcOut = ''; render(); return; }
      if (act === 'skdi-toggle-form') {
        state.skdiShowForm = !state.skdiShowForm;
        if (!state.skdiShowForm) state.skdiFormPreset = null;
        render();
        return;
      }
      if (act === 'skdi-tab') { state.skdiTab = btn.dataset.tab === 'catalog' ? 'catalog' : 'logbook'; render(); return; }
      if (act === 'skdi-pick-dept') {
        const d = btn.dataset.dept || 'ALL';
        state.skdiFilterDept = state.skdiFilterDept === d ? 'ALL' : d;
        state.skdiFilterSkill = 'ALL';
        render();
        return;
      }
      if (act === 'skdi-cat-dept') {
        state.skdiCatalogDept = btn.dataset.dept || 'IPD';
        state.skdiCatalogQuery = '';
        render();
        return;
      }
      if (act === 'skdi-quick-log') {
        state.skdiFormPreset = {
          dept: btn.dataset.dept || 'IPD',
          code: btn.dataset.code || 'CUSTOM',
          name: btn.dataset.name || '',
          entryType: btn.dataset.type || 'skill'
        };
        state.skdiFormDept = state.skdiFormPreset.dept;
        state.skdiShowForm = true;
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'open-room-modal') {
        state.roomModal = btn.dataset.mode === 'create' ? 'create' : 'join';
        state.roomModalHint = btn.dataset.hint || '';
        render();
        return;
      }
      if (act === 'close-room-modal') {
        state.roomModal = null;
        state.roomModalHint = '';
        render();
        return;
      }
      if (act === 'toggle-handover-form') { state.handoverShowForm = !state.handoverShowForm; render(); return; }
      if (act === 'toggle-radar-form') { state.radarShowForm = !state.radarShowForm; render(); return; }
      if (act === 'referat-scope') {
        state.referatScope = btn.dataset.scope === 'rs' ? 'rs' : 'room';
        loadRoomScoped().then(() => render());
        return;
      }
      if (act === 'dismiss-guide') {
        state.guideDismissed = true;
        try { localStorage.setItem('clined_coass_guide_done_v1', '1'); } catch {}
        render();
        return;
      }
      if (act === 'toggle-night') { state.nightShiftMode = !state.nightShiftMode; render(); return; }
      if (act === 'open-verify') { state.showVerifyModal = true; render(); return; }
      if (act === 'close-verify') { state.showVerifyModal = false; render(); return; }
      if (act === 'close-swap') { state.swapDraft = null; render(); return; }
      if (act === 'switch-preklinik') { window.CLINED_COASS?.setMode('preklinik'); return; }
      if (act === 'soap-copy') {
        const d = state.soapDraft;
        const txt = `[${d.bed || 'Bed ?'}]\nS: ${d.s}\nO: ${d.o}\nA: ${d.a}\nP: ${d.p}`;
        navigator.clipboard?.writeText(txt).catch(() => {});
        window.showToast?.('📋 SOAP Zero-Patient-ID disalin!');
        return;
      }
      if (act === 'soap-clear') {
        state.soapDraft = { bed: '', s: '', o: '', a: '', p: '' };
        state.soapWarning = null;
        render();
        return;
      }
      if (act === 'alarm-del') {
        state.alarms = state.alarms.filter(a => a.id !== btn.dataset.id);
        render();
        return;
      }
      if (act === 'skdi-toggle-trash') { state.skdiShowTrash = !state.skdiShowTrash; render(); return; }
      if (act === 'handover-filter') { state.handoverFilter = btn.dataset.val; render(); return; }
      if (act === 'room-copy-code') {
        navigator.clipboard?.writeText(btn.dataset.code || '').catch(() => {});
        window.showToast?.('📋 Kode Room disalin!');
        return;
      }
      if (act === 'referat-open') {
        clinicalUI()?.openWatermarkedPdfModal(btn.dataset.id, btn.dataset.title, state.me);
        return;
      }
      if (act === 'jaga-swap-open') {
        const others = state.roomMembers.filter(m => String(m.user_id) !== String(state.me?.id || ''));
        if (!others.length) { window.showToast?.('Belum ada anggota lain di Room ini untuk ditukar.'); return; }
        state.swapDraft = { scheduleId: btn.dataset.id, date: btn.dataset.date || '' };
        render();
        return;
      }

      // Guard all async network/store mutations against double-click / double-tap
      if (actionBusy) return;
      actionBusy = true;
      btn.disabled = true;
      try {
        if (act === 'sync-now') {
          await store()?.syncAll();
          await loadCore();
          window.showToast?.('✅ Sinkronisasi Co-Ass selesai!');
          render();
        } else if (act === 'export-csv') {
          await store()?.exportLocalData('csv');
        } else if (act === 'export-json') {
          await store()?.exportLocalData('json');
        } else if (act === 'export-print') {
          await store()?.exportLocalData('print');
        } else if (act === 'skdi-delete') {
          await store()?.softDeleteSkdiLocal(btn.dataset.id, false);
          state.skdiLogs = await store().getAll('skdi_logs');
          window.showToast?.('🗑️ Dipindahkan ke Sampah (dapat dipulihkan 30 hari).');
          render();
        } else if (act === 'skdi-restore') {
          await store()?.softDeleteSkdiLocal(btn.dataset.id, true);
          state.skdiLogs = await store().getAll('skdi_logs');
          window.showToast?.('♻️ Catatan logbook dipulihkan.');
          render();
        } else if (act === 'skdi-hard-delete') {
          await store()?.hardDeleteSkdiLocal(btn.dataset.id);
          state.skdiLogs = await store().getAll('skdi_logs');
          window.showToast?.('✕ Catatan dihapus permanen.');
          render();
        } else if (act === 'room-enter' || act === 'room-select') {
          state.activeRoomId = btn.dataset.id;
          state.referatScope = 'room';
          state.view = 'referat';
          window.scrollTo(0, 0);
          await loadRoomScoped();
          render();
        } else if (act === 'room-delete') {
          await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          state.activeRoomId = null;
          state.view = 'rooms-list';
          window.showToast?.('🗑️ Room Stase berhasil dihapus.');
          await loadCore();
          render();
        } else if (act === 'room-leave') {
          await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(btn.dataset.id)}/leave`, { method: 'POST' });
          state.activeRoomId = null;
          state.view = 'rooms-list';
          window.showToast?.('🚪 Kamu keluar dari Room Stase.');
          await loadCore();
          render();
        } else if (act === 'member-remove') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(r.id)}/members/${encodeURIComponent(btn.dataset.uid)}`, { method: 'DELETE' });
            window.showToast?.('✕ Anggota dikeluarkan dari Room.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'member-vouch') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(r.id)}/vouch`, { method: 'POST', body: { userId: btn.dataset.uid } });
            window.showToast?.('✅ Anggota berhasil di-vouch sebagai Co-Ass!');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'member-role') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(r.id)}/role`, { method: 'PATCH', body: { userId: btn.dataset.uid, role: btn.dataset.role } });
            window.showToast?.('✅ Peran anggota diperbarui!');
            await loadCore();
            render();
          }
        } else if (act === 'handover-status') {
          const r = activeRoom();
          if (r) {
            await store().updateHandoverStatusLocal(r.id, btn.dataset.id, btn.dataset.status);
            state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
            render();
          }
        } else if (act === 'handover-delete') {
          const r = activeRoom();
          if (r) {
            await store().softDeleteHandoverLocal(r.id, btn.dataset.id, false);
            state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
            window.showToast?.('🗑️ Catatan operan dipindah ke Sampah.');
            render();
          }
        } else if (act === 'handover-restore') {
          const r = activeRoom();
          if (r) {
            await store().softDeleteHandoverLocal(r.id, btn.dataset.id, true);
            state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
            window.showToast?.('♻️ Catatan operan dipulihkan.');
            render();
          }
        } else if (act === 'handover-hard-delete') {
          const r = activeRoom();
          if (r) {
            await store().hardDeleteHandoverLocal(r.id, btn.dataset.id);
            state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
            window.showToast?.('✕ Catatan operan dihapus permanen.');
            render();
          }
        } else if (act === 'handover-to-skdi') {
          const note = state.handovers.find(h => String(h.id) === String(btn.dataset.id));
          const r = activeRoom();
          if (note) {
            await store().saveSkdiLocal({
              skdi_code: 'CASE-HANDOVER',
              skill_name: `Kasus Jaga: ${note.bed_label}`,
              entry_type: 'case',
              department: r?.department || 'IGD',
              hospital_id: r?.hospital_id || null,
              participation_level: 'assist',
              unit_location: 'IGD',
              technical_notes: `${note.bed_label} · ${note.summary_text || ''}`.trim()
            });
            state.skdiLogs = await store().getAll('skdi_logs');
            window.showToast?.('✅ Disalin 1-klik ke Logbook SKDI!');
          }
        } else if (act === 'protap-vote') {
          await store().apiFetch(`/api/coass/protap/${encodeURIComponent(btn.dataset.id)}/vote`, { method: 'POST', body: { vote: btn.dataset.vote } });
          await loadRoomScoped();
          render();
        } else if (act === 'protap-status') {
          await store().apiFetch('/api/coass/protap', { method: 'PATCH', body: { id: btn.dataset.id, status: btn.dataset.status } });
          await loadRoomScoped();
          render();
        } else if (act === 'protap-delete') {
          await store().apiFetch(`/api/coass/protap/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('🗑️ Catatan protap dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'appraise-delete') {
          await store().apiFetch(`/api/coass/appraise/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('🗑️ Catatan bedah jurnal dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'examiner-delete') {
          await store().apiFetch(`/api/coass/examiner-qa/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('🗑️ Pertanyaan penguji dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'referat-delete') {
          await store().apiFetch(`/api/coass/referat/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('🗑️ File Referat dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'referat-request') {
          const r = activeRoom();
          if (!r) { window.showToast?.('⚠️ Pilih Room Stase terlebih dahulu.'); }
          else {
            await store().apiFetch('/api/coass/referat/request', { method: 'POST', body: { referatId: btn.dataset.id, requesterRoomId: r.id } });
            window.showToast?.('🔑 Permintaan akses dikirim ke Chief/Co-Chief!');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'referat-decide') {
          await store().apiFetch(`/api/coass/referat/request/${encodeURIComponent(btn.dataset.id)}`, { method: 'PATCH', body: { status: btn.dataset.decision } });
          window.showToast?.('✅ Status akses Referat diperbarui!');
          await loadRoomScoped();
          render();
        } else if (act === 'radar-claim') {
          await store().apiFetch('/api/coass/radar', { method: 'PATCH', body: { id: btn.dataset.id, status: btn.dataset.status } });
          window.showToast?.(btn.dataset.status === 'claimed' ? '🙋 Kasus berhasil diklaim!' : '✓ Radar kasus ditutup.');
          await loadRoomScoped();
          render();
        } else if (act === 'radar-delete') {
          await store().apiFetch(`/api/coass/radar/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('🗑️ Radar kasus dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'jaga-holiday-del') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch('/api/coass/jaga/holidays', { method: 'POST', body: { roomId: r.id, holidayDate: btn.dataset.date, remove: true } });
            window.showToast?.('🗑️ Tanggal merah dihapus.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'jaga-clear') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/jaga?roomId=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
            window.showToast?.('🗑️ Jadwal yang belum terkunci berhasil direset.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'jaga-swap-decide') {
          await store().apiFetch(`/api/coass/jaga/swap/${encodeURIComponent(btn.dataset.id)}`, { method: 'PATCH', body: { status: btn.dataset.decision } });
          window.showToast?.('✅ Status tukar jaga diperbarui!');
          await loadRoomScoped();
          render();
        }
      } catch (err) {
        window.showToast?.(`⚠️ ${err?.message || 'Gagal memproses permintaan.'}`);
      } finally {
        actionBusy = false;
        if (btn && btn.isConnected) btn.disabled = false;
      }
    });

    host.addEventListener('input', e => {
      const el = e.target;
      if (el.dataset.coassSoap) {
        state.soapDraft[el.dataset.coassSoap] = el.value;
        const combined = Object.values(state.soapDraft).join(' ');
        const warn = store()?.detectPatientIdentifier(combined) || null;
        if (warn !== state.soapWarning) {
          state.soapWarning = warn;
          render();
        }
        return;
      }
      if (el.dataset.coassInput === 'skdi-cat-search') {
        state.skdiCatalogQuery = el.value;
        render();
        return;
      }
      clinicalUI()?.handleClinicalInput(el, render);
    });

    host.addEventListener('change', e => {
      const el = e.target;
      if (el.dataset.coassChange === 'skdi-filter-skill') { state.skdiFilterSkill = el.value; render(); return; }
      if (el.dataset.coassChange === 'skdi-filter-dept') { state.skdiFilterDept = el.value; state.skdiFilterSkill = 'ALL'; render(); return; }
      if (el.dataset.coassChange === 'skdi-form-dept') { state.skdiFormDept = el.value; state.skdiFormPreset = null; render(); return; }
      if (el.dataset.coassChange === 'referat-filter-hosp') {
        state.referatHospitalId = el.value === 'all' ? 'all' : (Number(el.value) || null);
        loadRoomScoped().then(() => render());
        return;
      }
      if (el.dataset.coassChange === 'referat-filter-dept') {
        state.referatDept = el.value || '';
        loadRoomScoped().then(() => render());
        return;
      }
      if (el.dataset.coassChange === 'room-list-hosp') {
        state.roomListHospitalFilter = el.value || 'all';
        render();
        return;
      }
      if (el.dataset.coassChange === 'room-switch') {
        state.activeRoomId = el.value;
        state.referatHospitalId = null;
        loadRoomScoped().then(() => render());
        return;
      }
      if (el.dataset.coassInput === 'skdi-cat-search') {
        state.skdiCatalogQuery = el.value;
        render();
        return;
      }
      clinicalUI()?.handleClinicalInput(el, render);
    });

    let formBusy = false;
    host.addEventListener('submit', async e => {
      const form = e.target.closest('form[data-coass-submit]');
      if (!form) return;
      e.preventDefault();
      if (formBusy || form.dataset.submitting === '1') return;
      formBusy = true;
      form.dataset.submitting = '1';
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        await handleFormSubmit(form);
      } finally {
        formBusy = false;
        delete form.dataset.submitting;
        if (submitBtn && submitBtn.isConnected) submitBtn.disabled = false;
      }
    });
  }

  async function handleFormSubmit(form) {
      const kind = form.dataset.coassSubmit;
      const fd = new FormData(form);

      if (kind === 'home-search') {
        const q = String(fd.get('q') || '').trim();
        state.homeSearch = q;
        clinicalUI()?.setKhQuery?.(q);
        state.view = 'mod09';
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (kind === 'calc-pedi') {
        const kg = Number(fd.get('kg')) || 0;
        const drug = String(fd.get('drug'));
        const conc = Number(fd.get('conc')) || 120;
        let out = '';
        if (drug === 'pct') {
          const lo = Math.min(1000, +(kg * 10).toFixed(1));
          const hi = Math.min(1000, +(kg * 15).toFixed(1));
          const maxHr = Math.min(4000, +(kg * 60).toFixed(0));
          out = `<b>Parasetamol (BB ${kg} kg):</b> ${lo}–${hi} mg/kali (q4-6h) · Sirup ${conc} mg/5mL = <b>${(lo * 5 / conc).toFixed(1)}–${(hi * 5 / conc).toFixed(1)} mL/kali</b>.<br>🛡️ <b>Batas Aman Maks Harian:</b> ${maxHr} mg/24 jam.`;
        } else if (drug === 'amox') {
          const dayLo = Math.min(3000, +(kg * 40).toFixed(0));
          const dayHi = Math.min(3000, +(kg * 50).toFixed(0));
          out = `<b>Amoksisilin (BB ${kg} kg):</b> ${dayLo}–${dayHi} mg/hari dibagi 3 dosis (${(dayLo / 3).toFixed(0)}–${(dayHi / 3).toFixed(0)} mg/kali). High-dose OMA: maks ${Math.min(3000, kg * 90)} mg/hr.`;
        } else if (drug === 'ceftri') {
          const lo = Math.min(4000, +(kg * 50).toFixed(0));
          const hi = Math.min(4000, +(kg * 100).toFixed(0));
          out = `<b>Ceftriaxone IV (BB ${kg} kg):</b> ${lo}–${hi} mg/hari (1-2 dosis; meningitis 100 mg/kg/hr). 🛡️ Maks: 4000 mg/hari.`;
        } else if (drug === 'diaz') {
          const lo = Math.min(10, +(kg * 0.3).toFixed(1));
          const hi = Math.min(10, +(kg * 0.5).toFixed(1));
          out = `<b>Diazepam IV Kejang (BB ${kg} kg):</b> ${lo}–${hi} mg IV pelan (maks 2 mg/mnt). 🛡️ Batas Maks 10 mg/kali.`;
        } else {
          const dose = Math.min(1000, +(kg * 20).toFixed(0));
          out = `<b>Fenitoin Loading IV (BB ${kg} kg):</b> ${dose} mg dalam NaCl 0.9% (kecepatan maks 1 mg/kg/mnt, pantau EKG/TD). 🛡️ Maks: 1000 mg.`;
        }
        state.calcOut = out;
        render();
        return;
      }
      if (kind === 'calc-fluid') {
        const kg = Number(fd.get('kg')) || 0;
        const tbsa = Number(fd.get('tbsa')) || 0;
        const drop = Number(fd.get('drop')) || 20;
        if (tbsa > 0) {
          const tot4 = 4 * kg * tbsa;
          const tot2 = 2 * kg * tbsa;
          const first8 = tot4 / 2;
          const tpm8 = Math.round((first8 / 8) * drop / 60);
          state.calcOut = `<b>Resusitasi Luka Bakar Parkland (${kg} kg, ${tbsa}% TBSA):</b><br>Rentang ABA (2–4 mL/kg/%): <b>${tot2.toLocaleString('id-ID')}–${tot4.toLocaleString('id-ID')} mL RL / 24 jam</b>.<br>Pada 4 mL: <b>${first8.toLocaleString('id-ID')} mL dalam 8 jam pertama</b> sejak kejadian (~${tpm8} tpm faktor ${drop}), sisanya 16 jam berikutnya. Titrasi target urin 0.5–1 mL/kg/jam.`;
        } else {
          const hs = kg <= 10 ? kg * 100 : (kg <= 20 ? 1000 + (kg - 10) * 50 : 1500 + (kg - 20) * 20);
          const mlHr = +(hs / 24).toFixed(1);
          const tpm = Math.round(mlHr * drop / 60);
          state.calcOut = `<b>Cairan Rumatan Holliday-Segar (${kg} kg):</b><br>Total 24 jam: <b>${hs.toLocaleString('id-ID')} mL/hari</b> (${mlHr} mL/jam ≈ <b>${tpm} tpm</b> faktor ${drop}).`;
        }
        render();
        return;
      }
      if (kind === 'calc-elec') {
        const kg = Number(fd.get('kg')) || 60;
        const na = Number(fd.get('na')) || 135;
        const k = Number(fd.get('k')) || 4.0;
        const tbw = 0.6 * kg;
        const naDef = na < 135 ? Math.round(tbw * (Math.min(na + 8, 135) - na)) : 0;
        const kDef = k < 3.5 ? Math.round((3.5 - k) * kg * 0.4) : 0;
        state.calcOut = `<b>Estimasi Koreksi Elektrolit (${kg} kg, TBW ~${tbw.toFixed(1)} L):</b><br>• <b>Natrium (${na}):</b> Defisit aman 24 jam pertama (batas naik ≤8 mEq/24 jam cegah ODS): <b>${naDef} mEq Na+</b>.${na < 125 ? ' (Simtomatik berat: NaCl 3% 100-150 mL IV / 20 mnt).' : ''}<br>• <b>Kalium (${k}):</b> Estimasi defisit ringan: ~<b>${kDef} mEq K+</b> (Kecepatan perifer maks 10 mEq/jam, konsentrasi ≤40 mEq/L, cek EKG & urin adekuat).`;
        render();
        return;
      }
      if (kind === 'calc-scores') {
        const eVal = Number(fd.get('e')) || 4;
        const vVal = Number(fd.get('v')) || 5;
        const mVal = Number(fd.get('m')) || 6;
        const gcs = eVal + vVal + mVal;
        const curb = ['c_conf', 'c_urea', 'c_rr', 'c_bp', 'c_age'].filter(k => fd.get(k)).length;
        const wells = (fd.get('w_dvt') ? 3 : 0) + (fd.get('w_alt') ? 3 : 0) + (fd.get('w_hr') ? 1.5 : 0)
          + (fd.get('w_immob') ? 1.5 : 0) + (fd.get('w_prev') ? 1.5 : 0) + (fd.get('w_hemo') ? 1 : 0) + (fd.get('w_malig') ? 1 : 0);
        const gcsCat = gcs >= 13 ? 'Ringan (13-15)' : (gcs >= 9 ? 'Sedang (9-12)' : 'Berat (≤8 — Proteksi Airway!)');
        const curbCat = curb <= 1 ? 'Rawat Jalan' : (curb === 2 ? 'Rawat Inap Bangsal' : 'Rawat Inap Berat / ICU');
        const wellsCat = wells > 4 ? 'PE Likely (>4) → CTPA langsung' : 'PE Unlikely (≤4) → Cek D-dimer';
        state.calcOut = `<b>GCS: E${eVal}V${vVal}M${mVal} = ${gcs}/15</b> (${gcsCat})<br><b>CURB-65: ${curb}/5</b> (${curbCat})<br><b>Wells PE: ${wells.toFixed(1)}</b> (${wellsCat})`;
        render();
        return;
      }
      if (kind === 'jaga-swap-send') {
        if (!state.swapDraft) return;
        const targetUserId = String(fd.get('targetUserId') || '');
        const targetScheduleId = String(fd.get('targetScheduleId') || '').trim() || undefined;
        try {
          await store().apiFetch('/api/coass/jaga/swap', {
            method: 'POST',
            body: { scheduleId: state.swapDraft.scheduleId, targetUserId, targetScheduleId }
          });
          state.swapDraft = null;
          window.showToast?.(targetScheduleId ? '🔄 Permintaan tukar jaga 2-arah dikirim!' : '🔄 Permintaan oper jaga 1-arah dikirim!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'alarm-add') {
        const label = String(fd.get('label') || '').trim();
        const bad = store()?.detectPatientIdentifier(label);
        if (bad) { window.showToast?.(`🚨 ${bad}`); return; }
        const minutes = Math.max(1, Number(fd.get('minutes')) || 15);
        state.alarms.push({ id: store().uuid(), label, endsAt: Date.now() + minutes * 60000, alerted: false });
        if (!state.alarmTimerId) {
          state.alarmTimerId = setInterval(() => {
            let needRender = false;
            for (const al of state.alarms) {
              if (!al.alerted && Date.now() >= al.endsAt) {
                al.alerted = true;
                playChime();
                window.showToast?.(`⏰ Waktunya re-evaluasi: ${al.label}`);
                needRender = true;
              }
            }
            if (state.view === 'mod06' && (state.alarms.length || needRender)) render();
          }, 1000);
        }
        render();
        return;
      }
      if (kind === 'skdi-add') {
        const code = String(fd.get('skillCode') || 'CUSTOM');
        const dept = normDept(fd.get('department') || 'IPD');
        const foundSkill = getAllSkdiSkills().find(s => s.code === code);
        const selOpt = form.querySelector('select[name="skillCode"]')?.selectedOptions?.[0];
        const isCase = code.startsWith('TUNTAS-') || code.startsWith('RUJUK-') || selOpt?.dataset?.entryType === 'case';
        const resolvedName = foundSkill
          ? foundSkill.name
          : (isCase && selOpt ? selOpt.textContent.trim() : (String(fd.get('technicalNotes') || '').slice(0, 60) || 'Tindakan Klinik'));
        try {
          await store().saveSkdiLocal({
            skdi_code: code,
            skill_name: resolvedName,
            entry_type: isCase ? 'case' : 'skill',
            department: dept,
            hospital_id: activeHospital()?.id || null,
            participation_level: String(fd.get('participationLevel') || 'hands_on'),
            unit_location: String(fd.get('unitLocation') || 'IGD'),
            supervisor_initial: String(fd.get('supervisorInitial') || ''),
            technical_notes: String(fd.get('technicalNotes') || ''),
            reflection: String(fd.get('reflection') || ''),
            logged_at: String(fd.get('performedAt') || new Date().toISOString().slice(0, 10)) + 'T08:00:00Z'
          });
          state.skdiLogs = await store().getAll('skdi_logs');
          state.skdiShowForm = false;
          state.skdiFormPreset = null;
          window.showToast?.(`✅ Tercatat di Logbook SKDI 2026 (${dept})!`);
          render();
        } catch (err) { window.showToast?.(`🚨 ${err.message}`); }
        return;
      }
      if (kind === 'profile-save') {
        try {
          const res = await store().apiFetch('/api/coass/profile', {
            method: 'PATCH',
            body: { npm: String(fd.get('npm') || '').trim(), angkatan: String(fd.get('angkatan') || '').trim() }
          });
          if (res.profile) state.me = Object.assign({}, state.me || {}, res.profile);
          window.showToast?.('✅ Profil Co-Ass tersimpan!');
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'cohort-redeem') {
        try {
          const res = await store().apiFetch('/api/coass/profile', {
            method: 'PATCH',
            body: { cohortCode: String(fd.get('code') || '').trim() }
          });
          if (res.profile) state.me = Object.assign({}, state.me || {}, res.profile);
          state.showVerifyModal = false;
          window.showToast?.(res.message || '🎉 Akun Co-Ass berhasil terverifikasi!');
          await loadCore();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'room-create') {
        try {
          const res = await store().apiFetch('/api/coass/rooms', {
            method: 'POST',
            body: {
              periodLabel: String(fd.get('periodLabel') || ''),
              hospitalId: Number(fd.get('hospitalId')),
              department: String(fd.get('department') || 'IPD'),
              startDate: String(fd.get('startDate') || ''),
              endDate: String(fd.get('endDate') || '')
            }
          });
          if (res.room) state.activeRoomId = res.room.id;
          state.roomModal = null;
          state.roomModalHint = '';
          state.referatHospitalId = null;
          state.view = 'referat';
          window.showToast?.('✅ Room RS berhasil dibuat!');
          await loadCore();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'room-join') {
        try {
          const res = await store().apiFetch('/api/coass/rooms/join', {
            method: 'POST',
            body: { inviteCode: String(fd.get('inviteCode') || '').trim() }
          });
          if (res.room) state.activeRoomId = res.room.id;
          state.roomModal = null;
          state.roomModalHint = '';
          state.referatHospitalId = null;
          state.view = 'referat';
          window.showToast?.(res.message || '✅ Berhasil bergabung ke Room RS!');
          await loadCore();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'handover-add') {
        const r = activeRoom();
        if (!r) return;
        try {
          await store().saveHandoverLocal({
            room_id: r.id,
            bed_label: String(fd.get('bedLabel') || ''),
            summary_text: String(fd.get('summaryText') || ''),
            status: 'active'
          });
          state.handoverShowForm = false;
          state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
          window.showToast?.('✅ Catatan operan tersimpan!');
          render();
        } catch (err) { window.showToast?.(`🚨 ${err.message}`); }
        return;
      }
      if (kind === 'radar-add') {
        const r = activeRoom();
        if (!r) return;
        try {
          await store().apiFetch('/api/coass/radar', {
            method: 'POST',
            body: {
              roomId: r.id,
              unitLocation: String(fd.get('unitLocation') || 'IGD'),
              caseLabel: String(fd.get('caseLabel') || ''),
              notes: String(fd.get('notes') || '')
            }
          });
          state.radarShowForm = false;
          window.showToast?.('📡 Radar kasus terkirim ke RS jejaring!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'protap-create') {
        const hosp = activeHospital();
        if (!hosp) return;
        try {
          await store().apiFetch('/api/coass/protap', {
            method: 'POST',
            body: {
              hospitalId: hosp.id,
              department: String(fd.get('department') || 'IPD'),
              topicSlug: String(fd.get('title') || ''),
              content: String(fd.get('body') || '')
            }
          });
          clinicalUI()?.closeForm?.('protap');
          window.showToast?.('✅ Protap Lokal tersimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'appraise-save') {
        try {
          await store().apiFetch('/api/coass/appraise', {
            method: 'POST',
            body: {
              roomId: activeRoom()?.id || null,
              hospitalId: activeHospital()?.id || null,
              department: activeRoom()?.department || 'IPD',
              title: String(fd.get('title') || ''),
              studyDesign: String(fd.get('studyDesign') || 'RCT'),
              pico: {
                P: String(fd.get('picoP') || ''),
                I: String(fd.get('picoI') || ''),
                C: String(fd.get('picoC') || ''),
                O: String(fd.get('picoO') || '')
              },
              via: { summary: String(fd.get('viaSummary') || '') },
              notes: String(fd.get('viaSummary') || '')
            }
          });
          clinicalUI()?.closeForm?.('appraise');
          window.showToast?.('✅ Catatan PICO/VIA tersimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'examiner-add') {
        const hosp = activeHospital();
        if (!hosp) return;
        try {
          await store().apiFetch('/api/coass/examiner-qa', {
            method: 'POST',
            body: {
              hospitalId: hosp.id,
              department: String(fd.get('department') || 'IPD'),
              studyDesign: String(fd.get('studyDesign') || 'Umum'),
              questionText: String(fd.get('question') || ''),
              suggestedAnswer: String(fd.get('answerPoints') || '')
            }
          });
          clinicalUI()?.closeForm?.('examiner');
          window.showToast?.('✅ Pertanyaan penguji ditambahkan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'referat-upload') {
        const r = activeRoom();
        const file = fd.get('pdfFile');
        if (!r || !file) return;
        if (file.size > 15 * 1024 * 1024) { window.showToast?.('⚠️ Ukuran file maksimal 15 MB.'); return; }
        const chosenHospId = Number(r.hospital_id);
        const chosenDept = String(r.department || '').trim();
        const chosenHospName = r.hospital_name || activeHospital()?.name || 'RS Aktif';
        try {
          const qs = new URLSearchParams({
            roomId: String(r.id),
            hospitalId: String(chosenHospId),
            department: chosenDept,
            title: String(fd.get('title') || file.name),
            optIn: '1'
          });
          await store().apiFetch(`/api/coass/referat/upload?${qs.toString()}`, {
            method: 'POST',
            rawBody: true,
            headers: { 'Content-Type': 'application/pdf' },
            body: file
          });
          clinicalUI()?.closeForm?.('referat');
          window.showToast?.(`✅ Referat PDF masuk ke ${chosenHospName} · ${chosenDept}!`);
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'jaga-holiday') {
        const r = activeRoom();
        if (!r) return;
        try {
          await store().apiFetch('/api/coass/jaga/holidays', {
            method: 'POST',
            body: { roomId: r.id, holidayDate: String(fd.get('holidayDate') || ''), label: String(fd.get('label') || 'Hari Libur') }
          });
          window.showToast?.('✅ Tanggal merah ditambahkan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
        return;
      }
      if (kind === 'jaga-generate') {
        const r = activeRoom();
        if (!r) return;
        const rawPosts = String(fd.get('posts') || '').split(',').map(x => x.trim()).filter(Boolean);
        try {
          const res = await store().apiFetch('/api/coass/jaga/generate', {
            method: 'POST',
            body: {
              roomId: r.id,
              startDate: String(fd.get('startDate') || ''),
              endDate: String(fd.get('endDate') || ''),
              posts: rawPosts.length ? rawPosts : ['Jaga Malam']
            }
          });
          clinicalUI()?.closeForm?.('jaga');
          window.showToast?.(`⚡ Jadwal jaga dibuat (${res.count || 0} slot, jadwal terkunci dipertahankan)!`);
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`⚠️ ${err.message}`); }
      }
  }

  /* ── Mode Switcher & Deep-Link Controller ───────────────────────────── */
  function syncModeButton(mode) {
    const btn = document.getElementById('coassModeSwitchBtn');
    if (!btn) return;
    const isCoass = mode === 'coass';
    btn.classList.toggle('is-coass', isCoass);
    btn.setAttribute('aria-pressed', isCoass ? 'true' : 'false');
    const lbl = btn.querySelector('.coass-mode-pill-label');
    if (lbl) lbl.textContent = isCoass ? 'Preklinik' : 'Co-Ass';
  }

  function isAdminUser() {
    try {
      const u = typeof window.authCurrentUser === 'function' ? window.authCurrentUser() : null;
      return Boolean(u && String(u.role || '').toLowerCase() === 'admin');
    } catch { return false; }
  }

  async function open(opts = {}) {
    if (!isAdminUser()) {
      try { localStorage.setItem('clined_mode_preference_v1', 'preklinik'); } catch {}
      syncModeButton('preklinik');
      window.show?.('home', { force: true });
      window.showToast?.('🔒 Mode Co-Ass saat ini dikunci khusus Admin.');
      return;
    }
    try { localStorage.setItem('clined_mode_preference_v1', 'coass'); } catch {}
    syncModeButton('coass');
    if (typeof window.show === 'function') {
      window.show('coassPage', { force: true });
    } else {
      document.querySelectorAll('section.view').forEach(s => s.classList.remove('active'));
      document.getElementById('coassPage')?.classList.add('active');
    }
    window.scrollTo(0, 0);
    window.CLINED_ONLINE_GUARD?.refreshForMode?.();

    if (!state.booted) {
      state.booted = true;
      store()?.subscribe(s => {
        state.syncStatus = s;
        const badge = document.getElementById('coassSyncBadge');
        if (badge) {
          badge.textContent = `● ${s.label}`;
          badge.classList.toggle('is-offline', !s.online);
          badge.classList.toggle('is-pending', s.online && s.pendingCount > 0);
        }
      });
      bindEvents();
    }

    if (opts.view) state.view = opts.view;
    render();
    await loadCore();

    // Handle deep link ?coass_room=...&coass_ref=...
    const params = new URLSearchParams(location.search);
    const joinCode = opts.roomCode || params.get('coass_room');
    if (joinCode) {
      try {
        const res = await store().apiFetch('/api/coass/rooms/join', { method: 'POST', body: { inviteCode: joinCode } });
        if (res.room) {
          state.activeRoomId = res.room.id;
          state.view = params.get('coass_ref') ? 'referat' : 'rooms';
          await loadCore();
        }
      } catch {}
    }
    render();
    store()?.apiFetch('/api/coass/profile', { method: 'PATCH', body: { modePreference: 'coass' } }).catch(() => {});
  }

  function setMode(mode) {
    if (mode === 'coass') {
      open();
    } else {
      try { localStorage.setItem('clined_mode_preference_v1', 'preklinik'); } catch {}
      syncModeButton('preklinik');
      if (typeof window.show === 'function') window.show('home', { force: true });
      window.CLINED_ONLINE_GUARD?.refreshForMode?.();
      store()?.apiFetch('/api/coass/profile', { method: 'PATCH', body: { modePreference: 'preklinik' } }).catch(() => {});
    }
  }

  window.CLINED_COASS = {
    open,
    setMode,
    render,
    syncNow: () => store()?.syncAll()
  };
})();
