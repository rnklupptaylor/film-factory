import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CVD_RECIPES, CVD_METHODS, CVD_SOURCES, CVD_BERGONZO, CVD_KB_EV, CVD_RECIPE_PRECURSORS, CVD_RECIPE_THERMO, CVD_THERMAL_ROUTE,
  cvdNewSettings, cvdRates, cvdControls, cvdOptions, cvdKelvin, cvdThermalRatio, cvdThicknessAfter, cvdStepCoverage,
} from '../src/cvd-model.mjs';

const R = (id, patch = {}) => cvdRates({ ...cvdNewSettings(id), ...patch });
const within = (value, target, frac, label) => assert.ok(Math.abs(value / target - 1) <= frac, `${label}: ${value} vs ${target}`);
const near = (value, target, tol, label) => assert.ok(Math.abs(value - target) <= tol, `${label}: ${value} vs ${target}`);
// Oxide at the conditions of the paper's figures: SiH₄/O₂ = R, O₂ 10 sccm, Ar 55 sccm.
const ox = (T, p, ratio, lamp = 20) => R('excimerSiO2', { T, p, lamp, flowA: ratio / 10, flowB: 10, flowC: 55 });
const slope = (f) => {
  const xs = [], ys = [];
  for (let T = 100; T <= 300; T += 25) { xs.push(1 / (CVD_KB_EV * cvdKelvin(T))); ys.push(Math.log(f(T))); }
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  return -xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
};

test('excimer method and recipes are wired up with both Bergonzo and Boyd sources', () => {
  assert.equal(CVD_METHODS.excimer.label, 'Excimer-lamp photo-CVD');
  assert.equal(CVD_METHODS.excimer.title, 'Photo-CVD with a Xe₂* excimer lamp (172 nm)');
  assert.deepEqual(CVD_METHODS.excimer.recipes, ['excimerSiO2', 'excimerSiN']);
  assert.match(CVD_SOURCES.bergonzoSiO2.href, /10\.1063\/1\.357326/);
  assert.match(CVD_SOURCES.bergonzoSiN.href, /10\.1063\/1\.110705/);
  for (const id of ['excimerSiO2', 'excimerSiN']) {
    assert.ok(CVD_RECIPE_PRECURSORS[id] && CVD_RECIPE_THERMO[id] && CVD_THERMAL_ROUTE[id], id);
    assert.ok(cvdStepCoverage(cvdNewSettings(id), R(id)).bottom > 0, id);
  }
  // Key and values of the Hg method stay; only its label changes.
  assert.equal(CVD_METHODS.photo.label, 'Photo-CVD (Hg-sensitised)');
  assert.deepEqual([0, 50, 100].map((lamp) => +R('photoSiO2', { lamp }).vNmMin.toFixed(2)), [0, 13.75, 27.5]);
});

test('controls and options match the specification', () => {
  const keys = (id) => cvdControls(id).map((c) => c[0] ?? c.key);
  assert.deepEqual(keys('excimerSiO2'), ['T', 'lamp', 'p', 'flowA', 'flowB', 'flowC', 'd']);
  assert.deepEqual(keys('excimerSiN'), ['T', 'lamp', 'p', 'flowA', 'flowB', 'd']);
  const range = (id, key) => { const c = cvdControls(id).find((x) => (x[0] ?? x.key) === key); return [c[4], c[5]]; };
  assert.deepEqual(range('excimerSiO2', 'T'), [25, 500]);
  assert.deepEqual(range('excimerSiN', 'T'), [25, 350]);
  assert.deepEqual(range('excimerSiO2', 'lamp'), [0, 40]);
  assert.deepEqual(range('excimerSiO2', 'p'), [1, 10]);
  assert.deepEqual(range('excimerSiO2', 'd'), [10, 50]);
  const opts = (id) => cvdOptions(id).map((o) => o[0]);
  assert.deepEqual(opts('excimerSiO2').sort(), ['purge', 'shade']);
  assert.deepEqual(opts('excimerSiN').sort(), ['purge', 'purity']);
  assert.ok(!opts('photoSiO2').includes('shade'));
});

