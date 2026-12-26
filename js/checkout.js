/* خانة الشراء: الاسم، النوع، السعر، العمولة، وتأكيد واضح (DE3) */
(() => {
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const css = document.createElement('style');
css.textContent = `#checkout{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(20,10,4,.65);direction:rtl;padding:10px}
#checkout>div{position:relative;width:min(380px,94vw);max-height:92vh;overflow:auto;background:#f4e9cf;color:#2b1a10;border:4px solid #2b1a10;border-radius:16px;padding:16px;text-align:center}
#checkout dl{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;text-align:right;margin:10px 0;font-size:14px}#checkout dt{font-weight:900}
#checkout .price{font-size:26px;font-weight:900}#checkout small{display:block;margin:6px 0}
#checkout button{font:800 15px inherit;padding:10px 20px;border:3px solid #2b1a10;border-radius:10px;cursor:pointer;background:#fff8e6;color:#2b1a10}
#checkout button.ok{background:#ffd23f}#checkout .x{position:absolute;top:6px;left:6px;padding:2px 10px}`;
document.head.appendChild(css);
SR.checkout = ({ title, kind, price, desc = '', note = '', fee = null, ok = 'تأكيد الشراء' }) => new Promise(resolve => {
  const old = document.getElementById('checkout'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'checkout';
  el.innerHTML = `<div role="dialog" aria-modal="true"><button class="x" data-v="0" aria-label="إغلاق">✖</button><h3>${esc(title)}</h3>
    <dl><dt>النوع</dt><dd>${esc(kind)}</dd><dt>السعر</dt><dd class="price">${esc(price)}</dd>${desc ? `<dt>الوصف</dt><dd>${esc(desc)}</dd>` : ''}${fee ? `<dt>العمولة</dt><dd>المنصة 1% = ${fee.platformFee} • للمصمم ${fee.creatorShare}</dd>` : ''}</dl>
    <small>${esc(note)}</small><button class="ok" data-v="1">${esc(ok)}</button> <button data-v="0">إلغاء</button></div>`;
  el.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); resolve(!!b && b.dataset.v === '1'); });
  document.body.appendChild(el);
});
})();
