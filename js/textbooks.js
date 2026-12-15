/* CLINED — Perpustakaan Textbook Berbayar (Editorial Clean UI + QRIS / Mayar / Midtrans + PDF.js Watermark) */
(() => {
  'use strict';

  const CATS = [
    { id: 'all', label: 'Semua', ico: '✨' },
    { id: 'catatan_blok', label: 'Catatan Blok', ico: '📝' },
    { id: 'kedokteran_dasar', label: 'Kedokteran Dasar', ico: '🧬' },
    { id: 'klinik', label: 'Klinik', ico: '🩺' },
    { id: 'osce_ukmppd', label: 'OSCE & UKMPPD', ico: '📋' },
    { id: 'atlas', label: 'Atlas', ico: '🩻' },
    { id: 'farmakologi', label: 'Farmakologi', ico: '💊' },
    { id: 'lainnya', label: 'Lainnya', ico: '📚' }
  ];

  const BLOCK_PAGE_MAP = {
    blokBm1Page: 'BM1',
    blokBm2Page: 'BM2',
    blokHncPage: 'HNC',
    blokMp1Page: 'MP1',
    blokMp2Page: 'MP2',
    blokMptPage: 'MPT',
    blokMuskuloskeletalPage: 'MUSKULOSKELETAL',
    blokRespiratoryPage: 'RESPIRATORY',
    blokKardiologiPage: 'KARDIOLOGI',
    blokHematologiPage: 'HEMATOLOGI',
    blokGitPage: 'GIT',
    blokGinjalPage: 'GINJAL',
    blokSspPage: 'SSP',
    blokPancaIndraPage: 'PANCA INDRA',
    blokEndokrinePage: 'ENDOKRINE',
    blokReproduksiPage: 'REPRODUKSI',
    blokForensikPage: 'FORENSIK',
    blokKedkomPage: 'KEDKOM',
    blokKedkelPage: 'KEDKEL',
    blokMulsisPage: 'MULSIS'
  };
  const BLOCK_CODES = Object.values(BLOCK_PAGE_MAP);

  const S = {
    catalogLoaded: false,
    textbooks: [],
    plans: [],
    access: { hasAllAccess: false, isLifetime: false, expiresAt: null, unlockedBookIds: [], isAdmin: false },
    payment: { provider: 'qris_manual', providerLabel: 'QRIS CLINED', configured: true, mode: 'manual' },
    orders: [],
    activeCat: 'all',
    activeBlock: '',
    searchQuery: '',
    libView: 'books',
    modalEl: null,
    readerEl: null,
    readerCleanup: null,
    adminData: null,
    adminTab: 'books',
    editingBookId: null,
    editingPlanId: null,
    prefillBlockCode: '',
    showBookForm: false,
    showPlanForm: false,
    showGrantForm: false,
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
    if (d === 180) return '6 Bulan';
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

  function compressImageForUpload(file, { maxSide = 1600, quality = 0.82 } = {}) {
    return new Promise(resolve => {
      if (!file || !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type || '')) {
        resolve(file);
        return;
      }
      if (file.size <= 350 * 1024 && file.type === 'image/jpeg') {
        resolve(file);
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) { resolve(file); return; }
          if (w > maxSide || h > maxSide) {
            const ratio = Math.min(maxSide / w, maxSide / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { resolve(file); return; }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(blob => {
            if (blob && blob.size > 0 && blob.size < file.size) resolve(blob);
            else resolve(file);
          }, 'image/jpeg', quality);
        } catch {
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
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
        else if (xhr.status === 413) reject(new Error(data.error || 'File terlalu besar ditolak server (HTTP 413). Jalankan ulang npm run deploy di VPS agar limit upload Nginx 160 MB aktif.'));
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
        pill.textContent = S.access.isAdmin ? 'Kelola' : 'Aktif';
        pill.classList.add('is-active');
      }
      if (sub) {
        sub.textContent = S.access.isAdmin
          ? `${count} textbook · Kelola koleksi & pesanan`
          : (S.access.isLifetime
              ? `${count} textbook terbuka · Seumur Hidup`
              : `${count} textbook terbuka · s.d. ${fmtDate(S.access.expiresAt)}`);
      }
    } else {
      if (pill) {
        pill.textContent = 'PRO';
        pill.classList.remove('is-active');
      }
      if (sub) {
        sub.textContent = count > 0
          ? `${count} textbook PDF kedokteran · Baca di web`
          : 'Koleksi textbook PDF kedokteran · Baca di web';
      }
    }
    refreshActiveBlockBanner();
  }

  function booksForBlock(blockCode) {
    const norm = String(blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!norm) return [];
    return S.textbooks.filter(b => String(b.blockCode || '').trim().toUpperCase() === norm);
  }

  function renderBlockEbookBanner(pageId) {
    const blockCode = BLOCK_PAGE_MAP[pageId];
    if (!blockCode) return;
    const page = document.getElementById(pageId);
    if (!page) return;

    let host = page.querySelector('[data-block-ebook-host]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'block-ebook-section';
      host.setAttribute('data-block-ebook-host', blockCode);
      const bankCard = page.querySelector('.bank-card, .card.nested-card');
      if (bankCard && bankCard.parentElement === page) {
        page.insertBefore(host, bankCard);
      } else {
        const materiSections = page.querySelectorAll(':scope > .materi-section');
        const anchor = materiSections[materiSections.length - 1] || page.querySelector('.exam-page-header');
        if (anchor && anchor.nextSibling) page.insertBefore(host, anchor.nextSibling);
        else page.appendChild(host);
      }
    }

    const list = booksForBlock(blockCode);
    const unlockedList = list.filter(b => b.unlocked);
    const lockedList = list.filter(b => !b.unlocked);
    let subText = 'Lihat koleksi Ebook & Textbook Kedokteran';
    let pillText = 'LIHAT';
    let isUnlocked = false;

    if (list.length === 1) {
      const b = list[0];
      if (b.unlocked) {
        isUnlocked = true;
        subText = `${b.title} · ${b.hasPdf ? 'Ketuk untuk baca langsung' : 'PDF segera tersedia'}`;
        pillText = 'BACA ✓';
      } else {
        subText = `${b.title} · ${b.hasPreview ? 'Bisa preview dulu sebelum beli' : 'Beli akses baca di web'}`;
        pillText = b.priceIdr > 0 ? fmtRp(b.priceIdr) : 'BELI';
      }
    } else if (list.length > 1) {
      if (lockedList.length === 0) {
        isUnlocked = true;
        subText = `${list.length} Ebook Catatan Blok terbuka · Ketuk untuk baca`;
        pillText = 'BACA ✓';
      } else {
        const minPrice = Math.min(...lockedList.map(b => b.priceIdr).filter(p => p > 0));
        const anyPreview = lockedList.some(b => b.hasPreview);
        subText = `${list.length} Ebook Catatan${anyPreview ? ' · Bisa preview' : ''}${Number.isFinite(minPrice) ? ` · Mulai ${fmtRp(minPrice)}` : ''}`;
        pillText = unlockedList.length ? `${unlockedList.length}/${list.length} BUKA` : 'BELI';
      }
    } else if (isAdmin()) {
      subText = 'Belum ada catatan blok ini · Ketuk untuk tambah & jual';
      pillText = '+ TAMBAH';
    }

    host.innerHTML = `
      <button type="button" class="block-ebook-banner ${isUnlocked ? 'is-unlocked' : ''}" data-open-block-ebook="${esc(blockCode)}" aria-label="Buka Ebook Catatan Blok ${esc(blockCode)}">
        <span class="home-tb-lead">
          <span class="home-tb-ico" aria-hidden="true">📘</span>
          <span class="home-tb-txt">
            <b>EBOOK CATATAN BLOK ${esc(blockCode)}</b>
            <small>${esc(subText)}</small>
          </span>
        </span>
        <span class="home-tb-pill ${isUnlocked ? 'is-active' : ''}">${esc(pillText)}</span>
      </button>
    `;
  }

  function refreshActiveBlockBanner() {
    const active = document.querySelector('.view.active');
    if (active && BLOCK_PAGE_MAP[active.id]) {
      renderBlockEbookBanner(active.id);
    }
  }

  async function openForBlock(blockCode) {
    const norm = String(blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu untuk mengakses Ebook Catatan Blok.', true);
      return;
    }
    loadPdfJs().catch(() => {});
    if (!S.catalogLoaded) await loadCatalog(true);
    const list = booksForBlock(norm);
    if (list.length === 1 && list[0].unlocked && list[0].hasPdf) {
      openReaderModal(list[0]);
      return;
    }
    if (list.length === 0 && isAdmin()) {
      openAdminModal('books', { prefillBlockCode: norm });
      return;
    }
    openLibraryModal('books', { blockCode: list.length > 0 ? norm : '' });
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
    if (typeof S.readerCleanup === 'function') {
      const fn = S.readerCleanup;
      S.readerCleanup = null;
      try { fn(); } catch {}
    }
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
    const prevHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Memproses…'; }
    try {
      const res = await api('/api/textbooks/checkout', {
        method: 'POST',
        body: { itemType, planId, textbookId }
      });
      if (res.provider === 'qris_manual') {
        if (btn) { btn.disabled = false; btn.innerHTML = prevHtml; }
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
      if (btn) { btn.disabled = false; btn.innerHTML = prevHtml; }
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
          <div class="tb-modal-head-title">
            <h3>Bayar via QRIS</h3>
            <small>${esc(qris.merchantName || 'CLINED - BOOK & STATIONERY')}</small>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-close-btn" data-tbq-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-modal-body">
          <div class="tb-qris-summary">
            <div>
              <small>${esc(order.orderId)}</small>
              <b>${esc(order.itemTitle)}</b>
            </div>
            <div class="tb-qris-amount-wrap">
              <strong class="tb-qris-amount">${esc(fmtRp(order.grossAmount))}</strong>
              <button type="button" class="tb-act tb-sm" data-tbq-copy="${esc(String(order.grossAmount))}"><span class="tb-nowrap">📋 Salin</span></button>
            </div>
          </div>

          <div class="tb-qris-img-box">
            <img src="${esc(qris.imageUrl || '/assets/qris-clined.png')}" alt="QRIS CLINED">
            <div class="tb-qris-img-acts">
              <a class="tb-act tb-sm" href="${esc(qris.imageUrl || '/assets/qris-clined.png')}" download="QRIS-CLINED.png"><span class="tb-nowrap">💾 Simpan QRIS</span></a>
              ${waHref ? `<a class="tb-act tb-sm" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer"><span class="tb-nowrap">💬 Chat WA</span></a>` : ''}
            </div>
            <small class="tb-qris-hint">Scan pakai GoPay, OVO, DANA, ShopeePay, BCA, Livin&apos;, BRImo, atau m-banking apa saja sesuai nominal di atas.</small>
          </div>

          <form class="tb-form" data-tbq-form>
            <div class="tb-form-title">Konfirmasi Bukti Bayar</div>
            <label class="tb-upload-drop" data-tbq-drop>
              <span data-tbq-file-lbl>📸 Pilih Screenshot Bukti Bayar (JPG/PNG)</span>
              <input type="file" name="proof" accept="image/jpeg,image/png,image/webp" hidden data-tbq-file>
            </label>
            <label class="tb-field full">
              <span>Catatan (opsional, misal nama pengirim / bank)</span>
              <input type="text" name="note" maxlength="180" placeholder="Contoh: BCA a.n. Budi" value="${esc(order.proofNote || '')}">
            </label>
            <div class="tb-qris-status" data-tbq-status hidden></div>
            <button type="submit" class="tb-act tb-main" data-tbq-submit><span class="tb-nowrap">✓ Kirim Bukti Pembayaran</span></button>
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

    const fileIn = overlay.querySelector('[data-tbq-file]');
    const dropEl = overlay.querySelector('[data-tbq-drop]');
    const fileLbl = overlay.querySelector('[data-tbq-file-lbl]');
    fileIn.addEventListener('change', () => {
      const f = fileIn.files?.[0];
      if (f) {
        dropEl.classList.add('has-file');
        fileLbl.textContent = `✅ ${f.name} (${fmtBytes(f.size)})`;
      } else {
        dropEl.classList.remove('has-file');
        fileLbl.textContent = '📸 Pilih Screenshot Bukti Bayar (JPG/PNG)';
      }
    });

    const form = overlay.querySelector('[data-tbq-form]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const file = fileIn?.files?.[0];
      if (!file) { toast('Pilih screenshot bukti pembayaran terlebih dahulu.', true); return; }
      const noteVal = String(form.querySelector('[name="note"]')?.value || '').trim();
      const subBtn = overlay.querySelector('[data-tbq-submit]');
      const stBox = overlay.querySelector('[data-tbq-status]');
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = 'Mengunggah bukti…'; }
      try {
        const uploadFile = await compressImageForUpload(file, { maxSide: 1600, quality: 0.82 });
        const url = `/api/textbooks/orders/${encodeURIComponent(order.orderId)}/proof${noteVal ? `?note=${encodeURIComponent(noteVal)}` : ''}`;
        const res = await uploadBinaryWithProgress(url, uploadFile);
        toast(res.message || 'Bukti pembayaran terkirim!');
        if (stBox) {
          stBox.hidden = false;
          stBox.innerHTML = '⏳ <b>Bukti pembayaran terkirim!</b> Admin akan memverifikasi dan mengaktifkan akses kamu segera. Cek status di tab <b>Riwayat</b>.';
        }
        if (subBtn) subBtn.textContent = '✓ Bukti Terkirim';
      } catch (err) {
        toast(err.message, true);
        if (subBtn) { subBtn.disabled = false; subBtn.innerHTML = '<span class="tb-nowrap">✓ Kirim Bukti Pembayaran</span>'; }
      }
    });
  }

  function openProofLightbox(url, caption = '') {
    const box = document.createElement('div');
    box.className = 'tb-modal-layer tb-proof-layer';
    box.innerHTML = `
      <div class="tb-modal-card tb-proof-card" role="dialog" aria-modal="true" aria-label="Bukti Pembayaran">
        <div class="tb-modal-head">
          <div class="tb-modal-head-title"><h3>Bukti Pembayaran</h3>${caption ? `<small>${esc(caption)}</small>` : ''}</div>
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

  // ── Full-Screen Clean PDF Reader (Mozilla PDF.js self-hosted) ────────────

  async function loadPdfJs() {
    if (!S.pdfJsPromise) {
      S.pdfJsPromise = import('/vendor/pdfjs/pdf.min.mjs?v=4.8.69-iosfix2').then(mod => {
        if (mod?.GlobalWorkerOptions) {
          mod.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs?v=4.8.69-iosfix2';
        }
        return mod;
      }).catch(err => {
        S.pdfJsPromise = null;
        throw err;
      });
    }
    return S.pdfJsPromise;
  }

  async function openReaderModal(book, { preview = false } = {}) {
    if (!book || !book.id) return;
    const isPreview = Boolean(preview);
    if (isPreview) {
      if (!book.hasPreview) {
        toast('Preview belum tersedia untuk ebook ini.', true);
        return;
      }
    } else if (!book.hasPdf) {
      toast('File PDF untuk textbook ini belum diunggah.', true);
      return;
    }
    if (S.readerEl) closeReader();

    const u = currentUser() || {};
    const storageKey = `clined_tb_page_${book.id}`;
    let savedPage = 1;
    if (!isPreview) {
      try {
        const n = Number(localStorage.getItem(storageKey));
        if (Number.isFinite(n) && n >= 1) savedPage = Math.trunc(n);
      } catch {}
    }

    const canBuyFromPreview = isPreview && !book.unlocked && book.priceIdr > 0;

    const layer = document.createElement('div');
    layer.className = 'tb-reader-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', `${isPreview ? 'Preview' : 'Baca'} ${book.title}`);
    layer.innerHTML = `
      <div class="tb-reader-head">
        <div class="tb-reader-bar">
          <div class="tb-reader-title-wrap">
            <button type="button" class="tb-r-btn" data-tbr-close aria-label="Tutup pembaca"><span class="tb-nowrap">←<span class="tb-r-close-lbl"> Tutup</span></span></button>
            ${isPreview ? '<span class="tb-preview-badge">PREVIEW</span>' : ''}
            <strong class="tb-reader-title" title="${esc(book.title)}">${esc(book.title)}</strong>
          </div>
          <div class="tb-reader-controls">
            ${canBuyFromPreview ? `<button type="button" class="tb-r-buy-btn" data-tbr-buy><span class="tb-nowrap">🔓 Beli</span></button>` : ''}
            <button type="button" class="tb-r-btn" data-tbr-search-toggle aria-label="Cari kata" title="Cari kata (Ctrl+F)">🔍</button>
            <label class="tb-r-page-box">
              <input type="number" min="1" value="${savedPage}" class="tb-r-page-in" data-tbr-page-in aria-label="Nomor halaman">
              <span data-tbr-total>/ …</span>
            </label>
            <span class="tb-r-sep" aria-hidden="true"></span>
            <button type="button" class="tb-r-btn" data-tbr-zoom="-0.2" aria-label="Perkecil">−</button>
            <button type="button" class="tb-r-btn tb-r-fit-btn" data-tbr-fit aria-label="Pas lebar">Fit</button>
            <button type="button" class="tb-r-btn" data-tbr-zoom="0.2" aria-label="Perbesar">＋</button>
            <button type="button" class="tb-r-btn" data-tbr-theme aria-label="Ganti tema baca" title="Tema baca (Terang / Sepia / Gelap)">☀️</button>
          </div>
        </div>
        <div class="tb-search-bar" data-tbr-search-bar hidden>
          <input type="search" class="tb-r-search-in" data-tbr-search-in placeholder="Cari kata di ebook…" autocomplete="off" spellcheck="false" aria-label="Cari kata di ebook">
          <span class="tb-r-search-count" data-tbr-search-count></span>
          <button type="button" class="tb-r-btn" data-tbr-search-prev aria-label="Hasil sebelumnya" title="Sebelumnya (Shift+Enter)">▲</button>
          <button type="button" class="tb-r-btn" data-tbr-search-next aria-label="Hasil berikutnya" title="Berikutnya (Enter)">▼</button>
          <button type="button" class="tb-r-btn" data-tbr-search-close aria-label="Tutup pencarian">✕</button>
        </div>
      </div>
      <div class="tb-reader-stage" data-tbr-stage>
        <div class="tb-reader-loading" data-tbr-loading>
          <div class="tb-spinner" aria-hidden="true"></div>
          <div data-tbr-loading-msg>${isPreview ? 'Memuat preview…' : 'Memuat textbook…'}</div>
          <small>Scroll untuk berpindah halaman · Ketuk layar untuk sembunyikan menu</small>
        </div>
        <div class="tb-pages-col" data-tbr-pages hidden></div>
      </div>
      <div class="tb-page-pill" data-tbr-pill aria-live="polite"></div>
      <div class="tb-privacy-shield" data-tbr-shield hidden>
        <div class="tb-privacy-box">
          <span class="tb-privacy-ico" aria-hidden="true">🔒</span>
          <strong data-tbr-shield-title>Layar Dilindungi</strong>
          <p data-tbr-shield-msg>Textbook ini dilindungi khusus akun @${esc(u.username || 'clined')}. Kembali ke halaman ini untuk melanjutkan membaca.</p>
          <button type="button" class="tb-act tb-main tb-sm" data-tbr-resume hidden><span class="tb-nowrap">Lanjutkan Membaca</span></button>
        </div>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.readerEl = layer;

    const stageEl = layer.querySelector('[data-tbr-stage]');
    const loadingEl = layer.querySelector('[data-tbr-loading]');
    const loadingMsgEl = layer.querySelector('[data-tbr-loading-msg]');
    const pagesCol = layer.querySelector('[data-tbr-pages]');
    const pageIn = layer.querySelector('[data-tbr-page-in]');
    const totalEl = layer.querySelector('[data-tbr-total]');
    const themeBtn = layer.querySelector('[data-tbr-theme]');
    const searchToggleBtn = layer.querySelector('[data-tbr-search-toggle]');
    const searchBarEl = layer.querySelector('[data-tbr-search-bar]');
    const searchIn = layer.querySelector('[data-tbr-search-in]');
    const searchCountEl = layer.querySelector('[data-tbr-search-count]');
    const pillEl = layer.querySelector('[data-tbr-pill]');
    const shieldEl = layer.querySelector('[data-tbr-shield]');
    const shieldTitleEl = layer.querySelector('[data-tbr-shield-title]');
    const shieldMsgEl = layer.querySelector('[data-tbr-shield-msg]');
    const resumeBtn = layer.querySelector('[data-tbr-resume]');

    let pdfjsLibRef = null;
    let pdfDoc = null;
    let curPage = savedPage;
    let zoomMode = 'fit';
    let scale = 1.0;
    let baseW = 612;
    let baseH = 792;
    let renderGen = 0;
    let activeRenderTask = null;
    let activeRenderPage = 0;
    let queueRunning = false;
    let destroyed = false;
    let themeIdx = 0;
    let shieldLockedUntil = 0;
    let shieldManualLock = false;
    let shieldTimer = null;
    let pillTimer = null;
    let searchTimer = null;
    let searchGen = 0;
    let searchMatches = [];
    let searchMatchesByPage = new Map();
    let activeMatchIdx = -1;
    const pageTextCache = new Map();
    const pageProxyCache = new Map();
    let lastScrollTop = 0;
    let io = null;
    let scrollRaf = 0;
    const slots = [];
    const pageDims = new Map();
    const renderedPages = new Set();
    const queuedSet = new Set();
    const isDesktopPointer = Boolean(window.matchMedia?.('(pointer: fine)')?.matches);

    const themes = [
      { cls: '', ico: '☀️' },
      { cls: 'theme-sepia', ico: '📜' },
      { cls: 'theme-night', ico: '🌙' }
    ];

    function showPrivacyShield({ locked = false, title = 'Layar Dilindungi', message = '' } = {}) {
      if (destroyed) return;
      layer.classList.add('is-shielded');
      shieldEl.hidden = false;
      shieldTitleEl.textContent = title;
      shieldMsgEl.textContent = message || `Textbook ini dilindungi khusus akun @${u.username || 'clined'}. Kembali ke halaman ini untuk melanjutkan membaca.`;
      if (locked) {
        shieldManualLock = true;
        shieldLockedUntil = Date.now() + 1500;
        resumeBtn.hidden = false;
        resumeBtn.disabled = true;
        clearTimeout(shieldTimer);
        shieldTimer = setTimeout(() => {
          if (!destroyed) resumeBtn.disabled = false;
        }, 1500);
      } else if (!shieldManualLock) {
        resumeBtn.hidden = true;
      }
    }

    function hidePrivacyShield(force = false) {
      if (destroyed) return;
      if (!force && shieldManualLock) return;
      if (force && Date.now() < shieldLockedUntil) return;
      shieldManualLock = false;
      layer.classList.remove('is-shielded');
      shieldEl.hidden = true;
      resumeBtn.hidden = true;
    }

    function isScreenshotShortcut(e) {
      const k = String(e.key || '').toLowerCase();
      const code = String(e.code || '');
      if (k === 'printscreen' || code === 'PrintScreen' || e.keyCode === 44) return 'printscreen';
      if (e.metaKey && e.shiftKey && ['3', '4', '5', '6'].includes(k)) return 'mac_capture';
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && k === 's') return 'snip';
      if ((e.ctrlKey || e.metaKey) && ['p', 's', 'u'].includes(k)) return 'save_print';
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(k)) return 'devtools';
      if (k === 'f12') return 'devtools';
      return '';
    }

    function triggerCaptureGuard(kind) {
      if (kind === 'printscreen') {
        try { navigator.clipboard?.writeText?.('').catch(() => {}); } catch {}
      }
      showPrivacyShield({
        locked: true,
        title: 'Tangkapan Layar Diblokir',
        message: `Screenshot, simpan, dan cetak tidak diizinkan pada textbook berbayar (@${u.username || 'clined'}).`
      });
      toast('⚠️ Screenshot, simpan & cetak dinonaktifkan pada textbook berbayar.', true);
    }

    const blockEvent = e => e.preventDefault();
    const onKeyDown = e => {
      if (!S.readerEl) return;
      const cap = isScreenshotShortcut(e);
      if (cap) {
        e.preventDefault();
        e.stopPropagation();
        triggerCaptureGuard(cap);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'f') {
        e.preventDefault();
        openSearchBar();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!searchBarEl.hidden) { closeSearchBar(); return; }
        doClose();
        return;
      }
      if (document.activeElement === pageIn || document.activeElement === searchIn) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); scrollToPage(curPage + 1, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); scrollToPage(curPage - 1, true); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); adjustZoom(0.25); }
      else if (e.key === '-') { e.preventDefault(); adjustZoom(-0.25); }
    };
    const onKeyUp = e => {
      if (!S.readerEl) return;
      const cap = isScreenshotShortcut(e);
      if (cap === 'printscreen' || cap === 'mac_capture' || cap === 'snip') {
        e.preventDefault();
        triggerCaptureGuard(cap);
      }
    };
    const onBlur = () => {
      if (isDesktopPointer) showPrivacyShield({ locked: false });
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') showPrivacyShield({ locked: false });
      else if (!isDesktopPointer || document.hasFocus()) hidePrivacyShield(false);
    };
    const onFocus = () => {
      if (document.visibilityState === 'visible') hidePrivacyShield(false);
    };
    const onBeforePrint = () => showPrivacyShield({
      locked: true,
      title: 'Cetak Diblokir',
      message: 'Textbook ini hanya dapat dibaca langsung di web CLINED.'
    });

    function setChromeHidden(hidden) {
      if (destroyed) return;
      if (hidden && (document.activeElement === pageIn || !searchBarEl.hidden)) return;
      layer.classList.toggle('chrome-hidden', Boolean(hidden));
    }

    function flashPagePill() {
      if (!pillEl || !pdfDoc || destroyed) return;
      pillEl.textContent = `${curPage} / ${pdfDoc.numPages}`;
      pillEl.classList.add('is-visible');
      clearTimeout(pillTimer);
      pillTimer = setTimeout(() => {
        if (!destroyed) pillEl.classList.remove('is-visible');
      }, 1300);
    }

    // Smooth mouse click-and-drag panning in all 4 directions (touch uses native momentum scroll!)
    let panActive = false, panMoved = 0, panStartX = 0, panStartY = 0, panScrollL = 0, panScrollT = 0;
    const onPointerDown = e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest('button, a, input, select, textarea')) return;
      panActive = true;
      panMoved = 0;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panScrollL = stageEl.scrollLeft;
      panScrollT = stageEl.scrollTop;
      stageEl.classList.add('is-grabbing');
      try { stageEl.setPointerCapture(e.pointerId); } catch {}
    };
    const onPointerMove = e => {
      if (panActive) {
        const dx = e.clientX - panStartX;
        const dy = e.clientY - panStartY;
        panMoved = Math.max(panMoved, Math.hypot(dx, dy));
        stageEl.scrollLeft = panScrollL - dx;
        stageEl.scrollTop = panScrollT - dy;
        return;
      }
      if (e.pointerType === 'mouse' && e.clientY < 52 && layer.classList.contains('chrome-hidden')) {
        setChromeHidden(false);
      }
    };
    const endPan = () => {
      if (!panActive) return;
      panActive = false;
      stageEl.classList.remove('is-grabbing');
    };

    stageEl.addEventListener('pointerdown', onPointerDown);
    stageEl.addEventListener('pointermove', onPointerMove);
    stageEl.addEventListener('pointerup', endPan);
    stageEl.addEventListener('pointercancel', endPan);
    stageEl.addEventListener('click', e => {
      if (panMoved > 6) { panMoved = 0; return; }
      panMoved = 0;
      if (e.target.closest('button, a, input, select, textarea, .tb-preview-end-cta')) return;
      setChromeHidden(!layer.classList.contains('chrome-hidden'));
    });

    function computeFitScale() {
      const availW = Math.max(260, Math.min(stageEl.clientWidth - 24, 920));
      return availW / Math.max(1, baseW);
    }

    function sizeSlot(slot, num) {
      const dim = pageDims.get(num) || { w: baseW, h: baseH };
      slot.style.width = `${Math.floor(dim.w * scale)}px`;
      slot.style.height = `${Math.floor(dim.h * scale)}px`;
    }

    const isAppleTouch = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const maxRenderedPages = isAppleTouch ? 6 : 12;
    const maxQueueDist = isAppleTouch ? 3 : 5;

    function getCachedPage(num) {
      if (!pdfDoc || destroyed || num < 1 || num > pdfDoc.numPages) return Promise.reject(new Error('Invalid page'));
      let p = pageProxyCache.get(num);
      if (!p) {
        p = pdfDoc.getPage(num).catch(err => {
          pageProxyCache.delete(num);
          throw err;
        });
        pageProxyCache.set(num, p);
      }
      return p;
    }

    function prefetchPage(num) {
      if (!pdfDoc || destroyed || num < 1 || num > pdfDoc.numPages) return;
      if (pageProxyCache.has(num)) return;
      getCachedPage(num).catch(() => {});
    }

    function releasePageProxy(num) {
      const p = pageProxyCache.get(num);
      if (!p) return;
      pageProxyCache.delete(num);
      Promise.resolve(p).then(pg => { try { pg?.cleanup?.(); } catch {} }).catch(() => {});
    }

    function releaseSlotCanvas(slot) {
      if (!slot) return;
      const oldCanvas = slot.querySelector('canvas');
      if (oldCanvas) { oldCanvas.width = 0; oldCanvas.height = 0; }
    }

    function evictFarPages() {
      if (renderedPages.size <= maxRenderedPages + 2) return;
      const keepDist = isAppleTouch ? 2 : 5;
      const sorted = [...renderedPages].sort((a, b) => Math.abs(b - curPage) - Math.abs(a - curPage));
      for (const p of sorted) {
        if (renderedPages.size <= maxRenderedPages) break;
        if (Math.abs(p - curPage) <= keepDist) break;
        const slot = slots[p - 1];
        if (slot) {
          releaseSlotCanvas(slot);
          slot.innerHTML = `<div class="tb-page-ph">Halaman ${p}…</div>`;
        }
        renderedPages.delete(p);
        releasePageProxy(p);
      }
    }

    function cancelOffscreenRender() {
      if (activeRenderTask && activeRenderPage && Math.abs(activeRenderPage - curPage) > 2) {
        try { activeRenderTask.cancel(); } catch {}
        activeRenderTask = null;
        activeRenderPage = 0;
      }
    }

    function enqueuePage(num, priority = false) {
      if (!pdfDoc || destroyed || num < 1 || num > pdfDoc.numPages) return;
      if (renderedPages.has(num)) return;
      if (!priority && Math.abs(num - curPage) > maxQueueDist) return;
      queuedSet.add(num);
      if (priority) cancelOffscreenRender();
      processRenderQueue();
    }

    function pickNextQueuedPage() {
      let best = 0;
      let bestScore = Infinity;
      for (const p of [...queuedSet]) {
        if (renderedPages.has(p)) {
          queuedSet.delete(p);
          continue;
        }
        const dist = Math.abs(p - curPage);
        if (dist > maxQueueDist) {
          queuedSet.delete(p);
          continue;
        }
        // Prioritaskan halaman aktif, lalu halaman berikutnya (arah baca), lalu sebelumnya
        const score = dist * 10 + (p < curPage ? 1 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = p;
        }
      }
      if (best) queuedSet.delete(best);
      return best;
    }

    async function processRenderQueue() {
      if (queueRunning || destroyed || !pdfDoc) return;
      queueRunning = true;
      const myGen = renderGen;
      try {
        while (queuedSet.size && !destroyed && myGen === renderGen) {
          const num = pickNextQueuedPage();
          if (!num) break;
          if (renderedPages.has(num)) continue;
          const slot = slots[num - 1];
          if (!slot) continue;
          try {
            // Prefetch paralel halaman tetangga di Web Worker selagi halaman aktif dirender
            if (num === curPage) {
              if (num + 1 <= pdfDoc.numPages) prefetchPage(num + 1);
              if (num - 1 >= 1) prefetchPage(num - 1);
            }
            const page = await getCachedPage(num);
            if (destroyed || myGen !== renderGen) break;
            if (Math.abs(num - curPage) > maxQueueDist) continue;
            const vp1 = page.getViewport({ scale: 1 });
            pageDims.set(num, { w: vp1.width, h: vp1.height });
            const cssVp = page.getViewport({ scale });
            slot.style.width = `${Math.floor(cssVp.width)}px`;
            slot.style.height = `${Math.floor(cssVp.height)}px`;

            const rawDpr = window.devicePixelRatio || 1;
            const dprCap = (isAppleTouch || !isDesktopPointer) ? (scale > 1.3 ? 1.75 : 1.5) : 1.75;
            const baseDpr = Math.min(rawDpr, dprCap);
            const maxPixels = isAppleTouch ? 3_500_000 : (isDesktopPointer ? 8_000_000 : 5_000_000);
            const cssArea = Math.max(1, cssVp.width * cssVp.height);
            const dpr = cssArea * baseDpr * baseDpr > maxPixels
              ? Math.max(1, Math.sqrt(maxPixels / cssArea))
              : baseDpr;
            const renderVp = page.getViewport({ scale: scale * dpr });
            const canvas = document.createElement('canvas');
            canvas.className = 'tb-pdf-canvas';
            canvas.width = Math.floor(renderVp.width);
            canvas.height = Math.floor(renderVp.height);
            canvas.style.width = `${Math.floor(cssVp.width)}px`;
            canvas.style.height = `${Math.floor(cssVp.height)}px`;

            // Keep alpha enabled (default) so WebKit/Safari soft-mask compositing never turns transparent pixels black
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            activeRenderPage = num;
            activeRenderTask = page.render({ canvasContext: ctx, viewport: renderVp, background: '#ffffff' });
            await activeRenderTask.promise;
            activeRenderTask = null;
            activeRenderPage = 0;
            if (destroyed || myGen !== renderGen) {
              canvas.width = 0;
              canvas.height = 0;
              break;
            }

            releaseSlotCanvas(slot);
            slot.innerHTML = '';
            slot.appendChild(canvas);
            renderedPages.add(num);
            renderPageHighlights(num);
            evictFarPages();
          } catch (err) {
            activeRenderTask = null;
            activeRenderPage = 0;
            if (err?.name !== 'RenderingCancelledException' && !destroyed && myGen === renderGen) {
              slot.innerHTML = `<div class="tb-page-ph">Gagal memuat halaman ${num}</div>`;
            }
          }
        }
      } finally {
        queueRunning = false;
        if (queuedSet.size && !destroyed) processRenderQueue();
      }
    }

    function updateVisiblePageFromScroll() {
      scrollRaf = 0;
      if (!slots.length || destroyed) return;
      const st = stageEl.scrollTop;
      const delta = st - lastScrollTop;
      lastScrollTop = st;
      if (st < 40) {
        setChromeHidden(false);
      } else if (delta > 16 && st > 72) {
        setChromeHidden(true);
      } else if (delta < -24) {
        setChromeHidden(false);
      }
      if (Math.abs(delta) > 4) flashPagePill();

      const mid = st + stageEl.clientHeight * 0.35;
      let best = curPage;
      let bestDist = Infinity;
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        const top = s.offsetTop;
        const bottom = top + s.offsetHeight;
        if (mid >= top && mid <= bottom) { best = i + 1; break; }
        const dist = Math.abs((top + bottom) / 2 - mid);
        if (dist < bestDist) { bestDist = dist; best = i + 1; }
      }
      if (best !== curPage) {
        curPage = best;
        if (document.activeElement !== pageIn) pageIn.value = String(curPage);
        flashPagePill();
        if (!isPreview) {
          try { localStorage.setItem(storageKey, String(curPage)); } catch {}
        }
      }
      // Ensure current and neighbor pages are queued even if IntersectionObserver lags on fast scroll
      enqueuePage(curPage, true);
      if (curPage + 1 <= slots.length) enqueuePage(curPage + 1);
      if (curPage - 1 >= 1) enqueuePage(curPage - 1);
    }

    const onStageScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateVisiblePageFromScroll);
    };
    stageEl.addEventListener('scroll', onStageScroll, { passive: true });

    function scrollToPage(n, smooth = true) {
      if (!pdfDoc || !slots.length) return;
      const target = Math.max(1, Math.min(pdfDoc.numPages, Math.trunc(Number(n) || 1)));
      curPage = target;
      pageIn.value = String(target);
      if (!isPreview) {
        try { localStorage.setItem(storageKey, String(target)); } catch {}
      }
      const slot = slots[target - 1];
      if (slot) {
        const destTop = target === 1 ? 0 : Math.max(0, slot.offsetTop - 60);
        stageEl.scrollTo({ top: destTop, behavior: smooth ? 'smooth' : 'auto' });
        lastScrollTop = destTop;
        if (target === 1) setChromeHidden(false);
        flashPagePill();
        enqueuePage(target, true);
        if (target + 1 <= slots.length) enqueuePage(target + 1);
      }
    }

    function rebuildScale() {
      if (!pdfDoc || !slots.length) return;
      const keepPage = curPage;
      renderGen++;
      try { activeRenderTask?.cancel(); } catch {}
      activeRenderTask = null;
      activeRenderPage = 0;
      queuedSet.clear();
      renderedPages.clear();
      if (zoomMode === 'fit') scale = computeFitScale();
      for (let i = 0; i < slots.length; i++) {
        releaseSlotCanvas(slots[i]);
        sizeSlot(slots[i], i + 1);
        slots[i].innerHTML = `<div class="tb-page-ph">Halaman ${i + 1}…</div>`;
      }
      scrollToPage(keepPage, false);
      enqueuePage(keepPage, true);
      if (keepPage + 1 <= slots.length) enqueuePage(keepPage + 1);
      if (keepPage - 1 >= 1) enqueuePage(keepPage - 1);
    }

    function adjustZoom(delta) {
      zoomMode = 'manual';
      scale = Math.max(0.5, Math.min(3.0, Number((scale + delta).toFixed(2))));
      rebuildScale();
    }

    // ── In-PDF Word Search (Cari Kata) with exact highlight overlays ────────
    function renderPageHighlights(pageNum) {
      const slot = slots[pageNum - 1];
      if (!slot) return;
      const prev = slot.querySelector('.tb-hl-layer');
      if (prev) prev.remove();
      const list = searchMatchesByPage.get(pageNum);
      if (!list || !list.length) return;
      const hlLayer = document.createElement('div');
      hlLayer.className = 'tb-hl-layer';
      for (const m of list) {
        const isActive = m.idx === activeMatchIdx;
        for (const rc of m.rects) {
          const sp = document.createElement('span');
          sp.className = isActive ? 'tb-hl is-active' : 'tb-hl';
          sp.style.left = `${rc.leftPct.toFixed(3)}%`;
          sp.style.top = `${rc.topPct.toFixed(3)}%`;
          sp.style.width = `${rc.widthPct.toFixed(3)}%`;
          sp.style.height = `${rc.heightPct.toFixed(3)}%`;
          hlLayer.appendChild(sp);
        }
      }
      slot.appendChild(hlLayer);
    }

    function renderAllVisibleHighlights() {
      for (let i = 1; i <= slots.length; i++) {
        renderPageHighlights(i);
      }
    }

    function updateSearchCountUi(statusText = '') {
      if (!searchCountEl) return;
      if (statusText) {
        searchCountEl.textContent = statusText;
        return;
      }
      if (!searchIn.value.trim()) {
        searchCountEl.textContent = '';
        return;
      }
      if (!searchMatches.length) {
        searchCountEl.textContent = '0 hasil';
        return;
      }
      searchCountEl.textContent = `${activeMatchIdx + 1} / ${searchMatches.length}`;
    }

    function jumpToMatch(nextIdx, smooth = true) {
      if (!searchMatches.length || !pdfDoc) return;
      const total = searchMatches.length;
      const prevPage = activeMatchIdx >= 0 ? searchMatches[activeMatchIdx]?.page : 0;
      activeMatchIdx = ((nextIdx % total) + total) % total;
      const m = searchMatches[activeMatchIdx];
      updateSearchCountUi();
      if (prevPage && prevPage !== m.page) renderPageHighlights(prevPage);
      renderPageHighlights(m.page);

      curPage = m.page;
      pageIn.value = String(m.page);
      const slot = slots[m.page - 1];
      if (slot) {
        const targetY = slot.offsetTop + (m.topPct / 100) * slot.offsetHeight - stageEl.clientHeight * 0.36;
        const targetX = slot.offsetLeft + (m.leftPct / 100) * slot.offsetWidth - stageEl.clientWidth * 0.35;
        const destTop = Math.max(0, targetY);
        const destLeft = Math.max(0, Math.min(stageEl.scrollWidth - stageEl.clientWidth, targetX));
        stageEl.scrollTo({ top: destTop, left: destLeft, behavior: smooth ? 'smooth' : 'auto' });
        lastScrollTop = destTop;
        flashPagePill();
        enqueuePage(m.page, true);
        if (m.page + 1 <= slots.length) enqueuePage(m.page + 1);
      }
    }

    async function getPageTextIndex(num) {
      if (pageTextCache.has(num)) return pageTextCache.get(num);
      const page = await pdfDoc.getPage(num);
      const vp1 = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();
      const pw = Math.max(1, vp1.width);
      const ph = Math.max(1, vp1.height);
      const utilTransform = pdfjsLibRef?.Util?.transform;
      const items = [];
      let text = '';
      let prevY = null;
      for (const it of (tc.items || [])) {
        const raw = String(it.str || '');
        if (!raw) continue;
        const m = utilTransform
          ? utilTransform(vp1.transform, it.transform)
          : [it.transform[0], it.transform[1], it.transform[2], it.transform[3], it.transform[4], ph - it.transform[5]];
        const tx = m[4];
        const ty = m[5];
        const fontH = Math.max(6, Math.hypot(m[2], m[3]) || Math.abs(m[0]) || 12);
        const w = Math.max(1, Number(it.width) || (fontH * raw.length * 0.52));
        if (text.length > 0) {
          const needSpace = prevY !== null && Math.abs(ty - prevY) > fontH * 0.45;
          if (needSpace && !/\s$/.test(text) && !/^\s/.test(raw)) text += ' ';
        }
        const start = text.length;
        text += raw;
        const end = text.length;
        items.push({ str: raw, start, end, tx, ty, fontH, w });
        prevY = ty;
      }
      const entry = { text, lower: text.toLowerCase(), items, pw, ph };
      pageTextCache.set(num, entry);
      return entry;
    }

    let lastSearchedQuery = '';
    async function runSearch(rawQuery) {
      const mySearchGen = ++searchGen;
      const q = String(rawQuery || '').trim().toLowerCase();
      lastSearchedQuery = q;
      searchMatches = [];
      searchMatchesByPage = new Map();
      activeMatchIdx = -1;
      if (!q || !pdfDoc) {
        renderAllVisibleHighlights();
        updateSearchCountUi();
        return;
      }
      updateSearchCountUi('Mencari…');
      let totalChars = 0;
      const qLen = q.length;
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        if (destroyed || mySearchGen !== searchGen) return;
        let idxEntry;
        try {
          idxEntry = await getPageTextIndex(p);
        } catch {
          continue;
        }
        if (destroyed || mySearchGen !== searchGen) return;
        totalChars += idxEntry.text.length;
        if (!idxEntry.lower.includes(q)) continue;
        const pageList = [];
        let pos = 0;
        while ((pos = idxEntry.lower.indexOf(q, pos)) !== -1) {
          const mEnd = pos + qLen;
          const rects = [];
          let minTop = 100;
          let minLeft = 100;
          for (const it of idxEntry.items) {
            if (it.end <= pos) continue;
            if (it.start >= mEnd) break;
            const len = Math.max(1, it.str.length);
            const f0 = Math.max(0, (pos - it.start) / len);
            const f1 = Math.min(1, (mEnd - it.start) / len);
            const leftPct = Math.max(0, ((it.tx + it.w * f0) / idxEntry.pw) * 100);
            const topPct = Math.max(0, ((it.ty - it.fontH * 0.9) / idxEntry.ph) * 100);
            const widthPct = Math.max(0.8, ((it.w * (f1 - f0)) / idxEntry.pw) * 100);
            const heightPct = Math.max(1.0, ((it.fontH * 1.18) / idxEntry.ph) * 100);
            if (topPct < minTop) minTop = topPct;
            if (leftPct < minLeft) minLeft = leftPct;
            rects.push({ leftPct, topPct, widthPct, heightPct });
          }
          if (rects.length) {
            const matchObj = {
              idx: searchMatches.length,
              page: p,
              topPct: minTop,
              leftPct: minLeft,
              rects
            };
            searchMatches.push(matchObj);
            pageList.push(matchObj);
          }
          pos = pos + Math.max(1, qLen);
        }
        if (pageList.length) {
          searchMatchesByPage.set(p, pageList);
        }
        if (p % 6 === 0) {
          await new Promise(r => setTimeout(r, 0));
        }
      }
      if (destroyed || mySearchGen !== searchGen) return;
      renderAllVisibleHighlights();
      if (!searchMatches.length) {
        updateSearchCountUi(totalChars === 0 ? 'PDF scan' : '0 hasil');
        if (totalChars === 0) {
          toast('PDF ini berupa gambar/scan sehingga teks tidak dapat dicari.', true);
        }
        return;
      }
      const nearest = searchMatches.findIndex(m => m.page >= curPage);
      jumpToMatch(nearest >= 0 ? nearest : 0, true);
    }

    function openSearchBar() {
      if (destroyed) return;
      setChromeHidden(false);
      searchBarEl.hidden = false;
      searchToggleBtn?.classList.add('is-active');
      setTimeout(() => {
        if (!destroyed) {
          searchIn.focus();
          try { searchIn.select(); } catch {}
        }
      }, 20);
    }

    function closeSearchBar() {
      if (destroyed) return;
      clearTimeout(searchTimer);
      searchGen++;
      lastSearchedQuery = '';
      searchBarEl.hidden = true;
      searchToggleBtn?.classList.remove('is-active');
      searchIn.value = '';
      searchMatches = [];
      searchMatchesByPage = new Map();
      activeMatchIdx = -1;
      updateSearchCountUi();
      renderAllVisibleHighlights();
    }

    searchIn.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const val = searchIn.value;
      if (!val.trim()) {
        runSearch('');
        return;
      }
      searchTimer = setTimeout(() => runSearch(val), 220);
    });
    searchIn.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(searchTimer);
        const q = searchIn.value.trim().toLowerCase();
        if (!q) {
          runSearch('');
        } else if (q !== lastSearchedQuery) {
          runSearch(searchIn.value);
        } else if (searchMatches.length) {
          jumpToMatch(activeMatchIdx + (e.shiftKey ? -1 : 1), true);
        }
      }
    });

    layer.addEventListener('contextmenu', blockEvent);
    layer.addEventListener('dragstart', blockEvent);
    layer.addEventListener('copy', blockEvent);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('beforeprint', onBeforePrint);
    document.addEventListener('visibilitychange', onVisibility);
    resumeBtn.addEventListener('click', () => hidePrivacyShield(true));
    shieldEl.addEventListener('click', () => { if (!shieldManualLock) hidePrivacyShield(false); });

    function cleanupReader() {
      destroyed = true;
      renderGen++;
      searchGen++;
      clearTimeout(shieldTimer);
      clearTimeout(pillTimer);
      clearTimeout(searchTimer);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      try { io?.disconnect(); } catch {}
      slots.forEach(releaseSlotCanvas);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('beforeprint', onBeforePrint);
      document.removeEventListener('visibilitychange', onVisibility);
      try { activeRenderTask?.cancel(); } catch {}
      activeRenderTask = null;
      activeRenderPage = 0;
      for (const p of [...pageProxyCache.keys()]) releasePageProxy(p);
      try { pdfDoc?.destroy(); } catch {}
    }
    S.readerCleanup = cleanupReader;

    function doClose() {
      closeReader();
    }

    layer.addEventListener('click', async e => {
      if (e.target.closest('[data-tbr-close]')) { doClose(); return; }
      if (e.target.closest('[data-tbr-search-toggle]')) {
        if (searchBarEl.hidden) openSearchBar();
        else closeSearchBar();
        return;
      }
      if (e.target.closest('[data-tbr-search-close]')) { closeSearchBar(); return; }
      if (e.target.closest('[data-tbr-search-prev]')) { jumpToMatch(activeMatchIdx - 1, true); return; }
      if (e.target.closest('[data-tbr-search-next]')) { jumpToMatch(activeMatchIdx + 1, true); return; }
      const buyBtn = e.target.closest('[data-tbr-buy]');
      if (buyBtn) {
        doClose();
        await startCheckout({ itemType: 'book', textbookId: book.id });
        return;
      }
      if (e.target.closest('[data-tbr-see-plans]')) {
        doClose();
        openLibraryModal('books');
        return;
      }
      if (e.target.closest('[data-tbr-prev]')) { scrollToPage(curPage - 1, true); return; }
      if (e.target.closest('[data-tbr-next]')) { scrollToPage(curPage + 1, true); return; }
      if (e.target.closest('[data-tbr-fit]')) { zoomMode = 'fit'; rebuildScale(); return; }
      const zBtn = e.target.closest('[data-tbr-zoom]');
      if (zBtn) { adjustZoom(Number(zBtn.dataset.tbrZoom || 0)); return; }
      if (e.target.closest('[data-tbr-theme]')) {
        layer.classList.remove('theme-sepia', 'theme-night');
        themeIdx = (themeIdx + 1) % themes.length;
        if (themes[themeIdx].cls) layer.classList.add(themes[themeIdx].cls);
        themeBtn.textContent = themes[themeIdx].ico;
      }
    });

    pageIn.addEventListener('change', () => scrollToPage(pageIn.value, true));

    try {
      const pdfjsLib = await loadPdfJs();
      if (destroyed) return;
      pdfjsLibRef = pdfjsLib;
      const knownBytes = Number(isPreview ? book.previewSizeBytes : book.pdfSizeBytes) || 0;
      const fileUrl = `/api/textbooks/${encodeURIComponent(book.id)}/${isPreview ? 'preview' : 'file'}${knownBytes > 0 ? `?s=${knownBytes}` : ''}`;
      const rangeChunkSize = knownBytes > 0 && knownBytes <= 2 * 1024 * 1024 ? 262144 : 524288;
      const loadingTask = pdfjsLib.getDocument({
        url: fileUrl,
        withCredentials: true,
        disableRange: false,
        disableStream: true,
        disableAutoFetch: true,
        rangeChunkSize,
        isEvalSupported: false
      });
      loadingTask.onProgress = prog => {
        if (destroyed || !loadingMsgEl || !prog) return;
        const loaded = Number(prog.loaded) || 0;
        const total = Number(prog.total) || knownBytes;
        if (loaded > 0 && total > 0 && loaded <= total) {
          const pct = Math.min(99, Math.round((loaded / total) * 100));
          loadingMsgEl.textContent = `${isPreview ? 'Memuat preview' : 'Memuat textbook'}… ${pct}%`;
        } else if (loaded > 0) {
          loadingMsgEl.textContent = `${isPreview ? 'Memuat preview' : 'Memuat textbook'}… ${fmtBytes(loaded)}`;
        }
      };
      pdfDoc = await loadingTask.promise;
      if (destroyed) { try { pdfDoc.destroy(); } catch {} return; }

      curPage = Math.max(1, Math.min(pdfDoc.numPages, savedPage));
      const initialPage = await getCachedPage(curPage);
      if (destroyed) return;
      const vp1 = initialPage.getViewport({ scale: 1 });
      baseW = vp1.width || 612;
      baseH = vp1.height || 792;
      pageDims.set(curPage, { w: baseW, h: baseH });
      scale = computeFitScale();

      totalEl.textContent = `/ ${pdfDoc.numPages}`;
      pageIn.max = String(pdfDoc.numPages);

      const frag = document.createDocumentFragment();
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const slot = document.createElement('div');
        slot.className = 'tb-page-slot';
        slot.dataset.page = String(i);
        sizeSlot(slot, i);
        slot.innerHTML = `<div class="tb-page-ph">Halaman ${i}…</div>`;
        slots.push(slot);
        frag.appendChild(slot);
      }

      if (canBuyFromPreview) {
        const endCta = document.createElement('div');
        endCta.className = 'tb-preview-end-cta';
        endCta.innerHTML = `
          <strong>🔒 Akhir Halaman Preview</strong>
          <p>Suka dengan isi <b>${esc(book.title)}</b>? Beli akses full sekarang untuk membuka seluruh halaman.</p>
          <div class="tb-preview-end-acts">
            <button type="button" class="tb-act tb-main tb-sm" data-tbr-buy><span class="tb-nowrap">🔓 Beli Full ${esc(fmtRp(book.priceIdr))}</span></button>
            <button type="button" class="tb-r-btn" data-tbr-see-plans><span class="tb-nowrap">✨ Paket Semua Textbook</span></button>
          </div>
        `;
        frag.appendChild(endCta);
      }

      pagesCol.innerHTML = '';
      pagesCol.appendChild(frag);
      loadingEl.hidden = true;
      pagesCol.hidden = false;

      if (typeof IntersectionObserver === 'function') {
        io = new IntersectionObserver(entries => {
          for (const ent of entries) {
            if (ent.isIntersecting) {
              const p = Number(ent.target.dataset.page || 0);
              if (p) enqueuePage(p);
            }
          }
        }, { root: stageEl, rootMargin: '500px 0px' });
        slots.forEach(s => io.observe(s));
      }

      scrollToPage(curPage, false);
      enqueuePage(curPage, true);
      if (curPage + 1 <= pdfDoc.numPages) enqueuePage(curPage + 1);
      if (curPage - 1 >= 1) enqueuePage(curPage - 1);
    } catch (err) {
      if (destroyed) return;
      loadingEl.innerHTML = `<div class="tb-reader-err">
        <b>Gagal membuka ${isPreview ? 'preview' : 'textbook'}</b>
        <p>${esc(err?.message || 'Pastikan file PDF valid dan tersedia.')}</p>
        <button type="button" class="tb-act tb-main" data-tbr-close>Kembali</button>
      </div>`;
    }
  }

  // ── Library Modal (Editorial Clean Catalog + Compact Plans + Orders) ─────

  async function openLibraryModal(initialView = 'books', opts = {}) {
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu untuk membuka Perpustakaan Textbook.', true);
      return;
    }
    loadPdfJs().catch(() => {});
    closeModal();
    S.libView = initialView;
    S.activeBlock = String(opts.blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (S.activeBlock) {
      S.activeCat = 'all';
      S.searchQuery = '';
    }

    const layer = document.createElement('div');
    layer.className = 'tb-modal-layer';
    layer.innerHTML = `
      <div class="tb-modal-card" role="dialog" aria-modal="true" aria-label="Perpustakaan Textbook">
        <div class="tb-modal-head">
          <div class="tb-modal-head-title">
            <h3 data-tb-modal-title>${S.activeBlock ? `Ebook · BLOK ${esc(S.activeBlock)}` : 'Textbook'}</h3>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-head-btn" data-tb-toggle-view><span class="tb-nowrap">🧾 Riwayat</span></button>
            ${isAdmin() ? '<button type="button" class="tb-head-btn" data-tb-open-admin><span class="tb-nowrap">⚙️ Kelola</span></button>' : ''}
            <button type="button" class="tb-close-btn" data-tb-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-modal-body" data-tb-body>
          <div class="tb-loading-box">Memuat koleksi textbook…</div>
        </div>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const bodyEl = layer.querySelector('[data-tb-body]');
    const titleEl = layer.querySelector('[data-tb-modal-title]');
    const toggleViewBtn = layer.querySelector('[data-tb-toggle-view]');

    function renderBooksView() {
      toggleViewBtn.innerHTML = '<span class="tb-nowrap">🧾 Riwayat</span>';
      if (titleEl) titleEl.textContent = S.activeBlock ? `Ebook · BLOK ${S.activeBlock}` : 'Textbook';
      const acc = S.access;
      const accessHtml = acc.hasAllAccess
        ? `<div class="tb-access-strip">
            <div>
              <strong>✨ Akses Penuh Aktif</strong>
              <small>${acc.isAdmin ? 'Mode Admin · Semua textbook terbuka' : (acc.isLifetime ? 'Akses Seumur Hidup' : `Aktif sampai ${esc(fmtDate(acc.expiresAt))}`)}</small>
            </div>
            <span class="tb-access-pill">AKTIF ✓</span>
          </div>`
        : (S.plans.length
            ? `<section class="tb-plans-wrap">
                <div class="tb-plans-head">
                  <strong>Buka Semua Textbook</strong>
                  <small>${S.payment.provider === 'qris_manual' ? 'Bayar lewat QRIS · Semua e-wallet &amp; m-banking' : `Bayar otomatis via ${esc(S.payment.providerLabel || 'Mayar.id')}`}</small>
                </div>
                <div class="tb-plans-strip">
                  ${S.plans.map(pl => `
                    <article class="tb-plan-tile ${pl.badge ? 'featured' : ''}">
                      <div class="tb-plan-top">
                        <span class="tb-plan-name">${esc(pl.name)}</span>
                        ${pl.badge ? `<span class="tb-plan-badge">${esc(pl.badge)}</span>` : ''}
                      </div>
                      <div class="tb-plan-meta">
                        <span class="tb-plan-price">${esc(fmtRp(pl.priceIdr))}</span>
                        <span class="tb-plan-dur">${esc(fmtDuration(pl.durationDays))}</span>
                      </div>
                      <button type="button" class="tb-act tb-main tb-sm" data-tb-buy-plan="${esc(pl.id)}"><span class="tb-nowrap">Pilih Paket</span></button>
                    </article>
                  `).join('')}
                </div>
              </section>`
            : '');

      const blockFilterHtml = S.activeBlock
        ? `<div class="tb-block-filter-bar">
            <div>
              <strong>📘 Ebook Catatan · BLOK ${esc(S.activeBlock)}</strong>
              <small>Beli satuan catatan blok ini atau buka semua lewat paket langganan</small>
            </div>
            <button type="button" class="tb-act tb-sm" data-tb-clear-block><span class="tb-nowrap">Lihat Semua Textbook</span></button>
          </div>`
        : '';

      const q = S.searchQuery.trim().toLowerCase();
      const filtered = S.textbooks.filter(b => {
        if (S.activeBlock && String(b.blockCode || '').trim().toUpperCase() !== S.activeBlock) return false;
        if (!S.activeBlock && S.activeCat !== 'all' && b.category !== S.activeCat) return false;
        if (q) {
          const hay = `${b.title} ${b.author} ${b.edition} ${b.description} ${b.blockCode || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const booksHtml = filtered.length
        ? `<div class="tb-books-grid">
            ${filtered.map(b => {
              const cover = b.coverUrl
                ? `<img src="${esc(b.coverUrl)}" alt="" loading="lazy">`
                : `<div class="tb-cover-fallback cat-${esc(b.category)}"><span>📖</span><small>${esc(b.blockCode ? `BLOK ${b.blockCode}` : catLabel(b.category))}</small></div>`;
              const statusPill = b.unlocked
                ? `<span class="tb-book-pill open">${b.priceIdr === 0 ? 'Gratis' : 'Terbuka'}</span>`
                : `<span class="tb-book-pill locked">${esc(fmtRp(b.priceIdr))}</span>`;
              const metaBits = [b.blockCode ? `BLOK ${b.blockCode}` : '', b.author, b.edition].filter(Boolean);
              const coverActionAttr = b.unlocked
                ? (b.hasPdf ? ` data-tb-read="${esc(b.id)}"` : '')
                : (b.hasPreview ? ` data-tb-preview="${esc(b.id)}"` : '');
              const cta = b.unlocked
                ? (b.hasPdf
                    ? `<button type="button" class="tb-act tb-main" data-tb-read="${esc(b.id)}"><span class="tb-nowrap">📖 Baca</span></button>`
                    : `<button type="button" class="tb-act" disabled><span class="tb-nowrap">PDF segera</span></button>`)
                : (b.hasPreview
                    ? `<div class="tb-book-cta-row">
                        <button type="button" class="tb-act" data-tb-preview="${esc(b.id)}"><span class="tb-nowrap">👀 Preview</span></button>
                        <button type="button" class="tb-act tb-buy" data-tb-buy-book="${esc(b.id)}"><span class="tb-nowrap">Beli ${esc(fmtRp(b.priceIdr))}</span></button>
                      </div>`
                    : `<button type="button" class="tb-act tb-buy" data-tb-buy-book="${esc(b.id)}"><span class="tb-nowrap">Beli ${esc(fmtRp(b.priceIdr))}</span></button>`);
              return `<article class="tb-book-card">
                <div class="tb-book-cover${coverActionAttr ? ' is-clickable' : ''}"${coverActionAttr}>
                  ${cover}
                  ${statusPill}
                  ${b.badge ? `<span class="tb-book-ribbon">${esc(b.badge)}</span>` : ''}
                </div>
                <div class="tb-book-body">
                  <h4>${esc(b.title)}</h4>
                  ${metaBits.length ? `<div class="tb-book-meta">${esc(metaBits.join(' · '))}</div>` : ''}
                  <div class="tb-book-foot">${cta}</div>
                </div>
              </article>`;
            }).join('')}
          </div>`
        : `<div class="tb-empty">
            ${S.textbooks.length === 0
              ? (isAdmin()
                  ? 'Belum ada textbook. Klik <b>⚙️ Kelola</b> di pojok kanan atas untuk menambahkan buku &amp; upload PDF.'
                  : 'Koleksi textbook sedang disiapkan. Nantikan segera!')
              : (S.activeBlock
                  ? `Belum ada ebook khusus BLOK ${esc(S.activeBlock)}. Klik <b>Lihat Semua Textbook</b> untuk menjelajah koleksi lainnya.`
                  : 'Tidak ada textbook yang cocok dengan pencarian.')}
          </div>`;

      const toolbarHtml = S.activeBlock
        ? ''
        : `<div class="tb-toolbar">
            <div class="tb-search-wrap">
              <span class="tb-search-ico" aria-hidden="true">⌕</span>
              <input type="search" class="tb-search" data-tb-search placeholder="Cari judul, blok, atau penulis…" value="${esc(S.searchQuery)}">
            </div>
            <div class="tb-cats">
              ${CATS.map(c => `<button type="button" class="tb-cat-chip ${S.activeCat === c.id ? 'active' : ''}" data-tb-cat="${c.id}"><span class="tb-nowrap">${c.ico} ${esc(c.label)}</span></button>`).join('')}
            </div>
          </div>`;

      bodyEl.innerHTML = S.activeBlock
        ? `${blockFilterHtml}${booksHtml}${accessHtml}`
        : `${accessHtml}${toolbarHtml}${booksHtml}`;
    }

    async function renderOrdersView() {
      toggleViewBtn.innerHTML = '<span class="tb-nowrap">← Katalog</span>';
      bodyEl.innerHTML = '<div class="tb-loading-box">Memuat riwayat transaksi…</div>';
      try {
        const res = await api('/api/textbooks/orders');
        S.orders = Array.isArray(res.orders) ? res.orders : [];
      } catch (err) {
        bodyEl.innerHTML = `<div class="tb-empty">${esc(err.message)}</div>`;
        return;
      }
      if (!S.orders.length) {
        bodyEl.innerHTML = '<div class="tb-empty">Belum ada transaksi pembelian textbook.</div>';
        return;
      }
      bodyEl.innerHTML = `
        <div class="tb-orders-list">
          ${S.orders.map(o => {
            const isQrisPending = o.status === 'pending' && o.provider === 'qris_manual';
            const st = isQrisPending && o.hasProof
              ? { text: 'Menunggu Verifikasi', cls: 'pending' }
              : statusLabel(o.status);
            return `<div class="tb-order-row">
              <div class="tb-order-info">
                <b>${esc(o.itemTitle)}</b>
                <small>${esc(o.orderId)} · ${esc(fmtRp(o.grossAmount))} · ${esc(fmtDate(o.createdAt))}${o.proofNote ? ` · ${esc(o.proofNote)}` : ''}</small>
              </div>
              <div class="tb-order-acts">
                <span class="tb-st-pill ${st.cls}">${esc(st.text)}</span>
                ${isQrisPending ? `<button type="button" class="tb-act tb-main tb-sm" data-tb-open-qris="${esc(o.orderId)}"><span class="tb-nowrap">${o.hasProof ? 'Ganti Bukti' : 'Bayar QRIS'}</span></button>` : ''}
                ${o.status === 'pending' && !isQrisPending && o.redirectUrl ? `<a class="tb-act tb-main tb-sm" href="${esc(o.redirectUrl)}"><span class="tb-nowrap">Bayar ↗</span></a>` : ''}
                ${o.status === 'pending' && !isQrisPending ? `<button type="button" class="tb-act tb-sm" data-tb-sync-order="${esc(o.orderId)}"><span class="tb-nowrap">Cek Status</span></button>` : ''}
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
      if (e.target.closest('[data-tb-open-admin]')) {
        openAdminModal('books', S.activeBlock ? { prefillBlockCode: S.activeBlock } : {});
        return;
      }
      if (e.target.closest('[data-tb-clear-block]')) {
        S.activeBlock = '';
        renderBooksView();
        return;
      }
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
      const previewBtn = e.target.closest('[data-tb-preview]');
      if (previewBtn) {
        const book = S.textbooks.find(x => x.id === previewBtn.dataset.tbPreview);
        if (book) openReaderModal(book, { preview: true });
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
          syncBtn.innerHTML = '<span class="tb-nowrap">Cek Status</span>';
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

  // ── Admin CMS Modal (Clean Workspace with Collapsible Forms) ─────────────

  async function openAdminModal(initialTab = 'books', opts = {}) {
    if (!isAdmin()) { toast('Khusus Admin.', true); return; }
    closeModal();
    S.adminTab = initialTab;
    S.editingBookId = null;
    S.editingPlanId = null;
    S.prefillBlockCode = String(opts.prefillBlockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    S.showBookForm = Boolean(S.prefillBlockCode);
    S.showPlanForm = false;
    S.showGrantForm = false;

    const layer = document.createElement('div');
    layer.className = 'tb-modal-layer';
    layer.innerHTML = `
      <div class="tb-modal-card" role="dialog" aria-modal="true" aria-label="Kelola Textbook">
        <div class="tb-modal-head">
          <div class="tb-modal-head-title">
            <h3>Kelola Textbook</h3>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-head-btn" data-tba-preview><span class="tb-nowrap">👀 Katalog</span></button>
            <button type="button" class="tb-close-btn" data-tba-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-admin-tabs">
          <button type="button" class="tb-cat-chip" data-tba-tab="books"><span class="tb-nowrap">📚 Buku</span></button>
          <button type="button" class="tb-cat-chip" data-tba-tab="plans"><span class="tb-nowrap">💳 Paket</span></button>
          <button type="button" class="tb-cat-chip" data-tba-tab="access"><span class="tb-nowrap">🔑 Pesanan &amp; Akses</span></button>
        </div>
        <div class="tb-modal-body" data-tba-body>
          <div class="tb-loading-box">Memuat data admin…</div>
        </div>
        <input type="file" accept="application/pdf,.pdf" data-tba-pdf-input hidden>
        <input type="file" accept="application/pdf,.pdf" data-tba-preview-input hidden>
        <input type="file" accept="image/jpeg,image/png,image/webp" data-tba-cover-input hidden>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const bodyEl = layer.querySelector('[data-tba-body]');
    const pdfInput = layer.querySelector('[data-tba-pdf-input]');
    const previewInput = layer.querySelector('[data-tba-preview-input]');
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
      const formOpen = S.showBookForm || Boolean(editing) || books.length === 0;
      const selectedBlock = editing ? (editing.blockCode || '') : (S.prefillBlockCode || '');
      const selectedCat = editing ? editing.category : (S.prefillBlockCode ? 'catatan_blok' : 'catatan_blok');
      const titlePlaceholder = selectedBlock
        ? `Contoh: Ebook Catatan Blok ${selectedBlock}`
        : 'Contoh: Catatan Blok Kardiologi / Guyton Fisiologi';

      const formHtml = formOpen ? `
        <form class="tb-form" data-tba-book-form>
          <div class="tb-form-head">
            <div class="tb-form-title">${editing ? 'Edit Textbook / Ebook' : (selectedBlock ? `Tambah Ebook BLOK ${esc(selectedBlock)}` : 'Tambah Textbook / Ebook Baru')}</div>
            ${books.length > 0 ? '<button type="button" class="tb-act tb-sm" data-tba-close-book-form><span class="tb-nowrap">Tutup</span></button>' : ''}
          </div>
          <div class="tb-form-grid">
            <label class="tb-field full">
              <span>Judul Textbook / Ebook *</span>
              <input name="title" required maxlength="140" placeholder="${esc(titlePlaceholder)}" value="${esc(editing?.title || '')}">
            </label>
            <label class="tb-field">
              <span>Tautkan ke Halaman BLOK (opsional)</span>
              <select name="blockCode">
                <option value="">— Textbook Umum (semua blok) —</option>
                ${BLOCK_CODES.map(bc => `<option value="${esc(bc)}" ${selectedBlock === bc ? 'selected' : ''}>📘 BLOK ${esc(bc)}</option>`).join('')}
              </select>
            </label>
            <label class="tb-field">
              <span>Kategori</span>
              <select name="category">
                ${CATS.filter(c => c.id !== 'all').map(c => `<option value="${c.id}" ${selectedCat === c.id ? 'selected' : ''}>${c.ico} ${esc(c.label)}</option>`).join('')}
              </select>
            </label>
            <label class="tb-field">
              <span>Harga Satuan (Rp · 0 = Gratis)</span>
              <input name="priceIdr" type="number" min="0" step="1000" value="${esc(editing ? editing.priceIdr : 25000)}">
            </label>
            <label class="tb-field">
              <span>Penulis / Penyusun</span>
              <input name="author" maxlength="120" placeholder="Tim CLINED / John E. Hall" value="${esc(editing?.author || '')}">
            </label>
            <label class="tb-field">
              <span>Edisi / Tahun</span>
              <input name="edition" maxlength="40" placeholder="Edisi 2026" value="${esc(editing?.edition || '')}">
            </label>
            <label class="tb-field">
              <span>Badge (opsional)</span>
              <input name="badge" maxlength="32" placeholder="Wajib Blok / Populer" value="${esc(editing?.badge || '')}">
            </label>
            <label class="tb-field">
              <span>Urutan Tampil</span>
              <input name="sortOrder" type="number" value="${esc(editing ? editing.sortOrder : 0)}">
            </label>
            <label class="tb-field full">
              <span>Deskripsi Singkat</span>
              <textarea name="description" rows="2" maxlength="500" placeholder="Ringkasan isi catatan / textbook…">${esc(editing?.description || '')}</textarea>
            </label>
            <label class="tb-check-row full">
              <input type="checkbox" name="active" ${editing ? (editing.active ? 'checked' : '') : 'checked'}>
              <span>Tampilkan di katalog mahasiswa &amp; halaman BLOK</span>
            </label>
          </div>
          <div class="tb-form-acts">
            <button type="submit" class="tb-act tb-main tb-sm"><span class="tb-nowrap">💾 ${editing ? 'Simpan Perubahan' : 'Simpan Ebook'}</span></button>
          </div>
        </form>
      ` : '';

      bodyEl.innerHTML = `
        <div class="tb-section-bar">
          <div>
            <b>Daftar Textbook &amp; Ebook (${books.length})</b>
            <small>Tautkan ke BLOK agar tombol EBOOK CATATAN BLOK otomatis muncul di dalam blok</small>
          </div>
          ${!formOpen ? '<button type="button" class="tb-act tb-main tb-sm" data-tba-new-book><span class="tb-nowrap">＋ Tambah Buku</span></button>' : ''}
        </div>
        ${formHtml}
        <div class="tb-admin-list">
          ${books.length ? books.map(b => `
            <div class="tb-admin-row ${b.active ? '' : 'is-off'}">
              <div class="tb-admin-thumb">
                ${b.coverUrl ? `<img src="${esc(b.coverUrl)}" alt="">` : '<span>📖</span>'}
              </div>
              <div class="tb-admin-info">
                <b>${esc(b.title)} ${b.blockCode ? `<span class="tb-block-tag">BLOK ${esc(b.blockCode)}</span>` : ''}</b>
                <small>${esc(fmtRp(b.priceIdr))} · ${esc(catLabel(b.category))} · ${b.hasPdf ? `✅ PDF ${esc(fmtBytes(b.pdfSizeBytes))}` : '⚠️ Belum ada PDF'}${b.hasPreview ? ` · 👀 Preview ${esc(fmtBytes(b.previewSizeBytes))}` : ''} · 👁 ${b.views || 0}${b.active ? '' : ' · Nonaktif'}</small>
                <div class="tb-upload-prog" data-tba-prog="${esc(b.id)}" hidden></div>
              </div>
              <div class="tb-admin-acts">
                <button type="button" class="tb-act tb-main tb-sm" data-tba-up-pdf="${esc(b.id)}"><span class="tb-nowrap">📄 ${b.hasPdf ? 'PDF' : 'Upload'}</span></button>
                <button type="button" class="tb-act tb-sm" data-tba-up-preview="${esc(b.id)}"><span class="tb-nowrap">👀 ${b.hasPreview ? 'Preview' : '+ Preview'}</span></button>
                <button type="button" class="tb-act tb-sm" data-tba-up-cover="${esc(b.id)}"><span class="tb-nowrap">🖼️ Sampul</span></button>
                ${b.hasPdf ? `<button type="button" class="tb-act tb-sm" data-tba-read-book="${esc(b.id)}"><span class="tb-nowrap">Baca</span></button>` : ''}
                <button type="button" class="tb-act tb-sm" data-tba-edit-book="${esc(b.id)}" aria-label="Edit">✏️</button>
                <button type="button" class="tb-act tb-danger tb-sm" data-tba-del-book="${esc(b.id)}" aria-label="Hapus">🗑️</button>
              </div>
            </div>
          `).join('') : ''}
        </div>
      `;
    }

    function renderPlansTab() {
      const plans = S.adminData?.plans || [];
      const editing = S.editingPlanId ? plans.find(p => p.id === S.editingPlanId) : null;
      const formOpen = S.showPlanForm || Boolean(editing) || plans.length === 0;

      const formHtml = formOpen ? `
        <form class="tb-form" data-tba-plan-form>
          <div class="tb-form-head">
            <div class="tb-form-title">${editing ? 'Edit Paket Langganan' : 'Tambah Paket Baru'}</div>
            ${plans.length > 0 ? '<button type="button" class="tb-act tb-sm" data-tba-close-plan-form><span class="tb-nowrap">Tutup</span></button>' : ''}
          </div>
          <div class="tb-form-grid">
            <label class="tb-field">
              <span>Nama Paket *</span>
              <input name="name" required maxlength="80" placeholder="Akses 1 Bulan" value="${esc(editing?.name || '')}">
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
              <input name="badge" maxlength="32" placeholder="Paling Hemat" value="${esc(editing?.badge || '')}">
            </label>
            <label class="tb-field full">
              <span>Keterangan Singkat</span>
              <input name="subtitle" maxlength="180" placeholder="Baca seluruh koleksi textbook…" value="${esc(editing?.subtitle || '')}">
            </label>
            <label class="tb-check-row full">
              <input type="checkbox" name="active" ${editing ? (editing.active ? 'checked' : '') : 'checked'}>
              <span>Paket aktif</span>
            </label>
          </div>
          <div class="tb-form-acts">
            <button type="submit" class="tb-act tb-main tb-sm"><span class="tb-nowrap">💾 Simpan Paket</span></button>
          </div>
        </form>
      ` : '';

      bodyEl.innerHTML = `
        <div class="tb-section-bar">
          <div>
            <b>Paket All-Access (${plans.length})</b>
            <small>Membuka seluruh koleksi textbook sekaligus</small>
          </div>
          ${!formOpen ? '<button type="button" class="tb-act tb-main tb-sm" data-tba-new-plan><span class="tb-nowrap">＋ Tambah Paket</span></button>' : ''}
        </div>
        ${formHtml}
        <div class="tb-admin-list">
          ${plans.map(p => `
            <div class="tb-admin-row ${p.active ? '' : 'is-off'}">
              <div class="tb-admin-info">
                <b>${esc(p.name)} ${p.badge ? `<span class="tb-tag-mini">${esc(p.badge)}</span>` : ''}</b>
                <small>${esc(fmtRp(p.priceIdr))} · ${esc(fmtDuration(p.durationDays))}${p.active ? '' : ' · Nonaktif'}</small>
              </div>
              <div class="tb-admin-acts">
                <button type="button" class="tb-act tb-sm" data-tba-edit-plan="${esc(p.id)}"><span class="tb-nowrap">✏️ Edit</span></button>
                <button type="button" class="tb-act tb-danger tb-sm" data-tba-del-plan="${esc(p.id)}">🗑️</button>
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
        ? '✅ QRIS CLINED Aktif (Verifikasi Admin)'
        : (!pay.configured
            ? `⚠️ ${pay.providerLabel} belum dikonfigurasi di .env`
            : `✅ ${pay.providerLabel} ${pay.mode === 'production' ? 'Production' : 'Sandbox'} Aktif`);
      const hookHtml = isQris
        ? 'Pembeli scan QRIS <b>CLINED - BOOK &amp; STATIONERY</b> &amp; upload bukti bayar. Nanti cukup isi <code>MAYAR_API_KEY</code> di <code>.env</code> untuk beralih ke Mayar.id.'
        : `Webhook URL: <code>${esc(webhookFull)}</code>`;

      const pendingCount = orders.filter(o => o.status === 'pending').length;

      const grantFormHtml = S.showGrantForm ? `
        <form class="tb-form" data-tba-grant-form>
          <div class="tb-form-head">
            <div class="tb-form-title">Kasih Akses Manual</div>
            <button type="button" class="tb-act tb-sm" data-tba-close-grant-form><span class="tb-nowrap">Tutup</span></button>
          </div>
          <div class="tb-form-grid">
            <label class="tb-field full">
              <span>Cari Username / Email Pengguna *</span>
              <input name="userIdentifier" required autocomplete="off" placeholder="Ketik username atau email…" data-tba-user-q>
              <div class="tb-user-suggest" data-tba-user-suggest hidden></div>
            </label>
            <label class="tb-field">
              <span>Jenis Akses</span>
              <select name="scope" data-tba-grant-scope>
                <option value="all">✨ Semua Textbook</option>
                <option value="book">📖 Satu Textbook</option>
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
              <input name="note" maxlength="180" placeholder="Promo / Tim / Transfer">
            </label>
          </div>
          <div class="tb-form-acts">
            <button type="submit" class="tb-act tb-main tb-sm"><span class="tb-nowrap">✓ Aktifkan Akses</span></button>
          </div>
        </form>
      ` : '';

      bodyEl.innerHTML = `
        <div class="tb-mt-card ${pay.configured ? 'ok' : 'warn'}">
          <strong>${esc(payLabel)}</strong>
          <small>${hookHtml}</small>
        </div>

        <div class="tb-section-bar">
          <div>
            <b>Pesanan &amp; Bukti Bayar (${orders.length}${pendingCount ? ` · ${pendingCount} pending` : ''})</b>
            <small>Cek bukti transfer lalu klik Setujui untuk membuka akses</small>
          </div>
        </div>
        <div class="tb-admin-list">
          ${orders.length ? orders.map(o => {
            const isQrisOrd = o.provider === 'qris_manual';
            const st = (o.status === 'pending' && isQrisOrd && o.hasProof)
              ? { text: 'Bukti Masuk', cls: 'pending' }
              : statusLabel(o.status);
            const pLabel = isQrisOrd ? 'QRIS' : (o.provider === 'midtrans' ? 'Midtrans' : 'Mayar.id');
            return `<div class="tb-admin-row">
              <div class="tb-admin-info">
                <b>${esc(o.itemTitle)} · ${esc(fmtRp(o.grossAmount))}</b>
                <small>@${esc(o.userUsername || '?')} · ${esc(pLabel)} · ${esc(o.orderId)} · ${esc(fmtDate(o.createdAt))}${o.proofNote ? ` · ${esc(o.proofNote)}` : ''}</small>
              </div>
              <div class="tb-admin-acts">
                <span class="tb-st-pill ${st.cls}">${esc(st.text)}</span>
                ${o.proofUrl ? `<button type="button" class="tb-act tb-sm" data-tba-view-proof="${esc(o.proofUrl)}" data-tba-proof-cap="@${esc(o.userUsername || '?')} · ${esc(o.itemTitle)} (${esc(fmtRp(o.grossAmount))})"><span class="tb-nowrap">🖼️ Bukti</span></button>` : ''}
                ${o.status === 'pending' && isQrisOrd ? `<button type="button" class="tb-act tb-main tb-sm" data-tba-approve="${esc(o.orderId)}"><span class="tb-nowrap">✓ Setujui</span></button>` : ''}
                ${o.status === 'pending' && isQrisOrd ? `<button type="button" class="tb-act tb-danger tb-sm" data-tba-reject="${esc(o.orderId)}"><span class="tb-nowrap">Tolak</span></button>` : ''}
                ${o.status === 'pending' && !isQrisOrd ? `<button type="button" class="tb-act tb-sm" data-tba-sync="${esc(o.orderId)}"><span class="tb-nowrap">🔄 Sync</span></button>` : ''}
              </div>
            </div>`;
          }).join('') : '<div class="tb-empty">Belum ada pesanan pembayaran.</div>'}
        </div>

        <div class="tb-section-bar">
          <div>
            <b>Akses Pengguna (${grants.length})</b>
            <small>Pengguna yang bisa membuka textbook berbayar</small>
          </div>
          ${!S.showGrantForm ? '<button type="button" class="tb-act tb-sm" data-tba-new-grant><span class="tb-nowrap">＋ Kasih Akses</span></button>' : ''}
        </div>
        ${grantFormHtml}
        <div class="tb-admin-list">
          ${grants.length ? grants.map(g => {
            const isRevoked = Boolean(g.revokedAt);
            const isExpired = !isRevoked && g.expiresAt && new Date(g.expiresAt).getTime() <= Date.now();
            const target = g.scope === 'all' ? 'Semua Textbook' : (g.textbookTitle || 'Buku');
            const expTxt = g.expiresAt ? `s.d. ${fmtDate(g.expiresAt)}` : 'Seumur Hidup';
            const srcLabel = g.source === 'qris_manual' ? 'QRIS' : (g.source === 'mayar' ? 'Mayar.id' : (g.source === 'midtrans' ? 'Midtrans' : 'Manual'));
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
                      : `<button type="button" class="tb-act tb-danger tb-sm" data-tba-revoke="${esc(g.id)}"><span class="tb-nowrap">Cabut</span></button>`)}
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

    previewInput.addEventListener('change', async () => {
      const file = previewInput.files?.[0];
      const bid = uploadTargetBookId;
      previewInput.value = '';
      if (!file || !bid) return;
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        toast('Pilih file preview berformat .pdf (mis. 3 halaman sampel)', true);
        return;
      }
      const progEl = layer.querySelector(`[data-tba-prog="${CSS.escape(bid)}"]`);
      if (progEl) { progEl.hidden = false; progEl.textContent = 'Mengunggah Preview 0%…'; }
      try {
        await uploadBinaryWithProgress(`/api/admin/textbooks/${encodeURIComponent(bid)}/preview`, file, pct => {
          if (progEl) progEl.textContent = `Mengunggah Preview ${pct}%…`;
        });
        toast('PDF Preview berhasil diunggah!');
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
        const uploadFile = await compressImageForUpload(file, { maxSide: 1200, quality: 0.84 });
        await uploadBinaryWithProgress(`/api/admin/textbooks/${encodeURIComponent(bid)}/cover`, uploadFile);
        toast('Sampul buku diperbarui!');
        await refreshAdmin();
      } catch (err) {
        toast(err.message, true);
      }
    });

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
            blockCode: fd.get('blockCode') || '',
            priceIdr: Number(fd.get('priceIdr') || 0),
            pageCount: 0,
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
            toast('Ebook ditambahkan! Sekarang klik 📄 Upload untuk unggah PDF.');
          }
          S.prefillBlockCode = '';
          S.showBookForm = false;
          await refreshAdmin();
        } else if (form.matches('[data-tba-plan-form]')) {
          const fd = new FormData(form);
          const payload = {
            name: fd.get('name'),
            subtitle: fd.get('subtitle'),
            priceIdr: Number(fd.get('priceIdr') || 0),
            durationDays: Number(fd.get('durationDays') || 0),
            badge: fd.get('badge'),
            sortOrder: 0,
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
          S.showPlanForm = false;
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
          S.showGrantForm = false;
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
      if (tabBtn) { S.adminTab = tabBtn.dataset.tbaTab || 'books'; renderAdminTab(); return; }
      if (e.target.closest('[data-tba-new-book]')) { S.editingBookId = null; S.showBookForm = true; renderBooksTab(); return; }
      if (e.target.closest('[data-tba-close-book-form]')) { S.editingBookId = null; S.showBookForm = false; renderBooksTab(); return; }
      if (e.target.closest('[data-tba-new-plan]')) { S.editingPlanId = null; S.showPlanForm = true; renderPlansTab(); return; }
      if (e.target.closest('[data-tba-close-plan-form]')) { S.editingPlanId = null; S.showPlanForm = false; renderPlansTab(); return; }
      if (e.target.closest('[data-tba-new-grant]')) { S.showGrantForm = true; renderAccessTab(); return; }
      if (e.target.closest('[data-tba-close-grant-form]')) { S.showGrantForm = false; renderAccessTab(); return; }

      const upPdf = e.target.closest('[data-tba-up-pdf]');
      if (upPdf) { uploadTargetBookId = upPdf.dataset.tbaUpPdf; pdfInput.click(); return; }
      const upPrev = e.target.closest('[data-tba-up-preview]');
      if (upPrev) { uploadTargetBookId = upPrev.dataset.tbaUpPreview; previewInput.click(); return; }
      const upCov = e.target.closest('[data-tba-up-cover]');
      if (upCov) { uploadTargetBookId = upCov.dataset.tbaUpCover; coverInput.click(); return; }
      const readB = e.target.closest('[data-tba-read-book]');
      if (readB) {
        const b = (S.adminData?.textbooks || []).find(x => x.id === readB.dataset.tbaReadBook);
        if (b) openReaderModal(b);
        return;
      }
      const editB = e.target.closest('[data-tba-edit-book]');
      if (editB) { S.editingBookId = editB.dataset.tbaEditBook; S.showBookForm = true; renderBooksTab(); return; }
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
      if (editP) { S.editingPlanId = editP.dataset.tbaEditPlan; S.showPlanForm = true; renderPlansTab(); return; }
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

  // ── Return from Gateway Checkout (?tb_order=...) ──────────────────────────

  async function handleGatewayReturn() {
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
    const blkBtn = e.target.closest('[data-open-block-ebook]');
    if (blkBtn) {
      openForBlock(blkBtn.dataset.openBlockEbook);
      return;
    }
    if (e.target.closest('#homeTextbookBanner, #textbooksMenuBtn, [data-open-textbooks]')) {
      openLibraryModal('books');
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !S.readerEl && S.modalEl) closeModal();
  });

  window.addEventListener('clined:view-change', e => {
    const pageId = e?.detail;
    if (pageId && BLOCK_PAGE_MAP[pageId]) {
      renderBlockEbookBanner(pageId);
      if (!S.catalogLoaded && currentUser()) loadCatalog(false);
    }
  });

  window.addEventListener('clined:auth-ready', () => {
    loadCatalog(true).then(() => {
      refreshActiveBlockBanner();
      handleGatewayReturn();
    });
  });

  window.addEventListener('clined:auth-logout', () => {
    closeReader();
    closeModal();
    document.querySelectorAll('.tb-qris-layer, .tb-proof-layer').forEach(el => el.remove());
    S.catalogLoaded = false;
    S.textbooks = [];
    S.access = { hasAllAccess: false, isLifetime: false, expiresAt: null, unlockedBookIds: [], isAdmin: false };
    updateHomeBanner();
  });

  if (document.readyState === 'complete') {
    refreshActiveBlockBanner();
    setTimeout(() => loadCatalog(false).then(() => handleGatewayReturn()), 600);
  } else {
    window.addEventListener('load', () => {
      refreshActiveBlockBanner();
      setTimeout(() => loadCatalog(false).then(() => handleGatewayReturn()), 600);
    }, { once: true });
  }

  window.CLINED_TEXTBOOKS = {
    openLibrary: openLibraryModal,
    openForBlock,
    openAdmin: openAdminModal,
    reload: () => loadCatalog(true)
  };
})();
