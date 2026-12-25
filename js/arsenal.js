/* الترسانة: أسلحة جديدة، سلاح ينزل كل 14 يوماً، أشكال السلاح على الأرض، وأشكال وألوان المتجر */
window.SR = window.SR || {};
(() => {
const box = SR.gunBox, W = SR.WEAPONS;
const add = (id, name, short, model, color, stats) => { const w = Object.assign({ id, name, short, model, color, sfx:'smg', size:.18, clip:12, reserve:60, speed:90, spread:.02, rate:.3, dmg:15 }, stats); W.push(w); return w; };
W.forEach(w => w.model = w.id);

add('fist', 'قبضة اليد', 'اليد', 'fist', '#f4e9cf', { melee:2.6, dmg:12, rate:.45, clip:Infinity, reserve:0, sfx:'blade' });
add('pistol', 'مسدس الدباسة', 'المسدس', 'pistol', '#64748b', { dmg:16, rate:.28, clip:12, reserve:72 });
add('rifle', 'بندقية الورق الهجومية', 'الهجومية', 'rifle', '#4d7c0f', { dmg:14, rate:.14, clip:30, reserve:120, speed:120, spread:.018 });
add('lmg', 'رشاش الصندوق الثقيل', 'الثقيل', 'lmg', '#57534e', { dmg:12, rate:.1, clip:75, reserve:225, spread:.04 });
add('revolver', 'مسدس البكرة', 'البكرة', 'revolver', '#b45309', { dmg:34, rate:.55, clip:6, reserve:36, speed:130, spread:.006, sfx:'sniper' });
add('hammer', 'مطرقة الكرتون', 'المطرقة', 'hammer', '#dc2626', { melee:4, dmg:70, rate:.95, clip:Infinity, reserve:0, sfx:'blade' });
add('spear', 'رمح الأنبوب', 'الرمح', 'spear', '#0891b2', { melee:6, dmg:38, rate:.6, clip:Infinity, reserve:0, sfx:'blade' });
add('sling', 'مقلاع المطاط', 'المقلاع', 'sling', '#ca8a04', { dmg:30, rate:.6, clip:10, reserve:50, speed:70, size:.35, sfx:'glue' });
add('bazooka', 'بازوكا أنبوب الملصقات', 'البازوكا', 'bazooka', '#166534', { dmg:65, rate:1.4, clip:3, reserve:12, speed:50, splash:6, size:.6, sfx:'launcher' });
add('paint', 'بخاخ الدهان', 'البخاخ', 'sprayer', '#7c3aed', { dmg:5, rate:.07, clip:80, reserve:240, speed:40, spread:.09, range:.32, pellets:2, size:.3, sfx:'glue' });

/* سلاح جديد كل 14 يوماً ابتداءً من يوم الافتتاح */
const START = Date.UTC(2026, 11, 25) / 864e5;
const NEW = [['دبّاسة البرق','pistol','#facc15'],['نافخة القصاصات','shotgun','#ec4899'],['مطرقة البريد','hammer','#2563eb'],['قناص المسطرة','sniper','#f97316'],['رشاش الخرز','smg','#06b6d4'],['رمح القلم','spear','#eab308'],
  ['بازوكا الهدايا','bazooka','#be123c'],['بكرة الذهب','revolver','#fbbf24'],['هجومية الليل','rifle','#1e1b4b'],['مقلاع العنقود','sling','#16a34a'],['مدفع المناديل','minigun','#f4f4f5'],['قاطعة الفطيرة','cutter','#e11d48'],
  ['قوس المشابك','crossbow','#7e22ce'],['بخاخ الغراء','sprayer','#84cc16'],['صاروخ الأنبوبين','rocket','#0ea5e9'],['ثقيل المصنع','lmg','#9a3412'],['مسدس الفقاعات','pistol','#22d3ee'],['شوزن الأبواب','shotgun','#78350f'],
  ['سيف المنشار','cutter','#475569'],['قاذف العلب','launcher','#65a30d'],['هجومية الصحراء','rifle','#d97706'],['قناص الفضاء','sniper','#8b5cf6'],['مطرقة الرعد','hammer','#0f766e'],['بازوكا التنين','bazooka','#b91c1c'],['رشاش المهرجان','smg','#f43f5e'],['رمح النجوم','spear','#c084fc']];
const n = new Date(), today = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
const out = Math.max(1, Math.min(NEW.length, Math.floor((today - START) / 14) + 1));
NEW.slice(0, out).forEach(([name, model, color], i) => {
  const base = W.find(w => w.id === (model === 'sprayer' ? 'paint' : model === 'cutter' ? 'blade' : model));
  const up = 1 + ((i * 7) % 5 - 2) * .07;
  W.push(Object.assign({}, base, { id:'n' + i, name, short:name.split(' ')[0], model, color, season:undefined, dmg:Math.round(base.dmg * up), rate:+(base.rate * (2 - up) * (up > 1 ? 1.04 : .98)).toFixed(3), fresh:i === out - 1 }));
});
SR.newWeapons = { latest:W.find(w => w.fresh), count:out, total:NEW.length, daysLeft:out >= NEW.length ? 0 : Math.max(1, START + out * 14 - today) };
SR.weapon = id => W.find(w => w.id === id);

/* ---------- المجسمات ---------- */
const WOOD = '#6b4a2e', DARK = '#26262b', PAPER = '#f4e9cf';
const grip = g => box(g, .16, .42, .2, WOOD, 0, -.3, -.1);
const SHAPES = {
  fist:g => box(g, .34, .34, .34, PAPER, 0, 0, 0),
  pistol:(g, c, b) => { grip(g); box(g, .24, .28, .7, c, 0, 0, .15); box(g, .12, .12, .25, b, 0, .03, .6); box(g, .08, .1, .1, DARK, 0, .2, .4); },
  revolver:(g, c, b) => { grip(g); box(g, .2, .24, .4, c, 0, 0, 0); box(g, .4, .4, .34, b, 0, 0, .3).rotation.z = .78; box(g, .14, .14, .75, c, 0, .08, .8); box(g, .06, .14, .08, DARK, 0, .24, 1.12); },
  rifle:(g, c, b) => { grip(g); box(g, .26, .32, 1.1, c, 0, 0, .15); box(g, .12, .12, .8, DARK, 0, .05, 1.05); box(g, .18, .6, .26, b, 0, -.42, .45).rotation.x = -.35; box(g, .22, .34, .45, WOOD, 0, -.08, -.6); box(g, .14, .14, .5, DARK, 0, .27, .15); },
  lmg:(g, c, b) => { grip(g); box(g, .34, .4, 1.1, c, 0, 0, .15); box(g, .16, .16, .9, DARK, 0, .06, 1.1); box(g, .5, .46, .5, b, 0, -.4, .3); for (const s of [-1, 1]) box(g, .07, .55, .07, DARK, s * .2, -.35, 1.2).rotation.z = s * .4; box(g, .3, .38, .45, WOOD, 0, -.05, -.6); },
  hammer:(g, c, b) => { box(g, .18, .18, 1.6, WOOD, 0, 0, .35); box(g, .56, .95, .56, c, 0, 0, 1.25); for (const s of [-1, 1]) box(g, .62, .12, .62, b, 0, s * .5, 1.25); box(g, .24, .24, .3, DARK, 0, 0, -.45); },
  spear:(g, c, b) => { box(g, .12, .12, 2.8, WOOD, 0, 0, .5); box(g, .34, .1, .34, b, 0, 0, 2.0).rotation.y = .78; box(g, .2, .09, .5, b, 0, 0, 2.3); for (const z of [1.55, 1.7]) box(g, .26, .26, .09, c, 0, 0, z); },
  cutter:(g, c, b) => { box(g, .18, .18, .8, WOOD, 0, 0, -.05); box(g, .5, .12, .14, c, 0, 0, .4); box(g, .08, .8, .8, b, 0, 0, .95).rotation.x = .78; box(g, .08, .8, .8, b, 0, 0, .95); box(g, .2, .2, .2, c, 0, 0, .95); },
  sling:(g, c, b) => { box(g, .16, .6, .18, WOOD, 0, -.2, 0); for (const s of [-1, 1]) { box(g, .12, .6, .14, WOOD, s * .24, .3, 0).rotation.z = -s * .45; box(g, .06, .06, .65, c, s * .34, .55, -.3); } box(g, .7, .14, .08, b, 0, .55, -.62); },
  bazooka:(g, c, b) => { grip(g); box(g, .5, .5, 2.2, c, 0, .12, .3); for (const z of [-.75, 1.35]) box(g, .66, .66, .2, b, 0, .12, z); box(g, .34, .34, .4, '#ef4444', 0, .12, 1.6).rotation.z = .78; box(g, .12, .26, .3, DARK, 0, .48, .3); },
  sprayer:(g, c, b) => { grip(g); box(g, .34, .34, .7, c, 0, 0, .1); box(g, .42, .55, .42, b, 0, .42, 0); box(g, .46, .1, .46, DARK, 0, .72, 0); box(g, .14, .14, .5, DARK, 0, 0, .7); box(g, .28, .28, .12, c, 0, 0, .98); }
};
/* إضافات شكلية يضيفها طلاء المتجر على أي سلاح */
const DECO = {
  wings:(g, c, b) => { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(g, .45 - k * .1, .06, .16, k % 2 ? c : b, s * (.34 + k * .05), .12 + k * .1, .25 - k * .2).rotation.z = s * .5; },
  flame:g => ['#dc2626','#f97316','#fde047'].forEach((col, k) => box(g, .3 - k * .06, .3 - k * .06, .3, col, 0, .02, -.55 - k * .26).rotation.z = .78 * (k % 2)),
  star:(g, c, b) => { for (const r of [0, .78]) box(g, .46, .3, .3, b, 0, .32, .25).rotation.z = r; },
  crown:g => { box(g, .34, .1, .3, '#facc15', 0, .3, .2); for (const x of [-.12, 0, .12]) box(g, .08, .18, .08, '#facc15', x, .42, .2); },
  fins:(g, c, b) => { for (let k = 0; k < 4; k++) box(g, .05, .24 - k * .03, .14, b, 0, .3, .55 - k * .24).rotation.x = -.5; },
  teeth:g => { for (let k = 0; k < 4; k++) for (const s of [-1, 1]) box(g, .05, .1, .08, '#ffffff', s * .18, -.16, .2 + k * .15).rotation.x = .78; box(g, .06, .12, .12, '#111827', .19, .08, .55); },
  heart:(g, c) => { for (const s of [-1, 1]) box(g, .05, .2, .2, '#f43f5e', .2, .06, .1 + s * .07).rotation.x = s * .78; },
  horns:g => { for (const s of [-1, 1]) box(g, .09, .42, .09, PAPER, s * .24, .3, .5).rotation.z = -s * .7; },
  flag:(g, c, b) => { box(g, .05, .6, .05, WOOD, 0, .42, -.2); box(g, .04, .26, .4, b, 0, .62, -.4); },
  tape:g => { for (const z of [-.05, .4]) box(g, .44, .46, .13, '#e3c58e', 0, 0, z); }
};
/* نقوش الطلاء */
const patterns = {};
function patternMat(kind, a, b) {
  const key = kind + a + b;
  if (patterns[key]) return patterns[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b;
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (kind === 'stripes') { g.strokeStyle = b; g.lineWidth = 9; for (let x = -64; x < 128; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40, 64); g.stroke(); } }
  if (kind === 'dots') for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) dot(x * 18 + (y % 2) * 9 + 3, y * 18 + 6, 5);
  if (kind === 'camo') for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? b : '#3f3a22'; dot((i * 37) % 64, (i * 23 + 7) % 64, 6 + i % 6); }
  if (kind === 'checker') for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) g.fillRect(x * 16, y * 16, 16, 16);
  if (kind === 'flames') for (let x = 0; x < 64; x += 16) { g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x - 4, 38, x + 8, 14); g.quadraticCurveTo(x + 8, 38, x + 16, 64); g.fill(); }
  const map = new THREE.CanvasTexture(cv); if (SR.real) map.encoding = THREE.sRGBEncoding;
  return patterns[key] = SR.toon ? SR.toonMat('#ffffff', { map }) : SR.real ? new THREE.MeshStandardMaterial({ map, roughness:.6 }) : new THREE.MeshLambertMaterial({ map });
}
const classic = SR.makeGun;
SR.makeGun = (type, look) => {
  const w = SR.weapon(type), model = w ? w.model : type;
  const fresh = w && w.id[0] === 'n';
  const L = fresh && look.color === '#d0d4da' ? { color:w.color, blade:'#e7e5e4' } : look;
  let g;
  if (SHAPES[model]) { g = new THREE.Group(); SHAPES[model](g, L.color, L.blade); }
  else g = classic(model, L);
  if (model === 'fist') return g;
  // الأسلحة الجديدة تحمل لونها الخاص كشريط مميز مهما كان الطلاء
  if (fresh) box(g, .36, .1, .2, w.color, 0, .2, -.05);
  if (L.pattern) {
    const m = patternMat(L.pattern, L.color, L.blade);
    g.children.forEach(o => { if (o.userData.color === L.color) o.material = m; });
  }
  if (L.deco) DECO[L.deco](g, L.color, L.blade);
  return g;
};

