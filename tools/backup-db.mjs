#!/usr/bin/env node
// CLINED · Backup otomatis PostgreSQL (.sql.gz) dengan rotasi lokal (default 7 hari) + sinkronisasi ke Google Drive (rclone / OAuth2).
// Nol dependensi eksternal — hanya Node built-in + pg_dump (+ rclone opsional untuk Google Drive).
import { createWriteStream } from 'node:fs';
import { mkdir, readdir, readFile, rename, stat, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile } from 'node:child_process';
import { createGzip } from 'node:zlib';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function loadEnvFile(envPath = join(ROOT, '.env'), targetEnv = process.env) {
  try {
    const raw = await readFile(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || targetEnv[m[1]]) continue;
      targetEnv[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {}
}

export function formatBackupTimestamp(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`;
}

export function buildBackupFilename(prefix = 'clined-db', date = new Date()) {
  return `${prefix}-${formatBackupTimestamp(date)}.sql.gz`;
}

/**
 * Hapus file backup lokal yang lebih tua dari retentionDays (tetap pertahankan minimal keepMin file terbaru).
 */
export async function pruneLocalBackups(backupDir, { retentionDays = 7, keepMin = 3, prefix = 'clined-db-', nowMs = Date.now() } = {}) {
  const entries = await readdir(backupDir).catch(() => []);
  const files = [];
  for (const name of entries) {
    if (!name.startsWith(prefix) || !name.endsWith('.sql.gz')) continue;
    const fullPath = join(backupDir, name);
    try {
      const st = await stat(fullPath);
      if (st.isFile()) files.push({ name, fullPath, mtimeMs: st.mtimeMs });
    } catch {}
  }
  files.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const cutoffMs = nowMs - Math.max(1, Number(retentionDays) || 7) * 86_400_000;
  const removed = [];
  for (let i = 0; i < files.length; i++) {
    if (i < keepMin) continue;
    if (files[i].mtimeMs < cutoffMs) {
      await unlink(files[i].fullPath).catch(() => {});
      removed.push(files[i].name);
    }
  }
  return { kept: files.length - removed.length, removed };
}

/**
 * Dump PostgreSQL terkompresi gzip secara atomik (.tmp -> .sql.gz).
 */
export async function runPgDumpGzip({ databaseUrl, outFile, pgDumpBin = 'pg_dump' }) {
  if (!databaseUrl) throw new Error('DATABASE_URL belum diatur.');
  const tmpFile = `${outFile}.tmp`;
  await new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(pgDumpBin, ['--no-owner', '--no-privileges', '--clean', '--if-exists', databaseUrl], {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const gzip = createGzip({ level: 9 });
    const out = createWriteStream(tmpFile);
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk.toString('utf8'); });
    child.on('error', err => rejectPromise(new Error(`Gagal menjalankan ${pgDumpBin}: ${err.message}`)));
    out.on('error', err => rejectPromise(err));
    gzip.on('error', err => rejectPromise(err));

    child.stdout.pipe(gzip).pipe(out);

    let exitCode = null;
    let streamDone = false;
    const maybeFinish = () => {
      if (exitCode === null || !streamDone) return;
      if (exitCode !== 0) rejectPromise(new Error(`pg_dump gagal (exit ${exitCode}): ${stderr.trim() || 'tanpa pesan'}`));
      else resolvePromise();
    };
    child.on('close', code => { exitCode = code; maybeFinish(); });
    out.on('finish', () => { streamDone = true; maybeFinish(); });
  });

  const st = await stat(tmpFile);
  if (st.size < 24) {
    await unlink(tmpFile).catch(() => {});
    throw new Error('Hasil pg_dump kosong atau terlalu kecil.');
  }
  await rename(tmpFile, outFile);
  return { outFile, bytes: st.size };
}

/**
 * Unggah file backup ke Google Drive via rclone (remote default: gdrive:CLINED-Backups)
 * atau via OAuth2 Refresh Token Google Drive REST API bila dikonfigurasi di .env.
 */
export async function uploadToGoogleDrive(filePath, filename, env = process.env, { execImpl = execFileAsync, fetchImpl = fetch } = {}) {
  const remote = String(env.BACKUP_GDRIVE_REMOTE || 'gdrive:CLINED-Backups').trim();
  const remoteRetentionDays = Math.max(1, Number(env.BACKUP_GDRIVE_RETENTION_DAYS || 14));

  // Jalur 1: OAuth2 Refresh Token langsung ke Google Drive API v3 (tanpa rclone)
  if (env.BACKUP_GDRIVE_CLIENT_ID && env.BACKUP_GDRIVE_CLIENT_SECRET && env.BACKUP_GDRIVE_REFRESH_TOKEN) {
    const tokenRes = await fetchImpl('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.BACKUP_GDRIVE_CLIENT_ID,
        client_secret: env.BACKUP_GDRIVE_CLIENT_SECRET,
        refresh_token: env.BACKUP_GDRIVE_REFRESH_TOKEN,
        grant_type: 'refresh_token'
      })
    });
    if (!tokenRes.ok) throw new Error(`Gagal refresh token Google Drive (HTTP ${tokenRes.status}).`);
    const { access_token: accessToken } = await tokenRes.json();
    if (!accessToken) throw new Error('Access token Google Drive kosong.');

    const fileBuf = await readFile(filePath);
    const meta = {
      name: filename,
      ...(env.BACKUP_GDRIVE_FOLDER_ID ? { parents: [env.BACKUP_GDRIVE_FOLDER_ID] } : {})
    };
    const boundary = `clined_bkp_${Date.now()}`;
    const part1 = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
      `--${boundary}\r\nContent-Type: application/gzip\r\n\r\n`
    );
    const part2 = Buffer.from(`\r\n--${boundary}--`);
    const body = Buffer.concat([part1, fileBuf, part2]);
    const upRes = await fetchImpl('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body
    });
    if (!upRes.ok) throw new Error(`Upload Google Drive gagal (HTTP ${upRes.status}).`);
    const created = await upRes.json();
    return { uploaded: true, method: 'gdrive_api', id: created.id || '', remote: meta.parents?.[0] || 'root' };
  }

  // Jalur 2: rclone (standar VPS Ubuntu — 1x setup `rclone config` dengan nama remote `gdrive`)
  const remoteName = remote.split(':')[0] + ':';
  try {
    const { stdout } = await execImpl('rclone', ['listremotes'], { timeout: 10_000 });
    const remotes = String(stdout || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!remotes.includes(remoteName)) {
      return { uploaded: false, skipped: `remote_not_configured:${remoteName}` };
    }
    await execImpl('rclone', ['copy', filePath, remote, '--no-traverse'], { timeout: 180_000 });
    await execImpl('rclone', ['delete', remote, '--min-age', `${remoteRetentionDays}d`, '--include', 'clined-db-*.sql.gz'], { timeout: 60_000 }).catch(() => {});
    return { uploaded: true, method: 'rclone', remote };
  } catch (err) {
    if (err?.code === 'ENOENT') return { uploaded: false, skipped: 'no_rclone' };
    throw err;
  }
}

async function main() {
  await loadEnvFile();
  const dryRun = process.argv.includes('--dry-run');
  const backupDir = resolve(process.env.BACKUP_DIR || join(ROOT, 'storage', 'backups'));
  const retentionDays = Math.max(1, Number(process.env.BACKUP_RETENTION_DAYS || 7));
  await mkdir(backupDir, { recursive: true });

  const filename = buildBackupFilename('clined-db');
  const outFile = join(backupDir, filename);

  if (dryRun) {
    console.log(`[dry-run] Target backup: ${outFile} (retensi lokal ${retentionDays} hari, remote=${process.env.BACKUP_GDRIVE_REMOTE || 'gdrive:CLINED-Backups'})`);
    return;
  }

  const dumped = await runPgDumpGzip({ databaseUrl: process.env.DATABASE_URL, outFile });
  const kb = (dumped.bytes / 1024).toFixed(1);
  console.log(`✓ Backup DB tersimpan: ${outFile} (${kb} KB)`);

  const pruned = await pruneLocalBackups(backupDir, { retentionDays });
  if (pruned.removed.length) {
    console.log(`✓ Rotasi lokal (${retentionDays} hari): hapus ${pruned.removed.length} file lama, simpan ${pruned.kept} file.`);
  }

  try {
    const up = await uploadToGoogleDrive(outFile, filename);
    if (up.uploaded) {
      console.log(`✓ Terunggah ke Google Drive (${up.method} -> ${up.remote}).`);
    } else {
      console.log(`ℹ️  Upload Google Drive dilewati (${up.skipped}). Jalankan 'rclone config' (nama remote: gdrive) agar otomatis sync ke Drive.`);
    }
  } catch (err) {
    console.error(`⚠️  Backup lokal aman, tetapi upload Google Drive gagal: ${err.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => {
    console.error(`✗ Backup DB gagal: ${err.message}`);
    process.exit(1);
  });
}
