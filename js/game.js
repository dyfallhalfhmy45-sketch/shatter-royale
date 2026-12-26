/* المحرك الرئيسي: آلة الحالات، اللاعب، القتال، الطي، والمواسم */
window.SR = window.SR || {};
(() => {
const rnd = (a, b) => a + SR.rand() * (b - a);
const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- الحفظ ---------- */
const KEY = 'shatterRoyale.v1';
const defaults = () => ({ gems:0, coins:0, xp:0, owned:['body0','gun0','stk0'], body:'body0', gun:'gun0', stk:'stk0', claimed:0,
  best:{ place:0, kills:0, time:0 }, matches:0, wins:0, totalKills:0,
  daily:{ key:'', p:{}, done:{} }, weekly:{ key:'', p:{}, done:{} },
  settings:{ muted:false, volume:.7, level:'normal', season:'auto', sens:1, view:'tpp', team:'solo', gfx:'', mode:'solo', map:'random', play:'bots', name:'' },
  pass:{ key:'', xp:0, premium:false, free:[], paid:[] },
  equip:{ body:'body0', glider:'gl0', gun:'gun0', fx:'fx0', bag:'bag0' }, seenNews:'' });
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') {
      for (const k in d) if (typeof s[k] === typeof d[k] && s[k] !== null) d[k] = (typeof d[k] === 'object' && !Array.isArray(d[k])) ? Object.assign(d[k], s[k]) : s[k];
    }
  } catch (e) { /* التخزين غير متاح أو تالف: نبدأ من جديد */ }
  // ترقية الحفظ القديم
  if (d.equip.body === 'body0' && SR.item(d.body)) d.equip.body = d.body;
  if (d.equip.gun === 'gun0' && SR.item(d.gun)) d.equip.gun = d.gun;
  d.body = 'body0'; d.gun = 'gun0';
  for (const id of Object.values(SR.DEFAULTS)) if (!d.owned.includes(id)) d.owned.push(id);
  for (const k in SR.DEFAULTS) if (!SR.item(d.equip[k]) || !d.owned.includes(d.equip[k])) d.equip[k] = SR.DEFAULTS[k];
  if (!['low','medium','high','ultra','epic'].includes(d.settings.gfx)) d.settings.gfx = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
  return d;
}
const G = SR.game = { state:'menu', save:load(), keys:{}, photos:[], results:null };
SR.MODES = {
  loot:{ name:'الهبوط والبحث', icon:'🪂', desc:'تهبط بلا سلاح وتدوّر على سلاحك', bots:99, loot:true },
  solo:{ name:'كلاسيك فردي', icon:'🏆', desc:'أنت ضد 99 بوتاً', bots:99 }, squad:{ name:'الفرق', icon:'🤝', desc:'أنت و3 بوتات ضد الباقين', bots:99 },
  blitz:{ name:'الخاطف', icon:'⚡', desc:'40 لاعباً وطيّ سريع جداً', bots:39, fold:5 }, sniper:{ name:'القناصة', icon:'🎯', desc:'قناص وقوس فقط', bots:59, weapons:['sniper','crossbow','blade'] },
  swords:{ name:'معركة السيوف', icon:'⚔', desc:'سيوف فقط وسرعة أعلى', bots:49, weapons:['blade'], speed:1.35 }, moon:{ name:'جاذبية القمر', icon:'🌙', desc:'قفز وطيران بجاذبية خفيفة', bots:69, gravity:.35, jump:true },
  boom:{ name:'جنون الصواريخ', icon:'💥', desc:'صواريخ وقنابل بلا حدود', bots:59, weapons:['rocket','launcher','blade'], infinite:true }, gun:{ name:'سباق السلاح', icon:'🔫', desc:'كل إقصاء يبدّل سلاحك، 10 إقصاءات للفوز', bots:59, gungame:true, infinite:true },
  coop:{ name:'تعاوني ضد الموجات', icon:'🛡', desc:'أنت وفريقك ضد 5 موجات بوتات', bots:33, coop:true },
  train:{ name:'التدريب', icon:'🎓', desc:'كل الأسلحة وذخيرة لا تنتهي', bots:12, infinite:true, all:true }
};
const LADDER = ['smg','shotgun','launcher','minigun','crossbow','sniper','rocket','glue','smg','blade'];
const WI = id => SR.WEAPONS.findIndex(w => w.id === id);
/* تقدم الباتل باس: يبدأ من جديد كل شهر */
SR.passState = () => {
  const n = new Date(), key = `${n.getFullYear()}-${n.getMonth()}`, p = G.save.pass;
  if (p.key !== key) Object.assign(p, { key, xp:0, premium:false, free:[], paid:[] });
  return p;
};
G.persist = () => { try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { /* وضع التصفح الخاص */ } };

SR.QUESTS = {
  daily:[ { id:'kills', text:'أقصِ 5 خصوم', goal:5, coins:60 }, { id:'time', text:'ابقَ حياً 180 ثانية إجمالاً', goal:180, coins:50 }, { id:'pins', text:'استخدم 3 دبابيس', goal:3, coins:40 } ],
  weekly:[ { id:'kills', text:'أقصِ 40 خصماً', goal:40, coins:300 }, { id:'cuts', text:'اقطع 5 جسور', goal:5, coins:200 }, { id:'top10', text:'ادخل أفضل 10 ثلاث مرات', goal:3, coins:350 } ]
};
G.refreshQuests = () => {
  const n = new Date(), day = `${n.getFullYear()}-${n.getMonth()+1}-${n.getDate()}`;
  const sunday = new Date(n.getFullYear(), n.getMonth(), n.getDate() - n.getDay());
  const week = `${sunday.getFullYear()}-${sunday.getMonth()+1}-${sunday.getDate()}`;
  if (G.save.daily.key !== day) G.save.daily = { key:day, p:{}, done:{} };
  if (G.save.weekly.key !== week) G.save.weekly = { key:week, p:{}, done:{} };
};
function quest(id, amount) {
  for (const type of ['daily','weekly']) {
    const data = G.save[type];
    for (const q of SR.QUESTS[type]) {
      if (q.id !== id || data.done[id]) continue;
      data.p[id] = (data.p[id] || 0) + amount;
      if (data.p[id] >= q.goal) { data.done[id] = true; G.save.coins += q.coins; toast(`✔ اكتملت المهمة: ${q.text} (+${q.coins})`); G.persist(); }
    }
  }
}

