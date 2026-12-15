/* CLINED — Katalog Affiliate Perlengkapan Anak FK (Shopee / Tokopedia) + Panel Kelola Admin. */
(() => {
  'use strict';

  const CATS = [
    { id: 'all', label: 'Semua', ico: '✨' },
    { id: 'alat', label: 'Alat Medis', ico: '🩺' },
    { id: 'buku', label: 'Buku & Ref', ico: '📚' },
    { id: 'scrubs', label: 'Scrubs & Jas', ico: '🥼' },
    { id: 'gadget', label: 'Gadget Belajar', ico: '📱' },
    { id: 'lainnya', label: 'Lainnya', ico: '🎒' }
  ];
  const QUICK_ICONS = ['🩺', '📚', '🥼', '🔦', '📱', '💉', '🧠', '🎒', '⏱️', '💊'];
  const PLATFORM_META = {
    shopee: { label: 'Shopee', cls: 'shopee', cta: 'Beli di Shopee ↗' },
    tokopedia: { label: 'Tokopedia', cls: 'tokopedia', cta: 'Beli di Tokopedia ↗' },
    tiktok: { label: 'TikTok Shop', cls: 'tiktok', cta: 'Lihat di TikTok ↗' },
    lazada: { label: 'Lazada', cls: 'lazada', cta: 'Lihat di Lazada ↗' },
    other: { label: 'Kunjungi', cls: 'other', cta: 'Lihat Produk ↗' }
  };

  const S = {
    products: [],
    adminProducts: [],
    loaded: false,
    loading: false,
    activeCat: 'all',
    editingId: null,
    modalEl: null
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const currentUser = () => { try { return typeof window.authCurrentUser === 'function' ? window.authCurrentUser() : null; } catch { return null; } };
  const isAdmin = () => currentUser()?.role === 'admin';
  const toast = (msg, err) => { try { window.showToast?.(msg, !!err); } catch {} };

  function platformInfo(p) {
    return PLATFORM_META[p] || PLATFORM_META.other;
  }

  function catLabel(cat) {
    return CATS.find(c => c.id === cat)?.label || 'Perlengkapan FK';
  }

  function trackClick(id) {
    if (!id) return;
    try {
      const payload = JSON.stringify({ id });
      if (typeof navigator.sendBeacon === 'function') {
        if (navigator.sendBeacon('/api/affiliate/click', new Blob([payload], { type: 'application/json' }))) return;
      }
      fetch('/api/affiliate/click', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: payload
      }).catch(() => {});
    } catch {}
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
    if (!res.ok) throw new Error(data?.error || 'Gagal memproses permintaan.');
    return data;
  }

  function thumbHtml(p) {
    if (p.imageUrl) {
      return `<span class="aff-thumb has-img"><img src="${esc(p.imageUrl)}" alt="" loading="lazy"></span>`;
    }
    return `<span class="aff-thumb" aria-hidden="true">${esc(p.icon || '🩺')}</span>`;
  }

  function mediaHtml(p, pm) {
    const inner = p.imageUrl
      ? `<img src="${esc(p.imageUrl)}" alt="" loading="lazy">`
      : `<span class="aff-media-emoji" aria-hidden="true">${esc(p.icon || '🩺')}</span>`;
    return `<div class="aff-media ${pm.cls}${p.imageUrl ? ' has-img' : ''}">${inner}</div>`;
  }

  function renderHomeStrip() {
    const card = document.getElementById('homeAffiliateCard');
    const listEl = document.getElementById('homeAffiliateList');
    const adminBtn = document.getElementById('homeAffiliateAdminBtn');
    const allBtn = document.getElementById('homeAffiliateAllBtn');
    if (!card || !listEl) return;

    const admin = isAdmin();
    if (adminBtn) adminBtn.hidden = !admin;

    if (!S.products.length) {
      if (!admin) {
        card.hidden = true;
        return;
      }
      card.hidden = false;
      if (allBtn) allBtn.hidden = true;
      listEl.innerHTML = `<div class="aff-empty-admin">
        <span>Belum ada produk affiliate aktif. Tambahkan link <b>Shopee / Tokopedia Affiliate</b> agar tampil rapi di Beranda mahasiswa.</span>
        <button type="button" class="aff-add-cta" data-aff-open-admin>＋ Tambah Produk Affiliate</button>
      </div>`;
      return;
    }

    card.hidden = false;
    if (allBtn) allBtn.hidden = false;
    const preview = S.products.slice(0, 8);
    listEl.innerHTML = preview.map(p => {
      const pm = platformInfo(p.platform);
      return `<a class="aff-mini-card" href="${esc(p.affiliateUrl)}" target="_blank" rel="noopener noreferrer sponsored" data-aff-click="${esc(p.id)}">
        ${mediaHtml(p, pm)}
        <div class="aff-mini-body">
          <div class="aff-card-tags">
            <span class="aff-plat ${pm.cls}">${esc(pm.label)}</span>
            ${p.badge ? `<span class="aff-badge-pill">${esc(p.badge)}</span>` : ''}
          </div>
          <b class="aff-mini-title">${esc(p.title)}</b>
          <span class="aff-mini-meta"><span class="aff-price">${esc(p.priceLabel || catLabel(p.category))}</span></span>
        </div>
      </a>`;
    }).join('');
    startAutoSlide();
  }

  // Slide otomatis etalase Beranda (tetap bisa digeser manual; jeda saat disentuh)
  const auto = { timer: null, pausedUntil: 0, bound: false };
  function autoStep() {
    const list = document.getElementById('homeAffiliateList');
    const card = document.getElementById('homeAffiliateCard');
    if (!list || !card || card.hidden || document.hidden) return;
    if (Date.now() < auto.pausedUntil) return;
    if (list.scrollWidth <= list.clientWidth + 4) return;
    const r = list.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const first = list.querySelector('.aff-mini-card');
    if (!first) return;
    const step = first.getBoundingClientRect().width + 12;
    const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 6;
    list.scrollTo({ left: atEnd ? 0 : list.scrollLeft + step, behavior: 'smooth' });
  }
  function startAutoSlide() {
    const list = document.getElementById('homeAffiliateList');
    if (!list) return;
    if (!auto.bound) {
      auto.bound = true;
      const pause = () => { auto.pausedUntil = Date.now() + 9000; };
      ['pointerdown', 'touchstart', 'wheel', 'mouseenter', 'focusin'].forEach(ev => list.addEventListener(ev, pause, { passive: true }));
    }
    if (!list.dataset.dragBound) {
      list.dataset.dragBound = '1';
      let down = false, moved = false, startX = 0, startLeft = 0;
      list.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        down = true; moved = false; startX = e.clientX; startLeft = list.scrollLeft;
      });
      window.addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 5 && !moved) { moved = true; list.classList.add('is-dragging'); }
        if (moved) list.scrollLeft = startLeft - dx;
      });
      const end = () => {
        if (!down) return;
        down = false;
        list.classList.remove('is-dragging');
        if (moved) setTimeout(() => { moved = false; }, 0);
      };
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
      list.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
      list.addEventListener('dragstart', e => e.preventDefault());
    }
    if (auto.timer || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    auto.timer = setInterval(autoStep, 3500);
  }

  async function loadPublic(force = false) {
    if (!currentUser() || (S.loading && !force)) return;
    S.loading = true;
    try {
      const data = await api('/api/affiliate/products');
      S.products = Array.isArray(data.products) ? data.products : [];
      S.loaded = true;
      renderHomeStrip();
    } catch {
      if (!S.loaded) renderHomeStrip();
    } finally {
      S.loading = false;
    }
  }

  function closeModal() {
    if (S.modalEl) {
      S.modalEl.remove();
      S.modalEl = null;
    }
    S.editingId = null;
    if (!document.querySelector('.tb-modal-layer, .tb-reader-layer')) {
      document.body.style.overflow = '';
    }
  }

  function openCatalogModal(initialCat = 'all') {
    closeModal();
    S.activeCat = initialCat || 'all';
    const layer = document.createElement('div');
    layer.className = 'aff-modal-layer';
    layer.innerHTML = `
      <div class="aff-modal-card" role="dialog" aria-modal="true" aria-label="Katalog Affiliate">
        <div class="aff-modal-head">
          <div class="aff-modal-head-lead">
            <span class="aff-modal-ico" aria-hidden="true">🛍️</span>
            <div class="aff-modal-head-title">
              <h3>Affiliate</h3>
              <small data-aff-sub>Rekomendasi perlengkapan FK &amp; Koas</small>
            </div>
          </div>
          <div class="aff-modal-head-acts">
            ${isAdmin() ? '<button type="button" class="aff-head-btn" data-aff-switch-admin>⚙️ Kelola</button>' : ''}
            <button type="button" class="aff-close-btn" data-aff-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="aff-cat-tabs" data-aff-cats></div>
        <div class="aff-catalog-scroll">
          <div class="aff-catalog-grid" data-aff-grid></div>
        </div>
        <p class="aff-disclosure">ℹ️ Link affiliate resmi Shopee &amp; Tokopedia — pembelian melalui link ini tidak menambah harga bagi kamu dan membantu biaya server CLINED.</p>
      </div>`;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const renderCatalogBody = () => {
      const tabsEl = layer.querySelector('[data-aff-cats]');
      const gridEl = layer.querySelector('[data-aff-grid]');
      const subEl = layer.querySelector('[data-aff-sub]');
      if (!tabsEl || !gridEl) return;
      tabsEl.innerHTML = CATS.map(c => `<button type="button" class="aff-cat-tab${S.activeCat === c.id ? ' active' : ''}" data-aff-cat="${c.id}">${c.ico} ${c.label}</button>`).join('');
      const filtered = S.activeCat === 'all' ? S.products : S.products.filter(p => p.category === S.activeCat);
      if (subEl) {
        subEl.textContent = filtered.length > 0
          ? `${filtered.length} perlengkapan rekomendasi anak FK`
          : 'Rekomendasi perlengkapan FK & Koas';
      }
      if (!filtered.length) {
        gridEl.innerHTML = '<div class="aff-empty-cat">Belum ada produk di kategori ini.</div>';
        return;
      }
      gridEl.innerHTML = filtered.map(p => {
        const pm = platformInfo(p.platform);
        return `<article class="aff-full-card">
          ${mediaHtml(p, pm)}
          <div class="aff-mini-body">
            <div class="aff-card-tags">
              <span class="aff-plat ${pm.cls}">${esc(pm.label)}</span>
              ${p.badge ? `<span class="aff-badge-pill">${esc(p.badge)}</span>` : ''}
            </div>
            <h4>${esc(p.title)}</h4>
            ${p.subtitle ? `<p class="aff-full-desc">${esc(p.subtitle)}</p>` : ''}
            <div class="aff-card-foot">
              ${p.priceLabel ? `<div class="aff-price">${esc(p.priceLabel)}</div>` : ''}
              <a class="aff-buy-btn ${pm.cls}" href="${esc(p.affiliateUrl)}" target="_blank" rel="noopener noreferrer sponsored" data-aff-click="${esc(p.id)}">${esc(pm.cta)}</a>
            </div>
          </div>
        </article>`;
      }).join('');
    };

    layer.addEventListener('click', e => {
      if (e.target === layer || e.target.closest('[data-aff-close]')) { closeModal(); return; }
      if (e.target.closest('[data-aff-switch-admin]')) { openAdminModal(); return; }
      const tab = e.target.closest('[data-aff-cat]');
      if (tab) {
        S.activeCat = tab.dataset.affCat || 'all';
        renderCatalogBody();
        return;
      }
      const link = e.target.closest('[data-aff-click]');
      if (link) trackClick(link.dataset.affClick);
    });
    renderCatalogBody();
  }

  async function openAdminModal() {
    if (!isAdmin()) return;
    closeModal();
    const layer = document.createElement('div');
    layer.className = 'aff-modal-layer';
    layer.innerHTML = `
      <div class="aff-modal-card aff-admin-card" role="dialog" aria-modal="true" aria-label="Kelola Produk Affiliate">
        <div class="aff-modal-head">
          <div class="aff-modal-head-lead">
            <span class="aff-modal-ico is-sky" aria-hidden="true">⚙️</span>
            <div class="aff-modal-head-title">
              <h3>Kelola Produk Affiliate</h3>
              <small>Tempel link Shopee / Tokopedia — otomatis tampil rapi di Beranda</small>
            </div>
          </div>
          <div class="aff-modal-head-acts">
            <button type="button" class="aff-head-btn" data-aff-switch-catalog>👀 Pratinjau</button>
            <button type="button" class="aff-close-btn" data-aff-close aria-label="Tutup">✕</button>
          </div>
        </div>
        <div class="aff-admin-body">
          <form class="aff-form" data-aff-form>
            <div class="aff-form-title" data-aff-form-title>➕ Tambah Produk Baru</div>
            <div class="aff-form-grid">
              <label class="aff-field full">
                <span>Nama Produk *</span>
                <input type="text" name="title" required maxlength="120" placeholder="Contoh: Stetoskop Littmann Classic III">
              </label>
              <label class="aff-field full">
                <span>Link Affiliate (Shopee / Tokopedia) *</span>
                <input type="url" name="affiliateUrl" required placeholder="https://s.shopee.co.id/... atau https://tokopedia.link/...">
              </label>
              <label class="aff-field">
                <span>Kategori</span>
                <select name="category">
                  <option value="alat">🩺 Alat Medis</option>
                  <option value="buku">📚 Buku &amp; Referensi</option>
                  <option value="scrubs">🥼 Scrubs &amp; Jas Lab</option>
                  <option value="gadget">📱 Gadget Belajar</option>
                  <option value="lainnya">🎒 Lainnya</option>
                </select>
              </label>
              <label class="aff-field">
                <span>Estimasi Harga</span>
                <input type="text" name="priceLabel" maxlength="40" placeholder="Contoh: Rp 145.000">
              </label>
              <label class="aff-field">
                <span>Badge (opsional)</span>
                <input type="text" name="badge" maxlength="32" placeholder="Contoh: Wajib Koas">
              </label>
              <label class="aff-field">
                <span>Urutan (angka kecil di depan)</span>
                <input type="number" name="sortOrder" value="0" min="-999" max="9999">
              </label>
              <label class="aff-field full">
                <span>Catatan Singkat (kenapa cocok untuk anak FK)</span>
                <input type="text" name="subtitle" maxlength="180" placeholder="Contoh: Nyaman untuk stase OSCE, akustik jernih, banyak dipakai mahasiswa FK">
              </label>
              <div class="aff-field full">
                <span>Pilih Ikon Emoji</span>
                <div class="aff-ico-row" data-aff-icons>
                  ${QUICK_ICONS.map(ic => `<button type="button" class="aff-ico-btn${ic === '🩺' ? ' active' : ''}" data-aff-pick-ico="${ic}">${ic}</button>`).join('')}
                </div>
                <input type="hidden" name="icon" value="🩺">
              </div>
              <label class="aff-field full">
                <span>URL Foto Produk (opsional, https://)</span>
                <input type="url" name="imageUrl" maxlength="500" placeholder="Kosongkan jika cukup pakai ikon emoji di atas">
              </label>
            </div>
            <div class="aff-form-actions">
              <button type="submit" class="aff-save-btn" data-aff-submit>💾 Simpan Produk</button>
              <button type="button" class="aff-cancel-edit" data-aff-cancel-edit hidden>Batal Edit</button>
            </div>
          </form>

          <div class="aff-admin-list-wrap">
            <div class="aff-admin-list-hdr">
              <b>Daftar Produk (<span data-aff-count>0</span>)</b>
              <small data-aff-total-clicks>0 total klik</small>
            </div>
            <div class="aff-admin-list" data-aff-admin-list><div class="aff-empty-cat">Memuat daftar…</div></div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    S.modalEl = layer;

    const form = layer.querySelector('[data-aff-form]');
    const formTitle = layer.querySelector('[data-aff-form-title]');
    const submitBtn = layer.querySelector('[data-aff-submit]');
    const cancelBtn = layer.querySelector('[data-aff-cancel-edit]');
    const listEl = layer.querySelector('[data-aff-admin-list]');
    const countEl = layer.querySelector('[data-aff-count]');
    const clicksEl = layer.querySelector('[data-aff-total-clicks]');

    const resetForm = () => {
      S.editingId = null;
      form.reset();
      form.elements.icon.value = '🩺';
      layer.querySelectorAll('[data-aff-pick-ico]').forEach(b => b.classList.toggle('active', b.dataset.affPickIco === '🩺'));
      formTitle.textContent = '➕ Tambah Produk Baru';
      submitBtn.textContent = '💾 Simpan Produk';
      cancelBtn.hidden = true;
    };

    const renderAdminList = () => {
      const totalClicks = S.adminProducts.reduce((sum, p) => sum + (Number(p.clicks) || 0), 0);
      if (countEl) countEl.textContent = String(S.adminProducts.length);
      if (clicksEl) clicksEl.textContent = `${totalClicks.toLocaleString('id-ID')} total klik`;
      if (!S.adminProducts.length) {
        listEl.innerHTML = '<div class="aff-empty-cat">Belum ada produk affiliate. Isi form di atas untuk menambahkan produk pertama!</div>';
        return;
      }
      listEl.innerHTML = S.adminProducts.map(p => {
        const pm = platformInfo(p.platform);
        return `<div class="aff-admin-row${p.active ? '' : ' is-off'}">
          ${thumbHtml(p)}
          <div class="aff-admin-info">
            <div class="aff-full-badges">
              <span class="aff-plat ${pm.cls}">${esc(pm.label)}</span>
              <span class="aff-tag">${esc(catLabel(p.category))}</span>
              <span class="aff-clicks-pill">👆 ${Number(p.clicks || 0).toLocaleString('id-ID')} klik</span>
              ${p.active ? '' : '<span class="aff-off-pill">Disembunyikan</span>'}
            </div>
            <b>${esc(p.title)}</b>
            <small>${esc(p.priceLabel || 'Tanpa harga')} · <a href="${esc(p.affiliateUrl)}" target="_blank" rel="noopener noreferrer">Buka link ↗</a></small>
          </div>
          <div class="aff-admin-acts">
            <button type="button" class="aff-act-btn" data-aff-toggle="${esc(p.id)}">${p.active ? 'Sembunyikan' : 'Aktifkan'}</button>
            <button type="button" class="aff-act-btn" data-aff-edit="${esc(p.id)}">Edit</button>
            <button type="button" class="aff-act-btn danger" data-aff-del="${esc(p.id)}">Hapus</button>
          </div>
        </div>`;
      }).join('');
    };

    const refreshAdmin = async () => {
      try {
        const d = await api('/api/admin/affiliate');
        S.adminProducts = Array.isArray(d.products) ? d.products : [];
        S.products = S.adminProducts.filter(p => p.active);
        renderAdminList();
        renderHomeStrip();
      } catch (err) {
        listEl.innerHTML = `<div class="aff-empty-cat">${esc(err.message)}</div>`;
      }
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (submitBtn.disabled) return;
      submitBtn.disabled = true;
      const prevTxt = submitBtn.textContent;
      submitBtn.textContent = 'Menyimpan…';
      try {
        const payload = {
          title: form.elements.title.value.trim(),
          affiliateUrl: form.elements.affiliateUrl.value.trim(),
          category: form.elements.category.value,
          priceLabel: form.elements.priceLabel.value.trim(),
          badge: form.elements.badge.value.trim(),
          sortOrder: Number(form.elements.sortOrder.value) || 0,
          subtitle: form.elements.subtitle.value.trim(),
          icon: form.elements.icon.value || '🩺',
          imageUrl: form.elements.imageUrl.value.trim()
        };
        if (S.editingId) {
          await api('/api/admin/affiliate/' + encodeURIComponent(S.editingId), { method: 'PUT', body: payload });
          toast('✓ Produk affiliate diperbarui');
        } else {
          await api('/api/admin/affiliate', { method: 'POST', body: payload });
          toast('✓ Produk affiliate ditambahkan');
        }
        resetForm();
        await refreshAdmin();
      } catch (err) {
        toast(err.message || 'Gagal menyimpan produk.', true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = S.editingId ? '💾 Simpan Perubahan' : prevTxt;
      }
    });

    layer.addEventListener('click', async e => {
      if (e.target === layer || e.target.closest('[data-aff-close]')) { closeModal(); return; }
      if (e.target.closest('[data-aff-switch-catalog]')) { openCatalogModal('all'); return; }
      if (e.target.closest('[data-aff-cancel-edit]')) { resetForm(); return; }
      const pickIco = e.target.closest('[data-aff-pick-ico]');
      if (pickIco) {
        const ic = pickIco.dataset.affPickIco || '🩺';
        form.elements.icon.value = ic;
        layer.querySelectorAll('[data-aff-pick-ico]').forEach(b => b.classList.toggle('active', b === pickIco));
        return;
      }
      const editBtn = e.target.closest('[data-aff-edit]');
      if (editBtn) {
        const p = S.adminProducts.find(x => x.id === editBtn.dataset.affEdit);
        if (!p) return;
        S.editingId = p.id;
        form.elements.title.value = p.title || '';
        form.elements.affiliateUrl.value = p.affiliateUrl || '';
        form.elements.category.value = p.category || 'alat';
        form.elements.priceLabel.value = p.priceLabel || '';
        form.elements.badge.value = p.badge || '';
        form.elements.sortOrder.value = String(p.sortOrder || 0);
        form.elements.subtitle.value = p.subtitle || '';
        form.elements.icon.value = p.icon || '🩺';
        form.elements.imageUrl.value = p.imageUrl || '';
        layer.querySelectorAll('[data-aff-pick-ico]').forEach(b => b.classList.toggle('active', b.dataset.affPickIco === (p.icon || '🩺')));
        formTitle.textContent = '✏️ Edit Produk Affiliate';
        submitBtn.textContent = '💾 Simpan Perubahan';
        cancelBtn.hidden = false;
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const toggleBtn = e.target.closest('[data-aff-toggle]');
      if (toggleBtn) {
        const p = S.adminProducts.find(x => x.id === toggleBtn.dataset.affToggle);
        if (!p) return;
        toggleBtn.disabled = true;
        try {
          await api('/api/admin/affiliate/' + encodeURIComponent(p.id), { method: 'PUT', body: { active: !p.active } });
          toast(p.active ? 'Produk disembunyikan' : '✓ Produk diaktifkan');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          toggleBtn.disabled = false;
        }
        return;
      }
      const delBtn = e.target.closest('[data-aff-del]');
      if (delBtn) {
        const id = delBtn.dataset.affDel;
        const p = S.adminProducts.find(x => x.id === id);
        if (!p) return;
        if (typeof window.confirm === 'function' && !window.confirm(`Hapus produk "${p.title}"?`)) return;
        delBtn.disabled = true;
        try {
          await api('/api/admin/affiliate/' + encodeURIComponent(id), { method: 'DELETE' });
          if (S.editingId === id) resetForm();
          toast('Produk dihapus');
          await refreshAdmin();
        } catch (err) {
          toast(err.message, true);
          delBtn.disabled = false;
        }
      }
    });

    await refreshAdmin();
  }

  document.addEventListener('click', e => {
    const allBtn = e.target.closest('#homeAffiliateAllBtn');
    if (allBtn) { openCatalogModal('all'); return; }
    const adminBtn = e.target.closest('#homeAffiliateAdminBtn, [data-aff-open-admin]');
    if (adminBtn) { openAdminModal(); return; }
    const clickLink = e.target.closest('#homeAffiliateList [data-aff-click]');
    if (clickLink) trackClick(clickLink.dataset.affClick);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.modalEl) closeModal();
  });

  window.addEventListener('clined:auth-ready', () => loadPublic(true));
  if (document.readyState === 'complete') {
    setTimeout(() => loadPublic(false), 500);
  } else {
    window.addEventListener('load', () => setTimeout(() => loadPublic(false), 500), { once: true });
  }

  window.CLINED_AFFILIATE = {
    reload: () => loadPublic(true),
    openCatalog: openCatalogModal,
    openAdmin: openAdminModal
  };
})();
