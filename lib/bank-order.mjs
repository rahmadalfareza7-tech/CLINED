// CLINED · Zero-dependency pure helpers for global per-block bank soal ordering

export function cleanBankOrderBlock(raw) {
  const s = String(raw || '').trim().replace(/^BLOK\s+/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').toUpperCase();
  if (!s || s.length > 48) return '';
  if (!/^[A-Z0-9 -]+$/.test(s)) return '';
  return s;
}

export function cleanBankOrderIds(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    const id = String(item || '').trim();
    if (!id || id.length > 140 || !/^[A-Za-z0-9_.:-]+$/.test(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= 250) break;
  }
  return out;
}

export function sortBankEntriesByOrder(entries, orderedIds = []) {
  const base = [...entries].sort((a, b) => {
    const ya = Number((String(a[0]).match(/(?:19|20)\d{2}/) || ['0'])[0]);
    const yb = Number((String(b[0]).match(/(?:19|20)\d{2}/) || ['0'])[0]);
    return yb - ya || String(a[1]?.name || a[0]).localeCompare(String(b[1]?.name || b[0]));
  });
  const clean = cleanBankOrderIds(orderedIds);
  if (!clean || !clean.length) return base;
  const idxMap = new Map(clean.map((id, i) => [id, i]));
  return [...base].sort((a, b) => {
    const ia = idxMap.has(a[0]) ? idxMap.get(a[0]) : 1e9;
    const ib = idxMap.has(b[0]) ? idxMap.get(b[0]) : 1e9;
    return ia !== ib ? ia - ib : 0;
  });
}
