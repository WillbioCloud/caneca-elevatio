/* ============================================================
   Caneca ElevatioVendas — low-fidelity 3D piece
   Lathe body + tube handle, procedural logo decal, one light
   rig and a baked ground. No model files, no image textures.
   ============================================================ */

import * as THREE from 'three';

const FINISHES = {
  azul: { body: 0x1e5be8, rough: 0.3, logo: '#ffffff' },
  branco: { body: 0xedef4, rough: 0.34, logo: '#1547d3' },
  grafite: { body: 0x2b303c, rough: 0.4, logo: '#ffffff' },
};

/* --- logo drawn to a canvas: one colour, as printed --- */
const LOGO_PATHS = [
  'M0 256.5H313V315.5H0Z',
  'M0 204.802L249 120.5V185.782L0 267V204.802Z',
  'M0 147.296C0 128.483 11.703 111.656 29.3401 105.109L305.76 2.50189C309.026 1.28948 312.5 3.70541 312.5 7.18936V70.9859C312.5 73.0943 311.177 74.9761 309.194 75.6903L1.33872 186.518C0.687059 186.753 0 186.27 0 185.577V147.296Z',
  'M0 256.5H89L70.4583 264.285L39.8646 281.687L0 305.5V256.5Z',
  'M0 256.5H87.1458L70.5692 263.44L39.3103 281.02L0 304.151V256.5Z',
];

function logoTexture(color) {
  const paths = LOGO_PATHS.map((d) => `<path d="${d}" fill="${color}"/>`).join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 313 316" width="512" height="517">${paths}</svg>`;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 517;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, 512, 517);
    ctx.drawImage(img, 0, 0, 512, 517);
    tex.needsUpdate = true;
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return tex;
}

/* --- geometry helpers --- */

// outer wall radius of the lathe profile at a given height
const WALL = [
  [0.085, 0.3],
  [0.4, 0.326],
  [0.82, 0.355],
];
function wallRadius(y) {
  if (y <= WALL[0][0]) return WALL[0][1];
  for (let i = 1; i < WALL.length; i++) {
    if (y <= WALL[i][0]) {
      const [y0, r0] = WALL[i - 1];
      const [y1, r1] = WALL[i];
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    }
  }
  return WALL[WALL.length - 1][1];
}

function mugProfile() {
  return [
    [0, 0.015],
    [0.235, 0.015],
    [0.285, 0.045],
    [0.3, 0.085],
    [0.326, 0.4],
    [0.355, 0.82],
    [0.361, 0.862],
    [0.352, 0.896],
    [0.33, 0.896],
    [0.321, 0.862],
    [0.297, 0.4],
    [0.273, 0.145],
    [0.24, 0.128],
    [0, 0.128],
  ].map(([r, y]) => new THREE.Vector2(r, y));
}

function handleGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.325, 0.75, 0),
    new THREE.Vector3(0.5, 0.77, 0),
    new THREE.Vector3(0.595, 0.62, 0),
    new THREE.Vector3(0.575, 0.42, 0),
    new THREE.Vector3(0.46, 0.285, 0),
    new THREE.Vector3(0.3, 0.26, 0),
  ]);
  return new THREE.TubeGeometry(curve, 40, 0.043, 14, false);
}

