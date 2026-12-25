/* الطور الواقعي: خامات إجرائية، إضاءة بيئية، سماء، ومعالجة لاحقة (توهج + ACES). لا يستهلك SR.rand */
window.SR = window.SR || {};
(() => {
let saved = {};
try { saved = JSON.parse(localStorage.getItem('shatterRoyale.v1')).settings || {}; } catch (e) { /* أول تشغيل */ }
/* toon هو الافتراضي، ويشارك الواقعي نفس خط الرسم الناعم */
const style = saved.look2 || 'carton';
SR.real = style !== 'paper';
SR.carton = style === 'carton';
SR.toon = style === 'toon' || SR.carton;
const R = SR.look = {};

/* عشوائية خاصة بالشكل فقط، منفصلة عن عشوائية العالم */
let seed = 20261;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const reseed = s => { seed = s % 2147483646 + 1; };
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
R.hash = hash;

/* ضوضاء قيمية قابلة للتكرار دون حواف */
function noise(x, y, per) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const h = (a, b) => hash(((a % per) + per) % per, ((b % per) + per) % per);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
const fbm = (u, v, base) => noise(u * base, v * base, base) * .55 + noise(u * base * 3, v * base * 3, base * 3) * .3 + noise(u * base * 9, v * base * 9, base * 9) * .15;

const SIZE = 256;
function canvas(size = SIZE) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }
/* تلوين كل بكسل من دالة (u,v) ترجع [سطوع, ارتفاع] */
function paint(color, fn) {
  const base = new THREE.Color(color), c = canvas(), h = canvas();
  const g = c.getContext('2d'), gh = h.getContext('2d');
  const a = g.createImageData(SIZE, SIZE), b = gh.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const [k, height, tint] = fn(x / SIZE, y / SIZE), o = (y * SIZE + x) * 4, col = tint || base;
    a.data[o] = Math.min(255, col.r * 255 * k); a.data[o+1] = Math.min(255, col.g * 255 * k); a.data[o+2] = Math.min(255, col.b * 255 * k); a.data[o+3] = 255;
    b.data[o] = b.data[o+1] = b.data[o+2] = Math.max(0, Math.min(255, height * 255)); b.data[o+3] = 255;
  }
  g.putImageData(a, 0, 0); gh.putImageData(b, 0, 0);
  return [c, h];
}
function normalFrom(height, strength) {
  const src = height.getContext('2d').getImageData(0, 0, SIZE, SIZE).data, c = canvas(), g = c.getContext('2d'), out = g.createImageData(SIZE, SIZE);
  const at = (x, y) => src[(((y + SIZE) % SIZE) * SIZE + (x + SIZE) % SIZE) * 4] / 255;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, len = Math.hypot(dx, dy, 1), o = (y * SIZE + x) * 4;
    out.data[o] = (dx / len * .5 + .5) * 255; out.data[o+1] = (dy / len * .5 + .5) * 255; out.data[o+2] = (1 / len * .5 + .5) * 255; out.data[o+3] = 255;
  }
  g.putImageData(out, 0, 0); return c;
}
function texture(c, color) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (color) t.encoding = THREE.sRGBEncoding;
  return t;
}

