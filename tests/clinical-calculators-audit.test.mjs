import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadBrowserScript(relPath, extraWindow = {}) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const win = {
    addEventListener() {},
    requestAnimationFrame: fn => fn(),
    ...extraWindow
  };
  const doc = {
    readyState: 'complete',
    addEventListener() {},
    getElementById: () => null,
    querySelector: () => null,
    createElement: () => ({ addEventListener() {}, setAttribute() {}, style: {} }),
    body: { appendChild() {} }
  };
  const ctx = vm.createContext({
    window: win,
    document: doc,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: {},
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    JSON,
    console
  });
  vm.runInContext(code, ctx, { filename: relPath });
  return win;
}

function makeFd(obj) {
  return {
    get(k) { return Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : null; }
  };
}

test('MedCalc clinical audit: Adrogue-Madias hyponatremia, ATLS 10th GCS 13=Mild, adult max dose cap, pediatric eGFR warning', () => {
  const win = loadBrowserScript('js/med-calc.js');
  const mc = win.CLINED_MEDCALC;
  assert.ok(mc);

  // 1. Adrogue-Madias: Na 122 -> 130 (delta 8), BB 60 kg, male TBW 0.6 (36 L)
  // 1 L NaCl 3% (513) raises (513 - 122) / 37 = 10.5676 mEq/L -> 8 / 10.5676 * 1000 = 757 mL
  // 1 L NaCl 0.9% (154) raises (154 - 122) / 37 = 0.8649 mEq/L -> 8 / 0.8649 * 1000 = 9250 mL
  Object.assign(mc.state.lytes, { naCur: 122, naTarg: 130, bb: 60, tbwFactor: '0.6' });
  const lyM = mc.calcLytes();
  assert.ok(Math.abs(lyM.mlNaCl3 - 757) < 3, `Expected ~757 mL NaCl 3%, got ${lyM.mlNaCl3}`);
  assert.ok(Math.abs(lyM.mlNaCl09 - 9250) < 15, `Expected ~9250 mL NaCl 0.9%, got ${lyM.mlNaCl09}`);
  assert.equal(lyM.odsRisk, false);

  // Female TBW 0.5 (30 L) uses strictly smaller volume than male & triggers ODS alert when delta > 8
  Object.assign(mc.state.lytes, { naCur: 118, naTarg: 128, bb: 60, tbwFactor: '0.5' });
  const lyF = mc.calcLytes();
  assert.equal(lyF.tbw, 30);
  assert.equal(lyF.odsRisk, true);

  // 2. ATLS 10th Ed GCS: 13 is Mild TBI (13-15), 12 is Moderate (9-12), 8 is Severe (3-8)
  Object.assign(mc.state.scores, { gcsE: 4, gcsV: 4, gcsM: 5 }); // GCS 13
  assert.match(mc.calcScores().gcsCat, /Ringan \(GCS 13–15/);
  Object.assign(mc.state.scores, { gcsE: 3, gcsV: 4, gcsM: 5 }); // GCS 12
  assert.match(mc.calcScores().gcsCat, /Sedang \(GCS 9–12/);
  Object.assign(mc.state.scores, { gcsE: 2, gcsV: 2, gcsM: 4 }); // GCS 8
  assert.match(mc.calcScores().gcsCat, /Berat \(GCS 3–8/);

  // 3. Pediatric dose adult max cap: 100 kg teen on Paracetamol 12.5 mg/kg × 4/day must cap at 1000 mg/dose & 4000 mg/day
  Object.assign(mc.state.peds, { bb: 100, mgKg: 12.5, basis: 'per_dose', freq: 4, maxSingleMg: 1000, maxDailyMg: 4000 });
  const pedCapped = mc.calcPeds();
  assert.equal(pedCapped.singleMg, 1000);
  assert.equal(pedCapped.dailyMg, 4000);
  assert.ok(pedCapped.cappedNote.length > 0);

  // 4. Pediatric age (<18) triggers Schwartz warning in CKD-EPI / Cockcroft-Gault
  Object.assign(mc.state.renal, { cr: 0.7, age: 10, bb: 32, sex: 'M' });
  const renPed = mc.calcRenal();
  assert.equal(renPed.isPed, true);
  assert.match(renPed.pedWarn, /Bedside Schwartz/);
});

test('Co-Ass Calculators audit: CHA2DS2-VA age mutual exclusivity (max 8) & IDAI Waterlow Height-Age', () => {
  const win = loadBrowserScript('js/coass-calculators.js');
  const calc = win.CLINED_COASS_CALCS;
  assert.ok(calc);

  // 1. Even if both a75 and a65 are somehow true, CHA2DS2-VA must cap age at +2 and total at 8/8
  const cha = calc.calcCha2ds2Va({ c: true, h: true, a75: true, d: true, s: true, v: true, a65: true });
  assert.equal(cha.pts, 8);

  // 2. IDAI Waterlow >5y uses Height-Age on CDC P50 & produces Waterlow category
  const g = calc.calcGrowth({ standard: 'CDC', sex: 'M', ageMonths: 120, weightKg: 32, heightCm: 138.8 });
  assert.ok(g.heightAgeMo !== null && Math.abs(g.heightAgeMo - 120) < 0.5);
  assert.ok(Math.abs(g.idealWeight - 32.0) < 0.5);
  assert.match(g.waterlowStatus, /Gizi Baik/);
});

test('Co-Ass Bedside audit: KCl CVC conc alert, NEWS2 Scale 2 & Red Score, full NIHSS 0-42, AGD Winter guard, 0-bag transfusion & R-Factor ULN', () => {
  const win = loadBrowserScript('js/coass-bedside.js');
  const bed = win.CLINED_COASS_BEDSIDE;
  assert.ok(bed);

  // 1. KCl 25 mEq / 50 mL at 5 mEq/hr (<=10 mEq/hr, but 500 mEq/L > 40 mEq/L) MUST warn CVC!
  bed.handleSubmit('bed-pump-calc', makeFd({ weightKg: '60', doseVal: '5', amt: '25', totalMl: '50', doseUnit: 'meq_hr', amtUnit: 'mEq' }), () => {});
  const pumpHtml = bed.renderSyringePumpTab();
  assert.match(pumpHtml, /WAJIB Vena Sentral \(CVC\)/);
  assert.match(pumpHtml, /500 mEq\/L/);

  // 2. NEWS2 Red Score (single parameter = 3 with total = 3 < 5) triggers Low-Medium escalation
  bed.handleSubmit('bed-score-news2', makeFd({ rr: '16', spo2: '98', spo2Scale: '1', sbp: '88', hr: '80', temp: '37.0', avpu: '0' }), () => {});
  let scoreHtml = bed.renderAdvancedScoresTab();
  assert.match(scoreHtml, /Skor NEWS2 \(Skala 1\): 3/);
  assert.match(scoreHtml, /Red Score/);

  // NEWS2 Scale 2 (COPD): SpO2 90% on room air scores 0, SpO2 97% on O2 scores +3 (plus +2 for O2 = 5)
  bed.handleSubmit('bed-score-news2', makeFd({ rr: '16', spo2: '90', spo2Scale: '2', sbp: '120', hr: '80', temp: '37.0', avpu: '0' }), () => {});
  scoreHtml = bed.renderAdvancedScoresTab();
  assert.match(scoreHtml, /Skor NEWS2 \(Skala 2 PPOK\): 0/);

  // 3. Full NIHSS 15 sub-items sums to 42/42 max
  bed.handleSubmit('bed-score-nihss', makeFd({
    loc: '3', locQ: '2', locC: '2', gaze: '2', vis: '3', face: '3',
    armL: '4', armR: '4', legL: '4', legR: '4', ataxia: '2', sens: '2', lang: '3', dys: '2', neglect: '2'
  }), () => {});
  scoreHtml = bed.renderAdvancedScoresTab();
  assert.match(scoreHtml, /NIHSS Penuh: 42 \/ 42/);

  // 4. Transfusion when Hb already >= target returns 0 mL (0 kantong)
  bed.handleSubmit('bed-transfuse-calc', makeFd({ prod: 'prc', kg: '60', hbNow: '11.0', hbTarget: '10.0', be: '-10', neoDay: '1', neoKg: '3.0' }), () => {});
  const tfHtml = bed.renderTransfuseTab();
  assert.match(tfHtml, /0 mL \(0 kantong\)/);
  assert.match(tfHtml, /pH &lt;7,0/);

  // 5. AGD Respiratory Alkalosis (pH 7.50, PaCO2 25, HCO3 19) MUST NOT run Winter's Formula!
  bed.handleSubmit('bed-lab-agd', makeFd({ ph: '7.50', paco2: '25', hco3: '19', na: '140', cl: '104', alb: '4.0' }), () => {});
  let labHtml = bed.renderLabInterpreterView();
  assert.doesNotMatch(labHtml, /Rumus Winter/);
  assert.match(labHtml, /Kompensasi Alkalosis Respiratorik/);

  // AGD Metabolic Acidosis (pH 7.22, PaCO2 24, HCO3 10) MUST run Winter's Formula (expected 21-25)
  bed.handleSubmit('bed-lab-agd', makeFd({ ph: '7.22', paco2: '24', hco3: '10', na: '138', cl: '102', alb: '3.2' }), () => {});
  labHtml = bed.renderLabInterpreterView();
  assert.match(labHtml, /Rumus Winter \(Asidosis Metabolik\)/);
  assert.match(labHtml, /21\.0–25\.0/);

  // 6. R-Factor uses standard ULN ALT 40 / ALP 120: ALT 240, ALP 120 -> R = (240/40)/(120/120) = 6.00 (Hepatoseluler >=5)
  bed.handleSubmit('bed-lab-organs', makeFd({ ur: '40', cr: '1.0', age: '45', sex: 'M', ast: '160', alt: '240', alp: '120' }), () => {});
  labHtml = bed.renderLabInterpreterView();
  assert.match(labHtml, /R-Factor = <b>6\.00<\/b>/);
  assert.match(labHtml, /Pola Hepatoseluler/);
});
