/* إحساس اللعب: غبار، حلقات انفجار، وميض فوهة، اهتزاز كاميرا، علامة إصابة ولافتة إقصاء */
window.SR = window.SR || {};
SR.Juice = class {
  constructor(scene) {
    this.shake = 0; this.pool = []; this.next = 0;
    const tex = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); if (SR.real) t.encoding = THREE.sRGBEncoding; return t; };
    const disc = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    this.maps = {
      puff: tex(g => { const list = [[46,70,28],[76,54,32],[86,82,26],[58,88,24]]; for (const [x,y,r] of list) disc(g, x, y, r + 5, '#8a7a68'); for (const [x,y,r] of list) disc(g, x, y, r, '#fff6e4'); }),
      ring: tex(g => { g.strokeStyle = '#ffd23f'; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); }),
      star: tex(g => { g.fillStyle = '#ffe066'; g.strokeStyle = '#ff8a1f'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 24 : 60, a = i * Math.PI / 8; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); })
    };
    for (let i = 0; i < 90; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent:true, depthWrite:false }));
      s.visible = false; scene.add(s); this.pool.push({ s, life:0 });
    }
    const el = (id, css) => { const d = document.createElement('div'); d.id = id; d.style.cssText = 'position:fixed;left:50%;top:50%;pointer-events:none;z-index:30;opacity:0;' + css; document.body.appendChild(d); return d; };
    this.mark = el('hitmark', 'transform:translate(-50%,-50%);font:700 34px sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000');
    this.mark.textContent = '✕';
    this.banner = el('killbanner', 'top:27%;transform:translate(-50%,-50%);font:800 30px system-ui,sans-serif;color:#ffd23f;white-space:nowrap;direction:rtl;text-shadow:-2px -2px 0 #2b1a10,2px -2px 0 #2b1a10,-2px 2px 0 #2b1a10,2px 2px 0 #2b1a10');
  }
  emit(map, x, y, z, size, grow, life, vx = 0, vy = 0, vz = 0) {
    const p = this.pool[this.next = (this.next + 1) % this.pool.length];
    p.s.material.map = this.maps[map]; p.s.position.set(x, y, z); p.s.visible = true;
    Object.assign(p, { life, max:life, size, grow, vx, vy, vz });
  }
  dust(x, y, z, n = 5, power = 1) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; this.emit('puff', x + Math.cos(a) * .5, y + .3, z + Math.sin(a) * .5, .5 * power, 1.6 * power, .45, Math.cos(a) * 3 * power, 1, Math.sin(a) * 3 * power); }
  }
  boom(pos, distance) {
    this.emit('star', pos.x, pos.y + 1, pos.z, 3, 14, .18);
    this.emit('ring', pos.x, pos.y + .8, pos.z, 1, 28, .35);
    for (let i = 0; i < 10; i++) this.emit('puff', pos.x + Math.random() * 3 - 1.5, pos.y + Math.random() * 2, pos.z + Math.random() * 3 - 1.5, 1.4, 3.5, .5 + Math.random() * .4, Math.random() * 8 - 4, 2 + Math.random() * 4, Math.random() * 8 - 4);
    this.shake = Math.min(1, this.shake + Math.max(0, 1 - distance / 45));
  }
  muzzle(x, y, z) { this.emit('star', x, y, z, .9, 3, .06); }
  anim(node, frames, ms) { if (node.animate) node.animate(frames, { duration:ms, easing:'ease-out' }); }
  hit() { this.anim(this.mark, [{ opacity:1, scale:'1.5' }, { opacity:0, scale:'.8' }], 220); }
  kill(text) {
    this.banner.textContent = text;
    this.anim(this.banner, [{ opacity:0, scale:'2.2' }, { opacity:1, scale:'1', offset:.14 }, { opacity:1, offset:.8 }, { opacity:0, scale:'.9' }], 1500);
    this.shake = Math.min(1, this.shake + .15);
  }
  reset() { this.shake = 0; this.pool.forEach(p => { p.life = 0; p.s.visible = false; }); }
  update(dt) {
    this.shake *= Math.exp(-dt * 6);
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; continue; }
      const k = 1 - p.life / p.max, s = p.size + p.grow * p.max * k;
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.vx *= .92; p.vz *= .92;
      p.s.scale.set(s, s, 1); p.s.material.opacity = Math.min(1, (p.life / p.max) * 2);
    }
  }
  apply(camera, time) {
    if (this.shake < .01) return;
    const a = this.shake * this.shake * 1.2;
    camera.position.x += Math.sin(time * 71) * a; camera.position.y += Math.sin(time * 93) * a; camera.position.z += Math.cos(time * 57) * a;
  }
};