/* ---------- الرسم ---------- */
const canvas = $('game');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' }); }
catch (e) { $('screen').innerHTML = '<div class="card"><h2>متصفحك لا يدعم WebGL</h2></div>'; return; }
renderer.outputEncoding = THREE.sRGBEncoding;
if (SR.real && !SR.toon) { renderer.toneMapping = THREE.ACESFilmicToneMapping; }
const shadows = !matchMedia('(pointer: coarse)').matches;
renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 1, 700);
const hemi = new THREE.HemisphereLight('#ffffff', '#8a6a45', .75);
const sun = new THREE.DirectionalLight('#fff1d0', .55); sun.position.set(40, 80, 30);
scene.add(hemi, sun, sun.target);
sun.castShadow = shadows; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left:-70, right:70, top:70, bottom:-70, near:1, far:220 });
scene.background = new THREE.Color('#9fc6dd');
scene.fog = new THREE.Fog('#9fc6dd', 90, 300);
const pools = new SR.Pools(scene), botSys = new SR.Bots(scene);
G.scene = scene;
const GFX = { low:{ ratio:.8, shadow:0, detail:0, amb:60, bump:false }, medium:{ ratio:1.2, shadow:0, detail:2, amb:130, bump:false }, high:{ ratio:1.5, shadow:1024, detail:4, amb:200, bump:true }, ultra:{ ratio:2, shadow:2048, detail:7, amb:250, bump:true }, epic:{ ratio:2, shadow:4096, detail:11, amb:250, bump:true, cine:true } };
const gfx = () => GFX[G.save.settings.gfx] || GFX.medium;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, gfx().ratio));
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 80 : 65; camera.updateProjectionMatrix();
}
G.renderer = renderer;
G.applyGfx = () => {
  const q = gfx();
  SR.bumpy = q.bump; SR.detail = q.detail;
  renderer.shadowMap.enabled = q.shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = q.shadow > 0;
  if (q.shadow && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  renderer.toneMapping = !SR.toon && (SR.real || q.cine) ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = SR.real ? 1 : 1.15; sky.visible = SR.real || !!q.cine;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  resize();
};
/* قبة سماء متدرجة وشمس */
const sky = SR.real ? SR.look.sky() : new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
  vertexShader:'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader:'varying vec3 p; void main(){ vec3 d = normalize(p); float h = clamp(d.y*1.8,0.,1.); vec3 c = mix(vec3(1.,.82,.62), vec3(.18,.38,.78), h); float s = max(dot(d, normalize(vec3(.4,.35,-.8))),0.); c += vec3(1.,.9,.6)*(pow(s,600.)+pow(s,12.)*.25); gl_FragColor = vec4(c,1.); }' }));
sky.visible = false; scene.add(sky);
if (SR.real) scene.environment = SR.look.env(renderer);
const grass = SR.real && !SR.carton ? SR.look.grass(scene) : null;
const juice = new SR.Juice(scene);
const props = SR.real ? new SR.Props(scene) : null;
const postOn = () => SR.real && !SR.toon && (gfx().shadow > 0);
window.addEventListener('resize', resize);

/* مجسم اللاعب */
const hero = new THREE.Group(), rig = SR.makeHero();
const camoBox = SR.box(hero, 1.7, 1.7, 1.7, '#b9925f', 0, .85, 0);
hero.add(rig.root); scene.add(hero);
G.applySkin = () => rig.set(Object.assign({}, G.save.equip, G.player && { weapon:SR.WEAPONS[G.player.weapon].id }));
/* خطوط الهواء وظل الأرض */
const streakGeo = new THREE.BufferGeometry().setFromPoints([V(-3,4,0), V(-3,4,-4), V(3,4,0), V(3,4,-4), V(-1.5,2,-1), V(-1.5,2,-4), V(1.5,2,-1), V(1.5,2,-4)]);
const streaks = new THREE.LineSegments(streakGeo, new THREE.LineBasicMaterial({ color:'#ffffff', transparent:true, opacity:.7 }));
hero.add(streaks);
const blob = new THREE.Mesh(new THREE.CircleGeometry(1.2, 16), new THREE.MeshBasicMaterial({ color:'#000000', transparent:true, opacity:.28, depthWrite:false }));
blob.rotation.x = -Math.PI / 2; scene.add(blob);

/* البيئة المتطايرة */
const AMB = 250;
const amb = new THREE.InstancedMesh(new THREE.PlaneGeometry(.35, .35), new THREE.MeshBasicMaterial({ side:THREE.DoubleSide }), AMB);
amb.frustumCulled = false; scene.add(amb);
const ambP = Array.from({ length:AMB }, () => V(rnd(-40,40), rnd(0,30), rnd(-40,40)));
const dummy = new THREE.Object3D();
// مجسمات الغنائم في arsenal.js

const skyGliders = [];
function makeSky() {
  const ids = SR.ITEMS.filter(i => i.cat === 'glider').map(i => i.id);
  for (let i = 0; i < 18; i++) { const g = SR.makeGlider(ids[i % ids.length]); g.scale.setScalar(.8); scene.add(g); skyGliders.push({ g, bot:i < 12 ? i * 8 : -1, a:i, r:50 + i * 5, y:30 + i % 5 * 5 }); }
}
function updateSky() {
  for (const s of skyGliders) {
    const b = s.bot >= 0 && G.bots[s.bot];
    if (b && b.alive && b.drop) { s.g.visible = true; s.g.position.set(b.x, b.y + 4, b.z); s.g.rotation.set(0, b.yaw, 0); }
    else if (s.bot < 0) { const a = s.a + G.time * .12; s.g.visible = true; s.g.position.set(Math.cos(a) * s.r, s.y, Math.sin(a) * s.r); s.g.rotation.set(0, -a, .2); }
    else s.g.visible = false;
  }
}

/* ---------- رسائل ---------- */
let toastTimer = 0;
function toast(text, sec = 2.2) { $('toast').textContent = text; toastTimer = sec; }
G.toast = toast;
function feed(text) {
  const d = document.createElement('div'); d.textContent = text; $('feed').prepend(d);
  while ($('feed').children.length > 4) $('feed').lastChild.remove();
}
const near = (o, sound) => { const p = G.player; if (p && Math.hypot(o.x - p.x, o.z - p.z) < 45) SR.audio.sfx(sound); };

const nums = Array.from({ length:14 }, () => { const el = document.createElement('b'); $('nums').appendChild(el); return { el, life:0, p:V(0,0,0) }; });
let numNext = 0, markTime = 0;
function damageNumber(b, n) {
  const o = nums[numNext++ % nums.length];
  o.el.textContent = n; o.life = .8; o.p.set(b.x + rnd(-.5,.5), b.y + 3.2, b.z); markTime = .15;
}
function updateNumbers(dt) {
  markTime -= dt; $('mark').style.opacity = markTime > 0 ? 1 : 0;
  for (const o of nums) {
    o.life -= dt; o.p.y += dt * 2;
    const q = o.p.clone().project(camera), on = o.life > 0 && q.z < 1;
    o.el.style.opacity = on ? Math.min(1, o.life * 2) : 0;
    if (on) o.el.style.transform = `translate(${(q.x + 1) / 2 * window.innerWidth}px,${(1 - q.y) / 2 * window.innerHeight}px)`;
  }
}

/* ---------- بدء المباراة ---------- */
G.cleanup = () => {
  skyGliders.forEach(s => s.g.visible = false); blob.visible = false;
  if (G.world) { G.world.dispose(); G.world = null; }
  (G.pickups || []).forEach(p => scene.remove(p.mesh));
  G.pickups = []; G.bots = []; G.player = null;
  SR.Cars.clear(scene);
  (G.tags || []).forEach(t => { scene.remove(t.s); t.s.material.map.dispose(); t.s.material.dispose(); }); G.tags = [];
  pools.clear(); botSys.render([]); view.visible = false; hero.visible = false;
  G.keys = {}; G.firing = false;
  $('feed').textContent = ''; $('toast').textContent = '';
  nums.forEach(o => { o.life = 0; o.el.style.opacity = 0; });
};
G.newMatch = (online) => {
  G.cleanup(); G.refreshQuests(); G.applyGfx();
  if (!skyGliders.length) makeSky();
  G.net = online || null;
  SR.Coop.stop(); SR.Spectate.reset(); G.seasonOverride = online ? online.season : undefined;
  G.mode = online ? (['loot','coop'].includes(online.mode) ? online.mode : 'solo') : (SR.MODES[G.save.settings.mode] ? G.save.settings.mode : 'solo');
  const M = G.M = SR.MODES[G.mode];
  G.mapOverride = online ? online.map : G.save.settings.map === 'random' ? Math.random() * 11 | 0 : +G.save.settings.map;
  SR.rand = online ? SR.rng(online.seed) : Math.random;
  let W;
  try {
  const idx = SR.seasonIndex(online ? 'auto' : G.save.settings.season), S = G.season = SR.SEASONS[idx];
  scene.background.set(S.sky); scene.fog.color.set(S.sky); scene.fog.near = 90; scene.fog.far = 300;
  hemi.intensity = S.dark ? .45 : .75; sun.intensity = S.dark ? .2 : .55;
  if (SR.real) {
    const horizon = SR.look.tint(sky, S.sky, S.dark);
    scene.fog.color.copy(horizon); scene.background.copy(horizon); scene.fog.near = 120; scene.fog.far = 380;
    hemi.intensity = SR.toon ? (S.dark ? .45 : .5) : S.dark ? .3 : .38; sun.intensity = SR.toon ? (S.dark ? .4 : .65) : S.dark ? .35 : 1.25; hemi.groundColor.set('#6e5a3e').convertSRGBToLinear();
  }
  W = G.world = new SR.World(scene, S);
  const col = new THREE.Color(S.flake); if (SR.real) col.convertSRGBToLinear();
  for (let i = 0; i < AMB; i++) amb.setColorAt(i, col);
  amb.instanceColor.needsUpdate = true;
  G.bots = botSys.spawn(W, online ? online.bots : M.bots);
  G.shooters = [];
  SR.Workshop.prepare(G, !online && !M.loot && !M.weapons && !M.gungame);
  const ammo = {};
  SR.WEAPONS.forEach(w => ammo[w.id] = { clip:w.clip, reserve:w.reserve });
  const open = W.tiles.filter(t => t.alive && t.i > 1 && t.i < 14 && t.j > 1 && t.j < 14);
  const mine = online && online.players.find(p => p.id === online.id);
  const start = open[(online ? mine.team * 37 : SR.rand() * open.length | 0) % open.length];
  const sx = W.cx(start.i) + (online ? (online.id - mine.team) * 2.5 : 0), sz = W.cx(start.j);
  G.player = { x:sx, y:35, z:sz, vx:0, vz:0, vy:0, hp:100, armor:50, alive:true, gliding:true, camo:false, slow:0, weapon:0, cool:0, reload:0, kills:0, pins:2, scissors:2, nades:3, hooks:S.hooks ? 3 : 0, ammo, has:new Set(['launcher','smg','blade', ...(M.all ? SR.WEAPONS.filter(w => w.id !== 'fist' && w.model === w.id).slice(0, 10).map(w => w.id) : []), ...(M.weapons || [])]), step:0, safe:{ x:sx, z:sz } };
  Object.assign(G, { time:0, fold:{ timer:25, side:null, step:0 }, yaw:-Math.PI/2, pitch:.38, eventTimer:6, stormTimer:25, photos:[], capture:null, alive:100, hurt:0 });
  const tiles = W.tiles.filter(t => t.alive);
  for (const b of G.bots) if (Math.hypot(b.x - sx, b.z - sz) < 40) { const far = tiles.filter(t => Math.hypot(W.cx(t.i) - sx, W.cx(t.j) - sz) > 55); const t = far[SR.rand() * far.length | 0]; b.x = W.cx(t.i) + rnd(-8,8); b.z = W.cx(t.j) + rnd(-8,8); W.collide(b, .7); }
  const kinds = ['ammo','ammo','health','armor','pin','nade','scissors'];
  if (!M.weapons && !M.gungame) kinds.push(...SR.WEAPONS.filter(w => !['fist','launcher','smg','blade','snow'].includes(w.id)).map(w => 'w:' + w.id));
  // طور البحث: أغلب الغنائم أسلحة
  const guns = SR.WEAPONS.filter(w => w.id !== 'fist' && w.id !== 'snow' && !w.custom).map(w => 'w:' + w.id), loose = ['ammo','health','armor','pin','nade','scissors'];
  for (let i = 0; i < (M.loot ? 180 : 130); i++) {
    const t = tiles[SR.rand() * tiles.length | 0], pickGun = SR.rand(), pickItem = SR.rand();
    const kind = M.loot ? (i % 5 < 3 ? guns[pickGun * guns.length | 0] : loose[pickItem * loose.length | 0]) : S.gifts && i % 4 === 0 ? 'gift' : kinds[i % kinds.length];
    spawnPickup(kind, t, rnd(-9,9), rnd(-9,9));
  }
  // أغراض داخل البيوت
  for (const h of W.houses) for (let n = h.hw > 3.2 ? 2 : 1; n > 0; n--) {
    const kind = SR.rand() < (M.loot ? .65 : .5) && !M.weapons && !M.gungame ? guns[SR.rand() * guns.length | 0] : loose[SR.rand() * loose.length | 0];
    spawnPickup(kind, h.t, h.x - W.cx(h.t.i) + (n === 2 ? 1 : -.2), h.z - W.cx(h.t.j) + rnd(-.6, .8));
  }
  // إضافات ومخططات تنجمع من الخريطة
  { const tiles = W.tiles.filter(t => t.alive), keys = Object.keys(SR.ATTACHMENTS);
    for (let i = 0; i < 40; i++) spawnPickup('a:' + keys[SR.rand() * keys.length | 0], tiles[SR.rand() * tiles.length | 0], rnd(-8,8), rnd(-8,8));
    for (const h of W.houses) if (SR.rand() < .3) spawnPickup('a:' + keys[SR.rand() * keys.length | 0], h.t, h.x - W.cx(h.t.i) - 1, h.z - W.cx(h.t.j) + 1);
    for (let i = 0; i < 10; i++) { const p = spawnPickup('bp:1', tiles[SR.rand() * tiles.length | 0], rnd(-8,8), rnd(-8,8)); p.bp = SR.Workshop.make(); }
    for (let i = 0; i < 2; i++) { const p = spawnPickup('bp:1', start, i ? 9 : -9, 6); p.bp = SR.Workshop.make(); } }
  // أسلحة قريبة من نقطة الهبوط حتى لا تبقى أعزلاً طويلاً
  if (M.loot) for (let i = 0; i < 5; i++) spawnPickup(['w:pistol','w:rifle','w:shotgun','w:smg','w:spear'][i], start, Math.cos(i * 1.26) * 7, Math.sin(i * 1.26) * 7);
  if (G.mode === 'train') { G.bots.forEach((b, i) => { if (i >= 12) b.alive = false; else { b.x = sx + rnd(-30,30); b.z = sz + rnd(-30,30); if (!W.ground(b.x, b.z)) { b.x = sx; b.z = sz + 8; } } }); G.alive = 13; }
  if (M.weapons) G.player.has = new Set(M.weapons);
  if (M.gungame) G.player.has = new Set([LADDER[0]]);
  if (M.loot) G.player.has = new Set(['fist']);
  G.player.weapon = WI(M.loot ? 'fist' : M.weapons ? M.weapons[0] : M.gungame ? LADDER[0] : 'launcher');
  SR.Combat.start(G); SR.Workshop.equip(G); SR.Melee.reset();
  G.spawn = spawnPickup;
  if (M.loot) G.bots.forEach(b => b.armed = false);
  if (M.bots < 99) G.alive = M.bots + 1;
  const mates = online ? 0 : M.coop ? (G.save.settings.team === 'squad' ? 3 : 1) : G.mode === 'squad' ? 3 : G.mode === 'train' ? 0 : { duo:1, squad:3 }[G.save.settings.team] || 0;
  G.bots.slice(0, mates).forEach((b, i) => { b.ally = true; b.x = sx + i * 4 - 4; b.z = sz + 5; b.y = 35; });
  if (S.holograms) G.bots.slice(3, 11).forEach(b => b.hologram = true);
  SR.Cars.spawn(scene, W);
  if (online) setupOnline(online, open);
  if (M.coop) SR.Coop.start();
  $('lobbyN').textContent = M.coop ? 'تعاوني' : online ? 'أونلاين' : '100 لاعب';
  } finally { SR.rand = Math.random; }
  W.rng = online ? SR.rng(online.seed + 7) : null;
  botSys.paint(G.bots);
  if (props) props.spawn(W, G.player.x, G.player.z);
  juice.reset();
  hero.visible = true; G.applySkin();
  G.setState('playing');
  toast(M.loot ? 'أنت أعزل! اهبط ودوّر على سلاح' : `${online ? 'أونلاين' : M.name} • ${W.map.name} — اهبط بمظلتك!`, 4);
};
function spawnPickup(kind, t, dx, dz) {
  const color = { ammo:'#e8d3a2', health:'#e74c3c', armor:'#4a86c5', pin:'#e8742c', nade:'#5cae4a', scissors:'#bdc3c7', gift:'#ff5d9e' }[kind] || (kind.startsWith('w:') ? SR.weapon(kind.slice(2)).color : '#38bdf8');
  const mesh = SR.pickupModel(kind, color);
  const p = { kind, t, x:G.world.cx(t.i) + dx, z:G.world.cx(t.j) + dz, mesh };
  G.world.collide(Object.assign(p, { y:0 }), 1);
  mesh.position.set(p.x, .8, p.z); mesh.rotation.y = p.x + p.z; scene.add(mesh); G.pickups.push(p);
  return p;
}
function collect(p) {
  const me = G.player;
  let kind = p.kind;
  const extra = SR.Combat.collect(G, p); if (extra !== null) return extra;
  if (kind === 'gift') kind = ['ammo','health','armor','pin','nade','scissors'][Math.random() * 6 | 0];
  if (kind.startsWith('w:')) {
    const w = SR.WEAPONS[WI(kind.slice(2))], a = me.ammo[w.id];
    if (me.has.has(w.id)) { if (w.reserve) a.reserve = Math.min(w.reserve * 2, a.reserve + w.clip * 2); else return false; }
    else {
      // حقيبة من 6 أسلحة: الجديد يحل محل الذي في يدك ويسقط القديم أرضاً
      const carried = [...me.has].filter(id => id !== 'fist');
      if (carried.length >= SR.Combat.slots(G) && !G.M.all) {
        const old = carried.includes(SR.WEAPONS[me.weapon].id) ? SR.WEAPONS[me.weapon].id : carried[0];
        me.has.delete(old); spawnPickup('w:' + old, p.t, p.x - G.world.cx(p.t.i), p.z - G.world.cx(p.t.j)).wait = G.time + 4;
        me.has.add(w.id); me.weapon = WI(w.id); me.reload = 0;
      } else { me.has.add(w.id); if (SR.WEAPONS[me.weapon].id === 'fist') { me.weapon = WI(w.id); me.reload = 0; } }
    }
    SR.audio.sfx('pickup'); toast('حصلت على ' + w.name, 1.4); return true;
  }
  if (kind === 'ammo') SR.WEAPONS.forEach(w => { const a = me.ammo[w.id]; if (w.reserve) a.reserve = Math.min(w.reserve * 2 * SR.Combat.ammoFactor(G), a.reserve + w.clip * 2); });
  if (kind === 'health') { if (me.hp >= 100) return false; me.hp = Math.min(100, me.hp + 40); }
  if (kind === 'armor') { if (me.armor >= 100) return false; me.armor = Math.min(100, me.armor + 35); }
  if (kind === 'pin') me.pins++;
  if (kind === 'nade') me.nades++;
  if (kind === 'scissors') me.scissors++;
  SR.audio.sfx('pickup');
  toast({ ammo:'ذخيرة', health:'+40 صحة', armor:'+35 درع', pin:'+1 دبوس', nade:'+1 قنبلة', scissors:'+1 مقص' }[kind], 1);
  return true;
}

/* ---------- الأونلاين ---------- */
function setupOnline(o, open) {
  const W = G.world, bots = G.bots;
  bots.forEach((b, k) => { b.id = 100 + k; b.bot = true; b.remote = o.host !== o.id; b.name = 'بوت ' + (k + 1); b.hologram = false; });
  for (const p of o.players) {
    if (p.id === o.id) continue;
    const t = open[(p.team * 37) % open.length], ally = p.team === o.players.find(q => q.id === o.id).team;
    bots.push({ id:p.id, name:p.name, remote:true, ally, x:W.cx(t.i) + (p.id - p.team) * 2.5, y:35, z:W.cx(t.j), yaw:0, hp:100, alive:true, slow:0, color:(SR.item(p.equip.body) || SR.item('body0')).look.shirt, bagColor:(SR.item(p.equip.bag) || SR.item('bag0')).look.a });
  }
  // لوحة اسم فوق كل زميل
  G.tags = bots.filter(b => b.ally && b.remote).map(b => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d'); x.fillStyle = '#16a34a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.name, 128, 34);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), depthTest:false }));
    s.scale.set(3.4, .85, 1); scene.add(s); return { s, b };
  });
  G.bots = bots; G.alive = bots.length + 1; G.startAt = performance.now();
}
G.onNet = m => {
  if (!G.net || !G.player) return;
  const find = id => G.bots.find(b => b.id === id);
  if (m.t === 'w') for (const [id, x, y, z, yaw] of m.p) { const b = find(id); if (b && b.remote) { b.x = x; b.y = y; b.z = z; b.yaw = yaw; b.drop = y > 3; } }
  if (m.t === 'hit') {
    if (m.to === G.net.id) { G.player.lastHitBy = m.from; hurt(m.dmg, 'نيران ' + ((find(m.from) || {}).name || 'خصم'), { id:m.from, weapon:'سلاح الخصم', dmg:m.dmg }); }
    else { const b = find(m.to); if (b && !b.remote) G.damageBot(b, m.dmg, { id:m.from }, 'قتال'); }
  }
  if (m.t === 'dead') {
    const b = find(m.id); if (!b || !b.alive) return;
    b.alive = false; G.alive--; pools.burst(V(b.x, Math.max(b.y, 0) + 1.5, b.z), null, 18);
    if (m.by === G.net.id) credit(b, 'قتال'); else feed(`خرج ${b.name}`);
    checkWin();
    if (G.M.coop && !G.player.alive && SR.Coop.lost()) finish(false, 'سقط الفريق');
  }
  if (m.t === 'wave') SR.Coop.onWave(m);
  if (m.t === 'host') SR.Coop.onHost(m.id);
  if (m.t === 'ev') {
    const W = G.world;
    if (m.k === 'bp') { const from = G.bots.find(b => b.id === m.id); if (from && from.ally) SR.Workshop.receive(m.bp, from.name); }
    if (m.k === 'car') { const c = SR.Cars.list[m.n]; SR.Cars.list.forEach(o => { if (o.driver === m.id) o.driver = null; }); if (c && m.on) c.driver = m.id; }
    if (m.k === 'shot') pools.shot({ owner:null, w:{}, dmg:0, pos:V(...m.p), vel:V(...m.v), color:'#fff2b0', size:.22, life:1.2 });
    if (m.k === 'cut') { const br = W.bridges.find(b => b.i === m.i && b.j === m.j); if (br) W.cutBridge(br); }
    if (m.k === 'pin') { const t = W.tiles[m.n]; if (t && t.alive) { t.pinned = 30; addPinMesh(t); } }
    if (m.k === 'pull') { const so = W.solids[m.n]; if (so && so.alive) W.collapse(so); }
  }
};
const send = m => { if (G.net) G.net.send(m); };
let netTime = 0;
function netUpdate(dt) {
  if (!G.net || (netTime += dt) < .08) return;
  netTime = 0;
  const me = G.player, r = v => Math.round(v * 100) / 100;
  if (me.alive) send({ t:'s', p:[r(me.x), r(me.y), r(me.z), r(G.yaw + Math.PI)] });
  if (G.net.host === G.net.id) send({ t:'b', p:G.bots.filter(b => b.bot && b.alive).map(b => [b.id, r(b.x), r(b.y), r(b.z), r(b.yaw)]) });
}
const checkWin = () => { if (!G.M.coop && G.player.alive && !G.bots.some(o => o.alive && !o.ally)) finish(true); };

