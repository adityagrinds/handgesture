// ═══════════════════════════════════════════════════════════════
//  main.js — Hand Gesture 3D Structure Visualizer
//  Uses: Three.js (3D), MediaPipe Hands (tracking), Vanilla JS (logic)
// ═══════════════════════════════════════════════════════════════


// ── THREE.JS SCENE SETUP ────────────────────────────────────────

const threeCanvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const cam3 = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1000);
cam3.position.set(0, 0, 12);

// Lights
scene.add(new THREE.AmbientLight(0x111133, 3));
const pL1 = new THREE.PointLight(0xffffff, 4, 60); pL1.position.set(8, 8, 8); scene.add(pL1);
const pL2 = new THREE.PointLight(0x4466ff, 3, 60); pL2.position.set(-8, -5, 5); scene.add(pL2);
const pL3 = new THREE.PointLight(0xff3366, 2, 40); pL3.position.set(0, -8, -5); scene.add(pL3);


// ── 3D STRUCTURES ───────────────────────────────────────────────

function makeGalaxy(color) {
  const g = new THREE.Group();
  const arms = 5, sPerArm = 150;
  const positions = [], colors = [];
  const c = new THREE.Color(color);

  for (let a = 0; a < arms; a++) {
    for (let i = 0; i < sPerArm; i++) {
      const t = i / sPerArm;
      const angle = (a / arms) * Math.PI * 2 + t * Math.PI * 3.5;
      const r = t * 5.5 + (Math.random() - 0.5) * 0.6;
      const sp = (1 - t) * 0.5;
      positions.push(
        Math.cos(angle) * r + (Math.random() - 0.5) * sp,
        (Math.random() - 0.5) * sp * 1.2,
        Math.sin(angle) * r + (Math.random() - 0.5) * sp
      );
      const br = 0.4 + Math.random() * 0.6;
      colors.push(c.r * br, c.g * br, c.b * br);
    }
  }

  // Core stars
  for (let i = 0; i < 400; i++) {
    const r = Math.random() * 1.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * Math.PI;
    positions.push(Math.cos(theta) * Math.cos(phi) * r, Math.sin(phi) * r * 0.4, Math.sin(theta) * Math.cos(phi) * r);
    colors.push(1, 0.95, 0.85);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 0.92 })));

  // Glowing center
  g.add(new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 3 })
  ));

  // Orbiting rings
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2 + i * 0.5, 0.03, 8, 60),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3 })
    );
    ring.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    ring._ri = i;
    g.add(ring);
  }

  g._type = 'galaxy';
  return g;
}

function makeTesseract(color) {
  const g = new THREE.Group();
  const wmat = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.35 });
  const smat = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.5, transparent: true, opacity: 0.75, shininess: 200 });

  const outer = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), wmat.clone());
  const inner = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), smat.clone());
  g.add(outer);
  g.add(inner);

  // Connecting edges between outer and inner cube vertices
  const outerVerts = [[-2,-2,-2],[2,-2,-2],[2,2,-2],[-2,2,-2],[-2,-2,2],[2,-2,2],[2,2,2],[-2,2,2]];
  const innerVerts = outerVerts.map(v => v.map(x => x * 0.5));
  const lmat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 8; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...outerVerts[i]),
      new THREE.Vector3(...innerVerts[i])
    ]);
    g.add(new THREE.Line(geo, lmat));
  }

  // Vertex spheres
  outerVerts.forEach(v => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), smat.clone());
    s.position.set(...v);
    g.add(s);
  });

  g._outer = outer;
  g._inner = inner;
  g._type = 'tesseract';
  return g;
}

