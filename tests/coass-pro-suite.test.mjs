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
  assert.equal(readiness.ranked[0].dept, 'Ilmu Penyakit Saraf');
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

test('v433 Co-Ass Audit Fix: Planner dept isolation + real ukProg.items, shuffled Spot-Dx/ECG quizzes, in-place ECG slider, 34 IV drugs/57 Y-Site rules, pediatric IWL, safe copy & 14-source Global Search', () => {
  // 1. UKMPPD Planner reads REAL clined_coass_ukmppd_prog_v1.items AND never misroutes Ilmu Anak/Bedah/Mata into IPD!
  const { win: vpWin, store: vpStore } = loadScripts(['js/coass-skdi-2026.js', 'js/coass-visual-planner.js']);
  const vp = vpWin.CLINED_COASS_VP;
  vpStore.set('clined_coass_ukmppd_prog_v1', JSON.stringify({
    items: {
      q1: { ok: false, dept: 'Ilmu Kesehatan Anak' },
      q2: { ok: false, dept: 'Ilmu Kesehatan Anak' },
      q3: { ok: true, dept: 'Ilmu Penyakit Bedah' },
      q4: { ok: true, dept: 'Ilmu Kesehatan Mata' },
      q5: { ok: true, dept: 'Ilmu Penyakit Dalam' },
      q6: { ok: true, dept: 'Neurologi' },
      q7: { ok: true, dept: 'Dermatovenereologi' },
      q8: { ok: true, dept: 'Kardiologi' }
    }
  }));
  const readiness = vp.computeUkmppdReadiness({ examDate: '2027-03-01', hoursPerDay: 3, questionsPerDay: 40, focusMode: 'both' });
  assert.equal(readiness.totalDone, 8);
  assert.equal(readiness.totalRight, 6);
  const ipd = readiness.ranked.find(r => r.dept === 'Ilmu Penyakit Dalam');
  const anak = readiness.ranked.find(r => r.dept === 'Ilmu Kesehatan Anak');
  const bedah = readiness.ranked.find(r => r.dept === 'Ilmu Penyakit Bedah');
  const mata = readiness.ranked.find(r => r.dept === 'Ilmu Kesehatan Mata');
  const saraf = readiness.ranked.find(r => r.dept === 'Ilmu Penyakit Saraf');
  const kulit = readiness.ranked.find(r => r.dept === 'Ilmu Kesehatan Kulit dan Kelamin');
  const kardio = readiness.ranked.find(r => r.dept === 'Kardiologi');
  assert.equal(ipd.total, 1, 'IPD must only count IPD questions, not Ilmu Anak/Bedah/Mata!');
  assert.equal(anak.total, 2);
  assert.equal(anak.acc, 0);
  assert.equal(bedah.total, 1);
  assert.equal(mata.total, 1);
  assert.equal(saraf.total, 1, 'Neurologi alias must normalize to Ilmu Penyakit Saraf');
  assert.equal(kulit.total, 1, 'Dermatovenereologi alias must normalize to Ilmu Kesehatan Kulit dan Kelamin');
  assert.equal(kardio.total, 1, 'Kardiologi must map cleanly');
  assert.equal(readiness.ranked[0].dept, 'Ilmu Kesehatan Anak', 'Weakest stase (0% Anak) must rank #1');

  // 2. Spot-Dx deterministic shuffle distributes correct answers across A/B/C/D (never 24/24 at idx 0!)
  const spotPos = new Set(vp.SPOT_CASES.map(c => vp.getShuffledSpotOpts(c).indexOf(c.dx)));
  assert.ok(spotPos.size >= 3, `Spot-Dx correct positions must span multiple options, got: ${[...spotPos]}`);

  // 3. ECG Drill deterministic shuffle + in-place rrSmall slider (must NOT call rerender!)
  const { win: ecgWin } = loadScripts(['js/coass-ecg-guide.js']);
  const ecg = ecgWin.CLINED_COASS_ECG_GUIDE;
  const ecgPos = new Set(ecg.DRILL_QS.map(q => ecg.getShuffledDrillOpts(q).findIndex(x => x.origIdx === q.ans)));
  assert.ok(ecgPos.size >= 3, `ECG Drill correct positions must span multiple options, got: ${[...ecgPos]}`);
  let ecgRerenders = 0;
  const fakeBadge = { className: '', textContent: '' };
  const fakeDiag = { innerHTML: '' };
  const fakeLbl = { textContent: '' };
  const fakeRes = { innerHTML: '' };
  const fakeSlider = {
    dataset: { coassEcgInp: 'rrSmall' },
    value: '15',
    closest: () => ({
      querySelector: sel => sel.includes('badge') ? fakeBadge : (sel.includes('diagram') ? fakeDiag : (sel.includes('label') ? fakeLbl : fakeRes))
    })
  };
  ecg.handleInput(fakeSlider, () => { ecgRerenders += 1; });
  assert.equal(ecgRerenders, 0, 'Dragging rrSmall slider must patch DOM in-place without calling rerender()');
  assert.match(fakeBadge.textContent, /100 bpm/);
  assert.match(fakeLbl.textContent, /3 Kotak Besar \(15 Kotak Kecil\)/);

  // 4. Ward Tools: 34 IV drugs, 57 Y-Site rules (including ICU vasopressors & Meylon), pediatric ageYears parsing, log edit/del & Skills CSV/PDF export
  const { win: wardWin } = loadScripts(['js/coass-ward-tools.js']);
  const ward = wardWin.CLINED_COASS_WARD;
  assert.equal(ward.IV_DRUGS.length, 34);
  assert.ok(ward.YSITE_RULES.length >= 50);
  assert.equal(ward.checkYSite('nahco3', 'ne').tone, 'red');
  assert.equal(ward.checkYSite('furo', 'mida').tone, 'red');
  assert.equal(ward.checkYSite('ceftri', 'genta').tone, 'red');
  assert.equal(ward.checkYSite('ne', 'dobu').tone, 'green');
  assert.ok(ward.parseAgeYears('8 bln / L', true) < 1, 'Pediatric age in months must parse to fractional years');
  assert.equal(ward.parseAgeYears('12 th / P', true), 12);
  const wardHtml = ward.renderWardVisiteView();
  assert.match(wardHtml, /data-coass-act="ward-edit-log"/);
  assert.match(wardHtml, /data-coass-act="ward-del-log"/);
  assert.match(wardHtml, /wa\.me\/\?text=/);
  const skillsHtml = ward.renderSkillsLogView();
  assert.match(skillsHtml, /data-coass-act="skills-export-csv"/);
  assert.match(skillsHtml, /data-coass-act="skills-print"/);

  // 5. Global Search 14 sources, iOS-safe CLINED_COASS_COPY, Study Pulse EKG/Spot-Dx, & 0 !important CSS
  const appJs = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  const coassCss = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.match(appJs, /window\.CLINED_COASS_COPY = copyTextSafe/);
  assert.match(appJs, /execCommand\('copy'\)/);
  for (const kind of ["kind === 'iv'", "kind === 'calc'", "kind === 'ecg'", "kind === 'spot'", "kind === 'skill'", "kind === 'ausc'", "kind === 'normval'"]) {
    assert.ok(appJs.includes(kind), `coass-app.js Global Search must support ${kind}`);
  }
  assert.match(appJs, /EKG Bab · Pola/);
  assert.match(appJs, /Spot-Dx · Drill/);
  assert.equal((coassCss.match(/!important/g) || []).length, 0, 'css/coass.css must remain at 0 !important');
  assert.match(coassCss, /\.coass-spot-quiz-q/);
});

