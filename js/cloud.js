/* طبقة تخزين المجتمع (DE3): خادم اللعبة افتراضياً، أو Supabase / Firebase Realtime Database.
   الشراء والعمولة تبقى على خادم اللعبة دائماً. اضبط SR.CLOUD في config.js
   Supabase: جدول kv(collection text, id text, doc jsonb, primary key(collection,id)) مع تفعيل RLS */
(() => {
const cfg = () => SR.CLOUD || { provider:'server' };
const json = async r => { if (!r.ok) throw new Error('تعذر الاتصال بالسحابة'); const t = await r.text(); return t ? JSON.parse(t) : null; };
const key = s => encodeURIComponent(s);
const drivers = {
  supabase:{
    head:() => ({ apikey:cfg().key, Authorization:'Bearer ' + cfg().key, 'Content-Type':'application/json' }),
    async put(c, id, doc) { await json(await fetch(`${cfg().url}/rest/v1/kv`, { method:'POST', headers:Object.assign({ Prefer:'resolution=merge-duplicates' }, this.head()), body:JSON.stringify({ collection:c, id, doc }) })); },
    async get(c, id) { const r = await json(await fetch(`${cfg().url}/rest/v1/kv?collection=eq.${key(c)}&id=eq.${key(id)}&select=doc`, { headers:this.head() })); return r[0] ? r[0].doc : null; },
    async list(c) { const r = await json(await fetch(`${cfg().url}/rest/v1/kv?collection=eq.${key(c)}&select=doc&limit=100`, { headers:this.head() })); return r.map(x => x.doc); }
  },
  firebase:{
    at:p => `${cfg().url.replace(/\/$/, '')}/${p}.json${cfg().key ? '?auth=' + key(cfg().key) : ''}`,
    async put(c, id, doc) { await json(await fetch(this.at(`${c}/${key(id)}`), { method:'PUT', body:JSON.stringify(doc) })); },
    async get(c, id) { return json(await fetch(this.at(`${c}/${key(id)}`))); },
    async list(c) { return Object.values(await json(await fetch(this.at(c))) || {}); }
  }
};
SR.Cloud = {
  enabled:() => !!(drivers[cfg().provider] && cfg().url),
  put:(c, id, doc) => drivers[cfg().provider].put(c, id, doc),
  get:(c, id) => drivers[cfg().provider].get(c, id),
  list:c => drivers[cfg().provider].list(c)
};
})();
