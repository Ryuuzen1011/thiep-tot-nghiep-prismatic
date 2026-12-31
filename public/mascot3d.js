// Nhân vật 3D "Mochi" (three.js) cho toàn bộ thiệp: màn mở đầu, hậu trường (tuỳ biến), thẻ Backstage Pass,
// ảnh thumbnail các lựa chọn và ảnh thẻ tải về. Thay window.CharView của app.js; máy không có WebGL thì giữ bản 2D.
// Mochi dựng bằng khối cơ bản + toon shading + viền ngược kiểu anime, đọc đủ 6 nhóm trait trong character.js.
// Tuỳ chọn: INVITE.mascot3d.model = đường dẫn .glb để thay Mochi ở màn mở đầu bằng model riêng.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const Perf = window.Perf || { lite: false, low: false, gap: 12 };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cfg = Object.assign({ model: '', scale: 1, offsetY: 0, rotateY: 0 }, window.INVITE && window.INVITE.mascot3d);

// màu da theo character.js (chỉnh lại cho hợp toon shading)
const SKIN = { neon: 0x9cf55a, sky: 0x6fb8ff, ocean: 0x4a86ff, aqua: 0x4fd6ea, mint: 0x6fe8c6, white: 0xf1efff, yellow: 0xffd65a, coral: 0xff8fae, lilac: 0xb08cff };
const DEFAULT = { color: 'sky', hat: 'none', face: 'dot', outfit: 'tee', aura: 'none', item: 'none' };

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

let GRAD, OUTLINE;
function initShared() {
  GRAD = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  OUTLINE = new THREE.MeshBasicMaterial({ color: 0x1c1240, side: THREE.BackSide });
}

