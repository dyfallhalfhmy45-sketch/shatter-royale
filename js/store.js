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
const SOON = 'تفعيل الأكواد يحتاج فتح اللعبة من رابط الخادم. احتفظ بمفتاحك';

let busy = false;
SR.redeem = async (id, code) => {
  if (busy) return { ok:false, message:'انتظر انتهاء الطلب السابق' };
  if (!GUMROAD_PRODUCTS[id]) return { ok:false, message:'منتج غير معروف' };
  code = String(code || '').trim();
  if (!/^[A-Za-z0-9-]{8,80}$/.test(code)) return { ok:false, message:'أدخل مفتاح الترخيص كما وصلك في الإيصال' };
  if (!SR.REDEEM_URL || location.protocol === 'file:' || location.hostname.endsWith('github.io')) return { ok:false, message:SOON };
  busy = true;
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(SR.REDEEM_URL, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ productId:id, licenseKey:code, secret:SR.game.save.secret }), signal:ctrl.signal });
    const data = await res.json();
    if (!data.ok) return { ok:false, message:data.message || 'تعذر التفعيل' };
    SR.wallet.set(data.wallet);
    if (data.already) return { ok:true, message:'✔ هذا الكود مفعّل على حسابك من قبل' };
    const got = [data.reward.gold && `${data.reward.gold} ذهب`, data.reward.gems && `${data.reward.gems} جوهرة`].filter(Boolean);
    return { ok:true, message:'✔ تمت الإضافة: ' + got.join(' و') };
  } catch (e) { return { ok:false, message:'تعذر الاتصال بخادم التحقق. أعد المحاولة بنفس الكود' }; }
  finally { busy = false; clearTimeout(timer); }
};
})();
