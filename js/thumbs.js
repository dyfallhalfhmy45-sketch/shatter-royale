/* صور مصغرة ثلاثية الأبعاد حقيقية لكل عنصر، تُرسم عند الحاجة وتُحفظ في الذاكرة */
window.SR = window.SR || {};
(() => {
let renderer = null, scene, camera, hero;
const cache = {};
SR.thumb = id => {
  if (cache[id]) return cache[id];
  const weapon = id.startsWith('W:') && SR.weapon(id.slice(2));
  const item = weapon ? { cat:'weapon' } : id.startsWith('C:') ? { cat:'car', n:+id.slice(2) } : SR.item(id); if (!item) return '';
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true, preserveDrawingBuffer:true });
    renderer.setSize(160, 160);
    if (SR.real) renderer.outputEncoding = THREE.sRGBEncoding;
    if (SR.real && !SR.toon) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3; }
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
    const sun = new THREE.DirectionalLight('#ffffff', SR.toon ? .6 : SR.real ? 1.1 : .6); sun.position.set(3, 6, 8);
    scene.add(new THREE.HemisphereLight('#ffffff', '#7a5c40', .75), sun);
    hero = SR.makeHero();
  }
  let obj, look = [0, 0, 0], pos = [0, 0, 8];
  if (weapon) { obj = new THREE.Group(); const g = SR.makeGun(weapon.id, { color:weapon.color, blade:'#e7e5e4' }); g.position.z = -.45; obj.add(g); obj.rotation.y = -1.45; pos = [0, .7, 4.2]; }
  else if (item.cat === 'body' || item.cat === 'fx') {
    hero.set(Object.assign({}, SR.DEFAULTS, item.cat === 'body' ? { body:id } : { fx:id }));
    SR.animate(hero, .55, item.cat === 'fx' ? item.look.dance : 'wave', item.cat === 'fx' ? 1 : 0);
    obj = hero.root; obj.rotation.y = .45; look = [0, 1.9, 0]; pos = [0, 2.6, item.cat === 'fx' ? 9 : 6.8];
  } else if (item.cat === 'car') { obj = SR.makeCar(item.n); obj.rotation.y = -.75; pos = [0, 3.6, 8.5]; }
  else if (item.cat === 'bag') { obj = SR.makeBag(item.look); obj.rotation.set(.15, Math.PI + .5, 0); pos = [0, .5, 4.6]; }
  else if (item.cat === 'glider') { obj = SR.makeGlider(id); obj.rotation.set(.5, .6, 0); pos = [0, 4, 13]; }
  else { obj = new THREE.Group(); const g = SR.makeGun('launcher', item.look); g.position.y = .45; const s = SR.makeGun('blade', item.look); s.position.y = -.65; obj.add(g, s); obj.rotation.y = -1.25; look = [0, 0, 0]; pos = [0, .8, 5.5]; }
  scene.add(obj);
  camera.position.set(...pos); camera.lookAt(...look);
  renderer.render(scene, camera);
  scene.remove(obj);
  return (cache[id] = renderer.domElement.toDataURL('image/png'));
};
})();
