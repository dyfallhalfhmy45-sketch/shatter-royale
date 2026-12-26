/* إعدادات الربط (DE3)
   REDEEM_URL: اتركه فارغاً حتى تجهّز التحقق (مفاتيح Gumroad في الخادم)، ثم ضع './api/gumroad/redeem'
   SERVER_URL: إذا كانت الصفحة على غير خادم اللعبة ضع 'wss://your-app.onrender.com/ws'
   UGC_URL:    واجهة مابات المجتمع */
window.SR = window.SR || {};
SR.REDEEM_URL = '';
SR.SERVER_URL = '';
SR.UGC_URL = './api/ugc';
SR.BOARD_URL = './api/board';
// تخزين سحابي اختياري للمابات والتصنيف: { provider:'supabase'|'firebase', url:'', key:'' } — راجع js/cloud.js
SR.CLOUD = { provider:'server', url:'', key:'' }; // التخزين الدائم يتم من الخادم إلى Firestore (راجع README)