/* ---------- أشكال الغنائم على الأرض ---------- */
const ITEM = {
  ammo:g => { box(g, .9, .55, .6, '#a16207', 0, 0, 0); box(g, .94, .16, .64, '#4d7c0f', 0, .02, 0); for (const x of [-.25, 0, .25]) { box(g, .14, .34, .14, '#facc15', x, .42, 0); box(g, .1, .12, .1, '#b45309', x, .64, 0); } },
  health:g => { box(g, 1, .7, .5, '#f8fafc', 0, 0, 0); box(g, .46, .16, .54, '#dc2626', 0, 0, 0); box(g, .16, .46, .54, '#dc2626', 0, 0, 0); box(g, .4, .12, .14, '#991b1b', 0, .42, 0); },
  armor:g => { box(g, .9, .65, .24, '#2563eb', 0, .14, 0); box(g, .64, .64, .22, '#2563eb', 0, -.2, 0).rotation.z = .78; box(g, .18, .7, .3, '#e2e8f0', 0, 0, 0); },
  pin:g => { box(g, .72, .2, .72, '#ea580c', 0, .4, 0); box(g, .4, .5, .4, '#f97316', 0, .08, 0); box(g, .8, .14, .8, '#ea580c', 0, -.2, 0); box(g, .09, .55, .09, '#cbd5e1', 0, -.52, 0); },
  nade:g => { box(g, .62, .72, .62, '#4d7c0f', 0, 0, 0); for (const y of [-.14, .16]) box(g, .68, .08, .68, '#365314', 0, y, 0); box(g, .26, .18, .26, '#a8a29e', 0, .46, 0); box(g, .36, .08, .1, '#facc15', .2, .52, 0); },
  scissors:g => { for (const s of [-1, 1]) { box(g, .12, 1.1, .1, '#cbd5e1', 0, .2, s * .05).rotation.z = s * .35; box(g, .42, .42, .12, '#dc2626', s * .34, -.42, 0); box(g, .18, .18, .14, '#3a2412', s * .34, -.42, 0); } box(g, .14, .14, .2, '#334155', 0, .02, 0); },
  gift:g => { box(g, .8, .72, .8, '#ec4899', 0, 0, 0); box(g, .84, .76, .18, '#fde047', 0, 0, 0); box(g, .18, .76, .84, '#fde047', 0, 0, 0); for (const s of [-1, 1]) box(g, .34, .18, .18, '#fde047', s * .2, .5, 0).rotation.z = s * .5; }
};
/* دمج أجزاء المجسم في شبكة واحدة لكل خامة، لتبقى مئات الغنائم خفيفة */
function bake(source) {
  source.updateMatrixWorld(true);
  const groups = new Map();
  source.traverse(o => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrixWorld);
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(geo);
  });
  return [...groups].map(([mat, geos]) => {
    const merged = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const arr = new Float32Array(geos.reduce((s, x) => s + x.attributes.position.count * size, 0));
      let at = 0;
      for (const x of geos) { if (x.attributes[name]) arr.set(x.attributes[name].array, at); at += x.attributes.position.count * size; }
      merged.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    geos.forEach(x => x.dispose());
    return [merged, mat];
  });
}
const models = {}, rings = {};
let ringGeo = null;
SR.pickupModel = (kind, color) => {
  if (!models[kind]) {
    let src;
    if (kind.startsWith('w:')) {
      const w = SR.weapon(kind.slice(2));
      src = new THREE.Group();
      const gun = SR.makeGun(w.id, { color:w.color, blade:'#e7e5e4' }); gun.rotation.y = Math.PI / 2; gun.position.x = -.4; gun.scale.setScalar(1.15); src.add(gun);
    } else { src = new THREE.Group(); ITEM[kind](src); }
    models[kind] = bake(src);
  }
  const root = new THREE.Group();
  for (const [geo, mat] of models[kind]) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; root.add(m); }
  const ring = new THREE.Mesh(ringGeo || (ringGeo = new THREE.RingGeometry(.75, 1.02, 24).rotateX(-Math.PI / 2)), rings[color] || (rings[color] = new THREE.MeshBasicMaterial({ color:SR.real ? new THREE.Color(color).convertSRGBToLinear() : color, transparent:true, opacity:.75, depthWrite:false })));
  ring.position.y = -.66; root.add(ring);
  return root;
};

