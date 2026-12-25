/* متجر Gumroad: ثلاثة منتجات وتفعيل الأكواد من جهة الخادم */
window.SR = window.SR || {};
(() => {
const P = SR.PRODUCTS = [
  { id:'gold20k', name:'ذهب 20000', price:'$10', url:'https://dyfall6.gumroad.com/l/bmxprll', icon:'💰', color:'#ffb52e' },
  { id:'skins', name:'حزمة سكنات', price:'$2', url:'https://dyfall6.gumroad.com/l/tjwtg', icon:'🎨', color:'#f28ab2' },
  { id:'gems', name:'مجوهرات', price:'$6', url:'https://dyfall6.gumroad.com/l/crfue', icon:'💎', color:'#7fd0e8' }
];
let busy = false;
function apply(reward) {
  const s = SR.game.save, got = [];
  const num = v => Number.isInteger(v) && v > 0 && v <= 1e7 ? v : 0;
  if (num(reward.gold)) { s.coins += reward.gold; got.push(`${reward.gold} ذهب`); }
  if (num(reward.gems)) { s.gems += reward.gems; got.push(`${reward.gems} جوهرة`); }
  if (reward.allSkins === true) { s.skinPack = true; SR.ITEMS.forEach(i => { if (i.cat === 'body' && !s.owned.includes(i.id)) s.owned.push(i.id); }); got.push('كل السكنات والأزياء'); }
  SR.game.persist();
  return got.join(' و');
}
SR.redeem = async (id, code) => {
  if (busy) return { ok:false, message:'انتظر انتهاء الطلب السابق' };
  if (!P.some(p => p.id === id)) return { ok:false, message:'منتج غير معروف' };
  code = String(code || '').trim();
  if (!/^[A-Za-z0-9-]{8,80}$/.test(code)) return { ok:false, message:'أدخل كود الترخيص كما وصلك في الإيصال' };
  const url = SR.REDEEM_URL;
  if (!/^https:/.test(url) && (location.protocol === 'file:' || location.hostname.endsWith('github.io')))
    return { ok:false, message:'خادم التفعيل غير مربوط بعد. احتفظ بالكود وتواصل مع الدعم' };
  busy = true;
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ product:id, code }), signal:ctrl.signal });
    const data = await res.json();
    if (!data || data.ok !== true || !data.reward) return { ok:false, message:(data && data.error) || 'تعذر التفعيل' };
    return { ok:true, message:'✔ تمت الإضافة: ' + apply(data.reward) };
  } catch (e) {
    return { ok:false, message:'تعذر الاتصال بخادم التفعيل، حاول لاحقاً' };
  } finally { clearTimeout(timer); busy = false; }
};
})();
