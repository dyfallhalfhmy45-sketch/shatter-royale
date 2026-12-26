/* ماب موسمي جديد كل 60 يوماً بتاريخ UTC ثابت. الوقت من خادم اللعبة متى توفر (DE3) */
(function (root) {
const SR = root.SR = root.SR || {};
const EPOCH = Date.UTC(2026, 11, 1), LENGTH = 60 * 864e5;
const POOL = [
  ['واحة المقص الذهبي', ['#e9c46a', '#d8a94a'], 1, 1, { sea:'#2a9d8f', trees:.2 }], ['مدينة الأوريغامي', ['#cdb4db', '#b8a0cf'], 2, 2, { towers:.45 }],
  ['جليد اللاصق', ['#e8f4fb', '#c9e2f2'], 2, 1, { sea:'#3a7ca5' }], ['غابة الخريف', ['#c8763c', '#a65f2e'], 1, 0, { trees:.65 }],
  ['ميدان المصانع', ['#a8a29e', '#8f8984'], 1, 2, { towers:.3, sea:'#44403c' }], ['جزر الغروب', ['#f4a261', '#e76f51'], 2, 2, { sea:'#264653', trees:.15 }]
];
let offset = 0, synced = false;
SR.serverNow = () => Date.now() + offset;
SR.rotation = (now = SR.serverNow()) => {
  const index = Math.max(0, Math.floor((now - EPOCH) / LENGTH)), endsAt = EPOCH + (index + 1) * LENGTH;
  return { index, endsAt, left:Math.max(0, endsAt - now), name:POOL[index % POOL.length][0], next:POOL[(index + 1) % POOL.length][0], synced,
    archive:Array.from({ length:index }, (_, i) => ({ index:i, name:POOL[i % POOL.length][0] })).slice(-6) };
};
SR.rotationTheme = index => POOL[index % POOL.length];
if (root.document && root.location.protocol !== 'file:' && !root.location.hostname.endsWith('github.io')) {
  const t0 = Date.now();
  fetch('./api/time').then(r => r.json()).then(j => { offset = j.now - (t0 + Date.now()) / 2; synced = true; }).catch(() => {});
}
})(typeof window !== 'undefined' ? window : globalThis);
