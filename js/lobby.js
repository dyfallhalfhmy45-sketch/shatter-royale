/* مشهد اللوبي الحي: منصة أوريغامي، دوران 360 وتقريب */
(() => {
const G = SR.game; if (!G.renderer) return;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .1, 600);
scene.background = new THREE.Color('#8fc4e8'); scene.fog = new THREE.Fog('#8fc4e8', 50, 170);
const sun = new THREE.DirectionalLight('#fff1d0', .65); sun.position.set(8, 16, 10); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left:-9, right:9, top:9, bottom:-9 });
scene.add(new THREE.HemisphereLight('#ffffff', '#8a6a45', SR.toon ? .5 : SR.real ? .35 : .72), sun);
const M = c => SR.toon ? SR.toonMat(c) : SR.real
  ? new THREE.MeshStandardMaterial({ color:new THREE.Color(c).convertSRGBToLinear(), roughness:.7, envMapIntensity:.55 })
  : new THREE.MeshLambertMaterial({ color:new THREE.Color(c).convertSRGBToLinear(), flatShading:true });
let sky = null;
if (SR.real) {
  SR.look.grounds = ['#7cab52']; SR.look.seas = [];
  sky = SR.look.sky(); scene.add(sky); scene.environment = SR.look.env(G.renderer);
  scene.fog.color.copy(SR.look.tint(sky, '#8fc4e8')); scene.background.copy(scene.fog.color);
  sun.intensity = SR.toon ? .65 : 1.25; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
}
/* صندوق بخامة واقعية مكررة حسب أبعاده */
function textured(w, h, d, color, windows, x, y, z) {
  const mat = SR.mat(color, windows), geo = SR.look.scaleUV(new THREE.BoxGeometry(w, h, d).toNonIndexed(), w, h, d, mat.userData.tile, windows);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
function add(geo, color, x, y, z, parent = scene) { const m = new THREE.Mesh(geo, M(color)); m.position.set(x, y, z); parent.add(m); return m; }
const stage = new THREE.Group(); scene.add(stage);
[['#c9a877', 3.6, 0, .5], ['#e74c3c', 3.15, .3, .14], ['#f4e9cf', 2.9, .4, .12]].forEach(([c, r, y, h]) => { const m = add(new THREE.CylinderGeometry(r, r + .15, h, SR.real ? 64 : 10), c, 0, y - .5 + h / 2, 0, stage); m.receiveShadow = true; });
const hero = SR.makeHero(); stage.add(hero.root);
const show = SR.makeGlider('gl0'); let showId = 'gl0'; scene.add(show);
let glider = show;
const ground = add(new THREE.CylinderGeometry(60, 60, 1, 24), '#9cc474', 0, -1.3, 0); ground.receiveShadow = true;
if (SR.real) { ground.geometry = new THREE.CircleGeometry(75, 48); ground.rotation.x = -Math.PI / 2; ground.position.y = -.8; ground.material = SR.look.material('#7cab52').clone(); ground.material.map = ground.material.map.clone(); if (ground.material.normalMap) ground.material.normalMap = ground.material.normalMap.clone(); for (const t of [ground.material.map, ground.material.normalMap].filter(Boolean)) { t.repeat.set(SR.carton ? 11 : 22, SR.carton ? 11 : 22); t.needsUpdate = true; } }
const cube = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(1, 1, 5);
const rnd = (a, b) => a + Math.random() * (b - a);
const colors = ['#e0a83a', '#3f7fb5', '#c96a45', '#5f9e8f', '#b9925f'];
for (let i = 0; i < 26; i++) {
  const a = i / 26 * Math.PI * 2, r = rnd(20, 36), h = rnd(3, 9), x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (SR.real) {
    if (i % 3) { const w = rnd(3, 5), d = rnd(3, 5), m = textured(w, h, d, colors[i % 5], true, x, h / 2 - .8, z); m.lookAt(0, h / 2 - .8, 0); textured(w + .6, .4, d + .6, '#c9a877', false, x, h - .6, z).rotation.copy(m.rotation); }
    else { textured(.6, 3, .6, '#8a5a2b', false, x, .7, z); const tree = new THREE.Mesh(SR.look.crownGeo(), SR.mat('#6fae4f')); tree.position.set(x, 3.6, z); tree.rotation.y = i; tree.castShadow = true; scene.add(tree); }
  } else {
  if (i % 3) { const m = add(cube, colors[i % 5], x, h / 2 - .8, z); m.scale.set(rnd(3, 5), h, rnd(3, 5)); m.lookAt(0, h / 2 - .8, 0); const roof = add(cube, '#c9a877', x, h - .6, z); roof.scale.set(m.scale.x + .6, .4, m.scale.z + .6); roof.rotation.copy(m.rotation); }
  else { add(cube, '#8a5a2b', x, .7, z).scale.set(.6, 3, .6); add(new THREE.IcosahedronGeometry(2, 0), '#6fae4f', x, 3.6, z); }
  }
  const mtn = add(cone, i % 2 ? '#c99a62' : '#b58552', Math.cos(a + .1) * 70, 8, Math.sin(a + .1) * 70); mtn.scale.set(rnd(8, 16), rnd(14, 30), rnd(8, 16));
  if (SR.real) { mtn.geometry = SR.look.mountainGeo(); mtn.material = SR.look.mountainMat(); mtn.scale.multiply(new THREE.Vector3(1.5, 1.2, 1.5)); }
}
const bits = Array.from({ length:70 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.18, .18), new THREE.MeshBasicMaterial({ color:['#ff5d73', '#ffd54a', '#4ecdc4', '#ffffff'][i % 4], side:THREE.DoubleSide })); m.position.set(rnd(-14, 14), rnd(0, 12), rnd(-14, 8)); scene.add(m); return m; });
const flyers = ['gl1', 'gl3', 'gl0'].map((id, i) => { const g = SR.makeGlider(id); g.scale.setScalar(.7); scene.add(g); return { g, r:15 + i * 5, y:7 + i * 2.5, a:i * 2 }; });

