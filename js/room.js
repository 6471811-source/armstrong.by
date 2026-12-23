// Интерьер офиса для 3D: стены, окна, пол и мебель. Расстановка подстраивается под размеры комнаты.
// Модели в models/office.glb: Poly Haven, лицензия CC0 (можно использовать на коммерческом сайте)
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const PI = Math.PI;
export function createRoom(scene, H, onReady) {
  const loader = new THREE.TextureLoader();
  const img = (src, wrap = THREE.RepeatWrapping) => { const t = loader.load(src, onReady); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap; t.anisotropy = 8; return t; };
  const std = (color, roughness = .9, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: .35, ...o });
  const flat = o => std(o.color, .95, { envMapIntensity: 0, shadowSide: THREE.DoubleSide, ...o });
  const M = {
    wall: flat({ color: 0xf6f3ec }), accent: flat({ color: 0x3f7a70 }), slat: std(0xc08d58, .7), floor: std(0xffffff, .6, { map: img('img/floor.webp'), envMapIntensity: .25 }),
    frame: std(0x2b2f31, .5), sill: std(0xffffff, .5), white: std(0xf7f7f4, .5), oak: std(0xbb8b55, .6, { envMapIntensity: .3 }), dark: std(0x1d2022, .45), brass: std(0xb98a3a, .3, { metalness: .8, envMapIntensity: 1 }),
    sofa: std(0xd59a12, .95, { envMapIntensity: .2 }), pillow: std(0xe0d9ca, 1, { envMapIntensity: .1 }), pillow2: std(0x2f6b63, 1), rug: std(0xe4e4e4, 1, { envMapIntensity: .1 }), shade: std(0xf3dfb8, 1, { emissive: 0xffdf9e, emissiveIntensity: .28 }),
    city: new THREE.MeshBasicMaterial({ map: img('img/city.webp', THREE.MirroredRepeatWrapping), toneMapped: false })
  };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // Мягкая тень под мебелью
  const soft = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvas(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(40,26,14,.5)'); r.addColorStop(.6, 'rgba(40,26,14,.26)'); r.addColorStop(1, 'rgba(40,26,14,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }) });
  M.rug.map = canvas(512, 512, (g, w) => { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '120,90,60'},.09)`; g.fillRect(Math.random() * w, Math.random() * w, 5, 2); }
    g.strokeStyle = '#c8603f'; g.lineWidth = 9; g.strokeRect(26, 26, w - 52, w - 52); g.lineWidth = 3; g.strokeRect(44, 44, w - 88, w - 88);
    for (let y = 100; y < w - 60; y += 78) { g.beginPath(); for (let x = 70; x <= w - 70; x += 31) g.lineTo(x, y + ((x - 70) / 31 % 2 ? 22 : 0)); g.stroke(); } });
  const screen = new THREE.MeshBasicMaterial({ map: canvas(512, 288, (g, w, h) => {
    g.fillStyle = '#f6f7f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#17343a'; g.fillRect(0, 0, 92, h); g.fillStyle = '#ffffff55'; for (let i = 0; i < 6; i++) g.fillRect(16, 26 + i * 30, 58, 8);
    g.fillStyle = '#17343a'; g.fillRect(118, 24, 150, 16); [70, 110, 92, 140, 120, 165].forEach((v, i) => { g.fillStyle = i === 5 ? '#f2c200' : '#6fb1a5'; g.fillRect(122 + i * 36, 250 - v, 24, v); });
    g.lineWidth = 26; g.strokeStyle = '#dfe5e4'; g.beginPath(); g.arc(424, 140, 50, 0, 7); g.stroke(); g.strokeStyle = '#e0613a'; g.beginPath(); g.arc(424, 140, 50, -1.6, 1.9); g.stroke(); g.fillStyle = '#cfd6d5'; for (let i = 0; i < 3; i++) g.fillRect(366, 216 + i * 18, 116 - i * 24, 7); }) });
  const art = [['#f4ead9', '#e0613a', '#f2c200', '#22534d'], ['#e9efec', '#22534d', '#e9a58c', '#f2c200']].map(([bg, a, b, c], k) => new THREE.MeshBasicMaterial({ color: 0xf0f0f0, map: canvas(384, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = a; g.beginPath(); g.arc(w * (k ? .36 : .6), h * .34, 104, 0, 7); g.fill();
    g.fillStyle = c; g.beginPath(); g.ellipse(w * .5, h * 1.02, w * .56, h * .42, 0, PI, 0); g.fill(); g.fillStyle = b; g.beginPath(); g.ellipse(w * (k ? .82 : .2), h * 1.02, w * .4, h * .3, 0, PI, 0); g.fill(); }) }));

  const cube = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const mesh = (g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; return o; };
  const B = (m, p, s, r) => mesh(cube, m, p, s, r);
  const R = (m, p, [a, b, c], rad = .06, r) => mesh(new RoundedBoxGeometry(a, b, c, 3, rad), m, p, [1, 1, 1], r);
  const C = (m, p, r1, r2, h, r) => mesh(new THREE.CylinderGeometry(r1, r2, h, 24), m, p, [1, 1, 1], r);
  const G = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };
  const shade = (w, d) => { const o = mesh(plane, soft, [0, .004, 0], [w, d, 1], [-PI / 2, 0, 0]); o.renderOrder = 1; return o; };

  // Собственные предметы. Лицом к +z
  const K = {};
  K.sofa = G(shade(2.6, 1.4), R(M.sofa, [0, .27, 0], [2.1, .24, .86], .05), R(M.sofa, [0, .56, -.35], [2.1, .58, .2], .08),
    ...[-1, 1].flatMap(s => [R(M.sofa, [s * .98, .42, 0], [.18, .5, .88], .07), R(M.sofa, [s * .44, .45, .07], [.86, .17, .7], .06), R(M.sofa, [s * .44, .68, -.2], [.84, .4, .17], .07, [-.16, 0, 0]),
      C(M.oak, [s * .92, .08, .32], .024, .016, .16), C(M.oak, [s * .92, .08, -.32], .024, .016, .16)]),
    R(M.pillow, [-.68, .7, -.02], [.44, .42, .13], .06, [-.3, .25, .06]), R(M.pillow2, [.66, .68, -.02], [.4, .38, .13], .06, [-.3, -.3, -.08]));
  K.desk = G(shade(2, 1.25), R(M.oak, [0, .735, 0], [1.5, .032, .75], .012), ...[-1, 1].flatMap(s => [B(M.white, [s * .68, .36, -.29], [.045, .72, .045]), B(M.white, [s * .68, .36, .29], [.045, .72, .045]), B(M.white, [s * .68, .02, 0], [.045, .03, .6]), B(M.white, [s * .68, .705, 0], [.045, .03, .6])]),
    R(M.white, [-.45, .36, .02], [.4, .5, .5], .015), B(M.oak, [-.45, .47, .275], [.12, .014, .012]),
    R(M.dark, [.06, 1.1, -.2], [.66, .39, .024], .01), mesh(plane, screen, [.06, 1.1, -.187], [.635, .357, 1]), B(M.white, [.06, .86, -.22], [.05, .22, .02]), R(M.white, [.06, .757, -.2], [.24, .012, .17], .005),
    R(M.white, [.06, .757, .12], [.42, .013, .13], .005), R(M.white, [.36, .762, .13], [.06, .022, .1], .01), C(M.sofa, [-.42, .8, .1], .038, .033, .09), B(M.pillow2, [-.52, .762, -.17], [.2, .022, .27], [0, .2, 0]), B(M.pillow, [-.51, .783, -.17], [.18, .02, .25], [0, .06, 0]));
  K.floorlamp = G(shade(.6, .6), C(M.brass, [0, .012, 0], .15, .15, .024), C(M.brass, [0, .75, 0], .011, .011, 1.5), C(M.shade, [0, 1.6, 0], .15, .21, .26));
  K.art0 = G(B(M.oak, [0, 0, .012], [.64, .84, .024]), mesh(plane, art[0], [0, 0, .026], [.6, .8, 1])); K.art1 = G(B(M.oak, [0, 0, .012], [.64, .84, .024]), mesh(plane, art[1], [0, 0, .026], [.6, .8, 1]));
  K.rug = G(mesh(plane, M.rug, [0, .006, 0], [2.6, 2, 1], [-PI / 2, 0, 0])); K.rug.children[0].castShadow = false;

  let models = null, group = new THREE.Group(), dims = null; scene.add(group);
  const put = (list, x, z, ry = 0, s = 1, y = 0) => list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));

  function plan(L, W) {
    const P = {}, at = (k, ...a) => put(P[k] ||= [], ...a), r = L / 2, b = -W / 2, f = W / 2, l = -L / 2;
    const lounge = L >= 3.4 && W >= 2.6, chairs = L >= 5 && W >= 3.2;
    if (lounge) {
      at('sofa', r - .58, 0, -PI / 2); at('art0', r - .035, -.4, -PI / 2, 1, 1.72); at('art1', r - .035, .4, -PI / 2, 1, 1.72);
      if (chairs) { at('rug', r - 1.72, 0, PI / 2); at('coffee', r - 1.62, 0); at('pot', r - 1.62, .22, 0, .9, .39); at('arm', r - 2.35, -.98, PI / 4 + .25, .95); at('floorlamp', r - .4, Math.min(1.38, f - .3)); }
      if (W >= 3) at('tree', r - .5, b + .55, 0, W >= 3.4 ? 1.12 : .95);
      if (W >= 5.6) { at('shelf', r - .24, f - .95, PI); at('pot', r - .24, f - .8, 0, 1.2, 1.56); }
    } else if (L >= 2 && W >= 1.6) { at('tree', r - .45, b + .5, 0, .95); at('art0', r - .035, W > 2 ? .25 : 0, -PI / 2, 1, 1.6); }
    // Рабочие места: ряд у окон, в больших комнатах ещё столы напротив друг друга
    const x0 = l + .5, x1 = lounge ? r - (chairs ? 3.05 : 2.1) : r - 1.1, n = Math.min(10, Math.floor((x1 - x0) / 1.62));
    if (W >= 2.3 && n > 0) {
      const step = (x1 - x0) / n;
      for (let i = 0; i < n; i++) { const x = x0 + step * (i + .5); at('desk', x, b + .5); at('lounge', x + .08, b + 1.32, PI + (i % 2 ? .35 : -.25), .82); if (i % 2 === 0) at('pot', x + .58, b + .3, 0, .85, .752); }
      const xi = l + 2.2, ni = Math.min(6, Math.floor((x1 - xi) / 1.62)), rows = Math.min(3, Math.floor((W - 3.2) / 3));
      for (let j = 0; j < rows; j++) for (let i = 0; i < ni; i++) {
        const x = xi + 1.62 * (i + .5), z = b + 3.7 + j * 3.1; if (z + 1.7 > f) continue;
        at('desk', x, z - .39, PI); at('desk', x, z + .39); at('lounge', x, z - 1.2, .3, .82); at('lounge', x + .05, z + 1.2, PI - .3, .82);
      }
    }
    if (L >= 6.6 && W >= 3) { at('cabinet', r - 3.6 > l + 2.8 ? r - 3.6 : l + 2.9, f - .3, PI, .8); at('vase', (r - 3.6 > l + 2.8 ? r - 3.6 : l + 2.9) + .6, f - .28, 0, .8, .54); }
    if (L >= 9) at('tree', l + .5, b + .5, 1.8, 1);
    return P;
  }
  // Каждый предмет рисуется один раз и размножается по комнате: так 3D не тормозит на телефоне
  function scatter(src, list) {
    src.updateMatrixWorld(true);
    src.traverse(o => { if (!o.isMesh) return; const m = new THREE.InstancedMesh(o.geometry, o.material, list.length), t = new THREE.Matrix4();
      list.forEach((q, i) => m.setMatrixAt(i, t.multiplyMatrices(q, o.matrixWorld))); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.frustumCulled = false; group.add(m); });
  }

  const own = [];
  function build(L, W) {
    dims = [L, W]; own.splice(0).forEach(g => g.dispose()); group.traverse(o => o.isInstancedMesh && o.dispose()); scene.remove(group); group = new THREE.Group(); scene.add(group);
    const add = (...o) => group.add(...o), keep = g => (own.push(g), g);
    const wall = (w, mat, x, z, ry) => { const m = mesh(plane, mat, [x, H / 2, z], [w, H, 1], [0, ry, 0]); m.castShadow = false; add(m); };
    wall(W, M.accent, L / 2, 0, -PI / 2); wall(W, M.wall, -L / 2, 0, PI / 2); wall(L, M.wall, 0, W / 2, PI);
    M.floor.map.repeat.set(L / 2.2, W / 2.2); M.floor.map.needsUpdate = true;
    const fl = mesh(plane, M.floor, [0, 0, 0], [L, W, 1], [-PI / 2, 0, 0]); fl.castShadow = false; add(fl);

    // Стена с окнами: проёмы настоящие, через них светит солнце
    const n = Math.max(1, Math.round(L / 2.1)), step = L / n, ww = Math.min(1.75, step - .34), y0 = .92, y1 = 2.62, z = -W / 2;
    const s = new THREE.Shape([[-L / 2, 0], [L / 2, 0], [L / 2, H], [-L / 2, H]].map(p => new THREE.Vector2(...p)));
    const sills = [], bars = [], vert = [];
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + step * (i + .5), a = x - ww / 2, b = x + ww / 2;
      s.holes.push(new THREE.Path([[a, y0], [a, y1], [b, y1], [b, y0]].map(p => new THREE.Vector2(...p))));
      sills.push([x, y0 - .015, z + .06, ww + .1, .03, .2]); bars.push([x, y0 + .025, z, ww, .05, .06], [x, y1 - .025, z, ww, .05, .06]); vert.push([a + .025, z], [b - .025, z], [x + ww * .16, z]);
    }
    const wl = mesh(keep(new THREE.ShapeGeometry(s)), M.wall, [0, 0, z]); add(wl);
    const many = (mat, list) => { const m = new THREE.InstancedMesh(cube, mat, list.length), d = new THREE.Object3D(); list.forEach(([x, y, z, a, b, c], i) => { d.position.set(x, y, z); d.scale.set(a, b, c); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; add(m); };
    many(M.sill, sills); many(M.frame, [...bars, ...vert.map(([x, z]) => [x, (y0 + y1) / 2, z, .05, y1 - y0, .06])]);
    // Рейки из дуба по краям цветной стены и плинтус
    const slats = []; if (W >= 2.6) for (const q of [-1, 1]) { const e = Math.min(W / 2 - .06, 2.9), from = 1.12; for (let v = from; v < e; v += .085) slats.push([L / 2 - .02, H / 2, q * v, .04, H - .02, .045]); }
    if (slats.length) many(M.slat, slats);
    many(M.white, [[0, .04, z + .008, L, .08, .016], [0, .04, W / 2 - .008, L, .08, .016], [-L / 2 + .008, .04, 0, .016, .08, W]]);
    const cw = Math.max(44, L + 30), city = mesh(plane, M.city, [2, cw / 4.35 / 2 - 2.2, z - 7], [cw, cw / 4.35, 1]); city.name = 'city'; add(city);
    // Невидимая крышка не пускает солнце сквозь потолок
    const lid = mesh(plane, lidMat, [0, H + .3, 0], [L + .4, W + .02, 1], [PI / 2, 0, 0]); lid.receiveShadow = false; add(lid);

    const P = plan(L, W);
    for (const [k, list] of Object.entries(P)) { const src = K[k] || models?.[k]; if (src) scatter(src, list); }
  }
  const lidMat = new THREE.MeshStandardMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide });

  new GLTFLoader().load('models/office.glb', g => {
    models = {}; g.scene.children.slice().forEach(o => { models[o.name] = o; o.removeFromParent(); o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.material.envMapIntensity = .6; if (o.name === 'tree') m.material.side = THREE.DoubleSide; }); });
    const wrap = (k, w, d) => { models[k] = G(shade(w, d), models[k]); }; wrap('arm', 1.3, 1.4); wrap('lounge', 1.3, 1.3); wrap('coffee', 1, 1.6); wrap('cabinet', 2.9, .9); wrap('shelf', .8, 1.5);
    // Дерево в кадке
    const t = models.tree; t.position.y = .3; models.tree = G(shade(1, 1), C(M.white, [0, .2, 0], .23, .17, .4), C(M.dark, [0, .385, 0], .215, .215, .04), t);
    if (dims) build(...dims); onReady();
  }, undefined, e => console.warn('Мебель не загрузилась', e));

  // Простое окружение для бликов на металле, коже и экранах
  function env(renderer) {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), e = (c, k, p, z) => { const o = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(...p); o.scale.set(...z); s.add(o); };
    e(0xd8d4cc, 1, [0, 0, 0], [12, 8, 12]); e(0xffffff, 5, [0, 1, -5.8], [8, 3, .1]); e(0xffffff, 3, [0, 3.9, 0], [6, .1, 6]); e(0x8a6a48, .8, [0, -3.9, 0], [12, .1, 12]);
    const t = pm.fromScene(s, .03).texture; pm.dispose(); return t;
  }
  return { build, env, outside(v) { const c = group.getObjectByName('city'); if (c) c.visible = v; } };
}