/* ---------- الضرر والإقصاء ---------- */
function credit(b, cause) {
  const me = G.player;
  me.kills++; quest('kills', 1); SR.audio.sfx('tear'); feed(`أقصيت ${b.name || 'البوت ' + (b.id + 1)}`);
  me.streak = G.time - (me.lastKill || -99) < 8 ? (me.streak || 1) + 1 : 1; me.lastKill = G.time;
  juice.kill(me.streak > 1 ? ['', '', 'ضربة مزدوجة!', 'ثلاثية ورقية!', 'إعصار كرتون!'][Math.min(4, me.streak)] : `💥 أقصيت ${b.name || 'البوت ' + (b.id + 1)}`);
  G.capture = `إقصاء ${me.kills} — ${cause}`;
  if (G.M.gungame) {
    if (me.kills >= LADDER.length) { finish(true); return; }
    const id = LADDER[me.kills]; me.has = new Set([id]); me.weapon = WI(id); me.reload = 0; me.ammo[id].clip = SR.WEAPONS[WI(id)].clip; toast('سلاحك الآن: ' + SR.WEAPONS[WI(id)].name, 1.5);
  }
}
G.eliminate = (b, by, cause) => {
  if (!b.alive || b.remote) return;
  b.alive = false; G.alive--;
  pools.burst(V(b.x, Math.max(b.y, 0) + 1.5, b.z), null, 18);
  send({ t:'dead', id:b.id, by:by === G.player ? G.net && G.net.id : by ? by.id : -1 });
  if (by === G.player) credit(b, cause); else if (Math.random() < .5) feed(`خرج ${b.name || 'البوت ' + (b.id + 1)} (${cause})`);
  checkWin();
};
G.damageBot = (b, dmg, by, cause = 'قتال') => {
  if (!b.alive || (b.ally && by === G.player)) return;
  if (b.remote) {
    // الإصابة تُرسل لصاحب الهدف وهو من يقرر خروجه
    if (by === G.player) { send({ t:'hit', to:b.id, dmg }); if (dmg >= 1) { damageNumber(b, Math.round(dmg)); juice.hit(); } }
    else if (by && by.bot && !by.remote) send({ t:'hit', to:b.id, dmg, bot:by.id });
    return;
  }
  if (b.hologram) { b.hologram = false; b.alive = false; G.alive--; pools.burst(V(b.x, 1.5, b.z), '#5ef2e0', 20); if (by === G.player) toast('هولوغرام مخادع!'); checkWin(); return; }
  b.hp -= dmg;
  if (by === G.player && dmg >= 1) { damageNumber(b, Math.round(dmg)); juice.hit(); }
  if (b.hp <= 0) G.eliminate(b, by, cause);
};
function hurt(dmg, cause, src) {
  const me = G.player;
  if (src) { me.lastSrc = src; me.lastHitBy = src.id; } else if (dmg > 2) me.lastSrc = null;
  if (!me.alive || (G.state !== 'playing' && !G.net)) return;
  if (dmg > 2 && SR.Melee.parrying(G) && SR.WEAPONS[me.weapon].melee) { dmg *= .4; SR.audio.sfx('parry'); }
  const absorbed = Math.min(me.armor, dmg * .6);
  me.armor -= absorbed; me.hp -= (dmg - absorbed) * (me.car ? .5 : 1);
  if (dmg > 2) { G.hurt = .8; SR.audio.sfx('hit'); }
  if (me.hp <= 0) die(cause);
}
G.telegraph = b => { pools.burst(V(b.x, b.y + 3.6, b.z), '#e74c3c', 4, 2); };
G.botMelee = (b, dmg) => {
  const me = G.player;
  if (!me.alive || Math.hypot(me.x - b.x, me.z - b.z) > 3.8) return;
  if (SR.Melee.parrying(G)) {
    const d = Math.hypot(b.x - me.x, b.z - me.z) || 1;
    b.stun = 1.2; b.kx = (b.x - me.x) / d * 14; b.kz = (b.z - me.z) / d * 14;
    SR.audio.sfx('parry'); SR.Combat.flash('صدّيتها!'); return;
  }
  SR.audio.sfx('punch'); hurt(dmg, 'ضربة قريبة', { id:b.id, weapon:'ضربة يد', dmg });
};
function die(cause) {
  const me = G.player;
  if (!me.alive || G.results) return;
  me.alive = false; me.hp = 0;
  pools.burst(V(me.x, Math.max(me.y, 0) + 1.5, me.z), null, 40, 10);
  G.capture = `لحظة خروجك — ${cause}`;
  SR.Spectate.capture(cause);
  send({ t:'dead', id:G.net && G.net.id, by:me.lastHitBy ?? -1 });
  if (G.M.coop && !SR.Coop.lost()) { toast('سقطت! ترجع مع الموجة الجاية', 3); SR.Spectate.start(false); return; }
  finish(false, cause);
}
SR.finish = (won, cause) => finish(won, cause || (won ? "صمدتم لكل الموجات" : "سقط الفريق"));
function finish(won, cause) {
  if (G.results) return;
  if (G.mode === 'train') { G.results = { won, train:true, place:0, coins:0, xp:0, kills:G.player.kills, time:Math.floor(G.time), cause }; G.endTimer = 1.6; return; }
  const me = G.player, place = won ? 1 : G.alive;
  const wave = G.M.coop ? SR.Coop.wave() : 0;
  const coins = G.M.coop ? me.kills * 8 + Math.max(0, wave - 1) * 40 + (won ? 200 : 0) : me.kills * 12 + Math.floor((100 - place) / 2) + (won ? 200 : 0);
  const xp = me.kills * 30 + Math.floor(G.time / 2) + (100 - place) + (won ? 300 : 0);
  const s = G.save;
  s.coins += coins; s.xp += xp; s.matches++; s.totalKills += me.kills; if (won) s.wins++;
  if (G.M.coop) { s.coop = s.coop || { runs:0, best:0, wins:0 }; s.coop.runs++; s.coop.best = Math.max(s.coop.best, won ? SR.Coop.WAVES : wave - 1); if (won) s.coop.wins++; }
  else s.best.place = s.best.place ? Math.min(s.best.place, place) : place;
  s.best.kills = Math.max(s.best.kills, me.kills); s.best.time = Math.max(s.best.time, Math.floor(G.time));
  quest('time', Math.floor(G.time)); if (place <= 10) quest('top10', 1);
  if (won) G.capture = 'لقطة النصر';
  SR.passState().xp += xp;
  G.persist(); if (SR.board) SR.board.submit();
  G.results = { won, place, coins, xp, kills:me.kills, time:Math.floor(G.time), cause, coop:G.M.coop ? Math.min(wave, SR.Coop.WAVES) : 0 };
  if (G.spectating) { SR.Spectate.stop(); }
  G.endTimer = 1.6;
}

