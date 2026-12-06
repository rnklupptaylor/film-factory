import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CVD_RECIPES, CVD_THERMO, CVD_RECIPE_THERMO, CVD_RECIPE_PRECURSORS, CVD_PRECURSORS, CVD_SOURCES, CVD_VAPOUR, CVD_SUBSTRATE_LIMITS,
  cvdNewSettings, cvdRates, cvdFlowProfile, cvdStepCoverage, cvdAldExposure, cvdAldMinExposure, cvdAldExposureFactor,
  cvdThermalRatio, cvdGibbs, cvdVapourPressure, cvdPrecursorCard, cvdSubstrateDamage, cvdGrowthConditions, cvdControls,
} from '../src/cvd-model.mjs';

const R = (id, patch = {}) => cvdRates({ ...cvdNewSettings(id), ...patch });
const near = (value, target, tol, label) => assert.ok(Math.abs(value - target) <= tol, `${label}: ${value} vs ${target}`);
const ALD = ['al2o3', 'hfo2', 'tio2', 'zno'];
const coverage = (id, patch = {}) => {
  const settings = { ...cvdNewSettings(id), ...patch };
  return cvdStepCoverage(settings, cvdRates(settings));
};

test('published values stay as before', () => {
  near(R('siEpi').vNmMin, 721, 0.5, 'APCVD Si 1000 °C');
  near(R('siEpi').ratio, 12, 0.5, 'APCVD Si kr/h');
  near(R('siEpi', { T: 700 }).vNmMin, 140, 0.5, 'APCVD Si 700 °C');
  near(R('siEpi', { flow: 20 }).vNmMin, 989, 0.5, 'APCVD Si 20 slm');
  near(R('polySi').vNmMin, 15.0, 0.05, 'LPCVD polySi');
  const ratio = (wafers, ramp) => 100 * Math.min(...cvdFlowProfile({ ...cvdNewSettings('polySi'), wafers, ramp }).values);
  near(ratio(100, 0), 72, 0.5, '100 wafers');
  near(ratio(150, 0), 61, 0.5, '150 wafers');
  near(ratio(150, 20), 95, 0.5, '150 wafers, 20 K ramp');
  near(R('pecvdSiN').vNmMin, 12.3, 0.05, 'PECVD SiN');
  near(R('pecvdSiN').nitride.n, 2.00, 0.005, 'PECVD SiN n');
  near(R('pecvdSiN', { T: 200 }).vNmMin, 9.30, 0.05, 'PECVD SiN 200 °C');
  near(R('al2o3').gpc, 0.110, 0.0005, 'ALD GPC');
  assert.equal(R('al2o3').cycleTime, 42);
  const short = R('al2o3', { purgeA: 2, purgeB: 2 });
  near(short.gpc, 0.130, 0.0005, 'ALD GPC with 2 s purges');
  assert.ok(short.warnings.some((w) => /Purges shorter/.test(w)));
  const tic = R('pecvdTiC', { T: 500 });
  near(tic.vNmMin, 9.2, 0.05, 'TiC 500 °C');
  assert.deepEqual(CVD_RECIPES.pecvdTiC.gibbs, { a: 286, b: 0.23 });
});

test('ALD step coverage uses the recipe fill times and the Gordon exposure: ≥ 95 % at AR 10 with published pulses', () => {
  for (const id of ALD) {
    assert.ok(coverage(id, { aspect: 10 }).bottom >= 0.95, `${id} AR 10`);
    assert.ok(coverage(id, { aspect: 2 }).bottom >= 0.99, `${id} AR 2`);
  }
});

test('ALD with saturating pulses beats every CVD recipe in conformality at AR 10', () => {
  const cvdBest = Math.max(...Object.keys(CVD_RECIPES).filter((id) => CVD_RECIPES[id].method !== 'ald').map((id) => coverage(id, { aspect: 10 }).bottom));
  for (const id of ALD) assert.ok(coverage(id, { aspect: 10 }).bottom > cvdBest, `${id} vs best CVD ${cvdBest}`);
});

test('very short ALD pulses coat less of the hole bottom', () => {
  for (const id of ['al2o3', 'hfo2', 'zno']) {
    const full = coverage(id, { aspect: 10 }).bottom;
    const short = coverage(id, { aspect: 10, pulseA: 0.01 }).bottom;
    assert.ok(short < full - 0.15, `${id}: ${short} vs ${full}`);
  }
  // The profile falls monotonically from the top of the hole to the bottom.
  const profile = coverage('hfo2', { aspect: 10, pulseA: 0.03 }).profile;
  assert.equal(profile[0], 1);
  for (let i = 1; i < profile.length; i++) assert.ok(profile[i] <= profile[i - 1] + 1e-12);
});

