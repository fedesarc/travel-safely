// Notizie di pericolo per ogni paese, raccolte da GitHub Actions: l'app le usa quando quelle del singolo luogo non arrivano.
// Parte sempre dai dati già pubblicati: un paese che oggi non risponde conserva le notizie precedenti (max 8 giorni).
// Uso: node scripts/fetch-news.mjs [--aggiorna]
import fs from 'fs';import {SOURCES,tidy} from '../server/worker.js';
const SITE='https://fedesarc.github.io/travel-safely/data/',LANGS=['it','en'],FULL=process.argv.includes('--aggiorna');
const dir=new URL('../data/news/',import.meta.url);fs.mkdirSync(dir,{recursive:true});
const em=JSON.parse(fs.readFileSync(new URL('../data/emergency.json',import.meta.url))),CC=Object.keys(em);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),PAUSE={'Google News':900,'Bing News':900,GDELT:5500},off={},fail={},count={};
const start=Date.now(),MAX=25*60e3; // mai più di 25 minuti
for(const l of LANGS){let old={};try{const r=await fetch(SITE+`news-${l}.json`,{signal:AbortSignal.timeout(20000)});if(r.ok)old=(await r.json()).c||{}}catch{}
 const c={};for(const k in old){const i=tidy(old[k].i.map(x=>({title:x.t,link:x.u,pubDate:x.d}))).map(x=>({t:x.title,u:x.link,d:x.pubDate}));if(i.length)c[k]={at:old[k].at,i}}
 if(FULL){const dn=new Intl.DisplayNames([l],{type:'region'});for(const cc of CC){if(Date.now()-start>MAX)break;
  for(const[s,f]of Object.entries(SOURCES)){if(off[s])continue;let items=null;try{items=tidy(await f(dn.of(cc),l));fail[s]=0}catch(e){fail[s]=(fail[s]||0)+1;if(fail[s]===1)console.log(s,cc,e.message);if(fail[s]>=6){off[s]=true;console.log(s,'sospesa: non risponde')}}await wait(PAUSE[s]);
   if(items?.length){count[s]=(count[s]||0)+1;c[cc]={at:new Date().toISOString(),i:items.slice(0,5).map(x=>({t:x.title,u:x.link,d:x.pubDate}))};break}}}}
 fs.writeFileSync(new URL(`news-${l}.json`,dir),JSON.stringify({generated:new Date().toISOString(),c}));console.log('notizie',l,Object.keys(c).length,'paesi')}
console.log('per fonte',count,Math.round((Date.now()-start)/1000)+'s');