/* ---------- الأسلحة ---------- */
function muzzle() { const p = G.player; return V(p.x - Math.sin(G.yaw + .5) * -1.2, p.y + 1.8, p.z - Math.cos(G.yaw + .5) * -1.2); }
function aimDir(from) {
  const f = V(0, 0, -1).applyQuaternion(camera.quaternion);
  let best = null, score = .985;
  for (const b of G.bots) {
    if (!b.alive || b.ally) continue;
    const to = V(b.x - camera.position.x, b.y + 1.6 - camera.position.y, b.z - camera.position.z), d = to.length();
    if (d > 110) continue;
    const dot = to.divideScalar(d).dot(f);
    if (dot > score) { score = dot; best = b; }
  }
  if (best) return V(best.x, best.y + 1.6, best.z).sub(from).normalize();
  return camera.position.clone().addScaledVector(f, 70).sub(from).normalize();
}
G.weaponList = () => SR.WEAPONS.map((w, i) => i).filter(i => G.player.has.has(SR.WEAPONS[i].id) || (SR.WEAPONS[i].id === 'snow' && G.season.snowGun && !G.M.weapons && !G.M.gungame));
G.select = i => {
  const me = G.player;
  if (!me || !G.weaponList().includes(i) || me.weapon === i) return;
  me.weapon = i; me.reload = 0; me.cool = .2; SR.audio.sfx('click');
};
function reload() { SR.Combat.reload(G); }
function fire() {
  const me = G.player, w = SR.WEAPONS[me.weapon], a = me.ammo[w.id];
  if (me.cool > 0 || me.reload > 0 || !me.alive) return;
  const mod = SR.Combat.mods(G);
  if (!w.melee && a.clip <= 0) {
    me.cool = .3; SR.audio.sfx('empty'); SR.Combat.flash('نفدت الذخيرة');
    if (a.reserve > 0) reload(); else { toast('انتهت الذخيرة!'); G.select(G.weaponList().find(i => SR.WEAPONS[i].melee)); }
    return;
  }
  me.cool = w.rate; me.camo = false; if (!w.melee) SR.audio.sfx(mod.quiet ? 'step' : w.sfx);
  if (w.melee) {
    const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
    SR.Melee.attack(G, w);
    pools.burst(V(me.x + fx*2, me.y + 1.5, me.z + fz*2), w.color, 8, 4);
    return;
  }
  a.clip--;
  const from = muzzle(), dir = aimDir(from);
  juice.muzzle(from.x, from.y, from.z);
  for (let n = 0; n < (w.pellets || 1); n++) {
    const d = dir.clone();
    const sp = w.spread * mod.spread;
    d.x += rnd(-sp, sp); d.y += rnd(-sp, sp); d.z += rnd(-sp, sp);
    d.normalize().multiplyScalar(w.speed);
    pools.shot({ owner:me, w, dmg:w.dmg, pos:from, vel:d, color:w.color, size:w.size, life:w.range });
    if (!n) send({ t:'ev', k:'shot', p:from.toArray(), v:d.toArray() });
  }
  pools.burst(from, w.color, 3, 3);
}
function throwNade() {
  const me = G.player;
  if (me.nades <= 0) { toast('لا توجد قنابل'); return; }
  me.nades--; me.camo = false;
  const from = muzzle(), dir = aimDir(from);
  pools.shot({ owner:me, w:{ name:'قنبلة التمزيق', splash:8 }, dmg:70, pos:from, vel:dir.multiplyScalar(28).add(V(0, 9, 0)), gravity:24, grenade:true, smoke:G.season.smoke, color:'#5cae4a', size:.7 });
  SR.audio.sfx('glue');
}
G.botShoot = (b, aim, dmg) => {
  const me = G.player, from = V(b.x, b.y + 1.8, b.z);
  // ثلاثة مهاجمين كحد أقصى في وقت واحد
  G.shooters = G.shooters.filter(s => s.until > G.time && s.b.alive);
  let slot = G.shooters.find(s => s.b === b);
  if (!slot) { if (G.shooters.length >= 3) return; G.shooters.push(slot = { b }); }
  slot.until = G.time + 3;
  if (G.world.blocked((b.x + me.x) / 2, b.y + 1.8, (b.z + me.z) / 2)) return;
  const d = Math.hypot(me.x - b.x, me.z - b.z), err = .5 + d * .085 / aim;
  const to = V(me.x + rnd(-err, err) + me.vx * d / 90, me.y + 1.5 + rnd(-err, err) * .4, me.z + rnd(-err, err) + me.vz * d / 90);
  pools.shot({ owner:b, w:SR.WEAPONS[1], dmg, pos:from, vel:to.sub(from).normalize().multiplyScalar(48), color:'#ffdf6b', size:.3 });
  near(b, 'smg');
};
let tracers = 0;
G.tracer = (a, b) => {
  if (tracers > 6) return;
  const from = V(a.x, a.y + 1.8, a.z), to = V(b.x, b.y + 1.6, b.z).sub(from), d = to.length();
  if (d < 1) return;
  if (pools.shot({ owner:null, w:{}, dmg:0, pos:from, vel:to.multiplyScalar(70 / d), color:'#fff2b0', size:.18, life:d / 70 })) tracers++;
};
function explode(s, pos) {
  if (s.smoke) { G.world.addZone('smoke', pos.x, pos.z, 8); }
  pools.burst(pos, null, 45, 14); near(pos, 'boom');
  juice.boom(pos, Math.hypot(G.player.x - pos.x, G.player.z - pos.z));
  if (props) props.blast(pos, (s.w.splash || 6) + 3, 22);
  const r = s.w.splash;
  for (const b of G.bots) if (b.alive) { const d = Math.hypot(b.x - pos.x, b.y + 1.2 - pos.y, b.z - pos.z); if (d < r) G.damageBot(b, s.dmg * (1 - d / r * .5), s.owner, s.w.name); }
  const me = G.player;
  if (s.grenade && Math.hypot(me.x - pos.x, me.y + 1.2 - pos.y, me.z - pos.z) < r * .6) hurt(20, 'قنبلتك');
}
function updateShots(dt) {
  const me = G.player;
  tracers = 0;
  for (const s of pools.shots) {
    if (!s.active) continue;
    if (!s.owner) tracers++;
    s.life -= dt; s.v.y -= s.gravity * dt;
    const p = s.mesh.position, steps = Math.max(1, Math.ceil(s.v.length() * dt / .8)), h = dt / steps;
    s.mesh.rotation.x += dt * 9; s.mesh.rotation.y += dt * 7;
    let done = false;
    for (let k = 0; k < steps && !done; k++) {
      p.addScaledVector(s.v, h);
      let target = null;
      if (s.owner === me) target = G.bots.find(b => b.alive && !b.ally && Math.hypot(b.x - p.x, b.z - p.z) < 1.1 && p.y > b.y - .2 && p.y < b.y + 3.3);
      else if (s.owner && me.alive && Math.hypot(me.x - p.x, me.z - p.z) < 1 && p.y > me.y && p.y < me.y + (me.camo ? 1.8 : 3)) target = me;
      const wall = G.world.blocked(p.x, p.y, p.z) || (p.y <= .1 && G.world.ground(p.x, p.z));
      if (target || wall) {
        done = true;
        if (s.w.splash) explode(s, p);
        else if (target === me) hurt(s.dmg, 'نيران بوت', s.owner && s.owner.id !== undefined ? { id:s.owner.id, weapon:'رشاش البوت', dmg:s.dmg } : null);
        else if (target) { if (s.w.slow) target.slow = s.w.slow; G.damageBot(target, s.dmg, me, s.w.name); SR.audio.sfx('hit'); pools.burst(p, s.w.color, 6, 5); }
        else if (s.owner) pools.burst(p, '#c9a877', 3, 3);
        if (s.w.splash && s.w.slow && target) target.slow = s.w.slow;
      }
    }
    if (!done && s.life <= 0 && s.grenade) explode(s, p);
    if (done || s.life <= 0 || p.y < -30) pools.free(s);
  }
}