test('ALD exposure: Gordon scaling, required pulse matches the delivered exposure', () => {
  const recipe = CVD_RECIPES.al2o3;
  const flat = cvdAldMinExposure(recipe, 200, recipe.precursorMass, 0);
  near(cvdAldMinExposure(recipe, 200, recipe.precursorMass, 10) / flat, cvdAldExposureFactor(10), 1e-9, 'factor');
  // Minimum exposure is of order 10⁻⁴ Pa s (about 1 Langmuir) for a flat surface.
  assert.ok(flat > 1e-5 && flat < 1e-3, `flat ${flat}`);
  for (const id of ALD) {
    const e = cvdAldExposure({ ...cvdNewSettings(id), aspect: 10 });
    assert.ok(e.gotA > e.needA && e.gotB > e.needB, id);
    const atNeed = cvdAldExposure({ ...cvdNewSettings(id), aspect: 10, pulseA: e.pulseA, pulseB: e.pulseB });
    near(atNeed.gotA / atNeed.needA, 1, 1e-6, `${id} A`);
    near(atNeed.gotB / atNeed.needB, 1, 1e-6, `${id} B`);
  }
  // CVD contribution (short purges) lowers conformality.
  assert.ok(coverage('al2o3', { aspect: 10, purgeA: 2, purgeB: 2 }).bottom < coverage('al2o3', { aspect: 10 }).bottom);
});

test('stimulated CVD against the thermal route at the same temperature', () => {
  const sin = cvdThermalRatio(cvdNewSettings('pecvdSiN'));
  near(Math.log10(sin.vNmMin), Math.log10(3e-5), 0.1, 'thermal nitride at 340 °C');
  assert.ok(sin.ratio > 3e5 && sin.ratio < 5e5, `ratio ${sin.ratio}`);
  for (const id of ['pecvdSiO2', 'photoSiO2', 'hwSi']) {
    const r = cvdThermalRatio(cvdNewSettings(id));
    assert.ok(r.ratio > 10, `${id}: ${r.ratio}`);
    // The advantage grows as the substrate gets cooler.
    const cool = cvdThermalRatio({ ...cvdNewSettings(id), T: cvdNewSettings(id).T - 50 });
    assert.ok(cool.ratio > r.ratio, id);
  }
  assert.equal(cvdThermalRatio(cvdNewSettings('pecvdTiC')), null);
});

test('substrate temperature limits warn and mark damage', () => {
  near(CVD_SUBSTRATE_LIMITS.poly.maxC, 130, 0, 'polycarbonate');
  near(CVD_SUBSTRATE_LIMITS.glass.maxC, 550, 0, 'float glass');
  for (const [id, substrate, limit] of [['al2o3', 'poly', 130], ['zno', 'poly', 130], ['photoSiO2', 'poly', 130], ['pecvdTiC', 'glass', 550], ['sno2', 'glass', 550]]) {
    const ok = R(id, { substrate, T: limit });
    assert.equal(ok.substrateDamage, undefined, `${id} at limit`);
    const hot = R(id, { substrate, T: limit + 20 });
    assert.ok(hot.substrateDamage.severity > 0, `${id} damage`);
    assert.ok(hot.warnings.some((w) => w.startsWith(CVD_SUBSTRATE_LIMITS[substrate].name)), `${id} warning`);
  }
  // Published recipes stay clear of the limits.
  for (const id of Object.keys(CVD_RECIPES)) assert.equal(cvdSubstrateDamage(cvdNewSettings(id)), null, id);
  // Every recipe offering one of these substrates can reach above its limit only where its slider allows.
  for (const [id, recipe] of Object.entries(CVD_RECIPES)) {
    for (const key of Object.keys(recipe.substrates)) {
      if (!CVD_SUBSTRATE_LIMITS[key]) continue;
      const T = cvdControls(id, { ...recipe.defaults, substrate: key }).find(([k]) => k === 'T');
      if (T[5] > CVD_SUBSTRATE_LIMITS[key].maxC) assert.ok(R(id, { substrate: key, T: T[5] }).substrateDamage, `${id} on ${key}`);
    }
  }
  assert.equal(cvdSubstrateDamage({ substrate: 'si', T: 1000 }), null);
  assert.ok(cvdGrowthConditions({ ...cvdNewSettings('al2o3'), substrate: 'poly', T: 200 }, R('al2o3', { substrate: 'poly', T: 200 })));
});

