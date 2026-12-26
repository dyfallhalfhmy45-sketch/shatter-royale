/* أدوات مشتركة للـ API: قراءة الجسم، الرد، حد الطلبات، وهوية اللاعب (DE3) */
import { createHash } from 'node:crypto';
import { z } from 'zod';

/* خلف وكيل Render يكون remoteAddress هو الوكيل نفسه، فنقرأ عنوان الزائر من الترويسة */
export const clientIp = req => String(req.headers['cf-connecting-ip'] || req.headers['true-client-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress).trim();
export function limiter(max, ms = 60000) {
  const hits = new Map();
  return req => {
    const ip = clientIp(req), now = Date.now();
    let h = hits.get(ip);
    if (!h || now - h.at > ms) { if (hits.size > 5000) hits.clear(); hits.set(ip, h = { at:now, n:0 }); }
    return ++h.n <= max;
  };
}
export const send = (res, body, status = 200) => res.writeHead(status, { 'Content-Type':'application/json', 'Cache-Control':'no-store' }).end(JSON.stringify(body));
export async function readJson(req, max = 4000) {
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > max) return null; }
  try { return JSON.parse(body); } catch (e) { return null; }
}
/* المعرّف الكامل (64 خانة) للمحفظة. الكود القصير للعرض فقط ولا يُعتمد في الأرصدة */
export const identity = secret => { const key = createHash('sha256').update(secret).digest('hex'); return { key, code:key.slice(0, 8).toUpperCase() }; };
export const secretSchema = z.string().min(16).max(128);
