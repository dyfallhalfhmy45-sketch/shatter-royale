/* التلقيم بحركات مختلفة، التصويب والمناظير، الإضافات، الشنطة والاندفاع (DE3) */
(() => {
const RELOAD_PROFILES = SR.RELOAD_PROFILES = {
  rifle:{ duration:1.4, style:'mag_swap', cancelable:true },
  pistol:{ duration:1.0, style:'slide_rack', cancelable:true },
  bazooka:{ duration:2.6, style:'tube_breach', cancelable:false },
  bow:{ duration:1.2, style:'string_nock', cancelable:true }
};
function createReloadController(profiles = RELOAD_PROFILES) {
  let state = { active:false, weaponType:null, elapsed:0, duration:0 };
  const idle = () => { state = { active:false, weaponType:null, elapsed:0, duration:0 }; };
  function start(weaponType, ammo, maxAmmo) {
    if (state.active || ammo >= maxAmmo) return false;
    const cfg = profiles[weaponType] || profiles.rifle;
    state = { active:true, weaponType, elapsed:0, duration:cfg.duration };
    return true;
  }
  function update(dt, onComplete) {
    if (!state.active) return { active:false, progress:0 };
    state.elapsed += Math.min(dt, 0.05);
    const progress = Math.min(1, state.elapsed / state.duration);
    if (progress >= 1) { const t = state.weaponType; idle(); if (onComplete) onComplete(t); return { active:false, progress:1 }; }
    return { active:true, progress, style:(profiles[state.weaponType] || profiles.rifle).style };
  }
  function cancel() { const cfg = profiles[state.weaponType]; if (!state.active || !cfg || !cfg.cancelable) return false; idle(); return true; }
  return { start, update, cancel, reset:idle, getState:() => Object.assign({}, state) };
}
SR.createReloadController = createReloadController;
const ctl = createReloadController();
const ATT = SR.ATTACHMENTS = {
  red:{ name:'منظور نقطة حمراء', icon:'🔴', slot:'scope', zoom:1.5 },
  x2:{ name:'منظار 2x', icon:'🔭', slot:'scope', zoom:2 },
  x4:{ name:'منظار 4x', icon:'🔭', slot:'scope', zoom:4 },
  x8:{ name:'منظار قناصة 8x', icon:'🔭', slot:'scope', zoom:8 },
  sup:{ name:'كاتم صوت', icon:'🤫', slot:'muzzle' },
  ext:{ name:'مخزن موسّع', icon:'📦', slot:'mag' },
  grip:{ name:'مقبض ثبات', icon:'✊', slot:'grip' }
};
const cur = G => SR.WEAPONS[G.player.weapon];
const att = G => G.player.att[cur(G).id] || (G.player.att[cur(G).id] = {});
const type = w => w.melee ? null : /قوس|ليزر|طاقة|بلازما/.test(w.name) || w.model === 'crossbow' ? 'bow' : (w.splash >= 4) ? 'bazooka' : /مسدس/.test(w.name) || w.model === 'pistol' ? 'pistol' : 'rifle';
const clipOf = G => { const w = cur(G); return att(G).mag ? Math.ceil(w.clip * 1.5) : w.clip; };
let aim = false, reloading = null, flashT = 0, prop = null, propKey = '', adsFov = 1;
const ui = document.createElement('div');
ui.id = 'combat';
ui.innerHTML = '<div id="scope" hidden><i></i></div><div id="ring" hidden><b></b></div><div id="flash"></div>';
const css = document.createElement('style');
css.textContent = `#combat{position:fixed;inset:0;pointer-events:none;z-index:4}
#scope{position:absolute;inset:0;background:radial-gradient(circle at center,transparent 0 33vmin,rgba(0,0,0,.95) 34vmin)}
#scope i{position:absolute;left:50%;top:50%;width:66vmin;height:66vmin;transform:translate(-50%,-50%);border:3px solid #111;border-radius:50%;background:linear-gradient(#111,#111) center/1px 100% no-repeat,linear-gradient(#111,#111) center/100% 1px no-repeat}
#scope.red{background:none}#scope.red i{width:9px;height:9px;border:0;background:#ff2222;box-shadow:0 0 8px #f00}
#ring{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font:800 13px sans-serif;text-shadow:0 0 3px #000}
#ring[hidden],#scope[hidden]{display:none}
#flash{position:absolute;top:57%;left:0;right:0;text-align:center;font:800 18px sans-serif;color:#ffd23f;text-shadow:0 0 4px #000}
.xbtn{position:fixed;left:8px;z-index:5;cursor:pointer;font-size:18px;pointer-events:auto}#adsBtn{top:222px}#bagBtn{top:268px}#dashBtn{top:314px}#parryBtn{top:360px}
@media (max-height:520px){#adsBtn{left:62px;top:130px}#bagBtn{left:62px;top:176px}#dashBtn{left:108px;top:130px}#parryBtn{left:108px;top:176px}}
#inv{position:fixed;z-index:40;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,94vw);max-height:86vh;overflow:auto;background:#f4e9cf;border:4px solid #2b1a10;border-radius:12px;padding:10px;color:#2b1a10}
#inv p{margin:5px 0;display:flex;gap:6px;align-items:center;flex-wrap:wrap}#inv button{font:700 13px inherit;padding:4px 10px;border:2px solid #2b1a10;border-radius:8px;background:#ffd23f;cursor:pointer}`;
document.head.appendChild(css); document.body.appendChild(ui);
const $ = id => document.getElementById(id);
const C = SR.Combat = {
  type, ATT,
  start(G) { const me = G.player; me.att = {}; me.spares = []; me.dash = 0; me.dashCool = 0; aim = false; ctl.reset(); closeInv(); },
  flash(t) { $('flash').textContent = t; flashT = 1.2; },
  reload(G) {
    const me = G.player, w = cur(G), a = me.ammo[w.id];
    if (w.melee || me.reload > 0 || a.reserve <= 0) return;
    if (!ctl.start(type(w), a.clip, clipOf(G))) return;
    reloading = w.id; me.reload = ctl.getState().duration; SR.audio.sfx('reload');
  },
  update(G, dt) {
    const me = G.player;
    me.dash = Math.max(0, me.dash - dt); me.dashCool -= dt;
    if (flashT > 0 && (flashT -= dt) <= 0) $('flash').textContent = '';
    // تبديل السلاح يلغي التلقيم
    if (ctl.getState().active && reloading !== cur(G).id) { ctl.reset(); me.reload = 0; }
    const size = () => { const w = cur(G), a = me.ammo[w.id], n = Math.max(0, Math.min(clipOf(G) - a.clip, a.reserve)); a.clip += n; a.reserve -= n; };
    const r = ctl.update(dt, size);
    me.reload = r.active ? ctl.getState().duration - ctl.getState().elapsed : 0;
  },
  dash(G) {
    const me = G.player; if (me.dashCool > 0 || me.car || me.y > .5) return;
    me.dash = .2; me.dashCool = 2; SR.audio.sfx('fold');
    if (ctl.getState().active) { if (ctl.cancel()) me.reload = 0; else C.flash('تلقيم البازوكا لا يُلغى'); }
  },
  speed(G) { const me = G.player; return (me.dash > 0 ? 2.6 : 1) * (aim ? .65 : 1) * (SR.Workshop.speed(G)); },
  mods(G) { const a = att(G); return { spread:(a.grip ? .55 : 1) * (aim ? .45 : 1) * (a.muzzle ? .9 : 1), quiet:!!a.muzzle }; },
  ads(G, on) { if (on && G.state === 'playing' && cur(G).melee) { SR.Melee.parry(G); return; } aim = !!on && G.state === 'playing' && !G.player.car && !cur(G).melee && G.player.y <= .5; },
  toggleAds(G) { C.ads(G, !aim); },
  aiming(G) { if (aim && (G.player.car || cur(G).melee || !G.player.alive)) aim = false; return aim; },
  scopeOf(G) { const id = att(G).scope; return id ? id : /قناص/.test(cur(G).name) ? 'x4' : null; },
  zoom(G) { if (!G.player || !aim) return 1; const s = C.scopeOf(G); return s ? ATT[s].zoom : 1.25; },
  slots(G) { return SR.Workshop.slots(G) || SR.BAG_SIZE; },
  ammoFactor(G) { return SR.Workshop.ammoFactor(G); },
  label(G) { const a = att(G), l = Object.values(a).map(k => ATT[k].icon).join(''); return l ? ' ' + l : ''; },
  animate(G, rig, fpGun, camera) {
    const dt = G.frameDt || 1 / 60, base = camera.aspect < 1 ? 80 : 65, want = base / C.zoom(G);
    if (Math.abs(camera.fov - want) > .05) { camera.fov = THREE.MathUtils.damp(camera.fov, want, 14, dt); camera.updateProjectionMatrix(); }
    const sc = aim ? C.scopeOf(G) : null, el = $('scope');
    el.hidden = !sc; el.className = sc === 'red' ? 'red' : '';
    if (fpGun) fpGun.visible = !sc || sc === 'red';
    const st = ctl.getState(), k = st.active ? st.elapsed / st.duration : 0, ring = $('ring');
    ring.hidden = !st.active;
    if (st.active) { ring.style.background = `conic-gradient(#ffd23f ${k * 360}deg,rgba(0,0,0,.35) 0)`; ring.style.mask = ring.style.webkitMask = 'radial-gradient(closest-side,transparent 0 0,#000 0)'; ring.firstChild.textContent = Math.ceil(st.duration - st.elapsed) + 'ث'; }
    const targets = [rig.gun, fpGun].filter(Boolean);
    const style = st.active ? RELOAD_PROFILES[st.weaponType].style : null;
    for (const g of targets) pose(g, style, k, g === fpGun);
    if (style && rig.arms[1]) {
      const s = Math.sin(k * Math.PI);
      if (style === 'mag_swap') rig.arms[1].rotation.set(-1.2 - Math.sin(k * Math.PI * 3) * .4, 0, .5 * s);
      if (style === 'slide_rack') rig.arms[1].rotation.set(-1.5, 0, .4 * s + (k > .65 ? Math.sin(k * 40) * .15 : 0));
      if (style === 'tube_breach') { rig.arms[0].rotation.x = -.7 + .8 * s; rig.arms[1].rotation.set(k > .4 && k < .75 ? -2.2 : -1, 0, .7 * s); }
      if (style === 'string_nock') rig.arms[1].rotation.set(-1.5, 0, k < .6 ? k * 1.2 : .1);
    }
  },
  collect(G, p) {
    const me = G.player;
    if (p.kind.startsWith('a:')) {
      if (me.spares.length >= SR.Workshop.attachSlots(G)) return false;
      const id = p.kind.slice(2), a = att(G), d = ATT[id];
      if (!cur(G).melee && !a[d.slot] && (id !== 'x8' || /قناص/.test(cur(G).name))) a[d.slot] = id; else me.spares.push(id);
      SR.audio.sfx('pickup'); G.toast('حصلت على ' + d.name, 1.4); return true;
    }
    if (p.kind.startsWith('am:')) { const x = me.ammo[p.kind.slice(3)]; x.reserve += p.n; SR.audio.sfx('pickup'); G.toast(`ذخيرة +${p.n}`, 1.2); return true; }
    if (p.kind.startsWith('bp:')) { SR.Workshop.found(G, p); return true; }
    return null;
  },
  inventory(G) { if ($('inv')) closeInv(); else openInv(G); }
};
/* حركة السلاح نفسه: لكل نوع قطع ومسار مختلف */
function pose(g, style, k, fp) {
  const u = g.userData;
  if (!u.base) u.base = { p:g.position.clone(), r:g.rotation.clone() };
  if (u.prop && u.prop.userData.style !== style) { g.remove(u.prop); u.prop = null; }
  if (!style) { if (u.was) { g.position.copy(u.base.p); g.rotation.copy(u.base.r); u.was = false; } return; }
  u.was = true; g.position.copy(u.base.p); g.rotation.copy(u.base.r);
  if (!u.prop) {
    const q = u.prop = new THREE.Group(); q.userData.style = style; g.add(q);
    const box = SR.gunBox;
    if (style === 'mag_swap') box(q, .18, .5, .3, '#1f2937', 0, -.4, .2);
    if (style === 'slide_rack') { box(q, .2, .34, .2, '#1f2937', 0, -.45, -.05); box(q, .26, .14, .7, '#9ca3af', 0, .22, .25); }
    if (style === 'tube_breach') { box(q, .3, .3, .7, '#dc2626', 0, 0, -1.2); box(q, .42, .42, .12, '#44403c', 0, .3, -.6); }
    if (style === 'string_nock') { box(q, .03, .03, 1.1, '#f8fafc', 0, .2, 0); box(q, .14, .14, .3, '#22d3ee', 0, .05, -.3); }
  }
  const q = u.prop.children, s = Math.sin(k * Math.PI), sm = (a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
  if (style === 'mag_swap') { g.rotation.z += .7 * s; q[0].position.y = -.4 - (k < .5 ? sm(.15, .4) : 1 - sm(.55, .75)) * 1.1; }
  if (style === 'slide_rack') { g.rotation.x -= .45 * s; q[0].position.y = -.45 - (k < .45 ? sm(.1, .3) : 1 - sm(.45, .6)) * .9; q[1].position.z = .25 - Math.sin(sm(.65, .95) * Math.PI) * .45; }
  if (style === 'tube_breach') {
    const down = sm(0, .25) - sm(.75, 1);
    g.position.y -= (fp ? .35 : .6) * down; g.rotation.x += .9 * down; g.rotation.z += .35 * down;
    q[1].rotation.x = -1.9 * (sm(.2, .35) - sm(.68, .78));
    q[0].visible = k > .3 && k < .72; q[0].position.z = -2 + sm(.4, .68) * 1.6;
  }
  if (style === 'string_nock') { g.rotation.z -= .3 * s; q[0].position.z = -.5 * (k < .7 ? sm(.1, .7) : 0); q[1].position.y = .05 + (1 - sm(.3, .65)) * .9; }
}
function closeInv() { const el = document.getElementById('inv'); if (el) el.remove(); }
function openInv(G) {
  if (document.exitPointerLock) document.exitPointerLock();
  G.firing = false;
  const el = document.createElement('div'); el.id = 'inv'; document.body.appendChild(el);
  const drop = (kind, n) => {
    const me = G.player, t = G.world.tileAt ? G.world.tileAt(me.x, me.z) : G.world.tiles.find(t => t.alive && Math.abs(G.world.cx(t.i) - me.x) <= 10 && Math.abs(G.world.cx(t.j) - me.z) <= 10);
    if (!t) return false;
    const p = G.spawn(kind, t, me.x - G.world.cx(t.i) - Math.sin(G.yaw) * 2.5, me.z - G.world.cx(t.j) - Math.cos(G.yaw) * 2.5);
    p.wait = G.time + 3; if (n) p.n = n; return true;
  };
  const draw = () => {
    const me = G.player, a = att(G), w = cur(G);
    el.innerHTML = `<p><b>🎒 الشنطة</b> (${[...me.has].filter(i => i !== 'fist').length}/${C.slots(G)} أسلحة) <button data-a="close">✖ إغلاق (I)</button></p>` +
      [...me.has].filter(i => i !== 'fist').map(id => { const x = SR.weapon(id), am = me.ammo[id]; return `<p>${x.name} ${x.melee ? '' : `${am.clip}/${am.reserve}`} <button data-a="use" data-v="${id}">${id === w.id ? '✔' : 'استخدم'}</button><button data-a="drop" data-v="${id}">ارمِ</button>${am.reserve > 0 && !x.melee ? `<button data-a="ammo" data-v="${id}">ارمِ رصاص</button>` : ''}</p>`; }).join('') +
      `<p><b>المركّب على ${w.name}</b></p>` + (Object.values(a).map(k => `<p>${ATT[k].icon} ${ATT[k].name} <button data-a="off" data-v="${k}">فك</button></p>`).join('') || '<p>لا شيء</p>') +
      `<p><b>الإضافات في الشنطة</b></p>` + (me.spares.map((k, i) => `<p>${ATT[k].icon} ${ATT[k].name} <button data-a="on" data-v="${i}">ركّب</button><button data-a="dropatt" data-v="${i}">ارمِ</button></p>`).join('') || '<p>فاضية: دوّر على الإضافات في الخريطة والبيوت</p>');
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const me = G.player, v = b.dataset.v, a = att(G);
    switch (b.dataset.a) {
      case 'close': closeInv(); return;
      case 'use': G.select(SR.WEAPONS.findIndex(w => w.id === v)); break;
      case 'drop': if (drop('w:' + v)) { me.has.delete(v); Object.values(me.att[v] || {}).forEach(k => me.spares.push(k)); delete me.att[v]; if (SR.WEAPONS[me.weapon].id === v) { me.has.add('fist'); me.weapon = SR.WEAPONS.findIndex(w => w.id === ([...me.has].find(i => i !== 'fist') || 'fist')); } } break;
      case 'ammo': { const n = Math.min(me.ammo[v].reserve, SR.weapon(v).clip); if (n > 0 && drop('am:' + v, n)) me.ammo[v].reserve -= n; break; }
      case 'off': { const d = ATT[v]; delete a[d.slot]; me.spares.push(v); const am = me.ammo[cur(G).id]; if (d.slot === 'mag' && am.clip > cur(G).clip) { am.reserve += am.clip - cur(G).clip; am.clip = cur(G).clip; } break; }
      case 'on': { const k = me.spares[+v], d = ATT[k]; if (cur(G).melee) break; if (k === 'x8' && !/قناص/.test(cur(G).name)) { C.flash('منظار 8x للقناصة فقط'); break; } me.spares.splice(+v, 1); if (a[d.slot]) me.spares.push(a[d.slot]); a[d.slot] = k; break; }
      case 'dropatt': if (drop('a:' + me.spares[+v])) me.spares.splice(+v, 1); break;
    }
    draw();
  });
  draw();
}
/* مجسمات الغنائم الجديدة */
const base = SR.pickupModel;
SR.pickupModel = (kind, color) => {
  if (!/^(a|am|bp):/.test(kind)) return base(kind, color);
  const g = new THREE.Group(), box = SR.gunBox;
  if (kind.startsWith('a:')) { const k = kind.slice(2); if (ATT[k].slot === 'scope') { box(g, .4, .4, 1, '#1f2937', 0, 0, 0); box(g, .5, .5, .16, '#38bdf8', 0, 0, .55); box(g, .18, .25, .4, '#44403c', 0, -.3, 0); } else if (k === 'sup') { box(g, .35, .35, 1.3, '#27272a', 0, 0, 0); box(g, .4, .4, .15, '#9ca3af', 0, 0, -.6); } else if (k === 'ext') { box(g, .4, 1, .55, '#92400e', 0, 0, 0); box(g, .46, .12, .6, '#facc15', 0, -.5, 0); } else { box(g, .3, .9, .35, '#b91c1c', 0, 0, 0); box(g, .6, .2, .5, '#3a2412', 0, .5, 0); } }
  else if (kind.startsWith('am:')) { box(g, .8, .55, .5, '#b98a52', 0, 0, 0); for (const x of [-.2, 0, .2]) box(g, .12, .4, .12, '#facc15', x, .45, 0); }
  else { box(g, 1.2, .08, .9, '#2563eb', 0, 0, 0); box(g, .8, .1, .08, '#ffffff', 0, .03, -.15); box(g, .5, .1, .08, '#ffffff', -.15, .03, .15); for (const x of [-.65, .65]) box(g, .16, .18, 1, '#f4e9cf', x, .03, 0); }
  return g;
};
})();
