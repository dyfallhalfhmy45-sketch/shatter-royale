/* تعاوني ضد موجات البوتات: 5 موجات، يرجع الساقطون مع كل موجة (DE3) */
(() => {
const G = SR.game, WAVES = 5;
let S = null;
const size = n => Math.min(30, 4 + n * 4);
const enemies = () => G.bots.filter(b => !b.ally && (!b.remote || b.bot));
const humans = () => [G.player, ...G.bots.filter(b => b.ally && b.remote && !b.bot)];
const isHost = () => !G.net || G.net.host === G.net.id;
function revive(list) {
  for (const [id, x, z] of list) {
    const b = G.bots.find(o => o.id === id); if (!b) continue;
    Object.assign(b, { x, z, y:35, drop:true, alive:true, hp:100 + S.wave * 12, armed:true, vy:0, kx:0, kz:0, stun:0, target:null, goal:null, state:'roam' });
  }
}
function returnTeam() {
  const me = G.player, mate = G.bots.find(b => b.ally && b.alive && G.world.ground(b.x, b.z));
  if (!me.alive) {
    const t = G.world.randomTile();
    Object.assign(me, { alive:true, hp:100, armor:50, y:35, vy:0, gliding:true, x:mate ? mate.x : G.world.cx(t.i), z:mate ? mate.z : G.world.cx(t.j) });
    if (SR.Spectate) SR.Spectate.stop();
  }
  for (const b of G.bots) if (b.ally && !b.alive) Object.assign(b, { alive:true, hp:100, y:35, drop:true, vy:0, x:me.x + 4, z:me.z + 4 });
}
function begin(n, list) {
  S.wave = n; S.timer = 8;
  if (n > WAVES) { S.done = true; return SR.finish(true); }
  returnTeam(); revive(list); G.alive = G.bots.filter(b => b.alive).length + (G.player.alive ? 1 : 0);
  G.player.ammo && Object.entries(G.player.ammo).forEach(([id, a]) => { const w = SR.weapon(id); if (w && w.reserve) a.reserve = Math.max(a.reserve, w.reserve); });
  SR.Combat.flash(`الموجة ${n}/${WAVES}`); SR.audio.sfx('warn');
}
SR.Coop = {
  WAVES,
  active:() => !!S,
  wave:() => S ? S.wave : 0,
  start() {
    S = { wave:0, timer:7, done:false };
    enemies().forEach(b => b.alive = false);
    G.alive = G.bots.filter(b => b.alive).length + 1;
  },
  stop() { S = null; },
  tick(dt) {
    if (!S) return;
    const left = enemies().filter(b => b.alive).length;
    G.zoneText = left ? `الموجة ${S.wave}/${WAVES} • الأعداء ${left}` : S.done ? 'خلصت الموجات' : `الموجة ${S.wave + 1} بعد ${Math.ceil(Math.max(0, S.timer))}ث`;
    if (left || S.done || !isHost() || (S.timer -= dt) > 0) return;
    const n = S.wave + 1, W = G.world, c = G.player;
    const tiles = W.tiles.filter(t => t.alive && Math.hypot(W.cx(t.i) - c.x, W.cx(t.j) - c.z) > 35 && Math.hypot(W.cx(t.i) - c.x, W.cx(t.j) - c.z) < 90);
    const list = enemies().slice(0, n > WAVES ? 0 : size(n)).map((b, i) => { const t = tiles[(i * 7 + n) % tiles.length] || W.randomTile(); return [b.id, +(W.cx(t.i) + (i % 3) * 3 - 3).toFixed(1), +W.cx(t.j).toFixed(1)]; });
    if (G.net) G.net.send({ t:'wave', n, bots:list });
    begin(n, list);
  },
  onWave(m) { if (S) begin(m.n, m.bots); },
  onHost(id) { if (!G.net) return; G.net.host = id; for (const b of G.bots) if (b.bot) { b.remote = id !== G.net.id; if (!b.remote) { b.goal = null; b.think = 0; } } },
  /* أونلاين: سقوط كل اللاعبين. أوفلاين: سقوطك وكل بوتات فريقك */
  lost:() => !humans().some(h => h.alive) && (!!G.net || !G.bots.some(b => b.ally && b.alive))
};
})();
