/* خادم اللعبة: ملفات الموقع + غرف الأونلاين (WebSocket) + تفعيل Gumroad
   التشغيل:  npm install && npm start */
import http from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { onRequestPost } from './functions/api/gumroad/redeem.js';
import { ugc } from './functions/api/ugc/ugc.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8080;
import { board } from './functions/api/social/board.mjs';
const WAIT = Number(process.env.WAIT_SECONDS || 30) * 1000;
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.txt':'text/plain', '.webmanifest':'application/manifest+json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png' };

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/gumroad/redeem') {
      if (req.method !== 'POST') { res.writeHead(405).end(); return; }
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 2000) { res.writeHead(413).end(); return; } }
      const out = await onRequestPost({ request:{ json:async () => JSON.parse(body) }, env:process.env });
      res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text());
      return;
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
  const max = room.team === 'duo' ? 2 : room.team === 'squad' ? 4 : 1, teams = [];
  const groups = new Map();
  for (const p of list) { const k = p.party || p; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  for (const g of [...groups.values()].sort((a, b) => b.length - a.length)) {
    const size = Math.max(max, g[0].party ? g.length : 1);
    let t = teams.find(t => t.m.length + g.length <= t.max);
    if (!t) teams.push(t = { m:[], max:size });
    t.m.push(...g);
  }
  const players = list.map(p => ({ id:p.id, name:p.name, equip:p.equip, team:Math.min(...teams.find(t => t.m.includes(p)).m.map(o => o.id)) }));
  const bots = Math.min(2, room.size - players.length);
  room.host = players[0].id; room.bots = new Set(Array.from({ length:bots }, (_, k) => 100 + k));
  const seed = Math.random() * 2 ** 31 | 0;
  for (const p of room.players.values()) send(p.ws, { t:'start', id:p.id, host:room.host, mode:room.mode, seed, map:seed % 10, bots, players });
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
  const members = [...party].map(c => ({ code:c, name:people.get(c)?.name || '' }));
  for (const c of party) { const p = people.get(c); if (p) send(p.ws, { t:'party', members, leader:members[0].code }); }
}
function leaveParty(code) {
  const p = people.get(code), party = p && p.party; if (!party) return;
  party.delete(code); p.party = null; send(p.ws, { t:'party', members:[], leader:null }); sendParty(party);
  if (party.size === 1) people.get([...party][0]).party = null;
}
const presence = () => { for (const p of people.values()) send(p.ws, { t:'online', codes:p.watch.filter(c => people.has(c)) }); };
function social(ws, m, code) {
  const me = people.get(code), other = people.get(String(m.to || ''));
  if (m.t === 'watch' && Array.isArray(m.codes)) { me.watch = m.codes.slice(0, 100).map(String); send(ws, { t:'online', codes:me.watch.filter(c => people.has(c)) }); }
  else if (m.t === 'leave') leaveParty(code);
  else if (m.t === 'mapat') { me.map = /^[A-Z0-9]{8}$/.test(m.code || '') ? m.code : null; if (me.session && me.session.code !== me.map) me.session = null; }
  else if (m.t === 'mapjoin') {
    // الدخول لماب صديق: لازم يكون مضيفك عنده
    if (!other || other === me || !other.watch.includes(code)) return send(ws, { t:'err', text:'صاحبك غير متصل أو ما ضافك' });
    if (!other.map) return send(ws, { t:'err', text:'صاحبك ما هو داخل ماب منشور الآن' });
    other.session = other.session || { code:other.map, host:String(m.to) };
    me.session = other.session; send(ws, { t:'mapgo', code:other.map });
  } else if (m.t === 'mpos') {
    if (!me.session || me.session.code !== me.map || !Array.isArray(m.p) || m.p.length !== 4 || !m.p.every(num)) return;
    for (const p of people.values()) if (p !== me && p.session === me.session && p.map === me.map) send(p.ws, { t:'mpos', from:code, p:m.p, k:m.k === 'supply' ? 'supply' : undefined });
  }
  else if (m.t === 'go') {
    const party = me.party; if (!party || [...party][0] !== code) return;
    for (const c of party) send(people.get(c).ws, { t:'go', size:m.size === 10 ? 10 : 100, mode:m.mode === 'loot' ? 'loot' : 'solo' });
  } else if (['add','addok','invite','accept'].includes(m.t)) {
    if (!other || other === me) return send(ws, { t:'err', text:'اللاعب غير متصل الآن' });
    if (m.t === 'add') { me.asked.add(m.to); send(other.ws, { t:'addreq', from:code, name:me.name }); }
    if (m.t === 'addok' && other.asked.delete(code)) send(other.ws, { t:'added', from:code, name:me.name });
    if (m.t === 'invite') { me.invited.add(m.to); send(other.ws, { t:'invited', from:code, name:me.name }); }
    if (m.t === 'accept' && other.invited.delete(code)) {
      leaveParty(code);
      const party = other.party || (other.party = new Set([m.to]));
      if (party.size >= 4) return send(ws, { t:'err', text:'الفريق ممتلئ' });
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
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && !social_ && !room && typeof m.secret === 'string' && m.secret.length >= 16) {
      social_ = createHash('sha256').update(m.secret).digest('hex').slice(0, 8).toUpperCase();
      const old = people.get(social_); if (old) { leaveParty(social_); old.ws.close(); }
      const token = randomUUID();
      people.set(social_, { ws, name:String(m.name || 'لاعب').slice(0, 16), token, watch:[], party:null, asked:new Set(), invited:new Set() });
      send(ws, { t:'me', code:social_, token }); presence(); return;
    }
    if (social_) { if (people.get(social_)?.ws === ws) social(ws, m, social_); return; }
    if (m.t === 'join' && !room) {
      const size = m.size === 10 ? 10 : 100, mode = m.mode === 'loot' ? 'loot' : 'solo', team = ['duo','squad'].includes(m.team) ? m.team : 'solo', key = size + mode + team;
      room = open[key];
      if (!room) {
        room = open[key] = { size, mode, team, key, players:new Map(), dead:new Set(), botPos:[], next:0, started:false, startAt:Date.now() + WAIT };
        const r = room; r.timer = setTimeout(() => start(r), WAIT); r.ticker = setInterval(() => lobbyInfo(r), 1000);
      }
      const e = m.equip && typeof m.equip === 'object' ? m.equip : {};
      me = { ws, id:room.next++, name:String(m.name || 'لاعب').slice(0, 16), equip:{ body:String(e.body || 'body0').slice(0, 12), bag:String(e.bag || 'bag0').slice(0, 12) }, pos:null };
      const who = m.token && [...people.values()].find(p => p.token === m.token);
      me.party = who ? who.party : null;
      room.players.set(me.id, me);
      lobbyInfo(room);
      if (room.players.size >= size) start(room);
      return;
    }
    if (!room || !room.started) return;
    const host = me.id === room.host;
    if (m.t === 's' && Array.isArray(m.p) && m.p.length === 4 && m.p.every(num)) me.pos = m.p;
    if (m.t === 'b' && host && Array.isArray(m.p)) room.botPos = m.p.filter(e => Array.isArray(e) && e.length === 5 && e.every(num) && room.bots.has(e[0])).slice(0, 2);
    if (m.t === 'hit' && num(m.dmg) && m.dmg > 0) {
      const from = host && room.bots.has(m.bot) ? m.bot : me.id;
      const target = room.players.get(room.bots.has(m.to) ? room.host : m.to);
      if (target && !room.dead.has(from) && !room.dead.has(m.to)) send(target.ws, { t:'hit', to:m.to, from, dmg:Math.min(100, m.dmg) });
    }
    if (m.t === 'dead' && (m.id === me.id || (host && room.bots.has(m.id))) && !room.dead.has(m.id)) {
      room.dead.add(m.id); room.botPos = room.botPos.filter(e => e[0] !== m.id);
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
      for (const id of gone) if (!room.dead.has(id)) { room.dead.add(id); all(room, { t:'dead', id, by:-1 }); }
      room.botPos = me.id === room.host ? [] : room.botPos;
    }
    if (!room.players.size) { clearTimeout(room.timer); clearInterval(room.ticker); clearInterval(room.tick); if (open[room.key] === room) delete open[room.key]; }
  });
});
server.listen(PORT, () => console.log(`Shatter Royale: http://localhost:${PORT}`));
