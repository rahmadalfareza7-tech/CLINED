// Validasi event XP dari klien. Server tidak percaya jumlah mentah: dibatasi per event dan per hari.
export const KINDS = ['quiz', 'materi', 'upi', 'quest', 'userbank', 'duel', 'other'];
export const MAX_EVENT = 60;
export const DAILY_CAP = Number.MAX_SAFE_INTEGER;
export const MAX_BATCH = 50;

export const BLOCK_ALIASES = {
  BM1: ['BM1'],
  BM2: ['BM2'],
  HNC: ['HNC'],
  MP1: ['MP1'],
  MP2: ['MP2'],
  MPT: ['MPT'],
  MUSKULOSKELETAL: ['MUSKULOSKELETAL', 'MUSKULO'],
  MUSKULO: ['MUSKULOSKELETAL', 'MUSKULO'],
  RESPIRATORY: ['RESPIRATORY', 'RESPIRASI'],
  RESPIRASI: ['RESPIRATORY', 'RESPIRASI'],
  KARDIOLOGI: ['KARDIOLOGI', 'KARDIO', 'KARDIOVASKULAR', 'KARDIOVASKULER'],
  KARDIO: ['KARDIOLOGI', 'KARDIO', 'KARDIOVASKULAR', 'KARDIOVASKULER'],
  HEMATOLOGI: ['HEMATOLOGI', 'HEMATO'],
  HEMATO: ['HEMATOLOGI', 'HEMATO'],
  GIT: ['GIT', 'GASTROINTESTINAL', 'GASTRO'],
  GASTROINTESTINAL: ['GIT', 'GASTROINTESTINAL', 'GASTRO'],
  FORENSIK: ['FORENSIK'],
  GINJAL: ['GINJAL'],
  ENDOKRINE: ['ENDOKRINE', 'ENDOKRIN', 'ENDO'],
  ENDOKRIN: ['ENDOKRINE', 'ENDOKRIN', 'ENDO'],
  REPRODUKSI: ['REPRODUKSI', 'REPRO'],
  REPRO: ['REPRODUKSI', 'REPRO'],
  SSP: ['SSP'],
  'PANCA INDRA': ['PANCA INDRA', 'PANCAINDRA'],
  PANCAINDRA: ['PANCA INDRA', 'PANCAINDRA'],
  KEDKOM: ['KEDKOM', 'KEDOKTERAN KOMUNITAS', 'KEDOKOM'],
  KEDKEL: ['KEDKEL', 'KEDOKTERAN KELUARGA'],
  MULSIS: ['MULSIS', 'MULTISISTEM', 'MULTI SISTEM'],
  MULTISISTEM: ['MULSIS', 'MULTISISTEM', 'MULTI SISTEM']
};

export const BLOCK_PATTERNS = {
  BM1: ['bm1-%', 'mat:bm1-%', 'upi:bm1-%'],
  BM2: ['bm2-%', 'mat:bm2-%', 'upi:bm2-%'],
  HNC: ['hnc-%', 'mat:hnc-%', 'upi:hnc-%'],
  MP1: ['mp1-%', 'mat:mp1-%', 'upi:mp1-%'],
  MP2: ['mp2-%', 'mat:mp2-%', 'upi:mp2-%'],
  MPT: ['mpt-%', 'mat:mpt-%', 'upi:mpt-%'],
  MUSKULOSKELETAL: ['muskulo%', 'mat:muskulo%', 'upi:muskulo%'],
  RESPIRATORY: ['respirat%', 'respirasi%', 'respi-%', 'mat:respir%', 'upi:respir%'],
  KARDIOLOGI: ['kardio%', 'cvs-2023-%', 'mat:kardio%', 'upi:kardio%'],
  HEMATOLOGI: ['hemato%', 'mat:hemato%', 'upi:hemato%'],
  GIT: ['git-%', 'gastro%', 'mat:git-%', 'mat:gastro%', 'upi:git-%'],
  FORENSIK: ['forensik%', 'mat:forensik%', 'upi:forensik%'],
  GINJAL: ['ginjal-%', 'mat:ginjal%', 'upi:ginjal%'],
  ENDOKRINE: ['endo-%', 'endokrin%', 'gaster-2023-%', 'mat:endo%', 'upi:endo%'],
  REPRODUKSI: ['repro%', 'mat:repro%', 'upi:repro%'],
  SSP: ['ssp-%', 'mat:ssp%', 'upi:ssp%'],
  'PANCA INDRA': ['panca-indra%', 'pancaindra%', 'indra%', 'mat:panca%', 'upi:panca%'],
  KEDKOM: ['kedkom-%', '%kedkom%', 'mat:kedkom%', 'upi:kedkom%'],
  KEDKEL: ['kedkel-%', '%kedkel%', 'mat:kedkel%', 'upi:kedkel%', 'farmako:%', 'sediaan:%', 'racikan:%', 'singkatan:%', 'bso:%', 'kasus:%'],
  MULSIS: ['mulsis%', '%mulsis%', '%multisistem%', 'sirosis-hepatis-%', 'intoksikasi-etanol-%', 'pgk-g5-%', 'hemoflagelata-%', 'mat:mulsis%', 'mat:multisistem%']
};

