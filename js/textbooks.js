/* CLINED — Perpustakaan Textbook Berbayar (Editorial Clean UI + QRIS / Mayar / Midtrans + PDF.js Watermark) */
(() => {
  'use strict';

  const CATS = [
    { id: 'all', label: 'Semua', ico: '✨' },
    { id: 'catatan_blok', label: 'Catatan Blok', ico: '📝' },
    { id: 'flashcard_blok', label: 'Flashcard Blok', ico: '🃏' }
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
    prefillCategory: '',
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
    const ebookCount = S.textbooks.filter(b => isEbookProduct(b)).length;
    const fcCount = S.textbooks.filter(b => isFlashcardProduct(b) || b.hasDeck).length;
    const summaryBits = [];
    if (ebookCount) summaryBits.push(`${ebookCount} Ebook`);
    if (fcCount) summaryBits.push(`${fcCount} Flashcard`);
    const summaryText = summaryBits.join(' · ') || 'Ebook PDF & Flashcard';
    if (S.access?.hasAllAccess) {
      if (pill) {
        pill.textContent = S.access.isAdmin ? 'Kelola' : 'Aktif';
        pill.classList.add('is-active');
      }
      if (sub) {
        sub.textContent = S.access.isAdmin
          ? `${summaryText} · Kelola katalog & pesanan`
          : (S.access.isLifetime
              ? `${summaryText} terbuka · Seumur Hidup`
              : `${summaryText} terbuka · s.d. ${fmtDate(S.access.expiresAt)}`);
      }
    } else {
      if (pill) {
        pill.textContent = 'SHOP';
        pill.classList.remove('is-active');
      }
      if (sub) {
        sub.textContent = S.textbooks.length > 0
          ? `${summaryText} · Pilih Ebook atau Flashcard`
          : 'Pilih Ebook PDF atau Flashcard kedokteran · Baca & latihan di web';
      }
    }
    refreshActiveBlockBanner();
  }

  function isFlashcardProduct(b) {
    return Boolean(b && (b.category === 'flashcard_blok' || (b.hasDeck && !b.hasPdf)));
  }

  function isEbookProduct(b) {
    return Boolean(b && (!isFlashcardProduct(b) || b.hasPdf));
  }

  function matchesShopTab(b, tab) {
    if (!b) return false;
    if (tab === 'flashcard') return isFlashcardProduct(b) || Boolean(b.hasDeck);
    return isEbookProduct(b);
  }

  function booksForBlock(blockCode, { onlyFlashcards = false, onlyEbooks = false } = {}) {
    const norm = String(blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!norm) return [];
    return S.textbooks.filter(b => {
      if (String(b.blockCode || '').trim().toUpperCase() !== norm) return false;
      if (onlyFlashcards) return matchesShopTab(b, 'flashcard');
      if (onlyEbooks) return matchesShopTab(b, 'ebook');
      return true;
    });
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
    const ebookList = list.filter(b => isEbookProduct(b));
    const fcList = list.filter(b => isFlashcardProduct(b) || b.hasDeck);
    const unlockedList = list.filter(b => b.unlocked);
    const lockedList = list.filter(b => !b.unlocked);
    let headingText = `EBOOK CATATAN BLOK ${blockCode}`;
    let iconChar = '🛍️';
    if (ebookList.length > 0 && fcList.length > 0) {
      headingText = `SHOP BLOK ${blockCode}`;
    } else if (fcList.length > 0 && ebookList.length === 0) {
      headingText = `FLASHCARD BLOK ${blockCode}`;
      iconChar = '🃏';
    }

    let subText = 'Buka Shop · Pilih Ebook atau Flashcard';
    let pillText = 'SHOP';
    let isUnlocked = false;

    if (list.length === 1) {
      const b = list[0];
      const isFc = isFlashcardProduct(b);
      if (b.unlocked) {
        isUnlocked = true;
        subText = isFc
          ? `${b.title} · ${b.deckCardCount ? `${b.deckCardCount} kartu · ` : ''}Ketuk untuk latihan`
          : `${b.title} · ${b.hasPdf ? 'Ketuk untuk baca langsung' : 'PDF segera tersedia'}`;
        pillText = isFc ? 'LATIHAN ✓' : 'BACA ✓';
      } else {
        subText = isFc
          ? `${b.title} · ${b.deckPreviewCount > 0 ? `Coba ${b.deckPreviewCount} kartu gratis` : 'Beli akses latihan di web'}`
          : `${b.title} · ${b.hasPreview ? 'Bisa preview dulu sebelum beli' : 'Beli akses baca di web'}`;
        pillText = b.priceIdr > 0 ? fmtRp(b.priceIdr) : 'BELI';
      }
    } else if (list.length > 1) {
      const parts = [];
      if (ebookList.length) parts.push(`${ebookList.length} Ebook`);
      if (fcList.length) parts.push(`${fcList.length} Flashcard`);
      const summary = parts.join(' & ') || `${list.length} Item`;
      if (lockedList.length === 0) {
        isUnlocked = true;
        subText = `${summary} terbuka · Ketuk untuk buka`;
        pillText = 'BUKA ✓';
      } else {
        const minPrice = Math.min(...lockedList.map(b => b.priceIdr).filter(p => p > 0));
        const anyPreview = lockedList.some(b => b.hasPreview || (b.hasDeck && b.deckPreviewCount > 0));
        subText = `${summary}${anyPreview ? ' · Bisa preview' : ''}${Number.isFinite(minPrice) ? ` · Mulai ${fmtRp(minPrice)}` : ''}`;
        pillText = unlockedList.length ? `${unlockedList.length}/${list.length} BUKA` : 'SHOP';
      }
    } else if (isAdmin()) {
      subText = 'Belum ada produk blok ini · Ketuk untuk tambah di Shop';
      pillText = '+ TAMBAH';
    }

    host.innerHTML = `
      <button type="button" class="block-ebook-banner ${isUnlocked ? 'is-unlocked' : ''}" data-open-block-ebook="${esc(blockCode)}" aria-label="Buka ${esc(headingText)}">
        <span class="home-tb-lead">
          <span class="home-tb-ico" aria-hidden="true">${iconChar}</span>
          <span class="home-tb-txt">
            <b>${esc(headingText)}</b>
            <small>${esc(subText)}</small>
          </span>
        </span>
        <span class="home-tb-pill ${isUnlocked ? 'is-active' : ''}">${esc(pillText)}</span>
      </button>
    `;
  }

  function renderUpiPaidFlashcards() {
    const upiPage = document.getElementById('upiPage');
    if (!upiPage) return;
    const fcDecks = S.textbooks.filter(b => matchesShopTab(b, 'flashcard'));
    let host = upiPage.querySelector('[data-upi-paid-fc-host]');
    if (!fcDecks.length && !isAdmin()) {
      if (host) host.remove();
      return;
    }
    if (!host) {
      host = document.createElement('div');
      host.className = 'block-ebook-section tb-upi-fc-banner-wrap';
      host.setAttribute('data-upi-paid-fc-host', '1');
      const selector = upiPage.querySelector('.upi-block-selector');
      if (selector && selector.parentElement === upiPage) upiPage.insertBefore(host, selector);
      else upiPage.appendChild(host);
    }
    const unlockedCount = fcDecks.filter(d => d.unlocked).length;
    const allOpen = fcDecks.length > 0 && unlockedCount === fcDecks.length;
    const totalCards = fcDecks.reduce((sum, d) => sum + (Number(d.deckCardCount) || 0), 0);
    const subText = fcDecks.length
      ? `${fcDecks.length} Deck Active Recall${totalCards ? ` (${totalCards} kartu)` : ''} · Buka tab Flashcard di Shop`
      : 'Belum ada deck flashcard berbayar · Tambah di Shop';
    const pillText = allOpen ? 'LATIHAN ✓' : (fcDecks.length ? 'BUKA SHOP' : '+ TAMBAH');
    host.innerHTML = `
      <button type="button" class="block-ebook-banner block-fc-banner ${allOpen ? 'is-unlocked' : ''}" data-open-shop-flashcards aria-label="Buka Flashcard Blok di Shop">
        <span class="home-tb-lead">
          <span class="home-tb-ico" aria-hidden="true">🃏</span>
          <span class="home-tb-txt">
            <b>SHOP · FLASHCARD PER BLOK</b>
            <small>${esc(subText)}</small>
          </span>
        </span>
        <span class="home-tb-pill ${allOpen ? 'is-active' : ''}">${esc(pillText)}</span>
      </button>
    `;
  }

  function refreshActiveBlockBanner() {
    const active = document.querySelector('.view.active');
    if (active && BLOCK_PAGE_MAP[active.id]) {
      renderBlockEbookBanner(active.id);
    }
    renderUpiPaidFlashcards();
  }

  async function openForBlock(blockCode) {
    const norm = String(blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu untuk membuka Shop.', true);
      return;
    }
    loadPdfJs().catch(() => {});
    if (!S.catalogLoaded) await loadCatalog(true);
    const list = booksForBlock(norm);
    if (list.length === 1 && list[0].unlocked) {
      if (isFlashcardProduct(list[0]) && list[0].hasDeck) {
        openFlashcardModal(list[0]);
        return;
      }
      if (list[0].hasPdf) {
        openReaderModal(list[0]);
        return;
      }
    }
    if (list.length === 0 && isAdmin()) {
      openAdminModal('books', { prefillBlockCode: norm, prefillCategory: 'catatan_blok' });
      return;
    }
    const hasEbook = list.some(b => isEbookProduct(b));
    const hasFc = list.some(b => matchesShopTab(b, 'flashcard'));
    openLibraryModal('books', {
      blockCode: list.length > 0 ? norm : '',
      category: (!hasEbook && hasFc) ? 'flashcard_blok' : 'all'
    });
  }

  async function openFlashcardsForBlock(blockCode) {
    const norm = String(blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu untuk membuka Shop.', true);
      return;
    }
    if (!S.catalogLoaded) await loadCatalog(true);
    const list = booksForBlock(norm, { onlyFlashcards: true });
    if (list.length === 1 && list[0].unlocked && list[0].hasDeck) {
      openFlashcardModal(list[0]);
      return;
    }
    if (list.length === 0 && isAdmin()) {
      openAdminModal('books', { prefillBlockCode: norm, prefillCategory: 'flashcard_blok' });
      return;
    }
    openLibraryModal('books', { blockCode: list.length > 0 ? norm : '', category: 'flashcard_blok' });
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
    S.refreshModalView = null;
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
          orderId: res.orderId || '',
          itemType: res.itemType || itemType,
          planId: res.planId || planId || '',
          textbookId: res.textbookId || textbookId || '',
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
    if (!order || (!order.orderId && !order.itemType)) return;
    const isExistingOrder = Boolean(order.orderId);
    const qris = order.qris || {
      imageUrl: S.payment.qrisImageUrl || '/assets/qris-clined.png',
      merchantName: S.payment.merchantName || 'CLINED - BOOK & STATIONERY',
      nmid: S.payment.nmid || 'ID1026662031123',
      whatsappNumber: S.payment.whatsappNumber || ''
    };
    const u = currentUser() || {};
    const buildWaHref = oid => {
      if (!qris.whatsappNumber) return '';
      const ref = oid ? ` Kode pesanan: ${oid},` : '';
      const waText = encodeURIComponent(`Halo Admin CLINED, saya sudah bayar QRIS untuk ${order.itemTitle} (${fmtRp(order.grossAmount)}).${ref} akun: @${u.username || ''}.`);
      return `https://wa.me/${encodeURIComponent(qris.whatsappNumber)}?text=${waText}`;
    };
    const waHref = buildWaHref(order.orderId);

    const overlay = document.createElement('div');
    overlay.className = 'tb-modal-layer tb-qris-layer';
    overlay.innerHTML = `
      <div class="tb-modal-card tb-qris-card" role="dialog" aria-modal="true" aria-label="Pembayaran QRIS CLINED">
        <div class="tb-modal-head">
          <div class="tb-modal-head-lead">
            <span class="tb-modal-ico is-sky" aria-hidden="true">💳</span>
            <div class="tb-modal-head-title">
              <h3>Bayar via QRIS</h3>
              <small>${esc(qris.merchantName || 'CLINED - BOOK & STATIONERY')}</small>
            </div>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-close-btn" data-tbq-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-modal-body">
          <div class="tb-qris-summary">
            <div>
              <small data-tbq-order-ref>${esc(isExistingOrder ? order.orderId : 'Scan QRIS lalu lampirkan bukti bayar')}</small>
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
              ${waHref ? `<a class="tb-act tb-sm" data-tbq-wa href="${esc(waHref)}" target="_blank" rel="noopener noreferrer"><span class="tb-nowrap">💬 Chat WA</span></a>` : ''}
            </div>
            <small class="tb-qris-hint">Scan pakai GoPay, OVO, DANA, ShopeePay, BCA, Livin&apos;, BRImo, atau m-banking apa saja sesuai nominal di atas.</small>
          </div>

          <form class="tb-form" data-tbq-form>
            <div class="tb-form-head">
              <div class="tb-form-title">Konfirmasi Bukti Bayar</div>
              <span class="tb-req-badge">Wajib</span>
            </div>
            <label class="tb-upload-drop" data-tbq-drop>
              <span data-tbq-file-lbl>📸 Pilih Screenshot Bukti Bayar (JPG/PNG/WebP) *</span>
              <input type="file" name="proof" accept="image/jpeg,image/png,image/webp" required hidden data-tbq-file>
            </label>
            <div class="tb-proof-preview" data-tbq-preview hidden>
              <img alt="Preview bukti pembayaran" data-tbq-preview-img>
              <button type="button" class="tb-act tb-sm" data-tbq-change-file><span class="tb-nowrap">Ganti Foto</span></button>
            </div>
            <label class="tb-field full">
              <span>Catatan (opsional, misal nama pengirim / bank)</span>
              <input type="text" name="note" maxlength="180" placeholder="Contoh: BCA a.n. Budi" value="${esc(order.proofNote || '')}">
            </label>
            <small class="tb-req-hint" data-tbq-req-hint>⚠️ Lampirkan screenshot bukti pembayaran terlebih dahulu sebelum mengirim pesanan.</small>
            <div class="tb-qris-status" data-tbq-status hidden></div>
            <button type="submit" class="tb-act tb-main" data-tbq-submit disabled><span class="tb-nowrap">✓ ${isExistingOrder ? 'Kirim Bukti Pembayaran' : 'Kirim Bukti &amp; Pesan'}</span></button>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    let previewObjUrl = null;
    function clearPreviewUrl() {
      if (previewObjUrl) {
        try { URL.revokeObjectURL(previewObjUrl); } catch {}
        previewObjUrl = null;
      }
    }

    function closeQris() {
      clearPreviewUrl();
      overlay.remove();
      if (!S.modalEl && !S.readerEl) document.body.style.overflow = '';
    }

    const fileIn = overlay.querySelector('[data-tbq-file]');
    const dropEl = overlay.querySelector('[data-tbq-drop]');
    const fileLbl = overlay.querySelector('[data-tbq-file-lbl]');
    const previewWrap = overlay.querySelector('[data-tbq-preview]');
    const previewImg = overlay.querySelector('[data-tbq-preview-img]');
    const reqHint = overlay.querySelector('[data-tbq-req-hint]');
    const subBtn = overlay.querySelector('[data-tbq-submit]');
    const stBox = overlay.querySelector('[data-tbq-status]');
    const orderRefEl = overlay.querySelector('[data-tbq-order-ref]');
    const waLinkEl = overlay.querySelector('[data-tbq-wa]');
    let submitted = false;

    function resetFileUi() {
      clearPreviewUrl();
      if (dropEl) dropEl.classList.remove('has-file');
      if (fileLbl) fileLbl.textContent = '📸 Pilih Screenshot Bukti Bayar (JPG/PNG/WebP) *';
      if (previewWrap) previewWrap.hidden = true;
      if (previewImg) previewImg.removeAttribute('src');
      if (reqHint) reqHint.hidden = false;
      if (subBtn && !submitted) subBtn.disabled = true;
    }

    overlay.addEventListener('click', e => {
      if (e.target === overlay || e.target.closest('[data-tbq-close]')) { closeQris(); return; }
      if (e.target.closest('[data-tbq-change-file]')) { fileIn?.click(); return; }
      const copyBtn = e.target.closest('[data-tbq-copy]');
      if (copyBtn) {
        const val = copyBtn.dataset.tbqCopy || '';
        navigator.clipboard?.writeText(val).then(() => toast('Nominal disalin: ' + fmtRp(val))).catch(() => toast(fmtRp(val)));
      }
    });

    fileIn.addEventListener('change', () => {
      const f = fileIn.files?.[0];
      if (!f) { resetFileUi(); return; }
      const okType = /^image\/(jpeg|jpg|png|webp)$/i.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name || '');
      if (!okType) {
        fileIn.value = '';
        resetFileUi();
        toast('Bukti pembayaran harus berupa gambar JPG, PNG, atau WebP.', true);
        return;
      }
      if (f.size > 10 * 1024 * 1024) {
        fileIn.value = '';
        resetFileUi();
        toast('Ukuran gambar maksimal 10 MB.', true);
        return;
      }
      clearPreviewUrl();
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        previewObjUrl = URL.createObjectURL(f);
        if (previewImg) previewImg.src = previewObjUrl;
        if (previewWrap) previewWrap.hidden = false;
      }
      if (dropEl) dropEl.classList.add('has-file');
      if (fileLbl) fileLbl.textContent = `✅ ${f.name} (${fmtBytes(f.size)})`;
      if (reqHint) reqHint.hidden = true;
      if (subBtn && !submitted) subBtn.disabled = false;
    });

    const form = overlay.querySelector('[data-tbq-form]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (submitted) return;
      const file = fileIn?.files?.[0];
      if (!file) {
        toast('Wajib lampirkan screenshot bukti pembayaran terlebih dahulu.', true);
        if (subBtn) subBtn.disabled = true;
        return;
      }
      const noteVal = String(form.querySelector('[name="note"]')?.value || '').trim();
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = 'Mengunggah bukti…'; }
      try {
        const uploadFile = await compressImageForUpload(file, { maxSide: 1600, quality: 0.82 });
        let url;
        if (order.orderId) {
          url = `/api/textbooks/orders/${encodeURIComponent(order.orderId)}/proof${noteVal ? `?note=${encodeURIComponent(noteVal)}` : ''}`;
        } else {
          const qs = new URLSearchParams({ itemType: order.itemType || 'book' });
          if (order.planId) qs.set('planId', order.planId);
          if (order.textbookId) qs.set('textbookId', order.textbookId);
          if (noteVal) qs.set('note', noteVal);
          url = `/api/textbooks/qris/submit?${qs.toString()}`;
        }
        const res = await uploadBinaryWithProgress(url, uploadFile);
        const createdOrderId = res?.order?.orderId || order.orderId || '';
        submitted = true;
        if (createdOrderId) {
          order.orderId = createdOrderId;
          if (orderRefEl) orderRefEl.textContent = createdOrderId;
          if (waLinkEl) waLinkEl.href = buildWaHref(createdOrderId);
        }
        toast(res.message || 'Bukti pembayaran terkirim & akses langsung terbuka!');
        if (stBox) {
          stBox.hidden = false;
          stBox.innerHTML = res.unlocked
            ? `🎉 <b>Bukti pembayaran terkirim &amp; akses langsung terbuka!</b>${createdOrderId ? ` Kode: <code>${esc(createdOrderId)}</code>.` : ''} Kamu sudah bisa langsung membuka ebook/flashcard sekarang. Admin akan tetap melakukan crosscheck bukti transfermu.`
            : `⏳ <b>Pesanan &amp; bukti pembayaran terkirim!</b>${createdOrderId ? ` Kode: <code>${esc(createdOrderId)}</code>.` : ''} Admin akan memverifikasi dan mengaktifkan akses kamu segera. Cek status di tab <b>Riwayat</b>.`;
        }
        if (subBtn) subBtn.textContent = res.unlocked ? '✓ Terkirim & Terbuka' : '✓ Bukti Terkirim';
        if (res.unlocked) {
          loadCatalog(true).then(() => {
            if (typeof S.refreshModalView === 'function') {
              try { S.refreshModalView(); } catch {}
            }
          }).catch(() => {});
        }
      } catch (err) {
        toast(err.message, true);
        if (subBtn) {
          subBtn.disabled = !fileIn?.files?.[0];
          subBtn.innerHTML = `<span class="tb-nowrap">✓ ${isExistingOrder ? 'Kirim Bukti Pembayaran' : 'Kirim Bukti &amp; Pesan'}</span>`;
        }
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

  // ── PDF Link & Smart Daftar Isi (TOC) Pure Helpers ───────────────────────

  const TOC_STOP_WORDS = new Set([
    'dan', 'atau', 'yang', 'pada', 'dari', 'untuk', 'dengan', 'dalam', 'oleh', 'bagi',
    'the', 'and', 'for', 'with', 'from', 'into', 'over', 'about', 'part', 'bab', 'bagian',
    'materi', 'topik', 'modul', 'kuliah', 'sub', 'sesi', 'chapter', 'section', 'unit'
  ]);

  const TOC_NON_PAGE_PREFIX_RE = /\b(?:bab|chapter|bagian|part|modul|blok|sesi|minggu|pertemuan|kuliah|edisi|tahun|no\.?|nomor|tabel|table|gambar|figure|fig\.?|lampiran|appendix|step|stage|grade|tipe|type|kelas|class|derajat|stadium|fase|phase)\s*$/i;

  function normalizePdfRectToPct(rect, vp1) {
    if (!Array.isArray(rect) || rect.length < 4 || !vp1) return null;
    const pw = Math.max(1, Number(vp1.width) || 612);
    const ph = Math.max(1, Number(vp1.height) || 792);
    let vr;
    if (typeof vp1.convertToViewportRectangle === 'function') {
      vr = vp1.convertToViewportRectangle(rect);
    } else {
      vr = [rect[0], ph - rect[3], rect[2], ph - rect[1]];
    }
    if (!Array.isArray(vr) || vr.length < 4) return null;
    const x0 = Math.min(vr[0], vr[2]);
    const x1 = Math.max(vr[0], vr[2]);
    const y0 = Math.min(vr[1], vr[3]);
    const y1 = Math.max(vr[1], vr[3]);
    if (!Number.isFinite(x0 + x1 + y0 + y1)) return null;
    const leftPct = Math.max(0, Math.min(100, (x0 / pw) * 100));
    const topPct = Math.max(0, Math.min(100, (y0 / ph) * 100));
    const widthPct = Math.max(0.6, Math.min(100 - leftPct, ((x1 - x0) / pw) * 100));
    const heightPct = Math.max(0.9, Math.min(100 - topPct, ((y1 - y0) / ph) * 100));
    if (widthPct <= 0 || heightPct <= 0) return null;
    return { leftPct, topPct, widthPct, heightPct };
  }

  function isTocHeadingText(text) {
    const raw = String(text || '');
    if (!raw.trim()) return false;
    const norm = raw.replace(/\s+/g, ' ').trim();
    if (/\b(?:daftar\s+isi|table\s+of\s+contents|daftar\s+(?:materi|bab|topik|modul|kuliah|bahasan|indeks)|isi\s+(?:buku|ebook|catatan|modul)|indeks\s+(?:lengkap|cepat|materi|halaman|isi|bab)|quick\s+index|index\s+(?:materi|lengkap))\b/i.test(norm)) {
      return true;
    }
    if (/(?:^|\n)\s*contents\s*(?:$|\n)/im.test(raw)) return true;
    // Spaced-out Canva / decorative headings like "D A F T A R   I S I"
    const squashed = norm.toLowerCase().replace(/[^a-z]+/g, '');
    if (
      squashed.includes('daftarisi') ||
      squashed.includes('tableofcontents') ||
      squashed.includes('daftarmateri') ||
      squashed.includes('indekslengkap') ||
      squashed.includes('indekscepat')
    ) {
      return true;
    }
    return false;
  }

  function extractRawTextItems(tcItems, vp1, utilTransform) {
    const pw = Math.max(1, Number(vp1?.width) || 612);
    const ph = Math.max(1, Number(vp1?.height) || 792);
    const rawItems = [];
    for (const it of (tcItems || [])) {
      const str = String(it?.str || '');
      if (!str || !str.trim()) continue;
      const tr = Array.isArray(it.transform) ? it.transform : [12, 0, 0, 12, 0, 0];
      const m = typeof utilTransform === 'function' && vp1?.transform
        ? utilTransform(vp1.transform, tr)
        : [tr[0], tr[1], tr[2], tr[3], tr[4], ph - tr[5]];
      const x = Number(m[4]) || 0;
      const y = Number(m[5]) || 0;
      const rawFontH = Number(it.height) > 0
        ? Number(it.height)
        : (Math.hypot(m[2] || 0, m[3] || 0) || Math.abs(m[0] || 0) || 12);
      const fontH = Math.max(4.5, rawFontH);
      const rawW = Math.max(1, Number(it.width) || (fontH * str.length * 0.5));
      const leadSp = str.length - str.trimStart().length;
      const trailSp = str.length - str.trimEnd().length;
      const charW = rawW / Math.max(1, str.length);
      const x0 = Math.max(0, x + leadSp * charW);
      const x1 = Math.min(pw, Math.max(x0 + 1, x + rawW - trailSp * charW));
      rawItems.push({
        str,
        x0,
        x1,
        y,
        top: Math.max(0, y - fontH * 0.85),
        bottom: Math.min(ph, y + fontH * 0.20),
        fontH
      });
    }
    return { rawItems, pw, ph };
  }

  function groupRawItemsToLines(rawItems, pw, ph) {
    const sorted = [...(rawItems || [])].sort((a, b) => (a.y - b.y) || (a.x0 - b.x0));
    const lines = [];
    for (const item of sorted) {
      let targetLine = null;
      let bestDy = Infinity;
      for (let i = lines.length - 1; i >= Math.max(0, lines.length - 8); i--) {
        const ln = lines[i];
        // Use the smaller font size for baseline clustering so a tall badge never merges two adjacent rows
        const tol = Math.min(ln.fontH, item.fontH) * 0.44;
        const dy = Math.abs(item.y - ln.y);
        if (dy <= tol && dy < bestDy) {
          bestDy = dy;
          targetLine = ln;
        }
      }
      if (!targetLine) {
        lines.push({
          y: item.y,
          top: item.top,
          bottom: item.bottom,
          x0: item.x0,
          x1: item.x1,
          fontH: item.fontH,
          items: [item],
          text: ''
        });
      } else {
        targetLine.items.push(item);
        targetLine.x0 = Math.min(targetLine.x0, item.x0);
        targetLine.x1 = Math.max(targetLine.x1, item.x1);
      }
    }

    for (const ln of lines) {
      ln.items.sort((a, b) => a.x0 - b.x0);
      const textItems = ln.items.filter(it => /[a-zA-Z0-9]/.test(it.str));
      const boundSrc = textItems.length ? textItems : ln.items;
      const fontHs = boundSrc.map(it => it.fontH).sort((a, b) => a - b);
      const medFontH = fontHs[Math.floor(fontHs.length / 2)] || ln.fontH;
      const inliers = boundSrc.filter(it => it.fontH <= medFontH * 1.45);
      const useItems = inliers.length ? inliers : boundSrc;
      ln.fontH = medFontH;
      ln.top = Math.min(...useItems.map(it => it.top));
      ln.bottom = Math.max(...useItems.map(it => it.bottom));

      let txt = '';
      for (let i = 0; i < ln.items.length; i++) {
        const cur = ln.items[i];
        if (i > 0) {
          const prev = ln.items[i - 1];
          const gap = cur.x0 - prev.x1;
          if (gap > Math.min(prev.fontH, cur.fontH) * 0.16 && !/\s$/.test(txt) && !/^\s/.test(cur.str)) {
            txt += ' ';
          }
        }
        txt += cur.str;
      }
      ln.text = txt.replace(/\s+/g, ' ').trim();
    }
    lines.sort((a, b) => a.top - b.top);
    return { lines, pw, ph };
  }

  function groupTextItemsToLines(tcItems, vp1, utilTransform) {
    const { rawItems, pw, ph } = extractRawTextItems(tcItems, vp1, utilTransform);
    return groupRawItemsToLines(rawItems, pw, ph);
  }

  function detectPageNumberColumns(rawItems, pw, ph, numPages) {
    if (!Array.isArray(rawItems) || rawItems.length < 8 || numPages < 2) return [];
    const numCandidates = [];
    for (const it of rawItems) {
      const s = it.str.trim();
      const m = s.match(/^\(?(\d{1,4})\)?$/);
      if (!m) continue;
      const n = parseInt(m[1], 10);
      if (n < 1 || n > numPages) continue;
      if (n >= 1950 && n <= 2099 && numPages < 1000) continue;
      const yFrac = it.y / ph;
      if (yFrac < 0.08 || yFrac > 0.96) continue;
      // Must have alphabetic title text immediately to its left on the same horizontal row
      const hasLeftTitle = rawItems.some(other =>
        other !== it &&
        Math.abs(other.y - it.y) <= Math.max(it.fontH, other.fontH) * 0.65 &&
        other.x1 <= it.x0 + 4 &&
        (it.x0 - other.x0) >= 14 &&
        /[a-zA-Z]{2,}/.test(other.str)
      );
      if (hasLeftTitle) numCandidates.push({ item: it, num: n });
    }
    if (numCandidates.length < 4) return [];

    // Cluster standalone right-aligned page numbers by their right edge x1
    numCandidates.sort((a, b) => a.item.x1 - b.item.x1);
    const tolX = Math.max(10, pw * 0.024);
    const clusters = [];
    for (const c of numCandidates) {
      const last = clusters[clusters.length - 1];
      if (last && Math.abs(c.item.x1 - last.meanX1) <= tolX) {
        last.items.push(c);
        last.sumX1 += c.item.x1;
        last.meanX1 = last.sumX1 / last.items.length;
      } else {
        clusters.push({ items: [c], sumX1: c.item.x1, meanX1: c.item.x1 });
      }
    }

    const validCols = [];
    for (const cl of clusters) {
      cl.items.sort((a, b) => a.item.y - b.item.y);
      // Deduplicate items sharing the exact same Y row
      const uniq = [];
      for (const c of cl.items) {
        if (!uniq.length || Math.abs(c.item.y - uniq[uniq.length - 1].item.y) > c.item.fontH * 0.5) {
          uniq.push(c);
        }
      }
      if (uniq.length < 4) continue;
      let nonDec = 0;
      for (let i = 1; i < uniq.length; i++) {
        if (uniq[i].num >= uniq[i - 1].num) nonDec++;
      }
      const monoRatio = nonDec / Math.max(1, uniq.length - 1);
      if (monoRatio < 0.72) continue;
      validCols.push({
        rightX: cl.meanX1,
        count: uniq.length,
        minY: uniq[0].item.top,
        maxY: uniq[uniq.length - 1].item.bottom
      });
    }

    validCols.sort((a, b) => a.rightX - b.rightX);
    // Reject two clusters that are too close horizontally to be separate columns (< 16% page width apart)
    const separated = [];
    for (const col of validCols) {
      const prev = separated[separated.length - 1];
      if (prev && (col.rightX - prev.rightX) < pw * 0.16) {
        if (col.count > prev.count) separated[separated.length - 1] = col;
      } else {
        separated.push(col);
      }
    }
    return separated;
  }

  function cleanTocTitle(raw) {
    let s = String(raw || '').replace(/\s+/g, ' ').trim();
    s = s.replace(/[\s._·…•\-–—:]+$/g, '').trim();
    s = s.replace(/\s+(?:hal\.?|hlm\.?|halaman|p\.?|pp\.?)$/i, '').trim();
    s = s.replace(/[\s._·…•\-–—:]+$/g, '').trim();
    return s;
  }

  function buildLineSegment(items) {
    let text = '';
    let x0 = Infinity;
    let x1 = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    let fontH = 10;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (i > 0) {
        const prev = items[i - 1];
        const gap = it.x0 - prev.x1;
        if (gap > Math.min(prev.fontH, it.fontH) * 0.16 && !/\s$/.test(text) && !/^\s/.test(it.str)) {
          text += ' ';
        }
      }
      text += it.str;
      if (it.x0 < x0) x0 = it.x0;
      if (it.x1 > x1) x1 = it.x1;
      if (it.top < top) top = it.top;
      if (it.bottom > bottom) bottom = it.bottom;
      if (it.fontH > fontH) fontH = it.fontH;
    }
    return { items, text: text.replace(/\s+/g, ' ').trim(), x0, x1, top, bottom, fontH };
  }

  function splitTwoColumnTocLine(line, pw) {
    if (!line || !line.items || line.items.length < 4) return [line];
    let bestSplit = -1;
    let bestGap = 0;
    for (let i = 1; i < line.items.length - 1; i++) {
      const prev = line.items[i - 1];
      const next = line.items[i];
      const gap = next.x0 - prev.x1;
      if (gap > pw * 0.055 && /\d{1,4}\s*$/.test(prev.str.trim()) && gap > bestGap) {
        const leftText = line.items.slice(0, i).map(x => x.str).join(' ').trim();
        const rightText = line.items.slice(i).map(x => x.str).join(' ').trim();
        if (/[a-zA-Z]{3,}/.test(leftText) && /[a-zA-Z]{3,}/.test(rightText) && /\d{1,4}\s*$/.test(rightText)) {
          bestGap = gap;
          bestSplit = i;
        }
      }
    }
    if (bestSplit > 0) {
      return [
        buildLineSegment(line.items.slice(0, bestSplit)),
        buildLineSegment(line.items.slice(bestSplit))
      ];
    }
    return [line];
  }

  function parseTocSegment(seg, pw, ph, numPages, colOpts = null) {
    if (!seg || !seg.text) return null;
    const text = seg.text;
    const m = text.match(/^(.+?)(?:(\s*[._·…•\-–—]{2,}\s*)|(\s*\(?\s*(?:hal\.?|hlm\.?|halaman|p\.?|pp\.?)\s*)|(\s+))(\d{1,4})(?:\s*[-–—]\s*\d{1,4})?\)?\s*$/i);
    if (!m) return null;
    const rawTitle = m[1];
    const hasLeader = Boolean(m[2]);
    const hasPagePrefix = Boolean(m[3]);
    const pageNum = parseInt(m[5], 10);
    if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > numPages) return null;
    if (pageNum >= 1950 && pageNum <= 2099 && numPages < 1000) return null;

    const title = cleanTocTitle(rawTitle);
    if (title.length < 3 || title.length > 180) return null;
    if (!/[a-zA-Z]{3,}/.test(title)) return null;
    if (/^(?:daftar\s+isi|table\s+of\s+contents|contents|halaman|hal\.?|hlm\.?|page|bab|materi|topik|no\.?)$/i.test(title)) return null;

    // Inspect horizontal gap and column-relative right alignment of the trailing page number
    const items = seg.items || [];
    let gapBeforeNum = 0;
    let numRightX = seg.x1;
    if (items.length >= 2) {
      const last = items[items.length - 1];
      const prev = items[items.length - 2];
      if (/^\(?\d{1,4}\)?$/.test(last.str.trim())) {
        gapBeforeNum = last.x0 - prev.x1;
        numRightX = last.x1;
      }
    }

    const colLeft = colOpts?.colLeft ?? 0;
    const colRight = colOpts?.colRight ?? pw;
    const colWidth = Math.max(1, colRight - colLeft);
    const nearColRight = colOpts?.colRight != null && Math.abs(numRightX - colOpts.colRight) <= Math.max(10, pw * 0.03);
    const relRightFrac = (numRightX - colLeft) / colWidth;
    const strongGap = gapBeforeNum >= Math.max(seg.fontH * 1.25, colWidth * 0.035);
    const rightAlignedNum = nearColRight || (relRightFrac >= (colOpts?.isMultiCol ? 0.78 : 0.62) && items.length >= 2);
    if (!hasLeader && !hasPagePrefix && !strongGap && !rightAlignedNum) {
      return null;
    }
    if (!hasLeader && !hasPagePrefix && !strongGap && !nearColRight && TOC_NON_PAGE_PREFIX_RE.test(title)) {
      return null;
    }

    const padY = Math.min(1.8, Math.max(0.6, seg.fontH * 0.14));
    const boxLeftX = colOpts?.colLeft != null ? Math.min(seg.x0, colOpts.colLeft) : seg.x0;
    const boxRightX = colOpts?.colRight != null ? Math.max(seg.x1, colOpts.colRight) : seg.x1;
    const topPct = Math.max(0, ((seg.top - padY) / ph) * 100);
    const bottomPct = Math.min(100, ((seg.bottom + padY) / ph) * 100);
    const leftPct = Math.max(0, ((boxLeftX - 2) / pw) * 100);
    const rightPct = Math.min(100, ((boxRightX + 2) / pw) * 100);
    return {
      title,
      printedPage: pageNum,
      leftPct,
      topPct,
      widthPct: Math.max(3, rightPct - leftPct),
      heightPct: Math.max(0.85, bottomPct - topPct),
      x0: boxLeftX,
      x1: boxRightX,
      top: seg.top,
      bottom: seg.bottom,
      fontH: seg.fontH,
      hasLeader: hasLeader || hasPagePrefix || strongGap || nearColRight,
      searchOnly: false
    };
  }

  function clampHotspotsNoOverlap(entries) {
    if (!Array.isArray(entries) || entries.length < 2) return entries;
    const byTop = [...entries].sort((a, b) => (a.topPct - b.topPct) || (a.leftPct - b.leftPct));
    for (let i = 0; i < byTop.length; i++) {
      const a = byTop[i];
      const aRight = a.leftPct + a.widthPct;
      for (let j = i + 1; j < byTop.length; j++) {
        const b = byTop[j];
        if (b.topPct >= a.topPct + a.heightPct) break;
        const bRight = b.leftPct + b.widthPct;
        const horizOverlap = Math.min(aRight, bRight) - Math.max(a.leftPct, b.leftPct);
        if (horizOverlap <= 1.2) continue;
        const aBottom = a.topPct + a.heightPct;
        if (aBottom > b.topPct) {
          const mid = (aBottom + b.topPct) / 2;
          const bBottom = b.topPct + b.heightPct;
          a.heightPct = Math.max(0.6, mid - a.topPct);
          b.topPct = mid;
          b.heightPct = Math.max(0.6, bBottom - mid);
        }
      }
    }
    return entries;
  }

  function parseTocLinesFromPage(lines, pw, ph, numPages, { hasHeading = false, isContinuation = false, colOpts = null } = {}) {
    if (!Array.isArray(lines) || !lines.length || numPages < 2) return [];
    const entries = [];
    let pendingLine = null;
    let headingBottom = -1;
    let currentSection = '';

    for (const line of lines) {
      if (isTocHeadingText(line.text)) {
        headingBottom = Math.max(headingBottom, line.bottom);
        pendingLine = null;
        continue;
      }
      const segments = colOpts?.isMultiCol ? [line] : splitTwoColumnTocLine(line, pw);
      if (segments.length > 1) {
        pendingLine = null;
        for (const seg of segments) {
          const parsed = parseTocSegment(seg, pw, ph, numPages, colOpts);
          if (parsed) {
            if (currentSection) parsed.sectionTitle = currentSection;
            entries.push(parsed);
          }
        }
        continue;
      }
      const parsed = parseTocSegment(line, pw, ph, numPages, colOpts);
      if (parsed) {
        // Only merge wrapped previous line when font size, indentation, and tight line spacing match a true line wrap
        const minFontH = Math.min(line.fontH, pendingLine ? pendingLine.fontH : line.fontH);
        const sameFontSize = pendingLine && Math.abs(pendingLine.fontH - line.fontH) <= minFontH * 0.14;
        const tightGap = pendingLine && (line.top - pendingLine.bottom) <= minFontH * 0.65;
        if (pendingLine && sameFontSize && tightGap) {
          const dx = Math.abs(pendingLine.x0 - line.x0);
          const prevClean = cleanTocTitle(pendingLine.text);
          const prevIsSectionHdr = (prevClean === prevClean.toUpperCase() && /[A-Z]{3,}/.test(prevClean) && parsed.title !== parsed.title.toUpperCase())
            || (/^(?:\d{1,2}\.\s+[A-Z]|bagian|part|modul|blok|bonus)\b/i.test(prevClean));
          if (!prevIsSectionHdr && dx <= pw * 0.08 && prevClean.length >= 3 && prevClean.length <= 120 && /[a-zA-Z]{3,}/.test(prevClean) && !/^\d+$/.test(prevClean)) {
            const combined = `${prevClean} ${parsed.title}`.replace(/\s+/g, ' ').trim();
            if (combined.length <= 185) {
              const padY = Math.min(1.8, Math.max(0.6, parsed.fontH * 0.14));
              const newTop = Math.min(pendingLine.top, parsed.top);
              const newBottom = Math.max(pendingLine.bottom, parsed.bottom);
              const newX0 = Math.min(pendingLine.x0, parsed.x0);
              const newX1 = Math.max(pendingLine.x1, parsed.x1);
              parsed.title = combined;
              parsed.top = newTop;
              parsed.bottom = newBottom;
              parsed.x0 = newX0;
              parsed.x1 = newX1;
              parsed.topPct = Math.max(0, ((newTop - padY) / ph) * 100);
              parsed.heightPct = Math.max(0.85, Math.min(100, ((newBottom + padY) / ph) * 100) - parsed.topPct);
              parsed.leftPct = Math.max(0, ((newX0 - 2) / pw) * 100);
              parsed.widthPct = Math.max(3, Math.min(100, ((newX1 + 2) / pw) * 100) - parsed.leftPct);
            }
          }
        }
        if (currentSection) parsed.sectionTitle = currentSection;
        entries.push(parsed);
        pendingLine = null;
      } else {
        const yFrac = line.top / ph;
        const cleanTxt = cleanTocTitle(line.text);
        if (yFrac > 0.06 && yFrac < 0.95 && /[a-zA-Z]{2,}/.test(cleanTxt) && cleanTxt.length <= 120) {
          // Recognize crisp section headers (e.g. "01. IPD", "02. KARDIO", "BONUS & REFERENSI")
          if (/^(?:\d{1,2}\.\s+[A-Z0-9.\s&/-]{2,40}|[A-Z][A-Z0-9\s&/.:-]{3,42})$/.test(cleanTxt) && cleanTxt.length <= 46) {
            currentSection = cleanTxt;
            pendingLine = null;
          } else {
            pendingLine = line;
          }
        } else {
          pendingLine = null;
        }
      }
    }

    // Validate TOC quality based on whether heading was seen
    let accepted = [];
    if (entries.length >= 1 && hasHeading) {
      accepted = entries;
    } else if (entries.length >= 2 && isContinuation) {
      accepted = entries;
    } else if (entries.length >= 4) {
      const strongCount = entries.filter(e => e.hasLeader).length;
      let nonDec = 0;
      for (let i = 1; i < entries.length; i++) {
        if (entries[i].printedPage >= entries[i - 1].printedPage) nonDec++;
      }
      const monoRatio = nonDec / Math.max(1, entries.length - 1);
      if (strongCount >= Math.ceil(entries.length * 0.6) && monoRatio >= 0.7) {
        accepted = entries;
      }
    }

    // Fallback: explicit Daftar Isi heading with topic list WITHOUT page numbers (e.g. Canva template)
    if (!accepted.length && hasHeading && !colOpts?.isMultiCol) {
      const topicLines = [];
      for (const line of lines) {
        if (headingBottom >= 0 && line.top < headingBottom) continue;
        const yFrac = line.top / ph;
        if (yFrac < 0.07 || yFrac > 0.93) continue;
        if (isTocHeadingText(line.text)) continue;
        const cleaned = cleanTocTitle(line.text);
        if (cleaned.length < 4 || cleaned.length > 130) continue;
        if (!/[a-zA-Z]{3,}/.test(cleaned)) continue;
        if (/^(?:halaman|hal\.?|hlm\.?|page|catatan|penulis|editor|edisi|cetakan|isbn|copyright|clined)\b/i.test(cleaned)) continue;
        const padY = Math.min(1.8, Math.max(0.6, line.fontH * 0.14));
        const topPct = Math.max(0, ((line.top - padY) / ph) * 100);
        const bottomPct = Math.min(100, ((line.bottom + padY) / ph) * 100);
        const leftPct = Math.max(0, ((line.x0 - 2) / pw) * 100);
        const rightPct = Math.min(100, ((line.x1 + 2) / pw) * 100);
        topicLines.push({
          title: cleaned,
          printedPage: null,
          leftPct,
          topPct,
          widthPct: Math.max(3, rightPct - leftPct),
          heightPct: Math.max(0.85, bottomPct - topPct),
          x0: line.x0,
          x1: line.x1,
          top: line.top,
          bottom: line.bottom,
          fontH: line.fontH,
          hasLeader: false,
          searchOnly: true
        });
      }
      if (topicLines.length >= 3) {
        accepted = topicLines;
      }
    }

    if (!accepted.length) return [];
    clampHotspotsNoOverlap(accepted);
    const minLeft = Math.min(...accepted.map(e => e.leftPct));
    for (const e of accepted) {
      const indent = e.leftPct - minLeft;
      e.level = colOpts?.isMultiCol ? 0 : (indent > 7.5 ? 2 : (indent > 3.2 ? 1 : 0));
    }
    return accepted;
  }

  function parseLeftBadgeTocCards(rawItems, pw, ph, numPages) {
    if (!Array.isArray(rawItems) || !rawItems.length || numPages < 2) return [];
    const entries = [];

    // 1. Detect left-column "HAL." + page-number card badges (e.g. CLINED Bagian 01..13 + Bonus cards)
    const halLabels = rawItems
      .filter(it => /^hal\.?$/i.test(it.str.trim()) && it.x0 < pw * 0.22 && it.top / ph >= 0.06 && it.bottom / ph <= 0.94)
      .sort((a, b) => a.top - b.top);

    const usedItems = new Set();
    const cards = [];
    for (let i = 0; i < halLabels.length; i++) {
      const hal = halLabels[i];
      const nextHalTop = i + 1 < halLabels.length ? halLabels[i + 1].top - 2 : ph * 0.94;
      const halMidX = (hal.x0 + hal.x1) / 2;
      // Find standalone integer directly beneath the "HAL." label
      const numCand = rawItems
        .filter(it => {
          if (it === hal || usedItems.has(it)) return false;
          const s = it.str.trim();
          if (!/^\d{1,4}$/.test(s)) return false;
          const n = parseInt(s, 10);
          if (n < 1 || n > numPages) return false;
          const midX = (it.x0 + it.x1) / 2;
          return Math.abs(midX - halMidX) <= Math.max(24, pw * 0.045)
            && it.top >= hal.top - 1
            && it.top <= Math.min(nextHalTop, hal.bottom + Math.max(22, hal.fontH * 3.2));
        })
        .sort((a, b) => a.top - b.top)[0];
      if (!numCand) continue;
      usedItems.add(hal);
      usedItems.add(numCand);

      const bandTop = hal.top - Math.max(6, hal.fontH * 0.9);
      const bandBot = Math.min(nextHalTop, numCand.bottom + Math.max(8, numCand.fontH * 0.75));
      const badgeRight = Math.max(hal.x1, numCand.x1);
      const rightItems = rawItems.filter(it =>
        !usedItems.has(it)
        && it.x0 >= badgeRight - 2
        && it.top >= bandTop
        && it.bottom <= bandBot
      );
      if (!rightItems.length) continue;

      const subLines = groupRawItemsToLines(rightItems, pw, ph).lines;
      if (!subLines.length) continue;
      // Pick the primary heading line (largest fontH, excluding trailing "48 Hal" count badges)
      const titleLine = [...subLines]
        .filter(ln => !/^\d+\s*hal\.?$/i.test(ln.text.trim()))
        .sort((a, b) => (b.fontH - a.fontH) || (a.top - b.top))[0];
      if (!titleLine) continue;
      const title = cleanTocTitle(titleLine.text.replace(/\s+\d+\s*hal\.?$/i, ''));
      if (title.length < 3 || !/[a-zA-Z]{2,}/.test(title)) continue;

      const cardLeft = Math.min(hal.x0, numCand.x0) - 6;
      const cardRight = Math.max(...rightItems.map(it => it.x1)) + 6;
      const cardTop = Math.min(hal.top, ...rightItems.map(it => it.top)) - 3;
      const cardBot = Math.max(numCand.bottom, ...rightItems.map(it => it.bottom)) + 3;
      cards.push({
        title,
        printedPage: parseInt(numCand.str.trim(), 10),
        leftPct: Math.max(0, (cardLeft / pw) * 100),
        topPct: Math.max(0, (cardTop / ph) * 100),
        widthPct: Math.max(10, Math.min(100, (cardRight / pw) * 100) - Math.max(0, (cardLeft / pw) * 100)),
        heightPct: Math.max(1.2, Math.min(100, (cardBot / ph) * 100) - Math.max(0, (cardTop / ph) * 100)),
        x0: cardLeft,
        x1: cardRight,
        top: cardTop,
        bottom: cardBot,
        fontH: titleLine.fontH,
        hasLeader: true,
        searchOnly: false
      });
    }

    if (cards.length < 3) return [];

    // 2. Also detect inline top-bar pills like "Preface & Copyright Hal. 2 | Kamus Singkatan (A-Z) Hal. 3-4"
    const firstCardTop = cards[0].top;
    const topBandItems = rawItems.filter(it =>
      !usedItems.has(it)
      && it.top / ph >= 0.05
      && it.bottom <= firstCardTop + 2
    );
    const topLines = groupRawItemsToLines(topBandItems, pw, ph).lines;
    for (const ln of topLines) {
      if (!/\bhal\.?\s*\d{1,4}/i.test(ln.text)) continue;
      // Split line items into chunks ending at each "Hal. N" pill
      let chunk = [];
      for (const it of ln.items) {
        chunk.push(it);
        const joined = chunk.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim();
        const pm = joined.match(/^(.+?)\s+(?:hal\.?|hlm\.?)\s*(\d{1,4})(?:\s*[-–—]\s*\d{1,4})?$/i);
        if (pm) {
          const pNum = parseInt(pm[2], 10);
          const lbl = cleanTocTitle(pm[1]);
          if (pNum >= 1 && pNum <= numPages && lbl.length >= 3 && /[a-zA-Z]{2,}/.test(lbl)) {
            const x0 = Math.min(...chunk.map(x => x.x0)) - 3;
            const x1 = Math.max(...chunk.map(x => x.x1)) + 3;
            const y0 = Math.min(...chunk.map(x => x.top)) - 2;
            const y1 = Math.max(...chunk.map(x => x.bottom)) + 2;
            entries.push({
              title: lbl,
              printedPage: pNum,
              leftPct: Math.max(0, (x0 / pw) * 100),
              topPct: Math.max(0, (y0 / ph) * 100),
              widthPct: Math.max(5, Math.min(100, (x1 / pw) * 100) - Math.max(0, (x0 / pw) * 100)),
              heightPct: Math.max(1.0, Math.min(100, (y1 / ph) * 100) - Math.max(0, (y0 / ph) * 100)),
              x0, x1, top: y0, bottom: y1,
              fontH: ln.fontH,
              hasLeader: true,
              searchOnly: false
            });
          }
          chunk = [];
        }
      }
    }

    entries.push(...cards);
    clampHotspotsNoOverlap(entries);
    for (const e of entries) e.level = 0;
    return entries;
  }

  function parseTocFromTextItems(tcItems, vp1, utilTransform, numPages, { isContinuation = false } = {}) {
    const { rawItems, pw, ph } = extractRawTextItems(tcItems, vp1, utilTransform);
    if (!rawItems.length || numPages < 2) return { entries: [], lines: [], pw, ph, hasHeading: false };

    const fullGrouped = groupRawItemsToLines(rawItems, pw, ph);
    const fullText = fullGrouped.lines.map(l => l.text).join('\n');
    const hasHeading = isTocHeadingText(fullText);

    // Detect 2-column, 3-column, or N-column index layouts BEFORE line grouping!
    const numCols = detectPageNumberColumns(rawItems, pw, ph, numPages);
    if (numCols.length >= 2) {
      const allEntries = [];
      const padGutter = Math.max(4, pw * 0.008);
      for (let c = 0; c < numCols.length; c++) {
        const colRight = numCols[c].rightX;
        const minX = c === 0 ? 0 : (numCols[c - 1].rightX + padGutter);
        const maxX = c === numCols.length - 1 ? pw : (colRight + padGutter);
        const colSpan = Math.max(1, maxX - minX);
        const bodyTopY = Math.max(0, numCols[c].minY - ph * 0.05);
        const colItems = rawItems.filter(it => {
          const midX = (it.x0 + it.x1) / 2;
          const itemW = it.x1 - it.x0;
          return midX >= minX && midX <= maxX && itemW <= colSpan * 1.15 && it.bottom >= bodyTopY;
        });
        if (!colItems.length) continue;
        const colGrouped = groupRawItemsToLines(colItems, pw, ph);
        const colTextLeft = Math.min(...colGrouped.lines.map(l => l.x0));
        const colEntries = parseTocLinesFromPage(colGrouped.lines, pw, ph, numPages, {
          hasHeading: true,
          isContinuation,
          colOpts: { colLeft: colTextLeft, colRight, isMultiCol: true }
        });
        for (const ent of colEntries) {
          ent.columnIndex = c;
          allEntries.push(ent);
        }
      }
      if (allEntries.length >= 4) {
        return { entries: allEntries, lines: fullGrouped.lines, pw, ph, hasHeading: true };
      }
    }

    // Detect left-badge card Daftar Isi layouts ("HAL. N" on the left of each section card)
    if (hasHeading) {
      const cardEntries = parseLeftBadgeTocCards(rawItems, pw, ph, numPages);
      if (cardEntries.length >= 3) {
        return { entries: cardEntries, lines: fullGrouped.lines, pw, ph, hasHeading: true };
      }
    }

    // Single-column (or fallback 2-col inline) path
    const singleColRight = numCols.length === 1 ? numCols[0].rightX : null;
    const singleColLeft = numCols.length === 1
      ? Math.min(...fullGrouped.lines.filter(l => l.top / ph >= 0.08 && l.top / ph <= 0.95).map(l => l.x0))
      : null;
    const entries = parseTocLinesFromPage(fullGrouped.lines, pw, ph, numPages, {
      hasHeading: hasHeading || (numCols.length === 1 && numCols[0].count >= 6),
      isContinuation,
      colOpts: singleColRight != null
        ? { colLeft: Number.isFinite(singleColLeft) ? singleColLeft : 0, colRight: singleColRight, isMultiCol: false }
        : null
    });
    return { entries, lines: fullGrouped.lines, pw, ph, hasHeading };
  }

  function extractTitleKeywords(title) {
    let core = String(title || '').toLowerCase();
    core = core.replace(/^(?:bab\s+[ivxlcdm\d]+|chapter\s+\d+|bagian\s+[ivxlcdm\d]+|materi\s+\d+|topik\s+\d+|modul\s+\d+|pertemuan\s+\d+|sub[\s-]*bab\s+[\d.]+)\s*[:.\-–—]?\s*/i, '');
    core = core.replace(/^(?:[ivxlcdm]{1,5}\.|[a-z]\.|[\d]{1,2}(?:\.[\d]{1,2}){0,3}\.?|[•\-–—*])\s+/i, '');
    const normCore = core.replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
    const words = normCore.split(' ').filter(w => w.length >= 3 && !TOC_STOP_WORDS.has(w));
    return { normCore, words };
  }

  function extractPrintedPageNumber(pageEntry, numPages = 5000) {
    if (!pageEntry || !Array.isArray(pageEntry.items) || !pageEntry.ph) return null;
    const ph = pageEntry.ph;
    const edgeRows = [];
    for (const it of pageEntry.items) {
      const s = String(it.str || '').trim();
      if (!s) continue;
      const yFrac = it.ty / ph;
      const zone = yFrac > 0.88 ? 'bottom' : (yFrac < 0.12 ? 'top' : '');
      if (!zone) continue;
      let row = edgeRows.find(r => r.zone === zone && Math.abs(r.ty - it.ty) <= Math.max(r.fontH, it.fontH) * 0.55);
      if (!row) {
        row = { zone, ty: it.ty, fontH: it.fontH || 10, parts: [] };
        edgeRows.push(row);
      }
      row.parts.push(it);
    }

    // Prefer footer (bottom) page numbers before header (top) page numbers
    edgeRows.sort((a, b) => (a.zone === b.zone ? 0 : (a.zone === 'bottom' ? -1 : 1)));
    for (const row of edgeRows) {
      row.parts.sort((a, b) => a.tx - b.tx);
      const lineTxt = row.parts.map(p => String(p.str || '').trim()).join(' ').replace(/\s+/g, ' ').trim();
      let num = 0;
      let m = lineTxt.match(/^[-–—•|\[\]()\s]*(\d{1,4})[-–—•|\[\]()\s]*$/);
      if (m) num = parseInt(m[1], 10);
      if (!num) {
        m = lineTxt.match(/(?:^|[\s|•·—–-])(?:hal\.?|hlm\.?|halaman|page|p\.?)\s*(\d{1,4})(?:\s*(?:\/|dari|of)\s*\d{1,4})?\s*$/i);
        if (m) num = parseInt(m[1], 10);
      }
      if (!num) {
        m = lineTxt.match(/^(\d{1,4})\s*(?:\/|dari|of)\s*\d{1,4}$/i);
        if (m) num = parseInt(m[1], 10);
      }
      if (!num) {
        m = lineTxt.match(/^(\d{1,4})\s*[|•·—–-]\s*[a-zA-Z]/) || lineTxt.match(/[a-zA-Z0-9]\s*[|•·—–-]\s*(\d{1,4})\s*$/);
        if (m) num = parseInt(m[1], 10);
      }
      if (num >= 1 && num <= numPages && !(num >= 1950 && num <= 2099 && numPages < 1000)) {
        return num;
      }
    }
    return null;
  }

  function findHeadingTopPctOnPage(pageEntry, title) {
    if (!pageEntry || !Array.isArray(pageEntry.items) || !pageEntry.ph) return null;
    const { normCore, words } = extractTitleKeywords(title);
    if (!normCore && !words.length) return null;

    // Group pageEntry.items into quick visual lines to locate the exact heading line
    const lines = [];
    for (const it of pageEntry.items) {
      const s = String(it.str || '').trim();
      if (!s) continue;
      let ln = lines.length ? lines[lines.length - 1] : null;
      if (!ln || Math.abs(it.ty - ln.ty) > Math.min(ln.fontH, it.fontH) * 0.5) {
        ln = { ty: it.ty, fontH: it.fontH || 12, text: s };
        lines.push(ln);
      } else {
        ln.text += ' ' + s;
        ln.fontH = Math.max(ln.fontH, it.fontH || 12);
      }
    }

    let bestTopPct = null;
    let bestScore = 0;
    for (const ln of lines) {
      const topPct = ((ln.ty - ln.fontH * 0.9) / pageEntry.ph) * 100;
      if (topPct < 3 || topPct > 92) continue;
      const lnNorm = ln.text.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
      let sc = 0;
      if (normCore.length >= 4 && lnNorm.includes(normCore)) sc += 70;
      else if (words.length) {
        const hits = words.filter(w => lnNorm.includes(w)).length;
        const ratio = hits / words.length;
        if (ratio >= 0.7) sc += Math.round(ratio * 55);
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestTopPct = topPct;
      }
    }
    if (bestTopPct === null || bestScore < 40) return null;
    // If heading is already near top of page, snap to top of page (null)
    if (bestTopPct < 10) return null;
    return Math.max(0, bestTopPct - 2.5);
  }

  function scoreTextMatchForHeading(pageEntry, title, printedPage = null) {
    if (!pageEntry || !pageEntry.lower) return 0;
    const { normCore, words } = extractTitleKeywords(title);
    const pageNorm = pageEntry.lower.replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
    let score = 0;
    if (normCore.length >= 4) {
      const idx = pageNorm.indexOf(normCore);
      if (idx !== -1) {
        score += 60;
        if (idx < Math.max(220, pageNorm.length * 0.32)) score += 25;
      }
    }
    if (words.length) {
      let hits = 0;
      let earlyHits = 0;
      const headSlice = pageNorm.slice(0, Math.max(300, Math.floor(pageNorm.length * 0.38)));
      for (const w of words) {
        if (pageNorm.includes(w)) {
          hits++;
          if (headSlice.includes(w)) earlyHits++;
        }
      }
      const ratio = hits / words.length;
      if (ratio >= 0.6) {
        score += Math.round(ratio * 42);
        if (earlyHits / words.length >= 0.6) score += 16;
      }
    }
    if (printedPage) {
      const detectedNum = extractPrintedPageNumber(pageEntry, 5000);
      if (detectedNum === printedPage) score += 30;
    }
    return score;
  }

  function buildPageLabelMap(pageLabels) {
    const map = new Map();
    if (!Array.isArray(pageLabels)) return map;
    for (let i = 0; i < pageLabels.length; i++) {
      const lbl = String(pageLabels[i] ?? '').trim().toLowerCase();
      if (!lbl) continue;
      if (!map.has(lbl)) map.set(lbl, []);
      map.get(lbl).push(i + 1);
    }
    return map;
  }

  // ── Cross-Device Synced Reader Progress & Bookmarks (clined_tb_reader_v1) ──

  const READER_STATE_KEY = 'clined_tb_reader_v1';

  function readReaderState() {
    try {
      const raw = localStorage.getItem(READER_STATE_KEY);
      if (!raw) return { pages: {}, bookmarks: {} };
      const parsed = JSON.parse(raw);
      const pages = (parsed?.pages && typeof parsed.pages === 'object' && !Array.isArray(parsed.pages)) ? parsed.pages : {};
      const bookmarks = (parsed?.bookmarks && typeof parsed.bookmarks === 'object' && !Array.isArray(parsed.bookmarks)) ? parsed.bookmarks : {};
      return { pages, bookmarks };
    } catch {
      return { pages: {}, bookmarks: {} };
    }
  }

  function writeReaderState(state) {
    try {
      localStorage.setItem(READER_STATE_KEY, JSON.stringify({
        pages: state?.pages || {},
        bookmarks: state?.bookmarks || {}
      }));
    } catch {}
  }

  function getSavedBookPage(bookId) {
    if (!bookId) return 1;
    const st = readReaderState();
    const synced = Number(st.pages?.[bookId]?.page);
    if (Number.isFinite(synced) && synced >= 1) return Math.trunc(synced);
    try {
      const legacy = Number(localStorage.getItem(`clined_tb_page_${bookId}`));
      if (Number.isFinite(legacy) && legacy >= 1) return Math.trunc(legacy);
    } catch {}
    return 1;
  }

  function saveBookPage(bookId, pageNum) {
    if (!bookId) return;
    const p = Math.max(1, Math.trunc(Number(pageNum) || 1));
    const st = readReaderState();
    const prev = st.pages?.[bookId];
    if (prev && Number(prev.page) === p) return;
    st.pages[bookId] = { page: p, updatedAt: Date.now() };
    writeReaderState(st);
    try { localStorage.setItem(`clined_tb_page_${bookId}`, String(p)); } catch {}
  }

  function getBookBookmarks(bookId) {
    if (!bookId) return [];
    const st = readReaderState();
    const map = st.bookmarks?.[bookId];
    if (!map || typeof map !== 'object') return [];
    const list = [];
    for (const [k, v] of Object.entries(map)) {
      if (!v || typeof v !== 'object' || v.deleted) continue;
      const p = Math.trunc(Number(k));
      if (!Number.isFinite(p) || p < 1) continue;
      list.push({ page: p, label: String(v.label || '').trim(), at: Number(v.at) || 0 });
    }
    list.sort((a, b) => a.page - b.page);
    return list;
  }

  function isPageBookmarked(bookId, pageNum) {
    if (!bookId) return false;
    const st = readReaderState();
    const entry = st.bookmarks?.[bookId]?.[String(Math.trunc(Number(pageNum) || 0))];
    return Boolean(entry && typeof entry === 'object' && !entry.deleted);
  }

  function setPageBookmark(bookId, pageNum, { active, label = '' } = {}) {
    if (!bookId) return;
    const p = Math.max(1, Math.trunc(Number(pageNum) || 1));
    const st = readReaderState();
    if (!st.bookmarks[bookId] || typeof st.bookmarks[bookId] !== 'object') st.bookmarks[bookId] = {};
    const entry = { at: Date.now(), deleted: !active };
    const cleanLbl = String(label || '').trim().slice(0, 90);
    if (active && cleanLbl) entry.label = cleanLbl;
    st.bookmarks[bookId][String(p)] = entry;
    writeReaderState(st);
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
    const savedPage = isPreview ? 1 : getSavedBookPage(book.id);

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
            <button type="button" class="tb-r-btn" data-tbr-toc-toggle aria-label="Daftar Isi & Bookmark" title="Daftar Isi &amp; Bookmark"><span class="tb-nowrap">☰<span class="tb-r-toc-lbl"> Daftar Isi</span></span></button>
            ${isPreview ? '<span class="tb-preview-badge">PREVIEW</span>' : ''}
            <strong class="tb-reader-title" title="${esc(book.title)}">${esc(book.title)}</strong>
          </div>
          <div class="tb-reader-controls">
            ${canBuyFromPreview ? `<button type="button" class="tb-r-buy-btn" data-tbr-buy><span class="tb-nowrap">🔓 Beli</span></button>` : ''}
            ${!isPreview ? '<button type="button" class="tb-r-btn tb-r-dl-btn" data-tbr-download aria-label="Unduh PDF ebook" title="Unduh PDF"><span class="tb-nowrap">⬇️ <span class="tb-r-dl-lbl">Unduh</span></span></button>' : ''}
            ${!isPreview ? '<button type="button" class="tb-r-btn tb-r-bm-btn" data-tbr-bm-toggle aria-label="Tandai halaman ini" title="Bookmark halaman (B)">🔖</button>' : ''}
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
          <small>Scroll untuk berpindah halaman · Ketuk Daftar Isi untuk langsung ke materi</small>
        </div>
        <div class="tb-pages-col" data-tbr-pages hidden></div>
      </div>
      <div class="tb-toc-backdrop" data-tbr-toc-backdrop hidden></div>
      <aside class="tb-toc-drawer" data-tbr-toc-drawer hidden aria-label="Daftar Isi dan Bookmark">
        <div class="tb-toc-head">
          <div class="tb-toc-head-title">
            <strong data-tbr-toc-heading>📑 Daftar Isi</strong>
            <small data-tbr-toc-sub>Ketuk materi untuk langsung menuju halaman</small>
          </div>
          <button type="button" class="tb-r-btn" data-tbr-toc-close aria-label="Tutup daftar isi">✕</button>
        </div>
        ${!isPreview ? `<div class="tb-toc-tabs" role="tablist">
          <button type="button" class="tb-toc-tab is-active" role="tab" data-tbr-toc-tab="outline">📑 Daftar Isi</button>
          <button type="button" class="tb-toc-tab" role="tab" data-tbr-toc-tab="bookmarks">🔖 Bookmark <span class="tb-toc-badge" data-tbr-bm-count>0</span></button>
        </div>` : ''}
        <div class="tb-toc-search-wrap" data-tbr-toc-search-wrap hidden>
          <input type="search" class="tb-r-search-in" data-tbr-toc-filter placeholder="Filter materi di daftar isi…" autocomplete="off" spellcheck="false" aria-label="Filter daftar isi">
        </div>
        <div class="tb-toc-body" data-tbr-toc-body></div>
      </aside>
      <button type="button" class="tb-jump-back" data-tbr-jump-back hidden aria-label="Kembali ke halaman sebelumnya"></button>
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
    const tocToggleBtn = layer.querySelector('[data-tbr-toc-toggle]');
    const bmToggleBtn = layer.querySelector('[data-tbr-bm-toggle]');
    const tocBackdropEl = layer.querySelector('[data-tbr-toc-backdrop]');
    const tocDrawerEl = layer.querySelector('[data-tbr-toc-drawer]');
    const tocHeadingEl = layer.querySelector('[data-tbr-toc-heading]');
    const tocSubEl = layer.querySelector('[data-tbr-toc-sub]');
    const bmCountEl = layer.querySelector('[data-tbr-bm-count]');
    const tocSearchWrapEl = layer.querySelector('[data-tbr-toc-search-wrap]');
    const tocFilterIn = layer.querySelector('[data-tbr-toc-filter]');
    const tocBodyEl = layer.querySelector('[data-tbr-toc-body]');
    const jumpBackBtn = layer.querySelector('[data-tbr-jump-back]');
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
    let pageSaveTimer = null;
    let tocTab = 'outline';
    let jumpBackTimer = null;
    let jumpBackPage = 0;
    let jumpGen = 0;
    let jumpLockUntil = 0;
    let lastJumpAt = 0;
    let searchTimer = null;
    let searchGen = 0;
    let searchMatches = [];
    let searchMatchesByPage = new Map();
    let activeMatchIdx = -1;
    const pageTextCache = new Map();
    const pageProxyCache = new Map();
    const pageLinksCache = new Map();
    const tocPageNumbers = new Set();
    const parsedTocByPage = new Map();
    let pageLabelMap = new Map();
    let detectedPageOffset = null;
    let tocSource = '';
    let tocItems = [];
    let tocScanned = false;
    let tocScanning = false;
    let tocOpen = false;
    let tocFilterQuery = '';
    const tocCollapsedIds = new Set();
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
        if (tocOpen) { closeTocDrawer(); return; }
        if (!searchBarEl.hidden) { closeSearchBar(); return; }
        doClose();
        return;
      }
      if (document.activeElement === pageIn || document.activeElement === searchIn || document.activeElement === tocFilterIn) return;
      if (String(e.key || '').toLowerCase() === 'b' && !isPreview && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleCurrentBookmark();
        return;
      }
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
      if (hidden && (tocOpen || document.activeElement === pageIn || !searchBarEl.hidden)) return;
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
      if (performance.now() - lastJumpAt < 380) return;
      if (e.target.closest('button, a, input, select, textarea, .tb-link-layer, .tb-preview-end-cta')) return;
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
            renderPageLinks(num, page, vp1, myGen);
            evictFarPages();
          } catch (err) {
            if (myGen === renderGen) {
              activeRenderTask = null;
              activeRenderPage = 0;
            }
            if (err?.name !== 'RenderingCancelledException' && !destroyed && myGen === renderGen) {
              slot.innerHTML = `<div class="tb-page-ph">Gagal memuat halaman ${num}</div>`;
            }
          }
        }
      } finally {
        if (myGen === renderGen) {
          queueRunning = false;
          if (queuedSet.size && !destroyed) processRenderQueue();
        }
      }
    }

    function updateVisiblePageFromScroll() {
      scrollRaf = 0;
      if (!slots.length || destroyed) return;
      const st = stageEl.scrollTop;
      const delta = st - lastScrollTop;
      lastScrollTop = st;
      if (performance.now() < jumpLockUntil) return;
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
        updateBookmarkUi();
        if (tocOpen) highlightActiveTocItem();
        schedulePageSave(curPage, false);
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
      const prevPage = curPage;
      const target = Math.max(1, Math.min(pdfDoc.numPages, Math.trunc(Number(n) || 1)));
      const useSmooth = smooth && Math.abs(target - prevPage) <= 2;
      curPage = target;
      pageIn.value = String(target);
      updateBookmarkUi();
      schedulePageSave(target, true);
      const slot = slots[target - 1];
      if (slot) {
        const destTop = target === 1 ? 0 : Math.max(0, slot.offsetTop - 60);
        if (!useSmooth) {
          jumpLockUntil = performance.now() + 420;
          lastJumpAt = performance.now();
        }
        stageEl.scrollTo({ top: destTop, behavior: useSmooth ? 'smooth' : 'auto' });
        lastScrollTop = destTop;
        if (target === 1) setChromeHidden(false);
        flashPagePill();
        if (tocOpen) highlightActiveTocItem();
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

    // ── Interactive Daftar Isi (TOC) & On-Page Clickable PDF Links ─────────

    function showJumpBack(fromPage) {
      if (!jumpBackBtn || destroyed || !fromPage || fromPage === curPage) return;
      jumpBackPage = fromPage;
      jumpBackBtn.textContent = `↩ Kembali ke hal. ${fromPage}`;
      jumpBackBtn.hidden = false;
      clearTimeout(jumpBackTimer);
      jumpBackTimer = setTimeout(() => {
        if (!destroyed) hideJumpBack();
      }, 8000);
    }

    function hideJumpBack() {
      clearTimeout(jumpBackTimer);
      jumpBackPage = 0;
      if (jumpBackBtn) jumpBackBtn.hidden = true;
    }

    async function resolvePdfDest(dest) {
      if (!pdfDoc || !dest) return null;
      try {
        const arr = typeof dest === 'string' ? await pdfDoc.getDestination(dest) : dest;
        if (!Array.isArray(arr) || !arr.length) return null;
        const ref = arr[0];
        let pageNum = 0;
        if (typeof ref === 'number' && Number.isFinite(ref)) {
          pageNum = Math.trunc(ref) + 1;
        } else if (ref && typeof ref === 'object') {
          const idx = await pdfDoc.getPageIndex(ref);
          if (Number.isFinite(idx)) pageNum = idx + 1;
        }
        if (pageNum < 1 || pageNum > pdfDoc.numPages) return null;
        let pdfTop = null;
        const viewName = arr[1]?.name || '';
        if (viewName === 'XYZ' && typeof arr[3] === 'number' && Number.isFinite(arr[3])) {
          pdfTop = arr[3];
        } else if ((viewName === 'FitH' || viewName === 'FitBH') && typeof arr[2] === 'number' && Number.isFinite(arr[2])) {
          pdfTop = arr[2];
        } else if (viewName === 'FitR' && typeof arr[5] === 'number' && Number.isFinite(arr[5])) {
          pdfTop = arr[5];
        }
        return { pageNum, pdfTop };
      } catch {
        return null;
      }
    }

    function jumpToDestination({ pageNum, topPct = null, pdfTop = null, recordBack = true } = {}) {
      if (!pdfDoc || !slots.length || destroyed) return;
      const target = Math.max(1, Math.min(pdfDoc.numPages, Math.trunc(Number(pageNum) || 1)));
      const originPage = curPage;
      const myJump = ++jumpGen;
      jumpLockUntil = performance.now() + 460;
      lastJumpAt = performance.now();

      let resolvedTopPct = topPct;
      if (resolvedTopPct === null && pdfTop !== null) {
        const estH = pageDims.get(target)?.h || baseH || 792;
        if (estH > 0 && Number.isFinite(pdfTop)) {
          const pct = (1 - pdfTop / estH) * 100;
          if (pct >= 4 && pct <= 96) resolvedTopPct = pct;
        }
      }

      if (recordBack && originPage && target !== originPage) {
        showJumpBack(originPage);
      }

      curPage = target;
      pageIn.value = String(target);
      updateBookmarkUi();
      schedulePageSave(target, true);

      // Immediately preempt any slow offscreen fetch/render so target page begins loading in 0ms
      if (!renderedPages.has(target)) {
        renderGen++;
        try { activeRenderTask?.cancel(); } catch {}
        activeRenderTask = null;
        activeRenderPage = 0;
        queueRunning = false;
      } else {
        cancelOffscreenRender();
      }
      for (const p of [...queuedSet]) {
        if (Math.abs(p - target) > 2) queuedSet.delete(p);
      }

      const slot = slots[target - 1];
      if (slot) {
        const extraY = resolvedTopPct !== null ? (resolvedTopPct / 100) * slot.offsetHeight : 0;
        const destTop = (target === 1 && resolvedTopPct === null)
          ? 0
          : Math.max(0, slot.offsetTop + extraY - 62);
        const scrollOpts = { top: destTop, behavior: 'auto' };
        if (zoomMode === 'fit') scrollOpts.left = 0;
        stageEl.scrollTo(scrollOpts);
        stageEl.scrollTop = destTop;
        lastScrollTop = destTop;
        // Guard against iOS/mobile residual momentum dragging scroll back to the old TOC page
        requestAnimationFrame(() => {
          if (destroyed || myJump !== jumpGen) return;
          const curSlot = slots[target - 1];
          if (!curSlot) return;
          const checkTop = (target === 1 && resolvedTopPct === null)
            ? 0
            : Math.max(0, curSlot.offsetTop + (resolvedTopPct !== null ? (resolvedTopPct / 100) * curSlot.offsetHeight : 0) - 62);
          if (Math.abs(stageEl.scrollTop - checkTop) > 40) {
            stageEl.scrollTop = checkTop;
            lastScrollTop = checkTop;
          }
        });
        if (target === 1) setChromeHidden(false);
        flashPagePill();
        if (tocOpen) highlightActiveTocItem();
        enqueuePage(target, true);
        if (target + 1 <= slots.length) enqueuePage(target + 1);
        if (target - 1 >= 1) enqueuePage(target - 1);
      }
    }

    function applyOffsetToParsedToc(offset) {
      if (!Number.isFinite(offset) || !pdfDoc) return;
      detectedPageOffset = offset;
      for (const list of parsedTocByPage.values()) {
        for (const entry of list) {
          if (entry.printedPage != null && !entry.explicitPage) {
            entry.resolvedPage = Math.max(1, Math.min(pdfDoc.numPages, entry.printedPage + offset));
          }
        }
      }
      if (tocSource !== 'outline') {
        syncParsedTocItems();
        if (tocOpen) renderTocDrawer();
      }
    }

    function isSharedTocPage(entry) {
      if (!entry || entry.printedPage == null) return false;
      let sameCount = 0;
      for (const list of parsedTocByPage.values()) {
        for (const other of list) {
          if (other.printedPage === entry.printedPage) {
            sameCount++;
            if (sameCount >= 2) return true;
          }
        }
      }
      return false;
    }

    function computeMinTocOffset(entry) {
      const maxTocPage = Math.max(entry?.tocPage || 1, ...tocPageNumbers, 1);
      const allParsed = [...parsedTocByPage.values()].flat().filter(e => e.printedPage != null);
      if (allParsed.length >= 4) {
        // If most entries already refer to pages beyond the TOC itself, front-matter links (e.g. Preface Hal. 2) use exact PDF numbering (offset = 0)
        const afterTocCount = allParsed.filter(e => e.printedPage > maxTocPage).length;
        if (afterTocCount / allParsed.length >= 0.7) return 0;
      }
      const minPrinted = allParsed.length
        ? Math.min(...allParsed.map(e => e.printedPage))
        : (entry?.printedPage ?? 1);
      return minPrinted <= maxTocPage ? Math.max(0, (maxTocPage + 1) - minPrinted) : 0;
    }

    function computeImmediateTocPage(entry) {
      if (!entry || !pdfDoc) return 0;
      if (entry.resolvedPage && entry.resolvedPage >= 1 && entry.resolvedPage <= pdfDoc.numPages) {
        return entry.resolvedPage;
      }
      if (entry.printedPage == null) return 0;
      const maxTocPage = Math.max(entry.tocPage || 1, ...tocPageNumbers, 1);
      if (pageLabelMap.size) {
        const matches = pageLabelMap.get(String(entry.printedPage).toLowerCase());
        if (matches && matches.length) {
          const picked = matches.find(p => p > maxTocPage) || matches[0];
          entry.resolvedPage = picked;
          return picked;
        }
      }
      const off = detectedPageOffset !== null ? detectedPageOffset : computeMinTocOffset(entry);
      return Math.max(1, Math.min(pdfDoc.numPages, entry.printedPage + off));
    }

    let preCalibrating = false;
    async function preCalibrateTocOffset() {
      if (!pdfDoc || destroyed || detectedPageOffset !== null || preCalibrating) return;
      const sample = [...parsedTocByPage.values()].flat().find(e => e.printedPage != null && !e.explicitPage);
      if (!sample) return;
      if (pageLabelMap.size) {
        const maxTocPage = Math.max(sample.tocPage || 1, ...tocPageNumbers, 1);
        const matches = pageLabelMap.get(String(sample.printedPage).toLowerCase());
        if (matches && matches.length) {
          const picked = matches.find(p => p > maxTocPage) || matches[0];
          applyOffsetToParsedToc(picked - sample.printedPage);
          return;
        }
      }
      preCalibrating = true;
      try {
        const minOff = computeMinTocOffset(sample);
        const probeP = Math.max(1, Math.min(pdfDoc.numPages, sample.printedPage + minOff));
        const probeEntry = await getPageTextIndex(probeP);
        if (destroyed || detectedPageOffset !== null) return;
        const printedOnProbe = extractPrintedPageNumber(probeEntry, pdfDoc.numPages);
        if (printedOnProbe != null) {
          const inferredOff = probeP - printedOnProbe;
          const targetP = sample.printedPage + inferredOff;
          if (targetP >= 1 && targetP <= pdfDoc.numPages) {
            applyOffsetToParsedToc(inferredOff);
            return;
          }
        }
        const headingSc = scoreTextMatchForHeading(probeEntry, sample.title, sample.printedPage);
        if (headingSc >= 40) {
          applyOffsetToParsedToc(minOff);
        }
      } catch {
      } finally {
        preCalibrating = false;
      }
    }

    async function verifyAfterInstantJump(entry, landedPage) {
      if (!entry || !pdfDoc || destroyed || entry.printedPage == null) return;
      const needOffsetCheck = detectedPageOffset === null && !entry.explicitPage;
      const needHeadingRefine = isSharedTocPage(entry);
      if (!needOffsetCheck && !needHeadingRefine) return;

      try {
        // Reuses the exact same getCachedPage(landedPage) already loading for render — 0 extra fetches!
        const pageEntry = await getPageTextIndex(landedPage);
        if (destroyed) return;

        if (needOffsetCheck) {
          const printedHere = extractPrintedPageNumber(pageEntry, pdfDoc.numPages);
          if (printedHere != null) {
            const inferredOff = landedPage - printedHere;
            const corrected = Math.max(1, Math.min(pdfDoc.numPages, entry.printedPage + inferredOff));
            applyOffsetToParsedToc(inferredOff);
            if (corrected !== landedPage && curPage === landedPage) {
              jumpToDestination({ pageNum: corrected, recordBack: false });
              return;
            }
          } else {
            const sc = scoreTextMatchForHeading(pageEntry, entry.title, entry.printedPage);
            if (sc >= 35) {
              applyOffsetToParsedToc(landedPage - entry.printedPage);
            }
          }
        }

        if (needHeadingRefine && curPage === landedPage) {
          const topPct = findHeadingTopPctOnPage(pageEntry, entry.title);
          if (topPct !== null) {
            jumpToDestination({ pageNum: landedPage, topPct, recordBack: false });
          }
        }
      } catch {}
    }

    async function resolveSearchOnlyTocEntry(entry) {
      if (!entry || !pdfDoc || destroyed) return null;
      if (entry.resolvedPage && entry.resolvedPage >= 1 && entry.resolvedPage <= pdfDoc.numPages) {
        return { pageNum: entry.resolvedPage, topPct: null };
      }
      const myJump = ++jumpGen;
      const maxTocPage = Math.max(entry.tocPage || 1, ...tocPageNumbers, 1);
      const startPage = Math.min(pdfDoc.numPages, maxTocPage + 1);
      let bestPage = 0;
      let bestScore = 0;
      let bestEntry = null;
      const slowToastTimer = setTimeout(() => {
        if (!destroyed && myJump === jumpGen) toast('Mencari posisi materi…');
      }, 280);
      try {
        for (let p = startPage; p <= pdfDoc.numPages; p++) {
          if (destroyed || myJump !== jumpGen) return null;
          try {
            const pageEntry = await getPageTextIndex(p);
            if (destroyed || myJump !== jumpGen) return null;
            const sc = scoreTextMatchForHeading(pageEntry, entry.title, null);
            if (sc > bestScore) {
              bestScore = sc;
              bestPage = p;
              bestEntry = pageEntry;
            }
            if (sc >= 78) break;
          } catch {}
          if (p % 6 === 0) await new Promise(r => setTimeout(r, 0));
        }
      } finally {
        clearTimeout(slowToastTimer);
      }

      if (myJump !== jumpGen) return null;
      if (bestPage && bestScore >= 32) {
        entry.resolvedPage = bestPage;
        if (tocSource !== 'outline') {
          syncParsedTocItems();
          if (tocOpen) renderTocDrawer();
        }
        return {
          pageNum: bestPage,
          topPct: bestEntry ? findHeadingTopPctOnPage(bestEntry, entry.title) : null
        };
      }
      return null;
    }

    async function handleLinkItemClick(item) {
      if (!item || !pdfDoc || destroyed) return;
      if (item.kind === 'dest' && item.dest) {
        if (item.resolvedDest?.pageNum) {
          jumpToDestination({ pageNum: item.resolvedDest.pageNum, pdfTop: item.resolvedDest.pdfTop, recordBack: true });
          return;
        }
        const resolved = await resolvePdfDest(item.dest);
        if (resolved && !destroyed) {
          item.resolvedDest = resolved;
          jumpToDestination({ pageNum: resolved.pageNum, pdfTop: resolved.pdfTop, recordBack: true });
        }
        return;
      }
      if (item.kind === 'action') {
        if (item.action === 'FirstPage') jumpToDestination({ pageNum: 1, recordBack: true });
        else if (item.action === 'LastPage') jumpToDestination({ pageNum: pdfDoc.numPages, recordBack: true });
        else if (item.action === 'NextPage') jumpToDestination({ pageNum: Math.min(pdfDoc.numPages, curPage + 1), recordBack: true });
        else if (item.action === 'PrevPage') jumpToDestination({ pageNum: Math.max(1, curPage - 1), recordBack: true });
        else if (item.action === 'GoBack' && jumpBackPage) {
          const prev = jumpBackPage;
          hideJumpBack();
          jumpToDestination({ pageNum: prev, recordBack: false });
        }
        return;
      }
      if (item.kind === 'toc_text' && item.entry) {
        // Instant 0ms jump for numbered Daftar Isi entries — never block scrolling on network I/O!
        const immediatePage = computeImmediateTocPage(item.entry);
        if (immediatePage) {
          jumpToDestination({ pageNum: immediatePage, recordBack: true });
          verifyAfterInstantJump(item.entry, immediatePage);
          return;
        }
        // Fallback for Daftar Isi without printed page numbers (title search)
        const target = await resolveSearchOnlyTocEntry(item.entry);
        if (destroyed) return;
        if (target?.pageNum) {
          jumpToDestination({ pageNum: target.pageNum, topPct: target.topPct ?? null, recordBack: true });
        } else {
          toast('Halaman materi ini tidak dapat ditemukan otomatis. Gunakan 🔍 Cari Kata.', true);
        }
      }
    }

    function mountLinkLayer(pageNum, links) {
      const slot = slots[pageNum - 1];
      if (!slot || destroyed) return;
      const prev = slot.querySelector('.tb-link-layer');
      if (prev) prev.remove();
      if (!links || !links.length) return;

      const linkLayer = document.createElement('div');
      linkLayer.className = 'tb-link-layer';
      links.forEach((lnk, idx) => {
        if (lnk.kind === 'url' && lnk.url) {
          const a = document.createElement('a');
          a.className = 'tb-pdf-link is-external';
          a.href = lnk.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.title = lnk.url;
          a.setAttribute('aria-label', lnk.title || 'Buka tautan');
          a.style.left = `${lnk.leftPct.toFixed(3)}%`;
          a.style.top = `${lnk.topPct.toFixed(3)}%`;
          a.style.width = `${lnk.widthPct.toFixed(3)}%`;
          a.style.height = `${lnk.heightPct.toFixed(3)}%`;
          linkLayer.appendChild(a);
          return;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = lnk.isToc ? 'tb-pdf-link tb-toc-hotspot' : 'tb-pdf-link';
        btn.dataset.tbrLinkPage = String(pageNum);
        btn.dataset.tbrLinkIdx = String(idx);
        const targetLabel = lnk.entry?.resolvedPage
          ? `Ke hal. ${lnk.entry.resolvedPage}`
          : (lnk.entry?.printedPage ? `Ke materi (hal. ${lnk.entry.printedPage})` : 'Langsung ke materi');
        btn.title = lnk.title ? `${lnk.title} — ${targetLabel}` : targetLabel;
        btn.setAttribute('aria-label', lnk.title ? `Langsung ke ${lnk.title}` : 'Buka tautan halaman');
        btn.style.left = `${lnk.leftPct.toFixed(3)}%`;
        btn.style.top = `${lnk.topPct.toFixed(3)}%`;
        btn.style.width = `${lnk.widthPct.toFixed(3)}%`;
        btn.style.height = `${lnk.heightPct.toFixed(3)}%`;
        linkLayer.appendChild(btn);
      });
      slot.appendChild(linkLayer);
    }

    async function extractPageLinksData(pageNum, page, vp1) {
      if (pageLinksCache.has(pageNum)) return pageLinksCache.get(pageNum);
      const links = [];
      let internalCount = 0;

      try {
        const annots = await page.getAnnotations({ intent: 'display' });
        if (destroyed) return links;
        for (const ann of (annots || [])) {
          if (ann?.subtype !== 'Link' || !Array.isArray(ann.rect)) continue;
          const rectPct = normalizePdfRectToPct(ann.rect, vp1);
          if (!rectPct) continue;
          if (ann.dest) {
            internalCount++;
            links.push({ kind: 'dest', dest: ann.dest, title: '', isToc: false, ...rectPct });
          } else if (ann.action && ['FirstPage', 'LastPage', 'NextPage', 'PrevPage', 'GoBack'].includes(ann.action)) {
            internalCount++;
            links.push({ kind: 'action', action: ann.action, title: '', isToc: false, ...rectPct });
          } else {
            const url = String(ann.url || ann.unsafeUrl || '').trim();
            if (/^https?:\/\//i.test(url)) {
              links.push({ kind: 'url', url, title: '', isToc: false, ...rectPct });
            }
          }
        }
      } catch {}

      // Front-matter smart Daftar Isi / Indeks detection (pages 1..20)
      if (pageNum <= 20 && !destroyed) {
        if (internalCount >= 2) {
          // Real PDF links exist on this front-matter page: check if it's a Daftar Isi page so we can also populate the TOC drawer!
          try {
            const tc = await page.getTextContent();
            if (destroyed) return links;
            const { lines, pw, ph } = groupTextItemsToLines(tc.items, vp1, pdfjsLibRef?.Util?.transform);
            const fullText = lines.map(l => l.text).join('\n');
            const isTocPg = isTocHeadingText(fullText) || tocPageNumbers.has(pageNum - 1);
            if (isTocPg) {
              tocPageNumbers.add(pageNum);
              const extractedEntries = [];
              const destLinks = links.filter(l => l.kind === 'dest');
              for (const lnk of destLinks) {
                lnk.isToc = true;
                const lTop = (lnk.topPct / 100) * ph;
                const lBot = ((lnk.topPct + lnk.heightPct) / 100) * ph;
                const matchedLines = lines.filter(ln => {
                  const midY = (ln.top + ln.bottom) / 2;
                  return midY >= lTop - ln.fontH * 0.3 && midY <= lBot + ln.fontH * 0.3;
                });
                if (matchedLines.length === 1 && lnk.widthPct < 16 && lnk.leftPct > 55) {
                  const sameRowLinks = destLinks.filter(other => other !== lnk && Math.abs(other.topPct - lnk.topPct) < 1.2);
                  if (!sameRowLinks.length) {
                    const rowLeftPct = Math.max(0, ((matchedLines[0].x0 - 2) / pw) * 100);
                    const rowRightPct = Math.min(100, Math.max(lnk.leftPct + lnk.widthPct, ((matchedLines[0].x1 + 2) / pw) * 100));
                    if (rowLeftPct < lnk.leftPct) {
                      lnk.leftPct = rowLeftPct;
                      lnk.widthPct = Math.max(lnk.widthPct, rowRightPct - rowLeftPct);
                    }
                  }
                }
                const rawLabel = matchedLines.map(ln => ln.text).join(' ').replace(/\s+/g, ' ').trim();
                const cleaned = cleanTocTitle(rawLabel.replace(/\s+\d{1,4}\s*$/, ''));
                const resolved = await resolvePdfDest(lnk.dest);
                if (resolved?.pageNum) lnk.resolvedDest = resolved;
                if (cleaned.length >= 3 && /[a-zA-Z]{2,}/.test(cleaned) && !isTocHeadingText(cleaned)) {
                  lnk.title = cleaned;
                  if (resolved?.pageNum) {
                    extractedEntries.push({
                      title: cleaned,
                      printedPage: resolved.pageNum,
                      resolvedPage: resolved.pageNum,
                      explicitPage: true,
                      dest: lnk.dest,
                      tocPage: pageNum,
                      level: 0
                    });
                  }
                }
              }
              if (extractedEntries.length && tocSource !== 'outline') {
                parsedTocByPage.set(pageNum, extractedEntries);
                syncParsedTocItems();
                if (tocOpen) renderTocDrawer();
              }
            }
          } catch {}
        } else {
          // No embedded PDF links on this page -> auto-detect 1/2/3+ column printed Daftar Isi / Indeks!
          try {
            const tc = await page.getTextContent();
            if (destroyed) return links;
            const isContinuation = tocPageNumbers.has(pageNum - 1);
            const parsedRes = parseTocFromTextItems(tc.items, vp1, pdfjsLibRef?.Util?.transform, pdfDoc.numPages, { isContinuation });
            const tocEntries = parsedRes.entries || [];
            if (tocEntries.length) {
              tocPageNumbers.add(pageNum);
              for (const ent of tocEntries) {
                ent.tocPage = pageNum;
                if (ent.printedPage != null && detectedPageOffset !== null) {
                  ent.resolvedPage = Math.max(1, Math.min(pdfDoc.numPages, ent.printedPage + detectedPageOffset));
                }
                links.push({
                  kind: 'toc_text',
                  title: ent.title,
                  isToc: true,
                  entry: ent,
                  leftPct: ent.leftPct,
                  topPct: ent.topPct,
                  widthPct: ent.widthPct,
                  heightPct: ent.heightPct
                });
              }
              parsedTocByPage.set(pageNum, tocEntries);
              // Self-calibrate offset in 0ms from this TOC page's own printed footer/header badge (0 extra fetches!)
              if (detectedPageOffset === null) {
                const { rawItems, ph } = extractRawTextItems(tc.items, vp1, pdfjsLibRef?.Util?.transform);
                const selfEntry = {
                  ph,
                  items: rawItems.map(it => ({ str: it.str, tx: it.x0, ty: it.bottom, fontH: it.fontH }))
                };
                const printedSelf = extractPrintedPageNumber(selfEntry, pdfDoc.numPages);
                if (printedSelf != null && Math.abs(pageNum - printedSelf) <= 12) {
                  applyOffsetToParsedToc(pageNum - printedSelf);
                }
              }
              if (tocSource !== 'outline') {
                syncParsedTocItems();
                if (tocOpen) renderTocDrawer();
              }
              // Pre-calibrate page offset silently in background only if self-calibration couldn't determine it
              if (detectedPageOffset === null) {
                setTimeout(() => preCalibrateTocOffset(), 80);
              }
            }
          } catch {}
        }
      }

      pageLinksCache.set(pageNum, links);
      return links;
    }

    async function renderPageLinks(pageNum, page, vp1, myGen) {
      if (destroyed || !pdfDoc) return;
      if (pageLinksCache.has(pageNum)) {
        mountLinkLayer(pageNum, pageLinksCache.get(pageNum));
        return;
      }
      const links = await extractPageLinksData(pageNum, page, vp1);
      if (destroyed || myGen !== renderGen || !renderedPages.has(pageNum)) return;
      mountLinkLayer(pageNum, links);
    }

    function syncParsedTocItems() {
      if (tocSource === 'outline') return;
      const pages = [...parsedTocByPage.keys()].sort((a, b) => a - b);
      const list = [];
      let seq = 0;
      for (const pg of pages) {
        const entries = parsedTocByPage.get(pg) || [];
        for (const ent of entries) {
          list.push({
            id: `ptoc_${++seq}`,
            title: ent.title,
            sectionTitle: ent.sectionTitle || '',
            level: ent.level || 0,
            pageNum: ent.resolvedPage || ent.printedPage || null,
            isResolved: Boolean(ent.resolvedPage),
            dest: ent.dest || null,
            entry: ent,
            children: []
          });
        }
      }
      if (list.length) {
        tocSource = 'parsed';
        tocItems = list;
      }
    }

    async function loadOutlineToc() {
      if (!pdfDoc || destroyed) return;
      try {
        const [outline, labels] = await Promise.all([
          pdfDoc.getOutline().catch(() => null),
          pdfDoc.getPageLabels().catch(() => null)
        ]);
        if (destroyed) return;
        pageLabelMap = buildPageLabelMap(labels);
        if (!Array.isArray(outline) || !outline.length) return;

        let seq = 0;
        async function mapNodes(nodes, level) {
          const out = [];
          for (const node of (nodes || [])) {
            if (destroyed) return out;
            const title = String(node?.title || '').replace(/\s+/g, ' ').trim();
            if (!title) continue;
            const resolved = node.dest ? await resolvePdfDest(node.dest) : null;
            const children = Array.isArray(node.items) && node.items.length
              ? await mapNodes(node.items, Math.min(level + 1, 3))
              : [];
            out.push({
              id: `ol_${++seq}`,
              title,
              level,
              pageNum: resolved?.pageNum || null,
              pdfTop: resolved?.pdfTop ?? null,
              isResolved: Boolean(resolved?.pageNum),
              dest: node.dest || null,
              url: !node.dest && /^https?:\/\//i.test(String(node.url || '')) ? node.url : '',
              children
            });
          }
          return out;
        }

        const mapped = await mapNodes(outline, 0);
        if (destroyed || !mapped.length) return;
        tocSource = 'outline';
        tocItems = mapped;
        if (tocOpen) renderTocDrawer();
      } catch {}
    }

    async function scanFrontMatterToc() {
      if (!pdfDoc || destroyed || tocSource === 'outline' || tocScanned || tocScanning) return;
      tocScanning = true;
      if (tocOpen) renderTocDrawer();
      try {
        const myJumpAtStart = jumpGen;
        const maxScan = Math.min(12, pdfDoc.numPages);
        let foundAny = false;
        let missAfterFound = 0;
        for (let p = 1; p <= maxScan; p++) {
          if (destroyed || tocSource === 'outline' || jumpGen !== myJumpAtStart) break;
          if (!pageLinksCache.has(p)) {
            try {
              const pg = await getCachedPage(p);
              if (destroyed) break;
              const vp1 = pg.getViewport({ scale: 1 });
              await extractPageLinksData(p, pg, vp1);
              if (renderedPages.has(p)) mountLinkLayer(p, pageLinksCache.get(p));
            } catch {}
          }
          if (parsedTocByPage.has(p)) {
            foundAny = true;
            missAfterFound = 0;
          } else if (foundAny) {
            missAfterFound++;
            if (missAfterFound >= 2) break;
          }
        }
        tocScanned = true;
        syncParsedTocItems();
      } finally {
        tocScanning = false;
        if (tocOpen && !destroyed) renderTocDrawer();
      }
    }

    function flattenTocForRender(nodes, filterQ = '', out = []) {
      const q = filterQ.trim().toLowerCase();
      for (const n of (nodes || [])) {
        const hasKids = Array.isArray(n.children) && n.children.length > 0;
        const hay = `${n.sectionTitle || ''} ${n.title}`.toLowerCase();
        const selfMatch = !q || hay.includes(q);
        if (q) {
          if (selfMatch) out.push({ node: n, hasKids: false });
          if (hasKids) flattenTocForRender(n.children, q, out);
        } else {
          out.push({ node: n, hasKids });
          if (hasKids && !tocCollapsedIds.has(n.id)) {
            flattenTocForRender(n.children, '', out);
          }
        }
      }
      return out;
    }

    function findTocNodeById(nodes, id) {
      for (const n of (nodes || [])) {
        if (n.id === id) return n;
        if (n.children?.length) {
          const hit = findTocNodeById(n.children, id);
          if (hit) return hit;
        }
      }
      return null;
    }

    function findActiveTocId(flatRows) {
      let activeId = '';
      let activePage = -1;
      for (const row of flatRows) {
        const p = row.node.pageNum;
        if (p && p <= curPage && p >= activePage) {
          activePage = p;
          activeId = row.node.id;
        }
      }
      return activeId;
    }

    function highlightActiveTocItem() {
      if (!tocBodyEl || !tocItems.length) return;
      const flat = flattenTocForRender(tocItems, tocFilterQuery);
      const activeId = findActiveTocId(flat);
      tocBodyEl.querySelectorAll('[data-tbr-toc-item]').forEach(btn => {
        btn.classList.toggle('is-current', btn.dataset.tbrTocItem === activeId);
      });
    }

    function countTocNodes(nodes) {
      let c = 0;
      for (const n of (nodes || [])) {
        c += 1 + countTocNodes(n.children);
      }
      return c;
    }

    function schedulePageSave(pageNum, immediate = false) {
      if (isPreview) return;
      clearTimeout(pageSaveTimer);
      if (immediate) {
        saveBookPage(book.id, pageNum);
        return;
      }
      pageSaveTimer = setTimeout(() => {
        if (!destroyed) saveBookPage(book.id, pageNum);
      }, 850);
    }

    function findActiveTocTitleForPage(pageNum) {
      const flat = flattenTocForRender(tocItems, '');
      let best = '';
      for (const { node } of flat) {
        if (node?.pageNum && node.pageNum <= pageNum && node.title) {
          best = node.title;
        }
      }
      return best;
    }

    function updateBookmarkUi() {
      if (isPreview || destroyed) return;
      const marked = isPageBookmarked(book.id, curPage);
      if (bmToggleBtn) {
        bmToggleBtn.classList.toggle('is-bookmarked', marked);
        bmToggleBtn.setAttribute('aria-pressed', marked ? 'true' : 'false');
        bmToggleBtn.title = marked ? `Hapus bookmark halaman ${curPage} (B)` : `Bookmark halaman ${curPage} (B)`;
      }
      if (bmCountEl) {
        bmCountEl.textContent = String(getBookBookmarks(book.id).length);
      }
    }

    function toggleCurrentBookmark() {
      if (isPreview || !pdfDoc || destroyed) return;
      const marked = isPageBookmarked(book.id, curPage);
      const label = !marked ? findActiveTocTitleForPage(curPage) : '';
      setPageBookmark(book.id, curPage, { active: !marked, label });
      updateBookmarkUi();
      if (tocOpen && tocTab === 'bookmarks') renderTocDrawer();
      toast(!marked ? `🔖 Halaman ${curPage} ditandai ke Bookmark.` : `Bookmark halaman ${curPage} dihapus.`);
    }

    function renderTocDrawer() {
      if (!tocBodyEl || destroyed) return;
      layer.querySelectorAll('[data-tbr-toc-tab]').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.tbrTocTab === tocTab);
      });
      updateBookmarkUi();

      if (tocTab === 'bookmarks' && !isPreview) {
        if (tocHeadingEl) tocHeadingEl.textContent = '🔖 Bookmark Halaman';
        if (tocSearchWrapEl) tocSearchWrapEl.hidden = true;
        const list = getBookBookmarks(book.id);
        const marked = isPageBookmarked(book.id, curPage);
        if (tocSubEl) {
          tocSubEl.textContent = list.length
            ? `${list.length} halaman ditandai · Tersinkron antar-perangkat`
            : 'Tandai halaman penting agar mudah dibuka kembali';
        }
        const topAct = `<div class="tb-toc-bm-act">
          <button type="button" class="tb-act ${marked ? '' : 'tb-main'} tb-sm" data-tbr-bm-toggle>
            <span class="tb-nowrap">${marked ? `✓ Halaman ${curPage} Ditandai` : `🔖 Tandai Halaman ${curPage}`}</span>
          </button>
          <small class="tb-toc-sync-note">Halaman terakhir &amp; bookmark otomatis sinkron di semua perangkat</small>
        </div>`;
        if (!list.length) {
          tocBodyEl.innerHTML = `${topAct}<div class="tb-toc-empty"><strong>Belum ada bookmark</strong><p>Ketuk ikon <b>🔖</b> di bar atas atau tekan tombol di atas untuk menandai halaman ini.</p></div>`;
          return;
        }
        tocBodyEl.innerHTML = `${topAct}<div class="tb-toc-list">${list.map(bm => `
          <div class="tb-bm-row ${bm.page === curPage ? 'is-current' : ''}">
            <button type="button" class="tb-bm-jump" data-tbr-bm-jump="${bm.page}">
              <span class="tb-bm-pg">Hal. ${bm.page}</span>
              <span class="tb-bm-lbl">${esc(bm.label || `Halaman ${bm.page}`)}</span>
            </button>
            <button type="button" class="tb-bm-del" data-tbr-bm-del="${bm.page}" aria-label="Hapus bookmark halaman ${bm.page}" title="Hapus">✕</button>
          </div>`).join('')}</div>`;
        return;
      }

      if (tocHeadingEl) tocHeadingEl.textContent = '📑 Daftar Isi';
      if (tocScanning && !tocItems.length) {
        if (tocSearchWrapEl) tocSearchWrapEl.hidden = true;
        if (tocSubEl) tocSubEl.textContent = 'Memindai halaman awal…';
        tocBodyEl.innerHTML = `<div class="tb-toc-empty"><div class="tb-spinner" aria-hidden="true"></div><span>Mendeteksi daftar isi textbook…</span></div>`;
        return;
      }

      const totalCount = countTocNodes(tocItems);
      if (tocSearchWrapEl) tocSearchWrapEl.hidden = totalCount < 6;

      if (!totalCount) {
        if (tocSubEl) tocSubEl.textContent = `Halaman ${curPage} dari ${pdfDoc?.numPages || '…'}`;
        tocBodyEl.innerHTML = `
          <div class="tb-toc-empty">
            <strong>Daftar isi otomatis tidak tersedia</strong>
            <p>PDF ini tidak memiliki bookmark atau halaman daftar isi berbasis teks yang dapat dideteksi otomatis.</p>
            <div class="tb-toc-empty-acts">
              <button type="button" class="tb-r-btn" data-tbr-toc-goto="1"><span class="tb-nowrap">📖 Halaman 1</span></button>
              <button type="button" class="tb-r-btn" data-tbr-toc-open-search><span class="tb-nowrap">🔍 Cari Kata</span></button>
            </div>
          </div>
        `;
        return;
      }

      if (tocSubEl) {
        tocSubEl.textContent = `${totalCount} materi · Ketuk untuk langsung menuju halaman`;
      }
      const flat = flattenTocForRender(tocItems, tocFilterQuery);
      if (!flat.length) {
        tocBodyEl.innerHTML = `<div class="tb-toc-empty"><span>Tidak ada materi yang cocok dengan "${esc(tocFilterQuery)}".</span></div>`;
        return;
      }

      const activeId = findActiveTocId(flat);
      let lastSection = '';
      tocBodyEl.innerHTML = `<div class="tb-toc-list">${flat.map(({ node, hasKids }) => {
        const isCurrent = node.id === activeId;
        const isCollapsed = tocCollapsedIds.has(node.id);
        const pageBadge = node.pageNum ? `<span class="tb-toc-pg">${esc(String(node.pageNum))}</span>` : '';
        const chev = hasKids
          ? `<button type="button" class="tb-toc-chev" data-tbr-toc-expand="${esc(node.id)}" aria-label="${isCollapsed ? 'Buka sub-materi' : 'Tutup sub-materi'}">${isCollapsed ? '▸' : '▾'}</button>`
          : '<span class="tb-toc-chev-sp" aria-hidden="true"></span>';
        let secHtml = '';
        if (node.sectionTitle && node.sectionTitle !== lastSection) {
          lastSection = node.sectionTitle;
          secHtml = `<div class="tb-toc-sec">${esc(node.sectionTitle)}</div>`;
        }
        return `${secHtml}<div class="tb-toc-row" data-level="${node.level || 0}">
          ${chev}
          <button type="button" class="tb-toc-item ${isCurrent ? 'is-current' : ''}" data-tbr-toc-item="${esc(node.id)}">
            <span class="tb-toc-title">${esc(node.title)}</span>
            ${pageBadge}
          </button>
        </div>`;
      }).join('')}</div>`;
    }

    function openTocDrawer() {
      if (destroyed || !tocDrawerEl) return;
      tocOpen = true;
      setChromeHidden(false);
      tocBackdropEl.hidden = false;
      tocDrawerEl.hidden = false;
      tocToggleBtn?.classList.add('is-active');
      renderTocDrawer();
      if (tocSource !== 'outline' && !tocScanned) {
        scanFrontMatterToc();
      } else {
        setTimeout(() => {
          const curEl = tocBodyEl?.querySelector('.tb-toc-item.is-current');
          try { curEl?.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch {}
        }, 30);
      }
    }

    function closeTocDrawer() {
      if (destroyed || !tocDrawerEl) return;
      tocOpen = false;
      tocBackdropEl.hidden = true;
      tocDrawerEl.hidden = true;
      tocToggleBtn?.classList.remove('is-active');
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
      const page = await getCachedPage(num);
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

    const onSyncApplied = () => {
      if (destroyed) return;
      updateBookmarkUi();
      if (tocOpen && tocTab === 'bookmarks') renderTocDrawer();
    };
    window.addEventListener('clined:sync', onSyncApplied);
    window.addEventListener('storage', onSyncApplied);

    function cleanupReader() {
      if (!destroyed && !isPreview && pdfDoc) {
        schedulePageSave(curPage, true);
      }
      destroyed = true;
      renderGen++;
      searchGen++;
      clearTimeout(shieldTimer);
      clearTimeout(pillTimer);
      clearTimeout(pageSaveTimer);
      clearTimeout(jumpBackTimer);
      clearTimeout(searchTimer);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      try { io?.disconnect(); } catch {}
      slots.forEach(releaseSlotCanvas);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('clined:sync', onSyncApplied);
      window.removeEventListener('storage', onSyncApplied);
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

    tocFilterIn?.addEventListener('input', () => {
      tocFilterQuery = tocFilterIn.value || '';
      renderTocDrawer();
    });

    layer.addEventListener('click', async e => {
      if (e.target.closest('[data-tbr-close]')) { doClose(); return; }
      if (e.target.closest('[data-tbr-toc-toggle]')) {
        if (tocOpen) closeTocDrawer();
        else openTocDrawer();
        return;
      }
      if (e.target.closest('[data-tbr-toc-close], [data-tbr-toc-backdrop]')) { closeTocDrawer(); return; }
      const tocTabBtn = e.target.closest('[data-tbr-toc-tab]');
      if (tocTabBtn) {
        const nextTab = tocTabBtn.dataset.tbrTocTab || 'outline';
        if (nextTab === 'outline' || !isPreview) {
          tocTab = nextTab;
          renderTocDrawer();
        }
        return;
      }
      const bmJumpBtn = e.target.closest('[data-tbr-bm-jump]');
      if (bmJumpBtn) {
        const pg = Number(bmJumpBtn.dataset.tbrBmJump || 0);
        if (pg >= 1) {
          closeTocDrawer();
          await jumpToDestination({ pageNum: pg, recordBack: true });
        }
        return;
      }
      const bmDelBtn = e.target.closest('[data-tbr-bm-del]');
      if (bmDelBtn) {
        const pg = Number(bmDelBtn.dataset.tbrBmDel || 0);
        if (pg >= 1 && !isPreview) {
          setPageBookmark(book.id, pg, { active: false });
          updateBookmarkUi();
          renderTocDrawer();
          toast(`Bookmark halaman ${pg} dihapus.`);
        }
        return;
      }
      if (e.target.closest('[data-tbr-download]')) {
        if (isPreview) return;
        const confirmFn = typeof window.clinedConfirm === 'function'
          ? window.clinedConfirm
          : ({ title, lines }) => Promise.resolve(window.confirm(`${title}\n\n${(lines || []).map(l => String(l).replace(/\*\*/g, '')).join('\n')}`));
        const ok = await confirmFn({
          title: 'Peringatan Sebelum Download',
          icon: '⚠️',
          tone: 'warn',
          lines: [
            `Ebook **${book.title}** ini hanya untuk **pemakaian pribadi** sebagai pembeli resmi CLINED.`,
            '**Tolong jangan menyebarkan, mengunggah ulang, atau membagikan softfile PDF ini** ke grup, drive publik, atau pihak lain.',
          ],
          ok: 'Saya Mengerti & Download',
          cancel: 'Batal',
        });
        if (!ok) return;
        const safeFile = `${String(book.title || 'CLINED-Ebook').replace(/[^a-zA-Z0-9._\- ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'CLINED-Ebook'}.pdf`;
        const a = document.createElement('a');
        a.href = `/api/textbooks/${encodeURIComponent(book.id)}/file?download=1`;
        a.download = safeFile;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast(`📥 Mengunduh "${book.title}"… Mohon jangan disebarkan ya.`);
        return;
      }
      if (e.target.closest('[data-tbr-bm-toggle]')) {
        toggleCurrentBookmark();
        return;
      }
      const tocExp = e.target.closest('[data-tbr-toc-expand]');
      if (tocExp) {
        const id = tocExp.dataset.tbrTocExpand;
        if (id) {
          if (tocCollapsedIds.has(id)) tocCollapsedIds.delete(id);
          else tocCollapsedIds.add(id);
          renderTocDrawer();
        }
        return;
      }
      const tocGoto = e.target.closest('[data-tbr-toc-goto]');
      if (tocGoto) {
        closeTocDrawer();
        await jumpToDestination({ pageNum: Number(tocGoto.dataset.tbrTocGoto || 1), recordBack: true });
        return;
      }
      if (e.target.closest('[data-tbr-toc-open-search]')) {
        closeTocDrawer();
        openSearchBar();
        return;
      }
      const tocBtn = e.target.closest('[data-tbr-toc-item]');
      if (tocBtn) {
        const node = findTocNodeById(tocItems, tocBtn.dataset.tbrTocItem);
        if (node) {
          closeTocDrawer();
          if (node.dest) {
            if (node.pageNum) {
              await jumpToDestination({ pageNum: node.pageNum, pdfTop: node.pdfTop ?? null, recordBack: true });
            } else {
              await handleLinkItemClick({ kind: 'dest', dest: node.dest });
            }
          } else if (node.entry) {
            await handleLinkItemClick({ kind: 'toc_text', entry: node.entry });
          } else if (node.pageNum) {
            await jumpToDestination({ pageNum: node.pageNum, recordBack: true });
          } else if (node.url) {
            window.open(node.url, '_blank', 'noopener,noreferrer');
          }
        }
        return;
      }
      const pdfLinkBtn = e.target.closest('[data-tbr-link-page]');
      if (pdfLinkBtn) {
        e.preventDefault();
        const pg = Number(pdfLinkBtn.dataset.tbrLinkPage || 0);
        const idx = Number(pdfLinkBtn.dataset.tbrLinkIdx || -1);
        const lnk = pageLinksCache.get(pg)?.[idx];
        if (lnk) await handleLinkItemClick(lnk);
        return;
      }
      if (e.target.closest('[data-tbr-jump-back]')) {
        const prev = jumpBackPage;
        hideJumpBack();
        if (prev) await jumpToDestination({ pageNum: prev, recordBack: false });
        return;
      }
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
      updateBookmarkUi();
      enqueuePage(curPage, true);
      if (curPage + 1 <= pdfDoc.numPages) enqueuePage(curPage + 1);
      if (curPage - 1 >= 1) enqueuePage(curPage - 1);
      // Load embedded PDF bookmarks & PageLabels from catalog in background (0 extra page fetches)
      loadOutlineToc();
    } catch (err) {
      if (destroyed) return;
      loadingEl.innerHTML = `<div class="tb-reader-err">
        <b>Gagal membuka ${isPreview ? 'preview' : 'textbook'}</b>
        <p>${esc(err?.message || 'Pastikan file PDF valid dan tersedia.')}</p>
        <button type="button" class="tb-act tb-main" data-tbr-close>Kembali</button>
      </div>`;
    }
  }

  // ── Paid Active Recall Flashcard Player (Cross-Device Synced: clined_tb_fc_v1) ──

  const FC_PROGRESS_KEY = 'clined_tb_fc_v1';

  function readFcProgress() {
    try {
      const raw = localStorage.getItem(FC_PROGRESS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeFcProgress(data) {
    try { localStorage.setItem(FC_PROGRESS_KEY, JSON.stringify(data || {})); } catch {}
  }

  function getDeckCardStatuses(deckId) {
    if (!deckId) return {};
    const all = readFcProgress();
    const d = all[deckId];
    return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
  }

  function getDeckMasteredCount(deckId) {
    const map = getDeckCardStatuses(deckId);
    let n = 0;
    for (const v of Object.values(map)) {
      if (v && v.status === 'mastered') n++;
    }
    return n;
  }

  function setDeckCardStatus(deckId, cardIndex, status) {
    if (!deckId || !cardIndex) return;
    const all = readFcProgress();
    if (!all[deckId] || typeof all[deckId] !== 'object' || Array.isArray(all[deckId])) all[deckId] = {};
    all[deckId][String(cardIndex)] = { status, at: Date.now() };
    writeFcProgress(all);
    refreshActiveBlockBanner();
  }

  function resetDeckProgress(deckId) {
    if (!deckId) return;
    const all = readFcProgress();
    const cur = all[deckId];
    if (!cur || typeof cur !== 'object') return;
    const now = Date.now();
    for (const k of Object.keys(cur)) {
      cur[k] = { status: 'again', at: now };
    }
    writeFcProgress(all);
    refreshActiveBlockBanner();
  }

  async function openFlashcardModal(book, { preview = false } = {}) {
    if (!book || !book.id) return;
    const isPreview = Boolean(preview);
    if (!book.hasDeck) {
      toast('Deck flashcard untuk blok ini belum diunggah.', true);
      return;
    }
    if (S.readerEl) closeReader();

    const u = currentUser() || {};
    const canBuyFromPreview = isPreview && !book.unlocked && book.priceIdr > 0;

    const layer = document.createElement('div');
    layer.className = 'tb-reader-layer tb-fc-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', `${isPreview ? 'Preview ' : ''}Flashcard ${book.title}`);
    layer.innerHTML = `
      <div class="tb-fc-head">
        <div class="tb-reader-bar">
          <div class="tb-reader-title-wrap">
            <button type="button" class="tb-r-btn" data-tbfc-close aria-label="Tutup flashcard"><span class="tb-nowrap">←<span class="tb-r-close-lbl"> Tutup</span></span></button>
            ${isPreview ? '<span class="tb-preview-badge">PREVIEW</span>' : ''}
            <strong class="tb-reader-title" title="${esc(book.title)}">${esc(book.title)}</strong>
          </div>
          <div class="tb-reader-controls">
            ${canBuyFromPreview ? `<button type="button" class="tb-r-buy-btn" data-tbfc-buy><span class="tb-nowrap">🔓 Beli ${esc(fmtRp(book.priceIdr))}</span></button>` : ''}
            <span class="tb-fc-stat-pill" data-tbfc-stat>…</span>
            ${!isPreview ? '<button type="button" class="tb-r-btn" data-tbfc-shuffle aria-label="Acak urutan kartu" title="Acak kartu">🔀</button>' : ''}
            ${!isPreview ? '<button type="button" class="tb-r-btn" data-tbfc-reset aria-label="Ulangi progres hafalan" title="Reset progres">↺</button>' : ''}
          </div>
        </div>
        <div class="tb-fc-filterbar" data-tbfc-filters hidden>
          <select class="tb-fc-dept-sel" data-tbfc-dept aria-label="Filter departemen"></select>
          <div class="tb-fc-modes" data-tbfc-modes>
            <button type="button" class="tb-fc-mode-btn is-active" data-tbfc-mode="all">Semua</button>
            <button type="button" class="tb-fc-mode-btn" data-tbfc-mode="unmastered">Belum Hafal</button>
            <button type="button" class="tb-fc-mode-btn" data-tbfc-mode="again">Ulangi</button>
            <button type="button" class="tb-fc-mode-btn" data-tbfc-mode="mastered">Hafal</button>
          </div>
        </div>
        <div class="tb-fc-prog-track"><div class="tb-fc-prog-fill" data-tbfc-prog></div></div>
      </div>
      <div class="tb-fc-stage" data-tbfc-stage>
        <div class="tb-reader-loading" data-tbfc-loading>
          <div class="tb-spinner" aria-hidden="true"></div>
          <div>${isPreview ? 'Memuat preview flashcard…' : 'Memuat deck flashcard…'}</div>
          <small>Ketuk kartu atau tekan Spasi untuk melihat jawaban</small>
        </div>
        <div class="tb-fc-arena" data-tbfc-arena hidden></div>
      </div>
      <div class="tb-fc-dock" data-tbfc-dock hidden></div>
      <div class="tb-privacy-shield" data-tbfc-shield hidden>
        <div class="tb-privacy-box">
          <span class="tb-privacy-ico" aria-hidden="true">🔒</span>
          <strong data-tbfc-shield-title>Layar Dilindungi</strong>
          <p data-tbfc-shield-msg>Flashcard berbayar ini dilindungi khusus akun @${esc(u.username || 'clined')}.</p>
          <button type="button" class="tb-act tb-main tb-sm" data-tbfc-resume hidden><span class="tb-nowrap">Lanjutkan Belajar</span></button>
        </div>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.readerEl = layer;

    const loadingEl = layer.querySelector('[data-tbfc-loading]');
    const arenaEl = layer.querySelector('[data-tbfc-arena]');
    const dockEl = layer.querySelector('[data-tbfc-dock]');
    const filtersEl = layer.querySelector('[data-tbfc-filters]');
    const deptSel = layer.querySelector('[data-tbfc-dept]');
    const modesEl = layer.querySelector('[data-tbfc-modes]');
    const statEl = layer.querySelector('[data-tbfc-stat]');
    const progFillEl = layer.querySelector('[data-tbfc-prog]');
    const shuffleBtn = layer.querySelector('[data-tbfc-shuffle]');
    const shieldEl = layer.querySelector('[data-tbfc-shield]');
    const shieldTitleEl = layer.querySelector('[data-tbfc-shield-title]');
    const shieldMsgEl = layer.querySelector('[data-tbfc-shield-msg]');
    const resumeBtn = layer.querySelector('[data-tbfc-resume]');

    let destroyed = false;
    let deckData = null;
    let allCards = [];
    let viewCards = [];
    let curIdx = 0;
    let flipped = false;
    let atPreviewGate = false;
    let activeDept = 'all';
    let activeMode = 'all';
    let shuffled = false;
    let shieldManualLock = false;
    let shieldLockedUntil = 0;
    let shieldTimer = null;
    const isDesktopPointer = Boolean(window.matchMedia?.('(pointer: fine)')?.matches);

    function showShield({ locked = false, title = 'Layar Dilindungi', message = '' } = {}) {
      if (destroyed) return;
      layer.classList.add('is-shielded');
      shieldEl.hidden = false;
      shieldTitleEl.textContent = title;
      shieldMsgEl.textContent = message || `Flashcard ini dilindungi khusus akun @${u.username || 'clined'}.`;
      if (locked) {
        shieldManualLock = true;
        shieldLockedUntil = Date.now() + 1500;
        resumeBtn.hidden = false;
        resumeBtn.disabled = true;
        clearTimeout(shieldTimer);
        shieldTimer = setTimeout(() => { if (!destroyed) resumeBtn.disabled = false; }, 1500);
      } else if (!shieldManualLock) {
        resumeBtn.hidden = true;
      }
    }

    function hideShield(force = false) {
      if (destroyed) return;
      if (!force && shieldManualLock) return;
      if (force && Date.now() < shieldLockedUntil) return;
      shieldManualLock = false;
      layer.classList.remove('is-shielded');
      shieldEl.hidden = true;
      resumeBtn.hidden = true;
    }

    function computeFilteredCards(keepIndex = false) {
      const statuses = isPreview ? {} : getDeckCardStatuses(book.id);
      const prevCard = keepIndex ? viewCards[curIdx] : null;
      let list = allCards.filter(c => {
        if (!isPreview && activeDept !== 'all' && c.dept !== activeDept) return false;
        if (!isPreview && activeMode !== 'all') {
          const st = statuses[String(c.index)]?.status || '';
          if (activeMode === 'mastered' && st !== 'mastered') return false;
          if (activeMode === 'again' && st !== 'again' && st !== 'hard') return false;
          if (activeMode === 'unmastered' && st === 'mastered') return false;
        }
        return true;
      });
      if (shuffled) {
        list = [...list];
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
      }
      viewCards = list;
      if (prevCard) {
        const nextPos = viewCards.findIndex(c => c.index === prevCard.index);
        curIdx = nextPos >= 0 ? nextPos : 0;
      } else {
        curIdx = 0;
      }
      flipped = false;
      atPreviewGate = false;
    }

    function updateHeaderStats() {
      if (!deckData) return;
      if (isPreview) {
        statEl.textContent = `Preview ${Math.min(curIdx + 1, viewCards.length)} / ${viewCards.length} (${deckData.totalCards} total)`;
      } else {
        const mastered = getDeckMasteredCount(book.id);
        statEl.textContent = `✓ ${mastered}/${allCards.length} Hafal`;
      }
      const pct = viewCards.length
        ? (atPreviewGate ? 100 : Math.min(100, Math.round(((curIdx + 1) / viewCards.length) * 100)))
        : 0;
      if (progFillEl) progFillEl.style.width = `${pct}%`;
    }

    function renderCard() {
      if (destroyed || !deckData) return;
      updateHeaderStats();

      if (atPreviewGate) {
        arenaEl.innerHTML = `
          <div class="tb-fc-gate">
            <span class="tb-fc-gate-ico" aria-hidden="true">🔒</span>
            <strong>Akhir Preview (${viewCards.length} dari ${deckData.totalCards} Kartu)</strong>
            <p>Buka seluruh <b>${deckData.totalCards} kartu Active Recall</b> lengkap filter ${deckData.departments?.length || 1} departemen &amp; sinkronisasi progres hafalan antar-perangkat.</p>
            <div class="tb-preview-end-acts">
              ${book.priceIdr > 0 ? `<button type="button" class="tb-act tb-main" data-tbfc-buy><span class="tb-nowrap">🔓 Beli Full ${esc(fmtRp(book.priceIdr))}</span></button>` : ''}
              <button type="button" class="tb-r-btn" data-tbfc-restart-preview><span class="tb-nowrap">↺ Ulangi Preview</span></button>
              <button type="button" class="tb-r-btn" data-tbfc-see-plans><span class="tb-nowrap">✨ Paket Semua Akses</span></button>
            </div>
          </div>
        `;
        dockEl.innerHTML = '';
        dockEl.hidden = true;
        return;
      }

      if (!viewCards.length) {
        arenaEl.innerHTML = `
          <div class="tb-fc-empty">
            <strong>🎉 Tidak ada kartu di filter ini</strong>
            <p>${activeMode === 'unmastered' || activeMode === 'again'
              ? 'Semua kartu pada filter ini sudah kamu kuasai! Ganti filter ke "Semua" atau pilih departemen lain.'
              : 'Belum ada kartu yang cocok dengan filter aktif.'}</p>
            <button type="button" class="tb-act tb-main tb-sm" data-tbfc-clear-filter><span class="tb-nowrap">Tampilkan Semua Kartu</span></button>
          </div>
        `;
        dockEl.innerHTML = '';
        dockEl.hidden = true;
        return;
      }

      const card = viewCards[curIdx];
      const statuses = isPreview ? {} : getDeckCardStatuses(book.id);
      const st = statuses[String(card.index)]?.status || '';
      const statusBadge = st === 'mastered'
        ? '<span class="tb-fc-badge is-mastered">✓ Hafal</span>'
        : (st === 'hard'
            ? '<span class="tb-fc-badge is-hard">🤔 Ragu</span>'
            : (st === 'again' ? '<span class="tb-fc-badge is-again">🔁 Ulangi</span>' : ''));

      function renderDock() {
        dockEl.hidden = false;
        if (!flipped) {
          dockEl.innerHTML = `
            <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-prev ${curIdx <= 0 ? 'disabled' : ''} aria-label="Kartu sebelumnya">‹</button>
            <button type="button" class="tb-act tb-main tb-fc-flip-btn" data-tbfc-flip><span class="tb-nowrap">🔄 Lihat Jawaban</span></button>
            <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-next aria-label="Kartu berikutnya">›</button>
          `;
        } else if (isPreview) {
          const isLastPreview = curIdx >= viewCards.length - 1;
          dockEl.innerHTML = `
            <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-prev ${curIdx <= 0 ? 'disabled' : ''} aria-label="Kartu sebelumnya">‹</button>
            <button type="button" class="tb-r-btn tb-fc-flip-btn" data-tbfc-flip><span class="tb-nowrap">↩ Soal</span></button>
            <button type="button" class="tb-act tb-main tb-fc-flip-btn" data-tbfc-next><span class="tb-nowrap">${isLastPreview ? '🔓 Buka Semua' : 'Kartu Berikutnya ›'}</span></button>
          `;
        } else {
          dockEl.innerHTML = `
            <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-prev ${curIdx <= 0 ? 'disabled' : ''} aria-label="Kartu sebelumnya">‹</button>
            <button type="button" class="tb-fc-rate is-again" data-tbfc-rate="again"><span class="tb-nowrap">🔁 Ulangi</span><small>1</small></button>
            <button type="button" class="tb-fc-rate is-hard" data-tbfc-rate="hard"><span class="tb-nowrap">🤔 Ragu</span><small>2</small></button>
            <button type="button" class="tb-fc-rate is-mastered" data-tbfc-rate="mastered"><span class="tb-nowrap">✅ Hafal</span><small>3</small></button>
            <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-next ${curIdx >= viewCards.length - 1 ? 'disabled' : ''} aria-label="Kartu berikutnya">›</button>
          `;
        }
      }

      arenaEl.innerHTML = `
        <div class="tb-fc-meta-row">
          <span class="tb-fc-counter">Kartu ${curIdx + 1} / ${viewCards.length}</span>
          <div class="tb-fc-meta-right">
            ${card.deptLabel ? `<span class="tb-fc-dept-chip">${esc(card.deptLabel)}</span>` : ''}
            ${statusBadge}
          </div>
        </div>
        <div class="tb-fc-card ${flipped ? 'is-flipped' : ''}" data-tbfc-card role="button" tabindex="0" aria-label="${flipped ? 'Sisi jawaban, ketuk untuk kembali ke soal' : 'Sisi soal, ketuk untuk lihat jawaban'}">
          <div class="tb-fc-inner">
            <div class="tb-fc-face is-front">
              <div class="tb-fc-face-body">${card.frontHtml}</div>
              <div class="tb-fc-face-hint">👆 Ketuk kartu atau tekan Spasi untuk lihat jawaban</div>
            </div>
            <div class="tb-fc-face is-back">
              <div class="tb-fc-face-body">${card.backHtml}</div>
              <div class="tb-fc-face-hint">💡 Jawaban · Nilai tingkat penguasaanmu di bawah</div>
            </div>
          </div>
        </div>
      `;

      renderDock();
    }

    function toggleFlip() {
      if (atPreviewGate || !viewCards.length) return;
      flipped = !flipped;
      const cardEl = arenaEl.querySelector('[data-tbfc-card]');
      if (!cardEl) {
        renderCard();
        return;
      }
      cardEl.classList.toggle('is-flipped', flipped);
      cardEl.setAttribute('aria-label', flipped ? 'Sisi jawaban, ketuk untuk kembali ke soal' : 'Sisi soal, ketuk untuk lihat jawaban');
      dockEl.hidden = false;
      if (!flipped) {
        dockEl.innerHTML = `
          <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-prev ${curIdx <= 0 ? 'disabled' : ''} aria-label="Kartu sebelumnya">‹</button>
          <button type="button" class="tb-act tb-main tb-fc-flip-btn" data-tbfc-flip><span class="tb-nowrap">🔄 Lihat Jawaban</span></button>
          <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-next aria-label="Kartu berikutnya">›</button>
        `;
      } else if (isPreview) {
        const isLastPreview = curIdx >= viewCards.length - 1;
        dockEl.innerHTML = `
          <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-prev ${curIdx <= 0 ? 'disabled' : ''} aria-label="Kartu sebelumnya">‹</button>
          <button type="button" class="tb-r-btn tb-fc-flip-btn" data-tbfc-flip><span class="tb-nowrap">↩ Soal</span></button>
          <button type="button" class="tb-act tb-main tb-fc-flip-btn" data-tbfc-next><span class="tb-nowrap">${isLastPreview ? '🔓 Buka Semua' : 'Kartu Berikutnya ›'}</span></button>
        `;
      } else {
        dockEl.innerHTML = `
          <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-prev ${curIdx <= 0 ? 'disabled' : ''} aria-label="Kartu sebelumnya">‹</button>
          <button type="button" class="tb-fc-rate is-again" data-tbfc-rate="again"><span class="tb-nowrap">🔁 Ulangi</span><small>1</small></button>
          <button type="button" class="tb-fc-rate is-hard" data-tbfc-rate="hard"><span class="tb-nowrap">🤔 Ragu</span><small>2</small></button>
          <button type="button" class="tb-fc-rate is-mastered" data-tbfc-rate="mastered"><span class="tb-nowrap">✅ Hafal</span><small>3</small></button>
          <button type="button" class="tb-r-btn tb-fc-nav" data-tbfc-next ${curIdx >= viewCards.length - 1 ? 'disabled' : ''} aria-label="Kartu berikutnya">›</button>
        `;
      }
    }

    function goNext() {
      if (!viewCards.length) return;
      if (curIdx < viewCards.length - 1) {
        curIdx++;
        flipped = false;
        renderCard();
      } else if (isPreview && canBuyFromPreview) {
        atPreviewGate = true;
        renderCard();
      } else {
        toast('🎉 Selesai 1 putaran deck ini! Ketuk 🔀 Acak atau ganti filter untuk lanjut.');
      }
    }

    function goPrev() {
      if (atPreviewGate) {
        atPreviewGate = false;
        flipped = false;
        renderCard();
        return;
      }
      if (curIdx > 0) {
        curIdx--;
        flipped = false;
        renderCard();
      }
    }

    function rateCurrent(status) {
      if (isPreview || !viewCards.length || atPreviewGate) return;
      const card = viewCards[curIdx];
      if (!card) return;
      setDeckCardStatus(book.id, card.index, status);
      if (status === 'again' && viewCards.length > 2) {
        // Sisipkan kembali kartu yang perlu diulang 3 langkah ke depan dalam sesi ini
        const insertAt = Math.min(viewCards.length, curIdx + 4);
        viewCards.splice(insertAt, 0, card);
      }
      if (activeMode !== 'all') {
        const prevIdx = curIdx;
        computeFilteredCards(false);
        curIdx = Math.min(prevIdx, Math.max(0, viewCards.length - 1));
        renderCard();
        return;
      }
      goNext();
    }

    const blockEv = e => e.preventDefault();
    const onKeyDown = e => {
      if (!S.readerEl) return;
      const k = String(e.key || '').toLowerCase();
      if (k === 'printscreen' || e.keyCode === 44 || (e.metaKey && e.shiftKey && ['3', '4', '5', '6'].includes(k)) || ((e.ctrlKey || e.metaKey) && ['p', 's', 'u'].includes(k))) {
        e.preventDefault();
        showShield({ locked: true, title: 'Tangkapan Layar Diblokir', message: `Screenshot & simpan dinonaktifkan pada flashcard berbayar (@${u.username || 'clined'}).` });
        toast('⚠️ Screenshot & simpan dinonaktifkan pada flashcard berbayar.', true);
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); closeReader(); return; }
      if (document.activeElement === deptSel) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (atPreviewGate || !viewCards.length) return;
        e.preventDefault();
        toggleFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (flipped && !isPreview && (k === '1' || k === '2' || k === '3')) {
        e.preventDefault();
        rateCurrent(k === '1' ? 'again' : (k === '2' ? 'hard' : 'mastered'));
      }
    };
    const onBlur = () => { if (isDesktopPointer) showShield({ locked: false }); };
    const onVis = () => {
      if (document.visibilityState !== 'visible') showShield({ locked: false });
      else if (!isDesktopPointer || document.hasFocus()) hideShield(false);
    };
    const onFocus = () => { if (document.visibilityState === 'visible') hideShield(false); };
    const onSync = () => { if (!destroyed && deckData) updateHeaderStats(); };

    layer.addEventListener('contextmenu', blockEv);
    layer.addEventListener('copy', blockEv);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('clined:sync', onSync);
    document.addEventListener('visibilitychange', onVis);
    resumeBtn.addEventListener('click', () => hideShield(true));
    shieldEl.addEventListener('click', () => { if (!shieldManualLock) hideShield(false); });

    S.readerCleanup = () => {
      destroyed = true;
      clearTimeout(shieldTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('clined:sync', onSync);
      document.removeEventListener('visibilitychange', onVis);
    };

    deptSel?.addEventListener('change', () => {
      activeDept = deptSel.value || 'all';
      computeFilteredCards(false);
      renderCard();
    });

    layer.addEventListener('click', async e => {
      if (e.target.closest('[data-tbfc-close]')) { closeReader(); return; }
      if (e.target.closest('[data-tbfc-buy]')) {
        closeReader();
        await startCheckout({ itemType: 'book', textbookId: book.id });
        return;
      }
      if (e.target.closest('[data-tbfc-see-plans]')) {
        closeReader();
        openLibraryModal('books');
        return;
      }
      if (e.target.closest('[data-tbfc-restart-preview]')) {
        atPreviewGate = false;
        curIdx = 0;
        flipped = false;
        renderCard();
        return;
      }
      if (e.target.closest('[data-tbfc-clear-filter]')) {
        activeDept = 'all';
        activeMode = 'all';
        if (deptSel) deptSel.value = 'all';
        modesEl?.querySelectorAll('[data-tbfc-mode]').forEach(b => b.classList.toggle('is-active', b.dataset.tbfcMode === 'all'));
        computeFilteredCards(false);
        renderCard();
        return;
      }
      if (e.target.closest('[data-tbfc-shuffle]')) {
        shuffled = !shuffled;
        shuffleBtn?.classList.toggle('is-active', shuffled);
        computeFilteredCards(false);
        renderCard();
        toast(shuffled ? '🔀 Urutan kartu diacak.' : 'Urutan kartu dikembalikan berurutan.');
        return;
      }
      if (e.target.closest('[data-tbfc-reset]')) {
        if (typeof window.confirm === 'function' && !window.confirm('Reset seluruh status hafalan untuk deck flashcard ini?')) return;
        resetDeckProgress(book.id);
        computeFilteredCards(false);
        renderCard();
        toast('Progres hafalan deck direset.');
        return;
      }
      const modeBtn = e.target.closest('[data-tbfc-mode]');
      if (modeBtn) {
        activeMode = modeBtn.dataset.tbfcMode || 'all';
        modesEl?.querySelectorAll('[data-tbfc-mode]').forEach(b => b.classList.toggle('is-active', b === modeBtn));
        computeFilteredCards(false);
        renderCard();
        return;
      }
      const zoomImg = e.target.closest('[data-tbfc-zoom]');
      if (zoomImg) {
        e.stopPropagation();
        const src = zoomImg.getAttribute('data-tbfc-zoom') || zoomImg.getAttribute('src') || '';
        const alt = zoomImg.getAttribute('alt') || 'Visual Klinis';
        if (src) {
          const z = document.createElement('div');
          z.className = 'tb-fc-zoom-layer';
          z.innerHTML = `<div class="tb-fc-zoom-box"><button type="button" class="tb-close-btn tb-fc-zoom-close" aria-label="Tutup">✕</button><img src="${esc(src)}" alt="${esc(alt)}" /><div class="tb-fc-zoom-cap">${esc(alt)} · Ketuk untuk tutup</div></div>`;
          z.addEventListener('click', () => z.remove());
          document.body.appendChild(z);
        }
        return;
      }
      if (e.target.closest('[data-tbfc-flip]') || e.target.closest('[data-tbfc-card]')) {
        toggleFlip();
        return;
      }
      if (e.target.closest('[data-tbfc-prev]')) { goPrev(); return; }
      if (e.target.closest('[data-tbfc-next]')) { goNext(); return; }
      const rateBtn = e.target.closest('[data-tbfc-rate]');
      if (rateBtn) { rateCurrent(rateBtn.dataset.tbfcRate); }
    });

    try {
      const endpoint = `/api/textbooks/${encodeURIComponent(book.id)}/${isPreview ? 'deck-preview' : 'deck'}`;
      const res = await api(endpoint);
      if (destroyed) return;
      deckData = res.deck;
      allCards = Array.isArray(deckData?.cards) ? deckData.cards : [];
      if (!allCards.length) throw new Error('Deck flashcard kosong.');

      if (!isPreview && filtersEl) {
        const depts = Array.isArray(deckData.departments) ? deckData.departments : [];
        if (deptSel) {
          deptSel.innerHTML = `<option value="all">Semua Departemen (${allCards.length})</option>` +
            depts.map(d => `<option value="${esc(d.id)}">${esc(d.label)} (${d.count})</option>`).join('');
          deptSel.hidden = depts.length <= 1;
        }
        filtersEl.hidden = false;
      }

      computeFilteredCards(false);
      loadingEl.hidden = true;
      arenaEl.hidden = false;
      renderCard();
    } catch (err) {
      if (destroyed) return;
      loadingEl.innerHTML = `<div class="tb-reader-err">
        <b>Gagal membuka ${isPreview ? 'preview flashcard' : 'flashcard'}</b>
        <p>${esc(err?.message || 'Pastikan deck flashcard tersedia.')}</p>
        <button type="button" class="tb-act tb-main" data-tbfc-close>Kembali</button>
      </div>`;
    }
  }

  // ── Library Modal (Editorial Clean Catalog + Compact Plans + Orders) ─────

  async function openLibraryModal(initialView = 'books', opts = {}) {
    if (!currentUser()) {
      toast('Silakan masuk terlebih dahulu untuk membuka Shop.', true);
      return;
    }
    loadPdfJs().catch(() => {});
    closeModal();
    S.libView = initialView;
    S.activeBlock = String(opts.blockCode || '').replace(/\s+/g, ' ').trim().toUpperCase();
    const validCatIds = new Set(CATS.map(c => c.id));
    if (opts.category && validCatIds.has(String(opts.category))) {
      S.activeCat = String(opts.category);
    } else if (opts.shopTab === 'flashcard') {
      S.activeCat = 'flashcard_blok';
    } else if (opts.shopTab === 'ebook') {
      S.activeCat = 'catatan_blok';
    } else {
      S.activeCat = 'all';
    }
    if (S.activeBlock) S.searchQuery = '';

    const layer = document.createElement('div');
    layer.className = 'tb-modal-layer';
    layer.innerHTML = `
      <div class="tb-modal-card" role="dialog" aria-modal="true" aria-label="Shop CLINED">
        <div class="tb-modal-head">
          <div class="tb-modal-head-lead">
            <span class="tb-modal-ico" aria-hidden="true">🛍️</span>
            <div class="tb-modal-head-title">
              <h3 data-tb-modal-title>${S.activeBlock ? `Shop · BLOK ${esc(S.activeBlock)}` : 'Shop'}</h3>
              <small data-tb-modal-sub>Catatan Blok PDF &amp; Flashcard Blok CLINED</small>
            </div>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-head-btn" data-tb-toggle-view><span class="tb-nowrap">🧾 Riwayat</span></button>
            ${isAdmin() ? '<button type="button" class="tb-head-btn" data-tb-open-admin><span class="tb-nowrap">⚙️ Kelola</span></button>' : ''}
            <button type="button" class="tb-close-btn" data-tb-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-modal-body" data-tb-body>
          <div class="tb-loading-box">Memuat katalog shop…</div>
        </div>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const bodyEl = layer.querySelector('[data-tb-body]');
    const titleEl = layer.querySelector('[data-tb-modal-title]');
    const subEl = layer.querySelector('[data-tb-modal-sub]');
    const toggleViewBtn = layer.querySelector('[data-tb-toggle-view]');

    function renderBooksView() {
      toggleViewBtn.innerHTML = '<span class="tb-nowrap">🧾 Riwayat</span>';
      if (titleEl) titleEl.textContent = S.activeBlock ? `Shop · BLOK ${S.activeBlock}` : 'Shop';
      const scopeList = S.activeBlock
        ? S.textbooks.filter(b => String(b.blockCode || '').trim().toUpperCase() === S.activeBlock)
        : S.textbooks;
      const ebookItems = scopeList.filter(b => matchesShopTab(b, 'ebook'));
      const fcItems = scopeList.filter(b => matchesShopTab(b, 'flashcard'));
      if (subEl) {
        subEl.textContent = S.activeBlock
          ? `BLOK ${S.activeBlock} · ${ebookItems.length} Catatan Blok & ${fcItems.length} Flashcard Blok`
          : (scopeList.length > 0
              ? `${ebookItems.length} Catatan Blok · ${fcItems.length} Flashcard Blok siap dipakai di web`
              : 'Catatan Blok PDF & Flashcard Blok CLINED');
      }
      const acc = S.access;
      const accessHtml = acc.hasAllAccess
        ? `<div class="tb-access-strip">
            <div>
              <strong>✨ Akses Penuh Aktif</strong>
              <small>${acc.isAdmin ? 'Mode Admin · Semua item Shop terbuka' : (acc.isLifetime ? 'Akses Seumur Hidup' : `Aktif sampai ${esc(fmtDate(acc.expiresAt))}`)}</small>
            </div>
            <span class="tb-access-pill">AKTIF ✓</span>
          </div>`
        : (S.plans.length
            ? `<section class="tb-plans-wrap">
                <div class="tb-plans-head">
                  <strong>Buka Semua di Shop</strong>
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
              <strong>🛍️ Shop · BLOK ${esc(S.activeBlock)}</strong>
              <small>Pilih Semua, Catatan Blok, atau Flashcard Blok</small>
            </div>
            <button type="button" class="tb-act tb-sm" data-tb-clear-block><span class="tb-nowrap">Lihat Semua</span></button>
          </div>`
        : '';

      const q = S.searchQuery.trim().toLowerCase();
      const filtered = scopeList.filter(b => {
        if (S.activeCat === 'catatan_blok' && !matchesShopTab(b, 'ebook')) return false;
        if (S.activeCat === 'flashcard_blok' && !matchesShopTab(b, 'flashcard')) return false;
        if (q) {
          const hay = `${b.title} ${b.author} ${b.edition} ${b.description} ${b.blockCode || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const gridMod = filtered.length === 1 ? ' is-single' : (filtered.length === 2 ? ' is-pair' : '');
      const booksHtml = filtered.length
        ? `<div class="tb-books-grid${gridMod}">
            ${filtered.map(b => {
              const isFc = S.activeCat === 'flashcard_blok' ? (isFlashcardProduct(b) || b.hasDeck) : isFlashcardProduct(b);
              const cover = b.coverUrl
                ? `<img src="${esc(b.coverUrl)}" alt="" loading="lazy">`
                : `<div class="tb-cover-fallback cat-${esc(b.category)}"><span>${isFc ? '🃏' : '📖'}</span><small>${esc(isFc && b.deckCardCount ? `${b.deckCardCount} Kartu` : (b.blockCode ? `BLOK ${b.blockCode}` : catLabel(b.category)))}</small></div>`;
              const statusPill = b.unlocked
                ? `<span class="tb-book-pill open">${b.priceIdr === 0 ? 'Gratis' : 'Terbuka ✓'}</span>`
                : `<span class="tb-book-pill locked">${esc(fmtRp(b.priceIdr))}</span>`;
              const metaBits = [isFc && b.deckCardCount ? `${b.deckCardCount} Kartu` : '', b.author, b.edition].filter(Boolean);
              const catInfo = CATS.find(c => c.id === b.category) || (isFc ? CATS[2] : CATS[1]);
              const tagsHtml = `<div class="tb-book-tags">
                ${b.blockCode ? `<span class="tb-block-tag">BLOK ${esc(b.blockCode)}</span>` : ''}
                ${catInfo ? `<span class="tb-book-cat-pill">${catInfo.ico} ${esc(catInfo.label)}</span>` : ''}
              </div>`;
              const descText = String(b.description || '').trim();
              const canFcPreview = b.hasDeck && b.deckPreviewCount > 0;
              const coverActionAttr = b.unlocked
                ? (isFc && b.hasDeck ? ` data-tb-fc="${esc(b.id)}"` : (b.hasPdf ? ` data-tb-read="${esc(b.id)}"` : ''))
                : (isFc && canFcPreview ? ` data-tb-fc-preview="${esc(b.id)}"` : (b.hasPreview ? ` data-tb-preview="${esc(b.id)}"` : ''));
              let cta;
              if (b.unlocked) {
                if (b.hasDeck && b.hasPdf) {
                  cta = `<div class="tb-book-cta-row">
                    <button type="button" class="tb-act tb-main" data-tb-read="${esc(b.id)}"><span class="tb-nowrap">📖 Baca</span></button>
                    <button type="button" class="tb-act" data-tb-fc="${esc(b.id)}"><span class="tb-nowrap">🃏 Flashcard</span></button>
                  </div>`;
                } else if (isFc) {
                  cta = b.hasDeck
                    ? `<button type="button" class="tb-act tb-main" data-tb-fc="${esc(b.id)}"><span class="tb-nowrap">🃏 Mulai Flashcard</span></button>`
                    : `<button type="button" class="tb-act" disabled><span class="tb-nowrap">Deck segera</span></button>`;
                } else {
                  cta = b.hasPdf
                    ? `<button type="button" class="tb-act tb-main" data-tb-read="${esc(b.id)}"><span class="tb-nowrap">📖 Baca${filtered.length === 1 ? ' Sekarang' : ''}</span></button>`
                    : `<button type="button" class="tb-act" disabled><span class="tb-nowrap">PDF segera</span></button>`;
                }
              } else if (isFc && canFcPreview) {
                cta = `<div class="tb-book-cta-row">
                  <button type="button" class="tb-act" data-tb-fc-preview="${esc(b.id)}"><span class="tb-nowrap">👀 Coba ${b.deckPreviewCount}</span></button>
                  <button type="button" class="tb-act tb-buy" data-tb-buy-book="${esc(b.id)}"><span class="tb-nowrap">Beli ${esc(fmtRp(b.priceIdr))}</span></button>
                </div>`;
              } else if (b.hasPreview) {
                cta = `<div class="tb-book-cta-row">
                  <button type="button" class="tb-act" data-tb-preview="${esc(b.id)}"><span class="tb-nowrap">👀 Preview</span></button>
                  <button type="button" class="tb-act tb-buy" data-tb-buy-book="${esc(b.id)}"><span class="tb-nowrap">Beli ${esc(fmtRp(b.priceIdr))}</span></button>
                </div>`;
              } else {
                cta = `<button type="button" class="tb-act tb-buy" data-tb-buy-book="${esc(b.id)}"><span class="tb-nowrap">Beli ${esc(fmtRp(b.priceIdr))}</span></button>`;
              }
              return `<article class="tb-book-card${isFc ? ' is-flashcard' : ''}">
                <div class="tb-book-cover${isFc ? ' is-flashcard' : ''}${coverActionAttr ? ' is-clickable' : ''}"${coverActionAttr}>
                  ${cover}
                  ${statusPill}
                  ${b.badge ? `<span class="tb-book-ribbon">${esc(b.badge)}</span>` : ''}
                </div>
                <div class="tb-book-body">
                  ${tagsHtml}
                  <h4>${esc(b.title)}</h4>
                  ${metaBits.length ? `<div class="tb-book-meta">${esc(metaBits.join(' · '))}</div>` : ''}
                  ${descText ? `<p class="tb-book-desc">${esc(descText)}</p>` : ''}
                  <div class="tb-book-foot">${cta}</div>
                </div>
              </article>`;
            }).join('')}
          </div>`
        : `<div class="tb-empty">
            ${scopeList.length === 0
              ? (S.activeBlock
                  ? `Belum ada produk untuk BLOK ${esc(S.activeBlock)}. Klik <b>Lihat Semua</b> untuk menjelajah koleksi lainnya.`
                  : (isAdmin()
                      ? 'Belum ada produk di Shop. Klik <b>⚙️ Kelola</b> di pojok kanan atas untuk menambahkan.'
                      : 'Koleksi Shop sedang disiapkan. Nantikan segera!'))
              : 'Tidak ada produk yang cocok dengan filter atau pencarian.'}
          </div>`;

      const catsHtml = `<div class="tb-cats">
        ${CATS.map(c => `<button type="button" class="tb-cat-chip ${S.activeCat === c.id ? 'active' : ''}" data-tb-cat="${c.id}"><span class="tb-nowrap">${c.ico} ${esc(c.label)}</span></button>`).join('')}
      </div>`;

      const toolbarHtml = S.activeBlock
        ? catsHtml
        : `<div class="tb-toolbar">
            <div class="tb-search-wrap">
              <span class="tb-search-ico" aria-hidden="true">🔍</span>
              <input type="search" class="tb-search" data-tb-search placeholder="Cari catatan blok atau flashcard…" value="${esc(S.searchQuery)}">
            </div>
            ${catsHtml}
          </div>`;

      bodyEl.innerHTML = S.activeBlock
        ? `${blockFilterHtml}${toolbarHtml}${booksHtml}${accessHtml}`
        : `${toolbarHtml}${booksHtml}${accessHtml}`;
    }

    async function renderOrdersView() {
      toggleViewBtn.innerHTML = '<span class="tb-nowrap">← Katalog</span>';
      if (subEl) subEl.textContent = 'Riwayat transaksi & status pembayaran';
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
    S.refreshModalView = () => {
      if (S.modalEl === layer) renderCurrentView();
    };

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
      const fcPrevBtn = e.target.closest('[data-tb-fc-preview]');
      if (fcPrevBtn) {
        const book = S.textbooks.find(x => x.id === fcPrevBtn.dataset.tbFcPreview);
        if (book) openFlashcardModal(book, { preview: true });
        return;
      }
      const fcPlayBtn = e.target.closest('[data-tb-fc]');
      if (fcPlayBtn) {
        const book = S.textbooks.find(x => x.id === fcPlayBtn.dataset.tbFc);
        if (book) openFlashcardModal(book);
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
    S.prefillCategory = String(opts.prefillCategory || '').trim();
    S.showBookForm = Boolean(S.prefillBlockCode || S.prefillCategory);
    S.showPlanForm = false;
    S.showGrantForm = false;

    const layer = document.createElement('div');
    layer.className = 'tb-modal-layer';
    layer.innerHTML = `
      <div class="tb-modal-card" role="dialog" aria-modal="true" aria-label="Kelola Textbook">
        <div class="tb-modal-head">
          <div class="tb-modal-head-lead">
            <span class="tb-modal-ico is-warn" aria-hidden="true">⚙️</span>
            <div class="tb-modal-head-title">
              <h3>Kelola Shop</h3>
              <small>Katalog Ebook PDF, deck Flashcard .tsv, paket akses, &amp; pesanan</small>
            </div>
          </div>
          <div class="tb-head-acts">
            <button type="button" class="tb-head-btn" data-tba-preview><span class="tb-nowrap">👀 Shop</span></button>
            <button type="button" class="tb-close-btn" data-tba-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="tb-admin-tabs">
          <button type="button" class="tb-cat-chip" data-tba-tab="books"><span class="tb-nowrap">🛍️ Produk</span></button>
          <button type="button" class="tb-cat-chip" data-tba-tab="plans"><span class="tb-nowrap">💳 Paket</span></button>
          <button type="button" class="tb-cat-chip" data-tba-tab="access"><span class="tb-nowrap">🔑 Pesanan &amp; Akses <em class="tb-tab-badge" data-tba-pending-badge hidden></em></span></button>
        </div>
        <div class="tb-modal-body" data-tba-body>
          <div class="tb-loading-box">Memuat data admin…</div>
        </div>
        <input type="file" accept="application/pdf,.pdf" data-tba-pdf-input hidden>
        <input type="file" accept="application/pdf,.pdf" data-tba-preview-input hidden>
        <input type="file" accept=".tsv,.txt,.json,text/tab-separated-values,text/plain,application/json" data-tba-deck-input hidden>
        <input type="file" accept="image/jpeg,image/png,image/webp" data-tba-cover-input hidden>
      </div>
    `;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const bodyEl = layer.querySelector('[data-tba-body]');
    const pdfInput = layer.querySelector('[data-tba-pdf-input]');
    const previewInput = layer.querySelector('[data-tba-preview-input]');
    const deckInput = layer.querySelector('[data-tba-deck-input]');
    const coverInput = layer.querySelector('[data-tba-cover-input]');
    const pendingBadgeEl = layer.querySelector('[data-tba-pending-badge]');
    let uploadTargetBookId = null;
    let orderFilter = 'all';
    let orderSearch = '';
    let grantFilter = 'active';
    let grantSearch = '';
    let extendingGrantId = null;

    async function refreshAdmin() {
      S.adminData = await api('/api/admin/textbooks');
      await loadCatalog(true);
      renderAdminTab();
    }

    function updateTabsUi() {
      layer.querySelectorAll('[data-tba-tab]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tbaTab === S.adminTab);
      });
      if (pendingBadgeEl) {
        const orders = S.adminData?.orders || [];
        const pend = Number(S.adminData?.summary?.pendingOrdersCount ?? orders.filter(o => o.status === 'pending').length) || 0;
        pendingBadgeEl.hidden = pend <= 0;
        pendingBadgeEl.textContent = pend > 0 ? String(pend) : '';
      }
    }

    function renderBooksTab() {
      const books = S.adminData?.textbooks || [];
      const editing = S.editingBookId ? books.find(b => b.id === S.editingBookId) : null;
      const formOpen = S.showBookForm || Boolean(editing) || books.length === 0;
      const selectedBlock = editing ? (editing.blockCode || '') : (S.prefillBlockCode || '');
      const selectedCat = editing ? editing.category : (S.prefillCategory || 'catatan_blok');
      const titlePlaceholder = selectedCat === 'flashcard_blok'
        ? `Contoh: Flashcard Active Recall · BLOK ${selectedBlock || 'MULSIS'}`
        : (selectedBlock ? `Contoh: Ebook Catatan Blok ${selectedBlock}` : 'Contoh: Catatan Blok Kardiologi / Guyton Fisiologi');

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
            <label class="tb-field">
              <span>Preview Kartu Gratis (Flashcard)</span>
              <input name="deckPreviewCount" type="number" min="0" max="30" value="${esc(editing ? (editing.deckPreviewCount ?? 5) : 5)}">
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
                ${b.coverUrl ? `<img src="${esc(b.coverUrl)}" alt="">` : `<span>${isFlashcardProduct(b) ? '🃏' : '📖'}</span>`}
              </div>
              <div class="tb-admin-info">
                <b>${esc(b.title)} ${b.blockCode ? `<span class="tb-block-tag">BLOK ${esc(b.blockCode)}</span>` : ''}</b>
                <small>${esc(fmtRp(b.priceIdr))} · ${esc(catLabel(b.category))} · ${b.hasDeck ? `🃏 ${b.deckCardCount} Kartu (Preview ${b.deckPreviewCount ?? 5})` : (b.hasPdf ? `✅ PDF ${esc(fmtBytes(b.pdfSizeBytes))}` : '⚠️ Belum ada file')}${b.hasPdf && b.hasDeck ? ` · ✅ PDF ${esc(fmtBytes(b.pdfSizeBytes))}` : ''}${b.hasPreview ? ` · 👀 Preview ${esc(fmtBytes(b.previewSizeBytes))}` : ''} · 👁 ${b.views || 0}${b.active ? '' : ' · Nonaktif'}</small>
                <div class="tb-upload-prog" data-tba-prog="${esc(b.id)}" hidden></div>
              </div>
              <div class="tb-admin-acts">
                ${isFlashcardProduct(b)
                  ? `<button type="button" class="tb-act tb-main tb-sm" data-tba-up-deck="${esc(b.id)}"><span class="tb-nowrap">🃏 ${b.hasDeck ? 'Ganti .tsv' : 'Upload .tsv'}</span></button>`
                  : `<button type="button" class="tb-act tb-main tb-sm" data-tba-up-pdf="${esc(b.id)}"><span class="tb-nowrap">📄 ${b.hasPdf ? 'PDF' : 'Upload'}</span></button>
                     <button type="button" class="tb-act tb-sm" data-tba-up-preview="${esc(b.id)}"><span class="tb-nowrap">👀 ${b.hasPreview ? 'Preview' : '+ Preview'}</span></button>
                     <button type="button" class="tb-act tb-sm" data-tba-up-deck="${esc(b.id)}"><span class="tb-nowrap">🃏 ${b.hasDeck ? 'Deck' : '+ Deck'}</span></button>`}
                <button type="button" class="tb-act tb-sm" data-tba-up-cover="${esc(b.id)}"><span class="tb-nowrap">🖼️ Sampul</span></button>
                ${b.hasDeck ? `<button type="button" class="tb-act tb-sm" data-tba-open-fc="${esc(b.id)}"><span class="tb-nowrap">Latihan</span></button>` : ''}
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

    function filterAdminOrders(orders) {
      const q = orderSearch.trim().toLowerCase();
      return (orders || []).filter(o => {
        if (orderFilter === 'pending' && o.status !== 'pending') return false;
        if (orderFilter === 'paid' && o.status !== 'paid') return false;
        if (orderFilter === 'inactive' && !['cancelled', 'expired', 'failed', 'refunded'].includes(o.status)) return false;
        if (q) {
          const hay = `${o.orderId || ''} ${o.userUsername || ''} ${o.userName || ''} ${o.itemTitle || ''} ${o.proofNote || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function exportOrdersCsv(orders) {
      const csvCell = v => {
        const s = String(v ?? '').replace(/\r?\n/g, ' ');
        return /[",;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const header = ['Order ID', 'Tanggal', 'Username', 'Nama', 'Item', 'Metode', 'Nominal (Rp)', 'Status', 'Catatan'];
      const rows = (orders || []).map(o => {
        const pLabel = o.provider === 'qris_manual' ? 'QRIS' : (o.provider === 'midtrans' ? 'Midtrans' : 'Mayar.id');
        return [
          o.orderId || '',
          o.createdAt ? new Date(o.createdAt).toLocaleString('id-ID') : '',
          o.userUsername ? `@${o.userUsername}` : '',
          o.userName || '',
          o.itemTitle || '',
          pLabel,
          Number(o.grossAmount) || 0,
          statusLabel(o.status).text,
          o.proofNote || ''
        ].map(csvCell).join(',');
      });
      const csv = '\uFEFF' + [header.map(csvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CLINED-Laporan-Textbook-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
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
      const srvSum = S.adminData?.summary || null;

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

      const paidOrders = orders.filter(o => o.status === 'paid');
      const pendingOrders = orders.filter(o => o.status === 'pending');
      const inactiveOrders = orders.filter(o => ['cancelled', 'expired', 'failed', 'refunded'].includes(o.status));

      const totalRevenueIdr = srvSum ? Number(srvSum.totalRevenueIdr || 0) : paidOrders.reduce((acc, o) => acc + (Number(o.grossAmount) || 0), 0);
      const paidCount = srvSum ? Number(srvSum.paidOrdersCount || 0) : paidOrders.length;
      const pendingCount = srvSum ? Number(srvSum.pendingOrdersCount || 0) : pendingOrders.length;
      const pendingProofCount = srvSum ? Number(srvSum.pendingProofCount || 0) : pendingOrders.filter(o => o.hasProof).length;
      const inactiveCount = srvSum ? Number(srvSum.inactiveOrdersCount || 0) : inactiveOrders.length;
      const purgeableCount = (srvSum && srvSum.purgeableOrdersCount != null)
        ? Number(srvSum.purgeableOrdersCount || 0)
        : orders.filter(o => ['cancelled', 'expired', 'failed'].includes(o.status)).length;
      const uniqueBuyers = srvSum ? Number(srvSum.uniqueBuyersCount || 0) : new Set(paidOrders.map(o => o.userId || o.userUsername).filter(Boolean)).size;

      const isGrantActive = g => !g.revokedAt && (!g.expiresAt || new Date(g.expiresAt).getTime() > Date.now());
      const activeGrantsCount = srvSum ? Number(srvSum.activeGrantsCount || 0) : grants.filter(isGrantActive).length;
      const activeGrantsInList = grants.filter(isGrantActive).length;
      const inactiveGrantsInList = Math.max(0, grants.length - activeGrantsInList);

      const filteredOrders = filterAdminOrders(orders);
      const gq = grantSearch.trim().toLowerCase();
      const filteredGrants = grants.filter(g => {
        const active = isGrantActive(g);
        if (grantFilter === 'active' && !active) return false;
        if (grantFilter === 'inactive' && active) return false;
        if (gq) {
          const hay = `${g.userName || ''} ${g.userUsername || ''} ${g.userEmail || ''} ${g.textbookTitle || ''} ${g.note || ''}`.toLowerCase();
          if (!hay.includes(gq)) return false;
        }
        return true;
      });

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
        <div class="tb-admin-stats" aria-label="Ringkasan Penjualan Textbook">
          <div class="tb-stat-card is-brand">
            <span class="tb-stat-lbl">💰 Total Omzet</span>
            <strong class="tb-stat-val">${esc(totalRevenueIdr > 0 ? fmtRp(totalRevenueIdr) : 'Rp 0')}</strong>
            <small>${paidCount} transaksi lunas</small>
          </div>
          <div class="tb-stat-card is-sky">
            <span class="tb-stat-lbl">👥 Pembeli</span>
            <strong class="tb-stat-val">${uniqueBuyers}</strong>
            <small>akun terverifikasi</small>
          </div>
          <div class="tb-stat-card ${pendingCount > 0 ? 'is-warn' : ''}">
            <span class="tb-stat-lbl">⏳ Pending</span>
            <strong class="tb-stat-val">${pendingCount}</strong>
            <small>${pendingProofCount ? `${pendingProofCount} bukti masuk` : 'tidak ada antrean'}</small>
          </div>
          <div class="tb-stat-card">
            <span class="tb-stat-lbl">🔓 Akses Aktif</span>
            <strong class="tb-stat-val">${activeGrantsCount}</strong>
            <small>pengguna terbuka</small>
          </div>
        </div>

        <div class="tb-mt-card ${pay.configured ? 'ok' : 'warn'}">
          <strong>${esc(payLabel)}</strong>
          <small>${hookHtml}</small>
        </div>

        <div class="tb-section-bar">
          <div>
            <b>Pesanan &amp; Bukti Bayar (${filteredOrders.length}${filteredOrders.length !== orders.length ? ` / ${orders.length}` : ''})</b>
            <small>Pembeli mendapat akses langsung setelah kirim bukti · Crosscheck lalu ACC atau Tolak &amp; Cabut Akses</small>
          </div>
          <div class="tb-admin-acts">
            ${orders.length ? '<button type="button" class="tb-act tb-sm" data-tba-export-csv><span class="tb-nowrap">📥 Export CSV</span></button>' : ''}
            ${purgeableCount > 0 ? `<button type="button" class="tb-act tb-danger tb-sm" data-tba-purge-inactive><span class="tb-nowrap">🧹 Bersihkan Dibatalkan (${purgeableCount})</span></button>` : ''}
          </div>
        </div>

        <div class="tb-admin-filter-bar">
          <div class="tb-cats tb-admin-filter-chips">
            <button type="button" class="tb-cat-chip ${orderFilter === 'all' ? 'active' : ''}" data-tba-order-filter="all"><span class="tb-nowrap">Semua (${orders.length})</span></button>
            <button type="button" class="tb-cat-chip ${orderFilter === 'pending' ? 'active' : ''}" data-tba-order-filter="pending"><span class="tb-nowrap">⏳ Pending (${pendingCount})</span></button>
            <button type="button" class="tb-cat-chip ${orderFilter === 'paid' ? 'active' : ''}" data-tba-order-filter="paid"><span class="tb-nowrap">✅ Lunas (${paidCount})</span></button>
            <button type="button" class="tb-cat-chip ${orderFilter === 'inactive' ? 'active' : ''}" data-tba-order-filter="inactive"><span class="tb-nowrap">🚫 Dibatalkan (${inactiveCount})</span></button>
          </div>
          <div class="tb-search-wrap tb-admin-search-wrap">
            <span class="tb-search-ico" aria-hidden="true">🔍</span>
            <input type="search" class="tb-search" data-tba-order-search placeholder="Cari @username, kode order, atau judul…" value="${esc(orderSearch)}">
          </div>
        </div>

        <div class="tb-admin-list">
          ${filteredOrders.length ? filteredOrders.map(o => {
            const isQrisOrd = o.provider === 'qris_manual';
            const st = (o.status === 'pending' && isQrisOrd && o.hasProof)
              ? { text: 'Perlu Crosscheck', cls: 'pending' }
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
                ${o.status === 'pending' && isQrisOrd ? `<button type="button" class="tb-act tb-main tb-sm" data-tba-approve="${esc(o.orderId)}"><span class="tb-nowrap">✓ Valid</span></button>` : ''}
                ${o.status === 'pending' && isQrisOrd ? `<button type="button" class="tb-act tb-danger tb-sm" data-tba-reject="${esc(o.orderId)}"><span class="tb-nowrap">Tolak &amp; Cabut</span></button>` : ''}
                ${o.status === 'pending' && !isQrisOrd ? `<button type="button" class="tb-act tb-sm" data-tba-sync="${esc(o.orderId)}"><span class="tb-nowrap">🔄 Sync</span></button>` : ''}
                <button type="button" class="tb-act tb-danger tb-sm" data-tba-del-order="${esc(o.orderId)}" data-tba-del-status="${esc(o.status)}" title="Hapus riwayat pesanan" aria-label="Hapus pesanan">🗑️</button>
              </div>
            </div>`;
          }).join('') : `<div class="tb-empty">${orders.length ? 'Tidak ada pesanan yang cocok dengan filter.' : 'Belum ada pesanan pembayaran.'}</div>`}
        </div>

        <div class="tb-section-bar">
          <div>
            <b>Akses Pengguna (${filteredGrants.length}${filteredGrants.length !== grants.length ? ` / ${grants.length}` : ''})</b>
            <small>Pengguna yang bisa membuka textbook berbayar</small>
          </div>
          ${!S.showGrantForm ? '<button type="button" class="tb-act tb-main tb-sm" data-tba-new-grant><span class="tb-nowrap">＋ Kasih Akses</span></button>' : ''}
        </div>
        ${grantFormHtml}

        <div class="tb-admin-filter-bar">
          <div class="tb-cats tb-admin-filter-chips">
            <button type="button" class="tb-cat-chip ${grantFilter === 'active' ? 'active' : ''}" data-tba-grant-filter="active"><span class="tb-nowrap">🔓 Aktif (${activeGrantsInList})</span></button>
            <button type="button" class="tb-cat-chip ${grantFilter === 'all' ? 'active' : ''}" data-tba-grant-filter="all"><span class="tb-nowrap">Semua (${grants.length})</span></button>
            <button type="button" class="tb-cat-chip ${grantFilter === 'inactive' ? 'active' : ''}" data-tba-grant-filter="inactive"><span class="tb-nowrap">Berakhir/Dicabut (${inactiveGrantsInList})</span></button>
          </div>
          <div class="tb-search-wrap tb-admin-search-wrap">
            <span class="tb-search-ico" aria-hidden="true">🔍</span>
            <input type="search" class="tb-search" data-tba-grant-search placeholder="Cari @username, nama, atau buku…" value="${esc(grantSearch)}">
          </div>
        </div>

        <div class="tb-admin-list">
          ${filteredGrants.length ? filteredGrants.map(g => {
            const isRevoked = Boolean(g.revokedAt);
            const isExpired = !isRevoked && g.expiresAt && new Date(g.expiresAt).getTime() <= Date.now();
            const target = g.scope === 'all' ? 'Semua Textbook' : (g.textbookTitle || 'Buku');
            const expTxt = g.expiresAt ? `s.d. ${fmtDate(g.expiresAt)}` : 'Seumur Hidup';
            const srcLabel = g.source === 'qris_manual' ? 'QRIS' : (g.source === 'mayar' ? 'Mayar.id' : (g.source === 'midtrans' ? 'Midtrans' : 'Manual'));
            const isExtending = extendingGrantId === g.id;
            return `<div class="tb-admin-row ${isRevoked || isExpired ? 'is-off' : ''}">
              <div class="tb-admin-info">
                <b>${esc(g.userName)} <small>(@${esc(g.userUsername)})</small></b>
                <small>${esc(target)} · ${esc(expTxt)} · ${esc(srcLabel)}${g.note ? ` · ${esc(g.note)}` : ''}</small>
              </div>
              <div class="tb-admin-acts">
                ${isRevoked ? '<span class="tb-st-pill expired">Dicabut</span>' : (isExpired ? '<span class="tb-st-pill expired">Berakhir</span>' : '')}
                <button type="button" class="tb-act tb-sm" data-tba-extend-toggle="${esc(g.id)}"><span class="tb-nowrap">${isRevoked || isExpired ? '🔄 Aktifkan' : '⏱️ Perpanjang'}</span></button>
                ${!isRevoked && !isExpired ? `<button type="button" class="tb-act tb-danger tb-sm" data-tba-revoke="${esc(g.id)}"><span class="tb-nowrap">Cabut</span></button>` : ''}
              </div>
              ${isExtending ? `<div class="tb-extend-bar">
                <small>Pilih durasi baru / tambahan:</small>
                <div class="tb-extend-opts">
                  <button type="button" class="tb-act tb-sm" data-tba-extend-apply="${esc(g.id)}" data-tba-extend-days="30"><span class="tb-nowrap">+30 Hari</span></button>
                  <button type="button" class="tb-act tb-sm" data-tba-extend-apply="${esc(g.id)}" data-tba-extend-days="180"><span class="tb-nowrap">+6 Bulan</span></button>
                  <button type="button" class="tb-act tb-sm" data-tba-extend-apply="${esc(g.id)}" data-tba-extend-days="365"><span class="tb-nowrap">+1 Tahun</span></button>
                  <button type="button" class="tb-act tb-main tb-sm" data-tba-extend-apply="${esc(g.id)}" data-tba-extend-days="0"><span class="tb-nowrap">∞ Seumur Hidup</span></button>
                  <button type="button" class="tb-act tb-sm" data-tba-extend-toggle="${esc(g.id)}"><span class="tb-nowrap">Batal</span></button>
                </div>
              </div>` : ''}
            </div>`;
          }).join('') : `<div class="tb-empty">${grants.length ? 'Tidak ada akses pengguna yang cocok dengan filter.' : 'Belum ada pengguna yang diberi akses.'}</div>`}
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

    deckInput.addEventListener('change', async () => {
      const file = deckInput.files?.[0];
      const bid = uploadTargetBookId;
      deckInput.value = '';
      if (!file || !bid) return;
      if (!/\.(tsv|txt|json)$/i.test(file.name || '')) {
        toast('Pilih file deck Anki (.tsv / .txt) atau JSON (.json).', true);
        return;
      }
      const progEl = layer.querySelector(`[data-tba-prog="${CSS.escape(bid)}"]`);
      if (progEl) { progEl.hidden = false; progEl.textContent = 'Mengunggah Deck Flashcard 0%…'; }
      try {
        const res = await uploadBinaryWithProgress(`/api/admin/textbooks/${encodeURIComponent(bid)}/deck`, file, pct => {
          if (progEl) progEl.textContent = `Mengunggah Deck Flashcard ${pct}%…`;
        });
        toast(res.message || 'Deck flashcard berhasil diunggah!');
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
      if (e.target.matches('[data-tba-order-search]')) {
        orderSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderAccessTab();
        const nextIn = layer.querySelector('[data-tba-order-search]');
        if (nextIn) { nextIn.focus(); try { nextIn.setSelectionRange(pos, pos); } catch {} }
        return;
      }
      if (e.target.matches('[data-tba-grant-search]')) {
        grantSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderAccessTab();
        const nextIn = layer.querySelector('[data-tba-grant-search]');
        if (nextIn) { nextIn.focus(); try { nextIn.setSelectionRange(pos, pos); } catch {} }
        return;
      }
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
            deckPreviewCount: Number(fd.get('deckPreviewCount') ?? 5),
            badge: fd.get('badge'),
            sortOrder: Number(fd.get('sortOrder') || 0),
            description: fd.get('description'),
            active: form.querySelector('[name="active"]')?.checked ?? true
          };
          if (S.editingBookId) {
            await api(`/api/admin/textbooks/${encodeURIComponent(S.editingBookId)}`, { method: 'PUT', body: payload });
            toast('Item diperbarui!');
            S.editingBookId = null;
          } else {
            await api('/api/admin/textbooks', { method: 'POST', body: payload });
            toast(payload.category === 'flashcard_blok'
              ? 'Flashcard Blok ditambahkan! Sekarang klik 🃏 Upload .tsv untuk unggah kartunya.'
              : 'Ebook ditambahkan! Sekarang klik 📄 Upload untuk unggah PDF.');
          }
          S.prefillBlockCode = '';
          S.prefillCategory = '';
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
      const upDeck = e.target.closest('[data-tba-up-deck]');
      if (upDeck) { uploadTargetBookId = upDeck.dataset.tbaUpDeck; deckInput.click(); return; }
      const upCov = e.target.closest('[data-tba-up-cover]');
      if (upCov) { uploadTargetBookId = upCov.dataset.tbaUpCover; coverInput.click(); return; }
      const openFc = e.target.closest('[data-tba-open-fc]');
      if (openFc) {
        const b = (S.adminData?.textbooks || []).find(x => x.id === openFc.dataset.tbaOpenFc);
        if (b) openFlashcardModal(b);
        return;
      }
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
        if (typeof window.confirm === 'function' && !window.confirm(`Konfirmasi pembayaran QRIS ${oid} valid & sudah masuk rekening?`)) return;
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
        if (typeof window.confirm === 'function' && !window.confirm(`Tolak pesanan ${oid} dan CABUT akses sementara pengguna ini?`)) return;
        rejectBtn.disabled = true;
        try {
          const r = await api(`/api/admin/textbooks/orders/${encodeURIComponent(oid)}/reject`, { method: 'POST' });
          toast(r.message || 'Pesanan dibatalkan & akses pengguna dicabut.');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          rejectBtn.disabled = false;
        }
        return;
      }
      const ordFilterBtn = e.target.closest('[data-tba-order-filter]');
      if (ordFilterBtn) {
        orderFilter = ordFilterBtn.dataset.tbaOrderFilter || 'all';
        renderAccessTab();
        return;
      }
      const grantFilterBtn = e.target.closest('[data-tba-grant-filter]');
      if (grantFilterBtn) {
        grantFilter = grantFilterBtn.dataset.tbaGrantFilter || 'active';
        renderAccessTab();
        return;
      }
      if (e.target.closest('[data-tba-export-csv]')) {
        const list = filterAdminOrders(S.adminData?.orders || []);
        if (!list.length) { toast('Tidak ada data pesanan untuk diexport.', true); return; }
        exportOrdersCsv(list);
        toast(`Laporan CSV (${list.length} pesanan) diunduh.`);
        return;
      }
      const purgeBtn = e.target.closest('[data-tba-purge-inactive]');
      if (purgeBtn) {
        if (typeof window.confirm === 'function' && !window.confirm('Bersihkan semua riwayat pesanan yang Dibatalkan / Kedaluwarsa / Gagal? (Pesanan Lunas & Pending tetap aman.)')) return;
        purgeBtn.disabled = true;
        try {
          const r = await api('/api/admin/textbooks/orders/purge-inactive', { method: 'POST' });
          toast(r.message || 'Riwayat pesanan dibersihkan.');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          purgeBtn.disabled = false;
        }
        return;
      }
      const delOrdBtn = e.target.closest('[data-tba-del-order]');
      if (delOrdBtn) {
        const oid = delOrdBtn.dataset.tbaDelOrder;
        const isPaidOrd = delOrdBtn.dataset.tbaDelStatus === 'paid';
        const msg = isPaidOrd
          ? `Hapus riwayat pesanan LUNAS ${oid}? (Catatan: akses textbook user di daftar Akses Pengguna tetap aktif kecuali dicabut terpisah.)`
          : `Hapus riwayat pesanan ${oid}?`;
        if (typeof window.confirm === 'function' && !window.confirm(msg)) return;
        delOrdBtn.disabled = true;
        try {
          const r = await api(`/api/admin/textbooks/orders/${encodeURIComponent(oid)}`, { method: 'DELETE' });
          toast(r.message || 'Pesanan dihapus.');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          delOrdBtn.disabled = false;
        }
        return;
      }
      const extToggle = e.target.closest('[data-tba-extend-toggle]');
      if (extToggle) {
        const gid = extToggle.dataset.tbaExtendToggle;
        extendingGrantId = extendingGrantId === gid ? null : gid;
        renderAccessTab();
        return;
      }
      const extApply = e.target.closest('[data-tba-extend-apply]');
      if (extApply) {
        const gid = extApply.dataset.tbaExtendApply;
        const addDays = Number(extApply.dataset.tbaExtendDays || 0);
        const lifetime = addDays === 0;
        extApply.disabled = true;
        try {
          const r = await api(`/api/admin/textbooks/grants/${encodeURIComponent(gid)}/extend`, {
            method: 'POST',
            body: { addDays, lifetime }
          });
          extendingGrantId = null;
          toast(r.message || 'Durasi akses diperbarui!');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          extApply.disabled = false;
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
    const blkFcBtn = e.target.closest('[data-open-block-fc]');
    if (blkFcBtn) {
      openFlashcardsForBlock(blkFcBtn.dataset.openBlockFc);
      return;
    }
    if (e.target.closest('[data-open-shop-flashcards]')) {
      const fcDecks = S.textbooks.filter(b => matchesShopTab(b, 'flashcard'));
      if (!fcDecks.length && isAdmin()) {
        openAdminModal('books', { prefillCategory: 'flashcard_blok' });
      } else {
        openLibraryModal('books', { category: 'flashcard_blok' });
      }
      return;
    }
    if (e.target.closest('#homeTextbookBanner, #textbooksMenuBtn, [data-open-textbooks]')) {
      openLibraryModal('books', { category: 'all' });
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
    } else if (pageId === 'upiPage') {
      renderUpiPaidFlashcards();
      if (!S.catalogLoaded && currentUser()) loadCatalog(false);
    }
  });

  window.addEventListener('clined:auth-ready', () => {
    loadCatalog(true).then(() => {
      refreshActiveBlockBanner();
      handleGatewayReturn();
    });
  });

  window.addEventListener('clined:sync-applied', ev => {
    const keys = Array.isArray(ev?.detail?.keys) ? ev.detail.keys : [];
    const relevant = Boolean(ev?.detail?.full) || keys.includes(READER_STATE_KEY) || keys.includes(FC_PROGRESS_KEY);
    if (!relevant) return;
    try { refreshActiveBlockBanner(); } catch {}
    if (typeof S.refreshModalView === 'function' && S.modalEl) {
      try { S.refreshModalView(); } catch {}
    }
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

  async function onUnlocked(payload = {}) {
    if (!currentUser()) return;
    document.querySelectorAll('.tb-qris-layer').forEach(el => el.remove());
    const itemTitle = String(payload?.itemTitle || '').trim();
    const msg = itemTitle
      ? `🎉 Pembayaran disetujui! Akses "${itemTitle}" sudah terbuka.`
      : '🎉 Pembayaran disetujui! Akses Shop kamu sudah terbuka.';
    toast(msg);
    await loadCatalog(true);
    if (typeof S.refreshModalView === 'function') {
      try { S.refreshModalView(); } catch {}
    }
  }

  async function onRevoked(payload = {}) {
    if (!currentUser()) return;
    const itemTitle = String(payload?.itemTitle || '').trim();
    const reason = String(payload?.reason || 'Bukti pembayaran belum terverifikasi.').trim();
    const msg = itemTitle
      ? `⚠️ Akses "${itemTitle}" dicabut: ${reason}`
      : `⚠️ Akses Shop sementara dicabut: ${reason}`;
    toast(msg, true);
    await loadCatalog(true);
    if (typeof S.refreshModalView === 'function') {
      try { S.refreshModalView(); } catch {}
    }
  }

  async function onAdminNewOrder(payload = {}) {
    const u = currentUser();
    if (!u || (u.role !== 'admin' && u.role !== 'developer')) return;
    const buyer = payload?.buyerUsername ? `@${payload.buyerUsername}` : (payload?.buyerName || 'Member');
    const itemTitle = String(payload?.itemTitle || 'produk').trim();
    const amt = Math.max(0, Math.round(Number(payload?.grossAmount) || 0));
    const amtStr = amt > 0 ? ` • Rp ${amt.toLocaleString('id-ID')}` : '';
    const icon = payload?.status === 'paid' ? '💰' : '🛒';
    const tail = payload?.status === 'paid' ? ' (Lunas)' : ' (Akses langsung terbuka — crosscheck di Admin Shop!)';
    toast(`${icon} Pesanan baru! ${buyer} membeli "${itemTitle}"${amtStr}${tail}`);
    await loadCatalog(true);
  }

  window.CLINED_TEXTBOOKS = {
    openLibrary: openLibraryModal,
    openForBlock,
    openFlashcardsForBlock,
    openFlashcard: openFlashcardModal,
    openAdmin: openAdminModal,
    onUnlocked,
    onRevoked,
    onAdminNewOrder,
    reload: () => loadCatalog(true),
    _tocHelpers: {
      normalizePdfRectToPct,
      isTocHeadingText,
      groupTextItemsToLines,
      detectPageNumberColumns,
      parseTocLinesFromPage,
      parseTocFromTextItems,
      clampHotspotsNoOverlap,
      extractTitleKeywords,
      extractPrintedPageNumber,
      findHeadingTopPctOnPage,
      scoreTextMatchForHeading,
      buildPageLabelMap
    }
  };
})();
