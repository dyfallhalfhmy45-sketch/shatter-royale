/* مابات المجتمع والشراء داخلها (DE3).  التخزين ملف JSON في data/ (أو UGC_FILE).
   ملاحظة: أرصدة اللاعبين في متصفحاتهم، فهذا السجل لا يصلح لتصفية أموال حقيقية قبل ربط حسابات وقاعدة بيانات. */
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import { loadAll, put } from '../store/store.mjs';

/* المابات المجانية المدمجة: نفس ملف المتصفح */
const box = {}; box.window = box;
vm.runInNewContext(readFileSync(new URL('../../../js/starters.js', import.meta.url), 'utf8'), box);
const STARTERS = Object.fromEntries(JSON.parse(JSON.stringify(box.SR.STARTER_UGC_MAPS)).map(m => [m.code, Object.assign({ plays:0, likes:[], updatedAt:'2026-12-26T00:00:00.000Z' }, m)]));

const FILE = process.env.UGC_FILE || path.resolve('data/ugc.json');
let db = { maps:{}, ledger:[] };
try { db = JSON.parse(readFileSync(FILE, 'utf8')); } catch (e) {}
// بعد إعادة تشغيل Render يرجع كل شيء من Firestore
Object.assign(db.maps, await loadAll('maps'));
{ const stored = await loadAll('ledger'), have = new Set(db.ledger.map(x => x.key));
  db.ledger.push(...Object.values(stored).filter(x => !have.has(x.key))); db.ledger.sort((a, b) => a.at < b.at ? -1 : 1); }
const save = () => { try { mkdirSync(path.dirname(FILE), { recursive:true }); writeFileSync(FILE + '.tmp', JSON.stringify(db)); renameSync(FILE + '.tmp', FILE); } catch (e) {} };