test('published oxide recipe: about 20 nm/min and n = 1.46', () => {
  const d = cvdNewSettings('excimerSiO2');
  assert.deepEqual([d.T, d.p, d.lamp, d.flowA, d.flowB, d.flowC, d.d, d.purge], [200, 8, 20, 1, 10, 55, 12, false]);
  const r = R('excimerSiO2');
  within(r.vNmMin, 20, 0.3, 'rate');
  near(r.excFilm.n, 1.46, 0.01, 'n');
  assert.ok(!r.excFilm.porous);
});

test('oxide: lamp on against lamp off (Fig. 1)', () => {
  const on = (T) => ox(T, 10, 10).vNmMin, off = (T) => ox(T, 10, 10, 0).vNmMin;
  const ratio = on(200) / off(200);
  assert.ok(ratio >= 15 && ratio <= 50, `ratio ${ratio}`);
  near(slope(on), 0.13, 0.05, 'Ea lamp on');
  near(slope(off), 0.6, 0.05, 'Ea lamp off');
  within(on(500), off(500), 0.3, 'curves meet at 500 °C');
  for (const [T, v] of CVD_BERGONZO.fig1On) within(on(T), v, 0.3, `Fig. 1 on ${T} °C`);
  for (const [T, v] of CVD_BERGONZO.fig1Off) within(off(T), v, 0.3, `Fig. 1 off ${T} °C`);
});

test('oxide: pressure (Fig. 5), gas ratio (Fig. 3) and temperature (Fig. 7) series within ±30 %', () => {
  for (const [p, v] of CVD_BERGONZO.fig5) within(ox(200, p, 10).vNmMin, v, 0.3, `Fig. 5 ${p} mbar`);
  for (const [ratio, v] of CVD_BERGONZO.fig3) within(ox(200, 7, ratio).vNmMin, v, 0.3, `Fig. 3 R ${ratio} %`);
  for (const p of [10, 5]) for (const [T, v] of CVD_BERGONZO.fig7[p]) within(ox(T, p, 7).vNmMin, v, 0.3, `Fig. 7 ${p} mbar ${T} °C`);
  const porous = ox(200, 10, 10);
  assert.ok(porous.excFilm.n < 1.40, `n at 10 mbar ${porous.excFilm.n}`);
  assert.ok(porous.excFilm.porous);
  near(porous.excFilm.H, 10, 3, 'bonded H at 10 mbar');
});

test('oxide: light reaching the wafer is 70 % at 5 mbar and 50 % at 10 mbar', () => {
  near(ox(200, 5, 10).excimer.transmitted, 0.70, 0.02, '5 mbar');
  near(ox(200, 10, 10).excimer.transmitted, 0.50, 0.02, '10 mbar');
});

test('oxide: shading half the wafer changes neither rate nor n', () => {
  const plain = R('excimerSiO2'), shaded = R('excimerSiO2', { shade: true });
  assert.equal(shaded.vNmMin, plain.vNmMin);
  assert.equal(shaded.excFilm.n, plain.excFilm.n);
});

test('published nitride recipe: about 1.35 nm/min and n ≈ 1.71', () => {
  const d = cvdNewSettings('excimerSiN');
  assert.deepEqual([d.T, d.p, d.lamp, d.flowA, d.flowB, d.d, d.purge, d.purity], [300, 10, 10, 2, 20, 12, true, '5.0']);
  const r = R('excimerSiN');
  near(r.vNmMin, 1.35, 0.05, 'rate');
  near(r.excFilm.n, 1.71, 0.01, 'n');
  near(r.excimer.single, 0.60, 0.01, 'single-pass absorption');
});

test('nitride: no growth without light, no temperature dependence, rate ∝ intensity', () => {
  assert.equal(R('excimerSiN', { lamp: 0 }).vNmMin, 0);
  within(R('excimerSiN', { T: 200 }).vNmMin, R('excimerSiN').vNmMin, 0.05, '200 vs 300 °C');
  within(R('excimerSiN', { lamp: 20 }).vNmMin, 2 * R('excimerSiN').vNmMin, 0.05, '20 vs 10 mW/cm²');
  within(R('excimerSiN', { lamp: 5 }).vNmMin, 0.5 * R('excimerSiN').vNmMin, 0.05, '5 vs 10 mW/cm²');
});

