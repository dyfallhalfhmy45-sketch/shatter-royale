/* المحفظة الموثّقة: رصيد يضيفه الخادم فقط (أكواد مفعّلة + أرباح تصميم). POST /api/wallet و /api/wallet/spend (DE3) */
import { z } from 'zod';
import { txn } from '../store/store.mjs';
import { send, readJson, limiter, identity, secretSchema } from '../lib.mjs';

export const emptyWallet = () => ({ gold:0, gems:0, nonces:[] });
export const balance = w => ({ gold:w?.gold || 0, gems:w?.gems || 0 });
const allow = limiter(60);
const readSchema = z.object({ secret:secretSchema }).strict();
const spendSchema = z.object({ secret:secretSchema, cur:z.enum(['gold','gems']), amount:z.number().int().positive().max(1000000), nonce:z.string().regex(/^[\w-]{6,40}$/) }).strict();

export async function wallet(req, res, url) {
  if (req.method !== 'POST') return send(res, { ok:false, message:'طلب غير مدعوم' }, 405);
  if (!allow(req)) return send(res, { ok:false, message:'طلبات كثيرة، انتظر دقيقة' }, 429);
  const spend = url.pathname === '/api/wallet/spend';
  const parsed = (spend ? spendSchema : readSchema).safeParse(await readJson(req));
  if (!parsed.success) return send(res, { ok:false, message:'طلب غير صالح' }, 400);
  const d = parsed.data, { key } = identity(d.secret);
  try {
    const out = await txn(async t => {
      const w = await t.get('wallets', key) || emptyWallet();
      if (!spend || w.nonces.includes(d.nonce)) return { ok:true, wallet:balance(w) };   // إعادة الإرسال لا تخصم مرتين
      if (w[d.cur] < d.amount) return { ok:false, message:'الرصيد الموثّق ما يكفي', wallet:balance(w) };
      w[d.cur] -= d.amount; w.nonces = [...w.nonces, d.nonce].slice(-50);
      t.set('wallets', key, w);
      return { ok:true, wallet:balance(w) };
    });
    return send(res, out);
  } catch (e) { return send(res, { ok:false, message:'تعذر الوصول للرصيد، حاول لاحقاً' }, 503); }
}
