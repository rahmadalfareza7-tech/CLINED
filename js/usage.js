/* CLINED — statistik pemakaian anonim (klien) + Dashboard Analitik & Bisnis (admin).
   Yang dikirim hanya hitungan: halaman yang dibuka, tombol fitur yang diketuk, dan halaman terakhir saat aplikasi ditutup/disembunyikan. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const OFF = 'clined_usage_off';
  const loggedIn = () => { try { return typeof authCurrentUser === 'function' && !!authCurrentUser(); } catch { return false; } };
  const off = () => { try { return localStorage.getItem(OFF) === '1'; } catch { return false; } };

  /* ───────── pencatatan ───────── */
  const CLICKS = [
    ['#startBtn', 'quiz_mulai'], ['[data-ml-start]', 'latihan_materi'], ['#smartReviewStartBtn', 'smart_review'], ['[data-ins-practice]', 'latih_soal_salah'],
    ['#flagBtn', 'tandai_soal'], ['#bookmarkBtn', 'simpan_soal'], ['#reportQBtn', 'lapor_soal'], ['[data-rq-send]', 'lapor_soal_kirim'],
    ['[data-soc-create], [data-soc-challenge]', 'duel_buat'], ['[data-soc-join], [data-soc-accept]', 'duel_gabung'],
    ['[data-stc-send]', 'status_kirim'], ['[data-soc-csend]', 'komentar_kirim'], ['[data-soc-react]', 'reaksi_status'], ['#shareStatusBtn', 'bagikan_status'],
    ['#glossaryBtn', 'glosarium_buka'], ['.gl-term', 'glosarium_istilah'], ['[data-sp-save]', 'atur_tanggal_ujian'], ['#duoCalBtn', 'kalender_buka'],
    ['#coassModeSwitchBtn', 'coass_buka'], ['[data-coass-act="go"]', 'coass_fitur'],
    ['[data-tb-preview], [data-tb-deck-preview]', 'toko_preview'], ['[data-tb-buy], [data-tb-qris]', 'toko_checkout'],
    ['.character-open, #characterStudioOpenBtn', 'studio_karakter'],
    ['#mgCardIgd', 'igd_buka'], ['#mgCardBlokLysis', 'blok_lysis_buka'], ['#mgCardRujukLangka', 'rujuk_langka_buka']
  ];
  const Q = {}; let cur = '';
  const bump = k => { if (!off()) Q[k] = (Q[k] || 0) + 1; };
  const okId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(id);
  function flush(hide) {
    if (!loggedIn() || off()) { for (const k in Q) delete Q[k]; return; }
    const events = { ...Q }; if (!Object.keys(events).length && !hide) return;
    for (const k in Q) delete Q[k];
    const payload = JSON.stringify({ events, last: cur, hide: !!hide });
    try {
      if (hide && navigator.sendBeacon && navigator.sendBeacon('/api/usage', new Blob([payload], { type: 'application/json' }))) return;
      fetch('/api/usage', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
    } catch {}
  }
  document.addEventListener('click', e => { for (const [sel, name] of CLICKS) if (e.target.closest?.(sel)) { bump('act:' + name); break; } }, true);
  window.addEventListener('clined:view-change', e => { if (okId(e.detail)) { cur = e.detail; bump('view:' + cur); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });
  window.addEventListener('pagehide', () => flush(true));
  setInterval(() => flush(false), 60_000);
  setTimeout(() => { const v = document.querySelector('.view.active')?.id; if (okId(v) && !cur) { cur = v; bump('view:' + v); } }, 1500);

  /* ───────── sakelar di Rencana Belajar → Pengaturan ───────── */
  function injectToggle() {
    const set = document.querySelector('#studyPlusBody .sp-settings'); if (!set || $('usageOn')) return;
    const row = document.createElement('label'); row.className = 'sp-switch usage-row';
    row.innerHTML = `<input type="checkbox" id="usageOn" ${off() ? '' : 'checked'}><span>Statistik pemakaian anonim <small>(bantu kami tahu fitur mana yang berguna)</small></span>`;
    set.querySelector('.sp-actions')?.before(row);
  }
  document.addEventListener('change', e => { if (e.target.id === 'usageOn') { try { e.target.checked ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, '1'); } catch {} window.showToast?.(e.target.checked ? 'Statistik anonim dinyalakan' : 'Statistik anonim dimatikan'); } });
  window.addEventListener('clined:view-change', e => { if (e.detail === 'studyPlusPage') { setTimeout(injectToggle, 250); setTimeout(injectToggle, 900); } });

  /* ───────── panel admin: Dashboard Analitik & Bisnis ───────── */
  const VIEW_NAMES = {
    home: 'Beranda', quiz: 'Kuis', result: 'Hasil kuis', review: 'Tinjau jawaban', wrong: 'Sering salah',
    smartReview: 'Smart Review', clinicalDashboard: 'Clinical Dashboard', uabPage: 'UAB (daftar blok)',
    upiPage: 'UPI', materialsPage: 'Kumpulan Materi', materiLatihanPage: 'Latihan Materi',
    studyPlusPage: 'Rencana Belajar', userBankPage: 'Buat Soal', socialPage: 'Duel', duelPage: 'Ruang duel',
    hubPage: 'Sosial', glossaryPage: 'Glosarium', accountPage: 'Profil', achievementsPage: 'Pencapaian',
    bookmarks: 'Bookmark', history: 'Riwayat skor', analytics: 'Analitik', library: 'Bank soal',
    flashcards: 'Flashcard', clinicalQuestPage: 'Clinical Quest', miniGamesPage: 'Mini Games',
    mejaJagaIgdPage: 'Meja Jaga IGD', rujukLangkaPage: 'Rujuk Langka', blokLysisPage: 'Blok Lysis',
    cbtTryoutPage: 'Simulasi CBT', leaderboardPage: 'Papan peringkat', studyTimerPage: 'Study Timer',
    studyTools: 'Study Lab', coassPage: 'Mode Co-Ass', cardCollectionPage: 'Koleksi Kartu'
  };
  const ACT_NAMES = {
    quiz_mulai: 'Mulai kuis', latihan_materi: 'Mulai Latihan Materi', smart_review: 'Mulai Smart Review',
    latih_soal_salah: 'Latih soal sering salah', tandai_soal: 'Tandai soal', simpan_soal: 'Simpan (bookmark) soal',
    lapor_soal: 'Buka lapor soal', lapor_soal_kirim: 'Kirim laporan soal', duel_buat: 'Buat/tantang duel',
    duel_gabung: 'Gabung duel', status_kirim: 'Kirim status', komentar_kirim: 'Kirim komentar',
    reaksi_status: 'Reaksi di status', bagikan_status: 'Bagikan status dari hasil kuis',
    glosarium_buka: 'Buka Glosarium', glosarium_istilah: 'Ketuk istilah glosarium',
    atur_tanggal_ujian: 'Simpan tanggal ujian', kalender_buka: 'Buka kalender ujian',
    coass_buka: 'Buka Mode Co-Ass', coass_fitur: 'Buka fitur Co-Ass',
    toko_preview: 'Buka Preview Catatan/Flashcard', toko_checkout: 'Klik Beli / QRIS Toko',
    studio_karakter: 'Buka Studio Karakter', igd_buka: 'Buka Meja Jaga IGD',
    blok_lysis_buka: 'Buka Blok Lysis', rujuk_langka_buka: 'Buka Rujuk Langka'
  };
  const nameOf = (map, k) => map[k] || k;
  const fmtDay = d => { const [, m, dd] = String(d || '').split('-'); return dd && m ? `${+dd}/${+m}` : String(d || ''); };
  const fmtRp = n => `Rp ${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;
  const fmtNum = n => (Number(n) || 0).toLocaleString('id-ID');

  let activeDays = 28;

  function bars(items, max, cls = '') {
    return items.map(it => `<div class="us-row${cls}"><span class="us-name" title="${esc(it.label)}">${esc(it.label)}</span><span class="us-bar"><i style="width:${max ? Math.max(2, Math.round(it.n / max * 100)) : 0}%"></i></span><b>${fmtNum(it.n)}</b></div>`).join('') || '<p class="muted">Belum ada data.</p>';
  }

  function render(d) {
    const dauList = Array.isArray(d?.dau) ? d.dau : [];
    const wauList = Array.isArray(d?.wau) ? d.wau : [];
    const evList = Array.isArray(d?.events) ? d.events : [];
    const day = new Map(dauList.map(x => [x.day, x.n]));
    const list = [];
    for (let i = (d.days || 28) - 1; i >= 0; i--) {
      const t = new Date(d.today + 'T00:00:00Z');
      t.setUTCDate(t.getUTCDate() - i);
      const k = t.toISOString().slice(0, 10);
      list.push({ day: k, n: day.get(k) || 0 });
    }
    const maxD = Math.max(1, ...list.map(x => x.n));
    const thisW = wauList.at(-1), prevW = wauList.at(-2);
    const wauDelta = (thisW && prevW && prevW.n > 0) ? Math.round(((thisW.n - prevW.n) / prevW.n) * 100) : null;

    const ev = { view: new Map(), act: new Map(), last: new Map() };
    for (const e of evList) { const [t, ...r] = String(e.event || '').split(':'); ev[t]?.set(r.join(':'), e.n); }
    const top = m => [...m].sort((a, b) => b[1] - a[1]);
    const views = top(ev.view).slice(0, 12).map(([k, n]) => ({ label: nameOf(VIEW_NAMES, k), n }));
    const acts = top(ev.act).slice(0, 16).map(([k, n]) => ({ label: nameOf(ACT_NAMES, k), n }));
    const exits = top(ev.last).filter(([k]) => (ev.view.get(k) || 0) >= 20).map(([k, n]) => ({ k, n, pct: Math.round(n / ev.view.get(k) * 100) })).sort((a, b) => b.pct - a.pct).slice(0, 8);
    const totalViews = [...ev.view.values()].reduce((a, b) => a + b, 0);

    const ov = d?.overview || null;
    const usr = ov?.users || {};
    const com = ov?.commerce || {};
    const co = ov?.coass || {};
    const hl = ov?.health || {};
    const on = ov?.online || {};
    const previewHits = Number(ev.act.get('toko_preview') || 0);
    const checkoutHits = Number(ev.act.get('toko_checkout') || 0);

    const modeLabels = { admin: 'Hanya Admin', verified: 'Kode Angkatan', all: 'Semua Member' };

    const execHtml = ov ? `
      <div class="us-kpis-exec">
        <div class="us-kpi-card is-live">
          <small>Online Sekarang</small>
          <b>${fmtNum(on.users)}</b>
          <span>${fmtNum(on.connections)} koneksi SSE</span>
        </div>
        <div class="us-kpi-card">
          <small>Aktif Hari Ini (DAU)</small>
          <b>${fmtNum(list.at(-1)?.n || 0)}</b>
          <span>${fmtNum(totalViews)} halaman (${d.days}h)</span>
        </div>
        <div class="us-kpi-card">
          <small>Aktif Minggu Ini (WAU)</small>
          <b>${fmtNum(thisW ? thisW.n : 0)}${wauDelta !== null ? ` <em class="us-delta ${wauDelta >= 0 ? 'is-up' : 'is-down'}">${wauDelta >= 0 ? '+' : ''}${wauDelta}%</em>` : ''}</b>
          <span>Minggu lalu: ${prevW ? fmtNum(prevW.n) : '—'}</span>
        </div>
        <div class="us-kpi-card">
          <small>Total Akun Terdaftar</small>
          <b>${fmtNum(usr.total)}</b>
          <span>+${fmtNum(usr.new7d)} (7h) · +${fmtNum(usr.new30d)} (30h)</span>
        </div>
        <div class="us-kpi-card is-rev">
          <small>Pendapatan Toko (Paid)</small>
          <b>${fmtRp(com.revenueIdr)}</b>
          <span>${fmtNum(com.paidOrders)} lunas${com.pendingOrders ? ` · ${fmtNum(com.pendingOrders)} pending` : ''}</span>
        </div>
        <div class="us-kpi-card">
          <small>Konversi Pembeli</small>
          <b>${Number(com.conversionPct || 0)}%</b>
          <span>${fmtNum(com.activeHolders)} akses aktif (${fmtNum(com.activeEntitlements)} item)</span>
        </div>
      </div>

      <section class="us-sec us-box">
        <div class="us-sec-head">
          <h4>Funnel Toko (Catatan Blok &amp; Flashcard)</h4>
          <span class="us-chip">Periode ${d.days}h: ${fmtRp(com.revenuePeriodIdr)}</span>
        </div>
        <div class="us-funnel">
          <div><small>Preview (${d.days}h)</small><b>${fmtNum(previewHits)}</b></div>
          <div><small>Klik Beli (${d.days}h)</small><b>${fmtNum(checkoutHits)}</b></div>
          <div><small>Total Order</small><b>${fmtNum(com.totalOrders)}</b></div>
          <div class="is-ok"><small>Lunas (Paid)</small><b>${fmtNum(com.paidOrders)}</b></div>
          <div class="${com.pendingOrders > 0 ? 'is-warn' : ''}"><small>Menunggu Verif</small><b>${fmtNum(com.pendingOrders)}</b></div>
        </div>
        ${(com.topProducts || []).length ? `<div class="us-top-prods">
          <div class="us-sub-lbl">Produk / Paket Terlaris</div>
          ${com.topProducts.map(p => `<div class="us-prod-row">
            <span class="us-name" title="${esc(p.title)}">${esc(p.title)}</span>
            <small>${fmtNum(p.paidCount)}× paid</small>
            <b>${fmtRp(p.revenueIdr)}</b>
          </div>`).join('')}
        </div>` : '<p class="us-note">Belum ada transaksi lunas pada Toko Catatan &amp; Flashcard.</p>'}
      </section>

      <section class="us-sec us-box">
        <h4>Adopsi Mode Co-Ass &amp; Kesehatan Sistem</h4>
        <div class="us-health-grid">
          <div><small>Akses Co-Ass</small><b>${esc(modeLabels[co.accessMode] || co.accessMode || 'Hanya Admin')}</b></div>
          <div><small>Co-Ass Terverifikasi</small><b>${fmtNum(usr.coassVerified)}</b></div>
          <div><small>Room RS Aktif</small><b>${fmtNum(co.activeRooms)}</b></div>
          <div><small>Logbook SKDI</small><b>${fmtNum(co.skdiLogs)}</b></div>
          <div><small>LAPJAG &amp; Pearls</small><b>${fmtNum(co.lapjagEntries)} / ${fmtNum(co.pearls)}</b></div>
          <div class="${hl.openReports > 0 ? 'is-warn' : ''}"><small>Laporan Soal Baru</small><b>${fmtNum(hl.openReports)}</b></div>
          <div class="${hl.clientErrors7d > 10 ? 'is-warn' : ''}"><small>Client Error (7h)</small><b>${fmtNum(hl.clientErrors7d)}</b></div>
          <div><small>Role (M / D / H / A)</small><b>${fmtNum(usr.byRole?.member)}/${fmtNum(usr.byRole?.donator)}/${fmtNum(usr.byRole?.helper)}/${fmtNum(usr.byRole?.admin)}</b></div>
        </div>
      </section>
    ` : `
      <div class="us-kpis"><div><b>${list.at(-1)?.n || 0}</b><span>aktif hari ini</span></div><div><b>${thisW ? thisW.n : 0}</b><span>aktif minggu ini</span></div><div><b>${prevW ? prevW.n : '—'}</b><span>minggu lalu</span></div><div><b>${totalViews}</b><span>halaman dibuka</span></div></div>
    `;

    return `<div class="admin-content-intro">
        <b>Dashboard Analitik &amp; Bisnis CLINED</b>
        <span>Ringkasan pengguna, konversi toko, adopsi Co-Ass, &amp; aktivitas ${d.days} hari terakhir (akun admin tidak dihitung di DAU/WAU).</span>
      </div>
      <div class="us-toolbar" role="group" aria-label="Rentang waktu statistik">
        <div class="us-range-pills">
          ${[7, 28, 90].map(n => `<button type="button" class="us-pill-btn ${Number(d.days) === n ? 'active' : ''}" data-us-days="${n}">${n} Hari</button>`).join('')}
        </div>
        <button type="button" class="us-pill-btn" data-us-refresh>↻ Segarkan</button>
      </div>
      ${execHtml}
      <section class="us-sec"><h4>Mahasiswa aktif per hari (DAU)</h4><div class="us-days">${list.map((x, i) => `<div title="${fmtDay(x.day)}: ${x.n}"><i style="height:${Math.max(3, Math.round(x.n / maxD * 100))}%"></i><small>${i % 7 === 0 || i === list.length - 1 ? fmtDay(x.day) : ''}</small></div>`).join('')}</div></section>
      <section class="us-sec"><h4>Aktif per minggu (WAU)</h4>${bars(wauList.map(w => ({ label: 'Mulai ' + fmtDay(w.week), n: w.n })), Math.max(1, ...wauList.map(w => w.n)))}</section>
      <section class="us-sec"><h4>Halaman paling sering dibuka</h4>${bars(views, Math.max(1, ...views.map(v => v.n)))}</section>
      <section class="us-sec"><h4>Fitur yang diketuk</h4>${bars(acts, Math.max(1, ...acts.map(v => v.n)))}<p class="us-note">Menghitung ketukan tombol fitur di seluruh aplikasi.</p></section>
      <section class="us-sec"><h4>Halaman terakhir sebelum aplikasi ditutup (Drop-off)</h4>${exits.length ? exits.map(x => `<div class="us-row"><span class="us-name">${esc(nameOf(VIEW_NAMES, x.k))}</span><span class="us-bar warn"><i style="width:${Math.min(100, x.pct)}%"></i></span><b>${x.pct}%</b></div>`).join('') : '<p class="muted">Belum cukup data (butuh ≥ 20 kunjungan per halaman).</p>'}<p class="us-note">Perkiraan persentase kunjungan yang berakhir saat tab ditutup atau berpindah aplikasi.</p></section>
      <p class="us-note">Privasi: statistik pemakaian halaman bersifat anonim (kode acak mingguan). Mahasiswa bisa mematikannya di Rencana Belajar → Pengaturan.</p>`;
  }

  async function loadAdmin(days = activeDays) {
    activeDays = [7, 28, 90].includes(Number(days)) ? Number(days) : 28;
    const p = document.querySelector('#adminContentWorkspace [data-content-panel="usage"]'); if (!p) return;
    p.innerHTML = '<p class="muted">Memuat analitik…</p>';
    try {
      const r = await fetch(`/api/admin/usage?days=${activeDays}`, { credentials: 'same-origin', cache: 'no-store' });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || `Gagal (${r.status})`);
      p.innerHTML = render(d);
    } catch (err) { p.innerHTML = `<p class="muted">${esc(err.message)}</p>`; }
  }
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-content-tab="usage"]')) { setTimeout(() => loadAdmin(activeDays), 60); return; }
    const dayBtn = e.target.closest?.('[data-us-days]');
    if (dayBtn) { loadAdmin(Number(dayBtn.dataset.usDays || 28)); return; }
    if (e.target.closest?.('[data-us-refresh]')) { loadAdmin(activeDays); }
  });
  window.CLINED_USAGE = { flush, queue: () => ({ ...Q }), render, loadAdmin };
})();
