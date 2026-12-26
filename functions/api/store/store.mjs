/* تخزين دائم في Firestore عبر REST (DE3). الكتابة من الخادم فقط بحساب خدمة.
   متغير البيئة FIREBASE_SERVICE_ACCOUNT = محتوى ملف JSON لحساب الخدمة (كامل). بدونه يبقى التخزين في data/ */
import { createSign } from 'node:crypto';

let account = null;
try { account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || 'null'); } catch (e) { console.error('FIREBASE_SERVICE_ACCOUNT ليس JSON صالحاً'); }
const BASE = process.env.FIRESTORE_BASE || 'https://firestore.googleapis.com/v1';
export const status = { firestore:!!account, ok:null, error:'' };
const root = () => `${BASE}/projects/${account.project_id}/databases/(default)/documents`;
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
let token = null, expires = 0;
async function auth() {
  if (token && Date.now() < expires) return token;
  const uri = account.token_uri || 'https://oauth2.googleapis.com/token', now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg:'RS256', typ:'JWT' })}.${b64({ iss:account.client_email, scope:'https://www.googleapis.com/auth/datastore', aud:uri, iat:now, exp:now + 3600 })}`;
  const jwt = `${body}.${createSign('RSA-SHA256').update(body).sign(account.private_key, 'base64url')}`;
  const r = await fetch(uri, { method:'POST', headers:{ 'Content-Type':'application/x-www-form-urlencoded' }, body:new URLSearchParams({ grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion:jwt }) });
  if (!r.ok) throw new Error('فشل دخول Firebase: ' + r.status);
  const j = await r.json(); token = j.access_token; expires = Date.now() + (j.expires_in - 120) * 1000;
  return token;
}
const call = async (url, opt = {}) => fetch(url, Object.assign(opt, { headers:{ Authorization:'Bearer ' + await auth(), 'Content-Type':'application/json' }, signal:AbortSignal.timeout(10000) }));
const fail = e => { status.ok = false; status.error = e.message; console.error('Firestore:', e.message); };

/* كل وثيقة نصها JSON في حقل واحد، لأن Firestore لا يقبل المصفوفات المتداخلة */
export async function loadAll(collection) {
  const out = {};
  if (!account) return out;
  try {
    let page = '';
    do {
      const r = await call(`${root()}/${collection}?pageSize=300${page ? '&pageToken=' + encodeURIComponent(page) : ''}`);
      if (!r.ok) throw new Error(`قراءة ${collection}: ${r.status}`);
      const j = await r.json();
      for (const d of j.documents || []) try { out[d.name.split('/').pop()] = JSON.parse(d.fields.json.stringValue); } catch (e) { /* وثيقة تالفة */ }
      page = j.nextPageToken || '';
    } while (page);
    status.ok = true;
  } catch (e) { fail(e); }
  return out;
}
let queue = Promise.resolve();
export function put(collection, id, doc) {
  if (!account) return queue;
  const body = JSON.stringify({ fields:{ json:{ stringValue:JSON.stringify(doc) }, updatedAt:{ timestampValue:new Date().toISOString() } } });
  return queue = queue.then(async () => {
    const r = await call(`${root()}/${collection}/${encodeURIComponent(id)}`, { method:'PATCH', body });
    if (!r.ok) throw new Error(`كتابة ${collection}: ${r.status}`);
    status.ok = true; status.error = '';
  }).catch(fail);
}
