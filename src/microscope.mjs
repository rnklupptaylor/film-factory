import { grainColour, makeMorphology, SURFACE_VERTEX_STRIDE } from './microstructure.mjs';

const SEM_VERTEX = `
attribute vec3 position;
attribute vec3 normal;
attribute vec2 appearance;
attribute vec3 grainTint;
uniform vec2 yaw;
uniform vec2 pitch;
uniform vec2 scale;
uniform vec3 centre;
varying vec3 surfaceNormal;
varying vec2 surface;
varying vec3 tint;
vec3 rotate(vec3 p) {
  vec3 r = vec3(yaw.x*p.x-yaw.y*p.y, yaw.y*p.x+yaw.x*p.y, p.z);
  return vec3(r.x, pitch.x*r.y + pitch.y*r.z, pitch.x*r.z-pitch.y*r.y);
}
void main() {
  vec3 p = rotate(position - centre);
  gl_Position = vec4(p.xy * scale, -p.z * min(scale.x,scale.y)*0.6, 1.);
  surfaceNormal = rotate(normal);
  surface = appearance;
  tint = grainTint;
}`;

const SEM_FRAGMENT = `
precision mediump float;
varying vec3 surfaceNormal;
varying vec2 surface;
varying vec3 tint;
uniform float showGrains;
void main() {
  vec3 n = normalize(surfaceNormal + vec3(0.,0.,0.00001));
  float facing = abs(n.z);
  float detector = max(0., dot(n, normalize(vec3(-0.65,0.66,0.40))));
  float edge = 0.21 * pow(1.-facing, 1.65);
  float noise = fract(sin(dot(mod(gl_FragCoord.xy,211.),vec2(12.9898,78.233)))*4375.5453)-0.5;
  float light = 0.25 + 0.53*detector + edge + 0.26*facing;
  float shade = light * surface.x * (0.41 + 0.64*surface.y);
  vec3 sem = vec3(clamp(shade + 0.043*noise, 0.055, 0.95));
  vec3 grains = tint * (0.56 + 0.54*light);
  gl_FragColor = vec4(mix(sem, grains, showGrains),1.);
}`;

function microscopeGL(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, SEM_VERTEX], [gl.FRAGMENT_SHADER, SEM_FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, length, offset] of [['position',3,0],['normal',3,12],['appearance',2,24],['grainTint',3,32]]) {
    const id = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id, length, gl.FLOAT, false, SURFACE_VERTEX_STRIDE * 4, offset);
  }
  const uniform = Object.fromEntries(['yaw','pitch','scale','centre','showGrains'].map(name => [name, gl.getUniformLocation(program, name)]));
  gl.enable(gl.DEPTH_TEST);
  return { gl, uniform };
}

function paintGrainMap(ctx, model, width, height, fill = .88) {
  ctx.fillStyle = '#14191f';
  ctx.fillRect(0, 0, width, height);
  if (!model) return;
  const { size, grainMap } = model;
  const step = Math.min(width, height) * fill / size;
  const left = (width - step * size) / 2;
  const top = (height - step * size) / 2;
  const inks = new Map();
  ctx.beginPath();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = x + y * size;
      const tag = grainMap[index];
      if (!inks.has(tag)) inks.set(tag, `rgb(${grainColour(tag).map((value) => Math.round(value * 255)).join(',')})`);
      ctx.fillStyle = inks.get(tag);
      const px = left + x * step;
      const py = top + y * step;
      ctx.fillRect(px, py, Math.ceil(step), Math.ceil(step));
      if (x + 1 < size && tag !== grainMap[index + 1]) {
        ctx.moveTo(px + step, py);
        ctx.lineTo(px + step, py + step);
      }
      if (y + 1 < size && tag !== grainMap[index + size]) {
        ctx.moveTo(px, py + step);
        ctx.lineTo(px + step, py + step);
      }
    }
  }
  ctx.strokeStyle = '#151b24b8';
  ctx.lineWidth = Math.max(.45, step * .14);
  ctx.stroke();
}

export class FilmMicroscope {
  constructor(canvas, status, workerCode, { shareCamera, scaleHeight, pixelLimit } = {}) {
    this.canvas = canvas;
    this.status = status;
    this.style = 'sem';
    this.rotation = [-.61, .83];
    this.key = '';
    this.busy = false;
    this.next = undefined;
    this.gpu = microscopeGL(canvas);
    this.ctx = this.gpu ? null : canvas.getContext('2d');
    this.model = null;
    this.worker = null;
    this.shareCamera = shareCamera;
    this.scaleHeight = scaleHeight;
    this.pixelLimit = pixelLimit;
    this.frame = 0;
    if (workerCode) try {
      const url = URL.createObjectURL(new Blob([workerCode], {type:'text/javascript'}));
      try { this.worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
      this.worker.onmessage = ({ data }) => this.display(data);
      this.worker.onerror = () => {
        this.worker.terminate();
        this.worker = null;
        const request = this.next ?? this.active;
        this.busy = false;
        if (request) this.dispatch(request);
      };
    } catch { /* The same kernel can run in the page for offline restrictions. */ }
    this.resizeObserver = new ResizeObserver(() => this.scheduleDraw());
    this.resizeObserver.observe(canvas);
    canvas.addEventListener('pointerdown', (event) => {
      if (!this.gpu) return;
      this.drag = [event.clientX, event.clientY];
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.drag) return;
      const [x,y] = this.drag;
      this.rotate((event.clientX - x) * .013, (event.clientY - y) * .013);
      this.drag = [event.clientX, event.clientY];
    });
    for (const event of ['pointerup','lostpointercapture','pointercancel']) canvas.addEventListener(event, () => { this.drag = null; });
    canvas.addEventListener('keydown', (event) => {
      const adjustments = {ArrowLeft:[-.16,0], ArrowRight:[.16,0], ArrowUp:[0,-.16], ArrowDown:[0,.16]};
      if (!this.gpu || !adjustments[event.key]) return;
      event.preventDefault();
      this.rotate(...adjustments[event.key]);
    });
  }

