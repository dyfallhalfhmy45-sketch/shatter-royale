/* سيارات الكرتون: تنفتح بعد 14 يوماً من الافتتاح، ثم سيارة جديدة كل 40 يوماً */
window.SR = window.SR || {};
(() => {
const box = (...a) => SR.gunBox(...a), DARK = '#22160c', GLASS = '#8fd3f4', GOLD = '#ffd54a';
/* [الاسم، الشكل، اللون، لون ثانوي، السرعة] */
SR.CARS = [
  ['سيارة الكرتونة','box','#c99a62','#dc2626',24], ['ونيت الحارة','pickup','#f4e9cf','#2563eb',25], ['جيب الصحراء','jeep','#65a30d','#3a2412',26], ['برق السباق','racer','#dc2626','#fde047',31],
  ['باص المدرسة','bus','#facc15','#1f2937',22], ['الوحش الورقي','monster','#7c3aed','#22ff88',25], ['عربة المثلجات','ice','#f8fafc','#f472b6',23], ['تراكتور المزرعة','tractor','#16a34a','#facc15',21], ['صاروخ الذهب','racer','#facc15','#18181b',33]
].map(([name, shape, a, b, speed]) => ({ name, shape, a, b, speed }));
SR.carState = () => {
  const first = Date.UTC(2026, 11, 25) / 864e5 + 14, today = Math.floor(Date.now() / 864e5);
  if (today < first) return { count:0, daysLeft:first - today, latest:null };
  const count = Math.min(SR.CARS.length, Math.floor((today - first) / 40) + 1);
  return { count, latest:count - 1, daysLeft:count >= SR.CARS.length ? 0 : first + count * 40 - today };
};
const wheel = (g, x, y, z, s) => { for (const r of [0, .785]) box(g, .35, s, s, DARK, x, y, z).rotation.x = r; box(g, .4, s * .34, s * .34, '#d0d4da', x, y, z); };
SR.makeCar = i => {
  const c = SR.CARS[i], g = new THREE.Group(), s = c.shape;
  const big = s === 'monster' ? 1.5 : .95, lift = s === 'monster' ? .65 : 0, len = s === 'bus' ? 5.4 : 4;
  for (const x of [-1.25, 1.25]) for (const z of [-len * .32, len * .32]) wheel(g, x, big / 2, z, s === 'tractor' && z < 0 ? 1.6 : big);
  box(g, 2.3, .7, len, c.a, 0, .9 + lift, 0);
  for (const x of [-.7, .7]) box(g, .35, .25, .1, GOLD, x, 1 + lift, len / 2 + .03);
  box(g, 2.45, .18, len * .5, c.b, 0, .95 + lift, 0);
  const windshield = (z, y) => { for (const x of [-.95, .95]) box(g, .12, .7, .12, DARK, x, y, z); box(g, 2, .12, .12, DARK, 0, y + .35, z); };
  if (s === 'box') { box(g, 2.3, .6, 1, c.a, 0, 1.5, len / 2 - .5); box(g, 2.3, .9, .3, c.a, 0, 1.6, -len / 2 + .15); box(g, .9, .08, 1.02, '#d9b98a', 0, 1.83, len / 2 - .5); windshield(.8, 1.6); }
  if (s === 'pickup') { box(g, 2.3, .55, 1.3, c.b, 0, 1.45, len / 2 - .65); for (const x of [-1.1, 1.1]) box(g, .14, .55, 1.8, c.a, x, 1.5, -1); box(g, 2.3, .55, .14, c.a, 0, 1.5, -1.95); windshield(.65, 1.55); box(g, .7, .5, .7, '#b9925f', .4, 1.5, -1.2); }
  if (s === 'jeep') { box(g, 2.3, .5, 1.3, c.a, 0, 1.45, 1.3); for (const x of [-1.05, 1.05]) box(g, .14, 1.5, .14, c.b, x, 1.9, -.8); box(g, 2.25, .14, .14, c.b, 0, 2.65, -.8); wheel(g, 0, 1.5, -2.2, .8); windshield(.6, 1.6); }
  if (s === 'racer') { box(g, 1.6, .35, 1.5, c.a, 0, 1.3, 1.1); box(g, .3, .1, 1.52, c.b, 0, 1.5, 1.1); for (const x of [-.8, .8]) box(g, .12, .6, .3, DARK, x, 1.45, -1.8); box(g, 2.6, .12, .6, c.b, 0, 1.8, -1.85); box(g, 2.7, .12, .7, c.b, 0, .6, len / 2 + .1); }
  if (s === 'bus') { for (const x of [-1.1, 1.1]) { box(g, .14, .6, len, c.a, x, 1.5, 0); for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) box(g, .16, .8, .16, DARK, x, 2.1, z); } box(g, 2.4, .2, len, c.a, 0, 2.55, -0.02); box(g, 2.2, .5, .1, GLASS, 0, 1.8, len / 2); }
  if (s === 'monster') { for (const x of [-1, 1]) box(g, .18, .7, len * .8, DARK, x, 1, 0); box(g, 2.3, .6, 1.4, c.a, 0, 2.15, 1.1); for (const x of [-.5, .5]) box(g, .25, .9, .25, c.b, x, 2.4, -1.7); windshield(.35, 2.25); }
  if (s === 'ice') { box(g, 2.3, 1.7, 1.8, c.a, 0, 2.1, -1); box(g, 2.35, .25, 1.85, c.b, 0, 2.5, -1); box(g, .7, .7, .7, '#d9a066', 0, 3.3, -1).rotation.y = .7; box(g, .9, .5, .9, c.b, 0, 3.85, -1).rotation.y = .3; windshield(1, 1.6); }
  if (s === 'tractor') { box(g, 1.3, .8, 1.6, c.a, 0, 1.6, 1.1); box(g, .22, 1.1, .22, DARK, .4, 2.4, 1.4); for (const x of [-1.25, 1.25]) box(g, .55, .14, 1.8, c.b, x, 1.75, -1.3); windshield(.2, 1.65); }
  return g;
};

const list = [];
SR.Cars = {
  list,
  clear(scene) { list.forEach(c => scene.remove(c.mesh)); list.length = 0; },
  spawn(scene, W) {
    const { count } = SR.carState(); if (!count) return;
    const open = W.tiles.filter(t => t.alive);
    for (let k = 0; k < 12; k++) {
      // أول سيارة تنزل هي أحدث إصدار
      const type = k < 3 ? count - 1 : SR.rand() * count | 0, t = open[SR.rand() * open.length | 0];
      let x = 0, z = 0, ok = false;
      for (let n = 0; n < 12 && !ok; n++) { x = W.cx(t.i) + (SR.rand() - .5) * 16; z = W.cx(t.j) + (SR.rand() - .5) * 16; ok = !W.solids.some(s => Math.abs(x - s.x) < s.hw + 2.4 && Math.abs(z - s.z) < s.hd + 2.4); }
      const c = { type, x, z, h:SR.rand() * 6.28, speed:0, driver:null, mesh:SR.makeCar(type), dead:!ok };
      c.mesh.position.set(x, 0, z); c.mesh.rotation.y = c.h; c.mesh.visible = ok; scene.add(c.mesh); list.push(c);
    }
  },
  near(p) { return list.find(c => !c.dead && c.driver === null && Math.hypot(c.x - p.x, c.z - p.z) < 4 && p.y < 2); },
  /* ركوب أو نزول */
  toggle(G) {
    const me = G.player, W = G.world;
    if (me.car) {
      const c = me.car; me.car = null; c.driver = null; c.speed = 0; me.vx = me.vz = 0;
      for (const s of [1, -1]) { const x = c.x + Math.cos(c.h) * 2.6 * s, z = c.z - Math.sin(c.h) * 2.6 * s; if (W.ground(x, z)) { me.x = x; me.z = z; break; } }
      W.collide(me, .7); SR.audio.sfx('step');
    } else {
      const c = SR.Cars.near(me); if (!c) return false;
      me.car = c; c.driver = 'me'; me.x = c.x; me.z = c.z; me.y = 0; me.vy = 0; me.gliding = false; me.camo = false;
      SR.audio.sfx('pickup'); G.toast('ركبت ' + SR.CARS[c.type].name, 1.5);
    }
    if (G.net) G.net.send({ t:'ev', k:'car', n:list.indexOf(me.car || SR.Cars.last), on:!!me.car });
    SR.Cars.last = me.car || SR.Cars.last;
    return true;
  },
  drive(G, dt, tx, tz) {
    const me = G.player, W = G.world, c = me.car, info = SR.CARS[c.type];
    const mag = Math.min(1, Math.hypot(tx, tz));
    let target = 0;
    if (mag > .1) {
      let d = Math.atan2(tx, tz) - c.h; d = Math.atan2(Math.sin(d), Math.cos(d));
      // السحب للخلف = رجوع
      const back = Math.abs(d) > 2.4 && c.speed < 6;
      if (back) d = Math.atan2(Math.sin(d + Math.PI), Math.cos(d + Math.PI));
      c.h += Math.max(-2.8 * dt, Math.min(2.8 * dt, d));
      target = info.speed * mag * (back ? -.4 : 1);
    }
    c.speed += (target - c.speed) * Math.min(1, dt * (mag > .1 ? 1.6 : 2.5));
    const px = me.x, pz = me.z;
    me.vx = Math.sin(c.h) * c.speed; me.vz = Math.cos(c.h) * c.speed; me.y = 0; me.vy = 0;
    me.x += me.vx * dt; me.z += me.vz * dt;
    const wx = me.x, wz = me.z;
    W.collide(me, 1.7);
    if (Math.hypot(me.x - wx, me.z - wz) > .02) c.speed *= .9;
    if (!W.ground(me.x, me.z)) {
      if (W.ground(px, pz)) { me.x = px; me.z = pz; c.speed = 0; }
      else { me.car = null; c.driver = null; c.dead = true; c.mesh.visible = false; me.y = .1; G.toast('طاحت السيارة! افتح المظلة', 2); me.gliding = true; return; }
    }
    c.x = me.x; c.z = me.z;
    if (Math.abs(c.speed) > 9) for (const b of G.bots) if (b.alive && !b.ally && !(b.hitCar > G.time) && Math.hypot(b.x - c.x, b.z - c.z) < 2.6 && b.y < 2) { b.hitCar = G.time + 1; G.damageBot(b, Math.abs(c.speed) * 2.2, me, 'دهس'); SR.audio.sfx('hit'); }
  },
  update(G, dt) {
    const me = G.player, W = G.world;
    for (const c of list) {
      if (c.dead) continue;
      if (c.driver !== null && c.driver !== 'me') {
        const b = G.bots.find(o => o.id === c.driver);
        if (!b || !b.alive) c.driver = null; else { const dx = b.x - c.x, dz = b.z - c.z; if (Math.hypot(dx, dz) > .05) c.h = Math.atan2(dx, dz); c.x = b.x; c.z = b.z; }
      }
      if (!W.ground(c.x, c.z) && c.driver === null) { c.dead = true; c.mesh.visible = false; continue; }
      c.mesh.position.set(c.x, c.driver !== null && Math.abs(c.speed) > 2 ? Math.abs(Math.sin(G.time * 18)) * .06 : 0, c.z); c.mesh.rotation.y = c.h;
      c.mesh.visible = Math.abs(c.x - me.x) < 100 && Math.abs(c.z - me.z) < 100;
    }
  }
};
})();