/* ---------- أشكال وألوان السلاح في المتجر ---------- */
const sk = (id, name, rarity, price, cur, look) => SR.ITEMS.push({ id, cat:'gun', name, rarity, price, cur, look });
const R = ['common','rare','epic','legendary'];
[['stripes','النمر'],['camo','التمويه'],['dots','النقاط'],['checker','الشطرنج'],['flames','اللهب']].forEach(([pattern, pn], i) =>
  [['البرتقالي','#f97316','#27272a'],['الأزرق','#2563eb','#e0f2fe'],['الوردي','#ec4899','#fdf2f8'],['الزيتي','#65a30d','#fef9c3']].forEach(([cn, color, blade], j) =>
    sk(`pt${i}_${j}`, `${pn} ${cn}`, R[(i + j) % 3], [600, 1200, 2800][(i + j) % 3], 'gold', { color, blade, pattern })));
[['wings','المجنّح'],['flame','النفاث'],['star','النجمي'],['crown','الملكي'],['fins','القرش'],['teeth','المفترس'],['heart','المحبوب'],['horns','الثور'],['flag','القائد'],['tape','المرقّع']].forEach(([deco, n], i) => {
  sk(`dc${i}_0`, `السلاح ${n}`, 'epic', 3000 + i * 200, 'gold', { color:['#0ea5e9','#dc2626','#7c3aed','#f59e0b','#475569'][i % 5], blade:'#f4f4f5', deco });
  sk(`dc${i}_1`, `${n} الأسطوري`, 'legendary', 120 + (i % 3) * 30, 'gems', { color:'#1f2937', blade:['#facc15','#22ff88','#f472b6','#38bdf8','#fb923c'][i % 5], deco, pattern:i % 2 ? 'stripes' : 'flames' });
});
})();