/* ---------- الأدوات التكتيكية ---------- */
function usePin() {
  const me = G.player, W = G.world;
  if (me.pins <= 0) { toast('لا توجد دبابيس'); return; }
  let tile = null, best = 30;
  for (const t of W.tiles) if (t.alive && t.warn && t.pinned <= 0) { const d = Math.hypot(W.cx(t.i) - me.x, W.cx(t.j) - me.z); if (d < best) { best = d; tile = t; } }
  if (tile) { send({ t:'ev', k:'pin', n:W.tiles.indexOf(tile) }); tile.pinned = 30; toast('ثبّتّ اللوح لمدة 30 ثانية'); pools.burst(V(W.cx(tile.i), 2, W.cx(tile.j)), '#e8742c', 25); addPinMesh(tile); }
  else {
    const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
    const solid = W.solids.find(s => { const dx = s.x - me.x, dz = s.z - me.z, d = Math.hypot(dx, dz); return s.alive && !s.thin && d < 35 && (dx*fx + dz*fz) / (d || 1) > .9; });
    const fire = G.season.waterPins && W.zones.filter(z => z.kind === 'fire' && Math.hypot(z.x - me.x, z.z - me.z) < 18);
    if (fire && fire.length) { fire.forEach(z => W.removeZone(z)); toast('الدبوس المائي أطفأ الحرائق'); }
    else if (solid) {
      send({ t:'ev', k:'pull', n:W.solids.indexOf(solid) }); W.collapse(solid); toast('سحبت المبنى بالدبوس!'); pools.burst(V(solid.x, 3, solid.z), null, 60, 12); SR.audio.sfx('tear');
      for (const b of G.bots) if (b.alive && Math.hypot(b.x - solid.x, b.z - solid.z) < 8) G.damageBot(b, 55, me, 'انهيار مبنى');
    } else { toast('صوّب على مبنى أو اقترب من لوح مهدد'); return; }
  }
  me.pins--; quest('pins', 1); SR.audio.sfx('pin');
}
function addPinMesh(t) {
  const g = new THREE.Group();
  SR.box(g, .25, 3, .25, '#d0d4da', 0, 1.5, 0); SR.box(g, 2, 1.2, 2, G.season.electricPins ? '#2ff5e0' : '#e8742c', 0, 3.4, 0);
  g.position.set(rnd(-3,3), 0, rnd(-3,3)); t.group.add(g); t.pinMesh = g;
}
function useScissors() {
  const me = G.player, W = G.world;
  if (me.scissors <= 0) { toast('لا توجد مقصات'); return; }
  let br = null, best = 30;
  for (const b of W.bridges) if (b.alive) { const d = Math.hypot(b.x - me.x, b.z - me.z); if (d < best) { best = d; br = b; } }
  if (!br) { toast('اقترب من جسر لقصّه'); return; }
  me.scissors--; SR.audio.sfx('tear'); pools.burst(V(br.x, 1, br.z), '#c9a877', 50, 12);
  const victims = G.bots.filter(b => b.alive && !b.ally && !b.remote && W.bridgeAt(b.x, b.z) === br);
  send({ t:'ev', k:'cut', i:br.i, j:br.j }); W.cutBridge(br); quest('cuts', 1);
  victims.forEach(b => G.eliminate(b, me, 'قص الجسر'));
  toast(victims.length ? `سقط ${victims.length} مع الجسر!` : 'قصصت الجسر');
}
function launch(height, msg) {
  const me = G.player;
  me.y = Math.max(me.y, 0) + .1; me.vy = height; me.gliding = true; me.camo = false;
  SR.audio.sfx('fold'); toast(msg, 1.5);
}
function glideAction() {
  const me = G.player, W = G.world;
  if (G.M.jump && me.y <= .2) { me.vy = 16; me.y = .3; SR.audio.sfx('step'); return; }
  if (me.y > .2) { me.gliding = !me.gliding; return; }
  const tower = W.towers.find(t => t.t.alive && Math.hypot(t.x - me.x, t.z - me.z) < 7);
  if (tower) launch(32, 'انطلقت من البرج بطائرة ورقية');
  else if (G.season.freeGlide && (me.kiteCool || 0) <= 0) { launch(22, 'الرياح ترفعك!'); me.kiteCool = 8; }
  else { me.vy = 11; me.y = .25; SR.audio.sfx('step'); }
}
function useHook() {
  const me = G.player;
  if (me.hooks <= 0) { toast(G.season.hooks ? 'نفدت الخطافات' : 'الخطاف الذهبي متاح في موسم الكنز فقط'); return; }
  const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
  for (let d = 35; d >= 10; d -= 5) if (G.world.ground(me.x + fx*d, me.z + fz*d)) {
    me.hooks--; pools.burst(V(me.x, me.y + 2, me.z), '#ffd54a', 20);
    me.x += fx*d; me.z += fz*d; me.y = 6; me.vy = 0; me.gliding = true; SR.audio.sfx('pin'); return;
  }
  toast('لا توجد أرض أمامك');
}
G.press = code => {
  if (G.state !== 'playing' || !G.player.alive) return;
  if (code === 'KeyV') { const s = G.save.settings; s.view = s.view === 'fpp' ? 'tpp' : 'fpp'; G.persist(); SR.audio.sfx('click'); toast(s.view === 'fpp' ? 'منظور أول' : 'منظور ثالث', 1.2); return; }
  if (code === 'KeyE') { SR.Cars.toggle(G); return; }
  if (G.player.car && code === 'Space') { SR.Cars.toggle(G); return; }
  if (G.player.car && (code === 'KeyC' || code === 'KeyH')) return;
  if (code === 'Space' && SR.Cars.near(G.player)) { SR.Cars.toggle(G); return; }
  if (code === 'KeyR') reload();
  if (code === 'KeyT') SR.Combat.toggleAds(G);
  if (code === 'KeyJ') SR.Melee.parry(G);
  if (code === 'KeyI') SR.Combat.inventory(G);
  if (code === 'KeyZ' || code === 'ShiftLeft') SR.Combat.dash(G);
  if (code === 'KeyF') usePin();
  if (code === 'KeyX') useScissors();
  if (code === 'KeyG') throwNade();
  if (code === 'Space') glideAction();
  if (code === 'KeyH') useHook();
  if (code === 'KeyB') G.player.dance = 2.2;
  if (code === 'KeyC') { const me = G.player; if (me.y <= .1) { me.camo = !me.camo; SR.audio.sfx('fold'); } }
  if (code === 'KeyQ') { const l = G.weaponList(); G.select(l[(l.indexOf(G.player.weapon) + 1) % l.length]); }
  if (/^Digit[1-9]$/.test(code)) { const i = G.weaponList()[+code[5] - 1]; if (i !== undefined) G.select(i); }
};

