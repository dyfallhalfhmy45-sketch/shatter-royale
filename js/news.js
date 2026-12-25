/* إعلان مميز عند نزول سلاح أو شنطة جديدة (مرة واحدة لكل إصدار) */
(() => {
const G = SR.game;
const css = document.createElement('style');
css.textContent = `
#news{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,10,4,.78);overflow:hidden;animation:nfade .3s}
#news .rays{position:absolute;width:220vmax;height:220vmax;left:calc(50% - 110vmax);top:calc(50% - 110vmax);background:repeating-conic-gradient(rgba(255,210,63,.2) 0 9deg,transparent 9deg 18deg);animation:nspin 24s linear infinite}
#news .box{position:relative;width:min(700px,94vw);max-height:94vh;overflow:auto;text-align:center;padding:16px;background:#d9b98a repeating-linear-gradient(90deg,transparent 0 9px,rgba(120,80,40,.12) 9px 11px);border:4px solid #2b1a10;border-radius:14px;box-shadow:0 0 50px #ffd23f;animation:npop .55s cubic-bezier(.2,1.6,.4,1)}
#news h2{font-size:30px;color:#c0262d;text-shadow:2px 2px 0 #fff3b0;margin:2px 0 10px;animation:npulse 1.2s ease-in-out infinite}
#news .cards{display:flex;gap:10px;justify-content:center}
#news .card1{flex:1;max-width:220px;background:#fff8e6;border:3px solid #2b1a10;border-radius:10px;padding:8px}
#news img{width:100%;max-height:30vh;object-fit:contain;animation:nfloat 2s ease-in-out infinite}
#news b{display:block;font-size:16px}#news small{display:block}
#news button{margin:10px 4px 0;padding:10px 22px;font:800 16px inherit;background:#ffd23f;border:3px solid #2b1a10;border-radius:10px;cursor:pointer}
@keyframes nfade{from{opacity:0}}@keyframes npop{from{transform:scale(.2) rotate(-8deg)}}@keyframes nspin{to{transform:rotate(360deg)}}
@keyframes npulse{50%{transform:scale(1.08)}}@keyframes nfloat{50%{transform:translateY(-6px) scale(1.04)}}`;
document.head.appendChild(css);
const key = () => SR.newWeapons.count + ':' + SR.newBags.count + ':' + SR.carState().count;
const close = () => { const el = document.getElementById('news'); if (el) el.remove(); G.save.seenNews = key(); G.persist(); };
function carCard() {
  const c = SR.carState();
  if (!c.count) return `<div class="card1"><img alt="" style="filter:brightness(0) opacity(.8)" src="${SR.thumb('C:1')}"><small>❓ سر كبير</small><b>السيارات قادمة!</b><small>يا ترى كيف بيكون شكلها؟<br>تنكشف بعد ${c.daysLeft} يوم</small></div>`;
  return `<div class="card1"><img alt="" src="${SR.thumb('C:' + c.latest)}"><small>🚗 سيارة جديدة</small><b>${SR.CARS[c.latest].name}</b><small>دوّر عليها في الخريطة</small></div>`;
}
function show(force) {
  if (document.getElementById('news') || (force !== true && G.save.seenNews === key()) || G.state !== 'lobby') return;
  const w = SR.newWeapons.latest, bag = SR.newBags.latest;
  const el = document.createElement('div'); el.id = 'news';
  el.innerHTML = `<div class="rays"></div><div class="box"><h2>🎉 نزل الجديد! 🎉</h2><div class="cards">
    <div class="card1"><img alt="" src="${SR.thumb('W:' + w.id)}"><small>🔫 سلاح جديد</small><b>${w.name}</b><small>تلقاه على الأرض في المباراة</small></div>
    <div class="card1"><img alt="" src="${SR.thumb(bag.id)}"><small>🎒 شنطة جديدة</small><b>${bag.name}</b><small>في المتجر الآن</small></div>${carCard()}</div>
    <p>الإصدار القادم بعد ${SR.newWeapons.daysLeft || SR.newBags.daysLeft} يوم</p>
    <button data-news="shop">🛍 شوف الشنطة</button><button data-news="ok">يلا نلعب</button></div>`;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-news]'); if (!b) return;
    SR.audio.unlock(); SR.audio.sfx('pickup'); close();
    if (b.dataset.news === 'shop') SR.ui.openItem(bag.id);
  });
  document.body.appendChild(el);
}
SR.news = { show, close };
setTimeout(show, 700);
})();
