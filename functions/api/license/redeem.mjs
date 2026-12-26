/* POST /api/license/redeem  { productId, licenseKey, secret, playerId? }  (DE3)
   GUMROAD_PRODUCT_MAP = {"gems10":{"id":"product_id","gems":10}, "gold10k":{"id":"...","gold":10000}} أو المتغيرات القديمة PID_* */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { txn, status } from '../store/store.mjs';
import { send, readJson, limiter, identity, secretSchema } from '../lib.mjs';
import { emptyWallet, balance } from '../wallet/wallet.mjs';

const DEFAULTS = { gold10k:{ env:'PID_GOLD10K', gold:10000 }, gold20k:{ env:'PID_GOLD20K', gold:20000 }, gems10:{ env:'PID_GEMS10', gems:10 }, gems50:{ env:'PID_GEMS50', gems:50 } };
function product(name) {
  let map = {};
  try { map = JSON.parse(process.env.GUMROAD_PRODUCT_MAP || '{}'); } catch (e) { console.error('GUMROAD_PRODUCT_MAP ليس JSON صالحاً'); }
  const base = DEFAULTS[name], custom = typeof map[name] === 'string' ? { id:map[name] } : map[name] || {};
  const id = custom.id || process.env[base.env];
  return id ? { id, gold:custom.gold ?? base.gold ?? 0, gems:custom.gems ?? base.gems ?? 0 } : null;
}
const schema = z.object({ productId:z.enum(Object.keys(DEFAULTS)), licenseKey:z.string().trim().regex(/^[A-Za-z0-9-]{8,80}$/), secret:secretSchema, playerId:z.string().regex(/^[0-9A-F]{8}$/).optional() }).strict();
const allow = limiter(10);
const gumroad = async (id, key, increment) => {
  const r = await fetch((process.env.GUMROAD_BASE || 'https://api.gumroad.com') + '/v2/licenses/verify', { method:'POST', signal:AbortSignal.timeout(10000),
    body:new URLSearchParams({ product_id:id, license_key:key, increment_uses_count:String(increment) }) });
  return r.json();
};
export async function redeem(req, res) {
  const fail = (message, code = 200) => send(res, { ok:false, message, error:message }, code);
  if (req.method !== 'POST') return fail('طلب غير مدعوم', 405);
  if (!allow(req)) return fail('محاولات كثيرة، انتظر دقيقة', 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail('الكود غير صالح');
  const { productId, licenseKey, secret, playerId } = parsed.data, me = identity(secret);
  if (playerId && playerId !== me.code) return fail('هوية اللاعب لا تطابق');
  const item = product(productId);
  if (!item) return fail('هذا المنتج غير مُعدّ في الخادم بعد. تواصل مع الدعم');
  // بدون تخزين دائم يضيع الرصيد مع إعادة التشغيل، فلا نستهلك الكود
  if (!status.firestore && process.env.REDEEM_ALLOW_LOCAL !== '1') return fail('التفعيل متوقف: التخزين الدائم غير مُعدّ. كودك لم يُستهلك');
  const keyId = createHash('sha256').update(item.id + ':' + licenseKey.toUpperCase()).digest('hex');
  const replay = async (t, used) => used.owner === me.key
    ? { ok:true, already:true, reward:{}, wallet:balance(await t.get('wallets', me.key)) }
    : { ok:false, message:'هذا الكود استُخدم من قبل', error:'هذا الكود استُخدم من قبل' };
  try {
    const before = await txn(async t => { const used = await t.get('usedKeys', keyId); return used && replay(t, used); });
    if (before) return send(res, before);
    let data;
    try { data = await gumroad(item.id, licenseKey, false); } catch (e) { return fail('تعذر الاتصال بـ Gumroad، كودك لم يُستهلك'); }
    if (!data || data.success !== true || !data.purchase) return fail('الكود غير صحيح أو لا يخص هذا المنتج');
    const p = data.purchase;
    if (p.refunded || p.chargebacked || (p.disputed && !p.dispute_won)) return fail('هذه العملية مستردة أو متنازع عليها');
    if (data.uses > 0) return fail('هذا الكود استُخدم من قبل');
    const out = await txn(async t => {
      const used = await t.get('usedKeys', keyId);
      if (used) return replay(t, used);
      const w = await t.get('wallets', me.key) || emptyWallet();
      w.gold += item.gold; w.gems += item.gems;
      t.set('usedKeys', keyId, { owner:me.key, code:me.code, productId, at:new Date().toISOString() });
      t.set('wallets', me.key, w);
      return { ok:true, reward:{ gold:item.gold, gems:item.gems }, wallet:balance(w) };
    });
    // عدّاد Gumroad للعلم فقط: مصدر الحقيقة هو سجل usedKeys
    if (out.ok && !out.already) gumroad(item.id, licenseKey, true).catch(() => {});
    return send(res, out);
  } catch (e) { return fail('تعذر الحفظ، حاول مرة ثانية. لو خصم الكود تواصل مع الدعم', 503); }
}
