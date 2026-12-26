/* العالم: ألواح كرتون قابلة للطي، جسور، مبانٍ، ومناطق الخطر */
window.SR = window.SR || {};
(() => {
const T = 22, N = 16, HALF = T * N / 2;
SR.MAP = { T, N, HALF };
/* عشر خرائط، يعاد توزيع تضاريسها كل 14 يوماً */
const NAMES = ['حارة الكرتون القديمة','برج الدبابيس العملاق','مصنع الورق المطوي','وادي المقصات','مطار الطائرات الورقية'];
const THEMES = [
  ['أرض الوادي الكبير',['#d6b374','#a9c976'],1,0,{}], ['أرخبيل الكرتون',['#e2c47f','#8fc4a0'],2,1,{ sea:'#2f8fd0' }], ['المدينة المتقاطعة',['#b9b0a3','#9d9a94'],1,1,{ towers:.3 }],
  ['صحراء الدبابيس',['#e8bf6f','#dca957'],0,1,{ towers:.04 }], ['الغابة المطوية',['#7cab52','#93bd62'],1,0,{ trees:.6 }], ['قمم الثلج الورقي',['#eef4f8','#d3e2ee'],2,0,{ sea:'#9cc9e8' }],
  ['بركان اللاصق',['#6b4f45','#7d5a4a'],1,2,{ sea:'#e2571e' }], ['ناطحات نيون',['#565a7a','#474b68'],2,2,{ towers:.55, sea:'#2a1b4a' }], ['قرية الحصاد',['#d9b45a','#a8bd5c'],0,1,{ trees:.35, towers:.02 }], ['ميناء القراصنة',['#c9995f','#b7884f'],3,0,{ sea:'#1d6f9c' }]
];
SR.rand = Math.random;
const rng = SR.rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
SR.mapList = (cycle = SR.cycle(14).index, season = SR.game?.seasonOverride ?? SR.rotation().index) => [...THEMES, SR.rotationTheme(season)].map(([name, ground, nc, nr, opt], id) => {
  const limited = id === THEMES.length;
  if (limited) cycle = 1000 + season; // الماب الموسمي ثابت طوال موسمه
  const r = rng(cycle * 97 + id * 13 + 5), int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const lines = n => n === 0 ? [] : n === 1 ? [int(6, 9)] : n === 2 ? [int(4, 5), int(10, 11)] : [int(3, 4), int(7, 8), int(11, 12)];
  const bridges = () => [int(1, 2), int(5, 6), int(9, 10), int(13, 14)];
  const cols = lines(nc), rows = lines(nr);
  const free = (v, list) => { while (list.includes(v)) v = (v + 1) % 16; return v; };
  const places = [[3,3],[12,3],[3,12],[8,8],[12,12]].map(([i, j], k) => ({ name:NAMES[k], i:free(i + int(-1, 1), cols), j:free(j + int(-1, 1), rows) }));
  return Object.assign({ id, limited, name, ground, cols, rows, colBridges:bridges(), rowBridges:bridges(), places, seed:cycle * 31 + id }, opt);
});
SR.getMap = id => SR.mapList()[id] || SR.mapList()[0];
SR.currentMap = () => { const s = SR.game.save.settings; return SR.getMap(SR.game.mapOverride ?? (s.map === 'random' ? 0 : +s.map)); };
const BOX = new THREE.BoxGeometry(1, 1, 1), EDGES = new THREE.EdgesGeometry(BOX);
const LINE = new THREE.LineBasicMaterial({ color:'#2b1d10' });
const cache = {};
function paperTexture(color, windows) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(90,55,20,.09)';
  for (let x = 0; x < 128; x += 9) g.fillRect(x, 0, 3, 128);
  for (let k = 0; k < 500; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random()*128, Math.random()*128, 2, 2); }
  if (windows) {
    g.strokeStyle = '#2b1d10'; g.lineWidth = 4;
    [[20,28],[78,28],[20,78]].forEach(([x,y]) => { g.fillStyle = '#4a3320'; g.fillRect(x,y,26,30); g.strokeRect(x,y,26,30); });
    g.save(); g.translate(92,96); g.rotate(-.4); g.fillStyle = '#ffd54acc'; g.fillRect(-22,-7,44,14); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const mat = SR.mat = (color, windows) => {
  if (SR.real) return SR.look.material(color, windows);
  const key = color + !!windows + !!SR.bumpy;
  if (cache[key]) return cache[key];
  const map = paperTexture(color, windows);
  return cache[key] = SR.bumpy ? new THREE.MeshPhongMaterial({ map, bumpMap:map, bumpScale:.12, shininess:4 }) : new THREE.MeshLambertMaterial({ map });
};
const box = SR.box = (parent, w, h, d, color, x, y, z, windows) => {
  const m = new THREE.Mesh(BOX, mat(color, windows));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  if (!SR.real || (SR.carton && Math.max(w, d) < 18)) m.add(new THREE.LineSegments(EDGES, LINE));
  parent.add(m); return m;
};
const FLAT_BOX = BOX.toNonIndexed();
function merge(geos, keys) {
  const out = new THREE.BufferGeometry();
  for (const k of keys) {
    const arr = new Float32Array(geos.reduce((n, g) => n + g.attributes[k].array.length, 0));
    let at = 0;
    for (const g of geos) { arr.set(g.attributes[k].array, at); at += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, geos[0].attributes[k].itemSize));
  }
  out.userData.own = true;
  geos.forEach(g => g.dispose());
  return out;
}
function bake(group) {
  const byMat = new Map(), lines = [];
  for (const o of [...group.children]) {
    if (!o.isMesh || o.geometry !== BOX) continue;
    o.updateMatrix();
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    const geo = FLAT_BOX.clone();
    if (o.material.userData.tile) SR.look.scaleUV(geo, o.scale.x, o.scale.y, o.scale.z, o.material.userData.tile, o.material.userData.kind === 'facade');
    byMat.get(o.material).push(geo.applyMatrix4(o.matrix));
    if (o.children.length) lines.push(EDGES.clone().applyMatrix4(o.matrix));
    group.remove(o);
  }
  byMat.forEach((geos, m) => { const mesh = new THREE.Mesh(merge(geos, ['position', 'normal', 'uv']), m); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); });
  if (lines.length) group.add(new THREE.LineSegments(merge(lines, ['position']), LINE));
}
const release = root => root.traverse(o => { if (o.geometry && o.geometry.userData.own) o.geometry.dispose(); });
const CIRCLE = new THREE.CircleGeometry(1, 20);
const CONE = new THREE.ConeGeometry(.7, 1, 5);
const flat = {};
const flatMat = c => flat[c] || (flat[c] = new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:.55, side:THREE.DoubleSide, depthWrite:false }));
function label(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f4e9cf'; g.fillRect(4, 4, 504, 88); g.lineWidth = 7; g.strokeStyle = '#2b1d10'; g.strokeRect(4, 4, 504, 88);
  g.fillStyle = '#2b1d10'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText(text, 256, 50);
  const map = new THREE.CanvasTexture(c); if (SR.real) map.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map }));
  s.scale.set(16, 3, 1); return s;
}
const rnd = (a, b) => a + SR.rand() * (b - a);
const pick = a => a[SR.rand() * a.length | 0];

