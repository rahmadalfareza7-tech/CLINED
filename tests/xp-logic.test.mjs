import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanEvents, applyCap, MAX_EVENT, DAILY_CAP, BLOCK_ALIASES, BLOCK_PATTERNS, canonicalizeBlock, inferBlockFromRefPattern, isNonBlockXpEvent } from '../lib/xp-logic.mjs';

test('cleanEvents: jenis tak dikenal jadi other, jumlah dipotong, sampah/userbank/rnd dibuang', () => {
  const r = cleanEvents([
    { kind: 'quiz', ref: 'a', amount: 20 },
    { kind: 'x', ref: 'b', amount: 9999 },
    { ref: '', amount: 5 },
    { kind: 'quiz', ref: 'c', amount: -1 },
    null,
    { kind: 'upi', ref: 'd', amount: '7' },
    { kind: 'userbank', ref: 'ub:1', amount: 20 },
    { kind: 'quiz', ref: 'rnd:abc123', amount: 30 }
  ]);
  assert.deepEqual(r.map(e => [e.kind, e.ref, e.amount]), [['quiz', 'a', 20], ['other', 'b', MAX_EVENT], ['upi', 'd', 7]]);
  const b = cleanEvents([{ kind: 'materi', ref: 'q1', amount: 20, block: 'Blok Endokrin' }]);
  assert.equal(b[0].block, 'ENDOKRIN');
  // Mini-game quest events must NOT carry a block tag into per-block leaderboards
  const q = cleanEvents([{ kind: 'quest', ref: 'bl:abc', amount: 15, block: 'KEDKEL' }]);
  assert.equal(q[0].block, undefined);
  assert.deepEqual(cleanEvents('x'), []);
});

test('applyCap memotong sesuai sisa kuota harian', () => {
  assert.deepEqual(applyCap([{ kind: 'quiz', ref: 'a', amount: 50 }, { kind: 'quiz', ref: 'b', amount: 50 }], DAILY_CAP - 60).map(e => e.amount), [50, 10]);
  assert.deepEqual(applyCap([{ kind: 'quiz', ref: 'a', amount: 5 }], DAILY_CAP), []);
});

test('per-block leaderboard covers all 20 official UI blocks and infers real refs accurately', () => {
  const appHtml = fs.readFileSync(new URL('../app.html', import.meta.url), 'utf8');
  const selectMatch = appHtml.match(/<select id="leaderboardBlockSelect"[\s\S]*?<\/select>/);
  assert.ok(selectMatch, 'leaderboardBlockSelect must exist in app.html');
  const uiBlocks = [...selectMatch[0].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
  assert.equal(uiBlocks.length, 20, 'All 20 official blocks must exist in leaderboard dropdown');

  for (const blk of uiBlocks) {
    assert.ok(BLOCK_ALIASES[blk], `BLOCK_ALIASES missing ${blk}`);
    assert.ok(BLOCK_PATTERNS[blk]?.length > 0, `BLOCK_PATTERNS missing ${blk}`);
    assert.equal(canonicalizeBlock(blk), blk);
  }

  // Known aliases & real production refs
  assert.equal(canonicalizeBlock('Blok Multisistem'), 'MULSIS');
  assert.equal(canonicalizeBlock('Kedokteran Keluarga'), 'KEDKEL');
  assert.equal(canonicalizeBlock('PancaIndra'), 'PANCA INDRA');
  assert.equal(inferBlockFromRefPattern('TryOutUABKedKom-108'), 'KEDKOM');
  assert.equal(inferBlockFromRefPattern('Bank Soal Mulsis-006'), 'MULSIS');
  assert.equal(inferBlockFromRefPattern('UTAP 1 Mulsis Mudah-002'), 'MULSIS');
  assert.equal(inferBlockFromRefPattern('multisistem-2026-001'), 'MULSIS');
  assert.equal(inferBlockFromRefPattern('pgk-g5-004'), 'MULSIS');
  assert.equal(inferBlockFromRefPattern('sirosis-hepatis-001'), 'MULSIS');
  assert.equal(inferBlockFromRefPattern('mat:kedkel-2026-mat-01:kedokteran-keluarga-2026-063'), 'KEDKEL');
  assert.equal(inferBlockFromRefPattern('farmako:lp:1:0:abc'), 'KEDKEL');
  assert.equal(inferBlockFromRefPattern('bl:06be471c-56ec'), '');
  assert.equal(isNonBlockXpEvent('quest', 'igd2:case:gen-anafilaksis'), true);
});