function makeDNA(color) {
  const g = new THREE.Group();
  const mat1 = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.4, shininess: 150 });
  const mat2 = new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0xaaaaff, emissiveIntensity: 0.3 });
  const count = 70;
  const strands = [];

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const angle = t * Math.PI * 12 - Math.PI * 6;
    const y = t * 11 - 5.5;
    const r = 2;

    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mat1.clone());
    s1.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    s1._a = angle; s1._r = r; s1._y = y; s1._s = 0;

    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mat2.clone());
    s2.position.set(Math.cos(angle + Math.PI) * r, y, Math.sin(angle + Math.PI) * r);
    s2._a = angle; s2._r = r; s2._y = y; s2._s = Math.PI;

    g.add(s1);
    g.add(s2);
    strands.push(s1, s2);

    // Rungs every 3 nodes
    if (i % 3 === 0) {
      const geo = new THREE.BufferGeometry().setFromPoints([s1.position.clone(), s2.position.clone()]);
      g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 })));
    }
  }

  g._strands = strands;
  g._type = 'dna';
  return g;
}

function makeVortex(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.5, transparent: true, opacity: 0.8, shininess: 200 });
  const rings = [];

  for (let i = 0; i < 32; i++) {
    const t = i / 32;
    const r = t * 4.5 + 0.2;
    const y = (1 - t) * 9 - 4.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06 + t * 0.08, 8, 50), mat.clone());
    ring.position.y = y;
    ring.rotation.x = Math.PI / 2;
    ring._t = t;
    g.add(ring);
    rings.push(ring);
  }

  // Central beam
  g.add(new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 11, 8),
    new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 })
  ));

  // Particle spiral
  const sPos = [];
  for (let i = 0; i < 600; i++) {
    const t = i / 600;
    const a = t * Math.PI * 22;
    sPos.push(Math.cos(a) * t * 4.5, t * 9 - 4.5, Math.sin(a) * t * 4.5);
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  g.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color, size: 0.05, transparent: true, opacity: 0.6 })));

  g._rings = rings;
  g._type = 'vortex';
  return g;
}

function makeMandala(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.4, transparent: true, opacity: 0.85, shininess: 200, side: THREE.DoubleSide });
  const layers = [];

  for (let l = 0; l < 6; l++) {
    const lg = new THREE.Group();
    const petals = 6 + l * 2;
    const r = 0.7 + l * 0.7;

    for (let p = 0; p < petals; p++) {
      const angle = (p / petals) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mat.clone());
      petal.position.set(Math.cos(angle) * r, Math.sin(angle) * r, l * 0.25);
      petal.scale.set(0.5, 1.8, 0.5);
      petal.rotation.z = angle;
      lg.add(petal);
    }

    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 60), mat.clone());
    ring.position.z = l * 0.25;
    lg.add(ring);
    g.add(lg);
    layers.push({ g: lg, l });
  }

  // Center jewel
  g.add(new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45),
    new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 2, shininess: 500 })
  ));

  g._layers = layers;
  g._type = 'mandala';
  return g;
}


// ── GESTURE CONFIG ───────────────────────────────────────────────

const GESTURES = {
  open:  { label: 'GALAXY',    color: 0xff6b9d, hex: '#ff6b9d' },
  fist:  { label: 'TESSERACT', color: 0xffd93d, hex: '#ffd93d' },
  peace: { label: 'DNA HELIX', color: 0x6bcb77, hex: '#6bcb77' },
  point: { label: 'VORTEX',    color: 0x4d96ff, hex: '#4d96ff' },
  rock:  { label: 'MANDALA',   color: 0xc77dff, hex: '#c77dff' },
};


// ── SCENE STATE ──────────────────────────────────────────────────

let activeGroup = null;
let currentGesture = null;
let animT = 0;
let handX = 0.5, handY = 0.5;
let targetRotX = 0, targetRotY = 0;
let curRotX = 0, curRotY = 0;
let handPresent = false;


// ── SWITCH STRUCTURE ─────────────────────────────────────────────

