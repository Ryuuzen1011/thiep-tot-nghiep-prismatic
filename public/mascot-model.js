// Mascot 3D ở màn mở đầu: nạp file model .glb (INVITE.mascot3d.model) bằng three.js.
// - Phát animation có sẵn trong file (ưu tiên clip tên idle), thêm chuyển động khi chạm: nhảy, xoay, nhún, lắc.
// - Nhún theo nhịp nhạc (window.StageBeat), quay về phía chuột / chỗ chạm.
// - Không có WebGL hoặc tải model lỗi: giữ nguyên nhân vật 2D (mascot-fx.js vẫn xử lý như cũ).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const host = document.querySelector('#intro-char');
const cfg = Object.assign({ model: '', scale: 1, offsetY: 0, rotateY: 0 }, window.INVITE && window.INVITE.mascot3d);
const Perf = window.Perf || { lite: false, low: false };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
if (host && cfg.model && webgl) {
  new GLTFLoader().load(cfg.model, (gltf) => { try { start(gltf); } catch (err) { console.warn('[mascot-model] lỗi khởi tạo, giữ 2D', err); } },
    undefined, (err) => console.warn('[mascot-model] không tải được', cfg.model, err));
}

function start(gltf) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !Perf.lite, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Perf.low ? 1 : Perf.lite ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement; canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffe6f6, 0x4a2a9a, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2.5, 4, 4); scene.add(key);
  const rc = new THREE.DirectionalLight(0x7fe9ff, 1.6); rc.position.set(-3.5, 2.5, -3); scene.add(rc);
  const rp = new THREE.DirectionalLight(0xff8ad8, 1.4); rp.position.set(3.5, 1.5, -3); scene.add(rp);
  const camera = new THREE.PerspectiveCamera(30, 5 / 6, 0.1, 50);
  camera.position.set(0, 1.25, 7.6); camera.lookAt(0, 1.12, 0);

  // bóng mờ dưới chân
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const g = sc.getContext('2d'), rg = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  rg.addColorStop(0, 'rgba(10,4,32,.55)'); rg.addColorStop(1, 'rgba(10,4,32,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; scene.add(shadow);

  // căn model: đứng trên sàn, cao ~2.3 đơn vị
  const model = gltf.scene;
  const themed = cfg.theme !== false && restyle(model); // chỉnh model cho hợp theme (toon, viền, màu hologram, phụ kiện tốt nghiệp)
  const fitTarget = (themed && themed.body) || model;
  const box = new THREE.Box3().setFromObject(fitTarget), size = box.getSize(new THREE.Vector3());
  model.scale.setScalar((2.3 / Math.max(size.y, size.x * 0.9, 1e-4)) * (Number(cfg.scale) || 1));
  box.setFromObject(model); const ctr = box.getCenter(new THREE.Vector3());
  model.position.set(-ctr.x, -box.min.y + (Number(cfg.offsetY) || 0), -ctr.z);
  model.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); // mesh có xương: tránh bị cắt mất khi animation
  const turn = new THREE.Group(); turn.add(model); turn.rotation.y = THREE.MathUtils.degToRad(Number(cfg.rotateY) || 0);
  const stage = new THREE.Group(); stage.add(turn); scene.add(stage);
  scene.updateMatrixWorld(true);
  if (themed) themed.dress();

  let mixer = null;
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(gltf.animations.find((a) => /idle|stand|breath/i.test(a.name)) || gltf.animations[0]).play();
  }

  host.innerHTML = '';
  host.appendChild(canvas);
  host.classList.add('is-3d');
  host.removeAttribute('data-mascot');
  host.setAttribute('role', 'button'); host.setAttribute('tabindex', '0');
  host.setAttribute('aria-label', 'Chạm vào mascot để xem phản ứng');
  host.dataset.model = 'custom';
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); };
  new ResizeObserver(resize).observe(host);

  // ---------- chạm ----------
  const REACT = [
    { move: 'jump', fx: 'note', say: ['Hihi, nhột quá!', 'Chạm nữa đi!'] },
    { move: 'spin', fx: 'sparkle', say: ['Tốt nghiệp rồi nha ✨', 'Ngầu chưa?'] },
    { move: 'squish', fx: 'heart', say: ['Cảm ơn bạn đã đến! 💖', 'Thương bạn nhiều!'] },
    { move: 'shake', fx: 'star', say: ['Ơ! Bất ngờ chưa?', 'Hả? Gì đó?'] },
    { move: 'hop', fx: 'note', say: ['Nhớ đến dự nha!', 'Hẹn gặp bạn ở lễ tốt nghiệp!'] },
  ];
  const DIZZY = { move: 'wobble', fx: 'star', say: ['Chóng mặt quá… 😵', 'Từ từ thôi mà!'] };
  const DUR = { jump: 0.8, spin: 0.9, squish: 0.7, shake: 0.6, hop: 1.0, wobble: 1.6 };
  const PARTS = { heart: ['♥', '❤'], note: ['♪', '♫', '♬'], star: ['★', '✦'], sparkle: ['✦', '✧', '★'] };
  const COLS = ['#ff4f8b', '#ff8ad8', '#7fe9ff', '#c9b6ff', '#ffd36b'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const now = () => performance.now() / 1000;
  let action = null, taps = [], dizzyUntil = 0, oi = 0, bubble = null;

  function react(x, y) {
    const t = now();
    taps = taps.filter((v) => t - v < 2.5).concat(t);
    let r;
    if (taps.length >= 5 || t < dizzyUntil) { r = DIZZY; taps = []; dizzyUntil = t + 2.4; } else r = REACT[oi++ % REACT.length];
    action = { move: reduce ? 'none' : r.move, t0: t, dur: DUR[r.move] };
    if (!reduce) burst(r.fx, x, y);
    if (!bubble) { bubble = document.createElement('div'); bubble.className = 'mfx-bubble'; bubble.setAttribute('aria-live', 'polite'); host.appendChild(bubble); }
    bubble.textContent = pick(r.say); bubble.classList.add('show');
    clearTimeout(bubble._t); bubble._t = setTimeout(() => bubble.classList.remove('show'), 1900);
    if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
    try { localStorage.setItem('cp_mascot_tapped', '1'); } catch {}
    document.querySelectorAll('.tap-hint').forEach((h) => h.classList.add('done'));
    wake();
  }
  function burst(kind, x, y) {
    for (let k = 0; k < 9; k++) {
      const s = document.createElement('span');
      s.className = 'mfx-p'; s.textContent = pick(PARTS[kind]); s.style.color = pick(COLS);
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.fontSize = (14 + Math.random() * 14) + 'px';
      host.appendChild(s);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, d = 60 + Math.random() * 70, dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6}px)) scale(1.15)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 30}px)) scale(.8)`, opacity: 0 }],
      { duration: 1000 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }
  host.addEventListener('click', (e) => { const b = host.getBoundingClientRect(); react(e.clientX ? e.clientX - b.left : b.width / 2, e.clientY ? e.clientY - b.top : b.height * 0.4); });
  host.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); react(host.clientWidth / 2, host.clientHeight * 0.4); });

  // ---------- quay về phía chuột / chỗ chạm ----------
  let lookX = 0, tx = 0, lastLook = 0;
  const aim = (cx) => { const b = host.getBoundingClientRect(); tx = THREE.MathUtils.clamp((cx - (b.left + b.width / 2)) / 320, -1, 1); lastLook = now(); wake(); };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aim(e.clientX); }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') aim(e.clientX); }, { passive: true });

  // ---------- vẽ: chỉ khi màn mở đầu đang hiện ----------
  let raf = 0, lastFrame = 0, lastT = 0, kick = 0;
  const visible = () => !document.hidden && host.offsetParent !== null;
  function wake() { if (!raf && visible()) { lastT = 0; raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(wake).observe(document.querySelector('#s-intro'), { attributes: true, attributeFilter: ['class'] });
  const ease = (p) => (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

  function frame(ts) {
    raf = 0;
    if (!visible()) return;
    raf = requestAnimationFrame(frame);
    if (Perf.lite && lastFrame && ts - lastFrame < 31) return;
    lastFrame = ts;
    const t = now(), dt = lastT ? Math.min(t - lastT, 0.1) : 0; lastT = t;
    const sb = window.StageBeat || {};
    kick = Math.max(sb.kick || 0, kick - dt * 4); // nhún theo từng nhịp trống
    if (t - lastLook > 4 && Math.random() < 0.004) { tx = (Math.random() - 0.5) * 1.2; lastLook = t - 2.5; }
    lookX += (tx - lookX) * Math.min(1, dt * 5);

    stage.position.set(0, 0, 0); stage.rotation.set(0, lookX * 0.5, 0);
    const k = sb.live ? kick : 0;
    stage.scale.set(1 + k * 0.05, 1 - k * 0.07, 1 + k * 0.05);
    if (action) {
      const p = (t - action.t0) / action.dur;
      if (p >= 1) action = null;
      else {
        const e = Math.sin(p * Math.PI), q = Math.sin(p * Math.PI * 2);
        switch (action.move) {
          case 'jump': stage.position.y = e * 0.75; stage.scale.set(1 + (p < .15 ? .12 : 0) - e * .05, 1 - (p < .15 ? .14 : 0) + e * .06, 1); break;
          case 'hop': stage.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 0.3 * (1 - p); break;
          case 'spin': stage.rotation.y += ease(p) * Math.PI * 2; stage.position.y = e * 0.2; break;
          case 'squish': stage.scale.set(1 + q * .14, 1 - q * .14, 1 + q * .1); break;
          case 'shake': stage.position.x = Math.sin(p * Math.PI * 8) * .12 * (1 - p); stage.rotation.z = Math.sin(p * Math.PI * 8) * .08 * (1 - p); break;
          case 'wobble': stage.rotation.z = Math.sin(p * Math.PI * 5) * .22 * (1 - p * .6); stage.rotation.y += Math.sin(p * Math.PI * 3) * .4; break;
        }
      }
    }
    if (!mixer) turn.position.y = Math.sin(t * 2.2) * 0.03;
    const ud = model.userData;
    if (ud.tassel) { ud.tassel.rotation.z = Math.sin(t * 2.6) * 0.25 + lookX * 0.2; ud.tassel.rotation.x = Math.cos(t * 2.1) * 0.15; }
    if (ud.crystal) ud.crystal.rotation.y = t * 1.2;
    if (mixer) mixer.update(dt);
    shadow.scale.setScalar(1 - stage.position.y * 0.45);
    renderer.render(scene, camera);
  }
  resize();
  wake();
}

// ======================================================================
// Chỉnh model cho hợp theme Prismatic:
//  - chất liệu "unlit" phẳng -> toon shading 3 bậc + viền sáng hologram (hồng/cyan theo hướng nhìn)
//  - viền đậm kiểu anime (đẩy mặt sau ra theo pháp tuyến, chạy được với mesh có xương)
//  - ẩn mũ hộp và vũ khí, thay bằng mũ tốt nghiệp + khăn vàng + nơ cyan + bằng tốt nghiệp gắn vào xương
// Tên chất liệu / xương lấy từ file pengu.glb; model khác không có các tên này thì chỉ đổi chất liệu.
// ======================================================================
function restyle(model) {
  const GRAD = new THREE.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, THREE.RedFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  const HIDE = /^(hood|arms|weapon|sword|knife|cake|plate)/i;
  const TINT = { body: 0xf4ecff, eyes: 0xffffff };
  let body = null;

  // viền sáng hologram: hồng ở một bên, cyan ở bên kia, mạnh dần ra mép
  const addRim = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 nv = normalize(vNormal); float fr = pow(1.0 - clamp(abs(nv.z), 0.0, 1.0), 2.2);
          vec3 rim = mix(vec3(1.0, 0.45, 0.85), vec3(0.45, 0.92, 1.0), smoothstep(-0.6, 0.6, nv.x));
          totalEmissiveRadiance += rim * fr * 0.85; }`);
    };
  };
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1c1240, side: THREE.BackSide });
  outlineMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(objectNormal) * 0.006;');
  };

  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    const name = (m.material && m.material.name) || '';
    if (HIDE.test(name)) { m.visible = false; continue; }
    const old = m.material;
    const toon = new THREE.MeshToonMaterial({ map: old.map || null, gradientMap: GRAD, color: /eye/i.test(name) ? TINT.eyes : TINT.body,
      transparent: old.transparent, alphaTest: old.alphaTest, side: old.side });
    if (!/eye/i.test(name)) addRim(toon);
    m.material = toon; old.dispose && old.dispose();
    if (/body/i.test(name)) body = m;
    // viền: cùng hình học + cùng bộ xương, vẽ mặt sau
    const o = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, outlineMat) : new THREE.Mesh(m.geometry, outlineMat);
    if (m.isSkinnedMesh) o.bind(m.skeleton, m.bindMatrix);
    o.frustumCulled = false; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale);
    m.parent.add(o);
  }

  // phụ kiện, dựng theo toạ độ thế giới rồi gắn vào xương để chạy theo animation
  function dress() {
    const bone = (n) => model.getObjectByName(n);
    const head = bone('Head'), hand = bone('R_Hand') || bone('L_Hand'), chest = bone('Chest');
    if (!head || !body) return;
    const bb = new THREE.Box3().setFromObject(body), sz = bb.getSize(new THREE.Vector3());
    const u = sz.y; // đơn vị theo chiều cao nhân vật
    const toon = (c, extra = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...extra });
    const withOutline = (mesh, k = 0.06) => { const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x1c1240, side: THREE.BackSide })); o.scale.setScalar(1 + k); mesh.add(o); return mesh; };
    const GOLD = toon(0xffcf5a), NAVY = toon(0x1b1638), BOARD = toon(0x241d4a);

    // mũ tốt nghiệp trên đỉnh đầu
    const cap = new THREE.Group();
    cap.add(withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.17 * u, 0.185 * u, 0.09 * u, 32), NAVY), 0.05));
    const board = withOutline(new THREE.Mesh(new THREE.BoxGeometry(0.46 * u, 0.026 * u, 0.46 * u), BOARD), 0.04); board.position.y = 0.055 * u; board.rotation.y = Math.PI / 4; cap.add(board);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022 * u, 12, 10), GOLD); btn.position.y = 0.075 * u; cap.add(btn);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * u, 0.006 * u, 0.3 * u, 6), GOLD); cord.position.set(0.11 * u, 0.072 * u, 0.11 * u); cord.rotation.set(Math.PI / 2, 0, -Math.PI / 4); cap.add(cord);
    const hang = new THREE.Group(); hang.position.set(0.215 * u, 0.072 * u, 0.215 * u); cap.add(hang);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * u, 0.006 * u, 0.16 * u, 6), GOLD); str.position.y = -0.08 * u; hang.add(str);
    const tas = new THREE.Mesh(new THREE.ConeGeometry(0.028 * u, 0.075 * u, 12), GOLD); tas.position.y = -0.18 * u; hang.add(tas);
    // viên pha lê lăng kính trên chóp mũ cho hợp theme
    const crystal = withOutline(new THREE.Mesh(new THREE.OctahedronGeometry(0.045 * u), toon(0xbff6ff, { emissive: 0x5a3cff, emissiveIntensity: 0.35 })), 0.08);
    crystal.position.y = 0.14 * u; crystal.scale.set(0.8, 1.35, 0.8); cap.add(crystal);
    cap.position.set(bb.getCenter(new THREE.Vector3()).x, bb.max.y - 0.03 * u, bb.getCenter(new THREE.Vector3()).z - 0.02 * u);
    cap.rotation.set(-0.12, 0, 0.08);
    model.parent.add(cap); cap.updateMatrixWorld(true); head.attach(cap);

    // khăn vàng + nơ cyan trước ngực
    if (chest) {
      const deco = new THREE.Group();
      for (const s of [-1, 1]) { const st = withOutline(new THREE.Mesh(new THREE.BoxGeometry(0.055 * u, 0.24 * u, 0.02 * u), GOLD)); st.position.set(0.11 * u * s, -0.02 * u, 0); st.rotation.z = 0.3 * s; deco.add(st); }
      const bow = new THREE.Group(); bow.position.y = 0.11 * u;
      for (const s of [-1, 1]) { const w = withOutline(new THREE.Mesh(new THREE.ConeGeometry(0.045 * u, 0.08 * u, 4), toon(0x6fe3ff))); w.position.x = 0.04 * u * s; w.rotation.z = -Math.PI / 2 * s; bow.add(w); }
      bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.022 * u, 12, 10), toon(0x6fe3ff)));
      deco.add(bow);
      deco.position.set(bb.getCenter(new THREE.Vector3()).x, bb.min.y + sz.y * 0.3, bb.max.z - 0.03 * u);
      deco.rotation.x = -0.15;
      model.parent.add(deco); deco.updateMatrixWorld(true); chest.attach(deco);
    }

    // bằng tốt nghiệp ở tay (thay cho vũ khí)
    if (hand) {
      const dip = new THREE.Group();
      dip.add(withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.035 * u, 0.035 * u, 0.3 * u, 16), toon(0xfff4dc)), 0.08));
      dip.add(new THREE.Mesh(new THREE.CylinderGeometry(0.038 * u, 0.038 * u, 0.045 * u, 16), toon(0xe8445a)));
      hand.getWorldPosition(dip.position); dip.position.z += 0.06 * u;
      dip.rotation.set(0.2, 0, 1.0);
      model.parent.add(dip); dip.updateMatrixWorld(true); hand.attach(dip);
    }
    model.userData.tassel = hang; model.userData.crystal = crystal;
  }
  return { body, dress };
}