/* ---------- أنواع الأسطح ---------- */
const WOOD = ['#a9783f','#8a5a2b','#4a3320','#3a2a1a','#b9925f','#6b4a2e','#5a3d22'];
const KINDS = {
  wood:{ tile:3, rough:.82, bump:2.5, draw:color => paint(color, (u, v) => {
    const plank = Math.floor(u * 5), gap = (u * 5) % 1 < .04 ? .45 : 1, grain = fbm(u * 3, v * .5 + hash(plank, 3), 8), knot = noise(u * 24, v * 7, 24);
    return [(.78 + grain * .42 + hash(plank, 1) * .12) * gap * (knot > .86 ? .8 : 1), grain * .5 + (gap < 1 ? 0 : .4)];
  }) },
  grass:{ tile:7, rough:.96, bump:3, draw:color => paint(color, (u, v) => { const n = fbm(u, v, 6), f = noise(u * 90, v * 90, 90); return [.62 + n * .55 + f * .22, f * .7 + n * .3]; }) },
  soil:{ tile:8, rough:.95, bump:3, draw:color => paint(color, (u, v) => { const n = fbm(u, v, 5), f = noise(u * 70, v * 70, 70); return [.74 + n * .42 + (f > .78 ? .18 : f < .2 ? -.12 : 0), n * .6 + (f > .78 ? .4 : 0)]; }) },
  snow:{ tile:9, rough:.6, bump:1.5, draw:color => paint(color, (u, v) => { const n = fbm(u, v, 5); return [.9 + n * .18, n]; }) },
  stone:{ tile:4, rough:.85, bump:4, draw:color => paint(color, (u, v) => {
    const row = Math.floor(v * 6), x = u * 4 + (row % 2) * .5, joint = x % 1 < .035 || (v * 6) % 1 < .06, n = fbm(u, v, 7);
    return [joint ? .55 : .82 + n * .3 + hash(Math.floor(x) % 4, row) * .16, joint ? .1 : .6 + n * .4];
  }) },
  asphalt:{ tile:6, rough:.9, bump:2, draw:color => paint(color, (u, v) => { const f = noise(u * 100, v * 100, 100), n = fbm(u, v, 4); return [.55 + n * .28 + f * .35, f]; }) },
  rock:{ tile:14, rough:.95, bump:5, draw:color => paint(color, (u, v) => { const n = fbm(u, v, 4), s = noise(u * 2, v * 22 + n * 4, 22); return [.55 + n * .6 + s * .25, n * .7 + s * .3]; }) },
  leaves:{ tile:2.5, rough:.85, bump:4, draw:color => paint(color, (u, v) => { const a = noise(u * 22, v * 22, 22), b = noise(u * 46, v * 46, 46); return [.45 + a * .55 + b * .45, a * .5 + b * .5]; }) },
  water:{ tile:30, rough:.12, bump:1.6, draw:color => paint(color, (u, v) => { const n = fbm(u, v, 6); return [.9 + n * .2, n]; }) },
  plaster:{ tile:3.5, rough:.9, bump:1.5, draw:color => paint(color, (u, v) => { const n = fbm(u, v, 5), f = noise(u * 80, v * 80, 80); return [.85 + n * .22 + f * .08, f * .4 + n * .3]; }) }
};
function facade(color) {
  const [c, h] = KINDS.plaster.draw(color), g = c.getContext('2d'), gh = h.getContext('2d');
  const rect = (ctx, style, x, y, w, ht) => { ctx.fillStyle = style; ctx.fillRect(x, y, w, ht); };
  const stains = g.createLinearGradient(0, 0, 0, SIZE);
  stains.addColorStop(0, 'rgba(60,40,20,.28)'); stains.addColorStop(.22, 'rgba(60,40,20,0)'); stains.addColorStop(.82, 'rgba(40,30,20,0)'); stains.addColorStop(1, 'rgba(40,30,20,.3)');
  g.fillStyle = stains; g.fillRect(0, 0, SIZE, SIZE);
  rect(g, 'rgba(0,0,0,.35)', 72, 60, 118, 144); rect(g, '#d8d2c4', 66, 50, 124, 148); rect(gh, '#fff', 66, 50, 124, 148);
  const glass = g.createLinearGradient(76, 60, 180, 188);
  glass.addColorStop(0, '#9fc3da'); glass.addColorStop(.45, '#3d5b73'); glass.addColorStop(.55, '#587a93'); glass.addColorStop(1, '#18242f');
  rect(g, glass, 76, 60, 104, 128); rect(gh, '#333', 76, 60, 104, 128);
  rect(g, '#d8d2c4', 125, 60, 7, 128); rect(gh, '#ccc', 125, 60, 7, 128); rect(g, '#d8d2c4', 76, 110, 104, 6); rect(gh, '#ccc', 76, 110, 104, 6);
  rect(g, '#b8ae9a', 56, 196, 144, 14); rect(gh, '#fff', 56, 196, 144, 14); rect(g, 'rgba(0,0,0,.25)', 60, 210, 140, 7);
  rect(g, 'rgba(0,0,0,.22)', 0, 244, SIZE, 12); rect(gh, '#eee', 0, 244, SIZE, 12);
  return [c, h];
}
const hsl = {};
const kindOf = (color, windows) => {
  if (windows) return 'facade';
  if (WOOD.includes(color)) return 'wood';
  if (['#d9b98a','#c9a877','#9c8a6a','#f4e9cf'].includes(color)) return 'stone';
  if (['#77716a','#6e6a66'].includes(color)) return 'asphalt';
  if (['#c99a62','#b58552'].includes(color)) return 'rock';
  if (['#6fae4f','#f3a6c8'].includes(color)) return 'leaves';
  if (R.seas.includes(color)) return 'water';
  if (!R.grounds.includes(color)) return 'plaster';
  const c = new THREE.Color(color).getHSL(hsl);
  return c.l > .8 ? 'snow' : c.h > .18 && c.h < .45 ? 'grass' : 'soil';
};
R.grounds = []; R.seas = [];
const cache = {};
R.material = (color, windows, force) => {
  const kind = force || kindOf(color, windows), key = color + kind;
  if (cache[key]) return cache[key];
  if (SR.toon) { const t = (SR.carton ? R.cartonSurface : R.toonSurface)(color, kind); if (kind === 'water') R.water = t; return cache[key] = t; }
  const K = KINDS[kind === 'facade' ? 'plaster' : kind];
  /* ألوان أهدأ لتبدو طبيعية */
  const col = new THREE.Color(color).getHSL(hsl), soft = '#' + new THREE.Color().setHSL(hsl.h, col.s * (kind === 'water' ? 1 : kind === 'grass' ? .95 : .75), col.l * ({ facade:.95, grass:.68, soil:.82, snow:.96, stone:.88 }[kind] || 1)).getHexString();
  reseed(color.length * 31 + kind.length);
  const [c, h] = kind === 'facade' ? facade(soft) : K.draw(soft);
  const m = new THREE.MeshStandardMaterial({ map:texture(c, true), normalMap:texture(normalFrom(h, K.bump), false), roughness:kind === 'facade' ? .72 : K.rough, metalness:kind === 'water' ? .25 : 0, envMapIntensity:kind === 'water' ? 1.3 : .5 });
  m.userData.tile = K.tile; m.userData.kind = kind;
  if (kind === 'water') R.water = m;
  return cache[key] = m;
};
/* تكرار الخامة حسب أبعاد الصندوق الحقيقية (6 رؤوس لكل وجه) */
R.scaleUV = (geo, w, h, d, tile, whole) => {
  const uv = geo.attributes.uv, per = uv.count / 6;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = dims[Math.floor(i / per)];
    const su = whole ? Math.max(1, Math.round(a / tile)) : a / tile, sv = whole ? Math.max(1, Math.round(b / tile)) : b / tile;
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  return geo;
};

