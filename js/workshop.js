/* ورشة المقص: تصميم السلاح والرصاص والشنطة، والمخططات ومشاركتها (DE3) */
(() => {
function buildCardboardWeaponStats({ width, length, hasBlueprint = false, blueprintType = null }) {
  const safeW = Math.max(10, Math.min(200, Number(width) || 40)), safeL = Math.max(20, Math.min(300, Number(length) || 100)), bonus = hasBlueprint ? 1.2 : 0.9;
  return { type:blueprintType || (safeL > 180 ? 'sniper' : safeW > 110 ? 'bazooka' : 'rifle'), damage:Math.round(safeW * 0.45 * bonus), range:Math.round(safeL * 1.4 * bonus), recoil:Number(Math.max(0.2, (safeW / safeL) * 1.5).toFixed(2)), moveSpeedFactor:Number(Math.max(0.65, 1.05 - (safeW + safeL) / 1000).toFixed(2)), hasScopeSlot:safeL >= 120 };
}
function buildCardboardPackStats({ width, height, pockets = 2, hasBlueprint = false }) {
  const safeW = Math.max(20, Math.min(220, Number(width) || 60)), safeH = Math.max(20, Math.min(240, Number(height) || 80)), safeP = Math.max(1, Math.min(6, Number(pockets) || 2)), area = (safeW * safeH) / 4800, bonus = hasBlueprint ? 1.15 : 1.0;
  return { ammoCapacity:Math.round(60 * area * bonus), attachmentSlots:Math.min(6, Math.max(1, safeP)), weaponSlots:safeP >= 4 ? 3 : 2, moveSpeedFactor:Number(Math.max(0.72, 1.06 - area * 0.16).toFixed(2)) };
}
SR.buildCardboardWeaponStats = buildCardboardWeaponStats; SR.buildCardboardPackStats = buildCardboardPackStats;
const NAMES = { rifle:'بندقية', sniper:'قناصة', bazooka:'بازوكا' };
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
/* التحقق من أي مخطط يأتي من الخارج */
function valid(b) {
  if (!b || typeof b !== 'object') return null;
  if (b.k === 'weapon' && num(b.w, 10, 200) && num(b.l, 20, 300)) return { k:'weapon', w:Math.round(b.w), l:Math.round(b.l) };
  if (b.k === 'bullet' && num(b.w, 4, 40) && num(b.l, 10, 80)) return { k:'bullet', w:Math.round(b.w), l:Math.round(b.l) };
  if (b.k === 'pack' && num(b.w, 20, 220) && num(b.h, 20, 240) && num(b.p, 1, 6)) return { k:'pack', w:Math.round(b.w), h:Math.round(b.h), p:Math.round(b.p) };
  return null;
}
const data = () => { const s = SR.game.save; s.craft = s.craft || { use:false, weapon:{ w:60, l:120 }, bullet:{ w:12, l:30 }, pack:{ w:60, h:80, p:2 } }; s.blueprints = s.blueprints || []; return s.craft; };
const same = (a, b) => a && JSON.stringify(valid(a)) === JSON.stringify(valid(b));
const owned = d => SR.game.save.blueprints.some(b => same(b, Object.assign({ k:d.k }, d)));
const describe = b => b.k === 'weapon' ? `سلاح ${b.w}×${b.l}` : b.k === 'bullet' ? `رصاص ${b.w}×${b.l}` : `شنطة ${b.w}×${b.h} (${b.p} جيوب)`;
const wstats = () => { const c = data(); return buildCardboardWeaponStats({ width:c.weapon.w, length:c.weapon.l, hasBlueprint:owned(Object.assign({ k:'weapon' }, c.weapon)) }); };
const pstats = () => { const c = data(); return buildCardboardPackStats({ width:c.pack.w, height:c.pack.h, pockets:c.pack.p, hasBlueprint:owned(Object.assign({ k:'pack' }, c.pack)) }); };
const bstats = () => { const { w, l } = data().bullet; return { damage:+(.8 + w / 60).toFixed(2), speed:+(.7 + l / 100 - w / 100).toFixed(2), mag:Math.max(3, Math.round(360 / (w + l / 2))) }; };
let part = 'weapon', msg = '', drag = null, active = null;
const code = b => btoa(JSON.stringify(valid(b)));
function receive(bp, from) {
  const b = valid(bp); if (!b) return false;
  data(); const s = SR.game.save;
  if (!s.blueprints.some(x => same(x, b))) { s.blueprints.push(b); s.blueprints.splice(0, Math.max(0, s.blueprints.length - 40)); SR.game.persist(); }
  if (from) SR.game.toast(`📐 ${from} أرسل لك مخطط ${describe(b)}`, 3);
  return true;
}
const rnd = (a, b) => Math.round(a + SR.rand() * (b - a));
const make = () => { const k = ['weapon','bullet','pack'][SR.rand() * 3 | 0]; return k === 'weapon' ? { k, w:rnd(30, 160), l:rnd(60, 260) } : k === 'bullet' ? { k, w:rnd(8, 30), l:rnd(18, 70) } : { k, w:rnd(50, 150), h:rnd(60, 170), p:rnd(2, 6) }; };
SR.Workshop = {
  receive, valid, code, make,
  /* قبل المباراة: سلاحك المصنوع (ضد البوتات فقط) */
  prepare(G, allowed) {
    const c = data(); active = allowed && c.use ? { w:wstats(), p:pstats(), b:bstats() } : null;
    const i = SR.WEAPONS.findIndex(w => w.id === 'craft'); if (i >= 0) SR.WEAPONS.splice(i, 1);
    if (!active) return;
    const s = active.w, b = active.b;
    const model = s.type === 'sniper' ? 'sniper' : s.type === 'bazooka' ? 'rocket' : 'smg';
    SR.WEAPONS.push({ id:'craft', name:'صناعتي: ' + NAMES[s.type], short:'صناعتي', model, custom:true,
      dmg:Math.round(s.damage * b.damage * (s.type === 'rifle' ? .55 : 1)), rate:s.type === 'sniper' ? 1.2 : s.type === 'bazooka' ? 1.7 : .16,
      clip:s.type === 'bazooka' ? 1 : s.type === 'sniper' ? 5 : b.mag, reserve:s.type === 'bazooka' ? 8 : s.type === 'sniper' ? 25 : b.mag * 5,
      speed:Math.round((s.type === 'bazooka' ? 45 : 100) * b.speed), spread:+(s.recoil * .02).toFixed(3), range:s.range / 140, splash:s.type === 'bazooka' ? 6 : 0,
      color:'#c99a62', sfx:s.type === 'sniper' ? 'sniper' : s.type === 'bazooka' ? 'launcher' : 'smg', size:s.type === 'bazooka' ? .6 : .2 });
  },
  equip(G) { if (active) { const me = G.player; me.has.add('craft'); me.weapon = SR.WEAPONS.findIndex(w => w.id === 'craft'); } },
  slots() { return active ? active.p.weaponSlots : 0; },
  attachSlots() { return active ? active.p.attachmentSlots : 6; },
  ammoFactor() { return active ? active.p.ammoCapacity / 60 : 1; },
  speed() { return active ? Math.min(1.1, (active.w.moveSpeedFactor + active.p.moveSpeedFactor) / 2 + .08) : 1; },
  found(G, p) {
    const b = valid(p.bp); if (!b) return;
    receive(b); SR.audio.sfx('pickup'); G.toast('📐 لقيت مخطط: ' + describe(b) + ' — تلقاه في الورشة', 3);
    if (G.net) G.net.send({ t:'ev', k:'bp', bp:b });
  },
  panel() {
    const c = data(), d = c[part], w = wstats(), p = pstats(), b = bstats();
    const tab = (k, v) => `<button class="mini ${part === k ? 'on' : ''}" data-act="ws" data-id="part:${k}">${v}</button>`;
    const range = (key, label, min, max) => `<label>${label} <b>${d[key]}</b> <input type="range" data-ws="${key}" min="${min}" max="${max}" value="${d[key]}"></label>`;
    return `<section class="panel wide glass"><h3>✂ ورشة المقص</h3><div class="modes">${tab('weapon','السلاح')}${tab('bullet','الرصاص')}${tab('pack','الشنطة')}</div>
      <p>قص حر: اسحب على لوح الكرتون، أو حرّك المقاسات</p><canvas id="cut" width="320" height="200"></canvas>
      ${part === 'weapon' ? range('w','العرض',10,200) + range('l','الطول',20,300) : part === 'bullet' ? range('w','السماكة',4,40) + range('l','الطول',10,80) : range('w','العرض',20,220) + range('h','الارتفاع',20,240) + range('p','الجيوب',1,6)}
      <p>${part === 'weapon' ? `${NAMES[w.type]} • ضرر ${w.damage} • مدى ${w.range} • ارتداد ${w.recoil} • سرعة حركة ${w.moveSpeedFactor} • ${w.hasScopeSlot ? 'يقبل منظار' : 'بدون منظار'}` : part === 'bullet' ? `مضاعف الضرر ${b.damage} • السرعة ${b.speed} • سعة المخزن ${b.mag}` : `ذخيرة ${p.ammoCapacity} • أسلحة ${p.weaponSlots} • إضافات ${p.attachmentSlots} • سرعة حركة ${p.moveSpeedFactor}`}</p>
      <button class="btn ${c.use ? 'go2' : ''}" data-act="ws" data-id="use">${c.use ? '✔ تلعب بصناعتك (ضد البوتات)' : 'استخدم صناعتي في المباراة'}</button>
      <button class="mini" data-act="ws" data-id="save">💾 احفظ كمخطط</button><button class="mini" data-act="ws" data-id="export">⬆ تصدير JSON</button><button class="mini" data-act="ws" data-id="import">⬇ استيراد</button>
      <textarea id="wsjson" rows="3" dir="ltr" placeholder="الصق هنا JSON أو كود المشاركة"></textarea><p>${msg}</p>
      <h4>مخططاتي (المخطط يعطي دقة وقوة أعلى)</h4>${SR.game.save.blueprints.map((x, i) => `<p>📐 ${describe(x)} <button class="mini" data-act="ws" data-id="load:${i}">طبّق</button> <button class="mini" data-act="ws" data-id="share:${i}">انسخ كود المشاركة</button></p>`).join('') || '<p>ما عندك مخططات. دوّر على الورقة الزرقاء في المباراة.</p>'}</section>`;
  },
  act(id) {
    const [a, v] = id.split(':'), c = data(), s = SR.game.save, box = document.getElementById('wsjson');
    msg = '';
    if (a === 'part') part = v;
    if (a === 'use') c.use = !c.use;
    if (a === 'save') { receive(Object.assign({ k:part }, c[part])); msg = 'انحفظ المخطط'; }
    if (a === 'load') { const x = s.blueprints[+v]; if (x) { part = x.k; const { k, ...rest } = x; c[k] = rest; msg = 'تطبّق المخطط'; } }
    if (a === 'share') { const t = code(s.blueprints[+v]); if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {}); msg = 'كود المشاركة: ' + t; }
    if (a === 'export') { msg = 'انسخ النص من الأسفل'; const out = JSON.stringify({ version:1, craft:{ weapon:c.weapon, bullet:c.bullet, pack:c.pack }, blueprints:s.blueprints }); setTimeout(() => { const t = document.getElementById('wsjson'); if (t) { t.value = out; t.select(); } }); }
    if (a === 'import') {
      let t = box ? box.value.trim() : '';
      try {
        if (!t || t.length > 20000) throw 0;
        const j = JSON.parse(t[0] === '{' ? t : atob(t));
        if (j.k) { if (!receive(j)) throw 0; }
        else {
          if (j.version !== 1) throw 0;
          let n = 0;
          for (const k of ['weapon','bullet','pack']) { const x = j.craft && valid(Object.assign({}, j.craft[k], { k })); if (x) { delete x.k; c[k] = x; n++; } }
          for (const x of (Array.isArray(j.blueprints) ? j.blueprints.slice(0, 40) : [])) if (receive(x)) n++;
          if (!n) throw 0;
        }
        msg = '✔ تم الاستيراد';
      } catch (e) { msg = 'الملف أو الكود غير صالح'; }
    }
    SR.game.persist();
  },
  draw() {
    const cv = document.getElementById('cut'); if (!cv) return;
    const x = cv.getContext('2d'), c = data(), d = c[part];
    const ranges = part === 'weapon' ? { a:'l', b:'w', A:[20,300], B:[10,200] } : part === 'bullet' ? { a:'l', b:'w', A:[10,80], B:[4,40] } : { a:'w', b:'h', A:[20,220], B:[20,240] };
    const paint = () => {
      const W = d[ranges.a] / ranges.A[1] * 300, H = d[ranges.b] / ranges.B[1] * 180;
      x.fillStyle = '#c9a877'; x.fillRect(0, 0, 320, 200);
      x.strokeStyle = 'rgba(90,60,30,.25)'; for (let i = 0; i < 320; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 200); x.stroke(); }
      x.fillStyle = '#f4e9cf'; x.fillRect(10, 10, W, H); x.setLineDash([7, 5]); x.strokeStyle = '#c0262d'; x.lineWidth = 2; x.strokeRect(10, 10, W, H); x.setLineDash([]); x.lineWidth = 1;
      x.font = '20px sans-serif'; x.fillText('✂', 3 + W, 18 + H);
    };
    paint();
    const move = e => {
      const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * 320 / r.width - 10, py = (e.clientY - r.top) * 200 / r.height - 10;
      d[ranges.a] = Math.max(ranges.A[0], Math.min(ranges.A[1], Math.round(px / 300 * ranges.A[1])));
      d[ranges.b] = Math.max(ranges.B[0], Math.min(ranges.B[1], Math.round(py / 180 * ranges.B[1])));
      paint();
    };
    cv.onpointerdown = e => { drag = e.pointerId; cv.setPointerCapture(drag); move(e); };
    cv.onpointermove = e => { if (drag === e.pointerId) move(e); };
    cv.onpointerup = () => { drag = null; SR.game.persist(); SR.ui.render(); };
    document.querySelectorAll('[data-ws]').forEach(i => { i.oninput = () => { d[i.dataset.ws] = +i.value; i.previousElementSibling.textContent = i.value; paint(); }; i.onchange = () => { SR.game.persist(); SR.ui.render(); }; });
  }
};
const css = document.createElement('style');
css.textContent = `#cut{width:100%;max-width:420px;touch-action:none;border:3px solid #2b1a10;border-radius:8px;cursor:crosshair}[data-ws]{width:60%;vertical-align:middle}label{display:block;margin:4px 0}#wsjson{width:100%;direction:ltr}`;
document.head.appendChild(css);
})();
