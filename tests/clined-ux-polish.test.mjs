import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { mergeJsonKey } from '../lib/sync-merge.mjs';

const ROOT = new URL('..', import.meta.url);
const readRel = p => fs.readFileSync(new URL(p, ROOT), 'utf8');

test('Global Search (Ctrl+K) indexes BLOKs, Lab Values, and gates Co-Ass tools by access', () => {
  let coassAllowed = false;
  const win = {
    CLINED_COASS_ACCESS: { canAccess: () => coassAllowed },
    CLINED_EXAM_TOOLKIT: {
      LAB_DATA: [
        { name: 'Kalium (K+)', alias: 'potassium hipokalemia', conv: '3,5-5,0 mEq/L', si: '3,5-5,0 mmol/L', pop: 'dewasa' }
      ]
    },
    CLINED_COASS_RESEP_BUKU: {
      FORMULARY: [
        { id: 'cap', group: 'Respirasi', name: 'Pneumonia Komunitas (CAP)', skdi: '4A', kw: 'batuk demam amoksisilin', rx: [['Amoksisilin 500 mg', 'S 3 dd tab I', 'No. XV']] }
      ]
    }
  };
  const ctx = vm.createContext({ window: win, Math, Date, JSON, Object, Array, String, Number, Set, Map, console });
  vm.runInContext(readRel('js/global-search.js'), ctx);

  const gs = ctx.window.CLINED_GLOBAL_SEARCH;
  assert.ok(gs && typeof gs.searchAll === 'function');

  // Pre-Klinik user finds BLOK and Lab, does NOT see Co-Ass tools
  const labRes = gs.searchAll('kalium');
  assert.ok(labRes.some(r => r.cat === 'lab' && /Kalium/i.test(r.title)));

  const blokRes = gs.searchAll('kardiologi');
  assert.ok(blokRes.some(r => r.cat === 'blok' && /Kardiologi/i.test(r.title)));

  const coassBlocked = gs.searchAll('pneumonia', 'coass');
  assert.equal(coassBlocked.length, 0);

  // Co-Ass authorized user sees Co-Ass tools + 113 Resep SKDI 4A
  coassAllowed = true;
  const coassRes = gs.searchAll('pneumonia', 'coass');
  assert.ok(coassRes.some(r => r.id === 'rx_cap'));
  const dxRes = gs.searchAll('ekg', 'coass');
  assert.ok(dxRes.some(r => r.action?.view === 'dx-reader'));
});

test('UKMPPD Spaced Repetition schedules H+1 -> H+3 -> H+7 -> H+14 and merges cleanly across devices', () => {
  const store = {};
  const toasts = [];
  const win = {
    showToast: m => toasts.push(m),
    scrollTo: () => {}
  };
  const ctx = vm.createContext({
    window: win,
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }
    },
    Date, Math, JSON, Object, Array, String, Number, Set, Map, console
  });
  vm.runInContext(readRel('js/coass-learning.js'), ctx);
  const lrn = ctx.window.CLINED_COASS_LEARNING;
  assert.deepEqual([...lrn.SR_INTERVALS_DAYS], [1, 3, 7, 14]);

  // Wrong answer schedules H+1 (stage 0)
  const ok1 = lrn.recordUkAnswer('uk01', 0, 1);
  assert.equal(ok1, false);
  let prog = JSON.parse(store.clined_coass_ukmppd_prog_v1);
  assert.equal(prog.items.uk01.ok, false);
  assert.equal(prog.items.uk01.srStage, 0);
  assert.ok(prog.items.uk01.dueAt > Date.now() + 80_000_000);

  // Simulate due at H+1 -> becomes due -> correct answer advances to stage 1 (H+3)
  const dueNow = lrn.getDueUkmppdIds(prog.items.uk01.dueAt + 1000);
  assert.ok(dueNow.includes('uk01'));

  const ok2 = lrn.recordUkAnswer('uk01', 1, 1);
  assert.equal(ok2, true);
  prog = JSON.parse(store.clined_coass_ukmppd_prog_v1);
  assert.equal(prog.items.uk01.srStage, 1);
  assert.ok(prog.items.uk01.dueAt > Date.now() + 2 * 86_400_000);

  // Daily reminder fires once per day when exam is <= H-7
  const tomorrow = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  const rem = lrn.checkDailyReminders({
    coassRotations: [{ department: 'Ilmu Penyakit Dalam', status: 'active', exam_date: tomorrow }],
    clinicalPearls: []
  });
  assert.ok(rem && /Ilmu Penyakit Dalam/.test(rem.message));
  assert.equal(lrn.checkDailyReminders({ coassRotations: [{ department: 'Ilmu Penyakit Dalam', status: 'active', exam_date: tomorrow }] }), null, 'Reminder must not spam twice on the same day');

  // Cross-device CRDT sync preserves srStage & dueAt
  const merged = mergeJsonKey(
    'clined_coass_ukmppd_prog_v1',
    JSON.stringify({ items: { uk01: { ok: true, srStage: 2, dueAt: 1900000000000, at: 2000 } } }),
    JSON.stringify({ items: { uk01: { ok: false, srStage: 0, dueAt: 1800000000000, at: 1000 } } })
  );
  assert.ok(merged);
  const parsed = JSON.parse(merged.value);
  assert.equal(parsed.items.uk01.srStage, 2);
  assert.equal(parsed.items.uk01.dueAt, 1900000000000);
});

test('UX Polish wiring: Dark mode, Sticky Action Bars, Admin 4-group tabs, Smart Onboarding & Offline Cold-Start', () => {
  const coassCss = readRel('css/coass.css');
  const examCss = readRel('css/exam-toolkit.css');
  const insightsCss = readRel('css/insights.css');
  const cmJs = readRel('js/content-manager.js');
  const cmCss = readRel('css/content-ergonomic.css');
  const dxJs = readRel('js/coass-diagnostics.js');
  const sgJs = readRel('js/coass-status-gen.js');
  const obJs = readRel('js/onboarding.js');
  const swJs = readRel('sw.js');

  assert.equal((coassCss.match(/!important/gi) || []).length, 0, 'css/coass.css must keep 0 important overrides');
  assert.equal((examCss.match(/!important/gi) || []).length, 0, 'css/exam-toolkit.css must keep 0 important overrides');
  assert.match(coassCss, /\.coass-sticky-bar/);
  assert.match(coassCss, /:root\.dark \.coass-rx-pedi-box/);
  assert.match(insightsCss, /:root\.dark \.us-kpi-card/);
  assert.match(dxJs, /coass-sticky-bar/);
  assert.match(sgJs, /coass-sticky-bar/);
  assert.match(cmJs, /acm-group-bar/);
  assert.match(cmCss, /\.acm-group-btn/);
  assert.match(obJs, /renderFocusPicker/);
  assert.match(swJs, /WARM_COASS_OFFLINE/);
});
