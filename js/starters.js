/* ثلاث مابات مجانية مدمجة (DE3). يقرأها المتصفح والخادم معاً */
(function (root) {
const SR = root.SR = root.SR || {};
function build(code, name, fill) {
  const objects = [];
  let n = 0;
  const add = (type, pos, scale, extra) => {
    const o = Object.assign({ id:code.slice(0, 2) + (++n), type, pos, rot:[0, 0, 0], scale:scale || [1, 1, 1], paidItem:null }, extra);
    if (o.paidItem) o.paidItem = Object.assign({ id:o.id, cur:'gold', repeat:false }, o.paidItem);
    objects.push(o); return o;
  };
  fill(add);
  return { version:1, code, name, creatorId:'DE3', starter:true, objects };
}
/* الأبعاد الأصلية: منصة 6×.6×6، جدار 8×3×.6، فخ 3×.4×3، متجر 2×2×2 */
const deck = (add, x, z, top, w, d, color) => add('platform', [x, top - .3, z], [w / 6, 1, d / 6], color ? { color } : {});
const stairs = (add, x, z, from, to, dir) => { const k = Math.ceil((to - from) / .8); for (let i = 1; i <= k; i++) { const h = from + (to - from) * i / k; add('platform', [x, h - .3, z + dir * (i - 1) * 1.6], [4 / 6, 1, 1.6 / 6], { color:'#b98a52' }); } };

const arena = build('ARENA001', 'ساحة المقصات', add => {
  add('spawn', [0, .1, 26]);
  stairs(add, -10, 20, 0, 3.2, -1);
  deck(add, -10, 9, 3.2, 14, 10);
  deck(add, 14, 9, 3.2, 14, 10);
  add('platform', [2, 2.9, 9], [5 / 6, 1, 4 / 6], { color:'#0ea5e9', move:{ axis:'x', dist:2.6, speed:.9, phase:0 } });
  stairs(add, 17, 5, 3.2, 6.4, -1);
  deck(add, 17, -8, 6.4, 10, 14, '#e3c58e');
  deck(add, -12, -8, 6.4, 12, 14, '#e3c58e');
  add('platform', [2.5, 6.1, -5], [5 / 6, 1, 4 / 6], { color:'#0ea5e9', move:{ axis:'x', dist:6, speed:.7, phase:2 } });
  for (const [x, y, z] of [[-13, 3.2, 8], [15, 3.2, 11], [18, 6.4, -10], [-12, 6.4, -5], [0, 0, -16]]) add('dummy', [x, y + 1.1, z]);
  add('trap', [2, .2, 9], [2, 1, 2]);
  add('loot', [-14, 4, 12]); add('loot', [-15, 7.2, -12]);
  add('finish', [-12, 6.55, -12]);
  add('shop', [6, 1, 24], [1, 1, 1], { color:'#facc15', paidItem:{ name:'ختم ذهبي لاسمك', price:120, perk:'gold_seal' } });
  add('shop', [-4, 1, 24], [1, 1, 1], { color:'#0ea5e9', paidItem:{ name:'مقص قص سريع', price:150, perk:'fast_cut' } });
});

/* # جدار ثابت، M جدار متغير، G بوابة، P لوحة ضغط، S بداية، F نهاية، T فخ */
const MAZE = [
  '###########',
  '#S..#....P#',
  '###.#.###.#',
  '#...M...#.#',
  '#.#####.#.#',
  '#.#T..M.#.#',
  '#.#.###.#.#',
  '#...#...M.#',
  '#####.#####',
  '#P..M.#.GF#',
  '###########'
];
const maze = build('MAZE0001', 'متاهة الكرتون', add => {
  const S = 4.6, at = (i, j) => [(i - 5) * S, (j - 5) * S];
  let m = 0;
  MAZE.forEach((row, j) => [...row].forEach((c, i) => {
    const [x, z] = at(i, j), wall = (extra) => add('wall', [x, 2.8, z], [S / 8, 5.6 / 3, S / .6], extra);
    if (c === '#') wall({});
    if (c === 'M') wall({ color:'#e8742c', move:{ axis:'y', dist:-6, speed:.8, phase:m++ * 1.7 } });
    if (c === 'G') wall({ color:'#7c3aed', link:'gate' });
    if (c === 'P') add('plate', [x, .1, z], [1, 1, 1], { link:'gate' });
    if (c === 'S') add('spawn', [x, .1, z]);
    if (c === 'F') add('finish', [x, .15, z], [1, 1, 1]);
    if (c === 'T') add('trap', [x, .2, z]);
  }));
  add('shop', [at(3, 1)[0], .6, at(3, 1)[1] - 1.4], [.6, .6, .6], { color:'#22d3ee', paidItem:{ name:'كشف المخرج', price:80, perk:'reveal_exit' } });
  add('shop', [at(1, 3)[0] - 1.4, .6, at(1, 3)[1]], [.6, .6, .6], { color:'#f472b6', paidItem:{ name:'إنقاذ من فخ مرة', price:40, perk:'trap_save', repeat:true } });
});

const tower = build('TOWER001', 'برج الورشة', add => {
  add('spawn', [14, .1, 0], null, { rot:[0, Math.PI / 2, 0] });
  add('pillar', [0, 14, 0], [3, 28 / 6, 3], { color:'#8a5a2b' });
  for (let i = 0; i < 15; i++) {
    const a = i * .72, x = Math.cos(a) * 9, z = Math.sin(a) * 9, top = 1.6 * (i + 1);
    const moving = i === 5 || i === 11;
    add('platform', [x, top - .3, z], [5 / 6, 1, 5 / 6], moving ? { color:'#0ea5e9', move:{ axis:'y', dist:.7, speed:1.1, phase:i } } : {});
    if (i === 7) { add('plate', [x - 1.4, top + .1, z], [1, 1, 1], { link:'top' }); add('shop', [x + 1.6, top + .8, z], [.7, .7, .7], { color:'#16a34a', paidItem:{ name:'صندوق إمداد للفريق', price:90, perk:'supply', repeat:true } }); }
    if (i === 9) add('plate', [x, top + .1, z], [1, 1, 1], { link:'top' });
  }
  const a = 15 * .72, x = Math.cos(a) * 9, z = Math.sin(a) * 9;
  deck(add, x, z, 25.6, 8, 8, '#facc15');
  add('finish', [x, 25.75, z]);
  add('wall', [x, 27.2, z], [8 / 8, 1.1, 1], { color:'#7c3aed', link:'top' });
  add('shop', [17, 1, 4], [1, 1, 1], { color:'#f8fafc', paidItem:{ name:'مظلة نزول', price:100, perk:'parachute' } });
});

maze.cam = [5, 19]; // كاميرا عالية فوق الجدران
SR.STARTER_UGC_MAPS = [arena, maze, tower];
SR.STARTER_INFO = { ARENA001:'جسور متحركة، طوابق قتال ودمى قص', MAZE0001:'جدران متغيرة وألغاز ضغط', TOWER001:'صعود عمودي: لوحتان لفتح القمة (أسرع مع الفريق)' };
})(typeof window !== 'undefined' ? window : globalThis);
