import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CVD_METHODS, CVD_RECIPES, cvdAldExposureFactor, cvdAldWindowGpc, cvdBubblerPickup, cvdConformality,
  cvdKelvin, cvdLangDiameter, cvdMassTransfer, cvdNewSettings, cvdNitrideProperties, cvdRates,
  cvdReactionRate, cvdStepCoverage, cvdTmgaVapourPressure, cvdTwoStep,
} from '../src/cvd-model.mjs';

test('textbook example: Si from SiH4 at 905 °C grows about 44 µm/h, reaction controlled', () => {
  const recipe = CVD_RECIPES.siEpi;
  const kelvin = cvdKelvin(905);
  const h = cvdMassTransfer(recipe, kelvin, 1013.25);
  const kr = cvdReactionRate(recipe.k0, recipe.Ea, kelvin);
  const pg = 100 * 133.322; // 100 Torr SiH4, textbook example
  const { v, ratio } = cvdTwoStep({ h, kr, pg, kelvin, N: recipe.N });
  assert.ok(Math.abs(h - 0.10) < 1e-6);
  assert.ok(ratio < 0.2);
  const umPerHour = v * 1e6 * 3600;
  assert.ok(umPerHour > 40 && umPerHour < 48, `v = ${umPerHour} µm/h`);
});

test('LPCVD polysilicon hits its 15 nm/min anchor at 620 °C and 40 Pa', () => {
  const rates = cvdRates(cvdNewSettings('polySi'));
  assert.ok(Math.abs(rates.vNmMin - 15) < 1.5, `v = ${rates.vNmMin} nm/min`);
});

test('LPCVD nitride properties follow the EPFL fits', () => {
  const stoich = cvdNitrideProperties(1 / 6, 776);
  const silicon = cvdNitrideProperties(6, 776);
  assert.ok(stoich.stress > 1000 && silicon.stress < 450);
  assert.ok(silicon.n > stoich.n);
  assert.ok(Math.abs(stoich.n - 1.995) < 0.01);
});

test('TMGa bubbler at 0 °C supplies the tabulated vapour pressure', () => {
  const pv = cvdTmgaVapourPressure(273.15);
  assert.ok(pv > 8000 && pv < 11000, `p_v = ${pv} Pa`);
  assert.equal(cvdBubblerPickup(10, 2e5, 1e5), Infinity);
  assert.ok(Math.abs(cvdBubblerPickup(100, 10e3, 110e3) - 10) < 1e-9);
});

test('Lang droplet size: about 2 µm for methanol and 3 µm for water at 1.6 MHz', () => {
  const methanol = cvdLangDiameter(0.0225, 792, 1.6e6) * 1e6;
  const water = cvdLangDiameter(0.072, 1000, 1.6e6) * 1e6;
  assert.ok(methanol > 2 && methanol < 2.4, `d = ${methanol} µm`);
  assert.ok(water > 2.8 && water < 3.2, `d = ${water} µm`);
  assert.ok(cvdLangDiameter(0.0225, 792, 2.4e6) < cvdLangDiameter(0.0225, 792, 1.6e6));
});

test('Al2O3 ALD window and self-limiting growth', () => {
  assert.equal(cvdAldWindowGpc(80), 0.09);
  assert.equal(cvdAldWindowGpc(200), 0.11);
  const rates = cvdRates(cvdNewSettings('al2o3'));
  assert.ok(Math.abs(rates.gpc - 0.11) < 0.005, `GPC = ${rates.gpc}`);
  assert.equal(rates.warnings.length, 0);
  const shortPurge = cvdRates({ ...cvdNewSettings('al2o3'), purgeA: 1, purgeB: 1 });
  assert.ok(shortPurge.gpc > rates.gpc && shortPurge.warnings.length > 0);
});

test('step coverage limits: low sticking is conformal, high sticking is not', () => {
  assert.equal(cvdConformality(0, 10), 1);
  assert.ok(cvdConformality(1e-4, 2) > 0.99);
  assert.ok(cvdConformality(0.5, 5) < 0.02);
  assert.ok(cvdAldExposureFactor(10) > 100);
  const ald = cvdNewSettings('al2o3');
  assert.ok(cvdStepCoverage(ald, cvdRates(ald)).bottom > 0.95);
});

test('every recipe and method gives a finite, positive growth rate', () => {
  for (const [id, recipe] of Object.entries(CVD_RECIPES)) {
    assert.ok(CVD_METHODS[recipe.method], `${id} has unknown method`);
    for (const substrate of Object.keys(recipe.substrates)) {
      const settings = cvdNewSettings(id, substrate);
      const rates = cvdRates(settings);
      assert.ok(Number.isFinite(rates.vNmMin) && rates.vNmMin > 0, `${id}: v = ${rates.vNmMin}`);
      assert.ok(Number.isFinite(cvdStepCoverage(settings, rates).bottom), `${id}: coverage`);
    }
  }
});
