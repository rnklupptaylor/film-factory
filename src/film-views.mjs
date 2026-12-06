import { FilmMicroscope } from './microscope.mjs';
import { FilmLightbox } from './lightbox.mjs';
import { surfaceMesh, exposedGrains, arealRmsHeight } from './microstructure.mjs';
import { POSITIONS } from './physics.mjs';

// Morphology and Lightbox views for the Reaction Room and the Wet Lab. Both reuse
// the Atom Shop's lattice growth model, 3D micrograph and lightbox renderer; each
// lab supplies its own growth conditions (cvdGrowthConditions, wetGrowthConditions).

// Thickness quantised in ≈ 6 % steps, so a running growth does not restart the
// lattice model on every frame.
export function labQuantisedNm(nm) {
  return nm > 0.01 ? 10 ** (Math.round(Math.log10(nm) * 40) / 40) : 0;
}

// The lattice has a fixed number of height levels, so its roughness scales with
// the simulated thickness. Smooth, mobile growth is therefore simulated only for
// the top tens of nanometres, where it reaches its steady roughness; rough,
// low-mobility growth keeps roughening, so more of the film is simulated.
export function labSimulatedNm(conditions, nm) {
  return Math.min(nm, 40 * (17 / Math.max(conditions.hops, .5)) ** 1.5);
}

export function labFilmSegments(conditions, nm) {
  const q = labQuantisedNm(nm);
  const sim = labQuantisedNm(labSimulatedNm(conditions, q));
  return { nm: q, sim, segments: [{ ...conditions, gross: sim, loss: 0, duration: 1 }], reference: sim };
}

// CSS colour (#rrggbb or rgb(r,g,b)) as #rrggbb for the lightbox shader.
export function labHexColour(colour, fallback = '#8a96a6') {
  if (/^#[0-9a-f]{6}$/i.test(colour)) return colour;
  const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(colour ?? '');
  return m ? `#${m.slice(1).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}` : fallback;
}

// Porous anodic alumina at true scale on the lattice grid: hexagonal pores with
// interpore distance Dint and pore diameter Dp (nm). The top `layers` cells of the
// oxide are shown; pore bottoms are left one cell deep so that the voids fraction
// in the readout is the porosity. Disorder jitters the pore centres.
// sealed: hot-water sealing fills the pores with boehmite, leaving shallow dimples.
export function labPoreMorphology({ Dint, Dp, order = 1, size = 40, layers = 22, sealed = false }) {
  const a = 8; // cells per interpore distance
  const cell = Dint / a; // nm per cell, the same laterally and vertically
  const radius = a * Dp / Dint / 2;
  const jitter = (1 - order) * a * .28;
  const centres = [];
  for (let row = -1; row <= Math.ceil(size / (a * .866)) + 1; row++) {
    for (let col = -1; col <= size / a + 1; col++) {
      const x = (col + (row % 2) * .5) * a + jitter * Math.sin(row * 7.13 + col * 3.31);
      const y = row * a * .866 + jitter * Math.cos(row * 5.27 + col * 2.09);
      centres.push([x, y, radius * (1 + (1 - order) * .3 * Math.sin(row * 3.7 + col * 1.9))]);
    }
  }
  const depth = layers + 2, area = size * size;
  const voxels = new Uint16Array(area * depth);
  const tops = new Uint8Array(area);
  let count = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inPore = centres.some(([cx, cy, r]) => (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 < r * r);
      const h = inPore ? (sealed ? layers - 1 : 1) : layers;
      const col = x + y * size;
      tops[col] = h;
      for (let z = 0; z < h; z++) voxels[col + z * area] = 1;
      count += h;
    }
  }
  const envelope = area * layers;
  const { grainMap, grainCount, medianDiameter } = exposedGrains(voxels, tops);
  return { size, resolution: cell, highest: layers, tops, count, coverage: 1, voidFraction: 1 - count / envelope,
    roughnessNm: arealRmsHeight(tops, cell), grainMap, grainCount, medianDiameter,
    mesh: surfaceMesh({ size, highest: layers, voxels }) };
}