test('Co-Ass v434: 16-Stase Competency Radar Chart covers all stases except Ruhul Islam, KUD, and KUK', () => {
  const { win, store } = loadScripts([
    'js/coass-data.js',
    'js/coass-skdi-2026.js',
    'js/coass-data-clinical.js',
    'js/coass-guidelines-data.js',
    'js/coass-rotation.js',
    'js/coass-visual-planner.js'
  ]);
  const vp = win.CLINED_COASS_VP;
  const meta = win.CLINED_COASS_DATA.STASE_META;

  // 1. Exact 16 stases = all 19 official stases MINUS Ruhul Islam, KUD, and KUK
  assert.equal(vp.RADAR_STASES.length, 16);
  const excluded = new Set(['Kepaniteraan Umum Dasar', 'Ruhul Islam', 'Kepaniteraan Umum Komprehensif']);
  const expected = meta.filter(s => !excluded.has(s.dept)).map(s => s.dept);
  assert.deepEqual(vp.RADAR_STASES.map(s => s.dept), expected);
  assert.equal(vp.normalizeRadarStase('Ruhul Islam'), null);
  assert.equal(vp.normalizeRadarStase('KUD'), null);
  assert.equal(vp.normalizeRadarStase('Kepaniteraan Umum Dasar'), null);
  assert.equal(vp.normalizeRadarStase('KUK'), null);
  assert.equal(vp.normalizeRadarStase('Kepaniteraan Umum Komprehensif'), null);
  assert.equal(vp.normalizeRadarStase('Neurologi'), 'Ilmu Penyakit Saraf');
  assert.equal(vp.normalizeRadarStase('Kardiologi'), 'Ilmu Penyakit Dalam');
  assert.equal(vp.normalizeRadarStase('TA'), 'Tugas Akhir');
  assert.equal(vp.normalizeRadarStase('Elektif'), 'Elektif');

  // 2. Live multi-source scoring (UKMPPD CBT + Cases/Guidelines + Flash-Drill + SKDI + Rotations)
  store.set('clined_coass_ukmppd_prog_v1', JSON.stringify({
    items: {
      q1: { ok: true, dept: 'Ilmu Penyakit Dalam' },
      q2: { ok: true, dept: 'Kardiologi' },
      q3: { ok: false, dept: 'Ilmu Kesehatan Anak' },
      q4: { ok: true, dept: 'Ruhul Islam' },
      q5: { ok: true, dept: 'Kepaniteraan Umum Dasar' }
    }
  }));
  const sampleTopic = win.CLINED_COASS_CLINICAL.TOPICS.find(t => t.department === 'Elektif');
  store.set('clined_coass_study_mastery_v1', JSON.stringify({
    cases: sampleTopic ? { [sampleTopic.id]: 1 } : {},
    gl: {}
  }));
  const radar = vp.computeStaseRadar({
    coassRotations: [
      { department: 'Ilmu Penyakit Dalam', status: 'completed', updated_at: '2026-12-01' },
      { department: 'Tugas Akhir', status: 'active', updated_at: '2026-12-02' }
    ],
    skdiLogs: [
      { id: 'l1', department: 'Ilmu Penyakit Dalam', skdi_code: 'IPD-1' }
    ]
  });
  assert.equal(radar.axes.length, 16);
  const ipd = radar.axes.find(a => a.dept === 'Ilmu Penyakit Dalam');
  const anak = radar.axes.find(a => a.dept === 'Ilmu Kesehatan Anak');
  const ta = radar.axes.find(a => a.dept === 'Tugas Akhir');
  const elektif = radar.axes.find(a => a.dept === 'Elektif');
  assert.equal(ipd.cbtTotal, 2);
  assert.equal(ipd.cbtPct, 100);
  assert.equal(ipd.rotStatus, 'completed');
  assert.ok(ipd.compositePct >= 66, 'Completed IPD with 100% CBT should score strongly');
  assert.equal(anak.cbtTotal, 1);
  assert.equal(anak.cbtPct, 0);
  assert.equal(ta.rotStatus, 'active');
  assert.ok(ta.skdiPct >= 40);
  assert.ok(elektif.casesDone >= 1);

  // 3. Mode switching & stase selection actions + Strict-CSP SVG render
  let renders = 0;
  vp.handleAction('radar-mode', { dataset: { mode: 'cbt' } }, () => { renders++; });
  vp.handleAction('radar-select-stase', { dataset: { dept: 'Tugas Akhir' } }, () => { renders++; });
  assert.equal(renders, 2);
  const html = vp.renderStaseRadarCard({
    coassRotations: [{ department: 'Tugas Akhir', status: 'active' }],
    skdiLogs: []
  });
  assert.match(html, /<svg class="coass-radar-svg is-tone-sky"/);
  assert.match(html, /class="coass-radar-pass-ring"/);
  assert.match(html, /data-dept="Tugas Akhir"/);
  assert.doesNotMatch(html, /data-dept="Ruhul Islam"/);
  assert.doesNotMatch(html, /data-dept="Kepaniteraan Umum Dasar"/);
  assert.doesNotMatch(html, /data-dept="Kepaniteraan Umum Komprehensif"/);
  assert.doesNotMatch(html, /\sonclick=/i);
  assert.equal((html.match(/class="coass-radar-axis-hit/g) || []).length, 16);

  // 4. Mounted in Home (coass-app.js), Roadmap (coass-learning.js), Planner & 0 !important CSS
  const appJs = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  const learnJs = fs.readFileSync(path.join(ROOT, 'js/coass-learning.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.match(appJs, /renderStaseRadarCard/);
  assert.match(learnJs, /renderStaseRadarCard/);
  assert.match(css, /\.coass-radar-svg/);
  assert.equal((css.match(/!important/g) || []).length, 0);
});

test('v439 Slide Master UKMPPD: 19 Mode Bimbel Penuh v2 16:9 Master Decks (IPD 12/12, Bedah/Anestesi 5/5, IKA 2/4 · 81-89p each), roadmap, sync persistence & valid PDF/thumb assets', () => {
  const { win, store } = loadScripts(['js/coass-slide-decks.js']);
  const sd = win.CLINED_COASS_SLIDES;
  assert.ok(sd, 'CLINED_COASS_SLIDES must register on window');
  assert.equal(sd.READY_DECKS.length, 19);
  assert.equal(sd.READY_DECKS.length + sd.ROADMAP_UPCOMING.length, 40);

  // Every ready deck must reference an existing PDF and JPEG thumbnail on disk
  for (const d of sd.READY_DECKS) {
    assert.ok(fs.existsSync(path.join(ROOT, d.pdfUrl)), `Missing PDF: ${d.pdfUrl}`);
    assert.ok(fs.existsSync(path.join(ROOT, d.thumb)), `Missing thumbnail: ${d.thumb}`);
    assert.ok(d.slides >= 81, `${d.code} must follow Full Bimbel Depth v2 (>=81 slides)`);
    assert.ok(d.quickJumps.length >= 4);
  }

  // Render view cleanly without inline event handlers or raw OS emojis
  const html = sd.renderView();
  assert.match(html, /Slide Master UKMPPD/);
  assert.match(html, /IPD-01/);
  assert.match(html, /IPD-12/);
  assert.match(html, /BDH-01/);
  assert.match(html, /ANE-01/);
  assert.match(html, /IKA-01/);
  assert.match(html, /IKA-02/);
  assert.doesNotMatch(html, /\son(?:click|change|input)=/i);

  // Bookmark & category filter actions persist to clined_coass_slides_v1
  let renders = 0;
  sd.handleAction('sd-bookmark', { dataset: { id: 'ika-02' } }, () => { renders++; });
  assert.equal(renders, 1);
  const saved = JSON.parse(store.get('clined_coass_slides_v1') || '{}');
  assert.equal(saved.progress['ika-02'].bookmarked, true);

  sd.handleAction('sd-toggle-roadmap', { dataset: {} }, () => { renders++; });
  assert.match(sd.renderView(), /IKA-03/);

  // Wired into coass-app.js, lazy-loader.js, online-sync.js, sw.js & local-server.mjs (.pdf Range)
  const appJs = fs.readFileSync(path.join(ROOT, 'js/coass-app.js'), 'utf8');
  const lazyJs = fs.readFileSync(path.join(ROOT, 'js/lazy-loader.js'), 'utf8');
  const syncJs = fs.readFileSync(path.join(ROOT, 'js/online-sync.js'), 'utf8');
  const srvJs = fs.readFileSync(path.join(ROOT, 'local-server.mjs'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'css/coass.css'), 'utf8');
  assert.match(appJs, /view:\s*'slide-decks'/);
  assert.match(lazyJs, /coass-slide-decks\.js\?v=/);
  assert.match(syncJs, /clined_coass_slides_v1/);
  assert.match(srvJs, /'\.pdf':'application\/pdf'/);
  assert.equal((css.match(/!important/g) || []).length, 0);
});



