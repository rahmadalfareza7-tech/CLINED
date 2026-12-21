#!/usr/bin/env node
// CLINED · Seed awal Paid Flashcard Deck per Blok (idempoten: hanya mengisi bila belum ada item flashcard_blok di DB)
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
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

  const seedTsvPath = join(ROOT, 'seed-data', 'flashcard-decks', 'blok-multisistem-148.tsv');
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

    const storageDir = resolve(process.env.TEXTBOOK_STORAGE_DIR || join(ROOT, 'storage', 'textbooks'));
    const coversDir = join(storageDir, 'covers');
    const seedCoverPath = join(ROOT, 'seed-data', 'flashcard-decks', 'cover-blok-multisistem-148.jpg');
    const coverKey = 'cover_tb_fc_mulsis_148_land.jpg';
    let hasSeedCover = false;
    try {
      await mkdir(coversDir, { recursive: true });
      await copyFile(seedCoverPath, join(coversDir, coverKey));
      hasSeedCover = true;
    } catch {}

    const existing = await pool.query(`SELECT COUNT(*)::int AS cnt FROM textbooks WHERE category = 'flashcard_blok'`);
    const decksDir = join(storageDir, 'decks');
    const deckKey = 'deck_tb_fc_mulsis_140.json';
    const deckPath = join(decksDir, deckKey);
    const DECK_SCHEMA_VERSION = 3;
    const latestTitle = `Flashcard Active Recall · Blok Multisistem (${parsed.cardCount} Kartu)`;
    const latestDesc = `${parsed.cardCount} kartu Active Recall kurasi 34 CPMK Rev.7, UAB & Endokrin-Metabolik Lanjut Blok Multisistem lengkap 13 departemen (IPD, Kardiologi, IKA, Anestesi, Bedah, Kulit, Mikro, PK, PA, Neurologi, Parasit, Farmako, Agama) dengan mode balik kartu 3D, visual klinis/EKG, filter departemen, & sinkronisasi progres hafalan.`;

    if (Number(existing.rows[0]?.cnt || 0) > 0) {
      if (hasSeedCover) {
        const upd = await pool.query(
          `UPDATE textbooks
              SET cover_storage_key = $1, cover_mime = 'image/jpeg', updated_at = now()
            WHERE id = 'tb_fc_mulsis_140' AND COALESCE(cover_storage_key, '') IN ('', 'cover_tb_fc_mulsis_140.jpg', 'cover_tb_fc_mulsis_140_land.jpg')`,
          [coverKey]
        );
        if (upd.rowCount > 0) {
          console.log('    ✓ Sampul lanskap resmi Flashcard Blok Multisistem (148 Kartu) berhasil dipasang.');
        }
      }
      // Upgrade deck JSON -> v3 (148 kartu lengkap 34 CPMK Rev.7 + 4 Endokrin Lanjut + visual klinis & EKG)
      let curVer = 0;
      let curCount = 0;
      try {
        const curJson = JSON.parse(await readFile(deckPath, 'utf8'));
        curVer = Number(curJson?.version || 0);
        curCount = Number(curJson?.cardCount || curJson?.cards?.length || 0);
      } catch {}
      if (curVer < DECK_SCHEMA_VERSION || curCount !== parsed.cardCount) {
        await mkdir(decksDir, { recursive: true });
        await writeFile(deckPath, JSON.stringify({
          version: DECK_SCHEMA_VERSION,
          cardCount: parsed.cardCount,
          departments: parsed.departments,
          cards: parsed.cards
        }), 'utf8');
        await pool.query(
          `UPDATE textbooks
              SET title = $1, description = $2, page_count = $3, deck_card_count = $3, updated_at = now()
            WHERE id = 'tb_fc_mulsis_140'`,
          [latestTitle, latestDesc, parsed.cardCount]
        );
        console.log(`    ✓ Deck Flashcard Blok Multisistem di-upgrade ke v${DECK_SCHEMA_VERSION} (${parsed.cardCount} kartu dengan visual klinis & EKG).`);
      } else {
        console.log('    ✓ Flashcard blok berbayar sudah mutakhir di database — seed dilewati.');
      }
      return;
    }

    await mkdir(decksDir, { recursive: true });
    await writeFile(deckPath, JSON.stringify({
      version: DECK_SCHEMA_VERSION,
      cardCount: parsed.cardCount,
      departments: parsed.departments,
      cards: parsed.cards
    }), 'utf8');

    await pool.query(
      `INSERT INTO textbooks
         (id, title, author, edition, category, block_code, description, price_idr, page_count,
          cover_storage_key, cover_mime, deck_storage_key, deck_card_count, deck_preview_count, badge, sort_order, active)
       VALUES ($1, $2, $3, $4, 'flashcard_blok', 'MULSIS', $5, $6, $7, $8, $9, $10, $11, 5, 'BARU', -5, true)
       ON CONFLICT (id) DO NOTHING`,
      [
        'tb_fc_mulsis_140',
        latestTitle,
        'CLINED Editorial Team',
        'Ed. 2026 · 13 Departemen',
        latestDesc,
        25000,
        parsed.cardCount,
        hasSeedCover ? coverKey : '',
        hasSeedCover ? 'image/jpeg' : '',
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
