/* التصنيف وملفات اللاعبين (DE3). الإحصائيات يرسلها جهاز اللاعب فلا تعتبر موثوقة ضد الغش */
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { mapsBy } from '../ugc/ugc.mjs';
import { loadAll, put } from '../store/store.mjs';

const FILE = process.env.BOARD_FILE || path.resolve('data/board.json');
let db = {};
try { db = JSON.parse(readFileSync(FILE, 'utf8')); } catch (e) {}
const save = () => { try { mkdirSync(path.dirname(FILE), { recursive:true }); writeFileSync(FILE + '.tmp', JSON.stringify(db)); renameSync(FILE + '.tmp', FILE); } catch (e) {} };
Object.assign(db, await loadAll('players'));
/* إحصائيات "موثّقة": يحسبها الخادم من مباريات الأونلاين التي استضافها */
export function credit(code, add) {
  const p = db[code] || (db[code] = { code, name:add.name || 'لاعب', region:'', level:1, matches:0, wins:0, kills:0, craft:{ weapon:{}, pack:{} } });
  p.vkills = (p.vkills || 0) + (add.kills || 0); p.vwins = (p.vwins || 0) + (add.wins || 0); save(); put('players', code, p);
}
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
const text = (v, n) => String(v || '').replace(/[<>&"']/g, '').slice(0, n);
const BY = ['level','wins','kills','vwins','vkills'];
const hits = new Map();
export async function board(req, res, url) {
  const send = body => res.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' }).end(JSON.stringify(body));
  const ip = req.socket.remoteAddress, now = Date.now();
  let h = hits.get(ip); if (!h || now - h.at > 60000) { if (hits.size > 5000) hits.clear(); hits.set(ip, h = { at:now, n:0 }); }
  if (++h.n > 90) return send({ ok:false, message:'طلبات كثيرة، انتظر دقيقة' });
  if (req.method === 'GET' && url.pathname === '/api/board') {
    const by = BY.includes(url.searchParams.get('by')) ? url.searchParams.get('by') : 'level', region = url.searchParams.get('region');
    const list = Object.values(db).filter(p => !region || p.region === region).sort((a, b) => (b[by] || 0) - (a[by] || 0)).slice(0, 50);
    return send({ ok:true, players:list.map(({ craft, equip, updated, ...p }) => p) });
  }
  if (req.method === 'GET' && url.pathname === '/api/board/player') {
    const code = url.searchParams.get('code'), p = Object.hasOwn(db, code) ? db[code] : null;
    return send(p ? { ok:true, player:p, maps:mapsBy(code) } : { ok:false, message:'اللاعب ما سجّل في التصنيف' });
  }
  if (req.method !== 'POST' || url.pathname !== '/api/board/submit') { res.writeHead(404).end(); return; }
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 4000) { res.writeHead(413).end(); return; } }
  let b; try { b = JSON.parse(body); } catch (e) { return send({ ok:false, message:'طلب غير صالح' }); }
  if (!b || typeof b.secret !== 'string' || b.secret.length < 16) return send({ ok:false, message:'هوية ناقصة' });
  const code = createHash('sha256').update(b.secret).digest('hex').slice(0, 8).toUpperCase();
  if (!db[code] && Object.keys(db).length >= 5000) return send({ ok:false, message:'القائمة ممتلئة' });
  const c = b.craft && typeof b.craft === 'object' ? b.craft : {};
  const dims = (o, keys) => Object.fromEntries(keys.map(k => [k, int(o && o[k], 400)]));
  const matches = int(b.matches, 100000);
  const old = db[code] || {};
  db[code] = { vkills:old.vkills || 0, vwins:old.vwins || 0, code, name:text(b.name, 16) || 'لاعب', region:/^[A-Za-z_/+-]{2,32}$/.test(b.region || '') ? b.region : '',
    level:int(b.level, 9999), matches, wins:int(b.wins, matches), kills:int(b.kills, matches * 99),
    craft:{ weapon:dims(c.weapon, ['w','l']), pack:dims(c.pack, ['w','h','p']) }, updated:now };
  save(); put('players', code, db[code]);
  return send({ ok:true, code });
}
