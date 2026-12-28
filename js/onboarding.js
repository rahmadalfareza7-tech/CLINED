/* Smart 2-Step Onboarding: Step 0 Focus Picker (Pre-Klinik / Co-Ass) + 9-step UI tour.
   Tampil sekali per akun (clined_onboarding_v2 tersinkron), bisa diulang dari Rencana Belajar. */
(() => {
  'use strict';
  const KEY = 'clined_onboarding_v2';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const obIco = slug => `<img class="duo-ico duo-ico-lg" src="assets/icons/duo/${slug}.svg" alt="" width="32" height="32">`;

  const PREKLINIK_BLOCKS = ['BM1', 'BM2', 'HNC', 'MP1', 'MP2', 'KARDIOLOGI', 'RESPIRATORY', 'GIT', 'GINJAL', 'ENDOKRINE', 'SSP', 'REPRODUKSI', 'MULSIS', 'KEDKEL'];
  const COASS_STASES = ['Ilmu Penyakit Dalam', 'Ilmu Penyakit Bedah', 'Ilmu Kesehatan Anak', 'Ilmu Obstetri dan Ginekologi', 'Ilmu Penyakit Saraf', 'Ilmu Kedokteran Jiwa', 'Ilmu Anestesi', 'Ilmu Kesehatan Mata'];

  const STEPS = [
    { sel: '.duo-reward-strip', icon: obIco('streak-flame'), title: 'Ringkasan belajarmu',
      text: 'Streak = hari berturut-turut kamu belajar (kerjakan 5 soal sehari). Semua soal yang kamu kerjakan memberi XP. Ketuk tombol Ujian untuk kalender ujian dan Rencana Belajar.' },
    { sel: '.player-card', icon: obIco('analytics-chart'), title: 'Clinical Progress',
      text: 'Setiap soal yang kamu kerjakan memberi XP (benar lebih banyak) dan menaikkan level. Makin sering berlatih, makin cepat naik level.' },
    { sel: '#dailyHomeCard', icon: obIco('wrong-target'), title: 'Misi hari ini',
      text: 'Target harian 20 soal. Bar terisi setiap kamu menjawab. Konsisten tiap hari lebih baik daripada maraton.' },
    { sel: '#examLauncher', icon: obIco('materials-books'), title: 'Pilih ujian lalu blok',
      text: 'Ketuk UAB atau UPI, lalu pilih blok. Di dalam blok ada kuis dan tombol LATIHAN MATERI untuk berlatih per materi dengan pembahasan tiap pilihan.' },
    { sel: '#homeQuickRow', icon: obIco('minigames-pad'), title: 'Materi, Buat Soal, Duel, dan Mini Games',
      text: 'Materi berisi bahan belajar per blok. Buat Soal untuk soalmu sendiri. Duel untuk adu soal dengan teman. Mini Games berisi Meja Jaga IGD, Rujuk Langka, & Blok Lysis.' },
    { sel: '#globalSearchHeaderBtn, #normalValuesHeaderBtn', icon: obIco('search-lens'), title: 'Pencarian Global (Ctrl+K) & Lab Interaktif',
      text: 'Ketuk ikon kaca pembesar di header (atau tekan Ctrl+K) untuk langsung melompat ke blok, nilai normal lab + konverter satuan SI, atau fitur apa pun.' },
    { sel: '#menuSectionContent', icon: obIco('clipboard'), title: 'Menu belajar',
      text: 'Soal Bookmark, Riwayat Skor, Latihan Soal Salah, Smart Review (SM-2), Analitik, Papan Peringkat, Study Timer, dan Rencana Belajar ada di sini.' },
    { sel: '#floatingDashboardNav', icon: obIco('compass-radar'), title: 'Navigasi bawah',
      text: 'Beranda, Dashboard klinis, BLOK untuk memilih blok, Social untuk diskusi, dan Profil untuk akun serta backup data.' },
    { sel: null, icon: obIco('lightbulb'), title: 'Saat mengerjakan soal',
      text: 'Pilih jawaban lalu baca pembahasannya. Ketuk ☆ Simpan untuk bookmark dan ⚑ Tandai soal untuk ditinjau. Tutorial ini bisa diulang kapan saja dari Rencana Belajar.' }
  ];

  let layer = null, phase = 'focus', idx = 0, steps = [];
  let selectedTrack = 'preklinik';
  let selectedFocus = 'MULSIS';

  const canCoass = () => {
    try { return Boolean(window.CLINED_COASS_ACCESS?.canAccess?.()); } catch { return false; }
  };
  const done = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } };
  const mark = (extra = {}) => {
    try {
      const prev = JSON.parse(localStorage.getItem(KEY) || '{}');
      localStorage.setItem(KEY, JSON.stringify({ ...prev, at: prev.at || Date.now(), track: selectedTrack, focus: selectedFocus, ...extra }));
      if (selectedTrack === 'preklinik' && selectedFocus) {
        localStorage.setItem('dashboard_block', selectedFocus);
      }
    } catch {}
  };
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
  const find = sel => !sel ? null : sel.split(',').map(s => document.querySelector(s.trim())).find(visible) || null;

  function close(finished, jumpAfter = false) {
    layer?.remove(); layer = null;
    window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
    if (finished !== 'preview') mark();
    if (jumpAfter) {
      if (selectedTrack === 'coass' && canCoass()) {
        window.CLINED_COASS?.setMode?.('coass');
      } else if (selectedTrack === 'preklinik' && selectedFocus) {
        window.showToast?.(`Fokus aktif diset ke Blok ${selectedFocus}!`);
      }
    }
  }

  function place() {
    if (!layer) return;
    const hole = layer.querySelector('.ob-hole'), sheet = layer.querySelector('.ob-sheet');
    if (phase === 'focus') {
      if (hole) hole.style.display = 'none';
      sheet?.classList.remove('top');
      return;
    }
    const st = steps[idx], el = find(st?.sel);
    if (!el) { if (hole) hole.style.display = 'none'; sheet?.classList.remove('top'); return; }
    const r = el.getBoundingClientRect(), pad = 6;
    Object.assign(hole.style, { display: 'block', top: (r.top - pad) + 'px', left: (r.left - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
    sheet.classList.toggle('top', r.top + r.height / 2 > innerHeight * 0.55);
  }

  function renderFocusPicker() {
    const allowCoass = canCoass();
    const choices = selectedTrack === 'coass' && allowCoass ? COASS_STASES : PREKLINIK_BLOCKS;
    if (!choices.includes(selectedFocus)) selectedFocus = choices[0];

    layer.innerHTML = `<div class="ob-hole"></div>
      <div class="ob-sheet ob-focus-sheet" role="dialog" aria-modal="true" aria-label="Pilih Fokus Belajar CLINED">
        <div class="ob-step">
          <span class="ob-ico">${obIco('compass-radar')}</span>
          <div>
            <b>Kamu lagi fokus di mana sekarang?</b>
            <p>Pilih jalur &amp; blok/stase aktifmu agar CLINED langsung menyesuaikan ringkasan belajarmu.</p>
          </div>
        </div>
        <div class="ob-track-row" role="tablist">
          <button type="button" class="ob-track-btn ${selectedTrack === 'preklinik' ? 'active' : ''}" data-ob-track="preklinik">Mahasiswa Pre-Klinik</button>
          ${allowCoass ? `<button type="button" class="ob-track-btn ${selectedTrack === 'coass' ? 'active' : ''}" data-ob-track="coass">Dokter Muda (Co-Ass)</button>` : ''}
        </div>
        <div class="ob-focus-chips">
          ${choices.map(ch => `<button type="button" class="ob-chip ${selectedFocus === ch ? 'active' : ''}" data-ob-focus="${esc(ch)}">${esc(ch)}</button>`).join('')}
        </div>
        <div class="ob-foot">
          <button type="button" class="ob-skip" data-ob-skip>Lewati</button>
          <button type="button" class="secondary ob-tour-btn" data-ob-start-tour>Tur Singkat ›</button>
          <button type="button" class="primary ob-next" data-ob-finish-focus>Mulai Belajar ›</button>
        </div>
      </div>`;
    place();
  }

  function renderTour() {
    const st = steps[idx], last = idx === steps.length - 1;
    layer.innerHTML = `<div class="ob-hole"></div>
      <div class="ob-sheet" role="dialog" aria-modal="true" aria-label="Tutorial">
        <div class="ob-step"><span class="ob-ico">${st.icon}</span><div><b>${esc(st.title)}</b><p>${esc(st.text)}</p></div></div>
        <div class="ob-foot">
          <div class="ob-dots">${steps.map((_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</div>
          ${idx > 0 ? '<button type="button" class="ob-skip ob-prev" data-ob-prev aria-label="Langkah sebelumnya">‹ Kembali</button>' : '<button type="button" class="ob-skip ob-prev" data-ob-back-focus>‹ Fokus</button>'}
          <button type="button" class="ob-skip" data-ob-skip>${last ? '' : 'Lewati'}</button>
          <button type="button" class="primary ob-next" data-ob-next>${last ? 'Mulai belajar' : 'Lanjut'}</button>
        </div></div>`;
    const el = find(st.sel);
    if (el) { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 70) el.scrollIntoView({ block: 'center', behavior: 'auto' }); }
    place();
  }

  function render() {
    if (phase === 'focus') renderFocusPicker();
    else renderTour();
  }

  function start(force) {
    if (layer) return;
    if (!force && done()) return;
    if (!$('home')?.classList.contains('active')) return;
    steps = STEPS.filter(s => !s.sel || find(s.sel));
    if (!steps.length) return;
    phase = 'focus';
    idx = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (saved.track === 'coass' && canCoass()) selectedTrack = 'coass';
      if (saved.focus) selectedFocus = String(saved.focus);
    } catch {}
    layer = document.createElement('div'); layer.id = 'obLayer'; layer.className = 'ob-layer';
    document.body.appendChild(layer);
    layer.addEventListener('click', e => {
      const trk = e.target.closest('[data-ob-track]');
      if (trk) {
        selectedTrack = trk.dataset.obTrack === 'coass' ? 'coass' : 'preklinik';
        selectedFocus = selectedTrack === 'coass' ? COASS_STASES[0] : PREKLINIK_BLOCKS[0];
        render();
        return;
      }
      const fc = e.target.closest('[data-ob-focus]');
      if (fc) {
        selectedFocus = fc.dataset.obFocus || selectedFocus;
        render();
        return;
      }
      if (e.target.closest('[data-ob-start-tour]')) {
        phase = 'tour';
        idx = 0;
        render();
        return;
      }
      if (e.target.closest('[data-ob-back-focus]')) {
        phase = 'focus';
        render();
        return;
      }
      if (e.target.closest('[data-ob-finish-focus]')) {
        return close(force ? 'preview' : true, true);
      }
      if (e.target.closest('[data-ob-skip]')) return close(force ? 'preview' : true, false);
      if (e.target.closest('[data-ob-prev]')) { if (idx > 0) { idx--; render(); } return; }
      if (e.target.closest('[data-ob-next]')) { if (idx >= steps.length - 1) return close(force ? 'preview' : true, true); idx++; render(); }
    });
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    render();
  }

  const loggedIn = () => { try { return typeof authServerUser !== 'undefined' && !!authServerUser; } catch { return false; } };
  const modalOpen = () => [...document.querySelectorAll('.account-modal, #accountModal, #authModal')].some(m => visible(m) && !m.hidden);
  function maybeStart() { if (!done() && loggedIn() && !modalOpen()) start(false); }

  window.addEventListener('clined:view-change', e => { if (e.detail === 'home') setTimeout(maybeStart, 900); });
  let tries = 0; const t = setInterval(() => { if (done() || ++tries > 40) return clearInterval(t); maybeStart(); }, 1500);

  window.CLINED_ONBOARDING = {
    PREKLINIK_BLOCKS,
    COASS_STASES,
    start: () => start(true),
    reset: () => { try { localStorage.removeItem(KEY); } catch {} }
  };
})();
