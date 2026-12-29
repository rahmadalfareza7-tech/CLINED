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
    homeTab: 'jaga',    // 'jaga' | 'belajar' | 'stase' | 'osce'
    homeSearch: '',
    idCompact: (() => { try { return localStorage.getItem('clined_coass_id_compact_v1') === '1'; } catch { return false; } })(),

    me: null,
    hospitals: [],
    rooms: [],
    directoryRooms: [],
    activeRoomId: null,
    roomListTab: 'all', // 'all' | 'mine'
    roomListHospitalFilter: 'all',
    roomListDeptFilter: 'ALL',
    roomListQuery: '',
    roomListLoading: false,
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

    // Rotation Suite v371 (Aplusan, LAPJAG, Tasks, Poli/Bangsal)
    aplusGuide: null,
    aplusDpjp: [],
    lapjagEntries: [],
    staseTasks: [],
    poliRoster: [],
    poliConflicts: [],

    // Clinical & Learning Suite v372 (Clinical Pearls & 13-Stase Roadmap)
    clinicalPearls: [],
    coassRotations: [],

    // MOD-06 Copilot local state
    copilotTab: 'calc', // 'calc' | 'ausc' | 'soap' | 'alarm'
    calcTab: null,      // null = Lobby Pilih Kalkulator; or specific calc id
    calcCat: 'all',     // 'all' | 'pedi' | 'igd' | 'mdcalc' | 'pharm'
    calcSearch: '',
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
    showVerifyModal: false,
    coassAccessMode: 'admin',
    cohortCodes: [],
    photoDraft: null,
    photoDraftCleared: false,
    photoFilterDraft: null,
    sigModeDraft: null,      // 'text' | 'draw'
    sigImgDraft: null,
    sigImgCleared: false
  };

  const COASS_CARD_CACHE_KEY = 'clined_coass_card_meta_v1';
  const CARD_FILTER_PRESETS = [
    { id: 'dmv', label: 'DMV Print', hint: 'Tone hangat + grain cetak ID plastik (vibes NJ/CA)' },
    { id: 'retro', label: '90s Film', hint: 'Warna film analog vintage + tekstur cetak klasik' },
    { id: 'realid', label: 'Real-ID', hint: 'Bersih & tajam khas California Real-ID' },
    { id: 'clean', label: 'Natural', hint: 'Warna foto asli dengan segel keamanan halus' }
  ];

  function normCardFilter(v) {
    const k = String(v || '').trim().toLowerCase();
    return CARD_FILTER_PRESETS.some(p => p.id === k) ? k : 'dmv';
  }

  function formatJoinDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function resolveFirstLast(me, fallbackName) {
    const fallback = splitLicenseName(fallbackName);
    const fn = String(me?.coassFirstName || '').trim();
    const ln = String(me?.coassLastName || '').trim();
    return {
      first: fn || fallback.first,
      last: ln || fallback.last
    };
  }

  function writeCardMetaCache(me, room) {
    try {
      const u = window.authCurrentUser?.() || {};
      const displayName = me?.name || u.name || u.username || 'Dokter Muda';
      const fl = resolveFirstLast(me, displayName);
      const payload = {
        name: displayName,
        coassFirstName: me?.coassFirstName || fl.first,
        coassLastName: me?.coassLastName || fl.last,
        coassGender: String(me?.coassGender || '').trim().toUpperCase(),
        joinedAt: me?.joinedAt || u.createdAt || u.created_at || '',
        npm: String(me?.npm || '').trim(),
        angkatan: String(me?.angkatan || '').trim(),
        isVerified: Boolean(me?.isCoassVerified),
        staseLine: room ? `${normDept(room.department)} · ${room.hospital_name || 'RS Jejaring'}` : 'Program Profesi Dokter · CLINED',
        staseName: room ? normDept(room.department) : 'PROGRAM PROFESI DOKTER',
        hospitalName: room ? (room.hospital_name || 'RS JEJARING CLINED') : 'CLINED CLINICAL EDUCATION',
        roomCode: room?.invite_code || '',
        coassPhotoUrl: me?.coassPhotoUrl || '',
        coassPhotoFilter: normCardFilter(me?.coassPhotoFilter),
        coassSignature: me?.coassSignature || '',
        coassSignatureImg: me?.coassSignatureImg || ''
      };
      localStorage.setItem(COASS_CARD_CACHE_KEY, JSON.stringify(payload));
    } catch {}
  }

  function splitLicenseName(fullName) {
    const clean = String(fullName || 'Dokter Muda').trim().replace(/\s+/g, ' ');
    const parts = clean.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return {
        last: parts[parts.length - 1].toUpperCase(),
        first: parts.slice(0, -1).join(' ').toUpperCase()
      };
    }
    return { last: (parts[0] || 'DOKTER MUDA').toUpperCase(), first: 'DOKTER MUDA' };
  }

  function processPasFotoFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !String(file.type || '').startsWith('image/')) {
        reject(new Error('Pilih file gambar (JPG, PNG, atau WebP).'));
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        reject(new Error('Ukuran file maksimal 12 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File gambar tidak valid.'));
        img.onload = () => {
          try {
            const targetW = 360;
            const targetH = 480;
            const targetRatio = targetW / targetH;
            const srcW = img.naturalWidth || img.width;
            const srcH = img.naturalHeight || img.height;
            const srcRatio = srcW / srcH;
            let sx = 0, sy = 0, sw = srcW, sh = srcH;
            if (srcRatio > targetRatio) {
              sw = srcH * targetRatio;
              sx = (srcW - sw) / 2;
            } else {
              sh = srcW / targetRatio;
              // Upper-center portrait crop bias so head & eyes stay centered
              sy = Math.max(0, (srcH - sh) * 0.22);
            }
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#43798f';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
            let dataUrl = canvas.toDataURL('image/jpeg', 0.84);
            if (dataUrl.length > 180_000) dataUrl = canvas.toDataURL('image/jpeg', 0.72);
            if (dataUrl.length > 195_000) dataUrl = canvas.toDataURL('image/jpeg', 0.58);
            resolve(dataUrl);
          } catch {
            reject(new Error('Gagal memproses pas foto.'));
          }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function store() { return window.CLINED_COASS_STORE; }
  function clinicalUI() { return window.CLINED_COASS_CLINICAL_UI; }
  function rotUI() { return window.CLINED_COASS_ROTATION; }
  function bedUI() { return window.CLINED_COASS_BEDSIDE; }
  function lrnUI() { return window.CLINED_COASS_LEARNING; }
  function auscUI() { return window.CLINED_COASS_AUSCULTATION; }
  function calcUI() { return window.CLINED_COASS_CALCS; }
  function dxUI() { return window.CLINED_COASS_DIAGNOSTICS; }
  function sgUI() { return window.CLINED_COASS_STATUS_GEN; }
  function rxUI() { return window.CLINED_COASS_RESEP_BUKU; }
  function wardUI() { return window.CLINED_COASS_WARD; }
  function vpUI() { return window.CLINED_COASS_VP; }
  function ecgGuideUI() { return window.CLINED_COASS_ECG_GUIDE; }
  function slidesUI() { return window.CLINED_COASS_SLIDES; }
  function coassData() { return window.CLINED_COASS_DATA || {}; }
  function skdi2026() { return window.CLINED_COASS_SKDI_2026 || null; }

  function copyTextSafe(text, okMsg = 'Berhasil disalin ke clipboard!') {
    const str = String(text ?? '');
    if (!str) return Promise.resolve(false);
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = str;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, str.length);
        const ok = Boolean(document.execCommand && document.execCommand('copy'));
        ta.remove();
        return ok;
      } catch {
        return false;
      }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(str).then(() => {
        if (okMsg) window.showToast?.(okMsg);
        return true;
      }).catch(() => {
        const ok = fallbackCopy();
        if (ok && okMsg) window.showToast?.(okMsg);
        else window.showToast?.('Tidak dapat menyalin otomatis. Tahan & salin teks secara manual.', true);
        return ok;
      });
    }
    const ok = fallbackCopy();
    if (ok && okMsg) window.showToast?.(okMsg);
    else window.showToast?.('Tidak dapat menyalin otomatis. Tahan & salin teks secara manual.', true);
    return Promise.resolve(ok);
  }
  window.CLINED_COASS_COPY = copyTextSafe;

  function normDept(d) {
    return skdi2026()?.normalizeDept ? skdi2026().normalizeDept(d) : String(d || 'Ilmu Penyakit Dalam');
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
        if (profRes.accessMode) {
          state.coassAccessMode = profRes.accessMode;
          window.CLINED_COASS_ACCESS?.setModeLocal?.(profRes.accessMode);
        }
        writeCardMetaCache(state.me, activeRoom());
      }
      if (Array.isArray(dirRes?.rooms)) state.directoryRooms = dirRes.rooms;
      if (isAdminUser()) {
        const ccRes = await st.apiFetch('/api/coass/cohort-codes').catch(() => null);
        if (Array.isArray(ccRes?.codes)) state.cohortCodes = ccRes.codes;
      }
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
      const deptForAplus = normDept(room?.department || 'Ilmu Kedokteran Jiwa');
      const [protRes, radRes, exRes, apRes, lapRes] = await Promise.all([
        st.apiFetch(`/api/coass/protap?hospitalId=${hosp.id}`).catch(() => null),
        st.apiFetch(`/api/coass/radar?hospitalId=${hosp.id}`).catch(() => null),
        st.apiFetch(`/api/coass/examiner-qa?hospitalId=${hosp.id}`).catch(() => null),
        st.apiFetch(`/api/coass/aplus?hospitalId=${hosp.id}&department=${encodeURIComponent(deptForAplus)}`).catch(() => null),
        st.apiFetch(`/api/coass/lapjag?hospitalId=${hosp.id}&department=${encodeURIComponent(deptForAplus)}`).catch(() => null)
      ]);
      if (Array.isArray(protRes?.notes)) state.protaps = protRes.notes;
      if (Array.isArray(radRes?.posts)) state.radarPosts = radRes.posts;
      if (Array.isArray(exRes?.questions)) state.examinerQuestions = exRes.questions;
      if (apRes) {
        state.aplusGuide = apRes.guide || null;
        state.aplusDpjp = Array.isArray(apRes.dpjpProfiles) ? apRes.dpjpProfiles : [];
      }
      if (Array.isArray(lapRes?.entries)) state.lapjagEntries = lapRes.entries;
    }
    const taskQs = room?.department ? `?department=${encodeURIComponent(room.department)}` : '';
    const refQs = new URLSearchParams();
    if (hosp?.id) refQs.set('hospitalId', String(hosp.id));
    if (room && state.referatScope !== 'rs' && room.department) {
      refQs.set('department', String(room.department));
    }
    const refUrl = refQs.toString() ? `/api/coass/referat?${refQs.toString()}` : '/api/coass/referat';
    const [appRes, refRes, taskRes, pearlRes, rotRes] = await Promise.all([
      st.apiFetch(room ? `/api/coass/appraise?roomId=${encodeURIComponent(room.id)}` : '/api/coass/appraise').catch(() => null),
      st.apiFetch(refUrl).catch(() => null),
      st.apiFetch(`/api/coass/tasks${taskQs}`).catch(() => null),
      st.apiFetch('/api/coass/pearls').catch(() => null),
      st.apiFetch('/api/coass/rotations').catch(() => null)
    ]);
    if (Array.isArray(appRes?.notes)) state.appraiseNotes = appRes.notes;
    if (Array.isArray(refRes?.referats)) state.referatFiles = refRes.referats;
    if (Array.isArray(refRes?.requests)) state.referatRequests = refRes.requests;
    if (Array.isArray(taskRes?.tasks)) state.staseTasks = taskRes.tasks;
    if (Array.isArray(pearlRes?.pearls)) state.clinicalPearls = pearlRes.pearls;
    if (Array.isArray(rotRes?.rotations)) state.coassRotations = rotRes.rotations;

    if (room) {
      state.handovers = await st.pullHandoverFromServer(room.id);
      const [memRes, jagaRes, poliRes] = await Promise.all([
        st.apiFetch(`/api/coass/rooms/${encodeURIComponent(room.id)}/members`).catch(() => null),
        st.apiFetch(`/api/coass/jaga?roomId=${encodeURIComponent(room.id)}`).catch(() => null),
        st.apiFetch(`/api/coass/poli-roster?roomId=${encodeURIComponent(room.id)}`).catch(() => null)
      ]);
      if (Array.isArray(memRes?.members)) state.roomMembers = memRes.members;
      if (jagaRes) {
        state.jagaHolidays = jagaRes.holidays || [];
        state.jagaSchedules = jagaRes.schedules || [];
        state.jagaSwaps = jagaRes.swaps || [];
      }
      if (poliRes) {
        state.poliRoster = Array.isArray(poliRes.entries) ? poliRes.entries : [];
        state.poliConflicts = Array.isArray(poliRes.conflicts) ? poliRes.conflicts : [];
      }
    }
  }

  const duoIco = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;
  const ICO_HOSP = duoIco('hospital', 22, 'coass-ico coass-ico-lg');
  const ICO_SEARCH = duoIco('search-lens', 18, 'coass-ico');
  const ICO_CREST = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5L4.5 5.5V11.8C4.5 16.6 7.7 20.6 12 22C16.3 20.6 19.5 16.6 19.5 11.8V5.5L12 2.5Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 8V15M8.5 11.5H15.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
  const ICO_SEAL = '<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="45" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3.2 2.2"/><circle cx="50" cy="50" r="37" stroke="currentColor" stroke-width="1.6"/><circle cx="50" cy="50" r="24" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M50 32V68M32 50H68" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="currentColor" fill-opacity="0.22"/></svg>';
  const ICO_DL_BEAR = '<svg class="coass-dl-bear-svg" viewBox="0 0 92 52" fill="none" aria-hidden="true"><path d="M14 44C12 44 10 42 10.5 38.5L13 27C10.5 26 8.5 23.5 9.5 20.5C10.5 17.5 14 15.5 18 14.5C22 10.5 29 7.5 37.5 7.5C45 7.5 51.5 9.5 57.5 12.2C61.5 11.5 66 12 69.5 14C72 12 75.5 12.5 76.5 15.2C79 16 82 17.8 83 20.5C84 22.8 82.8 25.2 80.5 26.2L77.5 27.2C76.2 29.8 74.2 31.8 71.5 33L73.5 42.5C73.8 44 72.5 45.2 70.8 45.2H65.5C63.8 45.2 62.6 44 62.2 42.2L60.2 34.5C56.8 35.5 52.8 36 48.5 35.8L47 42.5C46.6 44 45.4 45.2 43.8 45.2H38.5C36.8 45.2 35.6 43.8 36 42L37.4 34.2C34 33.8 31 32.8 28.5 31.4L26.2 42.5C25.8 44 24.6 45.2 23 45.2H17.5C16 45.2 14.8 44.5 14 44Z" fill="url(#clnBearGold)"/><path d="M51 14.8L53.4 20.1L59.2 20.8L54.8 24.7L56 30.4L51 27.5L46 30.4L47.2 24.7L42.8 20.8L48.6 20.1L51 14.8Z" fill="#FFFDF7" fill-opacity="0.92"/><defs><linearGradient id="clnBearGold" x1="10" y1="8" x2="82" y2="45" gradientUnits="userSpaceOnUse"><stop stop-color="#C9962F"/><stop offset="0.52" stop-color="#B07A1C"/><stop offset="1" stop-color="#D7A947"/></linearGradient></defs></svg>';
  const ICO_BARCODE = '<svg class="coass-id-barcode" viewBox="0 0 88 18" fill="currentColor" aria-hidden="true"><rect x="0" y="0" width="2" height="18"/><rect x="4" y="0" width="1" height="18"/><rect x="7" y="0" width="3" height="18"/><rect x="12" y="0" width="1.5" height="18"/><rect x="16" y="0" width="2" height="18"/><rect x="20" y="0" width="3.5" height="18"/><rect x="26" y="0" width="1" height="18"/><rect x="29" y="0" width="2" height="18"/><rect x="33" y="0" width="1" height="18"/><rect x="36" y="0" width="3" height="18"/><rect x="41" y="0" width="1.5" height="18"/><rect x="45" y="0" width="2.5" height="18"/><rect x="50" y="0" width="1" height="18"/><rect x="53" y="0" width="2" height="18"/><rect x="57" y="0" width="3" height="18"/><rect x="62" y="0" width="1" height="18"/><rect x="65" y="0" width="2" height="18"/><rect x="69" y="0" width="1.5" height="18"/><rect x="73" y="0" width="3" height="18"/><rect x="78" y="0" width="1" height="18"/><rect x="81" y="0" width="2.5" height="18"/><rect x="86" y="0" width="2" height="18"/></svg>';
  const ICO_USER = duoIco('doctor-mascot', 18, 'coass-ico');

  /* ── MOD-06: Shift Copilot (Clean 2-Step Calculator Lobby + Focused View) ── */
  const CALC_CATEGORIES = [
    { id: 'pedi', label: 'Pediatri & Neonatologi', short: 'Anak & NICU' },
    { id: 'igd', label: 'IGD, ICU & Hemodinamik', short: 'IGD & ICU' },
    { id: 'mdcalc', label: 'Penyakit Dalam & Obgyn (MDCalc)', short: 'IPD & Obgyn' },
    { id: 'pharm', label: 'Farmasi Klinis', short: 'Farmasi' }
  ];

  const CALC_CATALOG = [
    { id: 'growth', cat: 'pedi', title: 'BB/TB WHO & CDC', desc: 'Z-Score, Persentil, Waterlow IDAI & Kurva SVG', icon: 'analytics-chart', tint: 'sky', kw: 'who cdc antropometri anak gizi stunting wasting kurva bbi rda waterlow' },
    { id: 'imunisasi', cat: 'pedi', title: 'Imunisasi & Catch-Up IDAI 2024', desc: 'Jadwal wajib 0–18 th & aturan kejar vaksin otomatis', icon: 'shield-safe', tint: 'green', kw: 'imunisasi vaksin idai 2024 catch up kejar bcg mantoux dtp tdap pcv rotavirus mr mmr dengue hpv anak' },
    { id: 'pedz', cat: 'pedi', title: 'Pedz Scale (TD Anak)', desc: 'Grading Hipertensi 1–17 th · AAP/IDAI', icon: 'heart-organ', tint: 'rose', kw: 'pedz hipertensi tekanan darah anak remaja aap idai sistolik diastolik' },
    { id: 'gir', cat: 'pedi', title: 'GIR & Campur Dekstrosa', desc: 'NICU/PICU & Resep D10%+D40% otomatis', icon: 'iv-drop', tint: 'green', kw: 'gir glucose infusion rate neonatus nicu picu dekstrosa d10 d40 d5 campur' },
    { id: 'pedi', cat: 'pedi', title: 'Dosis Obat Anak', desc: 'Parasetamol, Amox, Ceftriaxone, Kejang', icon: 'pill-capsule', tint: 'amber', kw: 'dosis obat anak sirup parasetamol amoksisilin ceftriaxone diazepam fenitoin kejang' },
    { id: 'md:downes', cat: 'pedi', title: 'Skor Downes (NICU)', desc: 'Distress Napas Neonatus & Indikasi CPAP', icon: 'lungs-organ', tint: 'sky', kw: 'downes neonatus bayi sesak cpap intubasi grunting retraksi nicu' },

    { id: 'hemo', cat: 'igd', title: 'MAP & Cardiac Output', desc: 'Animasi Jantung Real-Time, CI, SVR & Syok', icon: 'energy-heart', tint: 'rose', kw: 'map cardiac output co ci svr syok jantung animasi stroke volume echo lvot vti' },
    { id: 'pump', cat: 'igd', title: 'Syringe Pump & Tetesan', desc: '14 obat ICU/IGD: NE, Epi, Amiodaron, Furosemid, KCl, Heparin (mL/jam)', icon: 'ambulance-igd', tint: 'sky', kw: 'syringe pump vasopresor norepinefrin epinefrin dopamin dobutamin amiodaron furosemid midazolam fentanyl heparin kcl titrasi mcg kg menit icu' },
    { id: 'fluid', cat: 'igd', title: 'Cairan Infus & Luka Bakar', desc: 'Parkland/ATLS TBSA & Holliday-Segar tpm', icon: 'blood-drop', tint: 'sky', kw: 'cairan infus parkland atls luka bakar tbsa holliday segar rumatan tpm tetes' },
    { id: 'balance', cat: 'igd', title: 'Balance Cairan 24j, IWL & Diuresis', desc: 'Input–Output, IWL demam & deteksi oliguria mL/kg/jam', icon: 'coass-ward-visite', tint: 'sky', kw: 'balance cairan 24 jam iwl insensible water loss diuresis oliguria anuria urin input output demam' },
    { id: 'transfuse', cat: 'igd', title: 'Transfusi, Bikarbonat & Neonatus', desc: 'PRC/WB/TC dari ΔHb, Meylon BE & Cairan Hari 1–7', icon: 'blood-drop', tint: 'rose', kw: 'transfusi darah prc wb tc trombosit hb bikarbonat meylon base excess cairan neonatus hari 1 7' },
    { id: 'elec', cat: 'igd', title: 'Koreksi Natrium & Kalium', desc: 'Adrogué-Madias NaCl 3% & Batas ODS 24 jam', icon: 'lab-flask', tint: 'violet', kw: 'elektrolit natrium kalium hiponatremia hipokalemia adrogue madias nacl 3% ods defisit' },
    { id: 'scores', cat: 'igd', title: 'GCS · CURB-65 · Wells PE', desc: 'Skor Kegawatan & Triase IGD Cepat', icon: 'alert-siren', tint: 'amber', kw: 'gcs curb65 pneumonia wells emboli paru igd kesadaran skor' },
    { id: 'adv', cat: 'igd', title: 'Skor Lintas Stase (15 Skor)', desc: 'eGFR, qSOFA, NEWS2, NIHSS 0–42, Wells DVT, PERC, MELD-Na, GBS, HEART, dll.', icon: 'clipboard', tint: 'green', kw: 'egfr kdigo qsofa sepsis news2 alvarado apendisitis centor mcisaac faringitis apgar bishop obgyn hasbled heart nyeri dada nihss stroke wells dvt perc meld na sirosis glasgow blatchford gbs ugib panss' },

    { id: 'md:obs', cat: 'mdcalc', title: 'HPL & Usia Kehamilan', desc: 'Rumus Naegele + Trimester Obgyn', icon: 'calendar-exam', tint: 'rose', kw: 'hpl hpht naegele kehamilan obgyn trimester persalinan' },
    { id: 'md:corr', cat: 'mdcalc', title: 'Kalsium & Natrium Koreksi', desc: 'Hipoalbumin & KAD/Hiperglikemia', icon: 'scale-balance', tint: 'violet', kw: 'kalsium natrium koreksi albumin hipoalbumin kad hhs katz glukosa' },
    { id: 'md:body', cat: 'mdcalc', title: 'IMT · BSA · BBI · BMR', desc: 'WHO Asia-Pasifik, Mosteller & Devine', icon: 'calculator', tint: 'green', kw: 'imt bmi bsa bbi bmr berat badan ideal kalori mosteller devine mifflin' },
    { id: 'md:cha2', cat: 'mdcalc', title: 'CHA₂DS₂-VA (ESC 2024)', desc: 'Indikasi Antikoagulan AFib Terbaru', icon: 'cbt-stethoscope', tint: 'amber', kw: 'cha2ds2 va afib fibrilasi atrium antikoagulan stroke esc 2024 doac kardiologi' },
    { id: 'md:cp', cat: 'mdcalc', title: 'Child-Pugh (Sirosis)', desc: 'Kelas A/B/C & Prognosis Sirosis Hati', icon: 'stomach-gi', tint: 'amber', kw: 'child pugh sirosis hati hepatologi bilirubin albumin inr asites ensefalopati' },

    { id: 'interact', cat: 'pharm', title: 'Cek Interaksi Obat', desc: 'Deteksi Duplikasi & Kontraindikasi', icon: 'shield-safe', tint: 'green', kw: 'interaksi obat farmasi kontraindikasi resep duplikasi aman' }
  ];

  function renderCalcLobby() {
    const q = String(state.calcSearch || '').trim().toLowerCase();
    const activeCat = state.calcCat || 'all';
    const matches = CALC_CATALOG.filter(item => {
      if (activeCat !== 'all' && item.cat !== activeCat) return false;
      if (!q) return true;
      return `${item.title} ${item.desc} ${item.kw}`.toLowerCase().includes(q);
    });

    const catCounts = { all: CALC_CATALOG.length };
    for (const c of CALC_CATEGORIES) catCounts[c.id] = CALC_CATALOG.filter(x => x.cat === c.id).length;

    const groupsHtml = CALC_CATEGORIES.map(cat => {
      const items = matches.filter(x => x.cat === cat.id);
      if (!items.length) return '';
      return `<section class="coass-calc-group">
        <div class="coass-calc-cat-head">
          <span>${esc(cat.label)}</span>
          <small>${items.length} alat</small>
        </div>
        <div class="coass-calc-card-grid">
          ${items.map(it => `<button type="button" class="coass-calc-card-item" data-coass-act="calc-tab" data-tab="${esc(it.id)}">
            <span class="coass-calc-card-ico is-${esc(it.tint)}"><img src="assets/icons/duo/${esc(it.icon)}.svg" alt="" width="22" height="22"></span>
            <span class="coass-calc-card-txt">
              <b>${esc(it.title)}</b>
              <small>${esc(it.desc)}</small>
            </span>
            <span class="coass-calc-card-chev" aria-hidden="true">›</span>
          </button>`).join('')}
        </div>
      </section>`;
    }).filter(Boolean).join('');

    return `<div class="coass-calc-lobby">
      <div class="coass-calc-search-row">
        <span class="coass-calc-search-ico" aria-hidden="true">${ICO_SEARCH}</span>
        <input type="search" class="coass-calc-search-inp" data-coass-input="calc-search" value="${esc(state.calcSearch)}" placeholder="Cari kalkulator (WHO, Pedz, GIR, MAP, HPL, Child-Pugh, GCS)..." autocomplete="off">
        ${q ? `<button type="button" class="coass-calc-search-clr" data-coass-act="calc-search-clear" aria-label="Hapus pencarian">✕</button>` : ''}
      </div>

      <div class="coass-calc-cat-chips" role="tablist" aria-label="Kategori Kalkulator">
        <button type="button" class="coass-calc-chip ${activeCat === 'all' ? 'active' : ''}" data-coass-act="calc-cat" data-cat="all">Semua (${catCounts.all})</button>
        ${CALC_CATEGORIES.map(c => `<button type="button" class="coass-calc-chip ${activeCat === c.id ? 'active' : ''}" data-coass-act="calc-cat" data-cat="${esc(c.id)}">${esc(c.short)} (${catCounts[c.id]})</button>`).join('')}
      </div>

      ${groupsHtml || `<div class="coass-empty-box">
        <b>Kalkulator "${esc(state.calcSearch)}" tidak ditemukan.</b>
        <div style="font-size:12.5px;color:var(--muted);margin:4px 0 10px">Coba kata kunci lain seperti WHO, Pedz, GIR, MAP, Syringe Pump, HPL, atau Downes.</div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="calc-search-clear">Tampilkan Semua Kalkulator</button>
      </div>`}
    </div>`;
  }

  function renderCalcFocused() {
    const id = state.calcTab;
    const item = CALC_CATALOG.find(x => x.id === id) || CALC_CATALOG[0];
    const cat = CALC_CATEGORIES.find(c => c.id === item.cat);
    const mdSub = String(id || '').startsWith('md:') ? String(id).slice(3) : '';

    return `<div class="coass-calc-focus">
      <div class="coass-calc-focus-bar">
        <button type="button" class="coass-back-btn" data-coass-act="calc-back">‹ Semua Kalkulator</button>
        <div class="coass-calc-focus-meta">
          <span class="coass-badge coass-badge-blue">${esc(cat ? cat.short : 'Kalkulator')}</span>
          <b>${esc(item.title)}</b>
        </div>
      </div>

      ${id === 'growth' ? (calcUI()?.renderGrowthTab?.() || '') : ''}
      ${id === 'imunisasi' ? (calcUI()?.renderImunisasiTab?.() || '') : ''}
      ${id === 'balance' ? (calcUI()?.renderBalanceTab?.() || '') : ''}
      ${id === 'pedz' ? (calcUI()?.renderPedzTab?.() || '') : ''}
      ${id === 'gir' ? (calcUI()?.renderGirTab?.() || '') : ''}
      ${id === 'hemo' ? (calcUI()?.renderHemoTab?.() || '') : ''}
      ${mdSub ? (calcUI()?.renderMdcalcSingle?.(mdSub) || calcUI()?.renderMdcalcTab?.(mdSub) || '') : ''}

      ${id === 'pedi' ? `<form class="coass-list-item" data-coass-submit="calc-pedi">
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

      ${id === 'fluid' ? `<form class="coass-list-item" data-coass-submit="calc-fluid">
        <div class="coass-grid-3">
          <div class="coass-field"><label>Berat Badan (kg)</label><input name="kg" type="number" step="0.5" min="1" class="coass-input" value="60" required></div>
          <div class="coass-field"><label>% Luka Bakar (kosongkan = Rumatan)</label><input name="tbsa" type="number" step="1" min="0" max="100" class="coass-input" placeholder="0 = Holliday-Segar"></div>
          <div class="coass-field"><label>Set Infus</label><select name="drop" class="coass-select"><option value="20">Makro (20 tpm/mL)</option><option value="60">Mikro (60 tpm/mL)</option></select></div>
        </div>
        <button type="submit" class="coass-btn">Hitung Cairan &amp; Tetes/Menit</button>
      </form>` : ''}

      ${id === 'elec' ? `<form class="coass-list-item" data-coass-submit="calc-elec">
        <div class="coass-grid-2">
          <div class="coass-field"><label>Berat Badan (kg)</label><input name="kg" type="number" step="0.5" min="1" class="coass-input" value="60" required></div>
          <div class="coass-field"><label>Profil TBW (Usia &amp; JK)</label>
            <select name="tbwFactor" class="coass-select">
              <option value="0.6">Pria Dewasa (0,6 × BB)</option>
              <option value="0.5">Wanita Dewasa / Pria Lansia (0,5 × BB)</option>
              <option value="0.45">Wanita Lansia ≥65 th (0,45 × BB)</option>
            </select>
          </div>
          <div class="coass-field"><label>Natrium Serum (mEq/L)</label><input name="na" type="number" step="0.5" class="coass-input" value="118"></div>
          <div class="coass-field"><label>Kalium Serum (mEq/L)</label><input name="k" type="number" step="0.1" class="coass-input" value="2.7"></div>
        </div>
        <button type="submit" class="coass-btn">Hitung Koreksi Aman (Adrogué-Madias)</button>
      </form>` : ''}

      ${id === 'scores' ? `<form class="coass-list-item" data-coass-submit="calc-scores">
        <div class="coass-grid-3">
          <div class="coass-field"><label>GCS Eye (1-4)</label><input name="e" type="number" min="1" max="4" class="coass-input" value="4"></div>
          <div class="coass-field"><label>GCS Verbal (1-5)</label><input name="v" type="number" min="1" max="5" class="coass-input" value="5"></div>
          <div class="coass-field"><label>GCS Motor (1-6)</label><input name="m" type="number" min="1" max="6" class="coass-input" value="6"></div>
        </div>
        <div style="font-size:12px;font-weight:800;margin:6px 0 4px">CURB-65 (Pneumonia):</div>
        <div class="coass-row-actions" style="font-size:12.5px;margin-bottom:8px">
          <label class="coass-chip"><input type="checkbox" name="c_conf"> Confusion</label>
          <label class="coass-chip"><input type="checkbox" name="c_urea"> Urea &gt;42</label>
          <label class="coass-chip"><input type="checkbox" name="c_rr"> RR &ge;30</label>
          <label class="coass-chip"><input type="checkbox" name="c_bp"> SBP &lt;90 atau DBP &le;60</label>
          <label class="coass-chip"><input type="checkbox" name="c_age"> Usia &ge;65</label>
        </div>
        <div style="font-size:12px;font-weight:800;margin:6px 0 4px">Wells Score (Emboli Paru):</div>
        <div class="coass-row-actions" style="font-size:12px;margin-bottom:8px">
          <label class="coass-chip"><input type="checkbox" name="w_dvt"> Tanda DVT (+3)</label>
          <label class="coass-chip"><input type="checkbox" name="w_alt"> PE Paling Mungkin (+3)</label>
          <label class="coass-chip"><input type="checkbox" name="w_hr"> HR &gt;100 (+1.5)</label>
          <label class="coass-chip"><input type="checkbox" name="w_immob"> Imobilisasi/Op (+1.5)</label>
          <label class="coass-chip"><input type="checkbox" name="w_prev"> Riwayat DVT/PE (+1.5)</label>
          <label class="coass-chip"><input type="checkbox" name="w_hemo"> Hemoptisis (+1)</label>
          <label class="coass-chip"><input type="checkbox" name="w_malig"> Keganasan (+1)</label>
        </div>
        <button type="submit" class="coass-btn">Hitung Skor Klinis</button>
      </form>` : ''}

      ${id === 'pump' ? (bedUI()?.renderSyringePumpTab?.() || '') : ''}
      ${id === 'transfuse' ? (bedUI()?.renderTransfuseTab?.() || '') : ''}
      ${id === 'adv' ? (bedUI()?.renderAdvancedScoresTab?.() || '') : ''}
      ${id === 'interact' ? (bedUI()?.renderDrugInteractTab?.() || '') : ''}

      ${state.calcOut ? `<div class="coass-result-box">${state.calcOut}</div>` : ''}
    </div>`;
  }

  function renderMod06() {
    return `<div class="coass-card-night ${state.nightShiftMode ? 'is-night' : ''}">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/ambulance-igd.svg" alt="" width="22" height="22"> Kalkulator &amp; Catatan Jaga</h3>
          <small>${CALC_CATALOG.length} kalkulator klinis terkategori (WHO/CDC, Pedz, GIR, MAP/CO, Transfusi, Skor &amp; MDCalc), auskultasi, SOAP &amp; alarm · 100% offline.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-night">${state.nightShiftMode ? 'Mode Terang' : 'Mode Gelap'}</button>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'calc' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="calc">Kalkulator</button>
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'ausc' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="ausc">Auskultasi</button>
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'soap' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="soap">Catatan SOAP</button>
        <button type="button" class="coass-seg-btn ${state.copilotTab === 'alarm' ? 'active' : ''}" data-coass-act="copilot-tab" data-tab="alarm">Alarm${state.alarms.length ? ` (${state.alarms.length})` : ''}</button>
      </div>

      ${state.copilotTab === 'ausc' ? (auscUI()?.renderPanel?.({ compact: true }) || '') : ''}

      ${state.copilotTab === 'calc' ? (state.calcTab ? renderCalcFocused() : renderCalcLobby()) : ''}

      ${state.copilotTab === 'soap' ? `
        <div class="coass-list-item">
          ${state.soapWarning ? `<div class="coass-alert-red">${esc(state.soapWarning)}</div>` : ''}
          <div class="coass-field"><label>Bed / Inisial (tanpa nama lengkap / No. RM)</label><input class="coass-input" data-coass-soap="bed" value="${esc(state.soapDraft.bed)}" placeholder="Bed 4 / Tn. A"></div>
          <div class="coass-field"><label>S — Subjective</label><textarea class="coass-textarea" rows="2" data-coass-soap="s" placeholder="Keluhan utama &amp; perkembangan pasien...">${esc(state.soapDraft.s)}</textarea></div>
          <div class="coass-field"><label>O — Objective</label><textarea class="coass-textarea" rows="2" data-coass-soap="o" placeholder="GCS 15, TD 120/80, N 84, RR 20, SpO2 98%...">${esc(state.soapDraft.o)}</textarea></div>
          <div class="coass-field"><label>A — Assessment</label><input class="coass-input" data-coass-soap="a" value="${esc(state.soapDraft.a)}" placeholder="Diagnosis kerja saat ini..."></div>
          <div class="coass-field"><label>P — Plan</label><textarea class="coass-textarea" rows="2" data-coass-soap="p" placeholder="Terapi, monitoring, &amp; rencana follow-up...">${esc(state.soapDraft.p)}</textarea></div>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-wa" data-coass-act="soap-copy">Salin SOAP</button>
            <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="soap-clear">Bersihkan</button>
          </div>
        </div>
      ` : ''}

      ${state.copilotTab === 'alarm' ? `
        <div class="coass-list-item">
          <form data-coass-submit="alarm-add">
            <div class="coass-grid-2">
              <div class="coass-field"><label>Pengingat Jaga (pakai Bed/Inisial)</label><input name="label" class="coass-input" required placeholder="Bed 3 · Cek GDS ulang"></div>
              <div class="coass-field"><label>Bunyikan dalam (menit)</label><input name="minutes" type="number" min="1" max="480" class="coass-input" value="15" required></div>
            </div>
            <button type="submit" class="coass-btn">+ Pasang Alarm</button>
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

    const formDept = normDept(state.skdiFormPreset?.dept || state.skdiFormDept || (state.skdiFilterDept !== 'ALL' ? state.skdiFilterDept : (activeStaseDept || 'Ilmu Penyakit Dalam')));
    const formStase = s26?.getStase ? s26.getStase(formDept) : (staseList[0] || { dept: formDept, procedures: [], diseasesTuntas: [], diseasesRujuk: [] });
    const presetCode = state.skdiFormPreset?.code || '';

    const catDept = normDept(state.skdiCatalogDept || (state.skdiFilterDept !== 'ALL' ? state.skdiFilterDept : (activeStaseDept || 'Ilmu Penyakit Dalam')));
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
          <h3><img src="assets/icons/duo/analytics-chart.svg" alt="" width="22" height="22"> Logbook &amp; SKDI 2026</h3>
          <small>Tercatat <b>${activeLogs.length}</b> · Hands-On <b>${handsOnTotal}</b> · Prosedur <b>${uniqueSkills}/${catalog.length}</b> (KKI 2183/2026).</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="skdi-toggle-form">${state.skdiShowForm ? 'Tutup Form' : '+ Catat'}</button>
          <a class="coass-btn coass-btn-blue coass-btn-sm" href="https://drive.google.com/file/d/1YG0JI8GgcoMn_dp-Nl9nUGwJFcQJxPxL/view" target="_blank" rel="noopener noreferrer">PDF SKDI ↗</a>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="export-csv">CSV</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="export-print">Cetak</button>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${tab === 'logbook' ? 'active' : ''}" data-coass-act="skdi-tab" data-tab="logbook">Logbook Saya (${activeLogs.length})</button>
        <button type="button" class="coass-seg-btn ${tab === 'catalog' ? 'active' : ''}" data-coass-act="skdi-tab" data-tab="catalog">Kompetensi per Stase</button>
      </div>

      ${rotUI()?.renderQuickLogAndTtd?.({ me: state.me, activeRoom: activeRoom() }, formDept, activeLogs) || ''}

      ${state.skdiShowForm ? `<form class="coass-list-item" data-coass-submit="skdi-add" style="margin-bottom:12px">
        <b>Catat Prosedur / Kasus — Stase ${esc(formDept)}</b>
        <div class="coass-grid-3" style="margin-top:8px">
          <div class="coass-field"><label>Stase (19 Stase Profesi)</label>
            <select name="department" class="coass-select" data-coass-change="skdi-form-dept">
              ${depts.map((d, idx) => `<option value="${esc(d)}" ${d === formDept ? 'selected' : ''}>${idx + 1}. ${esc(d)}${d === activeStaseDept ? ' (Stase Room Aktif)' : ''}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Prosedur / Penyakit SKDI 2026</label>
            <select name="skillCode" class="coass-select">
              <optgroup label="Prosedur (${esc(formDept)})">
                ${(formStase.procedures || []).map(p => `<option value="${esc(p.code)}" ${presetCode === p.code ? 'selected' : ''}>${esc(p.name)}${p.icd10 ? ` [${esc(p.icd10)}]` : ''}</option>`).join('')}
              </optgroup>
              <optgroup label="SKDI 4A (${esc(formDept)})">
                ${(formStase.diseasesTuntas || []).map(dis => {
                  const c = slugCode('TUNTAS', dis);
                  return `<option value="${esc(c)}" data-entry-type="case" ${presetCode === c ? 'selected' : ''}>[SKDI 4A] ${esc(dis)}</option>`;
                }).join('')}
              </optgroup>
              <optgroup label="SKDI 3A/3B (${esc(formDept)})">
                ${(formStase.diseasesRujuk || []).map(dis => {
                  const c = slugCode('RUJUK', dis);
                  return `<option value="${esc(c)}" data-entry-type="case" ${presetCode === c ? 'selected' : ''}>[SKDI 3A/3B] ${esc(dis)}</option>`;
                }).join('')}
              </optgroup>
              <option value="CUSTOM">Lainnya (Ketik di Catatan)</option>
            </select>
          </div>
          <div class="coass-field"><label>Peran</label>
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
          <div class="coass-field"><label>Catatan Teknis (tanpa identitas pasien)</label><input name="technicalNotes" class="coass-input" placeholder="IV line 20G 1x tusuk berhasil / pasien KAD GDS 410"></div>
          <div class="coass-field"><label>Refleksi Belajar (opsional)</label><input name="reflection" class="coass-input" placeholder="Poin penting untuk diingat berikutnya..."></div>
        </div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Simpan</button>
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
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-toggle-trash">${state.skdiShowTrash ? '← Aktif' : 'Sampah'}</button>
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
                  ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="skdi-restore" data-id="${esc(row.id)}">Pulihkan</button>
                     <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="skdi-hard-delete" data-id="${esc(row.id)}">Hapus Permanen</button>`
                  : `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-delete" data-id="${esc(row.id)}">Hapus</button>`}
              </div>
            </div>`;
          }).join('') || `<div class="coass-list-item">${state.skdiShowTrash ? 'Tempat sampah kosong.' : 'Belum ada catatan pada filter ini. Klik <b>+ Catat</b> atau pilih dari tab <b>Kompetensi per Stase</b>.'}</div>`}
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
          <summary style="font-weight:800;font-size:13.5px">Prosedur Klinis (${catProcs.length})</summary>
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
          <summary style="font-weight:800;font-size:13.5px">SKDI 4A (${catTuntas.length})</summary>
          <div style="margin-top:8px">
            ${catTuntas.map(dis => {
              const c = slugCode('TUNTAS', dis);
              const cnt = logCountByCode(c);
              return `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px">
                  <span>${cnt ? '✓ ' : ''}<b>${esc(dis)}</b></span>
                  <span class="coass-badge coass-badge-green">SKDI 4A</span>
                  ${cnt ? `<span class="coass-badge coass-badge-green">${cnt}×</span>` : ''}
                </div>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="skdi-quick-log" data-dept="${esc(catDept)}" data-code="${esc(c)}" data-name="[SKDI 4A] ${esc(dis)}" data-type="case">+ Catat</button>
              </div>`;
            }).join('') || '<div style="font-size:12px;color:var(--muted);margin-top:6px">Tidak ada penyakit cocok.</div>'}
          </div>
        </details>

        <details class="coass-list-item" ${cq ? 'open' : ''}>
          <summary style="font-weight:800;font-size:13.5px">SKDI 3A/3B (${catRujuk.length})</summary>
          <div style="margin-top:8px">
            ${catRujuk.map(dis => {
              const c = slugCode('RUJUK', dis);
              const cnt = logCountByCode(c);
              return `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px">
                  <span>${cnt ? '✓ ' : ''}<b>${esc(dis)}</b></span>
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
  async function refreshDirectoryRooms() {
    const st = store();
    if (!st) return;
    state.roomListLoading = true;
    try {
      const dirRes = await st.apiFetch('/api/coass/rooms/directory').catch(() => null);
      if (Array.isArray(dirRes?.rooms)) state.directoryRooms = dirRes.rooms;
    } finally {
      state.roomListLoading = false;
    }
  }

  function renderRoomList() {
    const active = activeRoom();
    const filterHosp = state.roomListHospitalFilter || 'all';
    const filterDept = state.roomListDeptFilter || 'ALL';
    const qNorm = String(state.roomListQuery || '').trim().toLowerCase();
    const tab = state.roomListTab === 'mine' ? 'mine' : 'all';
    const depts = coassData().DEPARTMENTS || [];
    const myById = new Map((state.rooms || []).map(r => [String(r.id), r]));

    // Build unified list of ALL created rooms (directoryRooms merged with state.rooms as fallback)
    const allMap = new Map();
    for (const r of (state.directoryRooms || [])) {
      const my = myById.get(String(r.id));
      allMap.set(String(r.id), {
        ...r,
        is_member: Boolean(r.is_member || my),
        my_role: r.my_role || my?.role || null,
        invite_code: r.invite_code || my?.invite_code || null
      });
    }
    for (const r of (state.rooms || [])) {
      if (!allMap.has(String(r.id))) {
        allMap.set(String(r.id), { ...r, is_member: true, my_role: r.role || 'member' });
      }
    }
    const allRooms = [...allMap.values()];
    const myRooms = allRooms.filter(r => r.is_member);

    const matchesFilter = r => {
      if (filterHosp !== 'all' && String(r.hospital_id) !== String(filterHosp)) return false;
      if (filterDept !== 'ALL' && normDept(r.department) !== normDept(filterDept)) return false;
      if (qNorm) {
        const hay = `${r.hospital_name || ''} ${r.department || ''} ${r.period_label || ''} ${r.chief_name || ''} ${r.invite_code || ''}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    };

    const isAdminUser = String(window.authCurrentUser?.()?.role || '').toLowerCase() === 'admin';
    const shown = (tab === 'mine' ? myRooms : allRooms).filter(matchesFilter);

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>Daftar Room Stase &amp; RS</h3>
          <small>Lihat seluruh room yang sudah dibuat, gabung dengan kode Chief, atau buat room baru untuk kelompokmu.</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="room-list-refresh" title="Muat ulang daftar room">↻ Segarkan</button>
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="join">Gabung Kode</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-room-modal" data-mode="create">+ Buat Room</button>
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist" style="margin-bottom:10px">
        <button type="button" class="coass-seg-btn ${tab === 'all' ? 'active' : ''}" data-coass-act="room-list-tab" data-tab="all">Semua Room Tersedia (${allRooms.length})</button>
        <button type="button" class="coass-seg-btn ${tab === 'mine' ? 'active' : ''}" data-coass-act="room-list-tab" data-tab="mine">Room Saya (${myRooms.length})</button>
      </div>

      <div class="coass-room-filters">
        <select class="coass-select" data-coass-change="room-list-hosp" aria-label="Filter Rumah Sakit">
          <option value="all" ${filterHosp === 'all' ? 'selected' : ''}>Semua Rumah Sakit</option>
          ${state.hospitals.map(h => `<option value="${esc(h.id)}" ${String(h.id) === String(filterHosp) ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}
        </select>
        <select class="coass-select" data-coass-change="room-list-dept" aria-label="Filter Stase">
          <option value="ALL" ${filterDept === 'ALL' ? 'selected' : ''}>Semua 19 Stase</option>
          ${depts.map((d, i) => `<option value="${esc(d)}" ${normDept(filterDept) === normDept(d) ? 'selected' : ''}>${i + 1}. ${esc(d)}</option>`).join('')}
        </select>
        <input type="search" class="coass-input" data-coass-input="room-list-search" value="${esc(state.roomListQuery || '')}" placeholder="Cari RS, stase, periode, atau Chief...">
      </div>

      ${state.roomListLoading ? `<div class="coass-list-item" style="font-size:12.5px;margin-bottom:10px">Memuat daftar room terbaru…</div>` : ''}

      ${shown.length ? `<div class="coass-room-card-list">
        ${shown.map(r => {
          const isCur = active && String(active.id) === String(r.id);
          const isMember = Boolean(r.is_member);
          const canDirectJoin = !isMember && isAdminUser;
          return `<div class="coass-room-card ${isCur ? 'is-active' : ''}">
            <div class="coass-room-card-main">
              <span class="coass-room-card-ico">${ICO_HOSP}</span>
              <div class="coass-room-card-body">
                <div class="coass-room-card-title">
                  <span>${esc(r.hospital_name || 'RS Jejaring')}</span>
                  <span class="coass-badge coass-badge-blue">${esc(normDept(r.department))}</span>
                  ${r.status === 'archived' ? '<span class="coass-badge coass-badge-slate">Arsip</span>' : '<span class="coass-badge coass-badge-green">Aktif</span>'}
                  ${isMember ? `<span class="coass-badge ${r.my_role === 'chief' ? 'coass-badge-green' : 'coass-badge-slate'}">${esc(r.my_role || 'Anggota')}</span>` : ''}
                </div>
                <div class="coass-room-card-meta">
                  ${esc(r.period_label || 'Stase Aktif')} · Chief: <b>${esc(r.chief_name || 'Co-Ass')}</b> · ${Number(r.member_count || 1)} anggota${r.invite_code ? ` · Kode <code>${esc(r.invite_code)}</code>` : ''}
                </div>
              </div>
            </div>
            <div class="coass-room-card-actions">
              ${isMember
                ? `${r.invite_code ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="room-copy-code" data-code="${esc(r.invite_code)}">Salin Kode</button>` : ''}
                   <button type="button" class="coass-btn coass-btn-sm" data-coass-act="room-enter" data-id="${esc(r.id)}">Masuk ›</button>`
                : (canDirectJoin
                    ? `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="room-join-direct" data-id="${esc(r.id)}">Gabung &amp; Masuk ›</button>`
                    : `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="join" data-hint="${esc(`${r.hospital_name} · ${normDept(r.department)} (${r.period_label}) · Chief: ${r.chief_name || 'Co-Ass'}`)}">Gabung Kode</button>`)}
            </div>
          </div>`;
        }).join('')}
      </div>` : `<div class="coass-empty-cta">
        <b>${tab === 'mine' ? 'Belum Gabung Room Stase' : 'Belum Ada Room yang Cocok'}</b>
        <p>${allRooms.length && (filterHosp !== 'all' || filterDept !== 'ALL' || qNorm)
          ? 'Coba reset filter Rumah Sakit / Stase untuk melihat seluruh room yang tersedia.'
          : (tab === 'mine' && allRooms.length
              ? `Ada ${allRooms.length} room tersedia di tab "Semua Room Tersedia". Pilih room atau buat room baru.`
              : 'Belum ada Room Stase yang dibuat. Klik + Buat Room untuk membuat room pertama kelompokmu!')}</p>
        <div class="coass-row-actions">
          ${tab === 'mine' && allRooms.length ? `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="room-list-tab" data-tab="all">Lihat ${allRooms.length} Room Tersedia</button>` : ''}
          ${(filterHosp !== 'all' || filterDept !== 'ALL' || qNorm) ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="room-list-reset">Reset Filter</button>` : ''}
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-room-modal" data-mode="create">+ Buat Room</button>
        </div>
      </div>`}
    </div>`;
  }

  /* ── Level 2: Inside 1 Active Room (Clean 1-Line Header) ────────────── */
  function renderRoomTopBar() {
    const room = activeRoom();
    if (!room) return '';
    return `<div class="coass-room-topbar">
      <div class="coass-room-topbar-row">
        <div>
          <div class="coass-eyebrow">${esc(room.period_label || 'ROOM AKTIF')}</div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:3px">
            <b style="font-size:15.5px">${esc(room.hospital_name || 'RS Jejaring')}</b>
            <span class="coass-badge">${esc(room.department)}</span>
            <span class="coass-badge coass-badge-green">${esc(room.role)}</span>
          </div>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="room-copy-code" data-code="${esc(room.invite_code)}">${esc(room.invite_code)}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="rooms-list">Ganti Room</button>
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
          <h3>${isCreate ? 'Buat Room RS Baru' : 'Gabung Room RS'}</h3>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-room-modal">✕</button>
        </div>
        <div class="coass-seg-tabs" role="tablist">
          <button type="button" class="coass-seg-btn ${!isCreate ? 'active' : ''}" data-coass-act="open-room-modal" data-mode="join">Gabung Kode</button>
          <button type="button" class="coass-seg-btn ${isCreate ? 'active' : ''}" data-coass-act="open-room-modal" data-mode="create">Buat Room Baru</button>
        </div>
        ${!isCreate ? `<form data-coass-submit="room-join">
          ${state.roomModalHint ? `<div class="coass-list-item" style="font-size:12.5px">Minta kode undangan ke Chief untuk masuk ke <b>${esc(state.roomModalHint)}</b>.</div>` : ''}
          <div class="coass-field"><label>Kode Undangan Room (mis. CO-AB12CD)</label><input name="inviteCode" class="coass-input" required placeholder="Masukkan kode dari Chief..."></div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-blue">Gabung Room</button>
            <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="close-room-modal">Batal</button>
          </div>
          ${(state.directoryRooms || []).length ? `<div class="coass-room-modal-dir">
            <div class="coass-uk-section-title" style="margin-top:12px">Room Tersedia Saat Ini (${state.directoryRooms.length})</div>
            <div class="coass-room-modal-dir-list">
              ${state.directoryRooms.slice(0, 12).map(r => `<div class="coass-room-modal-dir-row">
                <div>
                  <b>${esc(r.hospital_name || 'RS Jejaring')}</b> · <span class="coass-badge coass-badge-blue">${esc(normDept(r.department))}</span>
                  <div style="font-size:11.5px;color:var(--muted);margin-top:2px">${esc(r.period_label || '')} · Chief: ${esc(r.chief_name || 'Co-Ass')} · ${Number(r.member_count || 1)} anggota${r.invite_code ? ` · <code>${esc(r.invite_code)}</code>` : ''}</div>
                </div>
                ${r.is_member
                  ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="room-enter" data-id="${esc(r.id)}">Masuk ›</button>`
                  : (String(window.authCurrentUser?.()?.role || '').toLowerCase() === 'admin' ? `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="room-join-direct" data-id="${esc(r.id)}">Gabung ›</button>` : '<span class="coass-badge">Perlu Kode</span>')}
              </div>`).join('')}
            </div>
          </div>` : ''}
        </form>` : `<form data-coass-submit="room-create">
          ${!state.me?.isCoassVerified ? `<div class="coass-alert-red">Akun belum terverifikasi Co-Ass. <button type="button" class="coass-btn coass-btn-sm" data-coass-act="open-verify" style="margin-left:6px">Verifikasi Dulu</button></div>` : ''}
          <div class="coass-field"><label>Rumah Sakit</label>
            <select name="hospitalId" class="coass-select">
              ${state.hospitals.map(h => `<option value="${h.id}">${esc(h.name)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Departemen / Stase (19 Stase)</label>
              <select name="department" class="coass-select">${depts.map((d, idx) => `<option value="${esc(d)}">${idx + 1}. ${esc(d)}</option>`).join('')}</select>
            </div>
            <div class="coass-field"><label>Periode / Gelombang</label><input name="periodLabel" class="coass-input" required placeholder="Gel. 3 · Des 2026"></div>
            <div class="coass-field"><label>Mulai Stase</label><input name="startDate" type="date" class="coass-input" value="${new Date().toISOString().slice(0, 10)}" required></div>
            <div class="coass-field"><label>Selesai Stase</label><input name="endDate" type="date" class="coass-input" value="${new Date(Date.now() + 27 * 86400000).toISOString().slice(0, 10)}" required></div>
          </div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn">Buat Room (Jadi Chief)</button>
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
        <b>Belum Ada Room Aktif</b>
        <p>Gabung pakai kode undangan atau buat Room baru untuk membuka arsip referat, operan, dan jadwal jaga.</p>
      </div></div>`;
    }
    const isChief = room.role === 'chief';
    const isCoChief = ['chief', 'co_chief'].includes(room.role);
    const inviteUrl = `${location.origin}${location.pathname}?coass_room=${encodeURIComponent(room.invite_code)}`;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>Anggota Room (${state.roomMembers.length})</h3>
          <small>Kode undangan <code>${esc(room.invite_code)}</code> · Status ${esc(room.status)}</small>
        </div>
        <div class="coass-row-actions">
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(clinicalUI().buildWaUrl(`Yuk gabung Room Stase ${roomLabel(room)} di CLINED Co-Ass!\nKode Room: ${room.invite_code}\nLink langsung: ${inviteUrl}`))}" target="_blank" rel="noopener noreferrer">Undang via WA</a>
          ${isChief
            ? `<button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="room-delete" data-id="${esc(room.id)}">Hapus Room</button>`
            : `<button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="room-leave" data-id="${esc(room.id)}">Keluar Room</button>`}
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
              <td>${m.is_coass_verified ? '<span class="coass-badge coass-badge-green">Co-Ass</span>' : '<span class="coass-badge coass-badge-slate">Pending</span>'}</td>
              <td class="coass-row-actions">
                ${isCoChief && !m.is_coass_verified ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="member-vouch" data-uid="${esc(m.user_id)}">Vouch</button>` : ''}
                ${isChief && m.role !== 'chief' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="member-role" data-uid="${esc(m.user_id)}" data-role="${m.role === 'co_chief' ? 'member' : 'co_chief'}">${m.role === 'co_chief' ? 'Jadikan Member' : 'Jadikan Co-Chief'}</button>
                <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="member-role" data-uid="${esc(m.user_id)}" data-role="chief">Transfer Chief</button>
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
        <p>Gabung atau buat Room RS untuk mencatat operan jaga bareng tim stase.</p>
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
          <h3>Operan Jaga — ${esc(room.department)}</h3>
          <small>Gunakan nomor Bed / inisial saja tanpa identitas pasien.</small>
        </div>
        <div class="coass-row-actions">
          ${room.status !== 'archived' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-handover-form">${state.handoverShowForm ? 'Tutup' : '+ Tambah Operan'}</button>` : ''}
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(clinicalUI().buildWaUrl(waText))}" target="_blank" rel="noopener noreferrer">Kirim WA</a>
        </div>
      </div>

      ${room.status !== 'archived' && state.handoverShowForm ? `<form class="coass-list-item" data-coass-submit="handover-add">
        <div class="coass-field"><label>Bed / Inisial Pasien</label><input name="bedLabel" class="coass-input" required placeholder="Bed 4 / Tn. A"></div>
        <div class="coass-field"><label>Ringkasan Klinis, TTV &amp; Follow-up</label><textarea name="summaryText" class="coass-textarea" rows="3" required placeholder="KAD H1 perbaikan · TD 118/76, GDS 268 · Cek GDS jam 02.00"></textarea></div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Simpan Operan</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-handover-form">Batal</button>
        </div>
      </form>` : (room.status === 'archived' ? '<div class="coass-alert-red">Room berstatus Arsip (hanya baca).</div>' : '')}

      <div class="coass-subnav">
        ${[['active', 'Aktif'], ['resolved', 'Selesai'], ['archived', 'Arsip'], ['all', 'Semua'], ['trash', 'Sampah']].map(([v, lbl]) =>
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
            ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="handover-restore" data-id="${esc(n.id)}">Pulihkan</button>
               <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="handover-hard-delete" data-id="${esc(n.id)}">Hapus Permanen</button>`
            : `${n.status === 'active' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="handover-status" data-id="${esc(n.id)}" data-status="resolved">Selesai</button>` : ''}
               ${n.status === 'resolved' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="handover-status" data-id="${esc(n.id)}" data-status="archived">Arsipkan</button>` : ''}
               <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="handover-to-skdi" data-id="${esc(n.id)}">Salin ke Logbook</button>
               <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="handover-delete" data-id="${esc(n.id)}">Hapus</button>`}
        </div>
      </div>`).join('') || '<div class="coass-list-item">Belum ada catatan operan pada tab ini.</div>'}
    </div>`;
  }

  function renderGroupRadar() {
    const hosp = activeHospital();
    const room = activeRoom();
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>Radar Kasus — ${esc(hosp?.name || 'RS Jejaring')}</h3>
          <small>Info tindakan SKDI yang sedang tersedia di RS ini (tanpa identitas pasien).</small>
        </div>
        ${room ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-radar-form">${state.radarShowForm ? 'Tutup' : '+ Kirim Radar'}</button>` : ''}
      </div>
      ${room && state.radarShowForm ? `<form class="coass-list-item" data-coass-submit="radar-add">
        <div class="coass-grid-2">
          <div class="coass-field"><label>Unit Lokasi</label><input name="unitLocation" class="coass-input" required placeholder="IGD / Poli Bedah / VK"></div>
          <div class="coass-field"><label>Kasus / Tindakan</label><input name="caseLabel" class="coass-input" required placeholder="Pasien Hecting / Partus"></div>
        </div>
        <div class="coass-field"><label>Catatan Singkat (tanpa identitas pasien)</label><input name="notes" class="coass-input" placeholder="Yang masih kurang target SKDI boleh merapat..."></div>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Kirim Radar</button>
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
          ${p.status === 'open' ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="radar-claim" data-id="${esc(p.id)}" data-status="claimed">Klaim</button>` : ''}
          ${p.status !== 'closed' ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="radar-claim" data-id="${esc(p.id)}" data-status="closed">Selesai</button>` : ''}
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(clinicalUI().buildWaUrl(`Radar Kasus CLINED (${p.hospital_name || hosp?.name || 'RS'}): [${p.department} - ${p.unit_location}] ${p.case_label}. ${p.notes || ''}`))}" target="_blank" rel="noopener noreferrer">Kirim WA</a>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="radar-delete" data-id="${esc(p.id)}">Hapus</button>
        </div>
      </div>`).join('') || '<div class="coass-list-item">Belum ada radar kasus aktif di RS ini.</div>'}
    </div>`;
  }

  function getCharImgSrc() {
    const domSrc = document.querySelector('#homeCharacterCard img.char-skin-img')?.getAttribute('src');
    if (domSrc) return domSrc;
    try {
      const cs = window.ClinedCharacterStudio;
      const cfg = cs?.getConfig?.();
      const skin = cs?.ALL_SKINS?.find(s => s.id === cfg?.skinId);
      if (skin?.img) return skin.img;
    } catch {}
    return '';
  }

  /* ── Identitas & Profil Co-Ass Modal (Clean, Single-Purpose) ────────── */
  function renderVerifyModal() {
    if (!state.showVerifyModal) return '';
    const catalog = getAllSkdiSkills();
    const activeLogs = state.skdiLogs.filter(x => !x.deleted_at);
    const uniqueSkills = new Set(activeLogs.filter(x => x.entry_type !== 'case').map(x => x.skdi_code || x.skill_code)).size;
    const handsOnTotal = activeLogs.filter(x => x.participation_level === 'hands_on').length;
    const curUser = window.authCurrentUser?.() || {};
    const displayName = state.me?.name || curUser.name || curUser.username || 'Dokter Muda';
    const username = state.me?.username || curUser.username || '';
    const fl = resolveFirstLast(state.me, displayName);
    const firstVal = state.me?.coassFirstName || fl.first;
    const lastVal = state.me?.coassLastName || fl.last;
    const genderVal = String(state.me?.coassGender || '').trim().toUpperCase();
    const joinFormatted = formatJoinDate(state.me?.joinedAt || curUser.createdAt || curUser.created_at);
    const charSrc = getCharImgSrc();
    const activePhotoUrl = state.photoDraftCleared
      ? ''
      : (state.photoDraft || state.me?.coassPhotoUrl || '');
    const previewSrc = activePhotoUrl || charSrc;
    const isCustomPhoto = Boolean(activePhotoUrl);
    const activeFilter = normCardFilter(state.photoFilterDraft || state.me?.coassPhotoFilter || 'dmv');
    const activeFilterObj = CARD_FILTER_PRESETS.find(p => p.id === activeFilter) || CARD_FILTER_PRESETS[0];
    const activeSigImg = state.sigImgCleared ? '' : (state.sigImgDraft || state.me?.coassSignatureImg || '');
    const sigMode = state.sigModeDraft || (activeSigImg ? 'draw' : 'text');
    const verified = Boolean(state.me?.isCoassVerified);

    return `<div class="coass-modal-backdrop" id="coassVerifyModal" data-coass-backdrop="verify">
      <div class="coass-modal-card coass-prof-modal">
        <div class="coass-card-head" style="margin-bottom:12px">
          <div>
            <h3>Identitas &amp; Pas Foto Kartu Co-Ass</h3>
            <small>Atur nama, gender, tanda tangan, &amp; pas foto dengan filter cetak DMV otomatis.</small>
          </div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-verify" aria-label="Tutup">✕</button>
        </div>

        <div class="coass-prof-hero">
          <div class="coass-prof-photo-wrap">
            <div class="coass-prof-photo coass-dl-photo-stage is-filter-${esc(activeFilter)} ${isCustomPhoto ? 'has-custom' : ''}">
              ${previewSrc
                ? `<img class="coass-dl-img ${isCustomPhoto ? 'is-custom-photo' : 'is-avatar'}" src="${esc(previewSrc)}" alt="Pratinjau Pas Foto">`
                : '<img class="is-fallback" src="assets/icons/duo/cbt-stethoscope.svg" alt="Profil">'}
              <span class="coass-dl-photo-grade" aria-hidden="true"></span>
              <span class="coass-dl-photo-grain" aria-hidden="true"></span>
              <span class="coass-dl-holo-dm" aria-hidden="true">DM</span>
              <span class="coass-dl-photo-seal" aria-hidden="true">${ICO_SEAL}</span>
            </div>
            <label class="coass-prof-upload-btn" for="coassPasFotoInput">Unggah Pas Foto</label>
            <input id="coassPasFotoInput" type="file" accept="image/*" class="coass-sr-file" data-coass-file="id-photo">
            ${isCustomPhoto
              ? '<button type="button" class="coass-id-link" data-coass-act="clear-id-photo">Pakai Karakter</button>'
              : '<button type="button" class="coass-id-link" data-coass-act="open-char-studio">Ganti Karakter</button>'}
          </div>
          <div class="coass-prof-info">
            <div class="coass-prof-name">${esc(displayName)}</div>
            <div class="coass-prof-handle">
              ${username ? `<span>@${esc(username)}</span>` : ''}
              <span class="coass-badge ${verified ? 'coass-badge-green' : 'coass-badge-amber'}">${verified ? 'Co-Ass Terverifikasi ✓' : 'Belum Verifikasi'}</span>
            </div>
            <div class="coass-prof-join-pill">Join CLINED: <b>${esc(joinFormatted)}</b></div>
            <div class="coass-prof-filter-box">
              <span class="coass-prof-filter-lbl">Filter Foto Kartu</span>
              <div class="coass-prof-filter-pills" role="radiogroup" aria-label="Pilih Filter Pas Foto">
                ${CARD_FILTER_PRESETS.map(p => `<button type="button" class="coass-filter-pill ${activeFilter === p.id ? 'active' : ''}" data-coass-act="set-photo-filter" data-filter="${esc(p.id)}">${esc(p.label)}</button>`).join('')}
              </div>
              <small class="coass-prof-filter-hint">${esc(activeFilterObj.hint)}</small>
            </div>
            <div class="coass-prof-stats">
              <div><b>${uniqueSkills}/${catalog.length}</b><span>SKDI</span></div>
              <div><b>${handsOnTotal}</b><span>Hands-On</span></div>
              <div><b>${state.rooms.length}</b><span>Room RS</span></div>
            </div>
          </div>
        </div>

        <form class="coass-prof-form" data-coass-submit="profile-save">
          <div class="coass-grid-2">
            <div class="coass-field">
              <label for="coassProfFirst">First Name</label>
              <input id="coassProfFirst" name="firstName" class="coass-input" value="${esc(firstVal)}" minlength="1" maxlength="60" placeholder="Rahmad" required>
            </div>
            <div class="coass-field">
              <label for="coassProfLast">Last Name</label>
              <input id="coassProfLast" name="lastName" class="coass-input" value="${esc(lastVal)}" minlength="1" maxlength="60" placeholder="Alfareza" required>
            </div>
          </div>
          <div class="coass-grid-3">
            <div class="coass-field">
              <label for="coassProfNpm">NPM / NIM</label>
              <input id="coassProfNpm" name="npm" class="coass-input" value="${esc(state.me?.npm || '')}" maxlength="30" placeholder="1102023xxx">
            </div>
            <div class="coass-field">
              <label for="coassProfAngk">Angkatan</label>
              <input id="coassProfAngk" name="angkatan" class="coass-input" inputmode="numeric" value="${esc(state.me?.angkatan || '')}" maxlength="10" placeholder="2023">
            </div>
            <div class="coass-field">
              <label for="coassProfGender">Gender</label>
              <select id="coassProfGender" name="gender" class="coass-select">
                <option value="" ${!genderVal ? 'selected' : ''}>Pilih...</option>
                <option value="M" ${genderVal === 'M' ? 'selected' : ''}>Laki-laki (M)</option>
                <option value="F" ${genderVal === 'F' ? 'selected' : ''}>Perempuan (F)</option>
              </select>
            </div>
          </div>

          <div class="coass-field">
            <div class="coass-sig-head">
              <label for="coassProfSig">Tanda Tangan Kartu</label>
              <div class="coass-sig-tabs">
                <button type="button" class="coass-filter-pill ${sigMode === 'text' ? 'active' : ''}" data-coass-act="set-sig-mode" data-mode="text">Tulis Teks</button>
                <button type="button" class="coass-filter-pill ${sigMode === 'draw' ? 'active' : ''}" data-coass-act="set-sig-mode" data-mode="draw">Gambar TTD</button>
              </div>
            </div>
            ${sigMode === 'draw'
              ? `<div class="coass-sig-pad-wrap">
                  <canvas id="coassSigCanvas" class="coass-sig-canvas" width="320" height="84"></canvas>
                  <div class="coass-sig-pad-bar">
                    <small>Tanda tangan langsung dengan jari / mouse di kotak atas.</small>
                    <button type="button" class="coass-id-link" data-coass-act="clear-sig-pad">Hapus TTD</button>
                  </div>
                </div>`
              : `<input id="coassProfSig" name="signature" class="coass-input" value="${esc(state.me?.coassSignature || '')}" maxlength="60" placeholder="${esc(`${firstVal} ${lastVal}`.trim())}">`}
          </div>

          <div class="coass-prof-hint">Tanggal Join CLINED (<b>${esc(joinFormatted)}</b>) otomatis tercatat dari akun. Pas foto di-crop 3:4 &amp; disesuaikan filter cetak kartu ID.</div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn">Simpan Kartu</button>
            <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="close-verify">Batal</button>
          </div>
        </form>

        ${!verified ? `<form class="coass-prof-verify-box" data-coass-submit="cohort-redeem">
          <div class="coass-prof-verify-title">Verifikasi Status Co-Ass</div>
          <div class="coass-prof-verify-row">
            <input name="code" class="coass-input" required placeholder="Masukkan kode angkatan (mis. COASS2023)">
            <button type="submit" class="coass-btn coass-btn-blue">Verifikasi</button>
          </div>
        </form>` : ''}

        ${isAdminUser() ? `<div class="coass-admin-access-box">
          <div class="coass-admin-access-head">
            <div>
              <b>Kontrol Akses Mode Co-Ass (Admin)</b>
              <small>Atur siapa yang dapat masuk ke Mode Co-Ass &amp; Room RS tanpa perlu edit server.</small>
            </div>
            <span class="coass-badge ${state.coassAccessMode === 'all' ? 'coass-badge-green' : (state.coassAccessMode === 'verified' ? 'coass-badge-blue' : 'coass-badge-amber')}">${state.coassAccessMode === 'all' ? 'Semua Member' : (state.coassAccessMode === 'verified' ? 'Kode Angkatan' : 'Hanya Admin')}</span>
          </div>
          <div class="coass-admin-access-modes" role="radiogroup" aria-label="Mode Akses Co-Ass">
            ${[
              ['admin', 'Hanya Admin', 'Terkunci khusus Admin'],
              ['verified', 'Kode Angkatan', 'Terbuka via kode Chief/Admin'],
              ['all', 'Semua Member', 'Bebas untuk semua akun']
            ].map(([m, lbl, sub]) => `<button type="button" class="coass-access-pill ${state.coassAccessMode === m ? 'active' : ''}" data-coass-act="set-access-mode" data-mode="${m}"><b>${lbl}</b><small>${sub}</small></button>`).join('')}
          </div>
          <div class="coass-cohort-admin">
            <div class="coass-cohort-admin-title">Kode Angkatan Aktif (${(state.cohortCodes || []).length})</div>
            ${(state.cohortCodes || []).length ? `<div class="coass-cohort-list">
              ${state.cohortCodes.slice(0, 6).map(c => `<div class="coass-cohort-chip">
                <code>${esc(c.code)}</code>
                <span>Angk. ${esc(c.angkatan)} · ${Number(c.used_count || 0)}/${Number(c.max_uses || 200)}</span>
                <button type="button" class="coass-id-link" data-coass-act="room-copy-code" data-code="${esc(c.code)}">Salin</button>
              </div>`).join('')}
            </div>` : '<div style="font-size:11.5px;color:var(--muted);margin-bottom:6px">Belum ada kode angkatan. Buat 1 kode untuk dibagikan ke teman seangkatan.</div>'}
            <form class="coass-cohort-create-form" data-coass-submit="cohort-create">
              <input name="code" class="coass-input" required minlength="4" maxlength="32" placeholder="Kode (mis. COASS2023)">
              <input name="angkatan" class="coass-input" required maxlength="10" placeholder="Angk. (2023)">
              <input name="maxUses" type="number" min="1" max="2000" class="coass-input" value="200" placeholder="Kuota">
              <button type="submit" class="coass-btn coass-btn-blue coass-btn-sm">+ Buat</button>
            </form>
          </div>
        </div>` : ''}

        <div class="coass-prof-foot">
          <span>Cadangkan Logbook</span>
          <div class="coass-row-actions">
            <button type="button" class="coass-id-link" data-coass-act="export-csv">Unduh CSV</button>
            <button type="button" class="coass-id-link" data-coass-act="export-json">Backup JSON</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function renderSwapModal() {
    if (!state.swapDraft) return '';
    const others = state.roomMembers.filter(m => String(m.user_id) !== String(state.me?.id || ''));
    const otherScheds = state.jagaSchedules.filter(s => String(s.assigned_user_id) !== String(state.me?.id || '') && !s.is_locked);
    return `<div class="coass-modal-backdrop" id="coassSwapModal">
      <div class="coass-modal-card" style="max-width:500px">
        <div class="coass-card-head">
          <h3>Tukar / Oper Jaga (${esc(state.swapDraft.date)})</h3>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-swap">✕</button>
        </div>
        <form data-coass-submit="jaga-swap-send">
          <div class="coass-field"><label>Rekan Tujuan</label>
            <select name="targetUserId" class="coass-select" required>
              ${others.map(m => `<option value="${esc(m.user_id)}">${esc(m.name || m.username)}</option>`).join('')}
            </select>
          </div>
          <div class="coass-field"><label>Jadwal Rekan (kosong = oper 1-arah)</label>
            <select name="targetScheduleId" class="coass-select">
              <option value="">Oper 1-arah (tanpa tukar balik)</option>
              ${otherScheds.map(s => `<option value="${esc(s.id)}">${esc(String(s.shift_date).slice(0, 10))} · ${esc(s.post_name || 'Jaga')} (${esc(s.assigned_name || '')})</option>`).join('')}
            </select>
          </div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">Kirim Permintaan</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="close-swap">Batal</button>
          </div>
        </form>
      </div>
    </div>`;
  }

  /* ── Co-Ass Beranda Hub (Kartu Tanda Co-Ass + 4-Pillar Ergonomic Tabs) ── */
  const HOME_TABS = [
    { id: 'jaga', label: 'Jaga IGD', icon: 'ambulance-igd', hint: 'Alat cepat saat jaga IGD, bangsal, & poli — siap dipakai 100% offline.' },
    { id: 'belajar', label: 'Belajar & Soal', icon: 'medal-badge', hint: 'Bank soal UKMPPD, guideline resmi, panduan kasus, & catatan belajar.' },
    { id: 'stase', label: 'Stase & Logbook', icon: 'coass-skdi-logbook', hint: 'Pantau target SKDI 2026, tugas mingguan, aplusan RS, & peta 19 stase.' },
    { id: 'osce', label: 'Latihan OSCE', icon: 'coass-osce-station', hint: 'Simulasi OSCE 15 menit, konsul SBAR, resep BPJS, EKG/AGD & bedah jurnal.' }
  ];

  function getHomeMenuItems(totalGuidelines, totalTopics) {
    return [
      // Tab 1: Jaga IGD (10 cards — 2x5 symmetrical, 100% Offline-Safe saat sinyal RS hilang)
      { tab: 'jaga', view: 'resep-buku', title: 'Buku Saku Resep 4A', desc: '113 penyakit (62 dosis anak): R/, cetak blanko, puyer, bumil & CKD', icon: 'coass-rx-book', tint: 'green', kw: 'buku saku resep cepat skdi 4a obat dosis anak sirup puyer racikan favorit cetak blanko mg kg ml bumil hamil ckd ginjal isk oma cap tifoid skabies asma dm hipertensi' },
      { tab: 'jaga', view: 'iv-guide', title: 'Oplos Obat IV & Y-Site', desc: '34 obat injeksi IGD/ICU/bangsal: pelarut, bolus/drip & 57 cek Y-site', icon: 'coass-iv-drip', tint: 'rose', kw: 'oplos rekonstitusi obat injeksi iv y-site kompatibilitas pelarut ceftriaxone fenitoin amiodaron omeprazole furosemide kcl mgso4 albumin norepinefrin dobutamin dopamin midazolam insulin heparin meylon nahco3 gentamisin vancomycin cefepime drip bolus bangsal icu' },
      { tab: 'jaga', view: 'ward-visite', title: 'Visite & Balance Cairan', desc: 'Follow-up SOAP multi-hari, IWL/diuresis & skrip visite DPJP 90 dtk', icon: 'coass-ward-visite', tint: 'sky', kw: 'visite bangsal harian soap follow up multi hari balance cairan iwl insensible water loss diuresis oliguria skrip presentasi dpjp morning report' },
      { tab: 'jaga', view: 'dx-reader', title: 'Baca Penunjang (Jaga)', desc: '7 alat: EKG, CXR/CTR, CT Kepala, BNO, Fraktur, CTG & Cairan', icon: 'coass-dx-ecg', tint: 'sky', kw: 'baca penunjang ekg 8 langkah teritori koroner stemi foto toraks cxr ripe ctr ct kepala ncct edh sdh sah ich bno polos abdomen ileus fraktur gustilo ctg partograf light criteria efusi pleura saag asites sbp lcs urinalisis dpjp' },
      { tab: 'jaga', view: 'status-gen', title: 'Status Pasien & Ujian', desc: 'Format resmi 10 stase (incl. Mata, THT, IGD, Visum) · Cetak & Sync', icon: 'coass-status-chart', tint: 'sky', kw: 'generator status pasien ujian stase ipd bedah sacred 7 look feel move anak idai antropometri obgyn leopold bishop hpl neurologi nervus kranial refleks kulit efloresensi psikiatri mata visus tht otoskopi igd anestesi asa forensik visum et repertum cetak pdf word sync' },
      { tab: 'jaga', view: 'mod06', title: 'Kalkulator Jaga (20 Alat)', desc: 'WHO/CDC, Imunisasi IDAI, IWL, 14 Syringe Pump, MELD-Na, Wells DVT, PERC & GBS', icon: 'coass-calc-med', tint: 'green', kw: 'kalkulator who cdc imunisasi idai catch up balance iwl pedz gir map cardiac output syringe pump transfusi prc bikarbonat qsofa apgar bishop centor heart nihss wells dvt perc meld na glasgow blatchford mdcalc cairan elektrolit dosis anak' },
      { tab: 'jaga', view: 'code-cards', title: 'Code Cards IGD', desc: '15 algoritma gawat darurat & timer CPR 2 mnt', icon: 'coass-code-blue', tint: 'rose', kw: 'code blue igd acls anafilaksis kad sepsis kejang stemi stroke hpp eklampsia darurat' },
      { tab: 'jaga', view: 'lab-interp', title: 'Lab & AGD', desc: 'Winter, kompensasi AGD, Anion Gap, Mentzer, KDIGO & R-Factor', icon: 'lab-flask', tint: 'sky', kw: 'lab agd analisa gas darah winter anion gap hematologi mentzer ginjal hati r-factor' },
      { tab: 'jaga', view: 'auscultation', title: 'Auskultasi Audio', desc: '30 suara stetoskop (jantung & paru), Kuis Suara & Kuis Landmark Anatomi', icon: 'coass-ausc-wave', tint: 'amber', kw: 'auskultasi stetoskop suara jantung murmur gallop paru wheezing ronki stridor landmark katup' },
      { tab: 'jaga', view: 'normal-values', title: 'Nilai Normal Lab & SI', desc: '72 parameter Dewasa/Anak/Bumil + Konverter mg/dL↔mmol/L', icon: 'scale-balance', tint: 'violet', kw: 'nilai normal lab laboratorium rujukan dewasa anak pediatri bumil ibu hamil konversi satuan mg dl mmol l umol kalium hb kreatinin bilirubin' },

      // Tab 2: Belajar & Soal (1 Hero + 8 cards — 2x4 symmetrical grid)
      { tab: 'belajar', view: 'ukmppd', featured: true, cta: 'Mulai Latihan ›', badge: '2.542 Soal · Tryout', title: 'Bank Soal UKMPPD per Stase', desc: 'Mode Belajar & Tryout CBT berwaktu, 217 soal bergambar, bookmark ragu & analitik kelemahan', icon: 'medal-badge', tint: 'green', kw: 'ukmppd bank soal cbt tryout vignette latihan bergambar stase bookmark timer' },
      { tab: 'belajar', view: 'slide-decks', title: 'Slide Master UKMPPD', desc: '5 deck bimbel 16:9 penuh (Kardio 1–2, Pulmo, GEH 1–2 · 342 slide), 89 drill & Cheat Sheet H-1', icon: 'coass-slide-deck', tint: 'sky', kw: 'slide master ppt presentasi deck 16:9 kardiologi pulmonologi gastro hepatobilier geh asma gina 2025 ppok gold 2026 tb bpalm stemi aritmia acls hipertensi efusi pleura emboli paru gerd ulkus peptikum ibd disentri botulisme pscba varises hepatitis serologi hbv sirosis asites sbp ensefalopati hepatoma kolelitiasis kolesistitis kolangitis pankreatitis ca pankreas cheat sheet h-1 goodnotes pdf' },
      { tab: 'belajar', view: 'ecg-guide', title: 'Belajar EKG dari Nol', desc: '8 bab (incl. fisiologi Ganong & Harrison), 12-lead RS, Sinus vs Asinus, HR/Aksis & 24 pola', icon: 'coass-ecg-guide', tint: 'rose', kw: 'belajar ekg ecg dasar basic fisiologi kelistrikan potensial aksi fase 0 1 2 3 4 kanal ion if ih ina ica ganong sherwood harrison kertas 12 lead sadapan sinus asinus non sinus aritmia pause junctional idioventricular kotak kecil besar kalibrasi gelombang p qrs t pr qt aksis hr irama afib aflutter svt vt vf av blok rbbb lbbb wpw stemi perikarditis hiperkalemia hipokalemia' },
      { tab: 'belajar', view: 'ukmppd-planner', title: 'Planner UKMPPD H-90', desc: 'Radar 16 stase, jadwal otomatis berbasis stase terlemah & prediksi lulus CBT ≥66%', icon: 'coass-study-plan', tint: 'green', kw: 'ukmppd study planner grafik hexagonal radar spider 16 stase jadwal belajar otomatis h-90 passing grade cbt osce target soal kelemahan' },
      { tab: 'belajar', view: 'spot-atlas', title: 'Atlas Visual Spot-Dx', desc: '24 ilustrasi khas Kulit, Funduskopi, Otoskopi & Mikroskopi PK + Kuis', icon: 'coass-spot-atlas', tint: 'violet', kw: 'atlas visual spot diagnosis kulit efloresensi psoriasis zoster tinea mata funduskopi papiledema glaukoma crao tht otoskopi oma omsk mikroskopi pk silinder malaria aml' },
      { tab: 'belajar', view: 'guidelines', title: 'Guideline & PDF Resmi', desc: `${totalGuidelines} pedoman nasional & internasional · 19 stase`, icon: 'materials-books', tint: 'sky', kw: 'guideline konsensus pdf kdigo aha esc idai papdi pogi pedoman' },
      { tab: 'belajar', view: 'mod09', title: 'Panduan Kasus & KIE', desc: `${totalTopics} kasus klinis 19 stase · Active Recall & 13 KIE Visual`, icon: 'cbt-stethoscope', tint: 'violet', kw: 'panduan kasus klinis penyakit obat kie edukasi pasien protap active recall stroke kejang demam gout' },
      { tab: 'belajar', view: 'exam-atlas', title: 'PF-Guide & 12 Saraf Kranial', desc: '46 special tests (+Anak/Obgyn/Psikiatri/Kulit/Mata/THT), 12 CN & 12 prosedur', icon: 'coass-pf-guide', tint: 'rose', kw: 'pemeriksaan fisik pf special test murphy mcburney lasegue kernig nikolsky auspitz fluorescein leopold bishop mmse panss moro saraf kranial cn prosedur infus kateter ngt agd nrp apn' },
      { tab: 'belajar', view: 'pearls', title: 'Clinical Pearls', desc: 'Catatan 1 Kasus 1 Hari + spaced recall H+3/7/21', icon: 'lightbulb', tint: 'amber', kw: 'clinical pearls catatan dpjp recall spaced repetition' },

      // Tab 3: Stase & Logbook (1 Hero + 4 cards — 2x2 symmetrical)
      { tab: 'stase', view: 'mod08', featured: true, cta: 'Buka Logbook ›', badge: 'SKDI 2026 · 19 Stase', title: 'Logbook Penyakit SKDI 2026 & Poli', desc: 'Quick-Log 15 detik, daftar penyakit SKDI 19 stase, jadwal poli & verifikasi TTD DPJP', icon: 'coass-skdi-logbook', tint: 'green', kw: 'logbook skdi 2026 kompetensi hands on poli ttd dpjp penyakit' },
      { tab: 'stase', view: 'skills-log', title: 'Keterampilan SKDI & Alat', desc: '36 prosedur 4A (Obs/Asst/Mandiri) + cetak PDF/CSV & ukuran alat', icon: 'coass-skills-kit', tint: 'rose', kw: 'keterampilan klinis prosedur skdi 4a hecting jahit luka kateter foley ngt abocath ett lma ukuran benang angkat jahitan ekspor csv pdf' },
      { tab: 'stase', view: 'tasks', title: 'Tugas & PR Stase', desc: 'Checklist Minggu 1–4, referat & berkas ujian', icon: 'check-circle', tint: 'sky', kw: 'tugas pr stase checklist minggu referat lapkas jurding berkas ujian' },
      { tab: 'stase', view: 'aplus', title: 'Buku Aplusan RS', desc: 'Panduan Day-1, profil DPJP, jadwal poli & PJJ', icon: 'coass-aplusan', tint: 'amber', kw: 'aplusan rs day 1 dpjp profil poli pjj orientasi' },
      { tab: 'stase', view: 'roadmap', title: 'Peta 19 Stase (48 SKS)', desc: 'Radar 16 stase, roadmap rotasi & Starter Pack H-7', icon: 'coass-roadmap-19', tint: 'violet', kw: 'peta stase roadmap grafik hexagonal radar 16 stase 19 stase 48 sks jadwal rotasi ujian' },

      // Tab 4: Latihan OSCE & Klinik (1 Hero + 6 cards — 2x3 symmetrical)
      { tab: 'osce', view: 'mod11', featured: true, cta: 'Mulai Simulasi ›', badge: '22 Stasiun · Circuit', title: 'Simulasi OSCE & Circuit 15 Mnt', desc: '22 stasiun OSCE, Mode Circuit beruntun (4/6/10 stasiun), bel menit-12 & rapor otomatis', icon: 'coass-osce-station', tint: 'sky', kw: 'osce simulasi circuit wawancara 15 menit timer status mental psikiatri rubrik riwayat' },
      { tab: 'osce', view: 'mod04', title: 'Alur Diagnosis (DDx)', desc: '15 keluhan utama IGD/poli, pohon DDx & tanda bahaya', icon: 'coass-ddx-tree', tint: 'violet', kw: 'ddx alur diagnosis banding gejala red flags tanda bahaya ikterus edema mata merah perdarahan ruam' },
      { tab: 'osce', view: 'mod01', title: 'Latihan Konsul (SBAR)', desc: '16 skenario konsul DPJP 10 stase (+Psikiatri/Mata/THT/ICU)', icon: 'coass-sbar-call', tint: 'green', kw: 'sbar konsul dpjp laporan telepon komunikasi psikiatri mata tht icu anestesi' },
      { tab: 'osce', view: 'mod02', title: 'Latihan Resep BPJS', desc: '17 tantangan kasus OSCE Fornas lintas 10 stase & cek kontraindikasi', icon: 'coass-resep-bpjs', tint: 'amber', kw: 'resep bpjs fornas skdi 4a obat interaksi farmasi kasus osce' },
      { tab: 'osce', view: 'mod03', title: 'Kuis EKG, AGD, Lab & Radio', desc: '32 kasus baca cepat 60 detik + skema SVG & progres tersimpan', icon: 'coass-xray-quiz', tint: 'rose', kw: 'kuis ekg agd stemi lab radiologi rontgen ct bno fraktur baca cepat penunjang drill' },
      { tab: 'osce', view: 'mod07', title: 'Bedah Jurnal & Penguji', desc: 'Template PICO/VIA & bank pertanyaan penguji', icon: 'coass-journal-ebm', tint: 'sky', kw: 'bedah jurnal pico via critical appraisal penguji referat' },
      { tab: 'osce', view: 'drill', title: 'Flash-Drill Kriteria & Obat', desc: '115 kartu seimbang 19 stase · Lupa/Ragu/Hafal tersimpan', icon: 'flashcards-deck', tint: 'amber', kw: 'flash drill kriteria ppdgj psikofarmaka antidotum skor cepat hafalan' }
    ];
  }

  function searchCoassContent(q) {
    const query = String(q || '').trim().toLowerCase();
    if (query.length < 2) return [];
    const groups = [];
    const rxList = (window.CLINED_COASS_RESEP_BUKU?.FORMULARY || [])
      .filter(it => `${it.title} ${it.dept} ${it.kw || ''} ${(it.rx || []).map(r => r[0]).join(' ')}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (rxList.length) {
      groups.push({ label: 'Buku Saku Resep 4A', tag: 'Resep', items: rxList.map(it => ({ kind: 'resep', id: it.id, title: it.title, sub: `${it.dept}${it.pedi ? ' · Ada Dosis Anak' : ''}` })) });
    }
    const ivList = (window.CLINED_COASS_WARD?.IV_DRUGS || [])
      .filter(it => `${it.name} ${it.cat} ${it.prep} ${it.allow} ${it.forbid}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (ivList.length) {
      groups.push({ label: 'Oplos Obat IV & Y-Site', tag: 'Obat IV', items: ivList.map(it => ({ kind: 'iv', id: it.id, title: it.name, sub: `${it.cat} · ${it.rate}` })) });
    }
    const calcList = CALC_CARDS
      .filter(it => `${it.title} ${it.desc} ${it.kw || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (calcList.length) {
      groups.push({ label: 'Kalkulator Jaga (20 Alat)', tag: 'Kalkulator', items: calcList.map(it => ({ kind: 'calc', id: it.id, title: it.title, sub: it.desc })) });
    }
    const ccList = (window.CLINED_COASS_BEDSIDE?.CODE_CARDS || [])
      .filter(it => `${it.title} ${it.badge || ''} ${it.trigger || ''}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (ccList.length) {
      groups.push({ label: 'Code Blue & Algoritma IGD', tag: 'Code IGD', items: ccList.map(it => ({ kind: 'code', id: it.id, title: it.title, sub: it.trigger || it.badge || 'Algoritma Darurat' })) });
    }
    const slideList = (window.CLINED_COASS_SLIDES?.READY_DECKS || [])
      .filter(it => `${it.code} ${it.title} ${it.subtitle} ${it.dept} ${(it.guidelines || []).join(' ')} ${it.kw || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (slideList.length) {
      groups.push({ label: 'Slide Master UKMPPD (16:9)', tag: 'Slide 16:9', items: slideList.map(it => ({ kind: 'slide-deck', id: it.id, title: `${it.code} · ${it.title}`, sub: `${it.slides} Slide · ${it.skdi} · ${it.drills} Soal Drill` })) });
    }
    const ecgList = (window.CLINED_COASS_ECG_GUIDE?.PATTERNS || [])
      .filter(it => `${it.title} ${it.cat} ${it.ciri || ''} ${it.tx || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (ecgList.length) {
      groups.push({ label: 'Belajar EKG dari Nol (24 Pola)', tag: 'EKG', items: ecgList.map(it => ({ kind: 'ecg', id: it.id, title: it.title, sub: `${it.cat} · ${it.urg}` })) });
    }
    const spotList = (window.CLINED_COASS_VP?.SPOT_CASES || [])
      .filter(it => `${it.title} ${it.dx} ${it.dept} ${it.clue || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (spotList.length) {
      groups.push({ label: 'Atlas Visual Spot-Dx (24 Kasus)', tag: 'Spot-Dx', items: spotList.map(it => ({ kind: 'spot', id: it.id, title: it.title, sub: `${it.dept} · ${it.dx}` })) });
    }
    const skillList = (window.CLINED_COASS_WARD?.SKDI_SKILLS || [])
      .filter(it => `${it.name} ${it.dept} ${it.tip || ''}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (skillList.length) {
      groups.push({ label: 'Keterampilan Klinis SKDI 4A', tag: 'Prosedur', items: skillList.map(it => ({ kind: 'skill', id: it.id, title: it.name, sub: `${it.dept} · SKDI ${it.skdi}` })) });
    }
    const auscList = (window.CLINED_COASS_AUSCULTATION?.SOUNDS || [])
      .filter(it => `${it.name} ${it.cat} ${it.site || ''} ${it.finding || ''} ${it.meaning || ''}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (auscList.length) {
      groups.push({ label: 'Auskultasi Audio Stetoskop', tag: 'Audio', items: auscList.map(it => ({ kind: 'ausc', id: it.id, title: it.name, sub: `${it.cat === 'heart' ? 'Jantung' : 'Paru'} · ${it.site || ''}` })) });
    }
    const topicList = (window.CLINED_COASS_CLINICAL?.TOPICS || [])
      .filter(it => `${it.title} ${it.department} ${it.skdi || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (topicList.length) {
      groups.push({ label: 'Panduan Kasus Klinis (144 Topik)', tag: 'Kasus', items: topicList.map(it => ({ kind: 'topic', id: it.title, title: it.title, sub: `${it.department}${it.skdi ? ` · SKDI ${it.skdi}` : ''}` })) });
    }
    const pfList = (window.CLINED_COASS_BEDSIDE?.PF_MANEUVERS || [])
      .filter(it => `${it.name} ${it.dept} ${it.pos || ''} ${it.meaning || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
    if (pfList.length) {
      groups.push({ label: 'PF-Guide & Special Tests', tag: 'PF-Guide', items: pfList.map(it => ({ kind: 'pf', id: it.name, title: it.name, sub: `${it.dept} · ${it.pos}` })) });
    }
    const ddxList = (window.CLINED_COASS_DATA?.DDX_TREES || [])
      .filter(it => `${it.title} ${it.chief || ''} ${(it.branches || []).map(b => b.dx || b.label || '').join(' ')}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (ddxList.length) {
      groups.push({ label: 'Alur Diagnosis (DDx)', tag: 'DDx', items: ddxList.map(it => ({ kind: 'ddx', id: it.id, title: it.title || it.chief, sub: 'Pohon DDx & Red Flags' })) });
    }
    const glList = (window.CLINED_COASS_GUIDELINES?.ITEMS || [])
      .filter(it => `${it.title} ${it.dept} ${it.org || ''}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (glList.length) {
      groups.push({ label: 'Guideline & PDF Resmi', tag: 'PPK/PNPK', items: glList.map(it => ({ kind: 'guideline', id: it.title, title: it.title, sub: `${it.dept} · ${it.org || ''}` })) });
    }
    const osceList = (window.CLINED_COASS_DATA?.OSCE_STATIONS || [])
      .filter(it => `${it.title} ${it.dept} ${it.chief || ''}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (osceList.length) {
      groups.push({ label: 'Simulasi OSCE', tag: 'OSCE', items: osceList.map(it => ({ kind: 'osce', id: it.id, title: it.title, sub: `${it.dept} · 15 menit` })) });
    }
    const nvList = (window.CLINED_EXAM_TOOLKIT?.NORMAL_VALUES || [])
      .filter(it => `${it.name || ''} ${it.cat || ''} ${it.abbr || ''} ${it.note || ''}`.toLowerCase().includes(query))
      .slice(0, 3);
    if (nvList.length) {
      groups.push({ label: 'Nilai Normal Lab & SI (72 Parameter)', tag: 'Nilai Lab', items: nvList.map(it => ({ kind: 'normval', id: it.name || '', title: it.name || it.abbr, sub: `${it.cat || 'Lab'} · ${it.adult || it.val || ''}` })) });
    }
    return groups;
  }

  function renderStudyPulseCard() {
    const p = lrnUI()?.getLearningPulse?.({ clinicalPearls: state.clinicalPearls });
    if (!p) return '';
    const fa = p.focusAction || {};
    const faAttrs = fa.act === 'go'
      ? `data-coass-act="go" data-view="${esc(fa.view || 'ukmppd')}"`
      : (fa.act === 'coass-jump-stase'
        ? `data-coass-act="coass-jump-stase" data-target="${esc(fa.target || 'ukmppd')}" data-dept="${esc(fa.dept || 'ALL')}"`
        : `data-coass-act="${esc(fa.act || 'pulse-daily-uk')}"`);
    return `<div class="coass-pulse-card" aria-label="Ringkasan Belajar Co-Ass Hari Ini">
      <div class="coass-pulse-head">
        <div>
          <b>${duoIco('medal-badge', 16)} Pulse Belajar Co-Ass Hari Ini</b>
          <small>Pantau target UKMPPD, review Clinical Pearls, penguasaan EKG, Atlas Visual &amp; drill klinis.</small>
        </div>
        ${p.streak > 0 ? `<span class="coass-badge coass-badge-amber">${duoIco('xp-bolt', 12, 'coass-ico coass-ico-sm')} ${p.streak} Hari</span>` : ''}
      </div>
      <div class="coass-pulse-metrics">
        <button type="button" class="coass-pulse-stat ${p.dailyDone >= 10 ? 'is-green' : ''}" data-coass-act="go" data-view="ukmppd">
          <b>${p.dailyDone}/10</b>
          <small>UKMPPD Hari Ini${p.ukAcc ? ` (${p.ukAcc}%)` : ''}</small>
        </button>
        <button type="button" class="coass-pulse-stat ${p.pearlsDue > 0 ? 'is-amber' : 'is-green'}" data-coass-act="go" data-view="pearls">
          <b>${p.pearlsDue}</b>
          <small>Pearls Jatuh Tempo</small>
        </button>
        <button type="button" class="coass-pulse-stat ${(p.ecgPatDone || 0) >= (p.ecgPatTotal || 24) ? 'is-green' : ''}" data-coass-act="go" data-view="ecg-guide">
          <b>${p.ecgChDone || 0}/${p.ecgChTotal || 8} · ${p.ecgPatDone || 0}/${p.ecgPatTotal || 24}</b>
          <small>EKG Bab · Pola</small>
        </button>
        <button type="button" class="coass-pulse-stat ${(p.spotDone || 0) >= (p.spotTotal || 24) ? 'is-green' : ''}" data-coass-act="go" data-view="spot-atlas">
          <b>${p.spotDone || 0}/${p.spotTotal || 24}</b>
          <small>Spot-Dx · Drill ${p.drillMastered}/${p.drillTotal}</small>
        </button>
      </div>
      <div class="coass-pulse-focus">
        <div class="coass-pulse-focus-txt">
          <span class="coass-badge coass-badge-blue">Fokus Disarankan</span>
          <span>${esc(fa.title || 'Lanjutkan latihan harian UKMPPD')}</span>
        </div>
        <button type="button" class="coass-btn coass-btn-sm" ${faAttrs}>${esc(fa.cta || 'Mulai ›')}</button>
      </div>
    </div>`;
  }

  function renderHomeMenuCard(it) {
    if (it.featured) {
      return `<button type="button" class="coass-home-hero is-${esc(it.tint)}" data-coass-act="go" data-view="${esc(it.view)}">
        <span class="coass-home-hero-ico is-${esc(it.tint)}"><img class="duo-ico" src="assets/icons/duo/${esc(it.icon)}.svg" alt="" width="34" height="34"></span>
        <span class="coass-home-hero-body">
          <span class="coass-home-hero-top">
            <b>${esc(it.title)}</b>
            ${it.badge ? `<span class="coass-home-hero-badge">${esc(it.badge)}</span>` : ''}
          </span>
          <small>${esc(it.desc)}</small>
        </span>
        <span class="coass-home-hero-cta">${esc(it.cta || 'Buka ›')}</span>
      </button>`;
    }
    return `<button type="button" class="coass-home-card is-tint-${esc(it.tint)}" data-coass-act="go" data-view="${esc(it.view)}">
      <span class="coass-calc-card-ico is-${esc(it.tint)}"><img class="duo-ico" src="assets/icons/duo/${esc(it.icon)}.svg" alt="" width="28" height="28"></span>
      <span class="coass-home-card-txt">
        <b>${esc(it.title)}</b>
        <small>${esc(it.desc)}</small>
      </span>
      <span class="coass-calc-card-chev" aria-hidden="true">›</span>
    </button>`;
  }

  function renderCoassHome(room, syncCls) {
    const catalog = getAllSkdiSkills();
    const activeLogs = state.skdiLogs.filter(x => !x.deleted_at);
    const uniqueSkills = new Set(activeLogs.filter(x => x.entry_type !== 'case').map(x => x.skdi_code || x.skill_code)).size;
    const handsOnTotal = activeLogs.filter(x => x.participation_level === 'hands_on').length;
    const skdiPct = catalog.length ? Math.min(100, Math.round((uniqueSkills / catalog.length) * 100)) : 0;
    const totalGuidelines = window.CLINED_COASS_GUIDELINES?.ITEMS?.length || 95;
    const totalTopics = (window.CLINED_COASS_CLINICAL?.TOPICS || []).length || 144;
    const curUser = window.authCurrentUser?.() || {};
    const displayName = state.me?.name || curUser.name || curUser.username || 'Dokter Muda';
    const npmVal = String(state.me?.npm || '').trim();
    const angkatanVal = String(state.me?.angkatan || '').trim();
    const serialCode = npmVal
      ? `CLN-${npmVal.slice(-8).toUpperCase()}`
      : `CLN-${String(curUser.username || 'DM').replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase()}`;
    const staseLine = room
      ? `${room.department} · ${room.hospital_name || 'RS Jejaring'}`
      : 'Belum masuk Room Stase';
    const charSrc = getCharImgSrc();
    const customPhotoUrl = String(state.me?.coassPhotoUrl || '').trim();
    const cardPhotoSrc = customPhotoUrl || charSrc;
    const isCustomPhoto = Boolean(customPhotoUrl);
    const cardFilter = normCardFilter(state.me?.coassPhotoFilter || 'dmv');
    const nameFL = resolveFirstLast(state.me, displayName);
    const sigImg = String(state.me?.coassSignatureImg || '').trim();
    const sigText = String(state.me?.coassSignature || '').trim() || `${nameFL.first} ${nameFL.last}`.trim() || displayName;
    const joinFormatted = formatJoinDate(state.me?.joinedAt || curUser.createdAt || curUser.created_at);
    const genderCode = String(state.me?.coassGender || '').trim().toUpperCase() || '-';
    const expYear = /^\d{4}$/.test(angkatanVal) ? String(Number(angkatanVal) + 5) : '2028';
    const dlnDisplay = npmVal ? npmVal.toUpperCase() : serialCode.replace(/^CLN-/, 'DM');
    const microCode = (npmVal ? npmVal.slice(-4) : 'CL26').toUpperCase();
    const staseUpper = room ? normDept(room.department).toUpperCase() : 'PROGRAM PROFESI DOKTER';
    const hospUpper = room ? String(room.hospital_name || 'RS JEJARING CLINED').toUpperCase() : 'CLINED CLINICAL EDUCATION · IDN';
    const roomBadgeTxt = room?.invite_code ? String(room.invite_code).toUpperCase() : 'NONE';
    const showSyncPill = !state.syncStatus.online || state.syncStatus.pendingCount > 0;

    const allItems = getHomeMenuItems(totalGuidelines, totalTopics);
    const q = String(state.homeSearch || '').trim().toLowerCase();
    const activeTabId = HOME_TABS.some(t => t.id === state.homeTab) ? state.homeTab : 'jaga';
    const activeTabObj = HOME_TABS.find(t => t.id === activeTabId) || HOME_TABS[0];

    let workspaceHtml = '';
    if (q) {
      const hits = allItems.filter(it => `${it.title} ${it.desc} ${it.kw}`.toLowerCase().includes(q));
      const contentGroups = searchCoassContent(q);
      const contentHitCount = contentGroups.reduce((sum, g) => sum + g.items.length, 0);
      workspaceHtml = `<section class="coass-home-section" aria-label="Hasil Pencarian Global Co-Ass">
        <div class="coass-home-tab-hint">
          <span>Hasil pencarian <b>"${esc(state.homeSearch)}"</b> — ${hits.length} fitur${contentHitCount ? ` · ${contentHitCount} hasil klinis langsung` : ''}</span>
        </div>
        ${hits.length ? `<div class="coass-home-grid">${hits.map(it => renderHomeMenuCard({ ...it, featured: false })).join('')}</div>` : ''}
        ${contentGroups.map(g => `<div class="coass-gsearch-group">
          <div class="coass-gsearch-lbl">${esc(g.label)}</div>
          <div class="coass-gsearch-list">
            ${g.items.map(it => `<button type="button" class="coass-gsearch-item" data-coass-act="home-jump-item" data-kind="${esc(it.kind)}" data-id="${esc(it.id)}">
              <span class="coass-gsearch-main"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span>
              <span class="coass-gsearch-tag">${esc(g.tag)} ›</span>
            </button>`).join('')}
          </div>
        </div>`).join('')}
        ${(!hits.length && !contentHitCount)
          ? `<div class="coass-empty-box" style="margin-bottom:10px">Tidak ada kecocokan langsung untuk "${esc(state.homeSearch)}". Coba cari langsung di Panduan Kasus Klinis di bawah.</div>` : ''}
        <button type="button" class="coass-home-search-kb-btn" data-coass-act="home-search-kb" style="margin-top:10px">
          <span>Cari lengkap <b>"${esc(state.homeSearch)}"</b> di ${totalTopics} Panduan Kasus &amp; Obat</span>
          <span>Buka ›</span>
        </button>
      </section>`;
    } else {
      const tabItems = allItems.filter(it => it.tab === activeTabId);
      const heroItem = tabItems.find(it => it.featured);
      const gridItems = tabItems.filter(it => !it.featured);
      const radarCtx = { skdiLogs: state.skdiLogs, coassRotations: state.coassRotations, activeRoom: room };
      workspaceHtml = `<section class="coass-home-section" aria-label="${esc(activeTabObj.label)}">
        <div class="coass-home-tab-hint"><span>${esc(activeTabObj.hint)}</span></div>
        ${activeTabId === 'belajar' ? renderStudyPulseCard() : ''}
        ${(activeTabId === 'belajar' || activeTabId === 'stase') ? (vpUI()?.renderStaseRadarCard?.(radarCtx) || '') : ''}
        ${heroItem ? renderHomeMenuCard(heroItem) : ''}
        <div class="coass-home-grid">
          ${gridItems.map(renderHomeMenuCard).join('')}
        </div>
        ${activeTabId === 'jaga' ? `<div class="coass-home-quickbar">
          <span class="coass-home-quickbar-lbl">Akses cepat:</span>
          <button type="button" class="coass-home-qchip" data-coass-act="go" data-view="ukmppd">Bank Soal UKMPPD ›</button>
          <button type="button" class="coass-home-qchip" data-coass-act="go" data-view="ukmppd-planner">Radar 16 Stase ›</button>
          <button type="button" class="coass-home-qchip" data-coass-act="go" data-view="drill">Flash-Drill 115 ›</button>
          <button type="button" class="coass-home-qchip" data-coass-act="go" data-view="mod08">Logbook SKDI ›</button>
        </div>` : ''}
      </section>`;
    }

    return `
      <nav class="coass-top-nav" aria-label="Navigasi Co-Ass">
        <button type="button" class="coass-back-btn" data-coass-act="switch-preklinik">‹ Mode Preklinik</button>
        <div class="coass-row-actions">
          ${showSyncPill ? `<span class="coass-sync-badge ${syncCls}" id="coassSyncBadge">● ${esc(state.syncStatus.label)}</span>` : ''}
          <button type="button" class="coass-top-prof-btn" data-coass-act="open-verify">${ICO_USER}<span>Profil Co-Ass</span></button>
        </div>
      </nav>

      ${state.idCompact ? `<section class="coass-dl-compact-bar" aria-label="Kartu Tanda Dokter Muda (Ringkas)">
        <div class="coass-dl-compact-left">
          ${cardPhotoSrc ? `<img class="coass-dl-compact-avatar" src="${esc(cardPhotoSrc)}" alt="Dokter Muda">` : ''}
          <div class="coass-dl-compact-meta">
            <b>${esc(displayName)} ${state.me?.isCoassVerified ? '✓' : ''}</b>
            <small>${esc(staseLine)} · SKDI ${uniqueSkills}/${catalog.length} (${skdiPct}%)</small>
          </div>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-id-compact">Kartu ID ▾</button>
        </div>
      </section>` : `<section class="coass-idcard coass-dl-card" aria-label="Kartu Tanda Dokter Muda">
        <div class="coass-dl-holo-band" aria-hidden="true"></div>
        <div class="coass-dl-holo-gloss" aria-hidden="true"></div>
        <header class="coass-dl-head">
          <div class="coass-dl-head-left">
            <div class="coass-dl-head-top">
              <div class="coass-dl-title-row">
                <span class="coass-dl-state">CLINED</span>
                <span class="coass-dl-country">IDN</span>
              </div>
              <span class="coass-dl-doctype">DOKTER MUDA LICENSE</span>
            </div>
            <div class="coass-dl-gold-rules" aria-hidden="true">
              <span class="coass-dl-gold-top"></span>
              <span class="coass-dl-gold-bot"></span>
            </div>
          </div>
          <div class="coass-dl-bear-wrap">
            ${ICO_DL_BEAR}
            ${state.me?.isCoassVerified
              ? '<span class="coass-dl-verif-dot" title="Co-Ass Terverifikasi">✓</span>'
              : '<button type="button" class="coass-dl-verif-btn" data-coass-act="open-verify">Verif</button>'}
          </div>
        </header>

        <div class="coass-dl-main">
          <div class="coass-dl-left">
            <div class="coass-dl-photo-box">
              <button type="button" class="coass-id-photo coass-dl-photo-stage is-filter-${esc(cardFilter)} ${isCustomPhoto ? 'has-custom' : ''}" data-coass-act="open-verify" title="Ubah Pas Foto, Filter DMV &amp; Identitas Kartu">
                ${cardPhotoSrc
                  ? `<img class="coass-dl-img ${isCustomPhoto ? 'is-custom-photo' : 'is-avatar'}" src="${esc(cardPhotoSrc)}" alt="Pas Foto Dokter Muda">`
                  : '<img class="is-fallback" src="assets/icons/duo/cbt-stethoscope.svg" alt="Dokter Muda">'}
                <span class="coass-dl-photo-grade" aria-hidden="true"></span>
                <span class="coass-dl-photo-grain" aria-hidden="true"></span>
                <span class="coass-dl-holo-dm" aria-hidden="true">DM</span>
                <span class="coass-dl-photo-seal" aria-hidden="true">${ICO_SEAL}</span>
                <span class="coass-dl-photo-vert" aria-hidden="true">CO-ASS</span>
              </button>
            </div>
            <div class="coass-dl-sig" title="Tanda tangan pemegang kartu">
              ${sigImg ? `<img class="coass-dl-sig-img" src="${esc(sigImg)}" alt="Tanda tangan">` : esc(sigText)}
            </div>
          </div>

          <div class="coass-dl-fields">
            <div class="coass-dl-red-row">
              <div class="coass-dl-kv is-red-lg">
                <span class="coass-dl-k">NPM</span>
                <b class="coass-dl-v-red">${esc(dlnDisplay)}</b>
              </div>
              <div class="coass-dl-kv is-red-sm">
                <span class="coass-dl-k">EXP</span>
                <b class="coass-dl-v-red">${esc(expYear)}</b>
              </div>
            </div>

            <div class="coass-dl-red-sub">
              <span class="coass-dl-k">ANGK</span>
              <b class="coass-dl-v-red-sm">${esc(angkatanVal || '2026')}</b>
              <span class="coass-dl-k" style="margin-left:8px">JOIN</span>
              <b class="coass-dl-v-join">${esc(joinFormatted)}</b>
            </div>

            <div class="coass-dl-name-block">
              <div class="coass-dl-line"><span class="coass-dl-num">LAST</span><b class="coass-dl-name-val">${esc(nameFL.last.toUpperCase())}</b></div>
              <div class="coass-dl-line"><span class="coass-dl-num">FIRST</span><b class="coass-dl-name-val">${esc(nameFL.first.toUpperCase())}</b></div>
              <div class="coass-dl-line is-addr">
                <span class="coass-dl-num">STASE</span>
                <span class="coass-dl-addr-txt">
                  <span>${esc(staseUpper)}</span>
                  <span>${esc(hospUpper)}</span>
                </span>
              </div>
            </div>

            <div class="coass-dl-class-grid">
              <span class="coass-dl-coral-badge" aria-hidden="true">${state.me?.isCoassVerified ? 'VERIF' : 'COASS'}</span>
              <span><em>CLASS</em><b>DM</b></span>
              <span><em>STATUS</em><b>${state.me?.isCoassVerified ? 'AKTIF' : 'VERIFY'}</b></span>
              <span><em>ROOM</em><b>${esc(roomBadgeTxt)}</b></span>
            </div>

            <button type="button" class="coass-dl-skdi-strip" data-coass-act="go" data-view="mod08" title="Buka Logbook SKDI 2026">
              <div class="coass-dl-skdi-row">
                <span><em>SKDI</em> <b>${uniqueSkills}/${catalog.length} (${skdiPct}%)</b></span>
                <span><em>HANDS-ON</em> <b>${handsOnTotal}</b></span>
              </div>
              <div class="coass-dl-prog-track"><div class="coass-dl-prog-fill" style="width:${skdiPct}%"></div></div>
            </button>

            <div class="coass-dl-specs">
              <span><em>GENDER</em><b>${esc(genderCode)}</b></span>
              <span><em>ROLE</em><b>CO-ASS</b></span>
              <span><em>STASE</em><b>19</b></span>
              <span><em>SKS</em><b>48</b></span>
            </div>
          </div>

          <div class="coass-dl-right-col" aria-hidden="true">
            <span class="coass-dl-laser">${esc(microCode)}</span>
            <div class="coass-dl-ghost">
              ${cardPhotoSrc
                ? `<img class="coass-dl-ghost-img ${isCustomPhoto ? 'is-custom-photo' : 'is-avatar'}" src="${esc(cardPhotoSrc)}" alt="">`
                : '<img class="coass-dl-ghost-fb" src="assets/icons/duo/cbt-stethoscope.svg" alt="">'}
            </div>
          </div>
        </div>

        <div class="coass-id-foot coass-dl-foot">
          <div class="coass-id-serial">
            ${ICO_BARCODE}
            <span>${esc(serialCode)}</span>
          </div>
          <div class="coass-id-foot-actions">
            <button type="button" class="coass-id-link" data-coass-act="toggle-id-compact" title="Ringkas kartu ID untuk akses cepat Jaga IGD">Ringkas ▴</button>
            <button type="button" class="coass-id-link" data-coass-act="open-verify">Pas Foto &amp; Filter ›</button>
          </div>
        </div>
      </section>`}

      <section class="coass-stase-bar" aria-label="Room Stase Aktif">
        <div class="coass-stase-lead">
          <span class="coass-stase-ico">${ICO_HOSP}</span>
          <div class="coass-stase-info">
            ${room
              ? `<b>${esc(room.hospital_name || 'RS Jejaring')}</b>
                 <small>Stase ${esc(normDept(room.department))} · ${Number(room.member_count || 1)} anggota · ${(state.directoryRooms || []).length || state.rooms.length} room tersedia</small>`
              : `<b>Room Stase &amp; RS</b>
                 <small>${(state.directoryRooms || []).length ? `${state.directoryRooms.length} room aktif tersedia · ` : ''}Arsip referat, operan jaga, &amp; jadwal satu tim RS</small>`}
          </div>
        </div>
        <div class="coass-stase-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="rooms-list">Daftar Room (${Math.max((state.directoryRooms || []).length, state.rooms.length)})</button>
          ${room
            ? `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="room-enter" data-id="${esc(room.id)}">Buka Room ›</button>`
            : `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="open-room-modal" data-mode="create">+ Buat</button>`}
        </div>
      </section>

      ${(() => {
        const exam = lrnUI()?.getNearestExam?.(state.coassRotations, room);
        if (!exam) return '';
        const hasCountdown = exam.daysLeft !== null;
        const urgency = !hasCountdown ? 'is-idle' : (exam.daysLeft <= 3 ? 'is-urgent' : (exam.daysLeft <= 7 ? 'is-soon' : 'is-calm'));
        const pillTxt = !hasCountdown ? 'Jadwal' : (exam.daysLeft === 0 ? 'HARI INI' : (exam.daysLeft < 0 ? 'Selesai?' : `H-${exam.daysLeft}`));
        return `<section class="coass-exam-cd ${urgency}" aria-label="Countdown Ujian Stase">
          <div class="coass-exam-cd-left">
            <span class="coass-exam-cd-pill">${esc(pillTxt)}</span>
            <div class="coass-exam-cd-info">
              <b>${hasCountdown ? `${esc(exam.examTitle)} · ${esc(exam.dept)}` : `Jadwal Ujian Stase · ${esc(exam.dept)}`}</b>
              <small>${hasCountdown
                ? `${esc(exam.examDate)}${exam.hospitalName ? ` · ${esc(exam.hospitalName)}` : ''}`
                : 'Catat tanggal ujian stase agar countdown H-berapa otomatis tampil di Beranda.'}</small>
            </div>
          </div>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="open-rot-edit" data-dept="${esc(exam.dept)}">${hasCountdown ? 'Atur Jadwal ›' : 'Set Tanggal ›'}</button>
        </section>`;
      })()}

      <form class="coass-search-bar" data-coass-submit="home-search" role="search">
        <span class="coass-search-ico">${ICO_SEARCH}</span>
        <input name="q" type="search" data-coass-input="home-search" value="${esc(state.homeSearch)}" placeholder="Cari fitur, kalkulator, kasus klinis, atau guideline..." autocomplete="off">
        ${q ? '<button type="button" class="coass-search-clr" data-coass-act="home-search-clear" aria-label="Hapus pencarian">✕</button>' : '<button type="submit">Cari</button>'}
      </form>

      ${q ? '' : `<div class="coass-home-tabs" role="tablist" aria-label="Kategori Menu Co-Ass">
        ${HOME_TABS.map(t => `<button type="button" role="tab" aria-selected="${activeTabId === t.id ? 'true' : 'false'}" class="coass-home-tab ${activeTabId === t.id ? 'active' : ''}" data-coass-act="home-tab" data-tab="${esc(t.id)}">
          <img class="duo-ico" src="assets/icons/duo/${esc(t.icon)}.svg" alt="" width="22" height="22">
          <span>${esc(t.label)}</span>
        </button>`).join('')}
      </div>`}

      ${workspaceHtml}

      <footer class="coass-home-footer">
        <span>Alat bantu belajar di bawah supervisi DPJP · Jangan menulis identitas pasien (Nama/No. RM/NIK)</span>
      </footer>
    `;
  }

  const HSCROLL_SEL = '.coass-subnav, .coass-seg-tabs, .coass-room-tabs, .coass-table-wrap';
  let lastRenderedView = '';

  /* ── Main Render ────────────────────────────────────────────────────── */
  function render() {
    const host = document.getElementById('coassHost');
    if (!host) return;
    const sameView = lastRenderedView === state.view;
    const prevHScrolls = sameView
      ? Array.from(host.querySelectorAll(HSCROLL_SEL)).map(el => el.scrollLeft)
      : [];
    lastRenderedView = state.view;
    window.CLINED_COASS_ACTIVE_VIEW = state.view;
    window.CLINED_ONLINE_GUARD?.refreshForMode?.();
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
      jagaSwaps: state.jagaSwaps,
      aplusGuide: state.aplusGuide,
      aplusDpjp: state.aplusDpjp,
      lapjagEntries: state.lapjagEntries,
      staseTasks: state.staseTasks,
      poliRoster: state.poliRoster,
      poliConflicts: state.poliConflicts,
      clinicalPearls: state.clinicalPearls,
      coassRotations: state.coassRotations,
      skdiLogs: state.skdiLogs
    };

    const syncCls = !state.syncStatus.online
      ? 'is-offline'
      : (state.syncStatus.pendingCount > 0 ? 'is-pending' : '');
    const showSyncPill = !state.syncStatus.online || state.syncStatus.pendingCount > 0;

    let contentHtml = '';
    if (state.view === 'home') {
      contentHtml = renderCoassHome(room, syncCls);
    } else {
      const isRoomHub = ['aplus', 'referat', 'handover', 'mod10', 'radar', 'rooms'].includes(state.view);
      const inActiveRoom = isRoomHub && Boolean(room);
      const roomTabs = [
        ['aplus', 'Aplusan'],
        ['referat', 'Arsip'],
        ['handover', 'LAPJAG'],
        ['mod10', 'Jadwal'],
        ['radar', 'Radar'],
        ['rooms', 'Anggota']
      ];
      let modHtml = '';
      if (state.view === 'rooms-list' || (isRoomHub && !room && state.view !== 'aplus')) {
        modHtml = renderRoomList();
      } else if (state.view === 'aplus') modHtml = rotUI()?.renderAplusanView(ctx) || '';
      else if (state.view === 'tasks') modHtml = rotUI()?.renderTasksView(ctx) || '';
      else if (state.view === 'drill') modHtml = rotUI()?.renderFlashDrillView() || '';
      else if (state.view === 'code-cards') modHtml = bedUI()?.renderCodeCardsView?.() || '';
      else if (state.view === 'lab-interp') modHtml = bedUI()?.renderLabInterpreterView?.() || '';
      else if (state.view === 'dx-reader') modHtml = dxUI()?.renderView?.() || '';
      else if (state.view === 'status-gen') modHtml = sgUI()?.renderView?.(ctx) || '';
      else if (state.view === 'resep-buku') modHtml = rxUI()?.renderView?.() || '';
      else if (state.view === 'ward-visite') modHtml = wardUI()?.renderWardVisiteView?.() || '';
      else if (state.view === 'iv-guide') modHtml = wardUI()?.renderIvGuideView?.() || '';
      else if (state.view === 'skills-log') modHtml = wardUI()?.renderSkillsLogView?.() || '';
      else if (state.view === 'spot-atlas') modHtml = vpUI()?.renderSpotAtlasView?.() || '';
      else if (state.view === 'ukmppd-planner') {
        lrnUI()?.ensureBankLoaded?.(render);
        modHtml = vpUI()?.renderUkmppdPlannerView?.(ctx) || '';
      }
      else if (state.view === 'ecg-guide') modHtml = ecgGuideUI()?.renderView?.() || '';
      else if (state.view === 'slide-decks') modHtml = slidesUI()?.renderView?.() || '';
      else if (state.view === 'auscultation') modHtml = auscUI()?.renderPanel?.() || '';
      else if (state.view === 'exam-atlas') modHtml = bedUI()?.renderExamAtlasView?.() || '';
      else if (state.view === 'pearls') modHtml = lrnUI()?.renderPearlsView?.(ctx) || '';
      else if (state.view === 'ukmppd') {
        lrnUI()?.ensureBankLoaded?.(render);
        modHtml = lrnUI()?.renderUkmppdBridgeView?.(ctx) || '';
      }
      else if (state.view === 'roadmap') modHtml = lrnUI()?.renderRoadmapView?.(ctx) || '';
      else if (state.view === 'mod06') modHtml = renderMod06();
      else if (state.view === 'mod08') modHtml = renderMod08();
      else if (state.view === 'rooms') modHtml = renderGroupRooms();
      else if (state.view === 'handover') modHtml = rotUI()?.renderLapjagPanel?.(ctx, renderGroupHandover()) || renderGroupHandover();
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
      const VIEW_TITLES = {
        'resep-buku': 'Buku Saku Resep 4A',
        'iv-guide': 'Oplos Obat IV & Y-Site',
        'ward-visite': 'Visite & Balance Cairan',
        'skills-log': 'Keterampilan SKDI & Alat',
        'spot-atlas': 'Atlas Visual Spot-Dx',
        'ukmppd-planner': 'Planner UKMPPD H-90',
        'ecg-guide': 'Belajar EKG dari Nol',
        'slide-decks': 'Slide Master UKMPPD',
        'dx-reader': 'Baca Penunjang (Jaga)',
        'status-gen': 'Status Pasien & Ujian',
        'mod06': 'Kalkulator Jaga',
        'code-cards': 'Code Cards IGD',
        'lab-interp': 'Lab & AGD',
        'auscultation': 'Auskultasi Audio',
        'ukmppd': 'Bank Soal UKMPPD',
        'guidelines': 'Guideline Resmi',
        'mod09': 'Panduan Kasus & KIE',
        'exam-atlas': 'PF-Guide & 12 CN',
        'pearls': 'Clinical Pearls',
        'mod08': 'Logbook SKDI 2026',
        'tasks': 'Tugas & PR Stase',
        'roadmap': 'Peta 19 Stase',
        'mod11': 'Simulasi OSCE',
        'mod04': 'Alur DDx',
        'mod01': 'Konsul SBAR',
        'mod02': 'Latihan Resep BPJS',
        'mod03': 'Kuis Penunjang',
        'mod07': 'Bedah Jurnal',
        'drill': 'Flash-Drill'
      };
      const QUICK_JAGA_VIEWS = [
        ['resep-buku', 'Resep 4A'],
        ['iv-guide', 'Obat IV'],
        ['ward-visite', 'Visite/IWL'],
        ['dx-reader', 'Penunjang'],
        ['status-gen', 'Status'],
        ['mod06', 'Kalkulator'],
        ['code-cards', 'Code Blue'],
        ['lab-interp', 'Lab & AGD'],
        ['auscultation', 'Auskultasi'],
        ['exam-atlas', 'PF-Guide'],
        ['mod04', 'Alur DDx'],
        ['normal-values', 'Nilai Normal']
      ];
      const showQuickJaga = !inActiveRoom && QUICK_JAGA_VIEWS.some(([v]) => v === state.view);
      const curTitle = VIEW_TITLES[state.view] || '';
      contentHtml = `
        <div class="coass-subpage-bar">
          <div class="coass-row-actions">
            ${inActiveRoom
              ? `<button type="button" class="coass-back-btn" data-coass-act="go" data-view="rooms-list">‹ Daftar Room</button>
                 <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="home">Beranda</button>`
              : `<button type="button" class="coass-back-btn" data-coass-act="go" data-view="home">‹ Beranda</button>${curTitle ? `<span class="coass-subpage-title">${esc(curTitle)}</span>` : ''}`}
          </div>
          <div class="coass-row-actions">
            ${showSyncPill ? `<span class="coass-sync-badge ${syncCls}" id="coassSyncBadge">● ${esc(state.syncStatus.label)}</span>` : ''}
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sync-now" title="Sinkronkan data">↻ Sync</button>
          </div>
        </div>
        ${showQuickJaga ? `<nav class="coass-quick-switch" aria-label="Pindah cepat alat jaga IGD">${QUICK_JAGA_VIEWS.map(([v, lbl]) => `<button type="button" class="coass-qs-btn ${state.view === v ? 'active' : ''}" data-coass-act="go" data-view="${v}">${lbl}</button>`).join('')}</nav>` : ''}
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

    // Bind interactive signature drawing pad when modal is open in Draw mode
    const sigCv = host.querySelector('#coassSigCanvas');
    if (sigCv) {
      const ctx2d = sigCv.getContext('2d');
      if (ctx2d) {
        ctx2d.strokeStyle = '#15202b';
        ctx2d.lineWidth = 2.4;
        ctx2d.lineCap = 'round';
        ctx2d.lineJoin = 'round';
        const existingSig = state.sigImgCleared ? '' : (state.sigImgDraft || state.me?.coassSignatureImg || '');
        if (existingSig) {
          const im = new Image();
          im.onload = () => { try { ctx2d.drawImage(im, 0, 0, sigCv.width, sigCv.height); } catch {} };
          im.src = existingSig;
        }
        let drawing = false;
        const pt = ev => {
          const rect = sigCv.getBoundingClientRect();
          const sx = sigCv.width / Math.max(1, rect.width);
          const sy = sigCv.height / Math.max(1, rect.height);
          return { x: (ev.clientX - rect.left) * sx, y: (ev.clientY - rect.top) * sy };
        };
        sigCv.addEventListener('pointerdown', ev => {
          ev.preventDefault();
          drawing = true;
          try { sigCv.setPointerCapture(ev.pointerId); } catch {}
          const p = pt(ev);
          ctx2d.beginPath();
          ctx2d.moveTo(p.x, p.y);
          ctx2d.lineTo(p.x + 0.1, p.y + 0.1);
          ctx2d.stroke();
        });
        sigCv.addEventListener('pointermove', ev => {
          if (!drawing) return;
          ev.preventDefault();
          const p = pt(ev);
          ctx2d.lineTo(p.x, p.y);
          ctx2d.stroke();
        });
        const endDraw = () => {
          if (!drawing) return;
          drawing = false;
          try {
            state.sigImgDraft = sigCv.toDataURL('image/png');
            state.sigImgCleared = false;
          } catch {}
        };
        sigCv.addEventListener('pointerup', endDraw);
        sigCv.addEventListener('pointercancel', endDraw);
      }
    }

    // Restore horizontal scroll positions & keep active pill/tab cleanly visible (never clipped)
    const nextHScrolls = host.querySelectorAll(HSCROLL_SEL);
    nextHScrolls.forEach((el, idx) => {
      if (sameView && idx < prevHScrolls.length) {
        el.scrollLeft = prevHScrolls[idx];
      }
      const actEl = el.querySelector('.active');
      if (actEl && el.scrollWidth > el.clientWidth + 2) {
        const left = actEl.offsetLeft;
        const right = left + actEl.offsetWidth;
        const pad = 12;
        if (left < el.scrollLeft + pad) {
          el.scrollLeft = Math.max(0, left - pad);
        } else if (right > el.scrollLeft + el.clientWidth - pad) {
          el.scrollLeft = Math.max(0, right - el.clientWidth + pad);
        }
      }
    });
  }

  /* ── Delegated Event Handlers (Zero Inline Handlers + Anti-Double-Submit) ─ */
  let actionBusy = false;
  function bindEvents() {
    const host = document.getElementById('coassHost');
    if (!host || host.dataset.coassBound === '1') return;
    host.dataset.coassBound = '1';

    host.addEventListener('click', async e => {
      if (e.target.classList?.contains('coass-modal-backdrop')) {
        if (e.target.id === 'coassVerifyModal') { state.showVerifyModal = false; render(); return; }
        if (e.target.id === 'coassRoomModal') { state.roomModal = null; state.roomModalHint = ''; render(); return; }
        if (e.target.id === 'coassSwapModal') { state.swapDraft = null; render(); return; }
      }
      const btn = e.target.closest('[data-coass-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.coassAct;

      if (clinicalUI()?.handleClinicalAction(act, btn, render)) return;
      if (rotUI()?.handleAction(act, btn, render)) return;
      if (bedUI()?.handleAction(act, btn, render)) return;
      if (lrnUI()?.handleAction(act, btn, render)) return;
      if (auscUI()?.handleAction(act, btn, render)) return;
      if (calcUI()?.handleAction?.(act, btn, render)) return;
      if (dxUI()?.handleAction?.(act, btn, render)) return;
      if (sgUI()?.handleAction?.(act, btn, render, { me: state.me, activeHospital: activeHospital(), activeRoom: activeRoom() })) return;
      if (rxUI()?.handleAction?.(act, btn, render)) return;
      if (wardUI()?.handleAction?.(act, btn, render)) return;
      if (vpUI()?.handleAction?.(act, btn, render, v => { state.view = v; window.scrollTo(0, 0); render(); })) return;
      if (ecgGuideUI()?.handleAction?.(act, btn, render)) return;
      if (slidesUI()?.handleAction?.(act, btn, render)) return;

      if (act === 'rot-reset-one') {
        const dept = String(btn.dataset.dept || '').trim();
        const rawDept = String(btn.dataset.rawDept || dept).trim();
        if (!dept) return;
        if (typeof window.confirm === 'function' && !window.confirm(`Reset status, RS, jadwal ujian, & refleksi untuk stase "${dept}"?`)) return;
        try {
          await store().apiFetch(`/api/coass/rotations?department=${encodeURIComponent(rawDept)}`, { method: 'DELETE' });
          if (rawDept !== dept) {
            await store().apiFetch(`/api/coass/rotations?department=${encodeURIComponent(dept)}`, { method: 'DELETE' }).catch(() => {});
          }
          state.coassRotations = (state.coassRotations || []).filter(r => normDept(r.department) !== normDept(dept));
          lrnUI()?.closeForm?.('rot');
          window.showToast?.(`Rotasi stase ${dept} berhasil direset!`);
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }

      if (act === 'rot-reset-all') {
        if (typeof window.confirm === 'function' && !window.confirm('Reset SEMUA jadwal, status lulus, & refleksi pada Peta 19 Stase? Tindakan ini tidak bisa dibatalkan.')) return;
        try {
          await store().apiFetch('/api/coass/rotations', { method: 'DELETE' });
          state.coassRotations = [];
          lrnUI()?.closeForm?.('rot');
          window.showToast?.('Semua rotasi 19 stase berhasil direset!');
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }

      if (act === 'lrn-lapjag-doc') {
        const entry = state.lapjagEntries.find(x => String(x.id) === String(btn.dataset.id));
        if (entry) lrnUI()?.downloadStatusDoc?.(entry, { me: state.me, activeHospital: activeHospital() });
        return;
      }

      if (act === 'rot-lapjag-copy') {
        const entry = state.lapjagEntries.find(x => String(x.id) === String(btn.dataset.id));
        if (entry) {
          const s = entry.subjective_json || {}, o = entry.objective_json || {}, a = entry.assessment_json || {}, p = entry.planning_json || {};
          const txt = `[LAPJAG ${entry.department} · ${entry.university_tag} · ${String(entry.entry_date || '').slice(0, 10)}]\nPasien: ${entry.patient_code}\nS: ${s.rps || '-'}${s.rpd ? `\nRPD/RPK: ${s.rpd}` : ''}\nO: ${o.ms1 || o.main || '-'}${o.ms2 ? `\n${o.ms2}` : ''}\nA: ${entry.template_type === 'psikiatri' ? `Aksis I: ${a.aksis1 || '-'} | Aksis II/III: ${a.aksis23 || '-'} | Aksis IV/V: ${a.aksis45 || '-'}` : (a.main || '-')}\nP: ${p.pharm || '-'}${p.nonpharm ? `\nNon-Farmako: ${p.nonpharm}` : ''}`;
          copyTextSafe(txt, 'Format LAPJAG rapi disalin ke clipboard!');
        }
        return;
      }

      if (act === 'home-tab') {
        state.homeTab = btn.dataset.tab || 'jaga';
        render();
        return;
      }
      if (act === 'home-search-clear') {
        state.homeSearch = '';
        render();
        return;
      }
      if (act === 'home-search-kb') {
        const q = String(state.homeSearch || '').trim();
        clinicalUI()?.setKhQuery?.(q);
        state.view = 'mod09';
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'home-jump-item') {
        const kind = String(btn.dataset.kind || '');
        const id = String(btn.dataset.id || '');
        auscUI()?.stop?.();
        lrnUI()?.stopTimers?.();
        if (kind === 'resep') {
          rxUI()?.focusRecipe?.(id);
          state.view = 'resep-buku';
        } else if (kind === 'iv') {
          wardUI()?.focusIvDrug?.(id);
          state.view = 'iv-guide';
        } else if (kind === 'calc') {
          state.copilotTab = 'calc';
          state.calcTab = id || null;
          state.calcOut = '';
          state.view = 'mod06';
        } else if (kind === 'code') {
          bedUI()?.focusCodeCard?.(id);
          state.view = 'code-cards';
        } else if (kind === 'ecg') {
          ecgGuideUI()?.focusPattern?.(id);
          state.view = 'ecg-guide';
        } else if (kind === 'slide-deck') {
          slidesUI()?.focusDeck?.(id);
          state.view = 'slide-decks';
        } else if (kind === 'spot') {
          vpUI()?.focusSpotCase?.(id);
          state.view = 'spot-atlas';
        } else if (kind === 'skill') {
          wardUI()?.focusSkill?.(id);
          state.view = 'skills-log';
        } else if (kind === 'ausc') {
          auscUI()?.focusSound?.(id);
          state.view = 'auscultation';
        } else if (kind === 'normval') {
          if (typeof window.openNormalValues === 'function') window.openNormalValues();
          else {
            const m = document.getElementById('normalValuesModal');
            if (m) { m.hidden = false; window.CLINED_EXAM_TOOLKIT?.onNormalValuesOpen?.(); }
          }
          const nvSearch = document.getElementById('nvSearchInput');
          if (nvSearch && id) {
            nvSearch.value = id;
            nvSearch.dispatchEvent(new Event('input', { bubbles: true }));
          }
          return;
        } else if (kind === 'topic') {
          clinicalUI()?.setKhQuery?.(id);
          state.view = 'mod09';
        } else if (kind === 'pf') {
          bedUI()?.focusPfQuery?.(id);
          state.view = 'exam-atlas';
        } else if (kind === 'ddx') {
          clinicalUI()?.focusDdx?.(id);
          state.view = 'mod04';
        } else if (kind === 'guideline') {
          clinicalUI()?.setGlQuery?.(id);
          state.view = 'guidelines';
        } else if (kind === 'osce') {
          clinicalUI()?.focusOsce?.(id);
          state.view = 'mod11';
        }
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'coass-jump-stase') {
        auscUI()?.stop?.();
        lrnUI()?.stopTimers?.();
        const target = btn.dataset.target || 'mod09';
        const dept = normDept(btn.dataset.dept || 'ALL');
        if (target === 'mod09') {
          clinicalUI()?.setKhDept?.(dept);
          state.view = 'mod09';
        } else if (target === 'guidelines') {
          clinicalUI()?.setGlDept?.(dept);
          state.view = 'guidelines';
        } else if (target === 'drill') {
          rotUI()?.setDrillDept?.(dept);
          state.view = 'drill';
        } else if (target === 'ukmppd') {
          state.view = 'ukmppd';
          lrnUI()?.openUkmppdForDept?.(dept, render);
        } else {
          state.view = target;
        }
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'pulse-daily-uk') {
        auscUI()?.stop?.();
        state.view = 'ukmppd';
        lrnUI()?.ensureBankLoaded?.(() => render());
        lrnUI()?.startUkmppdSession?.({ dept: 'ALL', filter: 'todo', count: 10, shuffle: true, mode: 'study', label: 'Latihan Harian · 10 Soal Acak', rerender: render });
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'pulse-due-uk') {
        auscUI()?.stop?.();
        state.view = 'ukmppd';
        lrnUI()?.ensureBankLoaded?.(() => render());
        lrnUI()?.startUkmppdSession?.({ dept: 'ALL', filter: 'due', count: 0, shuffle: true, mode: 'study', label: 'Wajib Ulang Hari Ini (Spaced Repetition)', rerender: render });
        render();
        window.scrollTo(0, 0);
        return;
      }
      if (act === 'pulse-wrong-uk') {
        auscUI()?.stop?.();
        state.view = 'ukmppd';
        lrnUI()?.ensureBankLoaded?.(() => render());
        lrnUI()?.startUkmppdSession?.({ dept: 'ALL', filter: 'wrong', count: 0, shuffle: true, mode: 'study', label: 'Ulangi Soal Salah', rerender: render });
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'go') {
        if (btn.dataset.view === 'normal-values') {
          if (typeof window.openNormalValues === 'function') window.openNormalValues();
          else {
            const m = document.getElementById('normalValuesModal');
            if (m) { m.hidden = false; window.CLINED_EXAM_TOOLKIT?.onNormalValuesOpen?.(); }
          }
          return;
        }
        auscUI()?.stop?.();
        lrnUI()?.stopTimers?.();
        state.view = btn.dataset.view || 'home';
        if (state.view === 'ukmppd') lrnUI()?.openUkmppdLobby?.();
        if (state.view === 'mod06') {
          state.copilotTab = 'calc';
          state.calcTab = null;
          state.calcOut = '';
        }
        window.scrollTo(0, 0);
        render();
        if (state.view === 'rooms-list') refreshDirectoryRooms().then(() => render());
        return;
      }
      if (act === 'copilot-tab') {
        if (btn.dataset.tab !== 'ausc') auscUI()?.stop?.();
        if (btn.dataset.tab === 'calc' && state.copilotTab === 'calc') {
          state.calcTab = null;
          state.calcOut = '';
        }
        state.copilotTab = btn.dataset.tab;
        render();
        return;
      }
      if (act === 'calc-tab') {
        state.calcTab = btn.dataset.tab || null;
        state.calcOut = '';
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'calc-back') {
        state.calcTab = null;
        state.calcOut = '';
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'calc-cat') {
        state.calcCat = btn.dataset.cat || 'all';
        render();
        return;
      }
      if (act === 'calc-search-clear') {
        state.calcSearch = '';
        state.calcCat = 'all';
        render();
        return;
      }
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
        state.skdiCatalogDept = normDept(btn.dataset.dept || 'Ilmu Penyakit Dalam');
        state.skdiCatalogQuery = '';
        render();
        return;
      }
      if (act === 'skdi-quick-log') {
        state.skdiFormPreset = {
          dept: normDept(btn.dataset.dept || 'Ilmu Penyakit Dalam'),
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
        if (state.roomModal === 'join') refreshDirectoryRooms().then(() => render());
        return;
      }
      if (act === 'room-list-tab') {
        state.roomListTab = btn.dataset.tab === 'mine' ? 'mine' : 'all';
        render();
        return;
      }
      if (act === 'room-list-reset') {
        state.roomListHospitalFilter = 'all';
        state.roomListDeptFilter = 'ALL';
        state.roomListQuery = '';
        render();
        return;
      }
      if (act === 'room-list-refresh') {
        refreshDirectoryRooms().then(() => {
          window.showToast?.(`Daftar room diperbarui (${state.directoryRooms.length} room).`);
          render();
        });
        return;
      }
      if (act === 'room-join-direct') {
        const roomId = btn.dataset.id;
        const code = btn.dataset.code || '';
        try {
          const res = await store().apiFetch('/api/coass/rooms/join', {
            method: 'POST',
            body: code ? { inviteCode: code } : { roomId }
          });
          state.roomModal = null;
          state.roomModalHint = '';
          if (res?.room?.id) state.activeRoomId = res.room.id;
          state.view = 'referat';
          await loadCore();
          window.showToast?.(res?.message || 'Berhasil bergabung ke Room!');
          render();
        } catch (err) {
          window.showToast?.(err?.message || 'Gagal bergabung ke Room.');
        }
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
      if (act === 'toggle-id-compact') {
        state.idCompact = !state.idCompact;
        try { localStorage.setItem('clined_coass_id_compact_v1', state.idCompact ? '1' : '0'); } catch {}
        render();
        return;
      }
      if (act === 'open-verify') {
        state.photoDraft = null;
        state.photoDraftCleared = false;
        state.photoFilterDraft = normCardFilter(state.me?.coassPhotoFilter || 'dmv');
        state.sigImgDraft = null;
        state.sigImgCleared = false;
        state.sigModeDraft = state.me?.coassSignatureImg ? 'draw' : 'text';
        state.showVerifyModal = true;
        render();
        return;
      }
      if (act === 'close-verify') {
        state.showVerifyModal = false;
        state.photoDraft = null;
        state.photoDraftCleared = false;
        state.photoFilterDraft = null;
        state.sigModeDraft = null;
        state.sigImgDraft = null;
        state.sigImgCleared = false;
        render();
        return;
      }
      if (act === 'set-sig-mode') {
        const mode = btn.dataset.mode === 'draw' ? 'draw' : 'text';
        state.sigModeDraft = mode;
        if (mode === 'text') {
          state.sigImgDraft = null;
          state.sigImgCleared = true;
        } else {
          state.sigImgCleared = false;
        }
        render();
        return;
      }
      if (act === 'clear-sig-pad') {
        state.sigImgDraft = null;
        state.sigImgCleared = true;
        const cv = document.getElementById('coassSigCanvas');
        if (cv) {
          const ctx = cv.getContext('2d');
          ctx?.clearRect(0, 0, cv.width, cv.height);
        }
        return;
      }
      if (act === 'set-photo-filter') {
        state.photoFilterDraft = normCardFilter(btn.dataset.filter);
        render();
        return;
      }
      if (act === 'clear-id-photo') {
        state.photoDraft = null;
        state.photoDraftCleared = true;
        render();
        return;
      }
      if (act === 'open-char-studio') {
        state.showVerifyModal = false;
        render();
        window.ClinedCharacterStudio?.open?.('skins');
        return;
      }
      if (act === 'close-swap') { state.swapDraft = null; render(); return; }
      if (act === 'switch-preklinik') { window.CLINED_COASS?.setMode('preklinik'); return; }
      if (act === 'soap-copy') {
        const d = state.soapDraft;
        const txt = `[${d.bed || 'Bed ?'}]\nS: ${d.s}\nO: ${d.o}\nA: ${d.a}\nP: ${d.p}`;
        copyTextSafe(txt, 'SOAP Zero-Patient-ID disalin!');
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
      if (act === 'open-rot-edit') {
        const dept = btn.dataset.dept || activeRoom()?.department || '';
        lrnUI()?.openRotEditor?.(dept);
        state.view = 'roadmap';
        window.scrollTo(0, 0);
        render();
        return;
      }
      if (act === 'room-copy-code') {
        copyTextSafe(btn.dataset.code || '', 'Kode Room disalin!');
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
        if (act === 'set-access-mode') {
          const mode = String(btn.dataset.mode || 'admin');
          const res = await store().apiFetch('/api/coass/access', { method: 'PATCH', body: { mode } });
          if (res?.mode) {
            state.coassAccessMode = res.mode;
            window.CLINED_COASS_ACCESS?.setModeLocal?.(res.mode);
          }
          window.showToast?.(res?.message || 'Kontrol akses Mode Co-Ass diperbarui!');
          render();
        } else if (act === 'sync-now') {
          await store()?.syncAll();
          await loadCore();
          window.showToast?.('Sinkronisasi Co-Ass selesai!');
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
          window.showToast?.('Dipindahkan ke Sampah (dapat dipulihkan 30 hari).');
          render();
        } else if (act === 'skdi-restore') {
          await store()?.softDeleteSkdiLocal(btn.dataset.id, true);
          state.skdiLogs = await store().getAll('skdi_logs');
          window.showToast?.('Catatan logbook dipulihkan.');
          render();
        } else if (act === 'skdi-hard-delete') {
          await store()?.hardDeleteSkdiLocal(btn.dataset.id);
          state.skdiLogs = await store().getAll('skdi_logs');
          window.showToast?.('Catatan dihapus permanen.');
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
          window.showToast?.('Room Stase berhasil dihapus.');
          await loadCore();
          render();
        } else if (act === 'room-leave') {
          await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(btn.dataset.id)}/leave`, { method: 'POST' });
          state.activeRoomId = null;
          state.view = 'rooms-list';
          window.showToast?.('Kamu keluar dari Room Stase.');
          await loadCore();
          render();
        } else if (act === 'member-remove') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(r.id)}/members/${encodeURIComponent(btn.dataset.uid)}`, { method: 'DELETE' });
            window.showToast?.('Anggota dikeluarkan dari Room.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'member-vouch') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(r.id)}/vouch`, { method: 'POST', body: { userId: btn.dataset.uid } });
            window.showToast?.('Anggota berhasil di-vouch sebagai Co-Ass!');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'member-role') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/rooms/${encodeURIComponent(r.id)}/role`, { method: 'PATCH', body: { userId: btn.dataset.uid, role: btn.dataset.role } });
            window.showToast?.('Peran anggota diperbarui!');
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
            window.showToast?.('Catatan operan dipindah ke Sampah.');
            render();
          }
        } else if (act === 'handover-restore') {
          const r = activeRoom();
          if (r) {
            await store().softDeleteHandoverLocal(r.id, btn.dataset.id, true);
            state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
            window.showToast?.('Catatan operan dipulihkan.');
            render();
          }
        } else if (act === 'handover-hard-delete') {
          const r = activeRoom();
          if (r) {
            await store().hardDeleteHandoverLocal(r.id, btn.dataset.id);
            state.handovers = (await store().getAll('handover_notes')).filter(x => String(x.room_id) === String(r.id));
            window.showToast?.('Catatan operan dihapus permanen.');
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
            window.showToast?.('Disalin 1-klik ke Logbook SKDI!');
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
          window.showToast?.('Catatan protap dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'appraise-delete') {
          await store().apiFetch(`/api/coass/appraise/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Catatan bedah jurnal dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'examiner-delete') {
          await store().apiFetch(`/api/coass/examiner-qa/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Pertanyaan penguji dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'referat-delete') {
          await store().apiFetch(`/api/coass/referat/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('File Referat dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'referat-request') {
          const r = activeRoom();
          if (!r) { window.showToast?.('Pilih Room Stase terlebih dahulu.'); }
          else {
            await store().apiFetch('/api/coass/referat/request', { method: 'POST', body: { referatId: btn.dataset.id, requesterRoomId: r.id } });
            window.showToast?.('Permintaan akses dikirim ke Chief/Co-Chief!');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'referat-decide') {
          await store().apiFetch(`/api/coass/referat/request/${encodeURIComponent(btn.dataset.id)}`, { method: 'PATCH', body: { status: btn.dataset.decision } });
          window.showToast?.('Status akses Referat diperbarui!');
          await loadRoomScoped();
          render();
        } else if (act === 'radar-claim') {
          await store().apiFetch('/api/coass/radar', { method: 'PATCH', body: { id: btn.dataset.id, status: btn.dataset.status } });
          window.showToast?.(btn.dataset.status === 'claimed' ? 'Kasus berhasil diklaim!' : 'Radar kasus ditutup.');
          await loadRoomScoped();
          render();
        } else if (act === 'radar-delete') {
          await store().apiFetch(`/api/coass/radar/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Radar kasus dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'jaga-holiday-del') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch('/api/coass/jaga/holidays', { method: 'POST', body: { roomId: r.id, holidayDate: btn.dataset.date, remove: true } });
            window.showToast?.('Tanggal merah dihapus.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'jaga-clear') {
          const r = activeRoom();
          if (r) {
            await store().apiFetch(`/api/coass/jaga?roomId=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
            window.showToast?.('Jadwal yang belum terkunci berhasil direset.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'jaga-swap-decide') {
          await store().apiFetch(`/api/coass/jaga/swap/${encodeURIComponent(btn.dataset.id)}`, { method: 'PATCH', body: { status: btn.dataset.decision } });
          window.showToast?.('Status tukar jaga diperbarui!');
          await loadRoomScoped();
          render();
        } else if (act === 'rot-dpjp-del') {
          await store().apiFetch(`/api/coass/aplus/dpjp/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Profil DPJP dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'rot-dpjp-to-tasks') {
          const p = state.aplusDpjp.find(x => String(x.id) === String(btn.dataset.id));
          if (p) {
            const dept = normDept(activeRoom()?.department || p.department || 'Ilmu Kedokteran Jiwa');
            const rTasks = Array.isArray(p.required_tasks) ? p.required_tasks : [];
            const items = [
              { taskType: 'kenalan_dpjp', title: `Kenalan & minta arahan ${p.doctor_name}`, dpjpName: p.doctor_name, weekTarget: 1, notes: p.poli_schedule || '' },
              ...rTasks.map((t, idx) => ({
                taskType: t.toLowerCase().includes('referat') ? 'referat' : (t.toLowerCase().includes('kasus') ? 'lapkas' : (t.toLowerCase().includes('jurnal') ? 'jurding' : (t.toLowerCase().includes('refresh') ? 'refreshing' : (t.toLowerCase().includes('mini') ? 'minicase' : 'dt')))),
                title: `${t} — ${p.doctor_name}`,
                dpjpName: p.doctor_name,
                weekTarget: Math.min(4, 1 + Math.floor(idx / 2)),
                notes: p.submission_format || ''
              }))
            ];
            await store().apiFetch('/api/coass/tasks', { method: 'POST', body: { roomId: activeRoom()?.id || null, department: dept, items } });
            window.showToast?.(`${items.length} tugas dari ${p.doctor_name} masuk ke Tugas Stase!`);
            await loadRoomScoped();
            render();
          }
        } else if (act === 'rot-lapjag-del') {
          await store().apiFetch(`/api/coass/lapjag/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Catatan LAPJAG dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'rot-lapjag-to-skdi') {
          const entry = state.lapjagEntries.find(x => String(x.id) === String(btn.dataset.id));
          if (entry) {
            const a = entry.assessment_json || {};
            const diag = entry.template_type === 'psikiatri' ? (a.aksis1 || 'Kasus Psikiatri') : (a.main || 'Kasus Jaga');
            await store().saveSkdiLocal({
              skdi_code: 'CASE-LAPJAG',
              skill_name: `LAPJAG: ${diag.slice(0, 70)}`,
              entry_type: 'case',
              department: normDept(entry.department || activeRoom()?.department || 'Ilmu Penyakit Dalam'),
              hospital_id: entry.hospital_id || activeHospital()?.id || null,
              participation_level: 'assist',
              unit_location: 'IGD',
              technical_notes: `${entry.patient_code} · ${diag}`.slice(0, 200)
            });
            state.skdiLogs = await store().getAll('skdi_logs');
            window.showToast?.('Kasus LAPJAG disalin ke Logbook SKDI!');
          }
        } else if (act === 'rot-task-preset') {
          const r = activeRoom();
          const dept = normDept(r?.department || 'Ilmu Kedokteran Jiwa');
          const items = [
            { taskType: 'kenalan_dpjp', title: 'Kenalan DPJP Pembimbing & minta arahan tugas', weekTarget: 1 },
            { taskType: 'refreshing', title: 'Ajukan judul & presentasi Refreshing', weekTarget: 1 },
            { taskType: 'jurding', title: 'Ajukan 3 jurnal untuk ACC Journal Reading', weekTarget: 2 },
            { taskType: 'referat', title: 'Ajukan 2 judul & presentasi Referat', weekTarget: 2 },
            { taskType: 'lapkas', title: 'Ambil pasien & susun Laporan Kasus', weekTarget: 3 },
            { taskType: 'pjj', title: 'Bimbingan & tugas PJJ Kampus', weekTarget: 3 },
            { taskType: 'logbook_ttd', title: 'Lengkapi catatan pasien & minta TTD Logbook', weekTarget: 4 },
            { taskType: 'berkas_ujian', title: 'Siapkan Status Ujian 2 rangkap + Map + Lembar Penilaian', weekTarget: 4 }
          ];
          await store().apiFetch('/api/coass/tasks', { method: 'POST', body: { roomId: r?.id || null, department: dept, items } });
          window.showToast?.('Paket checklist 4 minggu + berkas ujian dibuat!');
          await loadRoomScoped();
          render();
        } else if (act === 'rot-task-status') {
          await store().apiFetch(`/api/coass/tasks/${encodeURIComponent(btn.dataset.id)}`, { method: 'PATCH', body: { status: btn.dataset.status } });
          await loadRoomScoped();
          render();
        } else if (act === 'rot-task-del') {
          await store().apiFetch(`/api/coass/tasks/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Tugas dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'lrn-pearl-review') {
          const ok = btn.dataset.ok !== '0';
          const res = await store().apiFetch(`/api/coass/pearls/${encodeURIComponent(btn.dataset.id)}/review`, { method: 'POST', body: { remembered: ok } });
          window.showToast?.(ok ? `Mantap! Dijadwalkan review ulang H+${res?.intervalDays || 7}.` : 'Siap! Dijadwalkan ulang besok.');
          await loadRoomScoped();
          render();
        } else if (act === 'lrn-pearl-del') {
          await store().apiFetch(`/api/coass/pearls/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          window.showToast?.('Clinical pearl dihapus.');
          await loadRoomScoped();
          render();
        } else if (act === 'lrn-uk-to-pearl') {
          const q = lrnUI()?.findQuestionById?.(btn.dataset.qid);
          if (q) {
            const topic = (q.kw ? `${q.kw}` : q.q).slice(0, 120);
            const ansTxt = q.opts?.[q.ans] ? `Kunci: ${q.opts[q.ans]}. ` : '';
            const pearlText = `${ansTxt}${q.exp || ''}`.slice(0, 750);
            await store().apiFetch('/api/coass/pearls', {
              method: 'POST',
              body: {
                department: normDept(q.dept || 'Ilmu Penyakit Dalam'),
                dpjpName: q.ref ? `UKMPPD · ${String(q.ref).slice(0, 50)}` : 'Bank Soal UKMPPD',
                caseTopic: topic,
                pearlText
              }
            });
            lrnUI()?.markPearlSaved?.(q.id);
            window.showToast?.('Tersimpan ke Clinical Pearls! Review otomatis H+3.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'drill-to-pearl') {
          const d = clinicalUI()?.findPenunjangById?.(btn.dataset.id);
          if (d) {
            const ansTxt = d.options?.[d.answer] ? `Jawaban: ${d.options[d.answer]}. ` : '';
            const deptMap = { EKG: 'Ilmu Penyakit Dalam', AGD: 'Ilmu Penyakit Dalam', LAB: 'Ilmu Penyakit Dalam', RADIOLOGI: 'Ilmu Radiologi' };
            await store().apiFetch('/api/coass/pearls', {
              method: 'POST',
              body: {
                department: deptMap[d.type] || 'Ilmu Penyakit Dalam',
                dpjpName: `Kuis Penunjang (${d.type})`,
                caseTopic: String(d.title || 'Kasus Penunjang').slice(0, 120),
                pearlText: `${ansTxt}${d.explanation || ''}`.slice(0, 750)
              }
            });
            clinicalUI()?.markDrillPearlSaved?.(d.id);
            window.showToast?.('Tersimpan ke Clinical Pearls! Review otomatis H+3.');
            await loadRoomScoped();
            render();
          }
        } else if (act === 'kh-to-pearl') {
          const found = (window.CLINED_COASS_CLINICAL?.TOPICS || []).find(t => t.slug === btn.dataset.slug);
          if (found) {
            const pearlText = `Tatalaksana: ${found.management || '-'}\nRed Flags: ${found.redFlags || '-'}`.slice(0, 750);
            await store().apiFetch('/api/coass/pearls', {
              method: 'POST',
              body: {
                department: normDept(found.department || 'Ilmu Penyakit Dalam'),
                dpjpName: found.refEdition ? `Panduan · ${String(found.refEdition).slice(0, 50)}` : 'Panduan Kasus',
                caseTopic: `${found.title} (SKDI ${found.skdi || '4A'})`.slice(0, 120),
                pearlText
              }
            });
            window.showToast?.('Ringkasan kasus tersimpan ke Clinical Pearls (H+3)!');
            await loadRoomScoped();
            render();
          }
        }
      } catch (err) {
        window.showToast?.(`${err?.message || 'Gagal memproses permintaan.'}`);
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
      if (el.dataset.coassInput === 'home-search') {
        const pos = el.selectionStart;
        state.homeSearch = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="home-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      if (el.dataset.coassInput === 'calc-search') {
        const pos = el.selectionStart;
        state.calcSearch = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="calc-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      if (el.dataset.coassInput === 'skdi-cat-search') {
        const pos = el.selectionStart;
        state.skdiCatalogQuery = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="skdi-cat-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      if (el.dataset.coassInput === 'room-list-search') {
        const pos = el.selectionStart;
        state.roomListQuery = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="room-list-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      clinicalUI()?.handleClinicalInput(el, render);
      rotUI()?.handleInput(el, render);
      bedUI()?.handleInput(el, render);
      auscUI()?.handleInput(el, render);
      lrnUI()?.handleInput?.(el, render);
      calcUI()?.handleInput?.(el, render);
      dxUI()?.handleInput?.(el, render);
      sgUI()?.handleInput?.(el, render);
      rxUI()?.handleInput?.(el, render);
      wardUI()?.handleInput?.(el, render);
      vpUI()?.handleInput?.(el, render, 'input');
      ecgGuideUI()?.handleInput?.(el, render);
      slidesUI()?.handleInput?.(el, render);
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
      if (el.dataset.coassFile === 'id-photo') {
        const file = el.files && el.files[0];
        if (!file) return;
        processPasFotoFile(file)
          .then(dataUrl => {
            state.photoDraft = dataUrl;
            state.photoDraftCleared = false;
            window.showToast?.('Pas foto siap! Pilih filter lalu klik Simpan Kartu.');
            render();
          })
          .catch(err => {
            window.showToast?.(err?.message || 'Gagal memproses pas foto.');
          });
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
      if (el.dataset.coassChange === 'room-list-dept') {
        state.roomListDeptFilter = el.value || 'ALL';
        render();
        return;
      }
      if (el.dataset.coassChange === 'room-switch') {
        state.activeRoomId = el.value;
        state.referatHospitalId = null;
        loadRoomScoped().then(() => render());
        return;
      }
      if (el.dataset.coassInput === 'home-search') {
        const pos = el.selectionStart;
        state.homeSearch = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="home-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      if (el.dataset.coassInput === 'calc-search') {
        const pos = el.selectionStart;
        state.calcSearch = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="calc-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      if (el.dataset.coassInput === 'skdi-cat-search') {
        const pos = el.selectionStart;
        state.skdiCatalogQuery = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="skdi-cat-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      if (el.dataset.coassInput === 'room-list-search') {
        const pos = el.selectionStart;
        state.roomListQuery = el.value;
        render();
        const nextEl = host.querySelector('[data-coass-input="room-list-search"]');
        if (nextEl) {
          nextEl.focus();
          try { if (typeof pos === 'number') nextEl.setSelectionRange(pos, pos); } catch {}
        }
        return;
      }
      clinicalUI()?.handleClinicalInput(el, render);
      rotUI()?.handleInput(el, render);
      bedUI()?.handleInput(el, render);
      auscUI()?.handleInput(el, render);
      lrnUI()?.handleInput?.(el, render);
      calcUI()?.handleInput?.(el, render);
      dxUI()?.handleInput?.(el, render);
      sgUI()?.handleInput?.(el, render);
      rxUI()?.handleInput?.(el, render);
      wardUI()?.handleInput?.(el, render);
      vpUI()?.handleInput?.(el, render, 'change');
      ecgGuideUI()?.handleInput?.(el, render);
      slidesUI()?.handleInput?.(el, render);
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

      if (bedUI()?.handleSubmit(kind, fd, render)) return;
      if (wardUI()?.handleSubmit?.(kind, fd, render)) return;

      if (kind === 'pearl-add') {
        try {
          await store().apiFetch('/api/coass/pearls', {
            method: 'POST',
            body: {
              department: String(normDept(fd.get('department') || activeRoom()?.department || 'Ilmu Penyakit Dalam')),
              dpjpName: String(fd.get('dpjpName') || '').trim(),
              caseTopic: String(fd.get('caseTopic') || '').trim(),
              pearlText: String(fd.get('pearlText') || '').trim()
            }
          });
          lrnUI()?.closeForm?.('pearl');
          window.showToast?.('Clinical Pearl tersimpan & dijadwalkan review H+3!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'cohort-create') {
        try {
          const res = await store().apiFetch('/api/coass/cohort-codes', {
            method: 'POST',
            body: {
              code: String(fd.get('code') || '').trim().toUpperCase(),
              angkatan: String(fd.get('angkatan') || '').trim(),
              maxUses: Number(fd.get('maxUses') || 200)
            }
          });
          const ccRes = await store().apiFetch('/api/coass/cohort-codes').catch(() => null);
          if (Array.isArray(ccRes?.codes)) state.cohortCodes = ccRes.codes;
          window.showToast?.(`Kode angkatan ${res?.cohortCode?.code || ''} siap dibagikan!`);
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'rotation-save') {
        try {
          await store().apiFetch('/api/coass/rotations', {
            method: 'PUT',
            body: {
              department: String(fd.get('department') || '').trim(),
              status: String(fd.get('status') || 'upcoming'),
              hospitalName: String(fd.get('hospitalName') || '').trim(),
              examTitle: String(fd.get('examTitle') || '').trim(),
              startDate: String(fd.get('startDate') || '').trim() || undefined,
              examDate: String(fd.get('examDate') || '').trim() || undefined,
              reflection: String(fd.get('reflection') || '').trim()
            }
          });
          lrnUI()?.closeForm?.('rot');
          window.showToast?.('Jadwal & progres stase berhasil disimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }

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
          out = `<b>Parasetamol (BB ${kg} kg):</b> ${lo}–${hi} mg/kali (q4-6h) · Sirup ${conc} mg/5mL = <b>${(lo * 5 / conc).toFixed(1)}–${(hi * 5 / conc).toFixed(1)} mL/kali</b>.<br>${duoIco('shield-safe')} <b>Batas Aman Maks Harian:</b> ${maxHr} mg/24 jam.`;
        } else if (drug === 'amox') {
          const dayLo = Math.min(3000, +(kg * 40).toFixed(0));
          const dayHi = Math.min(3000, +(kg * 50).toFixed(0));
          out = `<b>Amoksisilin (BB ${kg} kg):</b> ${dayLo}–${dayHi} mg/hari dibagi 3 dosis (${(dayLo / 3).toFixed(0)}–${(dayHi / 3).toFixed(0)} mg/kali). High-dose OMA: maks ${Math.min(3000, kg * 90)} mg/hr.`;
        } else if (drug === 'ceftri') {
          const lo = Math.min(4000, +(kg * 50).toFixed(0));
          const hi = Math.min(4000, +(kg * 100).toFixed(0));
          out = `<b>Ceftriaxone IV (BB ${kg} kg):</b> ${lo}–${hi} mg/hari (1-2 dosis; meningitis 100 mg/kg/hr). ${duoIco('shield-safe')} Maks: 4000 mg/hari.`;
        } else if (drug === 'diaz') {
          const lo = Math.min(10, +(kg * 0.3).toFixed(1));
          const hi = Math.min(10, +(kg * 0.5).toFixed(1));
          out = `<b>Diazepam IV Kejang (BB ${kg} kg):</b> ${lo}–${hi} mg IV pelan (maks 2 mg/mnt). ${duoIco('shield-safe')} Batas Maks 10 mg/kali.`;
        } else {
          const dose = Math.min(1000, +(kg * 20).toFixed(0));
          out = `<b>Fenitoin Loading IV (BB ${kg} kg):</b> ${dose} mg dalam NaCl 0.9% (kecepatan maks 1 mg/kg/mnt, pantau EKG/TD). ${duoIco('shield-safe')} Maks: 1000 mg.`;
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
          const first8Lo = tot2 / 2;
          const first8Hi = tot4 / 2;
          const tpm8Lo = Math.round((first8Lo / 8) * drop / 60);
          const tpm8Hi = Math.round((first8Hi / 8) * drop / 60);
          const indNote = tbsa < 15
            ? '<br><small>Catatan ABA/ATLS 10th: Resusitasi IV formal umumnya untuk TBSA ≥20% dewasa (≥10–15% anak/lansia); rujukan pusat luka bakar ABA ≥10% TBSA.</small>'
            : '';
          state.calcOut = `<b>Resusitasi Luka Bakar ATLS 10th / Parkland (${kg} kg, ${tbsa}% TBSA):</b><br>Total 24 jam (ABA 2–4 mL/kg/%): <b>${tot2.toLocaleString('id-ID')}–${tot4.toLocaleString('id-ID')} mL RL</b> (2 mL dewasa termal · 3 mL anak &lt;14 th · 4 mL Parkland/listrik).<br><b>8 jam pertama</b> sejak kejadian: <b>${first8Lo.toLocaleString('id-ID')}–${first8Hi.toLocaleString('id-ID')} mL</b> (~${tpm8Lo}–${tpm8Hi} tpm faktor ${drop}), sisa ½ dalam 16 jam berikutnya. Titrasi target urin 0,5 mL/kg/jam (dewasa) / 1 mL/kg/jam (anak).${indNote}`;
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
        const kg = Math.max(5, Number(fd.get('kg')) || 60);
        const tbwFactor = Math.max(0.4, Math.min(0.65, Number(fd.get('tbwFactor')) || 0.6));
        const na = Number(fd.get('na')) || 135;
        const k = Number(fd.get('k')) || 4.0;
        const tbw = tbwFactor * kg;
        const targetDelta = na < 135 ? Math.min(6, 135 - na) : 0;
        const maxDelta = na < 135 ? Math.min(8, 135 - na) : 0;
        const deltaPerL3 = (513 - na) / (tbw + 1);
        const mlNaCl3Target = (targetDelta > 0 && deltaPerL3 > 0) ? Math.round((targetDelta / deltaPerL3) * 1000) : 0;
        const mlNaCl3Max = (maxDelta > 0 && deltaPerL3 > 0) ? Math.round((maxDelta / deltaPerL3) * 1000) : 0;
        const naDef = na < 135 ? Math.round(tbw * targetDelta) : 0;
        const kDef = k < 3.5 ? Math.round((3.5 - k) * kg * 0.4) : 0;
        state.calcOut = `<b>Koreksi Elektrolit Aman (${kg} kg · TBW ${tbw.toFixed(1)} L [×${tbwFactor}]):</b><br>• <b>Natrium (${na} mEq/L · Adrogué-Madias):</b> 1 L NaCl 3% menaikkan <b>+${deltaPerL3.toFixed(1)} mEq/L</b>. Target aman 24 jam (+${targetDelta.toFixed(0)} mEq/L, batas maks ≤${maxDelta.toFixed(0)} mEq/24 jam cegah ODS): <b>${mlNaCl3Target} mL NaCl 3%</b> (maks ${mlNaCl3Max} mL · ~${(mlNaCl3Target / 24).toFixed(1)} mL/jam; defisit ${naDef} mEq).${na < 125 ? ' <i>Bila simtomatik berat/kejang (ESE): bolus NaCl 3% 150 mL IV / 20 mnt, pantau Na tiap 4–6 jam!</i>' : ''}<br>• <b>Kalium (${k} mEq/L):</b> Estimasi defisit menuju 3,5: ~<b>${kDef} mEq K+</b> (Vena perifer: maks <b>10 mEq/jam</b> &amp; konsentrasi <b>≤40 mEq/L</b>; &gt;10 mEq/jam atau &gt;40 mEq/L WAJIB CVC + monitor EKG &amp; pastikan urin adekuat).`;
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
          window.showToast?.(targetScheduleId ? 'Permintaan tukar jaga 2-arah dikirim!' : 'Permintaan oper jaga 1-arah dikirim!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'alarm-add') {
        const label = String(fd.get('label') || '').trim();
        const bad = store()?.detectPatientIdentifier(label);
        if (bad) { window.showToast?.(`${bad}`); return; }
        const minutes = Math.max(1, Number(fd.get('minutes')) || 15);
        state.alarms.push({ id: store().uuid(), label, endsAt: Date.now() + minutes * 60000, alerted: false });
        if (!state.alarmTimerId) {
          state.alarmTimerId = setInterval(() => {
            let needRender = false;
            for (const al of state.alarms) {
              if (!al.alerted && Date.now() >= al.endsAt) {
                al.alerted = true;
                playChime();
                window.showToast?.(`Waktunya re-evaluasi: ${al.label}`);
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
        const dept = normDept(normDept(fd.get('department') || 'Ilmu Penyakit Dalam'));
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
          window.showToast?.(`Tercatat di Logbook SKDI 2026 (${dept})!`);
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'profile-save') {
        try {
          const firstName = String(fd.get('firstName') || '').trim();
          const lastName = String(fd.get('lastName') || '').trim();
          const combinedName = `${firstName} ${lastName}`.trim();
          const payload = {
            coassFirstName: firstName,
            coassLastName: lastName,
            coassGender: String(fd.get('gender') || '').trim().toUpperCase(),
            npm: String(fd.get('npm') || '').trim(),
            angkatan: String(fd.get('angkatan') || '').trim(),
            coassPhotoFilter: normCardFilter(state.photoFilterDraft || state.me?.coassPhotoFilter || 'dmv')
          };
          if (combinedName.length >= 2) payload.name = combinedName;
          if (state.sigModeDraft === 'draw') {
            if (state.sigImgDraft) payload.coassSignatureImg = state.sigImgDraft;
            else if (state.sigImgCleared) payload.coassSignatureImg = '';
          } else {
            payload.coassSignature = String(fd.get('signature') || '').trim();
            payload.coassSignatureImg = '';
          }
          if (state.photoDraftCleared) {
            payload.coassPhotoUrl = '';
          } else if (state.photoDraft) {
            payload.coassPhotoUrl = state.photoDraft;
          }
          const res = await store().apiFetch('/api/coass/profile', {
            method: 'PATCH',
            body: payload
          });
          if (res.profile) {
            state.me = Object.assign({}, state.me || {}, res.profile);
            writeCardMetaCache(state.me, activeRoom());
          }
          state.showVerifyModal = false;
          state.photoDraft = null;
          state.photoDraftCleared = false;
          state.photoFilterDraft = null;
          state.sigModeDraft = null;
          state.sigImgDraft = null;
          state.sigImgCleared = false;
          window.showToast?.('Kartu Tanda Dokter Muda diperbarui!');
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
          window.showToast?.(res.message || 'Akun Co-Ass berhasil terverifikasi!');
          await loadCore();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'room-create') {
        try {
          const res = await store().apiFetch('/api/coass/rooms', {
            method: 'POST',
            body: {
              periodLabel: String(fd.get('periodLabel') || ''),
              hospitalId: Number(fd.get('hospitalId')),
              department: String(normDept(fd.get('department') || 'Ilmu Penyakit Dalam')),
              startDate: String(fd.get('startDate') || ''),
              endDate: String(fd.get('endDate') || '')
            }
          });
          if (res.room) state.activeRoomId = res.room.id;
          state.roomModal = null;
          state.roomModalHint = '';
          state.referatHospitalId = null;
          state.view = 'referat';
          window.showToast?.('Room RS berhasil dibuat!');
          await loadCore();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
          window.showToast?.(res.message || 'Berhasil bergabung ke Room RS!');
          await loadCore();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
          window.showToast?.('Catatan operan tersimpan!');
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
          window.showToast?.('Radar kasus terkirim ke RS jejaring!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
              department: String(normDept(fd.get('department') || 'Ilmu Penyakit Dalam')),
              topicSlug: String(fd.get('title') || ''),
              content: String(fd.get('body') || '')
            }
          });
          clinicalUI()?.closeForm?.('protap');
          window.showToast?.('Protap Lokal tersimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'appraise-save') {
        try {
          await store().apiFetch('/api/coass/appraise', {
            method: 'POST',
            body: {
              roomId: activeRoom()?.id || null,
              hospitalId: activeHospital()?.id || null,
              department: normDept(activeRoom()?.department || 'Ilmu Penyakit Dalam'),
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
          window.showToast?.('Catatan PICO/VIA tersimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
              department: String(normDept(fd.get('department') || 'Ilmu Penyakit Dalam')),
              studyDesign: String(fd.get('studyDesign') || 'Umum'),
              questionText: String(fd.get('question') || ''),
              suggestedAnswer: String(fd.get('answerPoints') || '')
            }
          });
          clinicalUI()?.closeForm?.('examiner');
          window.showToast?.('Pertanyaan penguji ditambahkan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'referat-upload') {
        const r = activeRoom();
        const file = fd.get('pdfFile');
        if (!r || !file) return;
        if (file.size > 15 * 1024 * 1024) { window.showToast?.('Ukuran file maksimal 15 MB.'); return; }
        const chosenHospId = Number(r.hospital_id);
        const chosenDept = String(r.department || '').trim();
        const chosenHospName = r.hospital_name || activeHospital()?.name || 'RS Aktif';
        try {
          const qs = new URLSearchParams({
            roomId: String(r.id),
            hospitalId: String(chosenHospId),
            department: chosenDept,
            title: String(fd.get('title') || file.name),
            category: String(fd.get('category') || 'referat'),
            dpjpName: String(fd.get('dpjpName') || '').trim(),
            periodLabel: String(fd.get('periodLabel') || r.period_label || '').trim(),
            warningTag: String(fd.get('warningTag') || '').trim(),
            katingNote: String(fd.get('katingNote') || '').trim(),
            optIn: '1'
          });
          await store().apiFetch(`/api/coass/referat/upload?${qs.toString()}`, {
            method: 'POST',
            rawBody: true,
            headers: { 'Content-Type': 'application/pdf' },
            body: file
          });
          clinicalUI()?.closeForm?.('referat');
          window.showToast?.(`Berkas PDF masuk ke Arsip ${chosenHospName} · ${chosenDept}!`);
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'referat-link-add') {
        const r = activeRoom();
        if (!r) return;
        try {
          await store().apiFetch('/api/coass/referat/link', {
            method: 'POST',
            body: {
              roomId: r.id,
              hospitalId: Number(r.hospital_id),
              department: r.department,
              title: String(fd.get('title') || '').trim(),
              externalUrl: String(fd.get('externalUrl') || '').trim(),
              category: String(fd.get('category') || 'referat'),
              dpjpName: String(fd.get('dpjpName') || '').trim(),
              periodLabel: String(fd.get('periodLabel') || r.period_label || '').trim(),
              warningTag: String(fd.get('warningTag') || '').trim(),
              katingNote: String(fd.get('katingNote') || '').trim()
            }
          });
          clinicalUI()?.closeForm?.('referat');
          window.showToast?.('Tautan arsip stase berhasil disimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'aplus-guide-save') {
        const hosp = activeHospital();
        const dept = normDept(activeRoom()?.department || 'Ilmu Kedokteran Jiwa');
        if (!hosp) return;
        const lines = String(fd.get('day1Checklist') || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        try {
          await store().apiFetch('/api/coass/aplus/guide', {
            method: 'PUT',
            body: {
              hospitalId: hosp.id,
              department: dept,
              day1Checklist: lines,
              logisticsNotes: String(fd.get('logisticsNotes') || ''),
              pjjNotes: String(fd.get('pjjNotes') || ''),
              updatedPeriod: String(fd.get('updatedPeriod') || '')
            }
          });
          rotUI()?.closeForm?.('guide');
          window.showToast?.('Buku Aplusan RS berhasil disimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'aplus-dpjp-save') {
        const hosp = activeHospital();
        const dept = normDept(activeRoom()?.department || 'Ilmu Kedokteran Jiwa');
        if (!hosp) return;
        try {
          await store().apiFetch('/api/coass/aplus/dpjp', {
            method: 'POST',
            body: {
              id: String(fd.get('id') || '') || undefined,
              hospitalId: hosp.id,
              department: dept,
              doctorName: String(fd.get('doctorName') || '').trim(),
              roleType: String(fd.get('roleType') || 'keduanya'),
              poliSchedule: String(fd.get('poliSchedule') || '').trim(),
              poliQuota: Number(fd.get('poliQuota') ?? 2),
              requiredTasks: fd.getAll('requiredTasks').map(String),
              submissionFormat: String(fd.get('submissionFormat') || '').trim(),
              guidanceStyle: String(fd.get('guidanceStyle') || '').trim(),
              examMechanism: String(fd.get('examMechanism') || '').trim(),
              examLocation: String(fd.get('examLocation') || '').trim(),
              lastVerifiedPeriod: String(fd.get('lastVerifiedPeriod') || '').trim(),
              tips: String(fd.get('tips') || '').trim()
            }
          });
          rotUI()?.closeForm?.('dpjp');
          window.showToast?.('Profil DPJP tersimpan di Buku Aplusan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'lapjag-add') {
        const hosp = activeHospital();
        const r = activeRoom();
        if (!hosp) return;
        const tpl = String(fd.get('templateType') || 'umum');
        try {
          const res = await store().apiFetch('/api/coass/lapjag', {
            method: 'POST',
            body: {
              roomId: r?.id || null,
              hospitalId: hosp.id,
              department: normDept(r?.department || 'Ilmu Kedokteran Jiwa'),
              universityTag: String(fd.get('universityTag') || 'YARSI'),
              periodLabel: r?.period_label || '',
              entryDate: String(fd.get('entryDate') || ''),
              patientCode: String(fd.get('patientCode') || ''),
              templateType: tpl,
              pptUrl: String(fd.get('pptUrl') || '').trim(),
              subjective: { rps: String(fd.get('subj_rps') || ''), rpd: String(fd.get('subj_rpd') || '') },
              objective: tpl === 'psikiatri'
                ? { ms1: String(fd.get('obj_ms1') || ''), ms2: String(fd.get('obj_ms2') || '') }
                : { main: String(fd.get('obj_main') || '') },
              assessment: tpl === 'psikiatri'
                ? { aksis1: String(fd.get('ass_a1') || ''), aksis23: String(fd.get('ass_a23') || ''), aksis45: String(fd.get('ass_a45') || '') }
                : { main: String(fd.get('ass_main') || '') },
              planning: { pharm: String(fd.get('plan_pharm') || ''), nonpharm: String(fd.get('plan_nonpharm') || '') }
            }
          });
          rotUI()?.closeForm?.('lapjag');
          window.showToast?.(res?.anonymized ? 'LAPJAG tersimpan (identitas pasien otomatis disensor)!' : 'LAPJAG berhasil disimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'stase-task-add') {
        const r = activeRoom();
        try {
          await store().apiFetch('/api/coass/tasks', {
            method: 'POST',
            body: {
              roomId: r?.id || null,
              department: normDept(r?.department || 'Ilmu Kedokteran Jiwa'),
              taskType: String(fd.get('taskType') || 'referat'),
              weekTarget: Number(fd.get('weekTarget') || 1),
              dpjpName: String(fd.get('dpjpName') || '').trim(),
              title: String(fd.get('title') || '').trim(),
              dueDate: String(fd.get('dueDate') || '').trim() || undefined,
              notes: String(fd.get('notes') || '').trim()
            }
          });
          rotUI()?.closeForm?.('task');
          window.showToast?.('Tugas / PR berhasil ditambahkan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'poli-roster-save') {
        const r = activeRoom();
        if (!r) return;
        const wk = Number(fd.get('weekNumber') || 0);
        const memberName = String(fd.get('memberName') || '').trim();
        const universityTag = String(fd.get('universityTag') || 'YARSI');
        const poliDpjp = String(fd.get('poliDpjp') || '').trim();
        const entries = [1, 2, 3, 4, 5, 6].map(d => ({
          weekNumber: wk,
          dayOfWeek: d,
          memberName,
          universityTag,
          assignment: String(fd.get(`day_${d}`) || 'P'),
          poliDpjp: String(fd.get(`day_${d}`) || 'P') === 'P' ? poliDpjp : ''
        }));
        try {
          await store().apiFetch('/api/coass/poli-roster', { method: 'POST', body: { roomId: r.id, entries } });
          rotUI()?.closeForm?.('poli');
          window.showToast?.('Matriks Poli & Bangsal tersimpan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
        return;
      }
      if (kind === 'quick-log-poli') {
        const dept = normDept(normDept(fd.get('department') || activeRoom()?.department || 'Ilmu Penyakit Dalam'));
        const init = String(fd.get('patientInit') || '').trim();
        const diag = String(fd.get('diagnosis') || '').trim();
        const tx = String(fd.get('therapy') || '').trim();
        const dpjp = String(fd.get('dpjp') || '').trim();
        const safeInit = init.replace(/\b((?:[Tt]n|[Nn]y|[Nn]n|[Aa]n|[Bb]y)\.?)\s+([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})+)\b/g, (_, p, fn) => `${p} ${fn.split(/\s+/).map(w => `${w[0]}.`).join('')}`);
        try {
          await store().saveSkdiLocal({
            skdi_code: `POLI-${diag.replace(/[^a-z0-9]+/gi, '').slice(0, 12).toUpperCase() || 'CASE'}`,
            skill_name: diag || 'Pasien Poli',
            entry_type: 'case',
            department: dept,
            hospital_id: activeHospital()?.id || null,
            participation_level: 'observe',
            unit_location: 'Poliklinik',
            supervisor_initial: dpjp.slice(0, 20),
            technical_notes: `${safeInit}${tx ? ` · Tx: ${tx}` : ''}`.slice(0, 220),
            logged_at: new Date().toISOString()
          });
          state.skdiLogs = await store().getAll('skdi_logs');
          rotUI()?.closeForm?.('quicklog');
          window.showToast?.(`Pasien poli tercatat cepat untuk TTD ${dpjp || 'DPJP'}!`);
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
          window.showToast?.('Tanggal merah ditambahkan!');
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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
          window.showToast?.(`Jadwal jaga dibuat (${res.count || 0} slot, jadwal terkunci dipertahankan)!`);
          await loadRoomScoped();
          render();
        } catch (err) { window.showToast?.(`${err.message}`); }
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

  function canOpenCoass() {
    if (isAdminUser()) return true;
    return Boolean(window.CLINED_COASS_ACCESS?.canAccess?.());
  }

  async function open(opts = {}) {
    if (!canOpenCoass()) {
      try { localStorage.setItem('clined_mode_preference_v1', 'preklinik'); } catch {}
      syncModeButton('preklinik');
      window.show?.('home', { force: true });
      window.showToast?.('Mode Co-Ass saat ini dikunci khusus Admin.');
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
      window.addEventListener('clined:character-updated', () => {
        if (document.getElementById('coassPage')?.classList.contains('active')) render();
      });
      window.addEventListener('clined:sync-applied', ev => {
        const keys = Array.isArray(ev?.detail?.keys) ? ev.detail.keys : [];
        const relevant = Boolean(ev?.detail?.full) || keys.some(k =>
          k === 'clined_coass_study_mastery_v1' ||
          k === 'clined_coass_ukmppd_daily_v1' ||
          k === 'clined_coass_ukmppd_prog_v1' ||
          k === 'clined_coass_drill_prog_v1' ||
          k === 'clined_coass_penunjang_prog_v1' ||
          k === 'clined_coass_osce_hist_v1' ||
          k === 'clined_coass_status_drafts_v1' ||
          k === 'clined_coass_ecg_mastery_v1' ||
          k === 'clined_coass_guide_done_v1'
        );
        if (!relevant) return;
        try { state.guideDismissed = localStorage.getItem('clined_coass_guide_done_v1') === '1'; } catch {}
        const page = document.getElementById('coassPage');
        if (!page?.classList.contains('active')) return;
        const ae = document.activeElement;
        if (ae && page.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName)) return;
        render();
      });
      window.addEventListener('keydown', e => {
        const page = document.getElementById('coassPage');
        if (!page?.classList.contains('active')) return;
        if (e.key === 'Escape') {
          if (clinicalUI()?.closeZoom?.()) {
            render();
            return;
          }
          if (state.showVerifyModal || state.roomModal || state.swapDraft) {
            state.showVerifyModal = false;
            state.roomModal = null;
            state.roomModalHint = '';
            state.swapDraft = null;
            render();
            return;
          }
          if (state.view === 'ukmppd') {
            lrnUI()?.handleKeydown?.(e, render);
          }
          return;
        }
        const ae = document.activeElement;
        const inInput = Boolean(ae && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName));
        if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !inInput && !e.ctrlKey && !e.metaKey && !e.altKey)) {
          e.preventDefault();
          if (state.view !== 'home') {
            auscUI()?.stop?.();
            lrnUI()?.stopTimers?.();
            state.view = 'home';
            render();
          }
          const searchEl = host.querySelector('[data-coass-input="home-search"]');
          if (searchEl) {
            searchEl.focus();
            searchEl.select?.();
          }
          return;
        }
        if (inInput) return;
        if (state.view === 'ukmppd') {
          lrnUI()?.handleKeydown?.(e, render);
        } else if (state.view === 'drill') {
          rotUI()?.handleKeydown?.(e, render);
        }
      });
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
    lrnUI()?.checkDailyReminders?.({ coassRotations: state.coassRotations, clinicalPearls: state.clinicalPearls, activeRoom: activeRoom() });
    try {
      const swCtrl = navigator.serviceWorker?.controller;
      if (swCtrl) {
        const loadedUrls = [...document.querySelectorAll('link[rel="stylesheet"][href*="coass"], script[src*="coass"], link[rel="stylesheet"][href*="dist/"], script[src*="dist/"]')]
          .map(el => el.getAttribute('href') || el.getAttribute('src'))
          .filter(Boolean);
        if (loadedUrls.length) swCtrl.postMessage({ type: 'WARM_COASS_OFFLINE', urls: loadedUrls });
        swCtrl.postMessage({ type: 'WARM_COASS_MEDIA' });
      }
    } catch {}
    store()?.apiFetch('/api/coass/profile', { method: 'PATCH', body: { modePreference: 'coass' } }).catch(() => {});
  }

  function getCardMeta() {
    const r = activeRoom();
    const u = window.authCurrentUser?.() || {};
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(COASS_CARD_CACHE_KEY) || 'null'); } catch {}
    const name = state.me?.name || cached?.name || u.name || u.username || 'Dokter Muda';
    const fl = resolveFirstLast(state.me || cached, name);
    const npm = String(state.me?.npm || cached?.npm || '').trim();
    const angkatan = String(state.me?.angkatan || cached?.angkatan || '').trim();
    const coassPhotoUrl = state.me ? String(state.me.coassPhotoUrl || '') : String(cached?.coassPhotoUrl || '');
    const coassPhotoFilter = normCardFilter(state.me?.coassPhotoFilter || cached?.coassPhotoFilter || 'dmv');
    const coassSignature = state.me ? String(state.me.coassSignature || '') : String(cached?.coassSignature || '');
    const coassSignatureImg = state.me ? String(state.me.coassSignatureImg || '') : String(cached?.coassSignatureImg || '');
    const coassGender = state.me ? String(state.me.coassGender || '') : String(cached?.coassGender || '');
    const joinedAt = state.me?.joinedAt || cached?.joinedAt || u.createdAt || u.created_at || '';
    return {
      name,
      coassFirstName: state.me?.coassFirstName || cached?.coassFirstName || fl.first,
      coassLastName: state.me?.coassLastName || cached?.coassLastName || fl.last,
      coassGender,
      joinedAt,
      npm,
      angkatan,
      isVerified: Boolean(state.me?.isCoassVerified ?? cached?.isVerified),
      staseLine: r ? `${normDept(r.department)} · ${r.hospital_name || 'RS Jejaring'}` : (cached?.staseLine || 'Program Profesi Dokter · CLINED'),
      staseName: r ? normDept(r.department) : (cached?.staseName || 'PROGRAM PROFESI DOKTER'),
      hospitalName: r ? (r.hospital_name || 'RS JEJARING CLINED') : (cached?.hospitalName || 'CLINED CLINICAL EDUCATION'),
      roomCode: r?.invite_code || cached?.roomCode || '',
      charSrc: getCharImgSrc() || '',
      coassPhotoUrl,
      coassPhotoFilter,
      coassSignature,
      coassSignatureImg
    };
  }

  function setMode(mode, opts = {}) {
    if (mode === 'coass') {
      if (!opts.silent && window.CLINED_MODE_TRANSITION?.play) {
        window.CLINED_MODE_TRANSITION.play('coass', () => open(opts));
      } else {
        open(opts);
      }
    } else {
      const doExit = () => {
        auscUI()?.stop?.();
        lrnUI()?.stopTimers?.();
        try { localStorage.setItem('clined_mode_preference_v1', 'preklinik'); } catch {}
        syncModeButton('preklinik');
        if (typeof window.show === 'function') window.show('home', { force: true });
        window.CLINED_ONLINE_GUARD?.refreshForMode?.();
        store()?.apiFetch('/api/coass/profile', { method: 'PATCH', body: { modePreference: 'preklinik' } }).catch(() => {});
      };
      if (!opts.silent && window.CLINED_MODE_TRANSITION?.play) {
        window.CLINED_MODE_TRANSITION.play('preklinik', doExit);
      } else {
        doExit();
      }
    }
  }

  function openView(view) {
    if (!view) return;
    auscUI()?.stop?.();
    if (view === 'ukmppd') {
      lrnUI()?.openUkmppdLobby?.();
      lrnUI()?.ensureBankLoaded?.(() => render());
    }
    state.view = String(view);
    render();
    window.scrollTo?.(0, 0);
  }

  window.CLINED_COASS = {
    open,
    openView,
    getMode: () => (document.getElementById('coassPage')?.classList.contains('active') ? 'coass' : 'preklinik'),
    setMode,
    getCardMeta,
    render,
    syncNow: () => store()?.syncAll()
  };
})();