export function cleanBlock(v) {
  return String(v ?? '').trim().replace(/^BLOK\s+/i, '').toUpperCase().slice(0, 60);
}

export function canonicalizeBlock(v) {
  const b = String(v ?? '').trim().replace(/_/g, ' ').replace(/\s+/g, ' ').replace(/^BLOK\s+/i, '').toUpperCase().slice(0, 60);
  if (!b || b === 'OTHER' || b === 'ALL') return '';
  if (BLOCK_ALIASES[b]) return BLOCK_ALIASES[b][0];
  for (const [canon, list] of Object.entries(BLOCK_ALIASES)) {
    if (list.includes(b)) return BLOCK_ALIASES[canon][0];
  }
  return b;
}

export function isNonBlockXpEvent(kind, ref) {
  const k = String(kind || '').toLowerCase();
  const r = String(ref || '').trim().toLowerCase();
  if (k === 'userbank' || k === 'duel' || k === 'quest') return true;
  if (/^(duel-local:|bl:|igd2:|rl:|quest:|ub:|rnd:)/.test(r)) return true;
  return false;
}

const COMPILED_BLOCK_PATTERNS = Object.entries(BLOCK_PATTERNS).map(([blk, pats]) => [
  blk,
  pats.map(p => new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i'))
]);

export function inferBlockFromRefPattern(ref) {
  const r = String(ref || '').trim().toLowerCase();
  if (!r || /^(duel-local:|bl:|igd2:|rl:|quest:|ub:|rnd:|cbt:)/.test(r)) return '';
  for (const [blk, regexes] of COMPILED_BLOCK_PATTERNS) {
    if (regexes.some(rx => rx.test(r))) return blk;
  }
  return '';
}

export function cleanEvents(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const e of list.slice(0, MAX_BATCH)) {
    if (!e || typeof e !== 'object') continue;
    if (e.kind === 'userbank') continue;
    const kind = KINDS.includes(e.kind) ? e.kind : 'other';
    const ref = String(e.ref ?? '').trim().slice(0, 80);
    const amount = Math.round(Number(e.amount));
    const rawBlock = isNonBlockXpEvent(kind, ref) ? '' : cleanBlock(e.block);
    const block = rawBlock && rawBlock !== 'OTHER' && rawBlock !== 'ALL' ? rawBlock : '';
    if (!ref || /^rnd:/i.test(ref) || !Number.isFinite(amount) || amount <= 0) continue;
    out.push(block ? { kind, ref, amount: Math.min(amount, MAX_EVENT), block } : { kind, ref, amount: Math.min(amount, MAX_EVENT) });
  }
  return out;
}
// Sisa kuota hari ini -> potong event yang melewati batas.
export function applyCap(events, usedToday, cap = DAILY_CAP) {
  let left = Math.max(0, cap - usedToday); const out = [];
  for (const e of events) { if (left <= 0) break; const a = Math.min(e.amount, left); out.push({ ...e, amount: a }); left -= a; }
  return out;
}
