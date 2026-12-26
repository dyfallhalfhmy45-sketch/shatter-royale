/* تهيئة Firebase للمتصفح (اختيارية): التحليلات فقط. البيانات كلها تمر عبر خادم اللعبة (DE3) */
(async () => {
  const config = SR.FIREBASE_CONFIG;
  if (!config || location.protocol === 'file:') return;
  try {
    const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
    const { initializeApp } = await import(base + 'firebase-app.js');
    const app = initializeApp(config);
    try { const { getAnalytics, isSupported } = await import(base + 'firebase-analytics.js'); if (config.measurementId && await isSupported()) getAnalytics(app); }
    catch (e) { /* مانع الإعلانات يوقف التحليلات، واللعبة تكمل */ }
  } catch (e) { /* تعذر تحميل Firebase */ }
})();
