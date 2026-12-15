// CLINED · Zero-dependency Anki TSV / JSON Flashcard Deck Parser & HTML Sanitizer
const DEPT_LABEL_MAP = {
  IPD: 'IPD',
  KARDIO: 'Kardiologi',
  KARDIOLOGI: 'Kardiologi',
  IKA: 'IKA',
  ANESTESI: 'Anestesi',
  BEDAH: 'Bedah',
  KULIT: 'Kulit & Kelamin',
  MIKRO: 'Mikrobiologi',
  PAT_KLINIK: 'Patologi Klinik',
  PK: 'Patologi Klinik',
  PAT_ANATOMI: 'Patologi Anatomi',
  PA: 'Patologi Anatomi',
  NEUROLOGI: 'Neurologi',
  NEURO: 'Neurologi',
  PARASIT: 'Parasitologi',
  PARASITOLOGI: 'Parasitologi',
  FARMAKO: 'Farmakologi',
  AGAMA: 'Agama Islam'
};

export function sanitizeFlashcardHtml(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return '';
  // Remove dangerous block elements with their inner content
  s = s.replace(/<(script|style|iframe|object|embed|svg|math|form|textarea|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  // Remove standalone / self-closing dangerous tags
  s = s.replace(/<\/?(script|style|iframe|object|embed|svg|math|form|input|button|select|option|textarea|meta|link|base)\b[^>]*>/gi, '');
  // Strip inline JS event handlers (onclick=, onerror=, onload=, etc.)
  s = s.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Strip javascript:/vbscript:/data:text/html URIs
  s = s.replace(/(href|src|action|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"]*"|'\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^']*')/gi, '$1=""');
  // Neutralize dangerous CSS inside style="..." attributes
  s = s.replace(/\bstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, (_m, _q, dq, sq) => {
    const val = (dq ?? sq ?? '')
      .replace(/expression\s*\([^)]*\)/gi, '')
      .replace(/url\s*\([^)]*\)/gi, '')
      .replace(/@import\b[^;]*/gi, '')
      .replace(/behavior\s*:[^;]*/gi, '')
      .trim();
    return val ? `style="${val.replace(/"/g, '&quot;')}"` : '';
  });
  return s;
}

function stripTags(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&middot;/gi, '·')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseDeptFromTags(tags = []) {
  for (const tag of tags) {
    const m = String(tag || '').match(/^Dept_(\d+)_(.+)$/i);
    if (m) {
      const order = Number(m[1]) || 99;
      const key = m[2].toUpperCase();
      const label = DEPT_LABEL_MAP[key] || m[2].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      return { id: tag, label, order };
    }
  }
  return { id: 'Umum', label: 'Umum', order: 999 };
}

function parseSkdiFromTags(tags = []) {
  for (const tag of tags) {
    const m = String(tag || '').match(/^SKDI_([0-9A-Za-z]+)/i);
    if (m) return `SKDI ${m[1].toUpperCase()}`;
  }
  return '';
}

function extractCardTitle(frontHtml, fallbackIndex) {
  const m = String(frontHtml || '').match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i);
  if (m) {
    const t = stripTags(m[1]);
    if (t.length >= 2) return t.slice(0, 120);
  }
  const plain = stripTags(frontHtml);
  return (plain || `Kartu #${fallbackIndex}`).slice(0, 120);
}

function unquoteTsvField(field) {
  const s = String(field ?? '');
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    return s.slice(1, -1).replace(/""/g, '"');
  }
  return s;
}

/**
 * Parse Anki TSV (.tsv/.txt) atau JSON array menjadi struktur deck flashcard siap tampil.
 */
