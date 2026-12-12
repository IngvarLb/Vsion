// vieV – Punkteraster als Shader. Eine feste, durchsichtige Fläche hinter dem Inhalt: sie malt nur die Punkte (Abstand 21 px).
// Den Grund jeder Sektion (hell, Bühne, Anthrazit) malen eigene Flächen darunter, die im Dokument liegen und mit der Seite
// mitrollen. Früher malte der Shader auch den Grund – der kam beim Rollen ein Bild zu spät, und zwischen zwei Sektionen
// klaffte kurz ein Streifen im falschen Ton, umso breiter, je schneller man rollte.
// Die Punkte sind nur stellenweise sichtbar. Im Kopfbereich weichen sie dem Mauszeiger leicht aus –
// nur dort, und nur wo ohnehin Punkte stehen.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform vec2 uRes;        // Größe in Gerätepixeln
uniform vec2 uMouse;      // Zeiger in Gerätepixeln, von oben links
uniform float uHover;     // 0 … 1, klingt ab, wenn der Zeiger ruht oder die Seite verlässt
uniform float uTime;
uniform float uScroll;    // Rollweg in Gerätepixeln: das Raster hängt am Dokument, nicht am Fenster
uniform float uDpr;
uniform vec3 uSec[8];     // je Sektion: Oberkante, Unterkante (Gerätepixel im Fenster), Helligkeit

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float lum = 0.95;
  for (int i = 0; i < 8; i++) { if (p.y >= uSec[i].x && p.y < uSec[i].y) lum = uSec[i].z; }

  // Linse nur im Kopfbereich (erste Sektion): Radius 144 px, Stärke 0,13
  vec2 d = p - uMouse;
  float R = 144.0 * uDpr;
  float inHead = step(uSec[0].x, p.y) * step(p.y, uSec[0].y) * step(uSec[0].x, uMouse.y) * step(uMouse.y, uSec[0].y);
  float f = exp(-dot(d, d) / (R * R * 0.5)) * uHover * inHead;
  vec2 q = p - d * f * 0.13;
  q.y += uScroll;

  float gap = 21.0 * uDpr;
  vec2 cell = fract(q / gap) - 0.5;
  float radius = (1.0 + 0.55 * f) * uDpr / gap;
  float a = 1.0 - smoothstep(radius, radius + 0.8 * uDpr / gap, length(cell));

  // ungleichmäßig: große, langsam wandernde Felder. Der Zeiger macht keine neuen Punkte sichtbar.
  float m = sin(q.x * 0.0021 / uDpr + uTime * 0.05) * sin(q.y * 0.0034 / uDpr - uTime * 0.03 + 1.7);
  float vis = smoothstep(-0.13, 0.55, m) * 0.62;

  // nur der Punkt, durchsichtig über dem Grund: auf Hell 0,34 dunkler, auf Dunkel 0,21 heller (Farbe mit Deckkraft vormultipliziert)
  float k = a * vis;
  float alpha = lum > 0.5 ? 0.34 * k / lum : 0.21 * k / (1.0 - lum);
  gl_FragColor = vec4(vec3(lum > 0.5 ? 0.0 : 1.0) * alpha, alpha);
}`;

export function startDots() {
  const canvas = document.createElement('canvas');
  canvas.className = 'dots';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return false;                                    // ohne WebGL bleibt das ruhige CSS-Raster
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Punkteraster:', gl.getProgramInfoLog(prog)); return false; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uRes', 'uMouse', 'uHover', 'uTime', 'uScroll', 'uDpr', 'uSec'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  document.body.prepend(canvas);
  document.documentElement.dataset.dots = '1';
  const all = [...document.querySelectorAll('.screen')];
  const sections = all.slice(0, 8);
  // Über einem Video gibt die Seite die Helligkeit des Bilds vor (data-ton): dunkle Punkte auf hellem Bild, helle auf dunklem
  const toneOf = (s) => (s.dataset.ton ? parseFloat(s.dataset.ton) : s.matches('.screen--ink') ? 0.13 : s.matches('.screen--stage') ? 0.87 : 0.95);

  // Grund der Sektionen: eine Fläche je Sektion, im Dokument verankert (rollt ohne Verzögerung mit)
  const backs = document.createElement('div');
  backs.className = 'backs';
  backs.setAttribute('aria-hidden', 'true');
  const colorOf = (s) => (s.matches('.screen--ink') ? 'var(--ink)' : s.matches('.screen--stage') ? 'var(--n-87)' : s.matches('.screen--world') ? 'var(--n-21)' : 'var(--paper)');
  const tiles = all.map((s) => { const d = document.createElement('div'); d.style.background = colorOf(s); backs.append(d); return d; });
  document.body.prepend(backs);
  const layout = () => all.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    tiles[i].style.top = `${r.top + scrollY}px`;
    tiles[i].style.height = `${r.height}px`;
  });
  layout();
  new ResizeObserver(layout).observe(document.body);
  addEventListener('resize', layout);

  let dpr = 1, mouse = [-9999, -9999], target = [-9999, -9999], hover = 0, hoverTarget = 0;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => {
    target = [e.clientX * dpr, e.clientY * dpr];
    if (mouse[0] < -999) mouse = [...target];
    hoverTarget = 1;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { hoverTarget = 0; });
  addEventListener('blur', () => { hoverTarget = 0; });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  const sec = new Float32Array(24);
  const frame = () => {
    mouse[0] += (target[0] - mouse[0]) * 0.13;
    mouse[1] += (target[1] - mouse[1]) * 0.13;
    hover += (hoverTarget - hover) * 0.08;
    sec.fill(-1);
    sections.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      sec.set([r.top * dpr, r.bottom * dpr, toneOf(s)], i * 3);
    });
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uMouse, mouse[0], mouse[1]);
    gl.uniform1f(U.uHover, hover);
    gl.uniform1f(U.uTime, still ? 0 : (performance.now() - t0) / 1000);
    gl.uniform1f(U.uScroll, scrollY * dpr);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform3fv(U.uSec, sec);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return true;
}
