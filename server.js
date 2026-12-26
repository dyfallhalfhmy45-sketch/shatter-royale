/* خادم اللعبة: ملفات الموقع + غرف الأونلاين (WebSocket) + التراخيص والمحفظة
   التشغيل:  npm install && npm start */
import http from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { redeem } from './functions/api/license/redeem.mjs';
import { wallet } from './functions/api/wallet/wallet.mjs';
import { ugc } from './functions/api/ugc/ugc.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8080;
import { board } from './functions/api/social/board.mjs';
import { status as storeStatus, flush } from './functions/api/store/store.mjs';
import { credit } from './functions/api/social/board.mjs';
import './js/rotation.js';
const WAIT = Number(process.env.WAIT_SECONDS || 30) * 1000;
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.txt':'text/plain', '.webmanifest':'application/manifest+json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png' };

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/health') { res.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' }).end(JSON.stringify({ ok:true, uptime:Math.round(process.uptime()), players:wss.clients.size, storage:storeStatus })); return; }
    if (url.pathname === '/api/license/redeem') { await redeem(req, res); return; }
    if (url.pathname === '/api/wallet' || url.pathname === '/api/wallet/spend') { await wallet(req, res, url); return; }
    if (url.pathname === '/api/time') {
      const r = globalThis.SR.rotation(Date.now());
      res.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' }).end(JSON.stringify({ now:Date.now(), season:r.index, endsAt:r.endsAt, storage:storeStatus })); return;
    }
    if (url.pathname.startsWith('/api/ugc/')) { await ugc(req, res, url); return; }
    if (url.pathname === '/api/board' || url.pathname.startsWith('/api/board/')) { await board(req, res, url); return; }
    const rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    // ملفات اللعبة فقط
    if (rel !== '/index.html' && rel !== '/manifest.webmanifest' && !/^\/(css|js|icons)\/[\w./-]+$/.test(rel) || rel.includes('..')) { res.writeHead(404).end(); return; }
    const data = await readFile(path.join(ROOT, rel));
    res.writeHead(200, { 'Content-Type':TYPES[path.extname(rel)] || 'application/octet-stream' }).end(data);
  } catch (e) { res.writeHead(404).end(); }
});

const wss = new WebSocketServer({ server, path:'/ws', maxPayload:8192 });
const open = {};          // غرفة الانتظار لكل حجم
const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
const all = (room, m, except) => { const s = JSON.stringify(m); for (const p of room.players.values()) if (p.ws !== except && p.ws.readyState === 1) p.ws.send(s); };
const num = v => Number.isFinite(v) && Math.abs(v) < 1e4;
const vec = v => Array.isArray(v) && v.length === 3 && v.every(num);

