/* ذكاء البوتات: الهروب من الطي، القتال، عبور الجسور، ورسمها كنسخ مكررة (Instancing) */
window.SR = window.SR || {};
(() => {
const rnd = (a, b) => a + SR.rand() * (b - a);
/* aim دقة، dmg ضرر، react تأخر ردة الفعل (ث)، turn سرعة الدوران (راديان/ث) */
const LEVELS = SR.LEVELS = SR.BOT_DIFFICULTY_PROFILES = {
  easy:  { label:'بسيط',     aim:.55, dmg:.6,  react:.9,  turn:3.5, speed:5,   sight:36, strafe:false, melee:.35 },
  normal:{ label:'متوسط',    aim:1,   dmg:1,   react:.45, turn:6,   speed:6,   sight:46, strafe:true,  melee:.6 },
  hard:  { label:'ذكي جداً', aim:1.5, dmg:1.3, react:.18, turn:10,  speed:7.2, sight:58, strafe:true,  melee:.9 }
};
const turnTo = (b, want, max) => { const d = Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)); b.yaw += Math.max(-max, Math.min(max, d)); };

/* آلة حالات: هبوط ← تسلح ← هروب / قتال / تجوال. كل حالة تدوم مدة دنيا فلا يدور البوت حول نفسه */
function updateBotAI(bots, b, dt, game, ramp = 1) {
  const W = game.world, lv = LEVELS[game.save.settings.level] || LEVELS.normal, me = game.player;
  if (b.drop) { b.y -= 7 * dt; if (b.y <= 0) { b.y = 0; b.drop = false; } return; }
  b.think -= dt; b.cool -= dt; b.slow -= dt; b.hold = (b.hold || 0) - dt; b.stun = (b.stun || 0) - dt;
  if (b.think <= 0) { bots.plan(b, game); b.think = .4 + lv.react * .5 + Math.random() * .2; }
  // الارتداد من الضرب
  if (b.kx || b.kz) {
    b.x += b.kx * dt; b.z += b.kz * dt; const k = Math.exp(-7 * dt); b.kx *= k; b.kz *= k;
    if (Math.hypot(b.kx, b.kz) < .4) b.kx = b.kz = 0;
  }
  const tg = b.target && b.target.alive ? b.target : null;
  const dist = tg ? Math.hypot(tg.x - b.x, tg.z - b.z) : 1e9;
  let want = b.fleeing ? 'flee' : tg && dist < (b.state === 'attack' ? lv.sight + 6 : lv.sight) ? 'attack' : 'roam';
  if (want !== b.state && (b.hold <= 0 || want === 'flee')) { b.state = want; b.hold = .7; }
  if (b.state === 'attack' && !tg) b.state = 'roam';
  if (b.stun <= 0) {
    let goal = b.goal, moving = false;
    if (b.state === 'attack') {
      if (dist > 14) goal = tg;
      else if (dist < 2.6) goal = null;
      else if (lv.strafe) {
        b.flip = (b.flip || 0) - dt;
        if (b.flip <= 0 || !b.side) { b.side = Math.random() < .5 ? 1 : -1; b.flip = 1.4 + Math.random() * 1.8; }
        const ux = (tg.x - b.x) / (dist || 1), uz = (tg.z - b.z) / (dist || 1), close = dist < 7 ? -.6 : 0;
        goal = { x:b.x + (-uz * b.side + ux * close) * 4, z:b.z + (ux * b.side + uz * close) * 4 };
      } else goal = null;
    }
    if (goal && b.y >= 0) {
      const r = bots.route(b, goal, W), dx = r.x - b.x, dz = r.z - b.z, d = Math.hypot(dx, dz);
      if (d > .8) {
        const sp = (b.state === 'flee' ? lv.speed * 1.6 : lv.speed) * (b.slow > 0 ? .4 : 1) * dt, nx = b.x + dx/d*sp, nz = b.z + dz/d*sp;
        if (W.ground(nx, nz) || !W.ground(b.x, b.z)) { b.x = nx; b.z = nz; moving = true; } else { b.goal = null; b.side = -b.side; }
        if (b.state !== 'attack') turnTo(b, Math.atan2(dx, dz), lv.turn * dt);
      }
    }
    // عالق في جدار: غيّر الوجهة
    b.stuckT = (b.stuckT || 0) + dt;
    if (b.stuckT > 1.2) { if (moving && Math.hypot(b.x - (b.sx || 0), b.z - (b.sz || 0)) < 1) { b.goal = null; b.side = -(b.side || 1); } b.sx = b.x; b.sz = b.z; b.stuckT = 0; }
  }
  W.collide(b, .7);
  if (b.state === 'attack' && tg) turnTo(b, Math.atan2(tg.x - b.x, tg.z - b.z), lv.turn * dt);
  if (!W.ground(b.x, b.z) || b.y < 0) { b.vy -= 30 * dt; b.y += b.vy * dt; if (b.y < -25) game.eliminate(b, b.pusher || null, 'الفراغ'); }
  else b.vy = 0;
  if (game.mode === 'train' || b.armed === false || !b.alive || !tg || b.y < 0 || b.hologram || game.time <= 12 || b.stun > 0 || b.state !== 'attack') { b.wind = 0; return; }
  const ready = game.time - (b.seen || 0) >= lv.react;
  if (tg === me && dist < 3.4 && Math.abs(me.y - b.y) < 2.5) {
    // ضربة قريبة لها تمهيد يعطيك فرصة للصد
    if (b.wind > 0) { b.wind -= dt; if (b.wind <= 0) { game.botMelee(b, 11 * lv.dmg * ramp); b.cool = 1.3 / lv.aim; } }
    else if (b.cool <= 0 && ready) { if (Math.random() < lv.melee) { b.wind = .4; game.telegraph(b); } else b.cool = .5; }
    return;
  }
  b.wind = 0;
  if (b.cool > 0 || !ready || dist >= 42) return;
  if (tg === me) { game.botShoot(b, lv.aim * ramp, 6 * lv.dmg * ramp); b.cool = rnd(1.4, 2.8) / lv.aim; }
  else {
    if (Math.random() < .45) game.damageBot(tg, rnd(8, 18) * ramp, b);
    if (dist < 60 && Math.hypot(b.x - me.x, b.z - me.z) < 60) game.tracer(b, tg);
    b.cool = rnd(.9, 2);
  }
}
SR.updateBotAI = updateBotAI;