function switchGesture(gesture) {
  if (gesture === currentGesture || !GESTURES[gesture]) return;
  currentGesture = gesture;

  const info = GESTURES[gesture];
  document.getElementById('g-name').textContent = info.label;
  document.getElementById('g-name').style.color = info.hex;
  document.getElementById('g-name').style.textShadow = `0 0 30px ${info.hex}`;

  if (activeGroup) scene.remove(activeGroup);

  switch (gesture) {
    case 'open':  activeGroup = makeGalaxy(info.color);    break;
    case 'fist':  activeGroup = makeTesseract(info.color); break;
    case 'peace': activeGroup = makeDNA(info.color);       break;
    case 'point': activeGroup = makeVortex(info.color);    break;
    case 'rock':  activeGroup = makeMandala(info.color);   break;
  }

  if (activeGroup) scene.add(activeGroup);
}


// ── ANIMATION LOOP ───────────────────────────────────────────────

function animate() {
  requestAnimationFrame(animate);
  animT += 0.016;

  // Smoothly follow hand position
  if (handPresent) {
    targetRotY = (handX - 0.5) * Math.PI * 5;
    targetRotX = (handY - 0.5) * Math.PI * 2.5;
  }
  curRotX += (targetRotX - curRotX) * 0.07;
  curRotY += (targetRotY - curRotY) * 0.07;

  if (activeGroup) {
    activeGroup.rotation.x = curRotX;
    activeGroup.rotation.y = curRotY + animT * 0.1;

    // Per-structure animations
    if (activeGroup._type === 'galaxy') {
      activeGroup.children.forEach(c => {
        if (c._ri !== undefined) {
          c.rotation.y += 0.004 * (c._ri + 1);
          c.rotation.x += 0.002;
        }
      });
    }

    if (activeGroup._type === 'tesseract') {
      if (activeGroup._outer) { activeGroup._outer.rotation.x += 0.006; activeGroup._outer.rotation.z += 0.004; }
      if (activeGroup._inner) { activeGroup._inner.rotation.y += 0.015; activeGroup._inner.rotation.z += 0.01; }
    }

    if (activeGroup._type === 'dna' && activeGroup._strands) {
      activeGroup._strands.forEach(s => {
        const a = s._a + animT * 1.5;
        s.position.x = Math.cos(a + s._s) * s._r;
        s.position.z = Math.sin(a + s._s) * s._r;
      });
    }

    if (activeGroup._type === 'vortex' && activeGroup._rings) {
      activeGroup._rings.forEach(r => {
        r.rotation.z = animT * (0.8 + r._t * 2.5);
      });
    }

    if (activeGroup._type === 'mandala' && activeGroup._layers) {
      activeGroup._layers.forEach(({ g, l }) => {
        g.rotation.z = animT * (l % 2 === 0 ? 0.4 : -0.3) * (1 + l * 0.15);
      });
    }
  }

  // Animate lights in orbit
  pL1.position.x = Math.cos(animT * 0.4) * 9;
  pL1.position.z = Math.sin(animT * 0.4) * 9;
  pL2.position.x = Math.cos(animT * 0.4 + Math.PI) * 9;
  pL2.position.z = Math.sin(animT * 0.4 + Math.PI) * 9;

  renderer.render(scene, cam3);
}
animate();


// ── HAND SKELETON CANVAS ─────────────────────────────────────────

const handCanvas = document.getElementById('hand-canvas');
const hCtx = handCanvas.getContext('2d');

function resizeHC() {
  handCanvas.width = innerWidth;
  handCanvas.height = innerHeight;
}
resizeHC();

// Hand joint connections (MediaPipe order)
const CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],[0,17]
];

