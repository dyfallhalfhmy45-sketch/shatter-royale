/* المشاهدة بعد الموت وإعادة لقطة الموت لآخر 8 ثوانٍ (DE3) */
(() => {
const G = SR.game, KEEP = 80;
let frames = [], clock = 0, death = null, spec = null, replay = null;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const bar = document.createElement('div'); bar.id = 'specBar'; bar.hidden = true; document.body.appendChild(bar);
const css = document.createElement('style');
css.textContent = `#specBar{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:60;background:#f4e9cf;border:3px solid #2b1a10;border-radius:12px;padding:6px 8px;text-align:center;direction:rtl;width:min(560px,96vw);color:#2b1a10;font-size:13px}
#specBar button{font:800 13px inherit;padding:7px 10px;margin:2px;border:2px solid #2b1a10;border-radius:8px;background:#fff8e6;cursor:pointer}#specBar button.on{background:#ffd23f}#specBar input{width:100%;direction:ltr}
body.spectating #touch,body.spectating #tbtns,body.spectating #combat,body.spectating #cross,body.spectating #slots,body.spectating #hudWeapon,body.spectating #viewBtn{display:none!important}`;
document.head.appendChild(css);
const botName = b => b ? b.name || 'البوت ' + (b.id + 1) : '—';
const list = mates => G.bots.filter(b => b.alive && !!b.ally === mates);
function target() {
  const l = list(spec.mates);
  return l.find(b => b.id === spec.id) || l[0] || null;
}
function capture(cause) {
  const me = G.player, src = me.lastSrc, killer = G.bots.find(b => b.id === (src ? src.id : me.lastHitBy));
  death = { cause, killer:killer ? killer.id : null, name:killer ? botName(killer) : 'البيئة', weapon:src ? src.weapon : killer ? 'سلاح البوت' : cause, dmg:src ? Math.round(src.dmg) : 0,
    dist:killer ? Math.round(Math.hypot(killer.x - me.x, killer.z - me.z)) : 0, frames:frames.slice() };
}
function record(dt) {
  if (!G.player.alive || (clock += dt) < .1) return;
  clock = 0;
  const me = G.player;
  frames.push({ me:[me.x, me.y, me.z, G.yaw + Math.PI, me.hp], bots:G.bots.map(b => [b.x, b.y, b.z, b.yaw, b.alive ? 1 : 0]) });
  if (frames.length > KEEP) frames.shift();
}
function draw() {
  if (!spec) return;
  bar.hidden = false;
  const b = (a, t, on) => `<button data-a="${a}" class="${on ? 'on' : ''}">${t}</button>`;
  if (replay) {
    bar.innerHTML = `<div>🎬 لقطة الموت — القاتل: <b>${esc(death.name)}</b> • ${esc(death.weapon)}${death.dmg ? ' • الضرر ' + death.dmg : ''}${death.dist ? ` • ${death.dist}م` : ''}</div>
      <input type="range" id="repRange" min="0" max="${death.frames.length - 1}" step="0.1" value="${replay.t}">
      ${b('play', replay.playing ? '⏸ إيقاف' : '▶ تشغيل')}${b('cam', replay.killerCam ? 'زاوية القاتل ✔' : 'زاوية القاتل', replay.killerCam)}${b('exit', '✖ رجوع للمشاهدة')}`;
    return;
  }
  const t = target();
  bar.innerHTML = `<div>${t ? `تشاهد: <b>${esc(botName(t))}</b> (${t.ally ? 'زميل' : 'خصم'}) • ${t.alive ? 'حي' : 'خرج'}${t.remote ? '' : ' • صحة ' + Math.ceil(t.hp)}` : spec.mates ? 'ما بقي أحد من فريقك' : 'ما بقي خصوم'}</div>
    ${b('mates', `الزملاء (${list(true).length})`, spec.mates)}${b('foes', `الأعداء (${list(false).length})`, !spec.mates)}${b('prev', '◀ السابق')}${b('next', 'التالي ▶')}
    ${death && death.frames.length > 10 ? b('replay', '🎬 إعادة لقطة الموت') : ''}${G.results ? b('done', 'النتيجة') : ''}${b('lobby', 'اللوبي')}`;
}
function start(withReplay) {
  if (!G.player) return;
  if (!spec) spec = { mates:list(true).length > 0, id:null };
  G.spectating = true; G.endTimer = Infinity;
  document.body.classList.add('spectating');
  if (G.state !== 'playing') G.setState('playing');
  if (withReplay && death && death.frames.length > 10) replay = { t:0, playing:true, killerCam:false };
  draw();
}
function stop() { spec = replay = null; G.spectating = false; bar.hidden = true; document.body.classList.remove('spectating'); }
bar.addEventListener('click', e => {
  const btn = e.target.closest('button'); if (!btn || !spec) return;
  e.stopPropagation();
  const a = btn.dataset.a;
  if (a === 'mates' || a === 'foes') { spec.mates = a === 'mates'; spec.id = null; }
  if (a === 'prev' || a === 'next') { const l = list(spec.mates); if (l.length) { const i = Math.max(0, l.indexOf(target())); spec.id = l[(i + (a === 'next' ? 1 : l.length - 1)) % l.length].id; } }
  if (a === 'replay') replay = { t:0, playing:true, killerCam:false };
  if (a === 'play') { if (replay.t >= death.frames.length - 1) replay.t = 0; replay.playing = !replay.playing; }
  if (a === 'cam') replay.killerCam = !replay.killerCam;
  if (a === 'exit') replay = null;
  if (a === 'done') { stop(); G.setState('results'); return; }
  if (a === 'lobby') { stop(); G.setState('lobby'); return; }
  draw();
});
bar.addEventListener('input', e => { if (e.target.id === 'repRange' && replay) { replay.t = +e.target.value; replay.playing = false; } });
let redraw = 0;
SR.Spectate = {
  reset() { frames = []; death = null; clock = 0; stop(); },
  record, capture, start, stop,
  get death() { return death; },
  get replaying() { return !!replay; },
  /* بوتات مزيفة بمواقع اللقطة حتى لا نغيّر المباراة الجارية */
  bots() {
    if (!replay) return null;
    const f = death.frames[Math.floor(replay.t)];
    return G.bots.map((b, i) => { const r = f.bots[i]; return r ? Object.assign({}, b, { x:r[0], y:r[1], z:r[2], yaw:r[3], alive:!!r[4], drop:r[1] > 3 }) : b; });
  },
  camera(camera, hero, dt) {
    if (!spec) return false;
    for (const h of G.world.houses) h.roof.visible = true;
    let x, y, z, yaw;
    if (replay) {
      if (replay.playing) { replay.t = Math.min(death.frames.length - 1, replay.t + dt * 10); const r = bar.querySelector('#repRange'); if (r) r.value = replay.t; if (replay.t >= death.frames.length - 1) { replay.playing = false; draw(); } }
      const f = death.frames[Math.floor(replay.t)], k = G.bots.findIndex(b => b.id === death.killer), kr = k >= 0 ? f.bots[k] : null;
      hero.visible = true; hero.position.set(f.me[0], f.me[1], f.me[2]); hero.rotation.y = f.me[3];
      x = f.me[0]; y = Math.max(f.me[1], 0); z = f.me[2]; yaw = f.me[3];
      if (kr) {
        yaw = Math.atan2(x - kr[0], z - kr[2]);
        if (replay.killerCam) { camera.position.set(kr[0] - Math.sin(yaw) * 6, kr[1] + 6, kr[2] - Math.cos(yaw) * 6); camera.lookAt(x, y + 1.5, z); return true; }
      }
      camera.position.set(x - Math.sin(yaw) * 13 + Math.cos(yaw) * 5, y + 11, z - Math.cos(yaw) * 13 - Math.sin(yaw) * 5); camera.lookAt(x + Math.sin(yaw) * 3, y + 1, z + Math.cos(yaw) * 3);
      return true;
    }
    hero.visible = false;
    if ((redraw -= dt) <= 0) { redraw = .5; draw(); }
    const t = target(); if (!t) return true;
    spec.id = t.id; x = t.x; y = Math.max(t.y, 0); z = t.z; yaw = t.yaw;
    camera.position.set(x - Math.sin(yaw) * 10, y + 7, z - Math.cos(yaw) * 10); camera.lookAt(x + Math.sin(yaw) * 4, y + 2, z + Math.cos(yaw) * 4);
    return true;
  }
};
})();
