/* مابات المجتمع والشراء داخلها (DE3).  التخزين ملف JSON في data/ (أو UGC_FILE).
   ملاحظة: أرصدة اللاعبين في متصفحاتهم، فهذا السجل لا يصلح لتصفية أموال حقيقية قبل ربط حسابات وقاعدة بيانات. */
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import path from 'node:path';
import vm from 'node:vm';
import { loadAll, put, txn } from '../store/store.mjs';
import { limiter, identity, secretSchema } from '../lib.mjs';
import { emptyWallet, balance } from '../wallet/wallet.mjs';
const purchaseSchema = z.object({ secret:secretSchema, mapCode:z.string().regex(/^[A-Za-z0-9]{3,16}$/), itemId:z.string().min(1).max(16), nonce:z.string().max(16).optional() });
const allow = limiter(120);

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
export async function ugc(req, res, url) {
  const send = body => res.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' }).end(JSON.stringify(body));
  const fail = message => send({ ok:false, message });
  if (!allow(req)) return fail('طلبات كثيرة، انتظر دقيقة');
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
  const id_ = secretSchema.safeParse(b.secret).success ? identity(b.secret) : null, player = id_ && id_.code;
  const code = String(b.mapCode || b.code || '').toUpperCase(), starter = Object.hasOwn(STARTERS, code), map = starter ? STARTERS[code] : Object.hasOwn(db.maps, code) ? db.maps[code] : null;
  if (what === 'earnings') {
    if (!player) return fail('هوية اللاعب ناقصة');
    const mine = db.ledger.filter(x => x.creatorId === player);
    return send({ ok:true, sales:mine.length, gold:mine.filter(x => x.cur === 'gold').reduce((a, x) => a + x.creatorShare, 0), gems:mine.filter(x => x.cur === 'gems').reduce((a, x) => a + x.creatorShare, 0) });
  }
  if (what === 'maps') {
    const m = clean(b.map); if (!player || !m) return fail('الماب غير صالح');
    if (starter || map && (map.creatorId !== player || map.creatorKey && map.creatorKey !== id_.key)) return fail('هذا الماب ليس لك');
    if (!map && (Object.keys(db.maps).length >= 2000 || Object.values(db.maps).filter(x => x.creatorId === player).length >= 20)) return fail('وصلت الحد الأقصى للمابات');
    const id = map ? code : randomBytes(4).toString('hex').toUpperCase();
    db.maps[id] = Object.assign({ plays:0, likes:[] }, map, m, { code:id, creatorId:player, creatorKey:id_.key, updatedAt:new Date().toISOString() });
    save(); put('maps', id, db.maps[id]); return send({ ok:true, code:id });
  }
  if (!map) return fail('الكود غير موجود');
  if (what === 'play') { map.plays++; save(); if (!starter) put('maps', code, map); return send({ ok:true }); }
  if (what === 'like') { if (player && !map.likes.includes(player)) { map.likes.push(player); save(); if (!starter) put('maps', code, map); } return send({ ok:true, likes:map.likes.length }); }
  if (what === 'purchase') {
    if (!purchaseSchema.safeParse(b).success) return fail('طلب غير صالح');
    const item = map.objects.map(o => o.paidItem).find(p => p && p.id === b.itemId);
    if (!item) return fail('العنصر غير موجود في هذا الماب');
    if (id_.key === map.creatorKey || player === map.creatorId) return fail('هذا مابك أنت');
    const nonce = text(b.nonce, 16);
    // المرة الواحدة تُحسب مرة، والمتكرر يُحسب لكل nonce (إعادة الإرسال لا تُكرر الخصم)
    const ledgerKey = [code, item.id, id_.key.slice(0, 24), item.repeat ? nonce || 'x' : 'once'].join('_').replace(/[^\w-]/g, '-');
    const cur = item.cur;
    try {
      const out = await txn(async t => {
        const old = await t.get('ledger', ledgerKey);
        const buyer = await t.get('wallets', id_.key) || emptyWallet();
        if (old) return { entry:old, repeated:true, wallet:balance(buyer) };
        const creator = map.creatorKey ? await t.get('wallets', map.creatorKey) || emptyWallet() : null;
        const platform = await t.get('wallets', 'platform_de3') || emptyWallet();
        // الرصيد الموثّق يُصرف أولاً، ومنه وحده تنضاف أرباح حقيقية. الباقي من عملة الجهاز ويُسجَّل فقط
        const fromWallet = Math.min(buyer[cur], item.price), s = splitUgcRevenue(item.price), v = splitUgcRevenue(fromWallet);
        const entry = { key:ledgerKey, nonce, at:new Date().toISOString(), mapCode:code, itemId:item.id, buyerId:player, creatorId:map.creatorId, cur,
          amount:s.totalAmount, platformFee:s.platformFee, creatorShare:s.creatorShare, fromWallet, verifiedShare:creator ? v.creatorShare : 0 };
        t.set('ledger', ledgerKey, entry);
        if (fromWallet) {
          buyer[cur] -= fromWallet; t.set('wallets', id_.key, buyer);
          if (creator) { creator[cur] += v.creatorShare; t.set('wallets', map.creatorKey, creator); }
          platform[cur] += v.platformFee; t.set('wallets', 'platform_de3', platform);
        }
        return { entry, repeated:false, wallet:balance(buyer) };
      });
      const e = out.entry;
      if (!out.repeated) { db.ledger.push(e); if (db.ledger.length > 20000) db.ledger.shift(); save(); }
      return send({ ok:true, grantedItem:item, cur:e.cur, amount:out.repeated ? 0 : e.amount, fromWallet:out.repeated ? 0 : e.fromWallet, wallet:out.wallet, platformFee:e.platformFee, creatorShare:e.creatorShare });
    } catch (e) { return fail('تعذر إتمام الشراء، ما انخصم شي. حاول مرة ثانية'); }
  }
  return fail('طلب غير معروف');
}
