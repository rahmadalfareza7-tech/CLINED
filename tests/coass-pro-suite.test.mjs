import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadScripts(relPaths) {
  const store = new Map();
  const win = {
    addEventListener() {},
    requestAnimationFrame: fn => fn(),
    showToast() {},
    CLINED_ONLINE_SYNC: { schedulePush() {} }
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
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: k => { store.delete(k); }
    },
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
  for (const rel of relPaths) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return { win, store };
}

function makeFd(obj) {
  return { get: k => (Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : null) };
}

test('Co-Ass Pro Suite #1, #2, #4: Fluid Balance/IWL, IV Y-Site, Visite Script & 36 SKDI Skills + Tool Sizes', () => {
  const { win } = loadScripts(['js/coass-ward-tools.js']);
  const ward = win.CLINED_COASS_WARD;
  assert.ok(ward);

  // #1 Fluid Balance & IWL + Oliguria detection
  // Adult 60 kg, 37.0 C -> IWL = 15 * 60 = 900 mL/24h. Urine 500 mL / (60 * 24) = 0.35 mL/kg/h (Oliguria < 0.5)
  const bal = ward.calcFluidBalance({ ageType: 'adult', weightKg: 60, tempC: 37.0, inIv: 1500, inOral: 500, outUrine: 500, outDrain: 0, hours: 24 });
  assert.equal(bal.iwlPeriod, 900);
  assert.equal(bal.balance, 600);
  assert.equal(bal.diuresis, 0.35);
  assert.equal(bal.diuresisTone, 'red');
  assert.match(bal.diuresisStatus, /OLIGURIA/);

  // Pediatric IWL (age 5, 20 kg): (30 - 5) * 20 = 500 mL; fever 38.5 (+1.0 C above 37.5) -> +12% = 560 mL
  const balPed = ward.calcFluidBalance({ ageType: 'pedi', weightKg: 20, ageYears: 5, tempC: 38.5, inIv: 1000, inOral: 200, outUrine: 600, hours: 24 });
  assert.equal(balPed.iwlPeriod, 560);
  assert.equal(balPed.diuresis, 1.25);
  assert.equal(balPed.diuresisTone, 'green');

  // #2 IV Drugs & Y-Site Checker
  assert.ok(ward.IV_DRUGS.length >= 24);
  const yCeftriCa = ward.checkYSite('ceftri', 'cagluc');
  assert.equal(yCeftriCa.tone, 'red');
  assert.match(yCeftriCa.sev, /INKOMPATIBEL FATAL/);
  const yPhenyAny = ward.checkYSite('pheny', 'omep');
  assert.equal(yPhenyAny.tone, 'red');

  // #4 SKDI Skills & Tool Sizes
  assert.ok(ward.SKDI_SKILLS.length >= 36);
  const skillsHtml = ward.renderSkillsLogView();
  assert.match(skillsHtml, /Logbook Prosedur/);
  ward.handleAction('skill-step', { dataset: { id: 'sk_hecting', field: 'mandiri', delta: '1' } }, () => {});
  const updatedHtml = ward.renderSkillsLogView();
  assert.match(updatedHtml, /1\/36 Pernah Mandiri/);

  // Visite view & script generation
  const visiteHtml = ward.renderWardVisiteView();
  assert.match(visiteHtml, /SKRIP VISITE DPJP/);
});

test('Co-Ass Pro Suite #5 & #7: 24 Visual Spot-Diagnosis Cases + UKMPPD Study Planner H-90', () => {
  const { win, store } = loadScripts(['js/coass-visual-planner.js']);
  const vp = win.CLINED_COASS_VP;
  assert.ok(vp);

  // #5 Visual Spot-Diagnosis Atlas (24 cases across Kulit, Mata, THT-KL, Mikroskopi PK)
  assert.equal(vp.SPOT_CASES.length, 24);
  const depts = new Set(vp.SPOT_CASES.map(c => c.dept));
  assert.ok(depts.has('Kulit') && depts.has('Mata') && depts.has('THT-KL') && depts.has('Mikroskopi PK'));
  const atlasHtml = vp.renderSpotAtlasView();
  assert.match(atlasHtml, /<svg class="coass-spot-svg"/);

  // Quiz answer marks mastery and increments score
  vp.handleAction('spot-mode', { dataset: { mode: 'quiz' } }, () => {});
  vp.handleAction('spot-answer', { dataset: { opt: vp.SPOT_CASES[0].dx } }, () => {});
  const spotSaved = JSON.parse(store.get('clined_coass_spot_v1'));
  assert.equal(spotSaved.quizCorrect, 1);
  assert.equal(spotSaved.mastered[vp.SPOT_CASES[0].id], true);

  // #7 UKMPPD Study Planner reads actual UKMPPD progress and ranks weakest dept first
  store.set('clined_coass_ukmppd_prog_v1', JSON.stringify({
    answered: {
      q1: { dept: 'Neurologi', correct: false },
      q2: { dept: 'Neurologi', correct: false },
      q3: { dept: 'Ilmu Penyakit Dalam', correct: true },
      q4: { dept: 'Ilmu Penyakit Dalam', correct: true }
    }
  }));
  const readiness = vp.computeUkmppdReadiness({
    examDate: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
    hoursPerDay: 4,
    questionsPerDay: 50,
    focusMode: 'both'
  });
  assert.equal(readiness.cbtAcc, 50);
  assert.equal(readiness.ranked[0].dept, 'Neurologi');
  assert.equal(readiness.schedule.length, 7);
  assert.match(readiness.phase.name, /Fase Intensif/);
});

