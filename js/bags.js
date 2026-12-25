/* الشنط: أشكال وألوان (شكلية فقط، وسعتها كلها 6 أسلحة)، وشنطة جديدة كل 14 يوماً */
window.SR = window.SR || {};
(() => {
const box = SR.gunBox, DARK = '#3a2412', GOLD = '#ffd54a', PAPER = '#f4e9cf';
SR.BAG_SIZE = 6;
const SHAPES = {
  school:(g, a, b) => { box(g, .72, .82, .36, a, 0, 0, 0); box(g, .52, .3, .14, b, 0, -.18, -.22); box(g, .74, .16, .4, b, 0, .36, 0); },
  crate:(g, a, b) => { box(g, .84, .84, .5, a, 0, 0, -.06); for (const r of [.78, -.78]) box(g, 1.05, .1, .06, b, 0, 0, -.34).rotation.z = r; for (const y of [-.38, .38]) box(g, .9, .12, .56, b, 0, y, -.06); },
  parcel:(g, a, b) => { box(g, .9, .66, .5, a, 0, 0, -.06); box(g, .16, .7, .54, b, 0, 0, -.06); box(g, .94, .14, .54, b, 0, 0, -.06); for (const s of [-1, 1]) box(g, .24, .1, .1, b, s * .14, .42, -.06).rotation.z = s * .5; },
  rocket:(g, a, b) => { for (const s of [-1, 1]) { box(g, .36, .95, .36, a, s * .24, .02, -.08); box(g, .24, .24, .24, b, s * .24, .58, -.08).rotation.z = .78; box(g, .22, .14, .22, DARK, s * .24, -.52, -.08); box(g, .14, .3, .14, '#f97316', s * .24, -.72, -.08); box(g, .08, .18, .08, GOLD, s * .24, -.92, -.08); } box(g, .2, .3, .2, b, 0, 0, -.06); },
  wings:(g, a, b) => { box(g, .36, .5, .22, b, 0, 0, 0); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(g, .95 - k * .13, .2, .07, k % 2 ? b : a, s * (.66 - k * .05), .38 - k * .21, -.1).rotation.z = s * (.45 - k * .16); },
  shell:(g, a, b) => { box(g, .96, 1.02, .24, b, 0, 0, 0); box(g, .8, .86, .24, a, 0, 0, -.18); box(g, .5, .56, .2, a, 0, 0, -.34); for (const [x, y] of [[0,0],[-.22,.24],[.22,-.24],[.22,.24],[-.22,-.24]]) box(g, .18, .18, .06, b, x, y, -.45).rotation.z = .78; },
  barrel:(g, a, b) => { box(g, .66, .96, .56, a, 0, 0, -.1); for (const y of [-.3, .3]) box(g, .72, .1, .62, b, 0, y, -.1); box(g, .4, .08, .36, DARK, 0, .52, -.1); },
  gift:(g, a, b) => { box(g, .76, .76, .52, a, 0, 0, -.08); box(g, .14, .8, .56, b, 0, 0, -.08); box(g, .8, .14, .56, b, 0, 0, -.08); for (const s of [-1, 1]) box(g, .36, .2, .14, b, s * .18, .5, -.08).rotation.z = s * .5; },
  teddy:(g, a, b) => { box(g, .58, .54, .36, a, 0, -.2, -.06); box(g, .52, .46, .4, a, 0, .3, -.08); for (const s of [-1, 1]) { box(g, .2, .2, .14, a, s * .24, .58, -.08); box(g, .1, .1, .05, DARK, s * .12, .36, -.3); box(g, .2, .34, .18, a, s * .34, -.14, -.12).rotation.z = s * .5; } box(g, .22, .16, .08, b, 0, .22, -.3); box(g, .28, .28, .06, b, 0, -.22, -.26); },
  guitar:(g, a, b) => { const k = new THREE.Group(); k.rotation.z = -.6; g.add(k); box(k, .7, .6, .22, a, 0, -.36, -.06); box(k, .52, .42, .22, a, 0, .1, -.06); box(k, .18, .18, .05, DARK, 0, -.22, -.19); box(k, .12, .82, .12, b, 0, .68, -.06); box(k, .24, .22, .14, DARK, 0, 1.18, -.06); },
  quiver:(g, a, b) => { const k = new THREE.Group(); k.rotation.z = -.45; g.add(k); box(k, .36, 1.05, .32, a, 0, -.1, -.04); for (const y of [-.45, .3]) box(k, .4, .1, .36, b, 0, y, -.04); for (const x of [-.1, 0, .1]) { box(k, .05, .5, .05, DARK, x, .62, -.04); box(k, .14, .18, .05, b, x, .88 + x * .5, -.04); } },
  heart:(g, a, b) => { box(g, .6, .6, .32, a, 0, -.08, -.05).rotation.z = .785; for (const s of [-1, 1]) box(g, .5, .5, .32, a, s * .22, .18, -.05).rotation.z = .785 * s; box(g, .14, .34, .06, b, -.2, .14, -.23).rotation.z = -.5; },
  star:(g, a, b) => { for (let k = 0; k < 5; k++) { const t = k / 5 * Math.PI * 2; box(g, .26, .62, .2, a, -Math.sin(t) * .34, Math.cos(t) * .34, -.04).rotation.z = t; } box(g, .48, .48, .28, b, 0, 0, -.06).rotation.z = .3; },
  chest:(g, a, b) => { box(g, .92, .5, .48, a, 0, -.16, -.08); box(g, .98, .32, .52, a, 0, .26, -.08); box(g, 1, .08, .56, b, 0, .09, -.08); for (const s of [-1, 1]) box(g, .09, .84, .56, b, s * .34, 0, -.08); box(g, .18, .22, .08, GOLD, 0, .05, -.37); },
  scroll:(g, a, b) => { const k = new THREE.Group(); k.rotation.z = 1.15; g.add(k); box(k, .4, 1.25, .4, a, 0, 0, -.08); for (const y of [-.7, .7]) box(k, .5, .18, .5, b, 0, y, -.08); box(k, .44, .16, .44, b, 0, 0, -.08); },
  drone:(g, a, b) => { box(g, .46, .46, .26, a, 0, 0, -.06); box(g, .2, .2, .06, '#5ef2e0', 0, 0, -.22); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { box(g, .5, .08, .08, DARK, sx * .34, sy * .28, -.06).rotation.z = sx * sy * .6; box(g, .36, .05, .3, b, sx * .58, sy * .46, -.06); } }
};
SR.makeBag = look => { const g = new THREE.Group(); (SHAPES[look.shape] || SHAPES.school)(g, look.a, look.b); return g; };

SR.CATS.splice(1, 0, ['bag', 'الشنط']);
SR.DEFAULTS.bag = 'bag0';
const add = (id, name, rarity, price, cur, shape, a, b, extra) => SR.ITEMS.push(Object.assign({ id, cat:'bag', name, rarity, price, cur, look:{ shape, a, b } }, extra));
add('bag0', 'شنطة الكشّاف', 'common', 0, 'gold', 'school', '#8a5a2b', '#c9a877');
[['crate','صندوق الشحن','common',400,'#b98a52','#6b4a2e'],['parcel','الطرد البريدي','common',600,'#c9a877','#dc2626'],['school','حقيبة المدرسة الحمراء','common',500,'#dc2626','#fde047'],['barrel','برميل المصنع','common',800,'#a16207','#475569'],
 ['quiver','جعبة السهام','rare',1200,'#7c4a21','#16a34a'],['gift','صندوق الهدية','rare',1400,'#ec4899','#fde047'],['teddy','الدب المرافق','rare',1800,'#b7793e','#f4e9cf'],['scroll','لفافة الخرائط','rare',1600,'#f4e9cf','#8a5a2b'],
 ['shell','درع السلحفاة','epic',3200,'#65a30d','#365314'],['guitar','جيتار الحارة','epic',3600,'#d97706','#3a2412'],['chest','صندوق الكنز','epic',4200,'#92400e','#facc15'],['heart','قلب الكرتون','epic',3000,'#e11d48','#fecdd3']
].forEach(([shape, name, rarity, price, a, b], i) => add('bg' + i, name, rarity, price, 'gold', shape, a, b));
[['rocket','نفاثة الأوريغامي','legendary',180,'#e2e8f0','#ef4444'],['wings','جناحا النسر','legendary',220,'#f8fafc','#facc15'],['star','نجمة الأسطورة','epic',120,'#facc15','#f97316'],['drone','الطائرة المرافقة','legendary',160,'#475569','#22d3ee']
].forEach(([shape, name, rarity, price, a, b], i) => add('bm' + i, name, rarity, price, 'gems', shape, a, b));

/* شنطة جديدة كل 14 يوماً من يوم الافتتاح */
const START = Date.UTC(2026, 11, 25) / 864e5;
const NEW = [['wings','أجنحة الافتتاح','#38bdf8','#f0f9ff'],['rocket','نفاثة الليل','#312e81','#a78bfa'],['chest','كنز الربيع','#166534','#fbbf24'],['teddy','دب الثلج','#f8fafc','#60a5fa'],['star','نجمة الوردي','#f472b6','#fdf2f8'],['shell','درع اللهب','#ea580c','#7f1d1d'],
 ['gift','هدية العيد','#059669','#fef08a'],['drone','درون الصقر','#1f2937','#f43f5e'],['guitar','جيتار النيون','#7c3aed','#22ff88'],['heart','قلب الجليد','#0ea5e9','#e0f2fe'],['barrel','برميل القراصنة','#44403c','#facc15'],['quiver','جعبة التنين','#b91c1c','#fde047'],
 ['scroll','لفافة الأسرار','#7e22ce','#fbbf24'],['parcel','طرد الذهب','#fbbf24','#92400e'],['crate','صندوق النمر','#f97316','#18181b'],['wings','أجنحة الظلام','#27272a','#a21caf'],['rocket','نفاثة الشمس','#facc15','#ea580c'],['chest','كنز البحار','#155e75','#67e8f9'],
 ['shell','درع الزمرد','#10b981','#064e3b'],['star','نجمة الفضاء','#c4b5fd','#4c1d95'],['teddy','دب العسل','#f59e0b','#fef3c7'],['drone','درون المستقبل','#e2e8f0','#06b6d4'],['wings','أجنحة الفينيق','#ef4444','#fbbf24'],['gift','هدية الملك','#6d28d9','#facc15'],['heart','قلب البطل','#dc2626','#fbbf24'],['guitar','جيتار الأسطورة','#facc15','#7f1d1d']];
const n = new Date(), today = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
const out = Math.max(1, Math.min(NEW.length, Math.floor((today - START) / 14) + 1));
NEW.slice(0, out).forEach(([shape, name, a, b], i) => i % 2 ? add('bn' + i, name, 'legendary', 150, 'gems', shape, a, b) : add('bn' + i, name, 'epic', 3500, 'gold', shape, a, b));
SR.newBags = { latest:SR.item('bn' + (out - 1)), count:out, daysLeft:out >= NEW.length ? 0 : Math.max(1, START + out * 14 - today) };
})();