/* ---------- أشكال ناعمة ---------- */
const rounded = {};
R.rbox = (w, h, d, seg = 6, round) => {
  const key = w + ',' + h + ',' + d + ',' + seg + ',' + (round || 0);
  if (rounded[key]) return rounded[key];
  const min = Math.min(w, h, d), max = Math.max(w, h, d), r = SR.carton ? Math.min(.05, min * .12) : round || min * (max / min < 1.15 ? .46 : .34);
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    q.set(Math.max(-w/2 + r, Math.min(w/2 - r, v.x)), Math.max(-h/2 + r, Math.min(h/2 - r, v.y)), Math.max(-d/2 + r, Math.min(d/2 - r, v.z)));
    v.sub(q).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(r).add(q); p.setXYZ(i, v.x, v.y, v.z);
  }
  return rounded[key] = g;
};
let crown = null;
R.crownGeo = () => {
  if (crown) return crown;
  const parts = [[0,0,0,2.2], [1.3,-.4,.5,1.45], [-1.2,-.2,-.6,1.55], [.2,1.3,-.2,1.5], [-.6,.2,1.2,1.3], [.7,.3,-1.3,1.25]];
  const pos = [], nor = [], uv = [], v = new THREE.Vector3();
  for (const [x, y, z, r] of parts) {
    const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + (hash(Math.round(v.x * 7) + Math.round(v.z * 7) * 13, Math.round(v.y * 7)) - .5) * .34;
      v.multiplyScalar(k); pos.push(v.x + x, v.y + y, v.z + z);
      v.normalize(); nor.push(v.x, v.y, v.z); uv.push(t.getX(i) * 3, t.getY(i) * 2);
    }
    g.dispose();
  }
  crown = new THREE.BufferGeometry();
  crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  crown.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return crown;
};
let mountain = null;
R.mountainGeo = () => {
  if (mountain) return mountain;
  if (SR.carton) {
    mountain = new THREE.ConeGeometry(.75, 1, 6, 1).toNonIndexed(); mountain.computeVertexNormals();
    const u = mountain.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 5, u.getY(i) * 3);
    mountain.setAttribute('color', new THREE.Float32BufferAttribute(new Array(mountain.attributes.position.count * 3).fill(1), 3));
    return mountain;
  }
  const g = new THREE.ConeGeometry(.75, 1, 28, 14), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y + .5, a = Math.atan2(z, x);
    const k = 1 + (noise((a + Math.PI) * 5.09, t * 7, 32) - .5) * .55 * (1 - t * .6);
    p.setXYZ(i, x * k, y, z * k);
    const snow = t + (noise((a + Math.PI) * 3.82, t * 3, 24) - .5) * .22 > .72;
    col.push(...(snow ? [1.9, 1.95, 2.1] : t < .3 ? [.62, .72, .5] : [1, 1, 1]));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 3);
  return mountain = g;
};
let mMat = null;
R.mountainMat = () => {
  if (!mMat) { mMat = R.material(SR.toon ? '#c98d55' : '#b58552', false, 'rock').clone(); mMat.vertexColors = true; }
  return mMat;
};
let puff = null;
R.cloud = () => {
  if (SR.toon) return R.toonCloud();
  if (!puff) {
    const c = canvas(), g = c.getContext('2d');
    reseed(77);
    for (let k = 0; k < 60; k++) {
      const x = 50 + rand() * 156, y = 100 + rand() * 60 - Math.sin((x - 50) / 156 * Math.PI) * 30, r = 18 + rand() * 30;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    puff = new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false, fog:false, opacity:.85 });
  }
  return new THREE.Sprite(puff);
};

