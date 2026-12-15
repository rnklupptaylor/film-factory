import { CVD_TECHNIQUES, CVD_METHODS, CVD_RECIPES, CVD_SOURCES, CVD_SNO2_DOPING, CVD_KB, CVD_KB_EV, cvdKelvin, cvdNewSettings, cvdControls, cvdOptions, cvdRates,
  cvdStepCoverage, cvdTrenchProfile, cvdFlowProfile, cvdTemperatureRange, cvdTmgaVapourPressure, cvdLangDiameter, cvdFilamentEfficiency,
  cvdAldWindowGpc, cvdTwoStep, cvdMassTransfer, cvdGrowthConditions, cvdAldExposureFactor, cvdThermalRoute, cvdThermalRatio, CVD_THERMO, CVD_RECIPE_THERMO, cvdGibbs, CVD_SUBSTRATE_LIMITS, CVD_VAPOUR, cvdVapourPressure, cvdPrecursorCard,
  CVD_BERGONZO, cvdThicknessAfter } from './cvd-model.mjs';
import { LabFilmViews, labFilmSegments, labHexColour, recipeInfoMarkup } from './film-views.mjs';
import { cvdChamberMarkup, cvdMoleculesMarkup, cvdMoleculeLegend, cvdAldDisplayPhase, CVD_ALD_DISPLAY_CYCLE } from './cvd-chamber.mjs';
import { chartMarkup, sci } from './graphics.mjs';
import { THERMAL_OXIDE_NM, stackColour, stackColourCSS } from './optics.mjs';

