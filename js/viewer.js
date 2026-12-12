// vieV – three.js-Viewer. Modell aus Blender (viev.glb), Licht aus HDRI, Materialien je Farbwelt.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { PHI } from './system.js';

const modelCache = new Map();
const hdrCache = new Map();

export function loadModel(url = 'assets/viev.glb') {
  if (!modelCache.has(url)) modelCache.set(url, new GLTFLoader().loadAsync(url));
  return modelCache.get(url);
}
export function loadHDR(name) {
  if (!hdrCache.has(name)) {
    // Das Licht wird entfärbt: nur die Helligkeit der Umgebung beleuchtet das Modell, damit kein Farbstich entsteht.
    hdrCache.set(name, new HDRLoader().setDataType(THREE.FloatType).loadAsync(`assets/hdri/${name}_2k.hdr`).then((t) => {
      const d = t.image.data;
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        d[i] = d[i + 1] = d[i + 2] = l;
      }
      t.needsUpdate = true;
      t.mapping = THREE.EquirectangularReflectionMapping;
      return t;
    }));
  }
  return hdrCache.get(name);
}

// Körnung für gestrahltes Metall: kachelbares Rauschen als Relief. Eine Kachel = 13 mm (UV aus Blender).
let grainTex;
function grain() {
  if (grainTex) return grainTex;
  const n = 256;
  let seed = 8513;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let a = Float32Array.from({ length: n * n }, rnd);
  const blur = (src) => {
    const out = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += src[((y + dy + n) % n) * n + ((x + dx + n) % n)];
      out[y * n + x] = sum / 9;
    }
    return out;
  };
  a = blur(a);                                   // ein Durchgang: feines Korn
  let lo = Infinity, hi = -Infinity;
  for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d'), img = ctx.createImageData(n, n);
  for (let i = 0; i < a.length; i++) {
    const v = Math.round(((a[i] - lo) / (hi - lo)) * 255);
    img.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  grainTex = new THREE.CanvasTexture(c);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.anisotropy = 4;
  grainTex.repeat.set(2, 2);                     // Korn halb so groß: etwa 0,15 mm
  return grainTex;
}