function drawHand(lm) {
  hCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);
  if (!lm) return;

  const W = handCanvas.width, H = handCanvas.height;
  const lx = i => (1 - lm[i].x) * W;  // mirror X to match flipped video
  const ly = i => lm[i].y * H;

  const info = GESTURES[currentGesture];
  const glow = info ? info.hex : '#ffffff';

  hCtx.save();

  // Draw bones
  hCtx.shadowBlur = 18;
  hCtx.shadowColor = glow;
  hCtx.strokeStyle = glow;
  hCtx.lineWidth = 2.5;
  hCtx.globalAlpha = 0.7;
  CONNECTIONS.forEach(([a, b]) => {
    hCtx.beginPath();
    hCtx.moveTo(lx(a), ly(a));
    hCtx.lineTo(lx(b), ly(b));
    hCtx.stroke();
  });

  // Draw joints
  lm.forEach((_, i) => {
    const isTip = [4, 8, 12, 16, 20].includes(i);
    hCtx.beginPath();
    hCtx.arc(lx(i), ly(i), isTip ? 8 : 4.5, 0, Math.PI * 2);
    hCtx.fillStyle = isTip ? '#ffffff' : glow;
    hCtx.shadowBlur = 22;
    hCtx.globalAlpha = isTip ? 0.95 : 0.75;
    hCtx.fill();
  });

  // Palm glow ring
  hCtx.beginPath();
  hCtx.arc(lx(9), ly(9), 18, 0, Math.PI * 2);
  hCtx.strokeStyle = glow;
  hCtx.lineWidth = 1.5;
  hCtx.globalAlpha = 0.4;
  hCtx.shadowBlur = 30;
  hCtx.stroke();

  hCtx.restore();
}


// ── GESTURE DETECTION ────────────────────────────────────────────

function isFingerUp(lm, tip, pip) {
  return lm[tip].y < lm[pip].y;
}

function detectGesture(lm) {
  const idx = isFingerUp(lm, 8,  6);
  const mid = isFingerUp(lm, 12, 10);
  const rng = isFingerUp(lm, 16, 14);
  const pnk = isFingerUp(lm, 20, 18);
  const extCount = [idx, mid, rng, pnk].filter(Boolean).length;

  if (idx && mid && rng && pnk)  return 'open';   // ✋ all up
  if (idx && mid && !rng && !pnk) return 'peace';  // ✌️ two up
  if (idx && !mid && !rng && !pnk) return 'point'; // ☝️ one up
  if (idx && !mid && !rng && pnk) return 'rock';   // 🤟 index + pinky
  if (extCount === 0)              return 'fist';   // ✊ all down
  return null;
}

// Majority-vote buffer to smooth jitter
let gestureBuf = [];

function processLandmarks(lm) {
  if (!lm) {
    handPresent = false;
    hCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);
    return;
  }

  handPresent = true;
  handX = 1 - lm[9].x;  // mirror palm X
  handY = lm[9].y;

  drawHand(lm);

  const g = detectGesture(lm);
  if (g) {
    gestureBuf.push(g);
    if (gestureBuf.length > 10) gestureBuf.shift();

    const counts = {};
    gestureBuf.forEach(x => counts[x] = (counts[x] || 0) + 1);
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (best[1] >= 6) switchGesture(best[0]);
  }
}


// ── MEDIAPIPE + CAMERA INIT ──────────────────────────────────────

document.getElementById('start-btn').addEventListener('click', async () => {
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('status').textContent = '● INITIALIZING';

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720, facingMode: 'user' }
    });

    const video = document.getElementById('video-bg');
    video.srcObject = stream;
    await video.play();

    const hands = new Hands({
      locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
    });
    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.75,
      minTrackingConfidence: 0.6
    });
    hands.onResults(r => processLandmarks(r.multiHandLandmarks?.[0] || null));

    const mpCam = new Camera(video, {
      onFrame: async () => { await hands.send({ image: video }); },
      width: 1280,
      height: 720
    });
    mpCam.start();

    document.getElementById('status').textContent = '● TRACKING';
    document.getElementById('g-sub').textContent = 'show your hand';
    document.getElementById('g-name').textContent = 'WAITING...';

  } catch (e) {
    document.getElementById('status').textContent = '● ERROR: ' + e.message;
    console.error(e);
  }
});


// ── RESIZE HANDLER ───────────────────────────────────────────────

window.addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  cam3.aspect = innerWidth / innerHeight;
  cam3.updateProjectionMatrix();
  resizeHC();
});
