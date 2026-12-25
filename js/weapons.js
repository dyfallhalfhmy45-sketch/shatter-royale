/* ترسانة الأسلحة + حوض كائنات الطلقات والقصاصات (Object Pooling) */
window.SR = window.SR || {};
SR.WEAPONS = [
  { id:'launcher', name:'قاذف القصاصات', short:'القاذف', dmg:42, rate:0.85, clip:6, reserve:30, speed:55, spread:0.01, splash:4.5, color:'#ff8c42', sfx:'launcher', size:0.45 },
  { id:'smg', name:'رشاش الدبابيس', short:'الرشاش', dmg:9, rate:0.1, clip:30, reserve:150, speed:95, spread:0.035, color:'#d0d4da', sfx:'smg', size:0.16 },
  { id:'sniper', name:'قناص اللاصق الفائق', short:'القناص', dmg:75, rate:1.3, clip:5, reserve:20, speed:190, spread:0, color:'#4ecdc4', sfx:'sniper', size:0.22 },
  { id:'glue', name:'قاذف الأشرطة اللاصقة', short:'اللاصق', dmg:8, rate:0.35, clip:15, reserve:60, speed:50, spread:0.02, slow:3, color:'#9b9b9b', sfx:'glue', size:0.35 },
  { id:'blade', name:'سيف الكرتون الحاد', short:'السيف', dmg:48, rate:0.5, clip:Infinity, reserve:0, melee:4.2, color:'#e8d3a2', sfx:'blade' },
  { id:'shotgun', name:'بندقية القصاصات', short:'الشوزن', dmg:11, rate:.9, clip:6, reserve:36, speed:70, spread:.09, pellets:8, range:.45, color:'#c2410c', sfx:'launcher', size:.2 },
  { id:'minigun', name:'المدفع الدوّار', short:'الدوّار', dmg:7, rate:.055, clip:90, reserve:270, speed:90, spread:.055, color:'#fde047', sfx:'smg', size:.14 },
  { id:'rocket', name:'صاروخ الأوريغامي', short:'الصاروخ', dmg:90, rate:1.8, clip:1, reserve:6, speed:42, spread:0, splash:8, color:'#dc2626', sfx:'launcher', size:.8 },
  { id:'crossbow', name:'قوس الورق', short:'القوس', dmg:55, rate:.9, clip:8, reserve:32, speed:100, spread:.005, color:'#14b8a6', sfx:'glue', size:.25 },
  { id:'snow', name:'قاذف الثلج الورقي', short:'الثلج', dmg:22, rate:0.45, clip:10, reserve:50, speed:60, spread:0.02, splash:3, slow:2, color:'#ffffff', sfx:'snow', size:0.4, season:0 }
];

SR.Pools = class {
  constructor(scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.shots = [];
    const mats = {};
    this.mat = c => mats[c] || (mats[c] = new THREE.MeshBasicMaterial({ color: SR.real ? new THREE.Color(c).convertSRGBToLinear() : c }));
    for (let i = 0; i < 160; i++) {
      const mesh = new THREE.Mesh(geo, this.mat('#ffffff'));
      mesh.visible = false; scene.add(mesh);
      this.shots.push({ mesh, active: false, v: new THREE.Vector3() });
    }
    this.N = 600;
    this.bits = Array.from({ length: this.N }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, s: 0 }));
    this.im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), this.N);
    this.im.frustumCulled = false;
    this.dummy = new THREE.Object3D();
    this.col = new THREE.Color();
    this.next = 0;
    scene.add(this.im);
    this.clear();
  }
  shot(o) {
    const s = this.shots.find(x => !x.active);
    if (!s) return null;
    s.active = true; s.owner = o.owner; s.w = o.w; s.dmg = o.dmg; s.life = o.life || 2.2; s.gravity = o.gravity || 0; s.grenade = !!o.grenade; s.smoke = !!o.smoke;
    s.v.copy(o.vel);
    s.mesh.position.copy(o.pos);
    s.mesh.scale.setScalar(o.size || 0.25);
    s.mesh.material = this.mat(o.color);
    s.mesh.visible = true;
    return s;
  }
  free(s) { s.active = false; s.mesh.visible = false; s.owner = null; }
  burst(pos, color, n = 12, power = 7) {
    const palette = ['#ff5d73', '#ffd54a', '#4ecdc4', '#f4e9cf', '#c9a877'];
    for (let i = 0; i < n; i++) {
      const k = this.next, b = this.bits[k];
      this.next = (k + 1) % this.N;
      b.p.copy(pos);
      b.v.set((Math.random() - 0.5) * power, Math.random() * power, (Math.random() - 0.5) * power);
      b.life = 0.8 + Math.random() * 0.8; b.r = Math.random() * 6; b.s = 0.2 + Math.random() * 0.3;
      this.col.set(color || palette[i % palette.length]); if (SR.real) this.col.convertSRGBToLinear();
      this.im.setColorAt(k, this.col);
    }
    this.im.instanceColor.needsUpdate = true;
  }
  updateBits(dt) {
    const d = this.dummy;
    for (let i = 0; i < this.N; i++) {
      const b = this.bits[i];
      if (b.life > 0) {
        b.life -= dt; b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt); b.p.addScaledVector(b.v, dt); b.r += dt * 6;
        d.position.copy(b.p); d.rotation.set(b.r, b.r * 0.7, 0); d.scale.setScalar(b.life > 0 ? b.s : 0);
      } else d.scale.setScalar(0);
      d.updateMatrix(); this.im.setMatrixAt(i, d.matrix);
    }
    this.im.instanceMatrix.needsUpdate = true;
  }
  clear() {
    this.shots.forEach(s => this.free(s));
    this.bits.forEach(b => b.life = 0);
    this.col.set('#ffffff');
    for (let i = 0; i < this.N; i++) this.im.setColorAt(i, this.col);
    this.updateBits(0);
  }
};