test('thermodynamics from JANAF: ΔG and K', () => {
  const g = (key, K) => cvdGibbs(CVD_THERMO[key], K);
  // ΔfG(SiH₄, 298 K) = +56.8 kJ/mol in JANAF, so pyrolysis has ΔG ≈ −56.8 kJ/mol.
  near(g('silane', 298.15).dG, -56.8, 0.2, 'silane 298 K');
  assert.ok(g('silane', 893).dG < 0);
  // WF₆ + 3 H₂: ΔH > 0 but the large entropy gain makes ΔG negative, strongly so at process temperatures.
  assert.ok(g('tungsten', 298.15).dG < 0 && g('tungsten', 673).dG < -100);
  near(g('tungsten', 673).dG, 86.44 - 673 * 0.342173, 1e-9, 'tungsten');
  assert.ok(g('hto', 1173).dG < -900 && g('silaneOx', 703).dG < -1200);
  // K = exp(−ΔG/RT).
  const e = g('silane', 1000);
  near(e.log10K, -e.dG * 1000 / (8.314462618 * 1000) / Math.LN10, 1e-9, 'log K');
  for (const keys of Object.values(CVD_RECIPE_THERMO)) for (const key of keys) assert.ok(CVD_THERMO[key], key);
  // A large negative ΔG does not make LTO fast: kinetics decide.
  assert.ok(g('lto', 698).dG < g('silane', 893).dG && R('lto').vNmMin < R('polySi').vNmMin);
});

test('precursor cards and vapour pressures', () => {
  near(cvdVapourPressure('TMA', 20) / 1000, 1.2, 0.1, 'TMA 20 °C');
  near(cvdVapourPressure('TiCl4', 20) / 1000, 1.3, 0.05, 'TiCl4 20 °C');
  near(cvdVapourPressure('DEZ', 20) / 1000, 2.1, 0.1, 'DEZ 20 °C');
  near(cvdVapourPressure('TEOS', 20) / 1000, 0.18, 0.01, 'TEOS 20 °C');
  near(cvdVapourPressure('WF6', 17) / 1e5, 1.06, 0.01, 'WF6 at its boiling point');
  near(cvdVapourPressure('TMA', 60) / 1000, 9.24, 0.1, 'TMA 60 °C');
  for (const [key, data] of Object.entries(CVD_VAPOUR)) assert.ok(CVD_SOURCES[data.source], key);
  for (const id of Object.keys(CVD_RECIPES)) {
    const card = cvdPrecursorCard(id);
    assert.ok(card.precursors.length && card.scrub.length, id);
    for (const p of card.precursors) {
      for (const field of ['state', 'vapour', 'decomposition', 'hazards']) assert.ok(p[field], `${id} ${p.key} ${field}`);
      for (const s of p.sources) assert.ok(CVD_SOURCES[s], `${p.key} source ${s}`);
    }
  }
  assert.match(CVD_PRECURSORS.SiH4.hazards, /Pyrophoric/);
  assert.match(CVD_PRECURSORS.AsH3.hazards, /toxic/);
  assert.match(CVD_PRECURSORS.WF6.hazards, /HF/);
  assert.ok(CVD_RECIPE_PRECURSORS.tungsten.scrub.includes('hf') && CVD_RECIPE_PRECURSORS.nitride.scrub.includes('hcl'));
});

test('LPCVD polySi atmospheric comparison: same silane pressure, transport starts to limit at high T', () => {
  const low = (T) => R('polySi', { T });
  const atm = (T) => R('polySi', { T, p: 1013, pgFix: low(T).pg });
  // k_r/h_δ is about 1000 times larger at 1013 mbar, but at 620 °C the surface reaction still controls.
  near(atm(620).ratio / low(620).ratio, 1013 / 0.40, 1, 'ratio scales with total pressure');
  assert.equal(atm(620).regime.key, 'reaction');
  assert.ok(atm(800).ratio > 1, 'mixed control by 800 °C');
  for (const T of [560, 620, 700, 800]) assert.ok(atm(T).vNmMin <= low(T).vNmMin, `atmospheric never faster at ${T} °C`);
});

test('Growth run: feed lines start empty and fill after the gas is turned on', async () => {
  const { cvdMoleculesMarkup, cvdChamberMarkup } = await import('../src/cvd-chamber.mjs');
  for (const id of ['siEpi', 'polySi', 'pecvdSiN', 'gaas', 'al2o3']) {
    const settings = cvdNewSettings(id), rates = cvdRates(settings), method = CVD_RECIPES[id].method;
    const count = (fed, t = 30) => (cvdMoleculesMarkup(settings, rates, t, method, fed).match(/<g /g) ?? []).length;
    assert.equal(cvdMoleculesMarkup(settings, rates, 0.5, method, 0), '', `${id} empty`);
    assert.ok(count(0.6, 0.6) < count(Infinity), `${id} partly filled`);
    assert.ok(count(20, 20) > 0, `${id} filled`);
    assert.doesNotMatch(cvdChamberMarkup(settings, rates, '#888', { fed: 0 }).split('id="cvd-molecules"')[1], /<circle/, `${id} chamber empty`);
  }
});