/* أعضاء الفريق يظهرون بشخصياتهم بجانبك مع الاسم والحالة */
const crew = new Map(), SLOTS = [[2.3,.2], [-2.3,.2], [4.3,-.9], [-4.3,-.9], [1.3,-2.3], [-1.3,-2.3], [3.4,-3], [-3.4,-3], [0,-3.6]];
function label(name, ready) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f4e9cf'; g.strokeStyle = '#2b1a10'; g.lineWidth = 6; g.fillRect(3, 3, 250, 90); g.strokeRect(3, 3, 250, 90);
  g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = '#2b1a10'; g.font = 'bold 34px sans-serif'; g.fillText(name.slice(0, 14), 128, 40);
  g.fillStyle = ready ? '#1d7a35' : '#b3261e'; g.font = 'bold 28px sans-serif'; g.fillText(ready ? '✔ جاهز' : 'غير جاهز', 128, 78);
  const tex = new THREE.CanvasTexture(c); if (SR.real) tex.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, depthTest:false, toneMapped:false })); s.scale.set(1.9, .71, 1); s.renderOrder = 10; return s;
}
function syncCrew(t) {
  const p = SR.social && SR.social.party(), others = p ? p.members.filter(m => m.code !== G.save.code).slice(0, 9) : [];
  for (const [code, c] of crew) if (!others.some(m => m.code === code)) { scene.remove(c.root); c.tag.material.map.dispose(); crew.delete(code); }
  others.forEach((m, i) => {
    let c = crew.get(m.code);
    if (!c) { const root = new THREE.Group(), h = SR.makeHero(); h.set({}); root.add(h.root); scene.add(root); crew.set(m.code, c = { root, h, tag:null, key:'', eq:'' }); }
    const eq = JSON.stringify(m.equip || {}), key = m.name + m.ready;
    if (eq !== c.eq) { c.eq = eq; const load = {}; for (const [k, v] of Object.entries(m.equip || {})) if (SR.item(v) && SR.item(v).cat === k) load[k] = v; c.h.set(load); }
    if (key !== c.key) { c.key = key; if (c.tag) { c.root.remove(c.tag); c.tag.material.map.dispose(); } c.tag = label(m.name, m.ready); c.root.add(c.tag); }
    c.tag.position.set(0, 3.5 + (i % 2) * .35, 0);
    c.root.position.set(SLOTS[i][0], 0, SLOTS[i][1]); c.root.rotation.y = -SLOTS[i][0] * .06;
    SR.animate(c.h, t + i * .7, 'wave', 0);
  });
  return others.length;
}