SR.World = class {
  constructor(scene, season) {
    this.scene = scene; this.season = season;
    this.group = new THREE.Group(); scene.add(this.group);
    this.labels = []; this.houses = []; this.tiles = []; this.bridges = []; this.solids = []; this.zones = []; this.towers = []; this.machines = []; this.falling = [];
    this.bounds = { x0:0, x1:N-1, z0:0, z1:N-1 };
    // أعمدة الفراغ: وادي المقصات دائماً، وجزر إضافية في مايو
    const map = this.map = SR.currentMap();
    if (SR.real) { SR.look.grounds = [...map.ground, season.ground].filter(Boolean); SR.look.seas = [map.sea, '#3f9fe0'].filter(Boolean); }
    this.gapCols = map.cols; this.gapRows = season.islands && !map.rows.length ? [9] : map.rows;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const gap = this.gapCols.includes(i) || this.gapRows.includes(j);
      const t = { i, j, alive: !gap, warn:false, pinned:0, group:null, slab:null };
      this.tiles.push(t);
      if (gap) continue;
      const g = new THREE.Group(); g.position.set(this.cx(i), 0, this.cx(j));
      t.slab = box(g, T, 1.2, T, (season.dark || season.zone === 'snow' ? season.ground : map.ground)[(i * 7 + j * 3) % 5 ? 0 : 1], 0, -.6, 0);
      box(g, T - .2, 5, T - .2, '#a9783f', 0, -3.7, 0);
      box(g, T - .1, .35, T - .1, '#d9b98a', 0, -3.2, 0);
      t.group = g; this.group.add(g);
      if (SR.real) { const top = t.slab.material; if (top.userData.kind === 'grass') t.grass = (season.dark || season.zone === 'snow' ? season.ground : map.ground)[(i * 7 + j * 3) % 5 ? 0 : 1]; }
    }
    this.gapCols.forEach(i => map.colBridges.forEach(j => { if (!this.gapRows.includes(j)) this.addBridge(i, j, true); }));
    this.gapRows.forEach(j => (map.rowBridges.length ? map.rowBridges : [2, 9, 13]).forEach(i => { if (!this.gapCols.includes(i)) this.addBridge(i, j, false); }));
    this.populate();
    this.scenery();
    new Set(this.solids.map(o => o.meshes[0])).forEach(bake);
    this.houses.forEach(h => bake(h.roof));
    this.tiles.forEach(t => t.group && bake(t.group));
    this.bridges.forEach(b => bake(b.group));
    this.group.children.forEach(c => c.isGroup && !this.tiles.some(t => t.group === c) && !this.bridges.some(b => b.group === c) && bake(c));
  }
  cx(i) { return -HALF + T * i + T / 2; }
  idx(x) { return Math.floor((x + HALF) / T); }
  tileAt(x, z) { const i = this.idx(x), j = this.idx(z); return i >= 0 && j >= 0 && i < N && j < N ? this.tiles[i * N + j] : null; }
  bridgeAt(x, z) { return this.bridges.find(b => b.alive && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd); }
  ground(x, z) { const t = this.tileAt(x, z); return !!(t && t.alive) || !!this.bridgeAt(x, z); }
  addBridge(i, j, alongX) {
    const g = new THREE.Group(), x = this.cx(i), z = this.cx(j);
    g.position.set(x, 0, z); if (!alongX) g.rotation.y = Math.PI / 2;
    box(g, T + 1, 0.6, 6, '#a9783f', 0, -0.3, 0);
    for (let k = -T/2; k <= T/2; k += 4.4) for (const s of [-3, 3]) box(g, .4, 2, .4, '#8a5a2b', k, 1, s);
    for (const s of [-3, 3]) box(g, T, .35, .35, '#8a5a2b', 0, 1.9, s);
    this.group.add(g);
    this.bridges.push({ i, j, x, z, hw: alongX ? T/2 + 1 : 3, hd: alongX ? 3 : T/2 + 1, alongX, alive:true, group:g });
  }
  /* بيت يُدخل إليه: جدران بباب، وسقف يختفي وأنت داخله */
  addHouse(t, dx, dz, w, h, d, color) {
    const g = new THREE.Group(), top = new THREE.Group(); t.group.add(g); g.add(top);
    const low = 3, th = .45, door = 3.2, side = (w - door) / 2;
    box(g, w, .1, d, '#b9925f', dx, .06, dz); box(g, w * .5, .04, d * .4, pick(['#e74c3c','#3f9fe0','#58d68d','#f28ab2']), dx, .14, dz);
    const walls = [[dx, dz - d/2 + th/2, w, th], [dx - w/2 + th/2, dz, th, d], [dx + w/2 - th/2, dz, th, d], [dx - (door + side)/2, dz + d/2 - th/2, side, th], [dx + (door + side)/2, dz + d/2 - th/2, side, th]];
    for (const [x, z, ww, dd] of walls) { box(g, ww, low, dd, color, x, low/2, z); box(top, ww, h - low, dd, color, x, (h + low)/2, z, true); }
    box(top, door, h - low, th, color, dx, (h + low)/2, dz + d/2 - th/2);
    // إطار الباب والمظلة
    for (const s of [-1, 1]) box(g, .25, low, .6, '#4a3320', dx + s * door/2, low/2, dz + d/2 - th/2);
    box(top, door + .6, .2, 1.3, pick(['#e74c3c','#3f9fe0','#ffd54a','#58d68d']), dx, low + .1, dz + d/2 + .5).rotation.x = .3;
    box(top, w + .8, .5, d + .8, '#c9a877', dx, h + .25, dz);
    if (SR.carton) for (const s of [-1, 1]) { box(top, w, .12, d * .34, '#c9a877', dx, h + 1.05, dz + s * (d/2 + .3)).rotation.x = -s * .6; box(top, w * .26, .12, d, '#d9b98a', dx + s * (w/2 + .25), h + .95, dz).rotation.z = s * .55; }
    // أثاث: رف وطاولة وصندوق
    box(g, 1.6, .15, .9, '#8a5a2b', dx - w/2 + 1.4, 1, dz - d/2 + 1); box(g, .2, 1, .2, '#8a5a2b', dx - w/2 + 1.4, .5, dz - d/2 + 1);
    box(g, .9, .9, .9, '#c9a877', dx + w/2 - 1, .5, dz - d/2 + 1);
    const x = this.cx(t.i) + dx, z = this.cx(t.j) + dz;
    const house = { t, x, z, hw:w/2, hd:d/2, h:h + .5, top:SR.carton ? h + 1.8 : h + .5, alive:true, group:g, roof:top };
    this.houses.push(house);
    for (const [wx, wz, ww, dd] of walls) this.solids.push({ t, house, x:this.cx(t.i) + wx, z:this.cx(t.j) + wz, hw:ww/2, hd:dd/2, h:house.h, top:house.top, alive:true, meshes:[g] });
  }
  addBuilding(t, dx, dz, w, h, d, color) {
    if (w > 4) { this.addHouse(t, dx, dz, w, h, d, color); return; }
    const g = new THREE.Group(); t.group.add(g);
    box(g, w, h, d, color, dx, h/2, dz, true);
    box(g, w + .8, .5, d + .8, '#c9a877', dx, h + .25, dz);
    if (SR.carton && w > 2) {
      // ألسنة الصندوق المفتوحة فوق السطح
      for (const s of [-1, 1]) {
        box(g, w, .12, d * .34, '#c9a877', dx, h + 1.05, dz + s * (d / 2 + .3)).rotation.x = -s * .6;
        box(g, w * .26, .12, d, '#d9b98a', dx + s * (w / 2 + .25), h + .95, dz).rotation.z = s * .55;
      }
    }
    if (w > 4) {
      box(g, 1.5, 2.4, .2, '#4a3320', dx + w*.18, 1.2, dz + d/2 + .05);
      box(g, 2.4, .2, 1.3, pick(['#e74c3c','#3f9fe0','#ffd54a','#58d68d']), dx + w*.18, 2.8, dz + d/2 + .6).rotation.x = .3;
      for (const s of [-1, 1]) { box(g, w + .2, .5, .25, '#c9a877', dx, h + .72, dz + s*d/2); box(g, .25, .5, d, '#c9a877', dx + s*w/2, h + .72, dz); }
      box(g, 1.4, 1.1, 1.4, '#b9925f', dx - w*.2, h + 1.05, dz - d*.15).rotation.y = rnd(0, 1);
      const tape = box(g, 2.2, .55, .08, pick(['#f28ab2','#7fd0e8','#ffd54a']), dx - w*.2, h*.65, dz + d/2 + .08); tape.rotation.z = rnd(-.6, .6);
    } else { box(g, w + .1, .35, d + .1, '#8a5a2b', dx, h*.5, dz); }
    this.solids.push({ t, x: this.cx(t.i) + dx, z: this.cx(t.j) + dz, hw: w/2, hd: d/2, h: h + .5, top: SR.carton ? h + 1.8 : h + .5, alive:true, meshes:[g] });
  }
  populate() {
    const map = this.map, S = this.season, colors = ['#e0a83a','#3f7fb5','#c96a45','#5f9e8f','#b9925f'];
    const at = (i, j) => this.tiles[i * N + j];
    this.tiles.forEach(t => {
      if (!t.alive) return;
      const r = SR.rand();
      if (r < (map.towers ?? .08)) { // برج سكني متعدد الطوابق
        const c = pick(colors); this.addBuilding(t, rnd(-3,3), rnd(-3,3), 7, rnd(10,15), 7, c); }
      else if (r < .65 - (map.trees || .15) - .0) this.addBuilding(t, rnd(-5,5), rnd(-5,5), rnd(5,8), rnd(3.5,7), rnd(5,8), pick(colors));
      else if (r < .65) for (let k = 0; k < 3; k++) this.addBuilding(t, -6 + k*6, rnd(-6,6), 2.6, 2.6, 2.6, '#b9925f');
      else {
        this.addTree(t, 6, 6, S.flowers ? '#f3a6c8' : '#6fae4f');
      }
      for (let k = 0; k < 3; k++) {
        const scrap = box(t.group, rnd(.8,2.4), .06, rnd(.3,.7), pick(['#f28ab2','#ffd54a','#7fd0e8','#f4e9cf']), rnd(-9,9), .11, rnd(-9,9));
        scrap.rotation.y = rnd(0, 6);
      }
      // نستهلك نفس العشوائية مهما كانت جودة الجرافيكس حتى يتطابق العالم بين اللاعبين
      for (let k = 0; k < 11; k++) {
        const v = [rnd(.3,.9), rnd(.2,.6), rnd(.3,.9), pick(['#a9783f','#d9b98a','#8a6a45']), rnd(-10,10), rnd(-10,10), rnd(0,3)];
        if (k < (SR.detail || 0)) box(t.group, v[0], v[1], v[2], v[3], v[4], .2, v[5]).rotation.y = v[6];
      }
      if (SR.rand() < .25) { const z = rnd(-9,9); for (let k = 0; k < 4; k++) box(t.group, .25, 1.2, .25, '#8a5a2b', -10 + k*1.6, .6, z); box(t.group, 5.2, .2, .15, '#a9783f', -7.6, .9, z); }
      for (let k = 0; k < 4; k++) box(t.group, rnd(1,3), .5, rnd(.3,.8), '#d9b98a', rnd(-9,9), -.31, (k % 2 ? 1 : -1) * T/2).rotation.z = rnd(-.25,.25);
      if (S.flowers) for (let k = 0; k < 6; k++) box(t.group, .5, .5, .5, pick(['#ff7aa8','#fff176','#ffffff']), rnd(-10,10), .25, rnd(-10,10));
    });
    this.map.places.forEach((p, n) => {
      const t = at(p.i, p.j).alive ? at(p.i, p.j) : at(p.i + 1, p.j);
      const l = label(p.name); l.position.set(this.cx(t.i), n === 1 ? 30 : 15, this.cx(t.j)); this.group.add(l); this.labels.push(l);
      if (n === 1 || n === 0) this.addTower(t, -7, 7, n === 1 ? 22 : 11);
      if (n === 1) { const pin = box(t.group, 5, 3, 5, '#e8742c', -7, 25, 7); pin.rotation.y = .7; }
      if (n === 2) for (const dx of [-7, 7]) this.addBuilding(t, dx, -7, 4, 11, 4, '#9c8a6a');
      if (n === 4) {
        box(t.group, 20, .12, 7, '#6e6a66', 0, .1, 0);
        for (let k = -8; k <= 8; k += 4) box(t.group, 2, .05, .5, '#f4e9cf', k, .2, 0);
        this.addTower(t, 8, 8, 9);
      }
    });
    if (S.flood) for (let i = 0; i < N; i++) if (at(i, 3).alive) box(at(i, 3).group, T, .15, 8, '#3f9fe0', 0, .12, 0);
    if (S.lanterns) this.tiles.forEach(t => { if (t.alive && (t.i + t.j) % 3 === 0) { box(t.group, .3, 4, .3, '#3a2a1a', -8, 2, -8); const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color:'#ffb347' })); m.scale.set(1.3,1.7,1.3); m.position.set(-8,4.6,-8); t.group.add(m); } });
    if (S.gears) for (let k = 0; k < 14; k++) this.addMachine(k % 2 === 0);
    if (S.zone && S.zone !== 'snow') for (let k = 0; k < 16; k++) this.addZone(S.zone);
  }
  /* قاع الوادي وجبال وغيوم الكرتون */
  scenery() {
    const floor = new THREE.Mesh(BOX, mat(this.map.sea || (this.season.islands ? '#3f9fe0' : '#8a6a45')));
    floor.scale.set(900, 1, 900); floor.position.y = -34;
    if (SR.real && floor.material.userData.tile) { floor.geometry = SR.look.scaleUV(BOX.toNonIndexed(), 900, 1, 900, floor.material.userData.tile); floor.geometry.userData.own = true; floor.receiveShadow = true; } this.group.add(floor);
    for (let k = 0; k < 34; k++) {
      const a = k / 34 * Math.PI * 2, r = HALF + rnd(55, 100), h = rnd(30, 62);
      const m = new THREE.Mesh(CONE, mat(k % 2 ? '#c99a62' : '#b58552'));
      m.scale.set(rnd(20, 34), h, rnd(20, 34)); if (SR.real) { m.geometry = SR.look.mountainGeo(); m.material = SR.look.mountainMat(); }
      m.position.set(Math.cos(a) * r, -34 + h / 2, Math.sin(a) * r); m.rotation.y = rnd(0, 3);
      this.group.add(m);
    }
    for (let k = 0; k < 14; k++) {
      const g = new THREE.Group(); g.position.set(rnd(-200, 200), rnd(48, 75), rnd(-200, 200));
      for (let n = 0; n < 3; n++) {
        const w = rnd(9, 15), h = rnd(3, 5);
        if (!SR.real) box(g, w, h, 1, '#f8f2e2', n * 7 - 7, n === 1 ? 2 : 0, n * .3);
        else { const c = SR.look.cloud(); c.scale.set(w * 2.4, h * 3, 1); c.position.set(n * 9 - 9, n === 1 ? 2 : 0, n * .3); g.add(c); }
      }
      this.group.add(g);
    }
    // طريق مرسوم على الألواح
    this.tiles.forEach(t => { if (t.alive && t.j === 6) { box(t.group, T, .08, 5, '#77716a', 0, .05, 0); for (const x of [-7, 0, 7]) box(t.group, 3, .05, .35, '#f4e9cf', x, .12, 0); } });
  }
  addTower(t, dx, dz, h) {
    for (const a of [-1.6, 1.6]) for (const b of [-1.6, 1.6]) box(t.group, .5, h, .5, '#a9783f', dx + a, h/2, dz + b);
    box(t.group, 5, .5, 5, '#c9a877', dx, h, dz); box(t.group, 6, .6, 6, '#8a5a2b', dx, h + 3.2, dz);
    for (const a of [-2.2, 2.2]) box(t.group, .3, 3, .3, '#8a5a2b', dx + a, h + 1.6, dz);
    this.towers.push({ t, x: this.cx(t.i) + dx, z: this.cx(t.j) + dz, h });
  }
  addTree(t, dx, dz, color) {
    const g = new THREE.Group(); t.group.add(g);
    box(g, .7, 3, .7, '#8a5a2b', dx, 1.5, dz);
    const real = SR.real, tree = SR.carton ? SR.look.cartonTree(color) : new THREE.Mesh(real ? SR.look.crownGeo() : new THREE.IcosahedronGeometry(2.4, 0), mat(color));
    tree.position.set(dx, 4.4, dz);
    if (real) { const h = SR.look.hash(t.i, t.j); tree.rotation.y = h * 6.3; tree.scale.setScalar(.85 + h * .35); tree.traverse(o => { o.castShadow = o.receiveShadow = true; }); }
    g.add(tree);
    this.solids.push({ t, x:this.cx(t.i) + dx, z:this.cx(t.j) + dz, hw:.4, hd:.4, h:3, alive:true, thin:true, meshes:[g] });
  }
  randomTile() { const a = this.tiles.filter(t => t.alive && !t.warn); return a.length ? pick(a) : null; }
  addMachine(isGear) {
    const t = this.randomTile(); if (!t) return;
    const m = { t, isGear, x: this.cx(t.i) + rnd(-5,5), z: this.cx(t.j) + rnd(-5,5), r: 3.5, phase: rnd(0, 6), mesh:null, active:false };
    const g = new THREE.Group(); g.position.set(m.x - this.cx(t.i), 0, m.z - this.cx(t.j));
    if (isGear) { for (let k = 0; k < 4; k++) box(g, 7, .8, 1.2, '#c9a227', 0, .5, 0).rotation.y = k * Math.PI / 4; m.mesh = g; }
    else { for (const s of [-3.6, 3.6]) box(g, .8, 9, .8, '#6e6a66', s, 4.5, 0); m.mesh = box(g, 6, 2, 6, '#b5523b', 0, 7, 0); }
    t.group.add(g); this.machines.push(m);
  }
  addZone(kind, x, z, life = Infinity) {
    let t = x === undefined ? this.randomTile() : this.tileAt(x, z);
    if (!t || !t.alive) return;
    if (x === undefined) { x = this.cx(t.i) + rnd(-7,7); z = this.cx(t.j) + rnd(-7,7); }
    const color = { pollen:'#ffe135', fire:'#ff5a1f', circuit:'#2ff5e0', snow:'#ffffff', smoke:'#555566' }[kind];
    const m = new THREE.Mesh(CIRCLE, flatMat(color));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .25 + SR.rand()*.05, z);
    const r = kind === 'smoke' ? 7 : kind === 'snow' ? 8 : kind === 'fire' ? 2.5 : 4.5;
    m.scale.set(r, r, 1); this.group.add(m);
    this.zones.push({ kind, x, z, r, t, mesh:m, life, warm: kind === 'snow' ? 2.5 : 0 });
  }
  removeZone(z) { this.group.remove(z.mesh); this.zones.splice(this.zones.indexOf(z), 1); }
  /* الخط الخارجي التالي الذي سينطوي */
  nextLine(step) {
    const b = this.bounds, w = b.x1 - b.x0 + 1, d = b.z1 - b.z0 + 1;
    if (w <= 2 && d <= 2) return null;
    const sides = [];
    if (w > 2) sides.push('x0', 'x1');
    if (d > 2) sides.push('z0', 'z1');
    if (this.season.westFirst && w > 2 && step % 2 === 0) return 'x0';
    return sides[Math.floor((this.rng || Math.random)() * sides.length)];
  }
  warnLine(side) {
    const axis = side[0] === 'x' ? 'i' : 'j';
    this.tiles.forEach(t => { if (t.alive && t[axis] === this.bounds[side]) t.warn = true; });
  }
  foldLine(side) {
    const axis = side[0] === 'x' ? 'i' : 'j', v = this.bounds[side];
    this.tiles.forEach(t => { if (t.alive && t[axis] === v && t.pinned <= 0) this.dropTile(t, side); });
    this.bridges.forEach(b => { if (b.alive && b[axis] === v) this.cutBridge(b); });
    this.bounds[side] += side[1] === '0' ? 1 : -1;
  }
  dropTile(t, side) {
    if (!t.alive) return;
    t.alive = false; t.warn = false;
    this.solids.forEach(s => { if (s.t === t) s.alive = false; });
    this.zones.filter(z => z.t === t).forEach(z => this.removeZone(z));
    this.falling.push({ g: t.group, side: side || 'x0', time: 0, base: t.group.position.clone() });
  }
  cutBridge(b) { if (!b.alive) return; b.alive = false; this.falling.push({ g: b.group, side:'z0', time:0, base: b.group.position.clone() }); }
  collapse(solid) {
    const h = solid.house;
    if (h) { h.alive = false; h.group.visible = false; this.solids.forEach(s => { if (s.house === h) s.alive = false; }); return; }
    solid.alive = false; solid.meshes.forEach(m => m.visible = false);
  }
  houseAt(x, z) { return this.houses.find(h => h.alive && Math.abs(x - h.x) < h.hw && Math.abs(z - h.z) < h.hd); }
  /* دفع دائرة خارج المباني */
  collide(p, radius) {
    if (p.y > 12) return;
    for (const s of this.solids) {
      if (!s.alive || p.y >= s.h - .1) continue;
      const dx = p.x - s.x, dz = p.z - s.z, px = s.hw + radius - Math.abs(dx), pz = s.hd + radius - Math.abs(dz);
      if (px > 0 && pz > 0) { if (px < pz) p.x += Math.sign(dx || 1) * px; else p.z += Math.sign(dz || 1) * pz; }
    }
  }
  blocked(x, y, z) { return this.solids.some(s => s.alive && y < s.h && Math.abs(x - s.x) < s.hw && Math.abs(z - s.z) < s.hd); }
  update(dt, time) {
    for (const t of this.tiles) {
      if (!t.alive) continue;
      if (t.pinned > 0) { t.pinned -= dt; if (t.pinned <= 0 && t.pinMesh) { t.group.remove(t.pinMesh); t.pinMesh = null; } }
      t.group.position.y = t.warn && t.pinned <= 0 ? Math.sin(time * 22) * .14 : 0;
      // ألواح الصف المطوي التي كانت مثبتة تسقط بعد انتهاء الدبوس
      const b = this.bounds;
      if (t.pinned <= 0 && (t.i < b.x0 || t.i > b.x1 || t.j < b.z0 || t.j > b.z1)) this.dropTile(t, t.i < b.x0 ? 'x0' : t.i > b.x1 ? 'x1' : t.j < b.z0 ? 'z0' : 'z1');
    }
    for (let k = this.falling.length - 1; k >= 0; k--) {
      const f = this.falling[k]; f.time += dt;
      const sign = f.side[1] === '0' ? 1 : -1, axis = f.side[0];
      const hold = this.season.origami ? 1.1 : 1.8, max = this.season.origami ? 3 : 1.7;
      const u = Math.min(1, f.time / hold), angle = max * u * u * (3 - 2 * u), drop = Math.max(0, f.time - hold);
      // المفصل على الحافة الداخلية للوح
      const h = T / 2, ox = -sign * h * Math.cos(angle), oy = h * Math.sin(angle);
      const along = axis === 'x' ? 'x' : 'z';
      f.g.position[along] = f.base[along] + sign * h + ox;
      f.g.position.y = oy - drop * drop * 45;
      if (axis === 'x') f.g.rotation.z = -sign * angle; else f.g.rotation.x = sign * angle;
      if (f.time > hold + 1.4) { release(f.g); this.group.remove(f.g); this.falling.splice(k, 1); }
    }
    for (const m of this.machines) {
      if (!m.t.alive) continue;
      if (m.isGear) { m.mesh.rotation.y += dt * 2.5; m.active = true; }
      else { const c = (time + m.phase) % 4; m.mesh.position.y = c < 3 ? 7 : c < 3.4 ? 7 - (c - 3) * 15 : 1; m.active = c > 3.3; }
    }
  }
  dispose() {
    this.scene.remove(this.group);
    this.labels.forEach(l => { l.material.map.dispose(); l.material.dispose(); });
    this.group.traverse(o => { if (o.geometry && o.geometry.type === 'IcosahedronGeometry') o.geometry.dispose(); });
    release(this.group); this.group.clear(); this.tiles = []; this.solids = []; this.zones = []; this.falling = [];
  }
};
})();
