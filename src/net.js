// Richieste con tempo massimo, memoria locale e code per i servizi che chiedono un ritmo lento.
const mem=new Map(),last={};
const GAP={'nominatim.openstreetmap.org':1100,'overpass-api.de':700,'api.rss2json.com':12000};
const queue={};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function slot(host){const g=GAP[host];if(!g)return;const prev=queue[host]||Promise.resolve();let done;queue[host]=new Promise(r=>done=r);await prev;const w=(last[host]||0)+g-Date.now();if(w>0)await wait(w);last[host]=Date.now();done()}
const lsGet=k=>{try{return JSON.parse(localStorage.getItem('c:'+k))}catch{return null}};
const lsSet=(k,v)=>{try{localStorage.setItem('c:'+k,JSON.stringify(v))}catch{try{Object.keys(localStorage).filter(x=>x.startsWith('c:')).forEach(x=>localStorage.removeItem(x))}catch{}}};
export async function getJSON(url,{ttl=300,timeout=20000,store=false,body}={}){
 const key=url+(body||''),now=Date.now();let c=mem.get(key)||(store&&lsGet(key));
 if(c&&now-c.t<ttl*1000)return c.d;
 if(c?.p)return c.p;
 const p=(async()=>{const host=new URL(url,location.href).host;await slot(host);
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),timeout);
  try{const r=await fetch(url,{signal:ac.signal,...(body?{method:'POST',body:new URLSearchParams(body)}:{})});const txt=await r.text();let d;try{d=JSON.parse(txt)}catch{throw Error('HTTP '+r.status)}
   if(!r.ok&&(!d.error||r.status===429))throw Error('HTTP '+r.status);if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{data:d});
   const e={t:Date.now(),d};mem.set(key,e);if(store)lsSet(key,e);return d}
  catch(e){mem.delete(key);const old=store&&lsGet(key);if(old&&now-old.t<864e5)return old.d;throw e}finally{clearTimeout(to)}})();
 mem.set(key,{t:0,p});return p}
export const clearFresh=()=>{for(const k of mem.keys())if(!k.includes('rss2json'))mem.delete(k)};