function start(room) {
  if (room.started) return;
  room.started = true; clearTimeout(room.timer); clearInterval(room.ticker);
  if (open[room.key] === room) delete open[room.key];
  const list = [...room.players.values()];
  // توزيع الفرق: أعضاء المجموعة معاً، ثم تُملأ المقاعد الباقية بلاعبين منفردين
  const max = room.team === 'duo' ? 2 : room.team === 'squad' ? 4 : 1, teams = [], coop = room.mode === 'coop';
  const groups = new Map();
  for (const p of list) { const k = p.party || p; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  // فرق اللعب 4 كحد أقصى: المجموعة الأكبر تنقسم. في التعاوني الكل فريق واحد
  const chunks = [];
  for (const g of groups.values()) for (let k = 0; k < g.length; k += 4) chunks.push(g.slice(k, k + 4));
  for (const g of chunks.sort((a, b) => b.length - a.length)) {
    const size = coop ? 10 : Math.max(max, g[0].party ? g.length : 1);
    let t = teams.find(t => t.m.length + g.length <= t.max);
    if (!t) teams.push(t = { m:[], max:size });
    t.m.push(...g);
  }
  const players = list.map(p => ({ id:p.id, name:p.name, equip:p.equip, team:coop ? list[0].id : Math.min(...teams.find(t => t.m.includes(p)).m.map(o => o.id)) }));
  const bots = coop ? 30 : Math.min(2, room.size - players.length);
  room.host = players[0].id; room.bots = new Set(Array.from({ length:bots }, (_, k) => 100 + k));
  const seed = Math.random() * 2 ** 31 | 0, season = globalThis.SR.rotation(Date.now()).index;
  room.humans = players; room.wave = 0; if (coop) for (const id of room.bots) room.dead.add(id);
  for (const p of room.players.values()) send(p.ws, { t:'start', id:p.id, host:room.host, mode:room.mode, seed, season, map:seed % (list.length > 4 ? 3 : 11), bots, players });
  room.tick = setInterval(() => {
    const list = [];
    for (const p of room.players.values()) if (p.pos) list.push([p.id, ...p.pos]);
    list.push(...room.botPos);
    for (const p of room.players.values()) send(p.ws, { t:'w', p:list.filter(e => e[0] !== p.id) });
  }, 80);
}
function lobbyInfo(room) {
  all(room, { t:'lobby', size:room.size, names:[...room.players.values()].map(p => p.name), left:Math.max(0, Math.ceil((room.startAt - Date.now()) / 1000)) });
}
/* الأصدقاء والفريق: الكود مشتق من سر اللاعب فلا يُنتحل بمعرفة الكود فقط */
const people = new Map();   // code -> { ws, name, token, watch, party, invited }
function sendParty(party) {
  const members = [...party].map(c => { const p = people.get(c); return { code:c, name:p?.name || '', equip:p?.equip || {}, ready:!!p?.ready }; });
  for (const c of party) { const p = people.get(c); if (p) send(p.ws, { t:'party', members, leader:members[0].code }); }
}
function leaveParty(code) {
  const p = people.get(code), party = p && p.party; if (!party) return;
  party.delete(code); p.party = null; send(p.ws, { t:'party', members:[], leader:null }); sendParty(party);
  if (party.size === 1) people.get([...party][0]).party = null;
}
const cleanEquip = e => Object.fromEntries(['body','bag','glider','gun'].map(k => [k, String(e && e[k] || '').slice(0, 12)]).filter(([, v]) => /^[\w-]+$/.test(v)));
/* الشات: حد إرسال، منع التكرار والفارغ، وتأكيد تسليم لكل رسالة */
const history = [];
function chat(ws, m, me, code) {
  const cid = String(m.cid || '').slice(0, 24), now = Date.now();
  const ack = (ok, extra) => send(ws, Object.assign({ t:'chatack', cid, ok }, extra));
  const value = String(m.text || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, ' ').replace(/(.)\1{7,}/g, '$1$1$1').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!value) return ack(false, { reason:'الرسالة فارغة' });
  me.sent = (me.sent || []).filter(x => now - x.at < 30000);
  if (me.sent.some(x => x.text === value)) return ack(false, { reason:'رسالة مكررة' });
  if (me.sent.length && now - me.sent[me.sent.length - 1].at < 1200 || me.sent.filter(x => now - x.at < 15000).length >= 6) return ack(false, { reason:'ترسل بسرعة، انتظر شوي' });
  const ch = m.ch === 'party' ? 'party' : 'global';
  if (ch === 'party' && !me.party) return ack(false, { reason:'ما عندك فريق' });
  me.sent.push({ at:now, text:value });
  const msg = { t:'chatmsg', ch, from:code, name:me.name, text:value, at:now };
  const targets = ch === 'party' ? [...me.party].map(c => people.get(c)).filter(Boolean) : [...people.values()];
  let delivered = 0;
  for (const p of targets) if (p !== me && p.ws.readyState === 1) { send(p.ws, msg); delivered++; }
  if (ch === 'global') { history.push(msg); if (history.length > 30) history.shift(); }
  ack(true, { delivered, text:value });
}
const presence = () => { for (const p of people.values()) send(p.ws, { t:'online', codes:p.watch.filter(c => people.has(c)) }); };
function social(ws, m, code) {
  const me = people.get(code), other = people.get(String(m.to || ''));
  if (m.t === 'watch' && Array.isArray(m.codes)) { me.watch = m.codes.slice(0, 100).map(String); send(ws, { t:'online', codes:me.watch.filter(c => people.has(c)) }); }
  else if (m.t === 'leave') leaveParty(code);
  else if (m.t === 'chat') chat(ws, m, me, code);
  else if (m.t === 'ping') send(ws, { t:'pong' });
  else if (m.t === 'ready' || m.t === 'equip') { if (m.t === 'ready') me.ready = !!m.on; else { me.equip = cleanEquip(m.equip); if (m.name) me.name = String(m.name).slice(0, 16); } if (me.party) sendParty(me.party); }
  else if (m.t === 'mapat') { me.map = /^[A-Z0-9]{8}$/.test(m.code || '') ? m.code : null; if (me.session && me.session.code !== me.map) me.session = null; }
  else if (m.t === 'mapjoin') {
    // الدخول لماب صديق: لازم يكون مضيفك عنده
    if (!other || other === me || !other.watch.includes(code)) return send(ws, { t:'err', text:'صاحبك غير متصل أو ما ضافك' });
    if (!other.map) return send(ws, { t:'err', text:'صاحبك ما هو داخل ماب منشور الآن' });
    other.session = other.session || { code:other.map, host:String(m.to) };
    me.session = other.session; send(ws, { t:'mapgo', code:other.map });
  } else if (m.t === 'mpos') {
    if (!me.session || me.session.code !== me.map || !Array.isArray(m.p) || m.p.length !== 4 || !m.p.every(num)) return;
    for (const p of people.values()) if (p !== me && p.session === me.session && p.map === me.map) send(p.ws, { t:'mpos', from:code, p:m.p, k:['supply','dummy'].includes(m.k) ? m.k : undefined, n:Number.isInteger(m.n) ? m.n : undefined });
  }
  else if (m.t === 'go') {
    const party = me.party; if (!party || [...party][0] !== code) return;
    const waiting = [...party].slice(1).filter(c => !people.get(c)?.ready);
    if (waiting.length) return send(ws, { t:'err', text:'ننتظر جاهزية: ' + waiting.map(c => people.get(c).name).join('، ') });
    const mode = ['loot','coop'].includes(m.mode) ? m.mode : 'solo';
    const team = party.size > 2 || mode === 'coop' ? 'squad' : 'duo';
    for (const c of party) { const p = people.get(c); p.ready = false; send(p.ws, { t:'go', size:mode === 'coop' || m.size === 10 ? 10 : 100, mode, team, n:party.size }); }
    sendParty(party);
  } else if (['add','addok','invite','accept'].includes(m.t)) {
    if (!other || other === me) return send(ws, { t:'err', text:'اللاعب غير متصل الآن' });
    if (m.t === 'add') { me.asked.add(m.to); send(other.ws, { t:'addreq', from:code, name:me.name }); }
    if (m.t === 'addok' && other.asked.delete(code)) send(other.ws, { t:'added', from:code, name:me.name });
    if (m.t === 'invite') { me.invited.add(m.to); send(other.ws, { t:'invited', from:code, name:me.name }); }
    if (m.t === 'accept' && other.invited.delete(code)) {
      leaveParty(code);
      const party = other.party || (other.party = new Set([m.to]));
      if (party.size >= 10) return send(ws, { t:'err', text:'اللوبي ممتلئ (10)' });
      me.ready = false;
      party.add(code); me.party = party; sendParty(party);
    }
  }
}

