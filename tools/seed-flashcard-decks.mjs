#!/usr/bin/env node
// CLINED · Seed awal Paid Flashcard Deck per Blok (idempoten: hanya mengisi bila belum ada item flashcard_blok di DB)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFlashcardDeck } from '../lib/flashcard-tsv.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

async function loadEnvFallback() {
  if (process.env.DATABASE_URL) return;
  try {
    const raw = await readFile(join(ROOT, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]]) continue;
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {}
}

async function run() {
  await loadEnvFallback();
  const dbUrl = String(process.env.DATABASE_URL || '').trim();
  if (!dbUrl) {
    console.log('    ℹ️  DATABASE_URL belum diatur — seed flashcard blok dilewati.');
    return;
  }

  let pg;
  try {
    pg = (await import('pg')).default;
  } catch {
    console.log('    ℹ️  Modul pg tidak terpasang — seed flashcard blok dilewati.');
    return;
  }

  const seedTsvPath = join(ROOT, 'seed-data', 'flashcard-decks', 'blok-multisistem-140.tsv');
  let rawTsv;
  try {
    rawTsv = await readFile(seedTsvPath, 'utf8');
  } catch {
    console.log('    ℹ️  File seed flashcard Blok Multisistem tidak ditemukan — dilewati.');
    return;
  }

  const parsed = parseFlashcardDeck(rawTsv);
  if (parsed.error) {
    console.warn('    ⚠️  Gagal mem-parse seed flashcard:', parsed.error);
    return;
  }

  const pool = new pg.Pool({ connectionString: dbUrl });
  try {
    await pool.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_storage_key TEXT NOT NULL DEFAULT ''`).catch(() => {});
    await pool.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_card_count INT NOT NULL DEFAULT 0`).catch(() => {});
    await pool.query(`ALTER TABLE textbooks ADD COLUMN IF NOT EXISTS deck_preview_count INT NOT NULL DEFAULT 5`).catch(() => {});

    const existing = await pool.query(`SELECT COUNT(*)::int AS cnt FROM textbooks WHERE category = 'flashcard_blok'`);
    if (Number(existing.rows[0]?.cnt || 0) > 0) {
      console.log('    ✓ Flashcard blok berbayar sudah ada di database — seed dilewati.');
      return;
    }

    const storageDir = resolve(process.env.TEXTBOOK_STORAGE_DIR || join(ROOT, 'storage', 'textbooks'));
    const decksDir = join(storageDir, 'decks');
    await mkdir(decksDir, { recursive: true });

    const deckKey = 'deck_tb_fc_mulsis_140.json';
    const deckPath = join(decksDir, deckKey);
    await writeFile(deckPath, JSON.stringify({
      version: 1,
      cardCount: parsed.cardCount,
      departments: parsed.departments,
      cards: parsed.cards
    }), 'utf8');

    await pool.query(
      `INSERT INTO textbooks
         (id, title, author, edition, category, block_code, description, price_idr, page_count,
          deck_storage_key, deck_card_count, deck_preview_count, badge, sort_order, active)
       VALUES ($1, $2, $3, $4, 'flashcard_blok', 'MULSIS', $5, $6, $7, $8, $9, 5, 'BARU', -5, true)
       ON CONFLICT (id) DO NOTHING`,
      [
        'tb_fc_mulsis_140',
        'Flashcard Active Recall · Blok Multisistem (140 Kartu)',
        'CLINED Editorial Team',
        'Ed. 2026 · 13 Departemen',
        '140 kartu Active Recall kurasi UAB & RPS Blok Multisistem lengkap 13 departemen (IPD, Kardiologi, IKA, Anestesi, Bedah, Kulit, Mikro, PK, PA, Neurologi, Parasit, Farmako, Agama) dengan mode balik kartu, filter departemen, & sinkronisasi progres hafalan.',
        25000,
        parsed.cardCount,
        deckKey,
        parsed.cardCount
      ]
    );
    console.log(`    ✓ Seed Flashcard Blok Multisistem berhasil (${parsed.cardCount} kartu, ${parsed.departments.length} departemen).`);
  } finally {
    await pool.end();
  }
}

run().catch(err => {
  console.warn('    ⚠️  Seed flashcard blok dilewati:', err?.message || err);
});