test('nitride: gas-ratio series (Fig. 3) within ±20 % in rate and ±0.02 in n', () => {
  for (const [ratio, v, n] of CVD_BERGONZO.nitride) {
    const r = R('excimerSiN', { flowA: 20 * ratio / 100 });
    within(r.vNmMin, v, 0.2, `rate R ${ratio} %`);
    near(r.excFilm.n, n, 0.02, `n R ${ratio} %`);
  }
});

test('nitride: impurities pull n down, and without the purge the window clouds over', () => {
  assert.ok(R('excimerSiN', { purity: '4.0' }).excFilm.n < R('excimerSiN').excFilm.n - 0.02);
  assert.ok(R('excimerSiN', { purity: 'leak' }).excFilm.n < R('excimerSiN', { purity: '4.0' }).excFilm.n);
  const s = cvdNewSettings('excimerSiN');
  assert.ok(R('excimerSiN', { purge: false, runMin: 30 }).vNmMin < 0.5 * R('excimerSiN', { purge: false }).vNmMin);
  assert.equal(R('excimerSiN', { runMin: 30 }).vNmMin, R('excimerSiN').vNmMin);
  assert.ok(cvdThicknessAfter({ ...s, purge: false }, 30) < 0.8 * cvdThicknessAfter(s, 30));
  assert.ok(R('excimerSiN', { purge: false }).warnings.length > R('excimerSiN').warnings.length);
});

test('thermal comparison routes: lamp off for the oxide, LPCVD for the nitride', () => {
  const o = cvdThermalRatio(cvdNewSettings('excimerSiO2'));
  assert.ok(o.ratio > 10, `oxide ratio ${o.ratio}`);
  assert.match(CVD_THERMAL_ROUTE.excimerSiO2.label, /Lamp off/);
  assert.ok(cvdThermalRatio(cvdNewSettings('excimerSiN')).ratio > 100);
});

test('frozen values of the other methods are unchanged', () => {
  near(R('siEpi').vNmMin, 721, 0.5, 'APCVD Si 1000 °C');
  near(R('siEpi', { T: 700 }).vNmMin, 140, 0.5, 'APCVD Si 700 °C');
  near(R('siEpi', { T: 650 }).vNmMin, 63.2, 0.05, 'APCVD Si 650 °C');
  near(R('polySi').vNmMin, 15.0, 0.05, 'LPCVD polySi');
  near(R('nitride').vNmMin, 2.7, 0.05, 'LPCVD nitride');
  near(R('pecvdSiN').vNmMin, 12.3, 0.05, 'PECVD SiN');
  near(R('pecvdSiN').nitride.n, 2.00, 0.005, 'PECVD SiN n');
  near(R('pecvdSiN', { T: 200 }).vNmMin, 9.30, 0.05, 'PECVD SiN 200 °C');
  [[10, 3.3], [25, 7.4], [50, 12.3], [100, 17.6], [150, 20.0]].forEach(([power, v]) => near(R('pecvdSiN', { power }).vNmMin, v, 0.05, `PECVD ${power} W`));
  near(R('pecvdSiN', { T: 100 }).vNmMin, 6.7, 0.05, 'PECVD 100 °C');
  near(R('pecvdSiN', { T: 100 }).nitride.n, 1.83, 0.005, 'PECVD 100 °C n');
  near(R('pecvdSiN', { T: 400 }).vNmMin, 13.4, 0.05, 'PECVD 400 °C');
  near(R('pecvdSiN', { T: 400 }).nitride.n, 2.04, 0.005, 'PECVD 400 °C n');
  near(R('hwSi').vNmMin, 60, 0.5, 'HWCVD R 0');
  near(R('hwSi', { R: 15 }).vNmMin, 6.5, 0.05, 'HWCVD R 15');
  near(R('al2o3').gpc, 0.110, 0.0005, 'ALD GPC');
  assert.equal(R('al2o3').cycleTime, 42);
  assert.equal(CVD_RECIPES.photoSiO2.defaults.lamp, 100);
});
