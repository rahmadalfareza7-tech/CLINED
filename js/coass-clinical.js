/* CLINED Goes to Co-Ass · Clinical Modules Renderer (MOD-01..05, MOD-07, MOD-09, MOD-10, MOD-11)
   Strict CSP compliant: ZERO inline event handlers. Uses delegated data-coass-* attributes. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duoIco = (name, size = 15, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const uiState = {
    sbarIdx: 0,
    sbarTimerSec: 180,
    sbarTimerId: null,
    sbarDraft: { S: '', B: '', A: '', R: '' },
    sbarFeedback: null,

    fornasQuery: '',
    fornasSelectedId: 'ht-amlodipine',
    resepItems: [],
    resepCondition: '',
    resepValidation: null,

    drillIdx: 0,
    drillTimerSec: 60,
    drillTimerId: null,
    drillPicked: null,
    drillShowAgdGuide: false,
    drillStats: {},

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
    osceShowPatient: false,
    osceChecked: {},
    osceRedFlags: {}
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

  /* ── Synthetic Crisp SVG for EKG/AGD/KIE (100% Offline, Flat Vector) ── */
  function renderDrillVisual(item) {
    if (item.img) {
      return `<img class="coass-drill-img" src="${esc(item.img)}" alt="${esc(item.title)}" loading="eager">`;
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
    const entries = Object.entries(item.labPanel || {});
    return `<div class="coass-list-item" style="margin-bottom:10px">
      <div style="font-size:11px;font-weight:800;color:var(--sky-text);margin-bottom:8px">${esc(item.type)} PANEL · FLASH-READ</div>
      <div class="coass-grid-3">
        ${entries.map(([k, v]) => `<div class="coass-card" style="margin:0;padding:10px 12px;border-radius:12px"><div style="font-size:11px;color:var(--muted)">${esc(k)}</div><div style="font-size:16px;font-weight:900;color:var(--text)">${esc(v)}</div></div>`).join('')}
      </div>
    </div>`;
  }

  function renderKieSvg(kie) {
    return `<svg viewBox="0 0 640 160" class="coass-kie-svg" role="img" aria-label="${esc(kie.title)}">
      <rect width="640" height="160" rx="14" fill="#f8fafc"/>
      <rect x="0" y="0" width="14" height="160" fill="${esc(kie.accent)}"/>
      <circle cx="88" cy="80" r="46" fill="${esc(kie.accent)}" opacity="0.16"/>
      <circle cx="88" cy="80" r="30" fill="${esc(kie.accent)}"/>
      <rect x="78" y="62" width="20" height="36" rx="4" fill="#ffffff"/>
      <rect x="70" y="70" width="36" height="20" rx="4" fill="#ffffff"/>
      <text x="156" y="54" font-size="13" font-weight="800" fill="${esc(kie.accent)}">LEMBAR EDUKASI PASIEN · ${esc(kie.dept.toUpperCase())}</text>
      <text x="156" y="84" font-size="21" font-weight="900" fill="#0f172a">${esc(kie.title)}</text>
      <text x="156" y="114" font-size="13" font-weight="600" fill="#334155">${esc(kie.summary.slice(0, 88))}</text>
      <rect x="156" y="128" width="160" height="10" rx="5" fill="${esc(kie.accent)}" opacity="0.35"/>
      <rect x="326" y="128" width="100" height="10" rx="5" fill="#cbd5e1"/>
    </svg>`;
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

  /* ── MOD-02: ResepLab (Fornas BPJS SKDI 4A) ─────────────────────────── */
  function renderMod02() {
    const drugs = window.CLINED_COASS_DATA?.FORNAS_DRUGS || [];
    const meta = window.CLINED_COASS_DATA?.FORNAS_META || {};
    const q = uiState.fornasQuery.trim().toLowerCase();
    const filtered = q
      ? drugs.filter(d => `${d.diagnosis} ${d.drug} ${d.dept}`.toLowerCase().includes(q))
      : drugs;
    const sel = drugs.find(d => d.id === uiState.fornasSelectedId) || filtered[0] || drugs[0];
    const resepText = uiState.resepItems.map(it => `R/ ${it.drug} ${it.strength} ${it.form} No. ${it.qty}\n   ${it.signa}`).join('\n\n');

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/lab-flask.svg" alt="" width="22" height="22"> Latihan Resep BPJS (Fornas)</h3>
          <small>Susun E-Resep SKDI 4A dan cek otomatis kontraindikasi atau interaksi obat.</small>
        </div>
        <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="resep-demo">Coba Contoh</button>
      </div>
      <div class="coass-grid-2">
        <div>
          <div class="coass-field">
            <label for="coassFornasSearch">Cari Diagnosis atau Obat Fornas</label>
            <input id="coassFornasSearch" class="coass-input" type="search" data-coass-input="fornas-search" value="${esc(uiState.fornasQuery)}" placeholder="Hipertensi, Amoksisilin, Skabies, Diare...">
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
            <div style="font-size:12px;margin-top:3px;color:#b91c1c"><b>Kontraindikasi:</b> ${esc(sel.contra)}</div>
            <div style="font-size:12px;margin-top:3px;color:#b45309"><b>Interaksi Penting:</b> ${esc(sel.interaction)}</div>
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
            <button type="button" class="coass-btn coass-btn-blue" data-coass-act="resep-validate">Validasi Resep</button>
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

  /* ── MOD-03: PenunjangDrill (60s Flash-Read EKG/AGD/Lab) ────────────── */
  function renderMod03() {
    const drills = window.CLINED_COASS_DATA?.PENUNJANG_DRILLS || [];
    const agdGuide = window.CLINED_COASS_DATA?.AGD_STEP_GUIDE || [];
    const cur = drills[uiState.drillIdx] || drills[0];
    if (!cur) return '';
    const masteredCount = Object.values(uiState.drillStats).filter(x => x && x.correct > 0).length;

    const drillPct = drills.length ? Math.round(((uiState.drillIdx + 1) / drills.length) * 100) : 0;
    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/xp-bolt.svg" alt="" width="22" height="22"> Kuis EKG &amp; AGD</h3>
          <small>Kasus <b>${uiState.drillIdx + 1}/${drills.length}</b> · Tuntas benar <b>${masteredCount}/${drills.length}</b>.</small>
        </div>
        <div class="coass-row-actions">
          <span class="coass-badge ${uiState.drillTimerSec <= 15 ? 'coass-badge-red' : 'coass-badge-amber'}" id="coassDrillTimer">${formatMMSS(uiState.drillTimerSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="drill-start-60">60 dtk</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="drill-agd-toggle">Rumus AGD</button>
        </div>
      </div>
      <div class="coass-prog-track" style="margin-bottom:12px"><div class="coass-prog-fill" style="width:${drillPct}%"></div></div>
      ${uiState.drillShowAgdGuide ? `<div class="coass-list-item" style="margin-bottom:12px">
        <b>Panduan Interpretasi AGD Sistematis (5 Langkah):</b>
        <ol style="margin:6px 0 0 18px;font-size:12.5px;line-height:1.5">${agdGuide.map(g => `<li><b>${esc(g.step)}:</b> ${esc(g.rule)}</li>`).join('')}</ol>
      </div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <div><span class="coass-badge">${esc(cur.type)}</span> <b>${esc(cur.title)}</b></div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="drill-prev">‹</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="drill-next">›</button>
        </div>
      </div>
      <div class="coass-list-item">${esc(cur.vignette)}</div>
      ${renderDrillVisual(cur)}
      <div style="font-weight:800;margin-bottom:8px">${esc(cur.question)}</div>
      <div>
        ${cur.options.map((opt, idx) => {
          let cls = '';
          if (uiState.drillPicked !== null) {
            if (idx === cur.answer) cls = 'is-correct';
            else if (idx === uiState.drillPicked) cls = 'is-wrong';
          }
          return `<button type="button" class="coass-option-btn ${cls}" data-coass-act="drill-pick" data-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
        }).join('')}
      </div>
      ${uiState.drillPicked !== null ? `<div class="coass-result-box">
        <div><b>${uiState.drillPicked === cur.answer ? `${duoIco('check-circle')} Tepat!` : `${duoIco('x-circle')} Kurang Tepat`}</b></div>
        <div style="margin-top:4px">${esc(cur.explanation)}</div>
        <div class="coass-row-actions" style="margin-top:8px">
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="drill-next">Kasus Berikutnya →</button>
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
          <b>Perpustakaan PDF Google Drive${curDept !== 'ALL' ? ` — ${esc(curDept)}` : ''}</b>
          <div style="font-size:11.5px;color:var(--muted)">Baca langsung PDF resmi &amp; Buku Saku Ringkasan per stase.</div>
        </div>
        <div class="coass-row-actions">
          ${pocketHref ? `<a class="coass-btn coass-btn-sm" href="${esc(pocketHref)}" target="_blank" rel="noopener noreferrer">Buku Saku PDF ↗</a>` : ''}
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
                    <button type="button" class="coass-study-chip" data-coass-act="kh-copy" data-slug="${esc(t.slug)}">Salin Ringkasan</button>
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

  /* ── MOD-11: OSCE-Partner (15-Min Station + Examiner Checklist) ─────── */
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

    const rot = window.CLINED_COASS_ROTATION;
    const osceTab = rot?.getUiState?.().osceSubTab === 'interview15' ? 'interview15' : 'osce';

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3><img src="assets/icons/duo/timer-clock.svg" alt="" width="22" height="22"> Simulasi OSCE &amp; Wawancara (15 Menit)</h3>
          <small>Latihan stasiun OSCE berpasangan atau simulasi ujian wawancara 15 menit (alert menit ke-10 + 12 poin status mental).</small>
        </div>
        ${osceTab === 'osce' ? `<div class="coass-row-actions">
          <span class="coass-timer-big" id="coassOsceTimer">${formatMMSS(uiState.osceSec)}</span>
          <button type="button" class="coass-btn coass-btn-sm" data-coass-act="osce-toggle">${uiState.osceTimerId ? 'Jeda' : 'Mulai 15 Mnt'}</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="osce-reset">↺</button>
        </div>` : ''}
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${osceTab === 'osce' ? 'active' : ''}" data-coass-act="rot-osce-sub" data-tab="osce">Stasiun OSCE (${stations.length})</button>
        <button type="button" class="coass-seg-btn ${osceTab === 'interview15' ? 'active' : ''}" data-coass-act="rot-osce-sub" data-tab="interview15">Ujian Wawancara 15 Mnt</button>
      </div>

      ${osceTab === 'interview15' && rot ? rot.renderInterview15Panel() : `
      <div class="coass-field">
        <label>Pilih Stasiun OSCE (${stations.length} Stasiun)</label>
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
      <div class="coass-grid-2">
        <div class="coass-list-item">
          <b>Rubrik Penilaian Penguji (${done}/${total} · ${pct}%)</b>
          ${cur.checklist.map((c, i) => {
            const k = `${cur.id}_${i}`;
            return `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:7px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" data-coass-osce-chk="${esc(k)}" ${uiState.osceChecked[k] ? 'checked' : ''}>
              <span><span class="coass-badge">${esc(c.domain)}</span> ${esc(c.item)}</span>
            </label>`;
          }).join('')}
        </div>
        <div class="coass-list-item">
          <b style="color:#dc2626">${duoIco('alert-siren')} Deteksi Kesalahan Fatal / Red Flags (${redCount})</b>
          ${cur.redFlags.map((rf, i) => {
            const k = `${cur.id}_${i}`;
            return `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:7px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" data-coass-osce-rf="${esc(k)}" ${uiState.osceRedFlags[k] ? 'checked' : ''}>
              <span>${esc(rf)}</span>
            </label>`;
          }).join('')}
          <div class="coass-result-box" style="margin-top:12px">
            <b>Ringkasan Rapor Otomatis:</b><br>
            Skor Checklist: <b>${pct}%</b> (${done}/${total})<br>
            <div style="font-size:12px;margin:6px 0">${domainLines.map(l => `• ${esc(l)}`).join('<br>')}</div>
            Status Global: <b>${redCount > 0 ? `${duoIco('warning-triangle')} TIDAK LULUS (Ada Red Flag Kritis)` : (pct >= 75 ? `${duoIco('check-circle')} KOMPETEN / LULUS` : `${duoIco('document-pdf')} BORDERLINE — Perlu Latihan Ulang`)}</b>
            <div class="coass-row-actions" style="margin-top:8px">
              <a class="coass-btn coass-btn-wa coass-btn-sm" href="${esc(buildWaUrl(osceWa))}" target="_blank" rel="noopener noreferrer">${duoIco('phone-wa')} Bagikan Rapor ke WA</a>
            </div>
          </div>
        </div>
      </div>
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
      navigator.clipboard?.writeText(txt).catch(() => {});
      window.showToast?.('Teks konsul SBAR disalin.');
      return true;
    }
    if (act === 'fornas-pick') {
      uiState.fornasSelectedId = el.dataset.id;
      rerender();
      return true;
    }
    if (act === 'resep-demo') {
      const drugs = data.FORNAS_DRUGS || [];
      const cap = drugs.find(d => d.id === 'ht-captopril');
      if (cap) {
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
      rerender();
      return true;
    }
    if (act === 'resep-rm') {
      const idx = Number(el.dataset.idx);
      if (Number.isInteger(idx) && idx >= 0) uiState.resepItems.splice(idx, 1);
      uiState.resepValidation = null;
      rerender();
      return true;
    }
    if (act === 'resep-clear') {
      uiState.resepItems = [];
      uiState.resepValidation = null;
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
          if (cond.includes('hamil') && /kaptopril|kandesartan|siprofloksasin|simvastatin|ibuprofen|kotrimoksazol/i.test(it.drug)) {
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
        if (names.some(n => n.includes('antasida')) && names.some(n => n.includes('siprofloksasin') || n.includes('ferrous'))) {
          notes.push('INTERAKSI ABSORPSI: Beri jeda minimal 2 jam antara Antasida dan Siprofloksasin/Zat Besi.');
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
      navigator.clipboard?.writeText(txt).catch(() => {});
      window.showToast?.('Draft E-Resep disalin.');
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
      const drills = data.PENUNJANG_DRILLS || [];
      const cur = drills[uiState.drillIdx];
      const opt = Number(el.dataset.opt);
      uiState.drillPicked = opt;
      if (cur) {
        const st = uiState.drillStats[cur.id] || { seen: 0, correct: 0 };
        st.seen += 1;
        if (opt === cur.answer) st.correct += 1;
        uiState.drillStats[cur.id] = st;
      }
      if (uiState.drillTimerId) { clearInterval(uiState.drillTimerId); uiState.drillTimerId = null; }
      rerender();
      return true;
    }
    if (act === 'drill-prev') {
      const drills = data.PENUNJANG_DRILLS || [];
      uiState.drillIdx = (uiState.drillIdx - 1 + drills.length) % Math.max(1, drills.length);
      uiState.drillPicked = null;
      uiState.drillTimerSec = 60;
      rerender();
      return true;
    }
    if (act === 'drill-next') {
      const drills = data.PENUNJANG_DRILLS || [];
      uiState.drillIdx = (uiState.drillIdx + 1) % Math.max(1, drills.length);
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
      if (found) navigator.clipboard?.writeText(found.waText).catch(() => {});
      window.showToast?.('Teks edukasi pasien disalin.');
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
        navigator.clipboard?.writeText(txt).catch(() => {});
        window.showToast?.('Ringkasan kasus klinis disalin.');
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
        navigator.clipboard?.writeText(text).catch(() => {});
        window.showToast?.('Ringkasan guideline disalin.');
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
          if (t) t.textContent = formatMMSS(uiState.osceSec);
          if (uiState.osceSec === 0) { clearInterval(uiState.osceTimerId); uiState.osceTimerId = null; }
        }, 1000);
      }
      rerender();
      return true;
    }
    if (act === 'osce-reset') {
      if (uiState.osceTimerId) clearInterval(uiState.osceTimerId);
      uiState.osceTimerId = null;
      uiState.osceSec = 900;
      rerender();
      return true;
    }
    if (act === 'osce-toggle-patient') {
      uiState.osceShowPatient = !uiState.osceShowPatient;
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
    setKhQuery: q => { uiState.khQuery = String(q || ''); uiState.khDept = 'ALL'; uiState.khTab = 'cases'; },
    setKhTab: t => { uiState.khTab = t || 'cases'; },
    setGlDept: d => { uiState.glDept = d || 'ALL'; },
    closeForm: name => {
      if (name === 'protap') uiState.showProtapForm = false;
      if (name === 'appraise') uiState.showAppraiseForm = false;
      if (name === 'examiner') uiState.showExaminerForm = false;
      if (name === 'referat') uiState.showReferatForm = false;
      if (name === 'jaga') uiState.showJagaConfig = false;
    }
  };
})();
