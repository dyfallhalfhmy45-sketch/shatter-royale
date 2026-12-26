/* رصيد الخادم الموثّق بجانب عملة الجهاز. يُصرف الموثّق أولاً (DE3) */
(() => {
const G = SR.game, online = () => location.protocol !== 'file:' && !location.hostname.endsWith('github.io');
const local = cur => cur === 'gems' ? 'gems' : 'coins', key = cur => cur === 'gems' ? 'gems' : 'gold';
const redraw = () => { if (G.state === 'lobby' && SR.ui && !document.activeElement?.matches('input')) SR.ui.render(); };
const post = async (path, body) => (await fetch('./api/' + path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body), signal:AbortSignal.timeout(12000) })).json();
let busy = false;
const W = SR.wallet = {
  gold:0, gems:0,
  set(w) { if (!w) return; W.gold = w.gold || 0; W.gems = w.gems || 0; redraw(); },
  total:cur => G.save[local(cur)] + W[key(cur)],
  async load() { if (!online() || !G.save.secret) return; try { const r = await post('wallet', { secret:G.save.secret }); if (r.ok) W.set(r.wallet); } catch (e) { /* بدون خادم */ } },
  /* يرجع true إذا تم الخصم */
  async pay(cur, price) {
    if (busy || W.total(cur) < price) return false;
    const fromServer = Math.min(W[key(cur)], price);
    busy = true;
    try {
      if (fromServer) {
        const r = await post('wallet/spend', { secret:G.save.secret, cur:key(cur), amount:fromServer, nonce:Date.now().toString(36) + Math.random().toString(36).slice(2, 8) });
        W.set(r.wallet);
        if (!r.ok) return false;
      }
      G.save[local(cur)] = Math.max(0, G.save[local(cur)] - (price - fromServer)); G.persist(); return true;
    } catch (e) { return false; }
    finally { busy = false; }
  }
};
setTimeout(W.load, 800);
})();