// a rectangle of the wall bent around the mug, logo UVs on it
function decalGeometry(y0, y1, halfAngle, segY = 16, segT = 22) {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= segY; j++) {
    const v = j / segY;
    const y = y0 + (y1 - y0) * v;
    const r = wallRadius(y) + 0.006;
    for (let i = 0; i <= segT; i++) {
      const u = i / segT;
      const t = (u - 0.5) * 2 * halfAngle;
      pos.push(Math.sin(t) * r, y, Math.cos(t) * r);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segT; i++) {
      const a = j * (segT + 1) + i;
      const b = a + segT + 1;
      // counter-clockwise seen from outside the mug
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function radialTexture(stops, size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [t, color] of stops) grad.addColorStop(t, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function studioEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#e8f3ff');
  grad.addColorStop(0.42, '#7d9fdc');
  grad.addColorStop(0.62, '#2c3f73');
  grad.addColorStop(1, '#0a1330');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

/* --- the scene --- */

export function createMugScene(canvas, opts = {}) {
  const reduced = !!opts.reduced;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x04070f, 7, 16);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 1.05, 4.3);

  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 0.9;

  /* lights: one key, one brand rim, a soft sky */
  const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x0a1330, 0.5);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(2.6, 4.2, 2.4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x63bcfe, 2.2);
  rim.position.set(-3.2, 2.6, -2.6);
  scene.add(rim);

  /* ground with a pool of light where the mug stands */
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(9, 56),
    new THREE.MeshBasicMaterial({
      map: radialTexture([
        [0, '#1d2f61'],
        [0.3, '#0c1533'],
        [0.7, '#060c1c'],
        [1, '#04070f'],
      ]),
      fog: true,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  /* the mug */
  const mug = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: FINISHES.azul.body,
    roughness: FINISHES.azul.rough,
    metalness: 0.02,
    side: THREE.DoubleSide,
    envMapIntensity: 1.1,
  });

  const body = new THREE.Mesh(new THREE.LatheGeometry(mugProfile(), 64), bodyMat);
  mug.add(body);

  const handle = new THREE.Mesh(handleGeometry(), bodyMat);
  mug.add(handle);

  const logoTex = logoTexture(FINISHES.azul.logo);
  const decalMat = new THREE.MeshStandardMaterial({
    map: logoTex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.45,
    metalness: 0,
    envMapIntensity: 0.7,
  });
  const decal = new THREE.Mesh(decalGeometry(0.3, 0.735, 0.62), decalMat);
  mug.add(decal);

  /* contact shadow */
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 40),
    new THREE.MeshBasicMaterial({
      map: radialTexture([
        [0, 'rgba(0,0,0,0.62)'],
        [0.55, 'rgba(0,0,0,0.28)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      transparent: true,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  shadow.scale.set(1.12, 1, 1);
  mug.add(shadow);

  scene.add(mug);

  /* --- state the choreography writes to --- */
  const target = {
    x: 0,
    y: 0,
    scale: 1,
    rot: -0.32,
    camZ: 4.3,
    lookY: 0.45,
    active: true,
  };
  const current = { ...target, rot: target.rot - 0.25 };
  let entrance = reduced ? 1 : 0;
  let dragRot = 0;
  let dragVel = 0;
  let dragging = false;
  let finish = 'azul';

  const look = new THREE.Vector3(0, 0.45, 0);

  let dirty = true; // a render is owed (resize, drag, first frame)

  function applyResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  applyResize();

  /* drag to turn the mug */
  let lastX = 0;
  let pointerId = null;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    pointerId = e.pointerId;
    lastX = e.clientX;
    dragVel = 0;
    canvas.setPointerCapture(e.pointerId);
    document.documentElement.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    dragRot += dx * 0.0072;
    dragVel = dx * 0.0072;
    dirty = true;
  });
  const endDrag = (e) => {
    if (!dragging || (e && e.pointerId !== pointerId)) return;
    dragging = false;
    pointerId = null;
    document.documentElement.classList.remove('is-dragging');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  let raf = 0;
  let firstFrame = false;
  let resolveReady;
  const ready = new Promise((res) => {
    resolveReady = res;
  });

  const lerp = (a, b, t) => a + (b - a) * t;
  // The settle runs in wall time, not in frames: the same ~400ms at 60fps
  // and at 10fps (a CPU-rendered headless browser), so a slow frame rate
  // never turns one scroll step into seconds of rendering.
  const RATE = 11;
  let lastT = performance.now();

  function frame() {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    if (!target.active && firstFrame) return;

    // render on demand: once every value has settled and nothing wrote
    // since the last frame, the (often expensive) draw is skipped — the
    // page stays cheap for the battery and for CPU-rendered checkers
    const now = performance.now();
    const dt = Math.min((now - lastT) / 1000, 0.12);
    lastT = now;
    const k = reduced ? 1 : 1 - Math.exp(-dt * RATE);
    const settled =
      Math.abs(current.x - target.x) < 3e-3 &&
      Math.abs(current.y - target.y) < 3e-3 &&
      Math.abs(current.scale - target.scale) < 3e-3 &&
      Math.abs(current.camZ - target.camZ) < 3e-3 &&
      Math.abs(current.lookY - target.lookY) < 3e-3 &&
      Math.abs(current.rot - target.rot) < 3e-3 &&
      entrance >= 1 &&
      !dragging &&
      dragVel === 0;
    if (settled && !dirty && firstFrame) return;
    dirty = false;

    current.x = lerp(current.x, target.x, k);
    current.y = lerp(current.y, target.y, k);
    current.scale = lerp(current.scale, target.scale, k);
    current.camZ = lerp(current.camZ, target.camZ, k);
    current.lookY = lerp(current.lookY, target.lookY, k);

    if (reduced) {
      current.rot = target.rot;
      dragVel = 0;
    } else {
      current.rot = lerp(current.rot, target.rot, k);
      if (!dragging) {
        dragRot += dragVel;
        dragVel *= 0.945;
        if (Math.abs(dragVel) < 0.00004) dragVel = 0;
      }
    }

    // portrait screens pull the camera back so the mug always fits
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const z = current.camZ * Math.min(Math.max(1.62 / aspect, 1), 1.62);

    mug.position.set(current.x, current.y + (1 - entrance) * 0.05, 0);
    mug.scale.setScalar(current.scale * (1.06 - 0.06 * entrance));
    mug.rotation.y = current.rot + dragRot + (1 - entrance) * -0.3;

    camera.position.set(current.x * 0.42, 1.05, z);
    look.set(current.x * 0.42, current.lookY, 0);
    camera.lookAt(look);

    renderer.render(scene, camera);

    if (!firstFrame) {
      firstFrame = true;
      resolveReady();
    }
  }
  frame();

  window.addEventListener('resize', applyResize);

  const textures = { [finish]: logoTex };
  function ensureTexture(id) {
    if (!textures[id]) textures[id] = logoTexture(FINISHES[id].logo);
    return textures[id];
  }

  return {
    ready,
    target,
    reveal() {
      if (reduced) {
        entrance = 1;
        return;
      }
      const t0 = performance.now();
      const dur = 1000;
      const step = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        entrance = 1 - Math.pow(1 - p, 3);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    setFinish(id) {
      if (!FINISHES[id] || id === finish) return;
      finish = id;
      bodyMat.color.setHex(FINISHES[id].body);
      bodyMat.roughness = FINISHES[id].rough;
      decalMat.map = ensureTexture(id);
      decalMat.needsUpdate = true;
    },
    stop() {
      cancelAnimationFrame(raf);
    },
  };
}
