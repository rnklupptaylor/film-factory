import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CHR_SAMPLES, CHR_METHODS, chrPsiDelta, chrXrayIndex, chrCriticalAngle, chrSeData, chrSeModel, chrSeMse, chrFit, chrKanaya,
  chrXpsPeaks, chrOxideThickness, chrBendG, chrBendLoad, chrKiessig, chrCsiStep, chrStylusContact, chrTapeTest, chrScratch, chrNominalNm,
  chrXrrData, chrXrrCurve, chrXrrMse, chrEdsLines, chrRaRq,
} from '../src/char-model.mjs';

test('ellipsometry: bare Si and 100 nm SiO₂ at 70°, 633 nm', () => {
  const [psi, delta] = chrPsiDelta([], 'si', 633, 70);
  assert.ok(Math.abs(psi - 10.5) < 0.2 && Math.abs(delta - 179.3) < 0.5, `${psi}, ${delta}`);
  const [p2, d2] = chrPsiDelta([{ key: 'sio2', d: 100 }], 'si', 633, 70);
  assert.ok(Math.abs(p2 - 41.0) < 0.5 && Math.abs(d2 - 79.7) < 1, `${p2}, ${d2}`);
});

test('ellipsometry fit recovers the thermal oxide thickness from a nearby guess', () => {
  const data = chrSeData('thermalOx', 70);
  const fit = chrFit({ d: 95 }, { d: [0, 250] }, (m) => chrSeMse(data, chrSeModel('thermalOx', m, 70)));
  assert.ok(Math.abs(fit.params.d - 102.4) < 0.3, `d = ${fit.params.d}`);
  assert.ok(fit.error < 0.1);
});

test('XRR: critical angle of silicon at Cu Kα is 0.223°, Kiessig spacing λ/d', () => {
  assert.ok(Math.abs(chrCriticalAngle(chrXrayIndex('si').delta) - 0.223) < 0.002);
  assert.ok(Math.abs(chrKiessig(50) - 0.15406 / 50 * 180 / Math.PI) < 1e-12);
});

test('XRR fit of the ALD film finds its thickness', () => {
  const data = chrXrrData('ald');
  const fit = chrFit({ d: 20, rho: 3.0, sigma: 0.5, sigmaSub: 0.3 }, { d: [0.2, 40], rho: [1.2, 3.6], sigma: [0, 3], sigmaSub: [0, 1.5] },
    (m) => chrXrrMse(data, chrXrrCurve('ald', m)));
  assert.ok(Math.abs(fit.params.d - 21.3) < 0.5, `d = ${fit.params.d}`);
});

test('XPS: native oxide thickness from the Si 2p ratio is independent of take-off angle', () => {
  for (const takeoff of [90, 30]) {
    const ox = chrOxideThickness(chrXpsPeaks('native', 'al', takeoff), 'al', takeoff);
    assert.ok(Math.abs(ox.d - 1.6) < 0.1, `${takeoff}°: d = ${ox.d}`);
  }
});

test('SEM: Kanaya–Okayama range in Si at 20 kV is about 4.4 µm; low kV keeps EDS in a gold film', () => {
  const R = chrKanaya('si', 20);
  assert.ok(R > 4000 && R < 4800, `R = ${R}`);
  const share = (kV) => { const { lines } = chrEdsLines('auSi', kV); const t = lines.reduce((a, l) => a + l.I, 0); return lines.filter((l) => l.film).reduce((a, l) => a + l.I, 0) / t; };
  assert.ok(share(5) > share(20));
});

test('CSI: opaque gold step is offset by phase change; envelope-only height is right', () => {
  const r = chrCsiStep('auSi');
  assert.ok(Math.abs(r.envelopeStep - r.t) < 2);
  assert.ok(Math.abs(r.step - r.t) > 10);
});

test('stylus: 1 mg scratches gold but not silicon nitride', () => {
  assert.ok(chrStylusContact('auSi', 1, 2).plastic);
  assert.ok(!chrStylusContact('nitride', 1, 2).plastic);
});

test('adhesion: tape test fails gold without adhesion layer, passes with Ti; scratch in typical ranges', () => {
  assert.equal(chrTapeTest('auSi').iso, 5);
  assert.ok(chrTapeTest('auTi').iso <= 1);
  const dlc = chrScratch('dlc').Lc2, bare = chrScratch('dlcNo').Lc2;
  assert.ok(dlc > 20 && dlc < 40 && bare < dlc);
});

test('four-point bend: G from the plateau load round-trips', () => {
  const g = { L: 10, b: 5, h: 0.675 };
  const P = chrBendLoad(10, g);
  assert.ok(Math.abs(chrBendG(P, g) - 10) < 1e-9);
});

test('roughness: Rq/Ra of a sine is π/(2√2)', () => {
  const values = Array.from({ length: 4000 }, (_, i) => Math.sin(2 * Math.PI * i / 400));
  const { Ra, Rq } = chrRaRq(values);
  assert.ok(Math.abs(Rq / Ra - Math.PI / (2 * Math.SQRT2)) < 0.01);
});

test('every method lists valid samples with a nominal thickness', () => {
  for (const [key, m] of Object.entries(CHR_METHODS)) {
    for (const s of m.samples) {
      assert.ok(CHR_SAMPLES[s], `${key}: ${s}`);
      assert.ok(chrNominalNm(CHR_SAMPLES[s]) > 0);
    }
  }
});
