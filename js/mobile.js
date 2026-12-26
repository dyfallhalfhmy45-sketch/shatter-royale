/* إحساس تطبيق iOS: قفل القوائم والتحديد، وترتيب طبقات المنظار (DE3) */
window.SR = window.SR || {};
(() => {
const editable = t => t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]');
function lockNativeAppGestures(root = document) {
  for (const type of ['contextmenu','selectstart','dragstart']) root.addEventListener(type, e => { if (!editable(e.target)) e.preventDefault(); });
  for (const type of ['gesturestart','gesturechange']) root.addEventListener(type, e => e.preventDefault(), { passive:false });
}
/* العدسة تحت (20) وأزرار القتال فوقها (40) */
function syncScopeHudLayers() {
  const css = document.createElement('style');
  css.textContent = `*{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
input,textarea,[contenteditable="true"]{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important;touch-action:auto}
img,canvas{-webkit-user-drag:none}
#combat{z-index:20!important}
#tbtns button{position:relative}
#hudStats,#hudZone,#mini,#hudWeapon,#toast,#cross{z-index:25}
#touch,#tbtns button,#stick,#slots,#pauseBtn,#viewBtn,#carHint,.xbtn,#parryBtn{z-index:40!important;pointer-events:auto}
#screen{z-index:50}`;
  document.head.appendChild(css);
}
SR.lockNativeAppGestures = lockNativeAppGestures;
SR.syncScopeHudLayers = syncScopeHudLayers;
lockNativeAppGestures(); syncScopeHudLayers();
})();
