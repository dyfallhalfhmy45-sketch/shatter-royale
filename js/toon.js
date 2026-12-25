/* الطور الكرتوني: خامات مسطحة بتظليل متدرج، حدود سوداء، وفيزياء للصناديق والكرات */
window.SR = window.SR || {};
(() => {
const R = SR.look;

/* ثلاث درجات ظل واضحة */
const steps = new THREE.DataTexture(new Uint8Array([120,120,120,255, 190,190,190,255, 255,255,255,255]), 3, 1);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
const vivid = (color, l = 1) => { const h = new THREE.Color(color).getHSL({}); return new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.22), Math.min(.92, h.l * l)); };
SR.toonMat = (color, extra) => new THREE.MeshToonMaterial(Object.assign(SR.carton
  ? { color:(color === '#ffffff' ? new THREE.Color(color) : new THREE.Color(color).lerp(new THREE.Color('#b98a52'), .16)).convertSRGBToLinear(), map:fibre(), gradientMap:steps }
  : { color:vivid(color).convertSRGBToLinear(), gradientMap:steps }, extra));

/* ---------- كرتون الصناديق ---------- */
const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return t; };
/* تموجات وألياف الورق */
function grain(g, size, strength) {
  for (let x = 0; x < size; x += 16) { g.fillStyle = `rgba(80,45,15,${.09 * strength})`; g.fillRect(x, 0, 6, size); g.fillStyle = `rgba(255,240,205,${.12 * strength})`; g.fillRect(x + 8, 0, 3, size); }
  for (let i = 0; i < 900; i++) { const x = R.hash(i, 3) * size, y = R.hash(i, 7) * size; g.fillStyle = i % 3 ? `rgba(70,40,15,${.3 * strength})` : `rgba(255,245,215,${.4 * strength})`; g.fillRect(x, y, 2 + (i % 4), 1.5); }
}
let fibreMap = null;
const fibre = () => fibreMap || (fibreMap = canvasTex(128, 128, g => { g.fillStyle = '#f4f0ea'; g.fillRect(0, 0, 128, 128); grain(g, 128, 1); }));
const KRAFT = '#c2935a';
R.cartonSurface = (color, kind) => {
  const paintAmount = { facade:.8, grass:.78, water:.85, leaves:.82, asphalt:.7, snow:.88, soil:.5, rock:.45, plaster:.55, wood:0, stone:.1 }[kind];
  const base = '#' + new THREE.Color(KRAFT).lerp(new THREE.Color(color), paintAmount).getHexString();
  const map = canvasTex(256, 256, g => {
    const tape = (x, y, w, h) => { g.fillStyle = 'rgba(232,200,140,.82)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y + h * .15, w, h * .18); };
    const line = (pts, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); };
    const shape = (pts, fill) => { line([...pts, pts[0]], 6, '#3a2412'); g.fillStyle = fill; g.fill(); };
    const stamp = (text, x, y, size, angle = 0) => { g.save(); g.translate(x, y); g.rotate(angle); g.font = `800 ${size}px sans-serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(70,30,10,.6)'; g.fillText(text, 0, 0); g.restore(); };
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    // أماكن تقشّر فيها الطلاء فظهر الكرتون
    if (paintAmount > .3) for (let i = 0; i < 5; i++) { g.fillStyle = KRAFT; g.beginPath(); const x = R.hash(i, 1) * 256, y = R.hash(i, 2) * 256; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, rr = 6 + R.hash(i, k + 4) * 13; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .6); } g.fill(); }
    grain(g, 256, { water:.3, grass:.3, soil:.35, snow:.25, asphalt:.4 }[kind] ?? .8);
    if (kind === 'wood') {
      // مقطع الكرتون المموج
      g.fillStyle = '#8c6134'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 42) {
        g.fillStyle = '#d3a76b'; g.fillRect(0, y, 256, 8);
        const wave = []; for (let x = 0; x <= 256; x += 8) wave.push([x, y + 25 + Math.sin(x / 32 * Math.PI) * 14]);
        line(wave, 6, '#e0b97e');
      }
    } else if (kind === 'water') {
      for (let y = 20; y < 256; y += 48) for (let x = (y % 96 ? 0 : 32); x < 288; x += 64) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 24, .25, Math.PI - .25); g.stroke(); }
    } else if (kind === 'facade') {
      // نافذة مقصوصة بلسانين مفتوحين
      shape([[84,62],[172,62],[172,184],[84,184]], '#2a1a10');
      line([[128,66],[128,180]], 9, '#e3c58e'); line([[88,122],[168,122]], 9, '#e3c58e');
      shape([[84,62],[46,80],[46,200],[84,184]], '#d3a76b'); shape([[172,62],[210,80],[210,200],[172,184]], '#b98a52');
      tape(96, 40, 66, 24);
      stamp('↑↑', 30, 44, 30); g.strokeStyle = 'rgba(70,30,10,.55)'; g.lineWidth = 3; g.strokeRect(10, 14, 42, 40);
    } else if (kind === 'soil') {
      tape(0, 120, 256, 12);
    } else if (kind === 'stone' || kind === 'plaster') {
      tape(0, 108, 256, 34); line([[0,125],[256,125]], 2, 'rgba(80,45,15,.5)');
      stamp(kind === 'stone' ? 'هذا الوجه للأعلى' : 'مقص الخريطة', 128, 70, 24, -.05);
    } else if (kind === 'grass') {
      for (let i = 0; i < 5; i++) { const x = 24 + R.hash(i, 9) * 208, y = 30 + R.hash(i, 11) * 200; line([[x-7,y-9],[x,y],[x+1,y-13],[x+2,y],[x+9,y-9]], 3, 'rgba(60,100,30,.5)'); }
    } else if (kind === 'asphalt') {
      tape(0, 0, 256, 14);
    }
    // حافة قطعة الكرتون
    if (!['water','facade','wood','grass','soil','snow'].includes(kind)) { g.strokeStyle = 'rgba(70,40,15,.45)'; g.lineWidth = 3; g.strokeRect(1, 1, 254, 254); }
  });
  const m = new THREE.MeshToonMaterial({ map, gradientMap:steps });
  m.userData.tile = { facade:3.5, wood:2.4, grass:7.3, soil:7.3, snow:7.3, stone:5, plaster:5, water:12, leaves:3, asphalt:6, rock:12 }[kind]; m.userData.kind = kind;
  return m;
};

/* شجرة من قطعتي كرتون مقصوصتين ومتعاشقتين */
const trees = {};
R.cartonTree = color => {
  if (!trees[color]) {
    const shape = new THREE.Shape(), n = 9;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, x = Math.cos(a) * 2.2, y = Math.sin(a) * 2.2;
      if (!i) shape.moveTo(x, y); else { const mid = a - Math.PI / n; shape.quadraticCurveTo(Math.cos(mid) * 3.2, Math.sin(mid) * 3.2, x, y); }
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth:.22, bevelEnabled:false, curveSegments:6 });
    geo.translate(0, 0, -.11);
    const face = R.cartonSurface(color, 'leaves'), edge = R.cartonSurface('#a9783f', 'wood');
    face.map.repeat.set(.3, .3); edge.map.repeat.set(.8, 1.6);
    trees[color] = { geo, mats:[face, edge], lines:new THREE.EdgesGeometry(geo, 40) };
  }
  const t = trees[color], g = new THREE.Group();
  for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(t.geo, t.mats); m.rotation.y = r; m.add(new THREE.LineSegments(t.lines, ink)); g.add(m); }
  return g;
};
const ink = new THREE.LineBasicMaterial({ color:'#3a2412' });
R.ink = new THREE.MeshBasicMaterial({ color:'#1c120c', side:THREE.BackSide });

function draw(kind, color) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const base = vivid(color, { grass:.92, soil:.95 }[kind] || 1), hex = l => '#' + base.clone().offsetHSL(0, 0, l).getHexString();
  g.fillStyle = hex(0); g.fillRect(0, 0, 256, 256);
  const rnd = i => R.hash(i, kind.length);
  const blob = (x, y, r, style) => { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, r, r * .62, 0, 0, 7); g.fill(); };
  const line = (x0, y0, x1, y1, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  if (kind === 'grass' || kind === 'soil' || kind === 'snow') {
    for (let i = 0; i < 9; i++) blob(30 + rnd(i) * 196, 30 + rnd(i + 20) * 196, 14 + rnd(i + 40) * 16, hex(i % 2 ? .045 : -.035));
    if (kind === 'grass') for (let i = 0; i < 16; i++) { const x = 12 + rnd(i + 60) * 232, y = 14 + rnd(i + 80) * 228; line(x, y, x - 4, y - 9, 3, hex(-.12)); line(x + 3, y, x + 7, y - 9, 3, hex(-.12)); }
  } else if (kind === 'wood') {
    for (let x = 0; x <= 256; x += 51) line(x, 0, x, 256, 5, hex(-.2));
    for (let i = 0; i < 10; i++) { const x = 20 + rnd(i) * 216, y = rnd(i + 9) * 220; line(x, y, x, y + 30, 3, hex(-.09)); }
  } else if (kind === 'stone') {
    for (let row = 0; row < 4; row++) { line(0, row * 64, 256, row * 64, 5, hex(-.18)); for (let k = 0; k < 3; k++) { const x = k * 96 + (row % 2) * 48; line(x, row * 64, x, row * 64 + 64, 5, hex(-.18)); } }
  } else if (kind === 'water') {
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(30 + rnd(i) * 196, 30 + rnd(i + 30) * 196, 16, .5, 2.6); g.stroke(); }
  } else if (kind === 'leaves') {
    for (let i = 0; i < 34; i++) blob(rnd(i) * 256, rnd(i + 50) * 256, 11, hex(i % 2 ? .08 : -.06));
  } else if (kind === 'asphalt') {
    for (let i = 0; i < 14; i++) blob(rnd(i) * 256, rnd(i + 50) * 256, 5, hex(.07));
  } else if (kind === 'rock') {
    for (let i = 0; i < 12; i++) { const x = rnd(i) * 220, y = rnd(i + 5) * 220; line(x, y, x + 30, y + 12, 5, hex(-.1)); }
  } else if (kind === 'facade') {
    g.fillStyle = hex(-.14); g.fillRect(0, 238, 256, 18);
    const rect = (x, y, w, h, r, fill) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#2b1a10'; g.lineWidth = 6; g.stroke(); };
    rect(68, 46, 120, 146, 36, '#fff6e0');
    rect(82, 60, 92, 118, 26, '#66cdf2');
    line(98, 108, 124, 80, 10, 'rgba(255,255,255,.75)'); line(104, 130, 116, 118, 7, 'rgba(255,255,255,.75)');
    line(128, 60, 128, 178, 7, '#fff6e0'); line(82, 124, 174, 124, 7, '#fff6e0');
    rect(56, 190, 144, 20, 8, '#c9853f');
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;
  return t;
}
const TILE = { wood:3, grass:9, soil:9, snow:9, stone:3, asphalt:8, rock:14, leaves:3, water:24, plaster:4, facade:3.5 };
R.toonSurface = (color, kind) => {
  const map = draw(kind, color);
  const m = new THREE.MeshToonMaterial({ map, gradientMap:steps });
  m.userData.tile = TILE[kind]; m.userData.kind = kind;
  return m;
};

let cloud = null;
R.toonCloud = () => {
  if (!cloud && SR.carton) {
    const map = canvasTex(256, 192, g => {
      const puffs = [[60,128,32],[105,108,44],[156,116,38],[198,132,28],[128,136,34]];
      g.fillStyle = '#6b4a2e'; g.fillRect(126, 0, 3, 90);
      for (const [grow, dy, style] of [[6, 8, '#8c6134'], [6, 0, '#4a2f1b'], [0, 0, '#f3e3c3']]) { g.fillStyle = style; for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y + dy, r + grow - 4, 0, 7); g.fill(); } }
      g.save(); g.globalCompositeOperation = 'source-atop'; grain(g, 256, .7); g.restore();
    });
    cloud = new THREE.SpriteMaterial({ map, transparent:true, depthWrite:false, fog:false });
  }
  if (!cloud) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    const puffs = [[60,82,32],[105,62,44],[156,70,38],[198,86,28],[128,90,34]];
    for (const [r, style] of [[7, '#4b6a99'], [0, '#ffffff']]) { g.fillStyle = style; for (const [x, y, s] of puffs) { g.beginPath(); g.arc(x, y, s + r - 4, 0, 7); g.fill(); } }
    cloud = new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false, fog:false });
    cloud.map.encoding = THREE.sRGBEncoding;
  }
  return new THREE.Sprite(cloud);
};

/* ---------- فيزياء الصناديق والكرات (شكلية، على جهازك فقط) ---------- */
let ballGeo = null;
function paperBall() {
  if (ballGeo) return ballGeo;
  ballGeo = new THREE.IcosahedronGeometry(.65, 1).toNonIndexed();
  const p = ballGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(.82 + R.hash(Math.round(v.x * 9) + Math.round(v.z * 9) * 7, Math.round(v.y * 9)) * .36); p.setXYZ(i, v.x, v.y, v.z); }
  ballGeo.computeVertexNormals();
  return ballGeo;
}
SR.Props = class {
  constructor(scene) {
    this.scene = scene; this.list = [];
    const toon = c => SR.toon ? SR.toonMat(c) : new THREE.MeshStandardMaterial({ color:new THREE.Color(c).convertSRGBToLinear(), roughness:.6 });
    this.kinds = [
      { geo:R.rbox(1.1, 1.1, 1.1, 4, .1), ink:R.rbox(1.22, 1.22, 1.22, 4, .14), mat:R.material('#b9925f'), r:.6, ball:false },
      ...['#e74c3c', '#2f9fe8', '#ffd02e', '#5cc44e'].map(c => ({ geo:new THREE.SphereGeometry(.65, 20, 14), ink:new THREE.SphereGeometry(.72, 20, 14), mat:toon(c), r:.65, ball:true }))
    ];
  }
  clear() { this.list.forEach(p => this.scene.remove(p.mesh)); this.list = []; }
  spawn(world, x, z) {
    this.clear();
    const near = world.tiles.filter(t => t.alive).sort((a, b) => Math.hypot(world.cx(a.i) - x, world.cx(a.j) - z) - Math.hypot(world.cx(b.i) - x, world.cx(b.j) - z));
    for (let i = 0; i < 80; i++) {
      const t = near[i < 30 ? i % 10 : (Math.random() * near.length) | 0], k = this.kinds[i % 2 ? 0 : 1 + (i >> 1) % 4];
      const mesh = new THREE.Mesh(k.geo, k.mat); mesh.castShadow = true;
      if (SR.carton && k.ball) mesh.geometry = paperBall();
      if (SR.carton) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), ink));
      else if (SR.toon) mesh.add(new THREE.Mesh(k.ink, R.ink));
      const p = { mesh, k, x:world.cx(t.i) + (Math.random() - .5) * 18, y:k.r, z:world.cx(t.j) + (Math.random() - .5) * 18, vx:0, vy:0, vz:0 };
      world.collide({ x:p.x, y:0, z:p.z }, 1);
      mesh.position.set(p.x, p.y, p.z); this.scene.add(mesh); this.list.push(p);
    }
  }
  /* دفعة انفجار */
  blast(pos, radius, force) {
    for (const p of this.list) {
      const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz);
      if (d < radius && Math.abs(p.y - pos.y) < radius) { const f = force * (1 - d / radius); p.vx += dx / (d || 1) * f; p.vz += dz / (d || 1) * f; p.vy += f * .7; }
    }
  }
  kick(p, a, reach) {
    const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), min = p.k.r + reach;
    if (d >= min || Math.abs(p.y - (a.y + 1)) > 2) return;
    const nx = dx / (d || 1), nz = dz / (d || 1), speed = Math.max(3, Math.hypot(a.vx || 0, a.vz || 0));
    p.x = a.x + nx * min; p.z = a.z + nz * min;
    p.vx = nx * speed * (p.k.ball ? 1.5 : .9); p.vz = nz * speed * (p.k.ball ? 1.5 : .9);
    if (p.k.ball && p.y <= p.k.r + .05) p.vy = speed * .35;
  }
  update(dt, world, player, bots, shots) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], r = p.k.r;
      if (player.alive) this.kick(p, player, .75);
      for (const b of bots) if (b.alive && !b.drop && Math.abs(b.x - p.x) < 2 && Math.abs(b.z - p.z) < 2) this.kick(p, b, .7);
      for (const s of shots) if (s.active && s.mesh.position.distanceToSquared(p.mesh.position) < (r + .4) ** 2) { p.vx += s.v.x * .2; p.vz += s.v.z * .2; p.vy += 4; }
      const floor = world.ground(p.x, p.z);
      const resting = floor && p.y <= r + .001 && Math.abs(p.vy) < .01 && p.vx * p.vx + p.vz * p.vz < .0025;
      if (resting) { p.vx = p.vz = 0; continue; }
      p.vy -= 30 * dt;
      const before = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (floor && p.y <= r && before >= r - .3) {
        p.y = r;
        p.vy = p.vy < -3 ? -p.vy * (p.k.ball ? .65 : .3) : 0;
        const drag = Math.exp(-dt * (p.k.ball ? .8 : 4.5)); p.vx *= drag; p.vz *= drag;
      }
      const hit = { x:p.x, y:p.y - r, z:p.z };
      world.collide(hit, r);
      if (hit.x !== p.x) { p.vx *= -.6; p.x = hit.x; }
      if (hit.z !== p.z) { p.vz *= -.6; p.z = hit.z; }
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += p.vz * dt / r; p.mesh.rotation.z -= p.vx * dt / r;
      if (!p.k.ball && p.y <= r && Math.hypot(p.vx, p.vz) < .6) { p.mesh.rotation.x *= .8; p.mesh.rotation.z *= .8; }
      if (p.y < -30) { this.scene.remove(p.mesh); this.list.splice(i, 1); }
    }
  }
};

/* ---------- سلاسة حركة اللاعب: مشي، ميلان، انضغاط عند الهبوط، اهتزاز الرأس ---------- */
const st = { phase:0, amt:0, sq:0, sv:0, y:0, vy:0, lx:0, lz:0, hx:0, hv:0 };
SR.motion = (rig, me, yaw, dt, dancing) => {
  dt = Math.min(dt || .016, .05);
  const speed = Math.hypot(me.vx, me.vz), ground = me.y <= .05;
  if (ground && st.y > .15) { st.sv += Math.min(5, 1.2 + Math.max(0, -st.vy) * .2); st.hv += 4; }
  st.vy = (me.y - st.y) / dt; st.y = me.y;
  st.sv += (-190 * st.sq - 13 * st.sv) * dt; st.sq += st.sv * dt;
  st.hv += (-120 * st.hx - 9 * st.hv) * dt; st.hx += st.hv * dt;
  st.amt += ((ground ? Math.min(1, speed / 9) : 0) - st.amt) * Math.min(1, dt * 10);
  st.phase += speed * dt * 1.15;
  const fwd = -(me.vx * Math.sin(yaw) + me.vz * Math.cos(yaw)), side = me.vx * Math.cos(yaw) - me.vz * Math.sin(yaw);
  st.lx += (fwd - st.lx) * Math.min(1, dt * 8); st.lz += (side - st.lz) * Math.min(1, dt * 8);
  const b = rig.body, sq = Math.max(-.25, Math.min(.3, st.sq));
  b.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
  if (!dancing) {
    const s = Math.sin(st.phase) * .9 * st.amt;
    if (rig.legs[0]) { rig.legs[0].rotation.x = ground ? s : .35; rig.legs[1].rotation.x = ground ? -s : -.2; }
    if (rig.arms[1]) { rig.arms[1].rotation.x = ground ? -s : -1.1; rig.arms[1].rotation.z = .12 + (ground ? 0 : .7); }
    b.position.y += Math.abs(Math.cos(st.phase)) * .14 * st.amt;
    b.rotation.x += st.lx * .013; b.rotation.z += -st.lz * .016; b.rotation.y += Math.sin(st.phase) * .08 * st.amt;
  }
  if (rig.head) rig.head.rotation.set(st.hx * .35 - st.lx * .006, 0, st.lz * .006 + Math.sin(st.phase) * .05 * st.amt);
};
})();