export function parseFlashcardDeck(rawInput) {
  const text = String(rawInput ?? '').replace(/^\uFEFF/, '').trim();
  if (!text) return { error: 'File deck flashcard kosong.' };

  const cards = [];

  if (text.startsWith('[') || text.startsWith('{')) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { error: 'Format JSON deck flashcard tidak valid.' };
    }
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.cards) ? parsed.cards : null);
    if (!list) return { error: 'JSON deck harus berupa array kartu atau objek dengan properti "cards".' };
    for (const row of list) {
      if (cards.length >= 2000) break;
      if (!row || typeof row !== 'object') continue;
      const frontRaw = row.frontHtml ?? row.front ?? row.question ?? '';
      const backRaw = row.backHtml ?? row.back ?? row.answer ?? '';
      const frontHtml = sanitizeFlashcardHtml(frontRaw);
      const backHtml = sanitizeFlashcardHtml(backRaw);
      if (!frontHtml || !backHtml) continue;
      const tags = Array.isArray(row.tags)
        ? row.tags.map(t => String(t || '').trim()).filter(Boolean)
        : String(row.tags || '').split(/\s+/).filter(Boolean);
      const dept = row.deptLabel
        ? { id: String(row.dept || row.deptLabel), label: String(row.deptLabel), order: Number(row.deptOrder) || 99 }
        : parseDeptFromTags(tags);
      const index = cards.length + 1;
      cards.push({
        index,
        title: String(row.title || '').trim().slice(0, 120) || extractCardTitle(frontHtml, index),
        dept: dept.id,
        deptLabel: dept.label,
        deptOrder: dept.order,
        skdi: String(row.skdi || '').trim().slice(0, 24) || parseSkdiFromTags(tags),
        frontHtml,
        backHtml,
        tags: tags.slice(0, 12)
      });
    }
  } else {
    const lines = text.split(/\r?\n/);
    let separator = '\t';
    let tagsCol = 2;
    for (const rawLine of lines) {
      if (cards.length >= 2000) break;
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith('#')) {
        const sepMatch = trimmed.match(/^#separator\s*:\s*(.+)$/i);
        if (sepMatch) {
          const val = sepMatch[1].trim().toLowerCase();
          if (val === 'tab') separator = '\t';
          else if (val === 'semicolon') separator = ';';
          else if (val === 'comma') separator = ',';
          else if (val.length === 1) separator = val;
        }
        const tagColMatch = trimmed.match(/^#tags\s+column\s*:\s*(\d+)$/i);
        if (tagColMatch) {
          const n = Number(tagColMatch[1]);
          if (Number.isFinite(n) && n >= 1) tagsCol = n - 1;
        }
        continue;
      }
      const cols = rawLine.split(separator);
      if (cols.length < 2) continue;
      const frontHtml = sanitizeFlashcardHtml(unquoteTsvField(cols[0]));
      const backHtml = sanitizeFlashcardHtml(unquoteTsvField(cols[1]));
      if (!frontHtml || !backHtml) continue;
      const rawTags = cols[tagsCol] ?? cols[2] ?? '';
      const tags = unquoteTsvField(rawTags).trim().split(/\s+/).filter(Boolean);
      const dept = parseDeptFromTags(tags);
      const index = cards.length + 1;
      cards.push({
        index,
        title: extractCardTitle(frontHtml, index),
        dept: dept.id,
        deptLabel: dept.label,
        deptOrder: dept.order,
        skdi: parseSkdiFromTags(tags),
        frontHtml,
        backHtml,
        tags: tags.slice(0, 12)
      });
    }
  }

  if (!cards.length) {
    return { error: 'Tidak ditemukan kartu flashcard valid (pastikan format Anki TSV 2-3 kolom atau JSON).' };
  }

  const deptMap = new Map();
  for (const c of cards) {
    const prev = deptMap.get(c.dept);
    if (prev) prev.count++;
    else deptMap.set(c.dept, { id: c.dept, label: c.deptLabel, order: c.deptOrder, count: 1 });
  }
  const departments = [...deptMap.values()]
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
    .map(({ id, label, count }) => ({ id, label, count }));

  return {
    cards: cards.map(({ deptOrder: _o, ...rest }) => rest),
    departments,
    cardCount: cards.length
  };
}