function cvdLab() {
  const $ = (id) => document.getElementById(id);
  const num = (value, digits = 2) => Number(value.toFixed(digits)).toString().replace('-', '−');
  const sig = (value, digits = 3) => {
    if (!Number.isFinite(value)) return '—';
    if (value !== 0 && (Math.abs(value) < 0.01 || Math.abs(value) >= 1e5)) return sci(value, digits - 1);
    return Number(value.toPrecision(digits)).toString().replace('-', '−');
  };
  const substrateOptics = { si: 'silicon', oxide: 'silicon', glass: 'borofloat', poly: 'polycarbonate', steel: 'steel' };
  const neutralFilm = { 'Gallium arsenide': '#5c6672', 'Titanium carbide': '#b7a77a', 'Chromium carbide': '#a3a9b1', Silicon: '#6f7884' };

  let technique = 'thermal';
  let method = 'apcvd';
  let recipeId = 'siEpi';
  let settings = cvdNewSettings(recipeId);
  let rates = cvdRates(settings);
  let plot = 'regime';
  let showTemperature = true;
  let showCompare = false; // dotted comparison curve on the Regime plot, off by default
  let seriesAxis = 'R'; // Rate and n plot (excimer oxide): against gas ratio R or pressure p
  let oxideNm = 300; // thermal oxide under the film, when that substrate is chosen
  let mode = 'preview';
  let duration = 30; // min
  let running = false;
  let elapsed = 0; // min
  let grown = 0; // nm
  let history = [[0, 0]];
  let lastFrame = 0;
  let labels = true;
  let lastChamber = 0;

  const isAld = () => method === 'ald';
  const cycleMinutes = () => rates.cycleTime / 60;
  const plannedMinutes = () => isAld() ? settings.cycles * cycleMinutes() : duration;
  const previewThickness = () => isAld() ? rates.gpc * settings.cycles : method === 'excimer' ? cvdThicknessAfter(settings, duration) : rates.vNmMin * duration;
  // The excimer nitride without window purge loses light during a run; the model needs the run time.
  const runSettings = () => ({ ...settings, runMin: mode === 'growth' ? elapsed : 0 });
  const thickness = () => mode === 'preview' ? previewThickness() : grown;

  const lightboxWafer = () => settings.substrate === 'oxide' ? `sio2-${oxideNm}` : substrateOptics[settings.substrate] ?? 'silicon';

  function filmColour(nm = thickness()) {
    const recipe = CVD_RECIPES[recipeId];
    if (recipe.optics && nm > 0.2) return stackColourCSS(stackColour(recipe.optics, nm, lightboxWafer()));
    if (nm < 0.2) return 'transparent';
    return neutralFilm[recipe.film] ?? '#8a96a6';
  }

  // ---------------------------------------------------------------- controls
  function renderTechniques() {
    $('cvd-techniques').innerHTML = Object.entries(CVD_TECHNIQUES).map(([key, t]) =>
      `<button type="button" data-cvd-technique="${key}" aria-pressed="${key === technique}">${t.label}</button>`).join('');
  }

  function renderSettings() {
    const recipe = CVD_RECIPES[recipeId];
    const info = CVD_METHODS[method];
    $('cvd-method-title').textContent = info.title;
    $('cvd-summary').textContent = info.summary;
    $('cvd-method').innerHTML = CVD_TECHNIQUES[technique].methods.map((m) => `<option value="${m}">${CVD_METHODS[m].label}</option>`).join('');
    $('cvd-method').value = method;
    $('cvd-method').disabled = CVD_TECHNIQUES[technique].methods.length === 1;
    $('cvd-recipe').innerHTML = info.recipes.map((r) => `<option value="${r}">${CVD_RECIPES[r].label}</option>`).join('');
    $('cvd-recipe').value = recipeId;
    $('cvd-recipe').disabled = info.recipes.length === 1;
    $('cvd-reaction').innerHTML = `<span>${recipe.reaction}</span>${recipe.overall ? `<br><span>Overall: ${recipe.overall}</span>` : ''}`;
    $('cvd-options').innerHTML = cvdOptions(recipeId).map(([key, label, choices]) => choices === 'check'
      ? `<label class="setting-check"><input type="checkbox" id="cvd-option-${key}" data-cvd-option="${key}" ${settings[key] ? 'checked' : ''}> ${label}</label>`
      : `<label class="setting-select"><span>${label}</span><select id="cvd-option-${key}" data-cvd-option="${key}">${choices.map(([v, t]) =>
        `<option value="${v}" ${String(settings[key]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('');
    $('cvd-substrate').innerHTML = Object.entries(recipe.substrates).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    $('cvd-substrate').value = settings.substrate;
    $('cvd-substrate').disabled = Object.keys(recipe.substrates).length === 1;
    $('cvd-oxide-control').hidden = settings.substrate !== 'oxide';
    $('cvd-hardware').textContent = info.hardware;
    renderSliders();
    renderDuration();
  }

  function sliderValue(key, value, unit) {
    if (key === 'p' && value < 1) return `${num(value, 3)} ${unit}`;
    const digits = Math.abs(value) < 1 ? 2 : Math.abs(value) < 10 ? 1 : 0;
    return `${num(value, key === 'conc' ? 3 : digits)}${unit ? ` ${unit}` : ''}`;
  }

  function renderSliders() {
    $('cvd-sliders').innerHTML = cvdControls(recipeId, settings).map(([key, label, symbol, unit, min, max, step]) => {
      const value = settings[key];
      return `<div class="slider"><label for="cvd-setting-${key}">${label} <i>${symbol}</i></label>
        <input id="cvd-setting-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-cvd-key="${key}" data-unit="${unit}" aria-valuetext="${sliderValue(key, value, unit)}">
        <output id="cvd-value-${key}" for="cvd-setting-${key}">${sliderValue(key, value, unit)}</output></div>`;
    }).join('');
  }

  function renderDuration() {
    $('cvd-duration').hidden = isAld();
    $('cvd-duration-label').textContent = 'Process time';
    $('cvd-time').value = duration;
    $('cvd-time-value').textContent = `${duration} min`;
  }

  // ---------------------------------------------------------------- model
  function recompute() {
    rates = cvdRates(runSettings());
  }

  function update({ chamber = true } = {}) {
    recompute();
    renderMetrics();
    renderPlot();
    renderRecipeInfo();
    if (chamber) renderChamber();
  }

  // ---------------------------------------------------------------- chamber
  // Molecules move on a real-time clock while a Growth run is active, and are
  // shown as a still picture otherwise. ALD shows one slowed-down cycle.
  // Like the Atom Shop, a run started by the user always animates (the system
  // reduced-motion setting is not applied to the teaching animation).
  // In Growth mode the feed lines start empty; Run opens the gas and the
  // molecules flow in from the supply. Time is counted from that moment, so an
  // ALD run starts with the precursor pulse.
  const moving = () => running;
  let feedStart = null; // page clock (s) when the gas was turned on
  const moleculeTime = () => moving() ? performance.now() / 1000 - (feedStart ?? 0) : isAld() ? 1.2 : 1.7;
  const fedFor = () => moving() && feedStart !== null ? performance.now() / 1000 - feedStart
    : mode === 'growth' && elapsed === 0 ? 0 : Infinity;
  function renderMolecules() {
    const layer = document.getElementById('cvd-molecules');
    if (layer) layer.innerHTML = cvdMoleculesMarkup(settings, rates, moleculeTime(), method, fedFor());
  }
  function renderChamber() {
    const art = $('cvd-chamber-art');
    const t = moleculeTime();
    art.innerHTML = cvdChamberMarkup(settings, rates, filmColour(), { animate: moving(), phase: running && isAld() ? cvdAldDisplayPhase(t) : null, t, fed: fedFor() });
    // A redrawn SVG restarts its SMIL clock; continue from the page clock so bubbles and stirrers keep moving smoothly.
    art.querySelector('svg')?.setCurrentTime?.(performance.now() / 1000);
    art.classList.toggle('hide-labels', !labels);
    $('cvd-status').textContent = running ? 'Running' : mode === 'preview' ? 'Preview' : elapsed > 0 ? (elapsed >= plannedMinutes() - 1e-9 ? 'Complete' : 'Paused') : 'Standby';
    $('cvd-legend').innerHTML = cvdMoleculeLegend(rates.recipe) + (method === 'aacvd' ? '<span><i class="cvd-key droplet"></i>Aerosol droplets</span>' : '');
  }

  // ---------------------------------------------------------------- metrics
  function renderMetrics() {
    const r = rates, recipe = r.recipe;
    const h = thickness();
    const values = [];
    if (isAld()) {
      values.push(['Growth per cycle', num(r.gpc, 3), 'nm'], ['Thickness h', sig(h), 'nm'], ['Cycle time', num(r.cycleTime, 1), 's'],
        ['Throughput', sig(r.gpc / r.cycleTime * 3600), 'nm/h']);
    } else {
      values.push(['Growth velocity v', sig(r.vNmMin), 'nm/min'], ['Thickness h', sig(h), 'nm']);
      if (r.regime) values.push(['Growth control', r.regime.short, `k<sub>r</sub>/h<sub>δ</sub> = ${sig(r.ratio, 2)}`]);
      else values.push(['Activation', method === 'pecvd' ? 'Plasma' : method === 'hwcvd' ? 'Hot wire' : method === 'photo' || method === 'excimer' ? 'UV photons' : 'Thermal', method === 'pecvd' ? recipe.excitation : method === 'hwcvd' ? `${settings.wire} at ${num(settings.Tw, 0)} °C` : method === 'photo' ? '253.7 nm' : method === 'excimer' ? '172 nm (7.2 eV)' : '']);
      const extra = {
        apcvd: () => (['Gas-phase particles', r.gasPhase, 'risk']),
        lpcvd: () => (recipeId === 'nitride' ? ['Film stress', sig(r.nitride.stress, 3), 'MPa tensile']
          : recipeId === 'polySi' ? ['Structure', settings.T < 580 ? 'Amorphous' : settings.T < 600 ? 'Mixed' : 'Poly', '']
            : recipeId === 'tungsten' ? ['Activation energy', num(r.Ea, 2), 'eV (68.4 kJ/mol)'] : ['Activation energy', num(r.Ea, 2), 'eV']),
        pecvd: () => (recipeId === 'pecvdSiN' ? ['Refractive index n', num(r.nitride.n, 2), 'at 630 nm'] : recipeId === 'pecvdSiO2' ? ['Refractive index n', num(r.oxide.n, 3), 'at 633 nm'] : ['ΔG thermal route', sig(r.gibbs, 3), 'kJ/mol']),
        hwcvd: () => (['Gas utilisation', `${num(100 * r.utilisation, 0)}`, '%']),
        photo: () => (['Lamp', `${settings.lamp}`, '%']),
        excimer: () => (['Refractive index n', num(r.excFilm.n, recipeId === 'excimerSiO2' ? 3 : 2), 'ellipsometry']),
        bubbler: () => (['V/III ratio', sig(r.vIII, 3), '']),
        dli: () => (['Liquid flow', num(r.liquidMlMin, 2), 'mL/min']),
        aacvd: () => (['Sheet resistance R<sub>□</sub>', r.doping.rho ? sig(r.doping.rho / (h * 1e-7), 3) : 'too high', r.doping.rho ? 'Ω/□' : 'to measure']),
      }[method]();
      values.push(extra);
    }
    $('cvd-metrics').innerHTML = values.map(([label, value, unit]) => `<div class="metric"><dt>${label}</dt><dd>${value} <small>${unit}</small></dd></div>`).join('');
  }

  // ---------------------------------------------------------------- plots
  const legendHtml = (items) => `<p class="cvd-chart-legend">${items.map(([colour, label, dashed]) =>
    `<span><i style="${dashed === 'dot' ? `width:9px;height:9px;border-radius:50%;border:2px solid ${colour}` : `border-top:${dashed === 'dotted' ? '3px dotted' : dashed ? '2px dashed' : '3px solid'} ${colour}`}"></i><span>${label}</span></span>`).join('')}</p>`;
  const sources = (keys) => `<p class="cvd-sources">${keys.map((k) => CVD_SOURCES[k]).map((s) => s.href
    ? `<a href="${s.href}" target="_blank" rel="noopener noreferrer">${s.label}</a>` : `<span>${s.label}</span>`).join('')}</p>`;

  const PLOTS = {
    sequence: { title: 'Pulse sequence', show: () => isAld() },
    source: { title: 'Source', show: () => true },
    growth: { title: 'Growth', show: () => true },
    regime: { title: 'Regime', show: () => true },
    series: { title: 'Rate and n', show: () => method === 'excimer' },
    boundary: { title: 'Boundary layer', show: () => rates.h !== undefined && rates.Cg !== undefined },
    profile: { title: 'Profile', show: () => Boolean(CVD_METHODS[method].profile) && !(method === 'lpcvd' && settings.reactor === 'cold') },
    coverage: { title: 'Step coverage', show: () => true },
    morphology: { title: 'Morphology', show: () => true },
    lightbox: { title: 'Lightbox', show: () => true },
  };
  let views = null;

  function renderPlotNav() {
    for (const button of $('cvd-plot-nav').querySelectorAll('[data-cvd-plot]')) {
      const key = button.dataset.cvdPlot;
      button.hidden = !PLOTS[key].show();
      button.setAttribute('aria-pressed', String(key === plot));
    }
    if (!PLOTS[plot].show()) { plot = 'regime'; renderPlotNav(); }
  }

  function renderPlot() {
    renderPlotNav();
    if (plot === 'morphology' || plot === 'lightbox') { renderFilmView(); return; }
    views?.hide();
    const view = { sequence: sequenceView, source: sourceView, growth: growthView, regime: regimeView, series: seriesView, boundary: boundaryView, profile: profileView, coverage: coverageView }[plot]();
    $('cvd-plot-meta').textContent = view.meta ?? '';
    $('cvd-graphic').innerHTML = view.markup ?? '';
    $('cvd-graphic').hidden = !view.markup;
    $('cvd-extra').innerHTML = view.extra ?? '';
    $('cvd-caption').innerHTML = view.caption ?? '';
  }

  // Whole decades, with a span that gives tick marks on whole or half decades.
  function logDomain(values) {
    const finite = values.filter(Number.isFinite);
    const lo = Math.floor(Math.min(...finite));
    const span = Math.max(2, Math.ceil(Math.max(...finite)) - lo);
    return [lo, lo + (span <= 2 ? 2 : Math.ceil(span / 4) * 4)];
  }
  const within = (points, [lo, hi]) => points.filter(([, y]) => y >= lo - 1e-9 && y <= hi + 1e-9);

  function regimeView() {
    const recipe = rates.recipe;
    if (isAld()) {
      const pts = Array.from({ length: 65 }, (_, i) => { const T = 30 + 5 * i; return [T, cvdAldWindowGpc(T, recipe.window)]; });
      const yTop = recipe.window ? Math.max(0.05, Math.ceil(Math.max(...recipe.window.map((w) => w[1])) * 1.4 / 0.05) * 0.05) : 0.2;
      const window = pts.map(([T]) => [T, cvdRates({ ...settings, T }).gpc]);
      return {
        meta: 'ALD window',
        markup: chartMarkup({ title: 'ALD temperature window', xLabel: 'Substrate temperature Tₛ (°C)', yLabel: 'Growth per cycle (nm)', xDomain: [0, 360], yDomain: [0, yTop],
          lines: [{ points: pts, dashed: true, stroke: 'var(--muted)' }, { points: window.map(([T, g]) => [T, Math.min(g, yTop)]) }], marker: [settings.T, Math.min(rates.gpc, yTop)] }),
        extra: legendHtml([['var(--muted)', 'Saturated window', true], ['var(--plot)', 'Your pulses and purges']]),
        caption: `Inside the window each cycle adds the same amount. Below it water is removed slowly and films are less dense. Above about ${recipe.decompC ?? 300} °C ${recipe.precursor} decomposes and adds CVD growth.${recipe.window ? ' Window points from the cited recipes; values between them interpolated.' : ''}`,
      };
    }
    if (method === 'hwcvd') {
      const regions = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Phase map of hot-wire silicon">
        ${phaseMap()}</svg>`;
      return { meta: 'Film phase map', markup: regions, caption: 'Schropp (2004): amorphous and microcrystalline Si at 220–430 °C, polycrystalline Si at 430–530 °C. Hydrogen dilution makes the film crystalline. Boundaries are approximate.' };
    }
    const [tMin, tMax] = cvdTemperatureRange(recipeId);
    const rough = [Math.max(tMin - 100, method === 'photo' || method === 'excimer' ? 25 : 100), tMax + 100];
    // 1000/T axis on round values: four grid intervals of a 1-2-2.5-5 step.
    const xLo = 1000 / cvdKelvin(rough[1]), xHi = 1000 / cvdKelvin(rough[0]);
    const lo = (s) => Math.floor(xLo / s + 1e-9) * s;
    const xStep = [0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 1].find((s) => lo(s) + 4 * s >= xHi - 1e-9) ?? 1;
    const xDomain = [lo(xStep), lo(xStep) + 4 * xStep];
    const span = [1000 / xDomain[1] - 273.15, 1000 / xDomain[0] - 273.15];
    const curve = (patch) => Array.from({ length: 70 }, (_, i) => {
      const T = span[0] + (span[1] - span[0]) * i / 69;
      const r = cvdRates({ ...settings, ...patch, T });
      return { x: 1000 / cvdKelvin(T), r };
    });
    const mine = curve({});
    const lines = [], legend = [];
    const toPts = (arr, f) => arr.map(({ x, r }) => [x, Math.log10(Math.max(f(r), 1e-6))]);
    if (rates.h !== undefined && rates.Cg !== undefined && method !== 'dli') {
      const nPerMin = (r, k) => k * r.Cg / recipe.N * 1e9 * 60;
      lines.push({ points: toPts(mine, (r) => nPerMin(r, r.h)), dashed: true, stroke: '#5fae7b' });
      lines.push({ points: toPts(mine, (r) => nPerMin(r, r.kr)), dashed: true, stroke: '#d08a3c' });
      legend.push(['#5fae7b', 'Transport limit h<sub>δ</sub>C<sub>g</sub>/N', true], ['#d08a3c', 'Reaction limit k<sub>r</sub>C<sub>g</sub>/N', true]);
    }
    let compare;
    if (method === 'apcvd') compare = { p: 10, label: 'Same p<sub>g</sub> at 10 mbar total (low pressure)', colour: '#2f9e6b' };
    if (method === 'lpcvd') compare = { p: 1013, label: 'Same p<sub>g</sub> at 1013 mbar total (atmospheric)', colour: 'var(--loss)' };
    if (compare && showCompare) {
      const other = curve({ p: compare.p, pgFix: rates.pg });
      lines.push({ points: toPts(other, (r) => r.vNmMin), stroke: compare.colour, dotted: true });
      legend.push([compare.colour, compare.label, 'dotted']);
    }
    // Thermal route at the same substrate temperature (stimulated methods).
    const thermalInfo = cvdThermalRatio(settings, rates);
    // Excimer oxide: the lamp-off curve of the same reactor is part of the lesson, so it is always shown.
    const lampOff = Boolean(thermalInfo?.lampOff);
    const thermal = showCompare || lampOff ? thermalInfo : null;
    let thermalYs = [];
    if (thermal) {
      const pts = mine.map(({ x }) => [x, Math.log10(Math.max(cvdThermalRoute(recipeId, 1000 / x - 273.15, settings).vNmMin, 1e-30))]);
      thermalYs = pts.map((p) => p[1]);
      lines.push({ points: pts, stroke: 'var(--loss)', ...(lampOff ? { dashed: true } : { dotted: true }) });
      legend.push(['var(--loss)', thermal.label, lampOff ? true : 'dotted']);
    }
    // Paper points (Bergonzo & Boyd 1994, Fig. 1), measured at 10 mbar, 1:10:55 and 20 mW/cm².
    const scatter = [];
    if (recipeId === 'excimerSiO2') {
      const at = (rows) => rows.map(([T, v]) => [1000 / cvdKelvin(T), Math.log10(v)]);
      scatter.push({ points: at(CVD_BERGONZO.fig1On), fill: 'var(--plot)', hollow: true, r: 4 }, { points: at(CVD_BERGONZO.fig1Off), fill: 'var(--loss)', hollow: true, r: 4 });
      thermalYs.push(...at(CVD_BERGONZO.fig1Off).map((p) => p[1]));
    }
    lines.push({ points: toPts(mine, (r) => r.vNmMin) });
    legend.push(['var(--plot)', method === 'lpcvd' || method === 'apcvd' ? 'Your conditions' : method === 'excimer' ? 'Lamp on (your conditions)' : 'This method']);
    if (scatter.length) legend.push(['var(--ink)', 'Bergonzo &amp; Boyd 1994, Fig. 1 (10 mbar, 1:10:55, 20 mW/cm²)', 'dot']);
    const mainYs = lines.at(-1).points.map((p) => p[1]);
    const mainLo = Math.min(...mainYs);
    // Extend the axis down to the thermal rate at the current temperature, by at most 8 decades.
    const thermalHere = thermal ? Math.log10(Math.max(thermal.vNmMin, 1e-30)) : NaN;
    const reach = thermal ? Math.max(thermalHere, mainLo - 8, Math.min(...thermalYs)) : NaN;
    const yDomain = logDomain([...mainYs, Math.log10(rates.vNmMin), mainLo - 1, reach, ...scatter.flatMap((sc) => sc.points.map((p) => p[1]))]);
    const clip = (pts) => within(pts, yDomain);
    const labels = [];
    if (thermal && thermalHere < yDomain[0]) {
      labels.push({ x: 1000 / rates.kelvin, y: yDomain[0] + 0.35, text: `↓ thermal at ${num(settings.T, 0)} °C: ${sig(thermal.vNmMin, 2)} nm/min (off scale)`, anchor: 1000 / rates.kelvin > (xDomain[0] + xDomain[1]) / 2 ? 'end' : 'start' });
    }
    const step = [25, 50, 100, 200].find((s) => (span[1] - span[0]) / s <= 8);
    const temps = [];
    for (let T = Math.ceil(span[0] / step) * step; T <= span[1]; T += step) temps.push([1000 / cvdKelvin(T), String(T)]);
    const topAxis = showTemperature ? { label: 'T (°C)', ticks: temps } : null;
    const compareLabel = method === 'apcvd' ? 'Compare with 10 mbar total (low pressure)' : method === 'lpcvd' ? 'Compare with 1013 mbar total (atmospheric)' : thermalInfo ? `Compare with ${thermalInfo.short}` : '';
    const toggle = `<label class="chart-toggle"><input type="checkbox" data-cvd-temperature ${showTemperature ? 'checked' : ''}> Temperature scale on top</label>`
      + ((compare || thermalInfo) && !lampOff ? `<label class="chart-toggle"><input type="checkbox" data-cvd-compare ${showCompare ? 'checked' : ''}> ${compareLabel}</label>` : '');
    return {
      meta: 'log v vs T⁻¹',
      markup: chartMarkup({ title: 'Growth regime', xLabel: '1000/T (K⁻¹)', yLabel: 'Growth velocity v (nm/min)', log: true, xDomain, yDomain, topAxis, yLabelSide: true,
        lines: lines.map((l) => ({ ...l, points: clip(l.points) })), labels, scatter, marker: [1000 / rates.kelvin, Math.log10(Math.max(rates.vNmMin, 1e-6))] }),
      extra: toggle + legendHtml(legend),
      caption: method === 'excimer' ? excimerRegimeCaption(thermalInfo) : rates.regime ? `${rates.regime.label} at ${num(settings.T, 0)} °C. Hot is on the left, as in the usual Arrhenius plots.${rates.illustrative ? ' Shape partly illustrative.' : ''}`
        : method === 'aacvd' ? 'The precursor decomposes on the hot substrate. Away from the published 550 °C the temperature dependence is illustrative. Hot is on the left.'
          : `Stimulated growth depends only weakly on substrate temperature, unlike thermal CVD. Hot is on the left.${thermalInfo ? ` At ${num(settings.T, 0)} °C this method grows ${sig(thermalInfo.ratio, 2)} times faster than ${thermalInfo.short} (${sig(thermalInfo.vNmMin, 2)} nm/min).` : ''}`,
    };
  }

  function excimerRegimeCaption(thermal) {
    const at = `At ${num(settings.T, 0)} °C the lamp gives ${sig(thermal.ratio, 2)} times the growth of ${thermal.short} (${sig(thermal.vNmMin, 2)} nm/min).`;
    if (recipeId === 'excimerSiO2') return `Lamp on: the light makes the radicals in the gas, so growth depends only weakly on temperature (fitted Eₐ ≈ 0.13 eV between 100 and 300 °C). Lamp off: the pyrolytic route (Eₐ 0.6 eV). Above about 400 °C the curves meet: thermal reactions take over and the silane supply limits growth. ${at} Hot is on the left.`;
    return `Growth hardly depends on temperature (Eₐ ≈ 0): the light, not the heat, makes the radicals. With the lamp off nothing grows at 200–300 °C. ${at} Hot is on the left.`;
  }

  // Top of a linear axis with four even, readable steps (e.g. 0.4, 2, 8, 20, 40, 60, 120).
  function cvdNiceTop(v) {
    const k = 10 ** Math.floor(Math.log10(v));
    return [1, 1.2, 1.6, 2, 2.4, 3, 4, 6, 8, 10].map((m) => m * k).find((t) => t >= v * (1 - 1e-9));
  }

  // Rate and refractive index against the gas ratio R (or, for the oxide, the pressure),
  // with the measured points of Bergonzo and Boyd.
  function seriesView() {
    const oxide = recipeId === 'excimerSiO2';
    const byP = oxide && seriesAxis === 'p';
    const paper = oxide ? (byP ? { T: 200, p: 8, flowB: 10, flowA: 1 } : { T: 200, p: 7, flowB: 10 }) : { T: 300, p: 10, flowB: 20 };
    paper.lamp = oxide ? 20 : 10; paper.d = 12; paper.substrate = 'si';
    if (oxide) paper.flowC = 55; else { paper.purge = true; paper.purity = '5.0'; }
    const xs = byP ? Array.from({ length: 37 }, (_, i) => 1 + i * 0.25) : Array.from({ length: 49 }, (_, i) => (oxide ? 1 : 0.25) + i * (oxide ? 15 : 23.75) / 48);
    const xNow = byP ? settings.p : rates.excimer.R;
    const sweep = (base) => xs.map((x) => {
      const q = byP ? { ...base, p: x } : { ...base, flowA: x / 100 * base.flowB };
      const r = cvdRates(q);
      return [x, r.vNmMin, r.excFilm.n];
    });
    const mineS = sweep({ ...runSettings() });
    const differs = Object.entries(paper).some(([k, v]) => !(byP && k === 'p') && !(!byP && k === 'flowA') && String(settings[k]) !== String(v));
    const paperS = differs ? sweep({ ...settings, ...paper }) : null;
    const rows = oxide ? (byP ? CVD_BERGONZO.fig5 : CVD_BERGONZO.fig3) : CVD_BERGONZO.nitride;
    const xDomain = byP ? [0, 10] : oxide ? [0, 16] : [0, 24];
    const xLabel = byP ? 'Total pressure p (mbar)' : `Gas ratio R = SiH₄/${oxide ? 'O₂' : 'NH₃'} (%)`;
    const vMax = Math.max(...mineS.map((p) => p[1]), ...(paperS ?? []).map((p) => p[1]), ...rows.map((r) => r[1]));
    const vTop = cvdNiceTop(vMax * 1.1);
    const nPts = rows.filter((r) => r[2] !== undefined);
    const nAll = [...mineS.map((p) => p[2]), ...(paperS ?? []).map((p) => p[2]), ...nPts.map((r) => r[2])];
    const nMin = Math.min(...nAll), nMax = Math.max(...nAll);
    const nStep = [0.01, 0.02, 0.05, 0.1, 0.2].find((st) => Math.floor(nMin / st + 1e-9) * st + 4 * st >= nMax - 1e-9) ?? 0.2;
    const nLo = Math.floor(nMin / nStep + 1e-9) * nStep;
    const nDomain = [nLo, nLo + 4 * nStep];
    const paperLine = (col) => (paperS ? [{ points: paperS.map((p) => [p[0], p[col]]), dashed: true, stroke: 'var(--muted)' }] : []);
    const dots = (col, fill) => ({ points: rows.filter((r) => r[col] !== undefined).map((r) => [r[0], r[col]]), fill, hollow: true, r: 4 });
    const markup = chartMarkup({ title: 'Growth rate and refractive index', xLabel, yLabel: 'Growth velocity v (nm/min)', xDomain, yDomain: [0, vTop],
      lines: [...paperLine(1), { points: mineS.map((p) => [p[0], p[1]]) }], scatter: [dots(1, 'var(--plot)')], marker: [xNow, rates.vNmMin],
      rightAxis: { label: 'Refractive index n', domain: nDomain, stroke: 'var(--loss)',
        lines: [...(paperS ? [{ points: paperS.map((p) => [p[0], p[2]]), dashed: true, stroke: 'var(--muted)' }] : []), { points: mineS.map((p) => [p[0], p[2]]) }],
        scatter: [{ points: nPts.map((r) => [r[0], r[2]]), square: true }], marker: [xNow, rates.excFilm.n],
        baseline: oxide ? 1.46 : (nDomain[0] <= 2.0 && nDomain[1] >= 2.0 ? 2.0 : undefined) } });
    const where = oxide ? (byP ? 'Fig. 5: R = 10 %, 200 °C, 20 mW/cm²' : 'Fig. 3: 7 mbar, 200 °C, 20 mW/cm²') : 'Fig. 3: 300 °C, NH₃ 20 sccm, 10 mbar, 12 mm, ≈ 10 mW/cm²';
    const axis = oxide ? `<div class="seg cvd-series-axis" role="group" aria-label="Horizontal axis">${[['R', 'Gas ratio R'], ['p', 'Pressure p']].map(([k, t]) =>
      `<button type="button" data-cvd-series="${k}" aria-pressed="${seriesAxis === k}">${t}</button>`).join('')}</div>` : '';
    const legend = legendHtml([['var(--plot)', 'Rate v (left scale)'], ['var(--loss)', 'Refractive index n (right scale)'], ...(paperS ? [['var(--muted)', 'Model at the paper’s conditions', true]] : []),
      ['var(--plot)', `Bergonzo &amp; Boyd ${oxide ? '1994' : '1993'}: v (circles), n (squares)`, 'dot']]);
    const lesson = oxide ? (byP ? 'Growth rises steeply with pressure (gas-phase chain reactions and ozone), but above about 8.5 mbar the films turn porous and hydrogen-rich: n falls below 1.44. The paper’s best compromise is 8 mbar and 200 °C.'
      : 'More silane per O₂ gives faster growth. Above R ≈ 10 % the film becomes Si-rich and n rises above 1.46, the value of thermal oxide.')
      : 'The gas ratio sets the stoichiometry. At low R there are plenty of NH₂ and NH radicals per silane: many Si–N bonds and a high n. At high R the Si–N bonding weakens and n falls. LPCVD Si₃N₄ has n ≈ 2.0; direct photo-CVD rarely exceeds 1.85 because some oxygen is always present.';
    return { meta: byP ? 'v and n vs p' : 'v and n vs R', markup, extra: axis + legend,
      caption: `${lesson} Points: ${where}.${paperS ? ' The dashed lines show the model at those conditions.' : ''}` };
  }

  function phaseMap() {
    const x0 = 59, x1 = 365, y0 = 38, y1 = 244;
    const px = (T) => x0 + (x1 - x0) * (T - 150) / 400, py = (R) => y1 - (y1 - y0) * R / 30;
    const region = (Ta, Tb, Ra, Rb, cls, label) => `<rect class="cvd-phase ${cls}" x="${px(Ta)}" y="${py(Rb)}" width="${px(Tb) - px(Ta)}" height="${py(Ra) - py(Rb)}"/>
      <text class="cvd-phase-label" x="${(px(Ta) + px(Tb)) / 2}" y="${(py(Ra) + py(Rb)) / 2 + 4}" text-anchor="middle">${label}</text>`;
    const ticks = [150, 250, 350, 450, 550].map((T) => `<text x="${px(T)}" y="${y1 + 20}" text-anchor="middle">${T}</text>`).join('')
      + [0, 10, 20, 30].map((R) => `<text x="${x0 - 8}" y="${py(R) + 4}" text-anchor="end">${R}</text>`).join('');
    const presets = Object.values(CVD_RECIPES.hwSi.presets).map((p) => `<circle cx="${px(p.T)}" cy="${py(p.R)}" r="4" fill="none" stroke="var(--muted)"><title>${p.label} (Schropp)</title></circle>`).join('');
    return `${region(150, 430, 0, 5, 'amorphous', 'Amorphous')}${region(150, 430, 10, 30, 'micro', 'Microcrystalline')}${region(430, 550, 10, 30, 'poly', 'Polycrystalline')}
      ${region(150, 430, 5, 10, 'edge', 'Transition')}${region(430, 550, 0, 10, 'edge', 'Mixed')}
      <path d="M${x0} ${y0}V${y1}H${x1}" stroke="var(--muted)" fill="none" opacity=".55"/>${ticks}${presets}
      <text class="major" x="11" y="19">H₂ dilution R</text><text class="major" x="212" y="286" text-anchor="middle">Substrate temperature Tₛ (°C)</text>
      <circle cx="${px(Math.min(550, settings.T))}" cy="${py(Math.min(30, settings.R))}" r="6" fill="var(--plot)" stroke="var(--surface)" stroke-width="2"/>`;
  }

  function growthView() {
    const minutes = mode === 'preview' ? plannedMinutes() : Math.max(plannedMinutes(), elapsed);
    const points = mode === 'preview'
      ? (isAld() ? Array.from({ length: 41 }, (_, i) => [minutes * i / 40, rates.gpc * settings.cycles * i / 40])
        : method === 'excimer' ? Array.from({ length: 41 }, (_, i) => [minutes * i / 40, cvdThicknessAfter(settings, minutes * i / 40)]) : [[0, 0], [minutes, previewThickness()]])
      : history;
    const ymax = Math.max(1, ...points.map((p) => p[1])) * 1.13;
    return {
      meta: mode === 'preview' ? 'Projection' : 'Run record',
      markup: chartMarkup({ title: 'Film growth', xLabel: 'Time t (min)', yLabel: 'Thickness h (nm)', xDomain: [0, minutes], yDomain: [0, ymax], lines: [{ points }], marker: points.at(-1) }),
      caption: isAld() ? `Digital growth: h = GPC × N<sub>cycle</sub> = ${num(rates.gpc, 3)} nm × ${settings.cycles}. Total time ${num(plannedMinutes(), 1)} min.`
        : (mode === 'preview' ? 'Projected thickness at the current settings.' : 'Thickness recorded during the run. Changes to the settings take effect immediately.')
          + (rates.excimer?.window < 1 || (recipeId === 'excimerSiN' && !settings.purge) ? ' Without the Ar purge the window clouds over and growth slows down (time scale illustrative).' : ''),
    };
  }

  function boundaryView() {
    const r = rates, recipe = r.recipe;
    const cs = r.Cs / r.Cg;
    const yG = 60, yS = 220, x0 = 60, x1 = 330;
    const delta = 110;
    const yDelta = yS - delta;
    const xCs = 120 + 160 * cs;
    const markup = `<svg class="chart cvd-boundary-chart" viewBox="0 0 390 295" role="img" aria-label="Concentration across the boundary layer">
      <rect x="${x0}" y="${yS}" width="${x1 - x0}" height="40" class="cvd-bl-substrate"/>
      <rect x="${x0}" y="${yDelta}" width="${x1 - x0}" height="${delta}" class="cvd-bl-layer"/>
      <text x="${x0 + 6}" y="${yS + 26}" class="cvd-bl-text">Substrate</text>
      <text x="${x0 + 6}" y="${yDelta + 16}" class="cvd-bl-text">Boundary layer δ</text>
      <path d="M280 ${yG}V${yDelta}L${(120 + 160 * cs) + 160} ${yS}" class="cvd-bl-profile"/>
      <text x="286" y="${yG + 6}" class="cvd-bl-math">C<tspan dy="4" font-size="10">g</tspan></text>
      <text x="${xCs + 166}" y="${yS - 8}" class="cvd-bl-math" text-anchor="start">C<tspan dy="4" font-size="10">s</tspan></text>
      <path d="M200 ${yDelta + 10}V${yS - 6}" class="cvd-bl-arrow" marker-end="url(#cvd-bl-head)"/>
      <text x="206" y="${(yDelta + yS) / 2}" class="cvd-bl-math">J<tspan dy="4" font-size="10">d</tspan></text>
      <path d="M140 ${yS - 4}h-40" class="cvd-bl-arrow react" marker-end="url(#cvd-bl-head2)"/>
      <text x="96" y="${yS - 10}" class="cvd-bl-math">J<tspan dy="4" font-size="10">r</tspan></text>
      <defs><marker id="cvd-bl-head" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--plot)"/></marker>
      <marker id="cvd-bl-head2" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--loss)"/></marker></defs>
      <text class="major" x="11" y="19">Reactant concentration C</text>
      <text x="195" y="286" text-anchor="middle" class="major">C<tspan dy="3" font-size="10">s</tspan><tspan dy="-3">/C</tspan><tspan dy="3" font-size="10">g</tspan><tspan dy="-3"> = h</tspan><tspan dy="3" font-size="10">δ</tspan><tspan dy="-3">/(h</tspan><tspan dy="3" font-size="10">δ</tspan><tspan dy="-3"> + k</tspan><tspan dy="3" font-size="10">r</tspan><tspan dy="-3">) = ${num(cs, 3)}</tspan></text>
    </svg>`;
    const rows = [
      ['h<sub>δ</sub>', `${sig(r.h * 100)} cm s⁻¹`], ['k<sub>r</sub>', `${sig(r.kr * 100)} cm s⁻¹`], ['k<sub>ss</sub>', `${sig(r.kss * 100)} cm s⁻¹`],
      ['p<sub>g</sub>', `${sig(r.pg)} Pa`], ['C<sub>g</sub>', `${sig(r.Cg)} m⁻³`], ['C<sub>s</sub>', `${sig(r.Cs)} m⁻³`],
      ['J<sub>ss</sub>', `${sig(r.Jss)} m⁻² s⁻¹`], ['N', `${sig(recipe.N)} m⁻³`], ['v = J<sub>ss</sub>/N', `${sig(r.vNmMin)} nm/min`],
    ];
    return {
      meta: '2-step model',
      markup,
      extra: `<dl class="cvd-readout">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`,
      caption: `At steady state J<sub>d</sub> = J<sub>r</sub> = J<sub>ss</sub>. N counts ${recipe.nLabel}.${r.illustrative ? ' Kinetic constants partly illustrative.' : ''}`,
    };
  }

  function profileView() {
    const profile = cvdFlowProfile(settings);
    if (!profile) return { markup: '', caption: 'No flow profile for this reactor.' };
    const h = thickness();
    const pts = profile.positions.map((x, i) => [100 * x, profile.values[i] * h]);
    const min = Math.min(...profile.values);
    return {
      meta: profile.label,
      markup: chartMarkup({ title: 'Thickness along the flow', xLabel: `${profile.label} (%)`, yLabel: 'Thickness h (nm)', xDomain: [0, 100], yDomain: [0, Math.max(1, h) * 1.13], lines: [{ points: pts }] }),
      caption: `Thinnest/thickest = ${num(100 * min, 0)} %. Precursor used up along the flow: ${num(100 * profile.depletion, 0)} %. ${method === 'lpcvd' ? 'Raise the zone ramp ΔT to compensate for depletion. ' : method === 'apcvd' ? 'Tilting the susceptor speeds up the gas downstream and keeps δ nearly constant.' : ''}${profile.label !== 'Position along susceptor' ? 'Hot walls are coated too: the wall film uses up precursor, flakes off as particles that land on the wafers, and the tube must be cleaned (etched) regularly.' : ''}`,
    };
  }

  function coverageView() {
    const cov = cvdStepCoverage(settings, rates);
    const ar = settings.aspect;
    const prof = cov.profile;
    const W = 60, D = Math.min(200, W * ar), x0 = 165, yTop = 60, t = 12;
    const wall = prof.map((f, i) => [x0 + t * f, yTop + D * i / 20]);
    const wallR = prof.map((f, i) => [x0 + W - t * f, yTop + D * i / 20]);
    const bottom = t * cov.bottom;
    const film = `M40 ${yTop - t}H${x0 + t * prof[0]}${wall.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join('')}
      L${x0 + t * cov.bottom} ${yTop + D - bottom}H${x0 + W - t * cov.bottom}${wallR.slice().reverse().map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join('')}
      L${x0 + W - t * prof[0]} ${yTop - t}H350V${yTop}H${x0 + W}V${yTop + D}H${x0}V${yTop}H40Z`;
    const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Film in a trench">
      <path d="M40 ${yTop}H${x0}V${yTop + D}H${x0 + W}V${yTop}H350V${yTop + D + 26}H40Z" class="cvd-trench-solid"/>
      <path d="${film}" class="cvd-trench-film"/>
      <text class="major" x="11" y="19">Trench cross-section, aspect ratio ${num(ar, 1)}</text>
      <text x="${x0 + W + 12}" y="${yTop + D - 4}">bottom ${num(100 * cov.bottom, 0)} %</text>
      <text x="${x0 + W + 12}" y="${yTop + 12}">top 100 %</text>
    </svg>`;
    const extra = `<label class="slider cvd-inline-slider"><label for="cvd-aspect">Aspect ratio depth/width</label><input id="cvd-aspect" type="range" min="0.5" max="10" step="0.5" value="${ar}"><output>${num(ar, 1)}</output></label>`;
    return {
      meta: 'Conformality',
      markup, extra,
      caption: isAld() ? aldCoverageCaption(cov.exposure)
        : `Reactive sticking s = 4k<sub>r</sub>/v̄ = ${sig(cov.sticking, 2)}${['pecvd', 'hwcvd', 'photo', 'excimer', 'aacvd'].includes(method) ? ' (typical radical or droplet value, illustrative)' : ''}. Low s lets molecules bounce deep into the trench before reacting. Knudsen-diffusion estimate.`,
    };
  }

  // Exposure needed (Gordon et al. 2003) against the exposure the pulses deliver.
  function aldCoverageCaption(e) {
    const recipe = rates.recipe;
    const row = (name, need, got, pulse, set) => `${name}: needs ${sig(need, 2)} Pa s, gets ${sig(got, 2)} Pa s (pulse ≥ ${pulse < 0.01 ? '0.01' : sig(pulse, 2)} s; set ${num(set, 2)} s)`;
    return `Self-limiting reactions coat deep features evenly if each pulse delivers enough exposure p·t. The exposure needed at aspect ratio ${num(settings.aspect, 1)} is about ${num(cvdAldExposureFactor(settings.aspect), 0)} times that of a flat surface (holes, Gordon et al. 2003). `
      + `${row(recipe.precursor, e.needA, e.gotA, e.pulseA, settings.pulseA)}. ${row('H₂O', e.needB, e.gotB, e.pulseB, settings.pulseB)}. `
      + `Partial pressure during a pulse ${e.pressure} Pa (illustrative); the pressure builds up with the reactor fill time.${rates.cvdPart > 0 ? ' The CVD part of the growth (short purges or decomposition) is much less conformal.' : ''}`;
  }

  // Film properties, warnings and sources sit under the process settings.
  function renderRecipeInfo() {
    const r = rates, recipe = r.recipe;
    const h = thickness();
    const rows = [['Film', `${recipe.film} (${recipe.formula})`], ['Structure', r.structure], ['Thickness h', `${sig(h)} nm`]];
    if (r.nitride?.stress !== undefined) rows.push(['Refractive index n (780 nm, EPFL fit)', num(r.nitride.n, 2)], ['Film stress', `${sig(r.nitride.stress, 3)} MPa tensile`], ['Si/N ratio', `${num(r.nitride.siN, 2)} (Si₃N₄ = 0.75)`]);
    else if (r.nitride) rows.push(['Refractive index n', `${num(r.nitride.n, 2)} (trend from Śmietana et al.)`]);
    const thermal = cvdThermalRatio(settings, r);
    if (thermal) rows.push([`Growth rate / ${thermal.short} at ${num(settings.T, 0)} °C`, `${sig(thermal.ratio, 2)} (thermal: ${sig(thermal.vNmMin, 2)} nm/min)`]);
    if (r.gibbs !== undefined) rows.push(['ΔG of TiCl₄ + CH₄ → TiC + 4 HCl', `${sig(r.gibbs, 3)} kJ/mol at ${num(r.kelvin, 0)} K`], ['Thermal route', r.gibbs > 0 ? 'Not favoured: needs > 970 °C (LPCVD > 1000 °C)' : 'Thermodynamically favoured']);
    if (r.doping) {
      const d = r.doping;
      rows.push(['Phosphorus', d.label], ['Resistivity ρ', d.rho ? `${sig(d.rho, 3)} Ω cm` : 'too resistive for Hall'], ['Carrier density n', d.n ? `${sig(d.n, 3)} cm⁻³` : '—'],
        ['Mobility μ', d.mu ? `${num(d.mu, 1)} cm² V⁻¹ s⁻¹` : '—'], ['Transmittance at 550 nm', `${num(d.T550, 1)} %`], ['Sheet resistance at this h', d.rho ? `${sig(d.rho / (Math.max(h, 1) * 1e-7), 3)} Ω/□` : '—']);
    }
    if (r.utilisation !== undefined) rows.push(['Gas utilisation (estimate)', `${num(100 * r.utilisation, 0)} % (up to ≈ 80 % reported)`]);
    if (r.droplet !== undefined) rows.push(['Median droplet diameter (Lang)', `${num(r.droplet, 1)} µm (≈ 3 µm reported at 1.6 MHz)`]);
    if (r.oxide) rows.push(['Refractive index n (633 nm)', `${num(r.oxide.n, 3)} (1.46 at the UCSB recipe; trend illustrative)`], ['N₂O/SiH₄ ratio', num(r.oxide.ratio, 1)], ['Film stress (UCSB)', '≈ 390 MPa, typically compressive']);
    if (r.wfOrder) rows.push(['WF₆ kinetics', r.wfOrder], ['Rate law', 'R = c₁ e<sup>−Eₐ/RT</sup> p<sub>WF₆</sub> p<sub>H₂</sub><sup>½</sup>/(1 + c₂p<sub>WF₆</sub>)']);
    if (isAld()) rows.push([`Saturation ${recipe.precursor} / H₂O`, `${num(100 * r.satA, 0)} % / ${num(100 * r.satB, 0)} %`], ['Purge needed at this T', `≈ ${num(r.purgeNeed, 0)} s (illustrative)`]);
    if (method === 'bubbler') rows.push(['TMGa vapour pressure', `${sig(r.pv / 1000, 3)} kPa at ${settings.bubblerT} °C`], ['TMGa pick-up', `${sig(r.pickup, 3)} sccm (${sig(r.molPerMin * 1e6, 3)} µmol/min)`], ['p(TMGa) in reactor', `${sig(r.pg, 3)} Pa`]);
    if (method === 'dli') rows.push(['BBC vapour flow', `${sig(r.bbcSccm, 3)} sccm`], ['Toluene vapour flow', `${sig(r.tolueneSccm, 3)} sccm`]);
    if (method === 'excimer') {
      const e = r.excimer, f = r.excFilm, oxide = recipeId === 'excimerSiO2';
      rows.push([`Gas ratio R = SiH₄/${oxide ? 'O₂' : 'NH₃'}`, `${sig(e.R, 3)} %`], ['Photon flux at the wafer', `${sig(e.atWafer, 3)} mW/cm² (${num(100 * e.transmitted, 0)} % of the light)`],
        ['Absorbed in the gas', `${num(100 * e.absorbed, 0)} %`]);
      if (e.window < 1) rows.push(['Window transmission', `${num(100 * e.window, 0)} % (deposit on the window)`]);
      if (oxide) rows.push(['Refractive index n', `${num(f.n, 3)} (fit to Figs. 3, 5, 7)${f.porous ? ': porous' : ''}`], ['Bonded hydrogen (Si–H)', `≈ ${num(f.H, 1)} % (≈ 10 % at 10 mbar and 200 °C; trend illustrative)`],
        ['Buffered-HF etch rate', `≈ ${num(f.etch, 0)} Å/s (20 Å/s dense, up to 60 Å/s porous)`], ['Best films (paper)', 'n = 1.46, breakdown 6–10 MV/cm']);
      else rows.push(['Refractive index n', `${num(f.n, 2)}${f.oxygen > 0 ? ` (${num(f.nPure, 2)} with 5.0 gas)` : ''}`], ['Bonded hydrogen', 'Below a few % (no Si–H peak near 2175 cm⁻¹); PECVD SiNₓ:H holds up to 35 %'],
        ['Film quality (paper)', 'Buffered-HF etch 30 Å/s, breakdown ≈ 10 MV/cm, uniform within a few % over 4 cm²']);
    }
    const limit = CVD_SUBSTRATE_LIMITS[settings.substrate];
    if (limit) rows.push([`${limit.name}: highest safe temperature`, `≈ ${limit.maxC} °C (${limit.basis})`]);
    $('cvd-recipe-info').innerHTML = recipeInfoMarkup(rows, r.warnings, r.notes, sources([...recipe.sources, ...(limit ? [limit.source] : [])]));
  }

  // Morphology and Lightbox reuse the Atom Shop's lattice model and renderer.
  function renderFilmView() {
    views ??= new LabFilmViews('cvd', morphologyWorkerCode);
    const recipe = rates.recipe;
    const { conditions, basis } = cvdGrowthConditions(settings, rates);
    const { nm, sim, segments, reference } = labFilmSegments(conditions, thickness());
    const damage = rates.substrateDamage ? { severity: Number(rates.substrateDamage.severity.toFixed(2)), tint: rates.substrateDamage.tint } : null;
    const key = `cvd|${recipeId}|${lightboxWafer()}|${JSON.stringify(conditions)}|${nm}|${damage?.severity ?? 0}`;
    const damageNote = rates.substrateDamage ? `<strong class="cvd-damage">${rates.substrateDamage.name} is heat-damaged at ${num(settings.T, 0)} °C: ${rates.substrateDamage.damage}.</strong> ` : '';
    $('cvd-graphic').hidden = true;
    $('cvd-extra').innerHTML = '';
    const tint = recipe.optics ? '#e3eceb' : labHexColour(filmColour(Math.max(50, thickness())));
    if (plot === 'morphology') {
      const gpu = views.showMorphology({ key, segments, reference });
      $('cvd-plot-meta').textContent = sim < nm ? `Top ${sig(sim, 2)} nm of ${sig(nm)} nm` : `${recipe.formula} · ${sig(nm)} nm`;
      $('cvd-caption').innerHTML = `${damageNote}${damageNote ? 'The warping is on the millimetre scale, far wider than this view: see the Lightbox. ' : ''}${basis} Teaching model: the Atom Shop's lattice growth with arrival from the gas phase (less shadowing when the sticking coefficient is low). ${sim < nm ? 'Smooth growth reaches its final roughness within the top layers, so only those are simulated. ' : ''}Heights are to scale; lateral cells are not. ${gpu ? 'Drag or use arrow keys to rotate.' : ''}`;
    } else {
      const film = { name: recipe.optics ?? recipe.film, formula: recipe.formula, colour: tint };
      const gpu = views.showLightbox({ key: `${key}|box`, segments, reference, nm, film, wafer: lightboxWafer(), name: recipe.label, damage });
      $('cvd-plot-meta').textContent = recipe.formula;
      $('cvd-caption').innerHTML = `${damageNote}${recipe.optics ? 'Interference colour from the film thickness and optical constants. ' : ''}Gloss from the modelled roughness. ${gpu ? 'Drag to rotate. Scroll or pinch to zoom.' : 'Simplified view. Drag to tilt.'}`;
    }
  }

  function sourceView() {
    const view = sourceChart();
    return { ...view, extra: (view.extra ?? '') + precursorCard() };
  }

  function sourceChart() {
    const r = rates, recipe = r.recipe;
    const mk = (opts) => chartMarkup(opts);
    switch (method) {
      case 'bubbler': {
        const pts = Array.from({ length: 41 }, (_, i) => { const T = -20 + i; return [T, cvdTmgaVapourPressure(cvdKelvin(T)) / 1000]; });
        return { meta: 'TMGa bubbler', markup: mk({ title: 'TMGa vapour pressure', xLabel: 'Bubbler temperature (°C)', yLabel: 'TMGa vapour pressure (kPa)', xDomain: [-20, 20], yDomain: [0, 30], lines: [{ points: pts }], marker: [settings.bubblerT, r.pv / 1000] }),
          caption: `Carrier pick-up F = F<sub>c</sub> p<sub>v</sub>/(p<sub>b</sub> − p<sub>v</sub>) = ${sig(r.pickup, 3)} sccm TMGa. NIST data. Keep every part after the bubbler warmer than the bath.` };
      }
      case 'dli': {
        const pts = [];
        for (let i = 0; i < Math.min(settings.freq, 20); i++) { const t0 = i / settings.freq * 1000, t1 = t0 + settings.open; pts.push([t0, 0], [t0, 1], [t1, 1], [t1, 0]); }
        pts.push([1000, 0]);
        return { meta: 'Injector', markup: mk({ title: 'Injector pulses', xLabel: 'Time (ms)', yLabel: 'Injector open', xDomain: [0, 1000], yDomain: [0, 1.3], lines: [{ points: [[0, 0], ...pts] }] }),
          caption: `${settings.freq} pulses per second of ${num(settings.open, 1)} ms give ${num(r.liquidMlMin, 2)} mL/min of solution. Michau et al. used 10–20 Hz. Injector flow per ms is illustrative.` };
      }
      case 'aacvd': {
        const pts = Array.from({ length: 41 }, (_, i) => { const f = 0.5 + 0.075 * i; return [f, cvdLangDiameter(0.0225, 792, f * 1e6) * 1e6]; });
        return { meta: 'Nebuliser', markup: mk({ title: 'Droplet size', xLabel: 'Nebuliser frequency f (MHz)', yLabel: 'Droplet diameter d (µm)', xDomain: [0.5, 3.5], yDomain: [0, 6], lines: [{ points: pts }], marker: [Number(settings.freq), r.droplet] }),
          caption: 'Lang: d = 0.34 (8πγ/ρf²)<sup>1/3</sup> for methanol. Powell et al. report droplets of about 3 µm at 1.6 MHz.' };
      }
      case 'hwcvd': {
        const pts = Array.from({ length: 41 }, (_, i) => { const T = 1200 + 25 * i; return [T, 100 * cvdFilamentEfficiency(T)]; });
        return { meta: 'Filament', markup: mk({ title: 'Filament dissociation', xLabel: 'Filament temperature (°C)', yLabel: 'SiH₄ dissociation (%)', xDomain: [1200, 2200], yDomain: [0, 110], lines: [{ points: pts }], marker: [settings.Tw, 100 * cvdFilamentEfficiency(settings.Tw)] }),
          caption: 'Silane breaks up on the hot filament. The curve is illustrative. Schropp used 1700–1820 °C.' };
      }
      case 'pecvd': {
        const pts = Array.from({ length: 41 }, (_, i) => { const P = 5 + i * (recipeId === 'pecvdSiN' ? 3.6 : recipeId === 'pecvdSiO2' ? 2.4 : 4.9); return [P, cvdRates({ ...settings, power: P }).vNmMin]; });
        return { meta: 'Plasma', markup: mk({ title: 'Rate and power', xLabel: 'Power P (W)', yLabel: 'Growth velocity v (nm/min)', xDomain: [0, pts.at(-1)[0]], yDomain: [0, Math.max(...pts.map((p) => p[1])) * 1.15], lines: [{ points: pts }], marker: [settings.power, r.vNmMin] }),
          caption: recipeId === 'pecvdSiO2' ? 'More power creates more radicals until the silane supply limits growth. UCSB: 22 W, ≈ 35 nm/min at 250 °C. Curve shape illustrative.' : recipeId === 'pecvdSiN' ? 'More power creates more radicals until the silane supply limits growth. Śmietana et al.: 50 W, 10.2–14.5 nm/min. Curve shape illustrative.' : 'Kim et al. report trends only, so the rate scale is illustrative.' };
      }
      case 'photo': {
        const pts = Array.from({ length: 21 }, (_, i) => [i * 5, cvdRates({ ...settings, lamp: i * 5 }).vNmMin]);
        return { meta: 'UV lamp', markup: mk({ title: 'Rate and lamp intensity', xLabel: 'Lamp intensity I (%)', yLabel: 'Growth velocity v (nm/min)', xDomain: [0, 100], yDomain: [0, 50], lines: [{ points: pts }], marker: [settings.lamp, r.vNmMin] }),
          caption: 'Without UV light there is no growth at these temperatures. The patent reports 15–40 nm/min. Linear dependence is illustrative.' };
      }
      case 'excimer': {
        const pts = Array.from({ length: 41 }, (_, i) => [i, cvdRates({ ...runSettings(), lamp: i }).vNmMin]);
        const e = r.excimer;
        const top = Math.max(...pts.map((p) => p[1]), r.vNmMin);
        const rows = [['Photon flux at the wafer', `${sig(e.atWafer, 3)} mW/cm² (${num(100 * e.transmitted, 0)} %)`],
          ['Absorbed in the gas', `${num(100 * e.absorbed, 0)} % (one pass ${num(100 * e.single, 0)} %, plus light reflected by the substrate)`],
          [`${recipeId === 'excimerSiO2' ? 'O₂' : 'NH₃'} partial pressure`, `${sig(e.pAbs, 3)} mbar`],
          ...(e.window < 1 ? [['Window transmission', `${num(100 * e.window, 0)} % (deposit on the window)`]] : [])];
        return { meta: 'Lamp', markup: mk({ title: 'Rate and lamp intensity', xLabel: 'Lamp intensity at 172 nm I (mW/cm²)', yLabel: 'Growth velocity v (nm/min)', xDomain: [0, 40], yDomain: [0, cvdNiceTop(Math.max(0.4, top * 1.1))], lines: [{ points: pts }], marker: [settings.lamp, r.vNmMin] }),
          extra: `<dl class="cvd-readout wide">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`,
          caption: recipeId === 'excimerSiO2'
            ? 'Only O₂ absorbs the 172 nm light; SiH₄ is transparent. Growth rises with the absorbed light until the surface step and the silane supply limit it. Measured: 70 % of the light reaches the wafer at 5 mbar and 50 % at 10 mbar (Bergonzo & Boyd 1994). The paper used 20 mW/cm²; the intensity dependence is illustrative.'
            : 'Only NH₃ absorbs the 172 nm light; SiH₄ is transparent. At 2/20 sccm the gas absorbs about 60 % in one pass, and the Si wafer reflects most of the rest back through the gas. The wafer warms by only a few kelvin. The paper gives about 1 nm/min at 10 mW/cm² and no intensity series: the linear dependence is illustrative.' };
      }
      case 'ald': {
        const tMaxMs = Math.max(60, Math.min(2000, settings.pulseA * 1200));
        const pts = Array.from({ length: 61 }, (_, i) => { const t = tMaxMs * i / 60 / 1000; return [t * 1000, cvdRates({ ...settings, pulseA: Math.max(t, 1e-4) }).gpc]; });
        return { meta: 'Saturation', markup: mk({ title: 'Saturation curve', xLabel: `${recipe.precursor} pulse (ms)`, yLabel: 'Growth per cycle (nm)', xDomain: [0, tMaxMs], yDomain: [0, Math.max(0.05, Math.ceil(r.gpcSat * 1.5 / 0.05) * 0.05)], lines: [{ points: pts }], marker: [settings.pulseA * 1000, r.gpc] }),
          extra: aldTiming(),
          caption: `Growth per cycle levels off once the surface is saturated. Saturation time is illustrative. Each cycle: ${recipe.precursor}, purge, H₂O, purge.` };
      }
      default: {
        const [tMin, tMax] = cvdTemperatureRange(recipeId);
        const pts = (f) => Array.from({ length: 41 }, (_, i) => { const T = tMin + (tMax - tMin) * i / 40; const q = cvdRates({ ...settings, T }); return [T, Math.log10(f(q) * 100)]; });
        const hs = pts((q) => q.h), ks = pts((q) => q.kr);
        const y = logDomain([...hs, ...ks].map((p) => p[1]));
        return { meta: 'Rate constants', markup: mk({ title: 'Rate constants', xLabel: 'Substrate temperature Tₛ (°C)', yLabel: 'Rate constants (cm/s)', log: true, xDomain: [tMin, tMax], yDomain: y,
          lines: [{ points: hs, stroke: '#5fae7b' }, { points: ks, stroke: '#d08a3c' }], marker: [settings.T, Math.log10(r.kr * 100)] }),
          extra: legendHtml([['#5fae7b', 'Mass transfer coefficient h<sub>δ</sub> ∝ T<sup>3/2</sup>/p'], ['#d08a3c', 'Reaction rate constant k<sub>r</sub> ∝ exp(−E<sub>a</sub>/kT)']]),
          caption: 'The smaller of h<sub>δ</sub> and k<sub>r</sub> controls the growth rate, because k<sub>ss</sub> = h<sub>δ</sub>k<sub>r</sub>/(h<sub>δ</sub> + k<sub>r</sub>).' };
      }
    }
  }

  // "Try it": guided experiments for each technique, in the shared dialog.
  const GUIDES = {
    apcvd: () => recipeId === 'siEpi' ? [
      'Open <b>Regime</b>. At 1000 °C growth is transport controlled (k<sub>r</sub>/h<sub>δ</sub> ≈ 12): about 720 nm/min.',
      'Lower T<sub>s</sub> to 700 °C. Growth falls to about 140 nm/min and the point moves onto the steep reaction-controlled branch.',
      'Return to 1000 °C and raise the total flow Q to 20 slm. The boundary layer thins, h<sub>δ</sub> rises and growth climbs to about 990 nm/min.',
      'Open <b>Profile</b> and tilt the susceptor: the film becomes more even along the flow.',
      'Raise the SiH₄ fraction x. Watch the gas-phase particle warning, then look at <b>Morphology</b>.',
    ] : [
      'Open <b>Regime</b> and change T<sub>s</sub>: oxide growth from silane depends only weakly on temperature.',
      'Raise the SiH₄ fraction x and watch for gas-phase particles.',
      'Open <b>Step coverage</b>: the reactive intermediates stick near the top of a trench.',
    ],
    lpcvd: () => recipeId === 'tungsten' ? [
      'Open <b>Regime</b> and change T<sub>s</sub>: W growth from WF₆ is reaction controlled with Eₐ = 68 kJ/mol.',
      'Lower the H₂:WF₆ ratio below 3 and read the warning.',
      'Open <b>Source</b>: WF₆ boils at 17 °C and gives HF; see the precursor card.',
    ] : [
      'Open <b>Profile</b>. With 100 wafers the thinnest/thickest ratio is about 72 %: silane is used up along the load.',
      'Raise the load to 150 wafers. Depletion grows and the ratio falls to about 61 %.',
      'Set the zone ramp ΔT to 20 K. The hotter back of the tube makes up for depletion: about 95 %.',
      'Open <b>Regime</b> and tick the 1013 mbar comparison. The dotted curve is the same silane pressure at 1013 mbar total: the boundary layer is then about 1000 times thicker in effect, so transport starts to limit growth at high temperature.',
      'Open <b>Step coverage</b> and raise the aspect ratio: reaction-controlled growth coats deep trenches well.',
    ],
    pecvd: () => [
      'Open <b>Source</b> and raise the power P: more radicals, until the gas supply limits growth.',
      `Open <b>Regime</b> and lower T<sub>s</sub>${recipeId === 'pecvdSiN' ? ' from 340 °C to 200 °C: growth only falls from 12.3 to 9.3 nm/min' : ''}. Tick the comparison to see the thermal route at the same temperature as a dotted line, many orders of magnitude slower.`,
      recipeId === 'pecvdTiC' ? 'Open <b>Source</b>: ΔG of the thermal route is positive below about 970 °C. The plasma makes TiC possible at 450 °C.' : 'Change the gas ratio and watch the refractive index n.',
      'Choose glass or polycarbonate where offered and push T<sub>s</sub> past the substrate limit; then look at the <b>Lightbox</b>.',
    ],
    hwcvd: () => [
      'Open <b>Source</b> and lower the filament temperature: silane is no longer dissociated.',
      'Open <b>Regime</b> (phase map) and raise the H₂ dilution R past 10: the film turns microcrystalline.',
      'Raise T<sub>s</sub> above 430 °C with high R: polycrystalline Si.',
      'Compare the growth rate with thermal LPCVD at the same T<sub>s</sub> in the <b>Regime</b> caption.',
    ],
    photo: () => [
      'Switch the lamp to 0 %: without UV there is no growth at these temperatures.',
      'Open <b>Regime</b>: the growth rate barely depends on T<sub>s</sub>, unlike thermal LTO (see the ratio in the caption).',
      'Choose polycarbonate and raise T<sub>s</sub> above 130 °C; then look at the <b>Lightbox</b>.',
    ],
    excimer: () => recipeId === 'excimerSiO2' ? [
      'Open <b>Regime</b>. At 200 °C switch the lamp off (I = 0): growth drops about 30 times, to the pyrolytic rate of about 1 nm/min.',
      'Lamp back to 20 mW/cm². Open <b>Rate and n</b> and choose Pressure p. Compare 5 and 10 mbar: fast but porous (n below 1.44) against slow and dense.',
      'Choose Gas ratio R and raise the SiH₄ flow until R passes 10 %: the film becomes Si-rich and n rises above 1.46.',
      'Tick <b>Shade half the wafer</b>: rate and n stay the same. The UV acts in the gas, not on the surface.',
      'Compare with the other photo method: choose Photo-CVD (Hg-sensitised) at 150 °C, then this method at 150 °C. Which molecule absorbs the light in each method, and what does that change?',
    ] : [
      'Open <b>Rate and n</b>. Lower the SiH₄ flow until R is about 0.5–1 %: n reaches about 1.85.',
      'Set the gas purity to 4.0: oxygen impurities react faster than NH₃, and n falls.',
      'Switch the lamp off: no deposition at all at 200–300 °C.',
      'Untick the Ar window purge, select Growth and press Run: the window clouds over and the growth curve flattens.',
      'Open <b>Regime</b> and change T<sub>s</sub> between 200 and 300 °C: the rate stays the same.',
    ],
    bubbler: () => [
      'Open <b>Source</b> and change the bubbler temperature: the TMGa vapour pressure and pick-up follow.',
      'Set the line temperature below the bubbler temperature and read the warning.',
      'Lower the AsH₃ partial pressure until the V/III ratio warning appears.',
      'Open <b>Regime</b>: growth is transport controlled above about 520 °C.',
    ],
    dli: () => [
      'Open <b>Source</b> and change the injection frequency and opening time: the liquid flow follows.',
      'Lower the vaporiser below 160 °C and read the warning.',
      'Open <b>Profile</b>: precursor is used up along the tube.',
    ],
    aacvd: () => [
      'Open <b>Source</b> and switch the nebuliser between 1.6 and 2.4 MHz: smaller droplets at higher frequency.',
      'Change the P doping and watch the sheet resistance.',
      'Raise T<sub>s</sub> above 550 °C: the float glass starts to soften (see the <b>Lightbox</b>).',
    ],
    ald: () => [
      `Open <b>Source</b> and shorten the ${rates.recipe.precursor} pulse to 0.01 s: the growth per cycle drops below saturation. Lengthen it again.`,
      `Shorten both purges to 2 s. The leftover precursor reacts in the gas phase: ${recipeId === 'al2o3' ? 'GPC rises to about 0.130 nm, ' : ''}CVD growth adds to ALD and a warning appears.`,
      'Restore the purges, open <b>Step coverage</b> and set the aspect ratio to 10. The caption gives the exposure needed and the exposure delivered.',
      'Now shorten a pulse: the bottom of the hole is coated less.',
      'Open <b>Regime</b> and scan T<sub>s</sub> across the ALD window.',
    ],
  };
  function openGuide() {
    const steps = GUIDES[method]();
    $('dialog-title').textContent = 'Try it';
    $('dialog-content').innerHTML = `<p>${CVD_METHODS[method].summary}</p><ol class="cvd-guide">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <p class="citation">Press Published recipe to start again. Use Preview for the estimated film; select Growth and press Run to watch the deposition.</p>`;
    $('dialog').showModal();
  }

  // Precursor card, vapour pressure and thermodynamics, shown under the Source chart.
  function precursorCard() {
    const card = cvdPrecursorCard(recipeId);
    const items = card.precursors.map((p) => {
      const rows = [['State', p.state], ['Vapour pressure', p.vapour], ['Decomposition', p.decomposition], ['Hazards', p.hazards]];
      return `<h4 class="cvd-card-title">${p.name}</h4><dl class="cvd-readout wide">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${vapourChart(p.key)}`;
    }).join('');
    const exhaust = `<dl class="cvd-readout wide"><div><dt>By-products</dt><dd>${card.byproducts.map(cvdFormula).join(', ') || '—'}</dd></div><div><dt>Exhaust treatment</dt><dd>${card.scrub.join(' ')}</dd></div></dl>`;
    const keys = [...new Set(card.precursors.flatMap((p) => p.sources))];
    return `<details class="cvd-card"><summary>Precursor card: ${card.precursors.map((p) => p.name).join(', ')}</summary>${items}${exhaust}${sources(keys)}</details>${thermoCard()}`;
  }
  const cvdFormula = (s) => s.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);

  function vapourChart(key) {
    const data = CVD_VAPOUR[key];
    if (!data) return '';
    const [lo, hi] = key === 'WF6' ? [-20, 20] : [0, 60];
    const end = key === 'WF6' ? 17 : hi; // WF₆ boils at 17.1 °C
    const pts = Array.from({ length: 41 }, (_, i) => { const T = lo + (end - lo) * i / 40; return [T, cvdVapourPressure(key, T) / 1000]; });
    const valid = pts.filter(([T]) => T >= data.valid[0] - 1e-9 && T <= data.valid[1] + 1e-9);
    const outside = pts.filter(([T]) => T <= data.valid[0] + 1e-9);
    const top = Math.max(...pts.map((p) => p[1]));
    const yTop = [0.4, 0.8, 1, 2, 4, 8, 12, 16, 20, 40, 80, 120, 160, 200].find((v) => v >= top * 1.08) ?? top * 1.2;
    const at20 = key === 'WF6' ? 17 : 20;
    return chartMarkup({ title: `${key} vapour pressure`, xLabel: 'Source temperature (°C)', yLabel: 'Vapour pressure (kPa)', xDomain: [lo, hi], yDomain: [0, yTop],
      lines: [...(outside.length > 1 ? [{ points: outside, dashed: true, stroke: 'var(--muted)' }] : []), { points: valid }], marker: [at20, cvdVapourPressure(key, at20) / 1000] })
      + `<p class="cvd-chart-note">${outside.length > 1 ? `Dashed: extrapolated below ${num(data.valid[0], 0)} °C, outside the fitted range. ` : ''}${key === 'WF6' ? 'WF₆ boils at 17.1 °C. ' : ''}Antoine equation: ${CVD_SOURCES[data.source].label}.</p>`;
  }

  function thermoCard() {
    const keys = CVD_RECIPE_THERMO[recipeId];
    if (!keys) return '';
    const rows = keys.map((key) => {
      const e = CVD_THERMO[key], g = cvdGibbs(e, rates.kelvin);
      return `<div><dt>${e.label ? `${e.label}: ` : ''}${e.reaction}</dt><dd>ΔG = ${sig(g.dG, 3)} kJ/mol, K = 10<sup>${num(g.log10K, 0)}</sup></dd></div>`;
    }).join('');
    const first = cvdGibbs(CVD_THERMO[keys[0]], rates.kelvin);
    return `<details class="cvd-card"><summary>Thermodynamics at ${num(settings.T, 0)} °C: ΔG = ${sig(first.dG, 3)} kJ/mol, K = 10<sup>${num(first.log10K, 0)}</sup></summary><dl class="cvd-readout wide">${rows}</dl>
      <p class="cvd-chart-note">ΔG = ΔH° − TΔS° from NIST-JANAF data at 298 K; K = exp(−ΔG/RT). ΔG &lt; 0 means the reaction can run, not that it is fast: the kinetics (activation energy Eₐ) decide the growth rate.</p>${sources(['janaf'])}</details>`;
  }

  // ALD valve sequence from the settings. During a run it scrolls in step with
  // the slowed-down chamber animation (one cycle per CVD_ALD_DISPLAY_CYCLE s).
  let sequenceClock = 0; // display seconds since the gas was turned on
  function sequenceView() {
    const recipe = rates.recipe;
    const durations = [settings.pulseA, settings.purgeA, settings.pulseB, settings.purgeB];
    const starts = durations.map((_, i) => durations.slice(0, i).reduce((a, b) => a + b, 0));
    const T = rates.cycleTime;
    if (running) sequenceClock = moleculeTime();
    const active = mode === 'growth' && elapsed > 0;
    const tau = active ? sequenceClock : 0;
    const per = CVD_ALD_DISPLAY_CYCLE / 4;
    const cycle = Math.floor(tau / CVD_ALD_DISPLAY_CYCLE), k = Math.min(3, Math.floor((tau % CVD_ALD_DISPLAY_CYCLE) / per));
    const now = cycle * T + starts[k] + ((tau % per) / per) * durations[k];
    const W = 2.2 * T, from = Math.max(0, now - 0.35 * W), to = from + W;
    const x0 = 96, x1 = 372, px = (t) => x0 + (x1 - x0) * (t - from) / W;
    const rows = [
      { label: recipe.precursor, step: 0, y: 58, colour: '#3f8fd8' },
      { label: 'N₂ purge', step: [1, 3], y: 104, colour: 'var(--muted)' },
      { label: recipe.second ?? 'H₂O', step: 2, y: 150, colour: '#3fbf9a' },
    ];
    const h = 26;
    let blocks = '', marks = '', notes = '';
    const firstCycle = Math.max(0, Math.floor(from / T)), lastCycle = Math.ceil(to / T);
    for (let n = firstCycle; n <= lastCycle; n++) {
      const c0 = n * T;
      if (c0 >= from && c0 <= to) marks += `<path d="M${px(c0).toFixed(1)} 40V246" class="cvd-seq-cycle"/>`;
      rows.forEach((row) => {
        for (const i of [row.step].flat()) {
          const a = c0 + starts[i], b = a + durations[i];
          if (b < from || a > to) continue;
          const xa = px(Math.max(a, from)), xb = Math.max(xa + 2.5, px(Math.min(b, to)));
          blocks += `<rect x="${xa.toFixed(1)}" y="${row.y - h}" width="${(xb - xa).toFixed(1)}" height="${h}" rx="1.5" fill="${row.colour}" class="cvd-seq-pulse${now >= a && now < b && active ? ' on' : ''}"/>`;
          if (n === firstCycle && i !== 3) notes += `<text class="cvd-seq-dur" x="${(xa + 3).toFixed(1)}" y="${row.y - h - 4}">${num(durations[i], durations[i] < 1 ? 3 : 1)} s</text>`;
        }
      });
    }
    // Film: one growth-per-cycle step at the end of each H₂O pulse.
    const film = [];
    const fy = (m) => 236 - 34 * Math.min(1, m / Math.max(1, Math.ceil(to / T) - firstCycle + 1));
    let m = 0;
    film.push([px(from), fy(0)]);
    for (let n = firstCycle; n <= lastCycle; n++) {
      const tEnd = n * T + starts[2] + durations[2];
      if (tEnd < from) continue;
      if (tEnd > to) break;
      film.push([px(tEnd), fy(m)]); m++; film.push([px(tEnd), fy(m)]);
    }
    film.push([px(to), fy(m)]);
    const tick = [0.5, 1, 2, 5, 10, 20, 30, 60, 120, 300].find((s) => W / s <= 6) ?? 600;
    let axis = '';
    for (let t = Math.ceil(from / tick) * tick; t <= to + 1e-9; t += tick) axis += `<path d="M${px(t).toFixed(1)} 246v5" stroke="var(--muted)"/><text x="${px(t).toFixed(1)}" y="266" text-anchor="middle">${num(t, 1)}</text>`;
    const cursor = active ? `<path d="M${px(now).toFixed(1)} 34V246" class="cvd-seq-now"/>` : '';
    const markup = `<svg class="chart cvd-sequence" viewBox="0 0 390 295" role="img" aria-label="ALD valve sequence: ${recipe.precursor} pulse ${durations[0]} s, purge ${durations[1]} s, ${recipe.second ?? 'H₂O'} pulse ${durations[2]} s, purge ${durations[3]} s">
      <text class="major" x="11" y="19">Valves open</text>
      ${rows.map((r) => `<text class="cvd-seq-label" x="${x0 - 8}" y="${r.y - h / 2 + 4}" text-anchor="end">${r.label}</text><path d="M${x0} ${r.y}H${x1}" stroke="var(--line)"/>`).join('')}
      <text class="cvd-seq-label" x="${x0 - 8}" y="226" text-anchor="end">Film</text>
      ${marks}${blocks}${notes}
      <path d="${film.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}" class="cvd-seq-film"/>
      <path d="M${x0} 246H${x1}" stroke="var(--muted)" opacity=".55"/>${axis}${cursor}
      <text class="major" x="${(x0 + x1) / 2}" y="286" text-anchor="middle">Process time t (s)</text>
    </svg>`;
    return {
      meta: active ? (running ? 'Running' : 'Paused') : 'Settings',
      markup,
      caption: `One cycle: ${recipe.precursor} ${num(durations[0], 3)} s, purge ${num(durations[1], 1)} s, ${recipe.second ?? 'H₂O'} ${num(durations[2], 3)} s, purge ${num(durations[3], 1)} s = ${num(T, 1)} s, adding ${num(rates.gpc, 3)} nm. `
        + `Dashed lines mark the start of each cycle. Pulses are short compared with the purges, so they are drawn at least 2.5 px wide.${active ? ' During a run the diagram follows the slowed-down chamber animation.' : mode === 'growth' ? ' Press Run to step through the cycles.' : ''}`,
    };
  }

  function aldTiming() {
    const parts = [['A', settings.pulseA, rates.recipe.precursor], ['P1', settings.purgeA, 'Purge'], ['B', settings.pulseB, 'H₂O'], ['P2', settings.purgeB, 'Purge']];
    const total = parts.reduce((s, p) => s + p[1], 0);
    let x = 0;
    return `<div class="cvd-timing" aria-label="One ALD cycle">${parts.map(([k, t, label]) => {
      const w = Math.max(16, 100 * t / total); x += w;
      return `<span class="cvd-step ${k}" style="flex:${w}"><b>${label}</b> ${num(t, t < 1 ? 2 : 1)} s</span>`;
    }).join('')}</div>`;
  }

  // ---------------------------------------------------------------- run
  function setMode(next) {
    mode = next;
    for (const b of $('cvd-mode').querySelectorAll('[data-cvd-mode]')) b.setAttribute('aria-pressed', String(b.dataset.cvdMode === mode));
    $('cvd-transport').hidden = mode !== 'growth';
    if (mode === 'preview' && running) pause();
    renderDuration();
    renderClock();
    update();
  }

  function renderClock() {
    const total = plannedMinutes();
    $('cvd-progress').value = total > 0 && Number.isFinite(total) ? Math.min(1, elapsed / total) : 0;
    $('cvd-clock').textContent = isAld() ? `${Math.floor(elapsed / cycleMinutes())} / ${settings.cycles} cycles` : `${num(elapsed, 1)} / ${num(total, 0)} min`;
    $('cvd-run').textContent = running ? 'Pause' : elapsed > 0 && elapsed < total ? 'Resume' : 'Run';
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    const total = plannedMinutes();
    const step = Math.min(total - elapsed, total / 12 * dt); // whole run in ≈ 12 s
    if (method === 'excimer') recompute(); // the light fades during the run when the window clouds over
    elapsed += step;
    grown += isAld() ? rates.gpc * step / cycleMinutes() : rates.vNmMin * step;
    history.push([elapsed, grown]);
    if (elapsed >= total - 1e-9) running = false;
    renderClock();
    renderMetrics();
    if (now - lastChamber > 500 || !running) { renderChamber(); lastChamber = now; } else renderMolecules();
    if (plot === 'growth' || plot === 'profile' || plot === 'sequence' || !running) renderPlot();
    renderRecipeInfo();
    if (running) requestAnimationFrame(frame);
  }

  function run() {
    if (running) { pause(); return; }
    if (elapsed >= plannedMinutes() - 1e-9) resetRun();
    if (elapsed === 0 || feedStart === null) feedStart = performance.now() / 1000;
    running = true;
    lastFrame = performance.now();
    renderChamber();
    requestAnimationFrame(frame);
  }
  function pause() { running = false; renderClock(); renderChamber(); }
  function resetRun() { running = false; feedStart = null; sequenceClock = 0; elapsed = 0; grown = 0; history = [[0, 0]]; renderClock(); update(); }

  // ---------------------------------------------------------------- choices
  function chooseRecipe(next, keepSubstrate = true) {
    recipeId = next;
    method = CVD_RECIPES[next].method;
    technique = CVD_METHODS[method].family;
    settings = cvdNewSettings(next, keepSubstrate ? settings.substrate : undefined);
    recompute();
    resetRun();
    renderTechniques();
    renderSettings();
    update();
  }
  const chooseMethod = (m) => chooseRecipe(CVD_METHODS[m].recipes[0]);

  $('cvd-techniques').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cvd-technique]');
    if (b && b.dataset.cvdTechnique !== technique) { technique = b.dataset.cvdTechnique; chooseMethod(CVD_TECHNIQUES[technique].methods[0]); }
  });
  $('cvd-method').addEventListener('change', (e) => chooseMethod(e.target.value));
  $('cvd-recipe').addEventListener('change', (e) => chooseRecipe(e.target.value));
  $('cvd-substrate').addEventListener('change', (e) => { settings.substrate = e.target.value; $('cvd-oxide-control').hidden = settings.substrate !== 'oxide'; update(); });
  $('cvd-oxide').innerHTML = THERMAL_OXIDE_NM.map((nm) => `<option value="${nm}">${nm} nm</option>`).join('');
  $('cvd-oxide').value = oxideNm;
  $('cvd-oxide').addEventListener('change', (e) => { oxideNm = Number(e.target.value); update(); });
  $('cvd-reset-recipe').addEventListener('click', () => chooseRecipe(recipeId));
  $('cvd-guide').addEventListener('click', openGuide);
  $('cvd-options').addEventListener('change', (e) => {
    const key = e.target.dataset.cvdOption;
    if (!key) return;
    const raw = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (key === 'preset') {
      const p = CVD_RECIPES.hwSi.presets[raw];
      Object.assign(settings, { preset: raw, wire: p.wire, Tw: p.Tw, d: p.d, T: p.T, R: p.R, p: p.p });
      renderSettings();
    } else {
      settings[key] = key === 'tilt' || key === 'freq' ? Number(raw) : raw;
      if (key === 'reactor') { renderSliders(); }
    }
    update();
  });
  $('cvd-sliders').addEventListener('input', (e) => {
    const key = e.target.dataset.cvdKey;
    if (!key) return;
    settings[key] = Number(e.target.value);
    const text = sliderValue(key, settings[key], e.target.dataset.unit);
    $(`cvd-value-${key}`).textContent = text;
    e.target.setAttribute('aria-valuetext', text);
    if (key === 'cycles') renderClock();
    update({ chamber: true });
  });
  $('cvd-extra').addEventListener('change', (e) => {
    const flag = ['data-cvd-temperature', 'data-cvd-compare'].find((a) => e.target.hasAttribute(a));
    if (!flag) return;
    if (flag === 'data-cvd-temperature') showTemperature = e.target.checked;
    else showCompare = e.target.checked;
    renderPlot();
    $('cvd-extra').querySelector(`[${flag}]`)?.focus();
  });
  $('cvd-extra').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cvd-series]');
    if (!b) return;
    seriesAxis = b.dataset.cvdSeries;
    renderPlot();
    $('cvd-extra').querySelector(`[data-cvd-series="${seriesAxis}"]`)?.focus();
  });
  $('cvd-extra').addEventListener('input', (e) => {
    if (e.target.id !== 'cvd-aspect') return;
    settings.aspect = Number(e.target.value);
    renderPlot();
    $('cvd-aspect')?.focus();
  });
  $('cvd-plot-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cvd-plot]');
    if (b) { plot = b.dataset.cvdPlot; renderPlot(); }
  });
  $('cvd-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-cvd-mode]'); if (b) setMode(b.dataset.cvdMode); });
  $('cvd-time').addEventListener('input', (e) => {
    duration = Number(e.target.value);
    $('cvd-time-value').textContent = `${duration} min`;
    e.target.setAttribute('aria-valuetext', `${duration} minutes`);
    renderClock();
    update({ chamber: true });
  });
  $('cvd-run').addEventListener('click', run);
  $('cvd-reset').addEventListener('click', resetRun);
  $('cvd-labels').addEventListener('click', () => {
    labels = !labels;
    $('cvd-labels').setAttribute('aria-pressed', String(labels));
    $('cvd-chamber-art').classList.toggle('hide-labels', !labels);
  });
  $('cvd-mobile-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cvd-mobile]');
    if (!b) return;
    $('cvd-workspace').dataset.mobile = b.dataset.cvdMobile;
    for (const x of $('cvd-mobile-nav').querySelectorAll('[data-cvd-mobile]')) x.setAttribute('aria-pressed', String(x === b));
  });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#cvd') && running) pause(); });

  renderTechniques();
  renderSettings();
  setMode('preview');
}

cvdLab();
