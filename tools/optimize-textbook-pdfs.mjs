#!/usr/bin/env node
// CLINED · Linearisasi (Fast Web View) seluruh PDF textbook & preview di storage/textbooks/
// Memungkinkan halaman 1 terbuka <1 detik via HTTP 206 Range tanpa menunggu file besar selesai.
import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tryLinearizePdf } from '../lib/pdf-linearize.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const storageDir = resolve(process.env.TEXTBOOK_STORAGE_DIR || join(ROOT, 'storage', 'textbooks'));
const targetDirs = [storageDir, join(storageDir, 'previews')];

async function run() {
  let linearized = 0;
  let already = 0;
  let skippedNoQpdf = false;
  let errors = 0;

  for (const dir of targetDirs) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (!ent.isFile() || !ent.name.toLowerCase().endsWith('.pdf')) continue;
      const fullPath = join(dir, ent.name);
      const res = await tryLinearizePdf(fullPath);
      if (res.linearized) {
        linearized++;
        const mb = (res.size / (1024 * 1024)).toFixed(2);
        console.log(`    ✓ Linearized ${ent.name} (${mb} MB)`);
      } else if (res.alreadyLinearized) {
        already++;
      } else if (res.skipped === 'no_qpdf') {
        skippedNoQpdf = true;
        break;
      } else {
        errors++;
      }
    }
    if (skippedNoQpdf) break;
  }

  if (skippedNoQpdf) {
    console.log('    ℹ️  qpdf belum terpasang — lewati linearisasi PDF (pasang dengan: apt-get install -y qpdf).');
  } else {
    console.log(`    ✓ Optimasi Fast Web View PDF selesai: ${linearized} dioptimalkan, ${already} sudah optimal${errors ? `, ${errors} dilewati` : ''}.`);
  }
}

run().catch(err => {
  console.warn('    ⚠️  Optimasi PDF dilewati:', err?.message || err);
});