const L = SR.lobby = { yaw:.25, zoom:11, preview:{}, dance:0, mode:'body', drag:0 };
let t = 0;
L.show = (item) => {
  if (!item) return;
  L.preview[item.cat] = item.id; L.mode = item.cat;
  // الشنطة على الظهر: ندير الشخصية لتظهر
  if (item.cat === 'bag') { L.yaw = Math.PI + .4; L.dance = 0; return; }
  if (Math.cos(L.yaw) < 0) L.yaw = .25;
  if (item.cat !== 'glider') L.dance = 2.2;
};
L.clear = () => { L.preview = {}; L.mode = 'body'; if (Math.cos(L.yaw) < 0) L.yaw = .25; };
L.render = dt => {
  t += dt; L.dance -= dt;
  const load = Object.assign({}, G.save.equip, L.preview);
  hero.set(load);
  if (showId !== load.glider) { scene.remove(glider); glider = SR.makeGlider(load.glider); showId = load.glider; scene.add(glider); }
  const inGlider = L.mode === 'glider';
  glider.visible = true;
  if (inGlider) { glider.position.set(0, 4.3 + Math.sin(t * 2) * .12, 0); glider.rotation.set(0, L.yaw, Math.sin(t) * .08); glider.scale.setScalar(.85); }
  else { glider.position.set(-4.2, 2.6 + Math.sin(t * 1.5) * .2, -2.5); glider.rotation.set(.2, t * .5, .15); glider.scale.setScalar(.55); }
  stage.rotation.y = L.yaw;
  const mates = syncCrew(t);
  const ring = mates > 1 ? 1.7 : mates ? 1.2 : 1; stage.children.forEach(o => { if (o !== hero.root) o.scale.set(ring, 1, ring); });
  SR.animate(hero, t, SR.item(load.fx).look.dance, L.dance > 0 ? 1 : 0);
  const w = window.innerWidth, h = window.innerHeight, portrait = w < h;
  camera.aspect = w / h; camera.fov = portrait ? 56 : 42; camera.updateProjectionMatrix();
  const d = Math.max(L.zoom, mates ? (portrait ? 14 + Math.min(mates, 4) * 2.2 : 11 + Math.min(mates, 6)) : 0) + (inGlider ? 3 : 0), focus = L.zoom < 8 ? 2.1 : inGlider ? 2.6 : 1.5;
  camera.position.set(0, focus + d * .2, d); camera.lookAt(0, focus, 0);
  // على الشاشات العمودية نرفع الشخصية فوق اللوحات
  if (L.mode === 'pass' || portrait || document.querySelector('.passbox')) camera.setViewOffset(w, h, 0, h * (portrait ? .14 : .24), w, h); else camera.clearViewOffset();
  bits.forEach((b, i) => { b.position.y -= dt * (.6 + i % 3 * .3); if (b.position.y < -.5) b.position.y = 12; b.rotation.x += dt * 2; b.rotation.y += dt; });
  flyers.forEach(f => { f.a += dt * .18; f.g.position.set(Math.cos(f.a) * f.r, f.y + Math.sin(f.a * 3), Math.sin(f.a) * f.r - 8); f.g.rotation.set(0, -f.a, .25); });
  SR.look.render(G.renderer, scene, camera, sky, SR.real && !SR.toon && ['high','ultra','epic'].includes(G.save.settings.gfx));
};
/* سحب للدوران، عجلة أو إصبعين للتقريب */
const canvas = document.getElementById('game'), pts = new Map();
let pinch = 0;
const lobbyOn = () => G.state === 'lobby';
const zoom = d => { L.zoom = Math.max(5.5, Math.min(17, L.zoom + d)); };
canvas.addEventListener('pointerdown', e => { if (!lobbyOn()) return; pts.set(e.pointerId, { x:e.clientX, y:e.clientY }); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || !lobbyOn()) return;
  if (pts.size === 1) L.yaw += (e.clientX - p.x) * .012;
  p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom((pinch - d) * .03); pinch = d; }
});
const up = e => { pts.delete(e.pointerId); pinch = 0; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { if (lobbyOn()) zoom(Math.sign(e.deltaY) * .8); }, { passive:true });
})();