/* ---------- عشب حول اللاعب ---------- */
R.grass = scene => {
  const MAX = 3600, STEP = 1.1;
  const g = new THREE.BufferGeometry(), pos = [];
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7, x = Math.cos(a) * .22 * (k % 2), z = Math.sin(a) * .22 * (k % 2), dx = Math.cos(a) * .05, dz = Math.sin(a) * .05;
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + dz * 1.5, .26 + k * .05, z - dx * 1.5);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const mesh = new THREE.InstancedMesh(g, SR.toon ? SR.toonMat('#ffffff', { side:THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:1, envMapIntensity:.4 }), MAX);
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0;
  const color = new THREE.Color(); mesh.setColorAt(0, color); scene.add(mesh);
  const d = new THREE.Object3D();
  let lastX = 1e9, lastZ = 1e9, timer = 0;
  return {
    reset() { lastX = 1e9; mesh.count = 0; },
    update(dt, world, x, z, radius) {
      if (!radius || !world) { mesh.count = 0; lastX = 1e9; return; }
      timer -= dt;
      if (timer > 0 && Math.hypot(x - lastX, z - lastZ) < 3) return;
      timer = .6; lastX = x; lastZ = z;
      let n = 0;
      const x0 = Math.floor((x - radius) / STEP), x1 = Math.ceil((x + radius) / STEP), z0 = Math.floor((z - radius) / STEP), z1 = Math.ceil((z + radius) / STEP);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
        const px = i * STEP + hash(i, j) * STEP, pz = j * STEP + hash(j, i + 9) * STEP;
        if (n >= MAX || Math.hypot(px - x, pz - z) > radius) continue;
        const t = world.tileAt(px, pz);
        if (!t || !t.alive || t.warn || !t.grass || t.j === 6 || Math.abs(px - world.cx(t.i)) > 10.6 || Math.abs(pz - world.cx(t.j)) > 10.6 || world.blocked(px, .1, pz)) continue;
        const s = .55 + hash(i + 3, j + 5) * .8;
        d.position.set(px, 0, pz); d.rotation.set(0, hash(i, j + 1) * 6.3, 0); d.scale.set(s, s, s); d.updateMatrix(); mesh.setMatrixAt(n, d.matrix);
        color.set(t.grass).multiplyScalar(.74 + hash(j, i) * .28).convertSRGBToLinear(); mesh.setColorAt(n, color); n++;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    }
  };
};

