/* اللوبي (تبويبات بدون نوافذ منبثقة) وشاشات المباراة، ثم التحكم */
(() => {
const G = SR.game;
if (!G.renderer) return;
const $ = id => document.getElementById(id);
const screen = $('screen'), lobby = $('lobby');
const EMAIL = 'dyfallhalfhmy45@gmail.com';
const RANKS = ['ورق خفيف','ورق مقوّى','كرتون مموّج','كرتون مضغوط','كرتون مدرّع','كرتون فولاذي'];
const LORE = [
  [0, 'في ليلة هادئة سقط «مقص الخريطة» العظيم من مكتب الصانع على مدينة الكرتون.'],
  [1, 'بدأت الأطراف تنطوي. قال شيوخ الحارة: من يملك الدبابيس يملك الأرض.'],
  [3, 'في مصنع الورق المطوي اكتُشف أن المقص يتغيّر مع كل شهر.'],
  [6, 'طيّارو المطار الورقي شاهدوا يداً عملاقة تطوي الأفق.'],
  [10, 'السر في قمة برج الدبابيس: آخر صامد هو من يعيد فرد الخريطة.']
];
const MODES = [['solo','فردي'], ['squad','فرق'], ['train','تدريب']];
const TABS = [['play','اللعب'], ['team','الأصدقاء'], ['workshop','الورشة'], ['board','التصنيف'], ['pass','الباتل باس'], ['locker','الخزانة'], ['store','المتجر'], ['arsenal','الأسلحة'], ['maps','الخرائط'], ['modes','الأطوار'], ['season','المهام'], ['ranks','الرتب']];
const PLAYS = [['bots','ضد البوتات'], ['10','أونلاين 10'], ['100','أونلاين 100']];
const TIER_XP = 150, PREMIUM = 150;
let waiting = null, passTier = 1;
const btn = (act, text, cls = '', id = '') => `<button class="btn ${cls}" data-act="${act}" data-id="${id}">${text}</button>`;
const level = () => Math.floor(G.save.xp / 200);
const rank = () => RANKS[Math.min(RANKS.length - 1, Math.floor(level() / 5))];
const money = i => (i.cur === 'gems' ? '💎 ' : '🪙 ') + SR.priceOf(i);
let tab = 'play', cat = 'body', selected = null, product = 'gold10k', redeemMsg = '', chatOpen = window.innerWidth > 800, overlay = '';

function topbar() {
  return `<header class="top"><nav>${TABS.map(([k, v]) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="tab" data-id="${k}">${v}</button>`).join('')}</nav>
  <div class="wallet glass"><span>🪙 ${G.save.coins.toLocaleString('en')}</span><span>💎 ${G.save.gems.toLocaleString('en')} <button class="plus" data-act="tab" data-id="store" aria-label="شحن">+</button></span>
  <span>مستوى ${level() + 1} • ${rank()}</span><button class="plus gear" data-act="tab" data-id="settings" aria-label="الإعدادات">⚙</button></div></header>`;
}
function seasonCard() {
  const S = SR.SEASONS[SR.seasonIndex(G.save.settings.season)];
  return `<div class="glass card2"><small>الموسم الحالي</small><b>${S.name}</b><small>يتجدد بعد <span data-timer="month">${SR.fmt(SR.monthLeft())}</span></small>
  <div class="xp"><i style="width:${(G.save.xp % 200) / 2}%"></i></div><small>مستوى ${level() + 1} • ${G.save.xp % 200}/200</small></div>`;
}
function chat() {
  if (!chatOpen) return `<button class="glass chatmin" data-act="chat">💬 الشات</button>`;
  return `<div class="glass chat"><div class="chead">${[['all','عام'], ['team','الفريق']].map(([k, v]) => `<button class="mini ${SR.chat.tab() === k ? 'on' : ''}" data-act="chattab" data-id="${k}">${v}</button>`).join('')}<small id="netBadge">${SR.chat.badge()}</small><button class="mini" data-act="chat">—</button></div>
  <div id="log"></div><form id="chatForm"><input type="text" id="chatIn" maxlength="120" placeholder="اكتب رسالة" autocomplete="off"><button class="mini">إرسال</button></form></div>`;
}
const fillLog = () => SR.chat.fill();
const COOPS = [['solo','🏆 كلاسيك'], ['loot','🪂 بحث'], ['coop','🛡 تعاوني']];
function partyBox() {
  const p = SR.social?.party(); if (!p) return '';
  const me = SR.social.iAmReady(), lead = SR.social.leader();
  return `<div class="glass card2"><small>فريقك ${p.members.length}/10</small><small>${p.members.map(x => `<bdi>${x.code === p.leader ? '👑' : x.ready ? '✅' : '⏳'} ${x.name.replace(/[<>&]/g, '')}</bdi>`).join(' • ')}</small>${lead ? '' : `<button class="mini ${me ? 'on' : ''}" data-act="ready">${me ? '✅ جاهز' : 'اضغط: أنا جاهز'}</button>`}</div>`;
}
function mapPic(id) { return `<canvas class="mappic" data-map="${id}" width="200" height="120"></canvas>`; }
function playSide() {
  const s = G.save.settings, M = SR.MODES[s.mode] || SR.MODES.solo, map = s.map === 'random' ? null : SR.getMap(+s.map);
  const offers = SR.offers(), offer = offers[Math.floor(Date.now() / 7000) % offers.length];
  const online = s.play !== 'bots';
  return `<aside class="left">${seasonCard()}${chat()}</aside>
  <aside class="right"><div class="glass card2"><div class="modes">${[['solo','فردي'],['duo','ثنائي'],['squad','فريق']].map(([k, v]) => `<button class="mini ${G.save.settings.team === k ? 'on' : ''}" data-act="teamsize" data-id="${k}">${v}</button>`).join('')}</div>
    <div class="modes">${PLAYS.map(([k, v]) => `<button class="mini ${s.play === k ? 'on' : ''}" data-act="play" data-id="${k}">${v}</button>`).join('')}</div>
    ${online ? `<input type="text" id="nick" maxlength="16" placeholder="اسمك في اللعبة"><div class="modes">${COOPS.map(([k, v]) => `<button class="mini ${(s.onlineMode || 'solo') === k ? 'on' : ''}" data-act="onmode" data-id="${k}">${v}</button>`).join('')}</div><small>${s.onlineMode === 'coop' ? 'لاعبون حقيقيون معاً ضد موجات بوتات' : 'لاعبون حقيقيون، وبوتان كحد أقصى'}</small>`
      : `<button class="mini pickrow" data-act="tab" data-id="modes">${M.icon} الطور: ${M.name} ▸</button>`}
    ${online ? '' : `<button class="mini pickrow" data-act="tab" data-id="maps">🗺 ${map ? map.name : 'خريطة عشوائية'} ▸</button>${map ? mapPic(map.id) : ''}`}</div>
    ${partyBox()}
    <button class="glass codebtn" data-act="tab" data-id="maps">🗓 ${(r => `${r.name} • الجاي بعد <span data-timer="season60">${SR.fmt(r.left)}</span>`)(SR.rotation())}</button>
    <button class="glass codebtn" data-act="cars">${(c => c.count ? `🚗 ${SR.CARS[c.latest].name}${c.daysLeft ? ` • سيارة جديدة بعد ${c.daysLeft} يوم` : ''}` : `❓🚗 السيارات قادمة بعد ${c.daysLeft} يوم`)(SR.carState())}</button>
    <button class="glass codebtn" data-act="tab" data-id="arsenal">🆕 ${SR.newWeapons.latest.name}${SR.newWeapons.daysLeft ? ` • التالي بعد ${SR.newWeapons.daysLeft} يوم` : ''}</button>
    <button class="glass codebtn" data-act="codego">🎟 إدخال كود الشراء</button>
    <button class="glass codebtn" data-act="help">📖 دليل اللعب</button>
    <button class="play" data-act="start">${waiting ? 'إلغاء البحث' : 'العب الآن'}</button>
    <p class="glass net" id="netMsg" ${netMsg ? '' : 'hidden'}></p></aside>
  <button class="offer glass" data-act="offer" data-id="${offer.id}" style="border-color:${SR.RARITY[offer.rarity].color}"><small>عرض −25%</small><b>${offer.name}</b><span><s>${offer.price}</s> ${money(offer)}</span></button>`;
}
function itemCard(i) {
  const own = G.save.owned.includes(i.id), on = G.save.equip[i.cat] === i.id, r = SR.RARITY[i.rarity];
  return `<button class="tile ${selected === i.id ? 'on' : ''}" data-act="pick" data-id="${i.id}" style="--r:${r.color}"><img alt="" data-thumb="${i.id}"><b>${i.name}</b><small>${r.name}</small><span>${on ? '✔ مُجهّز' : own ? 'مملوك' : i.cur === 'pass' ? '🎫 باتل باس' : '🔒 ' + money(i)}</span></button>`;
}
function detail() {
  const i = SR.item(selected); if (!i) return '';
  const own = G.save.owned.includes(i.id), on = G.save.equip[i.cat] === i.id, have = G.save[i.cur === 'gems' ? 'gems' : 'coins'];
  return `<div class="glass detail" style="--r:${SR.RARITY[i.rarity].color}"><b>${i.name}</b><small>${SR.RARITY[i.rarity].name}</small>
  ${own ? btn('equip', on ? 'مُجهّز' : 'تجهيز', on ? '' : 'go2', i.id) : i.cur === 'pass' ? btn('tab', '🎫 من الباتل باس', '', 'pass') : have >= SR.priceOf(i) ? btn('buy', 'شراء الآن ' + money(i), 'go2', i.id) : btn('tab', `ينقصك ${SR.priceOf(i) - have} ${i.cur === 'gems' ? '💎' : '🪙'} — للمتجر`, '', 'store')}</div>`;
}
function codeBox() {
  return `<div class="glass redeem"><b>تفعيل كود الشراء</b><select id="prod">${SR.PRODUCTS.map(p => `<option value="${p.id}" ${p.id === product ? 'selected' : ''}>${p.name}</option>`).join('')}</select>
  <input type="text" id="code" maxlength="80" autocomplete="off" spellcheck="false" placeholder="الصق كود الترخيص">${btn('confirm','تفعيل')}<p id="redeemMsg">${redeemMsg}</p></div>`;
}
let storeCat = 'body', netMsg = '';
function daily() {
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), r = SR.rng(day), pool = SR.ITEMS.filter(i => i.price > 0), out = [];
  while (out.length < 9) { const i = pool[r() * pool.length | 0]; if (!out.includes(i)) out.push(i); }
  return out;
}
/* مكافآت الموسم الشهري: 30 مستوى بمسارين */
const passSeason = () => SR.PASSES[new Date().getMonth()];
function reward(tier, premium) {
  const ids = passSeason().items;
  if (premium) { const at = [1,5,10,14,18,22,25,28,30].indexOf(tier); if (at >= 0) return { item:ids[at] }; return tier % 3 === 0 ? { gems:10 } : { gold:200 + tier * 10 }; }
  if (tier === 15) return { item:ids[9] }; if (tier === 30) return { item:ids[10] };
  return tier % 5 === 0 ? { gems:5 } : { gold:80 + tier * 5 };
}
const passTierNow = () => Math.min(30, 1 + Math.floor(SR.passState().xp / TIER_XP));
function cell(tier, premium) {
  const p = SR.passState(), list = premium ? p.paid : p.free, r = reward(tier, premium);
  const got = list.includes(tier), ready = !got && tier <= passTierNow() && (!premium || p.premium);
  const i = r.item && SR.item(r.item);
  return `<button class="cell ${got ? 'got' : ''} ${ready ? 'ready' : ''} ${passTier === tier ? 'on' : ''}" data-act="tier" data-id="${tier}:${premium ? 1 : 0}" style="--r:${i ? SR.RARITY[i.rarity].color : '#b08d57'}">
    ${i ? `<img alt="" data-thumb="${i.id}">` : `<em>${r.gems ? '💎' : '🪙'}</em><b>${r.gems || r.gold}</b>`}<small>${got ? '✔' : ready ? 'استلم' : tier > passTierNow() || (premium && !p.premium) ? '🔒' : ''}</small></button>`;
}
function claim(tier, premium) {
  const p = SR.passState(), list = premium ? p.paid : p.free;
  if (list.includes(tier) || tier > passTierNow() || (premium && !p.premium)) return false;
  const r = reward(tier, premium);
  if (r.gold) G.save.coins += r.gold; if (r.gems) G.save.gems += r.gems;
  if (r.item && !G.save.owned.includes(r.item)) G.save.owned.push(r.item);
  list.push(tier); return true;
}
function seasonBox() {
  const r = SR.rotation();
  return `<h3>🗓 ماب الموسم (كل 60 يوم)</h3><p>الحالي: <b>${r.name}</b> • الماب القادم «${r.next}» بعد <b data-timer="season60">${SR.fmt(r.left)}</b></p>
    <p><small>${r.synced ? '🟢 التوقيت من الخادم (UTC)' : '🟠 غير متزامن مع الخادم: العد حسب ساعة جهازك'}</small></p>
    <p><small>الأرشيف (مابات انتهى وقتها): ${r.archive.length ? r.archive.map(a => a.name || a).join(' • ') : 'ما فيه للحين، هذا أول موسم'}</small></p>`;
}
const panels = {
  board: () => SR.board.panel(),
  pass: () => {
    const p = SR.passState(), S = passSeason(), t = passTierNow(), tiers = Array.from({ length:30 }, (_, i) => i + 1);
    return `<section class="passbox glass" style="--c:${S.color}"><header><div><small>الموسم ${new Date().getMonth() + 1} من 12 • ينتهي بعد <span data-timer="month">${SR.fmt(SR.monthLeft())}</span></small><h2>الباتل باس: ${S.name}</h2>
      <small>المستوى ${t} من 30 • ${t < 30 ? `${p.xp % TIER_XP}/${TIER_XP} خبرة` : 'مكتمل'}</small></div>
      <div>${p.premium ? '<b>⭐ النخبة مفعّلة</b>' : btn('premium', `تفعيل النخبة 💎 ${PREMIUM}`, 'go2')}${btn('claimall', 'استلم الكل')}</div></header>
      <div class="track" id="track"><div class="col head"><b>المستوى</b><b>مجاني</b><b>النخبة ⭐</b></div>${tiers.map(n => `<div class="col ${n === t ? 'now' : ''}"><b>${n}</b>${cell(n, false)}${cell(n, true)}</div>`).join('')}</div>
      <p>المواسم القادمة: ${[1, 2, 3].map(k => SR.PASSES[(new Date().getMonth() + k) % 12].name).join(' • ')}</p></section>`;
  },
  maps: () => `<section class="panel wide glass"><button class="btn go2" data-act="editor">🛠 صمم مابك + مابات المجتمع</button>
    <h3>مابات خرافية مجانية بالكامل</h3><div class="mapgrid">${SR.STARTER_UGC_MAPS.map((m, i) => `<button class="tile" style="--r:#22d3ee" data-act="playmap" data-id="${m.code}"><em>${['⚔','🧩','🗼'][i]}</em><b>${m.name}</b><small>${SR.STARTER_INFO[m.code]}</small></button>`).join('')}</div>
    <p><small>اللعب مجاني. فيها ميزات اختيارية بعملة اللعبة فقط. للعب مع صديق: من «الأصدقاء» اضغط «ادخل مابه».</small></p><h3>خرائط المعركة</h3><p class="timer">تتجدد تضاريس الخرائط بعد <b data-timer="maps">${SR.fmt(SR.cycle(14).left)}</b></p><div class="mapgrid">
    <button class="tile ${G.save.settings.map === 'random' ? 'on' : ''}" style="--r:#f5b301" data-act="map" data-id="random"><em>🎲</em><b>عشوائية</b></button>
    ${SR.mapList().map(m => `<button class="tile ${String(m.id) === G.save.settings.map ? 'on' : ''}" style="--r:#8a5a2b" data-act="map" data-id="${m.id}">${mapPic(m.id)}<b>${m.name}</b>${m.limited ? '<small>🗓 محدودة: ماب الموسم</small>' : ''}</button>`).join('')}</div>${seasonBox()}</section>`,
  arsenal: () => `<section class="panel wide glass"><h3>الترسانة (${SR.WEAPONS.filter(w => w.id !== 'fist' && !w.custom).length} سلاحاً)</h3>
    <p class="timer">${SR.newWeapons.daysLeft ? `سلاح جديد بعد <b>${SR.newWeapons.daysLeft}</b> يوم` : 'نزلت كل أسلحة هذه السنة'}</p>
    <div class="tiles">${SR.WEAPONS.filter(w => w.id !== 'fist' && !w.custom).map(w => `<div class="tile" style="--r:${w.fresh ? '#f5b301' : '#8a5a2b'}"><img alt="" data-thumb="W:${w.id}"><b>${w.name}</b><small>${w.fresh ? '🆕 جديد' : `ضرر ${w.dmg}${w.melee ? ' • قريب' : ''}`}</small></div>`).join('')}</div></section>`,
  modes: () => `<section class="panel wide glass"><h3>أطوار ضد البوتات</h3><div class="mapgrid">${Object.entries(SR.MODES).map(([k, m]) => `<button class="tile ${G.save.settings.mode === k ? 'on' : ''}" style="--r:#e8742c" data-act="mode" data-id="${k}"><em>${m.icon}</em><b>${m.name}</b><small>${m.desc}</small></button>`).join('')}</div></section>`,
  locker: () => `<nav class="cats">${SR.CATS.map(([k, v]) => `<button class="tab ${cat === k ? 'on' : ''}" data-act="cat" data-id="${k}">${v}</button>`).join('')}</nav>
    <section class="panel glass"><div class="tiles">${SR.ITEMS.filter(i => i.cat === cat && (i.cur !== 'pass' || G.save.owned.includes(i.id))).map(itemCard).join('')}</div></section>${detail()}`,
  team: () => SR.social.panel(),
  workshop: () => SR.Workshop.panel(),
  store: () => `<section class="panel wide glass"><button class="btn go2" data-act="pick" data-id="${SR.newBags.latest.id}">🆕 شنطة جديدة: ${SR.newBags.latest.name}${SR.newBags.daysLeft ? ` • التالية بعد ${SR.newBags.daysLeft} يوم` : ''}</button><p>كل الشنط شكلية وسعتها واحدة: ${SR.BAG_SIZE} أسلحة</p><p class="timer">يتجدد المتجر بعد <b data-timer="shop">${SR.fmt(SR.cycle(14).left)}</b></p>
    <h3>عروض الأسبوعين (−25%)</h3><div class="tiles">${SR.offers().map(itemCard).join('')}</div>
    <h3>عناصر اليوم</h3><div class="tiles">${daily().map(itemCard).join('')}</div>
    <h3>كل العناصر</h3><div class="modes">${SR.CATS.map(([k, v]) => `<button class="mini ${storeCat === k ? 'on' : ''}" data-act="storecat" data-id="${k}">${v}</button>`).join('')}</div>
    <div class="tiles">${SR.ITEMS.filter(i => i.cat === storeCat && i.price > 0).sort((a, b) => a.cur.localeCompare(b.cur) || a.price - b.price).map(itemCard).join('')}</div>
    <h3 id="packs">شحن الرصيد (اختياري)</h3><p><b>اللعب الأساسي والمابات الثلاث مجانية بالكامل.</b> الشحن عبر Gumroad اختياري، والتفعيل التلقائي ما هو مربوط للحين.</p><div class="tiles">${SR.PRODUCTS.map(p => `<div class="tile pack" style="--r:${p.color}"><em>${p.icon}</em><b>${p.name}</b><small>${p.price}</small><button class="btn go2" data-act="buypack" data-id="${p.id}">شراء الآن</button></div>`).join('')}</div>${codeBox()}</section>${detail()}`,
  season: () => {
    G.refreshQuests();
    const list = (type, title) => `<h3>${title}</h3>${SR.QUESTS[type].map(q => { const d = G.save[type]; return `<div class="line"><span>${q.text}</span><span>${d.done[q.id] ? '✔' : `${Math.min(q.goal, d.p[q.id] || 0)}/${q.goal}`} • 🪙${q.coins}</span></div>`; }).join('')}`;
    return `<section class="panel wide glass">${seasonCard()}<p>${SR.SEASONS[SR.seasonIndex(G.save.settings.season)].desc}</p>${list('daily','تحديات اليوم')}${list('weekly','تحديات الأسبوع')}<h3>قصة مقص الخريطة</h3>${LORE.map(([m, t], i) => `<p class="line">${G.save.matches >= m ? `الفصل ${i + 1}: ${t}` : `🔒 يُفتح بعد ${m} مباريات`}</p>`).join('')}</section>`;
  },
  ranks: () => {
    const left = Math.min(30, level()) - G.save.claimed, b = G.save.best;
    return `<section class="panel wide glass"><h3>${rank()} • مستوى ${level() + 1}</h3><p>انتصارات ${G.save.wins} من ${G.save.matches} • أفضل مركز ${b.place || '—'} • أكثر إقصاءات ${b.kills}</p>
    <div class="tiles">${RANKS.map((r, i) => `<div class="tile" style="--r:${level() >= i * 5 ? '#f5b301' : '#9aa0a6'}"><b>${level() >= i * 5 ? '✔' : '🔒'} ${r}</b><small>مستوى ${i * 5 + 1}</small></div>`).join('')}</div>
    <button class="btn go2" data-act="claim" ${left > 0 ? '' : 'disabled'}>استلم ${Math.max(0, left) * 50} 🪙</button><p>مكافآت مستلمة ${G.save.claimed}/30</p></section>`;
  },
  settings: () => {
    const s = G.save.settings, opt = (v, t, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`;
    const sel = (k, label, opts) => `<label class="line"><span>${label}</span><select data-set="${k}">${opts}</select></label>`;
    return `<section class="panel wide glass">
    ${sel('look2','الأسلوب', [['carton','صناديق كرتون'], ['toon','كرتوني'], ['real','واقعي'], ['paper','ورقي كلاسيكي']].map(([v, t]) => opt(v, t, s.look2 || 'carton')).join(''))}
    ${sel('gfx','الجرافيكس', [['low','منخفض'], ['medium','متوسط'], ['high','عالٍ'], ['ultra','فائق'], ['epic','خرافي (سينمائي)']].map(([v, t]) => opt(v, t, s.gfx)).join(''))}
    <label class="line"><span>كتم الصوت</span><input type="checkbox" data-set="muted" ${s.muted ? 'checked' : ''}></label>
    <label class="line"><span>مستوى المؤثرات</span><input type="range" min="0" max="1" step="0.05" value="${s.volume}" data-set="volume"></label>
    <label class="line"><span>حساسية التصويب</span><input type="range" min="0.3" max="2.5" step="0.1" value="${s.sens}" data-set="sens"></label>
    ${sel('level','مستوى البوتات', Object.entries(SR.LEVELS).map(([k, v]) => opt(k, v.label, s.level)).join(''))}
    ${sel('season','الموسم', opt('auto','تلقائي حسب الشهر', s.season) + SR.SEASONS.map((x, i) => opt(i, `${i + 1} - ${x.name}`, s.season)).join(''))}
    <h3>الدعم والتواصل</h3><input type="text" id="mail" readonly value="${EMAIL}">
    <p>الدعم: <a href="mailto:${EMAIL}">${EMAIL}</a></p><div>${btn('copy','نسخ البريد')}<a class="btn" href="mailto:${EMAIL}?subject=${encodeURIComponent('مقص الخريطة: ملاحظة / بلاغ')}">إرسال ملاحظة / بلاغ</a>${btn('help','طريقة اللعب')}</div>
    <p id="copyMsg"></p><h3>عن اللعبة</h3><p>مقص الخريطة — Shatter Royale<br>المطور: DE3</p></section>`;
  }
};
function drawMap() {
  const list = SR.mapList(), N = SR.MAP.N;
  lobby.querySelectorAll('.mappic').forEach(c => {
    const g = c.getContext('2d'), map = list[+c.dataset.map], w = c.width / N, h = c.height / N;
    g.fillStyle = map.sea || '#5f86a3'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!map.cols.includes(i) && !map.rows.includes(j)) { g.fillStyle = map.ground[(i * 7 + j * 3) % 5 ? 0 : 1]; g.fillRect(i * w, j * h, w - .5, h - .5); }
    g.fillStyle = '#7a4f28';
    map.cols.forEach(i => map.colBridges.forEach(j => g.fillRect(i * w, j * h + h * .3, w, h * .4)));
    map.rows.forEach(j => map.rowBridges.forEach(i => g.fillRect(i * w + w * .3, j * h, w * .4, h)));
    map.places.forEach(p => { g.fillStyle = '#e74c3c'; g.beginPath(); g.arc((p.i + .5) * w, (p.j + .5) * h, 4, 0, 7); g.fill(); });
  });
}
/* الصور تُرسم على دفعات حتى لا تتجمد الواجهة */
let thumbRun = 0;
function loadThumbs() {
  const run = ++thumbRun, list = [...lobby.querySelectorAll('img[data-thumb]')];
  const step = () => { if (run !== thumbRun) return; list.splice(0, 6).forEach(el => el.src = SR.thumb(el.dataset.thumb)); if (list.length) requestAnimationFrame(step); };
  step();
}
function render() {
  const sc = lobby.querySelector('.panel'), top = sc ? sc.scrollTop : 0, same = lobby.dataset.tab === tab + cat;
  const draft = $('chatIn') ? $('chatIn').value : '', code = $('code') ? $('code').value : '', scrollX = $('track') ? $('track').scrollLeft : null;
  lobby.dataset.tab = tab + cat;
  const fdraft = $('fcode') ? $('fcode').value : '';
  lobby.innerHTML = topbar() + (tab === 'play' ? playSide() : panels[tab]());
  if (same && lobby.querySelector('.panel')) lobby.querySelector('.panel').scrollTop = top;
  if ($('chatIn')) $('chatIn').value = draft;
  if ($('code')) $('code').value = code;
  if ($('fcode')) $('fcode').value = fdraft;
  drawMap(); fillLog(); loadThumbs(); if (tab === 'workshop') SR.Workshop.draw();
  if ($('nick')) $('nick').value = G.save.settings.name;
  if ($('netMsg')) $('netMsg').textContent = netMsg;
  if ($('track') && scrollX !== null && same) $('track').scrollLeft = scrollX;
}
const cards = {
  paused: () => `<h2>إيقاف مؤقت</h2>${btn('resume','متابعة','go')}<div>${btn('help','طريقة اللعب')}${btn('mute', G.save.settings.muted ? 'تشغيل الصوت' : 'كتم الصوت')}${btn('quit','اللوبي')}</div>`,
  help: () => `<h2>دليل اللعب</h2><div style="text-align:right"><p>🛡 <b>تعاوني:</b> من «الأطوار»، أو أونلاين مع فريقك: 5 موجات، والساقط يرجع مع الموجة الجاية.</p><p>👁 <b>بعد الموت:</b> شاهد زملاءك أو الأعداء، وأعد لقطة موتك (آخر 8 ثوانٍ).</p>
    <p><b>الحركة (كمبيوتر):</b> WASD، الفأرة للنظر والإطلاق، Z أو Shift اندفاع، مسافة طيران قرب الأبراج، C تخفّي، H خطاف، B رقصة، V المنظور، Esc إيقاف.</p>
    <p><b>الأسلحة:</b> 1–9 أو Q للتبديل، R تعبئة (البازوكا ما تنلغي بالاندفاع)، T أو الزر الأيمن للمنظار، I الشنطة (ركّب وفك وارمِ).</p>
    <p><b>الضرب القريب:</b> ثلاث ضربات متتالية = ضربة قاضية ترمي الخصم. J أو الزر الأيمن (مع السيف/اليد) أو 🛡 للصد: علامة حمراء فوق البوت معناها بيضربك، صدّها تدوّخه.</p>
    <p><b>الأدوات:</b> G قنبلة، F دبوس يثبّت اللوح، X مقص يقص الجسور.</p>
    <p><b>الجوال:</b> العصا للحركة، اسحب للنظر، واستخدم الأزرار.</p>
    <p><b>البوتات:</b> بسيط / متوسط / ذكي جداً من الإعدادات.</p>
    <p><b>الفريق:</b> فردي / ثنائي / فريق من اللوبي، وأضف صاحبك بكوده من «الأصدقاء».</p>
    <p><b>الورشة:</b> قص سلاحك ورصاصك وشنطتك، واحفظها مخططاً وأرسلها لأخوياك (تشتغل ضد البوتات).</p>
    <p><b>المابات:</b> ثلاث مابات مجانية من «الخرائط»؛ داخلها ✂ أو X للقص، F للشراء، Space للقفز. تقدر تصمم مابك وتنشره بكود.</p>
    <p>عند اهتزاز الألواح واحمرارها ابتعد فوراً!</p></div>${btn('closehelp','رجوع')}`,
  results: () => {
    const r = G.results;
    return `<h2>${r.train ? 'انتهى التدريب' : r.won ? '🏆 النصر الورقي!' : r.coop ? `وصلتم الموجة ${r.coop}` : `المركز #${r.place}`}</h2><p>${r.won ? '' : (r.cause || '') + '<br>'}إقصاءات ${r.kills} • الوقت ${r.time}ث<br>+${r.coins} 🪙 • +${r.xp} خبرة</p>
    <div class="photos">${G.photos.map(p => `<figure class="photo"><img alt="" src="${p.src}"><figcaption>${p.caption}</figcaption></figure>`).join('')}</div>${r.train ? '' : `<div>${btn('spectate','👁 مشاهدة المباراة')}${!r.won && SR.Spectate.death ? btn('replay','🎬 لقطة الموت') : ''}</div>`}${btn('start','مباراة جديدة','go')}<div>${btn('quit','اللوبي')}</div>`;
  }
};
function card() {
  const name = overlay || G.state;
  screen.innerHTML = cards[name] ? `<div class="card">${cards[name]()}</div>` : '';
}
G.setState = state => {
  if (state === 'menu') state = 'lobby';
  G.state = state; overlay = '';
  if (state === 'lobby') { SR.Spectate.stop(); SR.Coop.stop(); G.seasonOverride = undefined; SR.net.leave(); G.net = null; G.cleanup(); G.results = null; G.photos = []; SR.lobby.clear(); tab = 'play'; selected = null; }
  lobby.hidden = state !== 'lobby';
  $('hud').hidden = !(state === 'playing' || state === 'paused');
  $('credit').hidden = state !== 'lobby';
  $('combat').hidden = state !== 'playing';
  if (state === 'lobby') render();
  card();
  if (state !== 'playing') { G.keys = {}; G.firing = false; G.stick = null; if (document.pointerLockElement) document.exitPointerLock(); }
};
/* مؤقتات حية وتدوير العرض */
setInterval(() => {
  if (G.state !== 'lobby') return;
  const left = { season60:SR.rotation().left, month:SR.monthLeft(), map:SR.cycle(60).left, shop:SR.cycle(14).left, maps:SR.cycle(14).left };
  lobby.querySelectorAll('[data-timer]').forEach(el => el.textContent = SR.fmt(left[el.dataset.timer]));
  const o = lobby.querySelector('.offer');
  if (o) {
    const list = SR.offers(), i = list[Math.floor(Date.now() / 7000) % list.length];
    if (o.dataset.id !== i.id) { o.dataset.id = i.id; o.style.borderColor = SR.RARITY[i.rarity].color; o.innerHTML = `<small>عرض −25%</small><b>${i.name}</b><span><s>${i.price}</s> ${money(i)}</span>`; }
  }
}, 1000);
function copyEmail() {
  const done = ok => { const m = $('copyMsg'); if (m) m.textContent = ok ? '✔ تم نسخ البريد' : 'تعذر النسخ، انسخه يدوياً'; };
  const fallback = () => { const i = $('mail'); if (!i) return; i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } done(ok); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(EMAIL).then(() => done(true), fallback); else fallback();
}
const cancel = () => { waiting = null; netMsg = ''; SR.net.leave(); };
const acts = {
  tab: id => { if (id !== 'play') cancel(); tab = id; selected = null; redeemMsg = ''; SR.lobby.clear(); if (id === 'locker') { cat = 'body'; } render(); if (id === 'board') SR.board.open(); },
  cat: id => { cat = id; selected = null; SR.lobby.clear(); SR.lobby.mode = id; render(); },
  pick: id => { selected = id; SR.lobby.show(SR.item(id)); render(); },
  offer: id => { const i = SR.item(id); tab = 'locker'; cat = i.cat; selected = id; SR.lobby.clear(); SR.lobby.show(i); render(); },
  equip: id => { const i = SR.item(id); if (!i || !G.save.owned.includes(id)) return; G.save.equip[i.cat] = id; G.persist(); SR.lobby.show(i); render(); },
  buy: id => {
    const i = SR.item(id); if (!i || G.save.owned.includes(id)) return;
    const cur = i.cur === 'gems' ? 'gems' : 'coins', price = SR.priceOf(i); if (G.save[cur] < price) return;
    G.save[cur] -= price; G.save.owned.push(id); G.save.equip[i.cat] = id; G.persist(); SR.audio.sfx('pickup'); SR.lobby.show(i); render();
  },
  cars: () => SR.news.show(true),
  mode: id => { G.save.settings.mode = id; G.save.settings.play = 'bots'; G.persist(); acts.tab('play'); },
  map: id => { G.save.settings.map = id; G.persist(); render(); },
  play: id => { cancel(); G.save.settings.play = id; G.persist(); render(); },
  storecat: id => { storeCat = id; render(); },
  tier: id => {
    const [n, prem] = id.split(':').map(Number), r = reward(n, !!prem); passTier = n;
    if (claim(n, !!prem)) { G.persist(); SR.audio.sfx('pickup'); }
    if (r.item) SR.lobby.show(SR.item(r.item));
    render();
  },
  claimall: () => { let n = 0; for (let t = 1; t <= passTierNow(); t++) { n += claim(t, false); n += claim(t, true); } if (n) { G.persist(); SR.audio.sfx('pickup'); } render(); },
  premium: () => {
    const p = SR.passState(); if (p.premium) return;
    if (G.save.gems < PREMIUM) { acts.tab('store'); const el = $('packs'); if (el) el.scrollIntoView(); return; }
    G.save.gems -= PREMIUM; p.premium = true; G.persist(); SR.audio.sfx('pickup'); render();
  },
  codego: () => { acts.tab('store'); const c = $('code'); if (c) { c.scrollIntoView({ block:'center' }); c.focus(); } },
  confirm: () => {
    product = $('prod').value; redeemMsg = 'جارٍ التحقق…'; const value = $('code').value; $('redeemMsg').textContent = redeemMsg;
    SR.redeem(product, value).then(r => { redeemMsg = r.message; if (r.ok) SR.audio.sfx('pickup'); if (G.state === 'lobby' && tab === 'store') render(); });
  },
  chat: () => { chatOpen = !chatOpen; render(); },
  chattab: id => { SR.chat.tab(id); render(); },
  ready: () => SR.social.ready(!SR.social.iAmReady()),
  spectate: () => SR.Spectate.start(false),
  replay: () => SR.Spectate.start(true),
  claim: () => { const n = Math.min(30, level()) - G.save.claimed; if (n <= 0) return; G.save.coins += n * 50; G.save.claimed += n; G.persist(); SR.audio.sfx('pickup'); render(); },
  copy: copyEmail,
  editor: () => SR.Editor.open(),
  playmap: code => SR.Editor.playMap(code),
  pview: code => SR.board.profile(code),
  fjoin: code => SR.joinFriendMapSession(code),
  board: id => { const [k, v] = id.split(':'); SR.board.set(k, v); },
  buypack: id => {
    const p = SR.GUMROAD_PRODUCTS[id];
    SR.checkout({ title:p.name, kind:'شحن اختياري بأموال حقيقية عبر Gumroad', price:p.price, desc:'يفتح صفحة الدفع في تبويب جديد. السعر النهائي يظهر في Gumroad.', ok:'فتح صفحة الدفع',
      note:'تنبيه: التفعيل التلقائي يحتاج ربط خادم التحقق (قريباً)، فالرصيد لا يُضاف تلقائياً بعد الدفع. احتفظ بالإيصال وتواصل مع الدعم.' })
      .then(yes => { if (yes) window.open(p.url, '_blank', 'noopener,noreferrer'); });
  },
  team_: () => {},
  teamsize: id => { cancel(); G.save.settings.team = id; G.persist(); render(); },
  ws: id => { SR.Workshop.act(id); render(); SR.Workshop.draw(); },
  fadd: () => SR.social.add($('fcode').value), fcopy: () => navigator.clipboard && navigator.clipboard.writeText(G.save.code || '').catch(() => {}),
  finvite: id => SR.social.invite(id), fleave: () => SR.social.leave(), fdel: id => SR.social.remove(id),
  start: () => {
    const play = G.save.settings.play;
    if (!waiting && play !== 'bots' && SR.social.party()) {
      netMsg = SR.social.leader() ? 'ننادي الفريق…' : 'قائد الفريق هو اللي يبدأ'; render();
      if (SR.social.leader()) SR.social.go(+play, G.save.settings.onlineMode || 'solo');
      return;
    }
    acts.join(play);
  },
  join: (play, team) => {
    if (waiting) { cancel(); render(); return; }
    G.results = null; overlay = '';
    if (play === 'bots') { SR.net.leave(); G.newMatch(); return; }
    if (G.state !== 'lobby') G.setState('lobby');
    waiting = play; netMsg = 'جارٍ الاتصال…'; render();
    SR.net.join(+play, {
      lobby: m => { netMsg = `${m.names.length}/${m.size} لاعب • تبدأ خلال ${m.left}ث`; if ($('netMsg')) { $('netMsg').hidden = false; $('netMsg').textContent = netMsg; } },
      start: m => { waiting = null; netMsg = ''; G.newMatch(m); },
      error: text => { waiting = null; netMsg = text; if (G.state === 'lobby') render(); },
      lost: () => { if (G.net && !G.results) { G.setState('lobby'); netMsg = 'انقطع الاتصال بالخادم'; render(); } }
    }, G.save.settings.onlineMode || 'solo', team);
  },
  onmode: id => { cancel(); G.save.settings.onlineMode = id; G.persist(); render(); },
  pause: () => { if (G.state === 'playing' && !G.results) G.setState('paused'); },
  resume: () => G.setState('playing'),
  quit: () => G.setState('lobby'),
  help: () => { overlay = 'help'; card(); },
  closehelp: () => { overlay = ''; card(); },
  mute: () => { const s = G.save.settings; s.muted = !s.muted; SR.audio.setMuted(s.muted); G.persist(); card(); }
};
SR.ui = { tab:() => tab, render:() => render(), partyStart(size, mode, team) { const s = G.save.settings; s.play = String(size); s.onlineMode = mode; waiting = null; G.results = null; overlay = ''; G.setState('lobby'); acts.join(String(size), team); }, openItem(id) { acts.tab('locker'); cat = SR.item(id).cat; selected = id; SR.lobby.clear(); SR.lobby.show(SR.item(id)); render(); } };
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || !acts[el.dataset.act]) return;
  SR.audio.unlock(); SR.audio.sfx('click'); acts[el.dataset.act](el.dataset.id);
});
lobby.addEventListener('submit', e => {
  e.preventDefault();
  const input = $('chatIn');
  if (SR.chat.send(input.value)) input.value = '';
});
document.addEventListener('input', e => {
  if (e.target.id === 'nick') { G.save.settings.name = e.target.value.slice(0, 16); G.persist(); return; }
  const k = e.target.dataset.set; if (!k) return;
  const s = G.save.settings;
  s[k] = k === 'muted' ? e.target.checked : (k === 'volume' || k === 'sens') ? +e.target.value : e.target.value;
  SR.audio.setMuted(s.muted); SR.audio.setVolume(s.volume); if (k === 'gfx') G.applyGfx(); G.persist(); if (k === 'look2') location.reload();
});

/* كيبورد */
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (G.state === 'playing' && !G.results) G.setState('paused'); else if (G.state === 'paused') G.setState('playing'); else if (G.state === 'lobby') { tab = 'play'; SR.lobby.clear(); render(); }
    return;
  }
  if (G.state !== 'playing') return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  G.keys[e.code] = true;
  if (!e.repeat) G.press(e.code);
});
window.addEventListener('keyup', e => { G.keys[e.code] = false; });
window.addEventListener('blur', () => { G.keys = {}; G.firing = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'playing' && !G.results) G.setState('paused'); });

/* فأرة ولمس عبر Pointer Events */
const canvas = $('game'), stick = $('stick'), knob = stick.firstElementChild;
let look = null, stickId = null;
const turn = (dx, dy, k) => { const s = G.save.settings.sens / SR.Combat.zoom(G); G.yaw -= dx * k * s; G.pitch = Math.max(-.35, Math.min(.9, G.pitch + dy * k * s)); };
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); SR.audio.unlock(); });
canvas.addEventListener('pointerdown', e => {
  if (G.state !== 'playing') return;
  if (e.pointerType === 'mouse') {
    if (e.button === 2) { SR.Combat.ads(G, true); return; }
    if (e.button !== 0) return;
    if (!document.pointerLockElement && canvas.requestPointerLock) { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); }
    G.firing = true;
  }
  look = { id:e.pointerId, x:e.clientX, y:e.clientY };
});
window.addEventListener('pointermove', e => {
  if (G.state !== 'playing') return;
  if (document.pointerLockElement) { turn(e.movementX, e.movementY, .0025); return; }
  if (look && e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, .006); look.x = e.clientX; look.y = e.clientY; }
});
const release = e => {
  if (look && e.pointerId === look.id) look = null;
  if (e.pointerType === 'mouse') G.firing = false;
  if (e.pointerId === stickId) { stickId = null; G.stick = null; knob.style.transform = ''; }
};
window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
const moveStick = e => {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  G.stick = { x, y }; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`;
};
stick.addEventListener('pointerdown', e => { stickId = e.pointerId; stick.setPointerCapture(stickId); moveStick(e); });
stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) moveStick(e); });
for (const [id, key] of [['adsBtn','KeyT'],['bagBtn','KeyI'],['dashBtn','KeyZ'],['parryBtn','KeyJ']]) document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SR.game.press(key); });
document.getElementById('viewBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SR.game.press('KeyV'); });
document.getElementById('carHint').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SR.game.press('KeyE'); });
document.querySelectorAll('#tbtns button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (b.dataset.k === 'fire') G.firing = true; else G.press(b.dataset.k); });
  const up = () => { if (b.dataset.k === 'fire') G.firing = false; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
});
$('slots').addEventListener('pointerdown', e => { if (e.target.dataset.slot !== undefined) G.select(+e.target.dataset.slot); });
window.addEventListener('mouseup', e => { if (e.button === 2) SR.Combat.ads(G, false); });
window.addEventListener('mousedown', e => { if (e.button === 2 && G.state === 'playing') SR.Combat.ads(G, true); });

G.refreshQuests(); G.applyGfx();
SR.audio.setMuted(G.save.settings.muted); SR.audio.setVolume(G.save.settings.volume);
G.setState('lobby');
})();