function labFilmViewsMarkup(prefix) {
  return `<div id="${prefix}-model-view" class="model-view lab-model-view" hidden>
      <div class="model-toolbar">
        <nav class="seg" aria-label="Morphology appearance">
          <button type="button" data-rendering="sem" aria-pressed="true">SEM</button>
          <button type="button" data-rendering="grains" aria-pressed="false">Grains</button>
        </nav>
        <nav class="seg" aria-label="Morphology camera">
          <button type="button" data-camera="tilt" aria-pressed="true">Tilt</button>
          <button type="button" data-camera="top" aria-pressed="false">Top</button>
        </nav>
      </div>
      <canvas id="${prefix}-micrograph" class="micrograph" role="img" aria-label="Simulated film morphology" tabindex="0"></canvas>
      <p id="${prefix}-model-readout" class="instrument-note">Preparing surface…</p>
    </div>
    <div id="${prefix}-lightbox-view" class="lightbox-view lab-lightbox-view" hidden>
      <div class="model-toolbar">
        <nav class="seg" aria-label="Lightbox lighting">
          <button type="button" data-light="studio" aria-pressed="true">Studio</button>
          <button type="button" data-light="raking" aria-pressed="false">Raking</button>
        </nav>
        <nav class="seg" aria-label="Lightbox background">
          <button type="button" data-background="dark" aria-pressed="true">Dark</button>
          <button type="button" data-background="light" aria-pressed="false">Light</button>
        </nav>
        <button type="button" class="button view-reset lightbox-mask" data-mask aria-pressed="true" title="Expose the substrate in the shape of the FAU logo">FAU mask</button>
        <button type="button" class="button view-reset" data-reset aria-label="Reset sample rotation and zoom">Reset view</button>
      </div>
      <canvas id="${prefix}-film-lightbox" class="micrograph lab-lightbox" role="img" aria-label="Rotatable coated sample in a lightbox" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + -" tabindex="0"></canvas>
      <p id="${prefix}-lightbox-readout" class="instrument-note">Preparing surface…</p>
    </div>`;
}

export class LabFilmViews {
  constructor(prefix, workerCode) {
    const $ = (id) => document.getElementById(id);
    $(`${prefix}-graphic`).insertAdjacentHTML('afterend', labFilmViewsMarkup(prefix));
    this.prefix = prefix;
    this.workerCode = workerCode;
    this.modelView = $(`${prefix}-model-view`);
    this.lightboxView = $(`${prefix}-lightbox-view`);
    this.canvas = $(`${prefix}-micrograph`);
    this.readout = $(`${prefix}-model-readout`);
    this.boxCanvas = $(`${prefix}-film-lightbox`);
    this.boxReadout = $(`${prefix}-lightbox-readout`);
    this.style = 'sem';
    this.microscope = null;
    this.lightbox = null;
    const press = (container, key, value) => container.querySelectorAll(`[data-${key}]`)
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === value)));
    this.modelView.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.rendering) {
        this.style = button.dataset.rendering;
        press(this.modelView, 'rendering', this.style);
        this.microscope?.setStyle(this.style);
      } else if (button.dataset.camera) {
        press(this.modelView, 'camera', button.dataset.camera);
        this.microscope?.setView(button.dataset.camera);
      }
    });
    this.lightboxView.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button || !this.lightbox) return;
      if (button.dataset.light) {
        this.lightbox.setLighting(button.dataset.light);
        press(this.lightboxView, 'light', button.dataset.light);
      } else if (button.dataset.background) {
        this.lightbox.setBackground(button.dataset.background);
        press(this.lightboxView, 'background', button.dataset.background);
      } else if (button.hasAttribute('data-mask')) {
        const enabled = !this.lightbox.maskEnabled;
        this.lightbox.setMaskEnabled(enabled);
        button.setAttribute('aria-pressed', String(enabled));
      } else if (button.hasAttribute('data-reset')) {
        this.lightbox.resetView();
      }
    });
  }

  hide() {
    this.modelView.hidden = true;
    this.lightboxView.hidden = true;
  }

  // { key, segments, reference } for the lattice model, or { key, model } for a
  // ready-made model (porous anodic alumina). Returns whether WebGL is available.
  showMorphology({ key, segments, reference, model }) {
    this.lightboxView.hidden = true;
    this.modelView.hidden = false;
    if (!this.microscope) {
      this.microscope = new FilmMicroscope(this.canvas, this.readout, this.workerCode);
      this.microscope.setStyle(this.style);
      this.modelView.querySelectorAll('[data-camera]').forEach((button) => { button.disabled = !this.microscope.gpu; });
    }
    this.microscope.request(key, segments, reference, model);
    return this.microscope.gpu;
  }

  // film: { name, formula, colour (#rrggbb), optics?, transparent? }; wafer: lightbox substrate key.
  // damage: optional { severity 0–1, tint } for a heat-damaged substrate.
  showLightbox({ key, segments, reference, nm, film, wafer, name, damage }) {
    this.modelView.hidden = true;
    this.lightboxView.hidden = false;
    if (!this.lightbox) this.lightbox = new FilmLightbox(this.boxCanvas, this.boxReadout, this.workerCode);
    const profile = POSITIONS.map(() => nm);
    this.lightbox.request({ key, profile, film, wafer, name, damage, input: { segments, reference, summaryOnly: true } });
    return this.lightbox.gpu;
  }
}

