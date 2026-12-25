#!/usr/bin/env node
/**
 * CLINED goes to CoAss — Daily Local Maintenance Cron (00:00 WIB)
 * 1. Auto-archive stase_rooms & handover_notes when end_date < CURRENT_DATE (Read-Only, ZERO auto-delete).
 * 2. Auto-expire referat_access_requests when expires_at <= NOW().
 * 3. Permanent Trash cleanup ONLY for rows manually soft-deleted > 30 days ago.
 */
import { unlink } from 'node:fs/promises';
import { getPool } from '../lib/http.mjs';

export async function runCoassMaintenance(pool = getPool()) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Auto-archive rooms whose end_date has passed (data stays intact & readable)
    const archRooms = await client.query(
      `UPDATE stase_rooms
          SET status = 'archived'
        WHERE status = 'active' AND end_date IS NOT NULL AND end_date < CURRENT_DATE
        RETURNING id`
    );

    const archHandover = await client.query(
      `UPDATE handover_notes h
          SET status = 'archived', updated_at = NOW()
         FROM stase_rooms r
        WHERE h.room_id = r.id
          AND r.status = 'archived'
          AND h.status <> 'archived'
          AND h.deleted_at IS NULL`
    );

    // 2. Auto-expire referat group access requests past expires_at
    const expRef = await client.query(
      `UPDATE referat_access_requests
          SET status = 'expired', updated_at = NOW()
        WHERE status = 'approved' AND expires_at IS NOT NULL AND expires_at <= NOW()`
    );

    // 3. Purge ONLY manually soft-deleted Trash rows older than 30 days
    const purgedSkdi = await client.query(
      `DELETE FROM skdi_logs WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL '30 days'`
    );
    const purgedHandover = await client.query(
      `DELETE FROM handover_notes WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL '30 days'`
    );
    const purgedAppraise = await client.query(
      `DELETE FROM appraise_notes WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL '30 days'`
    );
    const purgedReferats = await client.query(
      `DELETE FROM referat_files WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL '30 days' RETURNING storage_path`
    );

    await client.query('COMMIT');

    for (const row of purgedReferats.rows) {
      if (row.storage_path) {
        try { await unlink(row.storage_path); } catch {}
      }
    }

    return {
      archivedRooms: archRooms.rowCount || 0,
      archivedHandovers: archHandover.rowCount || 0,
      expiredReferatAccess: expRef.rowCount || 0,
      purgedTrash: {
        skdi: purgedSkdi.rowCount || 0,
        handover: purgedHandover.rowCount || 0,
        appraise: purgedAppraise.rowCount || 0,
        referat: purgedReferats.rowCount || 0
      }
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('coass-cron.mjs')) {
  runCoassMaintenance()
    .then(res => {
      console.log('[CLINED Co-Ass Cron]', new Date().toISOString(), JSON.stringify(res));
      process.exit(0);
    })
    .catch(err => {
      console.error('[CLINED Co-Ass Cron ERROR]', err?.message || err);
      process.exit(1);
    });
}
