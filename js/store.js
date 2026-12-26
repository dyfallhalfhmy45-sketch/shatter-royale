/* متجر Gumroad (DE3): عدّل الأسعار المعروضة من هنا فقط */
window.SR = window.SR || {};
(() => {
const GUMROAD_PRODUCTS = SR.GUMROAD_PRODUCTS = {
  gold10k: { name:'10000 ذهب', price:'$2.99', url:'https://dyfall6.gumroad.com/l/ncwtfz', icon:'🪙', color:'#ffb52e', reward:{ gold:10000 } },
  gold20k: { name:'20000 ذهب', price:'$6',    url:'https://dyfall6.gumroad.com/l/bmxprll', icon:'💰', color:'#ff8c42', reward:{ gold:20000 } },
  gems10:  { name:'10 جواهر',  price:'$1.10', url:'https://dyfall6.gumroad.com/l/kurety', icon:'💎', color:'#7fd0e8', reward:{ gems:10 } },
  gems50:  { name:'50 جوهرة',  price:'$3',    url:'https://dyfall6.gumroad.com/l/crfue',  icon:'💠', color:'#a78bfa', reward:{ gems:50 } }
};
SR.PRODUCTS = Object.entries(GUMROAD_PRODUCTS).map(([id, p]) => Object.assign({ id }, p));
const SOON = 'التحقق التلقائي من مفاتيح الترخيص/الإيصالات يحتاج ربط خادم التحقق (قريباً). احتفظ بمفتاحك وتواصل مع الدعم';

/* دالة الربط مع الخادم: تعمل فور وضع رابطه في SR.REDEEM_URL (js/config.js) */
async function verifyReceiptViaServer(product, code, endpoint = SR.REDEEM_URL) {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(endpoint, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ product, code }), signal:ctrl.signal });
    return await res.json();
  } finally { clearTimeout(timer); }
}
SR.verifyReceiptViaServer = verifyReceiptViaServer;
const hash = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), b => b.toString(16).padStart(2, '0')).join('');
let busy = false;
SR.redeem = async (id, code) => {
  if (busy) return { ok:false, message:'انتظر انتهاء الطلب السابق' };
  if (!GUMROAD_PRODUCTS[id]) return { ok:false, message:'منتج غير معروف' };
  code = String(code || '').trim();
  if (!/^[A-Za-z0-9-]{8,80}$/.test(code)) return { ok:false, message:'أدخل مفتاح الترخيص كما وصلك في الإيصال' };
  if (!SR.REDEEM_URL) return { ok:false, message:SOON };
  busy = true;
  try {
    const s = SR.game.save, key = crypto.subtle ? await hash(code.toUpperCase()) : code.toUpperCase();
    s.usedKeys = s.usedKeys || [];
    if (s.usedKeys.includes(key)) return { ok:false, message:'هذا المفتاح استُخدم من قبل' };
    const data = await verifyReceiptViaServer(id, code);
    if (!data || data.ok !== true || !data.reward) return { ok:false, message:(data && data.error) || 'تعذر التفعيل' };
    const got = [], num = v => Number.isInteger(v) && v > 0 && v <= 1e7;
    if (num(data.reward.gold)) { s.coins += data.reward.gold; got.push(`${data.reward.gold} ذهب`); }
    if (num(data.reward.gems)) { s.gems += data.reward.gems; got.push(`${data.reward.gems} جوهرة`); }
    s.usedKeys.push(key); SR.game.persist();
    return { ok:true, message:'✔ تمت الإضافة: ' + got.join(' و') };
  } catch (e) {
    return { ok:false, message:'تعذر الاتصال بخادم التحقق، حاول لاحقاً' };
  } finally { busy = false; }
};
})();