// Film properties, warnings and sources for the process-settings panel of the
// Reaction Room and the Wet Lab. Warnings stay visible; the rest folds away.
export function recipeInfoMarkup(rows, warnings = [], notes = [], sourcesHtml = '') {
  const warn = warnings.length ? `<ul class="cvd-notes">${warnings.map((w) => `<li class="warn">${w}</li>`).join('')}</ul>` : '';
  const list = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const noteList = notes.length ? `<ul class="cvd-notes">${notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : '';
  return `${warn}<details class="recipe-details"><summary>Film properties and sources</summary><dl class="cvd-readout wide">${list}</dl>${noteList}${sourcesHtml}</details>`;
}

// Tab bar of the Film & diagnostics panels: one line of tabs that scrolls
// sideways. Arrow buttons appear only when the tabs do not fit; the tabs can
// also be dragged with the mouse, swiped, or scrolled with the wheel. The
// selected tab is kept in view. The nav element itself (ID, buttons) is unchanged.
export function labTabCarousel(nav) {
  if (nav.parentElement?.classList.contains('tab-carousel')) return;
  const wrap = document.createElement('div');
  wrap.className = 'tab-carousel';
  const arrow = (dir, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `tab-scroll ${dir}`;
    b.setAttribute('aria-label', label);
    b.tabIndex = -1; // the tabs themselves stay reachable with Tab
    b.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${dir === 'prev' ? 'M7.5 2.5 4 6l3.5 3.5' : 'M4.5 2.5 8 6 4.5 9.5'}"/></svg>`;
    return b;
  };
  const prev = arrow('prev', 'Show earlier views'), next = arrow('next', 'Show more views');
  nav.before(wrap);
  wrap.append(prev, nav, next);
  const update = () => {
    const max = nav.scrollWidth - nav.clientWidth;
    wrap.classList.toggle('overflowing', max > 2);
    wrap.classList.toggle('at-start', nav.scrollLeft <= 1);
    wrap.classList.toggle('at-end', nav.scrollLeft >= max - 1);
    prev.disabled = nav.scrollLeft <= 1;
    next.disabled = nav.scrollLeft >= max - 1;
  };
  const reveal = () => {
    const tab = nav.querySelector('button[aria-pressed="true"]:not([hidden])');
    if (!tab) return;
    const left = tab.offsetLeft - nav.offsetLeft, right = left + tab.offsetWidth;
    const pad = 28;
    if (left < nav.scrollLeft + pad) nav.scrollTo({ left: Math.max(0, left - pad), behavior: 'smooth' });
    else if (right > nav.scrollLeft + nav.clientWidth - pad) nav.scrollTo({ left: right - nav.clientWidth + pad, behavior: 'smooth' });
  };
  const page = (sign) => nav.scrollBy({ left: sign * Math.max(80, nav.clientWidth * .7), behavior: 'smooth' });
  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));
  nav.addEventListener('scroll', update, { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { update(); reveal(); }).observe(nav);
  new MutationObserver(() => { update(); reveal(); }).observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
  // Vertical wheel over the tabs scrolls them sideways.
  nav.addEventListener('wheel', (event) => {
    if (!wrap.classList.contains('overflowing') || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    nav.scrollLeft += event.deltaY;
  }, { passive: false });
  // Mouse drag; a drag does not count as a click on a tab.
  let drag = null;
  nav.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !wrap.classList.contains('overflowing')) return;
    drag = { x: event.clientX, left: nav.scrollLeft, moved: false, id: event.pointerId };
  });
  nav.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; nav.setPointerCapture(drag.id); nav.classList.add('dragging'); }
    if (drag.moved) nav.scrollLeft = drag.left - dx;
  });
  const end = () => {
    if (!drag) return;
    if (drag.moved) {
      nav.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true });
      setTimeout(() => nav.classList.remove('dragging'), 0);
    }
    drag = null;
  };
  nav.addEventListener('pointerup', end);
  nav.addEventListener('pointercancel', end);
  update();
  return wrap;
}