// Narbung für Kunstleder: kachelbare Zellen (Worley), dunkle Furchen zwischen den Zellen. Eine Kachel = 13 mm.
let leatherTex;
function leather() {
  if (leatherTex) return leatherTex;
  const n = 256, cells = 18;                      // 18 Zellen je Kachel: rund 0,7 mm
  let seed = 2584;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pts = Array.from({ length: cells * cells }, (_, i) => [((i % cells) + rnd()) / cells, (Math.floor(i / cells) + rnd()) / cells]);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d'), img = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, cx = Math.floor(u * cells), cy = Math.floor(v * cells);
    let f1 = 9, f2 = 9;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const p = pts[((cy + dy + cells) % cells) * cells + ((cx + dx + cells) % cells)];
      let ddx = Math.abs(p[0] - u), ddy = Math.abs(p[1] - v);
      ddx = Math.min(ddx, 1 - ddx); ddy = Math.min(ddy, 1 - ddy);
      const d = Math.hypot(ddx, ddy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    const t = Math.min(1, ((f2 - f1) * cells) / 0.34);          // 0 in der Furche, 1 auf der Zelle
    const h = Math.round(255 * t * t * (3 - 2 * t));
    img.data.set([h, h, h, 255], (y * n + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  leatherTex = new THREE.CanvasTexture(c);
  leatherTex.wrapS = leatherTex.wrapT = THREE.RepeatWrapping;
  leatherTex.anisotropy = 4;
  return leatherTex;
}

// Oberflächen. Gehäuse, Scharnier, Knöpfe und Regler: mattes, fein gestrahltes Metall (Rauheit 0,55).
// Drehrad: in V1 kräftiges, glattes Plastik; ab V2 (accentMetal) orange eloxiertes Metall. Glas und Port fest.
function makeMaterials(cw, o = {}) {
  // Metallanteil 0,55: dunkles Metall säuft im Studiolicht sonst zu Schwarz ab
  const metal = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, metalness: 0.55, bumpMap: grain(), bumpScale: 0.34 });
  return {
    Koerper: metal(cw.body),
    Kopf: metal(cw.head),
    Metall: metal(cw.metal),
    // Knöpfe: glattes Metall ohne Korn, etwas weniger rau
    Knopf: new THREE.MeshPhysicalMaterial({ color: cw.metal, roughness: 0.5, metalness: 0.55 }),   // wie das Gehäuse, damit sie nicht zu Schwarz absaufen
    Akzent: o.accentMetal
      ? new THREE.MeshPhysicalMaterial({ color: cw.accent, roughness: 0.42, metalness: 0.89, envMapIntensity: 0.62, bumpMap: grain(), bumpScale: 0.13 })   // Umgebung gedämpft, sonst bleicht das Orange aus
      : new THREE.MeshPhysicalMaterial({ color: cw.accent, roughness: 0.34, metalness: 0 }),
    // Kunstleder: dunkles Lederbraun, genarbt, kein Metall
    Leder: new THREE.MeshPhysicalMaterial({ color: '#3D2B1F', roughness: 0.62, metalness: 0, bumpMap: leather(), bumpScale: 1.3 }),
    Port: new THREE.MeshPhysicalMaterial({ color: '#C8C8C8', roughness: 0.55, metalness: 1 }),
    Dunkel: new THREE.MeshPhysicalMaterial({ color: '#1A1A1A', roughness: 0.34, metalness: 0 }),
    Hell: new THREE.MeshPhysicalMaterial({ color: '#E0E2E4', roughness: 0.34, metalness: 0 }),
  };
}

// Ein Gerät: Einheit Millimeter, Mittelpunkt im Ursprung, Unterseite auf y = 0, USB-Ende zeigt nach +z.
export async function makeDevice(cw, url, o = {}) {
  const gltf = await loadModel(url);
  const root = gltf.scene.clone(true);
  const mats = makeMaterials(cw, o);
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.role = o.userData.role ?? o.material.name;
    o.material = mats[o.userData.role] ?? mats.Koerper;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  root.scale.setScalar(1000);
  root.position.set(0, 0, 40);
  const dev = new THREE.Group();
  dev.add(root);
  const left = root.getObjectByName('Gehaeuse_Links');
  const right = root.getObjectByName('Gehaeuse_Rechts');
  const dial = root.getObjectByName('Drehrad');
  dev.userData = {
    mats, root, angle: 0,
    setAngle(deg) {
      this.angle = deg;
      const a = THREE.MathUtils.degToRad(deg) / 2;
      if (left) left.rotation.y = a;
      if (right) right.rotation.y = -a;
    },
    setColorway(c) {
      mats.Koerper.color.set(c.body);
      mats.Kopf.color.set(c.head);
      mats.Metall.color.set(c.metal);
      mats.Knopf.color.set(c.metal);
      mats.Akzent.color.set(c.accent);
    },
    spinDial(rad) { const d = dial ?? root.getObjectByName('Kern_Drehrad'); if (d) d.rotation.y = rad; },
  };
  return dev;
}

export class Viewer {
  constructor(canvas, o = {}) {
    this.canvas = canvas;
    this.o = { env: 'studio_small_08', background: false, shadow: true, fov: 21, controls: true, autoRotate: 0,
               position: [150, 130, 220], target: [0, 5, 0], exposure: 1.13, ...o };
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!o.capture });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = this.o.exposure;
    r.shadowMap.enabled = this.o.shadow;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    // ortho = Bildbreite in mm: Parallelprojektion ohne stürzende Linien, für Reihen und Vergleiche
    this.camera = this.o.ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000) : new THREE.PerspectiveCamera(this.o.fov, 1, 1, 5000);
    this.camera.position.set(...this.o.position);
    this.target = new THREE.Vector3(...this.o.target);
    this.camera.lookAt(this.target);

    if (this.o.shadow) {
      const sun = this.sun = new THREE.DirectionalLight(0xffffff, 1.3);
      sun.position.set(80, 233, 144);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const sc = sun.shadow.camera;
      const ext = this.o.shadowExtent ?? 144;
      sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 10; sc.far = 800;
      sun.shadow.radius = 8;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.3;
      this.scene.add(sun);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.21 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      ground.receiveShadow = true;
      this.scene.add(ground);
    }
    if (this.o.controls) {
      const c = this.controls = new OrbitControls(this.camera, canvas);
      c.target.copy(this.target);
      c.enableDamping = true;
      c.enablePan = false;
      c.enableZoom = false;                      // die Seite soll scrollbar bleiben
      c.minPolarAngle = 0.05;
      c.maxPolarAngle = Math.PI / 2 - 0.02;
      c.autoRotate = this.o.autoRotate !== 0;
      c.autoRotateSpeed = this.o.autoRotate;
      c.addEventListener('start', () => { c.autoRotate = false; });
    }
    this.setEnv(this.o.env);

    this.visible = false;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); },
      { rootMargin: '89px' }).observe(canvas);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    this.timer = new THREE.Timer();
  }

  async setEnv(name) {
    const tex = await loadHDR(name);
    this.scene.environment = tex;
    this.scene.environmentIntensity = this.o.envIntensity ?? 1.55;
    this.scene.environmentRotation.y = this.o.envRotation ?? 0;      // dreht das Licht, wenn die Kamera von der anderen Seite schaut
    if (this.o.background) {
      this.scene.background = tex;
      this.scene.backgroundBlurriness = this.o.blur ?? 0.08;
    }
  }

  resize() {
    const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    if (this.o.ortho) {
      const hw = Math.max(this.o.ortho / 2, (this.o.orthoMinHeight ?? 0) / 2 * (w / h));
      Object.assign(this.camera, { left: -hw, right: hw, top: hw / (w / h), bottom: -hw / (w / h) });
      this.camera.updateProjectionMatrix();
      return;
    }
    this.camera.aspect = w / h;
    // shift = [x, y] in Bildbreiten/-höhen: rückt das Motiv aus der Mitte, etwa neben einen Titel
    if (this.o.shift) this.camera.setViewOffset(w, h, -this.o.shift[0] * w, -this.o.shift[1] * h, w, h);
    // schmale Bühnen: Abstand vergrößern, damit das Motiv ganz im Bild bleibt
    this.camera.zoom = Math.min(1, (w / h) / (this.o.aspect ?? 1.6)) * (this.o.zoom ?? 1);
    this.camera.updateProjectionMatrix();
  }

  // Kamerafahrt zu einer festen Ansicht
  flyTo(position, target = this.o.target, ms = 610) {
    const p0 = this.camera.position.clone(), p1 = new THREE.Vector3(...position);
    const t0 = (this.controls ? this.controls.target : this.target).clone(), t1 = new THREE.Vector3(...target);
    const start = performance.now();
    if (this.controls) this.controls.autoRotate = false;
    const ease = (x) => x * x * (3 - 2 * x);
    this.fly = () => {
      const k = Math.min(1, (performance.now() - start) / ms), e = ease(k);
      this.camera.position.lerpVectors(p0, p1, e);
      const t = t0.clone().lerp(t1, e);
      if (this.controls) this.controls.target.copy(t); else this.camera.lookAt(t);
      if (k >= 1) this.fly = null;
    };
  }

  loop() {
    if (this.running) return;
    this.running = true;
    const tick = () => {
      if (!this.visible) { this.running = false; return; }
      this.timer.update();
      this.fly?.();
      this.onFrame?.(this.timer.getDelta(), this.timer.getElapsed());
      this.controls?.update();
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
