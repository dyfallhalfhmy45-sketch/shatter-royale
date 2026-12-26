/* إعدادات الربط (DE3)
   REDEEM_URL: تفعيل أكواد Gumroad على خادم اللعبة
   FIREBASE_CONFIG: الصق هنا إعداد تطبيق الويب من Firebase (اختياري، للتحليلات)
   SERVER_URL: إذا كانت الصفحة على غير خادم اللعبة ضع 'wss://your-app.onrender.com/ws'
   UGC_URL:    واجهة مابات المجتمع */
window.SR = window.SR || {};
SR.REDEEM_URL = './api/license/redeem';
SR.SERVER_URL = '';
SR.UGC_URL = './api/ugc';
SR.BOARD_URL = './api/board';
// تخزين سحابي اختياري للمابات والتصنيف: { provider:'supabase'|'firebase', url:'', key:'' } — راجع js/cloud.js
SR.CLOUD = { provider:'server', url:'', key:'' }; // التخزين الدائم يتم من الخادم إلى Firestore (راجع README)
SR.FIREBASE_CONFIG = null;
