/* CLINED Goes to Co-Ass · Clinical Modules Renderer (MOD-01..05, MOD-07, MOD-09, MOD-10, MOD-11)
   Strict CSP compliant: ZERO inline event handlers. Uses delegated data-coass-* attributes. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duoIco = (name, size = 15, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const PENUNJANG_PROG_KEY = 'clined_coass_penunjang_prog_v1';
  const OSCE_HIST_KEY = 'clined_coass_osce_hist_v1';

  function readPenunjangProg() {
    try {
      const raw = JSON.parse(localStorage.getItem(PENUNJANG_PROG_KEY) || '{}');
      if (raw && typeof raw.items === 'object' && !Array.isArray(raw.items)) return raw;
    } catch {}
    return { items: {} };
  }
  function savePenunjangProg(prog) {
    try { localStorage.setItem(PENUNJANG_PROG_KEY, JSON.stringify(prog)); } catch {}
  }
  function readOsceHist() {
    try {
      const raw = JSON.parse(localStorage.getItem(OSCE_HIST_KEY) || '[]');
      if (Array.isArray(raw)) return raw;
    } catch {}
    return [];
  }
  function saveOsceHist(list) {
    try { localStorage.setItem(OSCE_HIST_KEY, JSON.stringify((list || []).slice(0, 40))); } catch {}
  }
  function playBellTone(freq = 880) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.48);
    } catch {}
  }

  const uiState = {
    sbarIdx: 0,
    sbarTimerSec: 180,
    sbarTimerId: null,
    sbarDraft: { S: '', B: '', A: '', R: '' },
    sbarFeedback: null,

    resepMode: 'cases', // 'cases' | 'free'
    resepCaseIdx: 0,
    resepCaseShowTip: false,
    resepCaseResult: null,
    fornasQuery: '',
    fornasSelectedId: 'ht-amlodipine',
    resepItems: [],
    resepCondition: '',
    resepValidation: null,

    drillIdx: 0,
    drillCat: 'ALL',       // 'ALL' | 'EKG' | 'AGD' | 'LAB' | 'RADIOLOGI'
    drillOnlyTodo: false,
    drillTimerSec: 60,
    drillTimerId: null,
    drillPicked: null,
    drillShowAgdGuide: false,
    drillZoomImg: null,
    drillSavedPearls: {},

    ddxId: 'ddx-chest-pain',
    ddxFlags: {},
    kieId: 'kie-ht',

    khDept: 'ALL',
    khQuery: '',
    khTab: 'cases', // 'cases' | 'ausc' | 'guidelines' | 'protap' | 'kie'
    khRecallMode: false,
    khOnlyUnmastered: false,
    khExpandAll: false,
    khRevealed: {},
    khShowArchivedProtap: false,
    glDept: 'ALL',
    glScope: 'all', // 'all' | 'nasional' | 'internasional'
    glQuery: '',
    glOnlyUnread: false,
    showProtapForm: false,
    appraiseTab: 'pico', // 'pico' | 'examiner'
    showAppraiseForm: false,
    showExaminerForm: false,
    showReferatForm: false,
    showJagaConfig: false,

    osceIdx: 0,
    osceSec: 900,
    osceTimerId: null,
    osceWarned12: false,
    osceShowPatient: false,
    osceShowHist: false,
    osceChecked: {},
    osceRedFlags: {},
    osceCircuit: null // { queue: number[], pos: number, results: [], done: boolean }
  };

  function buildWaUrl(text) {
    return `https://wa.me/?text=${encodeURIComponent(String(text || ''))}`;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  /* ── Synthetic Crisp SVG for EKG/Radiologi/AGD/KIE (100% Offline, Flat Vector) ── */
  function renderDrillVisual(item) {
    if (item.img) {
      return `<figure class="coass-uk-figure" style="margin:0 0 10px">
        <button type="button" class="coass-uk-img-btn" data-coass-act="drill-zoom" data-src="${esc(item.img)}" aria-label="Perbesar gambar penunjang">
          <img class="coass-drill-img" src="${esc(item.img)}" alt="${esc(item.title)}" loading="eager" style="margin-bottom:0">
          <span class="coass-uk-zoom-badge">Klik untuk perbesar</span>
        </button>
      </figure>`;
    }
    if (item.svgType === 'stemi_ant' || item.svgType === 'stemi_inf') {
      const label = item.svgType === 'stemi_ant' ? 'V1–V4 · ST Elevasi Konveks (Tombstone)' : 'II, III, aVF · ST Elevasi + Reciprocal aVL';
      return `<svg viewBox="0 0 600 180" class="coass-drill-img" role="img" aria-label="${esc(label)}">
        <rect width="600" height="180" fill="#fff5f5"/>
        <path d="M0 30H600M0 60H600M0 90H600M0 120H600M0 150H600M60 0V180M120 0V180M180 0V180M240 0V180M300 0V180M360 0V180M420 0V180M480 0V180M540 0V180" stroke="#fecdd3" stroke-width="1"/>
        <path d="M10 110 H55 Q65 98 75 110 H92 L98 122 L108 32 L116 68 Q138 44 162 110 H215 Q225 98 235 110 H252 L258 122 L268 32 L276 68 Q298 44 322 110 H375 Q385 98 395 110 H412 L418 122 L428 32 L436 68 Q458 44 482 110 H590" fill="none" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
        <text x="16" y="22" font-size="13" font-weight="800" fill="#be123c">${esc(label)}</text>
      </svg>`;
    }
    if (item.svgType === 'aflutter') {
      return `<svg viewBox="0 0 600 180" class="coass-drill-img" role="img" aria-label="Atrial Flutter 2:1 Sawtooth Lead II">
        <rect width="600" height="180" fill="#fff5f5"/>
        <path d="M0 30H600M0 60H600M0 90H600M0 120H600M0 150H600M60 0V180M120 0V180M180 0V180M240 0V180M300 0V180M360 0V180M420 0V180M480 0V180M540 0V180" stroke="#fecdd3" stroke-width="1"/>
        <path d="M10 112 L34 130 L56 96 L80 130 L96 106 L104 34 L112 126 L128 100 L152 130 L174 96 L198 130 L214 106 L222 34 L230 126 L246 100 L270 130 L292 96 L316 130 L332 106 L340 34 L348 126 L364 100 L388 130 L410 96 L434 130 L450 106 L458 34 L466 126 L482 100 L506 130 L528 96 L552 130 L568 106 L576 34 L584 126 L594 112" fill="none" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <text x="16" y="22" font-size="13" font-weight="800" fill="#be123c">Lead II · Gelombang Gigi Gergaji (Sawtooth ~300/m) · Ventrikel 150/m (2:1)</text>
      </svg>`;
    }
    if (item.svgType === 'rad_ptx') {
      return `<svg viewBox="0 0 560 220" class="coass-drill-img" role="img" aria-label="Skema Foto Toraks Tension Pneumothorax Kanan">
        <rect width="560" height="220" fill="#0f172a"/>
        <text x="14" y="22" font-size="12" font-weight="800" fill="#94a3b8">CXR PA (SKEMA) · R (Kanan Pasien) | L (Kiri Pasien)</text>
        <text x="24" y="48" font-size="15" font-weight="900" fill="#f8fafc">R</text>
        <text x="522" y="48" font-size="15" font-weight="900" fill="#f8fafc">L</text>
        <ellipse cx="165" cy="122" rx="108" ry="80" fill="#020617" stroke="#475569" stroke-width="2"/>
        <path d="M210 62 C188 92, 185 152, 212 184" fill="#334155" stroke="#38bdf8" stroke-width="3" stroke-dasharray="5 3"/>
        <text x="78" y="114" font-size="11.5" font-weight="800" fill="#38bdf8">Zona Hiperlusen</text>
        <text x="80" y="130" font-size="10.5" fill="#cbd5e1">Avaskular (tanpa corakan)</text>
        <path d="M280 34 Q298 90 310 128" fill="none" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"/>
        <text x="278" y="206" font-size="11" font-weight="800" fill="#fbbf24">Deviasi Trakea &amp; Mediastinum → Kiri</text>
        <ellipse cx="408" cy="126" rx="88" ry="74" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
        <path d="M360 88 C395 102, 428 118, 468 114 M368 122 C405 130, 440 144, 474 148 M374 152 C404 158, 434 166, 460 172" stroke="#64748b" stroke-width="2" fill="none"/>
        <ellipse cx="332" cy="144" rx="44" ry="38" fill="#475569" opacity="0.85"/>
        <text x="180" y="54" font-size="11" font-weight="800" fill="#38bdf8">Pleural Line ↓</text>
      </svg>`;
    }
    if (item.svgType === 'rad_pneumoperi') {
      return `<svg viewBox="0 0 560 220" class="coass-drill-img" role="img" aria-label="Skema Foto Toraks Erect Pneumoperitoneum">
        <rect width="560" height="220" fill="#0f172a"/>
        <text x="14" y="22" font-size="12" font-weight="800" fill="#94a3b8">THORAX ERECT (SKEMA) · Udara Bebas Subdiafragma</text>
        <path d="M68 152 Q168 92 268 152 L268 205 L68 205 Z" fill="#334155"/>
        <path d="M74 146 Q168 102 262 146 Q168 126 74 146 Z" fill="#020617" stroke="#f59e0b" stroke-width="2.5"/>
        <path d="M292 156 Q392 104 492 156 L492 205 L292 205 Z" fill="#334155"/>
        <ellipse cx="390" cy="162" rx="46" ry="20" fill="#020617" stroke="#64748b" stroke-width="1.5"/>
        <text x="98" y="84" font-size="12" font-weight="900" fill="#fbbf24">Free Air (Bulan Sabit Radiolusen) ↓</text>
        <text x="132" y="180" font-size="11.5" font-weight="800" fill="#e2e8f0">HEPAR (Kanan)</text>
        <text x="352" y="166" font-size="10.5" fill="#94a3b8">Gastric bubble</text>
        <text x="24" y="48" font-size="14" font-weight="900" fill="#f8fafc">R</text>
        <text x="522" y="48" font-size="14" font-weight="900" fill="#f8fafc">L</text>
      </svg>`;
    }
    if (item.svgType === 'rad_ileus') {
      return `<svg viewBox="0 0 560 220" class="coass-drill-img" role="img" aria-label="Skema BNO Erect Ileus Obstruktif Step Ladder">
        <rect width="560" height="220" fill="#0f172a"/>
        <text x="14" y="22" font-size="12" font-weight="800" fill="#94a3b8">BNO ERECT (SKEMA) · Step-Ladder Air-Fluid Levels</text>
        <g stroke="#38bdf8" stroke-width="2.2">
          <path d="M120 96 A48 28 0 0 1 216 96 Z" fill="#020617"/>
          <path d="M235 122 A52 28 0 0 1 339 122 Z" fill="#020617"/>
          <path d="M155 154 A56 30 0 0 1 267 154 Z" fill="#020617"/>
          <path d="M310 168 A50 26 0 0 1 410 168 Z" fill="#020617"/>
        </g>
        <path d="M120 96 H216 M235 122 H339 M155 154 H267 M310 168 H410" stroke="#fbbf24" stroke-width="3"/>
        <text x="22" y="205" font-size="11.5" font-weight="800" fill="#fbbf24">Air-Fluid Levels Bertingkat (Step-Ladder) + Dilatasi Sentral Usus Halus</text>
      </svg>`;
    }
    if (item.svgType === 'rad_edh') {
      return `<svg viewBox="0 0 560 220" class="coass-drill-img" role="img" aria-label="Skema CT Kepala Non-Kontras Epidural Hematoma">
        <rect width="560" height="220" fill="#0f172a"/>
        <text x="14" y="22" font-size="12" font-weight="800" fill="#94a3b8">CT KEPALA NON-KONTRAS (SKEMA) · Lesi Hiperdens Bikonveks</text>
        <ellipse cx="280" cy="118" rx="92" ry="84" fill="#334155" stroke="#e2e8f0" stroke-width="7"/>
        <line x1="280" y1="36" x2="294" y2="198" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M196 76 Q254 114 202 158 Q186 118 196 76 Z" fill="#f8fafc" stroke="#f59e0b" stroke-width="2.5"/>
        <text x="22" y="106" font-size="12" font-weight="900" fill="#fbbf24">EDH Bikonveks</text>
        <text x="22" y="122" font-size="10.5" fill="#cbd5e1">(Lentiform · Dibatasi Sutura)</text>
        <text x="392" y="114" font-size="11.5" font-weight="800" fill="#38bdf8">Midline Shift →</text>
        <text x="392" y="130" font-size="10.5" fill="#cbd5e1">Kompresi Ventrikel</text>
      </svg>`;
    }
    if (item.svgType === 'rad_efusi') {
      return `<svg viewBox="0 0 560 220" class="coass-drill-img" role="img" aria-label="Skema Foto Toraks Efusi Pleura Masif dengan Meniscus Sign">
        <rect width="560" height="220" fill="#0f172a"/>
        <text x="14" y="22" font-size="12" font-weight="800" fill="#94a3b8">CXR PA ERECT (SKEMA) · Perselubungan Homogen + Meniscus Sign</text>
        <text x="24" y="48" font-size="15" font-weight="900" fill="#f8fafc">R</text>
        <text x="522" y="48" font-size="15" font-weight="900" fill="#f8fafc">L</text>
        <ellipse cx="168" cy="120" rx="102" ry="76" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
        <path d="M68 118 Q145 142 268 102 L268 196 L68 196 Z" fill="#e2e8f0" opacity="0.88"/>
        <path d="M68 118 Q145 142 268 102" fill="none" stroke="#38bdf8" stroke-width="3"/>
        <text x="84" y="168" font-size="11.5" font-weight="900" fill="#0f172a">Perselubungan Homogen</text>
        <text x="84" y="183" font-size="10" font-weight="700" fill="#1e293b">Sinus Kostofrenikus Tumpul</text>
        <text x="82" y="96" font-size="11" font-weight="800" fill="#38bdf8">Meniscus Sign (Ellis-Damoiseau)</text>
        <path d="M282 36 Q298 92 310 132" fill="none" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round"/>
        <ellipse cx="406" cy="122" rx="88" ry="74" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
        <text x="278" y="206" font-size="11" font-weight="800" fill="#fbbf24">Mediastinum Terdorong Kontralateral →</text>
      </svg>`;
    }
    if (item.svgType === 'rad_sdh') {
      return `<svg viewBox="0 0 560 220" class="coass-drill-img" role="img" aria-label="Skema CT Kepala Non-Kontras Subdural Hematoma Akut">
        <rect width="560" height="220" fill="#0f172a"/>
        <text x="14" y="22" font-size="12" font-weight="800" fill="#94a3b8">CT KEPALA NON-KONTRAS (SKEMA) · Lesi Hiperdens Bulan Sabit (Konkaf)</text>
        <ellipse cx="280" cy="118" rx="92" ry="84" fill="#334155" stroke="#e2e8f0" stroke-width="7"/>
        <line x1="280" y1="36" x2="298" y2="198" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M222 46 C178 86, 178 152, 224 190 C206 150, 206 88, 222 46 Z" fill="#f8fafc" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="16" y="102" font-size="12" font-weight="900" fill="#38bdf8">SDH Bulan Sabit</text>
        <text x="16" y="118" font-size="10.5" fill="#cbd5e1">(Konkaf · Melewati Sutura)</text>
        <text x="16" y="134" font-size="10" fill="#94a3b8">Ruptur Bridging Veins</text>
        <text x="392" y="114" font-size="11.5" font-weight="800" fill="#fbbf24">Midline Shift →</text>
        <text x="392" y="130" font-size="10.5" fill="#cbd5e1">Sulci Menipis &amp; Efesemen</text>
      </svg>`;
    }
    const entries = Object.entries(item.labPanel || {});
    return `<div class="coass-list-item" style="margin-bottom:10px">
      <div style="font-size:11px;font-weight:800;color:var(--sky-text);margin-bottom:8px">${esc(item.type)} PANEL · FLASH-READ</div>
      <div class="coass-grid-3">
        ${entries.map(([k, v]) => `<div class="coass-card" style="margin:0;padding:10px 12px;border-radius:12px"><div style="font-size:11px;color:var(--muted)">${esc(k)}</div><div style="font-size:16px;font-weight:900;color:var(--text)">${esc(v)}</div></div>`).join('')}
      </div>
    </div>`;
  }

  function renderKieSvg(kie) {
    return `<div class="coass-kie-banner" style="border-left-color:${esc(kie.accent)}">
      <div class="coass-kie-banner-kicker" style="color:${esc(kie.accent)}">LEMBAR EDUKASI PASIEN · ${esc(kie.dept.toUpperCase())}</div>
      <div class="coass-kie-banner-title">${esc(kie.title)}</div>
      <div class="coass-kie-banner-sub">${esc(kie.summary)}</div>
    </div>`;
  }

  /* ── MOD-01: Sim-Konsul DPJP (Guided SBAR Builder) ──────────────────── */
  function renderMod01() {
    const scenarios = window.CLINED_COASS_DATA?.SBAR_SCENARIOS || [];
    const cur = scenarios[uiState.sbarIdx] || scenarios[0];
    if (!cur) return '';
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/cbt-stethoscope.svg" alt="" width="22" height="22"> Latihan Konsul DPJP (SBAR)</h3>
          <small>Susun laporan singkat pasien ke DPJP dalam 2–3 menit.</small>
        </div>
        <div class="coass-row-actions">
          <span class="coass-badge coass-badge-green" id="coassSbarTimer">${formatMMSS(uiState.sbarTimerSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="sbar-timer-toggle">${uiState.sbarTimerId ? 'Jeda' : 'Mulai'}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sbar-timer-reset">↺</button>
        </div>
      </div>
      <div class="coass-field">
        <label for="coassSbarSelect">Kasus (${scenarios.length} Skenario)</label>
        <select id="coassSbarSelect" class="coass-select" data-coass-change="sbar-select">
          ${scenarios.map((s, i) => `<option value="${i}" ${i === uiState.sbarIdx ? 'selected' : ''}>[${esc(s.dept)}] ${esc(s.title)}</option>`).join('')}
        </select>
      </div>
      <div class="coass-list-item">
        <div><b>Vignette:</b> ${esc(cur.vignette)}</div>
        <div style="margin-top:4px"><b>TTV:</b> ${esc(cur.vitals)}</div>
        <div style="margin-top:4px"><b>Penunjang:</b> ${esc(cur.labs)}</div>
      </div>
      <div class="coass-chip-bar" aria-label="Bantu isi cepat">
        <button type="button" class="coass-chip" data-coass-act="sbar-chip" data-part="S">+ Contoh S</button>
        <button type="button" class="coass-chip" data-coass-act="sbar-chip" data-part="B">+ Contoh B</button>
        <button type="button" class="coass-chip" data-coass-act="sbar-chip" data-part="A">+ Contoh A</button>
        <button type="button" class="coass-chip" data-coass-act="sbar-chip" data-part="R">+ Contoh R</button>
      </div>
      <div class="coass-grid-2">
        <div class="coass-field">
          <label for="sbarS">S — Situation</label>
          <textarea id="sbarS" class="coass-textarea" rows="3" data-coass-sbar="S" placeholder="Izin melapor Dok, pasien Bed ...">${esc(uiState.sbarDraft.S)}</textarea>
        </div>
        <div class="coass-field">
          <label for="sbarB">B — Background</label>
          <textarea id="sbarB" class="coass-textarea" rows="3" data-coass-sbar="B" placeholder="Riwayat penyakit, obat, atau faktor risiko...">${esc(uiState.sbarDraft.B)}</textarea>
        </div>
        <div class="coass-field">
          <label for="sbarA">A — Assessment</label>
          <textarea id="sbarA" class="coass-textarea" rows="3" data-coass-sbar="A" placeholder="TTV, PF kritis, hasil EKG/lab, terapi awal...">${esc(uiState.sbarDraft.A)}</textarea>
        </div>
        <div class="coass-field">
          <label for="sbarR">R — Recommendation</label>
          <textarea id="sbarR" class="coass-textarea" rows="3" data-coass-sbar="R" placeholder="Mohon advis terkait terapi / rawat / tindakan...">${esc(uiState.sbarDraft.R)}</textarea>
        </div>
      </div>
      <div class="coass-row-actions">
        <button type="button" class="coass-btn" data-coass-act="sbar-eval">Evaluasi SBAR</button>
        <button type="button" class="coass-btn coass-btn-blue" data-coass-act="sbar-fill-model">Jawaban Ideal</button>
        <button type="button" class="coass-btn coass-btn-wa" data-coass-act="sbar-copy">Salin Teks</button>
      </div>
      ${uiState.sbarFeedback ? `<div class="coass-result-box">
        <div><b>Skor Kelengkapan: ${uiState.sbarFeedback.score}/100</b></div>
        ${uiState.sbarFeedback.missing.length
          ? `<div style="margin-top:6px"><b>Yang perlu dilengkapi:</b><ul style="margin:4px 0 0 18px">${uiState.sbarFeedback.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>`
          : '<div style="margin-top:6px">Keempat blok SBAR dan data vital/penunjang kritis sudah lengkap dan ringkas.</div>'}
      </div>` : ''}
    </div>`;
  }

  /* ── MOD-02: ResepLab (Fornas BPJS SKDI 4A + 8 Tantangan Kasus OSCE) ── */
  function renderMod02() {
    const drugs = window.CLINED_COASS_DATA?.FORNAS_DRUGS || [];
    const cases = window.CLINED_COASS_DATA?.RESEP_CASES || [];
    const curCase = cases[uiState.resepCaseIdx] || cases[0] || null;
    const isCaseMode = uiState.resepMode === 'cases' && Boolean(curCase);
    const q = uiState.fornasQuery.trim().toLowerCase();
    const filtered = q
      ? drugs.filter(d => `${d.diagnosis} ${d.drug} ${d.dept}`.toLowerCase().includes(q))
      : drugs;
    const sel = drugs.find(d => d.id === uiState.fornasSelectedId) || filtered[0] || drugs[0];

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/lab-flask.svg" alt="" width="22" height="22"> Latihan Resep BPJS (Fornas SKDI 4A)</h3>
          <small>Latih penulisan resep pada ${cases.length} kasus ujian OSCE/UKMPPD atau eksplorasi bebas ${drugs.length} obat Fornas + deteksi kontraindikasi.</small>
        </div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="resep-demo">Demo Jebakan</button>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${isCaseMode ? 'active' : ''}" data-coass-act="resep-mode" data-mode="cases">Tantangan Kasus OSCE (${cases.length})</button>
        <button type="button" class="coass-seg-btn ${!isCaseMode ? 'active' : ''}" data-coass-act="resep-mode" data-mode="free">Mode Bebas Fornas (${drugs.length})</button>
      </div>

      ${isCaseMode ? `<div class="coass-list-item" style="margin-bottom:12px;border-color:var(--sky,#1cb0f6)">
        <div class="coass-card-head" style="margin-bottom:6px">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <span class="coass-badge coass-badge-blue">${esc(curCase.dept)}</span>
            <b>${esc(curCase.title)}</b>
          </div>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="resep-case-nav" data-dir="-1">‹</button>
            <small>${uiState.resepCaseIdx + 1}/${cases.length}</small>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="resep-case-nav" data-dir="1">›</button>
          </div>
        </div>
        <div style="font-size:13.2px;line-height:1.55;margin-bottom:8px">${esc(curCase.vignette)}</div>
        <div class="coass-row-actions">
          <button type="button" class="coass-study-chip ${uiState.resepCaseShowTip ? 'is-on' : ''}" data-coass-act="resep-case-tip">${uiState.resepCaseShowTip ? 'Sembunyikan Petunjuk' : 'Lihat Petunjuk Klinis'}</button>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="resep-case-check">Cek Jawaban Kasus ✓</button>
        </div>
        ${uiState.resepCaseShowTip ? `<div style="font-size:12px;color:var(--sky-text);margin-top:6px"><b>Petunjuk:</b> ${esc(curCase.tip)}</div>` : ''}
        ${uiState.resepCaseResult ? `<div class="coass-result-box" style="margin-top:10px">
          <div><b>${uiState.resepCaseResult.ok ? `${duoIco('check-circle')} Resep Tepat &amp; Aman!` : `${duoIco('warning-triangle')} Perlu Koreksi Resep`}</b></div>
          <ul style="margin:6px 0 0 18px;font-size:12.5px">${uiState.resepCaseResult.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
          <div style="margin-top:8px;font-size:12.5px;line-height:1.55"><b>Pembahasan:</b> ${esc(curCase.explanation)}</div>
        </div>` : ''}
      </div>` : ''}

      <div class="coass-grid-2">
        <div>
          <div class="coass-field">
            <label for="coassFornasSearch">Cari Diagnosis atau Obat Fornas</label>
            <input id="coassFornasSearch" class="coass-input" type="search" data-coass-input="fornas-search" value="${esc(uiState.fornasQuery)}" placeholder="Hipertensi, Nifedipin, Amoksisilin, Skabies, Diare...">
          </div>
          <div style="max-height:360px;overflow-y:auto;padding-right:4px">
            ${filtered.map(d => `<button type="button" class="coass-option-btn ${sel && sel.id === d.id ? 'is-correct' : ''}" data-coass-act="fornas-pick" data-id="${esc(d.id)}">
              <div><b>${esc(d.drug)}</b> (${esc(d.strength)}) <span class="coass-badge">${esc(d.dept)}</span></div>
              <div style="font-size:11.5px;opacity:.8">${esc(d.diagnosis)}</div>
            </button>`).join('')}
          </div>
        </div>
        <div>
          ${sel ? `<div class="coass-list-item">
            <div><b>${esc(sel.drug)}</b> · ${esc(sel.form)} ${esc(sel.strength)}</div>
            <div style="font-size:12px;margin-top:4px"><b>Diagnosis:</b> ${esc(sel.diagnosis)}</div>
            <div style="font-size:12px;margin-top:3px"><b>Signa baku:</b> ${esc(sel.signa)} · No. ${esc(sel.qty)} (${sel.duration} hari)</div>
            <div style="font-size:12px;margin-top:3px"><b>Dosis Maks:</b> ${esc(sel.maxDaily)}</div>
            <div class="coass-txt-danger" style="font-size:12px;margin-top:3px"><b>Kontraindikasi:</b> ${esc(sel.contra)}</div>
            <div class="coass-txt-warn" style="font-size:12px;margin-top:3px"><b>Interaksi Penting:</b> ${esc(sel.interaction)}</div>
            <div class="coass-row-actions" style="margin-top:8px">
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="resep-add" data-id="${esc(sel.id)}">+ Masukkan ke E-Resep</button>
            </div>
          </div>` : ''}
          <div class="coass-field">
            <label for="coassResepCond">Kondisi Pasien (cek kontraindikasi otomatis)</label>
            <input id="coassResepCond" class="coass-input" type="text" data-coass-input="resep-cond" value="${esc(uiState.resepCondition)}" placeholder="hamil TM1, eGFR 22, DBD, alergi penisilin...">
          </div>
          <div class="coass-list-item">
            <div class="coass-card-head" style="margin-bottom:6px">
              <b>Draft E-Resep (${uiState.resepItems.length} R/)</b>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="resep-clear">Bersihkan</button>
            </div>
            ${uiState.resepItems.length
              ? uiState.resepItems.map((it, idx) => `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)">
                  <pre style="margin:0;white-space:pre-wrap;font:600 12px/1.4 ui-monospace,monospace">R/ ${esc(it.drug)} ${esc(it.strength)} ${esc(it.form)} No. ${esc(it.qty)}\n   ${esc(it.signa)}</pre>
                  <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="resep-rm" data-idx="${idx}" title="Hapus obat ini">✕</button>
                </div>`).join('')
              : '<div style="font-size:12.5px;color:var(--muted)">Belum ada obat di lembar resep. Pilih obat di kiri lalu tambahkan ke E-Resep.</div>'}
          </div>
          <div class="coass-row-actions">
            ${isCaseMode ? '<button type="button" class="coass-btn" data-coass-act="resep-case-check">Cek Jawaban Kasus ✓</button>' : ''}
            <button type="button" class="coass-btn coass-btn-blue" data-coass-act="resep-validate">Validasi Kontraindikasi</button>
            <button type="button" class="coass-btn coass-btn-wa" data-coass-act="resep-copy">Salin Resep</button>
          </div>
          ${uiState.resepValidation ? `<div class="coass-result-box">
            <b>Hasil Validasi (${uiState.resepValidation.ok ? 'AMAN' : 'PERLU KOREKSI'}):</b>
            <ul style="margin:6px 0 0 18px">${uiState.resepValidation.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
          </div>` : ''}
        </div>
      </div>
    </div>`;
  }

  function getFilteredPenunjang() {
    const drills = window.CLINED_COASS_DATA?.PENUNJANG_DRILLS || [];
    const prog = readPenunjangProg().items || {};
    return drills.filter(d => {
      if (uiState.drillCat !== 'ALL' && d.type !== uiState.drillCat) return false;
      if (uiState.drillOnlyTodo && prog[d.id]?.ok) return false;
      return true;
    });
  }

  function getPenunjangSummary() {
    const drills = window.CLINED_COASS_DATA?.PENUNJANG_DRILLS || [];
    const prog = readPenunjangProg().items || {};
    const mastered = drills.filter(d => prog[d.id]?.ok).length;
    return { mastered, total: drills.length };
  }

  /* ── MOD-03: PenunjangDrill Pro (22 Kasus: EKG, AGD, Lab & Radiologi) ── */
  function renderMod03() {
    const allDrills = window.CLINED_COASS_DATA?.PENUNJANG_DRILLS || [];
    const agdGuide = window.CLINED_COASS_DATA?.AGD_STEP_GUIDE || [];
    const prog = readPenunjangProg().items || {};
    const masteredCount = allDrills.filter(d => prog[d.id]?.ok).length;
    const masteredPct = allDrills.length ? Math.round((masteredCount / allDrills.length) * 100) : 0;
    const list = getFilteredPenunjang();
    const idx = Math.max(0, Math.min(uiState.drillIdx, Math.max(0, list.length - 1)));
    const cur = list[idx] || null;
    const cats = ['ALL', 'EKG', 'AGD', 'LAB', 'RADIOLOGI'];

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/xp-bolt.svg" alt="" width="22" height="22"> Kuis Penunjang: EKG, AGD, Lab &amp; Radiologi</h3>
          <small>Tuntas benar <b>${masteredCount}/${allDrills.length}</b> (${masteredPct}%) · Progres tersimpan otomatis.</small>
        </div>
        <div class="coass-row-actions">
          <span class="coass-badge ${uiState.drillTimerSec <= 15 ? 'coass-badge-red' : 'coass-badge-amber'}" id="coassDrillTimer">${formatMMSS(uiState.drillTimerSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="drill-start-60">60 dtk</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="drill-agd-toggle">Rumus AGD</button>
        </div>
      </div>
      <div class="coass-prog-track" style="margin-bottom:10px"><div class="coass-prog-fill" style="width:${masteredPct}%"></div></div>

      <div class="coass-subnav" style="margin-bottom:10px">
        ${cats.map(c => {
          const cnt = c === 'ALL' ? allDrills.length : allDrills.filter(d => d.type === c).length;
          return `<button type="button" class="coass-pill-btn ${uiState.drillCat === c ? 'active' : ''}" data-coass-act="drill-cat" data-cat="${esc(c)}">${c === 'ALL' ? `Semua (${cnt})` : `${c} (${cnt})`}</button>`;
        }).join('')}
        <button type="button" class="coass-pill-btn ${uiState.drillOnlyTodo ? 'active' : ''}" data-coass-act="drill-toggle-todo">${uiState.drillOnlyTodo ? '✓ Belum Benar Saja' : 'Belum Benar'}</button>
      </div>

      ${uiState.drillShowAgdGuide ? `<div class="coass-list-item" style="margin-bottom:12px">
        <b>Panduan Interpretasi AGD Sistematis (5 Langkah):</b>
        <ol style="margin:6px 0 0 18px;font-size:12.5px;line-height:1.5">${agdGuide.map(g => `<li><b>${esc(g.step)}:</b> ${esc(g.rule)}</li>`).join('')}</ol>
      </div>` : ''}

      ${cur ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
          <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
            <span class="coass-badge coass-badge-blue">${esc(cur.type)}</span>
            ${prog[cur.id]?.ok ? '<span class="coass-badge coass-badge-green">✓ Tuntas</span>' : ''}
            <b>${esc(cur.title)}</b>
          </div>
          <div class="coass-row-actions">
            <small>${idx + 1}/${list.length}</small>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="drill-prev">‹</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="drill-next">›</button>
          </div>
        </div>
        <div class="coass-list-item">${esc(cur.vignette)}</div>
        ${renderDrillVisual(cur)}
        <div style="font-weight:800;margin-bottom:8px">${esc(cur.question)}</div>
        <div>
          ${(() => {
            const items = (cur.options || []).map((opt, origIdx) => ({ opt, origIdx }));
            let h = 2166136261;
            const key = String(cur.id || cur.title || 'pen');
            for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
            for (let i = items.length - 1; i > 0; i--) {
              h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
              const j = h % (i + 1);
              const tmp = items[i]; items[i] = items[j]; items[j] = tmp;
            }
            return items.map(({ opt, origIdx }, dispIdx) => {
              let cls = '';
              if (uiState.drillPicked !== null) {
                if (origIdx === cur.answer) cls = 'is-correct';
                else if (origIdx === uiState.drillPicked) cls = 'is-wrong';
              }
              return `<button type="button" class="coass-option-btn ${cls}" data-coass-act="drill-pick" data-opt="${origIdx}">${String.fromCharCode(65 + dispIdx)}. ${esc(opt)}</button>`;
            }).join('');
          })()}
        </div>
        ${uiState.drillPicked !== null ? `<div class="coass-result-box">
          <div><b>${uiState.drillPicked === cur.answer ? `${duoIco('check-circle')} Tepat!` : `${duoIco('x-circle')} Kurang Tepat`}</b></div>
          <div style="margin-top:4px;line-height:1.58">${esc(cur.explanation)}</div>
          <div class="coass-row-actions" style="margin-top:10px">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="drill-next">Kasus Berikutnya →</button>
            <button type="button" class="coass-study-chip ${uiState.drillSavedPearls[cur.id] ? 'is-on-green' : ''}" data-coass-act="drill-to-pearl" data-id="${esc(cur.id)}" ${uiState.drillSavedPearls[cur.id] ? 'disabled' : ''}>${uiState.drillSavedPearls[cur.id] ? '✓ Tersimpan di Pearls' : '+ Simpan ke Clinical Pearls'}</button>
          </div>
        </div>` : ''}
      ` : `<div class="coass-list-item">Semua kasus penunjang pada filter ini sudah benar! <button type="button" class="coass-btn coass-btn-sm" data-coass-act="drill-toggle-todo">Tampilkan Semua</button></div>`}

      ${uiState.drillZoomImg ? `<div class="coass-uk-lightbox" data-coass-act="drill-zoom-close" role="dialog" aria-modal="true" aria-label="Perbesar gambar penunjang">
        <div class="coass-uk-lightbox-inner">
          <button type="button" class="coass-uk-lightbox-close" data-coass-act="drill-zoom-close" aria-label="Tutup">&times;</button>
          <img class="coass-uk-lightbox-img" src="${esc(uiState.drillZoomImg)}" alt="Perbesaran gambar penunjang">
          <div class="coass-uk-lightbox-cap">Klik di luar gambar untuk menutup</div>
        </div>
      </div>` : ''}
    </div>`;
  }

  /* ── MOD-04: DDx-Tree (10 IGD Chief Complaints + Interactive Ya/Tidak) ─ */
  function renderMod04() {
    const trees = window.CLINED_COASS_DATA?.DDX_TREES || [];
    const cur = trees.find(t => t.id === uiState.ddxId) || trees[0];
    if (!cur) return '';
    const scored = cur.branches.map((b, i) => ({
      b, i,
      flag: uiState.ddxFlags[`${cur.id}_${i}`] || null
    })).sort((a, b) => {
      const rank = v => (v === 'yes' ? 0 : (v === null ? 1 : 2));
      return rank(a.flag) - rank(b.flag);
    });
    const matchedTop = scored.filter(x => x.flag === 'yes');
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/study-lab-brain.svg" alt="" width="22" height="22"> Alur Diagnosis Cepat (DDx IGD)</h3>
          <small>Pilih keluhan utama pasien, lalu klik <b>Ya (+)</b> atau <b>Tidak (−)</b> sesuai gejala yang ditemukan.</small>
        </div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="ddx-reset">↺ Reset</button>
      </div>
      <div class="coass-subnav">
        ${trees.map(t => `<button type="button" class="coass-pill-btn ${t.id === cur.id ? 'active' : ''}" data-coass-act="ddx-pick" data-id="${esc(t.id)}">${t.icon && t.icon.endsWith('.svg') ? `<img class="coass-ico" src="${esc(t.icon)}" alt="" width="16" height="16">` : ''} ${esc(t.title)}</button>`).join('')}
      </div>
      ${matchedTop.length ? `<div class="coass-ddx-top">
        <div style="font-size:11.5px;font-weight:900;color:var(--ok-text);margin-bottom:4px">${duoIco('wrong-target')} KEMUNGKINAN DIAGNOSIS TERKUAT (${matchedTop.length})</div>
        ${matchedTop.map(m => `<div style="font-size:13px;margin-top:4px">• <b>${esc(m.b.yes)}</b> — <span style="color:var(--muted)">${esc(m.b.workup)}</span></div>`).join('')}
      </div>` : ''}
      <div class="coass-alert-red">
        <div>${duoIco('alert-siren')} RED FLAGS WAJIB EKSKLUSI — ${esc(cur.title.toUpperCase())}</div>
        <ul style="margin:6px 0 0 18px;font-weight:600">${cur.redFlags.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      </div>
      <div>
        ${scored.map(({ b, i, flag }) => `<div class="coass-list-item ${flag === 'yes' ? 'is-highlight' : (flag === 'no' ? 'is-dim' : '')}">
          <div class="coass-card-head" style="margin-bottom:4px">
            <span style="font-size:11.5px;font-weight:800;color:var(--sky-text)">PEMBEDA #${i + 1}${flag === 'yes' ? ' · COCOK ✓' : (flag === 'no' ? ' · DIEKSKLUSI' : '')}</span>
            <div class="coass-row-actions">
              <button type="button" class="coass-btn coass-btn-sm ${flag === 'yes' ? '' : 'coass-btn-ghost'}" data-coass-act="ddx-flag" data-key="${esc(cur.id)}_${i}" data-val="yes">Ya (+)</button>
              <button type="button" class="coass-btn coass-btn-sm ${flag === 'no' ? 'coass-btn-danger' : 'coass-btn-ghost'}" data-coass-act="ddx-flag" data-key="${esc(cur.id)}_${i}" data-val="no">Tidak (−)</button>
            </div>
          </div>
          <div style="font-weight:800;margin:3px 0">${esc(b.q)}</div>
          <div><span class="coass-badge coass-badge-green">→ Arah Diagnosis</span> <b>${esc(b.yes)}</b></div>
          <div style="font-size:12.5px;margin-top:4px;color:var(--muted)"><b>Penunjang &amp; Aksi Kunci:</b> ${esc(b.workup)}</div>
        </div>`).join('')}
      </div>
    </div>`;
  }

  /* ── MOD-05: KIE-Visual (8 Local 2D Flat-Vector Patient Sheets) ─────── */
  function renderMod05() {
    const items = window.CLINED_COASS_DATA?.KIE_VISUALS || [];
    const cur = items.find(x => x.id === uiState.kieId) || items[0];
    if (!cur) return '';
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/energy-heart.svg" alt="" width="22" height="22"> Lembar Edukasi Pasien (KIE)</h3>
          <small>Pilih topik edukasi, tunjukkan ke pasien, lalu kirim ringkasannya ke WhatsApp.</small>
        </div>
      </div>
      <div class="coass-subnav">
        ${items.map(k => `<button type="button" class="coass-pill-btn ${k.id === cur.id ? 'active' : ''}" data-coass-act="kie-pick" data-id="${esc(k.id)}">${esc(k.title)}</button>`).join('')}
      </div>
      ${renderKieSvg(cur)}
      <div class="coass-list-item">
        <div style="font-weight:800;margin-bottom:6px">${esc(cur.summary)}</div>
        <ol style="margin:0 0 0 18px;line-height:1.55;font-size:13px">${cur.points.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
      </div>
      <div class="coass-row-actions">
        <a class="coass-btn coass-btn-wa" href="${esc(buildWaUrl(cur.waText))}" target="_blank" rel="noopener noreferrer">${duoIco('phone-wa')} Bagikan ke WhatsApp</a>
        <button type="button" class="coass-btn coass-btn-ghost" data-coass-act="kie-copy" data-id="${esc(cur.id)}">${duoIco('clipboard')} Salin Teks Edukasi</button>
      </div>
    </div>`;
  }

  const STUDY_MASTERY_KEY = 'clined_coass_study_mastery_v1';
  function readStudyMastery() {
    try {
      const raw = JSON.parse(localStorage.getItem(STUDY_MASTERY_KEY) || '{}');
      return {
        cases: raw && typeof raw.cases === 'object' && raw.cases ? raw.cases : {},
        gl: raw && typeof raw.gl === 'object' && raw.gl ? raw.gl : {},
        at: {
          cases: raw?.at && typeof raw.at.cases === 'object' && raw.at.cases ? raw.at.cases : {},
          gl: raw?.at && typeof raw.at.gl === 'object' && raw.at.gl ? raw.at.gl : {}
        }
      };
    } catch {
      return { cases: {}, gl: {}, at: { cases: {}, gl: {} } };
    }
  }
  function toggleStudyMastery(bucket, id) {
    const cur = readStudyMastery();
    const now = Date.now();
    if (cur[bucket][id]) cur[bucket][id] = 0;
    else cur[bucket][id] = 1;
    cur.at[bucket][id] = now;
    try { localStorage.setItem(STUDY_MASTERY_KEY, JSON.stringify(cur)); } catch {}
    return cur;
  }

  function formatStudyText(text) {
    const raw = String(text || '').trim();
    if (!raw) return '<span>-</span>';
    const parts = raw.split(/\s*;\s*/).map(s => s.trim()).filter(Boolean);
    if (parts.length <= 1) return `<div>${esc(raw)}</div>`;
    return `<ul class="coass-study-list">${parts.map(p => {
      const cap = /^[a-z]/.test(p) ? p.charAt(0).toUpperCase() + p.slice(1) : p;
      return `<li>${esc(cap)}</li>`;
    }).join('')}</ul>`;
  }

  /* ── Guideline & Konsensus Resmi per Stase (13 Stase, 2023–2026) ─────── */
  function renderGuidelinesBody(ctx) {
    const gl = window.CLINED_COASS_GUIDELINES;
    const allItems = gl?.ITEMS || [];
    const depts = gl?.DEPARTMENTS || ['IPD', 'Bedah', 'Anak', 'Obgyn'];
    const counts = gl?.countsByDept ? gl.countsByDept() : { ALL: allItems.length };
    const activeStase = ctx?.activeRoom?.department
      ? (gl?.normalizeDept ? gl.normalizeDept(ctx.activeRoom.department) : ctx.activeRoom.department)
      : '';
    const orderedDepts = [...depts].sort((a, b) => (a === activeStase ? -1 : (b === activeStase ? 1 : 0)));
    const curDept = uiState.glDept || 'ALL';
    const curScope = uiState.glScope || 'all';
    const q = String(uiState.glQuery || '').trim().toLowerCase();
    const mastery = readStudyMastery();
    const readMap = mastery.gl || {};
    const readCount = allItems.filter(i => readMap[i.id]).length;
    const readPct = allItems.length ? Math.round((readCount / allItems.length) * 100) : 0;

    const filtered = allItems.filter(item => {
      if (curDept !== 'ALL' && item.dept !== curDept) return false;
      if (curScope !== 'all' && item.scope !== curScope) return false;
      if (uiState.glOnlyUnread && readMap[item.id]) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.org} ${item.dept} ${item.topic} ${item.year} ${(item.keyUpdates || []).join(' ')} ${item.redFlags || ''}`.toLowerCase();
      return hay.includes(q);
    });

    const natCount = allItems.filter(i => (curDept === 'ALL' || i.dept === curDept) && i.scope === 'nasional').length;
    const intCount = allItems.filter(i => (curDept === 'ALL' || i.dept === curDept) && i.scope === 'internasional').length;
    const curDrive = curDept !== 'ALL' ? gl?.DRIVE_STASE?.[curDept] : null;
    const folderHref = curDrive?.folderUrl || gl?.META?.driveGuidelinesUrl || '';
    const pocketHref = curDrive?.pocketPdfUrl || '';

    return `
      <div class="coass-study-bar">
        <div class="coass-study-bar-top">
          <div class="coass-study-prog-meta">
            ${duoIco('check-circle', 16)} <span>Progres Baca Guideline: <b>${readCount}/${allItems.length}</b> (${readPct}%)</span>
          </div>
          <div class="coass-study-toggles">
            <button type="button" class="coass-study-chip ${uiState.glOnlyUnread ? 'is-on' : ''}" data-coass-act="gl-toggle-unread">${uiState.glOnlyUnread ? '✓ Belum Dibaca Saja' : 'Filter Belum Dibaca'}</button>
          </div>
        </div>
        <div class="coass-prog-track"><div class="coass-prog-fill" style="width:${readPct}%"></div></div>
      </div>

      <div class="coass-subnav" style="margin-bottom:8px">
        <button type="button" class="coass-pill-btn ${curDept === 'ALL' ? 'active' : ''}" data-coass-act="gl-dept" data-dept="ALL">Semua (${counts.ALL || allItems.length})</button>
        ${orderedDepts.map(d => `<button type="button" class="coass-pill-btn ${curDept === d ? 'active' : ''}" data-coass-act="gl-dept" data-dept="${esc(d)}">${d === activeStase ? '★ ' : ''}${esc(d)} (${counts[d] || 0})</button>`).join('')}
      </div>

      ${folderHref ? `<div class="coass-drive-strip">
        <div style="font-size:12.5px">
          <b>Perpustakaan PDF Resmi Google Drive${curDept !== 'ALL' ? ` — ${esc(curDept)}` : ''}</b>
          <div style="font-size:11.5px;color:var(--muted)">100% file PDF resmi asli dari penerbit (Kemenkes PNPK, KDIGO, WHO, GINA, GOLD, NICE, ACR, IDAI, PERKENI, CDC).</div>
        </div>
        <div class="coass-row-actions">
          <a class="coass-btn coass-btn-blue coass-btn-sm" href="${esc(folderHref)}" target="_blank" rel="noopener noreferrer">Buka Folder Drive ↗</a>
        </div>
      </div>` : ''}

      <div class="coass-subnav" style="margin-bottom:8px">
        <button type="button" class="coass-pill-btn ${curScope === 'all' ? 'active' : ''}" data-coass-act="gl-scope" data-scope="all">Semua (${natCount + intCount})</button>
        <button type="button" class="coass-pill-btn ${curScope === 'nasional' ? 'active' : ''}" data-coass-act="gl-scope" data-scope="nasional">Nasional / PNPK (${natCount})</button>
        <button type="button" class="coass-pill-btn ${curScope === 'internasional' ? 'active' : ''}" data-coass-act="gl-scope" data-scope="internasional">Internasional (${intCount})</button>
      </div>

      <div class="coass-field">
        <input type="search" class="coass-input" data-coass-input="gl-search" value="${esc(uiState.glQuery)}" placeholder="Cari guideline, organisasi, atau tahun (PERKENI, KDIGO, NICE, ATLS, 2026)...">
      </div>

      <div class="coass-study-stack">
        ${filtered.map(item => {
          const isRead = Boolean(readMap[item.id]);
          const scopeCls = item.scope === 'nasional' ? 'is-nat' : 'is-int';
          return `<details class="coass-study-card ${scopeCls} ${isRead ? 'is-mastered' : ''}" ${q.length >= 2 ? 'open' : ''}>
          <summary>
            <div class="coass-study-sum-main">
              <div class="coass-study-badges">
                <span class="coass-badge coass-badge-blue">${esc(item.dept)}</span>
                <span class="coass-badge ${item.scope === 'nasional' ? 'coass-badge-green' : 'coass-badge-slate'}">${item.scope === 'nasional' ? 'Nasional / PNPK' : 'Internasional'}</span>
                <span class="coass-badge coass-badge-amber">${esc(item.year)}</span>
                <span class="coass-badge coass-badge-slate">${esc(item.topic)}</span>
                ${item.isOfficialPdf ? '<span class="coass-badge coass-badge-green">PDF Resmi</span>' : ''}
                ${isRead ? '<span class="coass-badge coass-badge-green">✓ Sudah Dibaca</span>' : ''}
              </div>
              <div class="coass-study-title">${esc(item.title)}</div>
              <div class="coass-study-sub">${esc(item.org)}</div>
            </div>
            <span class="coass-study-chev" aria-hidden="true">›</span>
          </summary>
          <div class="coass-study-body">
            <div class="coass-study-box ${item.scope === 'nasional' ? 'is-green' : 'is-sky'}">
              <div class="coass-study-lbl"><span>Poin Klinis &amp; Update Terbaru (${esc(item.year)})</span></div>
              <ul class="coass-study-list">
                ${(item.keyUpdates || []).map(u => `<li>${esc(u)}</li>`).join('')}
              </ul>
            </div>
            ${item.redFlags ? `<div class="coass-study-redflag">
              ${duoIco('alert-siren', 18, 'coass-ico')}
              <div><b>Red Flags &amp; Kriteria Eskalasi</b>${esc(item.redFlags)}</div>
            </div>` : ''}
            <div class="coass-study-foot">
              <div class="coass-row-actions">
                ${item.pdfUrl ? `<a class="coass-btn coass-btn-sm" href="${esc(item.pdfUrl)}" target="_blank" rel="noopener noreferrer">Baca ${esc(item.pdfLabel || 'PDF')} ↗</a>` : ''}
                ${item.pdfUrl2 ? `<a class="coass-btn coass-btn-sm" href="${esc(item.pdfUrl2)}" target="_blank" rel="noopener noreferrer">Baca ${esc(item.pdfLabel2 || 'PDF 2')} ↗</a>` : ''}
                ${item.sourceUrl ? `<a class="coass-btn coass-btn-blue coass-btn-sm" href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.sourceLabel || 'Portal Resmi')} ↗</a>` : ''}
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="gl-copy" data-id="${esc(item.id)}">Salin</button>
              </div>
              <button type="button" class="coass-study-chip ${isRead ? 'is-on-green' : ''}" data-coass-act="gl-master" data-id="${esc(item.id)}">${isRead ? '✓ Sudah Dibaca' : 'Tandai Dibaca'}</button>
            </div>
          </div>
        </details>`;
        }).join('') || '<div class="coass-list-item">Tidak ada guideline yang cocok dengan filter atau kata kunci.</div>'}
      </div>

      ${gl?.META?.disclaimer ? `<div style="font-size:11.5px;color:var(--muted);margin-top:10px">${esc(gl.META.disclaimer)}</div>` : ''}
    `;
  }

  function renderGuidelinesPage(ctx) {
    const total = window.CLINED_COASS_GUIDELINES?.ITEMS?.length || 0;
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/materials-books.svg" alt="" width="22" height="22"> Guideline &amp; Konsensus per Stase</h3>
          <small>${total} pedoman resmi terbaru (2023–2026) lintas 19 stase · Nasional (Kemenkes PNPK/Perhimpunan/MUI) &amp; Internasional.</small>
        </div>
      </div>
      ${renderGuidelinesBody(ctx)}
    </div>`;
  }

  /* ── MOD-09: Panduan Klinis (5 Clean Tabs: 125 Kasus 13 Stase | Auskultasi | Guideline | Protap RS | KIE) ─ */
  function renderMod09(ctx) {
    const tab = uiState.khTab || 'cases';
    const topics = window.CLINED_COASS_CLINICAL?.TOPICS || [];
    const gl = window.CLINED_COASS_GUIDELINES;
    const allDepts = window.CLINED_COASS_DATA?.DEPARTMENTS || ['IPD', 'Bedah', 'Anak', 'Obgyn'];
    const activeStase = ctx?.activeRoom?.department
      ? (gl?.normalizeDept ? gl.normalizeDept(ctx.activeRoom.department) : ctx.activeRoom.department)
      : '';
    const orderedDepts = [...allDepts].sort((a, b) => (a === activeStase ? -1 : (b === activeStase ? 1 : 0)));
    const deptCounts = {};
    topics.forEach(t => { deptCounts[t.department] = (deptCounts[t.department] || 0) + 1; });

    const mastery = readStudyMastery();
    const doneMap = mastery.cases || {};
    const doneCount = topics.filter(t => doneMap[t.slug]).length;
    const donePct = topics.length ? Math.round((doneCount / topics.length) * 100) : 0;

    const q = uiState.khQuery.trim().toLowerCase();
    const filtered = topics.filter(t => {
      if (uiState.khDept !== 'ALL' && t.department !== uiState.khDept) return false;
      if (uiState.khOnlyUnmastered && doneMap[t.slug]) return false;
      if (!q) return true;
      return `${t.title} ${t.department} ${t.skdi} ${t.approach} ${t.workup} ${t.interpretation} ${t.management} ${t.redFlags} ${t.refEdition}`.toLowerCase().includes(q);
    });
    const protaps = (ctx.protaps || []).filter(p => uiState.khShowArchivedProtap ? p.status === 'archived' : p.status !== 'archived');
    const canManageProtap = ctx.activeRoom && ['chief', 'co_chief'].includes(ctx.activeRoom.role);

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/materials-books.svg" alt="" width="22" height="22"> Panduan Klinis</h3>
          <small>${topics.length} kasus &amp; panduan terverifikasi lintas 19 stase, auskultasi &amp; PF, guideline 2024–2026, protap RS, &amp; KIE.</small>
        </div>
      </div>
      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${tab === 'cases' ? 'active' : ''}" data-coass-act="kh-tab" data-tab="cases">${topics.length} Kasus</button>
        <button type="button" class="coass-seg-btn ${tab === 'ausc' ? 'active' : ''}" data-coass-act="kh-tab" data-tab="ausc">Auskultasi &amp; PF</button>
        <button type="button" class="coass-seg-btn ${tab === 'guidelines' ? 'active' : ''}" data-coass-act="kh-tab" data-tab="guidelines">Guideline</button>
        <button type="button" class="coass-seg-btn ${tab === 'protap' ? 'active' : ''}" data-coass-act="kh-tab" data-tab="protap">Protap RS</button>
        <button type="button" class="coass-seg-btn ${tab === 'kie' ? 'active' : ''}" data-coass-act="kh-tab" data-tab="kie">KIE</button>
      </div>

      ${tab === 'ausc' ? (window.CLINED_COASS_AUSCULTATION?.renderPanel?.({ compact: true }) || '') : ''}
      ${tab === 'guidelines' ? renderGuidelinesBody(ctx) : ''}

      ${tab === 'cases' ? `
        <div class="coass-study-bar">
          <div class="coass-study-bar-top">
            <div class="coass-study-prog-meta">
              ${duoIco('medal-badge', 16)} <span>Progres Belajar: <b>${doneCount}/${topics.length}</b> Kasus Dikuasai (${donePct}%)</span>
            </div>
            <div class="coass-study-toggles">
              <button type="button" class="coass-study-chip ${uiState.khRecallMode ? 'is-on' : ''}" data-coass-act="kh-toggle-recall" title="Sembunyikan Interpretasi &amp; Tatalaksana untuk latihan active recall">${uiState.khRecallMode ? '✓ Mode Hafalan Aktif' : 'Mode Hafalan (Active Recall)'}</button>
              <button type="button" class="coass-study-chip ${uiState.khOnlyUnmastered ? 'is-on-green' : ''}" data-coass-act="kh-toggle-unmastered">${uiState.khOnlyUnmastered ? '✓ Belum Paham Saja' : 'Belum Paham'}</button>
              <button type="button" class="coass-study-chip ${uiState.khExpandAll ? 'is-on' : ''}" data-coass-act="kh-toggle-expand">${uiState.khExpandAll ? 'Tutup Semua' : 'Buka Semua'}</button>
            </div>
          </div>
          <div class="coass-prog-track"><div class="coass-prog-fill" style="width:${donePct}%"></div></div>
        </div>

        <div class="coass-subnav">
          <button type="button" class="coass-pill-btn ${uiState.khDept === 'ALL' ? 'active' : ''}" data-coass-act="kh-dept" data-dept="ALL">Semua (${topics.length})</button>
          ${orderedDepts.map(d => `<button type="button" class="coass-pill-btn ${uiState.khDept === d ? 'active' : ''}" data-coass-act="kh-dept" data-dept="${esc(d)}">${d === activeStase ? '★ ' : ''}${esc(d)} (${deptCounts[d] || 0})</button>`).join('')}
        </div>
        <div class="coass-field">
          <input type="search" class="coass-input" data-coass-input="kh-search" value="${esc(uiState.khQuery)}" placeholder="Cari penyakit, skor, obat, atau tanda bahaya (STEMI, KAD, Parkland, PEB, Stroke, Glaukoma)...">
        </div>
        <div class="coass-study-stack">
          ${filtered.map(t => {
            const isMastered = Boolean(doneMap[t.slug]);
            const isRevealed = !uiState.khRecallMode || Boolean(uiState.khRevealed[t.slug]);
            const shouldOpen = uiState.khExpandAll || q.length >= 2;
            return `<details class="coass-study-card ${isMastered ? 'is-mastered' : ''}" ${shouldOpen ? 'open' : ''}>
              <summary>
                <div class="coass-study-sum-main">
                  <div class="coass-study-badges">
                    <span class="coass-badge coass-badge-blue">${esc(t.department)}</span>
                    <span class="coass-badge coass-badge-slate">SKDI ${esc(t.skdi)}</span>
                    <span class="coass-badge coass-badge-amber">${esc(t.refEdition)}</span>
                    ${isMastered ? '<span class="coass-badge coass-badge-green">✓ Paham</span>' : ''}
                  </div>
                  <div class="coass-study-title">${esc(t.title)}</div>
                </div>
                <span class="coass-study-chev" aria-hidden="true">›</span>
              </summary>
              <div class="coass-study-body">
                <div class="coass-study-grid">
                  <div class="coass-study-box is-teal">
                    <div class="coass-study-lbl"><span>1. Pendekatan &amp; Gejala Kunci</span></div>
                    ${formatStudyText(t.approach)}
                  </div>
                  <div class="coass-study-box is-sky">
                    <div class="coass-study-lbl"><span>2. Pemeriksaan Penunjang</span></div>
                    ${formatStudyText(t.workup)}
                  </div>
                  <div class="coass-study-box is-indigo ${isRevealed ? '' : 'coass-recall-mask is-hidden'}" ${isRevealed ? '' : `data-coass-act="kh-reveal" data-slug="${esc(t.slug)}"`}>
                    <div class="coass-study-lbl"><span>3. Interpretasi &amp; Kriteria</span>${!isRevealed ? '<span>Uji Ingatan</span>' : ''}</div>
                    <div class="coass-recall-text">${formatStudyText(t.interpretation)}</div>
                    ${!isRevealed ? '<span class="coass-recall-hint">Klik untuk membuka jawaban</span>' : ''}
                  </div>
                  <div class="coass-study-box is-green ${isRevealed ? '' : 'coass-recall-mask is-hidden'}" ${isRevealed ? '' : `data-coass-act="kh-reveal" data-slug="${esc(t.slug)}"`}>
                    <div class="coass-study-lbl"><span>4. Tatalaksana Lini-1</span>${!isRevealed ? '<span>Uji Ingatan</span>' : ''}</div>
                    <div class="coass-recall-text">${formatStudyText(t.management)}</div>
                    ${!isRevealed ? '<span class="coass-recall-hint">Klik untuk membuka jawaban</span>' : ''}
                  </div>
                </div>
                <div class="coass-study-redflag">
                  ${duoIco('alert-siren', 18, 'coass-ico')}
                  <div><b>Red Flags &amp; Tanda Bahaya</b>${esc(t.redFlags)}</div>
                </div>
                <div class="coass-study-foot">
                  <span class="coass-study-ref">${duoIco('check-circle', 14, 'coass-ico coass-ico-sm')} Terverifikasi: <b>${esc(t.refEdition)}</b> · Ikuti instruksi DPJP &amp; Protap RS.</span>
                  <div class="coass-row-actions">
                    <button type="button" class="coass-study-chip" data-coass-act="coass-jump-stase" data-target="ukmppd" data-dept="${esc(t.department)}">Latihan UKMPPD ›</button>
                    <button type="button" class="coass-study-chip" data-coass-act="kh-to-pearl" data-slug="${esc(t.slug)}">+ Pearl</button>
                    <button type="button" class="coass-study-chip" data-coass-act="kh-copy" data-slug="${esc(t.slug)}">Salin</button>
                    <button type="button" class="coass-study-chip ${isMastered ? 'is-on-green' : ''}" data-coass-act="kh-master" data-slug="${esc(t.slug)}">${isMastered ? '✓ Sudah Paham' : 'Tandai Paham'}</button>
                  </div>
                </div>
              </div>
            </details>`;
          }).join('') || '<div class="coass-list-item">Tidak ada topik yang cocok dengan filter atau kata kunci.</div>'}
        </div>
      ` : ''}

      ${tab === 'protap' ? `
        <div class="coass-card-head" style="margin-bottom:10px">
          <div>
            <b>Protap Lokal ${ctx.activeHospital ? esc(ctx.activeHospital.name) : 'RS Jejaring'}</b>
            <div style="font-size:12px;color:var(--muted)">Catatan kebiasaan DPJP dan protap lokal per RS.</div>
          </div>
          <div class="coass-row-actions">
            ${ctx.activeHospital ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-protap-form">${uiState.showProtapForm ? 'Tutup' : '+ Tulis Protap'}</button>` : ''}
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="kh-toggle-archived">
              ${uiState.khShowArchivedProtap ? '← Aktif' : 'Arsip'}
            </button>
          </div>
        </div>
        ${ctx.activeHospital ? `
          ${uiState.showProtapForm ? `<form id="coassProtapForm" class="coass-list-item" data-coass-submit="protap-create">
            <div class="coass-grid-2">
              <div class="coass-field"><label>Judul Protap / Kebiasaan DPJP</label><input name="title" class="coass-input" required placeholder="Contoh: Protap Infus KAD di IGD RS ini"></div>
              <div class="coass-field"><label>Departemen</label>
                <select name="department" class="coass-select">
                  ${(window.CLINED_COASS_DATA?.DEPARTMENTS || ['IPD', 'Bedah', 'Anak', 'Obgyn']).map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="coass-field"><label>Isi Ringkas Protap (Tanpa Identitas Pasien)</label><textarea name="body" class="coass-textarea" rows="2" required placeholder="Tulis poin praktis yang sering dipakai di RS ini..."></textarea></div>
            <div class="coass-row-actions">
              <button type="submit" class="coass-btn coass-btn-sm">${duoIco('save-disk')} Simpan Protap</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-protap-form">Batal</button>
            </div>
          </form>` : ''}
          ${protaps.map(p => `<div class="coass-list-item">
            <div class="coass-card-head" style="margin-bottom:4px">
              <div>
                ${p.status === 'pinned' ? `<span class="coass-badge coass-badge-amber">${duoIco('pin', 13, 'coass-ico coass-ico-sm')} PIN</span> ` : ''}
                <span class="coass-badge">${esc(p.department)}</span>
                <b>${esc(p.topic_slug)}</b>
              </div>
              <span class="coass-badge ${p.status === 'archived' ? 'coass-badge-slate' : 'coass-badge-green'}">${esc(p.status)}</span>
            </div>
            <div style="font-size:13px;white-space:pre-wrap;margin:6px 0">${esc(p.content)}</div>
            <div style="font-size:11.5px;opacity:.78;margin-bottom:6px">
              Ditulis oleh <b>${esc(p.created_by_name || 'Co-Ass')}</b>${p.updated_by_name ? ` · Diperbarui ${esc(p.updated_by_name)}` : ''}
            </div>
            <div class="coass-row-actions">
              <button type="button" class="coass-btn coass-btn-sm ${p.my_vote === 'valid' ? '' : 'coass-btn-ghost'}" data-coass-act="protap-vote" data-id="${esc(p.id)}" data-vote="valid">${duoIco('check-circle', 14, 'coass-ico coass-ico-sm')} Valid (${Number(p.valid_votes || 0)})</button>
              <button type="button" class="coass-btn coass-btn-sm ${p.my_vote === 'outdated' ? 'coass-btn-danger' : 'coass-btn-ghost'}" data-coass-act="protap-vote" data-id="${esc(p.id)}" data-vote="outdated">${duoIco('warning-triangle', 14, 'coass-ico coass-ico-sm')} Usang (${Number(p.outdated_flags || 0)})</button>
              ${canManageProtap ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="protap-status" data-id="${esc(p.id)}" data-status="${p.status === 'pinned' ? 'active' : 'pinned'}">${p.status === 'pinned' ? 'Lepas Pin' : `${duoIco('pin', 14, 'coass-ico coass-ico-sm')} Pin`}</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="protap-status" data-id="${esc(p.id)}" data-status="${p.status === 'archived' ? 'active' : 'archived'}">${p.status === 'archived' ? 'Aktifkan' : 'Arsipkan'}</button>` : ''}
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="protap-delete" data-id="${esc(p.id)}">${duoIco('trash', 14, 'coass-ico coass-ico-sm')} Hapus</button>
            </div>
          </div>`).join('') || '<div class="coass-list-item">Belum ada protap lokal di RS ini. Klik <b>+ Tulis Protap</b> di atas.</div>'}
        ` : `<div class="coass-empty-cta">
          <img src="assets/icons/duo/hospital.svg" alt="" width="40" height="40">
          <b>Pilih Room RS Dulu</b>
          <p>Gabung atau buat Room Stase RS agar Protap otomatis menyesuaikan rumah sakitmu.</p>
          <button type="button" class="coass-btn" data-coass-act="go" data-view="rooms">Buka Room RS</button>
        </div>`}
      ` : ''}

      ${tab === 'kie' ? renderMod05() : ''}
    </div>`;
  }

  /* ── Arsip Stase RS (9 Kategori + DPJP + Warning Tag) ───────────────── */
  function renderReferatPanel(ctx) {
    if (window.CLINED_COASS_ROTATION?.renderArsipStasePanel) {
      return window.CLINED_COASS_ROTATION.renderArsipStasePanel(ctx, uiState.showReferatForm);
    }
    const room = ctx.activeRoom;
    const canApprove = room && ['chief', 'co_chief'].includes(room.role);
    const roomHospName = room?.hospital_name || ctx.activeHospital?.name || 'RS Aktif';
    const roomDept = room?.department || '';
    const scope = ctx.referatScope === 'rs' ? 'rs' : 'room';
    const refFiles = ctx.referatFiles || [];

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>Arsip Referat — ${esc(roomHospName)}${scope === 'room' && roomDept ? ` · ${esc(roomDept)}` : ''}</h3>
          <small>Otomatis sesuai Room aktif · PDF terbaca aman dengan watermark Nama &amp; NPM.</small>
        </div>
        ${room ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-referat-form">${uiState.showReferatForm ? 'Tutup' : '+ Unggah PDF'}</button>` : ''}
      </div>

      ${room && uiState.showReferatForm ? `<form class="coass-list-item" data-coass-submit="referat-upload">
        <div class="coass-grid-2">
          <div class="coass-field"><label>Judul Referat / Jurnal PDF</label><input name="title" class="coass-input" required placeholder="Referat KAD 2026"></div>
          <div class="coass-field"><label>File PDF (Maks 15 MB)</label><input name="pdfFile" type="file" accept="application/pdf" class="coass-input" required></div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:8px">
          <input type="checkbox" name="optIn" required> Saya menyetujui PDF ini masuk ke arsip <b>${esc(roomHospName)} · ${esc(roomDept)}</b> secara sukarela.
        </label>
        <div class="coass-row-actions">
          <button type="submit" class="coass-btn coass-btn-sm">Unggah PDF</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-referat-form">Batal</button>
        </div>
      </form>` : ''}

      ${room ? `<div class="coass-subnav" style="margin-bottom:10px">
        <button type="button" class="coass-pill-btn ${scope === 'room' ? 'active' : ''}" data-coass-act="referat-scope" data-scope="room">Stase ${esc(roomDept)}</button>
        <button type="button" class="coass-pill-btn ${scope === 'rs' ? 'active' : ''}" data-coass-act="referat-scope" data-scope="rs">Semua Stase di RS Ini</button>
      </div>` : ''}

      ${refFiles.map(f => {
        const shareUrl = room
          ? `${location.origin}${location.pathname}?coass_room=${encodeURIComponent(room.invite_code)}&coass_ref=${f.id}`
          : `${location.origin}${location.pathname}?coass_ref=${f.id}`;
        const canOpen = Boolean(f.is_owner_room || f.has_approved_access);
        return `<div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:4px">
            <div><b>${esc(f.title)}</b> <small>(${Number(f.file_size_mb || 0).toFixed(2)} MB · ${esc(f.department)})</small></div>
            <span class="coass-badge ${canOpen ? 'coass-badge-green' : 'coass-badge-amber'}">${canOpen ? 'Terbuka' : 'Terkunci'}</span>
          </div>
          <div class="coass-row-actions">
            ${canOpen
              ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="referat-open" data-id="${esc(f.id)}" data-title="${esc(f.title)}">Baca PDF</button>`
              : `<button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="referat-request" data-id="${esc(f.id)}">Minta Akses</button>`}
            <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(buildWaUrl(`Izin Chief, mohon acc akses Referat "${f.title}" di CLINED Co-Ass: ${shareUrl}`))}" target="_blank" rel="noopener noreferrer">WA Chief</a>
            ${(f.is_owner_room || ctx.me?.role === 'admin') ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="referat-delete" data-id="${esc(f.id)}">Hapus</button>` : ''}
          </div>
        </div>`;
      }).join('') || `<div class="coass-list-item">Belum ada file Referat di ${esc(roomHospName)}${scope === 'room' && roomDept ? ` (${esc(roomDept)})` : ''}.</div>`}

      ${canApprove && (ctx.referatRequests || []).length ? `<div class="coass-list-item" style="margin-top:10px">
        <b>Permintaan Akses Masuk (Chief/Co-Chief):</b>
        ${ctx.referatRequests.map(rq => `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line);margin-top:6px">
          <span style="font-size:12.5px"><b>${esc(rq.requester_name)}</b> (${esc(rq.requester_hospital_name || '')}) → <i>${esc(rq.referat_title)}</i> <span class="coass-badge">${esc(rq.status)}</span></span>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="referat-decide" data-id="${esc(rq.id)}" data-decision="approved">✓ Setujui</button>
            <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="referat-decide" data-id="${esc(rq.id)}" data-decision="revoked">✕ Tolak</button>
          </div>
        </div>`).join('')}
      </div>` : ''}
    </div>`;
  }

  /* ── MOD-07: Bedah Jurnal (PICO) & Bank Penguji ─────────────────────── */
  function renderMod07(ctx) {
    const depts = window.CLINED_COASS_DATA?.DEPARTMENTS || ['IPD', 'Bedah', 'Anak', 'Obgyn'];
    const tab = uiState.appraiseTab === 'examiner' ? 'examiner' : 'pico';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/bookmark-ribbon.svg" alt="" width="22" height="22"> Bedah Jurnal &amp; Penguji</h3>
          <small>Catatan bedah jurnal (PICO/VIA) dan bank pertanyaan penguji RS.</small>
        </div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="go" data-view="referat">Arsip Referat ›</button>
      </div>
      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${tab === 'pico' ? 'active' : ''}" data-coass-act="appraise-tab" data-tab="pico">Bedah Jurnal (PICO)</button>
        <button type="button" class="coass-seg-btn ${tab === 'examiner' ? 'active' : ''}" data-coass-act="appraise-tab" data-tab="examiner">Bank Penguji</button>
      </div>

      ${tab === 'pico' ? `
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>Catatan Bedah Jurnal (${(ctx.appraiseNotes || []).length})</b>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-appraise-form">${uiState.showAppraiseForm ? '✕ Tutup' : '+ Catatan Baru'}</button>
        </div>
        ${uiState.showAppraiseForm ? `<form class="coass-list-item" data-coass-submit="appraise-save">
          <div class="coass-grid-2">
            <div class="coass-field"><label>Judul Jurnal / Referat</label><input name="title" class="coass-input" required placeholder="Contoh: Efektivitas SGLT2i pada PGK Non-DM"></div>
            <div class="coass-field"><label>Desain Studi</label>
              <select name="studyDesign" class="coass-select">
                <option>RCT</option><option>Cohort</option><option>Case-Control</option><option>Cross-Sectional</option><option>Diagnostic</option><option>Systematic Review / Meta-Analysis</option>
              </select>
            </div>
          </div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>P (Population)</label><input name="picoP" class="coass-input" placeholder="Pasien PGK stadium 2-4..."></div>
            <div class="coass-field"><label>I (Intervention)</label><input name="picoI" class="coass-input" placeholder="Dapagliflozin 10 mg..."></div>
            <div class="coass-field"><label>C (Comparison)</label><input name="picoC" class="coass-input" placeholder="Plasebo + terapi standar..."></div>
            <div class="coass-field"><label>O (Outcome)</label><input name="picoO" class="coass-input" placeholder="Penurunan eGFR >=50%, kematian..."></div>
          </div>
          <div class="coass-field"><label>Ringkasan VIA (Validity · Importance · Applicability)</label><textarea name="viaSummary" class="coass-textarea" rows="2" placeholder="Randomisasi baik, NNT=19, tersedia di RS Indonesia..."></textarea></div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${duoIco('save-disk')} Simpan Catatan</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-appraise-form">Batal</button>
          </div>
        </form>` : ''}
        ${(ctx.appraiseNotes || []).map(n => {
          const pico = n.pico_json || {};
          const via = n.via_json || {};
          return `<div class="coass-list-item">
            <div class="coass-card-head" style="margin-bottom:4px">
              <div><b>${esc(n.title)}</b> <span class="coass-badge">${esc(n.study_design)}</span></div>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="appraise-delete" data-id="${esc(n.id)}">${duoIco('trash', 14, 'coass-ico coass-ico-sm')} Hapus</button>
            </div>
            <div style="font-size:12px;margin-top:4px"><b>P:</b> ${esc(pico.P || '-')} | <b>I:</b> ${esc(pico.I || '-')} | <b>C:</b> ${esc(pico.C || '-')} | <b>O:</b> ${esc(pico.O || '-')}</div>
            ${via.summary || n.notes ? `<div style="font-size:12px;margin-top:4px">${esc(via.summary || n.notes)}</div>` : ''}
          </div>`;
        }).join('') || '<div class="coass-list-item">Belum ada catatan bedah jurnal. Klik <b>+ Catatan Baru</b> di atas.</div>'}
      ` : ''}

      ${tab === 'examiner' ? `
        <div class="coass-card-head" style="margin-bottom:8px">
          <b>Pertanyaan Penguji ${ctx.activeHospital ? `— ${esc(ctx.activeHospital.name)}` : ''} (${(ctx.examinerQuestions || []).length})</b>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-examiner-form">${uiState.showExaminerForm ? 'Tutup' : '+ Tambah Pertanyaan'}</button>
        </div>
        ${uiState.showExaminerForm ? `<form class="coass-list-item" data-coass-submit="examiner-add">
          <div class="coass-grid-2">
            <div class="coass-field"><label>Departemen</label>
              <select name="department" class="coass-select">${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
            </div>
            <div class="coass-field"><label>Topik / Desain</label><input name="studyDesign" class="coass-input" placeholder="RCT / Diagnostik / Kasus"></div>
          </div>
          <div class="coass-field"><label>Pertanyaan Penguji</label><input name="question" class="coass-input" required placeholder="Contoh: Kenapa memilih NNT dibanding OR pada jurnal ini?"></div>
          <div class="coass-field"><label>Poin Jawaban Kunci</label><textarea name="answerPoints" class="coass-textarea" rows="2" placeholder="Ringkas jawaban yang diharapkan penguji..."></textarea></div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${duoIco('save-disk')} Simpan Pertanyaan</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="toggle-examiner-form">Batal</button>
          </div>
        </form>` : ''}
        ${(ctx.examinerQuestions || []).map(q => `<div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:4px">
            <div><span class="coass-badge">${esc(q.department)}</span> <span class="coass-badge coass-badge-slate">${esc(q.study_design)}</span> <b>${esc(q.question_text)}</b></div>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="examiner-delete" data-id="${esc(q.id)}">${duoIco('trash', 14, 'coass-ico coass-ico-sm')} Hapus</button>
          </div>
          ${q.suggested_answer ? `<div style="font-size:12.5px;margin-top:4px;color:var(--muted)">${esc(q.suggested_answer)}</div>` : ''}
        </div>`).join('') || '<div class="coass-list-item">Belum ada pertanyaan penguji di RS ini. Klik <b>+ Tambah Pertanyaan</b> di atas.</div>'}
      ` : ''}
    </div>`;
  }

  /* ── MOD-10: Jadwal Jaga (Clean Table First, Collapsible Chief Config) ─ */
  function renderMod10(ctx) {
    if (!ctx.activeRoom) {
      return `<div class="coass-card"><div class="coass-empty-cta">
        <img src="assets/icons/duo/calendar-exam.svg" alt="" width="44" height="44">
        <b>Belum Ada Room Stase Aktif</b>
        <p>Buat atau gabung Room RS di atas untuk membagi jadwal jaga adil, tukar shift 2-arah, dan ekspor ke Google Calendar.</p>
      </div></div>`;
    }
    const isChief = ['chief', 'co_chief'].includes(ctx.activeRoom.role);
    const schedules = ctx.jagaSchedules || [];
    const swaps = ctx.jagaSwaps || [];
    const holidays = ctx.jagaHolidays || [];
    const showCfg = isChief && (uiState.showJagaConfig || schedules.length === 0);
    const roomTitle = `${ctx.activeRoom.department} — ${ctx.activeRoom.hospital_name || ''}`;
    const waScheduleText = `Jadwal Jaga ${roomTitle}:\n` +
      schedules.slice(0, 31).map(s => `- ${String(s.shift_date).slice(0, 10)} (${s.post_name || 'Jaga Malam'}): ${s.assigned_name || 'Co-Ass'}`).join('\n');

    const rot = window.CLINED_COASS_ROTATION;
    const jagaTab = rot?.getUiState?.().jagaSubTab === 'poli' ? 'poli' : 'malam';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>Jadwal Jaga &amp; Poli — ${esc(roomTitle)}</h3>
          <small>Pembagian jaga malam adil, matriks Poli &amp; Bangsal Senin–Sabtu, tukar shift, &amp; ekspor kalender.</small>
        </div>
        <div class="coass-row-actions">
          ${jagaTab === 'malam' && isChief ? `<button type="button" class="coass-btn coass-btn-sm" data-coass-act="toggle-jaga-config">${showCfg ? 'Tutup Pengaturan' : 'Atur Jadwal'}</button>` : ''}
          ${jagaTab === 'malam' ? `<a class="coass-btn coass-btn-blue coass-btn-sm" href="/api/coass/jaga/ics?roomId=${encodeURIComponent(ctx.activeRoom.id)}" target="_blank" rel="noopener noreferrer">Kalender .ics</a>
          <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(buildWaUrl(waScheduleText))}" target="_blank" rel="noopener noreferrer">Kirim WA</a>` : ''}
        </div>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${jagaTab === 'malam' ? 'active' : ''}" data-coass-act="rot-jaga-sub" data-tab="malam">Jadwal Jaga Malam (${schedules.length})</button>
        <button type="button" class="coass-seg-btn ${jagaTab === 'poli' ? 'active' : ''}" data-coass-act="rot-jaga-sub" data-tab="poli">Matriks Poli &amp; Bangsal${(ctx.poliConflicts || []).length ? ` (${ctx.poliConflicts.length} Konflik)` : ''}</button>
      </div>

      ${jagaTab === 'poli' && rot ? rot.renderPoliBangsalPanel(ctx) : `

      ${showCfg ? `<div class="coass-grid-2" style="margin-bottom:10px">
        <form class="coass-list-item" data-coass-submit="jaga-holiday">
          <b>1. Tandai Tanggal Merah (Opsional)</b>
          <div class="coass-grid-2" style="margin-top:6px">
            <input name="holidayDate" type="date" class="coass-input" required>
            <input name="label" class="coass-input" placeholder="Nama Hari Libur">
          </div>
          <button type="submit" class="coass-btn coass-btn-sm" style="margin-top:8px">+ Tambah Libur</button>
          ${holidays.length ? `<div class="coass-chip-bar" style="margin-top:8px">${holidays.map(h => `<button type="button" class="coass-chip" data-coass-act="jaga-holiday-del" data-date="${esc(String(h.holiday_date).slice(0, 10))}" title="Hapus tanggal merah">${esc(String(h.holiday_date).slice(0, 10))} (${esc(h.label)}) ✕</button>`).join('')}</div>` : ''}
        </form>
        <form class="coass-list-item" data-coass-submit="jaga-generate">
          <b>2. Buat Jadwal Otomatis</b>
          <div class="coass-grid-2" style="margin-top:6px">
            <input name="startDate" type="date" class="coass-input" value="${esc(String(ctx.activeRoom.start_date || new Date().toISOString().slice(0, 10)).slice(0, 10))}" required>
            <input name="endDate" type="date" class="coass-input" value="${esc(String(ctx.activeRoom.end_date || new Date(Date.now() + 13 * 86400000).toISOString().slice(0, 10)).slice(0, 10))}" required>
          </div>
          <div class="coass-field" style="margin-top:6px"><label>Pos Jaga (pisah koma)</label><input name="posts" class="coass-input" value="Jaga Malam" placeholder="IGD, Bangsal, VK"></div>
          <div class="coass-row-actions">
            <button type="submit" class="coass-btn coass-btn-sm">${duoIco('xp-bolt', 14, 'coass-ico coass-ico-sm')} Buat Jadwal Adil</button>
            ${schedules.length ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="jaga-clear">${duoIco('trash', 14, 'coass-ico coass-ico-sm')} Reset</button>` : ''}
          </div>
        </form>
      </div>` : ''}

      <div class="coass-table-wrap">
        <table class="coass-table">
          <thead><tr><th>Tanggal</th><th>Pos</th><th>Petugas</th><th>Aksi</th></tr></thead>
          <tbody>
            ${schedules.map(s => `<tr>
              <td><b>${esc(String(s.shift_date).slice(0, 10))}</b></td>
              <td>${esc(s.post_name || 'Jaga Malam')} ${s.is_locked ? `<span class="coass-badge coass-badge-amber">${duoIco('lock', 12, 'coass-ico coass-ico-sm')} Terkunci</span>` : ''}</td>
              <td>${esc(s.assigned_name || s.assigned_username || 'Co-Ass')}</td>
              <td>
                ${String(s.assigned_user_id) === String(ctx.me?.id || '') && !s.is_locked
                  ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="jaga-swap-open" data-id="${esc(s.id)}" data-date="${esc(String(s.shift_date).slice(0, 10))}">${duoIco('refresh-sync', 14, 'coass-ico coass-ico-sm')} Tukar</button>`
                  : ''}
              </td>
            </tr>`).join('') || '<tr><td colspan="4">Belum ada jadwal jaga. Chief dapat membuatnya di form di atas.</td></tr>'}
          </tbody>
        </table>
      </div>

      ${swaps.length ? `<div class="coass-list-item" style="margin-top:12px">
        <b>Permintaan Tukar Jaga (${swaps.length}):</b>
        ${swaps.map(sw => `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line);margin-top:6px">
          <span style="font-size:12.5px"><b>${esc(sw.requester_name)}</b> (${esc(String(sw.source_date || '').slice(0, 10))}) → <b>${esc(sw.target_name)}</b> ${sw.target_date ? `(2-Arah: ${esc(String(sw.target_date).slice(0, 10))})` : '(Oper 1-Arah)'} <span class="coass-badge">${esc(sw.status)}</span></span>
          ${sw.status === 'pending' && String(sw.target_user_id) === String(ctx.me?.id || '') ? `<div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-sm" data-coass-act="jaga-swap-decide" data-id="${esc(sw.id)}" data-decision="accepted">✓ Terima</button>
            <button type="button" class="coass-btn coass-btn-danger coass-btn-sm" data-coass-act="jaga-swap-decide" data-id="${esc(sw.id)}" data-decision="rejected">✕ Tolak</button>
          </div>` : (sw.status === 'pending' && String(sw.requester_id) === String(ctx.me?.id || '') ? `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="jaga-swap-decide" data-id="${esc(sw.id)}" data-decision="cancelled">✕ Batal</button>` : '')}
        </div>`).join('')}
      </div>` : ''}
      `}
    </div>`;
  }

  /* ── MOD-11: OSCE-Partner Pro (14 Stations + Alert Menit 12 + Riwayat Skor) ── */
  function renderMod11() {
    const stations = window.CLINED_COASS_DATA?.OSCE_STATIONS || [];
    const cur = stations[uiState.osceIdx] || stations[0];
    if (!cur) return '';
    const total = cur.checklist.length;
    const done = cur.checklist.filter((_, i) => uiState.osceChecked[`${cur.id}_${i}`]).length;
    const redCount = cur.redFlags.filter((_, i) => uiState.osceRedFlags[`${cur.id}_${i}`]).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const domainMap = new Map();
    cur.checklist.forEach((c, i) => {
      const curDom = domainMap.get(c.domain) || { done: 0, total: 0 };
      curDom.total += 1;
      if (uiState.osceChecked[`${cur.id}_${i}`]) curDom.done += 1;
      domainMap.set(c.domain, curDom);
    });
    const domainLines = [...domainMap.entries()].map(([dom, v]) => `${dom}: ${v.done}/${v.total} (${Math.round(v.done * 100 / v.total)}%)`);
    const osceWa = `Rapor OSCE CLINED — ${cur.title}\nSkor Total: ${pct}% (${done}/${total})\n${domainLines.join('\n')}\nRed Flag Terlewat: ${redCount}`;
    const hist = readOsceHist();
    const isFinal3 = uiState.osceSec <= 180 && uiState.osceSec > 0;
    const isEnded = uiState.osceSec <= 0;

    const rot = window.CLINED_COASS_ROTATION;
    const osceTab = rot?.getUiState?.().osceSubTab === 'interview15' ? 'interview15' : 'osce';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/coass-osce-station.svg" alt="" width="24" height="24"> Simulasi OSCE &amp; Wawancara (15 Menit)</h3>
          <small>${stations.length} stasiun OSCE UKMPPD (bel otomatis menit ke-12 + riwayat rapor) &amp; simulasi wawancara psikiatri 15 menit.</small>
        </div>
        ${osceTab === 'osce' ? `<div class="coass-row-actions">
          <span class="coass-timer-big ${isFinal3 || isEnded ? 'is-urgent' : ''}" id="coassOsceTimer">${formatMMSS(uiState.osceSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="osce-toggle">${uiState.osceTimerId ? 'Jeda' : 'Mulai 15 Mnt'}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="osce-reset">↺</button>
        </div>` : ''}
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${osceTab === 'osce' ? 'active' : ''}" data-coass-act="rot-osce-sub" data-tab="osce">Stasiun OSCE (${stations.length})</button>
        <button type="button" class="coass-seg-btn ${osceTab === 'interview15' ? 'active' : ''}" data-coass-act="rot-osce-sub" data-tab="interview15">Ujian Wawancara 15 Mnt</button>
      </div>

      ${osceTab === 'interview15' && rot ? rot.renderInterview15Panel() : `
      ${(() => {
        const cir = uiState.osceCircuit;
        if (cir && cir.done) {
          const avg = cir.results.length ? Math.round(cir.results.reduce((a, r) => a + r.pct, 0) / cir.results.length) : 0;
          const passCnt = cir.results.filter(r => r.status === 'LULUS').length;
          const rfCnt = cir.results.filter(r => r.status === 'RED FLAG').length;
          return `<div class="coass-result-box" style="margin-bottom:12px">
            <div class="coass-card-head" style="margin-bottom:6px">
              <b>${duoIco('medal-badge', 18)} Rapor Akhir Simulasi Circuit OSCE (${cir.results.length} Stasiun)</b>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="osce-circuit-stop">Tutup Rapor</button>
            </div>
            <div style="font-size:13px;margin-bottom:8px">Rata-rata Skor: <b>${avg}%</b> · Lulus: <b>${passCnt}/${cir.results.length}</b> · Red Flag: <b class="coass-txt-danger">${rfCnt}</b></div>
            <div class="coass-table-wrap"><table class="coass-table">
              <thead><tr><th>#</th><th>Stasiun</th><th>Skor</th><th>Status</th></tr></thead>
              <tbody>${cir.results.map((r, idx) => `<tr><td>${idx + 1}</td><td><span class="coass-badge">${esc(r.dept)}</span> ${esc(r.title)}</td><td><b>${r.pct}%</b> (${r.done}/${r.total})</td><td><span class="coass-badge ${r.status === 'LULUS' ? 'coass-badge-green' : (r.status === 'RED FLAG' ? 'coass-badge-red' : 'coass-badge-amber')}">${esc(r.status)}</span></td></tr>`).join('')}</tbody>
            </table></div>
          </div>`;
        }
        if (cir && !cir.done) {
          return `<div class="coass-osce-circuit-bar">
            <div style="font-size:12.5px">
              <b>Circuit OSCE Aktif — Stasiun ${cir.pos + 1} / ${cir.queue.length}</b>
              <div style="font-size:11.5px;color:var(--muted)">Selesai dicatat: ${cir.results.length} stasiun · Centang rubrik lalu klik Pindah Stasiun!</div>
            </div>
            <div class="coass-row-actions">
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="osce-circuit-next">${cir.pos + 1 < cir.queue.length ? 'Catat &amp; Stasiun Berikutnya ›' : 'Catat &amp; Lihat Rapor Circuit ›'}</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="osce-circuit-stop">Batal</button>
            </div>
          </div>`;
        }
        return `<div class="coass-osce-circuit-bar">
          <div style="font-size:12px"><b>Mode Simulasi Circuit OSCE (Beruntun Lintas Stase):</b> Uji ketahanan ujian beruntun + rapor rata-rata otomatis!</div>
          <div class="coass-row-actions">
            <button type="button" class="coass-pill-btn" data-coass-act="osce-circuit-start" data-count="4">Circuit 4 Stasiun</button>
            <button type="button" class="coass-pill-btn" data-coass-act="osce-circuit-start" data-count="6">Circuit 6 Stasiun</button>
            <button type="button" class="coass-pill-btn" data-coass-act="osce-circuit-start" data-count="10">Circuit 10 Stasiun</button>
          </div>
        </div>`;
      })()}
      ${isFinal3 ? `<div class="coass-alert-amber" style="margin-bottom:10px">${duoIco('alert-siren', 16)} <b>3 Menit Terakhir (Menit ke-12)!</b> Selesaikan penulisan resep/tatalaksana, edukasi tanda bahaya, &amp; penutupan konsultasi!</div>` : ''}
      ${isEnded ? `<div class="coass-alert-red" style="margin-bottom:10px">${duoIco('timer-clock', 16)} <b>Waktu 15 Menit Habis!</b> Evaluasi skor checklist di bawah &amp; simpan ke Riwayat OSCE.</div>` : ''}

      <div class="coass-field">
        <label>Pilih Stasiun OSCE (${stations.length} Stasiun Lintas Bidang)</label>
        <select class="coass-select" data-coass-change="osce-select">
          ${stations.map((s, i) => `<option value="${i}" ${i === uiState.osceIdx ? 'selected' : ''}>[${esc(s.dept)}] ${esc(s.title)}</option>`).join('')}
        </select>
      </div>
      <div class="coass-list-item">
        <div><b>Instruksi Kandidat (Co-Ass):</b> ${esc(cur.candidateBrief)}</div>
        <div style="margin-top:8px">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="osce-toggle-patient">${duoIco('doctor-mascot', 15)} ${uiState.osceShowPatient ? 'Sembunyikan Skrip Pasien Standar' : 'Tampilkan Skrip Pasien Standar (Khusus Partner)'}</button>
        </div>
        ${uiState.osceShowPatient ? `<div class="coass-result-box" style="margin-top:8px"><b>Skrip Pasien Standar:</b> ${esc(cur.patientScript)}</div>` : ''}
      </div>
      <div class="coass-grid-2 coass-osce-grid">
        <div class="coass-list-item coass-check-panel">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title">Rubrik Penilaian Penguji</div>
            <div class="coass-check-panel-badges">
              <span class="coass-check-count">${done}/${total}</span>
              <span class="coass-check-pct ${pct >= 75 ? 'is-pass' : (pct > 0 ? 'is-mid' : '')}">${pct}%</span>
            </div>
          </div>
          <div class="coass-prog-track coass-check-prog"><div class="coass-prog-fill" style="width:${pct}%"></div></div>
          <div class="coass-check-list">
            ${cur.checklist.map((c, i) => {
              const k = `${cur.id}_${i}`;
              const isDone = !!uiState.osceChecked[k];
              const domLow = String(c.domain || '').toLowerCase();
              const domTone = domLow.includes('pf') || domLow.includes('penunjang') ? 'purple'
                : (domLow.includes('diag') ? 'amber'
                : (domLow.includes('tata') || domLow.includes('terapi') ? 'green'
                : (domLow.includes('komun') || domLow.includes('eduk') ? 'teal' : 'sky')));
              return `<label class="coass-check-item ${isDone ? 'is-checked' : ''}">
                <input type="checkbox" class="coass-check-box" data-coass-osce-chk="${esc(k)}" ${isDone ? 'checked' : ''}>
                <span class="coass-check-body">
                  <span class="coass-domain-pill is-${domTone}">${esc(c.domain)}</span>
                  <span class="coass-check-text">${esc(c.item)}</span>
                </span>
              </label>`;
            }).join('')}
          </div>
        </div>
        <div class="coass-list-item coass-check-panel coass-check-panel--danger">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title coass-txt-danger">${duoIco('alert-siren', 18)} Deteksi Kesalahan Fatal / Red Flags</div>
            <span class="coass-check-rf-count ${redCount > 0 ? 'is-active' : ''}">${redCount}</span>
          </div>
          <div class="coass-check-list">
            ${cur.redFlags.map((rf, i) => {
              const k = `${cur.id}_${i}`;
              const isRf = !!uiState.osceRedFlags[k];
              return `<label class="coass-check-item coass-check-item--danger ${isRf ? 'is-checked' : ''}">
                <input type="checkbox" class="coass-check-box coass-check-box--danger" data-coass-osce-rf="${esc(k)}" ${isRf ? 'checked' : ''}>
                <span class="coass-check-body">
                  <span class="coass-check-text">${esc(rf)}</span>
                </span>
              </label>`;
            }).join('')}
          </div>
          ${(() => {
            const statusTone = redCount > 0 ? 'is-fail' : (pct >= 75 ? 'is-pass' : 'is-borderline');
            const statusIco = redCount > 0 ? duoIco('warning-triangle', 18) : (pct >= 75 ? duoIco('check-circle', 18) : duoIco('document-pdf', 18));
            const statusLabel = redCount > 0 ? 'TIDAK LULUS — Ada Red Flag Kritis' : (pct >= 75 ? 'KOMPETEN / LULUS' : 'BORDERLINE — Perlu Latihan Ulang');
            const domainEntries = [...domainMap.entries()];
            return `<div class="coass-osce-report ${statusTone}">
              <div class="coass-osce-report-head">
                <div>
                  <div class="coass-osce-report-eyebrow">Ringkasan Rapor Otomatis</div>
                  <div class="coass-osce-report-score"><strong>${pct}%</strong> <span>(${done}/${total} poin tercapai)</span></div>
                </div>
                <span class="coass-osce-status-pill ${statusTone}">${statusIco} ${statusLabel}</span>
              </div>
              <div class="coass-osce-domains">
                ${domainEntries.map(([dom, v]) => {
                  const dp = v.total ? Math.round((v.done * 100) / v.total) : 0;
                  return `<div class="coass-osce-dom-row">
                    <span class="coass-osce-dom-name">${esc(dom)}</span>
                    <span class="coass-osce-dom-track"><span class="coass-osce-dom-fill" style="width:${dp}%"></span></span>
                    <span class="coass-osce-dom-val">${v.done}/${v.total}</span>
                  </div>`;
                }).join('')}
              </div>
              <div class="coass-osce-report-actions">
                <button type="button" class="coass-btn coass-btn-sm" data-coass-act="osce-save-hist">${duoIco('save-disk', 16)} Simpan ke Riwayat</button>
                <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(buildWaUrl(osceWa))}" target="_blank" rel="noopener noreferrer">${duoIco('phone-wa', 16)} Bagikan ke WA</a>
              </div>
            </div>`;
          })()}
        </div>
      </div>

      ${hist.length ? `<div class="coass-list-item" style="margin-top:10px">
        <div class="coass-card-head" style="margin-bottom:6px">
          <b>Riwayat Latihan OSCE (${hist.length} Sesi Tersimpan)</b>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="osce-toggle-hist">${uiState.osceShowHist ? 'Sembunyikan' : 'Lihat Riwayat'}</button>
        </div>
        ${uiState.osceShowHist ? `<div class="coass-table-wrap"><table class="coass-table">
          <thead><tr><th>Tanggal</th><th>Stasiun</th><th>Skor</th><th>Status</th></tr></thead>
          <tbody>
            ${hist.slice(0, 12).map(h => `<tr>
              <td>${esc(String(h.date || '').slice(0, 10))}</td>
              <td><span class="coass-badge">${esc(h.dept)}</span> ${esc(h.title)}</td>
              <td><b>${Number(h.pct || 0)}%</b> (${Number(h.done || 0)}/${Number(h.total || 0)})</td>
              <td><span class="coass-badge ${h.status === 'LULUS' ? 'coass-badge-green' : (h.status === 'RED FLAG' ? 'coass-badge-red' : 'coass-badge-amber')}">${esc(h.status)}</span></td>
            </tr>`).join('')}
          </tbody>
        </table></div>` : `<small style="color:var(--muted)">Terakhir: <b>${esc(hist[0].title)}</b> · ${Number(hist[0].pct || 0)}% (${esc(hist[0].status)})</small>`}
      </div>` : ''}
      `}
    </div>`;
  }

  /* ── PDF.js Watermarked Canvas Modal (MOD-07) ───────────────────────── */
  async function openWatermarkedPdfModal(referatId, title, user) {
    const existing = document.getElementById('coassPdfViewerModal');
    if (existing) existing.remove();
    const wmText = `${user?.name || user?.username || 'Co-Ass'} · ${user?.npm || 'CLINED'}`;
    const modal = document.createElement('div');
    modal.id = 'coassPdfViewerModal';
    modal.className = 'coass-modal-backdrop';
    modal.innerHTML = `<div class="coass-modal-card">
      <div class="coass-card-head">
        <div>
          <h3>${duoIco('document-pdf', 20, 'coass-ico coass-ico-lg')} ${esc(title || 'Referat PDF')}</h3>
          <small>Mode Baca Terproteksi · Watermark Dinamis: <b>${esc(wmText)}</b></small>
        </div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-close-pdf-modal>✕ Tutup</button>
      </div>
      <div class="coass-row-actions" style="margin-bottom:8px">
        <button type="button" class="coass-btn coass-btn-sm" id="coassPdfPrev">‹ Halaman Sebelumnya</button>
        <span id="coassPdfPageInfo" class="coass-badge">Memuat PDF...</span>
        <button type="button" class="coass-btn coass-btn-sm" id="coassPdfNext">Halaman Berikutnya ›</button>
      </div>
      <div class="coass-pdf-stage">
        <div class="coass-pdf-canvas-wrap">
          <canvas id="coassPdfCanvas"></canvas>
          <div class="coass-pdf-watermark" aria-hidden="true">
            ${Array.from({ length: 6 }, () => `<span>${esc(wmText)}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-close-pdf-modal]')) modal.remove();
    });

    try {
      const pdfjsLib = await import('/vendor/pdfjs/pdf.min.mjs');
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const loadingTask = pdfjsLib.getDocument({
        url: `/api/coass/referat/${referatId}/stream`,
        withCredentials: true
      });
      const pdfDoc = await loadingTask.promise;
      let pageNum = 1;
      const canvas = modal.querySelector('#coassPdfCanvas');
      const info = modal.querySelector('#coassPdfPageInfo');
      const renderPage = async n => {
        const page = await pdfDoc.getPage(n);
        const viewport = page.getViewport({ scale: 1.35 });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        info.textContent = `Halaman ${n} / ${pdfDoc.numPages}`;
      };
      modal.querySelector('#coassPdfPrev').addEventListener('click', () => {
        if (pageNum > 1) { pageNum--; renderPage(pageNum); }
      });
      modal.querySelector('#coassPdfNext').addEventListener('click', () => {
        if (pageNum < pdfDoc.numPages) { pageNum++; renderPage(pageNum); }
      });
      await renderPage(1);
    } catch (err) {
      const info = modal.querySelector('#coassPdfPageInfo');
      if (info) info.textContent = `Gagal memuat PDF: ${err?.message || 'Akses ditolak / kadaluarsa'}`;
    }
  }

  /* ── Actions Handler for Clinical Modules ───────────────────────────── */
  function handleClinicalAction(act, el, rerender) {
    const data = window.CLINED_COASS_DATA || {};
    if (act === 'sbar-timer-toggle') {
      if (uiState.sbarTimerId) {
        clearInterval(uiState.sbarTimerId);
        uiState.sbarTimerId = null;
      } else {
        uiState.sbarTimerId = setInterval(() => {
          uiState.sbarTimerSec = Math.max(0, uiState.sbarTimerSec - 1);
          const badge = document.getElementById('coassSbarTimer');
          if (badge) badge.textContent = formatMMSS(uiState.sbarTimerSec);
          if (uiState.sbarTimerSec === 0) { clearInterval(uiState.sbarTimerId); uiState.sbarTimerId = null; }
        }, 1000);
      }
      rerender();
      return true;
    }
    if (act === 'sbar-timer-reset') {
      if (uiState.sbarTimerId) clearInterval(uiState.sbarTimerId);
      uiState.sbarTimerId = null;
      uiState.sbarTimerSec = 180;
      rerender();
      return true;
    }
    if (act === 'sbar-eval') {
      const missing = [];
      if (uiState.sbarDraft.S.trim().length < 15) missing.push('Situation terlalu singkat (cantumkan Bed/Inisial, keluhan utama & suspek).');
      if (uiState.sbarDraft.B.trim().length < 10) missing.push('Background kurang lengkap (riwayat penyakit/obat/pemicu).');
      if (uiState.sbarDraft.A.trim().length < 18) missing.push('Assessment wajib memuat TTV, temuan PF/EKG/lab & tindakan awal.');
      if (uiState.sbarDraft.R.trim().length < 12) missing.push('Recommendation wajib menyebut permintaan advis/rencana konkret ke DPJP.');
      const combined = `${uiState.sbarDraft.S} ${uiState.sbarDraft.B} ${uiState.sbarDraft.A} ${uiState.sbarDraft.R}`;
      if (!/\b(?:td|tensi|nadi|rr|spo2|gcs|suhu|\d{2,3}\/\d{2,3})\b/i.test(combined)) {
        missing.push('Data TTV numerik (TD/N/RR/SpO2/GCS) belum tercantum.');
      }
      const pii = window.CLINED_COASS_STORE?.detectPatientIdentifier(combined);
      if (pii) missing.push(`PRIVASI: ${pii}`);
      uiState.sbarFeedback = { score: Math.max(0, 100 - missing.length * 20), missing };
      rerender();
      return true;
    }
    if (act === 'sbar-chip') {
      const cur = (data.SBAR_SCENARIOS || [])[uiState.sbarIdx];
      const part = el.dataset.part;
      if (cur?.modelAnswer && part) {
        uiState.sbarDraft[part] = cur.modelAnswer[part] || '';
        uiState.sbarFeedback = null;
      }
      rerender();
      return true;
    }
    if (act === 'sbar-fill-model') {
      const cur = (data.SBAR_SCENARIOS || [])[uiState.sbarIdx];
      if (cur?.modelAnswer) {
        uiState.sbarDraft = Object.assign({}, cur.modelAnswer);
        uiState.sbarFeedback = null;
      }
      rerender();
      return true;
    }
    if (act === 'sbar-copy') {
      const txt = `S: ${uiState.sbarDraft.S}\nB: ${uiState.sbarDraft.B}\nA: ${uiState.sbarDraft.A}\nR: ${uiState.sbarDraft.R}`;
      window.CLINED_COASS_COPY?.(txt, 'Teks konsul SBAR disalin.');
      return true;
    }
    if (act === 'fornas-pick') {
      uiState.fornasSelectedId = el.dataset.id;
      rerender();
      return true;
    }
    if (act === 'resep-mode') {
      uiState.resepMode = el.dataset.mode === 'free' ? 'free' : 'cases';
      uiState.resepCaseResult = null;
      if (uiState.resepMode === 'cases') {
        const curCase = (data.RESEP_CASES || [])[uiState.resepCaseIdx];
        if (curCase && !uiState.resepCondition) uiState.resepCondition = curCase.patientCondition || '';
      }
      rerender();
      return true;
    }
    if (act === 'resep-case-nav') {
      const cases = data.RESEP_CASES || [];
      const dir = Number(el.dataset.dir || 1);
      uiState.resepCaseIdx = (uiState.resepCaseIdx + dir + Math.max(1, cases.length)) % Math.max(1, cases.length);
      const nextCase = cases[uiState.resepCaseIdx];
      uiState.resepItems = [];
      uiState.resepValidation = null;
      uiState.resepCaseResult = null;
      uiState.resepCaseShowTip = false;
      uiState.resepCondition = nextCase?.patientCondition || '';
      rerender();
      return true;
    }
    if (act === 'resep-case-tip') {
      uiState.resepCaseShowTip = !uiState.resepCaseShowTip;
      rerender();
      return true;
    }
    if (act === 'resep-case-check') {
      const cases = data.RESEP_CASES || [];
      const curCase = cases[uiState.resepCaseIdx];
      if (!curCase) return true;
      const pickedIds = new Set(uiState.resepItems.map(x => x.id));
      const drugsById = new Map((data.FORNAS_DRUGS || []).map(d => [d.id, d]));
      const notes = [];
      let ok = true;
      if (!pickedIds.size) {
        ok = false;
        notes.push('Lembar E-Resep masih kosong. Pilih obat dari daftar kiri dan klik "+ Masukkan ke E-Resep".');
      } else {
        for (const fid of (curCase.forbiddenIds || [])) {
          if (pickedIds.has(fid)) {
            ok = false;
            const d = drugsById.get(fid);
            notes.push(`KONTRAINDIKASI / TIDAK TEPAT: ${d ? d.drug : fid} tidak boleh dipilih pada kasus ini!`);
          }
        }
        for (const rid of (curCase.requiredIds || [])) {
          if (!pickedIds.has(rid)) {
            ok = false;
            const d = drugsById.get(rid);
            notes.push(`OBAT WAJIB BELUM MASUK: ${d ? `${d.drug} (${d.diagnosis})` : rid}.`);
          }
        }
        if (ok) {
          notes.push('Mantap! Seluruh obat lini-1 yang tepat sudah masuk dan bebas dari obat kontraindikasi.');
        }
      }
      uiState.resepCaseResult = { ok, notes };
      rerender();
      return true;
    }
    if (act === 'resep-demo') {
      const drugs = data.FORNAS_DRUGS || [];
      const cap = drugs.find(d => d.id === 'ht-captopril');
      if (cap) {
        uiState.resepMode = 'free';
        uiState.resepItems = [cap];
        uiState.resepCondition = 'hamil TM1';
        uiState.resepValidation = {
          ok: false,
          notes: ['CONTOH DETEKSI OTOMATIS: Kaptopril (ACEi) KONTRAINDIKASI pada ibu hamil (teratogenik). Ganti dengan Metildopa atau Nifedipin.']
        };
      }
      rerender();
      return true;
    }
    if (act === 'resep-add') {
      const found = (data.FORNAS_DRUGS || []).find(d => d.id === el.dataset.id);
      if (found) uiState.resepItems.push(found);
      uiState.resepValidation = null;
      uiState.resepCaseResult = null;
      rerender();
      return true;
    }
    if (act === 'resep-rm') {
      const idx = Number(el.dataset.idx);
      if (Number.isInteger(idx) && idx >= 0) uiState.resepItems.splice(idx, 1);
      uiState.resepValidation = null;
      uiState.resepCaseResult = null;
      rerender();
      return true;
    }
    if (act === 'resep-clear') {
      uiState.resepItems = [];
      uiState.resepValidation = null;
      uiState.resepCaseResult = null;
      rerender();
      return true;
    }
    if (act === 'resep-validate') {
      const notes = [];
      const cond = uiState.resepCondition.toLowerCase();
      if (!uiState.resepItems.length) {
        notes.push('Lembar resep masih kosong.');
      } else {
        for (const it of uiState.resepItems) {
          if (cond.includes('hamil') && /kaptopril|kandesartan|siprofloksasin|simvastatin|ibuprofen|kotrimoksazol|doksisiklin/i.test(it.drug)) {
            notes.push(`KONTRAINDIKASI KEHAMILAN pada ${it.drug}: ${it.contra}`);
          }
          if ((cond.includes('egfr') || cond.includes('ginjal') || cond.includes('pgk')) && /metformin|ibuprofen|kolkisin|antasida/i.test(it.drug)) {
            notes.push(`PERHATIAN FUNGSI GINJAL pada ${it.drug}: ${it.contra}`);
          }
          if (cond.includes('dbd') && /ibuprofen/i.test(it.drug)) {
            notes.push(`BAHAYA PERDARAHAN DBD: Jangan resepkan NSAID (${it.drug}). Ganti Parasetamol.`);
          }
          if (cond.includes('penisilin') && /amoksisilin/i.test(it.drug)) {
            notes.push(`ALERGI PENISILIN pada ${it.drug}. Pilih alternatif non-beta-laktam.`);
          }
        }
        const names = uiState.resepItems.map(x => x.drug.toLowerCase());
        if (names.some(n => n.includes('kaptopril')) && names.some(n => n.includes('kandesartan'))) {
          notes.push('INTERAKSI: Hindari kombinasi ACEi (Kaptopril) + ARB (Kandesartan) secara bersamaan.');
        }
        if (names.some(n => n.includes('antasida')) && names.some(n => n.includes('siprofloksasin') || n.includes('ferrous') || n.includes('doksisiklin'))) {
          notes.push('INTERAKSI ABSORPSI: Beri jeda minimal 2 jam antara Antasida dan Siprofloksasin/Doksisiklin/Zat Besi.');
        }
      }
      const ok = notes.length === 0;
      if (ok) notes.push('Semua obat terverifikasi masuk Fornas BPJS SKDI 4A tanpa benturan kontraindikasi/interaksi dari kondisi yang diisi.');
      uiState.resepValidation = { ok, notes };
      rerender();
      return true;
    }
    if (act === 'resep-copy') {
      const txt = uiState.resepItems.map(it => `R/ ${it.drug} ${it.strength} ${it.form} No. ${it.qty}\n   ${it.signa}`).join('\n\n');
      window.CLINED_COASS_COPY?.(txt, 'Draft E-Resep disalin.');
      return true;
    }
    if (act === 'drill-cat') {
      uiState.drillCat = el.dataset.cat || 'ALL';
      uiState.drillIdx = 0;
      uiState.drillPicked = null;
      uiState.drillTimerSec = 60;
      rerender();
      return true;
    }
    if (act === 'drill-toggle-todo') {
      uiState.drillOnlyTodo = !uiState.drillOnlyTodo;
      uiState.drillIdx = 0;
      uiState.drillPicked = null;
      rerender();
      return true;
    }
    if (act === 'drill-zoom') {
      uiState.drillZoomImg = el.dataset.src || null;
      rerender();
      return true;
    }
    if (act === 'drill-zoom-close') {
      uiState.drillZoomImg = null;
      rerender();
      return true;
    }
    if (act === 'drill-go') {
      uiState.drillIdx = Number(el.dataset.idx) || 0;
      uiState.drillPicked = null;
      rerender();
      return true;
    }
    if (act === 'drill-start-60') {
      if (uiState.drillTimerId) clearInterval(uiState.drillTimerId);
      uiState.drillTimerSec = 60;
      uiState.drillPicked = null;
      uiState.drillTimerId = setInterval(() => {
        uiState.drillTimerSec = Math.max(0, uiState.drillTimerSec - 1);
        const badge = document.getElementById('coassDrillTimer');
        if (badge) badge.textContent = formatMMSS(uiState.drillTimerSec);
        if (uiState.drillTimerSec === 0) { clearInterval(uiState.drillTimerId); uiState.drillTimerId = null; }
      }, 1000);
      rerender();
      return true;
    }
    if (act === 'drill-agd-toggle') {
      uiState.drillShowAgdGuide = !uiState.drillShowAgdGuide;
      rerender();
      return true;
    }
    if (act === 'drill-pick') {
      const list = getFilteredPenunjang();
      const idx = Math.max(0, Math.min(uiState.drillIdx, Math.max(0, list.length - 1)));
      const cur = list[idx];
      const opt = Number(el.dataset.opt);
      uiState.drillPicked = opt;
      if (cur) {
        const prog = readPenunjangProg();
        const prev = prog.items[cur.id] || { seen: 0, correct: 0, ok: false };
        const isOk = opt === cur.answer;
        prog.items[cur.id] = {
          seen: Number(prev.seen || 0) + 1,
          correct: Number(prev.correct || 0) + (isOk ? 1 : 0),
          ok: Boolean(prev.ok || isOk),
          at: Date.now()
        };
        savePenunjangProg(prog);
      }
      if (uiState.drillTimerId) { clearInterval(uiState.drillTimerId); uiState.drillTimerId = null; }
      rerender();
      return true;
    }
    if (act === 'drill-prev') {
      const list = getFilteredPenunjang();
      uiState.drillIdx = (uiState.drillIdx - 1 + Math.max(1, list.length)) % Math.max(1, list.length);
      uiState.drillPicked = null;
      uiState.drillTimerSec = 60;
      rerender();
      return true;
    }
    if (act === 'drill-next') {
      const list = getFilteredPenunjang();
      uiState.drillIdx = (uiState.drillIdx + 1) % Math.max(1, list.length);
      uiState.drillPicked = null;
      uiState.drillTimerSec = 60;
      rerender();
      return true;
    }
    if (act === 'ddx-pick') {
      uiState.ddxId = el.dataset.id;
      rerender();
      return true;
    }
    if (act === 'ddx-flag') {
      const k = el.dataset.key;
      const v = el.dataset.val;
      uiState.ddxFlags[k] = uiState.ddxFlags[k] === v ? null : v;
      rerender();
      return true;
    }
    if (act === 'ddx-reset') {
      uiState.ddxFlags = {};
      rerender();
      return true;
    }
    if (act === 'kie-pick') {
      uiState.kieId = el.dataset.id;
      rerender();
      return true;
    }
    if (act === 'kie-copy') {
      const found = (data.KIE_VISUALS || []).find(k => k.id === el.dataset.id);
      if (found) window.CLINED_COASS_COPY?.(found.waText, 'Teks edukasi pasien disalin.');
      return true;
    }
    if (act === 'appraise-tab') {
      uiState.appraiseTab = el.dataset.tab || 'pico';
      rerender();
      return true;
    }
    if (act === 'kh-tab') {
      uiState.khTab = el.dataset.tab || 'cases';
      if (uiState.khTab !== 'ausc') window.CLINED_COASS_AUSCULTATION?.stop?.();
      rerender();
      return true;
    }
    if (act === 'toggle-protap-form') {
      uiState.showProtapForm = !uiState.showProtapForm;
      rerender();
      return true;
    }
    if (act === 'toggle-appraise-form') {
      uiState.showAppraiseForm = !uiState.showAppraiseForm;
      rerender();
      return true;
    }
    if (act === 'toggle-examiner-form') {
      uiState.showExaminerForm = !uiState.showExaminerForm;
      rerender();
      return true;
    }
    if (act === 'toggle-referat-form') {
      uiState.showReferatForm = !uiState.showReferatForm;
      rerender();
      return true;
    }
    if (act === 'toggle-jaga-config') {
      uiState.showJagaConfig = !uiState.showJagaConfig;
      rerender();
      return true;
    }
    if (act === 'kh-dept') {
      uiState.khDept = el.dataset.dept || 'ALL';
      rerender();
      return true;
    }
    if (act === 'kh-toggle-recall') {
      uiState.khRecallMode = !uiState.khRecallMode;
      uiState.khRevealed = {};
      rerender();
      return true;
    }
    if (act === 'kh-toggle-unmastered') {
      uiState.khOnlyUnmastered = !uiState.khOnlyUnmastered;
      rerender();
      return true;
    }
    if (act === 'kh-toggle-expand') {
      uiState.khExpandAll = !uiState.khExpandAll;
      rerender();
      return true;
    }
    if (act === 'kh-reveal') {
      const sl = el.dataset.slug;
      if (sl) uiState.khRevealed[sl] = true;
      rerender();
      return true;
    }
    if (act === 'kh-master') {
      const sl = el.dataset.slug;
      if (sl) toggleStudyMastery('cases', sl);
      rerender();
      return true;
    }
    if (act === 'kh-copy') {
      const found = (window.CLINED_COASS_CLINICAL?.TOPICS || []).find(t => t.slug === el.dataset.slug);
      if (found) {
        const txt = `[${found.department} · SKDI ${found.skdi}] ${found.title}\n1. Pendekatan: ${found.approach}\n2. Penunjang: ${found.workup}\n3. Interpretasi: ${found.interpretation}\n4. Tatalaksana: ${found.management}\nRed Flags: ${found.redFlags}\nAcuan: ${found.refEdition}`;
        window.CLINED_COASS_COPY?.(txt, 'Ringkasan kasus klinis disalin.');
      }
      return true;
    }
    if (act === 'gl-dept') {
      uiState.glDept = el.dataset.dept || 'ALL';
      rerender();
      return true;
    }
    if (act === 'gl-scope') {
      uiState.glScope = el.dataset.scope || 'all';
      rerender();
      return true;
    }
    if (act === 'gl-toggle-unread') {
      uiState.glOnlyUnread = !uiState.glOnlyUnread;
      rerender();
      return true;
    }
    if (act === 'gl-master') {
      const id = el.dataset.id;
      if (id) toggleStudyMastery('gl', id);
      rerender();
      return true;
    }
    if (act === 'gl-copy') {
      const found = (window.CLINED_COASS_GUIDELINES?.ITEMS || []).find(g => g.id === el.dataset.id);
      if (found) {
        const text = `${found.title} (${found.org}, ${found.year}) [${found.dept}]\n` +
          (found.keyUpdates || []).map(u => `• ${u}`).join('\n') +
          (found.redFlags ? `\nRed Flags: ${found.redFlags}` : '') +
          (found.sourceUrl ? `\nSumber resmi: ${found.sourceUrl}` : '');
        window.CLINED_COASS_COPY?.(text, 'Ringkasan guideline disalin.');
      }
      return true;
    }
    if (act === 'kh-toggle-archived') {
      uiState.khShowArchivedProtap = !uiState.khShowArchivedProtap;
      rerender();
      return true;
    }
    if (act === 'osce-toggle') {
      if (uiState.osceTimerId) {
        clearInterval(uiState.osceTimerId);
        uiState.osceTimerId = null;
      } else {
        uiState.osceTimerId = setInterval(() => {
          uiState.osceSec = Math.max(0, uiState.osceSec - 1);
          const t = document.getElementById('coassOsceTimer');
          if (t) {
            t.textContent = formatMMSS(uiState.osceSec);
            t.classList.toggle('is-urgent', uiState.osceSec <= 180);
          }
          if (uiState.osceSec === 180 && !uiState.osceWarned12) {
            uiState.osceWarned12 = true;
            playBellTone(880);
            window.showToast?.('Menit ke-12: Sisa 3 menit! Selesaikan resep, edukasi & penutupan.');
            rerender();
          }
          if (uiState.osceSec === 0) {
            clearInterval(uiState.osceTimerId);
            uiState.osceTimerId = null;
            playBellTone(520);
            rerender();
          }
        }, 1000);
      }
      rerender();
      return true;
    }
    if (act === 'osce-reset') {
      if (uiState.osceTimerId) clearInterval(uiState.osceTimerId);
      uiState.osceTimerId = null;
      uiState.osceSec = 900;
      uiState.osceWarned12 = false;
      rerender();
      return true;
    }
    if (act === 'osce-toggle-patient') {
      uiState.osceShowPatient = !uiState.osceShowPatient;
      rerender();
      return true;
    }
    if (act === 'osce-toggle-hist') {
      uiState.osceShowHist = !uiState.osceShowHist;
      rerender();
      return true;
    }
    if (act === 'osce-save-hist') {
      const stations = data.OSCE_STATIONS || [];
      const cur = stations[uiState.osceIdx];
      if (!cur) return true;
      const total = cur.checklist.length;
      const done = cur.checklist.filter((_, i) => uiState.osceChecked[`${cur.id}_${i}`]).length;
      const redCount = cur.redFlags.filter((_, i) => uiState.osceRedFlags[`${cur.id}_${i}`]).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const status = redCount > 0 ? 'RED FLAG' : (pct >= 75 ? 'LULUS' : 'BORDERLINE');
      const hist = readOsceHist();
      hist.unshift({
        id: `${cur.id}_${Date.now()}`,
        stationId: cur.id,
        dept: cur.dept,
        title: cur.title,
        done,
        total,
        pct,
        redCount,
        status,
        date: new Date().toISOString()
      });
      saveOsceHist(hist);
      uiState.osceShowHist = true;
      window.showToast?.(`Rapor OSCE (${pct}% · ${status}) tersimpan di Riwayat!`);
      rerender();
      return true;
    }
    if (act === 'osce-circuit-start') {
      const stations = data.OSCE_STATIONS || [];
      const count = Math.max(2, Math.min(stations.length, Number(el?.dataset?.count) || 4));
      const idxs = stations.map((_, i) => i).slice(0, count);
      if (uiState.osceTimerId) clearInterval(uiState.osceTimerId);
      uiState.osceTimerId = null;
      uiState.osceSec = 900;
      uiState.osceWarned12 = false;
      uiState.osceShowPatient = false;
      uiState.osceChecked = {};
      uiState.osceRedFlags = {};
      uiState.osceIdx = idxs[0] || 0;
      uiState.osceCircuit = { queue: idxs, pos: 0, results: [], done: false };
      window.showToast?.(`Circuit OSCE ${count} Stasiun dimulai — Stasiun 1/${count}!`);
      rerender();
      return true;
    }
    if (act === 'osce-circuit-next') {
      const cir = uiState.osceCircuit;
      const stations = data.OSCE_STATIONS || [];
      if (!cir || cir.done) return true;
      const cur = stations[uiState.osceIdx];
      if (cur) {
        const total = cur.checklist.length;
        const done = cur.checklist.filter((_, i) => uiState.osceChecked[`${cur.id}_${i}`]).length;
        const redCount = cur.redFlags.filter((_, i) => uiState.osceRedFlags[`${cur.id}_${i}`]).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const status = redCount > 0 ? 'RED FLAG' : (pct >= 75 ? 'LULUS' : 'BORDERLINE');
        const rec = {
          id: `${cur.id}_${Date.now()}`,
          stationId: cur.id,
          dept: cur.dept,
          title: cur.title,
          done,
          total,
          pct,
          redCount,
          status,
          date: new Date().toISOString()
        };
        cir.results.push(rec);
        const hist = readOsceHist();
        hist.unshift(rec);
        saveOsceHist(hist);
      }
      if (uiState.osceTimerId) clearInterval(uiState.osceTimerId);
      uiState.osceTimerId = null;
      uiState.osceSec = 900;
      uiState.osceWarned12 = false;
      uiState.osceShowPatient = false;
      if (cir.pos + 1 < cir.queue.length) {
        cir.pos += 1;
        uiState.osceIdx = cir.queue[cir.pos];
        playBellTone(980);
        window.showToast?.(`Pindah ke Stasiun ${cir.pos + 1}/${cir.queue.length}!`);
      } else {
        cir.done = true;
        playBellTone(1040);
        window.showToast?.(`Circuit OSCE selesai (${cir.results.length} stasiun)!`);
      }
      rerender();
      return true;
    }
    if (act === 'osce-circuit-stop') {
      uiState.osceCircuit = null;
      rerender();
      return true;
    }
    return false;
  }

  function handleClinicalInput(el, rerender) {
    if (el.dataset.coassSbar) {
      uiState.sbarDraft[el.dataset.coassSbar] = el.value;
      return true;
    }
    if (el.dataset.coassInput === 'fornas-search') {
      uiState.fornasQuery = el.value;
      rerender();
      return true;
    }
    if (el.dataset.coassInput === 'resep-cond') {
      uiState.resepCondition = el.value;
      return true;
    }
    if (el.dataset.coassInput === 'kh-search') {
      uiState.khQuery = el.value;
      rerender();
      return true;
    }
    if (el.dataset.coassInput === 'gl-search') {
      uiState.glQuery = el.value;
      rerender();
      return true;
    }
    if (el.dataset.coassChange === 'sbar-select') {
      uiState.sbarIdx = Number(el.value) || 0;
      uiState.sbarDraft = { S: '', B: '', A: '', R: '' };
      uiState.sbarFeedback = null;
      rerender();
      return true;
    }
    if (el.dataset.coassChange === 'osce-select') {
      uiState.osceIdx = Number(el.value) || 0;
      uiState.osceSec = 900;
      uiState.osceWarned12 = false;
      uiState.osceShowPatient = false;
      rerender();
      return true;
    }
    if (el.dataset.coassOsceChk) {
      uiState.osceChecked[el.dataset.coassOsceChk] = !!el.checked;
      rerender();
      return true;
    }
    if (el.dataset.coassOsceRf) {
      uiState.osceRedFlags[el.dataset.coassOsceRf] = !!el.checked;
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_CLINICAL_UI = {
    renderMod01,
    renderMod02,
    renderMod03,
    renderMod04,
    renderMod05,
    renderMod07,
    renderMod09,
    renderGuidelinesPage,
    renderMod10,
    renderMod11,
    renderReferatPanel,
    openWatermarkedPdfModal,
    handleClinicalAction,
    handleClinicalInput,
    buildWaUrl,
    getPenunjangSummary,
    getOsceHistoryCount: () => readOsceHist().length,
    findPenunjangById: id => (window.CLINED_COASS_DATA?.PENUNJANG_DRILLS || []).find(d => String(d.id) === String(id)) || null,
    markDrillPearlSaved: id => { if (id) uiState.drillSavedPearls[id] = true; },
    setKhQuery: q => { uiState.khQuery = String(q || ''); uiState.khDept = 'ALL'; uiState.khTab = 'cases'; },
    setKhDept: d => { uiState.khDept = d || 'ALL'; uiState.khQuery = ''; uiState.khTab = 'cases'; },
    setKhTab: t => { uiState.khTab = t || 'cases'; },
    setGlDept: d => { uiState.glDept = d || 'ALL'; uiState.glQuery = ''; },
    setGlQuery: q => { uiState.glDept = 'ALL'; uiState.glQuery = String(q || ''); },
    focusDdx: id => { if (id) { uiState.ddxId = String(id); uiState.ddxFlags = {}; } },
    focusOsce: id => {
      const list = window.CLINED_COASS_DATA?.OSCE_STATIONS || [];
      const idx = list.findIndex(x => String(x.id) === String(id));
      if (idx >= 0) {
        uiState.osceCircuit = null;
        uiState.osceIdx = idx;
        uiState.osceChecked = {};
        uiState.osceRedFlags = {};
        uiState.osceShowPatient = false;
      }
    },
    closeZoom: () => {
      if (!uiState.drillZoomImg) return false;
      uiState.drillZoomImg = null;
      return true;
    },
    closeForm: name => {
      if (name === 'protap') uiState.showProtapForm = false;
      if (name === 'appraise') uiState.showAppraiseForm = false;
      if (name === 'examiner') uiState.showExaminerForm = false;
      if (name === 'referat') uiState.showReferatForm = false;
      if (name === 'jaga') uiState.showJagaConfig = false;
    }
  };
})();
