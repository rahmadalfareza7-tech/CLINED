/* ============================================================================
   CLINED · Global Command Search (Ctrl+K / Header Search)
   Searches across: 20 BLOKs, 72 Nilai Normal Lab, Fitur & Mini Games,
   113 Resep SKDI 4A, 144 Panduan Kasus Klinis, 95+ Guidelines, & Alat Co-Ass.
   Strict CSP: ZERO inline event handlers. 100% Duolingo 2D SVG icons.
   ============================================================================ */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const BLOCK_CATALOG = [
    { id: 'BM1', name: 'BM 1 (Biomedik 1)', kw: 'biomedik dasar sel biokimia anatomi histologi' },
    { id: 'BM2', name: 'BM 2 (Biomedik 2)', kw: 'biomedik fisiologi mikrobiologi farmakologi' },
    { id: 'HNC', name: 'HNC (Head, Neck & Cranial)', kw: 'kepala leher kranial anatomi saraf' },
    { id: 'MP1', name: 'MP 1 (Mekanisme Penyakit 1)', kw: 'patologi inflamasi imunologi infeksi' },
    { id: 'MP2', name: 'MP 2 (Mekanisme Penyakit 2)', kw: 'neoplasia genetika mikro parasit' },
    { id: 'MPT', name: 'MPT (Metodologi Penelitian)', kw: 'biostatistik epidemiologi riset jurnal' },
    { id: 'MUSKULOSKELETAL', name: 'Muskuloskeletal', kw: 'tulang sendi otot fraktur ortopedi rematologi' },
    { id: 'RESPIRATORY', name: 'Respiratory (Respirasi)', kw: 'paru asma ppok pneumonia tb tuberkulosis sesak' },
    { id: 'KARDIOLOGI', name: 'Kardiologi (Kardiovaskular)', kw: 'jantung ekg ska stemi gagal jantung aritmia hipertensi' },
    { id: 'HEMATOLOGI', name: 'Hematologi & Imunologi', kw: 'darah anemia leukemia hemofilia dbd trombosit' },
    { id: 'GIT', name: 'GIT (Gastrointestinal)', kw: 'lambung gerd diare tifoid hepar sirosis apendisitis' },
    { id: 'FORENSIK', name: 'Forensik & Medikolegal', kw: 'visum ver tanatologi luka etik hukum' },
    { id: 'GINJAL', name: 'Ginjal & Saluran Kemih', kw: 'aki ckd pgk isk batu ginjal nefrotik nefritik' },
    { id: 'ENDOKRINE', name: 'Endokrin & Metabolik', kw: 'diabetes dm kad shh tiroid graves cushing' },
    { id: 'REPRODUKSI', name: 'Reproduksi (Obgyn)', kw: 'hamil preeklamsia eklamsia persalinan hpp kb' },
    { id: 'SSP', name: 'SSP (Sistem Saraf Pusat)', kw: 'stroke meningitis epilepsi kejang bell palsy gbs' },
    { id: 'PANCA INDRA', name: 'Panca Indra (Mata, THT, Kulit)', kw: 'glaukoma konjungtivitis oma skabies dermatitis' },
    { id: 'KEDKOM', name: 'Kedokteran Komunitas (IKM)', kw: 'puskesmas klb surveilans w1 promosi kesehatan' },
    { id: 'KEDKEL', name: 'Kedokteran Keluarga', kw: 'holistik genogram apgar prolanis kunjungan rumah' },
    { id: 'MULSIS', name: 'Multisistem (Mulsis)', kw: 'sepsis syok kegawatdaruratan toksikologi hiv icu' }
  ];

  const FEATURE_CATALOG = [
    { id: 'feat_uab', cat: 'fitur', icon: 'materials-books', title: 'Bank Soal UAB & Latihan Materi', sub: 'Pilih blok pre-klinik, kuis, dan latihan per materi', kw: 'uab blok soal latihan materi preklinik', action: { type: 'view', view: 'uab' } },
    { id: 'feat_upi', cat: 'fitur', icon: 'flashcards-deck', title: 'UPI Flashcards & Spaced Repetition', sub: 'Active recall gambar histologi, PA, mikro, & parasit', kw: 'upi flashcard gambar praktikum recall', action: { type: 'view', view: 'upi' } },
    { id: 'feat_smart_review', cat: 'fitur', icon: 'refresh-sync', title: 'Smart Review (SM-2 Soal Lemah)', sub: 'Prioritas otomatis soal yang sering salah & jatuh tempo', kw: 'smart review sm2 ulang salah lemah', action: { type: 'click', selector: '#smartReviewToolBtn' } },
    { id: 'feat_cbt', cat: 'fitur', icon: 'cbt-stethoscope', title: 'Simulasi CBT Tryout', sub: 'Ujian berwaktu ala CBT UKMPPD / UAB', kw: 'cbt tryout simulasi ujian timer', action: { type: 'cbt' } },
    { id: 'feat_lab', cat: 'lab', icon: 'lab-flask', title: 'Nilai Normal Lab & Konverter Satuan SI', sub: '72 parameter Dewasa/Anak/Bumil + konversi mg/dL ↔ mmol/L', kw: 'lab normal values konversi mmol mgdl darah rutin agd', action: { type: 'lab', query: '' } },
    { id: 'feat_medcalc', cat: 'fitur', icon: 'calculator', title: 'Kalkulator Medis Pre-Klinik', sub: 'Dosis anak, tetesan infus, eGFR, GCS', kw: 'kalkulator dosis infus egfr gcs', action: { type: 'medcalc' } },
    { id: 'feat_igd', cat: 'fitur', icon: 'ambulance-igd', title: 'Mini Game: Meja Jaga IGD', sub: 'Simulasi triase & verifikasi resep SKDI shift malam', kw: 'mini game meja jaga igd triase papers please', action: { type: 'igd' } },
    { id: 'feat_rl', cat: 'fitur', icon: 'hospital', title: 'Mini Game: Rujuk Langka', sub: 'Tebak istilah medis paling langka dari 4.850+ kosakata', kw: 'mini game rujuk langka kosakata medis', action: { type: 'rujukLangka' } },
    { id: 'feat_bl', cat: 'fitur', icon: 'block-dna', title: 'Mini Game: Blok Lysis', sub: 'Puzzle histologi Wright-Giemsa 8×8 + leaderboard', kw: 'mini game blok lysis puzzle histologi', action: { type: 'blokLysis' } },
    { id: 'feat_quest', cat: 'fitur', icon: 'compass-radar', title: 'Clinical Quest', sub: 'Alur clinical reasoning bertahap per kasus', kw: 'clinical quest kasus reasoning', action: { type: 'click', selector: '#clinicalQuestBtn' } },
    { id: 'feat_timer', cat: 'fitur', icon: 'tomato-pomo', title: 'Study Timer Infus (Pomodoro)', sub: 'Timer belajar fokus 15/25/50 menit dengan tetesan infus', kw: 'timer pomodoro infus fokus belajar', action: { type: 'view', view: 'studyTimer' } },
    { id: 'feat_glossary', cat: 'fitur', icon: 'search-lens', title: 'Glosarium Medis', sub: 'Cari definisi istilah kedokteran cepat', kw: 'glosarium kamus istilah definisi', action: { type: 'click', selector: '#glossaryMenuBtn' } },
    { id: 'feat_books', cat: 'fitur', icon: 'materials-books', title: 'Toko Catatan & Flashcard Blok', sub: 'PDF Catatan Blok & Flashcard active recall', kw: 'catatan blok pdf buku toko shop flashcard', action: { type: 'view', view: 'textbooksPage' } },
    { id: 'feat_char', cat: 'fitur', icon: 'medal-badge', title: 'Studio Karakter CLINED', sub: 'Ganti karakter, skin, & koleksi eksklusif', kw: 'karakter studio avatar skin', action: { type: 'charStudio' } },
    { id: 'feat_dashboard', cat: 'fitur', icon: 'analytics-chart', title: 'Clinical Dashboard & Rencana Belajar', sub: 'Pantau grafik skor, kelemahan per blok, & jadwal ujian', kw: 'dashboard analitik rencana belajar jadwal ujian', action: { type: 'view', view: 'dashboard' } },
    { id: 'feat_library', cat: 'blok', icon: 'search-lens', title: 'Cari Teks Soal di Arsip Bank Soal', sub: 'Telusuri teks pertanyaan & pembahasan lintas bank', kw: 'cari soal arsip bank teks pertanyaan', action: { type: 'view', view: 'library' } }
  ];

  const COASS_TOOL_CATALOG = [
    { id: 'co_home', icon: 'doctor-mascot', title: 'Beranda Mode Co-Ass', sub: 'Kartu Dokter Muda, H-X Countdown, & 4 Tab Kerja', view: 'home', kw: 'coass koas beranda dokter muda' },
    { id: 'co_resep', icon: 'coass-rx-book', title: 'Buku Saku Resep Cepat SKDI 4A', sub: '113 penyakit · Dosis anak mg/kg → mL + Bumil & CKD', view: 'resep-buku', kw: 'resep obat r/ skdi 4a dosis anak sirup bumil ckd formularium' },
    { id: 'co_dx', icon: 'coass-dx-ecg', title: 'Baca Penunjang Sistematis (EKG/Toraks/CT/Cairan)', sub: 'Checklist 8-langkah EKG, RIPE/ABCDE Toraks, CT Kepala, Light/SAAG/LCS', view: 'dx-reader', kw: 'ekg toraks rontgen ct kepala cairan pleura saag lcs urinalisis baca penunjang' },
    { id: 'co_sg', icon: 'coass-status-chart', title: 'Generator Status Pasien & Status Ujian (6 Stase)', sub: 'IPD/Bedah, Anak, Obgyn, Neuro, Kulit, Psikiatri + Sync & Print 2×', view: 'status-gen', kw: 'status ujian pasien soap lapor dpjp word pdf cetak stase' },
    { id: 'co_calc', icon: 'coass-calc-med', title: 'Kalkulator Klinis Co-Ass (17 Alat)', sub: 'Parkland, Holliday-Segar, Koreksi Na/K, WHO/CDC, Bishop, Wells, CURB-65', view: 'mod06', kw: 'kalkulator klinis parkland holliday segar zscore who cdc bishop wells curb65' },
    { id: 'co_code', icon: 'coass-code-blue', title: 'Code Cards IGD & Resusitasi', sub: 'ACLS, Anafilaksis, KAD, Status Epileptikus, Eklamsia, Sepsis', view: 'code-cards', kw: 'code blue igd acls anafilaksis kad kejang eklamsia sepsis darurat' },
    { id: 'co_ausc', icon: 'coass-ausc-wave', title: 'PF-Guide & Audio Auskultasi Asli', sub: 'Manuver PF + suara stetoskop jantung/paru asli', view: 'auscultation', kw: 'auskultasi stetoskop murmur ronki wheezing stridor pf pemeriksaan fisik' },
    { id: 'co_ukmppd', icon: 'medal-badge', title: 'Bank Soal UKMPPD + Spaced Repetition', sub: 'Ribuan soal terverifikasi + jadwal ulang otomatis soal salah', view: 'ukmppd', kw: 'ukmppd bank soal tryout stase spaced repetition' },
    { id: 'co_mod09', icon: 'cbt-stethoscope', title: 'Panduan Kasus Klinis SKDI (144 Topik)', sub: 'Ringkasan diagnosis, pemeriksaan, & tatalaksana per stase', view: 'mod09', kw: 'panduan kasus klinis skdi penyakit terapi' },
    { id: 'co_gl', icon: 'materials-books', title: 'Guideline & Konsensus Resmi (71 PDF Asli)', sub: 'PNPK, KDIGO, AHA/ESC, ADA, IDAI, POGI, PERKENI, WHO', view: 'guidelines', kw: 'guideline konsensus pnpk kdigo aha esc ada idai pogi perkeni pdf' },
    { id: 'co_pearls', icon: 'lightbulb', title: 'Jurnal Clinical Pearls (1 Kasus 1 Hari)', sub: 'Catatan visite DPJP dengan review H+3 / H+7 / H+21', view: 'pearls', kw: 'pearls catatan visite dpjp recall' },
    { id: 'co_roadmap', icon: 'coass-roadmap-19', title: 'Peta Rotasi 19 Stase (48 SKS) & H-7', sub: 'Jadwal ujian stase, countdown H-X, & Starter Pack H-7', view: 'roadmap', kw: 'rotasi 19 stase roadmap jadwal ujian countdown sks' },
    { id: 'co_osce', icon: 'coass-osce-station', title: 'Simulasi OSCE 14 Stasion', sub: 'Timer 15 menit + rubrik penilaian objektif', view: 'mod11', kw: 'osce stasion rubrik latihan ujian' },
    { id: 'co_skdi', icon: 'coass-skdi-logbook', title: 'Logbook SKDI 2026 & Hands-On', sub: 'Catat tindakan 4A & progres kelulusan stase', view: 'mod08', kw: 'logbook skdi hands on tindakan kompetensi' }
  ];

  const CATS = [
    { id: 'all', label: 'Semua' },
    { id: 'blok', label: 'Blok & Soal' },
    { id: 'lab', label: 'Lab' },
    { id: 'fitur', label: 'Fitur' },
    { id: 'coass', label: 'Co-Ass' }
  ];

  function canAccessCoass() {
    try {
      if (typeof window.CLINED_COASS_ACCESS?.canAccess === 'function') {
        return Boolean(window.CLINED_COASS_ACCESS.canAccess());
      }
      const u = window.authCurrentUser?.();
      return Boolean(u && u.role === 'admin');
    } catch { return false; }
  }

  function scoreMatch(haystack, tokens) {
    if (!tokens.length) return 1;
    let score = 0;
    for (const tk of tokens) {
      const idx = haystack.indexOf(tk);
      if (idx === -1) return 0;
      score += idx === 0 ? 12 : (idx < 18 ? 7 : 4);
    }
    return score;
  }

  function buildDynamicEntries() {
    const items = [];
    const allowCoass = canAccessCoass();

    for (const f of FEATURE_CATALOG) {
      items.push({ ...f, _hay: norm(`${f.title} ${f.sub} ${f.kw}`) });
    }

    for (const b of BLOCK_CATALOG) {
      items.push({
        id: `blk_${b.id}`,
        cat: 'blok',
        icon: 'materials-books',
        title: `Blok ${b.name}`,
        sub: 'Buka Bank Soal & Latihan Materi blok ini',
        action: { type: 'block', block: b.id },
        _hay: norm(`blok ${b.id} ${b.name} ${b.kw}`)
      });
    }

    const labData = window.CLINED_EXAM_TOOLKIT?.LAB_DATA;
    if (Array.isArray(labData)) {
      for (const lab of labData) {
        items.push({
          id: `lab_${lab.name}`,
          cat: 'lab',
          icon: 'lab-flask',
          title: lab.name,
          sub: `${lab.conv}${lab.si ? ` · SI: ${lab.si}` : ''}`,
          badge: lab.pop === 'anak' ? 'Anak' : (lab.pop === 'bumil' ? 'Bumil' : 'Lab'),
          action: { type: 'lab', query: lab.name.split('(')[0].trim() },
          _hay: norm(`${lab.name} ${lab.alias || ''} ${lab.conv || ''} ${lab.note || ''} ${lab.pop || ''}`)
        });
      }
    }

    if (allowCoass) {
      for (const ct of COASS_TOOL_CATALOG) {
        items.push({
          id: ct.id,
          cat: 'coass',
          icon: ct.icon || 'cbt-stethoscope',
          title: ct.title,
          sub: ct.sub,
          badge: 'Co-Ass',
          action: { type: 'coass', view: ct.view },
          _hay: norm(`${ct.title} ${ct.sub} ${ct.kw}`)
        });
      }

      const formulary = window.CLINED_COASS_RESEP_BUKU?.FORMULARY;
      if (Array.isArray(formulary)) {
        for (const r of formulary) {
          items.push({
            id: `rx_${r.id}`,
            cat: 'coass',
            icon: 'coass-rx-book',
            title: `Resep: ${r.name}`,
            sub: `${r.group} · SKDI ${r.skdi} · ${(r.rx?.[0]?.[0] || '').slice(0, 56)}`,
            badge: `SKDI ${r.skdi}`,
            action: { type: 'coass_rx', query: r.name },
            _hay: norm(`resep ${r.name} ${r.group} ${r.kw || ''} ${(r.rx || []).map(x => x[0]).join(' ')}`)
          });
        }
      }

      const topics = window.CLINED_COASS_CLINICAL?.TOPICS;
      if (Array.isArray(topics)) {
        for (const t of topics) {
          items.push({
            id: `kh_${t.id || t.title}`,
            cat: 'coass',
            icon: 'clipboard',
            title: t.title,
            sub: `Panduan Kasus · ${t.dept || ''}${t.skdi ? ` · SKDI ${t.skdi}` : ''}`,
            badge: 'Kasus',
            action: { type: 'coass_kh', query: t.title },
            _hay: norm(`${t.title} ${t.dept || ''} ${t.skdi || ''} ${t.summary || ''}`)
          });
        }
      }

      const guidelines = window.CLINED_COASS_GUIDELINES?.ITEMS;
      if (Array.isArray(guidelines)) {
        for (const g of guidelines) {
          items.push({
            id: `gl_${g.id || g.title}`,
            cat: 'coass',
            icon: 'materials-books',
            title: g.title,
            sub: `Guideline · ${g.org || ''} ${g.year || ''} · ${g.dept || ''}`,
            badge: 'PDF',
            action: { type: 'coass_gl', dept: g.dept || '' },
            _hay: norm(`guideline ${g.title} ${g.org || ''} ${g.year || ''} ${g.dept || ''}`)
          });
        }
      }
    }

    return items;
  }

  function searchAll(query, cat = 'all', limit = 24) {
    const q = norm(query).trim();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const pool = buildDynamicEntries().filter(it => cat === 'all' || it.cat === cat);
    if (!tokens.length) {
      // Show high-value default shortcuts
      const defaults = pool.filter(it =>
        it.id.startsWith('feat_') || it.id.startsWith('co_') || it.id === 'blk_MULSIS' || it.id === 'blk_KARDIOLOGI'
      );
      return defaults.slice(0, Math.min(limit, 14));
    }
    const scored = [];
    for (const it of pool) {
      const s = scoreMatch(it._hay, tokens);
      if (s > 0) {
        const titleBoost = norm(it.title).includes(q) ? 20 : 0;
        scored.push({ it, score: s + titleBoost });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.it.title.localeCompare(b.it.title));
    return scored.slice(0, limit).map(x => x.it);
  }

  function executeAction(action) {
    if (!action) return;
    closeModal();
    try {
      if (action.type === 'view') {
        if (window.CLINED_COASS?.getMode?.() === 'coass') window.CLINED_COASS.setMode('preklinik');
        window.show?.(action.view);
        return;
      }
      if (action.type === 'click') {
        if (window.CLINED_COASS?.getMode?.() === 'coass') window.CLINED_COASS.setMode('preklinik');
        document.querySelector(action.selector)?.click();
        return;
      }
      if (action.type === 'lab') {
        window.CLINED_EXAM_TOOLKIT?.openNormalValues?.(action.query || '');
        if (action.query) {
          setTimeout(() => {
            const inp = document.getElementById('nvSearchInput');
            if (inp) {
              inp.value = action.query;
              inp.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }, 40);
        }
        return;
      }
      if (action.type === 'medcalc') { window.CLINED_MEDCALC?.open?.(); return; }
      if (action.type === 'cbt') { window.CLINED_CBT_TRYOUT?.open?.(); return; }
      if (action.type === 'igd') { window.CLINED_IGD?.open?.(); return; }
      if (action.type === 'rujukLangka') { window.CLINED_RUJUK_LANGKA?.open?.(); return; }
      if (action.type === 'blokLysis') { window.CLINED_BLOK_LYSIS?.open?.(); return; }
      if (action.type === 'charStudio') { window.ClinedCharacterStudio?.openModal?.(); return; }
      if (action.type === 'block') {
        if (window.CLINED_COASS?.getMode?.() === 'coass') window.CLINED_COASS.setMode('preklinik');
        window.show?.('uab');
        setTimeout(() => {
          const btn = [...document.querySelectorAll('#uab [data-uab-block], #uab .uab-river-node, #uab button')]
            .find(b => norm(b.dataset?.uabBlock || b.textContent).includes(norm(action.block)));
          btn?.click();
        }, 120);
        return;
      }
      if (action.type === 'coass' || action.type === 'coass_rx' || action.type === 'coass_kh' || action.type === 'coass_gl') {
        const goCoass = () => {
          const api = window.CLINED_COASS;
          if (!api) return;
          if (action.type === 'coass') {
            api.openView ? api.openView(action.view) : api.setMode?.('coass');
          } else if (action.type === 'coass_rx') {
            api.openView?.('resep-buku');
            setTimeout(() => {
              const inp = document.querySelector('[data-coass-input="rx-search"]');
              if (inp) { inp.value = action.query || ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
            }, 140);
          } else if (action.type === 'coass_kh') {
            window.CLINED_COASS_CLINICAL_UI?.setKhQuery?.(action.query || '');
            api.openView?.('mod09');
          } else if (action.type === 'coass_gl') {
            api.openView?.('guidelines');
          }
        };
        if (window.CLINED_COASS?.getMode?.() === 'coass') {
          goCoass();
        } else {
          const switchBtn = document.getElementById('coassModeSwitchBtn');
          if (window.CLINED_COASS?.setMode) {
            Promise.resolve(window.CLINED_COASS.setMode('coass')).then(() => setTimeout(goCoass, 120));
          } else if (switchBtn) {
            switchBtn.click();
            setTimeout(goCoass, 650);
          }
        }
      }
    } catch {}
  }

  const state = {
    open: false,
    query: '',
    cat: 'all',
    activeIdx: 0,
    results: []
  };

  function ensureModal() {
    let modal = document.getElementById('clinedGlobalSearchModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'clinedGlobalSearchModal';
    modal.className = 'gs-overlay';
    modal.hidden = true;
    modal.innerHTML = `<div class="gs-dialog" role="dialog" aria-modal="true" aria-label="Pencarian Global CLINED">
      <div class="gs-head">
        <img class="duo-ico" src="assets/icons/duo/search-lens.svg" alt="" width="20" height="20">
        <input id="gsSearchInput" class="gs-input" type="search" autocomplete="off" spellcheck="false" placeholder="Cari blok, nilai lab, resep 4A, EKG, kalkulator, atau fitur... (Ctrl+K)">
        <kbd class="gs-kbd">ESC</kbd>
        <button type="button" class="gs-close" id="gsCloseBtn" aria-label="Tutup pencarian">✕</button>
      </div>
      <div class="gs-cats" id="gsCatBar" role="tablist"></div>
      <div class="gs-list" id="gsResultList" role="listbox"></div>
      <div class="gs-foot">
        <span>↑↓ Pilih · Enter Buka · Esc Tutup</span>
        <span id="gsCountLabel">0 hasil</span>
      </div>
    </div>`;
    document.body.appendChild(modal);

    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('#gsCloseBtn')) { closeModal(); return; }
      const catBtn = e.target.closest('[data-gs-cat]');
      if (catBtn) {
        state.cat = catBtn.dataset.gsCat || 'all';
        state.activeIdx = 0;
        renderModal();
        document.getElementById('gsSearchInput')?.focus();
        return;
      }
      const row = e.target.closest('[data-gs-idx]');
      if (row) {
        const idx = Number(row.dataset.gsIdx);
        if (state.results[idx]) executeAction(state.results[idx].action);
      }
    });

    const inp = modal.querySelector('#gsSearchInput');
    inp?.addEventListener('input', () => {
      state.query = inp.value || '';
      state.activeIdx = 0;
      renderModal();
    });
    inp?.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (state.results.length) state.activeIdx = (state.activeIdx + 1) % state.results.length;
        renderModal(false);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (state.results.length) state.activeIdx = (state.activeIdx - 1 + state.results.length) % state.results.length;
        renderModal(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (state.results[state.activeIdx]) executeAction(state.results[state.activeIdx].action);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    });

    return modal;
  }

  function renderModal(recompute = true) {
    const modal = ensureModal();
    const allowCoass = canAccessCoass();
    if (recompute) state.results = searchAll(state.query, state.cat, 24);
    if (state.activeIdx >= state.results.length) state.activeIdx = 0;

    const catBar = modal.querySelector('#gsCatBar');
    if (catBar) {
      const visibleCats = CATS.filter(c => c.id !== 'coass' || allowCoass);
      catBar.innerHTML = visibleCats.map(c =>
        `<button type="button" class="gs-cat-btn ${state.cat === c.id ? 'active' : ''}" data-gs-cat="${esc(c.id)}" role="tab" aria-selected="${state.cat === c.id ? 'true' : 'false'}">${esc(c.label)}</button>`
      ).join('');
    }

    const listEl = modal.querySelector('#gsResultList');
    if (listEl) {
      if (!state.results.length) {
        listEl.innerHTML = `<div class="gs-empty">Tidak ditemukan hasil untuk "<b>${esc(state.query)}</b>". Coba kata kunci lain seperti <i>kalium</i>, <i>kardiologi</i>, <i>resep</i>, atau <i>EKG</i>.</div>`;
      } else {
        listEl.innerHTML = state.results.map((it, idx) => `
          <button type="button" class="gs-item ${idx === state.activeIdx ? 'is-active' : ''}" data-gs-idx="${idx}" role="option" aria-selected="${idx === state.activeIdx ? 'true' : 'false'}">
            <img class="duo-ico gs-item-ico" src="assets/icons/duo/${esc(it.icon || 'search-lens')}.svg" alt="" width="22" height="22">
            <span class="gs-item-body">
              <b>${esc(it.title)}</b>
              <small>${esc(it.sub || '')}</small>
            </span>
            ${it.badge ? `<span class="gs-item-badge">${esc(it.badge)}</span>` : '<span class="gs-item-go">↵</span>'}
          </button>`).join('');
        listEl.querySelector('.gs-item.is-active')?.scrollIntoView({ block: 'nearest' });
      }
    }

    const cnt = modal.querySelector('#gsCountLabel');
    if (cnt) cnt.textContent = `${state.results.length} hasil`;
  }

  function openModal(initialQuery = '') {
    const modal = ensureModal();
    state.open = true;
    if (typeof initialQuery === 'string' && initialQuery) state.query = initialQuery;
    state.activeIdx = 0;
    modal.hidden = false;
    const inp = modal.querySelector('#gsSearchInput');
    if (inp) inp.value = state.query;
    renderModal(true);
    setTimeout(() => { inp?.focus(); inp?.select?.(); }, 20);
  }

  function closeModal() {
    const modal = document.getElementById('clinedGlobalSearchModal');
    if (modal) modal.hidden = true;
    state.open = false;
  }

  function injectHeaderButton() {
    if (document.getElementById('globalSearchHeaderBtn')) return;
    const anchor = document.getElementById('medCalcHeaderBtn') || document.getElementById('normalValuesHeaderBtn');
    if (!anchor || !anchor.parentNode) return;
    const btn = document.createElement('button');
    btn.id = 'globalSearchHeaderBtn';
    btn.type = 'button';
    btn.className = 'icon-btn duo-icon-btn';
    btn.setAttribute('aria-label', 'Cari di seluruh CLINED (Ctrl+K)');
    btn.setAttribute('title', 'Pencarian Global CLINED (Ctrl+K)');
    btn.innerHTML = '<img class="duo-ico duo-ico-hdr" src="assets/icons/duo/search-lens.svg" alt="" width="22" height="22">';
    btn.addEventListener('click', () => openModal(''));
    anchor.parentNode.insertBefore(btn, anchor);
  }

  function bindGlobalHotkeys() {
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
        e.preventDefault();
        if (state.open) closeModal();
        else openModal('');
        return;
      }
      if (e.key === 'Escape' && state.open) {
        e.preventDefault();
        closeModal();
      }
    });
  }

  if (typeof document !== 'undefined') {
    const init = () => {
      injectHeaderButton();
      bindGlobalHotkeys();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  window.CLINED_GLOBAL_SEARCH = {
    BLOCK_CATALOG,
    FEATURE_CATALOG,
    COASS_TOOL_CATALOG,
    searchAll,
    open: openModal,
    close: closeModal
  };
})();