  rotate(yaw, pitch) {
    this.rotation[0] += yaw;
    this.rotation[1] = Math.max(.03, Math.min(1.33, this.rotation[1] + pitch));
    this.cameraChanged();
  }

  setView(view) {
    this.rotation = view === 'top' ? [0,.03] : [-.61,.83];
    this.cameraChanged();
  }

  cameraChanged() {
    this.scheduleDraw();
    this.shareCamera?.(this);
  }

  copyCamera(source) {
    this.rotation = [...source.rotation];
    this.scheduleDraw();
  }

  scheduleDraw() {
    if (!this.pixelLimit) {
      this.draw();
    } else if (!this.frame) {
      this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); });
    }
  }

  dispose() {
    this.resizeObserver.disconnect();
    this.worker?.terminate();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.fallback);
    this.gpu?.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  setStyle(style) {
    if (this.style === style) return;
    this.style = style;
    if (!this.model) return;
    this.updateReadout();
    this.scheduleDraw();
  }

  // A ready-made model (e.g. a pore array) can be passed instead of segments.
  request(key, segments, reference, model) {
    if (this.key === key) return;
    this.key = key;
    const request = model ? { model } : { segments, reference };
    if (this.busy) this.next = request;
    else this.dispatch(request);
  }

  dispatch(request) {
    this.active = request;
    this.busy = true;
    if (request.model) this.fallback = setTimeout(() => this.display(request.model), 0);
    else if (this.worker) this.worker.postMessage(request);
    else this.fallback = setTimeout(() => this.display(makeMorphology(request)), 0);
  }

  display(model) {
    this.model = model;
    this.busy = false;
    if (this.gpu) {
      const { gl } = this.gpu;
      gl.bufferData(gl.ARRAY_BUFFER, model.mesh, gl.DYNAMIC_DRAW);
    }
    this.updateReadout();
    this.scheduleDraw();
    if (this.next) {
      const request = this.next;
      this.next = undefined;
      this.dispatch(request);
    }
  }

  updateReadout() {
    const model = this.model;
    const grains = this.style === 'grains';
    const shape = grains ? (model.grainCount
      ? (model.grainCount === 1 ? 'One continuous crystal (no grain boundaries)'
        : `${model.grainCount} exposed grains · median diameter ${model.medianDiameter.toFixed(1)} cells`)
      : 'No exposed crystalline grains')
      : `${Math.round(model.coverage * 100)}% area covered · ${Math.round(model.voidFraction * 100)}% voids in envelope`;
    const roughness = model.roughnessNm > 0 && model.roughnessNm < .1 ? '&lt; 0.1' : `≈ ${model.roughnessNm.toFixed(1)}`;
    this.status.innerHTML = model.count
      ? `${shape} · <span class="roughness" title="Modelled areal RMS height relative to the mean plane">S<sub>q</sub> ${roughness} nm</span>`
      : 'Bare substrate';
    const rendering = grains ? (this.gpu ? '3D grain view' : 'Top-view grain map')
      : (this.gpu ? 'SEM-style 3D view' : '2D height fallback');
    this.canvas.setAttribute('aria-label', `${rendering}. ${this.status.textContent}.`);
  }

  draw() {
    if (!this.model || !this.canvas.clientWidth || !this.canvas.clientHeight) return;
    const density = Math.min(2, devicePixelRatio,
      Math.sqrt((this.pixelLimit ?? Infinity) / (this.canvas.clientWidth * this.canvas.clientHeight)));
    const w = Math.round(this.canvas.clientWidth * density);
    const h = Math.round(this.canvas.clientHeight * density);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    if (!this.gpu) { this.drawTop(w,h); return; }
    const { gl, uniform } = this.gpu;
    const { size, highest, mesh } = this.model;
    const [yaw,pitch] = this.rotation;
    const spanX = size * (Math.abs(Math.cos(yaw)) + Math.abs(Math.sin(yaw)));
    const spanY = spanX * Math.cos(pitch) + ((this.scaleHeight ?? highest) + 3) * Math.sin(pitch);
    const unit = 1.69 * Math.min(w / spanX, h / spanY);
    gl.viewport(0,0,w,h);
    gl.clearColor(.078,.087,.10,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(uniform.yaw, Math.cos(yaw), Math.sin(yaw));
    gl.uniform2f(uniform.pitch, Math.cos(pitch), Math.sin(pitch));
    gl.uniform2f(uniform.scale, unit/w, unit/h);
    gl.uniform3f(uniform.centre, (size - 1)/2, (size - 1)/2, (highest - 3)/2);
    gl.uniform1f(uniform.showGrains, Number(this.style === 'grains'));
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / SURFACE_VERTEX_STRIDE);
  }

  drawTop(w,h) {
    if (!this.ctx) return;
    if (this.style === 'grains') {
      paintGrainMap(this.ctx, this.model, w, h);
      return;
    }
    const { size, tops, highest } = this.model;
    const step = Math.min(w,h) * .84 / size;
    const left = (w - step * size) / 2, top = (h - step * size) / 2;
    this.ctx.fillStyle = '#141619';
    this.ctx.fillRect(0,0,w,h);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const level = tops[x + y * size];
        const gray = level ? 85 + Math.round(153 * level / highest) : 53;
        this.ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
        this.ctx.fillRect(left + x*step, top + y*step, Math.ceil(step), Math.ceil(step));
      }
    }
  }
}
