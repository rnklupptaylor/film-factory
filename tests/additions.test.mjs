import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CVD_RECIPES, cvdNewSettings, cvdRates } from '../src/cvd-model.mjs';
import { cvdChamberMarkup, cvdMoleculesMarkup, cvdMoleculeLegend, cvdMoleculeGlyph, cvdAldDisplayPhase } from '../src/cvd-chamber.mjs';
import { stackReflectance, effectiveSubstrateOptics, FILM_OPTICS } from '../src/optics.mjs';
import { CHR_SAMPLES, chrStockerSample, chrMeasurable, chrXrrCurve, chrXpsPeaks, chrEdsLines, chrSeData } from '../src/char-model.mjs';
import { SUBSTRATES } from '../src/instruments.mjs';

test('every CVD recipe draws molecules with a legend, and the chamber keeps them in one layer', () => {
  for (const [id, recipe] of Object.entries(CVD_RECIPES)) {
    const settings = cvdNewSettings(id);
    const rates = cvdRates(settings);
    for (const t of [0.3, 2.1, 5.7]) {
      const markup = cvdMoleculesMarkup(settings, rates, t, recipe.method);
      assert.match(markup, /fill="url\(#cvd-atom-/, id);
      assert.doesNotMatch(markup, /NaN|undefined/, id);
    }
    assert.match(cvdMoleculeLegend(recipe), /precursor/, id);
    const chamber = cvdChamberMarkup(settings, rates, '#888', { t: 1 });
    assert.match(chamber, /id="cvd-molecules"/);
    for (const used of chamber.matchAll(/url\(#(cvd-[A-Za-z0-9-]+)\)/g)) assert.match(chamber, new RegExp(`id="${used[1]}"`), `${id}: ${used[1]}`);
    assert.doesNotMatch(chamber, /NaN|undefined/, id);
    assert.match(chamber, /class="cvd-pipe-bore"/, id);
    assert.match(chamber, /Pressure gauge/, id);
  }
  // Silane is tetrahedral (four H), ammonia a pyramid (three H): both stay distinguishable.
  const hydrogens = (svg) => (svg.match(/cvd-atom-H\)/g) ?? []).length;
  assert.equal(hydrogens(cvdMoleculeGlyph('SiH4')), 4);
  assert.equal(hydrogens(cvdMoleculeGlyph('NH3')), 3);
  assert.deepEqual([0, 2, 4, 6, 9].map(cvdAldDisplayPhase), ['A', 'P1', 'B', 'P2', 'A']);
});

test('a thermal oxide substrate is an exact oxide layer under the film', () => {
  const bare = stackReflectance(null, 0, 'sio2-100');
  const silica = stackReflectance('Silica', 100, 'silicon');
  bare.forEach((r, i) => assert.ok(Math.abs(r - silica[i]) < 1e-9));
  // 100 nm of silica on 200 nm oxide is 300 nm of oxide.
  const stacked = stackReflectance('Silica', 100, 'sio2-200');
  const thick = stackReflectance('Silica', 300, 'silicon');
  stacked.forEach((r, i) => assert.ok(Math.abs(r - thick[i]) < 1e-9));
  assert.equal(effectiveSubstrateOptics(FILM_OPTICS.Gold, 'silicon'), effectiveSubstrateOptics(FILM_OPTICS.Gold, 'silicon'));
  for (const nm of [100, 300, 500, 1000]) assert.ok(SUBSTRATES[`sio2-${nm}`].limit > 1000);
});

test('Stocker wafers become Inspection Room samples that the instruments can measure', () => {
  const au = chrStockerSample({ film: 'Au', centre: 48, roughness: 1.1, substrate: 'sio2-300', sputtered: false, short: 'AB123' });
  assert.equal(au.substrate, 'si');
  assert.deepEqual(au.layers.map((l) => [l.mat, l.t]), [['au', 48], ['sio2', 300]]);
  const al = chrStockerSample({ film: 'Al', centre: 1, roughness: 0.4, substrate: 'borofloat', sputtered: false, short: 'CD456' });
  assert.ok(al.layers[0].t <= 0.5 && al.layers[1].t >= 0.5, 'a thin Al film is at most half oxidised');
  assert.equal(chrStockerSample({ film: 'Ag', centre: 0.1, substrate: 'silicon', short: 'X' }), null);
  Object.assign(CHR_SAMPLES, { 'stocker-au': au, 'stocker-ag': chrStockerSample({ film: 'Ag', centre: 60, roughness: 2, substrate: 'kapton', short: 'EF789' }) });
  assert.ok(chrMeasurable('se', au) && !chrMeasurable('se', CHR_SAMPLES['stocker-ag']));
  assert.ok(chrSeData('stocker-au', 70).every(([, psi, delta]) => Number.isFinite(psi) && Number.isFinite(delta)));
  assert.ok(chrXrrCurve('stocker-au').every(([, r]) => Number.isFinite(r) && r > 0));
  for (const id of ['stocker-au', 'stocker-ag']) {
    assert.ok(chrXpsPeaks(id, 'al', 90).length > 0, id);
    assert.ok(chrEdsLines(id, 15).lines.length > 0, id);
  }
});

test('anodising is its own technique, and every colouring recipe has a shade, conditions and sources', async () => {
  const { WET_TECHNIQUES, WET_ANODISE_COLOURS, WET_SOURCES, wetOptions } = await import('../src/wet-model.mjs');
  assert.deepEqual(WET_TECHNIQUES.anodising.methods, ['anodize']);
  assert.ok(!WET_TECHNIQUES.plating.methods.includes('anodize'));
  for (const [key, colour] of Object.entries(WET_ANODISE_COLOURS)) {
    assert.match(colour.hex, /^#[0-9a-f]{6}$/, key);
    assert.ok(colour.detail, key);
    for (const source of colour.sources) assert.ok(WET_SOURCES[source], `${key}: ${source}`);
  }
  const options = wetOptions('aaoSulfuric').find(([k]) => k === 'colour')[2].map(([k]) => k);
  assert.deepEqual(options, Object.keys(WET_ANODISE_COLOURS));
  assert.equal(wetOptions('aaoOxalic').find(([k]) => k === 'colour'), undefined);
});

test('dip and spin coating animations draw every stage without gaps, and multi-layer runs fire each layer', async () => {
  const { wetNewSettings, wetRates } = await import('../src/wet-model.mjs');
  const { wetCellMarkup } = await import('../src/wet-cell.mjs');
  for (const id of ['silica', 'titania', 'silicaSpin', 'titaniaSpin']) {
    for (const layers of [1, 3]) {
      const settings = { ...wetNewSettings(id), layers };
      const rates = wetRates(settings);
      const stages = new Set();
      for (const q of [null, 0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.82, 0.9, 0.97, 1]) {
        const markup = wetCellMarkup(settings, rates, () => '#88a', { animate: true, coat: { q, t: 3.7, tint: () => '#88a' } });
        assert.doesNotMatch(markup, /NaN|undefined|Infinity/, `${id} q=${q}`);
        stages.add(markup.match(/Coating \d of \d/)?.[0]);
      }
      assert.ok(stages.has(`Coating ${layers} of ${layers}`), id);
    }
  }
});

test('every Inspection Room instrument animates with live readouts and no gaps in the drawing', async () => {
  const m = await import('../src/char-model.mjs');
  const { chrBenchMarkup } = await import('../src/char-bench.mjs');
  const pick = (arr, n) => Array.from({ length: n }, (_, i) => arr[Math.round(i * (arr.length - 1) / (n - 1))]);
  const tr = m.chrStylusTrace('cu', { forceMg: 3, radiusUm: 2 });
  const afm = m.chrAfmScan('cu', { scan: 1, tip: 10, mode: 'tapping' }).image;
  const grid = Array.from({ length: 32 * 32 }, (_, i) => afm.z[(i % 32) * 4 + Math.floor(i / 32) * 4 * afm.n]);
  const tape = m.chrTapeTest('auSi');
  const scratch = m.chrScratchTrace('dlc', { substrateH: 7, rate: 100 }, 100);
  const bend = m.chrBendCurve('cu', { L: 10, b: 5, h: 0.68, inner: 20 });
  const cases = {
    stylus: [{ force: 3, radius: 2 }, { stepNm: m.chrStepHeight(tr).step, x: pick(tr.xs, 161), truth: pick(tr.truth, 161), measured: pick(tr.measured, 161) }],
    csi: [{ objectiveLabel: '20× Mirau' }, { stepNm: m.chrCsiStep('cu').step }],
    se: [{ theta: 70 }, { data: m.chrSeData('thermalOx', 70) }],
    xrr: [{ angle: 1 }, { data: m.chrXrrData('thermalOx') }],
    xps: [{ source: 'al', takeoff: 45 }, { peaks: m.chrXpsPeaks('thermalOx', 'al', 45), hv: 1486.6 }],
    sem: [{ kV: 5 }, { rangeNm: 300, filmNm: 100, eta: 0.3 }],
    afm: [{ mode: 'tapping', tip: 10, scan: 1 }, { grid, m: 32, lo: Math.min(...grid), hi: Math.max(...grid) }],
    tape: [{ spacing: 1 }, { removedCells: m.chrTapeCells('auSi', tape), iso: tape.iso, pct: tape.pct }],
    scratch: [{ maxLoad: 100, rate: 100 }, { lc: [scratch.Lc1 / 100, scratch.Lc2 / 100, scratch.Lc3 / 100], Lc: [scratch.Lc1, scratch.Lc2, scratch.Lc3], pts: pick(scratch.pts, 161) }],
    bend: [{ L: 10, b: 5, h: 0.68 }, { pts: bend.pts, Pc: bend.Pc }],
  };
  for (const [method, [settings, data]] of Object.entries(cases)) {
    const frames = [null, ...[0, 0.1, 0.3, 0.5, 0.7, 0.9, 1].map((p) => ({ p, t: 7 * p }))];
    for (const anim of frames) {
      const svg = chrBenchMarkup(method, settings, data, '#8899cc', anim);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${method} ${anim?.p}`);
      assert.match(svg, /cvd-lcd-digits/, method);
    }
  }
});
