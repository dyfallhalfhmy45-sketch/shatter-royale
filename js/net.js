/* عميل الأونلاين */
window.SR = window.SR || {};
(() => {
let ws = null;
const N = SR.net = {
  leave() { if (ws) { const s = ws; ws = null; s.onclose = s.onmessage = s.onerror = null; s.close(); } },
  join(size, handlers, mode, team) {
    N.leave();
    let url = SR.SERVER_URL;
    if (!url) {
      if (location.protocol === 'file:' || location.hostname.endsWith('github.io')) { handlers.error('الأونلاين يحتاج خادم اللعبة. راجع README ثم ضع الرابط في js/config.js'); return; }
      url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    }
    const G = SR.game;
    try { ws = new WebSocket(url); } catch (e) { handlers.error('رابط الخادم غير صالح'); return; }
    let started = false;
    ws.onopen = () => ws.send(JSON.stringify({ t:'join', size, mode, name:G.save.settings.name || 'لاعب ' + (1000 + Math.random() * 9000 | 0), equip:G.save.equip, team:team || G.save.settings.team, token:SR.social && SR.social.token() }));
    ws.onerror = () => {};
    ws.onclose = () => { ws = null; if (!started) handlers.error('تعذر الاتصال بالخادم'); else { handlers.lost(); } };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m.t === 'lobby') handlers.lobby(m);
      else if (m.t === 'start') { started = true; m.send = data => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(data)); }; handlers.start(m); }
      else G.onNet(m);
    };
  }
};
})();