/* ---------- التحديث ---------- */
function updatePlayer(dt) {
  const me = G.player, W = G.world, S = G.season, k = G.keys;
  if (!me.alive) return;
  me.cool -= dt; me.slow -= dt; me.kiteCool = (me.kiteCool || 0) - dt;
  SR.Combat.update(G, dt);
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - (G.stick ? G.stick.y : 0);
  let r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + (G.stick ? G.stick.x : 0);
  const len = Math.max(1, Math.hypot(f, r)); f /= len; r /= len;
  const sin = Math.sin(G.yaw), cos = Math.cos(G.yaw);
  let speed = me.gliding && me.y > 0 ? 18 : 11;
  if (me.camo) speed = 3;
  speed *= G.M.speed || 1;
  if (me.slow > 0) speed *= .45;
  if (S.flood && me.y <= .1 && Math.abs(me.z - W.cx(3)) < 4) speed *= .5;
  speed *= SR.Combat.speed(G);
  const tx = (-sin*f + cos*r) * speed, tz = (-cos*f - sin*r) * speed;
  if (me.car) SR.Cars.drive(G, dt, -sin*f + cos*r, -cos*f - sin*r);
  else {
  const grip = Math.min(1, dt * (S.slippery ? 2.2 : 14));
  me.vx += (tx - me.vx) * grip; me.vz += (tz - me.vz) * grip;
  me.x += me.vx * dt; me.z += me.vz * dt;
  if (S.wind && me.y > .2) me.x += S.wind * dt;
  W.collide(me, .7);
  const floor = W.ground(me.x, me.z);
  if (me.y > 0 || me.vy > 0 || !floor || me.y < 0) {
    me.vy -= 30 * (G.M.gravity || 1) * dt;
    if (me.gliding && me.vy < -5) me.vy = -5;
    const before = me.y;
    me.y += me.vy * dt;
    if (me.y <= 0 && before >= 0 && floor) { me.y = 0; me.vy = 0; me.gliding = false; SR.audio.sfx('step'); W.collide(me, .7); }
    if (me.y < -4 && me.gliding) me.gliding = false;
    if (me.y < -25) { SR.audio.sfx('fall'); die('سقطت في الفراغ'); return; }
  } else {
    const sp = Math.hypot(me.vx, me.vz);
    me.step -= dt * sp;
    if (me.step <= 0 && sp > 2) { SR.audio.sfx('step'); me.step = 3.5; }
  }
  }
  if (G.firing || k.KeyJ) fire();
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const p = G.pickups[i];
    if (!p.t.alive) { scene.remove(p.mesh); G.pickups.splice(i, 1); continue; }
    const far = Math.abs(p.x - me.x) > 90 || Math.abs(p.z - me.z) > 90;
    p.mesh.visible = !far;
    if (!far) p.mesh.rotation.y += dt * 1.6;
    if (!(p.wait > G.time) && Math.abs(me.y) < 2 && Math.hypot(p.x - me.x, p.z - me.z) < 1.8 && collect(p)) { scene.remove(p.mesh); G.pickups.splice(i, 1); }
  }
}
function updateFold(dt) {
  if (G.M.infinite) { SR.WEAPONS.forEach(w => { if (w.reserve) G.player.ammo[w.id].reserve = w.reserve; }); G.player.nades = 3; }
  if (G.mode === 'train') { G.zoneText = 'تدريب: ذخيرة لا تنتهي'; return; }
  if (G.M.coop) return;
  const F = G.fold, W = G.world;
  F.timer -= dt;
  if (!F.side && F.timer <= 8) {
    F.side = W.nextLine(F.step);
    if (F.side) { W.warnLine(F.side); SR.audio.sfx('warn'); toast('⚠ طرف الخريطة سينطوي! ابتعد أو ثبّته بدبوس'); }
  }
  if (F.timer <= 0) {
    if (F.side) { W.foldLine(F.side); SR.audio.sfx('fold'); SR.audio.sfx('tear'); F.step++; }
    F.side = null; F.timer = G.season.westFirst && F.step % 2 === 0 ? 9 : 11;
    if (G.M.fold) F.timer = G.M.fold;
  }
  const B = W.bounds, final = B.x1 - B.x0 <= 1 && B.z1 - B.z0 <= 1;
  G.zoneText = final ? 'المواجهة الأخيرة!' : `المنطقة تنطوي بعد: 0:${String(Math.max(0, Math.ceil(F.timer))).padStart(2, '0')}`;
  // في المواجهة الأخيرة يتآكل الجميع حتى يبقى فائز واحد
  if (final) {
    G.suddenDeath = (G.suddenDeath || 0) + dt;
    if (G.suddenDeath > 20) { for (const b of G.bots) if (b.alive) G.damageBot(b, dt * (2 + b.id % 5), null, 'تمزق الورق'); hurt(dt * 1.5, 'تمزق الورق'); }
  } else G.suddenDeath = 0;
}
function updateSeason(dt) {
  const S = G.season, W = G.world, me = G.player;
  G.eventTimer -= dt;
  if (G.eventTimer <= 0 && !G.net) {
    G.eventTimer = 3;
    if (S.zone === 'snow') W.addZone('snow', me.x + rnd(-25,25), me.z + rnd(-25,25), 7);
    if (S.zone === 'fire' && W.zones.length < 18) W.addZone('fire');
    if (S.fireworks) pools.burst(V(me.x + rnd(-40,40), rnd(18,30), me.z + rnd(-40,40)), null, 40, 18);
    if (S.gifts && G.pickups.length < 100) { const t = W.randomTile(); if (t) spawnPickup('gift', t, rnd(-8,8), rnd(-8,8)); }
  }
  if (S.storm) {
    G.stormTimer -= dt;
    const storm = G.stormTimer < 10;
    if (G.stormTimer <= 0) G.stormTimer = 35;
    scene.fog.near += ((storm ? 12 : 90) - scene.fog.near) * dt;
    scene.fog.far += ((storm ? 55 : 300) - scene.fog.far) * dt;
  }
  for (let i = W.zones.length - 1; i >= 0; i--) {
    const z = W.zones[i];
    z.life -= dt; z.warm -= dt;
    if (z.kind === 'fire' && z.r < 8) { z.r += dt * .12; z.mesh.scale.set(z.r, z.r, 1); }
    if (z.kind === 'circuit') z.mesh.visible = (G.time + i) % 3 < 1.5;
    if (z.life <= 0) { W.removeZone(z); continue; }
    if (z.kind === 'smoke' || z.warm > 0 || !z.mesh.visible) continue;
    const dps = { fire:12, pollen:4, circuit:14, snow:6 }[z.kind];
    if (me.alive && me.y < 1 && Math.hypot(me.x - z.x, me.z - z.z) < z.r) { if (z.kind === 'pollen' || z.kind === 'snow') me.slow = .4; hurt(dps * dt, 'فخ الموسم'); }
    for (const b of G.bots) if (b.alive && Math.abs(b.x - z.x) < z.r && Math.abs(b.z - z.z) < z.r) { b.slow = .3; G.damageBot(b, dps * .4 * dt, null, 'فخ'); }
  }
  for (const m of W.machines) {
    if (!m.active || !m.t.alive) continue;
    if (me.y < 2 && Math.hypot(me.x - m.x, me.z - m.z) < m.r) hurt((m.isGear ? 14 : 45) * dt, 'آلة المصنع');
    for (const b of G.bots) if (b.alive && Math.hypot(b.x - m.x, b.z - m.z) < m.r) G.damageBot(b, (m.isGear ? 8 : 40) * dt, null, 'آلة');
  }
  if (S.electricPins) for (const t of W.tiles) if (t.alive && t.pinned > 0) for (const b of G.bots) if (b.alive && W.tileAt(b.x, b.z) === t) G.damageBot(b, 8 * dt, me, 'دبوس مكهرب');
}
/* المنظور الأول: السلاح أمام العين */
const view = new THREE.Group(); view.visible = false; scene.add(view);
let viewKey = '';
function firstPerson(fpp) {
  view.visible = fpp;
  if (!fpp) return;
  const me = G.player, id = SR.WEAPONS[me.weapon].id, key = id + G.save.equip.gun;
  if (key !== viewKey) {
    viewKey = key; view.clear();
    if (id !== 'fist') { const gun = SR.makeGun(id, SR.item(G.save.equip.gun).look); gun.rotation.y = Math.PI; gun.position.set(.62, -.6, -1.9); gun.scale.setScalar(.48); view.add(gun); }
  }
  const eye = me.car ? 3 : 2.9, p = G.pitch - .38, cp = Math.cos(p);
  camera.position.set(me.x, me.y + eye, me.z);
  camera.lookAt(me.x - Math.sin(G.yaw) * cp * 10, me.y + eye - Math.sin(p) * 10, me.z - Math.cos(G.yaw) * cp * 10);
  juice.apply(camera, G.time);
  view.position.copy(camera.position); view.quaternion.copy(camera.quaternion);
  const moving = Math.hypot(me.vx, me.vz) > 2 && !me.car && me.y <= .1;
  view.translateY(moving ? Math.sin(G.time * 11) * .04 : 0); view.translateZ(me.cool > 0 ? Math.min(.18, me.cool * .5) : 0);
}
/* هل يوجد مبنى بين رأس اللاعب والكاميرا؟ */
function hidden(x0, y0, z0, x1, y1, z1) {
  // أوراق الشجر تحجب الرؤية أيضاً
  const trees = G.world.solids.filter(s => s.thin && s.alive && Math.abs(s.x - x0) < 16 && Math.abs(s.z - z0) < 16);
  if (trees.some(s => { for (let t = .25; t <= 1.001; t += .08) if (Math.hypot(x0 + (x1 - x0) * t - s.x, y0 + (y1 - y0) * t - 4.4, z0 + (z1 - z0) * t - s.z) < 2.7) return true; return false; })) return true;
  for (let t = .12; t <= 1.001; t += .08) {
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t;
    // هامش حول المبنى يشمل السطح والألسنة
    if (G.world.solids.some(o => { const s = o.house || o; return o.alive && !o.thin && !(o.house && o.house === G.inside) && y < s.top + .6 && Math.abs(x - s.x) < s.hw + 1.4 && Math.abs(z - s.z) < s.hd + 1.4; })) return true;
  }
  return false;
}
const camBlob = () => { blob.visible = false; };
function updateCamera() {
  const me = G.player, cp = Math.cos(G.pitch), sp = Math.sin(G.pitch);
  const sin = Math.sin(G.yaw), cos = Math.cos(G.yaw);
  const y = Math.max(me.y, -3);
  const inside = G.world.houseAt(me.x, me.z);
  const now = inside && me.y < inside.h - 1 ? inside : null;
  G.inside = now;
  const at = (d, lift) => [me.x + sin * d * cp + cos * 1.6, y + 4.4 + sp * d + (11 - d) * .5 + lift, me.z + cos * d * cp - sin * 1.6];
  // نفضّل رفع الكاميرا فوق المبنى، ثم تقريبها
  let dist = 4, lift = 9;
  if (G.inside) dist = 5;
  if (!G.inside) search: for (const [d, l] of [[11,0],[9,0],[11,2.5],[8,2],[11,5],[7,4],[9,7],[5,5]]) {
    if (!hidden(me.x, y + 2.8, me.z, ...at(d, l))) { dist = d; lift = l; break search; }
  }
  // انتقال ناعم حتى لا تقفز الكاميرا
  G.camDist = G.camDist === undefined || G.time < .5 ? dist : G.camDist + (dist - G.camDist) * .14;
  G.camLift = G.camLift === undefined || G.time < .5 ? lift : G.camLift + (lift - G.camLift) * .14;
  camera.position.set(...at(G.camDist, G.camLift));
  const fppNow = (G.save.settings.view === 'fpp' || SR.Combat.aiming(G)) && me.alive;
  // أي بيت يحجب الرؤية بينك وبين الكاميرا يُرفع سقفه
  const eye = camera.position;
  for (const h of G.world.houses) {
    let cut = !fppNow && h === G.inside;
    if (!fppNow && !cut && Math.abs(h.x - me.x) < 30 && Math.abs(h.z - me.z) < 30) for (let t = .06; t <= 1 && !cut; t += .07)
      cut = y + 1.5 + (eye.y - y - 1.5) * t < h.top + .8 && Math.abs(me.x + (eye.x - me.x) * t - h.x) < h.hw + 1.6 && Math.abs(me.z + (eye.z - me.z) * t - h.z) < h.hd + 1.6;
    h.roof.visible = !cut;
  }
  camera.lookAt(me.x + cos * 1.6 - sin * 8 * cp, y + 2.6 - sp * 5 - G.camLift * .35, me.z - sin * 1.6 - cos * 8 * cp);
  juice.apply(camera, G.time);
  hero.position.set(me.x, me.car ? .25 : me.y, me.z); hero.rotation.y = me.car ? me.car.h : G.yaw + Math.PI;
  const carry = me.car || SR.Cars.near(me), hint = $('carHint');
  hint.hidden = !carry; if (carry) { hint.textContent = me.car ? '🚗 انزل (E)' : '🚗 اركب (E)'; }
  const fpp = (G.save.settings.view === 'fpp' || SR.Combat.aiming(G)) && me.alive;
  firstPerson(fpp);
  hero.visible = me.alive && !fpp;
  G.applySkin();
  const flying = me.gliding && me.y > .5, fx = SR.item(G.save.equip.fx).look;
  rig.root.visible = !me.camo; camoBox.visible = me.camo; rig.glider.visible = flying; streaks.visible = flying;
  streaks.position.z = -(G.time * 9 % 2);
  me.dance = Math.max(0, (me.dance || 0) - 1 / 60);
  SR.animate(rig, G.time, fx.dance, me.dance);
  const swing = me.y <= .1 && !me.car ? Math.sin(G.time * 12) * Math.min(1, Math.hypot(me.vx, me.vz) / 8) * .7 : 0;
  rig.legs[0].rotation.x = swing; rig.legs[1].rotation.x = -swing;
  SR.motion(rig, me, G.yaw, G.frameDt, me.dance > 0);
  SR.Combat.animate(G, rig, view.children[0], camera);
  blob.visible = me.alive && me.y > .5 && G.world.ground(me.x, me.z); blob.position.set(me.x, .2, me.z);
  if (flying && Math.random() < .25) pools.burst(V(me.x, me.y + 4, me.z), fx.trail, 1, 2);
  // نثبّت مركز الظل على شبكة بكسلات خريطة الظل حتى لا ترتجف الحواف
  const texel = 140 / sun.shadow.mapSize.x, lx = .6, lz = -.8;
  const u = Math.round((me.x * lx + me.z * lz) / texel) * texel, v = Math.round((me.x * -lz + me.z * lx) * .848 / texel) * texel / .848;
  const sx = u * lx + v * -lz, sz = u * lz + v * lx;
  sun.position.set(sx + 40, 80, sz + 30); sun.target.position.set(sx, 0, sz);
  if (grass) grass.update(1 / 60, G.world, me.x, me.z, [0, 0, 16, 24, 30][['low','medium','high','ultra','epic'].indexOf(G.save.settings.gfx)] || 0);
}
function updateAmbient(dt) {
  const me = G.player;
  amb.count = gfx().amb;
  for (let i = 0; i < AMB; i++) {
    const p = ambP[i];
    p.y -= dt * (2 + i % 3); p.x += dt * (G.season.wind || .6) * 2;
    if (p.y < 0) p.y += 30; if (p.x > 40) p.x -= 80;
    dummy.position.set(me.x + p.x, p.y, me.z + p.z); dummy.rotation.set(p.y * 2, p.y + i, 0); dummy.updateMatrix();
    amb.setMatrixAt(i, dummy.matrix);
  }
  amb.instanceMatrix.needsUpdate = true;
}
const mini = $('mini').getContext('2d');
let hudTimer = 0, slotsKey = '';
function hud(dt) {
  G.hurt = Math.max(0, G.hurt - dt * 2); $('hurt').style.opacity = G.hurt;
  if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('toast').textContent = '';
  hudTimer -= dt; if (hudTimer > 0) return; hudTimer = .1;
  const me = G.player, W = G.world, w = SR.WEAPONS[me.weapon], a = me.ammo[w.id];
  $('alive').textContent = G.alive; $('kills').textContent = me.kills;
  $('hpBar').style.width = Math.max(0, me.hp) + '%'; $('arBar').style.width = me.armor + '%';
  $('hpText').textContent = 'صحة ' + Math.ceil(Math.max(0, me.hp)); $('arText').textContent = 'درع ' + Math.ceil(me.armor);
  $('items').textContent = `📌 دبابيس ${me.pins} • ✂ ${me.scissors} • 💣 ${me.nades}${G.season.hooks ? ' • 🪝 ' + me.hooks : ''}`;
  $('zoneText').textContent = G.zoneText || '';
  $('hudZone').classList.toggle('danger', !!G.fold.side);
  $('hudWeapon').textContent = `سلاح: ${w.name} ${w.melee ? '' : me.reload > 0 ? '(تعبئة…)' : `${a.clip}/${a.reserve}`}${SR.Combat.label(G)}`;
  const list = G.weaponList(), key = list.join() + ':' + me.weapon;
  if (key !== slotsKey) {
    slotsKey = key; $('slots').textContent = '';
    list.forEach((i, n) => { const b = document.createElement('button'); b.textContent = `${n + 1} ${SR.WEAPONS[i].short}`; b.dataset.slot = i; if (i === me.weapon) b.className = 'on'; $('slots').appendChild(b); });
  }
  const s = 144 / SR.MAP.N, px = v => (v + SR.MAP.HALF) / SR.MAP.T * s;
  mini.clearRect(0, 0, 144, 144);
  for (const t of W.tiles) if (t.alive) { mini.fillStyle = t.pinned > 0 ? '#e8742c' : t.warn ? '#e74c3c' : '#d9b98a'; mini.fillRect(t.i * s, t.j * s, s - 1, s - 1); }
  for (const c of SR.Cars.list) if (!c.dead) { mini.fillStyle = '#c0262d'; mini.fillRect(px(c.x) - 2, px(c.z) - 2, 4, 4); }
  mini.fillStyle = '#8a5a2b';
  for (const b of W.bridges) if (b.alive) mini.fillRect(px(b.x - b.hw), px(b.z - b.hd), b.hw * 2 / SR.MAP.T * s, b.hd * 2 / SR.MAP.T * s);
  for (const b of G.bots) if (b.ally && b.alive) { mini.fillStyle = '#16a34a'; mini.fillRect(px(b.x) - 3, px(b.z) - 3, 6, 6); }
  mini.save(); mini.translate(px(me.x), px(me.z)); mini.rotate(-G.yaw);
  mini.fillStyle = '#1f4fd1'; mini.beginPath(); mini.moveTo(0, -8); mini.lineTo(5, 6); mini.lineTo(-5, 6); mini.fill(); mini.restore();
}
/* لقطات الإعادة الفورية */
function snapshot(caption) {
  const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * canvas.height / canvas.width) || 180;
  c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  G.photos.push({ src:c.toDataURL('image/jpeg', .7), caption });
  if (G.photos.length > 6) G.photos.shift();
}