SR.Bots = class {
  constructor(scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const lambert = new THREE.MeshLambertMaterial(), outline = new THREE.MeshBasicMaterial({ color:'#2b1d10', side:THREE.BackSide });
    // [dx, y, dz, w, h, d, لون ثابت أو null للون اللاعب]
    this.parts = [
      [-.28,.5,0,.4,1,.45,'#3b5f8a'], [.28,.5,0,.4,1,.45,'#3b5f8a'], [0,1.55,0,1.05,1.1,.6,null],
      [0,2.45,0,.65,.65,.65,'#d9a878'], [-.16,2.48,.33,.12,.12,.06,'#1d130a'], [.16,2.48,.33,.12,.12,.06,'#1d130a'],
      [-.68,1.6,.25,.26,.28,.9,'#d9a878'], [.6,1.6,.3,.26,.28,.9,'#d9a878'], [0,1.6,-.45,.6,.7,.3,'#8a5a2b'], [0,2.82,0,.72,.18,.72,'#f4e9cf'], [.45,1.6,.6,.25,.28,1.3,'#d0d4da']
    ];
    if (SR.toon) this.parts = [
      [-.28,.5,0,.44,1,.5,'#3b5f8a'], [.28,.5,0,.44,1,.5,'#3b5f8a'], [0,1.5,0,1.05,1.05,.66,null],
      [0,2.58,0,.98,.94,.92,'#f0bd8c'], [-.2,2.62,.46,.24,.3,.08,'#ffffff'], [.2,2.62,.46,.24,.3,.08,'#ffffff'],
      [-.68,1.55,.25,.3,.32,.85,'#f0bd8c'], [.6,1.55,.3,.3,.32,.85,'#f0bd8c'], [0,1.55,-.45,.66,.74,.36,null], [0,3.08,0,1.05,.26,1,'#f4e9cf'], [.45,1.55,.6,.28,.32,1.3,'#d0d4da'],
      [-.18,2.61,.51,.12,.16,.05,'#1d130a'], [.18,2.61,.51,.12,.16,.05,'#1d130a']
    ];
    if (SR.carton) {
      for (const p of this.parts) if (p[6] === '#f0bd8c') p[6] = '#c8975c';
      this.parts.push([.18,1.5,0,.24,1.08,.7,'#e3c58e'], [0,3.02,0,.3,.1,.96,'#e3c58e'], [-.42,1.95,.35,.16,.16,.08,'#ffd54a'], [.42,1.95,.35,.16,.16,.08,'#ffd54a']);
    }
    const solid = SR.toon ? SR.toonMat('#ffffff') : SR.real && new THREE.MeshStandardMaterial({ roughness:.7, envMapIntensity:.6 });
    this.meshes = this.parts.map(p => new THREE.InstancedMesh(SR.real ? SR.look.rbox(p[3], p[4], p[5], 4) : geo, solid || lambert, 99));
    this.line = new THREE.InstancedMesh(geo, outline, 100);
    this.meshes.forEach(m => m.castShadow = true);
    this.line.visible = !SR.real;
    if (SR.toon) this.parts.forEach((p, k) => {
      if (Math.max(p[3], p[4], p[5]) < .35) return;
      const ink = new THREE.InstancedMesh(SR.look.rbox(p[3] + .09, p[4] + .09, p[5] + .09, 4), SR.look.ink, 99);
      ink.instanceMatrix = this.meshes[k].instanceMatrix; ink.frustumCulled = false; scene.add(ink);
    });
    [...this.meshes, this.line].forEach(m => { m.frustumCulled = false; scene.add(m); });
    this.d = new THREE.Object3D(); this.col = new THREE.Color();
  }
  spawn(world, count = 99) {
    const tiles = world.tiles.filter(t => t.alive), list = [];
    const shirts = ['#c0504d','#8e5bb5','#4f9a5a','#e08a2e','#2f8fa8','#b0476f'];
    for (let n = 0; n < count; n++) {
      const t = tiles[SR.rand() * tiles.length | 0];
      const b = { id:n, x:world.cx(t.i) + rnd(-9,9), z:world.cx(t.j) + rnd(-9,9), y:0, vy:0, yaw:rnd(0,6), hp:100, alive:true, slow:0, think:rnd(0,.5), cool:rnd(1,3), target:null, goal:null, hologram:false };
      world.collide(b, .7); b.y = rnd(16, 34); b.drop = true; b.ally = false;
      list.push(b);
      this.parts.forEach((p, k) => this.meshes[k].setColorAt(n, SR.real ? this.col.set(p[6] || shirts[n % shirts.length]).convertSRGBToLinear() : this.col.set(p[6] || shirts[n % shirts.length])));
    }
    this.meshes.forEach(m => m.instanceColor.needsUpdate = true);
    return list;
  }
  paint(list) {
    list.forEach((b, n) => { if (!b.color) return; this.meshes[2].setColorAt(n, this.col.set(b.color).convertSRGBToLinear()); });
    this.meshes[2].instanceColor.needsUpdate = true;
    // ألوان شنط متنوعة (الجزء رقم 8 هو الشنطة)
    const bags = ['#8a5a2b','#dc2626','#2563eb','#16a34a','#ec4899','#f59e0b','#7c3aed','#475569'];
    list.forEach((b, n) => { this.col.set(b.bagColor || bags[(b.id || n) % bags.length]); if (SR.real) this.col.convertSRGBToLinear(); this.meshes[8].setColorAt(n, this.col); });
    this.meshes[8].instanceColor.needsUpdate = true;
  }
  /* أقرب نقطة آمنة أو هدف */
  plan(b, game) {
    const W = game.world, me = game.player;
    let best = null, bd = b.id % 4 === 0 ? 40 : 30;
    for (const o of game.bots) {
      if (o === b || !o.alive || o.drop || (b.ally && o.ally)) continue;
      const d = Math.hypot(o.x - b.x, o.z - b.z);
      if (d < bd) { bd = d; best = o; }
    }
    if (me.alive && !b.ally) {
      const d = Math.hypot(me.x - b.x, me.z - b.z), range = me.camo ? 5 : W.season.dark ? 30 : 48;
      if (d < range && (d < bd || (d < 25 && b.id % 3 === 0))) best = me;
    }
    if (best && best !== me && W.zones.some(z => z.kind === 'smoke' && Math.hypot(z.x - best.x, z.z - best.z) < z.r)) best = null;
    // يبقى على هدفه ما دام قريباً، حتى لا يتذبذب بين هدفين
    const old = b.target;
    if (old && old !== best && old.alive && !(old === me && me.camo)) {
      const od = Math.hypot(old.x - b.x, old.z - b.z);
      if (od < 45 && (!best || od < Math.hypot(best.x - b.x, best.z - b.z) * 1.4)) best = old;
    }
    if (best !== old) b.seen = game.time;
    b.target = best;
    if (b.armed === false) {
      // البوت الأعزل يدوّر على سلاح أولاً
      let near = null, nd = 70;
      for (const p of game.pickups) if (p.kind[0] === 'w' && p.t.alive) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < nd) { nd = d; near = p; } }
      b.target = null;
      if (nd < 2.2 || game.time > 30 + b.id % 25) b.armed = true;
      else if (near) { b.goal = { x:near.x, z:near.z }; return; }
    }
    const t = W.tileAt(b.x, b.z);
    const unsafe = !t || !t.alive || t.warn;
    if (unsafe || !b.goal || Math.hypot(b.goal.x - b.x, b.goal.z - b.z) < 3) {
      const B = W.bounds;
      let safe = W.tiles.filter(q => q.alive && !q.warn && q.i >= B.x0 && q.i <= B.x1 && q.j >= B.z0 && q.j <= B.z1);
      if (!safe.length) safe = W.tiles.filter(q => q.alive);
      let pickT = null, pd = 1e9;
      for (let k = 0; k < (unsafe ? safe.length : Math.min(6, safe.length)); k++) {
        const q = unsafe ? safe[k] : safe[Math.random() * safe.length | 0];
        const d = Math.hypot(W.cx(q.i) - b.x, W.cx(q.j) - b.z);
        if (d < pd) { pd = d; pickT = q; }
      }
      if (pickT) b.goal = { x:W.cx(pickT.i) + rnd(-7,7), z:W.cx(pickT.j) + rnd(-7,7) };
    }
    if (b.ally && !unsafe && !best && me.alive) b.goal = { x:me.x + (b.id - 1) * 4, z:me.z + 4 };
    b.fleeing = unsafe;
  }
  /* إذا كان الهدف خلف الوادي، توجّه للجسر */
  route(b, g, W) {
    const T = SR.MAP.T;
    for (const [list, a, c, flag] of [[W.gapCols,'x','z',true], [W.gapRows,'z','x',false]]) {
      for (const k of list) {
        const mid = W.cx(k), side = Math.sign(b[a] - mid);
        const inside = Math.abs(b[a] - mid) < T/2 + 1;
        if (!inside && side === Math.sign(g[a] - mid)) continue;
        let best = null, bd = 1e9;
        for (const br of W.bridges) if (br.alive && br.alongX === flag && W.cx(flag ? br.i : br.j) === mid) { const d = Math.abs(br[c] - b[c]); if (d < bd) { bd = d; best = br; } }
        if (!best) return inside ? g : { x:b.x, z:b.z };
        const onLane = Math.abs(b[c] - best[c]) < 2;
        const out = {}; out[c] = best[c];
        out[a] = onLane ? mid + Math.sign(g[a] - mid || 1) * (T/2 + 4) : mid + (side || 1) * (T/2 + 3);
        return out;
      }
    }
    return g;
  }
  update(dt, game) {
    const ramp = .75 + Math.min(game.time / 300, 1) * .75;
    for (const b of game.bots) if (b.alive && !b.remote) updateBotAI(this, b, dt, game, ramp);
  }
  render(bots) {
    const d = this.d;
    for (let n = 0; n < 100; n++) {
      const b = bots[n];
      const show = b && b.alive;
      let yaw = 0, swing = 0, bob = 0;
      if (show) {
        if (b.ry === undefined) { b.ry = b.yaw; b.px = b.x; b.pz = b.z; b.ph = n; b.walk = 0; }
        b.ry += Math.atan2(Math.sin(b.yaw - b.ry), Math.cos(b.yaw - b.ry)) * .2;
        const moved = Math.min(.6, Math.hypot(b.x - b.px, b.z - b.pz)); b.px = b.x; b.pz = b.z;
        b.walk += ((moved > .02 && b.y < .1 ? 1 : 0) - b.walk) * .15; b.ph += moved * 1.2;
        yaw = b.ry; swing = Math.sin(b.ph) * .8 * b.walk; bob = Math.abs(Math.cos(b.ph)) * .14 * b.walk;
      }
      const s = Math.sin(yaw), c = Math.cos(yaw);
      this.parts.forEach((p, k) => {
        if (show && !(b.armed === false && p[6] === '#d0d4da')) {
          const leg = k < 2 ? swing * (k ? -1 : 1) : 0, pz = p[2] - Math.sin(leg) * .5;
          d.position.set(b.x + p[0]*c + pz*s, b.y + p[1] + (k < 2 ? (1 - Math.cos(leg)) * .5 : bob), b.z - p[0]*s + pz*c); d.rotation.set(leg, yaw, 0, 'YXZ');
          if (SR.real) d.scale.setScalar(1); else d.scale.set(p[3], p[4], p[5]); }
        else d.scale.setScalar(0);
        d.updateMatrix(); this.meshes[k].setMatrixAt(n, d.matrix);
      });
      if (show) { d.position.set(b.x, b.y + 1.55, b.z); d.scale.set(1.2, 1.25, .75); d.rotation.set(0, yaw, 0); } else d.scale.setScalar(0);
      d.updateMatrix(); this.line.setMatrixAt(n, d.matrix);
    }
    [...this.meshes, this.line].forEach(m => m.instanceMatrix.needsUpdate = true);
  }
};
})();
