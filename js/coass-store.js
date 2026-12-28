/* CLINED Goes to Co-Ass · Offline-First IndexedDB Store & Sync Engine
   Handles:
   - IndexedDB (`clined_coass_idb_v1`) with localStorage fallback
   - Offline mutation queue (`client_mutation_id`) + LWW conflict resolution
   - Permanent header sync indicator (`Tersimpan di Server` vs `Menunggu Sinyal: X catatan`)
   - Zero-Patient-Identifier live regex validator
   - Client-side Export JSON / CSV / Print-to-PDF */
(() => {
  'use strict';

  const DB_NAME = 'clined_coass_idb_v1';
  const DB_VER = 1;
  const STORES = ['skdi_logs', 'handover_notes', 'appraise_notes', 'mutations', 'meta'];
  const LS_PREFIX = 'clined_coass_ls_v1_';

  const listeners = new Set();
  let dbPromise = null;
  let syncing = false;
  let lastSyncAt = null;
  let pendingCount = 0;

  /* ── Zero-Patient-Identifier Detector (mirrors lib/coass-logic.mjs) ─── */
  function detectPatientIdentifier(text) {
    const s = String(text || '').trim();
    if (!s) return null;
    if (/\b(?:no\.?\s*rm|rekam\s*medis|mrn)\s*[:#-]?\s*[a-z0-9-]{4,}/i.test(s)) {
      return 'Terdeteksi pola Nomor Rekam Medis (No. RM). Hapus dan ganti dengan inisial/Bed saja (contoh: Bed 4 / Tn. A).';
    }
    if (/\b(?:nik|ktp|bpjs)\s*[:#-]?\s*\d{6,}/i.test(s)) {
      return 'Terdeteksi pola NIK/KTP/BPJS. Jangan masukkan identitas pasien ke sistem!';
    }
    if (/\b\d{13,16}\b/.test(s)) {
      return 'Terdeteksi deretan 13-16 digit (diduga NIK/No. BPJS). Hapus sebelum menyimpan.';
    }
    if (/\b(?:[Tt]n\.?|[Nn]y\.?|[Nn]n\.?|[Aa]n\.?|[Bb]y\.?|[Bb]pk\.?|[Ii]bu|[Pp]asien)\s+[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}\b/.test(s)) {
      return 'Terdeteksi nama lengkap pasien (2 kata). Ganti dengan inisial 1 huruf saja (contoh: Tn. A / Bed 4).';
    }
    return null;
  }

  function uuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'cm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === 'undefined') {
      dbPromise = Promise.resolve(null);
      return dbPromise;
    }
    dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const name of STORES) {
            if (!db.objectStoreNames.contains(name)) {
              const keyPath = name === 'meta' ? 'key' : 'id';
              db.createObjectStore(name, { keyPath });
            }
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function lsRead(store) {
    try {
      return JSON.parse(localStorage.getItem(LS_PREFIX + store) || '[]');
    } catch { return []; }
  }
  function lsWrite(store, arr) {
    try { localStorage.setItem(LS_PREFIX + store, JSON.stringify(arr)); } catch {}
  }

  async function getAll(store) {
    const db = await openDb();
    if (!db) return lsRead(store);
    return new Promise(resolve => {
      try {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve(lsRead(store));
      } catch {
        resolve(lsRead(store));
      }
    });
  }

  async function putItem(store, item) {
    const db = await openDb();
    if (!db) {
      const arr = lsRead(store);
      const kp = store === 'meta' ? 'key' : 'id';
      const idx = arr.findIndex(x => x && x[kp] === item[kp]);
      if (idx >= 0) arr[idx] = item; else arr.push(item);
      lsWrite(store, arr);
      return item;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(item);
        tx.oncomplete = () => resolve(item);
        tx.onerror = () => resolve(item);
      } catch {
        resolve(item);
      }
    });
  }

  async function deleteItem(store, key) {
    const db = await openDb();
    if (!db) {
      const arr = lsRead(store);
      const kp = store === 'meta' ? 'key' : 'id';
      lsWrite(store, arr.filter(x => x && x[kp] !== key));
      return;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async function getMeta(key, fallback = null) {
    const all = await getAll('meta');
    const found = all.find(x => x && x.key === key);
    return found ? found.value : fallback;
  }

  async function setMeta(key, value) {
    return putItem('meta', { key, value, updatedAt: Date.now() });
  }

  function emitStatus() {
    const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    const state = {
      online,
      syncing,
      pendingCount,
      lastSyncAt,
      label: syncing
        ? 'Menyinkronkan...'
        : (pendingCount > 0
          ? `Menunggu Sinyal: ${pendingCount} catatan`
          : (online ? 'Tersimpan di Server' : 'Mode Offline Aktif (0 antrean)'))
    };
    listeners.forEach(fn => {
      try { fn(state); } catch {}
    });
    return state;
  }

  async function refreshPendingCount() {
    const muts = await getAll('mutations');
    pendingCount = muts.length;
    return emitStatus();
  }

  async function apiFetch(url, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (opts.rawBody) delete headers['Content-Type'];
    const r = await fetch(url, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers,
      body: opts.rawBody ? opts.body : (opts.body !== undefined ? JSON.stringify(opts.body) : undefined)
    });
    const text = await r.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!r.ok) {
      const err = new Error(data.error || `HTTP ${r.status}`);
      err.status = r.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  /* ── Offline-First SKDI / Hands-On Mutations ────────────────────────── */
  async function dedupeAndStore(storeName, serverRows) {
    if (!Array.isArray(serverRows) || !serverRows.length) return;
    const existing = await getAll(storeName);
    for (const row of serverRows) {
      if (!row || !row.id) continue;
      if (row.client_mutation_id) {
        for (const old of existing) {
          if (old && old.client_mutation_id === row.client_mutation_id && String(old.id) !== String(row.id)) {
            await deleteItem(storeName, old.id);
          }
        }
      }
      await putItem(storeName, row);
    }
  }

  async function saveSkdiLocal(entry) {
    const nowIso = new Date().toISOString();
    const mutId = entry.client_mutation_id || entry.clientMutationId || entry.id || uuid();
    const id = entry.id || mutId;
    const record = Object.assign({
      id,
      client_mutation_id: mutId,
      skdi_code: entry.skdi_code || entry.skdiCode || 'CUSTOM',
      skill_name: entry.skill_name || entry.skillName || '',
      entry_type: entry.entry_type || entry.entryType || 'skill',
      department: entry.department || 'IGD',
      hospital_id: entry.hospital_id ?? entry.hospitalId ?? null,
      unit_location: entry.unit_location || entry.unitLocation || 'IGD',
      participation_level: entry.participation_level || entry.participationLevel || 'hands_on',
      supervisor_initial: entry.supervisor_initial || entry.supervisorInitial || '',
      technical_notes: entry.technical_notes || entry.technicalNotes || '',
      reflection: entry.reflection || '',
      logged_at: entry.logged_at || entry.loggedAt || nowIso,
      updated_at: nowIso,
      deleted_at: entry.deleted_at || null
    }, entry, { id, client_mutation_id: mutId, updated_at: nowIso });

    const bad = detectPatientIdentifier(`${record.skill_name} ${record.technical_notes} ${record.reflection} ${record.supervisor_initial}`);
    if (bad) throw new Error(bad);

    await putItem('skdi_logs', record);
    await putItem('mutations', {
      id: mutId,
      kind: 'skdi_upsert',
      payload: record,
      createdAt: Date.now()
    });
    await refreshPendingCount();
    await syncAll().catch(() => {});
    return record;
  }

  async function softDeleteSkdiLocal(id, restore = false) {
    const all = await getAll('skdi_logs');
    const found = all.find(x => String(x.id) === String(id));
    if (!found) return;
    found.deleted_at = restore ? null : new Date().toISOString();
    found.updated_at = new Date().toISOString();
    const mutId = found.client_mutation_id || found.id || uuid();
    found.client_mutation_id = mutId;
    await putItem('skdi_logs', found);
    await putItem('mutations', {
      id: mutId,
      kind: 'skdi_upsert',
      payload: found,
      createdAt: Date.now()
    });
    await refreshPendingCount();
    await syncAll().catch(() => {});
  }

  async function hardDeleteSkdiLocal(id) {
    await deleteItem('skdi_logs', id);
    await deleteItem('mutations', id);
    try { await apiFetch(`/api/coass/skdi/${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch {}
    await refreshPendingCount();
  }

  /* ── Offline-First Handover Mutations ───────────────────────────────── */
  async function saveHandoverLocal(entry) {
    const nowIso = new Date().toISOString();
    const mutId = entry.client_mutation_id || entry.clientMutationId || entry.id || uuid();
    const id = entry.id || mutId;
    const record = Object.assign({
      id,
      client_mutation_id: mutId,
      room_id: entry.room_id || entry.roomId,
      bed_label: entry.bed_label || entry.bedLabel || 'Bed ?',
      summary_text: entry.summary_text || entry.summaryText || '',
      status: entry.status || 'active',
      updated_at: nowIso,
      deleted_at: null
    }, entry, { id, client_mutation_id: mutId, updated_at: nowIso });

    const bad = detectPatientIdentifier(`${record.bed_label} ${record.summary_text}`);
    if (bad) throw new Error(bad);

    await putItem('handover_notes', record);
    await putItem('mutations', {
      id: mutId,
      kind: 'handover_upsert',
      payload: record,
      createdAt: Date.now()
    });
    await refreshPendingCount();
    await syncAll().catch(() => {});
    return record;
  }

  async function updateHandoverStatusLocal(roomId, id, status) {
    const all = await getAll('handover_notes');
    const found = all.find(x => String(x.id) === String(id));
    if (found) {
      found.status = status;
      found.updated_at = new Date().toISOString();
      await putItem('handover_notes', found);
    }
    await putItem('mutations', {
      id: uuid(),
      kind: 'handover_status',
      payload: { roomId, id, status },
      createdAt: Date.now()
    });
    await refreshPendingCount();
    await syncAll().catch(() => {});
  }

  async function softDeleteHandoverLocal(roomId, id, restore = false) {
    const all = await getAll('handover_notes');
    const found = all.find(x => String(x.id) === String(id));
    if (found) {
      found.deleted_at = restore ? null : new Date().toISOString();
      found.updated_at = new Date().toISOString();
      await putItem('handover_notes', found);
    }
    try {
      await apiFetch('/api/coass/handover', {
        method: 'PATCH',
        body: { roomId, id, softDelete: !restore, restore }
      });
    } catch {}
    await refreshPendingCount();
  }

  async function hardDeleteHandoverLocal(roomId, id) {
    await deleteItem('handover_notes', id);
    await deleteItem('mutations', id);
    try {
      await apiFetch(`/api/coass/handover/${encodeURIComponent(id)}?roomId=${encodeURIComponent(roomId)}`, { method: 'DELETE' });
    } catch {}
    await refreshPendingCount();
  }

  /* ── Sync Engine ────────────────────────────────────────────────────── */
  async function syncAll() {
    if (syncing) return emitStatus();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return refreshPendingCount();
    }
    const muts = (await getAll('mutations')).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    if (!muts.length) {
      pendingCount = 0;
      lastSyncAt = Date.now();
      return emitStatus();
    }
    syncing = true;
    emitStatus();
    try {
      const skdiBatch = muts.filter(m => m.kind === 'skdi_upsert');
      if (skdiBatch.length) {
        try {
          const res = await apiFetch('/api/coass/skdi/sync', {
            method: 'POST',
            body: {
              items: skdiBatch.map(m => ({
                clientMutationId: m.payload.client_mutation_id || m.id,
                skdiCode: m.payload.skdi_code,
                entryType: m.payload.entry_type || 'skill',
                department: m.payload.department,
                hospitalId: m.payload.hospital_id,
                participationLevel: m.payload.participation_level,
                unitLocation: m.payload.unit_location,
                supervisorInitial: m.payload.supervisor_initial,
                technicalNotes: m.payload.technical_notes,
                reflection: m.payload.reflection,
                loggedAt: m.payload.logged_at,
                updatedAt: m.payload.updated_at,
                deletedAt: m.payload.deleted_at
              }))
            }
          });
          for (const m of skdiBatch) await deleteItem('mutations', m.id);
          if (Array.isArray(res.synced)) {
            await dedupeAndStore('skdi_logs', res.synced);
          }
        } catch (err) {
          if (err.status && err.status >= 400 && err.status < 500 && err.status !== 401) {
            for (const m of skdiBatch) await deleteItem('mutations', m.id);
          }
        }
      }

      const others = muts.filter(m => m.kind !== 'skdi_upsert');
      for (const m of others) {
        try {
          if (m.kind === 'handover_upsert') {
            const p = m.payload;
            const res = await apiFetch('/api/coass/handover', {
              method: 'POST',
              body: {
                roomId: p.room_id,
                clientMutationId: p.client_mutation_id || m.id,
                bedLabel: p.bed_label,
                summaryText: p.summary_text,
                status: p.status,
                updatedAt: p.updated_at
              }
            });
            await deleteItem('mutations', m.id);
            if (res.note) {
              await dedupeAndStore('handover_notes', [res.note]);
            }
          } else if (m.kind === 'handover_status') {
            await apiFetch('/api/coass/handover', {
              method: 'PATCH',
              body: { roomId: m.payload.roomId, id: m.payload.id, status: m.payload.status }
            });
            await deleteItem('mutations', m.id);
          }
        } catch (err) {
          if (err.status && err.status >= 400 && err.status < 500 && err.status !== 401) {
            await deleteItem('mutations', m.id);
          } else {
            break;
          }
        }
      }
      lastSyncAt = Date.now();
    } finally {
      syncing = false;
      await refreshPendingCount();
    }
    return emitStatus();
  }

  /* ── Pull & Merge Server Data into IndexedDB ────────────────────────── */
  async function pullSkdiFromServer() {
    try {
      const [activeRes, trashRes] = await Promise.all([
        apiFetch('/api/coass/skdi/history').catch(() => null),
        apiFetch('/api/coass/skdi/history?includeTrash=1').catch(() => null)
      ]);
      const rows = [...(activeRes?.logs || []), ...(trashRes?.logs || [])];
      await dedupeAndStore('skdi_logs', rows);
      return await getAll('skdi_logs');
    } catch {
      return await getAll('skdi_logs');
    }
  }

  async function pullHandoverFromServer(roomId) {
    try {
      const [activeRes, trashRes] = await Promise.all([
        apiFetch(`/api/coass/handover?roomId=${encodeURIComponent(roomId)}`).catch(() => null),
        apiFetch(`/api/coass/handover?roomId=${encodeURIComponent(roomId)}&includeTrash=1`).catch(() => null)
      ]);
      const rows = [...(activeRes?.notes || []), ...(trashRes?.notes || [])];
      await dedupeAndStore('handover_notes', rows);
      const all = await getAll('handover_notes');
      return all.filter(x => String(x.room_id) === String(roomId));
    } catch {
      const all = await getAll('handover_notes');
      return all.filter(x => String(x.room_id) === String(roomId));
    }
  }

  /* ── Client-Side Export (JSON, CSV, Print-to-PDF) ───────────────────── */
  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 300);
  }

  function csvCell(v) {
    const s = String(v == null ? '' : v).replace(/\r?\n/g, ' ');
    return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  async function exportLocalData(format = 'json') {
    const skdi = (await getAll('skdi_logs')).filter(x => !x.deleted_at);
    const handovers = (await getAll('handover_notes')).filter(x => !x.deleted_at);
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'csv') {
      const header = ['Tanggal', 'Kode', 'Tindakan', 'Stase', 'Level', 'Unit', 'Pembimbing', 'Catatan Teknis', 'Refleksi'];
      const rows = [header.map(csvCell).join(',')];
      for (const r of skdi) {
        rows.push([
          r.logged_at || r.performed_at, r.skdi_code || r.skill_code, r.skill_name || r.skdi_code, r.department,
          r.participation_level, r.unit_location, r.supervisor_initial,
          r.technical_notes, r.reflection
        ].map(csvCell).join(','));
      }
      triggerDownload(`clined-skdi-logbook-${stamp}.csv`, '\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8');
      return;
    }
    if (format === 'print') {
      const w = window.open('', '_blank', 'noopener,noreferrer');
      if (!w) return;
      const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const rowsHtml = skdi.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(String(r.performed_at || '').slice(0, 10))}</td><td>${esc(r.skill_name)}</td><td>${esc(r.department)}</td><td>${esc(r.participation_level)}</td><td>${esc(r.unit_location)}</td><td>${esc(r.supervisor_initial)}</td><td>${esc(r.technical_notes)}</td></tr>`).join('');
      w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Logbook SKDI &amp; Hands-On CLINED</title><style>body{font-family:system-ui,sans-serif;padding:20px;color:#0f172a}h1{font-size:18px;margin:0 0 6px}p{font-size:12px;color:#475569;margin:0 0 14px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}th{background:#f1f5f9}</style></head><body><h1>CLINED · Logbook SKDI &amp; Riwayat Hands-On</h1><p>Diekspor: ${esc(new Date().toLocaleString('id-ID'))} · Total: ${skdi.length} catatan (Tanpa Identitas Pasien)</p><table><thead><tr><th>#</th><th>Tanggal</th><th>Tindakan</th><th>Stase</th><th>Level</th><th>Unit</th><th>Pembimbing</th><th>Catatan Teknis</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="8">Belum ada data.</td></tr>'}</tbody></table></body></html>`);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 250);
      return;
    }
    triggerDownload(
      `clined-coass-backup-${stamp}.json`,
      JSON.stringify({ exportedAt: new Date().toISOString(), skdiLogs: skdi, handoverNotes: handovers }, null, 2),
      'application/json;charset=utf-8'
    );
  }

  async function clearLocalData() {
    pendingCount = 0;
    lastSyncAt = null;
    for (const s of STORES) {
      try { localStorage.removeItem(LS_PREFIX + s); } catch {}
    }
    try {
      const db = await openDb();
      if (db) {
        await Promise.all(STORES.map(store => new Promise(resolve => {
          try {
            const tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch { resolve(); }
        })));
      }
    } catch {}
    emitStatus();
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(emitStatus());
    return () => listeners.delete(fn);
  }

  window.addEventListener('online', () => { syncAll().catch(() => {}); });
  window.addEventListener('offline', () => { emitStatus(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncAll().catch(() => {});
  });

  refreshPendingCount().catch(() => {});

  window.CLINED_COASS_STORE = {
    detectPatientIdentifier,
    uuid,
    getAll,
    putItem,
    deleteItem,
    getMeta,
    setMeta,
    apiFetch,
    saveSkdiLocal,
    softDeleteSkdiLocal,
    hardDeleteSkdiLocal,
    saveHandoverLocal,
    updateHandoverStatusLocal,
    softDeleteHandoverLocal,
    hardDeleteHandoverLocal,
    pullSkdiFromServer,
    pullHandoverFromServer,
    syncAll,
    clearLocalData,
    exportLocalData,
    subscribe,
    getStatus: emitStatus
  };
})();
