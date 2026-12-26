/* Cloudflare Pages Function / server.mjs:  POST /api/gumroad/redeem   (DE3)
   متغيرات البيئة: PID_GOLD10K, PID_GOLD20K, PID_GEMS10, PID_GEMS50, ALLOWED_ORIGIN (اختياري) */
const PRODUCTS = {
  gold10k: { env:'PID_GOLD10K', reward:() => ({ gold:10000 }) },
  gold20k: { env:'PID_GOLD20K', reward:() => ({ gold:20000 }) },
  gems10:  { env:'PID_GEMS10',  reward:() => ({ gems:10 }) },
  gems50:  { env:'PID_GEMS50',  reward:() => ({ gems:50 }) }
};
const headers = env => Object.assign({ 'Content-Type':'application/json', 'Cache-Control':'no-store' },
  env.ALLOWED_ORIGIN ? { 'Access-Control-Allow-Origin':env.ALLOWED_ORIGIN, 'Access-Control-Allow-Headers':'Content-Type', 'Access-Control-Allow-Methods':'POST, OPTIONS' } : {});
/* الرفض يرجع 200 مع ok:false حتى لا يسجل المتصفح خطأ شبكة */
const reply = (env, body) => new Response(JSON.stringify(body), { status:200, headers:headers(env) });

export const onRequestOptions = ({ env }) => new Response(null, { status:204, headers:headers(env) });

export async function onRequestPost({ request, env }) {
  const fail = error => reply(env, { ok:false, error });
  let body;
  try { body = await request.json(); } catch (e) { return fail('طلب غير صالح'); }
  const product = body && Object.prototype.hasOwnProperty.call(PRODUCTS, body.product) ? PRODUCTS[body.product] : null;
  const code = body && typeof body.code === 'string' ? body.code.trim() : '';
  if (!product || !/^[A-Za-z0-9-]{8,80}$/.test(code)) return fail('الكود غير صالح');
  const id = env[product.env], reward = product.reward(env);
  // نتأكد من الإعداد قبل استهلاك الكود
  if (!id || !reward) return fail('هذا المنتج غير مُعدّ في الخادم بعد. تواصل مع الدعم');
  let data;
  try {
    const res = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method:'POST',
      body:new URLSearchParams({ product_id:id, license_key:code, increment_uses_count:'true' })
    });
    data = await res.json();
  } catch (e) { return fail('تعذر الاتصال بـ Gumroad، حاول لاحقاً'); }
  if (!data || data.success !== true || !data.purchase) return fail('الكود غير صحيح أو لا يخص هذا المنتج');
  const p = data.purchase;
  if (p.refunded || p.chargebacked || (p.disputed && !p.dispute_won)) return fail('هذه العملية مستردة أو متنازع عليها');
  // عدّاد Gumroad يزيد مع كل تحقق: أول استخدام فقط هو المقبول
  if (data.uses !== 1) return fail('هذا الكود استُخدم من قبل');
  return reply(env, { ok:true, reward });
}
