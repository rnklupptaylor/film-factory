import { WET_TECHNIQUES, WET_METHODS, WET_RECIPES, WET_SOURCES, WET_ANODISE_COLOURS, WET_AGITATION, WET_SILVER_COMPLEX, WET_F, wetKelvin, wetNewSettings, wetControls, wetOptions,
  wetRates, wetThickness, wetDefaultMinutes, wetHaringBlum, wetHullCurrent, wetGelTime, wetSolGel, wetCdSpeciation, wetCbd, wetCbdThickness,
  wetElectrolessNi, wetElectrolessCu, wetImmersionGold, wetAnodize, wetGrowthConditions } from './wet-model.mjs';
import { LabFilmViews, labFilmSegments, labHexColour, labPoreMorphology, recipeInfoMarkup } from './film-views.mjs';
import { wetCellMarkup } from './wet-cell.mjs';
import { chartMarkup, sci } from './graphics.mjs';
import { THERMAL_OXIDE_NM, stackColour, stackColourCSS } from './optics.mjs';

function wetLab() {
  const $ = (id) => document.getElementById(id);
  const num = (value, digits = 2) => Number(value.toFixed(digits)).toString().replace('-', '−');
  const sig = (value, digits = 3) => {
    if (!Number.isFinite(value)) return '—';
    if (value !== 0 && (Math.abs(value) < 0.01 || Math.abs(value) >= 1e5)) return sci(value, digits - 1);
    return Number(value.toPrecision(digits)).toString().replace('-', '−');
  };

  let technique = 'plating';
  let method = 'dc';
  let recipeId = 'acidCu';
  let settings = wetNewSettings(recipeId);
  let rates = wetRates(settings);
  let plot = 'polar';
  let mode = 'preview';
  let duration = wetDefaultMinutes(recipeId);
  let running = false;
  let elapsed = 0;
  let grown = 0;
  let history = [[0, 0]];
  let lastFrame = 0;
  let lastChamber = 0;
  let labels = true;
  let silarPhase = 0;
  // Anodising: colouring and sealing follow the anodising step. The Morphology and
  // Lightbox views show the part before or after them (Preview: after; Growth: before).
  let finish = 'after';

  const isCoating = () => method === 'dip' || method === 'spin';
  const isCycles = () => method === 'silar';
  const timeless = () => isCoating() || isCycles();
  const plannedMinutes = () => isCycles() ? settings.cycles * rates.cycleTime / 60 : isCoating() ? 1 : duration;
  const previewThickness = () => wetThickness(settings, rates, duration);
  const thickness = () => (mode === 'preview' ? previewThickness() : grown);
  const finishApplies = () => method === 'anodize' && rates.recipe.control !== 'barrier' && ((settings.colour ?? 'none') !== 'none' || settings.seal !== 'none');
  const finished = () => finishApplies() && finish === 'after';
  const coloured = () => finished() && (settings.colour ?? 'none') !== 'none';
  const nmText = (nm) => (nm >= 1000 ? `${sig(nm / 1000)} µm` : `${sig(nm)} nm`);

  // ---------------------------------------------------------------- colour
  function filmColour(nm = thickness(), afterColouring = false) {
    const r = rates, recipe = r.recipe;
    if (nm < 0.3) return 'transparent';
    switch (method) {
      case 'dc': case 'pulse':
        if (r.quality.key === 'burnt') return recipe.metal === 'Ni' ? '#4d4f4c' : recipe.metal === 'Ag' ? '#8d8f8f' : '#4a3326';
        if (recipe.metal === 'Cu') return r.quality.key === 'nodular' || settings.additives === 'none' ? '#a8694a' : '#d0815a';
        if (recipe.metal === 'Ni') return settings.additives === 'full' ? '#d3d5d0' : '#a6a8a3';
        return settings.complex === 'none' ? '#b9bcbf' : '#e6e9ec';
      case 'anodize':
        if (recipe.control === 'barrier') return stackColourCSS(stackColour('Amorphous alumina', nm, 'aluminium'));
        return (WET_ANODISE_COLOURS[afterColouring ? settings.colour : 'none'] ?? WET_ANODISE_COLOURS.none).hex;
      case 'eless': return recipe.metal === 'Ni' ? '#aaa79f' : '#c27a50';
      case 'displace': return nm > 40 ? '#d4a93c' : '#c7b27a';
      case 'dip': case 'spin': {
        const n = r.n;
        return stackColourCSS(stackColour([[n, 0], [n * 1.005, 0], [n * 1.012, 0]], nm, lightboxWafer()));
      }
      default: return nm > 60 ? '#e2ad1f' : '#ecd27a';
    }
  }

  // ---------------------------------------------------------------- controls
  function renderTechniques() {
    $('wet-techniques').innerHTML = Object.entries(WET_TECHNIQUES).map(([key, t]) =>
      `<button type="button" data-wet-technique="${key}" aria-pressed="${key === technique}">${t.label}</button>`).join('');
  }

  function renderSettings() {
    const recipe = WET_RECIPES[recipeId];
    const info = WET_METHODS[method];
    $('wet-method-title').textContent = info.title;
    $('wet-summary').textContent = info.summary;
    $('wet-method').innerHTML = WET_TECHNIQUES[technique].methods.map((m) => `<option value="${m}">${WET_METHODS[m].label}</option>`).join('');
    $('wet-method').value = method;
    $('wet-method').disabled = WET_TECHNIQUES[technique].methods.length === 1;
    $('wet-recipe').innerHTML = info.recipes.map((r) => `<option value="${r}">${WET_RECIPES[r].label}</option>`).join('');
    $('wet-recipe').value = recipeId;
    $('wet-recipe').disabled = info.recipes.length === 1;
    $('wet-reaction').innerHTML = `<span>${recipe.reaction}</span>${recipe.bath ? `<br><span>${recipe.bath}</span>` : recipe.electrolyte ? `<br><span>${recipe.electrolyte}</span>` : ''}`;
    $('wet-options').innerHTML = wetOptions(recipeId).map(([key, label, choices]) =>
      `<label class="setting-select"><span>${label}</span><select data-wet-option="${key}">${choices.map(([v, t]) =>
        `<option value="${v}" ${String(settings[key]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('');
    $('wet-substrate').innerHTML = Object.entries(recipe.substrates).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    $('wet-substrate').value = settings.substrate;
    $('wet-substrate').disabled = Object.keys(recipe.substrates).length === 1;
    $('wet-oxide-control').hidden = settings.substrate !== 'oxide';
    $('wet-hardware').textContent = info.hardware;
    renderSliders();
    renderDuration();
  }

  function sliderValue(key, value, unit) {
    if (unit === 'log') { const us = 10 ** value; return us >= 1000 ? `${num(us / 1000, us >= 1e4 ? 0 : 1)} ms` : `${num(us, us < 10 ? 1 : 0)} µs`; }
    const digits = key === 'U' && method === 'dip' ? 2 : Math.abs(value) < 1 ? 2 : Math.abs(value) < 10 ? 1 : 0;
    return `${num(value, key === 'pH' ? 1 : digits)}${unit ? ` ${unit}` : ''}`;
  }

  function renderSliders() {
    $('wet-sliders').innerHTML = wetControls(recipeId, settings).map(([key, label, symbol, unit, min, max, step]) => {
      const value = settings[key];
      const sym = symbol.includes('_') ? `${symbol.split('_')[0]}<sub>${symbol.split('_')[1]}</sub>` : symbol;
      return `<div class="slider"><label for="wet-setting-${key}">${label} <i>${sym}</i></label>
        <input id="wet-setting-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-wet-key="${key}" data-unit="${unit}" aria-valuetext="${sliderValue(key, value, unit)}">
        <output id="wet-value-${key}" for="wet-setting-${key}">${sliderValue(key, value, unit)}</output></div>`;
    }).join('');
  }

  function renderDuration() {
    $('wet-duration').hidden = timeless();
    $('wet-time').max = method === 'eless' ? 240 : 120;
    $('wet-time').value = duration;
    $('wet-time-value').textContent = `${duration} min`;
  }

  // ---------------------------------------------------------------- model
  function recompute() { rates = wetRates(settings); }
  function update({ chamber = true } = {}) {
    recompute();
    renderMetrics();
    renderPlot();
    renderRecipeInfo();
    if (chamber) renderChamber();
  }

  function renderChamber() {
    const art = $('wet-chamber-art');
    const coat = isCoating() ? {
      q: mode === 'growth' ? Math.min(1, elapsed / plannedMinutes()) : null,
      t: performance.now() / 1000,
      tint: (nm, n) => stackColourCSS(stackColour([[n, 0], [n * 1.005, 0], [n * 1.012, 0]], nm, lightboxWafer())),
    } : {};
    art.innerHTML = wetCellMarkup(settings, rates, filmColour(), { animate: running, phase: isCycles() ? silarPhase : null, coat });
    // A redrawn SVG restarts its SMIL clock; continue from the page clock so bubbles and stirrers keep moving smoothly.
    art.querySelector('svg')?.setCurrentTime?.(performance.now() / 1000);
    art.classList.toggle('hide-labels', !labels);
    $('wet-status').textContent = running ? 'Running' : mode === 'preview' ? 'Preview' : elapsed > 0 ? (elapsed >= plannedMinutes() - 1e-9 ? 'Complete' : 'Paused') : 'Standby';
    const legend = method === 'dc' || method === 'pulse' ? [['precursor', `${rates.recipe.metal === 'Ag' ? 'Ag complex' : `${rates.recipe.metal}²⁺`} ions`]]
      : method === 'anodize' ? [['precursor', 'H⁺ ions']] : [];
    $('wet-legend').innerHTML = legend.map(([cls, label]) => `<span><i class="cvd-key ${cls}"></i>${label}</span>`).join('');
  }

  // ---------------------------------------------------------------- metrics
  function renderMetrics() {
    const r = rates, h = thickness();
    let values;
    switch (method) {
      case 'dc': case 'pulse': values = [
        ['Growth rate', sig(r.v * 6e7), 'µm/min'], ['Thickness h', nmText(h), ''],
        [method === 'pulse' ? 'j<sub>p</sub>/j<sub>pL</sub>' : 'j/j<sub>L</sub>', num(r.load, 2), r.quality.label],
        ['Current efficiency', num(100 * r.eff, 0), '%']]; break;
      case 'anodize': values = r.recipe.control === 'barrier'
        ? [['Oxide thickness', nmText(h), ''], ['Formation voltage', num(r.U, 0), 'V'], ['Anodising ratio', '1.3', 'nm/V'], ['Pores', 'None', 'barrier type']]
        : [['Oxide growth', sig(r.vUmMin * 60), 'µm/h'], ['Thickness h', nmText(h), ''], ['Voltage U', num(r.U, 1), 'V'], ['Pore spacing D<sub>int</sub>', num(r.Dint, 0), 'nm']]; break;
      case 'eless': values = [['Deposition rate', sig(r.rate), 'µm/h'], ['Thickness h', nmText(h), ''],
        r.recipe.metal === 'Ni' ? ['Phosphorus', num(r.P, 1), 'wt%'] : ['pH', num(settings.pH, 1), ''],
        ['Bath stability', r.instability > 4 ? 'Decomposing' : r.instability > 1.5 ? 'Marginal' : 'Stable', '']]; break;
      case 'displace': { const g = wetImmersionGold(settings, duration); values = [['Gold thickness', nmText(h), ''], ['Self-limit', nmText(g.hMax * 1000), ''], ['Time constant τ', num(g.tau, 1), 'min'], ['Driving force ΔE°', num(r.recipe.metalE0 - (settings.substrate === 'copper' ? 0.337 : -0.257), 2), 'V']]; break; }
      case 'dip': case 'spin': values = [['Film thickness h', nmText(h), ''], ['Refractive index n', num(r.n, 3), 'at 550 nm'], ['Porosity', num(100 * r.porosity, 0), '%'],
        ['Per coating', nmText(r.perLayer * 1e9), r.cracked && settings.Tfire >= 150 ? 'cracks' : 'crack free']]; break;
      case 'cbd': values = [['Initial growth', sig(r.rate), 'nm/min'], ['Thickness h', nmText(h), ''], ['Cd(OH)₂ saturation S', sig(r.S, 2), ''], ['pH', num(r.pH, 1), '']]; break;
      case 'silar': values = [['Growth per cycle', num(r.gpc, 2), 'nm'], ['Thickness h', nmText(h), ''], ['Cycle time', num(r.cycleTime, 0), 's'], ['Total time', num(settings.cycles * r.cycleTime / 60, 0), 'min']]; break;
      default: values = [];
    }
    $('wet-metrics').innerHTML = values.map(([label, value, unit]) => `<div class="metric"><dt>${label}</dt><dd>${value} <small>${unit}</small></dd></div>`).join('');
  }

  // ---------------------------------------------------------------- plots
  const legendHtml = (items) => `<p class="cvd-chart-legend">${items.map(([colour, label, dashed]) =>
    `<span><i style="border-top:${dashed ? '2px dashed' : '3px solid'} ${colour}"></i><span>${label}</span></span>`).join('')}</p>`;
  const sources = (keys) => `<p class="cvd-sources">${keys.map((k) => WET_SOURCES[k]).map((s) => s.href
    ? `<a href="${s.href}" target="_blank" rel="noopener noreferrer">${s.label}</a>` : `<span>${s.label}</span>`).join('')}</p>`;
  const readout = (rows, wide = false) => `<dl class="cvd-readout${wide ? ' wide' : ''}">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

  const PLOT_TITLES = { polar: 'Polarisation', nernst: 'Nernst layer', cell: 'Cell voltage', hull: 'Hull cell', throw: 'Throwing power', growth: 'Growth',
    pulse: 'Pulses', pores: 'Pores', driving: 'Driving force', rate: 'Rate', uniform: 'Uniformity', chem: 'Sol chemistry', thickness: 'Thickness', firing: 'Firing',
    species: 'Speciation', kinetics: 'Kinetics', cycle: 'Cycle', morphology: 'Morphology', lightbox: 'Lightbox' };
  const LIGHTBOX_WAFER = { seed: 'copper', copper: 'copper', brass: 'brass', steel: 'steel', abs: 'abs', pcb: 'pcb', glass: 'borofloat', si: 'silicon',
    alu: 'aluminium', al99: 'aluminium', al1050: 'aluminium', al6061: 'aluminium', niP: 'steel', fto: 'borofloat', cigs: 'silicon' };
  let oxideNm = 300; // thermal oxide under the film, when that substrate is chosen
  const lightboxWafer = () => settings.substrate === 'oxide' ? `sio2-${oxideNm}` : LIGHTBOX_WAFER[settings.substrate] ?? 'silicon';
  let views = null;

  function renderPlotNav() {
    const plots = WET_METHODS[method].plots;
    if (!plots.includes(plot)) plot = plots[0];
    $('wet-plot-nav').innerHTML = plots.map((key) => `<button type="button" data-wet-plot="${key}" aria-pressed="${key === plot}">${PLOT_TITLES[key]}</button>`).join('');
  }

  function renderFinishNav() {
    const nav = $('wet-finish');
    const show = finishApplies() && (plot === 'morphology' || plot === 'lightbox');
    nav.hidden = !show;
    if (!show) return;
    const what = (settings.colour ?? 'none') !== 'none' ? 'colouring' : 'sealing';
    nav.innerHTML = [['before', `Before ${what}`], ['after', `After ${what}`]].map(([key, label]) =>
      `<button type="button" data-wet-finish="${key}" aria-pressed="${key === finish}">${label}</button>`).join('');
  }

  function renderPlot() {
    renderPlotNav();
    renderFinishNav();
    if (plot === 'morphology' || plot === 'lightbox') { renderFilmView(); return; }
    views?.hide();
    const view = VIEWS[plot]();
    $('wet-plot-meta').textContent = view.meta ?? '';
    $('wet-graphic').innerHTML = view.markup ?? '';
    $('wet-graphic').hidden = !view.markup;
    $('wet-extra').innerHTML = view.extra ?? '';
    $('wet-caption').innerHTML = view.caption ?? '';
  }

  // Lightbox film: optical constants where the film is thin and transparent or a
  // tabulated metal, otherwise the tint of the Film view.
  function lightboxFilm(nm) {
    const r = rates, recipe = r.recipe;
    const colour = labHexColour(filmColour(Math.max(nm, 50), coloured()));
    switch (method) {
      case 'dc': case 'pulse':
        return r.quality.key === 'burnt' ? { name: `Burnt ${recipe.film.toLowerCase()}`, formula: recipe.formula, colour } : { name: recipe.film, formula: recipe.formula, colour };
      case 'anodize':
        return recipe.control === 'barrier' ? { name: 'Amorphous alumina', formula: recipe.formula, colour: '#e3eceb' }
          : { name: 'Anodic alumina', formula: recipe.formula, colour, transparent: false };
      case 'eless': return recipe.metal === 'Ni' ? { name: recipe.film, formula: recipe.formula, colour } : { name: 'Copper', formula: 'Cu', colour };
      case 'displace': return { name: 'Gold', formula: 'Au', colour };
      case 'dip': case 'spin': return { name: recipe.film, formula: recipe.formula, colour: '#e3eceb', optics: [[r.n, 0], [r.n * 1.005, 0], [r.n * 1.012, 0]], transparent: true };
      default: return { name: 'Cadmium sulfide', formula: 'CdS', colour };
    }
  }

  function finishCaption() {
    if (!finishApplies()) return '';
    if (!finished()) return ' As anodised: open pores, before colouring and sealing.';
    const kind = (WET_ANODISE_COLOURS[settings.colour] ?? WET_ANODISE_COLOURS.none).kind;
    const where = { dye: ' The dye adsorbs on the pore walls and does not change the shape of the surface.',
      electrolytic: ' The metal is deposited at the pore bottoms, below the part shown.',
      dip: ' The pigment precipitates inside the pores.' }[kind] ?? '';
    const seal = settings.seal === 'none' ? ' The pores stay open (no sealing).' : ' Sealing fills the pores with boehmite (AlOOH); shallow dimples remain at the surface (illustrative).';
    return where + seal;
  }

  // Morphology and Lightbox reuse the Atom Shop's lattice model and renderer.
  function renderFilmView() {
    views ??= new LabFilmViews('wet', morphologyWorkerCode);
    const recipe = rates.recipe;
    const { conditions, basis, pores } = wetGrowthConditions(settings, rates);
    const { nm, sim, segments, reference } = labFilmSegments(conditions, thickness());
    const key = `wet|${recipeId}|${lightboxWafer()}|${JSON.stringify(conditions)}|${nm}`;
    $('wet-graphic').hidden = true;
    $('wet-extra').innerHTML = '';
    if (plot === 'morphology') {
      if (pores && nm > 0) {
        const r = rates;
        const sealed = finished() && settings.seal !== 'none';
        const model = labPoreMorphology({ Dint: r.Dint, Dp: r.Dp, order: r.order, sealed });
        views.showMorphology({ key: `pores|${num(r.Dint, 0)}|${num(r.Dp, 0)}|${num(r.order, 2)}|${sealed}`, model });
        $('wet-plot-meta').textContent = `Top ${num(22 * r.Dint / 8, 0)} nm of the oxide`;
        $('wet-caption').innerHTML = `Pore array to scale: D<sub>int</sub> = ${num(r.Dint, 0)} nm, D<sub>p</sub> = ${num(r.Dp, 0)} nm, ${r.order > 0.7 ? 'self-ordered' : r.order > 0.3 ? 'partly ordered' : 'disordered'}. Only the top of the ${nmText(thickness())} oxide is shown. The voids figure is the porosity.${finishCaption()}`;
        return;
      }
      const gpu = views.showMorphology({ key, segments, reference });
      $('wet-plot-meta').textContent = sim < nm ? `Top ${nmText(sim)} of ${nmText(nm)}` : `${recipe.formula} · ${nmText(nm)}`;
      $('wet-caption').innerHTML = `${basis} Teaching model: the Atom Shop's lattice growth; the mapping from bath settings is illustrative. ${sim < nm ? 'Smooth growth reaches its final roughness within the top layers, so only those are simulated. ' : ''}Heights are to scale; lateral cells are not. ${gpu ? 'Drag or use arrow keys to rotate.' : ''}`;
      return;
    }
    const film = lightboxFilm(nm);
    const gpu = views.showLightbox({ key: `${key}|box|${film.name}|${film.colour}`, segments, reference, nm, film, wafer: lightboxWafer(), name: recipe.label });
    $('wet-plot-meta').textContent = recipe.formula;
    $('wet-caption').innerHTML = `${finishApplies() ? (finished() ? 'After colouring and sealing. ' : 'As anodised, before colouring and sealing. ') : ''}${film.optics || film.name === 'Amorphous alumina' || film.name === 'Cadmium sulfide' ? 'Interference colour from the film thickness and optical constants. ' : ''}Gloss from the modelled roughness. ${gpu ? 'Drag to rotate. Scroll or pinch to zoom.' : 'Simplified view. Drag to tilt.'}`;
  }

  const platingCurve = (patch = {}, xMin = -2, xMax = 2) => Array.from({ length: 60 }, (_, i) => {
    const logj = xMin + (xMax - xMin) * i / 59;
    const s = { ...settings, ...patch, j: 10 ** logj, jp: 10 ** logj };
    const r = wetRates(s);
    return [logj, r.E];
  });

  const VIEWS = {
    polar() {
      const r = rates;
      const logJL = Math.log10(r.jLimit / 100);
      const xMax = Math.max(logJL + 0.4, Math.log10(r.j / 100) + 0.2) <= 2 ? 2 : 3, xMin = xMax - 4; // 5 round ticks
      const pts = platingCurve({}, xMin, xMax);
      const ys = pts.map((p) => p[1]);
      const y0 = Math.floor((Math.min(...ys) - 0.1) * 5) / 5, y1 = Math.ceil((r.Eeq + 0.1) * 5) / 5;
      return {
        meta: 'E vs log j',
        markup: chartMarkup({ title: 'Polarisation curve', xLabel: 'Current density log₁₀ j (A/dm²)', yLabel: 'Cathode potential E (V vs SHE)', xDomain: [xMin, xMax], yDomain: [y0, y1],
          lines: [{ points: [[xMin, r.Eeq], [xMax, r.Eeq]], dashed: true, stroke: 'var(--muted)' }, { points: [[logJL, y0], [logJL, y1]], dashed: true, stroke: '#d08a3c' }, { points: pts }],
          marker: [Math.log10(r.j / 100), r.E] }),
        extra: legendHtml([['var(--muted)', `Nernst potential E = ${num(r.Eeq, 3)} V`, true], ['#d08a3c', `Limiting current j<sub>L</sub> = ${sig(r.jLimit / 100)} A/dm²`, true], ['var(--plot)', 'Cathode potential']]),
        caption: `Activation polarisation at low j, concentration polarisation as j approaches j<sub>L</sub>, then hydrogen evolution. Kinetic constants (j₀, α) are typical values, illustrative. ${r.quality.note}`,
      };
    },
    nernst() {
      const r = rates, recipe = r.recipe;
      const ce = Math.max(0, 1 - r.jm / r.jLimit);
      const x0 = 70, x1 = 340, yTop = 60, yBot = 230;
      const deltaPx = 160;
      const py = (c) => yBot - (yBot - yTop) * c;
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Concentration profile in the Nernst diffusion layer">
        <rect x="${x0 - 22}" y="${yTop - 10}" width="22" height="${yBot - yTop + 10}" class="cvd-bl-substrate"/>
        <rect x="${x0}" y="${yTop - 10}" width="${deltaPx}" height="${yBot - yTop + 10}" class="cvd-bl-layer"/>
        <path d="M${x0} ${py(ce)}L${x0 + deltaPx} ${py(1)}H${x1}" class="cvd-bl-profile"/>
        <text x="${x0 - 11}" y="${yBot + 18}" text-anchor="middle" class="cvd-bl-text">Cathode</text>
        <text x="${x0 + deltaPx / 2}" y="${yBot + 18}" text-anchor="middle" class="cvd-bl-text">δN = ${sig(r.delta * 1e6, 3)} µm</text>
        <text x="${x1}" y="${py(1) - 8}" text-anchor="end" class="cvd-bl-math">c<tspan dy="4" font-size="10">s</tspan></text>
        <text x="${x0 + 8}" y="${py(ce) - 8}" class="cvd-bl-math">c<tspan dy="4" font-size="10">e</tspan></text>
        <text class="major" x="11" y="19">Metal-ion concentration c/c<tspan dy="3" font-size="10">s</tspan></text>
        <text class="major" x="212" y="286" text-anchor="middle">Distance from the cathode</text></svg>`;
      return {
        meta: 'R = D(cs − ce)/δN',
        markup,
        extra: readout([['D', `${sig(r.D * 1e4)} cm² s⁻¹`], ['δN', `${sig(r.delta * 1e6)} µm`], ['c<sub>s</sub>', `${sig(recipe.c / 1000)} mol/L`], ['c<sub>e</sub>/c<sub>s</sub>', num(ce, 3)],
          [method === 'pulse' ? 'j<sub>pL</sub>' : 'j<sub>L</sub> = zFDc<sub>s</sub>/δN', `${sig(r.jLimit / 100)} A/dm²`], ['j<sub>metal</sub>/j<sub>L</sub>', num(r.ratio, 2)]]),
        caption: `Agitation thins the Nernst layer: ${WET_AGITATION[settings.agitation].label.toLowerCase()}. Higher temperature raises D. D is the dilute-solution value scaled with temperature (Stokes–Einstein).`,
      };
    },
    cell() {
      const c = rates.cell;
      const parts = [['η<tspan dy="3" font-size="9">c</tspan>', c.etaC, '#3f8fd8'], ['η<tspan dy="3" font-size="9">a</tspan>', c.etaA, '#3fbf9a'], ['IR', c.IR, '#d08a3c']];
      const total = Math.max(c.total, 1e-6);
      let x = 40;
      const bars = parts.map(([label, v, col]) => { const w = 300 * v / total; const out = `<rect x="${x}" y="110" width="${Math.max(0.5, w)}" height="50" fill="${col}" opacity=".85"/>${w > 26 ? `<text x="${x + w / 2}" y="140" text-anchor="middle" class="wet-bar-text">${label}</text>` : ''}`; x += w; return out; }).join('');
      return {
        meta: 'E = ΔEa + ηa + IR + ΔEc + ηc',
        markup: `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Cell voltage terms">${bars}
          <text class="major" x="11" y="19">Cell voltage ${num(c.total, 2)} V</text>
          <text x="40" y="190" class="cvd-bl-text">Soluble anode of the same metal: ΔE<tspan dy="3" font-size="9">a</tspan><tspan dy="-3"> and ΔE</tspan><tspan dy="3" font-size="9">c</tspan><tspan dy="-3"> cancel.</tspan></text></svg>`,
        extra: readout([['Cathode overpotential η<sub>c</sub>', `${num(c.etaC, 3)} V`], ['Anode overpotential η<sub>a</sub>', `${num(c.etaA, 3)} V`], ['Ohmic drop IR', `${num(c.IR, 3)} V`],
          ['Electrolyte conductivity κ', `${sig(c.kappa / 100)} S/cm`], ['Gap d', `${num(settings.gap, 1)} cm`]]),
        caption: 'The ohmic drop grows with the gap and falls as conductivity rises with temperature. Conductivities are approximate.',
      };
    },
    hull() {
      const I = settings.hullI;
      const pts = Array.from({ length: 41 }, (_, i) => { const L = 0.65 + 7.6 * i / 40; return [L, wetHullCurrent(I, L)]; });
      const jL = rates.jLimit / 100;
      const band = pts.map(([L, j]) => { const q = j / jL; return { L, cls: q > 0.9 ? 'burnt' : q > 0.6 ? 'rough' : j < 0.2 ? 'thin' : 'good' }; });
      const panel = `<div class="wet-hull">${band.map((b) => `<span class="${b.cls}"></span>`).join('')}</div>`;
      return {
        meta: '267 mL cell',
        markup: chartMarkup({ title: 'Hull cell', xLabel: 'Distance from the high-current end L (cm)', yLabel: 'Local current density j (A/dm²)', xDomain: [0, 9], yDomain: [0, Math.max(...pts.map((p) => p[1])) * 1.1],
          lines: [{ points: [[0, jL], [9, jL]], dashed: true, stroke: '#d08a3c' }, { points: [[0, 0.6 * jL], [9, 0.6 * jL]], dashed: true, stroke: '#5fae7b' }, { points: pts }] }),
        extra: `${panel}${legendHtml([['#d08a3c', 'j<sub>L</sub>', true], ['#5fae7b', '0.6 j<sub>L</sub>', true]])}<label class="slider cvd-inline-slider"><label for="wet-hull">Cell current I</label><input id="wet-hull" type="range" min="0.5" max="5" step="0.5" value="${I}"><output>${num(I, 1)} A</output></label>`,
        caption: 'j = I(5.10 − 5.24 log₁₀L) along the inclined panel. The strip shows the expected deposit: burnt (dark), rough, good, and very thin (pale) where j is small.',
      };
    },
    throw() {
      const hb = wetHaringBlum(settings, rates.recipe, rates.j);
      const t1 = 120, t2 = t1 / hb.M;
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Haring–Blum cell">
        <rect x="40" y="70" width="310" height="140" rx="6" class="wet-hb-tank"/>
        <rect x="95" y="80" width="10" height="120" class="wet-hb-anode"/>
        <rect x="62" y="80" width="8" height="120" class="wet-hb-cathode"/><rect x="${70}" y="80" width="${Math.max(1, t1 / 12)}" height="120" class="wet-hb-film"/>
        <rect x="330" y="80" width="8" height="120" class="wet-hb-cathode"/><rect x="${330 - Math.max(1, t2 / 12)}" y="80" width="${Math.max(1, t2 / 12)}" height="120" class="wet-hb-film"/>
        <text x="66" y="230" text-anchor="middle" class="cvd-bl-text">near (1)</text><text x="334" y="230" text-anchor="middle" class="cvd-bl-text">far (5)</text>
        <text x="100" y="62" text-anchor="middle" class="cvd-bl-text">anode</text>
        <text class="major" x="11" y="19">Macro-throwing power S = ${num(hb.S, 1)} %</text>
        <text class="major" x="195" y="270" text-anchor="middle">S = (L − M)/(L + M − 2) × 100 %</text></svg>`;
      return {
        meta: 'Haring–Blum cell',
        markup,
        extra: readout([['Distance ratio L', '5'], ['Metal ratio M (near/far)', num(hb.M, 2)], ['j near', `${sig(hb.j1 / 100)} A/dm²`], ['j far', `${sig(hb.j2 / 100)} A/dm²`]]),
        caption: 'Only the ohmic drop would give M = L and S = 0. Polarisation that rises with current pushes metal to the far cathode. Raising the temperature raises the conductivity and the throwing power.',
      };
    },
    growth() {
      const minutes = mode === 'preview' ? plannedMinutes() : Math.max(plannedMinutes(), elapsed);
      const points = mode === 'preview'
        ? Array.from({ length: 61 }, (_, i) => { const t = minutes * i / 60; return [t, isCycles() ? rates.gpc * settings.cycles * i / 60 : wetThickness(settings, rates, t)]; })
        : history;
      const ymax = Math.max(1, ...points.map((p) => p[1])) * 1.13;
      const um = ymax > 2000;
      const pts = um ? points.map(([t, h]) => [t, h / 1000]) : points;
      return {
        meta: mode === 'preview' ? 'Projection' : 'Run record',
        markup: chartMarkup({ title: 'Film growth', xLabel: 'Time t (min)', yLabel: `Thickness h (${um ? 'µm' : 'nm'})`, xDomain: [0, minutes], yDomain: [0, um ? ymax / 1000 : ymax], lines: [{ points: pts }], marker: pts.at(-1) }),
        caption: method === 'dc' || method === 'pulse' ? `Faraday: h = ε j M t/(zFρ) with current efficiency ε = ${num(100 * rates.eff, 0)} %.`
          : method === 'cbd' ? 'Induction period, then growth that slows as precipitation in the bath uses up the reactants.'
            : method === 'displace' ? 'Displacement stops once the gold covers the substrate.'
              : method === 'silar' ? `Digital growth: ${num(rates.gpc, 2)} nm per cycle.` : 'Projected thickness at the current settings.',
      };
    },
    pulse() {
      const r = rates, T = r.tOn / r.duty, n = 3;
      const pts = [[0, 0]];
      for (let i = 0; i < n; i++) { const t0 = i * T * 1e3, t1 = t0 + r.tOn * 1e3; pts.push([t0, 0], [t0, settings.jp], [t1, settings.jp], [t1, 0]); }
      pts.push([n * T * 1e3, 0]);
      return {
        meta: 'Pulsating diffusion layer',
        markup: chartMarkup({ title: 'Current pulses', xLabel: 'Time t (ms)', yLabel: 'Current density j (A/dm²)', xDomain: [0, n * T * 1e3], yDomain: [0, Math.max(settings.jp, r.jpL / 100) * 1.2],
          lines: [{ points: [[0, r.jpL / 100], [n * T * 1e3, r.jpL / 100]], dashed: true, stroke: '#d08a3c' }, { points: [[0, r.jL / 100], [n * T * 1e3, r.jL / 100]], dashed: true, stroke: 'var(--muted)' }, { points: pts }] }),
        extra: `${legendHtml([['#d08a3c', 'Pulse limiting current j<sub>pL</sub>', true], ['var(--muted)', 'DC limiting current j<sub>L</sub>', true]])}${readout([['δ<sub>p</sub> = √(2Dt<sub>on</sub>)', `${sig(r.deltaP * 1e6)} µm`], ['δN', `${sig(r.delta * 1e6)} µm`],
          ['Average j', `${sig(r.jAvg / 100)} A/dm²`], ['j<sub>pL</sub>/j<sub>L</sub>', num(r.jpL / r.jL, 2)]])}`,
        caption: 'Pulses of 0.7–30 µs keep δ near 0.025–0.2 µm at the limiting current (Ibl). The peak current density can then far exceed j<sub>L</sub>, giving finer grains, while the average rate stays below j<sub>L</sub>.',
      };
    },
    pores() {
      const r = rates;
      if (rates.recipe.control === 'barrier') {
        const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Barrier oxide cross-section">
          <rect x="40" y="170" width="310" height="70" class="wet-al"/><rect x="40" y="${170 - Math.min(110, r.barrierNm / 5)}" width="310" height="${Math.min(110, r.barrierNm / 5)}" class="wet-oxide"/>
          <text x="195" y="215" text-anchor="middle" class="cvd-bl-text">Aluminium</text><text x="195" y="${165 - Math.min(110, r.barrierNm / 5) / 2}" text-anchor="middle" class="cvd-bl-text">Dense Al₂O₃, ${num(r.barrierNm, 0)} nm</text>
          <text class="major" x="11" y="19">Barrier oxide: ≈ 1.3 nm per volt</text></svg>`;
        return { meta: 'Barrier type', markup, caption: 'In near-neutral electrolytes the oxide does not dissolve, so a dense barrier layer grows until the field across it is too low to drive ions. Its thickness is set by the voltage.' };
      }
      const D = r.Dint, dp = r.Dp;
      const cells = [];
      const disorder = 1 - r.order;
      const a = 34; // drawn interpore distance (px): the pattern scales with U, so show it at fixed scale
      const rad = Math.max(2, 0.5 * a * dp / D);
      for (let row = 0; row < 7; row++) for (let col = -1; col < 6; col++) {
        const x = 36 + (col + (row % 2) * 0.5) * a + Math.sin(row * 7.1 + col * 3.3) * disorder * 9;
        const y = 42 + row * a * 0.866 + Math.cos(row * 5.3 + col * 2.1) * disorder * 9;
        const rr = rad * (1 + disorder * 0.35 * Math.sin(row * 3.7 + col * 1.9));
        if (x - rr > 20 && x + rr < 190 && y - rr > 25 && y + rr < 205) cells.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" class="wet-pore"/>`);
      }
      const thick = Math.min(130, 20 + rates.vUmMin * duration * 4);
      const pw = Math.max(3, 2 * rad * 0.8);
      const pores = Array.from({ length: 6 }, (_, i) => `<rect x="${(224 + i * 26 + (26 - pw) / 2 - 6).toFixed(1)}" y="${200 - thick}" width="${pw.toFixed(1)}" height="${thick - 8}" class="wet-pore-col"/>`).join('');
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Pore pattern and cross-section">
        <rect x="20" y="25" width="170" height="180" class="wet-oxide"/>${cells.join('')}
        <rect x="210" y="${200 - thick}" width="160" height="${thick}" class="wet-oxide"/>${pores}<rect x="210" y="200" width="160" height="40" class="wet-al"/>
        <rect x="210" y="192" width="160" height="8" class="wet-barrier"/>
        <text x="105" y="225" text-anchor="middle" class="cvd-bl-text">Top view</text><text x="290" y="260" text-anchor="middle" class="cvd-bl-text">Cross-section</text>
        <text x="290" y="222" text-anchor="middle" class="cvd-bl-text">Al</text>
        <text class="major" x="11" y="17">D<tspan dy="3" font-size="9">int</tspan><tspan dy="-3"> ≈ 2.5 nm/V × U = ${num(D, 0)} nm (not to scale)</tspan></text></svg>`;
      return {
        meta: `${num(r.U, 0)} V`,
        markup,
        extra: readout([['Interpore distance D<sub>int</sub>', `${num(D, 0)} nm`], ['Pore diameter D<sub>p</sub>', `${num(dp, 0)} nm`], ['Porosity', `${num(100 * r.porosity, 0)} %`],
          ['Barrier layer', `≈ ${num(r.barrier, 0)} nm`], ['Pore order', r.order > 0.7 ? 'Self-ordered' : r.order > 0.3 ? 'Partly ordered' : 'Disordered']]),
        caption: `Self-ordering windows (Domagalski et al.): sulfuric acid 19–25 V, oxalic acid 40 V, phosphoric acid 160–195 V. Pore diameter from porosity for a hexagonal pattern. Order also needs pure aluminium.`,
      };
    },
    driving() {
      const recipe = rates.recipe;
      const items = method === 'displace'
        ? [['Au⁺/Au', 1.69, '#d4a93c'], ['Cu²⁺/Cu', 0.337, '#d0815a'], ['Ni²⁺/Ni', -0.257, '#9a9c97']]
        : [[`${recipe.metal}²⁺/${recipe.metal}`, recipe.metalE0, recipe.metal === 'Cu' ? '#d0815a' : '#9a9c97'], [recipe.reducer, recipe.reducerE0, '#3f8fd8']];
      const py = (E) => 245 - (E + 1.8) / 3.8 * 210;
      const marks = items.map(([label, E, col]) => `<path d="M150 ${py(E)}H235" stroke="${col}" stroke-width="3"/><text x="243" y="${py(E) + 4}" class="cvd-bl-text">${label} ${num(E, 2)} V</text>`).join('');
      const ticks = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((E) => `<text x="40" y="${py(E) + 4}" text-anchor="end" class="cvd-bl-text">${num(E, 1)}</text><path d="M44 ${py(E)}h6" stroke="var(--muted)"/>`).join('');
      let arrow = '';
      if (method !== 'displace') {
        const ya = py(recipe.reducerE0) - 6, yb = py(recipe.metalE0) + 6;
        arrow = `<path d="M130 ${ya}V${yb}" stroke="var(--ink)" stroke-width="1.5" marker-end="url(#wet-drive-arrow)"/><text x="124" y="${(ya + yb) / 2 + 4}" text-anchor="end" class="cvd-bl-text">ΔE = ${num(recipe.metalE0 - recipe.reducerE0, 2)} V</text>`;
      }
      const table = [['NaH₂PO₂ (Ni, Co)', '−1.57 alkaline, −1.38 acidic'], ['NaBH₄ (Ni, Co)', '−1.24 alkaline'], ['DMAB (Ni, Cu, Ag)', '−1.18 alkaline'], ['N₂H₄ (Ni)', '−1.16 alkaline'], ['HCHO (Cu, Ag)', '−1.11 alkaline']];
      return {
        meta: 'E° vs SHE',
        markup: `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Standard potentials"><defs><marker id="wet-drive-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>${ticks}<path d="M50 ${py(-1.8)}V${py(2)}" stroke="var(--muted)"/>${marks}${arrow}
          <text class="major" x="11" y="19">Standard potential E° (V vs SHE)</text></svg>`,
        extra: method === 'displace' ? '' : readout(table.map(([k, v]) => [k, `${v} V`]), true),
        caption: method === 'displace' ? 'A metal with a lower E° dissolves and the more noble ion deposits in its place: Cu + 2 Au⁺ → 2 Au + Cu²⁺. The reaction stops when the substrate is covered.'
          : 'The reducing agent must have a lower redox potential than the metal it reduces. The table lists common reducing agents with the metals they plate (Mallory and Hajdu). The reaction needs a catalytic surface, so particles should not form in the bath.',
      };
    },
    rate() {
      const isNi = rates.recipe.metal === 'Ni';
      const [t0, t1] = isNi ? [60, 95] : [20, 70];
      const f = isNi ? (T) => wetElectrolessNi({ ...settings, T }).rate : (T) => wetElectrolessCu({ ...settings, T }).rate;
      const pts = Array.from({ length: 36 }, (_, i) => { const T = t0 + (t1 - t0) * i / 35; return [T, f(T)]; });
      return {
        meta: 'Rate vs temperature',
        markup: chartMarkup({ title: 'Deposition rate', xLabel: 'Bath temperature T (°C)', yLabel: 'Deposition rate (µm/h)', xDomain: [t0, t1], yDomain: [0, Math.max(...pts.map((p) => p[1])) * 1.15], lines: [{ points: pts }], marker: [settings.T, rates.started ? rates.rate : f(settings.T)] }),
        caption: isNi ? 'About 15 µm/h at 85–95 °C (Chintada et al.). The rate is first order in hypophosphite (Gutzeit, in Mallory). The 60 kJ/mol activation energy and the pH effect are illustrative.'
          : 'Alkaline formaldehyde baths plate a few µm/h; formaldehyde is a stronger reducer at high pH. Rate scale illustrative.',
      };
    },
    uniform() {
      const markup = `<svg class="chart" viewBox="0 0 390 295" role="img" aria-label="Thickness on a part with a recess">
        ${[['Electroplated', 20, true], ['Electroless', 205, false]].map(([label, x0, ep]) => {
    const t = (edge, recess) => ep ? (edge ? 14 : recess ? 2.5 : 6) : 6;
    return `<g transform="translate(${x0} 50)">
          <path d="M10 40H60V110H110V40H160V170H10Z" class="wet-part-2d"/>
          <path d="M10 40H60V110H110V40H160" fill="none" stroke="${filmColour(500)}" stroke-width="${t(false, false)}"/>
          <path d="M60 40V110H110V40" fill="none" stroke="${filmColour(500)}" stroke-width="${t(false, true)}"/>
          ${ep ? `<circle cx="10" cy="40" r="7" fill="${filmColour(500)}"/><circle cx="160" cy="40" r="7" fill="${filmColour(500)}"/>` : ''}
          <text x="85" y="200" text-anchor="middle" class="cvd-bl-text">${label}</text></g>`;
  }).join('')}<text class="major" x="11" y="19">Film thickness around a recess (schematic)</text></svg>`;
      return { meta: 'Thickness distribution', markup, caption: 'Electroplating follows the current distribution: edges build up and recesses stay thin. Electroless plating deposits wherever the surface is catalytic, so the thickness is nearly uniform.' };
    },
    chem() {
      const r = rates;
      const yMax = Math.min(500, Math.max(300, Math.ceil(r.gel * 1.2 / 50) * 50));
      const curve = (e) => Array.from({ length: 61 }, (_, i) => { const x = 1 + 15 * i / 60; return [x, wetGelTime(x, e)]; }).filter((p) => p[1] <= yMax);
      return {
        meta: 'Gelation time',
        markup: chartMarkup({ title: 'Gelation time', xLabel: 'Water/alkoxide molar ratio r', yLabel: 'Gelation time (h)', xDomain: [0, 16], yDomain: [0, yMax],
          lines: [{ points: curve(1), stroke: '#5fae7b', dashed: true }, { points: curve(settings.ethanol) }, { points: curve(16), stroke: '#d08a3c', dashed: true }], marker: [settings.r, r.gel] }),
        extra: legendHtml([['#5fae7b', 'Ethanol/alkoxide = 1', true], ['var(--plot)', `This sol (ethanol/alkoxide = ${settings.ethanol})`], ['#d08a3c', 'Ethanol/alkoxide = 16', true]]),
        caption: `Too little water slows hydrolysis, too much dilutes the sol, and more ethanol slows both. For films the sol must not gel in the container but should gel quickly after deposition. Trend only; values illustrative. ${settings.catalyst === 'acid' ? 'Acid catalysis gives weakly branched polymers that pack densely.' : 'Base catalysis gives particles that pack with about 26–36 % porosity (Brinker et al.).'}`,
      };
    },
    thickness() {
      const recipe = rates.recipe;
      if (method === 'dip') {
        const pts = Array.from({ length: 61 }, (_, i) => { const lu = -2 + 3 * i / 60; const s = { ...settings, U: 10 ** lu, layers: 1 }; return [lu, Math.log10(wetSolGel(s, recipe).perLayer * 1e9)]; });
        const ys = pts.map((p) => p[1]);
        return {
          meta: 'h vs U',
          markup: chartMarkup({ title: 'Dip-coating thickness', xLabel: 'Withdrawal speed log₁₀ U (mm/s)', yLabel: 'Fired thickness per coating (nm)', log: true, xDomain: [-2, 1], yDomain: [Math.floor(Math.min(...ys)), Math.ceil(Math.max(...ys))],
            lines: [{ points: pts }], marker: [Math.log10(settings.U), Math.log10(rates.perLayer * 1e9)] }),
          caption: 'Landau–Levich draining regime: h = 0.94(ηU)<sup>2/3</sup>/(γ<sup>1/6</sup>(ρg)<sup>1/2</sup>) (Brinker et al.), times the oxide fraction. Below about 0.1 mm/s evaporation feeds the meniscus and the film thickens again (capillary regime, Faustini et al.; constant illustrative).',
        };
      }
      const pts = Array.from({ length: 61 }, (_, i) => { const w = 500 + 7500 * i / 60; return [w, wetSolGel({ ...settings, rpm: w, layers: 1 }, recipe).perLayer * 1e9]; });
      return {
        meta: 'h vs ω',
        markup: chartMarkup({ title: 'Spin-coating thickness', xLabel: 'Spin speed ω (rpm)', yLabel: 'Fired thickness per coating (nm)', xDomain: [0, 8000], yDomain: [0, Math.max(...pts.map((p) => p[1])) * 1.1], lines: [{ points: pts }], marker: [settings.rpm, rates.perLayer * 1e9] }),
        caption: 'Centrifugal thinning plus evaporation give h ∝ ω<sup>−1/2</sup> (Meyerhofer 1978). Thickness scales with the oxide content of the sol. Evaporation constant illustrative.',
      };
    },
    firing() {
      const recipe = rates.recipe;
      const pts = Array.from({ length: 41 }, (_, i) => { const T = 25 + 975 * i / 40; return [T, wetSolGel({ ...settings, Tfire: T }, recipe).n]; });
      const ys = pts.map((p) => p[1]);
      return {
        meta: 'n vs Tf',
        markup: chartMarkup({ title: 'Firing', xLabel: 'Firing temperature (°C)', yLabel: 'Refractive index n (550 nm)', xDomain: [0, 1000], yDomain: [Math.floor(Math.min(...ys) * 20) / 20 - 0.05, Math.ceil(Math.max(...ys) * 20) / 20 + 0.05], lines: [{ points: pts }], marker: [settings.Tfire, rates.n] }),
        extra: readout([['Phase', rates.phase], ['Porosity', `${num(100 * rates.porosity, 0)} %`], ['Residual water and organics', `${num(100 * rates.organics, 0)} vol%`]]),
        caption: recipe.formula === 'SiO₂' ? 'Up to about 800 °C the gel loses water and Si–OH groups but keeps its pores; above 800 °C the pores collapse and the film densifies (Brinker and Scherer). n from Lorentz–Lorenz mixing with air; Brinker et al. report n = 1.18–1.45 for 52–0 % porosity.'
          : 'Titania crystallises as anatase near 400 °C and densifies earlier than silica. n from Lorentz–Lorenz mixing with air; values approximate.',
      };
    },
    species() {
      const pts = Array.from({ length: 41 }, (_, i) => { const n = 0.2 + 2.3 * i / 40; return [n, Math.log10(wetCdSpeciation(settings.cd / 1000, n).S)]; });
      return {
        meta: 'Cd²⁺–NH₃',
        markup: chartMarkup({ title: 'Cd(OH)2 saturation', xLabel: 'Ammonia c(NH₃) (M)', yLabel: 'Saturation S of Cd(OH)₂', log: true, xDomain: [0, 2.5], yDomain: [-3, 3], lines: [{ points: pts }], marker: [settings.nh3, Math.log10(rates.S)], baseline: 0 }),
        extra: readout([['Free Cd²⁺ fraction', sig(rates.fraction, 2)], ['Free [Cd²⁺]', `${sig(rates.free)} M`], ['pH (from NH₃)', num(rates.pH, 2)], ['Growth mode', rates.mode.label]]),
        caption: 'Ammonia binds Cd²⁺ as Cd(NH₃)ₙ²⁺ and keeps free Cd²⁺ low, so CdS forms slowly on the substrate instead of precipitating. O’Brien and McAleese find slight supersaturation with respect to Cd(OH)₂ helps good films. Stability constants and Kₛₚ from standard tables; growth-mode thresholds illustrative.',
      };
    },
    kinetics() {
      const curve = (T) => { const c = wetCbd({ ...settings, T }); return Array.from({ length: 61 }, (_, i) => { const t = 60 * i / 60; return [t, wetCbdThickness(c, t)]; }); };
      const lines = [{ points: curve(settings.T - 10), stroke: '#5fae7b', dashed: true }, { points: curve(settings.T) }, { points: curve(settings.T + 10), stroke: '#d08a3c', dashed: true }];
      const ymax = Math.max(10, ...lines.flatMap((l) => l.points.map((p) => p[1]))) * 1.1;
      return {
        meta: 'h(t)',
        markup: chartMarkup({ title: 'CdS growth', xLabel: 'Time t (min)', yLabel: 'Thickness h (nm)', xDomain: [0, 60], yDomain: [0, ymax], lines, marker: [duration, wetCbdThickness(rates, duration)] }),
        extra: legendHtml([['#5fae7b', `${settings.T - 10} °C`, true], ['var(--plot)', `${settings.T} °C`], ['#d08a3c', `${settings.T + 10} °C`, true]]) + readout([['Induction time', `${num(rates.induction, 1)} min`], ['Terminal thickness', `${num(rates.hInf, 0)} nm`]]),
        caption: 'Thermally activated, E<sub>a</sub> ≈ 85 kJ/mol (Ortega-Borges and Lincot). Growth stops when precipitation in the solution uses up the bath. Induction time and depletion constant illustrative; Rizwan et al. obtained ≈ 63 nm at 70 °C.',
      };
    },
    cycle() {
      const parts = [['A', settings.tA, 'Cd²⁺'], ['P1', settings.rinse, 'Rinse'], ['B', settings.tB, 'S²⁻'], ['P2', settings.rinse, 'Rinse']];
      const total = parts.reduce((s, p) => s + p[1], 0) || 1;
      const timing = `<div class="cvd-timing" aria-label="One SILAR cycle">${parts.map(([k, t, label]) => `<span class="cvd-step ${k}" style="flex:${Math.max(14, 100 * t / total)}"><b>${label}</b> ${num(t, 0)} s</span>`).join('')}</div>`;
      return {
        meta: 'One cycle',
        extra: timing + readout([['Growth per cycle', `${num(rates.gpc, 2)} nm (illustrative)`], ['Loosely bound ions left', `${num(100 * rates.loose, 0)} %`], ['Cycles', String(settings.cycles)]], true),
        caption: 'Cation adsorption, rinse, reaction with the anion, rinse. Like ALD in the gas phase, growth is limited to the substrate surface, so only thin films are practical (Pawar et al.).',
      };
    },
  };

  // Film properties, warnings and sources sit under the process settings.
  function renderRecipeInfo() {
    const r = rates, recipe = r.recipe, h = thickness();
    const rows = [['Film', `${recipe.film} (${recipe.formula ?? recipe.metal})`], ['Thickness h', nmText(h)]];
    if (method === 'dc' || method === 'pulse') rows.push(['Appearance', r.quality.label], ['Grain size (estimate)', `≈ ${sig(r.grain, 2)} µm`], ['Current efficiency', `${num(100 * r.eff, 1)} %`], ['Cathode potential', `${num(r.E, 3)} V vs SHE`]);
    if (method === 'anodize') rows.push(['Structure', recipe.control === 'barrier' ? 'Dense amorphous barrier oxide' : `Porous, ${r.order > 0.7 ? 'self-ordered' : 'disordered'} pores`],
      ['Sealing', { water: 'Boehmite (AlOOH) fills the pores (Ono and Asoh)', nickel: 'Boehmite fills the pores; 0.5 % nickel acetate in the seal stops dye leaching (Stiller)' }[settings.seal] ?? 'Open pores'],
      ...(recipe.control === 'current' ? [['Colour', (WET_ANODISE_COLOURS[settings.colour] ?? WET_ANODISE_COLOURS.none).detail]] : []));
    if (method === 'eless' && recipe.metal === 'Ni') rows.push(['Phosphorus', `${num(r.P, 1)} wt% (${r.P > 10.5 ? 'high' : r.P > 4 ? 'medium' : 'low'} P)`],
      ['Structure', settings.heat === 'h400' ? 'Crystalline Ni + Ni₃P' : r.P > 9 ? 'Amorphous' : r.P > 5 ? 'Amorphous + nanocrystalline' : 'Nanocrystalline'],
      ['Hardness (typical)', settings.heat === 'h400' ? '≈ 850–1000 HV' : '≈ 500–650 HV'], ['NaH₂PO₂ used', '≈ 4 mol per mol Ni (Mallory)']);
    if (method === 'dip' || method === 'spin') rows.push(['Refractive index n', num(r.n, 3)], ['Porosity', `${num(100 * r.porosity, 0)} %`], ['Phase', r.phase], ['Critical thickness per coating', `≈ ${nmText(r.critical * 1e9)}`]);
    if (method === 'cbd' || method === 'silar') rows.push(['Band gap (bulk CdS)', '2.42 eV, yellow'], ['Structure', 'Cubic and hexagonal CdS (nanocrystalline)'], ...(method === 'cbd' ? [['Growth mode', r.mode.label]] : []));
    const extra = method === 'anodize' ? [...(WET_ANODISE_COLOURS[settings.colour]?.sources ?? []), ...(settings.seal === 'nickel' ? ['stiller', 'heubach'] : [])] : [];
    $('wet-recipe-info').innerHTML = recipeInfoMarkup(rows, r.warnings, r.notes, sources([...new Set([...recipe.sources, ...extra])]));
  }

  // ---------------------------------------------------------------- run
  function setMode(next) {
    mode = next;
    finish = mode === 'growth' ? 'before' : 'after';
    for (const b of $('wet-mode').querySelectorAll('[data-wet-mode]')) b.setAttribute('aria-pressed', String(b.dataset.wetMode === mode));
    $('wet-transport').hidden = mode !== 'growth';
    if (mode === 'preview' && running) pause();
    renderDuration();
    renderClock();
    update();
  }

  function renderClock() {
    const total = plannedMinutes();
    $('wet-progress').value = total > 0 && Number.isFinite(total) ? Math.min(1, elapsed / total) : 0;
    $('wet-clock').textContent = isCycles() ? `${Math.floor(elapsed / Math.max(total, 1e-9) * settings.cycles)} / ${settings.cycles} cycles`
      : isCoating() ? (elapsed >= total ? 'Coated' : 'Coating…') : `${num(elapsed, 1)} / ${num(total, 0)} min`;
    $('wet-run').textContent = running ? 'Pause' : elapsed > 0 && elapsed < total ? 'Resume' : 'Run';
  }

  const linear = () => ['dc', 'pulse', 'eless'].includes(method) || (method === 'anodize' && rates.recipe.control !== 'barrier');

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    const total = plannedMinutes();
    const step = Math.min(total - elapsed, total / 12 * dt);
    elapsed += step;
    if (linear()) grown += rates.v * 1e9 * 60 * step;
    else if (isCycles()) grown = rates.gpc * settings.cycles * elapsed / total;
    else if (isCoating()) grown = previewThickness() * Math.min(1, elapsed / total);
    else grown = wetThickness(settings, rates, elapsed);
    history.push([elapsed, grown]);
    if (isCycles()) { const into = (elapsed / total * settings.cycles) % 1 * rates.cycleTime; silarPhase = into < settings.tA ? 0 : into < settings.tA + settings.rinse ? 1 : into < settings.tA + settings.rinse + settings.tB ? 2 : 3; }
    if (elapsed >= total - 1e-9) running = false;
    renderClock();
    renderMetrics();
    // Coating drawings follow the run step by step; the others redraw twice a second.
    if (isCoating() || now - lastChamber > 500 || !running) { renderChamber(); lastChamber = now; }
    if (plot === 'growth' || !running) renderPlot();
    renderRecipeInfo();
    if (running) requestAnimationFrame(frame);
  }

  function run() {
    if (running) { pause(); return; }
    if (elapsed >= plannedMinutes() - 1e-9) resetRun();
    running = true;
    lastFrame = performance.now();
    renderChamber();
    requestAnimationFrame(frame);
  }
  function pause() { running = false; renderClock(); renderChamber(); }
  function resetRun() { running = false; elapsed = 0; grown = 0; history = [[0, 0]]; renderClock(); update(); }

  // ---------------------------------------------------------------- choices
  function chooseRecipe(next, keepSubstrate = true) {
    recipeId = next;
    method = WET_RECIPES[next].method;
    technique = WET_METHODS[method].family;
    settings = wetNewSettings(next, keepSubstrate ? settings.substrate : undefined);
    duration = wetDefaultMinutes(next) || 30;
    recompute();
    resetRun();
    renderTechniques();
    renderSettings();
    update();
  }
  const chooseMethod = (m) => chooseRecipe(WET_METHODS[m].recipes[0]);

  $('wet-techniques').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wet-technique]');
    if (b && b.dataset.wetTechnique !== technique) { technique = b.dataset.wetTechnique; chooseMethod(WET_TECHNIQUES[technique].methods[0]); }
  });
  $('wet-method').addEventListener('change', (e) => chooseMethod(e.target.value));
  $('wet-recipe').addEventListener('change', (e) => chooseRecipe(e.target.value));
  $('wet-substrate').addEventListener('change', (e) => { settings.substrate = e.target.value; $('wet-oxide-control').hidden = settings.substrate !== 'oxide'; update(); });
  $('wet-oxide').innerHTML = THERMAL_OXIDE_NM.map((nm) => `<option value="${nm}">${nm} nm</option>`).join('');
  $('wet-oxide').value = oxideNm;
  $('wet-oxide').addEventListener('change', (e) => { oxideNm = Number(e.target.value); update(); });
  $('wet-reset-recipe').addEventListener('click', () => chooseRecipe(recipeId));
  $('wet-options').addEventListener('change', (e) => {
    const key = e.target.dataset.wetOption;
    if (!key) return;
    settings[key] = e.target.value;
    update();
  });
  $('wet-sliders').addEventListener('input', (e) => {
    const key = e.target.dataset.wetKey;
    if (!key) return;
    settings[key] = Number(e.target.value);
    const text = sliderValue(key, settings[key], e.target.dataset.unit);
    $(`wet-value-${key}`).textContent = text;
    e.target.setAttribute('aria-valuetext', text);
    if (key === 'cycles') renderClock();
    update();
  });
  $('wet-extra').addEventListener('input', (e) => {
    if (e.target.id !== 'wet-hull') return;
    settings.hullI = Number(e.target.value);
    renderPlot();
    $('wet-hull')?.focus();
  });
  $('wet-plot-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wet-plot]');
    if (b) { plot = b.dataset.wetPlot; renderPlot(); }
  });
  $('wet-finish').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wet-finish]');
    if (b && b.dataset.wetFinish !== finish) { finish = b.dataset.wetFinish; renderPlot(); }
  });
  $('wet-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-wet-mode]'); if (b) setMode(b.dataset.wetMode); });
  $('wet-time').addEventListener('input', (e) => {
    duration = Number(e.target.value);
    $('wet-time-value').textContent = `${duration} min`;
    e.target.setAttribute('aria-valuetext', `${duration} minutes`);
    renderClock();
    update();
  });
  $('wet-run').addEventListener('click', run);
  $('wet-reset').addEventListener('click', resetRun);
  $('wet-labels').addEventListener('click', () => {
    labels = !labels;
    $('wet-labels').setAttribute('aria-pressed', String(labels));
    $('wet-chamber-art').classList.toggle('hide-labels', !labels);
  });
  $('wet-mobile-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cvd-mobile]');
    if (!b) return;
    $('wet-workspace').dataset.mobile = b.dataset.cvdMobile;
    for (const x of $('wet-mobile-nav').querySelectorAll('[data-cvd-mobile]')) x.setAttribute('aria-pressed', String(x === b));
  });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#wet') && running) pause(); });

  renderTechniques();
  renderSettings();
  setMode('preview');
}

wetLab();
