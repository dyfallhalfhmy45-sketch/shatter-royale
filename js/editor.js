/* مصمم المابات: محرر 3D + تجربة فورية + مابات المجتمع (DE3) */
(() => {
const G = SR.game;
const LIB = {
  pillar:['عمود','#c99a62',[2,6,2]], platform:['منصة','#d9b98a',[6,.6,6]], wall:['جدار','#b0793f',[8,3,.6]], ramp:['منحدر','#a16207',[4,.6,8]],
  trap:['فخ','#dc2626',[3,.4,3]], spawn:['نقطة ظهور','#16a34a',[2,.2,2]], portal:['بوابة','#7c3aed',[2.4,3.4,.5]], fx:['مؤثر','#f472b6',[1,1,1]],
  plate:['لوحة ضغط','#e8742c',[2.4,.2,2.4]], dummy:['دمية قص','#c0504d',[1.2,2.2,1.2]], loot:['نقطة لوت','#facc15',[1,1,1]], shop:['متجر (مدفوع)','#0ea5e9',[2,2,2]], finish:['خط النهاية','#f8fafc',[4,.3,4]]
};
const PERKS = { speed:'سرعة', jump:'قفزة عالية', shield:'درع', gold_seal:'ختم ذهبي للاسم', fast_cut:'مقص قص سريع', reveal_exit:'كشف المخرج', trap_save:'إنقاذ من فخ مرة', parachute:'مظلة نزول', supply:'صندوق إمداد للفريق' };
/* حركة العنصر وربطه بلوحة ضغط */
const moveOf = m => m && ['x','y','z'].includes(m.axis) && Number.isFinite(m.dist) && Math.abs(m.dist) <= 40 ? { axis:m.axis, dist:m.dist, speed:Math.max(.1, Math.min(5, +m.speed || 1)), phase:+m.phase || 0 } : null;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Math.random().toString(36).slice(2, 9);
/* مخزن مركزي للحالة: العناصر، المختار، والتراجع/الإعادة */
function createStore() {
  const s = { objects:[], selected:[], name:'مابي', code:'', past:[], future:[], last:'[]' };
  s.commit = () => { const now = JSON.stringify(s.objects); if (now === s.last) return false; s.past.push(s.last); if (s.past.length > 100) s.past.shift(); s.future.length = 0; s.last = now; return true; };
  const go = (from, to) => { if (!from.length) return false; to.push(s.last); s.last = from.pop(); s.objects = JSON.parse(s.last); s.selected = s.selected.filter(id => s.objects.some(o => o.id === id)); return true; };
  s.undo = () => go(s.past, s.future); s.redo = () => go(s.future, s.past);
  s.load = (objects, name, code) => { s.objects = objects; s.selected = []; s.name = name; s.code = code || ''; s.past = []; s.future = []; s.last = JSON.stringify(objects); };
  return s;
}
const store = createStore();
function createMapPayload({ code, name, creatorId, objects = [] }) {
  return { version:1, code, name, creatorId, updatedAt:new Date().toISOString(), objects:objects.map(obj => ({
    id:obj.id, type:obj.type, pos:[obj.x, obj.y, obj.z], rot:[obj.rx || 0, obj.ry || 0, obj.rz || 0], scale:[obj.sx || 1, obj.sy || 1, obj.sz || 1],
    color:obj.color, material:obj.material, opacity:obj.opacity, group:obj.group, move:obj.move || undefined, link:obj.link || undefined, paidItem:obj.paidItem || null })) };
}
function fromPayload(m) {
  if (!m || m.version !== 1 || !Array.isArray(m.objects) || m.objects.length > 300) return null;
  const vec = v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isFinite(x) && Math.abs(x) <= 500);
  const out = [];
  for (const o of m.objects) {
    if (!o || !Object.hasOwn(LIB, o.type) || !vec(o.pos) || !vec(o.rot) || !vec(o.scale)) return null;
    const p = o.paidItem && typeof o.paidItem === 'object' && Object.hasOwn(PERKS, o.paidItem.perk) ? { id:String(o.paidItem.id), name:String(o.paidItem.name).slice(0, 30), cur:o.paidItem.cur === 'gems' ? 'gems' : 'gold', price:Math.max(1, Math.floor(+o.paidItem.price) || 1), perk:o.paidItem.perk, repeat:!!o.paidItem.repeat } : null;
    out.push({ id:String(o.id || uid()).slice(0, 16), type:o.type, x:o.pos[0], y:o.pos[1], z:o.pos[2], rx:o.rot[0], ry:o.rot[1], rz:o.rot[2], sx:o.scale[0], sy:o.scale[1], sz:o.scale[2],
      color:/^#[0-9a-f]{6}$/i.test(o.color) ? o.color : LIB[o.type][1], material:['cardboard','paper','glow'].includes(o.material) ? o.material : 'cardboard', opacity:o.opacity >= .1 && o.opacity <= 1 ? o.opacity : 1, group:o.group ? String(o.group).slice(0, 16) : '', move:moveOf(o.move), link:o.link ? String(o.link).slice(0, 12) : '', paidItem:p });
  }
  return out;
}
SR.createMapPayload = createMapPayload;
function splitUgcRevenue(totalAmount, feeRate = 0.01) {
  const safeAmount = Math.max(0, Number(totalAmount) || 0), platformFee = Math.floor(safeAmount * feeRate);
  return { totalAmount:safeAmount, platformFee, creatorShare:safeAmount - platformFee };
}
SR.splitUgcRevenue = splitUgcRevenue; SR.purchaseInsideMap = purchaseInsideMap;
async function purchaseInsideMap({ mapCode, itemId, secret, nonce, endpoint = SR.UGC_URL + '/purchase' }) {
  const res = await fetch(endpoint, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ mapCode, itemId, secret, nonce }) });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.message || 'تعذر إتمام الشراء داخل الماب');
  return data;
}
const online = () => SR.Cloud.enabled() || SR.UGC_URL && (/^https:/.test(SR.UGC_URL) || !(location.protocol === 'file:' || location.hostname.endsWith('github.io')));
const api = async (path, body) => { const r = await fetch(SR.UGC_URL + path, body ? { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(Object.assign({ secret:G.save.secret }, body)) } : undefined); return r.json(); };

