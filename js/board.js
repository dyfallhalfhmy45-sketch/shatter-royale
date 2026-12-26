/* التصنيف العالمي والمحلي، وملف اللاعب (DE3) */
(() => {
const G = SR.game;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const region = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
const online = () => SR.Cloud.enabled() || SR.BOARD_URL && !(location.protocol === 'file:' || location.hostname.endsWith('github.io'));
const BY = { level:'اللفل', wins:'الانتصارات', kills:'الإقصاءات', vwins:'فوز موثّق ✔', vkills:'إقصاء موثّق ✔' };
let scope = 'global', by = 'level', rows = null, error = '', seq = 0;
const me = () => ({ name:G.save.settings.name || 'لاعب', region:region(), level:Math.floor(G.save.xp / 200) + 1, wins:G.save.wins, kills:G.save.totalKills, matches:G.save.matches,
  craft:G.save.craft ? { weapon:G.save.craft.weapon, pack:G.save.craft.pack } : null });
const get = async path => (await fetch(SR.BOARD_URL + path)).json();
async function submit() {
  if (!online() || !G.save.secret) return;
  try {
    if (SR.Cloud.enabled()) { if (G.save.code) await SR.Cloud.put('players', G.save.code, Object.assign({ code:G.save.code }, me())); }
    else await fetch(SR.BOARD_URL + '/submit', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(Object.assign(me(), { secret:G.save.secret })) });
  } catch (e) { /* بدون اتصال */ }
}
const redraw = () => { if (G.state === 'lobby' && SR.ui.tab() === 'board') SR.ui.render(); };
async function load() {
  const n = ++seq; rows = null; error = ''; redraw();
  try {
    await submit();
    let list;
    if (SR.Cloud.enabled()) list = (await SR.Cloud.list('players')).filter(p => scope === 'global' || p.region === region()).sort((a, b) => (b[by] || 0) - (a[by] || 0)).slice(0, 50);
    else { const r = await get(`?by=${by}${scope === 'local' ? '&region=' + encodeURIComponent(region()) : ''}`); if (!r.ok) throw new Error(r.message); list = r.players; }
    if (n === seq) rows = list;
  } catch (e) { if (n === seq) { rows = []; error = 'تعذر الاتصال بالخادم'; } }
  if (n === seq) redraw();
}
function card(html) {
  let el = document.getElementById('profile');
  if (!el) {
    el = document.createElement('div'); el.id = 'profile'; document.body.appendChild(el);
    el.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
      const code = b.dataset.code;
      if (b.dataset.a === 'close') return el.remove();
      if (b.dataset.a === 'add') SR.social.add(code);
      if (b.dataset.a === 'invite') SR.social.invite(code);
      if (b.dataset.a === 'join') { el.remove(); SR.social.joinMap(code); return; }
      if (b.dataset.a === 'map') { el.remove(); SR.Editor.playMap(code); return; }
      b.disabled = true; b.textContent = '✔ انرسل';
    });
  }
  el.innerHTML = `<div><button data-a="close">✖ إغلاق</button>${html}</div>`;
}
async function profile(code) {
  if (!online()) return card('<p>الملفات تحتاج خادم اللعبة</p>');
  SR.social.connect(); card('<p>تحميل…</p>');
  try {
    const r = SR.Cloud.enabled() ? { ok:true, player:await SR.Cloud.get('players', code), maps:[] } : await get('/player?code=' + encodeURIComponent(code));
    if (!document.getElementById('profile')) return;
    if (!r.ok || !r.player) return card(`<p>${esc(r.message || 'ما فيه بيانات')}</p>`);
    const p = r.player, mine = p.code === G.save.code, fr = SR.social.isFriend(p.code), on = SR.social.online(p.code), c = p.craft || {};
    const b = (a, t, dis) => `<button data-a="${a}" data-code="${esc(p.code)}" ${dis ? 'disabled' : ''}>${t}</button>`;
    card(`<h3>${esc(p.name)}</h3><p dir="ltr">${esc(p.code)}</p><p>لفل <b>${+p.level}</b> • انتصارات <b>${+p.wins}</b> • إقصاءات <b>${+p.kills}</b> • مباريات <b>${+p.matches}</b></p>
      <p>✂ سلاحه: ${c.weapon && c.weapon.w ? `${+c.weapon.w}×${+c.weapon.l}` : '—'} • شنطته: ${c.pack && c.pack.w ? `${+c.pack.w}×${+c.pack.h} (${+c.pack.p} جيوب)` : '—'}</p>
      <h4>ماباته المنشورة</h4>${(r.maps || []).map(m => `<p>${esc(m.name)} <button data-a="map" data-code="${esc(m.code)}">العب</button></p>`).join('') || '<p>ما نشر مابات</p>'}
      ${mine ? '<p>هذا ملفك</p>' : `<p>${b('add', '➕ طلب صداقة', fr)} ${b('invite', '🎮 دعوة للعب', !fr || !on)} ${b('join', '🗺 ادخل معه في مابه', !fr || !on)}</p>${fr ? '' : '<small>الدعوة والدخول بعد ما يقبل صداقتك</small>'}`}`);
  } catch (e) { card('<p>تعذر الاتصال بالخادم</p>'); }
}
const css = document.createElement('style');
css.textContent = `#profile{position:fixed;inset:0;z-index:85;display:flex;align-items:center;justify-content:center;background:rgba(20,10,4,.6);direction:rtl;padding:10px}
#profile>div{width:min(420px,94vw);max-height:90vh;overflow:auto;background:#f4e9cf;border:4px solid #2b1a10;border-radius:14px;padding:12px;text-align:center;color:#2b1a10}
#profile button{font:800 13px inherit;padding:7px 12px;margin:2px;border:2px solid #2b1a10;border-radius:8px;background:#ffd23f;cursor:pointer}#profile button:disabled{opacity:.45;cursor:default}
.board{width:100%;border-collapse:collapse;font-size:13px}.board td,.board th{padding:4px;border-bottom:1px solid #2b1a1033}.board tr.me{background:#fff3b0}`;
document.head.appendChild(css);
SR.board = {
  submit, profile,
  open() { if (online()) { SR.social.connect(); load(); } },
  set(k, v) { if (k === 'scope') scope = v; else by = v; load(); },
  panel() {
    const tab = (k, v, cur, t) => `<button class="mini ${cur === v ? 'on' : ''}" data-act="board" data-id="${k}:${v}">${t}</button>`;
    const mine = me();
    let body;
    if (!online()) body = `<p>التصنيف العالمي والمحلي يحتاج خادم اللعبة.</p><p>إحصائياتك: لفل <b>${mine.level}</b> • انتصارات <b>${mine.wins}</b> • إقصاءات <b>${mine.kills}</b></p>`;
    else if (rows === null) body = '<p>تحميل…</p>';
    else body = `<p>${error}</p><table class="board"><tr><th>#</th><th>اللاعب</th><th>لفل</th><th>فوز</th><th>إقصاء</th><th>موثّق</th><th></th></tr>${rows.map((p, i) => `<tr class="${p.code === G.save.code ? 'me' : ''}"><td>${i + 1}</td><td><bdi>${esc(p.name)}</bdi></td><td>${+p.level}</td><td>${+p.wins}</td><td>${+p.kills}</td><td>${p.vwins || 0}🏆 ${p.vkills || 0}✂</td><td><button class="mini" data-act="pview" data-id="${esc(p.code)}">👤</button></td></tr>`).join('')}</table>${rows.length || error ? '' : '<p>ما فيه لاعبين للحين</p>'}`;
    return `<section class="panel wide glass"><h3>🏆 التصنيف</h3><p>${tab('scope', 'global', scope, 'عالمي')}${tab('scope', 'local', scope, 'محلي (منطقتك)')}</p>
      <p>${Object.entries(BY).map(([k, v]) => tab('by', k, by, v)).join('')}</p>${body}<small>الأعمدة الموثّقة يحسبها الخادم من المباريات الأونلاين. الباقي يرسله جهاز اللاعب.</small></section>`;
  }
};
setTimeout(submit, 2500);
})();
