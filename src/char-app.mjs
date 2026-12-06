import { CHR_TECHNIQUES, CHR_METHODS, CHR_SAMPLES, CHR_SOURCES, CHR_MATERIALS, CHR_ELEMENTS, CHR_SOURCES_XPS, CHR_OBJECTIVES, CHR_ISO2409,
  CHR_SE_WAVELENGTHS, CHR_XRR_ANGLES, CHR_CU_KA, CHR_CSI_LAMBDA, chrFilm, chrFilmThickness, chrNominalNm, chrIndex, chrSeData, chrSeModel, chrSeMse, chrFit,
  chrSePeriod, chrXrayIndex, chrCriticalAngle, chrXrrCurve, chrXrrData, chrXrrMse, chrKiessig, chrXpsPeaks, chrXpsComposition, chrXpsSpectrum,
  chrOxideThickness, chrAttenuation, chrXpsLayers, chrKanaya, chrBackscatter, chrEdsLines, chrEdsSpectrum, chrAfmScan, chrRms, chrStylusContact,
  chrStylusTrace, chrStepHeight, chrRaRq, chrCsiStep, chrCsiResolution, chrCsiSq, chrStressEnergy, chrTapeTest, chrTapeCells, chrScratchTrace,
  chrBendCurve, chrBendG, chrRandom, chrGauss, chrStockerSample, chrMeasurable } from './char-model.mjs';
import { MATERIALS } from './physics.mjs';
import { VARIANTS } from './content.mjs';
import { waferCentre } from './wafer-data.mjs';
import { makeMorphology } from './microstructure.mjs';
import { chrBenchMarkup } from './char-bench.mjs';
import { chartMarkup, sci } from './graphics.mjs';
import { FILM_OPTICS, stackColour, stackColourCSS } from './optics.mjs';