test('Co-Ass Pro Suite #6: IDAI 2024 Catch-Up, Wells DVT, PERC Rule, MELD-Na & Glasgow-Blatchford Score', () => {
  const { win } = loadScripts(['js/coass-calculators.js', 'js/coass-bedside.js']);
  const calc = win.CLINED_COASS_CALCS;
  const bed = win.CLINED_COASS_BEDSIDE;

  // 1. IDAI 2024 Catch-Up: 14-month child who only got HB0 & Polio -> BCG needs Mantoux, Rotavirus expired (>8m), PCV catch-up 2 doses
  const idai = calc.calcIdaiCatchUp({ ageMonths: 14, done: { hb0: true, polio: true } });
  const bcgCatch = idai.catchUp.find(v => v.id === 'bcg');
  assert.ok(bcgCatch && /Mantoux/.test(bcgCatch.advice));
  const rotaExp = idai.expired.find(v => v.id === 'rota');
  assert.ok(rotaExp);
  const pcvCatch = idai.catchUp.find(v => v.id === 'pcv');
  assert.ok(pcvCatch && /2 dosis/.test(pcvCatch.advice));

  // 2. Wells DVT: 3 positive criteria - alternative dx (-2) = 1 (Unlikely)
  bed.handleSubmit('bed-score-wellsdvt', makeFd({ cancer: '1', leg: '1', calf: '1', alt: '-2' }), () => {});
  let html = bed.renderAdvancedScoresTab();
  assert.match(html, /Wells Score DVT: 1 poin/);
  assert.match(html, /DVT UNLIKELY/);

  // 3. PERC Rule: 0/8 negative rules out PE in low pretest probability
  bed.handleSubmit('bed-score-perc', makeFd({}), () => {});
  html = bed.renderAdvancedScoresTab();
  assert.match(html, /PERC NEGATIF \(0\/8\)/);

  // 4. MELD-Na: Bili 3.0, INR 1.8, Cr 2.0, Na 130
  // MELD = round(9.57*ln(2)+3.78*ln(3)+11.2*ln(1.8)+6.43) = round(6.633+4.153+6.583+6.43) = round(23.8) = 24
  // MELD-Na = round(24 + 1.32*7 - 0.033*24*7) = round(24 + 9.24 - 5.544) = round(27.696) = 28
  bed.handleSubmit('bed-score-meld', makeFd({ bili: '3.0', inr: '1.8', cr: '2.0', na: '130' }), () => {});
  html = bed.renderAdvancedScoresTab();
  assert.match(html, /MELD-Na Score: 28/);

  // 5. Glasgow-Blatchford Score: Urea 48 mg/dL (~8.0 mmol/L -> +3), Hb 9.5 M (+6), SBP 105 (+1), HR>=100 (+1), Melena (+1) = 12
  bed.handleSubmit('bed-score-gbs', makeFd({ ur: '48.1', hb: '9.5', sex: 'M', sbp: '105', hr100: '1', melena: '1' }), () => {});
  html = bed.renderAdvancedScoresTab();
  assert.match(html, /Glasgow-Blatchford Score \(UGIB\): 12 \/ 23/);
  assert.match(html, /RISIKO TINGGI/);
});

test('Rotation 19 Stase supports per-stase reset and reset-all on frontend & backend DELETE /rotations', () => {
  const { win } = loadScripts(['js/coass-learning.js']);
  const lrn = win.CLINED_COASS_LEARNING;
  const html = lrn.renderRoadmapView({
    coassRotations: [{ department: 'Ilmu Penyakit Dalam', status: 'completed', hospital_name: 'RSUP', reflection: 'Mantap' }]
  });
  assert.match(html, /data-coass-act="rot-reset-one" data-dept="Ilmu Penyakit Dalam"/);
  assert.match(html, /data-coass-act="rot-reset-all"/);
  const coassBackend = fs.readFileSync(path.join(ROOT, 'lib/coass.mjs'), 'utf8');
  assert.match(coassBackend, /subPath === '\/rotations' && method === 'DELETE'/);
});