/* ---------- السماء وإضاءة البيئة ---------- */
const lin = c => new THREE.Color(c).convertSRGBToLinear();
R.sky = () => {
  const m = new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{ top:{ value:lin('#2f6fc4') }, horizon:{ value:lin('#bcd8ee') }, sunDir:{ value:new THREE.Vector3(.4, .6, .3).normalize() }, sunColor:{ value:lin('#fff1d0') }, time:{ value:0 }, direct:{ value:0 }, clouds:{ value:SR.toon ? 0 : 1 } },
    vertexShader:'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader:`uniform vec3 top, horizon, sunDir, sunColor; uniform float time, direct, clouds; varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 q){ float s = 0., a = .5; for (int i=0;i<5;i++){ s += a*n(q); q *= 2.03; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(p);
        vec3 c = mix(horizon, top, pow(clamp(d.y*1.5, 0., 1.), .7));
        float s = max(dot(d, sunDir), 0.);
        c += sunColor * (pow(s, 900.)*6. + pow(s, 30.)*.18);
        if (d.y > 0.) { float cl = smoothstep(.5, .85, fbm(d.xz/(d.y+.18)*1.6 + time*.006)); c = mix(c, vec3(.9) * (.75 + .35*s), cl * smoothstep(0., .18, d.y) * .85 * clouds); }
        if (direct > .5) c = pow(c, vec3(1./2.2));
        gl_FragColor = vec4(c, 1.);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), m);
  mesh.frustumCulled = false;
  return mesh;
};
R.tint = (sky, color, dark) => {
  const u = sky.material.uniforms, base = lin(color);
  if (SR.toon && !dark) base.lerp(lin('#7fd4ff'), .5);
  u.horizon.value.copy(base).lerp(new THREE.Color(1, 1, 1), dark ? 0 : .2);
  u.top.value.copy(base).multiply(dark ? new THREE.Color(.4, .4, .6) : new THREE.Color(.32, .55, .95));
  u.sunColor.value.copy(lin(dark ? '#8d9cc4' : '#fff1d0'));
  return u.horizon.value;
};
let env = null;
R.env = renderer => {
  if (env) return env;
  const s = new THREE.Scene(), sky = R.sky();
  sky.scale.setScalar(.1); s.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(45, 24), new THREE.MeshBasicMaterial({ color:lin('#8a7658') }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -2; s.add(ground);
  const pm = new THREE.PMREMGenerator(renderer);
  env = pm.fromScene(s, .02).texture; pm.dispose();
  return env;
};

/* ---------- المعالجة اللاحقة ---------- */
let post = null;
function buildPost(renderer) {
  const vert = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader:vert, fragmentShader:'varying vec2 v; ' + frag, uniforms, depthTest:false, depthWrite:false });
  const target = (samples) => new THREE.WebGLRenderTarget(4, 4, { type:THREE.HalfFloatType, samples });
  const main = target(renderer.capabilities.isWebGL2 ? 4 : 0), a = target(0), b = target(0);
  const bright = pass('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for(int x=-1;x<=1;x+=2) for(int y=-1;y<=1;y+=2) c += texture2D(t, v + px*vec2(x,y)).rgb; c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(min(c * max(0., l - 1.05) / max(l, .001), vec3(4.)), 1.); }', { t:{ value:null }, px:{ value:new THREE.Vector2() } });
  const blur = pass('uniform sampler2D t; uniform vec2 dir; void main(){ vec3 c = texture2D(t, v).rgb*.227; c += (texture2D(t, v+dir*1.385).rgb + texture2D(t, v-dir*1.385).rgb)*.316; c += (texture2D(t, v+dir*3.23).rgb + texture2D(t, v-dir*3.23).rgb)*.0705; gl_FragColor = vec4(c,1.); }', { t:{ value:null }, dir:{ value:new THREE.Vector2() } });
  const out = pass(`uniform sampler2D t, glow;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
    void main(){
      vec3 c = texture2D(t, v).rgb + texture2D(glow, v).rgb * .55;
      c = aces(c * .84);
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, 1.08);
      vec2 d = v - .5; c *= 1. - dot(d,d) * .32;
      gl_FragColor = vec4(pow(c, vec3(1./2.2)), 1.);
    }`, { t:{ value:null }, glow:{ value:null } });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), out);
  quad.frustumCulled = false; scene.add(quad);
  const size = new THREE.Vector2();
  let w = 0, h = 0;
  const run = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  return (world, camera) => {
    renderer.getDrawingBufferSize(size);
    if (size.x !== w || size.y !== h) {
      w = size.x; h = size.y; main.setSize(w, h);
      const qw = Math.max(2, w >> 2), qh = Math.max(2, h >> 2); a.setSize(qw, qh); b.setSize(qw, qh);
    }
    renderer.setRenderTarget(main); renderer.render(world, camera);
    bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / w, 1 / h); run(bright, a);
    for (let i = 1; i <= 2; i++) {
      blur.uniforms.t.value = a.texture; blur.uniforms.dir.value.set(i / a.width, 0); run(blur, b);
      blur.uniforms.t.value = b.texture; blur.uniforms.dir.value.set(0, i / a.height); run(blur, a);
    }
    out.uniforms.t.value = main.texture; out.uniforms.glow.value = a.texture; run(out, null);
  };
}
/* رسم المشهد: مع معالجة لاحقة للجودات العالية، ومباشر للمنخفضة */
R.render = (renderer, scene, camera, sky, cine) => {
  if (!SR.real) return renderer.render(scene, camera);
  if (sky) { sky.position.copy(camera.position); sky.material.uniforms.time.value = performance.now() / 1000; sky.material.uniforms.direct.value = cine ? 0 : 1; }
  if (R.water) { const t = performance.now() / 1000; (R.water.normalMap || R.water.map).offset.set(t * .012, t * .007); }
  if (!cine) return renderer.render(scene, camera);
  if (!post) post = buildPost(renderer);
  post(scene, camera);
};
})();
