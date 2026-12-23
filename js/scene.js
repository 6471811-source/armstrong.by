import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { createRoom } from './room.js';

const M = v => v / 1000;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = t => 1 - Math.pow(1 - t, 3);

export function createScene(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe9f0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const cam = new THREE.PerspectiveCamera(62, 1, .05, 200);
  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enableDamping = !still; ctl.enablePan = false; ctl.enableZoom = false;
  ctl.rotateSpeed = .55;
  renderer.domElement.style.touchAction = 'pan-y';

  scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 1.9));
  const up = new THREE.DirectionalLight(0xffffff, 1.2); up.position.set(-4, -6, 3); scene.add(up);
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun, sun.target);

  const loader = new THREE.TextureLoader(), cache = {};
  const tex = id => cache[id] ||= (() => {
    const t = loader.load(`img/t-${id}.jpg`, () => { dirty = true; });
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  })();

  const box = new THREE.BoxGeometry(1, 1, 1);
  const mProf = new THREE.MeshStandardMaterial();
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x8b9194, metalness: .5, roughness: .4 });
  const mTile = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: 0 });
  const mSide = new THREE.MeshStandardMaterial({ color: 0xb9bdbc, roughness: 1 });
  const mLamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mRim = new THREE.MeshStandardMaterial({ color: 0xdcdcd8, roughness: .6 });
  let root = new THREE.Group(); scene.add(root);
  let K = 1, parts = null, dirty = true, t0 = -1, calc = null, view = 'below', H = 3, fly = null, visible = true, showDims = true;
  const room = createRoom(scene, H, () => { room?.outside(view === 'below'); renderer.shadowMap.needsUpdate = true; dirty = true; });
  scene.environment = room.env(renderer);
  const dummy = new THREE.Object3D();

  // Плита: UV в реальном масштабе — рисунок повторяется каждые 300 мм
  function tileGeo(w, d) {
    const g = new THREE.BoxGeometry(w, .012, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > .5) uv.setXY(i, p.getX(i) / .3 + 1, p.getZ(i) / .3 + 1);
    return g;
  }
  function faceGeo(w, d, [a, b, e, f], h) {
    const sx = Math.max(.01, w - a - b), sz = Math.max(.01, d - e - f), cx = (a - b) / 2, cz = (e - f) / 2, bev = Math.min(h * .27, sx / 4, sz / 4);
    const g = new THREE.BoxGeometry(sx, h, sz).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i); const y = p.getY(i);
      if (y < 0) { x -= Math.sign(x) * bev; z -= Math.sign(z) * bev; }
      p.setXYZ(i, x + cx, y - h / 2, z + cz);
      if (Math.abs(n.getY(i)) > .5) uv.setXY(i, x / .3 + 1, z / .3 + 1);
    }
    g.computeVertexNormals(); return g;
  }
  function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.frustumCulled = false; root.add(m); return m; }
  function put(m, i, x, y, z, sx = 1, sy = 1, sz = 1) { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }

  function rebuild(c, drop, edge = { sys: 24, drop: 0 }) {
    const was = calc, first = !calc, sizeChanged = !calc || calc.L !== c.L || calc.W !== c.W || calc.big !== c.big;
    calc = c;
    root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== box) o.geometry.dispose(); });
    scene.remove(root); root = new THREE.Group(); scene.add(root);
    const L = M(c.L), W = M(c.W), X = v => M(v) - L / 2, Z = v => M(v) - W / 2;
    
    if (first || was.L !== c.L || was.W !== c.W) {
      room.build(L, W); room.outside(view === 'below');
      const q = Math.hypot(L, W) / 2 + 1; sun.position.set(-3.4, 6.2, -W / 2 - 5.4); sun.target.position.set(.6, 0, -W / 2 + 1.6);
      Object.assign(sun.shadow.camera, { left: -q, right: q, top: 6, bottom: -Math.max(5, W * .75), near: .5, far: 16 + W * 1.5 }); sun.shadow.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
    }

    // Каркас
    const by = t => c.segs.filter(s => s.t === t);
    const mk = (list, h) => {
      const fl = inst(box, mProf, list.length), wb = inst(box, mProf, list.length);
      return { list, fl, wb, h };
    };
    const slim = edge.sys === 15, tee = slim ? .028 : .026;
    const runners = mk(by(3600), slim ? .032 : .033), t12 = mk(by(1200), tee), t6 = mk(by(600), tee);
    const ang = inst(box, mProf, 8);
    [[0, -W / 2 + .0095, L, .019], [0, W / 2 - .0095, L, .019], [-L / 2 + .0095, 0, .019, W], [L / 2 - .0095, 0, .019, W]]
      .forEach(([x, z, sx, sz], i) => { put(ang, i, x, H - .001, z, sx, .002, sz);
        put(ang, i + 4, sx > sz ? x : Math.sign(x) * (L / 2 - .001), H + .0095, sx > sz ? Math.sign(z) * (W / 2 - .001) : z, sx > sz ? sx : .002, .019, sx > sz ? .002 : sz); });

    // Подвесы
    const hl = Math.max(.12, M(drop)), hs = [];
    c.beams.forEach(y => c.pos.forEach(x => hs.push([X(x), Z(y)])));
    const wire = inst(box, mSteel, hs.length), clip = inst(box, mSteel, hs.length), cap = inst(box, mSteel, hs.length);

    // Плиты и светильники, сгруппированные по размеру
    const lamp = new Set(c.lampTiles), groups = new Map();
    c.tiles.forEach(t => {
      const w = Math.round(t.x1 - t.x0), d = Math.round(t.y1 - t.y0), l = lamp.has(t), s = [t.x0 < 1, t.x1 > c.L - 1, t.y0 < 1, t.y1 > c.W - 1], k = w + 'x' + d + l + s;
      if (!groups.has(k)) groups.set(k, { w, d, l, s, a: [] }); groups.get(k).a.push(t);
    });
    const tiles = [...groups.values()].map(g => {
      const w = Math.max(.01, M(g.w) - .008), d = Math.max(.01, M(g.d) - .008);
      // Кромка Tegular: лицевая часть плиты опущена ниже профиля, у стены отступ на уголок 19 мм
      const face = edge.drop && !g.l ? faceGeo(M(g.w), M(g.d), g.s.map(wall => wall ? .021 : M(edge.sys) / 2 + .0015), M(edge.drop)) : null;
      return { ...g, f: face && inst(face, [mSide, mSide, mTile, mTile, mSide, mSide], g.a.length), m: inst(g.l ? new THREE.BoxGeometry(w, .012, d) : tileGeo(w, d), g.l ? [mRim, mRim, mRim, mLamp, mRim, mRim] : mTile, g.a.length) };
    });
    parts = { fw: M(edge.sys), runners, t12, t6, hs, wire, clip, cap, hl, tiles, L, W, X, Z };
    drawDims(c, drop);
    if (first || sizeChanged) { goView(view, first); if (first) play(); }
    pose(); dirty = true;
  }

  // Размерные линии и подписи, мм. Подпись всегда одного размера на экране
  const mLine = new THREE.LineBasicMaterial({ color: 0x141618, depthTest: false, transparent: true }), labels = [];
  let dimG = null;
  function label(text, p) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 44px "Golos Text", Arial, sans-serif'; g.font = font;
    const w = Math.ceil(g.measureText(text).width) + 40; c.width = w; c.height = 68; g.font = font; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(1, 1, w - 2, 66, 33); g.fill(); g.lineWidth = 2; g.strokeStyle = '#141618'; g.stroke();
    g.fillStyle = '#141618'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2, 36);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false })); s.position.copy(p); s.renderOrder = 11; s.userData.r = w / 68; labels.push(s); return s;
  }
  function dim(g, a, b, tick, text) {
    a = new THREE.Vector3(...a); b = new THREE.Vector3(...b); const t = new THREE.Vector3(...tick), q = [a, b];
    for (const e of [a, b]) q.push(e.clone().add(t), e.clone().sub(t));
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(q), mLine); l.renderOrder = 10; g.add(l, label(text, a.clone().lerp(b, .5)));
  }
  function drawDims(c, drop) {
    if (dimG) { dimG.traverse(o => { if (o.isLineSegments) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); scene.remove(dimG); }
    labels.length = 0; dimG = new THREE.Group(); scene.add(dimG);
    const { L, W, X, Z } = parts, A = new THREE.Group(), Bv = new THREE.Group(); A.name = 'below'; Bv.name = 'frame'; dimG.add(A, Bv);
    const full = c.tiles.filter(t => t.x1 - t.x0 > 599 && t.y1 - t.y0 > 599 && !c.lampTiles.includes(t));
    const near = (fx, fz) => full.slice().sort((p, q) => Math.hypot(X(p.x0) - fx, Z(p.y0) - fz) - Math.hypot(X(q.x0) - fx, Z(q.y0) - fz))[0];
    // Из комнаты: размеры плиты на потолке, длина и ширина вдоль стен
    let t = near(-L / 2 + Math.min(2.4, L * .4), W / 2 - Math.min(2.4, W * .6)); const y = H - .012;
    if (t) { const [x0, x1, z0, z1] = [X(t.x0), X(t.x1), Z(t.y0), Z(t.y1)]; dim(A, [x0, y, z1], [x1, y, z1], [0, 0, .05], `${Math.round(t.x1 - t.x0)}`); dim(A, [x1, y, z0], [x1, y, z1], [.05, 0, 0], `${Math.round(t.y1 - t.y0)}`); }
    dim(A, [-L / 2, H - .16, -W / 2 + .03], [L / 2, H - .16, -W / 2 + .03], [0, .06, 0], `${c.L} мм`); dim(A, [L / 2 - .05, H - .16, -W / 2], [L / 2 - .05, H - .16, W / 2], [0, .06, 0], `${c.W} мм`);
    // Каркас: габариты, шаг несущих, ячейка, опуск
    const o = .32, yy = H + .02; dim(Bv, [-L / 2, yy, W / 2 + o], [L / 2, yy, W / 2 + o], [0, 0, .09], `${c.L} мм`); dim(Bv, [L / 2 + o, yy, -W / 2], [L / 2 + o, yy, W / 2], [.09, 0, 0], `${c.W} мм`);
    if (c.beams.length > 1) { const x = L / 2 - .3; dim(Bv, [x, yy + .02, Z(c.beams[0])], [x, yy + .02, Z(c.beams[1])], [.07, 0, 0], `шаг ${Math.round(c.beams[1] - c.beams[0])}`); }
    t = near(L * .18, W * .2); if (t) { const z = Z(t.y1); dim(Bv, [X(t.x0), yy + .02, z], [X(t.x1), yy + .02, z], [0, 0, .06], `${Math.round(t.x1 - t.x0)}`); }
    if (c.beams.length) { const x = X(c.pos[0]), z = Z(c.beams.at(-1)); dim(Bv, [x - .12, H, z], [x - .12, H + parts.hl, z], [.06, 0, 0], `опуск ${Math.round(drop)}`); }
    dimG.userData = {}; sizeLabels(); dimSet();
  }
  function sizeLabels() { const h = host.clientHeight; if (!h) return; const k = (cam.aspect < 1 ? 24 : 27) * 2 * Math.tan(cam.fov * Math.PI / 360) / h; labels.forEach(s => s.scale.set(k * s.userData.r, k, 1)); }
  function dimSet() { if (!dimG) return; dimG.visible = showDims && K === 1; dimG.children.forEach(g => { g.visible = g.name === view; }); dirty = true; }

  // k: 0…1 — ход сборки
  function pose() {
    const p = parts; if (!p) return;
    const stage = (a, b, off) => ease(Math.min(1, Math.max(0, (K - a - off * (b - a) * .7) / ((b - a) * .3))));
    p.hs.forEach(([x, z], i) => {
      const s = stage(0, .2, i / p.hs.length), y = H + .033, h = Math.max(.001, p.hl * s);
      put(p.wire, i, x, y + p.hl - h / 2, z, (s > 0) * .008, h, .008);
      put(p.clip, i, x, y + p.hl - h * .55, z, .016 * s, .09 * s, .04 * s);
      put(p.cap, i, x, y + p.hl, z, .07 * s, .014 * s, .07 * s);
    });
    [p.wire, p.clip, p.cap].forEach(m => m.instanceMatrix.needsUpdate = true);
    const lay = (g, a, b) => {
      g.list.forEach((s, i) => {
        const k = stage(a, b, i / g.list.length), h = s.y0 === s.y1, len = M(h ? s.x1 - s.x0 : s.y1 - s.y0) * k;
        const x = p.X((s.x0 + s.x1) / 2), z = p.Z((s.y0 + s.y1) / 2), lift = (1 - k) * .25, w = k ? p.fw : 0;
        put(g.fl, i, x, H + .001 + lift + (h ? 0 : .0002), z, h ? len : w, .002, h ? w : len);
        put(g.wb, i, x, H + g.h / 2 + lift, z, h ? len : w && .002, g.h, h ? w && .002 : len);
      });
      g.fl.instanceMatrix.needsUpdate = g.wb.instanceMatrix.needsUpdate = true;
    };
    lay(p.runners, .15, .38); lay(p.t12, .32, .55); lay(p.t6, .48, .66);
    const n = calc.tiles.length, order = new Map(calc.tiles.map((t, i) => [t, i / n]));
    const hide = view === 'frame';
    p.tiles.forEach(g => {
      g.a.forEach((t, i) => {
        const k = stage(.6, 1, order.get(t)), s = k > 0 ? 1 : 0;
        put(g.m, i, p.X((t.x0 + t.x1) / 2), H + .0085 + (1 - k) * .5, p.Z((t.y0 + t.y1) / 2), s, s, s);
        if (g.f) put(g.f, i, p.X((t.x0 + t.x1) / 2), H + .0026 + (1 - k) * .5, p.Z((t.y0 + t.y1) / 2), s, s, s);
      });
      // В виде «Каркас» часть плит снята, чтобы была видна подвесная система
      if (hide) g.a.forEach((t, i) => { if ((t.x0 + t.x1) / 2 > calc.L * .42) { put(g.m, i, 0, 0, 0, 0, 0, 0); if (g.f) put(g.f, i, 0, 0, 0, 0, 0, 0); } });
      g.m.instanceMatrix.needsUpdate = true; if (g.f) g.f.instanceMatrix.needsUpdate = true;
    });
  }

  function goView(v, instant) {
    const changed = v !== view; view = v; scene.background.setHex(v === 'below' ? 0xdfe9f0 : 0xb7c0bf); room.outside(v === 'below'); dimSet(); const { L, W } = parts;
    let pos, tgt;
    if (v === 'below') {
      pos = new THREE.Vector3(-L / 2 + Math.min(.9, L * .12), 1.35, W / 2 - Math.min(.9, W * .16));
      tgt = new THREE.Vector3(L * .1, 1.95, -W * .1); pos.y = 1.55;
      ctl.minPolarAngle = Math.PI * .5; ctl.maxPolarAngle = Math.PI * .86;
    } else {
      const portrait = cam.aspect < 1 ? 1.42 : 1;
      const q = Math.max(L * .5, W * .72) + .6; pos = new THREE.Vector3(q * .55 * portrait, H + q * .72 * portrait, q * 1.2 * portrait); tgt = new THREE.Vector3(0, H - 1.15, 0);
      ctl.minPolarAngle = .15; ctl.maxPolarAngle = Math.PI * .47;
    }
    if (instant || still) { cam.position.copy(pos); ctl.target.copy(tgt); }
    else fly = { t: performance.now(), p0: cam.position.clone(), q0: ctl.target.clone(), pos, tgt };
    ctl.enabled = !fly;
    if (!fly) ctl.update();
    if (changed) pose(); dirty = true;
  }
  function play() { if (still) { K = 1; return; } K = 0; t0 = performance.now(); dimSet(); }
  function zoom(f) {
    const d = cam.position.clone().sub(ctl.target), len = d.length() * f, r = Math.max(parts.L, parts.W);
    if (len < .8 || len > r * 3) return;
    const np = ctl.target.clone().add(d.setLength(len));
    if (view === 'below') { np.x = Math.max(-parts.L / 2 + .15, Math.min(parts.L / 2 - .15, np.x)); np.z = Math.max(-parts.W / 2 + .15, Math.min(parts.W / 2 - .15, np.z)); np.y = Math.max(.3, np.y); }
    cam.position.copy(np); ctl.update(); dirty = true;
  }

  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 78 : 62; cam.updateProjectionMatrix(); sizeLabels(); dirty = true; }
  new ResizeObserver(resize).observe(host); resize();
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; dirty = true; }).observe(host);
  ctl.addEventListener('change', () => { dirty = true; });

  renderer.setAnimationLoop(now => {
    if (!visible || !parts) return;
    if (t0 >= 0) { K = Math.min(1, (now - t0) / 3200); pose(); dirty = true; if (K === 1) { t0 = -1; dimSet(); } }
    if (fly) {
      const k = Math.min(1, (now - fly.t) / 900), e = k * k * (3 - 2 * k);
      cam.position.lerpVectors(fly.p0, fly.pos, e); ctl.target.lerpVectors(fly.q0, fly.tgt, e); cam.lookAt(ctl.target);
      if (k === 1) { fly = null; ctl.enabled = true; } dirty = true;
    } else ctl.update();
    if (dirty) { renderer.render(scene, cam); dirty = false; }
  });

  return { rebuild, goView, play, zoom,
    setDims(v) { showDims = v; dimSet(); },
    setTile(id) { mTile.map = tex(id); mTile.needsUpdate = true; dirty = true; },
    setColor(c) { mProf.color.setHex(c.hex); mProf.metalness = c.m; mProf.roughness = c.r; dirty = true; } };
}
