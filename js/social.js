/* الأصدقاء والفريق: كود لكل لاعب، طلب إضافة، دعوة، ولعب جماعي (يحتاج خادم اللعبة) */
(() => {
const G = SR.game, MAX = 4;
let ws = null, state = { online:new Set(), party:null, note:'' }, retry = 0;
const save = () => G.save;
if (!save().secret) { save().secret = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); G.persist(); }
save().friends = save().friends || [];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const name = () => save().settings.name || 'لاعب ' + (save().code || '').slice(0, 4);
const url = () => SR.SERVER_URL || (location.protocol === 'file:' || location.hostname.endsWith('github.io') ? '' : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const refresh = () => { if (G.state === 'lobby' && SR.ui.tab() === 'team') SR.ui.render(); };
const note = t => { state.note = t; refresh(); };
const isFriend = c => save().friends.some(f => f.code === c);
function addFriend(code, nm) {
  const f = save().friends.find(x => x.code === code);
  if (f) f.name = nm; else save().friends.push({ code, name:nm });
  G.persist(); send({ t:'watch', codes:save().friends.map(x => x.code) }); refresh();
}
/* نافذة طلب/دعوة */
function ask(title, text, yes) {
  const old = document.getElementById('invite'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'invite';
  el.innerHTML = `<b>${title}</b><p>${text}</p><button data-v="1">قبول ✔</button> <button data-v="0">رفض</button>`;
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; el.remove(); if (b.dataset.v === '1') yes(); });
  document.body.appendChild(el); SR.audio.sfx('pickup');
  setTimeout(() => el.remove(), 30000);
}
function connect() {
  if (ws || !url()) return;
  try { ws = new WebSocket(url()); } catch (e) { return; }
  ws.onopen = () => { retry = 0; send({ t:'hello', secret:save().secret, name:name() }); if (state.map) setTimeout(() => send({ t:'mapat', code:state.map }), 300); };
  ws.onerror = () => {};
  ws.onclose = () => { ws = null; state.online.clear(); state.party = null; refresh(); if (++retry < 5) setTimeout(connect, 3000 * retry); };
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (err) { return; }
    if (m.t === 'me') { save().code = m.code; state.token = m.token; G.persist(); send({ t:'watch', codes:save().friends.map(x => x.code) }); refresh(); }
    if (m.t === 'online') { state.online = new Set(m.codes); refresh(); }
    if (m.t === 'addreq') { if (isFriend(m.from)) send({ t:'addok', to:m.from }); else ask('👤 طلب صداقة', `${esc(m.name)} يبغى يضيفك`, () => { addFriend(m.from, m.name); send({ t:'addok', to:m.from }); }); }
    if (m.t === 'added') { addFriend(m.from, m.name); note(`${m.name} قبل طلبك`); }
    if (m.t === 'invited' && isFriend(m.from) && G.state !== 'playing') ask('🎮 دعوة للفريق', `${esc(m.name)} يدعوك تلعب معه`, () => send({ t:'accept', to:m.from }));
    if (m.t === 'party') { state.party = m.members.length > 1 ? m : null; refresh(); }
    if (m.t === 'err') note(m.text);
    if (m.t === 'go' && G.state !== 'playing') SR.ui.partyStart(m.size, m.mode);
    if (m.t === 'mapgo' && G.state !== 'playing') { SR.Editor.close(); SR.Editor.playMap(m.code); }
    if (m.t === 'mpos') SR.Editor.peer(m);
  };
}
SR.social = {
  connect,
  token:() => state.token,
  party:() => state.party,
  leader:() => !state.party || state.party.leader === save().code,
  go(size, mode) { send({ t:'go', size, mode }); },
  add(code) {
    code = String(code || '').trim().toUpperCase();
    if (!/^[0-9A-F]{8}$/.test(code)) return note('الكود 8 خانات، انسخه من صاحبك');
    if (code === save().code) return note('هذا كودك أنت');
    if (!ws || ws.readyState !== 1) return note('ما فيه اتصال بالخادم');
    state.note = 'أرسلنا الطلب'; send({ t:'add', to:code }); refresh();
  },
  invite(code) { send({ t:'invite', to:code }); note('أرسلنا الدعوة'); },
  leave() { send({ t:'leave' }); },
  isFriend, online:c => state.online.has(c),
  mapAt(code) { state.map = code; send({ t:'mapat', code }); },
  mapPos(p, k) { send({ t:'mpos', p, k }); },
  joinMap(code) { if (!ws || ws.readyState !== 1) return note('ما فيه اتصال بالخادم'); send({ t:'mapjoin', to:code }); note('جاري الدخول لمابه…'); },
  remove(code) { save().friends = save().friends.filter(f => f.code !== code); G.persist(); refresh(); },
  panel() {
    if (!url()) return `<section class="panel wide glass"><h3>👥 الأصدقاء والفريق</h3><p>هذي الميزة تحتاج خادم اللعبة شغّال (نفس الأونلاين). شغّل <b>npm start</b> وافتح العنوان اللي يطلع، أو انشر الخادم وحط رابطه في js/config.js.</p></section>`;
    connect();
    const p = state.party, code = save().code;
    return `<section class="panel wide glass"><h3>👥 الأصدقاء والفريق</h3>
      <p>كودك: <b class="mycode" dir="ltr">${code || '…'}</b> <button class="mini" data-act="fcopy">نسخ</button></p>
      <p><input type="text" id="fcode" maxlength="8" placeholder="كود صاحبك" dir="ltr"> <button class="mini" data-act="fadd">➕ إضافة</button></p>
      <p>${esc(state.note)}</p>
      ${p ? `<h4>فريقك (${p.members.length}/${MAX})</h4><p>${p.members.map(x => '<bdi>' + (x.code === p.leader ? '👑 ' : '🟢 ') + esc(x.name) + '</bdi>').join(' • ')}</p><button class="mini" data-act="fleave">مغادرة الفريق</button><p>القائد يختار أونلاين 10 أو 100 ثم يضغط «العب الآن»</p>` : ''}
      <h4>أصدقائي</h4>${save().friends.map(f => `<p>${state.online.has(f.code) ? '🟢' : '⚪'} ${esc(f.name)} <button class="mini" data-act="finvite" data-id="${f.code}" ${state.online.has(f.code) ? '' : 'disabled'}>دعوة للفريق</button> <button class="mini" data-act="pview" data-id="${f.code}">👤 ملفه</button> <button class="mini" data-act="fjoin" data-id="${f.code}" ${state.online.has(f.code) ? '' : 'disabled'}>ادخل مابه</button> <button class="mini" data-act="fdel" data-id="${f.code}">حذف</button></p>`).join('') || '<p>ما أضفت أحد للحين. أرسل كودك لخويك أو أضف كوده.</p>'}</section>`;
  }
};
const css = document.createElement('style');
css.textContent = `#invite{position:fixed;z-index:95;top:70px;left:50%;transform:translateX(-50%);width:min(340px,92vw);text-align:center;background:#f4e9cf;border:4px solid #2b1a10;border-radius:14px;box-shadow:0 0 30px #ffd23f;padding:14px}
#invite button{padding:8px 18px;font:800 15px inherit;background:#ffd23f;border:3px solid #2b1a10;border-radius:10px;cursor:pointer}.mycode{font-size:24px;letter-spacing:3px}`;
document.head.appendChild(css);
setTimeout(connect, 500);
})();
