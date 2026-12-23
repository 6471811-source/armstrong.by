// Крупный план узла: четыре угла плит на перекрестье профилей. Единица = 1 мм, размеры реальные
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

export function createEdge(host, edge, color) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement); renderer.domElement.style.touchAction = 'pan-y';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc3cac9);
  const cam = new THREE.PerspectiveCamera(32, 1, 10, 3000), ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enableDamping = !still; ctl.enablePan = ctl.enableZoom = false; ctl.minPolarAngle = Math.PI * .53; ctl.maxPolarAngle = Math.PI * .86; ctl.minAzimuthAngle = -1.1; ctl.maxAzimuthAngle = 1.1;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-330, -210, 190); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340, near: 10, far: 1100 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4; scene.add(sun);
  const tex = new THREE.TextureLoader().load('img/t-retail.jpg', () => { dirty = true; }); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  const std = o => new THREE.MeshStandardMaterial({ roughness: .95, ...o });
  const mFace = std({ map: tex }), mSide = std({ color: 0xdcdcd6 }), mCut = std({ color: 0xc9b58d }), mProf = std({}), box = new THREE.BoxGeometry(1, 1, 1);
  let root = new THREE.Group(), dirty = true, visible = true;
  const R = 210, F = 105; // вылет плит назад/вбок и вперёд, до разреза

  function slab(sx, sz, inX, inZ, y0, y1, bev, face) {
    const x1 = R, z1 = sz > 0 ? F : R, g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const low = p.getY(i) < 0, ax = p.getX(i) * sx > 0 ? x1 : inX + (low ? bev : 0), az = p.getZ(i) * sz > 0 ? z1 : inZ + (low ? bev : 0);
      p.setXYZ(i, ax * sx, low ? y0 : y1, az * sz);
      if (Math.abs(n.getY(i)) > .5) uv.setXY(i, ax * sx / 300, az * sz / 300);
    }
    g.computeVertexNormals();
    const cut = i => (i === 4 && sz > 0) || (i === 5 && sz < 0) || (i === 0 && sx > 0) || (i === 1 && sx < 0);
    const m = new THREE.Mesh(g, [0, 1, 2, 3, 4, 5].map(i => i === 3 && face ? mFace : cut(i) ? mCut : mSide)); m.castShadow = m.receiveShadow = true; root.add(m);
  }
  function bar(x, y, z, a, b, c) { const m = new THREE.Mesh(box, mProf); m.position.set(x, y, z); m.scale.set(a, b, c); m.castShadow = m.receiveShadow = true; root.add(m); }
  function setEdge(e) {
    scene.remove(root); root.traverse(o => { if (o.geometry && o.geometry !== box) o.geometry.dispose(); }); root = new THREE.Group(); scene.add(root);
    const f = e.sys, h = f === 15 ? 32 : 33, hc = f === 15 ? 28 : 26, top = e.th - e.drop, L = R + F + 26, zc = (F + 26 - R) / 2;
    bar(0, -.6, zc, f, 1.2, L); bar(0, h / 2 - 4, zc, 1.2, h - 8, L); bar(0, h - 4.5, zc, 6, 9, L);
    for (const s of [-1, 1]) { const w = R + 14, x = s * (w / 2 + .6); bar(x, -.62, 0, w, 1.2, f); bar(x, hc / 2 - 3, 0, w, hc - 6, 1.2); bar(x, hc - 3.5, 0, w - 8, 7, 5); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      slab(sx, sz, 2.5, 2.5, 0, top, 0, !e.drop);
      if (e.drop) slab(sx, sz, f / 2 + .7, f / 2 + .7, -e.drop, .02, e.drop * .27, true);
    }
    dirty = true;
  }
  const setColor = c => { mProf.color.setHex(c.hex); mProf.metalness = c.m * .6; mProf.roughness = c.r; dirty = true; };
  setEdge(edge); setColor(color);
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const k = Math.max(1, 1.35 / cam.aspect); cam.position.set(-165 * k, -230 * k, 480 * k); ctl.target.set(12, 0, -20); ctl.update(); dirty = true;
  }
  new ResizeObserver(resize).observe(host); resize();
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; dirty = true; }).observe(host);
  ctl.addEventListener('change', () => { dirty = true; });
  renderer.setAnimationLoop(() => { if (!visible) return; ctl.update(); if (dirty) { renderer.render(scene, cam); dirty = false; } });
  return { setEdge, setColor };
}
