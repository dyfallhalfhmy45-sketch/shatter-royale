/* المواسم الـ12: تُختار تلقائياً من شهر جهاز اللاعب */
window.SR = window.SR || {};
SR.SEASONS = [
  { name:'العاصفة البيضاء', desc:'كرتون جليدي وانهيارات ثلجية ورقية وقاذف الثلج الورقي', ground:['#dfeaf0','#c9dde8'], sky:'#b9d3e6', zone:'snow', flake:'#ffffff', snowGun:true },
  { name:'الرياح العاتية', desc:'طيران ورقي من أي مكان وطي أسرع للطرف الغربي', ground:['#c9a877','#b9d0a0'], sky:'#9fc6dd', wind:3, freeGlide:true, westFirst:true, flake:'#f4e9cf' },
  { name:'الربيع والأزهار الورقية', desc:'تضاريس مزهرة وفخاخ حبوب اللقاح', ground:['#8fbf5a','#a9cf6e'], sky:'#a8d8ef', zone:'pollen', flake:'#ff9ec4', flowers:true },
  { name:'العاصفة الرملية', desc:'غبار ورقي يحجب الرؤية ودبابيس مكهربة', ground:['#d8b56f','#cfa85f'], sky:'#d9bd85', storm:true, electricPins:true, flake:'#e6c98a' },
  { name:'الكنز المفقود', desc:'جزر كرتون عائمة وخطافات ذهبية', ground:['#e2c47f','#9cc474'], sky:'#7ec4dd', islands:true, hooks:true, flake:'#ffd54a' },
  { name:'شمس الصحراء', desc:'كرتون محروق وحرائق تتوسع ودبابيس مائية', ground:['#c99a55','#b0793f'], sky:'#f2c57c', zone:'fire', waterPins:true, flake:'#5a3a22' },
  { name:'الواحة والفيضان', desc:'أشرطة ورق زرقاء تقسم الخريطة وتبطئك', ground:['#d6b877','#9fc26a'], sky:'#8fd0e8', flood:true, flake:'#7fc8f0' },
  { name:'التكنولوجيا والكرتون الرقمي', desc:'دوائر لاصقة صاعقة وهولوغرام ورقي مخادع', ground:['#8f9bb0','#77869e'], sky:'#6f7fb5', zone:'circuit', holograms:true, flake:'#5ef2e0' },
  { name:'الخريف والرياح', desc:'أوراق متطايرة ومنصات زلقة', ground:['#c58b4e','#d0a04f'], sky:'#c8c4d8', slippery:true, wind:1.5, flake:'#d9622b' },
  { name:'الغموض والظلال', desc:'كرتون مظلم وفوانيس ورقية وقنابل دخان', ground:['#6d5b4a','#5f5348'], sky:'#2e2a44', lanterns:true, smoke:true, dark:true, flake:'#b99cff' },
  { name:'الحصاد والمصانع', desc:'تروس كرتونية دوارة وكسارات ورق عملاقة', ground:['#b8955f','#9c8a6a'], sky:'#c4b6a0', gears:true, flake:'#c9a227' },
  { name:'احتفال نهاية السنة', desc:'ألعاب نارية وهدايا عشوائية وطي أوريغامي للخريطة', ground:['#c9a877','#a8c47c'], sky:'#3f5f9e', fireworks:true, gifts:true, origami:true, flake:'#ff5d73' }
];
SR.seasonIndex = (override) => {
  const n = Number(override);
  return override !== 'auto' && Number.isInteger(n) && n >= 0 && n < 12 ? n : new Date().getMonth();
};
