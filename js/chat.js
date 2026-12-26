/* الشات الحقيقي: كل رسالة من لاعب حقيقي عبر الخادم، مع تأكيد تسليم. لا ردود آلية (DE3) */
(() => {
const G = SR.game;
const lists = { all:[], team:[] };
const pending = new Map();
let tab = 'all', status = 'offline';
const push = (key, entry) => { lists[key].push(entry); if (lists[key].length > 60) lists[key].shift(); };
const LABEL = { online:['🟢', 'متصل'], connecting:['🟡', 'يتصل…'], offline:['🔴', 'غير متصل'] };
function fill() {
  const log = document.getElementById('log'); if (!log) return;
  log.textContent = '';
  if (!lists[tab].length) { const p = document.createElement('p'); p.className = 'sys'; p.textContent = status === 'online' ? (tab === 'all' ? 'شات عام بين اللاعبين المتصلين' : 'رسائل فريقك فقط') : 'ما فيه اتصال بالخادم'; log.appendChild(p); }
  for (const m of lists[tab]) {
    const p = document.createElement('p'), b = document.createElement('b'), s = document.createElement('small');
    b.textContent = m.who + ': '; p.append(b, m.text);
    if (m.state) { s.textContent = ' ' + m.state; s.className = m.failed ? 'bad' : ''; p.appendChild(s); }
    log.appendChild(p);
  }
  log.scrollTop = log.scrollHeight;
}
function settle(cid, ok, info) {
  const x = pending.get(cid); if (!x) return;
  pending.delete(cid); clearTimeout(x.timer);
  x.entry.failed = !ok;
  x.entry.state = ok ? (info.delivered ? `✓✓ وصلت (${info.delivered})` : '✓ وصلت الخادم، ما فيه أحد متصل غيرك') : '✗ ما انرسلت: ' + info.reason;
  if (ok && info.text) x.entry.text = info.text;
  fill();
}
const css = document.createElement('style');
css.textContent = '#log small{opacity:.7;font-size:10px}#log small.bad{color:#b3261e;opacity:1;font-weight:800}#log .sys{opacity:.6}.chead small{font-size:10px;white-space:nowrap}';
document.head.appendChild(css);
SR.chat = {
  fill,
  tab(k) { if (k) tab = k; return tab; },
  badge:() => `${LABEL[status][0]} ${LABEL[status][1]}`,
  setStatus(s) { status = s; const el = document.getElementById('netBadge'); if (el) el.textContent = this.badge(); if (s === 'offline') for (const cid of [...pending.keys()]) settle(cid, false, { reason:'انقطع الاتصال' }); fill(); },
  send(text) {
    text = String(text || '').trim();
    if (!text) return false;
    const cid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7), entry = { who:'أنت', text, state:'… ترسل' };
    push(tab, entry);
    pending.set(cid, { entry, timer:setTimeout(() => settle(cid, false, { reason:'الخادم ما رد' }), 8000) });
    if (!SR.social.chat(tab === 'team' ? 'party' : 'global', text, cid)) settle(cid, false, { reason:'ما فيه اتصال بالخادم' });
    fill(); return true;
  },
  onMessage(m) {
    if (m.t === 'chatack') return settle(m.cid, m.ok, m);
    if (m.t === 'history') { lists.all = lists.all.filter(x => x.who === 'أنت'); m.list.forEach(x => push('all', { who:x.name, text:x.text })); }
    if (m.t === 'chatmsg') { push(m.ch === 'party' ? 'team' : 'all', { who:m.name, text:m.text }); if (G.state !== 'lobby' && m.ch === 'party' && SR.Combat) SR.Combat.flash(`💬 ${m.name}: ${m.text}`); }
    fill();
  }
};
})();
