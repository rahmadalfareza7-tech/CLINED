// CLINED · Fast Web View (PDF Linearization) helper via qpdf (zero npm dependencies, graceful fallback)
import { execFile } from 'node:child_process';
import { open, rename, stat, unlink } from 'node:fs/promises';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Periksa apakah file PDF sudah dalam format Linearized ("Fast Web View")
 * dengan membaca 1024 byte pertama (standar PDF ISO 32000 Annex F).
 */
export async function isPdfLinearized(filePath) {
  let fh = null;
  try {
    fh = await open(filePath, 'r');
    const buf = Buffer.alloc(1024);
    const { bytesRead } = await fh.read(buf, 0, 1024, 0);
    if (bytesRead < 16) return false;
    const head = buf.subarray(0, bytesRead).toString('latin1');
    return head.startsWith('%PDF-') && /\/Linearized\s+\d/.test(head);
  } catch {
    return false;
  } finally {
    if (fh) await fh.close().catch(() => {});
  }
}

/**
 * Linearisasi file PDF secara atomik menggunakan `qpdf --linearize` bila terpasang di server.
 * Jika `qpdf` tidak tersedia atau PDF sudah linearized, file asli tetap aman tanpa error.
 */
export async function tryLinearizePdf(filePath, { execFileImpl = execFileAsync, timeoutMs = 120_000 } = {}) {
  let origStat;
  try {
    origStat = await stat(filePath);
  } catch {
    return { linearized: false, skipped: 'missing', size: 0 };
  }

  if (await isPdfLinearized(filePath)) {
    return { linearized: false, alreadyLinearized: true, skipped: 'already_linearized', size: origStat.size };
  }

  const tmpOut = `${filePath}.lin.tmp`;
  try {
    await execFileImpl('qpdf', ['--linearize', filePath, tmpOut], { timeout: timeoutMs });
    const outStat = await stat(tmpOut);
    if (!outStat || outStat.size < 64) {
      await unlink(tmpOut).catch(() => {});
      return { linearized: false, skipped: 'invalid_output', size: origStat.size };
    }
    // Pastikan header hasil tetap PDF valid
    let fh = null;
    let validPdf = false;
    try {
      fh = await open(tmpOut, 'r');
      const hdr = Buffer.alloc(5);
      const { bytesRead } = await fh.read(hdr, 0, 5, 0);
      validPdf = bytesRead === 5 && hdr.toString('ascii') === '%PDF-';
    } finally {
      if (fh) await fh.close().catch(() => {});
    }
    if (!validPdf) {
      await unlink(tmpOut).catch(() => {});
      return { linearized: false, skipped: 'invalid_header', size: origStat.size };
    }
    await rename(tmpOut, filePath);
    return { linearized: true, size: outStat.size, prevSize: origStat.size };
  } catch (err) {
    await unlink(tmpOut).catch(() => {});
    const code = err?.code === 'ENOENT' ? 'no_qpdf' : 'qpdf_error';
    return { linearized: false, skipped: code, size: origStat.size };
  }
}