const css = document.createElement('style');
css.textContent = `#ed{position:fixed;inset:0;z-index:80;background:#8fd0e8;direction:rtl}#ed canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#ed .edbar{position:absolute;display:flex;gap:4px;flex-wrap:wrap;background:rgba(244,233,207,.94);border:2px solid #2b1a10;border-radius:10px;padding:5px;max-height:44vh;overflow:auto;color:#2b1a10}
#ed button,#ed select,#ed input{font-family:inherit;font-weight:700;font-size:12px;border:2px solid #2b1a10;border-radius:7px;background:#fff8e6;padding:5px 8px;color:#2b1a10}#ed button{cursor:pointer}#ed button.on{background:#ffd23f}
#edtop{top:6px;left:6px;right:6px}#edlib{bottom:6px;left:6px;right:270px}#edside{top:92px;right:6px;width:250px;max-height:calc(100% - 100px)!important;flex-direction:column;flex-wrap:nowrap!important}
#edside input[type=range]{padding:0}#edhud{position:absolute;top:8px;left:50%;transform:translateX(-50%);background:#f4e9cf;border:2px solid #2b1a10;border-radius:8px;padding:6px 14px;font-weight:800;white-space:nowrap}
#edplay{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:space-between;padding:0 14px;pointer-events:none}#edplay button{pointer-events:auto;width:56px;height:56px;font-size:20px}
#edpanel{position:absolute;inset:8% 8%;background:#f4e9cf;border:4px solid #2b1a10;border-radius:12px;padding:10px;overflow:auto;color:#2b1a10}#edpanel textarea{width:100%;height:110px;direction:ltr}
@media (max-width:700px){#edside{width:170px}#edlib{right:186px}#edside{top:130px}}`;
document.head.appendChild(css);

