/* يد التحكم (Xbox و PlayStation) عبر Gamepad API بالتخطيط القياسي */
(() => {
const G = SR.game;
let prev = [], focus = null, usedStick = false, usedFire = false, last = performance.now(), navWait = 0;
const dead = v => Math.abs(v) < .18 ? 0 : v;
const style = document.createElement('style');
style.textContent = '.padfocus{outline:4px solid #ffd23f!important;outline-offset:2px;box-shadow:0 0 0 7px #2b1a10!important}';
document.head.appendChild(style);
const targets = () => [...(document.getElementById('invite') ? document.querySelectorAll('#invite button') : document.getElementById('news') ? document.querySelectorAll('#news button') : document.querySelectorAll('[data-act], a.btn, select, input[type=range], input[type=checkbox]'))].filter(e => !e.disabled && e.offsetParent !== null && e.getBoundingClientRect().width > 0);
function setFocus(el) {
  if (focus) focus.classList.remove('padfocus');
  focus = el;
  if (el) { el.classList.add('padfocus'); el.scrollIntoView({ block:'nearest', inline:'nearest' }); }
}
/* ينقل التحديد لأقرب زر في اتجاه الأسهم */
function move(dx, dy) {
  const list = targets(); if (!list.length) return;
  if (!focus || !list.includes(focus)) return setFocus(document.querySelector('[data-act="start"]') || list[0]);
  const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const [x, y] = c(focus);
  let best = null, score = 1e9;
  for (const e of list) {
    if (e === focus) continue;
    const [a, b] = c(e), along = (a - x) * dx + (b - y) * dy, side = Math.abs((a - x) * dy) + Math.abs((b - y) * dx);
    if (along > 4 && along + side * 2 < score) { score = along + side * 2; best = e; }
  }
  if (best) setFocus(best);
}
const key = code => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles:true }));
function poll() {
  requestAnimationFrame(poll);
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  const pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p && p.connected);
  if (!pad) return;
  const b = pad.buttons.map(x => x.pressed || x.value > .5), hit = i => b[i] && !prev[i];
  const [lx, ly, rx, ry] = [0, 1, 2, 3].map(i => dead(pad.axes[i] || 0));
  const playing = G.state === 'playing' && !G.results;
  if (b.some(Boolean)) SR.audio.unlock();
  if (playing) {
    if (focus) setFocus(null);
    if (lx || ly) { G.stick = { x:lx, y:ly }; usedStick = true; }
    else if (usedStick) { G.stick = null; usedStick = false; }
    const s = G.save.settings.sens || 1;
    G.yaw -= rx * Math.abs(rx) * 3.4 * s * dt;
    G.pitch = Math.max(-.35, Math.min(.9, G.pitch + ry * Math.abs(ry) * 1.8 * s * dt));
    if (b[7]) { G.firing = true; usedFire = true; } else if (usedFire) { G.firing = false; usedFire = false; }
    const map = { 6:'KeyT', 10:'KeyZ', 11:'KeyI', 0:'Space', 1:'KeyC', 2:'KeyR', 3:'KeyF', 12:'KeyG', 13:'KeyX', 14:'KeyH', 15:'KeyB', 5:'KeyQ' };
    for (const i in map) if (hit(+i)) G.press(map[i]);
    if (hit(4)) { const l = G.weaponList(); G.select(l[(l.indexOf(G.player.weapon) + l.length - 1) % l.length]); }
    if (hit(8)) G.press('KeyV');
    if (hit(9)) key('Escape');
  } else {
    if (usedStick) { G.stick = null; usedStick = false; }
    if (usedFire) { G.firing = false; usedFire = false; }
    navWait -= dt;
    const dx = (b[15] ? 1 : 0) - (b[14] ? 1 : 0) || (Math.abs(lx) > .6 ? Math.sign(lx) : 0), dy = (b[13] ? 1 : 0) - (b[12] ? 1 : 0) || (Math.abs(ly) > .6 ? Math.sign(ly) : 0);
    if (!dx && !dy) navWait = 0;
    else if (navWait <= 0) { move(dx, dx ? 0 : dy); navWait = .22; }
    if (hit(0)) {
      if (!focus || !focus.isConnected) move(0, 1);
      else if (focus.tagName === 'SELECT') { focus.selectedIndex = (focus.selectedIndex + 1) % focus.options.length; focus.dispatchEvent(new Event('input', { bubbles:true })); }
      else focus.click();
      // الواجهة تعاد رسمها بعد الضغط، فنعيد التحديد للعنصر المقابل
      if (focus && !focus.isConnected) { const { act, id } = focus.dataset; setFocus(targets().find(e => e.dataset.act === act && e.dataset.id === id) || null); }
    }
    if (hit(1) || hit(9)) { if (document.getElementById('news')) SR.news.close(); else key('Escape'); }
  }
  prev = b;
}
window.addEventListener('gamepadconnected', () => G.toast && G.toast('تم توصيل يد التحكم: RT إطلاق • A قفز • X تعبئة • LB/RB تبديل السلاح', 5));
requestAnimationFrame(poll);
})();