function charLab() {
  const $ = (id) => document.getElementById(id);
  const num = (value, digits = 2) => Number(value.toFixed(digits)).toString().replace('-', '−');
  const sig = (value, digits = 3) => {
    if (!Number.isFinite(value)) return '—';
    if (value !== 0 && (Math.abs(value) < 0.01 || Math.abs(value) >= 1e5)) return sci(value, digits - 1);
    return Number(value.toPrecision(digits)).toString().replace('-', '−');
  };
  const nmText = (nm) => (Math.abs(nm) >= 1000 ? `${sig(nm / 1000)} µm` : `${sig(nm)} nm`);

  // Appearance of each sample (interference colours from the film optics where
  // the film is transparent).
  const COLOURS = {
    thermalOx: stackColourCSS(stackColour('Silica', 102.4, 'silicon')),
    native: '#8d939c',
    nitride: stackColourCSS(stackColour('Silicon nitride', 149.8, 'silicon')),
    ald: stackColourCSS(stackColour('Amorphous alumina', 21.3, 'silicon')),
    solgel: stackColourCSS(stackColour([[1.31, 0], [1.315, 0], [1.32, 0]], 117.5, 'silicon')),
    auSi: '#d8b04a', auTi: '#d8b04a', cu: '#c9805a', cuNoTi: '#c9805a', cds: '#e6c23c', nip: '#a9a79f', dlc: '#34313a', dlcNo: '#34313a', tin: '#d6b347',
  };

  // Options [key, label, choices] and sliders [key, label, symbol, unit, min, max, step, values?].
  const OPTIONS = {
    stylus: [['radius', 'Stylus tip radius', [[0.7, '0.7 µm'], [2, '2 µm (standard)'], [5, '5 µm'], [12.5, '12.5 µm']]]],
    csi: [['objective', 'Objective', Object.entries(CHR_OBJECTIVES).map(([k, o]) => [k, o.label])],
      ['analysis', 'Height from', [['phase', 'Envelope and fringe phase'], ['envelope', 'Envelope only']]]],
    se: [],
    xrr: [],
    xps: [['source', 'X-ray source', Object.entries(CHR_SOURCES_XPS).map(([k, s]) => [k, s.label])]],
    sem: [],
    afm: [['mode', 'Mode', [['tapping', 'Tapping'], ['contact', 'Contact']]], ['tip', 'Tip radius', [[2, '2 nm (sharp)'], [10, '10 nm (standard)'], [30, '30 nm (worn)'], [100, '100 nm (blunt)']]],
      ['scan', 'Scan size', [[0.5, '0.5 µm'], [1, '1 µm'], [2, '2 µm'], [5, '5 µm'], [10, '10 µm']]]],
    tape: [['spacing', 'Cut spacing', [[1, '1 mm'], [2, '2 mm'], [3, '3 mm']]], ['prep', 'Surface before coating', [['clean', 'Cleaned'], ['dirty', 'Not cleaned (contaminated)']]]],
    scratch: [['substrateH', 'Substrate', [[7, 'Hardened steel (≈ 7 GPa)'], [2, 'Soft steel (≈ 2 GPa)']]], ['maxLoad', 'Load range', [[50, '0–50 N'], [100, '0–100 N'], [150, '0–150 N']]]],
    bend: [['h', 'Si beam thickness h', [[0.525, '0.525 mm (100 mm wafer)'], [0.675, '0.675 mm (150 mm wafer)'], [0.725, '0.725 mm (200 mm wafer)']]]],
  };
  const SLIDERS = {
    stylus: [['force', 'Stylus force', 'F', 'mg', 0, 7, 1, [0.03, 0.1, 0.3, 1, 3, 5, 10, 15]]],
    csi: [],
    se: [['theta', 'Angle of incidence', 'θ', '°', 45, 80, 1]],
    xrr: [['angle', 'Detector angle', '2θ', '°', 0.1, 6, 0.01]],
    xps: [['takeoff', 'Take-off angle', 'θ', '°', 10, 90, 5]],
    sem: [['kV', 'Beam energy', 'E_0', 'keV', 0, 7, 1, [1, 2, 3, 5, 10, 15, 20, 30]]],
    afm: [],
    tape: [],
    scratch: [],
    bend: [['L', 'Inner to outer pin', 'L', 'mm', 5, 15, 0.5], ['b', 'Beam width', 'b', 'mm', 2, 8, 0.5]],
  };
  const DEFAULTS = {
    stylus: { force: 3, radius: 2 }, csi: { objective: 'x20', analysis: 'phase' }, se: { theta: 70 }, xrr: { angle: 1 },
    xps: { source: 'al', takeoff: 90, region: null }, sem: { kV: 3 }, afm: { mode: 'tapping', tip: 10, scan: 1 },
    tape: { spacing: 1, prep: 'clean' }, scratch: { substrateH: 7, maxLoad: 100, rate: 100 }, bend: { L: 10, b: 5, h: 0.675, inner: 20 },
  };

  let technique = 'profile';
  let method = 'stylus';
  let sampleId = 'thermalOx';
  let settings = { ...DEFAULTS.stylus };
  let model = {};
  let plot = 'profile';
  let labels = true;
  const MEASURE_SECONDS = 7;
  let measuring = false;
  let progress = 1;
  let lastFrame = 0;
  let fitNote = '';
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) { if (cache.size > 60) cache.clear(); cache.set(key, fn()); } return cache.get(key); };

  const sample = () => CHR_SAMPLES[sampleId];
  const nominal = () => chrNominalNm(sample());
  const mainFilm = () => chrFilm(sample());
  const p = () => (measuring ? progress : 1);

  // ---------------------------------------------------------------- model fit
  function modelSpec() {
    const n = nominal(), film = mainFilm();
    if (method === 'se') {
      const dMax = n < 5 ? 5 : Math.min(400, Math.ceil(n * 2.5 / 10) * 10);
      const spec = [['d', 'Film thickness', 'd', 'nm', 0, dMax, dMax <= 5 ? 0.01 : dMax / 1000]];
      if (film.porosity !== undefined) spec.push(['porosity', 'Porosity', 'P', '%', 0, 0.6, 0.005]);
      return spec;
    }
    if (method === 'xrr') {
      const dMax = n < 5 ? 6 : Math.ceil(n * 1.6 / 10) * 10;
      const rho = CHR_MATERIALS[film.mat].rho;
      return [['d', 'Film thickness', 'd', 'nm', 0.2, dMax, dMax <= 6 ? 0.01 : 0.05],
        ['rho', 'Film density', 'ρ', 'g/cm³', Number((rho * 0.4).toFixed(2)), Number((rho * 1.2).toFixed(2)), 0.01],
        ['sigma', 'Surface roughness', 'σ', 'nm', 0, 3, 0.01], ['sigmaSub', 'Substrate roughness', 'σ_sub', 'nm', 0, 1.5, 0.01]];
    }
    return [];
  }
  function newModel() {
    const n = nominal(), film = mainFilm();
    if (method === 'se') return { d: n, ...(film.porosity !== undefined ? { porosity: 0 } : {}) };
    if (method === 'xrr') return { d: n, rho: CHR_MATERIALS[film.mat].rho, sigma: 0.5, sigmaSub: 0.3 };
    return {};
  }

  const seData = () => memo(`se|${sampleId}|${settings.theta}`, () => chrSeData(sampleId, settings.theta));
  const seModel = (m = model) => chrSeModel(sampleId, m, settings.theta);
  const xrrData = () => memo(`xrr|${sampleId}`, () => chrXrrData(sampleId));
  const xrrModel = (m = model) => chrXrrCurve(sampleId, m);
  const modelError = (m = model) => (method === 'se' ? chrSeMse(seData(), seModel(m)) : chrXrrMse(xrrData(), xrrModel(m)));

  function fit() {
    const bounds = Object.fromEntries(modelSpec().map(([key, , , , min, max]) => [key, [min, max]]));
    const before = modelError();
    let error;
    if (method === 'xrr') {
      // fit on every second angle for speed
      const data = xrrData().filter((_, i) => i % 2 === 0);
      const angles = data.map((d) => d[0]);
      error = (m) => chrXrrMse(data, chrXrrCurve(sampleId, m, angles));
    } else error = (m) => chrSeMse(seData(), seModel(m));
    const result = chrFit(model, bounds, error);
    model = result.params;
    const after = modelError();
    fitNote = after < before - 1e-9 ? `Fit improved the error from ${sig(before)} to ${sig(after)}${method === 'se' ? '°' : ''}.` : 'The fit is already at a minimum near this guess.';
    renderModel();
    update();
  }

  // ---------------------------------------------------------------- controls
  function renderTechniques() {
    $('chr-techniques').innerHTML = Object.entries(CHR_TECHNIQUES).map(([key, t]) =>
      `<button type="button" data-chr-technique="${key}" aria-pressed="${key === technique}">${t.label}</button>`).join('');
  }

  function renderSettings() {
    const info = CHR_METHODS[method];
    $('chr-method-title').textContent = info.title;
    $('chr-summary').textContent = info.summary;
    $('chr-method').innerHTML = CHR_TECHNIQUES[technique].methods.map((m) => `<option value="${m}">${CHR_METHODS[m].label}</option>`).join('');
    $('chr-method').value = method;
    $('chr-method').disabled = CHR_TECHNIQUES[technique].methods.length === 1;
    const stocked = stockerSampleIds();
    const usable = stocked.filter((id) => chrMeasurable(method, CHR_SAMPLES[id]));
    const stockerGroup = usable.length ? usable.map((s) => `<option value="${s}">${CHR_SAMPLES[s].label}</option>`).join('')
      : `<option disabled>${stocked.length ? 'No Stocker wafer suits this instrument' : 'Empty: make a wafer in the Atom Shop, then Add to Stocker'}</option>`;
    $('chr-sample').innerHTML = `<optgroup label="Reference samples">${info.samples.map((s) => `<option value="${s}">${CHR_SAMPLES[s].label}</option>`).join('')}</optgroup>
      <optgroup label="From the Stocker">${stockerGroup}</optgroup>`;
    $('chr-sample').value = sampleId;
    renderSampleNote();
    const options = [...OPTIONS[method]];
    if (method === 'xps') options.push(['region', 'Detail region', xpsRegions().map((el) => [el, `${el} ${CHR_ELEMENTS[el].xps[0][0]}`])]);
    $('chr-options').innerHTML = options.map(([key, label, choices]) =>
      `<label class="setting-select"><span>${label}</span><select data-chr-option="${key}">${choices.map(([v, t]) =>
        `<option value="${v}" ${String(settings[key]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('');
    $('chr-instrument').hidden = SLIDERS[method].length === 0;
    $('chr-sliders').innerHTML = SLIDERS[method].map((spec) => sliderMarkup(spec, settings, 'chr-setting', 'data-chr-key')).join('');
    $('chr-hardware').textContent = `${info.hardware} Measures: ${info.measures.toLowerCase()}.`;
    renderModel();
  }

  // Wafers in the Stocker (saved in this browser by the Atom Shop) become samples.
  const CHR_STOCKER_KEY = 'film-factory-wafer-stocker-v1';
  const stockerSamples = new Map();
  function stockerSampleIds() {
    let wafers = [];
    try { wafers = JSON.parse(localStorage.getItem(CHR_STOCKER_KEY) ?? 'null')?.wafers ?? []; } catch { wafers = []; }
    const ids = [];
    for (const wafer of Array.isArray(wafers) ? wafers : []) {
      if (!wafer || typeof wafer.id !== 'string' || !Array.isArray(wafer.profile) || !MATERIALS[wafer.film]) continue;
      const id = `stocker-${wafer.id}`;
      if (!stockerSamples.has(id)) {
        let roughness = null;
        try {
          if (Array.isArray(wafer.surface?.segments)) roughness = makeMorphology({ segments: wafer.surface.segments, reference: wafer.surface.reference ?? 0, summaryOnly: true }).roughnessNm;
        } catch { roughness = null; }
        const made = chrStockerSample({ film: wafer.film, centre: waferCentre(wafer.profile), roughness, substrate: wafer.settings?.wafer,
          sputtered: VARIANTS[wafer.variant]?.family === 'sputtering', short: wafer.id.slice(-5).toUpperCase() });
        stockerSamples.set(id, made);
        if (made) {
          CHR_SAMPLES[id] = made;
          const name = MATERIALS[wafer.film].name;
          const t = chrFilm(made).t;
          COLOURS[id] = FILM_OPTICS[name] ? stackColourCSS(stackColour(name, t, wafer.settings?.wafer ?? 'silicon')) : MATERIALS[wafer.film].colour ?? '#a0a8b0';
        }
      }
      if (stockerSamples.get(id)) ids.push(id);
    }
    return ids;
  }
  const sampleAllowed = (id) => CHR_METHODS[method].samples.includes(id) || Boolean(CHR_SAMPLES[id]?.stocker && chrMeasurable(method, CHR_SAMPLES[id]));

  function renderSampleNote() {
    const s = sample();
    const stack = [...s.layers.map((l) => CHR_MATERIALS[l.mat].label), CHR_MATERIALS[s.substrate].label].join(' / ');
    $('chr-sample-note').innerHTML = `<span><b>Made in:</b> ${s.from}</span><span><b>Nominal:</b> ${s.nominal}</span><span><b>Stack:</b> ${stack}</span>`;
    $('chr-experiment-sample').textContent = `${s.label} · nominal ${s.nominal}`;
  }

  const symbolHtml = (symbol) => (symbol.includes('_') ? `${symbol.split('_')[0]}<sub>${symbol.split('_')[1]}</sub>` : symbol);
  function sliderText(spec, value) {
    const [key, , , unit] = spec;
    if (unit === '%') return `${num(value * 100, 1)} %`;
    const digits = key === 'force' ? (value < 1 ? 2 : 0) : key === 'angle' ? 2 : key === 'rho' || key.startsWith('sigma') ? 2 : Math.abs(value) < 10 ? 2 : 1;
    return `${num(value, digits)} ${unit}`;
  }
  function sliderMarkup(spec, values, prefix, attr) {
    const [key, label, symbol, , min, max, step, list] = spec;
    const value = values[key];
    const position = list ? Math.max(0, list.indexOf(value)) : value;
    return `<div class="slider"><label for="${prefix}-${key}">${label} <i>${symbolHtml(symbol)}</i></label>
      <input id="${prefix}-${key}" type="range" min="${min}" max="${list ? list.length - 1 : max}" step="${list ? 1 : step}" value="${position}" ${attr}="${key}" aria-valuetext="${sliderText(spec, value)}">
      <output id="${prefix}-value-${key}" for="${prefix}-${key}">${sliderText(spec, value)}</output></div>`;
  }

  function renderModel() {
    const spec = modelSpec();
    $('chr-model').hidden = spec.length === 0;
    if (!spec.length) { $('chr-model-sliders').innerHTML = ''; $('chr-model-error').innerHTML = ''; return; }
    $('chr-model-sliders').innerHTML = spec.map((s) => sliderMarkup(s, model, 'chr-model', 'data-chr-model')).join('');
    renderModelError();
  }
  function renderModelError() {
    if (!modelSpec().length) return;
    $('chr-model-error').innerHTML = `${method === 'se' ? 'Fit error (rms of Ψ and Δ)' : 'Fit error (rms of log₁₀ R)'}: <b>${sig(modelError())}${method === 'se' ? '°' : ''}</b>${fitNote ? `<br>${fitNote}` : ''}`;
  }

  function defaultRegion() {
    const regions = xpsRegions();
    return Object.keys(CHR_MATERIALS[mainFilm().mat].atoms).find((el) => regions.includes(el)) ?? regions[0];
  }
  function xpsRegions() {
    const els = new Set();
    for (const layer of chrXpsLayers(sampleId)) for (const el of Object.keys(CHR_MATERIALS[layer.mat].atoms)) if (CHR_ELEMENTS[el].xps) els.add(el);
    return [...els];
  }

  // ---------------------------------------------------------------- update
  function update({ bench = true } = {}) {
    renderMetrics();
    renderPlot();
    renderModelError();
    if (bench) renderBench();
  }

  // Numbers the instrument drawing shows live while it measures (readouts, the
  // stylus path, the AFM line being scanned).
  const pick = (arr, n) => Array.from({ length: n }, (_, i) => arr[Math.round(i * (arr.length - 1) / (n - 1))]);
  function benchData() {
    switch (method) {
      case 'stylus': { const d = stylus(); const idx = pick(d.trace.xs.map((_, i) => i), 161);
        return { stepNm: d.step.step, x: idx.map((i) => d.trace.xs[i]), truth: idx.map((i) => d.trace.truth[i]), measured: idx.map((i) => d.trace.measured[i]) }; }
      case 'csi': { const d = csi(); return { stepNm: d.step, transparent: d.transparent }; }
      case 'se': return { data: seData() };
      case 'xrr': return { data: xrrData() };
      case 'xps': return { peaks: xpsPeaks().map(({ label, BE, area, auger }) => ({ label, BE, area, auger })), hv: CHR_SOURCES_XPS[settings.source].hv };
      case 'sem': return { rangeNm: chrKanaya(mainFilm().mat, settings.kV, mainFilm().porosity ?? 0), filmNm: chrFilmThickness(sample()), eta: chrBackscatter(mainFilm().mat) };
      case 'afm': { const { image, Sq } = afm(); const n = image.n, m = 32, step = n / m;
        const grid = Array.from({ length: m * m }, (_, i) => image.z[Math.floor((i % m) * step) + Math.floor(Math.floor(i / m) * step) * n]);
        return { grid, m, Sq, lo: Math.min(...grid), hi: Math.max(...grid) }; }
      case 'tape': { const t = tape(); return { removedCells: chrTapeCells(sampleId, t), iso: t.iso, pct: t.pct }; }
      case 'scratch': { const r = scratch(), m = Number(settings.maxLoad); return { lc: [r.Lc1 / m, r.Lc2 / m, r.Lc3 / m], Lc: [r.Lc1, r.Lc2, r.Lc3], pts: pick(r.pts, 161) }; }
      case 'bend': { const r = bend(); return { pts: r.pts, Pc: r.Pc }; }
      default: return {};
    }
  }

  function renderBench() {
    const art = $('chr-bench-art');
    const s = { ...settings, objectiveLabel: CHR_OBJECTIVES[settings.objective]?.label };
    art.innerHTML = chrBenchMarkup(method, s, benchData(), COLOURS[sampleId], measuring ? { p: progress, t: progress * MEASURE_SECONDS } : null);
    art.classList.toggle('hide-labels', !labels);
    $('chr-status').textContent = measuring ? `Measuring ${num(progress * 100, 0)} %` : 'Ready';
  }

  // ---------------------------------------------------------------- data
  const stylus = () => memo(`stylus|${sampleId}|${settings.force}|${settings.radius}`, () => {
    const trace = chrStylusTrace(sampleId, { forceMg: settings.force, radiusUm: Number(settings.radius) });
    const step = chrStepHeight(trace);
    return { trace, step, rough: chrRaRq(step.film), contact: chrStylusContact(sampleId, settings.force, Number(settings.radius)) };
  });
  const csi = () => memo(`csi|${sampleId}`, () => chrCsiStep(sampleId));
  const tape = () => chrTapeTest(sampleId, { spacing: Number(settings.spacing), prep: settings.prep });
  const scratch = () => memo(`scratch|${sampleId}|${settings.substrateH}|${settings.maxLoad}`, () => chrScratchTrace(sampleId, { substrateH: Number(settings.substrateH), rate: 100 }, Number(settings.maxLoad)));
  const geometry = () => ({ L: settings.L, b: settings.b, h: Number(settings.h), inner: 20 });
  const bend = () => chrBendCurve(sampleId, geometry());
  const xpsPeaks = () => chrXpsPeaks(sampleId, settings.source, settings.takeoff);
  const afm = () => memo(`afm|${sampleId}|${settings.scan}|${settings.tip}|${settings.mode}`, () => chrAfmScan(sampleId, { scan: Number(settings.scan), tip: Number(settings.tip), mode: settings.mode }));
  const eds = () => chrEdsLines(sampleId, settings.kV);
  const cut = (points, f = p()) => points.slice(0, Math.max(2, Math.ceil(points.length * f)));

  // ---------------------------------------------------------------- metrics
  function renderMetrics() {
    let values = [];
    const s = sample();
    switch (method) {
      case 'stylus': { const d = stylus(); values = [['Step height', nmText(d.step.step), ''], ['R<sub>a</sub> on the film', sig(d.rough.Ra, 2), 'nm'], ['R<sub>q</sub> on the film', sig(d.rough.Rq, 2), 'nm'],
        ['Contact pressure p<sub>0</sub>', sig(d.contact.p0, 2), d.contact.plastic ? 'GPa · scratches' : 'GPa · elastic']]; break; }
      case 'csi': { const d = csi(), o = CHR_OBJECTIVES[settings.objective]; values = [['Step height', nmText(settings.analysis === 'phase' ? d.step : d.envelopeStep), ''], ['Lateral resolution', num(chrCsiResolution(o.NA) / 1000, 2), 'µm'],
        ['S<sub>q</sub> (CSI)', sig(chrCsiSq(sampleId, o.NA), 2), 'nm'], ['Field of view', String(o.field), 'µm']]; break; }
      case 'se': { values = [['Model thickness d', nmText(model.d), ''], ['Fit error', sig(modelError(), 2), '°'], ['Angle θ', num(settings.theta, 0), '°'],
        model.porosity !== undefined ? ['Model porosity', num(model.porosity * 100, 1), '%'] : ['Δ period at 633 nm', mainFilm().mat === 'au' || mainFilm().mat === 'cu' ? 'Opaque' : nmText(chrSePeriod(chrIndex(CHR_MATERIALS[mainFilm().mat].optics, 633)[0], 633, settings.theta)), '']]; break; }
      case 'xrr': { values = [['Model thickness d', nmText(model.d), ''], ['Density ρ', num(model.rho, 2), 'g/cm³'], ['Roughness σ', num(model.sigma, 2), 'nm'], ['Fit error', sig(modelError(), 2), 'log₁₀ R']]; break; }
      case 'xps': { const comp = chrXpsComposition(xpsPeaks()); const L = chrAttenuation(mainFilm().mat, CHR_SOURCES_XPS[settings.source].hv - 285);
        values = [['Information depth 3λ sin θ', num(3 * L * Math.sin(settings.takeoff * Math.PI / 180), 1), 'nm'], ...comp.slice(0, 3).map(([el, v]) => [`${el}`, num(v, 1), 'at.%'])]; break; }
      case 'sem': { const R = chrKanaya(mainFilm().mat, settings.kV, mainFilm().porosity ?? 0); const share = edsFilmShare();
        values = [['Electron range in the film', nmText(R), ''], ['Nominal film', s.nominal, ''], ['BSE coefficient η', num(chrBackscatter(mainFilm().mat), 2), CHR_MATERIALS[mainFilm().mat].label],
          ['EDS signal from the film', num(100 * share, 0), '%']]; break; }
      case 'afm': { const d = afm(); values = [['S<sub>q</sub> measured', sig(d.Sq, 2), 'nm'], ['Pixel size', num(Number(settings.scan) * 1000 / 128, 1), 'nm'], ['Tip radius', String(settings.tip), 'nm'], ['Scan', `${settings.scan} × ${settings.scan}`, 'µm']]; break; }
      case 'tape': { const t = tape(); values = [['ISO 2409 class', String(t.iso), t.iso <= 1 ? 'pass' : 'fail'], ['Area detached', num(t.pct, t.pct < 1 ? 1 : 0), '%'],
        ['Stored stress energy G<sub>s</sub>', sig(t.Gs, 2), 'J/m²'], ['Cut spacing', String(settings.spacing), 'mm']]; break; }
      case 'scratch': { const r = scratch(); values = [['L<sub>c1</sub> first cracks', num(r.Lc1, 1), 'N'], ['L<sub>c2</sub> delamination', num(r.Lc2, 1), 'N'], ['L<sub>c3</sub> substrate exposed', num(r.Lc3, 1), 'N'], ['Adhesion', r.rating, '']]; break; }
      case 'bend': { const r = bend(); values = [['Plateau load P<sub>c</sub>', num(r.Pc, 2), 'N'], ['Fracture energy G<sub>c</sub>', sig(chrBendG(r.Pc, geometry()), 3), 'J/m²'], ['Pin distance L', num(settings.L, 1), 'mm'], ['Beam h × b', `${settings.h} × ${settings.b}`, 'mm']]; break; }
      default: values = [];
    }
    $('chr-metrics').innerHTML = values.map(([label, value, unit]) => `<div class="metric"><dt>${label}</dt><dd>${value} <small>${unit}</small></dd></div>`).join('');
  }

  function edsFilmShare() {
    const lines = eds().lines;
    const total = lines.reduce((a, l) => a + l.I, 0) || 1;
    return lines.reduce((a, l) => a + (l.film ? l.I : 0), 0) / total;
  }

  // ---------------------------------------------------------------- plots
  const legendHtml = (items) => `<p class="cvd-chart-legend">${items.map(([colour, label, dashed, dot]) =>
    `<span><i style="${dot ? `width:7px;height:7px;border-radius:50%;background:${colour}` : `border-top:${dashed ? '2px dashed' : '3px solid'} ${colour}`}"></i><span>${label}</span></span>`).join('')}</p>`;
  const sources = (keys) => `<p class="cvd-sources">${keys.map((k) => CHR_SOURCES[k]).map((s) => s.href
    ? `<a href="${s.href}" target="_blank" rel="noopener noreferrer">${s.label}</a>` : `<span>${s.label}</span>`).join('')}</p>`;
  const readout = (rows, wide = false) => `<dl class="cvd-readout${wide ? ' wide' : ''}">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const niceMax = (v) => { const e = 10 ** Math.floor(Math.log10(v)); const m = v / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e; };
  // Axis range [a, a + 4s] with a round tick step s, covering lo..hi (charts draw four intervals).
  const niceDomain = (lo, hi) => {
    if (!(hi > lo)) hi = lo + (Math.abs(lo) || 1);
    const e = 10 ** Math.floor(Math.log10((hi - lo) / 4));
    for (const m of [1, 2, 2.5, 3, 4, 5, 10, 20, 25, 30, 40, 50]) {
      const step = m * e, a = Math.floor(lo / step + 1e-9) * step;
      if (a + 4 * step >= hi - 1e-9) return [a, a + 4 * step];
    }
    return [lo, hi];
  };
  const upTo = (hi) => niceDomain(0, hi);

  const PLOT_TITLES = { profile: 'Profile', contact: 'Contact', roughness: 'Roughness', signal: 'Correlogram', lateral: 'Lateral resolution', psi: 'Ψ(λ)', delta: 'Δ(λ)', mse: 'Fit error',
    curve: 'Reflectivity', density: 'Density profile', survey: 'Survey', region: 'Detail', depth: 'Depth', volume: 'Interaction volume', eds: 'EDS', contrast: 'Cross-section',
    image: 'Image', line: 'Line profile', stats: 'Heights', grid: 'Lattice', energy: 'Energy balance', trace: 'Signals', track: 'Track', load: 'Load curve' };
  const SOURCES = { stylus: ['dektak', 'johnson', 'iso25178'], csi: ['degroot', 'ri'], se: ['fujiwara', 'ri'], xrr: ['parratt', 'nevot', 'henke'],
    xps: ['nistXps', 'moulder', 'wagner', 'seahDench', 'seahSpencer'], sem: ['goldstein', 'kanaya', 'nistXray'], afm: ['villarrubia', 'iso25178'],
    tape: ['iso2409', 'hutchinson'], scratch: ['astmC1624', 'bull'], bend: ['charalambides', 'dauskardt', 'iec62047'] };

  function renderPlotNav() {
    const plots = CHR_METHODS[method].plots;
    if (!plots.includes(plot)) plot = plots[0];
    $('chr-plot-nav').innerHTML = plots.map((key) => `<button type="button" data-chr-plot="${key}" aria-pressed="${key === plot}">${PLOT_TITLES[key]}</button>`).join('');
  }

  function renderPlot() {
    renderPlotNav();
    const view = VIEWS[plot]();
    $('chr-plot-meta').textContent = view.meta ?? '';
    $('chr-graphic').innerHTML = view.markup ?? '';
    $('chr-graphic').hidden = !view.markup;
    $('chr-extra').innerHTML = view.extra ?? '';
    $('chr-caption').innerHTML = view.caption ?? '';
    $('chr-source-list').innerHTML = sources(SOURCES[method]);
  }

  // Greyscale image from a height or intensity map (Robin's rule: no false colour).
  function greyImage(values, n, w = n, { lo, hi } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = values.length / w;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(canvas.width, canvas.height);
    let min = lo ?? Infinity, max = hi ?? -Infinity;
    if (lo === undefined) for (const v of values) { if (v < min) min = v; if (v > max) max = v; }
    for (let i = 0; i < values.length; i++) {
      const g = Math.round(255 * Math.min(1, Math.max(0, (values[i] - min) / (max - min || 1))));
      img.data.set([g, g, g, 255], 4 * i);
    }
    ctx.putImageData(img, 0, 0);
    return { url: canvas.toDataURL(), min, max };
  }

  const VIEWS = {
    // ----------------------------------------------------------- stylus
    profile() {
      const d = stylus(), tr = d.trace, um = tr.t >= 2000;
      const f = um ? 1e-3 : 1;
      const pts = cut(tr.xs.map((x, i) => [x, tr.measured[i] * f]));
      const ideal = tr.xs.map((x, i) => [x, tr.ideal[i] * f]);
      const all = tr.measured.map((v) => v * f);
      const lo = Math.min(...all, 0), hi = Math.max(...all);
      const pad = (hi - lo) * 0.15;
      return {
        meta: `${tr.xs.length - 1} steps of ${num(tr.xs[1] - tr.xs[0], 1)} µm`,
        markup: chartMarkup({ title: 'Stylus profile', xLabel: 'Position x (µm)', yLabel: `Height z (${um ? 'µm' : 'nm'})`, xDomain: [-200, 200], yDomain: niceDomain(lo - pad, hi + pad),
          lines: [{ points: ideal, dashed: true, stroke: 'var(--muted)' }, { points: pts }] }),
        extra: legendHtml([['var(--plot)', 'Measured trace'], ['var(--muted)', 'Film edge without roughness', true]]) + readout([['Step height (mean film − mean substrate)', nmText(d.step.step)],
          ['Nominal thickness', sample().nominal], ['Groove ploughed by the stylus', d.contact.plastic ? nmText(d.contact.groove) : 'None (elastic contact)'], ['Width of the masked edge', `${num(tr.edge, 1)} µm`]], true),
        caption: 'The step height is the difference between the mean levels on the film and on the substrate, away from the edge (a masked edge, lift-off, an etched step or a scratch is needed). A noise floor of 0.3 nm rms is included, about the DektakXT repeatability.',
      };
    },
    contact() {
      const R = Number(settings.radius);
      const d = stylus().contact;
      const pts = Array.from({ length: 61 }, (_, i) => { const lf = -2 + 4 * i / 60; return [lf, chrStylusContact(sampleId, 10 ** lf, R).p0]; });
      const yDom = upTo(Math.max(d.limit * 1.3, ...pts.map((q) => q[1])));
      return {
        meta: 'Hertz contact',
        markup: chartMarkup({ title: 'Contact pressure', xLabel: 'Stylus force F (mg)', yLabel: 'Peak pressure p₀ (GPa)', xLog: true, xDomain: [-2, 2], yDomain: yDom,
          lines: [{ points: [[-2, d.limit], [2, d.limit]], dashed: true, stroke: 'var(--loss)' }, { points: pts }], marker: [Math.log10(settings.force), d.p0] }),
        extra: legendHtml([['var(--loss)', `Yield onset 0.53 H = ${num(d.limit, 2)} GPa`, true], ['var(--plot)', `p₀ for a ${R} µm tip`]]) + readout([['Contact radius a', nmText(d.a)], ['Reduced modulus E*', `${num(d.Estar, 0)} GPa`],
          ['Film hardness H', `${num(d.H, 1)} GPa`], ['Groove depth', d.plastic ? nmText(d.groove) : '0']]),
        caption: 'Hertz contact of a sphere: p₀ = (6FE*²/(π³R²))<sup>1/3</sup>. Yield begins at p₀ ≈ 1.6 Y with Y ≈ H/3 (Johnson), so soft films such as gold, CdS and porous sol-gel are scratched even at 1 mg. Stylus profilometry is therefore not ideal for sensitive coatings, though the force can be adjusted (0.03–15 mg on a DektakXT). Hardness values typical, approximate.',
      };
    },
    roughness() {
      const d = stylus(), dev = d.rough.dev;
      const xs = d.trace.xs.filter((x) => x > d.trace.edge / 2 + 20);
      const pts = cut(xs.map((x, i) => [x, dev[i]]));
      const m = niceDomain(0, Math.max(0.5, ...dev.map(Math.abs)) * 1.1 * 2)[1] / 2;
      return {
        meta: `${xs.length} points on the film`,
        markup: chartMarkup({ title: 'Roughness profile', xLabel: 'Position x (µm)', yLabel: 'Deviation from the mean line z (nm)', xDomain: [0, 200], yDomain: [-m, m],
          lines: [{ points: pts }, ...[d.rough.Rq, -d.rough.Rq].map((v) => ({ points: [[xs[0], v], [200, v]], dashed: true, stroke: '#d08a3c' })),
            ...[d.rough.Ra, -d.rough.Ra].map((v) => ({ points: [[xs[0], v], [200, v]], dashed: true, stroke: '#5fae7b' }))] }),
        extra: legendHtml([['#5fae7b', `±R<sub>a</sub> = ${sig(d.rough.Ra, 2)} nm`, true], ['#d08a3c', `±R<sub>q</sub> = ${sig(d.rough.Rq, 2)} nm`, true]])
          + readout([['R<sub>q</sub>/R<sub>a</sub>', num(d.rough.Rq / d.rough.Ra, 2)], ['Tip contact width', `≈ ${num(2 * d.trace.lateral, 2)} µm`], ['Feature size of the film', nmText(sample().corr)], ['rms roughness of the film', `${num(mainFilm().rough, 1)} nm`]]),
        caption: 'R<sub>a</sub> = (1/L)∫|z(x)|dx and R<sub>q</sub> = √((1/L)∫z(x)²dx) after removing the mean line (ISO 21920-2). R<sub>q</sub>/R<sub>a</sub> ≈ 1.25 for normally distributed heights. The tip rides over features narrower than its contact width, so a stylus underestimates the roughness of fine-grained films; compare AFM.',
      };
    },

    // ----------------------------------------------------------- CSI
    signal() {
      const d = csi();
      const env = settings.analysis === 'envelope';
      const film = d.film.pts, sub = d.sub.pts;
      const f = (pts, shift = 0) => cut(pts.map(([z, I]) => [(z + shift) / 1000, I]));
      const hFilm = env ? d.film.envelope : d.film.height;
      const yMax = Math.max(...film.map((q) => q[1]), ...sub.map((q) => q[1])) * 1.08;
      const lo = Math.min(film[0][0], sub[0][0]) / 1000, hi = Math.max(film.at(-1)[0], sub.at(-1)[0]) / 1000;
      return {
        meta: `λ = ${CHR_CSI_LAMBDA} nm, white light`,
        markup: chartMarkup({ title: 'Correlogram', xLabel: 'Scan height z (µm)', yLabel: 'Camera signal I (a.u.)', xDomain: niceDomain(lo, hi), yDomain: upTo(yMax),
          lines: [{ points: f(sub), stroke: 'var(--muted)' }, { points: f(film) }], vlines: [{ x: hFilm / 1000, label: 'film', stroke: 'var(--plot)' }, { x: (env ? d.sub.envelope : d.sub.height) / 1000, label: 'substrate' }] }),
        extra: legendHtml([['var(--plot)', 'Pixel on the film'], ['var(--muted)', 'Pixel on the bare substrate']]) + readout([['Step height (measured)', nmText(env ? d.envelopeStep : d.step)], ['Nominal', sample().nominal],
          ['Reflections', d.transparent ? `Top surface and buried interface${d.separated ? ' (separate envelopes)' : ' (overlapping envelopes)'}` : 'Top surface only (opaque film)']], true),
        caption: d.transparent
          ? `${d.separated ? 'The film is thicker than the coherence length, so the buried interface gives a second envelope. Measuring the surface needs the first envelope; the gap between the two is the optical thickness n<sub>g</sub>t. ' : 'The film is thinner than the coherence length (≈ 1.2 µm), so the reflections from the surface and the buried interface overlap and the height is wrong. Here the stronger reflection from the substrate, delayed by the optical thickness of the film, dominates. '}Multiple reflections in transparent stacks are a known limitation of interferometry; thin-film models are needed (de Groot).`
          : `${env ? 'The envelope peak gives the height without fringe-phase errors but with less precision. ' : 'Phase refinement gives sub-nanometre precision, but light reflected from different materials has a different phase change: here the gold film appears offset by tens of nanometres (de Groot). '}The coherence envelope (≈ 1.2 µm wide) is set by the bandwidth of the white light.`,
      };
    },
    lateral() {
      const o = CHR_OBJECTIVES[settings.objective];
      const pts = Array.from({ length: 51 }, (_, i) => { const NA = 0.05 + 0.9 * i / 50; return [NA, chrCsiSq(sampleId, NA)]; });
      const truth = (sample().layers[0].surface ? sample().layers[1] : sample().layers[0]).rough;
      const yDom = upTo(truth * 1.15);
      return {
        meta: `${o.label}`,
        markup: chartMarkup({ title: 'Roughness by CSI', xLabel: 'Numerical aperture NA', yLabel: 'Areal roughness Sq (nm)', xDomain: [0, 1], yDomain: yDom,
          lines: [{ points: [[0, truth], [1, truth]], dashed: true, stroke: 'var(--muted)' }, { points: pts }], marker: [o.NA, chrCsiSq(sampleId, o.NA)] }),
        extra: legendHtml([['var(--plot)', 'S<sub>q</sub> measured by CSI'], ['var(--muted)', 'S<sub>q</sub> of the film (AFM)', true]]) + readout([['Lateral resolution 0.61 λ/NA', `${num(chrCsiResolution(o.NA) / 1000, 2)} µm`],
          ['Field of view', `${o.field} µm`], ['Feature size of the film', nmText(sample().corr)], ['Magnification', `${o.mag}×`]]),
        caption: 'Height resolution is sub-nanometre, but the lateral resolution is limited by diffraction. Surface features smaller than the optical spot are averaged, so S<sub>q</sub> is too low for fine-grained films. Higher NA objectives resolve more but see a smaller field. Filtering model: Gaussian point-spread function with FWHM 0.51 λ/NA; noise floor 0.05 nm (illustrative).',
      };
    },

    // ----------------------------------------------------------- SE
    psi() { return seView('psi'); },
    delta() { return seView('delta'); },
    mse() {
      const spec = modelSpec()[0];
      const dMax = spec[5];
      const pts = Array.from({ length: 121 }, (_, i) => { const dd = Math.max(0, dMax * i / 120); return [dd, chrSeMse(seData(), seModel({ ...model, d: dd }))]; });
      const yDom = upTo(Math.max(...pts.map((q) => q[1])) * 1.05);
      const film = mainFilm();
      const opaque = CHR_MATERIALS[film.mat].metal && film.t > 80;
      const n633 = chrIndex(CHR_MATERIALS[film.mat].optics, 633, model.porosity ?? film.porosity ?? 0)[0];
      return {
        meta: 'Error vs d',
        markup: chartMarkup({ title: 'Fit error', xLabel: 'Model thickness d (nm)', yLabel: 'Fit error (degrees)', xDomain: [0, dMax], yDomain: yDom, lines: [{ points: pts }], marker: [model.d, modelError()] }),
        extra: readout([['Model thickness d', nmText(model.d)], ['Fit error', `${sig(modelError())}°`], ...(opaque ? [] : [['Δ repeats every', nmText(chrSePeriod(n633, 633, settings.theta)) + ' at 633 nm']])]),
        caption: opaque ? 'The metal is opaque: light does not reach the bottom of the film, so Ψ and Δ hardly change with d and the thickness cannot be found. Ellipsometry measures films that light can pass through.'
          : 'The fit error has several minima because Δ repeats when the film phase thickness β = 2π(d/λ)n cos θ₁ grows by π. A fit started from a poor guess stops in the nearest minimum. Using many wavelengths makes the right minimum the deepest: the more data, the fewer assumptions.',
      };
    },

    // ----------------------------------------------------------- XRR
    curve() {
      const data = xrrData(), m = xrrModel();
      const toQ = (tt) => tt;
      const dataPts = cut(data.map(([tt, R]) => [toQ(tt), Math.log10(R)]));
      const modelPts = m.map(([tt, R]) => [toQ(tt), Math.log10(R)]);
      const film = mainFilm();
      const thF = chrCriticalAngle(chrXrayIndex(film.mat, model.rho).delta), thS = chrCriticalAngle(chrXrayIndex(sample().substrate).delta);
      const fringe = chrKiessig(model.d);
      return {
        meta: 'Cu Kα, λ = 0.154 nm',
        markup: chartMarkup({ title: 'X-ray reflectivity', xLabel: 'Detector angle 2θ (°)', yLabel: 'Reflectivity R', log: true, xDomain: [0, 6], yDomain: [-8, 0],
          scatter: [{ points: dataPts, r: 1.6 }], lines: [{ points: modelPts, stroke: '#d08a3c' }], vlines: [{ x: 2 * thS, label: '2θ<tspan dy="3" font-size="8">c</tspan>' }, { x: settings.angle, stroke: 'var(--plot)' }] }),
        extra: legendHtml([['var(--ink)', 'Measured', false, true], ['#d08a3c', 'Model (Parratt)']]) + readout([['Critical angle θ<sub>c</sub> of the substrate', `${num(thS, 3)}°`], ['θ<sub>c</sub> of the model film', `${num(thF, 3)}°`],
          ['Fringe spacing for d (λ/d)', `${num(fringe, fringe < 0.1 ? 3 : 2)}° in 2θ`], ['Q at the cursor', `${num(4 * Math.PI * Math.sin(settings.angle / 2 * Math.PI / 180) / CHR_CU_KA, 3)} nm⁻¹`]]),
        caption: 'Below the critical angle all X-rays are reflected. Above it R falls steeply: the Kiessig fringes are finer for thicker films, a lower density gives a smaller θ<sub>c</sub> and weaker fringes, and roughness steepens the decay. Fit d, ρ and σ with the model sliders or Fit. Footprint (10 mm sample, 0.1 mm beam) and a 10⁻⁸ background included.',
      };
    },
    density() {
      const film = mainFilm(), sub = sample().substrate;
      const zMax = model.d + 3 * Math.max(model.sigma, 0.5) + Math.max(5, model.d * 0.4), zMin = -Math.max(5, model.d * 0.3);
      const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
      const step = (z, z0, s) => 0.5 * (1 + erf((z - z0) / (Math.SQRT2 * Math.max(s, 0.01))));
      const rhoSub = CHR_MATERIALS[sub].rho;
      const profile = (m, truth = false) => Array.from({ length: 201 }, (_, i) => {
        const z = zMin + (zMax - zMin) * i / 200;
        const layers = truth ? sample().layers.map((l) => ({ t: l.t, rho: CHR_MATERIALS[l.mat].rho * (1 - (l.porosity ?? 0)), s: l.rough })) : [{ t: m.d, rho: m.rho, s: m.sigma }];
        const total = layers.reduce((a, l) => a + l.t, 0);
        let rho = rhoSub * (1 - step(z, 0, truth ? 0.3 : m.sigmaSub));
        let base = 0;
        for (let j = layers.length - 1; j >= 0; j--) {
          const l = layers[j], sBelow = j === layers.length - 1 ? (truth ? 0.3 : m.sigmaSub) : layers[j + 1].s;
          rho += l.rho * step(z, base, sBelow) * (1 - step(z, base + l.t, l.s));
          base += l.t;
        }
        return [z, rho, total];
      });
      const model1 = profile(model).map(([z, r]) => [z, r]);
      const truth = profile(null, true).map(([z, r]) => [z, r]);
      const yDom = upTo(Math.max(...truth.map((q) => q[1]), ...model1.map((q) => q[1])) * 1.05);
      return {
        meta: 'Mass density ρ(z)',
        markup: chartMarkup({ title: 'Density profile', xLabel: 'Height above the substrate z (nm)', yLabel: 'Density ρ (g/cm³)', xDomain: niceDomain(zMin, zMax), yDomain: yDom,
          lines: [{ points: truth, dashed: true, stroke: 'var(--muted)' }, { points: model1 }] }),
        extra: legendHtml([['var(--plot)', 'Your model'], ['var(--muted)', 'Sample (hidden in a real measurement)', true]]) + readout([['Film', `${CHR_MATERIALS[film.mat].label}, bulk ${num(CHR_MATERIALS[film.mat].rho, 2)} g/cm³`], ['Substrate', `${CHR_MATERIALS[sub].label}, ${num(rhoSub, 2)} g/cm³`]], true),
        caption: 'XRR is sensitive to the electron density, which is close to proportional to the mass density. Interfaces are graded over the roughness σ (Névot–Croce). Compare your fitted model with the sample: a porous sol-gel film has a lower density than bulk silica; thin layers on top, such as an oxide, change the fringes.',
      };
    },

    // ----------------------------------------------------------- XPS
    survey() {
      const peaks = xpsPeaks();
      const src = CHR_SOURCES_XPS[settings.source];
      const to = Math.min(1200, Math.floor(src.hv / 100) * 100);
      const spec = chrXpsSpectrum(peaks, { from: 0, to, step: 1, fwhm: 2.4, counts: 4000, seed: 3 });
      const max = Math.max(...spec.map((q) => q[1]));
      const pts = cut(spec.map(([x, c]) => [x, c / max]).reverse()).reverse();
      const best = new Map();
      for (const pk of peaks) { if (pk.BE > to || pk.BE < 10) continue; const key = pk.level + (pk.auger ? 'A' : ''); if (!best.has(key) || best.get(key).area < pk.area) best.set(key, pk); }
      const peakMax = Math.max(...peaks.map((q) => q.area));
      const top = [...best.values()].filter((q) => q.area > 0.04 * peakMax).sort((a, b) => b.area - a.area).slice(0, 7);
      const height = (BE) => spec[Math.min(spec.length - 1, Math.round(BE))][2] / max;
      return {
        meta: `${src.label}, hν = ${src.hv} eV`,
        markup: chartMarkup({ title: 'XPS survey', xLabel: 'Binding energy E_B (eV)', yLabel: 'Counts (normalised)', xDomain: [0, to], yDomain: [0, 1.1], xReverse: true, lines: [{ points: pts }],
          labels: top.map((q) => ({ x: q.BE, y: height(q.BE), text: q.auger ? q.label.replace(' (Auger)', '') : q.level })) }),
        extra: readout(chrXpsComposition(peaks).map(([el, v]) => [`${el}`, `${num(v, 1)} at.%`])),
        caption: `E<sub>B</sub> = hν − E<sub>k</sub> − φ. Peaks identify the elements; Auger peaks (${settings.source === 'al' ? 'switch to Mg Kα' : 'switch to Al Kα'} to see them move) have a fixed kinetic energy. The composition assumes a uniform sample, so the adventitious carbon on every surface and thin top layers are over-represented. Binding energies from NIST, sensitivity factors after Wagner et al.`,
      };
    },
    region() {
      const el = settings.region ?? xpsRegions()[0];
      const peaks = xpsPeaks().filter((q) => q.el === el && !q.auger && q.level === `${el} ${CHR_ELEMENTS[el].xps[0][0]}`);
      if (!peaks.length) return { meta: el, caption: 'No signal from this element at these settings.' };
      const center = peaks.reduce((a, q) => a + q.BE * q.area, 0) / peaks.reduce((a, q) => a + q.area, 0);
      const lo = Math.floor(Math.min(...peaks.map((q) => q.BE)) - 6), hi = Math.ceil(Math.max(...peaks.map((q) => q.BE)) + 6);
      const fwhm = settings.source === 'al' ? 1.0 : 1.3;
      const spec = chrXpsSpectrum(peaks, { from: lo, to: hi, step: 0.1, fwhm, counts: 3000, seed: 9 });
      const max = Math.max(...spec.map((q) => q[1]));
      const states = [...new Set(peaks.map((q) => q.state))];
      const colours = ['#3f8fd8', '#d08a3c', '#5fae7b', '#b071c9'];
      const peakMax = Math.max(...peaks.map((q) => q.area));
      const shape = (x, c) => { const t = (x - c) / (fwhm / 2); return 0.7 * Math.exp(-Math.LN2 * t * t) + 0.3 / (1 + t * t); };
      const comps = states.map((st, i) => ({ points: spec.map(([x]) => [x, peaks.filter((q) => q.state === st).reduce((a, q) => a + q.area / peakMax * shape(x, q.BE), 0) * 3000 / max]), stroke: colours[i % 4], dashed: true }));
      comps.push({ points: spec.map(([x, , expected]) => [x, expected / max]), stroke: 'var(--ink)' });
      const area = (st) => peaks.filter((q) => q.state === st).reduce((a, q) => a + q.area, 0);
      const total = states.reduce((a, st) => a + area(st), 0);
      const ox = el === 'Si' ? chrOxideThickness(xpsPeaks(), settings.source, settings.takeoff) : null;
      return {
        meta: `${el} ${CHR_ELEMENTS[el].xps[0][0]}, ${num(center, 1)} eV`,
        markup: chartMarkup({ title: `${el} detail`, xLabel: 'Binding energy E_B (eV)', yLabel: 'Counts (normalised)', xDomain: [lo, hi], yDomain: [0, 1.15], xReverse: true,
          scatter: [{ points: cut(spec.map(([x, c]) => [x, c / max]).reverse()).reverse(), r: 1.4 }], lines: comps }),
        extra: legendHtml([...states.map((st, i) => [colours[i % 4], st, true]), ['var(--ink)', 'Sum with background']]) + readout([...states.map((st) => [st, `${num(100 * area(st) / total, 0)} % of the ${el} signal`]),
          ...(ox ? [['Oxide thickness d = λ sin θ ln(1 + R/R₀)', `${num(ox.d, 2)} nm (λ = ${num(ox.lambda, 2)} nm)`]] : [])], true),
        caption: `${CHR_ELEMENTS[el].xps[0][2] > 0 ? 'p, d and f levels are split by spin–orbit coupling into two peaks with fixed area ratio and spacing. ' : ''}A chemical shift to higher binding energy appears when the atom is bonded to a more electronegative partner such as oxygen (C 1s: 285.0 eV for C–C, 286.5 for C–O, 288.0 for C=O; NIST XPS database). ${el === 'Si' ? 'Oxide thickness from the Si⁴⁺/Si⁰ ratio as in Seah and Spencer.' : ''}`,
      };
    },
    depth() {
      const film = mainFilm();
      const Ek = CHR_SOURCES_XPS[settings.source].hv - CHR_ELEMENTS[Object.keys(CHR_MATERIALS[film.mat].atoms)[0]].xps[0][1] - 4.5;
      const L = chrAttenuation(film.mat, Ek);
      const zMax = 12;
      const curve = (th) => Array.from({ length: 61 }, (_, i) => { const z = zMax * i / 60; return [z, 100 * Math.exp(-z / (L * Math.sin(th * Math.PI / 180)))]; });
      return {
        meta: `λ = ${num(L, 2)} nm`,
        markup: chartMarkup({ title: 'Information depth', xLabel: 'Depth below the surface z (nm)', yLabel: 'Signal from deeper than z (%)', xDomain: [0, zMax], yDomain: [0, 100],
          lines: [{ points: curve(90), dashed: true, stroke: 'var(--muted)' }, { points: curve(settings.takeoff) }], vlines: [{ x: 3 * L * Math.sin(settings.takeoff * Math.PI / 180), label: '95 %', stroke: 'var(--plot)' }] }),
        extra: legendHtml([['var(--plot)', `Take-off θ = ${settings.takeoff}°`], ['var(--muted)', 'Normal emission, 90°', true]]) + readout([['Attenuation length λ', `${num(L, 2)} nm in ${CHR_MATERIALS[film.mat].label}`],
          ['Kinetic energy E<sub>k</sub>', `${num(Ek, 0)} eV`], ['95 % of the signal from', `the top ${num(3 * L * Math.sin(settings.takeoff * Math.PI / 180), 1)} nm`]]),
        caption: 'The X-rays penetrate about 1 mm, but only photoelectrons from the top few nanometres leave without losing energy. Signal from depth z falls as e<sup>−z/(λ sin θ)</sup>, so tilting the sample to a grazing take-off angle makes the measurement more surface sensitive. λ grows with kinetic energy (Seah and Dench); scaled to 3.0 nm for Si 2p in SiO₂ (Seah and Spencer).',
      };
    },

    // ----------------------------------------------------------- SEM
    volume() {
      const film = mainFilm(), sub = sample().substrate;
      const kvs = Array.from({ length: 60 }, (_, i) => 0.5 + 29.5 * i / 59);
      const tNm = chrFilmThickness(sample());
      const f = 1;
      const lineFor = (mat) => kvs.map((k) => [k, Math.log10(chrKanaya(mat, k, mat === film.mat ? film.porosity ?? 0 : 0) * f)]);

      return {
        meta: 'Kanaya–Okayama range',
        markup: chartMarkup({ title: 'Electron range', xLabel: 'Beam energy E₀ (keV)', yLabel: 'Electron range R (nm)', log: true, xDomain: [0, 30], yDomain: [0, 4],
          lines: [{ points: [[0, Math.min(4, Math.log10(tNm))], [30, Math.min(4, Math.log10(tNm))]], dashed: true, stroke: 'var(--muted)' }, { points: lineFor(sub), stroke: '#d08a3c' }, { points: lineFor(film.mat) }],
          marker: [settings.kV, Math.log10(chrKanaya(film.mat, settings.kV, film.porosity ?? 0) * f)] }),
        extra: legendHtml([['var(--plot)', `In ${CHR_MATERIALS[film.mat].label}`], ['#d08a3c', `In ${CHR_MATERIALS[sub].label}`], ['var(--muted)', `Film thickness ${nmText(tNm)}`, true]])
          + readout([['Back-scatter coefficient η, film', num(chrBackscatter(film.mat), 2)], ['η, substrate', num(chrBackscatter(sub), 2)], ['Share of the EDS signal from the film', `${num(100 * edsFilmShare(), 0)} %`]]),
        caption: 'R = 0.0276 A E₀<sup>1.67</sup>/(Z<sup>0.889</sup> ρ) µm (Kanaya and Okayama). The interaction volume, not only the beam diameter, limits the resolution of back-scattered and X-ray signals (Goldstein et al.). For plan-view analysis of a thin film, lower the beam energy until the range is comparable to the film thickness.',
      };
    },
    eds() {
      const { lines } = eds();
      const top = Math.min(settings.kV, 10);
      const spec = chrEdsSpectrum(lines, settings.kV, top > 5 ? 0.02 : 0.01);
      const rand = chrRandom(11 + settings.kV);
      const counts = spec.map(([E, v]) => [E, Math.max(0, v + Math.sqrt(Math.max(v, 0) / 400) * chrGauss(rand))]);
      const yMax = Math.max(...counts.map((q) => q[1])) * 1.15;
      const strongest = new Map();
      for (const l of lines) { if (l.E > top) continue; if (!strongest.has(l.label) || strongest.get(l.label).I < l.I) strongest.set(l.label, l); }
      const maxI = Math.max(...lines.map((l) => l.I));
      const shown = [...strongest.values()].filter((l) => l.I > 0.03 * maxI).sort((a, b) => b.I - a.I).slice(0, 6);
      const valueAt = (E) => counts[Math.min(counts.length - 1, Math.round(E / (counts[1][0] - counts[0][0])))]?.[1] ?? 0;
      return {
        meta: `E₀ = ${settings.kV} keV`,
        markup: chartMarkup({ title: 'EDS spectrum', xLabel: 'X-ray energy (keV)', yLabel: 'Counts (normalised)', xDomain: [0, top], yDomain: upTo(yMax), lines: [{ points: cut(counts) }],
          labels: shown.map((l) => ({ x: l.E, y: Math.min(valueAt(l.E), yMax * 0.92), text: l.label })) }),
        extra: readout(shown.map((l) => [l.label, `${num(l.E, 3)} keV, ${l.film ? 'film' : 'substrate'}`])),
        caption: `A line is excited only if E₀ exceeds its edge energy; the overvoltage U = E₀/E<sub>c</sub> should be about 2 or more. ${settings.kV <= 5 ? 'At low beam energy the electrons stay in the film, so the film dominates the spectrum.' : 'At high beam energy most X-rays come from the substrate below the film.'} Line energies from NIST; detector resolution of a silicon drift detector (129 eV at Mn Kα). Intensities approximate (no absorption correction).`,
      };
    },
    contrast() {
      const s = sample();
      const layers = [...s.layers, { mat: s.substrate, t: Infinity }];
      const total = chrFilmThickness(s);
      const fov = niceMax(total * 2.6);
      const W = 240, Hh = 150, px = fov / W; // nm per pixel
      const R = chrKanaya(s.substrate, settings.kV);
      const blur = Math.max(1, 0.004 * R) / px;
      const rand = chrRandom(Math.round(settings.kV * 7) + total);
      const zTop = Hh * 0.35; // vacuum above the film, in pixels
      const eta = (mat) => chrBackscatter(mat);
      const etaMax = Math.max(...layers.map((l) => eta(l.mat)));
      const signalAt = (yPix) => {
        if (yPix < zTop) return 0.03;
        let depth = (yPix - zTop) * px;
        for (const l of layers) { if (depth < l.t) return 0.1 + 0.85 * eta(l.mat) / etaMax; depth -= l.t; }
        return 0.1;
      };
      const column = Array.from({ length: Hh }, (_, y) => signalAt(y + 0.5));
      const kernel = Array.from({ length: 2 * Math.ceil(2.5 * blur) + 1 }, (_, i) => { const d = i - Math.ceil(2.5 * blur); return Math.exp(-d * d / (2 * blur * blur)); });
      const ksum = kernel.reduce((a, b) => a + b, 0);
      const smooth = column.map((_, y) => kernel.reduce((a, k, i) => a + k * column[Math.min(Hh - 1, Math.max(0, y + i - (kernel.length - 1) / 2))], 0) / ksum);
      const values = new Float32Array(W * Hh);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) values[x + y * W] = smooth[y] + 0.05 * chrGauss(rand);
      const { url } = greyImage(values, W, W, { lo: 0, hi: 1 });
      const bar = niceMax(fov / 4) / (fov / 4) > 1.6 ? niceMax(fov / 4) / 2 : niceMax(fov / 4);
      const barPx = bar / px;
      const filmPx = layers.slice(0, -1).map((l) => l.t / px);
      return {
        meta: `BSE, ${settings.kV} keV`,
        markup: `<div class="chr-image" style="--ratio:${W / Hh}"><img src="${url}" alt="Simulated back-scattered electron image of the cross-section" width="${W}" height="${Hh}">
          <svg viewBox="0 0 ${W} ${Hh}" aria-hidden="true"><path d="M${W - 12 - barPx} 24h${barPx}" stroke="#fff" stroke-width="3"/><text x="${W - 12 - barPx / 2}" y="17" text-anchor="middle" fill="#fff" font-size="10">${nmText(bar)}</text></svg></div>`,
        extra: readout([...s.layers.map((l, i) => [`${CHR_MATERIALS[l.mat].label} layer`, `${filmPx[i] >= 2 ? `≈ ${nmText(Math.round(filmPx[i]) * px)}` : `under 2 pixels (${nmText(px)} per pixel)`}`]), ['Field of view', nmText(fov)]], true),
        caption: 'Simulated cross-section in back-scattered electrons: brightness follows the back-scatter coefficient η, so heavier elements are brighter (greyscale, with shot noise). Count pixels across a layer to measure its thickness; thin interlayers need a higher magnification. Real cross-sections need cleaving or a focused ion beam. Edge blur illustrative.',
      };
    },

    // ----------------------------------------------------------- AFM
    image() {
      const d = afm();
      const n = d.image.n;
      const rows = Math.max(1, Math.ceil(n * p()));
      const values = new Float32Array(n * n);
      const zs = d.image.z;
      let lo = Infinity, hi = -Infinity;
      for (const v of zs) { if (v < lo) lo = v; if (v > hi) hi = v; }
      for (let i = 0; i < n * n; i++) values[i] = Math.floor(i / n) < rows ? zs[i] : lo;
      const { url } = greyImage(values, n, n, { lo, hi });
      const scan = Number(settings.scan) * 1000;
      const bar = niceMax(scan / 4) / (scan / 4) > 1.6 ? niceMax(scan / 4) / 2 : niceMax(scan / 4);
      const barPx = bar / scan * n;
      return {
        meta: `${settings.scan} µm × ${settings.scan} µm, 128 × 128`,
        markup: `<div class="chr-image"><img src="${url}" alt="Simulated AFM height image" width="${n}" height="${n}">
          <svg viewBox="0 0 ${n} ${n}" aria-hidden="true"><path d="M${n - 6 - barPx} ${n - 6}h${barPx}" stroke="#fff" stroke-width="2"/><text x="${n - 6 - barPx / 2}" y="${n - 10}" text-anchor="middle" fill="#fff" font-size="7">${nmText(bar)}</text>
          <path d="M0 ${n / 2}H${n}" stroke="#ffb27a" stroke-width=".6" stroke-dasharray="2 2"/></svg></div>`,
        extra: `<div class="chr-greybar"><span>${num(0, 0)} nm</span><i></i><span>${sig(hi - lo, 2)} nm</span></div>`,
        caption: `Height image in greyscale (black low, white high). The dashed line marks the line profile. ${settings.mode === 'contact' ? (d.soft ? 'Contact mode on a soft film: lateral forces drag material and the tip, giving streaks along the fast-scan direction.' : 'Contact mode: small offsets between lines are typical and are removed by line levelling.') : 'Tapping mode avoids lateral forces, which suits soft films.'}`,
      };
    },
    line() {
      const d = afm(), n = d.image.n, row = n / 2;
      const scan = Number(settings.scan) * 1000;
      const truth = Array.from({ length: n }, (_, x) => [x * scan / n, d.surface.z[x + row * n]]);
      const meas = Array.from({ length: n }, (_, x) => [x * scan / n, d.image.z[x + row * n]]);
      const all = [...truth, ...meas].map((q) => q[1]);
      const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.15 + 0.1;
      return {
        meta: 'Along the dashed line',
        markup: chartMarkup({ title: 'AFM line profile', xLabel: 'Position x (nm)', yLabel: 'Height z (nm)', xDomain: [0, scan], yDomain: niceDomain(lo - pad, hi + pad),
          lines: [{ points: truth, dashed: true, stroke: 'var(--muted)' }, { points: cut(meas) }] }),
        extra: legendHtml([['var(--plot)', `Measured, ${settings.tip} nm tip`], ['var(--muted)', 'True surface', true]]),
        caption: 'The image is the surface dilated by the tip (Villarrubia): a blunt tip cannot enter narrow valleys, so grains look wider and gaps narrower. Lateral resolution: nanometres to ångströms, set by the tip; vertical: set by the piezo scanner.',
      };
    },
    stats() {
      const d = afm();
      const zs = [...d.image.z];
      const mean = zs.reduce((a, b) => a + b, 0) / zs.length;
      const lo = Math.min(...zs), hi = Math.max(...zs);
      const bins = 40, hist = new Array(bins).fill(0);
      for (const z of zs) hist[Math.min(bins - 1, Math.floor((z - lo) / (hi - lo || 1) * bins))]++;
      const pts = hist.flatMap((c, i) => { const z0 = lo + (hi - lo) * i / bins - mean, z1 = lo + (hi - lo) * (i + 1) / bins - mean; return [[z0, c / zs.length * 100], [z1, c / zs.length * 100]]; });
      const Sa = zs.reduce((a, z) => a + Math.abs(z - mean), 0) / zs.length;
      return {
        meta: `${zs.length} pixels`,
        markup: chartMarkup({ title: 'Height distribution', xLabel: 'Height z − mean (nm)', yLabel: 'Pixels (%)', xDomain: niceDomain(lo - mean, hi - mean), yDomain: [0, Math.max(...hist) / zs.length * 100 * 1.15], lines: [{ points: pts }] }),
        extra: readout([['S<sub>q</sub> measured', `${sig(d.Sq, 2)} nm`], ['S<sub>a</sub> measured', `${sig(Sa, 2)} nm`], ['S<sub>z</sub> (peak to valley)', `${sig(hi - lo, 2)} nm`], ['S<sub>q</sub> of the true surface', `${sig(d.SqTrue, 2)} nm`]]),
        caption: 'S<sub>q</sub> and S<sub>a</sub> are the areal versions of R<sub>q</sub> and R<sub>a</sub> (ISO 25178-2). Roughness depends on the scan size and pixel size: features smaller than a pixel are averaged away, and features larger than the scan are missing.',
      };
    },

    // ----------------------------------------------------------- tape
    grid() {
      const t = tape();
      const cells = measuring && progress < 0.6 ? new Array(25).fill(0) : chrTapeCells(sampleId, t);
      const size = 40, x0 = 30, y0 = 30, film = COLOURS[sampleId];
      const squares = cells.map((r, i) => { const x = x0 + (i % 5) * size, y = y0 + Math.floor(i / 5) * size;
        return `<rect x="${x + 1.5}" y="${y + 1.5}" width="${size - 3}" height="${size - 3}" fill="${film}"/>${r > 0 ? `<path d="M${x + 1.5} ${y + 1.5}h${(size - 3) * Math.min(1, r * 1.2)}l${-(size - 3) * Math.min(1, r * 1.2)} ${(size - 3) * Math.min(1, r * 1.2)}z${r > 0.5 ? `M${x + size - 1.5} ${y + size - 1.5}h${-(size - 3) * Math.min(1, (r - 0.5) * 2)}l${(size - 3) * Math.min(1, (r - 0.5) * 2)} ${-(size - 3) * Math.min(1, (r - 0.5) * 2)}z` : ''}" class="chr-bare-2d"/>` : ''}`; }).join('');
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Cross-cut lattice after the tape test">
        <rect x="${x0 - 14}" y="${y0 - 14}" width="${5 * size + 28}" height="${5 * size + 28}" class="chr-sub-2d"/>${squares}
        <path class="chr-cut-2d" d="${Array.from({ length: 6 }, (_, i) => `M${x0 + i * size} ${y0 - 10}V${y0 + 5 * size + 10}M${x0 - 10} ${y0 + i * size}H${x0 + 5 * size + 10}`).join('')}"/>
        <text x="${x0 + 2.5 * size}" y="${y0 + 5 * size + 34}" text-anchor="middle" class="cvd-bl-text">${measuring && progress < 0.6 ? 'Lattice cut, tape applied' : `ISO 2409 class ${t.iso}`}</text>
        <text x="262" y="44" class="cvd-bl-text" font-weight="690">ISO 2409 class</text>${['none detached', '≤ 5 %', '5–15 %', '15–35 %', '35–65 %', '> 65 %'].map((label, i) =>
          `<text x="262" y="${68 + 20 * i}" class="cvd-bl-text" ${!(measuring && progress < 0.6) && i === t.iso ? 'font-weight="690" text-decoration="underline"' : ''}>${i}: ${label}</text>`).join('')}</svg>`;
      return {
        meta: `${settings.spacing} mm spacing`,
        markup,
        extra: readout([['Result', measuring && progress < 0.6 ? '…' : CHR_ISO2409[t.iso]], ['Recommended spacing for this thickness', `${t.recommended} mm (hard substrate)`]], true),
        caption: 'The tape test rates adhesion; it does not measure it. Six cuts in each direction through to the substrate, tape pressed on and pulled off, the lattice compared with the ISO 2409 reference descriptions. Classes 0 and 1 usually count as a pass.',
      };
    },
    energy() {
      const t = tape();
      const bars = [['Interfacial fracture energy G<tspan dy="3" font-size="9">c</tspan>', t.Gc, '#5fae7b'], ['Stored stress energy G<tspan dy="3" font-size="9">s</tspan>', t.Gs, '#d08a3c'], ['Peel load of the tape (illustrative)', t.Gtape, '#3f8fd8']];
      const max = niceMax(Math.max(...bars.map((b) => b[1])) * 1.1);
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Energy balance">${bars.map(([label, v, col], i) => {
        const y = 50 + i * 70, w = 300 * v / max;
        return `<text x="40" y="${y}" class="cvd-bl-text">${label}</text><rect x="40" y="${y + 8}" width="${Math.max(1, w)}" height="28" fill="${col}" opacity=".85"/><text x="${44 + Math.max(1, w)}" y="${y + 27}" class="cvd-bl-text">${sig(v, 2)} J/m²</text>`;
      }).join('')}<text class="major" x="11" y="19">Energy per unit area of interface</text></svg>`;
      return {
        meta: 'G = (1 − ν) σ² h / E',
        markup,
        extra: readout([['Film stress σ', `${num(sample().stress, 2)} GPa`], ['Film thickness h', nmText(chrFilmThickness(sample()))], ['Delaminates without tape', t.spontaneous ? 'Yes: G<sub>s</sub> > G<sub>c</sub>' : 'No']]),
        caption: 'A stressed film stores elastic energy G<sub>s</sub> = (1 − ν)σ²h/E per unit area (Hutchinson and Suo). Flaking happens when the stored energy released at the cut edges plus the load from the tape exceeds the interfacial fracture energy G<sub>c</sub>. Adhesion layers (Ti, Cr) and clean surfaces raise G<sub>c</sub>. G<sub>c</sub> values are typical literature ranges, illustrative.',
      };
    },

    // ----------------------------------------------------------- scratch
    trace() {
      const r = scratch();
      const maxLoad = Number(settings.maxLoad);
      const mu = cut(r.pts.map(([L, m]) => [L, m]));
      const ae = cut(r.pts.map(([L, , a]) => [L, a * 0.25]));
      const vl = [['L<tspan dy="3" font-size="8">c1</tspan>', r.Lc1], ['L<tspan dy="3" font-size="8">c2</tspan>', r.Lc2], ['L<tspan dy="3" font-size="8">c3</tspan>', r.Lc3]].filter(([, x]) => x < maxLoad);
      return {
        meta: '10 mm at 100 N/min',
        markup: chartMarkup({ title: 'Scratch test signals', xLabel: 'Normal load L (N)', yLabel: 'Friction coefficient µ, acoustic emission', xDomain: [0, maxLoad], yDomain: [0, 0.6],
          lines: [{ points: ae, stroke: '#b071c9' }, { points: mu }], vlines: vl.map(([label, x]) => ({ x, label })) }),
        extra: legendHtml([['var(--plot)', 'Friction coefficient µ = F<sub>t</sub>/F<sub>n</sub>'], ['#b071c9', 'Acoustic emission (a.u.)']]) + readout([['L<sub>c1</sub>', `${num(r.Lc1, 1)} N`], ['L<sub>c2</sub>', `${num(r.Lc2, 1)} N`], ['L<sub>c3</sub>', `${num(r.Lc3, 1)} N`],
          ['Rating (hard coatings, illustrative)', r.rating]]),
        caption: 'Critical loads: L<sub>c1</sub> first cracks (acoustic bursts), L<sub>c2</sub> first delamination, L<sub>c3</sub> substrate exposed, where the friction rises to that of steel. Typical guide values (illustrative): 10–20 N weak, 20–40 N good, above 40 N very good adhesion. Critical loads depend on the film thickness, the substrate hardness and the tip, so they rate practical adhesion. Anchored at L<sub>c2</sub> ≈ 30 N for 2 µm DLC with a Cr interlayer; other values scaled, illustrative.',
      };
    },
    track() {
      const r = scratch();
      const maxLoad = Number(settings.maxLoad);
      const x0 = 30, x1 = 360, w = x1 - x0;
      const at = (L) => x0 + w * Math.min(1, L / maxLoad);
      const reached = maxLoad * p();
      const film = COLOURS[sampleId];
      const marks = [];
      const rand = chrRandom(5);
      for (let L = r.Lc1; L < Math.min(reached, maxLoad); L += maxLoad / 60) {
        const x = at(L), wid = 6 + 14 * Math.min(1, L / maxLoad);
        if (L < r.Lc2) marks.push(`<path d="M${x} ${150 - wid / 2}q6 ${wid / 2} 0 ${wid}" class="chr-crack-2d"/>`);
        else if (L < r.Lc3) marks.push(`<path d="M${x} ${150 - wid / 2 - 3}l${4 + 6 * rand()} -${4 + 6 * rand()}l${5 + 4 * rand()} ${6 + 5 * rand()}z" class="chr-chip-2d"/>`);
      }
      const width = (L) => 3 + 16 * Math.min(1, L / maxLoad);
      const end = at(Math.min(reached, maxLoad));
      const exposed = reached > r.Lc3 ? `<path d="M${at(r.Lc3)} ${150 - width(r.Lc3) / 2 + 2}L${end} ${150 - width(reached) / 2 + 2}V${150 + width(reached) / 2 - 2}L${at(r.Lc3)} ${150 + width(r.Lc3) / 2 - 2}Z" class="chr-sub-2d"/>` : '';
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Scratch track">
        <rect x="${x0 - 10}" y="90" width="${w + 20}" height="120" fill="${film}"/>
        <path d="M${x0} 148.5L${end} ${150 - width(reached) / 2}V${150 + width(reached) / 2}L${x0} 151.5Z" class="chr-groove-2d"/>${exposed}${marks.join('')}
        ${[['L_c1', r.Lc1], ['L_c2', r.Lc2], ['L_c3', r.Lc3]].filter(([, L]) => L < maxLoad).map(([lab, L]) => `<path d="M${at(L)} 85V215" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="${at(L)}" y="230" text-anchor="middle" class="cvd-bl-text">${lab.replace('_', '')}</text>`).join('')}
        <text x="${x0}" y="255" class="cvd-bl-text">0 N</text><text x="${x1}" y="255" text-anchor="end" class="cvd-bl-text">${maxLoad} N</text>
        <text class="major" x="11" y="19">Scratch track (width exaggerated)</text></svg>`;
      return {
        meta: 'Optical microscope view',
        markup,
        caption: 'Failure modes along the track (Bull): arc-shaped tensile cracks inside the track first, then chipping and spallation at the edges, then the substrate shows through. In practice the critical loads are confirmed under the microscope, not only from the signals (ASTM C1624).',
      };
    },

    // ----------------------------------------------------------- bend
    load() {
      const r = bend();
      const all = r.pts;
      const pts = cut(all);
      const xMax = all.at(-1)[0];
      const yDom = upTo(Math.max(...all.map((q) => q[1])) * 1.05);
      return {
        meta: 'Displacement control',
        markup: chartMarkup({ title: 'Load curve', xLabel: 'Load-point displacement (mm)', yLabel: 'Load P (N)', xDomain: upTo(xMax), yDomain: yDom,
          lines: [{ points: [[0, r.Pc], [xMax, r.Pc]], dashed: true, stroke: '#d08a3c' }, { points: pts }] }),
        extra: legendHtml([['#d08a3c', `Plateau P<sub>c</sub> = ${num(r.Pc, 2)} N`, true]]) + readout([['G<sub>c</sub> from P<sub>c</sub>', `${sig(chrBendG(r.Pc, geometry()), 3)} J/m²`], ['Inner span', '20 mm']]),
        caption: 'Elastic loading, then a plateau at P<sub>c</sub> while the interface crack runs at a constant driving force between the inner pins, then stiffer loading once the crack reaches them. The plateau load is independent of crack length, which makes the test quantitative (Charalambides et al.).',
      };
    },
    energy_bend() {
      const r = bend(), g = geometry();
      const Pmax = upTo(r.Pc * 1.8)[1];
      const pts = Array.from({ length: 61 }, (_, i) => { const P = Pmax * i / 60; return [P, chrBendG(P, g)]; });
      const compare = CHR_METHODS.bend.samples.map((id) => [CHR_SAMPLES[id].label, CHR_SAMPLES[id].Gc]);
      return {
        meta: 'G = 21P²L²(1 − ν²)/(16E b² h³)',
        markup: chartMarkup({ title: 'Energy release rate', xLabel: 'Load P (N)', yLabel: 'Energy release rate G (J/m²)', xDomain: [0, Pmax], yDomain: upTo(chrBendG(Pmax, g)),
          lines: [{ points: [[0, r.G], [Pmax, r.G]], dashed: true, stroke: '#5fae7b' }, { points: pts }], marker: [r.Pc, r.G] }),
        extra: legendHtml([['#5fae7b', `G<sub>c</sub> of this interface`, true]]) + readout(compare.map(([label, G]) => [label, `${sig(G, 2)} J/m²`]), true),
        caption: 'For Si beams (E = 169 GPa, ν = 0.22) the crack runs when G reaches the interfacial fracture energy G<sub>c</sub>. Thin adhesion layers raise G<sub>c</sub> by an order of magnitude (Dauskardt et al.). Values typical, illustrative. Standard procedure: IEC 62047-31.',
      };
    },
  };

  // CSI profile view and the bend energy view share keys with other methods.
  VIEWS.profile = ((stylusProfile) => () => (method === 'csi' ? csiProfile() : stylusProfile()))(VIEWS.profile);
  VIEWS.energy = ((tapeEnergy) => () => (method === 'bend' ? VIEWS.energy_bend() : tapeEnergy()))(VIEWS.energy);

  function csiProfile() {
    const d = csi(), o = CHR_OBJECTIVES[settings.objective];
    const res = chrCsiResolution(o.NA) / 1000;
    const step = settings.analysis === 'envelope' ? d.envelopeStep : d.step;
    const um = Math.abs(d.t) >= 2000;
    const f = um ? 1e-3 : 1;
    const edge = Math.max(res, Math.min(20, d.t / 100));
    const xs = Array.from({ length: 201 }, (_, i) => -o.field / 4 + o.field / 2 * i / 200);
    const rand = chrRandom(3);
    const sm = (x) => 0.5 * (1 + Math.tanh(2 * x / edge));
    const meas = cut(xs.map((x) => [x, (sm(x) * step + 0.3 * chrGauss(rand)) * f]));
    const truth = xs.map((x) => [x, (x < 0 ? 0 : d.t) * f]);
    const all = [...meas, ...truth].map((q) => q[1]);
    const lo = Math.min(...all, 0), hi = Math.max(...all, 0), pad = (hi - lo) * 0.15 + 1;
    return {
      meta: `${o.label}, field ${o.field} µm`,
      markup: chartMarkup({ title: 'CSI step profile', xLabel: 'Position x (µm)', yLabel: `Height (${um ? 'µm' : 'nm'})`, xDomain: [xs[0], xs.at(-1)], yDomain: niceDomain(lo - pad, hi + pad),
        lines: [{ points: truth, dashed: true, stroke: 'var(--muted)' }, { points: meas }] }),
      extra: legendHtml([['var(--plot)', 'CSI profile'], ['var(--muted)', 'True film surface', true]]) + readout([['Measured step', nmText(step)], ['True thickness', nmText(d.t)], ['Error', nmText(step - d.t)]]),
      caption: d.transparent ? 'Transparent film: the profile shows the optical path to the strongest reflection, not the film surface. A stylus or an ellipsometer gives the right thickness here.'
        : 'Opaque film: CSI measures the surface directly; a phase-change offset remains between different materials unless the envelope alone is used or the offset is calibrated.',
    };
  }

  function seView(which) {
    const data = seData(), m = seModel();
    const i = which === 'psi' ? 1 : 2;
    const dataPts = cut(data.map((q) => [q[0], q[i]]));
    const modelPts = m.map((q) => [q[0], q[i]]);
    const ys = [...data.map((q) => q[i]), ...modelPts.map((q) => q[1])];
    const [lo, hi] = niceDomain(Math.min(...ys), Math.max(...ys));
    return {
      meta: `θ = ${settings.theta}°`,
      markup: chartMarkup({ title: which === 'psi' ? 'Psi' : 'Delta', xLabel: 'Wavelength λ (nm)', yLabel: which === 'psi' ? 'Ψ (degrees)' : 'Δ (degrees)', xDomain: [200, 1000], yDomain: [lo, hi],
        scatter: [{ points: dataPts }], lines: [{ points: modelPts, stroke: '#d08a3c' }] }),
      extra: legendHtml([['var(--ink)', 'Measured', false, true], ['#d08a3c', `Model: d = ${nmText(model.d)}${model.porosity !== undefined ? `, porosity ${num(model.porosity * 100, 1)} %` : ''}`]]),
      caption: which === 'psi' ? 'ρ = r̃<sub>p</sub>/r̃<sub>s</sub> = tan Ψ e<sup>iΔ</sup>: Ψ is the amplitude ratio of the p and s reflections. Adjust the model thickness (and porosity) until the model follows the data, or press Fit. Optical constants from refractiveindex.info; porosity by Lorentz–Lorenz mixing with air.'
        : 'Δ is the phase difference between the p and s reflections. It is very sensitive to thin layers: even a 1.5 nm native oxide shifts Δ by several degrees. Near the Brewster angle of the substrate (≈ 75° for Si) Δ changes fastest, which is why 65–75° is common.',
    };
  }

  // ---------------------------------------------------------------- measuring
  function frame(now) {
    if (!measuring) return;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    progress = Math.min(1, progress + dt / MEASURE_SECONDS);
    if (progress >= 1) measuring = false;
    renderClock();
    renderPlot();
    renderBench();
    if (measuring) requestAnimationFrame(frame);
  }
  function measure() {
    if (measuring) { measuring = false; progress = 1; renderClock(); update(); return; }
    measuring = true;
    progress = 0;
    lastFrame = performance.now();
    renderClock();
    requestAnimationFrame(frame);
  }
  function renderClock() {
    $('chr-progress').value = measuring ? progress : 1;
    $('chr-measure').textContent = measuring ? 'Stop' : 'Measure';
    $('chr-clock').textContent = measuring ? `${num(progress * 100, 0)} %` : 'Data shown';
  }

  // ---------------------------------------------------------------- choices
  function chooseMethod(next, nextSample) {
    method = next;
    technique = CHR_METHODS[method].family;
    const list = CHR_METHODS[method].samples;
    sampleId = nextSample ?? (sampleAllowed(sampleId) ? sampleId : list[0]);
    settings = { ...DEFAULTS[method] };
    if (method === 'xps') settings.region = defaultRegion();
    model = newModel();
    fitNote = '';
    measuring = false;
    progress = 1;
    renderTechniques();
    renderSettings();
    renderClock();
    update();
  }
  function chooseSample(next) {
    sampleId = next;
    if (method === 'xps') settings.region = defaultRegion();
    model = newModel();
    fitNote = '';
    renderSettings();
    update();
  }

  $('chr-techniques').addEventListener('click', (e) => {
    const b = e.target.closest('[data-chr-technique]');
    if (b && b.dataset.chrTechnique !== technique) { technique = b.dataset.chrTechnique; chooseMethod(CHR_TECHNIQUES[technique].methods[0]); }
  });
  $('chr-method').addEventListener('change', (e) => chooseMethod(e.target.value));
  $('chr-sample').addEventListener('change', (e) => chooseSample(e.target.value));
  $('chr-options').addEventListener('change', (e) => {
    const key = e.target.dataset.chrOption;
    if (!key) return;
    const v = e.target.value;
    settings[key] = v !== '' && Number.isFinite(Number(v)) ? Number(v) : v;
    update();
  });
  const onSlider = (container, attr, target, specs) => $(container).addEventListener('input', (e) => {
    const key = e.target.dataset[attr];
    if (!key) return;
    const spec = specs().find((s) => s[0] === key);
    const value = spec[7] ? spec[7][Number(e.target.value)] : Number(e.target.value);
    target()[key] = value;
    const text = sliderText(spec, value);
    e.target.setAttribute('aria-valuetext', text);
    e.target.nextElementSibling.textContent = text;
    if (container === 'chr-model-sliders') fitNote = '';
    update({ bench: container !== 'chr-model-sliders' });
  });
  onSlider('chr-sliders', 'chrKey', () => settings, () => SLIDERS[method]);
  onSlider('chr-model-sliders', 'chrModel', () => model, modelSpec);
  $('chr-fit').addEventListener('click', fit);
  $('chr-model-reset').addEventListener('click', () => { model = newModel(); fitNote = ''; renderModel(); update({ bench: false }); });
  $('chr-plot-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-chr-plot]');
    if (b) { plot = b.dataset.chrPlot; renderPlot(); }
  });
  $('chr-measure').addEventListener('click', measure);
  $('chr-labels').addEventListener('click', () => {
    labels = !labels;
    $('chr-labels').setAttribute('aria-pressed', String(labels));
    $('chr-bench-art').classList.toggle('hide-labels', !labels);
  });
  $('chr-mobile-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cvd-mobile]');
    if (!b) return;
    $('chr-workspace').dataset.mobile = b.dataset.cvdMobile;
    for (const x of $('chr-mobile-nav').querySelectorAll('[data-cvd-mobile]')) x.setAttribute('aria-pressed', String(x === b));
  });
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#char')) renderSettings(); });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#char') && measuring) { measuring = false; progress = 1; renderClock(); update(); } });

  chooseMethod('stylus', 'thermalOx');
}

charLab();