test('ECG Mastery Guide covers 8 chapters (incl. Ganong/Harrison electrophysiology), 12-lead hospital sheet, 12 Sinus/Asinus rhythms, 24 patterns, 18 drills, and medical art', () => {
  const { win, store } = loadScripts(['js/coass-ecg-guide.js']);
  const ecg = win.CLINED_COASS_ECG_GUIDE;
  assert.equal(ecg.CHAPTERS.length, 8);
  assert.equal(ecg.SINUS_RHYTHMS.length, 12);
  assert.equal(ecg.PATTERNS.length, 24);
  assert.equal(ecg.DRILL_QS.length, 18);

  // Verify Duolingo anatomical illustrations & every referenced ECG strip image physically exist on disk
  for (const rel of ['assets/ecg/ecg_anat_conduction.jpg', 'assets/ecg/ecg_anat_chest_leads.jpg', 'assets/ecg/ecg_anat_coronary.jpg']) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing ECG anatomical asset: ${rel}`);
  }
  for (const p of ecg.PATTERNS) {
    if (p.img) {
      const full = path.join(ROOT, p.img);
      assert.ok(fs.existsSync(full), `Missing ECG strip image: ${p.img}`);
    }
  }
  for (const q of ecg.DRILL_QS) {
    if (q.img) {
      const full = path.join(ROOT, q.img);
      assert.ok(fs.existsSync(full), `Missing ECG drill image: ${q.img}`);
    }
  }

  // 12-lead hospital printout contains all 12 leads + 10s rhythm strip + STEMI cases
  const sheetNormal = ecg.render12LeadSheetSvg('normal', 'all');
  for (const lead of ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'RHYTHM STRIP']) {
    assert.ok(sheetNormal.includes(lead), `12-lead sheet missing ${lead}`);
  }
  const sheetStemi = ecg.render12LeadSheetSvg('stemi_ant', 'anterior');
  assert.match(sheetStemi, /STEMI Anterior/);

  // Axis calculation accuracy (including -30 deg Lead II tie-breaker)
  assert.match(ecg.calcAxis('pos', 'pos', 'pos').label, /Normal/i);
  assert.match(ecg.calcAxis('pos', 'neg', 'pos').label, /Normal/i);
  assert.match(ecg.calcAxis('pos', 'neg', 'neg').label, /LAD|Left Axis/i);
  assert.match(ecg.calcAxis('neg', 'pos', 'pos').label, /RAD|Right Axis/i);
  assert.match(ecg.calcAxis('neg', 'neg', 'neg').label, /Ekstrem|Extreme/i);

  // Render & state persistence to clined_coass_ecg_mastery_v1 + Bab 2 Ganong/Harrison electrophysiology
  let html = ecg.renderView();
  assert.match(html, /Belajar Baca EKG dari Nol/);
  assert.match(html, /ecg_anat_conduction\.jpg/);
  ecg.handleAction('ecg-ch', { dataset: { id: 'ch2' } }, () => {});
  const epHtml = ecg.renderView();
  assert.match(epHtml, /Ganong/);
  assert.match(epHtml, /Harrison/);
  assert.match(epHtml, /Fast-Response/);
  assert.match(epHtml, /Slow-Response/);
  ecg.handleAction('ecg-ch-done', { dataset: { id: 'ch1' } }, () => {});
  const saved = JSON.parse(store.get('clined_coass_ecg_mastery_v1') || '{}');
  assert.equal(saved.chapters.ch1, true);

  // Switch through Sinus vs Asinus, 12-Lead/HR/Axis Lab, Atlas, and Drill tabs
  ecg.handleAction('ecg-tab', { dataset: { tab: 'sinus' } }, () => {});
  const sinusHtml = ecg.renderView();
  assert.match(sinusHtml, /Sinus Aritmia/);
  assert.match(sinusHtml, /Junctional Escape/);
  assert.match(sinusHtml, /Idioventricular/);
  ecg.handleAction('ecg-tab', { dataset: { tab: 'lab' } }, () => {});
  assert.match(ecg.renderView(), /1500 ÷/);
  assert.match(ecg.renderView(), /RHYTHM STRIP/);
  ecg.handleAction('ecg-tab', { dataset: { tab: 'atlas' } }, () => {});
  assert.match(ecg.renderView(), /ekg_pro_aflutter\.jpg/);
  ecg.handleAction('ecg-tab', { dataset: { tab: 'drill' } }, () => {});
  ecg.handleAction('ecg-drill-ans', { dataset: { idx: String(ecg.DRILL_QS[0].ans) } }, () => {});
  const savedAfterQuiz = JSON.parse(store.get('clined_coass_ecg_mastery_v1') || '{}');
  assert.equal(savedAfterQuiz.quizTotal, 1);
  assert.equal(savedAfterQuiz.quizCorrect, 1);
});
