/* CLINED — Perpustakaan Textbook Berbayar (Midtrans Snap + PDF.js Reader Watermark + Panel Admin) */
(() => {
  'use strict';

  const CATS = [
    { id: 'all', label: 'Semua', ico: '✨' },
    { id: 'kedokteran_dasar', label: 'Kedokteran Dasar', ico: '🧬' },
    { id: 'klinik', label: 'Klinik', ico: '🩺' },
    { id: 'osce_ukmppd', label: 'OSCE & UKMPPD', ico: '📋' },
    { id: 'atlas', label: 'Atlas', ico: '🩻' },
    { id: 'farmakologi', label: 'Farmakologi', ico: '💊' },
    { id: 'lainnya', label: 'Lainnya', ico: '📚' }
  ];

  const S = {
    catalogLoaded: false,
    textbooks: [],
    plans: [],
    access: { hasAllAccess: false, isLifetime: false, expiresAt: null, unlockedBookIds: [], isAdmin: false },
    payment: { provider: 'mayar', providerLabel: 'Mayar.id', configured: false, mode: 'unconfigured' },
    orders: [],
    activeCat: 'all',
    searchQuery: '',
    libView: 'books', // 'books' | 'orders'
    modalEl: null,
    readerEl: null,
    adminData: null,
    adminTab: 'books', // 'books' | 'plans' | 'access'
    editingBookId: null,
    editingPlanId: null,
    pdfJsPromise: null
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const currentUser = () => { try { return typeof window.authCurrentUser === 'function' ? window.authCurrentUser() : null; } catch { return null; } };
  const isAdmin = () => currentUser()?.role === 'admin';
  const toast = (msg, err) => { try { window.showToast?.(msg, !!err); } catch {} };

  function fmtRp(n) {
    const num = Math.round(Number(n) || 0);
    if (num <= 0) return 'Gratis';
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function fmtBytes(b) {
    const n = Number(b) || 0;
    if (n <= 0) return '';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function fmtDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return String(iso).slice(0, 10);
    }
  }

  function fmtDuration(days) {
    const d = Number(days) || 0;
    if (d <= 0) return 'Seumur Hidup';
    if (d === 30) return '30 Hari';
    if (d === 180) return '6 Bulan (180 Hari)';
    if (d === 365) return '1 Tahun';
    return `${d} Hari`;
  }

  function catLabel(cat) {
    return CATS.find(c => c.id === cat)?.label || 'Textbook';
  }

  function statusLabel(st) {
    const map = {
      paid: { text: 'Lunas ✓', cls: 'paid' },
      pending: { text: 'Menunggu Bayar', cls: 'pending' },
      expired: { text: 'Kedaluwarsa', cls: 'expired' },
      cancelled: { text: 'Dibatalkan', cls: 'expired' },
      failed: { text: 'Gagal', cls: 'failed' },
      refunded: { text: 'Refund', cls: 'failed' }
    };
    return map[st] || { text: st || 'Pending', cls: 'pending' };
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Gagal (${res.status})`);
    return data;
  }

  function uploadBinaryWithProgress(url, file, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.withCredentials = true;
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.upload.onprogress = ev => {
        if (ev.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
        }
      };
      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText || '{}'); } catch {}
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || `Upload gagal (HTTP ${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah file.'));
      xhr.send(file);
    });
  }

  function updateHomeBanner() {
    const pill = document.getElementById('homeTextbookPill');
    const sub = document.getElementById('homeTextbookSub');
    if (!pill && !sub) return;
    const count = S.textbooks.length;
    if (S.access?.hasAllAccess) {
      if (pill) {
        pill.textContent = S.access.isAdmin ? 'ADMIN' : 'AKTIF ✓';
        pill.classList.add('is-active');
      }
      if (sub) {
        sub.textContent = S.access.isAdmin
          ? `${count} textbook · Kelola koleksi & akses`
          : (S.access.isLifetime
              ? `${count} textbook terbuka · Akses Seumur Hidup`
              : `${count} textbook terbuka · Aktif s.d. ${fmtDate(S.access.expiresAt)}`);
      }
    } else {
      if (pill) {
        pill.textContent = 'PRO';
        pill.classList.remove('is-active');
      }
      if (sub) {
        sub.textContent = count > 0
          ? `${count} textbook PDF kedokteran · Baca langsung di web`
          : 'Koleksi textbook PDF kedokteran · Baca langsung di web';
      }
    }
  }

  async function loadCatalog(force = false) {
    if (!currentUser()) return null;
    if (S.catalogLoaded && !force) return S;
    try {
      const data = await api('/api/textbooks/catalog');
      S.textbooks = Array.isArray(data.textbooks) ? data.textbooks : [];
      S.plans = Array.isArray(data.plans) ? data.plans : [];
      S.access = data.access || S.access;
      S.payment = data.payment || S.payment;
      S.catalogLoaded = true;
      updateHomeBanner();
      return S;
    } catch {
      return null;
    }
  }

  function closeModal() {
    if (S.modalEl) {
      S.modalEl.remove();
      S.modalEl = null;
    }
    if (!S.readerEl) document.body.style.overflow = '';
  }

  function closeReader(cleanup) {
    if (typeof cleanup === 'function') {
      try { cleanup(); } catch {}
    }
    if (S.readerEl) {
      S.readerEl.remove();
      S.readerEl = null;
    }
    if (!S.modalEl) document.body.style.overflow = '';
  }

  // ── Checkout Payment Gateway (QRIS Manual / Mayar.id / Midtrans) ─────────

  async function startCheckout({ itemType, planId, textbookId, btn }) {
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu.', true);
      return;
    }
    const prevText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Memproses…'; }
    try {
      const res = await api('/api/textbooks/checkout', {
        method: 'POST',
        body: { itemType, planId, textbookId }
      });
      if (res.provider === 'qris_manual') {
        if (btn) { btn.disabled = false; btn.textContent = prevText; }
        openQrisPayModal({
          orderId: res.orderId,
          itemTitle: res.itemTitle,
          grossAmount: res.grossAmount,
          qris: res.qris || {
            imageUrl: S.payment.qrisImageUrl || '/assets/qris-clined.png',
            merchantName: S.payment.merchantName || 'CLINED - BOOK & STATIONERY',
            nmid: S.payment.nmid || 'ID1026662031123',
            whatsappNumber: S.payment.whatsappNumber || ''
          }
        });
        return;
      }
      if (!res.redirectUrl) throw new Error('Tautan pembayaran tidak diterima.');
      const label = res.providerLabel || S.payment.providerLabel || 'Mayar.id';
      toast(`Mengarahkan ke halaman pembayaran ${label}…`);
      window.location.href = res.redirectUrl;
    } catch (err) {
      toast(err.message, true);
      if (btn) { btn.disabled = false; btn.textContent = prevText; }
    }
  }

  function openQrisPayModal(order) {
    if (!order || !order.orderId) return;
    const qris = order.qris || {
      imageUrl: S.payment.qrisImageUrl || '/assets/qris-clined.png',
      merchantName: S.payment.merchantName || 'CLINED - BOOK & STATIONERY',
      nmid: S.payment.nmid || 'ID1026662031123',
      whatsappNumber: S.payment.whatsappNumber || ''
    };
    const u = currentUser() || {};
    const waText = encodeURIComponent(`Halo Admin CLINED, saya sudah bayar QRIS untuk ${order.itemTitle} (${fmtRp(order.grossAmount)}). Kode pesanan: ${order.orderId}, akun: @${u.username || ''}.`);
    const waHref = qris.whatsappNumber ? `https://wa.me/${encodeURIComponent(qris.whatsappNumber)}?text=${waText}` : '';

    const overlay = document.createElement('div');
    overlay.className = 'tb-modal-layer tb-qris-layer';
    overlay.innerHTML = `
      <div class="tb-modal-card tb-qris-card" role="dialog" aria-modal="true" aria-label="Pembayaran QRIS CLINED">
        <div class="tb-modal-head">
          <div>
            <h3>💳 Bayar via QRIS</h3>
            <small>${esc(qris.merchantName || 'CLINED - BOOK & STATIONERY')}</small>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-close-btn" data-tbq-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-modal-body tb-qris-body">
          <div class="tb-qris-summary">
            <div>
              <small>Pesanan · ${esc(order.orderId)}</small>
              <b>${esc(order.itemTitle)}</b>
            </div>
            <div class="tb-qris-amount-wrap">
              <strong class="tb-qris-amount">${esc(fmtRp(order.grossAmount))}</strong>
              <button type="button" class="tb-btn small" data-tbq-copy="${esc(String(order.grossAmount))}">📋 Salin</button>
            </div>
          </div>

          <div class="tb-qris-img-box">
            <img src="${esc(qris.imageUrl || '/assets/qris-clined.png')}" alt="QRIS CLINED">
            <div class="tb-qris-img-acts">
              <a class="tb-btn small" href="${esc(qris.imageUrl || '/assets/qris-clined.png')}" download="QRIS-CLINED.png">💾 Simpan Gambar QRIS</a>
              ${waHref ? `<a class="tb-btn small" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">💬 Chat Admin WA</a>` : ''}
            </div>
            <small class="tb-qris-hint">Scan pakai GoPay, OVO, DANA, ShopeePay, BCA, Livin&apos;, BRImo, atau mobile banking apa saja sesuai nominal di atas.</small>
          </div>

          <form class="tb-form tb-qris-form" data-tbq-form>
            <div class="tb-form-title">📸 Unggah Bukti Pembayaran</div>
            <label class="tb-field full">
              <span>Screenshot / Foto Bukti Bayar (JPG, PNG, WebP · maks 3 MB) *</span>
              <input type="file" name="proof" accept="image/jpeg,image/png,image/webp" required data-tbq-file>
            </label>
            <label class="tb-field full">
              <span>Catatan (opsional, misal nama pengirim / bank)</span>
              <input type="text" name="note" maxlength="180" placeholder="Contoh: BCA a.n. Budi" value="${esc(order.proofNote || '')}">
            </label>
            <div class="tb-qris-status" data-tbq-status hidden></div>
            <div class="tb-form-acts">
              <button type="submit" class="tb-btn primary" data-tbq-submit>✅ Saya Sudah Bayar — Kirim Bukti</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    function closeQris() {
      overlay.remove();
      if (!S.modalEl && !S.readerEl) document.body.style.overflow = '';
    }

    overlay.addEventListener('click', e => {
      if (e.target === overlay || e.target.closest('[data-tbq-close]')) { closeQris(); return; }
      const copyBtn = e.target.closest('[data-tbq-copy]');
      if (copyBtn) {
        const val = copyBtn.dataset.tbqCopy || '';
        navigator.clipboard?.writeText(val).then(() => toast('Nominal disalin: ' + fmtRp(val))).catch(() => toast(fmtRp(val)));
      }
    });

    const form = overlay.querySelector('[data-tbq-form]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fileIn = overlay.querySelector('[data-tbq-file]');
      const file = fileIn?.files?.[0];
      if (!file) { toast('Pilih gambar bukti pembayaran terlebih dahulu.', true); return; }
      const noteVal = String(form.querySelector('[name="note"]')?.value || '').trim();
      const subBtn = overlay.querySelector('[data-tbq-submit]');
      const stBox = overlay.querySelector('[data-tbq-status]');
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = 'Mengunggah bukti…'; }
      try {
        const url = `/api/textbooks/orders/${encodeURIComponent(order.orderId)}/proof${noteVal ? `?note=${encodeURIComponent(noteVal)}` : ''}`;
        const res = await uploadBinaryWithProgress(url, file);
        toast(res.message || 'Bukti pembayaran terkirim!');
        if (stBox) {
          stBox.hidden = false;
          stBox.innerHTML = '⏳ <b>Bukti pembayaran terkirim!</b> Admin akan memverifikasi dan mengaktifkan akses textbook kamu segera. Cek statusnya kapan saja di menu <b>🧾 Riwayat</b>.';
        }
        if (subBtn) subBtn.textContent = '✓ Bukti Terkirim';
      } catch (err) {
        toast(err.message, true);
        if (subBtn) { subBtn.disabled = false; subBtn.textContent = '✅ Saya Sudah Bayar — Kirim Bukti'; }
      }
    });
  }

  function openProofLightbox(url, caption = '') {
    const box = document.createElement('div');
    box.className = 'tb-modal-layer tb-proof-layer';
    box.innerHTML = `
      <div class="tb-modal-card tb-proof-card" role="dialog" aria-modal="true" aria-label="Bukti Pembayaran">
        <div class="tb-modal-head">
          <div><h3>🖼️ Bukti Pembayaran</h3>${caption ? `<small>${esc(caption)}</small>` : ''}</div>
          <button type="button" class="tb-close-btn" data-tbp-close aria-label="Tutup">✕</button>
        </div>
        <div class="tb-modal-body tb-proof-body">
          <img src="${esc(url)}" alt="Bukti pembayaran">
        </div>
      </div>
    `;
    document.body.appendChild(box);
    box.addEventListener('click', e => {
      if (e.target === box || e.target.closest('[data-tbp-close]')) box.remove();
    });
  }

  // ── Full-Screen Watermarked PDF Reader (Mozilla PDF.js self-hosted) ──────

  async function loadPdfJs() {
    if (!S.pdfJsPromise) {
      S.pdfJsPromise = import('/vendor/pdfjs/pdf.min.mjs?v=4.8.69').then(mod => {
        if (mod?.GlobalWorkerOptions) {
          mod.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs?v=4.8.69';
        }
        return mod;
      }).catch(err => {
        S.pdfJsPromise = null;
        throw err;
      });
    }
    return S.pdfJsPromise;
  }

  function drawCanvasWatermark(canvas, text) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    const w = canvas.width;
    const h = canvas.height;
    const fontSize = Math.max(14, Math.round(Math.min(w, h) * 0.026));
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stepX = Math.max(240, fontSize * 16);
    const stepY = Math.max(150, fontSize * 9);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 6);
    for (let y = -h; y <= h; y += stepY) {
      for (let x = -w; x <= w; x += stepX) {
        ctx.fillText(text, x, y);
      }
    }
    ctx.restore();
  }

  async function openReaderModal(book) {
    if (!book || !book.id) return;
    if (!book.hasPdf) {
      toast('File PDF untuk textbook ini belum diunggah.', true);
      return;
    }
    if (S.readerEl) S.readerEl.remove();

    const u = currentUser() || {};
    const wmText = `${u.name || 'Pengguna'} (@${u.username || 'clined'}) · CLINED`;
    const storageKey = `clined_tb_page_${book.id}`;
    let savedPage = 1;
    try {
      const n = Number(localStorage.getItem(storageKey));
      if (Number.isFinite(n) && n >= 1) savedPage = Math.trunc(n);
    } catch {}

    const layer = document.createElement('div');
    layer.className = 'tb-reader-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', `Baca ${book.title}`);
    layer.innerHTML = `
      <div class="tb-reader-bar">
        <div class="tb-reader-title-wrap">
          <button type="button" class="tb-r-btn" data-tbr-close aria-label="Tutup pembaca">← Tutup</button>
          <strong class="tb-reader-title" title="${esc(book.title)}">${esc(book.title)}</strong>
        </div>
        <div class="tb-reader-controls">
          <button type="button" class="tb-r-btn" data-tbr-prev aria-label="Halaman sebelumnya">‹</button>
          <label class="tb-r-page-box">
            <input type="number" min="1" value="${savedPage}" class="tb-r-page-in" data-tbr-page-in aria-label="Nomor halaman">
            <span data-tbr-total>/ …</span>
          </label>
          <button type="button" class="tb-r-btn" data-tbr-next aria-label="Halaman berikutnya">›</button>
          <span class="tb-r-sep" aria-hidden="true"></span>
          <button type="button" class="tb-r-btn" data-tbr-zoom="-0.2" aria-label="Perkecil">−</button>
          <button type="button" class="tb-r-btn" data-tbr-fit aria-label="Pas lebar">Fit</button>
          <button type="button" class="tb-r-btn" data-tbr-zoom="0.2" aria-label="Perbesar">＋</button>
          <button type="button" class="tb-r-btn" data-tbr-theme aria-label="Ganti tema baca" title="Tema baca (Terang / Sepia / Gelap)">☀️</button>
        </div>
      </div>
      <div class="tb-reader-stage" data-tbr-stage>
        <div class="tb-reader-loading" data-tbr-loading>
          <div class="tb-spinner" aria-hidden="true"></div>
          <div>Memuat textbook…</div>
          <small>Halaman pertama dimuat streaming agar hemat kuota</small>
        </div>
        <div class="tb-canvas-wrap" data-tbr-wrap hidden>
          <canvas class="tb-pdf-canvas" data-tbr-canvas></canvas>
          <div class="tb-wm-overlay" aria-hidden="true"><span>${esc(wmText)}</span></div>
        </div>
      </div>
      <div class="tb-reader-foot">
        <span>🔒 Mode baca khusus akun <b>@${esc(u.username || 'clined')}</b> · Dilarang menyebarluaskan</span>
        <div class="tb-reader-mobile-nav">
          <button type="button" class="tb-r-btn" data-tbr-prev>‹ Sebelumnya</button>
          <button type="button" class="tb-r-btn" data-tbr-next>Berikutnya ›</button>
        </div>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.readerEl = layer;

    const stageEl = layer.querySelector('[data-tbr-stage]');
    const loadingEl = layer.querySelector('[data-tbr-loading]');
    const wrapEl = layer.querySelector('[data-tbr-wrap]');
    const canvasEl = layer.querySelector('[data-tbr-canvas]');
    const pageIn = layer.querySelector('[data-tbr-page-in]');
    const totalEl = layer.querySelector('[data-tbr-total]');
    const themeBtn = layer.querySelector('[data-tbr-theme]');

    let pdfDoc = null;
    let curPage = savedPage;
    let zoomMode = 'fit'; // 'fit' | 'manual'
    let scale = 1.0;
    let rendering = false;
    let pendingPage = null;
    let renderTask = null;
    let destroyed = false;
    let themeIdx = 0;
    const themes = [
      { cls: '', ico: '☀️' },
      { cls: 'theme-sepia', ico: '📜' },
      { cls: 'theme-night', ico: '🌙' }
    ];

    const blockContext = e => e.preventDefault();
    const onKey = e => {
      if (!S.readerEl) return;
      if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(String(e.key || '').toLowerCase())) {
        e.preventDefault();
        toast('Mode baca saja — simpan & cetak dinonaktifkan.', true);
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); doClose(); return; }
      if (document.activeElement === pageIn) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goPage(curPage + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goPage(curPage - 1); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); adjustZoom(0.2); }
      else if (e.key === '-') { e.preventDefault(); adjustZoom(-0.2); }
    };

    // Swipe kiri/kanan di HP saat mode fit
    let touchX = 0, touchY = 0;
    const onTouchStart = e => {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    };
    const onTouchEnd = e => {
      if (zoomMode !== 'fit' || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx < 0) goPage(curPage + 1);
        else goPage(curPage - 1);
      }
    };

    layer.addEventListener('contextmenu', blockContext);
    window.addEventListener('keydown', onKey);
    stageEl.addEventListener('touchstart', onTouchStart, { passive: true });
    stageEl.addEventListener('touchend', onTouchEnd, { passive: true });

    function doClose() {
      destroyed = true;
      window.removeEventListener('keydown', onKey);
      try { renderTask?.cancel(); } catch {}
      try { pdfDoc?.destroy(); } catch {}
      closeReader();
    }

    async function renderPage(num) {
      if (!pdfDoc || destroyed) return;
      if (rendering) {
        pendingPage = num;
        return;
      }
      rendering = true;
      try {
        const page = await pdfDoc.getPage(num);
        if (destroyed) return;
        const baseViewport = page.getViewport({ scale: 1 });
        if (zoomMode === 'fit') {
          const availW = Math.max(280, Math.min(stageEl.clientWidth - 24, 960));
          scale = availW / baseViewport.width;
        }
        const cssViewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2.2);
        const renderViewport = page.getViewport({ scale: scale * dpr });

        canvasEl.width = Math.floor(renderViewport.width);
        canvasEl.height = Math.floor(renderViewport.height);
        canvasEl.style.width = `${Math.floor(cssViewport.width)}px`;
        canvasEl.style.height = `${Math.floor(cssViewport.height)}px`;

        const ctx = canvasEl.getContext('2d', { alpha: false });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);

        renderTask = page.render({ canvasContext: ctx, viewport: renderViewport });
        await renderTask.promise;
        if (destroyed) return;

        drawCanvasWatermark(canvasEl, wmText);
        loadingEl.hidden = true;
        wrapEl.hidden = false;
        pageIn.value = String(num);
        stageEl.scrollTop = 0;
        try { localStorage.setItem(storageKey, String(num)); } catch {}
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !destroyed) {
          toast('Gagal merender halaman PDF.', true);
        }
      } finally {
        rendering = false;
        renderTask = null;
        if (pendingPage !== null && !destroyed) {
          const next = pendingPage;
          pendingPage = null;
          renderPage(next);
        }
      }
    }

    function goPage(n) {
      if (!pdfDoc) return;
      const target = Math.max(1, Math.min(pdfDoc.numPages, Math.trunc(Number(n) || 1)));
      curPage = target;
      renderPage(curPage);
    }

    function adjustZoom(delta) {
      zoomMode = 'manual';
      scale = Math.max(0.5, Math.min(3.0, Number((scale + delta).toFixed(2))));
      renderPage(curPage);
    }

    layer.addEventListener('click', e => {
      if (e.target.closest('[data-tbr-close]')) { doClose(); return; }
      if (e.target.closest('[data-tbr-prev]')) { goPage(curPage - 1); return; }
      if (e.target.closest('[data-tbr-next]')) { goPage(curPage + 1); return; }
      if (e.target.closest('[data-tbr-fit]')) { zoomMode = 'fit'; renderPage(curPage); return; }
      const zBtn = e.target.closest('[data-tbr-zoom]');
      if (zBtn) { adjustZoom(Number(zBtn.dataset.tbrZoom || 0)); return; }
      if (e.target.closest('[data-tbr-theme]')) {
        layer.classList.remove('theme-sepia', 'theme-night');
        themeIdx = (themeIdx + 1) % themes.length;
        if (themes[themeIdx].cls) layer.classList.add(themes[themeIdx].cls);
        themeBtn.textContent = themes[themeIdx].ico;
      }
    });

    pageIn.addEventListener('change', () => goPage(pageIn.value));

    try {
      const pdfjsLib = await loadPdfJs();
      if (destroyed) return;
      const fileUrl = `/api/textbooks/${encodeURIComponent(book.id)}/file`;
      const loadingTask = pdfjsLib.getDocument({
        url: fileUrl,
        withCredentials: true,
        disableAutoFetch: true,
        disableStream: false
      });
      pdfDoc = await loadingTask.promise;
      if (destroyed) { try { pdfDoc.destroy(); } catch {} return; }
      totalEl.textContent = `/ ${pdfDoc.numPages}`;
      pageIn.max = String(pdfDoc.numPages);
      curPage = Math.max(1, Math.min(pdfDoc.numPages, savedPage));
      await renderPage(curPage);
    } catch (err) {
      if (destroyed) return;
      loadingEl.innerHTML = `<div class="tb-reader-err">
        <b>Gagal membuka textbook</b>
        <p>${esc(err?.message || 'Pastikan akses aktif dan file PDF valid.')}</p>
        <button type="button" class="tb-btn primary" data-tbr-close>Kembali</button>
      </div>`;
    }
  }

  // ── Library Modal (Student + Upgrade Plans + Order History) ──────────────

  async function openLibraryModal(initialView = 'books') {
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu untuk membuka Perpustakaan Textbook.', true);
      return;
    }
    closeModal();
    S.libView = initialView;

    const layer = document.createElement('div');
    layer.className = 'tb-modal-layer';
    layer.innerHTML = `
      <div class="tb-modal-card" role="dialog" aria-modal="true" aria-label="Perpustakaan Textbook">
        <div class="tb-modal-head">
          <div>
            <h3>📖 Perpustakaan Textbook</h3>
            <small>Baca textbook kedokteran langsung di CLINED</small>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-head-btn" data-tb-toggle-view>🧾 Riwayat</button>
            ${isAdmin() ? '<button type="button" class="tb-head-btn" data-tb-open-admin>⚙️ Kelola</button>' : ''}
            <button type="button" class="tb-close-btn" data-tb-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-modal-body" data-tb-body>
          <div class="tb-loading-box">Memuat perpustakaan…</div>
        </div>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const bodyEl = layer.querySelector('[data-tb-body]');
    const toggleViewBtn = layer.querySelector('[data-tb-toggle-view]');

    function renderBooksView() {
      toggleViewBtn.textContent = '🧾 Riwayat';
      const acc = S.access;
      const accessHtml = acc.hasAllAccess
        ? `<div class="tb-access-banner active">
            <div>
              <strong>✨ Akses Semua Textbook Aktif</strong>
              <small>${acc.isAdmin ? 'Mode Admin · Semua textbook terbuka' : (acc.isLifetime ? 'Akses Seumur Hidup · Semua textbook terbuka' : `Aktif sampai ${esc(fmtDate(acc.expiresAt))}`)}</small>
            </div>
            <span class="tb-access-pill">AKTIF ✓</span>
          </div>`
        : (S.plans.length
            ? `<section class="tb-plans-wrap">
                <div class="tb-section-head">
                  <strong>🔓 Paket Akses Semua Textbook</strong>
                  <small>${S.payment.provider === 'qris_manual' ? 'Scan QRIS CLINED (GoPay, OVO, DANA, ShopeePay &amp; semua M-Banking)' : `Bayar otomatis via QRIS, VA Bank, GoPay, OVO, DANA &amp; ShopeePay${S.payment.mode === 'sandbox' ? ' · Mode Sandbox' : ''}`}</small>
                </div>
                <div class="tb-plans-grid">
                  ${S.plans.map(pl => `
                    <article class="tb-plan-card ${pl.badge ? 'featured' : ''}">
                      ${pl.badge ? `<span class="tb-plan-badge">${esc(pl.badge)}</span>` : ''}
                      <div class="tb-plan-name">${esc(pl.name)}</div>
                      <div class="tb-plan-dur">${esc(fmtDuration(pl.durationDays))}</div>
                      <div class="tb-plan-price">${esc(fmtRp(pl.priceIdr))}</div>
                      ${pl.subtitle ? `<p class="tb-plan-sub">${esc(pl.subtitle)}</p>` : ''}
                      <button type="button" class="tb-btn primary" data-tb-buy-plan="${esc(pl.id)}">Pilih Paket</button>
                    </article>
                  `).join('')}
                </div>
              </section>`
            : '');

      const q = S.searchQuery.trim().toLowerCase();
      const filtered = S.textbooks.filter(b => {
        if (S.activeCat !== 'all' && b.category !== S.activeCat) return false;
        if (q) {
          const hay = `${b.title} ${b.author} ${b.edition} ${b.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const booksHtml = filtered.length
        ? `<div class="tb-books-grid">
            ${filtered.map(b => {
              const cover = b.coverUrl
                ? `<img src="${esc(b.coverUrl)}" alt="" loading="lazy">`
                : `<div class="tb-cover-fallback cat-${esc(b.category)}"><span>📖</span><small>${esc(catLabel(b.category))}</small></div>`;
              const statusPill = b.unlocked
                ? `<span class="tb-book-pill open">${b.priceIdr === 0 ? 'Gratis' : 'Terbuka ✓'}</span>`
                : `<span class="tb-book-pill locked">🔒 ${esc(fmtRp(b.priceIdr))}</span>`;
              const metaBits = [b.author, b.edition, b.pageCount ? `${b.pageCount} hal` : '', fmtBytes(b.pdfSizeBytes)].filter(Boolean);
              const cta = b.unlocked
                ? (b.hasPdf
                    ? `<button type="button" class="tb-btn read" data-tb-read="${esc(b.id)}">📖 Baca Textbook</button>`
                    : `<button type="button" class="tb-btn muted" disabled>PDF segera tersedia</button>`)
                : `<button type="button" class="tb-btn buy" data-tb-buy-book="${esc(b.id)}">🔓 Beli ${esc(fmtRp(b.priceIdr))}</button>`;
              return `<article class="tb-book-card">
                <div class="tb-book-cover">
                  ${cover}
                  ${statusPill}
                  ${b.badge ? `<span class="tb-book-ribbon">${esc(b.badge)}</span>` : ''}
                </div>
                <div class="tb-book-body">
                  <h4>${esc(b.title)}</h4>
                  ${metaBits.length ? `<div class="tb-book-meta">${esc(metaBits.join(' · '))}</div>` : ''}
                  ${b.description ? `<p class="tb-book-desc">${esc(b.description)}</p>` : ''}
                  <div class="tb-book-foot">${cta}</div>
                </div>
              </article>`;
            }).join('')}
          </div>`
        : `<div class="tb-empty">
            ${S.textbooks.length === 0
              ? (isAdmin()
                  ? 'Belum ada textbook yang ditambahkan. Klik <b>⚙️ Kelola</b> di atas untuk menambah buku dan mengunggah PDF.'
                  : 'Koleksi textbook sedang disiapkan oleh tim CLINED. Nantikan segera!')
              : 'Tidak ada textbook yang cocok dengan filter pencarian.'}
          </div>`;

      bodyEl.innerHTML = `
        ${accessHtml}
        <div class="tb-toolbar">
          <input type="search" class="tb-search" data-tb-search placeholder="Cari judul, penulis, atau topik textbook…" value="${esc(S.searchQuery)}">
          <div class="tb-cats">
            ${CATS.map(c => `<button type="button" class="tb-cat-chip ${S.activeCat === c.id ? 'active' : ''}" data-tb-cat="${c.id}">${c.ico} ${esc(c.label)}</button>`).join('')}
          </div>
        </div>
        ${booksHtml}
      `;
    }

    async function renderOrdersView() {
      toggleViewBtn.textContent = '📚 Kembali ke Buku';
      bodyEl.innerHTML = '<div class="tb-loading-box">Memuat riwayat transaksi…</div>';
      try {
        const res = await api('/api/textbooks/orders');
        S.orders = Array.isArray(res.orders) ? res.orders : [];
      } catch (err) {
        bodyEl.innerHTML = `<div class="tb-empty">${esc(err.message)}</div>`;
        return;
      }
      if (!S.orders.length) {
        bodyEl.innerHTML = '<div class="tb-empty">Belum ada transaksi pembayaran textbook.</div>';
        return;
      }
      bodyEl.innerHTML = `
        <div class="tb-orders-list">
          ${S.orders.map(o => {
            const isQrisPending = o.status === 'pending' && o.provider === 'qris_manual';
            const st = isQrisPending && o.hasProof
              ? { text: 'Menunggu Verifikasi Admin', cls: 'pending' }
              : statusLabel(o.status);
            return `<div class="tb-order-row">
              <div class="tb-order-info">
                <b>${esc(o.itemTitle)}</b>
                <small>${esc(o.orderId)} · ${esc(fmtRp(o.grossAmount))} · ${esc(fmtDate(o.createdAt))}${o.proofNote ? ` · ${esc(o.proofNote)}` : ''}</small>
              </div>
              <div class="tb-order-acts">
                <span class="tb-st-pill ${st.cls}">${esc(st.text)}</span>
                ${isQrisPending ? `<button type="button" class="tb-btn small primary" data-tb-open-qris="${esc(o.orderId)}">${o.hasProof ? '📸 Ganti Bukti' : '💳 Bayar QRIS / Bukti'}</button>` : ''}
                ${o.status === 'pending' && !isQrisPending && o.redirectUrl ? `<a class="tb-btn small primary" href="${esc(o.redirectUrl)}">Bayar ↗</a>` : ''}
                ${o.status === 'pending' && !isQrisPending ? `<button type="button" class="tb-btn small" data-tb-sync-order="${esc(o.orderId)}">🔄 Cek Status</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      `;
    }

    async function renderCurrentView() {
      if (S.libView === 'orders') await renderOrdersView();
      else renderBooksView();
    }

    layer.addEventListener('click', async e => {
      if (e.target === layer || e.target.closest('[data-tb-close]')) { closeModal(); return; }
      if (e.target.closest('[data-tb-open-admin]')) { openAdminModal(); return; }
      if (e.target.closest('[data-tb-toggle-view]')) {
        S.libView = S.libView === 'orders' ? 'books' : 'orders';
        await renderCurrentView();
        return;
      }
      const qrisBtn = e.target.closest('[data-tb-open-qris]');
      if (qrisBtn) {
        const ord = S.orders.find(x => x.orderId === qrisBtn.dataset.tbOpenQris);
        if (ord) openQrisPayModal(ord);
        return;
      }
      const catBtn = e.target.closest('[data-tb-cat]');
      if (catBtn) {
        S.activeCat = catBtn.dataset.tbCat || 'all';
        renderBooksView();
        return;
      }
      const readBtn = e.target.closest('[data-tb-read]');
      if (readBtn) {
        const book = S.textbooks.find(x => x.id === readBtn.dataset.tbRead);
        if (book) openReaderModal(book);
        return;
      }
      const buyPlanBtn = e.target.closest('[data-tb-buy-plan]');
      if (buyPlanBtn) {
        await startCheckout({ itemType: 'plan', planId: buyPlanBtn.dataset.tbBuyPlan, btn: buyPlanBtn });
        return;
      }
      const buyBookBtn = e.target.closest('[data-tb-buy-book]');
      if (buyBookBtn) {
        await startCheckout({ itemType: 'book', textbookId: buyBookBtn.dataset.tbBuyBook, btn: buyBookBtn });
        return;
      }
      const syncBtn = e.target.closest('[data-tb-sync-order]');
      if (syncBtn) {
        const oid = syncBtn.dataset.tbSyncOrder;
        syncBtn.disabled = true;
        syncBtn.textContent = 'Mengecek…';
        try {
          const r = await api(`/api/textbooks/orders/${encodeURIComponent(oid)}/sync`, { method: 'POST' });
          if (r.order?.status === 'paid') {
            toast('🎉 Pembayaran terkonfirmasi! Akses textbook sudah aktif.');
            await loadCatalog(true);
          } else {
            toast(`Status transaksi: ${statusLabel(r.order?.status).text}`);
          }
          await renderOrdersView();
        } catch (err) {
          toast(err.message, true);
          syncBtn.disabled = false;
          syncBtn.textContent = '🔄 Cek Status';
        }
      }
    });

    layer.addEventListener('input', e => {
      if (e.target.matches('[data-tb-search]')) {
        S.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderBooksView();
        const nextIn = layer.querySelector('[data-tb-search]');
        if (nextIn) { nextIn.focus(); try { nextIn.setSelectionRange(pos, pos); } catch {} }
      }
    });

    await loadCatalog(true);
    await renderCurrentView();
  }

  // ── Admin CMS Modal (Buku + PDF Upload, Paket Langganan, Akses Manual & Order) ──

  async function openAdminModal(initialTab = 'books') {
    if (!isAdmin()) { toast('Khusus Admin.', true); return; }
    closeModal();
    S.adminTab = initialTab;
    S.editingBookId = null;
    S.editingPlanId = null;

    const layer = document.createElement('div');
    layer.className = 'tb-modal-layer';
    layer.innerHTML = `
      <div class="tb-modal-card tb-admin-card" role="dialog" aria-modal="true" aria-label="Kelola Textbook Berbayar">
        <div class="tb-modal-head">
          <div>
            <h3>⚙️ Kelola Textbook &amp; Pembayaran</h3>
            <small>Upload PDF ke VPS, atur harga, paket langganan &amp; akses pengguna</small>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-head-btn" data-tba-preview>👀 Lihat Katalog</button>
            <button type="button" class="tb-close-btn" data-tba-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-admin-tabs">
          <button type="button" class="tb-cat-chip" data-tba-tab="books">📚 Buku &amp; PDF</button>
          <button type="button" class="tb-cat-chip" data-tba-tab="plans">💳 Paket Langganan</button>
          <button type="button" class="tb-cat-chip" data-tba-tab="access">🔑 Akses &amp; Transaksi</button>
        </div>
        <div class="tb-modal-body" data-tba-body>
          <div class="tb-loading-box">Memuat data admin…</div>
        </div>
        <input type="file" accept="application/pdf,.pdf" data-tba-pdf-input hidden>
        <input type="file" accept="image/jpeg,image/png,image/webp" data-tba-cover-input hidden>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const bodyEl = layer.querySelector('[data-tba-body]');
    const pdfInput = layer.querySelector('[data-tba-pdf-input]');
    const coverInput = layer.querySelector('[data-tba-cover-input]');
    let uploadTargetBookId = null;

    async function refreshAdmin() {
      S.adminData = await api('/api/admin/textbooks');
      await loadCatalog(true);
      renderAdminTab();
    }

    function updateTabsUi() {
      layer.querySelectorAll('[data-tba-tab]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tbaTab === S.adminTab);
      });
    }

    function renderBooksTab() {
      const books = S.adminData?.textbooks || [];
      const editing = S.editingBookId ? books.find(b => b.id === S.editingBookId) : null;
      bodyEl.innerHTML = `
        <form class="tb-form" data-tba-book-form>
          <div class="tb-form-title">${editing ? '✏️ Edit Textbook' : '＋ Tambah Textbook Baru'}</div>
          <div class="tb-form-grid">
            <label class="tb-field full">
              <span>Judul Textbook *</span>
              <input name="title" required maxlength="140" placeholder="Contoh: Guyton & Hall Fisiologi Kedokteran" value="${esc(editing?.title || '')}">
            </label>
            <label class="tb-field">
              <span>Penulis / Penerbit</span>
              <input name="author" maxlength="120" placeholder="John E. Hall" value="${esc(editing?.author || '')}">
            </label>
            <label class="tb-field">
              <span>Edisi / Tahun</span>
              <input name="edition" maxlength="40" placeholder="Edisi 14" value="${esc(editing?.edition || '')}">
            </label>
            <label class="tb-field">
              <span>Kategori</span>
              <select name="category">
                ${CATS.filter(c => c.id !== 'all').map(c => `<option value="${c.id}" ${(editing?.category || 'kedokteran_dasar') === c.id ? 'selected' : ''}>${c.ico} ${esc(c.label)}</option>`).join('')}
              </select>
            </label>
            <label class="tb-field">
              <span>Harga Satuan (Rp) · 0 = Gratis</span>
              <input name="priceIdr" type="number" min="0" step="1000" value="${esc(editing ? editing.priceIdr : 25000)}">
            </label>
            <label class="tb-field">
              <span>Jumlah Halaman (opsional)</span>
              <input name="pageCount" type="number" min="0" value="${esc(editing ? editing.pageCount : 0)}">
            </label>
            <label class="tb-field">
              <span>Badge (opsional)</span>
              <input name="badge" maxlength="32" placeholder="Wajib Blok / Populer" value="${esc(editing?.badge || '')}">
            </label>
            <label class="tb-field">
              <span>Urutan Tampil</span>
              <input name="sortOrder" type="number" value="${esc(editing ? editing.sortOrder : 0)}">
            </label>
            <label class="tb-field tb-check-field">
              <input type="checkbox" name="active" ${editing ? (editing.active ? 'checked' : '') : 'checked'}>
              <span>Tampilkan di katalog</span>
            </label>
            <label class="tb-field full">
              <span>Deskripsi Singkat</span>
              <textarea name="description" rows="2" maxlength="500" placeholder="Ringkasan isi textbook agar mahasiswa tahu manfaatnya…">${esc(editing?.description || '')}</textarea>
            </label>
          </div>
          <div class="tb-form-acts">
            <button type="submit" class="tb-btn primary">${editing ? '💾 Simpan Perubahan' : '💾 Tambah Textbook'}</button>
            ${editing ? '<button type="button" class="tb-btn" data-tba-cancel-book>Batal Edit</button>' : ''}
          </div>
        </form>

        <div class="tb-admin-list-hdr">
          <b>Daftar Textbook (${books.length})</b>
          <small>Setelah tambah textbook, klik <b>Upload PDF</b> (maks 150 MB) &amp; <b>Sampul</b></small>
        </div>
        <div class="tb-admin-list">
          ${books.length ? books.map(b => `
            <div class="tb-admin-row ${b.active ? '' : 'is-off'}">
              <div class="tb-admin-thumb">
                ${b.coverUrl ? `<img src="${esc(b.coverUrl)}" alt="">` : '<span>📖</span>'}
              </div>
              <div class="tb-admin-info">
                <b>${esc(b.title)}</b>
                <small>${esc(fmtRp(b.priceIdr))} · ${esc(catLabel(b.category))} · ${b.hasPdf ? `✅ PDF (${esc(fmtBytes(b.pdfSizeBytes))})` : '⚠️ Belum ada PDF'} · 👁 ${b.views || 0}${b.active ? '' : ' · Nonaktif'}</small>
                <div class="tb-upload-prog" data-tba-prog="${esc(b.id)}" hidden></div>
              </div>
              <div class="tb-admin-acts">
                <button type="button" class="tb-btn small primary" data-tba-up-pdf="${esc(b.id)}">📄 ${b.hasPdf ? 'Ganti PDF' : 'Upload PDF'}</button>
                <button type="button" class="tb-btn small" data-tba-up-cover="${esc(b.id)}">🖼️ Sampul</button>
                ${b.hasPdf ? `<button type="button" class="tb-btn small" data-tba-read-book="${esc(b.id)}">📖 Baca</button>` : ''}
                <button type="button" class="tb-btn small" data-tba-edit-book="${esc(b.id)}">✏️</button>
                <button type="button" class="tb-btn small danger" data-tba-del-book="${esc(b.id)}">🗑️</button>
              </div>
            </div>
          `).join('') : '<div class="tb-empty">Belum ada textbook. Tambahkan di formulir atas.</div>'}
        </div>
      `;
    }

    function renderPlansTab() {
      const plans = S.adminData?.plans || [];
      const editing = S.editingPlanId ? plans.find(p => p.id === S.editingPlanId) : null;
      bodyEl.innerHTML = `
        <form class="tb-form" data-tba-plan-form>
          <div class="tb-form-title">${editing ? '✏️ Edit Paket Langganan' : '＋ Tambah Paket Akses Semua Textbook'}</div>
          <div class="tb-form-grid">
            <label class="tb-field">
              <span>Nama Paket *</span>
              <input name="name" required maxlength="80" placeholder="Contoh: Akses 1 Bulan" value="${esc(editing?.name || '')}">
            </label>
            <label class="tb-field">
              <span>Harga (Rp) *</span>
              <input name="priceIdr" type="number" required min="1000" step="1000" value="${esc(editing ? editing.priceIdr : 39000)}">
            </label>
            <label class="tb-field">
              <span>Durasi Hari (0 = Seumur Hidup)</span>
              <input name="durationDays" type="number" min="0" value="${esc(editing ? editing.durationDays : 30)}">
            </label>
            <label class="tb-field">
              <span>Badge (opsional)</span>
              <input name="badge" maxlength="32" placeholder="Paling Hemat / Best Value" value="${esc(editing?.badge || '')}">
            </label>
            <label class="tb-field">
              <span>Urutan</span>
              <input name="sortOrder" type="number" value="${esc(editing ? editing.sortOrder : 0)}">
            </label>
            <label class="tb-field tb-check-field">
              <input type="checkbox" name="active" ${editing ? (editing.active ? 'checked' : '') : 'checked'}>
              <span>Paket aktif</span>
            </label>
            <label class="tb-field full">
              <span>Keterangan Singkat</span>
              <input name="subtitle" maxlength="180" placeholder="Baca seluruh koleksi textbook kedokteran…" value="${esc(editing?.subtitle || '')}">
            </label>
          </div>
          <div class="tb-form-acts">
            <button type="submit" class="tb-btn primary">${editing ? '💾 Simpan Paket' : '💾 Tambah Paket'}</button>
            ${editing ? '<button type="button" class="tb-btn" data-tba-cancel-plan>Batal Edit</button>' : ''}
          </div>
        </form>

        <div class="tb-admin-list-hdr"><b>Daftar Paket (${plans.length})</b></div>
        <div class="tb-admin-list">
          ${plans.map(p => `
            <div class="tb-admin-row ${p.active ? '' : 'is-off'}">
              <div class="tb-admin-info">
                <b>${esc(p.name)} ${p.badge ? `<span class="tb-tag-mini">${esc(p.badge)}</span>` : ''}</b>
                <small>${esc(fmtRp(p.priceIdr))} · ${esc(fmtDuration(p.durationDays))}${p.active ? '' : ' · Nonaktif'}</small>
              </div>
              <div class="tb-admin-acts">
                <button type="button" class="tb-btn small" data-tba-edit-plan="${esc(p.id)}">✏️ Edit</button>
                <button type="button" class="tb-btn small danger" data-tba-del-plan="${esc(p.id)}">🗑️</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    function renderAccessTab() {
      const pay = S.adminData?.payment || {
        provider: 'qris_manual',
        providerLabel: 'QRIS CLINED',
        configured: true,
        mode: 'manual',
        webhookPath: '/api/textbooks/mayar/webhook',
        webhookHasToken: false
      };
      const books = S.adminData?.textbooks || [];
      const grants = S.adminData?.grants || [];
      const orders = S.adminData?.orders || [];
      const isQris = pay.provider === 'qris_manual';
      const isMayar = pay.provider === 'mayar';
      const webhookFull = `${window.location.origin}${pay.webhookPath}${isMayar && pay.webhookHasToken ? '?token=TOKEN_RAHASIA_KAMU' : ''}`;
      const payLabel = isQris
        ? '✅ Pembayaran QRIS CLINED Aktif (Verifikasi Manual Admin)'
        : (!pay.configured
            ? (isMayar
                ? '⚠️ Mayar.id belum dikonfigurasi (isi MAYAR_API_KEY di .env VPS)'
                : '⚠️ Midtrans belum dikonfigurasi (isi MIDTRANS_SERVER_KEY di .env VPS)')
            : (pay.mode === 'production'
                ? `✅ ${pay.providerLabel} Production Aktif`
                : `🧪 ${pay.providerLabel} Sandbox Aktif (Mode Tes)`));
      const hookHtml = isQris
        ? 'Pembeli scan QRIS <b>CLINED - BOOK &amp; STATIONERY</b> dan upload bukti bayar di sini. Setelah Mayar.id diverifikasi, cukup isi <code>MAYAR_API_KEY</code> di <code>.env</code> untuk beralih otomatis ke Mayar.'
        : `${isMayar ? 'URL Webhook Mayar (Dashboard Mayar → Integrasi → Webhook):' : 'Payment Notification URL (Dashboard Midtrans):'} <code>${esc(webhookFull)}</code>`;

      const pendingCount = orders.filter(o => o.status === 'pending').length;

      bodyEl.innerHTML = `
        <div class="tb-mt-card ${pay.configured ? 'ok' : 'warn'}">
          <strong>${esc(payLabel)}</strong>
          <small>${hookHtml}</small>
        </div>

        <div class="tb-admin-list-hdr">
          <b>🧾 Pesanan &amp; Bukti Bayar (${orders.length}${pendingCount ? ` · ${pendingCount} menunggu` : ''})</b>
          <small>Klik <b>Lihat Bukti</b> lalu <b>Setujui</b> agar akses textbook user langsung aktif</small>
        </div>
        <div class="tb-admin-list">
          ${orders.length ? orders.map(o => {
            const isQrisOrd = o.provider === 'qris_manual';
            const st = (o.status === 'pending' && isQrisOrd && o.hasProof)
              ? { text: 'Bukti Masuk ⏳', cls: 'pending' }
              : statusLabel(o.status);
            const pLabel = isQrisOrd ? 'QRIS' : (o.provider === 'midtrans' ? 'Midtrans' : 'Mayar.id');
            return `<div class="tb-admin-row">
              <div class="tb-admin-info">
                <b>${esc(o.itemTitle)} · ${esc(fmtRp(o.grossAmount))}</b>
                <small>@${esc(o.userUsername || '?')} · ${esc(pLabel)} · ${esc(o.orderId)} · ${esc(fmtDate(o.createdAt))}${o.proofNote ? ` · Catatan: ${esc(o.proofNote)}` : ''}</small>
              </div>
              <div class="tb-admin-acts">
                <span class="tb-st-pill ${st.cls}">${esc(st.text)}</span>
                ${o.proofUrl ? `<button type="button" class="tb-btn small" data-tba-view-proof="${esc(o.proofUrl)}" data-tba-proof-cap="@${esc(o.userUsername || '?')} · ${esc(o.itemTitle)} (${esc(fmtRp(o.grossAmount))})">🖼️ Lihat Bukti</button>` : ''}
                ${o.status === 'pending' && isQrisOrd ? `<button type="button" class="tb-btn small primary" data-tba-approve="${esc(o.orderId)}">✅ Setujui</button>` : ''}
                ${o.status === 'pending' && isQrisOrd ? `<button type="button" class="tb-btn small danger" data-tba-reject="${esc(o.orderId)}">✕ Tolak</button>` : ''}
                ${o.status === 'pending' && !isQrisOrd ? `<button type="button" class="tb-btn small" data-tba-sync="${esc(o.orderId)}">🔄 Sync</button>` : ''}
              </div>
            </div>`;
          }).join('') : '<div class="tb-empty">Belum ada pesanan pembayaran textbook.</div>'}
        </div>

        <form class="tb-form" data-tba-grant-form>
          <div class="tb-form-title">🎁 Kasih Akses Manual ke Pengguna</div>
          <div class="tb-form-grid">
            <label class="tb-field full">
              <span>Cari atau ketik Username / Email Pengguna *</span>
              <input name="userIdentifier" required autocomplete="off" placeholder="Ketik username atau email lalu pilih…" data-tba-user-q>
              <div class="tb-user-suggest" data-tba-user-suggest hidden></div>
            </label>
            <label class="tb-field">
              <span>Jenis Akses</span>
              <select name="scope" data-tba-grant-scope>
                <option value="all">✨ Semua Textbook (All-Access)</option>
                <option value="book">📖 Satu Textbook Tertentu</option>
              </select>
            </label>
            <label class="tb-field" data-tba-grant-book-wrap hidden>
              <span>Pilih Textbook</span>
              <select name="textbookId">
                ${books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}
              </select>
            </label>
            <label class="tb-field">
              <span>Durasi Hari (0 = Seumur Hidup)</span>
              <input name="durationDays" type="number" min="0" value="30">
            </label>
            <label class="tb-field">
              <span>Catatan</span>
              <input name="note" maxlength="180" placeholder="Promo / Transfer manual / Tim">
            </label>
          </div>
          <div class="tb-form-acts">
            <button type="submit" class="tb-btn primary">✓ Aktifkan Akses Pengguna</button>
          </div>
        </form>

        <div class="tb-admin-list-hdr"><b>Daftar Akses Aktif &amp; Riwayat (${grants.length})</b></div>
        <div class="tb-admin-list">
          ${grants.length ? grants.map(g => {
            const isRevoked = Boolean(g.revokedAt);
            const isExpired = !isRevoked && g.expiresAt && new Date(g.expiresAt).getTime() <= Date.now();
            const target = g.scope === 'all' ? 'Semua Textbook' : (g.textbookTitle || 'Buku');
            const expTxt = g.expiresAt ? `s.d. ${fmtDate(g.expiresAt)}` : 'Seumur Hidup';
            const srcLabel = g.source === 'qris_manual' ? 'QRIS' : (g.source === 'mayar' ? 'Mayar.id' : (g.source === 'midtrans' ? 'Midtrans' : 'Manual Admin'));
            return `<div class="tb-admin-row ${isRevoked || isExpired ? 'is-off' : ''}">
              <div class="tb-admin-info">
                <b>${esc(g.userName)} <small>(@${esc(g.userUsername)})</small></b>
                <small>${esc(target)} · ${esc(expTxt)} · ${esc(srcLabel)}${g.note ? ` · ${esc(g.note)}` : ''}</small>
              </div>
              <div class="tb-admin-acts">
                ${isRevoked
                  ? '<span class="tb-st-pill expired">Dicabut</span>'
                  : (isExpired
                      ? '<span class="tb-st-pill expired">Berakhir</span>'
                      : `<button type="button" class="tb-btn small danger" data-tba-revoke="${esc(g.id)}">Cabut Akses</button>`)}
              </div>
            </div>`;
          }).join('') : '<div class="tb-empty">Belum ada pengguna yang diberi akses.</div>'}
        </div>
      `;
    }

    function renderAdminTab() {
      updateTabsUi();
      if (S.adminTab === 'plans') renderPlansTab();
      else if (S.adminTab === 'access') renderAccessTab();
      else renderBooksTab();
    }

    // File upload handlers
    pdfInput.addEventListener('change', async () => {
      const file = pdfInput.files?.[0];
      const bid = uploadTargetBookId;
      pdfInput.value = '';
      if (!file || !bid) return;
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        toast('Pilih file berformat .pdf', true);
        return;
      }
      const progEl = layer.querySelector(`[data-tba-prog="${CSS.escape(bid)}"]`);
      if (progEl) { progEl.hidden = false; progEl.textContent = 'Mengunggah PDF 0%…'; }
      try {
        await uploadBinaryWithProgress(`/api/admin/textbooks/${encodeURIComponent(bid)}/pdf`, file, pct => {
          if (progEl) progEl.textContent = `Mengunggah PDF ${pct}%…`;
        });
        toast('PDF textbook berhasil diunggah!');
        await refreshAdmin();
      } catch (err) {
        toast(err.message, true);
        if (progEl) progEl.hidden = true;
      }
    });

    coverInput.addEventListener('change', async () => {
      const file = coverInput.files?.[0];
      const bid = uploadTargetBookId;
      coverInput.value = '';
      if (!file || !bid) return;
      try {
        await uploadBinaryWithProgress(`/api/admin/textbooks/${encodeURIComponent(bid)}/cover`, file);
        toast('Sampul buku diperbarui!');
        await refreshAdmin();
      } catch (err) {
        toast(err.message, true);
      }
    });

    // User autocomplete search for manual grant
    let userSearchTimer = null;
    layer.addEventListener('input', e => {
      if (!e.target.matches('[data-tba-user-q]')) return;
      const q = e.target.value.trim();
      const box = layer.querySelector('[data-tba-user-suggest]');
      if (!box) return;
      clearTimeout(userSearchTimer);
      if (q.length < 2) { box.hidden = true; return; }
      userSearchTimer = setTimeout(async () => {
        try {
          const r = await api(`/api/admin/textbooks/users?q=${encodeURIComponent(q)}`);
          const list = r.users || [];
          if (!list.length) { box.hidden = true; return; }
          box.innerHTML = list.map(u => `
            <button type="button" class="tb-suggest-item" data-tba-pick-user="${esc(u.username)}">
              <b>${esc(u.name)}</b> <small>@${esc(u.username)} · ${esc(u.email)}</small>
            </button>
          `).join('');
          box.hidden = false;
        } catch {
          box.hidden = true;
        }
      }, 220);
    });

    layer.addEventListener('change', e => {
      if (e.target.matches('[data-tba-grant-scope]')) {
        const wrap = layer.querySelector('[data-tba-grant-book-wrap]');
        if (wrap) wrap.hidden = e.target.value !== 'book';
      }
    });

    layer.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.target;
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;

      try {
        if (form.matches('[data-tba-book-form]')) {
          const fd = new FormData(form);
          const payload = {
            title: fd.get('title'),
            author: fd.get('author'),
            edition: fd.get('edition'),
            category: fd.get('category'),
            priceIdr: Number(fd.get('priceIdr') || 0),
            pageCount: Number(fd.get('pageCount') || 0),
            badge: fd.get('badge'),
            sortOrder: Number(fd.get('sortOrder') || 0),
            description: fd.get('description'),
            active: form.querySelector('[name="active"]')?.checked ?? true
          };
          if (S.editingBookId) {
            await api(`/api/admin/textbooks/${encodeURIComponent(S.editingBookId)}`, { method: 'PUT', body: payload });
            toast('Textbook diperbarui!');
            S.editingBookId = null;
          } else {
            await api('/api/admin/textbooks', { method: 'POST', body: payload });
            toast('Textbook ditambahkan! Sekarang unggah file PDF-nya.');
          }
          await refreshAdmin();
        } else if (form.matches('[data-tba-plan-form]')) {
          const fd = new FormData(form);
          const payload = {
            name: fd.get('name'),
            subtitle: fd.get('subtitle'),
            priceIdr: Number(fd.get('priceIdr') || 0),
            durationDays: Number(fd.get('durationDays') || 0),
            badge: fd.get('badge'),
            sortOrder: Number(fd.get('sortOrder') || 0),
            active: form.querySelector('[name="active"]')?.checked ?? true
          };
          if (S.editingPlanId) {
            await api(`/api/admin/textbooks/plans/${encodeURIComponent(S.editingPlanId)}`, { method: 'PUT', body: payload });
            toast('Paket diperbarui!');
            S.editingPlanId = null;
          } else {
            await api('/api/admin/textbooks/plans', { method: 'POST', body: payload });
            toast('Paket ditambahkan!');
          }
          await refreshAdmin();
        } else if (form.matches('[data-tba-grant-form]')) {
          const fd = new FormData(form);
          const res = await api('/api/admin/textbooks/grants', {
            method: 'POST',
            body: {
              userIdentifier: fd.get('userIdentifier'),
              scope: fd.get('scope'),
              textbookId: fd.get('textbookId'),
              durationDays: Number(fd.get('durationDays') || 0),
              note: fd.get('note')
            }
          });
          toast(res.message || 'Akses diaktifkan!');
          await refreshAdmin();
        }
      } catch (err) {
        toast(err.message, true);
        if (btn) btn.disabled = false;
      }
    });

    layer.addEventListener('click', async e => {
      if (e.target === layer || e.target.closest('[data-tba-close]')) { closeModal(); return; }
      if (e.target.closest('[data-tba-preview]')) { openLibraryModal('books'); return; }
      const tabBtn = e.target.closest('[data-tba-tab]');
      if (tabBtn) {
        S.adminTab = tabBtn.dataset.tbaTab || 'books';
        renderAdminTab();
        return;
      }
      if (e.target.closest('[data-tba-cancel-book]')) { S.editingBookId = null; renderBooksTab(); return; }
      if (e.target.closest('[data-tba-cancel-plan]')) { S.editingPlanId = null; renderPlansTab(); return; }

      const upPdf = e.target.closest('[data-tba-up-pdf]');
      if (upPdf) { uploadTargetBookId = upPdf.dataset.tbaUpPdf; pdfInput.click(); return; }
      const upCov = e.target.closest('[data-tba-up-cover]');
      if (upCov) { uploadTargetBookId = upCov.dataset.tbaUpCover; coverInput.click(); return; }
      const readB = e.target.closest('[data-tba-read-book]');
      if (readB) {
        const b = (S.adminData?.textbooks || []).find(x => x.id === readB.dataset.tbaReadBook);
        if (b) openReaderModal(b);
        return;
      }
      const editB = e.target.closest('[data-tba-edit-book]');
      if (editB) { S.editingBookId = editB.dataset.tbaEditBook; renderBooksTab(); return; }
      const delB = e.target.closest('[data-tba-del-book]');
      if (delB) {
        const bid = delB.dataset.tbaDelBook;
        if (typeof window.confirm === 'function' && !window.confirm('Hapus textbook beserta file PDF-nya?')) return;
        try {
          await api(`/api/admin/textbooks/${encodeURIComponent(bid)}`, { method: 'DELETE' });
          toast('Textbook dihapus.');
          await refreshAdmin();
        } catch (err) { toast(err.message, true); }
        return;
      }
      const editP = e.target.closest('[data-tba-edit-plan]');
      if (editP) { S.editingPlanId = editP.dataset.tbaEditPlan; renderPlansTab(); return; }
      const delP = e.target.closest('[data-tba-del-plan]');
      if (delP) {
        const pid = delP.dataset.tbaDelPlan;
        if (typeof window.confirm === 'function' && !window.confirm('Hapus paket langganan ini?')) return;
        try {
          await api(`/api/admin/textbooks/plans/${encodeURIComponent(pid)}`, { method: 'DELETE' });
          toast('Paket dihapus.');
          await refreshAdmin();
        } catch (err) { toast(err.message, true); }
        return;
      }
      const pickU = e.target.closest('[data-tba-pick-user]');
      if (pickU) {
        const input = layer.querySelector('[data-tba-user-q]');
        const box = layer.querySelector('[data-tba-user-suggest]');
        if (input) input.value = pickU.dataset.tbaPickUser;
        if (box) box.hidden = true;
        return;
      }
      const revBtn = e.target.closest('[data-tba-revoke]');
      if (revBtn) {
        if (typeof window.confirm === 'function' && !window.confirm('Cabut akses pengguna ini?')) return;
        try {
          await api(`/api/admin/textbooks/grants/${encodeURIComponent(revBtn.dataset.tbaRevoke)}/revoke`, { method: 'POST' });
          toast('Akses dicabut.');
          await refreshAdmin();
        } catch (err) { toast(err.message, true); }
        return;
      }
      const proofBtn = e.target.closest('[data-tba-view-proof]');
      if (proofBtn) {
        openProofLightbox(proofBtn.dataset.tbaViewProof, proofBtn.dataset.tbaProofCap || '');
        return;
      }
      const approveBtn = e.target.closest('[data-tba-approve]');
      if (approveBtn) {
        const oid = approveBtn.dataset.tbaApprove;
        if (typeof window.confirm === 'function' && !window.confirm(`Setujui pembayaran QRIS untuk pesanan ${oid} dan aktifkan akses textbook user?`)) return;
        approveBtn.disabled = true;
        try {
          const r = await api(`/api/admin/textbooks/orders/${encodeURIComponent(oid)}/approve`, { method: 'POST' });
          toast(r.message || 'Pembayaran disetujui!');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          approveBtn.disabled = false;
        }
        return;
      }
      const rejectBtn = e.target.closest('[data-tba-reject]');
      if (rejectBtn) {
        const oid = rejectBtn.dataset.tbaReject;
        if (typeof window.confirm === 'function' && !window.confirm(`Tolak / batalkan pesanan ${oid}?`)) return;
        rejectBtn.disabled = true;
        try {
          await api(`/api/admin/textbooks/orders/${encodeURIComponent(oid)}/reject`, { method: 'POST' });
          toast('Pesanan dibatalkan.');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          rejectBtn.disabled = false;
        }
        return;
      }
      const syncBtn = e.target.closest('[data-tba-sync]');
      if (syncBtn) {
        syncBtn.disabled = true;
        try {
          const r = await api(`/api/textbooks/orders/${encodeURIComponent(syncBtn.dataset.tbaSync)}/sync`, { method: 'POST' });
          toast(`Status: ${statusLabel(r.order?.status).text}`);
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          syncBtn.disabled = false;
        }
      }
    });

    try {
      await refreshAdmin();
    } catch (err) {
      bodyEl.innerHTML = `<div class="tb-empty">${esc(err.message)}</div>`;
    }
  }

  // ── Return from Midtrans Checkout (?tb_order=...) ─────────────────────────

  async function handleMidtransReturn() {
    if (!currentUser()) return;
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('tb_order');
    if (!orderId) return;
    try {
      params.delete('tb_order');
      params.delete('order_id');
      params.delete('status_code');
      params.delete('transaction_status');
      const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '') + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    } catch {}
    try {
      const r = await api(`/api/textbooks/orders/${encodeURIComponent(orderId)}/sync`, { method: 'POST' });
      await loadCatalog(true);
      if (r.order?.status === 'paid') {
        toast('🎉 Pembayaran berhasil! Akses textbook kamu sudah aktif.');
        openLibraryModal('books');
      } else {
        toast(`Status pembayaran: ${statusLabel(r.order?.status).text}`);
        openLibraryModal('orders');
      }
    } catch {
      openLibraryModal('orders');
    }
  }

  // ── Global Event Wiring ───────────────────────────────────────────────────

  document.addEventListener('click', e => {
    if (e.target.closest('#homeTextbookBanner, #textbooksMenuBtn, [data-open-textbooks]')) {
      openLibraryModal('books');
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !S.readerEl && S.modalEl) closeModal();
  });

  window.addEventListener('clined:auth-ready', () => {
    loadCatalog(true).then(() => handleMidtransReturn());
  });

  if (document.readyState === 'complete') {
    setTimeout(() => loadCatalog(false).then(() => handleMidtransReturn()), 600);
  } else {
    window.addEventListener('load', () => setTimeout(() => loadCatalog(false).then(() => handleMidtransReturn()), 600), { once: true });
  }

  window.CLINED_TEXTBOOKS = {
    openLibrary: openLibraryModal,
    openAdmin: openAdminModal,
    reload: () => loadCatalog(true)
  };
})();
