/* إذا شغّلت اللعبة من server.mjs اترك القيمتين كما هما.
   إذا كانت الصفحة على GitHub Pages ضع رابط خادمك:
   SR.SERVER_URL = 'wss://your-app.onrender.com/ws';
   SR.REDEEM_URL = 'https://your-app.onrender.com/api/gumroad/redeem';  (وأضف ALLOWED_ORIGIN في الخادم) */
window.SR = window.SR || {};
SR.REDEEM_URL = './api/gumroad/redeem';
SR.SERVER_URL = '';