function canvasTex(draw, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let TEX;
function textures() {
  if (TEX) return TEX;
  const radial = (inner, outer) => canvasTex((g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TEX = {
    shadow: radial('rgba(10,4,32,.55)', 'rgba(10,4,32,0)'),
    glow: radial('rgba(255,255,255,.9)', 'rgba(255,255,255,0)'),
    star: canvasTex((g, s) => { g.translate(s / 2, s / 2); g.fillStyle = '#fff'; g.beginPath();
      for (let i = 0; i < 4; i++) { g.lineTo(0, -s * 0.48); g.quadraticCurveTo(0, 0, s * 0.48, 0); g.rotate(Math.PI / 2); } g.fill(); }),
    z: canvasTex((g, s) => { g.font = `900 ${s * 0.8}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a3ff3f'; g.fillText('z', s / 2, s / 2); }),
  };
  return TEX;
}

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffe6f6, 0x4a2a9a, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2.5, 4, 4); scene.add(key);
  const rc = new THREE.DirectionalLight(0x7fe9ff, 1.8); rc.position.set(-3.5, 2.5, -3); scene.add(rc);
  const rp = new THREE.DirectionalLight(0xff8ad8, 1.5); rp.position.set(3.5, 1.5, -3); scene.add(rp);
}
function makeCamera(aspect = 5 / 6) {
  const cam = new THREE.PerspectiveCamera(30, aspect, 0.1, 50);
  cam.position.set(0, 1.3, 7.6); cam.lookAt(0, 1.18, 0);
  return cam;
}

// ======================================================================
// Dựng Mochi theo trait
// ======================================================================
function buildMochi(input) {
  const c = { ...DEFAULT, ...input };
  const own = { geos: [], mats: [], texs: [] };
  const G = (g) => (own.geos.push(g), g);
  const toon = (color, extra = {}) => { const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra }); own.mats.push(m); return m; };
  const basic = (color, extra = {}) => { const m = new THREE.MeshBasicMaterial({ color, ...extra }); own.mats.push(m); return m; };
  const mesh = (geo, mat, outline = 0.055, parent) => {
    const m = new THREE.Mesh(G(geo), mat);
    if (outline) { const o = new THREE.Mesh(m.geometry, OUTLINE); o.scale.setScalar(1 + outline); m.add(o); }
    if (parent) parent.add(m);
    return m;
  };
  const sph = (r, w = 28, h = 18) => new THREE.SphereGeometry(r, w, h);
  const anim = []; // các hàm chạy mỗi khung hình: (t, s) => void

  const skinHex = SKIN[c.color] ?? SKIN.sky;
  const skinCol = new THREE.Color(skinHex);
  const SKINM = toon(skinHex), SKIND = toon(skinCol.clone().multiplyScalar(0.8).getHex()), PINK = toon(0xff9ccb);
  const INK = basic(0x1c1240), WHITE = basic(0xffffff), GOLD = toon(0xffcf5a);

  const root = new THREE.Group();
  const bodyG = new THREE.Group(); root.add(bodyG);

  // ---------- trang phục ----------
  const OUT = {
    gown: { body: 0x2c2370, sleeve: 0x2c2370 }, tee: { body: 0xf4f2ff, sleeve: 0xf4f2ff }, suit: { body: 0x2f5fd6, sleeve: 0x2f5fd6 },
    jester: { body: 0xffd84d, sleeve: 0x3fd0e6 }, hoodie: { body: 0x2a4a8a, sleeve: 0x2a4a8a },
  }[c.outfit] || { body: 0xf4f2ff, sleeve: 0xf4f2ff };
  const BODY = toon(OUT.body), SLEEVE = toon(OUT.sleeve);
  const front = (y) => 0.66 - 0.26 * (y - 0.04) / 0.92 + 0.015; // bán kính mặt trước thân tại độ cao y
  const onFront = (obj, y, z = 0) => { obj.position.set(obj.position.x, y, front(y) + z); obj.rotation.x = -0.275; bodyG.add(obj); return obj; };

  if (c.outfit === 'jester') {
    for (const [col, start] of [[0xffd84d, 0], [0x3fd0e6, Math.PI]]) {
      const half = mesh(new THREE.CylinderGeometry(0.4, 0.66, 0.92, 24, 1, false, start, Math.PI), toon(col), 0.03, bodyG); half.position.y = 0.5;
    }
  } else { const b = mesh(new THREE.CylinderGeometry(0.4, 0.66, 0.92, 40, 1), BODY, 0.035, bodyG); b.position.y = 0.5; }
  const hem = mesh(new THREE.SphereGeometry(0.66, 40, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), BODY, 0.03, bodyG); hem.position.y = 0.05; hem.scale.y = 0.18;

  switch (c.outfit) {
    case 'gown':
      for (const s of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(0.11, 0.86, 0.05), GOLD, 0.06); st.position.x = 0.17 * s; onFront(st, 0.52, -0.02); st.rotation.z = 0.3 * s; st.rotation.x = -0.42; }
      { const col = mesh(new THREE.ConeGeometry(0.16, 0.2, 3), toon(0xf4f0ff), 0, bodyG); col.position.set(0, 0.9, 0.36); col.rotation.set(Math.PI + 0.5, 0, 0); }
      break;
    case 'tee': {
      const st = new THREE.Mesh(G(starGeo(0.17, 0.075, 0.03)), toon(0x3b7bff)); onFront(st, 0.5);
      break;
    }
    case 'suit': {
      const shirt = new THREE.Mesh(G(new THREE.ConeGeometry(0.18, 0.5, 3)), toon(0xf4f2ff)); shirt.scale.z = 0.12; onFront(shirt, 0.72, -0.01); shirt.rotation.z = Math.PI;
      const tie = new THREE.Mesh(G(new THREE.ConeGeometry(0.055, 0.32, 4)), toon(0xe8445a)); onFront(tie, 0.66, 0.02); tie.rotation.z = Math.PI; tie.scale.z = 0.4;
      for (const y of [0.32, 0.2]) { const b = new THREE.Mesh(G(sph(0.025, 10, 8)), WHITE); onFront(b, y, 0.01); }
      break;
    }
    case 'jester':
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, p = mesh(new THREE.ConeGeometry(0.08, 0.2, 4), toon(i % 2 ? 0x2f80ff : 0xffd84d), 0.06, bodyG);
        p.position.set(Math.sin(a) * 0.4, 0.92, Math.cos(a) * 0.4); p.rotation.set(Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9);
      }
      for (const [x, col] of [[-0.14, 0xffd84d], [0.14, 0x3fd0e6]]) { const d = new THREE.Mesh(G(new THREE.OctahedronGeometry(0.07)), toon(col)); d.position.x = x; d.scale.z = 0.3; onFront(d, 0.42, 0.01); }
      break;
    case 'hoodie': {
      const hood = mesh(new THREE.TorusGeometry(0.42, 0.13, 12, 32), toon(0x1f3a70), 0.04, bodyG); hood.position.set(0, 0.98, -0.12); hood.rotation.x = Math.PI / 2 - 0.25;
      for (const s of [-1, 1]) { const d = new THREE.Mesh(G(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6)), WHITE); d.position.x = 0.09 * s; onFront(d, 0.74, 0.02); }
      const pocket = new THREE.Mesh(G(new THREE.BoxGeometry(0.46, 0.17, 0.04)), toon(0x1f3a70)); onFront(pocket, 0.3, 0);
      break;
    }
  }
  for (const s of [-1, 1]) { const f = mesh(sph(0.17), toon(0x2b1d5c), 0.06, bodyG); f.position.set(0.22 * s, 0.05, 0.22); f.scale.set(1, 0.55, 1.35); }

  // ---------- tay ----------
  const arms = [];
  const holdBoth = c.item === 'controller';
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.44 * s, 0.82, 0.05); bodyG.add(pivot);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.12, 0.26, 6, 16), c.outfit === 'jester' && s > 0 ? toon(0xffd84d) : SLEEVE, 0.05, pivot); sleeve.position.y = -0.2;
    const hand = mesh(sph(0.12), SKINM, 0.06, pivot); hand.position.y = -0.44;
    arms.push(pivot);
  }
  if (holdBoth) arms[0].rotation.x = -0.9;

  // ---------- phụ kiện ----------
  switch (c.item) {
    case 'diploma': {
      const d = new THREE.Group(); arms[0].add(d); d.position.set(0.02, -0.46, 0.12); d.rotation.set(0.2, 0, 1.1);
      mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 20), toon(0xfff4dc), 0.08, d);
      mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.09, 20), toon(0xe8445a), 0, d);
      break;
    }
    case 'bouquet': {
      const b = new THREE.Group(); arms[0].add(b); b.position.set(0.05, -0.5, 0.18); b.rotation.set(0.3, 0, 0.35);
      mesh(new THREE.ConeGeometry(0.16, 0.38, 20, 1, true), toon(0xf7f3ff, { side: THREE.DoubleSide }), 0.05, b).rotation.x = Math.PI;
      [[0xeb459e, -0.07, 0.24], [0xffd84d, 0.08, 0.23], [0xed4245, 0, 0.33]].forEach(([col, x, y]) => {
        const f = mesh(sph(0.085), toon(col), 0.06, b); f.position.set(x, y, 0.02);
        mesh(sph(0.03, 10, 8), WHITE, 0, f).position.set(-0.02, 0.03, 0.06);
      });
      break;
    }
    case 'balloon': {
      const bal = new THREE.Group(); root.add(bal); bal.position.set(0.95, 2.35, 0);
      const ball = mesh(sph(0.3, 32, 24), toon(0xeb459e), 0.04, bal); ball.scale.y = 1.15;
      mesh(sph(0.07, 12, 10), WHITE, 0, bal).position.set(-0.1, 0.14, 0.24);
      const knot = mesh(new THREE.ConeGeometry(0.05, 0.08, 10), toon(0xeb459e), 0, bal); knot.position.y = -0.36; knot.rotation.x = Math.PI;
      const pts = []; for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(0, 0, 0));
      const strGeo = G(new THREE.BufferGeometry().setFromPoints(pts));
      const str = new THREE.Line(strGeo, new THREE.LineBasicMaterial({ color: 0xf2f3f5 })); own.mats.push(str.material); root.add(str);
      const handW = new THREE.Vector3();
      anim.push((t) => {
        bal.position.set(0.95 + Math.sin(t * 1.3) * 0.05, 2.35 + Math.sin(t * 1.7) * 0.06, 0); bal.rotation.z = Math.sin(t * 1.3) * 0.08;
        arms[1].children[1].getWorldPosition(handW); root.worldToLocal(handW);
        const top = new THREE.Vector3(bal.position.x, bal.position.y - 0.4, 0), p = strGeo.attributes.position;
        for (let i = 0; i <= 12; i++) { const k = i / 12; p.setXYZ(i, handW.x + (top.x - handW.x) * k + Math.sin(k * Math.PI) * 0.06, handW.y + (top.y - handW.y) * k, handW.z * (1 - k)); }
        p.needsUpdate = true;
      });
      break;
    }
    case 'controller': {
      const pad = new THREE.Group(); pad.position.set(0, 0.56, 0.72); bodyG.add(pad); pad.rotation.x = -0.4;
      mesh(new THREE.CapsuleGeometry(0.12, 0.3, 6, 16), toon(0x2b2d31), 0.05, pad).rotation.z = Math.PI / 2;
      const dp = toon(0xf2f3f5);
      mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), dp, 0, pad).position.set(-0.15, 0, 0.11);
      mesh(new THREE.BoxGeometry(0.03, 0.1, 0.03), dp, 0, pad).position.set(-0.15, 0, 0.11);
      mesh(sph(0.025, 10, 8), toon(0x57f287), 0, pad).position.set(0.13, 0.03, 0.11);
      mesh(sph(0.025, 10, 8), toon(0xed4245), 0, pad).position.set(0.18, -0.02, 0.11);
      break;
    }
  }

  // ---------- đầu ----------
  const head = new THREE.Group(); head.position.y = 1.42; root.add(head);
  mesh(sph(0.66, 48, 32), SKINM, 0.045, head).scale.set(1.1, 0.94, 1);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.22, 0.42, 28), SKINM, 0.06, head); ear.position.set(0.44 * s, 0.56, -0.02); ear.rotation.z = -0.42 * s;
    const inner = mesh(new THREE.ConeGeometry(0.12, 0.26, 20), PINK, 0, head); inner.position.set(0.43 * s, 0.53, 0.1); inner.rotation.set(0.15, 0, -0.42 * s);
  }
  const tuft = mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 20, Math.PI * 1.3), SKIND, 0, head); tuft.position.set(0.05, 0.66, 0.05); tuft.rotation.z = 0.3;
  tuft.visible = c.hat === 'none' || c.hat === 'halo';
  anim.push((t) => { tuft.rotation.z = 0.3 + Math.sin(t * 3) * 0.12; });

  // ---------- mặt ----------
  const face = new THREE.Group(); face.position.z = 0.6; head.add(face);
  const flat = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 0.35, p = face) => { const m = new THREE.Mesh(G(geo), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m; };
  const IRIS = basic(0x6f7bff), CYAN = basic(0x7fe9ff), TONGUE = basic(0xff6f91), BLUSH = basic(0xff7aa8, { transparent: true, opacity: 0.55, depthWrite: false });
  const sets = {};
  const set = (name) => (sets[name] = sets[name] || (() => { const g = new THREE.Group(); face.add(g); return g; })());
  const blinkers = [];
  for (const s of [-1, 1]) {
    const x = 0.24 * s, y = 0.02;
    // mắt thường (có chớp)
    const e = new THREE.Group(); e.position.set(x, y, 0); set('normal').add(e); blinkers.push(e);
    flat(sph(0.13), INK, 0, 0, 0, 0.82, 1.08, 0.35, e); flat(sph(0.085), IRIS, 0, -0.04, 0.03, 0.9, 0.75, 0.3, e);
    flat(sph(0.05), CYAN, 0, -0.07, 0.045, 1, 0.6, 0.25, e); flat(sph(0.04), WHITE, -0.04, 0.055, 0.06, 1, 1, 0.4, e); flat(sph(0.018), WHITE, 0.035, -0.05, 0.065, 1, 1, 0.4, e);
    const up = flat(new THREE.TorusGeometry(0.085, 0.022, 8, 20, Math.PI), INK, x, y - 0.02, 0.045, 1, 1, 1, set('happy'));
    const down = flat(new THREE.TorusGeometry(0.08, 0.022, 8, 20, Math.PI), INK, x, y + 0.03, 0.045, 1, 1, 1, set('down')); down.rotation.z = Math.PI;
    flat(starGeo(0.11, 0.05, 0.03), toon(0xffd36b), x, y, 0.03, 1, 1, 1, set('star'));
    flat(heartGeo(0.1), basic(0xff4f8b), x, y - 0.03, 0.03, 1, 1, 1, set('love'));
    const big = new THREE.Group(); big.position.set(x, y, 0); set('surprised').add(big);
    flat(sph(0.12), INK, 0, 0, 0, 1, 1, 0.35, big); flat(sph(0.045), WHITE, -0.035, 0.04, 0.05, 1, 1, 0.4, big);
    flat(spiralGeo(0.095, 2.2), INK, x, y, 0.055, s, 1, 0.8, set('dizzy'));
    // mắt cười tít "> <": mũi nhọn hướng vào giữa mặt
    for (const d of [1, -1]) { const ch = flat(new THREE.CapsuleGeometry(0.019, 0.12, 4, 10), INK, x, y + 0.03 * d, 0.055, 1, 1, 0.8, set('laugh')); ch.rotation.z = Math.atan2(-s * 0.11, 0.06 * d); }
    // kính râm
    flat(new THREE.CapsuleGeometry(0.105, 0.11, 6, 18), basic(0x161229), x, y, 0.06, 1, 1, 0.35, set('cool')).rotation.z = Math.PI / 2;
    const shine = flat(new THREE.CapsuleGeometry(0.014, 0.08, 4, 8), basic(0xffffff, { transparent: true, opacity: 0.65 }), x - 0.05, y + 0.03, 0.105, 1, 1, 0.3, set('cool')); shine.rotation.z = -0.6;
    // mắt nháy: mắt trái thường, mắt phải cong
    if (s < 0) { const w = e.clone(); set('wink').add(w); blinkers.push(w); } else flat(new THREE.TorusGeometry(0.085, 0.022, 8, 20, Math.PI), INK, x, y - 0.02, 0.045, 1, 1, 1, set('wink'));
    flat(sph(0.1), BLUSH, 0.4 * s, -0.16, -0.05, 1, 0.55, 0.3, set('blush'));
    flat(sph(0.13), BLUSH, 0.38 * s, -0.15, -0.04, 1.2, 0.6, 0.3, set('blushBig'));
  }
  flat(new THREE.BoxGeometry(0.16, 0.035, 0.03), basic(0x161229), 0, 0.05, 0.085, 1, 1, 1, set('cool'));
  const zs = [];
  for (let i = 0; i < 2; i++) { const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures().z, transparent: true, depthWrite: false })); own.mats.push(z.material); z.scale.setScalar(0.18 - i * 0.05); z.position.set(0.55 + i * 0.12, 0.45 + i * 0.16, 0.1); head.add(z); zs.push(z); }
  const mouths = {
    smile: flat(new THREE.TorusGeometry(0.06, 0.016, 8, 20, Math.PI), INK, 0, -0.14, 0.05, 1, 1, 1),
    open: mouthOpen(), big: mouthLaugh(),
    small: flat(sph(0.042), INK, 0, -0.17, 0.045, 1, 1.25, 0.3),
  };
  // miệng há tròn, có lưỡi
  function mouthOpen() {
    const g = new THREE.Group(); g.position.set(0, -0.19, 0.045); face.add(g);
    flat(sph(0.075), INK, 0, 0, 0, 1, 1.15, 0.3, g); flat(sph(0.05), TONGUE, 0, -0.035, 0.012, 1, 0.75, 0.3, g);
    return g;
  }
  // miệng cười lớn: nửa hình tròn, có răng và lưỡi
  function mouthLaugh() {
    const g = new THREE.Group(); g.position.set(0, -0.12, 0.06); g.rotation.x = 0.22; face.add(g);
    flat(smileGeo(0.135, 0.18), INK, 0, 0, 0, 1, 1, 1, g);
    flat(smileGeo(0.075, 0.075), TONGUE, 0, -0.1, 0.006, 1, 0.85, 1, g).rotation.z = Math.PI;
    flat(new THREE.CapsuleGeometry(0.016, 0.17, 4, 10), WHITE, 0, -0.022, 0.02, 1, 1, 0.5, g).rotation.z = Math.PI / 2;
    return g;
  }
  mouths.smile.rotation.z = Math.PI;
  const FACES = {
    dot: ['normal', 'smile'], happy: ['happy', 'smile'], wink: ['wink', 'smile'], star: ['star', 'open'], laugh: ['laugh', 'big'],
    love: ['love', 'smile', 'blushBig'], surprised: ['surprised', 'small'], cool: ['cool', 'smile'], sleepy: ['down', 'small'],
    dizzy: ['dizzy', 'open'], shy: ['down', 'smile', 'blushBig'],
  };
  let curFace = '';
  function setFace(type) {
    const f = FACES[type] ? type : 'dot';
    if (f === curFace) return; curFace = f;
    const [eye, mouth, cheek = 'blush'] = FACES[f];
    for (const [k, g] of Object.entries(sets)) g.visible = k === eye || k === cheek;
    for (const [k, m] of Object.entries(mouths)) m.visible = k === mouth;
    zs.forEach((z) => (z.visible = f === 'sleepy'));
  }
  setFace(c.face);
  anim.push((t) => zs.forEach((z, i) => { if (z.visible) { const p = (t * 0.6 + i * 0.5) % 1; z.material.opacity = Math.sin(p * Math.PI); z.position.y = 0.45 + i * 0.16 + p * 0.15; } }));

  // ---------- mũ ----------
  switch (c.hat) {
    case 'grad': {
      const cap = new THREE.Group(); cap.position.set(0, 0.5, 0); cap.rotation.set(-0.12, 0, -0.08); head.add(cap);
      mesh(new THREE.CylinderGeometry(0.4, 0.43, 0.2, 32), toon(0x1b1638), 0.04, cap);
      const board = mesh(new THREE.BoxGeometry(1.02, 0.06, 1.02), toon(0x241d4a), 0.03, cap); board.position.y = 0.13; board.rotation.y = Math.PI / 4;
      mesh(sph(0.05, 16, 12), GOLD, 0, cap).position.y = 0.17;
      const cord = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.7, 6), GOLD, 0, cap); cord.position.set(0.25, 0.17, 0.25); cord.rotation.set(Math.PI / 2, 0, -Math.PI / 4);
      const hang = new THREE.Group(); hang.position.set(0.5, 0.17, 0.5); cap.add(hang);
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 6), GOLD, 0, hang).position.y = -0.18;
      mesh(new THREE.ConeGeometry(0.06, 0.16, 12), GOLD, 0, hang).position.y = -0.4;
      anim.push((t, s) => { hang.rotation.z = Math.sin(t * 2.6) * 0.25 + s.lookX * 0.2; hang.rotation.x = Math.cos(t * 2.1) * 0.15; });
      break;
    }
    case 'crown': {
      const cr = new THREE.Group(); cr.position.y = 0.55; head.add(cr);
      const CG = toon(0xffcf3d, { emissive: 0x4a3000, emissiveIntensity: 0.25 });
      mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.14, 32, 1, true), toon(0xffcf3d, { side: THREE.DoubleSide }), 0.04, cr);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2, sp = mesh(new THREE.ConeGeometry(0.07, 0.22, 12), CG, 0.06, cr); sp.position.set(Math.cos(a) * 0.33, 0.16, Math.sin(a) * 0.33); }
      [[0xed4245, 0], [0x4fd1e8, -0.22], [0x57f287, 0.22]].forEach(([col, x]) => { const g = mesh(sph(0.045, 12, 10), toon(col), 0, cr); g.position.set(x, 0, Math.sqrt(0.36 * 0.36 - x * x) + 0.01); });
      break;
    }
    case 'halo': {
      const h = mesh(new THREE.TorusGeometry(0.34, 0.04, 10, 40), basic(0xffe07a), 0, head); h.rotation.x = Math.PI / 2 - 0.2;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures().glow, color: 0xffe07a, transparent: true, opacity: 0.5, depthWrite: false })); own.mats.push(glow.material); glow.scale.set(1.1, 0.5, 1); h.add(glow);
      anim.push((t) => { h.position.y = 0.95 + Math.sin(t * 2) * 0.05; });
      break;
    }
    case 'beanie': {
      const b = new THREE.Group(); head.add(b);
      const dome = mesh(new THREE.SphereGeometry(0.7, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2.3), toon(0x2f80ff), 0.04, b); dome.scale.set(1.08, 0.92, 1.03); dome.position.y = 0.02;
      const band = mesh(new THREE.TorusGeometry(0.66, 0.08, 10, 40), toon(0x1a5fd6), 0.03, b); band.rotation.x = Math.PI / 2; band.scale.set(1.1, 1.02, 1); band.position.y = 0.2;
      mesh(sph(0.13), toon(0xf2f3f5), 0.05, b).position.y = 0.7;
      break;
    }
    case 'catears': {
      const band = mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 40, Math.PI), toon(0xff8ad8), 0, head); band.position.set(0, 0.06, 0.08); band.rotation.x = -0.25;
      for (const s of [-1, 1]) {
        const e = mesh(new THREE.ConeGeometry(0.17, 0.34, 4), toon(0xfff1fa), 0.06, head); e.position.set(0.27 * s, 0.72, 0.12); e.rotation.set(-0.1, Math.PI / 4, -0.25 * s);
        const i = mesh(new THREE.ConeGeometry(0.09, 0.2, 4), PINK, 0, head); i.position.set(0.27 * s, 0.7, 0.2); i.rotation.set(-0.1, Math.PI / 4, -0.25 * s);
      }
      break;
    }
  }

  // ---------- aura ----------
  switch (c.aura) {
    case 'glow': {
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures().glow, color: skinCol.clone().lerp(new THREE.Color(0xffffff), 0.4), transparent: true, opacity: 0.7, depthWrite: false }));
      own.mats.push(g.material); g.position.set(0, 1.2, -0.8); g.scale.setScalar(3.4); root.add(g);
      anim.push((t) => { const k = 1 + Math.sin(t * 2) * 0.06; g.scale.setScalar(3.4 * k); g.material.opacity = 0.55 + Math.sin(t * 2) * 0.15; });
      break;
    }
    case 'sparkle': {
      const pts = [[-1.05, 2.1, 1], [1.05, 2.25, 0.8], [-1.2, 0.9, 0.7], [1.15, 1.0, 1], [-0.6, 2.6, 0.6], [0.75, 0.25, 0.7], [-0.85, 0.15, 0.9]];
      pts.forEach(([x, y, s], i) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures().star, color: 0xffd84d, transparent: true, depthWrite: false }));
        own.mats.push(sp.material); sp.position.set(x, y, 0.2); root.add(sp);
        anim.push((t) => { const k = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.3); sp.scale.setScalar(0.28 * s * (0.4 + k * 0.6)); sp.material.opacity = 0.35 + k * 0.65; });
      });
      break;
    }
    case 'rainbow': {
      [0xed4245, 0xfea75c, 0xfee75c, 0x57f287, 0x4fd1e8, 0xb9a6ff].forEach((col, i) => {
        const r = mesh(new THREE.TorusGeometry(1.42 - i * 0.1, 0.045, 8, 64), basic(col, { transparent: true, opacity: 0.8 }), 0, root);
        r.position.set(0, 1.25, -0.9);
      });
      break;
    }
    case 'fire': {
      [[-1.0, 1.15], [1.0, 1.15], [-0.62, 0.8], [0.62, 0.8]].forEach(([x, s], i) => {
        const fl = new THREE.Group(); fl.position.set(x, 0, -0.1); fl.scale.setScalar(s); root.add(fl);
        const o = mesh(new THREE.ConeGeometry(0.2, 0.6, 16), toon(0xff7a2f, { emissive: 0xff4a00, emissiveIntensity: 0.4 }), 0, fl); o.position.y = 0.3;
        const y = mesh(new THREE.ConeGeometry(0.11, 0.34, 12), basic(0xffd84d), 0, fl); y.position.set(0, 0.2, 0.08);
        anim.push((t) => { fl.scale.set(s * (1 + Math.sin(t * 13 + i) * 0.06), s * (1 + Math.sin(t * 17 + i * 2) * 0.12), s); });
      });
      break;
    }
  }

  // ---------- chuyển động mỗi khung hình ----------
  function update(t, s) {
    const breathe = Math.sin(t * 2.2);
    root.position.y = breathe * 0.025;
    bodyG.scale.set(1 + breathe * 0.012, 1 - breathe * 0.012, 1 + breathe * 0.012);
    head.rotation.y = s.lookX * 0.45;
    head.rotation.x = s.lookY * 0.25 + Math.sin(t * 1.1) * 0.02;
    head.rotation.z = Math.sin(t * 1.4) * 0.04 - s.lookX * 0.06;
    for (const b of blinkers) b.scale.y = s.blink;
    arms[0].rotation.z = holdBoth ? 0.55 : -0.35 - Math.sin(t * 2.2) * 0.03;
    if (s.wave) { arms[1].rotation.z = 2.5 + s.wave * 0.35; arms[1].rotation.x = -0.3; }
    else { arms[1].rotation.z = holdBoth ? -0.55 : c.item === 'balloon' ? 0.9 : 0.35 + Math.sin(t * 2.2) * 0.03; arms[1].rotation.x = holdBoth ? -0.9 : 0; }
    for (const f of anim) f(t, s);
  }
  update(0, { lookX: 0, lookY: 0, blink: 1, wave: 0, beat: 0 });

  function dispose() {
    own.geos.forEach((g) => g.dispose()); own.mats.forEach((m) => m.dispose());
  }
  return { root, setFace, baseFace: c.face, update, dispose };
}

function starGeo(R, r, depth = 0.03) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rad, -Math.sin(a) * rad) : s.moveTo(Math.cos(a) * rad, -Math.sin(a) * rad); }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
}
// miệng cười: cạnh trên phẳng, đáy cong (rộng 2a, sâu b)
function smileGeo(a, b) {
  const s = new THREE.Shape(); s.moveTo(-a, 0); s.lineTo(a, 0); s.bezierCurveTo(a, -b * 0.8, a * 0.55, -b, 0, -b); s.bezierCurveTo(-a * 0.55, -b, -a, -b * 0.8, -a, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
}
// mắt chóng mặt: đường xoắn ốc
function spiralGeo(R, turns) {
  const pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * turns * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R * k, Math.sin(a) * R * k, 0)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6);
}
function heartGeo(k) {
  const s = new THREE.Shape();
  s.moveTo(0, -k); s.bezierCurveTo(-k * 1.6, -k * 0.1, -k * 0.9, k * 1.1, 0, k * 0.45); s.bezierCurveTo(k * 0.9, k * 1.1, k * 1.6, -k * 0.1, 0, -k);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
}
const charKey = (ch) => JSON.stringify({ ...DEFAULT, ...ch });

// ======================================================================
// Viewer: một khung 3D tương tác gắn vào phần tử trên trang
// ======================================================================
const REACT = [
  { move: 'jump', face: 'happy', fx: 'note', say: ['Hihi, nhột quá!', 'Chạm nữa đi!'] },
  { move: 'spin', face: 'star', fx: 'sparkle', say: ['Tốt nghiệp rồi nha ✨', 'Ngầu chưa?'] },
  { move: 'wave', face: 'happy', fx: 'heart', say: ['Nhớ đến dự nha!', 'Hẹn gặp bạn ở lễ tốt nghiệp!'] },
  { move: 'squish', face: 'love', fx: 'heart', say: ['Cảm ơn bạn đã đến! 💖', 'Thương bạn nhiều!'] },
  { move: 'shake', face: 'surprised', fx: 'star', say: ['Ơ! Bất ngờ chưa?', 'Hả? Gì đó?'] },
  { move: 'squish', face: 'shy', fx: 'heart', say: ['Đừng chọc mình mà >///<', 'Ngại quá à…'] },
  { move: 'jump', face: 'laugh', fx: 'note', say: ['Hahaha!', 'Vui quá đi!'] },
];
const DIZZY = { move: 'wobble', face: 'dizzy', fx: 'star', say: ['Chóng mặt quá… 😵', 'Từ từ thôi mà!'] };
const DUR = { jump: 0.8, spin: 0.9, wave: 1.3, squish: 0.7, shake: 0.6, wobble: 1.6 };
const PARTS = { heart: ['♥', '❤'], note: ['♪', '♫', '♬'], star: ['★', '✦'], sparkle: ['✦', '✧', '★'] };
const COLS = ['#ff4f8b', '#ff8ad8', '#7fe9ff', '#c9b6ff', '#ffd36b'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const easeInOut = (p) => (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const now = () => performance.now() / 1000;

class Viewer {
  constructor(host) {
    this.host = host;
    const r = this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    const sharp = () => Math.min(devicePixelRatio || 1, [2, 1.5, 1.25, 1][Perf.drops || 0]);   // nét hết cỡ, chỉ giảm khi đo thấy giật
    r.setPixelRatio(sharp());
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.domElement.setAttribute('aria-hidden', 'true');
    this.scene = new THREE.Scene(); addLights(this.scene);
    this.camera = makeCamera();
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: textures().shadow, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; this.scene.add(sh); this.shadow = sh;
    this.stage = new THREE.Group(); this.scene.add(this.stage);
    this.state = { lookX: 0, lookY: 0, tx: 0, ty: 0, nextLook: 0, blink: 1, wave: 0, beat: 0 };
    this.order = shuffle(REACT.slice()); this.oi = 0; this.taps = []; this.dizzyUntil = 0; this.faceUntil = 0;
    this.nextBlink = 2; this.blinkT = -1; this.lastT = 0; this.raf = 0;

    host.innerHTML = '';
    host.appendChild(r.domElement);
    host.classList.add('is-3d');
    document.documentElement.classList.add('has-3d');   // có bản 3D thì mới hiện dòng "kéo để xoay"
    host.removeAttribute('data-mascot');
    host.setAttribute('data-mascot3d', '');
    host.setAttribute('role', 'button'); host.setAttribute('tabindex', '0');
    host.setAttribute('aria-label', 'Chạm vào nhân vật để xem biểu cảm, kéo ngang hoặc dùng phím mũi tên trái phải để xoay');
    new ResizeObserver(() => this.resize()).observe(host);
    this.enableTurn(host);
    host.addEventListener('click', (e) => { if (this.turned) { this.turned = false; return; } const b = host.getBoundingClientRect(), z = host.currentCSSZoom || 1; this.react((e.clientX ? e.clientX - b.left : b.width / 2) / z, (e.clientY ? e.clientY - b.top : b.height * 0.4) / z); });
    host.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (window.Hints) window.Hints.done('mascot-turn'); this.yawV = e.key === 'ArrowLeft' ? -3 : 3; this.yawIdle = 0; this.wake(); return; } if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); this.react(host.clientWidth / 2, host.clientHeight * 0.4); });
    const screen = host.closest('.screen');
    if (screen) new MutationObserver(() => this.wake()).observe(screen, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => this.wake());
    // perf.js hạ mức hiệu ứng khi máy bị giật -> giảm độ phân giải khung 3D
    addEventListener('perfchange', () => { r.setPixelRatio(sharp()); this.resize(); });
    addEventListener('fitchange', () => this.resize());
    Viewer.all.push(this);
    this.resize();
  }
  // Kéo ngang (chuột / ngón tay) để xoay nhân vật 360 độ: thả ra còn đà một chút rồi tự quay về hướng ban đầu.
  // Kéo dọc trên điện thoại vẫn là cuộn trang (touch-action: pan-y trong style.css).
  enableTurn(host) {
    this.yaw = 0; this.yawV = 0; this.yawIdle = 0; this.drag = null; this.turned = false;
    host.addEventListener('pointerdown', (e) => {
      if (e.button || !e.isPrimary) return;
      this.turned = false;
      this.drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: e.timeStamp, on: false };
      try { host.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ }
    });
    host.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      if (!d.on) {
        if (Math.abs(e.clientX - d.x0) < 7) return;      // nhích nhẹ vẫn tính là chạm
        d.on = true; d.x = e.clientX; d.t = e.timeStamp; this.yawV = 0; this.turned = true;
        host.classList.add('turning');
        if (window.Hints) window.Hints.done('mascot-turn');
        if (window.SFX) window.SFX.play('grab');
        return;
      }
      const a = (e.clientX - d.x) * 0.0125, dt = Math.max(e.timeStamp - d.t, 1) / 1000;
      this.yaw += a;
      this.yawV = THREE.MathUtils.clamp(this.yawV * 0.5 + (a / dt) * 0.5, -12, 12);
      d.x = e.clientX; d.t = e.timeStamp; this.wake();
    });
    const drop = (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      if (e.timeStamp - d.t > 120) this.yawV = 0;          // giữ yên rồi mới thả: không có đà
      this.drag = null; this.yawIdle = 0;
      host.classList.remove('turning');
      if (e.type === 'pointercancel') this.turned = false;  // trình duyệt chuyển sang cuộn trang: không có click theo sau
    };
    host.addEventListener('pointerup', drop); host.addEventListener('pointercancel', drop);
  }
  turn(dt) {
    if (this.drag && this.drag.on) return;
    this.yaw += this.yawV * dt; this.yawV *= Math.exp(-dt * 3);
    if (Math.abs(this.yawV) > 0.6) { this.yawIdle = 0; return; }
    this.yawIdle += dt;
    const T = Math.PI * 2; this.yaw -= Math.round(this.yaw / T) * T;   // về theo đường ngắn nhất
    if (this.yawIdle > 0.6) { this.yawV = 0; this.yaw *= Math.exp(-dt * 5 * Math.min(1, (this.yawIdle - 0.6) / 0.5)); }   // dừng 0,6 giây rồi quay về, nhanh dần cho êm
  }
  resize() {
    const z = this.host.currentCSSZoom || window.FitZoom || 1, w = Math.round(this.host.clientWidth * z), h = Math.round(this.host.clientHeight * z); // fit.js phóng màn hình: vẽ đúng số điểm ảnh thật
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.wake();
  }
  set(ch) {
    const key = charKey(ch);
    if (key === this.key) return;
    this.key = key;
    if (this.model) { this.stage.remove(this.model.root); this.model.dispose(); }
    this.model = buildMochi(ch);
    if (!this.custom) this.stage.add(this.model.root);
    this.wake();
  }
  useCustom(url) {
    new GLTFLoader().load(url, (gltf) => {
      const obj = gltf.scene, box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
      obj.scale.setScalar((2.15 / Math.max(size.y, size.x * 0.9, 1e-4)) * (Number(cfg.scale) || 1));
      box.setFromObject(obj); const ctr = box.getCenter(new THREE.Vector3());
      obj.position.set(-ctr.x, -box.min.y + (Number(cfg.offsetY) || 0), -ctr.z);
      const wrap = new THREE.Group(); wrap.add(obj); wrap.rotation.y = THREE.MathUtils.degToRad(Number(cfg.rotateY) || 0);
      this.custom = wrap; if (this.model) this.stage.remove(this.model.root); this.stage.add(wrap);
      if (gltf.animations.length) {
        this.mixer = new THREE.AnimationMixer(obj);
        this.mixer.clipAction(gltf.animations.find((a) => /idle|stand|breath/i.test(a.name)) || gltf.animations[0]).play();
      }
      this.host.dataset.model = 'custom'; this.wake();
    }, undefined, () => {});
  }
  react(x, y) {
    const t = now();
    this.taps = this.taps.filter((v) => t - v < 2.5).concat(t);
    let r;
    if (this.taps.length >= 5 || t < this.dizzyUntil) { r = DIZZY; this.taps = []; this.dizzyUntil = t + 2.4; }
    else { r = this.order[this.oi++ % this.order.length]; if (this.oi % this.order.length === 0) shuffle(this.order); }
    if (window.SFX) window.SFX.play('m:' + r.face);
    this.yawV = 0; this.yawIdle = 9;                       // đang quay lưng mà được chạm thì quay mặt lại
    this.action = { move: reduce ? 'none' : r.move, t0: t, dur: DUR[r.move] || 0.8 };
    if (this.model) this.model.setFace(r.face);
    this.faceUntil = t + (r === DIZZY ? 2.4 : 1.7);
    if (!reduce) this.burst(r.fx, x, y);
    this.say(pick(r.say));
    if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
    if (window.Hints) window.Hints.done('mascot-tap');
    this.wake();
  }
  say(text) {
    let b = this.bubble;
    if (!b || !b.isConnected) { b = this.bubble = document.createElement('div'); b.className = 'mfx-bubble'; b.setAttribute('aria-live', 'polite'); this.host.appendChild(b); }
    b.textContent = text; b.classList.add('show');
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 1900);
  }
  burst(kind, x, y) {
    for (let k = 0; k < 9; k++) {
      const s = document.createElement('span');
      s.className = 'mfx-p'; s.textContent = pick(PARTS[kind]); s.style.color = pick(COLS);
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.fontSize = (14 + Math.random() * 14) + 'px';
      this.host.appendChild(s);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, d = 60 + Math.random() * 70, dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6}px)) scale(1.15)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 30}px)) scale(.8)`, opacity: 0 }],
      { duration: 1000 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }
  aim(cx, cy) {
    if (!this.visible()) return;
    const b = this.host.getBoundingClientRect(), s = this.state;
    if (this.drag && this.drag.on) { s.tx = s.ty = 0; return; }   // đang xoay thì nhìn thẳng
    s.tx = THREE.MathUtils.clamp((cx - (b.left + b.width / 2)) / 320, -1, 1);
    s.ty = THREE.MathUtils.clamp((cy - (b.top + b.height * 0.35)) / 380, -1, 1);
    s.nextLook = now() + 1.5; this.wake();                       // hết theo chuột / ngón tay 1,5 giây thì tự ngó tiếp
  }
  visible() { return !document.hidden && this.host.isConnected && this.host.offsetParent !== null; }
  wake() { if (!this.raf && this.visible()) { this.lastT = 0; this.raf = requestAnimationFrame((ts) => this.frame(ts)); } }
  frame(ts) {
    this.raf = 0;
    if (!this.visible()) return;
    this.raf = requestAnimationFrame((x) => this.frame(x));
    if (this.lastFrame && ts - this.lastFrame < Perf.gap) return; // nhịp vẽ chung, xem perf.js
    this.lastFrame = ts;
    const t = now(), dt = this.lastT ? Math.min(t - this.lastT, 0.1) : 0; this.lastT = t;
    const s = this.state, st = this.stage;
    const sb = window.StageBeat || {};
    s.beat = sb.live ? Math.max(sb.kick || 0, (s.beat || 0) - dt * 4) : 0; // nhún theo từng nhịp trống
    if (t > s.nextLook) {                                          // tự ngó quanh: 0,8–2 giây đổi hướng một lần
      if (s.tx && Math.random() < 0.3) s.tx = s.ty = 0;           // thỉnh thoảng nhìn thẳng vào khách, không hai lần liền
      else { const side = s.tx > 0 ? -1 : s.tx < 0 ? 1 : Math.random() < 0.5 ? -1 : 1; s.tx = side * (0.25 + Math.random() * 0.55); s.ty = (Math.random() - 0.5) * 0.7; }
      s.nextLook = t + 0.8 + Math.random() * 1.2;
    }
    s.lookX += (s.tx - s.lookX) * Math.min(1, dt * 6); s.lookY += (s.ty - s.lookY) * Math.min(1, dt * 6);
    st.position.set(0, 0, 0); st.rotation.set(0, 0, 0); st.scale.set(1 + s.beat * 0.05, 1 - s.beat * 0.07, 1 + s.beat * 0.05); s.wave = 0;
    const a = this.action;
    if (a) {
      const p = (t - a.t0) / a.dur;
      if (p >= 1) this.action = null;
      else {
        const e = Math.sin(p * Math.PI), q = Math.sin(p * Math.PI * 2);
        switch (a.move) {
          case 'jump': st.position.y = e * 0.75; st.scale.set(1 + (p < .15 ? .12 : 0) - e * .05, 1 - (p < .15 ? .14 : 0) + e * .06, 1); break;
          case 'spin': st.rotation.y = easeInOut(p) * Math.PI * 2; st.position.y = e * 0.2; break;
          case 'wave': s.wave = Math.sin(p * Math.PI * 6) * (1 - p * 0.3); break;
          case 'squish': st.scale.set(1 + q * .14, 1 - q * .14, 1 + q * .1); break;
          case 'shake': st.position.x = Math.sin(p * Math.PI * 8) * .12 * (1 - p); st.rotation.z = Math.sin(p * Math.PI * 8) * .08 * (1 - p); break;
          case 'wobble': st.rotation.z = Math.sin(p * Math.PI * 5) * .22 * (1 - p * .6); st.rotation.y = Math.sin(p * Math.PI * 3) * .4; break;
        }
      }
    }
    this.turn(dt); st.rotation.y += this.yaw;
    if (this.faceUntil && t > this.faceUntil) { this.faceUntil = 0; this.model && this.model.setFace(this.model.baseFace); }
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) { this.blinkT = 0; this.nextBlink = 2.5 + Math.random() * 3; }
    s.blink = 1;
    if (this.blinkT >= 0) { this.blinkT += dt; const b = this.blinkT; s.blink = b < 0.07 ? 1 - b / 0.07 * 0.9 : b < 0.16 ? 0.1 + (b - 0.07) / 0.09 * 0.9 : 1; if (b >= 0.16) this.blinkT = -1; }
    if (this.custom) { this.custom.rotation.y = THREE.MathUtils.degToRad(Number(cfg.rotateY) || 0) + s.lookX * 0.35; if (!this.mixer) this.custom.position.y = Math.sin(t * 2.2) * 0.03; }
    else if (this.model) this.model.update(t, s);
    if (this.mixer) this.mixer.update(dt);
    this.shadow.scale.setScalar(1 - st.position.y * 0.45);
    this.renderer.render(this.scene, this.camera);
  }
}
Viewer.all = [];

// ======================================================================
// Ảnh tĩnh (thumbnail các lựa chọn, ảnh thẻ tải về): một renderer ẩn dùng chung
// ======================================================================
let snap = null;
const thumbCache = new Map();
function snapshot(ch, w, h) {
  if (!snap) {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.setPixelRatio(1);
    const scene = new THREE.Scene(); addLights(scene);
    snap = { r, scene, cam: makeCamera() };
  }
  const { r, scene, cam } = snap;
  r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const m = buildMochi(ch); scene.add(m.root);
  r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  scene.remove(m.root); m.dispose();
  return url;
}
const thumbQueue = new Map(); let thumbBusy = false;
function queueThumb(key, ch) {
  if (!thumbQueue.has(key)) thumbQueue.set(key, ch);
  if (!thumbBusy) { thumbBusy = true; requestAnimationFrame(nextThumb); }
}
function nextThumb() {
  const it = thumbQueue.entries().next();
  if (it.done) { thumbBusy = false; return; }
  const [key, ch] = it.value; thumbQueue.delete(key);
  const url = snapshot(ch, Perf.lite ? 128 : 160, Perf.lite ? 154 : 192);
  thumbCache.set(key, url);
  const sel = `img.char3d-thumb[data-k="${CSS.escape(encodeURIComponent(key))}"]`;
  document.querySelectorAll(sel).forEach((img) => { img.src = url; img.classList.remove('loading'); img.removeAttribute('data-k'); });
  requestAnimationFrame(nextThumb);
}

// ======================================================================
// Kết nối với app.js
// ======================================================================
function boot() {
  initShared();
  const viewers = new WeakMap();
  window.CharView = {
    show(el, ch, opts = {}) {
      let v = viewers.get(el);
      if (!v) { v = new Viewer(el); viewers.set(el, v); if (opts.intro && cfg.model) v.useCustom(cfg.model); }
      v.set(ch);
    },
    // ảnh đã có thì dùng ngay; chưa có thì trả ô chờ và tạo dần từng ảnh một (mỗi khung hình một ảnh) để không khựng trang
    thumb: (ch) => {
      const key = charKey(ch), url = thumbCache.get(key);
      if (url) return `<img class="char3d-thumb" alt="" draggable="false" src="${url}">`;
      queueThumb(key, ch);
      return `<img class="char3d-thumb loading" alt="" draggable="false" data-k="${encodeURIComponent(key)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`;
    },
    image: (ch, w, h) => snapshot(ch, w, h),
  };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') Viewer.all.forEach((v) => v.aim(e.clientX, e.clientY)); }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') Viewer.all.forEach((v) => v.aim(e.clientX, e.clientY)); }, { passive: true });
  dispatchEvent(new Event('charview-ready'));
}

if (hasWebGL()) {
  try { boot(); } catch (err) { console.warn('[mascot3d] Không khởi tạo được 3D, dùng nhân vật 2D', err); }
}
