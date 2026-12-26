/* كتالوج العناصر، مجسم الشخصية والطائرات الورقية، وتدوير الخرائط والمتجر */
window.SR = window.SR || {};
(() => {
SR.RARITY = { common:{ name:'عادي', color:'#9aa0a6' }, rare:{ name:'نادر', color:'#3b82f6' }, epic:{ name:'ملحمي', color:'#9b5de5' }, legendary:{ name:'أسطوري', color:'#f5b301' } };
SR.CATS = [['body','السكنات والأزياء'], ['glider','الطائرات الورقية'], ['gun','المقص والأسلحة'], ['fx','التأثيرات والرقصات']];
const I = (id, cat, name, rarity, price, cur, look) => ({ id, cat, name, rarity, price, cur, look });
SR.ITEMS = [
  I('body0','body','كشّاف الحارة','common',0,'gold',{ shirt:'#3f7fb5', pants:'#3b5f8a', hat:'cap' }),
  I('body1','body','ساعي الورق الأحمر','common',400,'gold',{ shirt:'#c0392b', pants:'#4a3b32', hat:'band' }),
  I('body2','body','حارس المصنع','rare',1200,'gold',{ shirt:'#e08a2e', pants:'#555a60', hat:'helmet' }),
  I('body5','body','رحّالة الزمرد','rare',2500,'gold',{ shirt:'#12a97a', pants:'#2f4f45', hat:'hood' }),
  I('body4','body','ظل الأوريغامي','epic',6000,'gold',{ shirt:'#2d2d3a', pants:'#1b1b24', hat:'ninja', cape:'#9b2d55' }),
  I('body6','body','فارس الياقوت','epic',120,'gems',{ shirt:'#d1145a', pants:'#4b1030', hat:'helmet', cape:'#ffd54a' }),
  I('body3','body','ملك الكرتون الذهبي','legendary',250,'gems',{ shirt:'#e6b422', pants:'#8a6512', hat:'crown', cape:'#8e1b2f' }),
  I('gl0','glider','الطائرة الكلاسيكية','common',0,'gold',{ shape:'dart', a:'#f4e9cf', b:'#e74c3c' }),
  I('gl1','glider','الفراشة المطوية','rare',900,'gold',{ shape:'butterfly', a:'#ff9ec4', b:'#7fd0e8' }),
  I('gl2','glider','طائرة الصندوق','rare',1800,'gold',{ shape:'box', a:'#c9a877', b:'#3f7fb5' }),
  I('gl3','glider','الكركي الورقي','epic',5000,'gold',{ shape:'crane', a:'#ffffff', b:'#e74c3c' }),
  I('gl4','glider','الصقر الأرجواني','epic',110,'gems',{ shape:'falcon', a:'#9b5de5', b:'#5ef2e0' }),
  I('gl5','glider','تنين الأوريغامي','legendary',220,'gems',{ shape:'dragon', a:'#f5b301', b:'#c0392b' }),
  I('gun0','gun','المقص الفضي','common',0,'gold',{ color:'#d0d4da', blade:'#d0d4da' }),
  I('gun1','gun','لاصق وردي','common',300,'gold',{ color:'#f28ab2', blade:'#ff5d9e' }),
  I('gun2','gun','مقص النعناع','rare',800,'gold',{ color:'#58d68d', blade:'#b8ffd9' }),
  I('gun5','gun','شفرة الأرجوان','epic',3500,'gold',{ color:'#9b5de5', blade:'#e0c3ff' }),
  I('gun4','gun','مقص الماس','epic',90,'gems',{ color:'#8ff3ff', blade:'#ffffff' }),
  I('gun3','gun','المقص الأسطوري','legendary',180,'gems',{ color:'#ffd54a', blade:'#fff3b0' }),
  I('fx0','fx','تحية هادئة','common',0,'gold',{ dance:'wave', trail:'#ffffff' }),
  I('fx1','fx','قفزة الفرح','rare',700,'gold',{ dance:'jump', trail:'#ffd54a' }),
  I('fx2','fx','دوامة القصاصات','epic',4000,'gold',{ dance:'spin', trail:'#ff5d73' }),
  I('fx3','fx','رقصة الأوريغامي','legendary',160,'gems',{ dance:'groove', trail:'#5ef2e0' })
];
/* مجموعة موسعة: أزياء وطائرات وأسلحة ورقصات بعملة اللعبة */
const RAR = ['common','rare','epic','legendary'], GOLD = [500, 1500, 4500, 12000], GEM = [30, 60, 120, 240];
const add = (id, cat, name, r, look, gem) => SR.ITEMS.push(I(id, cat, name, RAR[r], gem ? GEM[r] : GOLD[r], gem ? 'gems' : 'gold', look));
[['نينجا الحبر','#22223b','#111122','ninja','#c1121f'],['قرصان الورق','#7f1d1d','#27272a','pirate'],['فارس الفولاذ','#9ca3af','#4b5563','knight','#1d4ed8'],['رائد الفضاء','#f1f5f9','#cbd5e1','astro'],
 ['ساحر الأوريغامي','#5b21b6','#312e81','wizard','#7c3aed'],['محارب الشمال','#92400e','#44403c','viking'],['قط الكرتون','#f472b6','#831843','cat'],['شيطان القصاصات','#dc2626','#450a0a','horns','#111111'],
 ['صقر الصحراء','#d97706','#78350f','shemagh'],['غواص الواحة','#0891b2','#164e63','helmet'],['مزارع الحصاد','#65a30d','#3f6212','straw'],['عريف المهرجان','#e11d48','#1d4ed8','party','#facc15'],
 ['شبح الظلال','#374151','#111827','hood','#1f2937'],['بطل النيون','#06b6d4','#312e81','visor','#ec4899'],['سلطان الورق','#047857','#f5f5f4','shemagh','#facc15'],['روبوت الكرتون','#a8a29e','#57534e','robot'],
 ['ملكة الأزهار','#ec4899','#9d174d','crown','#f9a8d4'],['حارس الجليد','#7dd3fc','#0369a1','viking','#e0f2fe'],['تنين الحرير','#b91c1c','#7c2d12','horns','#f59e0b'],['إمبراطور الذهب','#fbbf24','#b45309','knight','#7f1d1d']
].forEach(([n, shirt, pants, hat, cape], k) => add('o' + k, 'body', n, Math.min(3, Math.floor(k / 5)), { shirt, pants, hat, cape }, k % 6 === 5));
const SHAPES = [['dart','سهم'],['butterfly','فراشة'],['box','صندوق'],['crane','كركي'],['falcon','صقر'],['dragon','تنين'],['star','نجمة'],['delta','دلتا']];
[['النار','#f97316','#b91c1c'],['المحيط','#22d3ee','#1d4ed8'],['المجرة','#8b5cf6','#f0abfc']].forEach(([c, a, b], j) => SHAPES.forEach(([shape, n], k) => add(`g${j}_${k}`, 'glider', `${n} ${c}`, Math.min(3, Math.floor((k + j) / 2.5)), { shape, a, b }, k % 4 === 3)));
[['الجمر','#ea580c','#fde047'],['الجليد','#38bdf8','#f0f9ff'],['السم','#65a30d','#d9f99d'],['الليل','#1e1b4b','#818cf8'],['الحلوى','#ec4899','#fbcfe8'],['الدم','#991b1b','#fca5a5'],
 ['النحاس','#b45309','#fed7aa'],['الليزر','#0f172a','#22ff88'],['الأوبال','#99f6e4','#e9d5ff'],['الشمس','#facc15','#ffffff'],['الفحم','#27272a','#a1a1aa'],['الملكي','#4c1d95','#fbbf24']
].forEach(([n, color, blade], k) => add('w' + k, 'gun', 'طلاء ' + n, Math.min(3, Math.floor(k / 3)), { color, blade }, k % 5 === 4));
[['flip','شقلبة','#f97316'],['robot','رقصة الروبوت','#94a3b8'],['clap','تصفيق حار','#facc15'],['hero','وقفة البطل','#ef4444'],['float','طفو ورقي','#22d3ee'],['shuffle','خطوات الحارة','#a3e635'],['salute','تحية القائد','#f8fafc'],['tornado','إعصار','#c084fc']
].forEach(([dance, n, trail], k) => add('e' + k, 'fx', n, Math.min(3, Math.floor(k / 2)), { dance, trail }, k === 6));
/* الباتل باس: 12 موسماً، واحد لكل شهر */
SR.PASSES = [['عاصفة الثلج','#7dd3fc','#1e3a8a','viking'],['فرسان الرياح','#a7f3d0','#065f46','knight'],['ربيع المحاربين','#f9a8d4','#9d174d','cat'],['رمال الأساطير','#f59e0b','#78350f','shemagh'],['كنز القراصنة','#facc15','#7f1d1d','pirate'],['لهيب الشمس','#f97316','#450a0a','horns'],
 ['أمواج الواحة','#22d3ee','#155e75','helmet'],['ثورة النيون','#e879f9','#1e1b4b','visor'],['خريف الساموراي','#dc2626','#431407','ninja'],['ليالي السحر','#8b5cf6','#2e1065','wizard'],['عصر الآلات','#a8a29e','#292524','robot'],['احتفال المجرة','#f43f5e','#312e81','astro']
].map(([name, a, b, hat], m) => {
  const make = (k, cat, n, rarity, look) => { const id = `p${m}_${k}`; SR.ITEMS.push(Object.assign(I(id, cat, `${n} — ${name}`, rarity, 0, 'pass', look), { season:m })); return id; };
  const shape = SHAPES[(m + 3) % 8][0], shape2 = SHAPES[(m + 5) % 8][0], dances = ['flip','robot','clap','hero','float','shuffle','salute','tornado','groove','spin'];
  return { name, color:a, items:[
    make(0, 'body', 'المجنّد', 'rare', { shirt:a, pants:b, hat }), make(1, 'gun', 'طلاء الموسم', 'rare', { color:a, blade:b }), make(2, 'glider', 'جناح البداية', 'epic', { shape, a, b }),
    make(3, 'fx', 'رقصة الموسم', 'epic', { dance:dances[m % 10], trail:a }), make(4, 'body', 'القائد', 'epic', { shirt:b, pants:'#1f2937', hat, cape:a }), make(5, 'gun', 'طلاء النخبة', 'epic', { color:b, blade:a }),
    make(6, 'glider', 'جناح الأسطورة', 'legendary', { shape:shape2, a:b, b:a }), make(7, 'fx', 'استعراض الأسطورة', 'legendary', { dance:dances[(m + 4) % 10], trail:'#ffd54a' }), make(8, 'body', 'الأسطورة', 'legendary', { shirt:'#fbbf24', pants:b, hat:'crown', cape:a }),
    make(9, 'body', 'كشّاف مجاني', 'rare', { shirt:a, pants:'#4b5563', hat:'cap' }), make(10, 'gun', 'طلاء مجاني', 'rare', { color:'#e7e5e4', blade:a })
  ] };
});
SR.item = id => SR.ITEMS.find(i => i.id === id);
SR.DEFAULTS = { body:'body0', glider:'gl0', gun:'gun0', fx:'fx0' };

const epochDay = () => { const n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); };
/* دورة بعدد أيام ثابت: رقم الدورة والوقت المتبقي */
SR.cycle = days => {
  const d = epochDay(), k = Math.floor(d / days), now = new Date();
  const passed = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
  return { index:k, left:((k + 1) * days - d - passed) * 864e5 };
};
SR.monthLeft = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + 1, 1) - n; };
SR.fmt = ms => { const m = Math.max(0, Math.floor(ms / 6e4)); return `${Math.floor(m / 1440)} يوم ${Math.floor(m / 60) % 24} س ${m % 60} د`; };
/* عرضان مخفّضان 25% يتبدلان كل 14 يوماً */
SR.offers = () => {
  const paid = SR.ITEMS.filter(i => i.price > 0), k = SR.cycle(14).index;
  return [0, 1, 2].map(n => paid[(k * 3 + n * 7) % paid.length]);
};
SR.priceOf = item => SR.offers().includes(item) ? Math.round(item.price * .75) : item.price;

