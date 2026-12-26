/* الضرب باليد والسيف: ارتداد، قوس ضربة، كومبو، وصد (DE3) */
(() => {
const G = SR.game, COMBO = [1, 1.15, 1.6], WINDOW = .9;
const S = { step:0, last:-9, until:0, cool:0 };
/* حساب نقي للضربة: الضرر والارتداد حسب السلاح وخطوة الكومبو */
function resolveMeleeHit(attacker, target, weapon, comboStep = 0) {
  const dx = target.x - attacker.x, dz = target.z - attacker.z, d = Math.hypot(dx, dz) || 1;
  const heavy = comboStep === 2, base = weapon.id === 'fist' ? 9 : weapon.id === 'hammer' ? 22 : 13;
  const push = base * (heavy ? 1.9 : 1);
  return { damage:Math.round(weapon.dmg * COMBO[comboStep]), kx:dx / d * push, kz:dz / d * push, stun:heavy ? .55 : .12, heavy };
}
let arc = null, arcT = 0;
function showArc(me, range, step) {
  if (!arc) {
    arc = new THREE.Mesh(new THREE.RingGeometry(.55, 1, 24, 1, -1.05, 2.1), new THREE.MeshBasicMaterial({ color:'#fff6d8', transparent:true, side:THREE.DoubleSide, depthWrite:false }));
    arc.rotation.order = 'YXZ';
  }
  if (arc.parent !== G.scene) G.scene.add(arc);
  arc.visible = true; arcT = .18;
  arc.scale.setScalar(range * .9);
  arc.position.set(me.x, me.y + 1.6, me.z);
  arc.rotation.set(-Math.PI / 2 + (step === 1 ? .45 : step === 2 ? -.8 : -.45), G.yaw + Math.PI / 2, 0);
  arc.material.color.set(step === 2 ? '#ffd23f' : '#fff6d8');
}
SR.resolveMeleeHit = resolveMeleeHit;
SR.Melee = {
  resolve:resolveMeleeHit,
  reset() { S.step = 0; S.last = -9; S.until = 0; S.cool = 0; arcT = 0; if (arc) arc.visible = false; },
  attack(G, w) {
    const me = G.player;
    S.step = G.time - S.last < WINDOW ? (S.step + 1) % 3 : 0; S.last = G.time;
    SR.audio.sfx(w.id === 'fist' ? 'punch' : 'swing');
    showArc(me, w.melee, S.step);
    const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
    for (const b of G.bots) {
      const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz);
      if (!b.alive || b.ally || d >= w.melee || Math.abs(b.y - me.y) >= 3 || (d >= 1.5 && (dx * fx + dz * fz) / d <= .3)) continue;
      const hit = resolveMeleeHit(me, b, w, S.step);
      if (!b.remote) { b.kx = hit.kx; b.kz = hit.kz; b.stun = hit.stun; b.pusher = me; }
      SR.audio.sfx('punch');
      G.damageBot(b, hit.damage, me, w.name);
    }
    if (S.step === 2) SR.Combat.flash('ضربة قاضية!');
    return S.step;
  },
  parry(G) {
    const me = G.player;
    if (!me || !me.alive || G.time < S.cool) return false;
    S.until = G.time + .45; S.cool = G.time + .9;
    showArc(me, 2.4, 1); SR.audio.sfx('swing');
    return true;
  },
  parrying(G) { return G.time < S.until; },
  update(G, dt) {
    if (!arc || !arc.visible) return;
    arcT -= dt; arc.material.opacity = Math.max(0, arcT / .18) * .85; arc.rotation.y -= dt * 7;
    if (arcT <= 0) arc.visible = false;
  }
};
})();
