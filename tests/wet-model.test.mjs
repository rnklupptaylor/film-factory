import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  WET_RECIPES, wetAnodize, wetCdSpeciation, wetDefaultMinutes, wetHullCurrent, wetNewSettings, wetPorousIndex,
  wetPulseLimit, wetRates, wetSolGel, wetThickness, wetGrowthConditions,
} from '../src/wet-model.mjs';

test('Faraday: acid copper at 1 A/dm² grows about 0.22 µm/min', () => {
  const settings = { ...wetNewSettings('acidCu'), j: 1 };
  const r = wetRates(settings);
  const umPerMin = r.v * 6e7;
  assert.ok(Math.abs(umPerMin - 0.22) < 0.01, `${umPerMin} µm/min`);
  assert.ok(r.load < 0.6, 'well below the limiting current');
});

test('limiting current rises with agitation and good deposits need j/jL below 0.6', () => {
  const still = wetRates({ ...wetNewSettings('acidCu'), agitation: 'still' });
  const air = wetRates({ ...wetNewSettings('acidCu'), agitation: 'air' });
  assert.ok(air.jLimit > still.jLimit * 2);
  const high = wetRates({ ...wetNewSettings('acidCu'), agitation: 'still', j: still.jLimit / 100 * 1.2 });
  assert.equal(high.quality.key, 'burnt');
});

test('Hull cell current density follows j = I(5.10 − 5.24 log L)', () => {
  assert.ok(Math.abs(wetHullCurrent(2, 1) - 10.2) < 1e-9);
  assert.ok(Math.abs(wetHullCurrent(2, 8) - 2 * (5.10 - 5.24 * Math.log10(8))) < 1e-9);
});

test('pulsating diffusion layer: δp = √(2 D t_on) and jpL exceeds jL', () => {
  const D = 7e-10, tOn = 1e-3;
  const { deltaP, jpL } = wetPulseLimit(1000, 1e-4, D, tOn, 0.25);
  assert.ok(Math.abs(deltaP - Math.sqrt(2 * D * tOn)) < 1e-12);
  assert.ok(jpL > 3 * 1000);
});

test('anodising: interpore distance 2.5 nm/V, self-ordered in oxalic acid at 40 V', () => {
  const a = wetAnodize({ U: 40, T: 5, substrate: 'al99' }, WET_RECIPES.aaoOxalic);
  assert.equal(a.Dint, 100);
  assert.ok(a.order > 0.9);
  const off = wetAnodize({ U: 60, T: 5, substrate: 'al99' }, WET_RECIPES.aaoOxalic);
  assert.ok(off.order < 0.2);
});

test('CdS bath: ammonia keeps free Cd²⁺ low and Cd(OH)₂ near saturation', () => {
  const sp = wetCdSpeciation(1.5e-3, 1.5);
  assert.ok(sp.fraction < 1e-6);
  assert.ok(sp.S > 0.05 && sp.S < 3, `S = ${sp.S}`);
  assert.ok(wetCdSpeciation(1.5e-3, 0.5).S > sp.S, 'less ammonia, more free Cd²⁺');
});

test('porous silica: Lorentz–Lorenz index near Brinker et al. (1.18 at 52 % porosity)', () => {
  assert.ok(Math.abs(wetPorousIndex(1.46, 0) - 1.46) < 1e-9);
  const n = wetPorousIndex(1.45, 0.52);
  assert.ok(n > 1.17 && n < 1.22, `n = ${n}`);
});

test('dip coating gets thicker with withdrawal speed (Landau–Levich regime)', () => {
  const base = wetNewSettings('silica');
  const slow = wetSolGel({ ...base, U: 1 }, WET_RECIPES.silica).perLayer;
  const fast = wetSolGel({ ...base, U: 8 }, WET_RECIPES.silica).perLayer;
  assert.ok(Math.abs(fast / slow - 8 ** (2 / 3)) < 0.5);
});

test('every recipe gives a finite thickness and growth conditions', () => {
  for (const id of Object.keys(WET_RECIPES)) {
    const settings = wetNewSettings(id);
    const rates = wetRates(settings);
    const h = wetThickness(settings, rates, wetDefaultMinutes(id) || 30);
    assert.ok(Number.isFinite(h) && h > 0, `${id}: ${h}`);
    const { conditions } = wetGrowthConditions(settings, rates);
    assert.ok(Number.isFinite(conditions.hops), id);
  }
});