let playOnly = false, root, renderer, scene, camera, orbit, tc, pivot, raf, meshes = new Map(), play = null, snap = true, mode = 'translate', multi = false, msg = '';
const geo = {};
function makeMesh(o) {
  const [, , size] = LIB[o.type];
  if (!geo[o.type]) geo[o.type] = o.type === 'pillar' ? new THREE.CylinderGeometry(size[0] / 2, size[0] / 2, size[1], 12) : o.type === 'fx' ? new THREE.OctahedronGeometry(.8) : o.type === 'loot' ? new THREE.DodecahedronGeometry(.6) : new THREE.BoxGeometry(...size);
  const m = new THREE.Mesh(geo[o.type], new THREE.MeshLambertMaterial());
  m.userData.id = o.id; return m;
}
function paint(m, o) {
  m.position.set(o.x, o.y, o.z); m.rotation.set(o.rx, o.ry, o.rz); m.scale.set(o.sx, o.sy, o.sz);
  const mat = m.material; mat.color.set(o.color); mat.opacity = o.opacity; mat.transparent = o.opacity < 1;
  mat.emissive.set(o.material === 'glow' ? o.color : '#000000'); mat.emissiveIntensity = .6;
  if (store.selected.includes(o.id) && !play) mat.emissive.set('#665500');
  mat.wireframe = false;
}
function sync() {
  if (!scene) return;
  tc.detach(); releasePivot();
  const ids = new Set(store.objects.map(o => o.id));
  for (const [id, m] of meshes) if (!ids.has(id)) { scene.remove(m); m.material.dispose(); meshes.delete(id); }
  for (const o of store.objects) { let m = meshes.get(o.id); if (!m || m.geometry !== geo[o.type]) { if (m) scene.remove(m); m = makeMesh(o); meshes.set(o.id, m); scene.add(m); } paint(m, o); }
  attach(); side(); autosave();
}
const sel = () => store.objects.filter(o => store.selected.includes(o.id));
function releasePivot() { for (const m of [...pivot.children]) scene.attach(m); }
function attach() {
  const list = sel(); if (!list.length || play) return;
  if (list.length === 1) { tc.attach(meshes.get(list[0].id)); return; }
  pivot.position.set(0, 0, 0); pivot.rotation.set(0, 0, 0); pivot.scale.set(1, 1, 1);
  for (const o of list) pivot.position.add(meshes.get(o.id).position);
  pivot.position.divideScalar(list.length); pivot.updateMatrixWorld();
  for (const o of list) pivot.attach(meshes.get(o.id));
  tc.attach(pivot);
}
function bake() {
  releasePivot();
  for (const o of sel()) { const m = meshes.get(o.id), r = v => Math.round(v * 1000) / 1000;
    Object.assign(o, { x:r(m.position.x), y:r(m.position.y), z:r(m.position.z), rx:r(m.rotation.x), ry:r(m.rotation.y), rz:r(m.rotation.z), sx:r(Math.max(.1, Math.abs(m.scale.x))), sy:r(Math.max(.1, Math.abs(m.scale.y))), sz:r(Math.max(.1, Math.abs(m.scale.z))) }); }
  store.commit(); sync();
}
function select(id, add) {
  const o = store.objects.find(x => x.id === id);
  const ids = !o ? [] : o.group ? store.objects.filter(x => x.group === o.group).map(x => x.id) : [id];
  if (add && o) store.selected = ids.every(i => store.selected.includes(i)) ? store.selected.filter(i => !ids.includes(i)) : [...new Set([...store.selected, ...ids])];
  else store.selected = ids;
  sync();
}
function add(type) {
  if (store.objects.length >= 300) return say('الحد 300 عنصر');
  const [, color, size] = LIB[type], t = orbit.target, step = snap ? 1 : .01, r = v => Math.round(v / step) * step;
  const o = { id:uid(), type, x:r(t.x), y:size[1] / 2, z:r(t.z), rx:type === 'ramp' ? -.35 : 0, ry:0, rz:0, sx:1, sy:1, sz:1, color, material:'cardboard', opacity:1, group:'', paidItem:null };
  if (type === 'ramp') o.y = 1.6;
  if (type === 'shop') o.paidItem = { id:o.id, name:'ميزة', cur:'gold', price:100, perk:'speed' };
  store.objects.push(o); store.selected = [o.id]; store.commit(); sync();
}
const cmds = {
  copy() { const map = {}; const made = sel().map(o => { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); c.x += 2; c.z += 2; if (c.group) c.group = map[c.group] || (map[c.group] = uid()); if (c.paidItem) c.paidItem.id = c.id; return c; }); if (store.objects.length + made.length > 300) return; store.objects.push(...made); store.selected = made.map(o => o.id); },
  del() { store.objects = store.objects.filter(o => !store.selected.includes(o.id)); store.selected = []; },
  group() { if (sel().length < 2) return say('اختر عنصرين أو أكثر (زر «اختيار متعدد»)'); const g = uid(); sel().forEach(o => o.group = g); },
  ungroup() { sel().forEach(o => o.group = ''); },
  paid() { const o = sel()[0]; if (o) o.paidItem = { id:o.id, name:'ميزة', cur:'gold', price:100, perk:'speed', repeat:false }; },
  unpaid() { const o = sel()[0]; if (o) o.paidItem = null; }
};
function say(t) { msg = t; if (root) side(); }
const autosave = () => { G.save.editor = { name:store.name, code:store.code, objects:store.objects }; G.persist(); };
function setSnap() { tc.setTranslationSnap(snap ? 1 : null); tc.setRotationSnap(snap ? Math.PI / 12 : null); tc.setScaleSnap(snap ? .25 : null); }
function top() {
  const b = (a, t, on) => `<button data-c="${a}" class="${on ? 'on' : ''}">${t}</button>`;
  root.querySelector('#edtop').innerHTML = b('close', '✖ خروج') + b('translate', 'نقل (W)', mode === 'translate') + b('rotate', 'تدوير (E)', mode === 'rotate') + b('scale', 'تحجيم (R)', mode === 'scale') +
    b('snap', snap ? '🧲 شبكة' : '🕊 حرية مطلقة', snap) + b('multi', 'اختيار متعدد', multi) + b('undo', '↶ تراجع') + b('redo', '↷ إعادة') + b('copy', 'نسخ') + b('del', 'حذف') + b('group', 'تجميع') + b('ungroup', 'فك') +
    b('test', '▶ تجربة') + b('publish', '🌍 نشر') + b('json', 'JSON') + b('community', 'مابات المجتمع') + b('earn', '💡 كيف أكسب؟') + b('new', 'جديد');
  root.querySelector('#edlib').innerHTML = Object.entries(LIB).map(([k, v]) => `<button data-add="${k}" style="border-bottom:5px solid ${v[1]}">${v[0]}</button>`).join('');
}
function side() {
  const el = root.querySelector('#edside'), list = sel(), o = list[0];
  el.innerHTML = `<input id="edname" maxlength="30" value="${esc(store.name)}"><small>${store.objects.length}/300 عنصر${store.code ? ' • كود: <b dir="ltr">' + store.code + '</b>' : ''}</small>` +
    (o ? `<b>${list.length > 1 ? list.length + ' عناصر' : LIB[o.type][0]}</b><label>اللون <input type="color" data-p="color" value="${o.color}"></label>
      <select data-p="material">${[['cardboard','كرتون'],['paper','ورق'],['glow','مضيء']].map(([k, v]) => `<option value="${k}" ${o.material === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <label>الشفافية <input type="range" data-p="opacity" min="0.1" max="1" step="0.05" value="${o.opacity}"></label>` +
      (list.length === 1 ? `<label>حركة <select data-m="axis"><option value="">ثابت</option>${[['x','يمين/يسار'],['y','فوق/تحت'],['z','أمام/خلف']].map(([k, v]) => `<option value="${k}" ${o.move && o.move.axis === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : '') +
      (list.length === 1 && (o.type === 'wall' || o.type === 'plate') ? `<label>ربط بلوحة <input data-k2="link" maxlength="12" value="${esc(o.link || '')}" placeholder="مثل gate"></label>` : '') +
      (list.length === 1 && !o.paidItem ? '<button data-c="paid">💰 اجعل هذا العنصر مدفوعاً</button>' : '') +
      (o.paidItem && list.length === 1 ? `<b>عنصر مدفوع</b><input data-s="name" maxlength="30" value="${esc(o.paidItem.name)}"><select data-s="perk">${Object.entries(PERKS).map(([k, v]) => `<option value="${k}" ${o.paidItem.perk === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select data-s="cur"><option value="gold" ${o.paidItem.cur === 'gold' ? 'selected' : ''}>ذهب</option><option value="gems" ${o.paidItem.cur === 'gems' ? 'selected' : ''}>جواهر</option></select><input type="number" data-s="price" min="1" max="100000" value="${o.paidItem.price}">
        <select data-s="repeat"><option value="">مرة واحدة</option><option value="1" ${o.paidItem.repeat ? 'selected' : ''}>قابل للتكرار</option></select><button data-c="unpaid">إلغاء الدفع</button>
        <small>عمولة المنصة 1% تُحسب على الخادم • للمصمم 99%</small>` : '') : '<small>اضغط على عنصر لتعديله، أو أضف من المكتبة</small>') + `<small>${msg}</small>`;
}
function panel(html) {
  let p = root.querySelector('#edpanel'); if (!p) { p = document.createElement('div'); p.id = 'edpanel'; root.appendChild(p); }
  p.innerHTML = '<button data-c="shut">✖ إغلاق</button>' + html; return p;
}
const shut = () => { const p = root.querySelector('#edpanel'); if (p) p.remove(); };
const payload = () => createMapPayload({ code:store.code, name:store.name, creatorId:G.save.code || '', objects:store.objects });
async function community(sort = 'plays') {
  const b = (k, t) => `<button data-sort="${k}" class="${sort === k ? 'on' : ''}">${t}</button>`;
  const head = `<h3>مابات المجتمع</h3>${b('plays','الأكثر لعباً')}${b('new','الأحدث')}${b('featured','المميزة')} <input id="edcode" maxlength="8" placeholder="كود ماب" dir="ltr"><button data-c="bycode">العب بالكود</button>`;
  if (!online()) { panel(head + '<p>مابات المجتمع تحتاج خادم اللعبة (npm start أو خادم منشور). تقدر تشارك مابك الآن بزر JSON.</p>'); return; }
  panel(head + '<p>تحميل…</p>');
  try {
    const r = SR.Cloud.enabled() ? { maps:(await SR.Cloud.list('maps')).map(m => ({ code:m.code, name:m.name, plays:0, likes:0 })) } : await api('/maps?sort=' + sort); if (!root) return;
    panel(head + (r.maps.map(m => `<p><b>${esc(m.name)}</b> <span dir="ltr">${m.code}</span> • ▶ ${m.plays} • ❤ ${m.likes} <button data-play="${m.code}">العب</button> <button data-like="${m.code}">❤</button></p>`).join('') || '<p>ما فيه مابات للحين، كن أول من ينشر.</p>'));
  } catch (e) { panel(head + '<p>تعذر الاتصال بالخادم</p>'); }
}
async function playCode(code) {
  try {
    code = String(code).trim().toUpperCase();
    const starter = SR.STARTER_UGC_MAPS.find(m => m.code === code);
    const r = starter ? { ok:true, map:starter } : SR.Cloud.enabled() ? { ok:true, map:await SR.Cloud.get('maps', code) } : await api('/map?code=' + encodeURIComponent(code));
    if (!r.ok || !r.map) r.message = r.message || 'الكود غير موجود';
    if (!r.ok || !r.map) return panel(`<p>${esc(r.message)}</p>`);
    const objects = fromPayload(r.map); if (!objects) return panel('<p>ملف الماب غير صالح</p>');
    if (!starter && !SR.Cloud.enabled()) api('/play', { code:r.map.code }).catch(() => {});
    shut(); startPlay(objects, r.map);
  } catch (e) { panel('<p>تعذر الاتصال بالخادم</p>'); }
}
async function publish() {
  if (!store.objects.length) return say('أضف عناصر أولاً');
  if (!online()) return say('النشر يحتاج خادم اللعبة. استخدم JSON للمشاركة');
  try {
    let r;
    if (SR.Cloud.enabled()) { r = { ok:true, code:store.code || Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase() }; await SR.Cloud.put('maps', r.code, Object.assign(payload(), { code:r.code })); }
    else r = await api('/maps', { code:store.code, map:payload() });
    if (!r.ok) return say(r.message);
    store.code = r.code; autosave(); say('✔ انتشر! كود الماب: ' + r.code);
  } catch (e) { say('تعذر الاتصال بالخادم'); }
}
/* ---------- التجربة واللعب ---------- */
function startPlay(objects, published) {
  stopPlay();
  tc.detach(); releasePivot(); tc.visible = false; orbit.enabled = false; store.selected = [];
  for (const m of meshes.values()) m.visible = false;
  const world = new THREE.Group(); scene.add(world);
  const items = objects.map(o => { const m = makeMesh(o); paint(m, o); m.material.emissive.set(o.material === 'glow' ? o.color : '#000000'); world.add(m); m.updateMatrixWorld(); return { o, m, box:new THREE.Box3().setFromObject(m), hp:2, back:0, open:false, latched:false }; });
  const hero = SR.makeHero(); hero.set(Object.assign({}, G.save.equip)); world.add(hero.root);
  const spawns = objects.filter(o => o.type === 'spawn'), s = spawns[0] || { x:0, y:0, z:0 };
  play = { world, items, hero, published, p:{ x:s.x, y:s.y + 1, z:s.z, vy:0 }, spawn:s, yaw:s.ry || (s.rot && s.rot[1]) || 0, cam:(published && published.cam) || [12, 8], keys:{}, hp:100, loot:0, cuts:0, cutCool:0, saves:0, safe:0, perks:{}, t:0, clock:0, done:false, portal:0, shop:null, note:'', peers:new Map(), sent:0, ride:null };
  SR.social.mapAt(published ? published.code : null);
  root.querySelectorAll('.edbar').forEach(b => b.style.display = 'none');
  const ui = document.createElement('div'); ui.id = 'edplayui';
  ui.innerHTML = `<div id="edhud"></div><div id="edplay"><div><button data-k="KeyA">◀</button> <button data-k="KeyW">▲</button> <button data-k="KeyS">▼</button> <button data-k="KeyD">▶</button></div><div><button data-c="buy" id="edbuy" hidden>🛒</button> <button data-c="cut" title="قص (X)">✂</button> <button data-k="Space">⤒</button> <button data-c="stop">■</button></div></div>`;
  root.appendChild(ui);
  ui.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = e => { b.setPointerCapture(e.pointerId); play.keys[b.dataset.k] = true; }; b.onpointerup = b.onpointercancel = () => { if (play) play.keys[b.dataset.k] = false; }; });
}
function stopPlay() {
  if (!play) return;
  SR.social.mapAt(null);
  scene.remove(play.world); play.items.forEach(i => i.m.material.dispose()); play = null;
  root.querySelector('#edplayui').remove(); root.querySelectorAll('.edbar').forEach(b => b.style.display = '');
  for (const m of meshes.values()) m.visible = true;
  tc.visible = true; orbit.enabled = true; camera.position.set(22, 22, 26); orbit.target.set(0, 0, 0); sync();
}
const SOFT = ['trap','spawn','portal','fx','loot','finish','plate','dummy'];
const inBox = (b, q, R = .6) => q.x > b.min.x - R && q.x < b.max.x + R && q.z > b.min.z - R && q.z < b.max.z + R && q.y < b.max.y + .5 && q.y + 2 > b.min.y;
function step(dt) {
  const P = play, p = P.p, k = P.keys;
  P.clock = (SR.serverNow() / 1000) % 100000; P.cutCool -= dt; P.safe -= dt;
  // العناصر المتحركة وما يقف عليها
  for (const i of P.items) {
    const mv = i.o.move; if (!mv) continue;
    const before = i.m.position[mv.axis], at = i.o[mv.axis] + (mv.axis === 'y' && mv.dist < 0 ? mv.dist * Math.max(0, Math.min(1, Math.sin(P.clock * mv.speed + mv.phase) * 2)) : mv.dist * Math.sin(P.clock * mv.speed + mv.phase));
    const d = at - before; i.m.position[mv.axis] = at; i.m.updateMatrixWorld(); i.box.setFromObject(i.m);
    if (P.ride === i) p[mv.axis] += d;
  }
  // لوحات الضغط: أنت أو أحد من فريقك
  const bodies = [p, ...[...P.peers.values()].map(x => x.hero.root.position)];
  for (const i of P.items) if (i.o.type === 'plate' && !i.latched && bodies.some(q => inBox(i.box, q))) { i.latched = true; SR.audio.sfx('pin'); i.m.scale.y = i.o.sy * .4; }
  const plates = P.items.filter(i => i.o.type === 'plate');
  for (const i of P.items) if (i.o.type === 'wall' && i.o.link) { const need = plates.filter(x => x.o.link === i.o.link); const open = need.length > 0 && need.every(x => x.latched); if (open && !i.open) { i.open = true; i.m.visible = false; SR.audio.sfx('fold'); P.note = 'انفتحت البوابة'; } }
  P.yaw += ((k.ArrowLeft || k.KeyQ ? 1 : 0) - (k.ArrowRight || k.KeyE ? 1 : 0)) * 2.4 * dt;
  const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), r = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
  const sp = (P.perks.speed ? 14 : 9) * dt, sin = Math.sin(P.yaw), cos = Math.cos(P.yaw);
  const nx = (-sin * f + cos * r) * sp, nz = (-cos * f - sin * r) * sp;
  const solid = i => !SOFT.includes(i.o.type) && !i.open;
  const R = .6, over = (b, x, z) => x > b.min.x - R && x < b.max.x + R && z > b.min.z - R && z < b.max.z + R;
  // الأعلى الذي تقف عليه: المنحدرات تُحسب بالشعاع
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  let under = null;
  const floor = (x, z) => { let h = 0; under = null; ray.set(new THREE.Vector3(x, p.y + 1.1, z), down); const hit = ray.intersectObjects(P.items.filter(solid).map(i => i.m))[0]; if (hit && hit.point.y > 0) { h = hit.point.y; under = P.items.find(i => i.m === hit.object); } return h; };
  const blocked = (x, z) => P.items.some(i => solid(i) && i.o.type !== 'ramp' && over(i.box, x, z) && p.y + 2.4 > i.box.min.y && p.y + .9 < i.box.max.y);
  if (!blocked(p.x + nx, p.z)) p.x += nx;
  if (!blocked(p.x, p.z + nz)) p.z += nz;
  const ground = floor(p.x, p.z);
  if (k.Space && p.y <= ground + .05) p.vy = P.perks.jump ? 17 : 11;
  p.vy -= 26 * dt; if (P.perks.parachute && p.vy < -5) p.vy = -5; p.y += p.vy * dt;
  P.ride = null;
  if (p.y <= ground + .02 && p.vy <= 0) { p.y = ground; p.vy = 0; P.ride = under; }
  P.t += P.done ? 0 : dt; P.portal -= dt; P.shop = null;
  for (const i of P.items) {
    const b = i.box, inside = inBox(b, p);
    if (i.o.type === 'fx') i.m.rotation.y += dt * 2;
    if (i.o.type === 'dummy' && !i.m.visible && (i.back -= dt) <= 0) { i.m.visible = true; i.hp = 2; }
    if (i.o.paidItem && Math.hypot(p.x - i.o.x, p.z - i.o.z) < 4 && Math.abs(p.y - i.o.y) < 5) P.shop = i.o;
    if (!inside) continue;
    if (i.o.type === 'trap' && P.safe <= 0) {
      if (P.saves > 0) { P.saves--; delete P.perks.trap_save; P.safe = 3; P.note = 'أنقذتك الميزة من الفخ'; SR.audio.sfx('pickup'); }
      else P.hp -= (P.perks.shield ? 20 : 40) * dt;
    }
    if (i.o.type === 'loot' && i.m.visible) { i.m.visible = false; P.loot++; SR.audio.sfx('pickup'); }
    if (i.o.type === 'finish' && !P.done) { P.done = true; P.note = (P.perks.gold_seal ? '⭐ ' : '') + (G.save.settings.name || 'أنت') + ' وصل النهاية'; SR.audio.sfx('pickup'); }
    if (i.o.type === 'portal' && P.portal <= 0) { const all = P.items.filter(x => x.o.type === 'portal'), next = all[(all.indexOf(i) + 1) % all.length]; if (next !== i) { p.x = next.o.x; p.y = next.box.min.y; p.z = next.o.z; P.portal = 1.5; SR.audio.sfx('fold'); } }
  }
  if (P.hp <= 0 || p.y < -30) { const s = P.spawn; Object.assign(p, { x:s.x, y:s.y + 1, z:s.z, vy:0 }); P.hp = 100; SR.audio.sfx('empty'); }
  P.hero.root.position.set(p.x, p.y, p.z); P.hero.root.rotation.y = P.yaw + Math.PI;
  const swing = f || r ? Math.sin(performance.now() / 80) * .7 : 0;
  if (P.hero.legs[0]) { P.hero.legs[0].rotation.x = swing; P.hero.legs[1].rotation.x = -swing; }
  camera.position.set(p.x + sin * P.cam[0], p.y + P.cam[1], p.z + cos * P.cam[0]); camera.lookAt(p.x, p.y + 2, p.z);
  P.sent -= dt;
  if (P.sent <= 0 && P.published) { P.sent = .1; SR.social.mapPos([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +P.yaw.toFixed(2)]); }
  for (const [id, x] of P.peers) if ((x.idle += dt) > 3) { P.world.remove(x.hero.root); P.peers.delete(id); }
  root.querySelector('#edhud').textContent = `${P.perks.gold_seal ? '⭐ ' : ''}صحة ${Math.ceil(P.hp)} • لوت ${P.loot} • قص ${P.cuts} • ${P.t.toFixed(1)}ث${P.peers.size ? ' • معك ' + P.peers.size : ''}${P.done ? ' 🏁' : ''}${P.note ? ' • ' + P.note : ''}`;
  const buy = root.querySelector('#edbuy'), it = P.shop && P.shop.paidItem;
  buy.hidden = !it || (!it.repeat && !!P.perks[it.perk]);
  if (it) { buy.textContent = `🛒 ${it.price}${it.cur === 'gems' ? '💎' : '🪙'}`; buy.title = it.name; }
  P.items.forEach(i => { if (i.o.type === 'finish') beacon(P, i); });
}
function beacon(P, i) {
  if (!P.perks.reveal_exit || i.beam) return;
  i.beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 40, 8), new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:.55 }));
  i.beam.position.set(i.o.x, 20, i.o.z); P.world.add(i.beam);
}
function cut() {
  const P = play; if (!P || P.cutCool > 0) return;
  P.cutCool = P.perks.fast_cut ? .3 : .9; SR.audio.sfx('swing');
  for (const i of P.items) if (i.o.type === 'dummy' && i.m.visible && Math.hypot(P.p.x - i.o.x, P.p.z - i.o.z) < 3.4 && Math.abs(P.p.y + 1.1 - i.o.y) < 3) {
    SR.audio.sfx('punch'); i.m.rotation.y += .8;
    if (--i.hp <= 0) { i.m.visible = false; i.back = 5; P.cuts++; SR.social.mapPos([P.p.x, P.p.y, P.p.z, P.yaw], 'dummy', P.items.indexOf(i)); P.note = (P.perks.gold_seal ? '⭐ ' : '') + (G.save.settings.name || 'أنت') + ' قصّ دمية'; }
  }
}
function grant(P, item) {
  P.perks[item.perk] = true;
  if (item.perk === 'trap_save') P.saves++;
  if (item.perk === 'supply') { P.hp = 100; P.safe = 3; SR.social.mapPos([P.p.x, P.p.y, P.p.z, P.yaw], 'supply'); setTimeout(() => { if (play === P) delete P.perks.supply; }, 3000); }
}
/* رسالة من لاعب في نفس الماب */
function peer(m) {
  if (!play || !Array.isArray(m.p) || !m.p.every(Number.isFinite)) return;
  let x = play.peers.get(m.from);
  if (!x) { const hero = SR.makeHero(); hero.set({}); play.world.add(hero.root); play.peers.set(m.from, x = { hero, idle:0 }); }
  x.idle = 0; x.hero.root.position.set(m.p[0], m.p[1], m.p[2]); x.hero.root.rotation.y = m.p[3] + Math.PI;
  if (m.k === 'dummy') { const d = play.items[m.n]; if (d && d.o.type === 'dummy') { d.m.visible = false; d.back = 5; } }
  if (m.k === 'supply') { play.hp = 100; play.safe = 3; play.note = 'صديقك فتح صندوق الإمداد'; }
}
let buying = false;
async function buy() {
  const P = play, it = P && P.shop && P.shop.paidItem; if (!it || buying || (!it.repeat && P.perks[it.perk])) return;
  if (!P.published) { grant(P, it); P.note = 'تجربة: ' + it.name + ' مجاناً'; return; }
  buying = true; P.keys = {};
  try {
    const owned = (G.save.mapOwned || []).includes(P.published.code + ':' + it.id);
    const yes = owned || await SR.checkout({ title:it.name, kind:(it.cur === 'gems' ? 'عملة داخل اللعبة: جواهر' : 'عملة داخل اللعبة: ذهب') + (it.repeat ? ' • قابل للتكرار' : ' • مرة واحدة'), price:`${it.price} ${it.cur === 'gems' ? '💎' : '🪙'}`, desc:`${PERKS[it.perk]} داخل ماب «${P.published.name}»`, fee:splitUgcRevenue(it.price),
      note:'ليست أموالاً حقيقية. التحقق النهائي من العمليات يحتاج ربط خادم بحسابات وأرصدة.' });
    if (!yes || play !== P) return;
    if (!owned && SR.wallet.total(it.cur) < it.price) { P.note = 'رصيدك ما يكفي'; return; }
    let r;
    const local = P.published.starter && !(SR.UGC_URL && location.protocol !== 'file:' && !location.hostname.endsWith('github.io'));
    if (local || SR.Cloud.enabled()) { const s = splitUgcRevenue(it.price); r = { amount:owned ? 0 : s.totalAmount, cur:it.cur, platformFee:s.platformFee, creatorShare:s.creatorShare, grantedItem:it }; }
    else r = await purchaseInsideMap({ mapCode:P.published.code, itemId:it.id, secret:G.save.secret, nonce:uid() });
    // المبلغ يحدده الخادم من الماب المحفوظ، وصفر إن كنت اشتريته سابقاً
    const k = r.cur === 'gems' ? 'gems' : 'coins';
    G.save[k] = Math.max(0, G.save[k] - (r.amount - (r.fromWallet || 0)));
    SR.wallet.set(r.wallet);
    if (!it.repeat) G.save.mapOwned = [...new Set([...(G.save.mapOwned || []), P.published.code + ':' + it.id])].slice(-200);
    G.persist();
    if (play === P) { grant(P, r.grantedItem); P.note = owned ? 'ميزتك السابقة: ' + it.name : `تم: ${it.name} (المنصة ${r.platformFee}، المصمم ${r.creatorShare})`; }
  } catch (e) { P.note = e.message; }
  finally { buying = false; }
}
async function earnCard() {
  panel(`<h3>💡 اصنع مابك واكسب منه</h3><ol style="text-align:right;padding-right:20px"><li>أضف العناصر من المكتبة وجرّب الماب بزر ▶.</li><li>اختر أي عنصر واضغط «اجعل هذا العنصر مدفوعاً»، وحدد السعر بالذهب أو الجواهر ونوعه: مرة واحدة أو متكرر.</li><li>اضغط 🌍 نشر وأرسل كود الماب لأخوياك.</li><li>من كل عملية: 1% للمنصة و99% حصتك (العمولة تنقرّب لتحت).</li></ol>
    <p>الجزء المدفوع من رصيد موثّق (أكواد مفعّلة أو أرباح سابقة) تنضاف حصتك منه لرصيدك على الخادم. المدفوع من عملة الجهاز يتسجل ولا يُصرف، حتى ما يقدر أحد يزوّر عملة.</p><p id="edearn">…</p>`);
  try { const r = await api('/earnings', {}); const el = root && root.querySelector('#edearn'); if (el) el.textContent = r.ok ? `المسجّل لك: ${r.gold} 🪙 و ${r.gems} 💎 من ${r.sales} عملية` : r.message; }
  catch (e) { const el = root && root.querySelector('#edearn'); if (el) el.textContent = 'سجل الأرباح يحتاج خادم اللعبة'; }
}
/* ---------- فتح وإغلاق ---------- */
function onKey(e) {
  if (!root) return;
  e.stopImmediatePropagation();
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const downNow = e.type === 'keydown';
  if (document.getElementById('checkout')) return;
  if (play) { play.keys[e.code] = downNow; if (downNow && e.code === 'Escape') { if (playOnly) close(); else stopPlay(); } if (downNow && e.code === 'KeyF') buy(); if (downNow && e.code === 'KeyX') cut(); e.preventDefault(); return; }
  if (!downNow) return;
  if (e.ctrlKey || e.metaKey) { if (e.code === 'KeyZ') { e.preventDefault(); run(e.shiftKey ? 'redo' : 'undo'); } if (e.code === 'KeyY') { e.preventDefault(); run('redo'); } if (e.code === 'KeyD') { e.preventDefault(); run('copy'); } return; }
  const map = { KeyW:'translate', KeyE:'rotate', KeyR:'scale', Delete:'del', Backspace:'del' };
  if (map[e.code]) run(map[e.code]);
  if (e.code === 'Escape') select(null);
}
function run(c) {
  msg = '';
  if (c === 'close') return close();
  if (c === 'stop') return playOnly ? close() : stopPlay();
  if (c === 'cut') return cut();
  if (c === 'earn') return earnCard();
  if (c === 'buy') return buy();
  if (c === 'shut') return shut();
  if (['translate','rotate','scale'].includes(c)) { mode = c; tc.setMode(c); }
  if (c === 'snap') { snap = !snap; setSnap(); }
  if (c === 'multi') multi = !multi;
  if (c === 'undo' || c === 'redo') { releasePivot(); store[c](); sync(); }
  if (cmds[c]) { releasePivot(); cmds[c](); store.commit(); sync(); }
  if (c === 'new') { store.load([], 'مابي'); sync(); }
  if (c === 'test') { if (!store.objects.length) return say('أضف عناصر أولاً'); shut(); startPlay(store.objects, null); }
  if (c === 'publish') publish();
  if (c === 'community') community();
  if (c === 'bycode') playCode(root.querySelector('#edcode').value);
  if (c === 'json') { const p = panel('<h3>تصدير / استيراد JSON</h3><textarea id="edjson"></textarea><button data-c="import">استيراد</button><p id="edmsg"></p>'); p.querySelector('textarea').value = JSON.stringify(payload()); }
  if (c === 'import') {
    let m = null, objects = null;
    try { m = JSON.parse(root.querySelector('#edjson').value); objects = fromPayload(m); } catch (e) {}
    if (!objects) { root.querySelector('#edmsg').textContent = 'JSON غير صالح'; return; }
    store.load(objects, String(m.name || 'ماب').slice(0, 30)); shut(); sync();
  }
  if (root) top();
}
function open() {
  if (root) return;
  playOnly = false;
  if (!G.save.secret) { G.save.secret = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); }
  root = document.createElement('div'); root.id = 'ed';
  root.innerHTML = '<div class="edbar" id="edtop"></div><div class="edbar" id="edside"></div><div class="edbar" id="edlib"></div>';
  try { renderer = new THREE.WebGLRenderer({ antialias:true }); } catch (e) { root = null; return; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); root.prepend(renderer.domElement); document.body.appendChild(root); SR.editorOpen = true;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#8fd0e8');
  camera = new THREE.PerspectiveCamera(60, 1, .1, 1000); camera.position.set(22, 22, 26);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a6a45', .9)); const sun = new THREE.DirectionalLight('#ffffff', .6); sun.position.set(20, 40, 10); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.BoxGeometry(120, 1, 120), new THREE.MeshLambertMaterial({ color:'#c9a877' })); ground.position.y = -.51; scene.add(ground);
  scene.add(new THREE.GridHelper(120, 120, '#8a5a2b', '#a9875a'));
  orbit = new THREE.OrbitControls(camera, renderer.domElement); orbit.maxPolarAngle = 1.5;
  tc = new THREE.TransformControls(camera, renderer.domElement); scene.add(tc); tc.setMode(mode); setSnap();
  pivot = new THREE.Group(); scene.add(pivot);
  tc.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; if (!e.value) bake(); });
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY, !!tc.axis]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (play || !downAt || downAt[2] || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera({ x:(e.clientX - r.left) / r.width * 2 - 1, y:-(e.clientY - r.top) / r.height * 2 + 1 }, camera);
    releasePivot(); const hit = ray.intersectObjects([...meshes.values()])[0];
    select(hit ? hit.object.userData.id : null, multi || e.shiftKey);
  });
  root.addEventListener('click', e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.add) add(b.dataset.add);
    else if (b.dataset.c) run(b.dataset.c);
    else if (b.dataset.sort) community(b.dataset.sort);
    else if (b.dataset.play) playCode(b.dataset.play);
    else if (b.dataset.like) api('/like', { code:b.dataset.like }).then(() => community()).catch(() => {});
  });
  root.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'edname') { store.name = t.value.slice(0, 30); autosave(); return; }
    if (t.dataset.p) { releasePivot(); sel().forEach(o => o[t.dataset.p] = t.dataset.p === 'opacity' ? +t.value : t.value); store.commit(); sync(); }
    if (t.dataset.m) { const o = sel()[0]; releasePivot(); o.move = t.value ? { axis:t.value, dist:3, speed:1, phase:0 } : null; store.commit(); sync(); }
    if (t.dataset.k2) { const o = sel()[0]; releasePivot(); o[t.dataset.k2] = t.value.trim().slice(0, 12); store.commit(); sync(); }
    if (t.dataset.s) { const o = sel()[0]; releasePivot(); o.paidItem[t.dataset.s] = t.dataset.s === 'price' ? Math.max(1, Math.min(100000, Math.floor(+t.value) || 1)) : t.dataset.s === 'repeat' ? !!t.value : t.value; store.commit(); sync(); }
  });
  const d = G.save.editor, objects = d && fromPayload(createMapPayload({ objects:d.objects || [] }));
  meshes = new Map(); store.load(objects || [], (d && d.name) || 'مابي', d && d.code);
  top(); sync();
  let last = performance.now();
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const w = root.clientWidth, h = root.clientHeight, size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    if (play) step(dt); else orbit.update();
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);
}
function close() {
  if (!root) return;
  stopPlay(); cancelAnimationFrame(raf); autosave();
  tc.dispose(); orbit.dispose(); renderer.dispose(); renderer.forceContextLoss(); root.remove(); root = null; scene = null; SR.editorOpen = false;
}
window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
/* لعب ماب مباشرة (بدون المحرر) */
function playMap(code) {
  open(); if (!root) return;
  playOnly = true; root.querySelectorAll('.edbar').forEach(b => b.style.display = 'none'); playCode(code);
}
function joinFriendMapSession(friendCode) { SR.social.joinMap(friendCode); }
SR.joinFriendMapSession = joinFriendMapSession;
SR.Editor = { playMap, peer, cut, buy, open, close, store, fromPayload, payload, step:dt => play && step(dt), get play() { return play; }, run, add };
})();