const BOX = new THREE.BoxGeometry(1, 1, 1), EDGES = new THREE.EdgesGeometry(BOX), INK = new THREE.LineBasicMaterial({ color:'#2b1d10' });
const mats = {};
const mat = c => mats[c] || (mats[c] = SR.toon ? SR.toonMat(c, { side:THREE.DoubleSide }) : SR.real
  ? new THREE.MeshStandardMaterial({ color:new THREE.Color(c).convertSRGBToLinear(), side:THREE.DoubleSide, roughness:.68, metalness:['#ffd54a','#bdc3c7','#d0d4da'].includes(c) ? .7 : .04, envMapIntensity:.6 })
  : new THREE.MeshLambertMaterial({ color:new THREE.Color(c).convertSRGBToLinear(), side:THREE.DoubleSide }));
function box(parent, w, h, d, color, x, y, z) {
  if (SR.carton && (color === '#d9a878' || color === '#f0bd8c')) color = '#c8975c';
  const m = new THREE.Mesh(SR.real ? SR.look.rbox(w, h, d) : BOX, mat(color)); m.position.set(x, y, z); m.castShadow = true;
  if (!SR.real) { m.scale.set(w, h, d); m.add(new THREE.LineSegments(EDGES, INK)); }
  if (SR.toon && Math.max(w, h, d) > .15) { const ink = new THREE.Mesh(SR.look.rbox(w + .09, h + .09, d + .09, 4), SR.look.ink); m.add(ink); }
  m.userData.color = color; parent.add(m); return m;
}
SR.gunBox = box;
/* مجسم السلاح المحمول حسب النوع، بلون الطلاء */
SR.makeGun = (type, G) => {
  const g = new THREE.Group(), c = G.color, b = G.blade, wood = '#6b4a2e';
  const grip = () => box(g, .16, .42, .2, wood, 0, -.3, -.1);
  if (type === 'blade') { box(g, .1, .36, 2, b, 0, .05, 1.1); box(g, .6, .14, .14, c, 0, 0, .05); box(g, .14, .14, .5, wood, 0, 0, -.25); }
  else if (type === 'smg') { grip(); box(g, .3, .36, 1, c, 0, 0, .2); box(g, .14, .14, .6, b, 0, .06, .95); box(g, .18, .55, .24, b, 0, -.4, .35); }
  else if (type === 'sniper') { grip(); box(g, .24, .26, 1.3, c, 0, 0, .2); box(g, .1, .1, 1.3, b, 0, .03, 1.45); box(g, .18, .18, .7, '#1f2937', 0, .3, .25); box(g, .26, .4, .4, wood, 0, -.08, -.6); }
  else if (type === 'shotgun') { grip(); box(g, .3, .3, .8, c, 0, 0, .1); for (const s of [-1, 1]) box(g, .16, .16, 1.1, b, s * .1, .06, 1); box(g, .36, .2, .4, wood, 0, -.14, .85); }
  else if (type === 'minigun') { grip(); box(g, .5, .5, .7, c, 0, 0, 0); for (const [x, y] of [[0,.16],[.15,-.08],[-.15,-.08]]) box(g, .12, .12, 1.3, b, x, y, .95); box(g, .5, .5, .1, c, 0, 0, 1.4); }
  else if (type === 'rocket' || type === 'launcher' || type === 'snow') { grip(); box(g, .48, .48, 1.6, c, 0, .06, .3); box(g, .58, .58, .2, b, 0, .06, 1.15); box(g, .58, .58, .2, b, 0, .06, -.45); if (type === 'rocket') box(g, .3, .3, .45, '#dc2626', 0, .06, 1.45); }
  else if (type === 'crossbow') { grip(); box(g, .18, .2, 1.3, wood, 0, 0, .25); for (const s of [-1, 1]) box(g, .8, .12, .14, c, s * .38, 0, .8).rotation.y = s * .4; box(g, .06, .06, 1.2, b, 0, .14, .4); }
  else { grip(); box(g, .34, .4, .9, c, 0, 0, .15); box(g, .44, .44, .3, b, 0, 0, .75); }
  return g;
};
/* مثلثات مطوية للأجنحة */
const tri = {};
function wing(parent, color, p) {
  const key = p.join();
  if (!tri[key]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); tri[key] = { g, e:new THREE.EdgesGeometry(g) }; }
  const m = new THREE.Mesh(tri[key].g, mat(color)); m.castShadow = true; if (!SR.real) m.add(new THREE.LineSegments(tri[key].e, INK)); parent.add(m); return m;
}
SR.makeGlider = id => {
  const L = (SR.item(id) || SR.item('gl0')).look, g = new THREE.Group();
  for (const s of [-1, 1]) {
    if (L.shape === 'dart') { wing(g, L.a, [0,0,2, s*3,.5,-1.4, 0,0,-1]); wing(g, L.b, [0,0,2, 0,0,-1, s*.5,-.6,-1]); }
    if (L.shape === 'butterfly') { wing(g, L.a, [0,0,0, s*3.2,.7,1.6, s*2.6,.3,-.2]); wing(g, L.b, [0,0,0, s*2.6,.3,-.2, s*2,.5,-1.8]); }
    if (L.shape === 'crane') { wing(g, L.a, [0,0,.8, s*4,1.3,-.4, 0,0,-.8]); wing(g, L.b, [0,0,-.6, s*.5,.2,-1, 0,1,-2.4]); wing(g, L.a, [0,0,.6, s*.3,0,.6, 0,.9,2.2]); }
    if (L.shape === 'falcon') { wing(g, L.a, [0,0,1.4, s*2.4,.4,0, 0,0,-.8]); wing(g, L.b, [s*2.4,.4,0, s*4.4,0,-1.8, s*.8,.1,-.5]); }
    if (L.shape === 'dragon') { wing(g, L.a, [0,0,1, s*4.6,1.4,.4, s*2.6,.2,-.8]); wing(g, L.b, [0,0,1, s*2.6,.2,-.8, s*2.8,.5,-2.2]); wing(g, L.a, [0,0,1, s*2.8,.5,-2.2, 0,0,-1.2]); wing(g, L.b, [0,0,-1, s*.7,0,-2.4, 0,.1,-3.8]); }
    if (L.shape === 'star') { wing(g, L.a, [0,0,2.6, s*1,.2,.4, 0,0,0]); wing(g, L.b, [s*1,.2,.4, s*4,.6,.2, 0,0,0]); wing(g, L.a, [s*1,.2,.4, s*2.4,.2,-2.4, 0,0,-.6]); }
    if (L.shape === 'delta') { wing(g, L.a, [0,0,2.2, s*4.2,.2,-1.6, 0,0,-1.2]); wing(g, L.b, [0,.05,1, s*2,.15,-1.3, 0,.05,-1.1]); box(g, .1, .9, .5, L.b, s*4.1, .5, -1.5); }
    if (L.shape === 'box') { box(g, 2.6, .1, 1, L.a, s*1.7, .7, 0); box(g, 2.6, .1, 1, L.b, s*1.7, -.4, 0); box(g, .1, 1.1, 1, L.a, s*3, .15, 0); }
  }
  box(g, .18, .18, L.shape === 'box' ? 1.2 : 2.6, L.b, 0, 0, 0);
  for (const s of [-1, 1]) box(g, .05, 1.5, .05, '#6b4a2e', s*.45, -.75, 0).rotation.z = s * .25;
  return g;
};
const pinGeo = new THREE.CylinderGeometry(.09, .09, .07, 12);
SR.makeHero = () => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = { root, body, legs:[], arms:[], tails:[], glider:null, key:'' };
  parts.set = load => {
    const key = [load.body, load.glider, load.gun, load.weapon, load.bag].join();
    if (key === parts.key) return;
    parts.key = key; body.clear(); parts.legs = []; parts.arms = []; parts.tails = [];
    if (parts.glider) root.remove(parts.glider);
    const L = (SR.item(load.body) || SR.item('body0')).look, G = (SR.item(load.gun) || SR.item('gun0')).look;
    for (const x of [-.28, .28]) {
      const leg = new THREE.Group(); leg.position.set(x, 1.05, 0); body.add(leg);
      box(leg, .42, .95, .46, L.pants, 0, -.5, 0); box(leg, .5, .24, .68, '#f4e9cf', 0, -.93, .08); box(leg, .46, .12, .5, L.shirt, 0, -.35, .01);
      parts.legs.push(leg);
    }
    box(body, 1.05, 1.1, .62, L.shirt, 0, 1.6, 0); box(body, 1.1, .2, .68, '#6b4a2e', 0, 1.1, 0); box(body, .18, .18, .06, '#ffd54a', 0, 1.1, .36);
    for (const x of [-.3, .3]) { box(body, .3, .34, .12, '#8a5a2b', x, 1.45, .37); box(body, .14, .8, .05, '#5a3d22', x, 1.8, .33); }
    const bag = SR.makeBag((SR.item(load.bag) || SR.item('bag0')).look); bag.position.set(0, 1.65, -.52); body.add(bag);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * .68, 1.98, 0); body.add(arm);
      box(arm, .32, .42, .36, L.shirt, 0, -.14, 0); box(arm, .24, .55, .26, '#d9a878', 0, -.6, .06); box(arm, .27, .22, .3, '#6b4a2e', 0, -.93, .1);
      parts.arms.push(arm);
    }
    box(body, .7, .66, .66, '#d9a878', 0, 2.5, 0); box(body, .12, .14, .08, '#d9a878', 0, 2.44, .36);
    for (const x of [-.18, .18]) {
      if (SR.toon) { box(body, .23, .27, .07, '#ffffff', x, 2.54, .33); box(body, .12, .16, .05, '#1d130a', x * .9, 2.53, .38); box(body, .045, .05, .03, '#ffffff', x * .9 + .03, 2.57, .41); box(body, .09, .06, .03, '#f08a8a', x * 1.55, 2.36, .34); }
      else box(body, .11, .12, .05, '#1d130a', x, 2.56, .34);
      box(body, .2, .05, .05, '#4a2f1b', x, 2.73, .34);
    }
    box(body, .26, .05, .05, '#7a3b2a', 0, 2.3, .34);
    if (L.hat === 'cap') { box(body, .76, .2, .74, '#6b4a2e', 0, 2.9, -.02); box(body, .5, .07, .4, '#6b4a2e', 0, 2.82, .52); }
    if (L.hat === 'band') { box(body, .76, .18, .72, '#f4e9cf', 0, 2.78, 0); box(body, .72, .18, .68, '#4a2f1b', 0, 2.93, 0); }
    if (L.hat === 'helmet') { box(body, .86, .34, .84, L.shirt, 0, 2.9, 0); box(body, .14, .2, .9, '#f4e9cf', 0, 3.12, 0); }
    if (L.hat === 'hood') { box(body, .88, .26, .84, L.shirt, 0, 2.94, -.04); for (const s of [-1, 1]) box(body, .14, .7, .8, L.shirt, s * .42, 2.52, -.06); box(body, .8, .7, .14, L.shirt, 0, 2.52, -.4); }
    if (L.hat === 'ninja') { box(body, .78, .28, .72, L.shirt, 0, 2.86, 0); box(body, .74, .28, .7, L.shirt, 0, 2.31, .01); box(body, .76, .1, .72, '#d1145a', 0, 2.75, 0); }
    if (L.hat === 'crown') { box(body, .76, .2, .72, '#ffd54a', 0, 2.93, 0); for (const x of [-.3, 0, .3]) box(body, .16, .3, .16, '#ffd54a', x, 3.15, .24).rotation.z = x; box(body, .12, .12, .06, '#d1145a', 0, 2.93, .38); }
    const acc = L.cape || '#f4e9cf';
    if (L.hat === 'pirate') { box(body, 1.2, .1, .8, '#18181b', 0, 2.88, 0); box(body, .72, .4, .6, '#18181b', 0, 3.1, 0); box(body, .18, .18, .05, '#f8fafc', 0, 3.12, .32); box(body, .22, .2, .05, '#18181b', .18, 2.56, .37); }
    if (L.hat === 'knight') { box(body, .84, .5, .8, L.shirt, 0, 2.82, -.02); box(body, .86, .1, .82, '#1f2937', 0, 2.7, -.01); box(body, .12, .5, .7, acc, 0, 3.28, -.1); }
    if (L.hat === 'astro') { box(body, 1.02, .2, 1, '#e2e8f0', 0, 3, 0); for (const s of [-1, 1]) box(body, .14, .9, .95, '#e2e8f0', s*.48, 2.52, 0); box(body, 1, .9, .14, '#e2e8f0', 0, 2.52, -.44); box(body, .8, .1, .1, '#38bdf8', 0, 2.82, .46); }
    if (L.hat === 'wizard') { box(body, 1.15, .1, 1.1, acc, 0, 2.88, 0); box(body, .7, .35, .7, acc, 0, 3.1, 0); box(body, .46, .35, .46, acc, 0, 3.45, -.05); box(body, .22, .35, .22, '#ffd54a', 0, 3.78, -.12); }
    if (L.hat === 'viking') { box(body, .82, .3, .78, '#78716c', 0, 2.9, 0); for (const s of [-1, 1]) { box(body, .4, .18, .18, '#fef3c7', s*.56, 2.95, 0); box(body, .16, .45, .16, '#fef3c7', s*.74, 3.18, 0); } }
    if (L.hat === 'cat') { box(body, .76, .18, .72, L.shirt, 0, 2.9, 0); for (const s of [-1, 1]) box(body, .26, .34, .14, L.shirt, s*.24, 3.12, 0).rotation.z = -s*.25; for (const s of [-1, 1]) box(body, .34, .03, .02, '#1d130a', s*.34, 2.4, .36).rotation.z = s*.15; }
    if (L.hat === 'horns') { box(body, .76, .16, .72, '#27272a', 0, 2.9, 0); for (const s of [-1, 1]) box(body, .16, .55, .16, acc, s*.3, 3.18, 0).rotation.z = -s*.45; }
    if (L.hat === 'shemagh') { box(body, .82, .18, .76, '#f8fafc', 0, 2.9, 0); box(body, .86, .08, .8, '#111827', 0, 2.96, 0); box(body, .84, .9, .14, '#f8fafc', 0, 2.45, -.42); for (const s of [-1, 1]) box(body, .12, .9, .6, '#f8fafc', s*.42, 2.4, -.1); }
    if (L.hat === 'straw') { box(body, 1.4, .08, 1.3, '#eab308', 0, 2.88, 0); box(body, .66, .3, .66, '#ca8a04', 0, 3.06, 0); }
    if (L.hat === 'party') { box(body, .5, .3, .5, L.shirt, 0, 2.98, 0); box(body, .32, .3, .32, acc, 0, 3.28, 0); box(body, .16, .2, .16, '#ffffff', 0, 3.52, 0); }
    if (L.hat === 'visor') { box(body, .8, .2, .74, '#111827', 0, 2.9, 0); box(body, .8, .2, .08, acc, 0, 2.56, .39); }
    if (L.hat === 'robot') { box(body, .8, .3, .76, L.shirt, 0, 2.95, 0); box(body, .08, .4, .08, '#44403c', 0, 3.3, 0); box(body, .18, .18, .18, '#ef4444', 0, 3.55, 0); for (const x of [-.18, .18]) box(body, .18, .14, .06, '#22d3ee', x, 2.56, .38); }
    if (SR.carton) {
      // شريط لاصق ومسامير ورق نحاسية في المفاصل
      box(body, .26, 1.12, .66, '#e3c58e', .16, 1.6, 0);
      box(body, .74, .12, .7, '#e3c58e', 0, 2.72, 0).rotation.z = .12;
      const pin = (p, x, y, z) => { const m = new THREE.Mesh(pinGeo, mat('#ffd54a')); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); p.add(m); };
      for (const s of [-1, 1]) { pin(body, s * .42, 1.98, .33); pin(body, s * .28, 1.02, .33); }
    }
    parts.head = null;
    if (SR.toon) {
      const head = new THREE.Group(), inner = new THREE.Group(); head.position.y = 2.15; inner.position.y = -2.15;
      for (const o of [...body.children]) if (o.isMesh && o.position.y > 2.18) inner.add(o);
      head.add(inner); head.scale.setScalar(1.32); body.add(head); parts.head = head;
    }
    if (L.cape && (!load.bag || load.bag === 'bag0')) box(body, 1.15, 1.7, .08, L.cape, 0, 1.25, -.82).rotation.x = .18;
    for (let i = 0; i < 2; i++) parts.tails.push(box(body, .2, .09, 1, '#f4e9cf', -.15 + i * .34, 2.14 - i * .14, -.75));
    const gun = SR.makeGun(load.weapon || 'scissors', G); gun.position.set(0, -.95, .35); gun.rotation.x = .7; parts.arms[0].add(gun); parts.gun = gun;
    if (!load.weapon) { gun.clear(); box(gun, .16, .42, .2, '#6b4a2e', 0, -.3, -.1); for (const s of [-1, 1]) { box(gun, .1, .1, 1.4, G.blade, s * .14, .05, .8).rotation.y = s * .18; box(gun, .3, .3, .1, G.color, s * .3, .05, 0); } }
    parts.arms[0].rotation.x = -.7;
    parts.glider = SR.makeGlider(load.glider); parts.glider.position.y = 4.2; parts.glider.visible = false; root.add(parts.glider);
  };
  return parts;
};
/* حركات الاستعراض */
SR.animate = (hero, t, dance, amount) => {
  const b = hero.body; b.position.set(0, 0, 0); if (hero.legs[0]) hero.legs.forEach(l => l.rotation.x = 0); b.rotation.set(0, 0, 0);
  const [a0, a1] = hero.arms; if (!a0) return;
  a0.rotation.set(-.7, 0, 0); a1.rotation.set(Math.sin(t * 1.6) * .06, 0, 0);
  hero.tails.forEach((s, i) => s.rotation.x = .15 + Math.sin(t * 7 + i * 2) * .18);
  if (amount <= 0) { b.position.y = Math.sin(t * 2) * .03; return; }
  if (dance === 'wave') { a1.rotation.z = 2.5 + Math.sin(t * 10) * .4; }
  if (dance === 'jump') { b.position.y = Math.abs(Math.sin(t * 6)) * 1.1; a1.rotation.z = 2.6; a0.rotation.z = -2.2; }
  if (dance === 'spin') { b.rotation.y = t * 9; a1.rotation.z = 1.5; a0.rotation.set(0, 0, -1.5); }
  if (dance === 'flip') { const u = (t * 1.4) % 1; b.rotation.x = -u * Math.PI * 2; b.position.y = Math.sin(u * Math.PI) * 2.2; }
  if (dance === 'robot') { const q = Math.floor(t * 4) % 4; a1.rotation.x = q % 2 ? -1.5 : 0; a0.rotation.x = q % 2 ? 0 : -1.5; b.rotation.y = (q - 1.5) * .3; }
  if (dance === 'clap') { const c = Math.abs(Math.sin(t * 9)); a0.rotation.set(-1.5, 0, c * .5); a1.rotation.set(-1.5, 0, -c * .5); }
  if (dance === 'hero') { a1.rotation.set(0, 0, 3); a0.rotation.set(0, 0, -.6); b.position.y = Math.abs(Math.sin(t * 3)) * .2; }
  if (dance === 'float') { b.position.y = 1 + Math.sin(t * 3) * .4; a1.rotation.z = 1.4; a0.rotation.set(0, 0, -1.4); b.rotation.y = t * 1.5; }
  if (dance === 'shuffle') { b.position.x = Math.sin(t * 6) * .6; b.rotation.z = -Math.sin(t * 6) * .15; hero.legs[0].rotation.x = Math.sin(t * 12) * .8; hero.legs[1].rotation.x = -Math.sin(t * 12) * .8; }
  if (dance === 'salute') { a1.rotation.set(-2.3, 0, -.6); b.rotation.x = -.05; }
  if (dance === 'tornado') { b.rotation.y = t * 16; b.position.y = .5 + Math.sin(t * 8) * .5; a1.rotation.z = 2.8; a0.rotation.z = -2.8; }
  if (dance === 'groove') { b.rotation.y = Math.sin(t * 4) * .7; b.rotation.z = Math.sin(t * 8) * .14; a1.rotation.z = 1.6 + Math.sin(t * 8); a0.rotation.z = -1.2 + Math.sin(t * 8); }
};
})();
