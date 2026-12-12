// Vsion – Durchblick im Kopfbereich. Unter dem fertigen Film läuft derselbe Film als farbloses Blender-Modell (gleiche Kameras,
// gleiche Bewegung, bildgleich im Takt). Unter dem Mauszeiger legt ein Shader das untere Video frei – nicht als weicher Fleck,
// sondern in großen quadratischen Pixeln wie auf der Anzeige des Geräts: 90 % der Kante, dazwischen bleibt der fertige Film stehen.
// Jedes Pixel wächst auf, wenn der Zeiger kommt, und schrumpft wieder, wenn er weiterzieht (Spur von rund 0,7 s).
// Das Tempo des Zeigers bestimmt, wie viel aufgeht: ruht er, bleiben wenige Pixel um ihn stehen; je schneller er zieht,
// desto mehr werden es, und sie rücken noch etwas dichter zusammen. Nahe am Zeiger stehen sie dicht, zum Rand hin werden sie kleiner.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform sampler2D uVideo;   // das untere Video (Blender-Fassung)
uniform sampler2D uSpur;    // je Pixelzelle ein Wert 0 … 1
uniform vec2 uRes;          // Fläche in Gerätepixeln
uniform vec2 uRaster;       // Zellen: Spalten, Zeilen
uniform vec2 uBild;         // Größe des Videos
uniform float uZelle;       // Kantenlänge einer Zelle in Gerätepixeln
uniform float uFuell;       // Anteil der Zelle, den ein volles Pixel füllt (0,93 ruhig … 0,97 schnell)

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 zelle = floor(p / uZelle);
  vec2 lage = fract(p / uZelle) - 0.5;
  float wert = texture2D(uSpur, (zelle + 0.5) / uRaster).r;
  float gross = smoothstep(0.03, 0.5, wert);                 // das Pixel wächst aus seiner Mitte
  float halb = 0.5 * uFuell * gross;
  float d = max(abs(lage.x), abs(lage.y));
  float a = (1.0 - smoothstep(halb - 1.0 / uZelle, halb, d)) * step(0.004, gross);
  // dieselbe Lage wie object-fit: cover beim Video darüber
  float k = max(uRes.x / uBild.x, uRes.y / uBild.y);
  vec2 uv = (p - 0.5 * (uRes - uBild * k)) / (uBild * k);
  vec3 farbe = texture2D(uVideo, uv).rgb;
  gl_FragColor = vec4(farbe * a, a);
}`;

const zufall = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

export function startDurchblick(hero, oben, unten, canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return false;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Durchblick:', gl.getProgramInfoLog(prog)); return false; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uVideo', 'uSpur', 'uRes', 'uRaster', 'uBild', 'uZelle', 'uFuell'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const textur = (einheit, filter) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + einheit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    return t;
  };
  textur(0, gl.LINEAR); textur(1, gl.NEAREST);
  gl.uniform1i(U.uVideo, 0); gl.uniform1i(U.uSpur, 1);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.clearColor(0, 0, 0, 0);

  // Raster der Pixel: rund 30 Spalten über die Breite, Kante zwischen 34 und 72 px
  let dpr = 1, zelle = 48, spalten = 1, zeilen = 1, werte = new Float32Array(1), bytes = new Uint8Array(1);
  const messen = () => {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(2, Math.round(r.width * dpr)); canvas.height = Math.max(2, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    zelle = Math.min(72, Math.max(34, Math.round(r.width / 30)));
    spalten = Math.ceil(r.width / zelle); zeilen = Math.ceil(r.height / zelle);
    werte = new Float32Array(spalten * zeilen); bytes = new Uint8Array(spalten * zeilen);
  };
  messen();
  new ResizeObserver(messen).observe(hero);

  // Zeiger: Lage im Kopfbereich (CSS-Pixel) und Tempo; ohne Bewegung klingt die Spur ab
  let zeiger = null, tempo = 0, zuletzt = 0, schwung = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = hero.getBoundingClientRect();
    const drin = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    const neu = drin ? [e.clientX - r.left, e.clientY - r.top] : null;
    const jetzt = performance.now();
    if (neu && zeiger) tempo = Math.min(3, Math.hypot(neu[0] - zeiger[0], neu[1] - zeiger[1]) / Math.max(8, jetzt - zuletzt));      // Bildpunkte je Millisekunde
    zeiger = neu; zuletzt = jetzt;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { zeiger = null; });
  addEventListener('blur', () => { zeiger = null; });
  addEventListener('scroll', () => { zeiger = null; }, { passive: true });

  // Gleichlauf: das untere Video folgt dem oberen (Start, Pause, Sprung am Ende der Schleife)
  const folgen = () => {
    if (oben.paused !== unten.paused) { if (oben.paused) unten.pause(); else unten.play().catch(() => {}); }
    if (unten.readyState >= 1 && Math.abs(unten.currentTime - oben.currentTime) > 0.07) unten.currentTime = oben.currentTime;
  };
  ['play', 'pause', 'seeked'].forEach((n) => oben.addEventListener(n, folgen));
  setInterval(folgen, 400);
  folgen();

  let vorher = performance.now(), leer = true;
  const bild = (jetzt) => {
    requestAnimationFrame(bild);
    const dt = Math.min(0.05, (jetzt - vorher) / 1000); vorher = jetzt;
    let aktiv = false;
    // Schwung 0 … 1: folgt dem Tempo des Zeigers schnell nach oben und klingt langsam ab, wenn er ruhiger wird oder steht
    const soll = zeiger && jetzt - zuletzt < 90 ? Math.min(1, tempo / 1.5) : 0;
    schwung += (soll - schwung) * (soll > schwung ? 0.3 : 0.05);
    const radius = 1.3 + 4.0 * schwung;                                  // in Zellen: ruhend wenige Pixel, in Fahrt ein großes Feld
    const fransen = Math.min(1.5, 0.3 + 0.35 * radius);                  // der ausgefranste Rand wächst mit dem Feld
    for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) {
      const i = y * spalten + x;
      let v = Math.max(0, werte[i] - dt * 1.4);
      if (zeiger) {
        const d = Math.hypot((x + 0.5) * zelle - zeiger[0], (y + 0.5) * zelle - zeiger[1]) / zelle + (zufall(x, y) - 0.5) * fransen;
        const ziel = 1 - Math.min(1, Math.max(0, (d - radius * 0.45) / (radius * 0.55)));
        if (ziel > v) v = Math.min(ziel, v + dt * 7);                     // wächst zügig, aber nicht schlagartig
      }
      werte[i] = v; bytes[i] = Math.round(v * 255);
      if (v > 0.004) aktiv = true;
    }
    if (!aktiv) { if (!leer) { gl.clear(gl.COLOR_BUFFER_BIT); leer = true; } return; }
    if (unten.readyState < 2 || !unten.videoWidth) return;
    gl.activeTexture(gl.TEXTURE0);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, unten); } catch { return; }
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, spalten, zeilen, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uRaster, spalten, zeilen);
    gl.uniform2f(U.uBild, unten.videoWidth, unten.videoHeight);
    gl.uniform1f(U.uZelle, zelle * dpr);
    gl.uniform1f(U.uFuell, 0.93 + 0.04 * schwung);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    leer = false;
  };
  requestAnimationFrame(bild);
  return true;
}