export function splitUgcRevenue(totalAmount, feeRate = 0.01) {
  const safeAmount = Math.max(0, Number(totalAmount) || 0);
  const platformFee = Math.floor(safeAmount * feeRate);
  return { totalAmount:safeAmount, platformFee, creatorShare:safeAmount - platformFee };
}
const TYPES = ['pillar','platform','wall','ramp','trap','spawn','portal','fx','loot','shop','finish','plate','dummy'];
const PERKS = ['speed','jump','shield','gold_seal','fast_cut','reveal_exit','trap_save','parachute','supply'];
const num = (v, max = 500) => Number.isFinite(v) && Math.abs(v) <= max;
const vec = v => Array.isArray(v) && v.length === 3 && v.every(x => num(x));
const text = (v, n) => String(v || '').replace(/[<>&"']/g, '').slice(0, n);
function clean(m) {
  if (!m || m.version !== 1 || !Array.isArray(m.objects) || !m.objects.length || m.objects.length > 300) return null;
  const objects = [];
  for (const o of m.objects) {
    if (!o || !TYPES.includes(o.type) || !vec(o.pos) || !vec(o.rot) || !vec(o.scale)) return null;
    const out = { id:text(o.id, 16), type:o.type, pos:o.pos, rot:o.rot, scale:o.scale, paidItem:null };
    if (/^#[0-9a-f]{6}$/i.test(o.color || '')) out.color = o.color;
    if (['cardboard','paper','glow'].includes(o.material)) out.material = o.material;
    if (num(o.opacity, 1) && o.opacity >= .1) out.opacity = o.opacity;
    if (o.group) out.group = text(o.group, 16);
    if (o.link) out.link = text(o.link, 12);
    const mv = o.move;
    if (mv && ['x','y','z'].includes(mv.axis) && num(mv.dist, 40) && num(mv.speed, 5) && num(mv.phase, 100)) out.move = { axis:mv.axis, dist:mv.dist, speed:mv.speed, phase:mv.phase };
    const p = o.paidItem;
    if (p) {
      const cur = p.cur === 'gems' ? 'gems' : 'gold', price = Math.floor(Number(p.price));
      if (!(price >= 1 && price <= (cur === 'gems' ? 10000 : 100000)) || !PERKS.includes(p.perk)) return null;
      out.paidItem = { id:out.id, name:text(p.name, 30) || 'ميزة', cur, price, perk:p.perk, repeat:!!p.repeat };
    }
    objects.push(out);
  }
  return { version:1, name:text(m.name, 30) || 'ماب بدون اسم', objects };
}
export const mapsBy = creator => Object.values(db.maps).filter(m => m.creatorId === creator).map(m => ({ code:m.code, name:m.name, plays:m.plays, likes:m.likes.length }));
const info = m => ({ code:m.code, name:m.name, plays:m.plays, likes:m.likes.length, updatedAt:m.updatedAt });
const hits = new Map();
export async function ugc(req, res, url) {
  const send = body => res.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' }).end(JSON.stringify(body));
  const fail = message => send({ ok:false, message });
  const ip = req.socket.remoteAddress, now = Date.now();
  let h = hits.get(ip); if (!h || now - h.at > 60000) { if (hits.size > 5000) hits.clear(); hits.set(ip, h = { at:now, n:0 }); }
  if (++h.n > 120) return fail('طلبات كثيرة، انتظر دقيقة');
  const what = url.pathname.slice('/api/ugc/'.length);
  if (req.method === 'GET') {
    if (what === 'maps') {
      const featured = (process.env.FEATURED || '').split(','), sort = url.searchParams.get('sort');
      let list = Object.values(db.maps);
      if (sort === 'new') list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      else if (sort === 'featured') { list = list.filter(m => featured.includes(m.code) || m.likes.length); list.sort((a, b) => featured.includes(b.code) - featured.includes(a.code) || b.likes.length - a.likes.length); }
      else list.sort((a, b) => b.plays - a.plays);
      return send({ ok:true, maps:list.slice(0, 30).map(info) });
    }
    const q = url.searchParams.get('code'), m = what === 'map' && (STARTERS[q] || db.maps[q]);
    return m ? send({ ok:true, map:{ version:1, code:m.code, name:m.name, creatorId:m.creatorId, updatedAt:m.updatedAt, objects:m.objects, cam:m.cam, starter:m.starter } }) : fail('الكود غير موجود');
  }
  if (req.method !== 'POST') return fail('طلب غير مدعوم');
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 90000) return fail('الماب كبير جداً'); }
  let b; try { b = JSON.parse(body); } catch (e) { return fail('طلب غير صالح'); }
  if (!b || typeof b !== 'object') return fail('طلب غير صالح');
  // هوية اللاعب مشتقة من سره، فلا يكفي معرفة كوده لانتحاله
  const player = typeof b.secret === 'string' && b.secret.length >= 16 ? createHash('sha256').update(b.secret).digest('hex').slice(0, 8).toUpperCase() : null;
  const code = String(b.mapCode || b.code || '').toUpperCase(), starter = Object.hasOwn(STARTERS, code), map = starter ? STARTERS[code] : Object.hasOwn(db.maps, code) ? db.maps[code] : null;
  if (what === 'earnings') {
    if (!player) return fail('هوية اللاعب ناقصة');
    const mine = db.ledger.filter(x => x.creatorId === player);
    return send({ ok:true, sales:mine.length, gold:mine.filter(x => x.cur === 'gold').reduce((a, x) => a + x.creatorShare, 0), gems:mine.filter(x => x.cur === 'gems').reduce((a, x) => a + x.creatorShare, 0) });
  }
  if (what === 'maps') {
    const m = clean(b.map); if (!player || !m) return fail('الماب غير صالح');
    if (starter || map && map.creatorId !== player) return fail('هذا الماب ليس لك');
    if (!map && (Object.keys(db.maps).length >= 2000 || Object.values(db.maps).filter(x => x.creatorId === player).length >= 20)) return fail('وصلت الحد الأقصى للمابات');
    const id = map ? code : randomBytes(4).toString('hex').toUpperCase();
    db.maps[id] = Object.assign({ plays:0, likes:[] }, map, m, { code:id, creatorId:player, updatedAt:new Date().toISOString() });
    save(); put('maps', id, db.maps[id]); return send({ ok:true, code:id });
  }
  if (!map) return fail('الكود غير موجود');
  if (what === 'play') { map.plays++; save(); if (!starter) put('maps', code, map); return send({ ok:true }); }
  if (what === 'like') { if (player && !map.likes.includes(player)) { map.likes.push(player); save(); if (!starter) put('maps', code, map); } return send({ ok:true, likes:map.likes.length }); }
  if (what === 'purchase') {
    if (!player) return fail('هوية اللاعب ناقصة');
    const item = map.objects.map(o => o.paidItem).find(p => p && p.id === b.itemId);
    if (!item) return fail('العنصر غير موجود في هذا الماب');
    if (player === map.creatorId) return fail('هذا مابك أنت');
    const nonce = text(b.nonce, 16);
    // المرة الواحدة تُحسب مرة، والمتكرر يُحسب لكل nonce (إعادة الإرسال لا تُكرر الخصم)
    let t = db.ledger.find(x => x.mapCode === code && x.itemId === item.id && x.buyerId === player && (!item.repeat || nonce && x.nonce === nonce));
    const repeated = !!t;
    if (!t) {
      const s = splitUgcRevenue(item.price);
      t = { nonce, at:new Date().toISOString(), mapCode:code, itemId:item.id, buyerId:player, creatorId:map.creatorId, cur:item.cur, amount:s.totalAmount, platformFee:s.platformFee, creatorShare:s.creatorShare };
      t.key = [code, item.id, player, nonce || 'once'].join('_'); db.ledger.push(t); if (db.ledger.length > 20000) db.ledger.shift(); save(); put('ledger', t.key, t);
    }
    return send({ ok:true, grantedItem:item, cur:t.cur, amount:repeated ? 0 : t.amount, platformFee:t.platformFee, creatorShare:t.creatorShare });
  }
  return fail('طلب غير معروف');
}