wss.on('connection', ws => {
  let social_ = null;
  let room = null, me = null, count = 0, windowStart = Date.now();
  ws.on('message', raw => {
    if (Date.now() - windowStart > 1000) { windowStart = Date.now(); count = 0; }
    if (++count > 80) return;
    ws.alive = true;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && !social_ && !room && typeof m.secret === 'string' && m.secret.length >= 16) {
      social_ = createHash('sha256').update(m.secret).digest('hex').slice(0, 8).toUpperCase();
      const old = people.get(social_); if (old) { leaveParty(social_); old.ws.close(); }
      const token = randomUUID();
      people.set(social_, { ws, name:String(m.name || 'لاعب').slice(0, 16), token, watch:[], equip:cleanEquip(m.equip), ready:false, party:null, asked:new Set(), invited:new Set() });
      send(ws, { t:'me', code:social_, token }); send(ws, { t:'history', list:history }); presence(); return;
    }
    if (social_) { if (people.get(social_)?.ws === ws) social(ws, m, social_); return; }
    if (m.t === 'join' && !room) {
      const mode = ['loot','coop'].includes(m.mode) ? m.mode : 'solo', size = mode === 'coop' || m.size === 10 ? 10 : 100, team = mode === 'coop' ? 'squad' : ['duo','squad'].includes(m.team) ? m.team : 'solo', key = size + mode + team;
      const who = m.token && [...people.values()].find(p => p.token === m.token);
      room = open[key];
      // لا نوزع المجموعة على غرفتين: إن ما اتسعت الغرفة نفتح غيرها
      if (room && who && who.party && !room.parties.has(who.party) && room.players.size + room.reserved + who.party.size > size) room = null;
      if (!room) {
        room = open[key] = { size, mode, team, key, parties:new Set(), reserved:0, players:new Map(), dead:new Set(), botPos:[], next:0, started:false, startAt:Date.now() + WAIT };
        const r = room; r.timer = setTimeout(() => start(r), WAIT); r.ticker = setInterval(() => lobbyInfo(r), 1000);
      }
      const e = m.equip && typeof m.equip === 'object' ? m.equip : {};
      me = { ws, id:room.next++, name:String(m.name || 'لاعب').slice(0, 16), equip:{ body:String(e.body || 'body0').slice(0, 12), bag:String(e.bag || 'bag0').slice(0, 12) }, pos:null };
      me.party = who ? who.party : null;
      me.code = who ? [...people].find(([, p]) => p === who)[0] : null;
      if (me.party) { if (!room.parties.has(me.party)) { room.parties.add(me.party); room.reserved += me.party.size - 1; } else room.reserved = Math.max(0, room.reserved - 1); }
      room.players.set(me.id, me);
      lobbyInfo(room);
      if (room.players.size >= size) start(room);
      return;
    }
    if (!room || !room.started) return;
    const host = me.id === room.host;
    if (m.t === 'wave' && host && room.mode === 'coop' && Number.isInteger(m.n) && m.n === room.wave + 1 && m.n <= 6 && Array.isArray(m.bots)) {
      const list = m.bots.filter(e => Array.isArray(e) && e.length === 3 && e.every(num) && room.bots.has(e[0])).slice(0, 30);
      // موجة جديدة: البوتات المختارة واللاعبون يرجعون
      const humans = [...room.players.values()].map(p => p.id);
      if (!humans.some(id => !room.dead.has(id))) return;
      room.wave = m.n; for (const [id] of list) room.dead.delete(id); for (const id of humans) room.dead.delete(id);
      room.botPos = [];
      if (m.n === 6) for (const p of room.players.values()) if (p.code) credit(p.code, { wins:1, name:p.name });
      all(room, { t:'wave', n:m.n, bots:list }, ws);
      return;
    }
    if (m.t === 's' && Array.isArray(m.p) && m.p.length === 4 && m.p.every(num)) me.pos = m.p;
    if (m.t === 'b' && host && Array.isArray(m.p)) room.botPos = m.p.filter(e => Array.isArray(e) && e.length === 5 && e.every(num) && room.bots.has(e[0])).slice(0, room.bots.size);
    if (m.t === 'hit' && num(m.dmg) && m.dmg > 0) {
      const from = host && room.bots.has(m.bot) ? m.bot : me.id;
      const target = room.players.get(room.bots.has(m.to) ? room.host : m.to);
      if (target && !room.dead.has(from) && !room.dead.has(m.to)) send(target.ws, { t:'hit', to:m.to, from, dmg:Math.min(100, m.dmg) });
    }
    if (m.t === 'dead' && (m.id === me.id || (host && room.bots.has(m.id))) && !room.dead.has(m.id)) {
      room.dead.add(m.id); room.botPos = room.botPos.filter(e => e[0] !== m.id);
      // إحصائيات موثّقة من نفس المباراة
      const killer = room.players.get(m.by);
      if (killer && killer.code && killer.id !== m.id) credit(killer.code, { kills:1, name:killer.name });
      if (room.mode !== 'coop' && !room.won) {
        const alive = [...room.players.values()].filter(p => !room.dead.has(p.id)), bots = [...room.bots].some(id => !room.dead.has(id));
        if (!bots && alive.length && room.humans.length > 1 && alive.every(p => room.humans.find(h => h.id === p.id).team === room.humans.find(h => h.id === alive[0].id).team)) { room.won = true; for (const p of alive) if (p.code) credit(p.code, { wins:1, name:p.name }); }
      }
      all(room, { t:'dead', id:m.id, by:num(m.by) ? m.by : -1 }, ws);
    }
    if (m.t === 'ev') {
      if (m.k === 'shot' && vec(m.p) && vec(m.v)) all(room, { t:'ev', k:'shot', p:m.p, v:m.v }, ws);
      else if (m.k === 'cut' && num(m.i) && num(m.j)) all(room, { t:'ev', k:'cut', i:m.i, j:m.j }, ws);
      else if (m.k === 'bp' && m.bp && typeof m.bp === 'object' && JSON.stringify(m.bp).length < 400) all(room, { t:'ev', k:'bp', bp:m.bp, id:me.id }, ws);
      else if (m.k === 'car' && Number.isInteger(m.n) && m.n >= 0 && m.n < 32) all(room, { t:'ev', k:'car', n:m.n, on:!!m.on, id:me.id }, ws);
      else if ((m.k === 'pin' || m.k === 'pull') && Number.isInteger(m.n) && m.n >= 0) all(room, { t:'ev', k:m.k, n:m.n }, ws);
    }
  });
  ws.on('error', () => {});
  ws.on('close', () => {
    if (social_ && people.get(social_)?.ws === ws) { leaveParty(social_); people.delete(social_); presence(); }
    if (!room) return;
    room.players.delete(me.id);
    if (room.started) {
      const gone = [me.id, ...(me.id === room.host ? room.bots : [])];
      for (const id of gone.filter(id => room.mode !== 'coop' || id === me.id)) if (!room.dead.has(id)) { room.dead.add(id); all(room, { t:'dead', id, by:-1 }); }
      room.botPos = me.id === room.host ? [] : room.botPos;
      // التعاوني يكمل بمضيف جديد إذا طلع المضيف
      if (room.mode === 'coop' && me.id === room.host && room.players.size) {
        room.host = [...room.players.keys()][0];
        for (const id of room.bots) room.dead.delete(id);
        all(room, { t:'host', id:room.host });
      }
    }
    if (!room.players.size) { clearTimeout(room.timer); clearInterval(room.ticker); clearInterval(room.tick); if (open[room.key] === room) delete open[room.key]; }
  });
});
/* فحص الاتصالات الميتة (الجوال في الخلفية) */
setInterval(() => { for (const ws of wss.clients) { if (ws.alive === false) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 25000).unref();
wss.on('connection', ws => { ws.alive = true; ws.on('pong', () => { ws.alive = true; }); });
server.listen(PORT, () => console.log(`Shatter Royale: http://localhost:${PORT}`));

/* إيقاف آمن: Render يرسل SIGTERM عند كل نشر. نكمل الحفظ ثم نطلب من اللاعبين إعادة الاتصال */
let stopping = false;
async function shutdown(signal) {
  if (stopping) return; stopping = true;
  console.log(signal + ': إيقاف آمن');
  server.close();
  for (const ws of wss.clients) ws.close(1012, 'restart');
  setTimeout(() => process.exit(1), 9000).unref();
  try { await flush(); } catch (e) { console.error(e.message); }
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', e => console.error('unhandled', e));