G.step = dt => {
  G.time += dt;
  updatePlayer(dt);
  if (!G.results) updateFold(dt);
  if (!G.results) { SR.Coop.tick(dt); SR.Spectate.record(dt); }
  G.world.update(dt, G.time);
  botSys.update(dt, G);
  SR.Cars.update(G, dt);
  for (const t of G.tags || []) { t.s.visible = t.b.alive; t.s.position.set(t.b.x, t.b.y + 4.4, t.b.z); }
  if (props) props.update(dt, G.world, G.player, G.bots, pools.shots);
  juice.update(dt);
  SR.Melee.update(G, dt);
  {
    const me = G.player, air = me.y > .15;
    if (me.alive && G.wasAir && !air && me.y >= 0) juice.dust(me.x, 0, me.z, 9, 1.2);
    G.wasAir = air;
    G.dustT = (G.dustT || 0) - dt;
    if (me.alive && !air && G.dustT <= 0 && Math.hypot(me.vx, me.vz) > 6) { juice.dust(me.x - me.vx * .06, 0, me.z - me.vz * .06, 2, .6); G.dustT = .14; }
  }
  updateShots(dt);
  updateSeason(dt);
  netUpdate(dt);
  pools.updateBits(dt);
  if (G.results && G.state === 'playing' && (G.endTimer -= dt) <= 0) G.setState('results');
};
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (SR.editorOpen) { last = now; return; }
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  G.frameDt = dt;
  if (!G.world) { if (G.state === 'lobby' && SR.lobby) SR.lobby.render(dt); return; }
  if ((G.state === 'playing' && !(SR.Spectate.replaying && !G.net)) || (G.net && (G.state === 'paused' || G.state === 'results'))) {
    let steps = 1, h = dt;
    // في الأونلاين نلحق بساعة المباراة حتى لو تأخر الجهاز
    if (G.net) { const behind = Math.max(0, (performance.now() - G.startAt) / 1000 - G.time); steps = Math.max(1, Math.min(600, Math.ceil(behind / .05))); h = Math.min(.05, behind / steps); }
    for (let k = 0; k < steps && G.player && (G.net || G.state !== 'results'); k++) G.step(h);
    if (!G.player) return; updateAmbient(dt); hud(dt); updateNumbers(dt);
  }
  const repBots = SR.Spectate.bots();
  if (SR.Spectate.camera(camera, hero, dt)) { firstPerson(false); camBlob(); } else updateCamera();
  botSys.render(repBots || G.bots); updateSky();
  SR.look.render(renderer, scene, camera, SR.real ? sky : null, postOn());
  if (G.capture && G.state === 'playing') { snapshot(G.capture); G.capture = null; }
}
requestAnimationFrame(frame);
})();
