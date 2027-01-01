// Allerte ufficiali in vigore, raccolte da GitHub Actions ogni mezz'ora circa:
//  - Italia: bollettino di criticità del Dipartimento della Protezione Civile (CC BY 4.0)
//  - Europa: MeteoAlarm / EUMETNET (servizi meteo nazionali), con i confini ufficiali delle zone
//  - resto del mondo: archivio OMM, Severe Weather Information Centre (messaggi CAP dei servizi nazionali)
// Le allerte USA l'app le chiede da sola al National Weather Service.
import fs from 'fs';import {execFileSync} from 'child_process';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const require=createRequire(import.meta.url),WC=require('world-countries');
const UA={'User-Agent':'TravelSafely/1.0 (+https://fedesarc.github.io/travel-safely/)'},NOW=Date.now();
const get=async(u,ms=60000)=>{const r=await fetch(u,{headers:UA,signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error('HTTP '+r.status);return r};
const pool=async(l,n,f)=>{const q=[...l];await Promise.all(Array.from({length:n},async()=>{while(q.length)await f(q.shift())}))};
// ---- tipo di pericolo dal testo (i servizi scrivono nella propria lingua)
const TYPES=[['tsu',/tsunami/i],['TC',/hurricane|typhoon|cyclone|tropical storm|hurac[aá]n|cicl[oó]n/i],['aval',/avalanch|lavin|valanga|alud/i],['fire',/fire|incendi|feux?\b|fuego/i],['flood',/flood|inunda|inondation|hochwasser|crecida|river|alluvion/i],['hydro',/landslide|mudslide|debris|huaico|glissement|deslizamiento/i],
['storm',/thunder|lightning|tornado|hail|torment|trovoad|orage|gewitter|el[eé]ctric|petir|convective|severe storm/i],['coast',/coastal|wave|high seas|surf|marea|oleaje|swell|rough sea|marejad|houle/i],['snow',/snow|blizzard|\bice\b|icing|icy|freezing|sleet|nieve|nevad|neige|glaze|صقيع/i],['heat',/heat|high.?temp|altas temp|calor|canicule|hot\b|chaleur/i],['cold',/cold|frost|low.?temp|bajas temp|fr[ií]o|froid|helada|chill/i],['fog',/fog|visibil|haze|dust|sand|niebla|neblina|brouillard|smoke|mist/i],['rain',/rain|lluvi|pluie|hujan|chuva|precip|mvua|wet spell|monsoon|مطر/i],['wind',/wind|gale|gust|viento|vent\b|squall|storm|sturm|angin|رياح/i]];
export const kind=t=>(TYPES.find(x=>x[1].test(t))||['other'])[0];
const AW={1:'wind',2:'snow',3:'storm',4:'fog',5:'heat',6:'cold',7:'coast',8:'fire',9:'aval',10:'rain',12:'flood',13:'flood'};
// ---- geometrie: solo contorni esterni, semplificati a circa 1 km
function dp(p,tol){if(p.length<5)return p;const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];while(st.length){const[a,b]=st.pop();let m=0,k=0;const[x1,y1]=p[a],[x2,y2]=p[b],dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy;for(let i=a+1;i<b;i++){const t=L?Math.max(0,Math.min(1,((p[i][0]-x1)*dx+(p[i][1]-y1)*dy)/L)):0;const d=Math.hypot(p[i][0]-x1-t*dx,p[i][1]-y1-t*dy);if(d>m){m=d;k=i}}if(m>tol){keep[k]=1;st.push([a,k],[k,b])}}return p.filter((_,i)=>keep[i])}
export function slim(rings){const o=[];for(const r of rings){if(r.length<4)continue;let s=dp(r.map(c=>[+c[0],+c[1]]),.012).map(c=>[+c[0].toFixed(2),+c[1].toFixed(2)]);s=s.filter((c,i)=>!i||c[0]!==s[i-1][0]||c[1]!==s[i-1][1]);
  if(s.length<4){const x=r.map(c=>+c[0]),y=r.map(c=>+c[1]),a=Math.min(...x)-.01,b=Math.max(...x)+.01,c=Math.min(...y)-.01,d=Math.max(...y)+.01;s=[[a,c],[b,c],[b,d],[a,d],[a,c]].map(v=>v.map(n=>+n.toFixed(2)))}o.push({s,n:r.length})}return o.sort((a,b)=>b.n-a.n).slice(0,40).map(x=>x.s)}
const outer=g=>g.type==='Polygon'?[g.coordinates[0]]:g.type==='MultiPolygon'?g.coordinates.map(p=>p[0]):[];
// ---- CAP
const tag=(x,t)=>x.match(new RegExp(`<(?:\\w+:)?${t}>([\\s\\S]*?)</(?:\\w+:)?${t}>`))?.[1].trim();
const un=s=>(s||'').replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
export function parseCAP(x){if(/<(?:\w+:)?msgType>\s*Cancel/i.test(x)||/<(?:\w+:)?status>\s*(Test|Exercise|Draft)/i.test(x))return null;const infos=[...x.matchAll(/<(?:\w+:)?info>([\s\S]*?)<\/(?:\w+:)?info>/g)].map(m=>m[1]);if(!infos.length)return null;
 const en=infos.find(i=>/^en/i.test(tag(i,'language')||'')),i=en||infos[0],rings=[];
 for(const m of i.matchAll(/<(?:\w+:)?polygon>([^<]+)</g)){const r=m[1].trim().split(/\s+/).map(p=>p.split(',').map(Number)).filter(p=>p.length>=2&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180).map(p=>[p[1],p[0]]);if(r.length>3)rings.push(r)}
 for(const m of i.matchAll(/<(?:\w+:)?circle>([^<]+)</g)){const[c,r]=m[1].trim().split(/\s+/),[la,lo]=c.split(',').map(Number);if(+r>0&&isFinite(la)){const k=[];for(let a=0;a<=24;a++)k.push([lo+r/111/Math.max(.1,Math.cos(la*Math.PI/180))*Math.cos(a*Math.PI/12),la+r/111*Math.sin(a*Math.PI/12)]);rings.push(k)}}
 return{rings,en:!!en||/^[\x00-\x7f°]*$/.test(un(tag(i,'headline')||'')+un(tag(i,'event')))&&!/\b(por|con|de|del|la|pour|hujan)\b/i.test(un(tag(i,'headline')||'')),head:un(tag(i,'headline'))||un(tag(i,'event')),event:un(tag(i,'event')),who:un(tag(i,'senderName')),onset:Date.parse(tag(i,'onset')||tag(i,'effective')||tag(x,'sent')),areas:[...i.matchAll(/<(?:\w+:)?areaDesc>([\s\S]*?)<\/(?:\w+:)?areaDesc>/g)].map(m=>un(m[1]))}}
// ---- uscita
export const A=[];const geo=[],gi=new Map(),ok={},cov=new Set();
const addGeo=r=>{const k=JSON.stringify(r);if(!gi.has(k)){gi.set(k,geo.length);geo.push(r)}return gi.get(k)};
const sec=t=>Math.round(t/1000);
function push(a,rings){const o={t:a.t,l:a.l,o:sec(a.o||NOW),x:sec(a.x),c:a.c,n:a.n,h:(a.h||'').slice(0,160)};if(a.en)o.e=1;if(a.u)o.u=a.u;if(a.w)o.w=a.w;if(rings?.length)o.g=addGeo(rings);else if(a.ad)o.ad=a.ad.slice(0,600);else return;A.push(o)}
// 1) Protezione Civile
async function dpc(){const d='.cache/dpc';fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});fs.writeFileSync(d+'/a.zip',Buffer.from(await(await get('https://raw.githubusercontent.com/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica/master/files/all/latest_all.zip')).arrayBuffer()));execFileSync('unzip',['-qo','a.zip'],{cwd:d});const sh=await import('shapefile');let n=0,zones=0;
 for(const f of fs.readdirSync(d).filter(f=>/_(today|tomorrow)\.shp$/.test(f))){const[,y,m,g,w]=f.match(/^(\d{4})(\d\d)(\d\d).*_(today|tomorrow)/);
  // mezzanotte a Roma, ora legale compresa
  const mid=k=>{const u=Date.UTC(+y,m-1,+g+k),h=+new Intl.DateTimeFormat('en',{timeZone:'Europe/Rome',hour:'2-digit',hour12:false}).format(u)%24;return u-h*36e5};const k=w==='today'?0:1,o=mid(k),x=mid(k+1);if(k===0&&NOW-mid(0)>3*864e5)throw Error('bollettino vecchio: '+f);
  const fc=await sh.read(`${d}/${f}`,`${d}/${f.replace('.shp','.dbf')}`,{encoding:'windows-1252'});zones=fc.features.length;if(x<NOW)continue;for(const q of fc.features){const p=q.properties;for(const[col,t]of[['Idrogeo','hydro'],['Temporali','storm'],['Idraulico','flood']]){const l=/ROSSA/i.test(p[col])?3:/ARANCIONE/i.test(p[col])?2:/GIALLA/i.test(p[col])?1:0;if(l){n++;push({t,l,o,x,c:'IT',n:'Dipartimento della Protezione Civile',h:p.Nome_zona,u:'https://mappe.protezionecivile.gov.it/it/mappe-rischi/bollettino-di-criticita/'},slim(outer(q.geometry)))}}}}
 if(zones<100)throw Error('zone: '+zones);console.log('Protezione Civile',n,'allerte su',zones,'zone')}
// 2) MeteoAlarm
const EMMA='2026_11_13',MA={andorra:'AD',austria:'AT',belgium:'BE','bosnia-herzegovina':'BA',bulgaria:'BG',croatia:'HR',cyprus:'CY',czechia:'CZ',denmark:'DK',estonia:'EE',finland:'FI',france:'FR',germany:'DE',greece:'GR',hungary:'HU',iceland:'IS',ireland:'IE',israel:'IL',italy:'IT',latvia:'LV',lithuania:'LT',luxembourg:'LU',malta:'MT',moldova:'MD',montenegro:'ME',netherlands:'NL',norway:'NO',poland:'PL',portugal:'PT','republic-of-north-macedonia':'MK',romania:'RO',serbia:'RS',slovakia:'SK',slovenia:'SI',spain:'ES',sweden:'SE',switzerland:'CH',ukraine:'UA','united-kingdom':'GB'};
async function emma(){const f=`.cache/emma-${EMMA}.json`;if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f));const B='https://gitlab.com/meteoalarm-pm-group/documents/-/raw/master/';const d=await(await get(B+`MeteoAlarm_Geocodes_${EMMA}.json`,180000)).json(),o={};for(const q of d.features)o[q.properties.code]=slim(outer(q.geometry));for(const l of(await(await get(B+`MeteoAlarm_Geocodes-Aliases_${EMMA}.csv`)).text()).split(/\r?\n/).slice(1)){const[c,a]=l.split(',');if(a&&o[c]&&!o[a])o[a]=o[c]}fs.mkdirSync('.cache',{recursive:true});fs.writeFileSync(f,JSON.stringify(o));return o}
async function meteoalarm(){const E=await emma(),done=new Set();let n=0,lost=0;await pool(Object.entries(MA),5,async([name,cc])=>{let w;try{w=(await(await get(`https://feeds.meteoalarm.org/api/v1/warnings/feeds-${name}`,90000)).json()).warnings;if(!Array.isArray(w))throw Error('formato')}catch(e){console.log('MeteoAlarm',name,e.message);return}
  done.add(cc);const old=new Set();w.forEach(({alert:a})=>{if(/Update|Cancel/.test(a.msgType))(a.references||'').split(/\s+/).forEach(r=>{const i=r.split(',')[1];if(i)old.add(i)})});const seen=new Set();
  for(const{alert:a}of w){if(a.msgType==='Cancel'||a.status!=='Actual'||old.has(a.identifier))continue;const i=(a.info||[]).find(i=>/^en/i.test(i.language))||a.info?.[0];if(!i)continue;const x=Date.parse(i.expires),o=Date.parse(i.onset||i.effective);if(!(x>NOW)||o>NOW+2*864e5)continue;
   const P=k=>(i.parameter||[]).find(p=>p.valueName===k)?.value||'',l=({2:1,3:2,4:3})[parseInt(P('awareness_level'))]??(P('awareness_level')?0:{Moderate:1,Severe:2,Extreme:3}[i.severity]);if(!l)continue;const t=AW[parseInt(P('awareness_type'))]||kind(i.event+' '+(i.headline||''));
   const u=(i.web||'').startsWith('http')?i.web:'https://meteoalarm.org/en/live/region/'+cc;
   for(const ar of i.area||[]){let rings=(ar.polygon||[]).map(p=>String(p).trim().split(/\s+/).map(c=>c.split(',').map(Number)).map(c=>[c[1],c[0]])).filter(r=>r.length>3&&r.every(c=>isFinite(c[0])&&isFinite(c[1])));rings=rings.length?slim(rings):(ar.geocode||[]).map(g=>E[g.value]).find(Boolean);if(!rings)lost++;
    const key=[t,l,i.onset,i.expires,rings?addGeo(rings):ar.areaDesc].join();if(seen.has(key))continue;seen.add(key);n++;push({t,l,o,x,c:cc,n:un(i.senderName)||'MeteoAlarm',h:un(i.headline||i.event),en:/^en/i.test(i.language||''),u,ad:ar.areaDesc},rings)}}});
 done.forEach(c=>cov.add(c));if(done.size<25)throw Error('solo '+done.size+' paesi');console.log('MeteoAlarm',n,'allerte,',done.size,'paesi, senza confini',lost);return done}
// 3) OMM
export async function wmo(skip){const B='https://severeweather.wmo.int/',[all,mem]=await Promise.all([get(B+'json/wmo_all.json',90000).then(r=>r.json()),get(B+'json/wmo_member.json').then(r=>r.json())]);const a3=Object.fromEntries(WC.map(c=>[c.cca3,c.cca2])),m=Object.fromEntries(mem.flatMap(x=>x.members).map(x=>[x.mid,a3[x.code]]));
 if(NOW-Date.parse(all.lastUpdated?.replace(' ','T')+'Z')>12*36e5)console.log('OMM: elenco vecchio',all.lastUpdated);
 try{const src=(await(await get(B+'json/sources.json')).json()).sources;src.forEach(({source:s})=>{const c=(s.authorityCountry||'').toUpperCase();if(c.length===2&&s.capAlertFeedStatus==='operating')cov.add(c)})}catch(e){console.log('OMM elenco fonti',e.message)}
 let old={};try{const p=await(await get('https://fedesarc.github.io/travel-safely/data/alerts.json',30000)).json();p.a.forEach(a=>{if(a.w&&!old[a.w])old[a.w]=[{a,g:a.g!=null?p.geo[a.g]:null}]})}catch{}
 const T=s=>Date.parse(s.replace(' ','T')+'Z');const L=all.items.filter(i=>i.s>=2&&m[i.mid]&&m[i.mid]!=='US'&&!skip.has(m[i.mid])&&T(i.expires)>NOW).sort((a,b)=>b.s-a.s||(a.sent<b.sent?1:-1)).filter((i,n,l)=>l.findIndex(j=>(j.capURL||j.url)===(i.capURL||i.url))===n).slice(0,1500); /* un messaggio può comparire più volte nell'elenco */let n=0,bad=0,again=0,txt=0;const by={};
 await pool(L,10,async i=>{const w=i.capURL||i.url,cc=m[i.mid];if(!w)return;if(old[w]){again++;old[w].forEach(({a,g})=>{const{g:_,...r}=a;A.push(g?{...r,g:addGeo(g)}:r)});by[cc]=(by[cc]||0)+1;return}let c;try{c=parseCAP(await(await get(B+'v2/cap-alerts/'+w,25000)).text())}catch{bad++;return}if(!c||c.onset>NOW+2*864e5)return;const r=slim(c.rings);if(!r.length)txt++;n++;by[cc]=(by[cc]||0)+1;
  push({t:kind(i.event+' '+i.headline)==='other'?kind(c.event+' '+c.head):kind(i.event+' '+i.headline),l:i.s-1,o:c.onset,x:T(i.expires),c:cc,n:c.who||'WMO SWIC',h:c.head,en:c.en,u:B+'v2/cap-alerts/'+w,w,ad:c.areas.join('; ')||i.areaDesc},r)});
 console.log('OMM',n,'nuove,',again,'già note, solo testo',txt,', non lette',bad,Object.entries(by).map(x=>x.join('')).join(' '))}
if(import.meta.url===pathToFileURL(process.argv[1]).href){process.chdir(new URL('..',import.meta.url).pathname);fs.mkdirSync('data/live',{recursive:true});
 const run=async(k,f)=>{try{const r=await f();ok[k]=true;return r}catch(e){ok[k]=false;console.log(k,'NON RACCOLTA:',e.message)}};
 await run('dpc',dpc);const d=await run('meteoalarm',meteoalarm);await run('wmo',()=>wmo(d||cov));cov.add('US').add('IT');Object.values(MA).forEach(c=>cov.add(c));
 // paesi collegati ma oggi non letti: l'app deve dire "nessuna risposta", non "nessuna allerta"
 const down=new Set(Object.values(MA).filter(c=>!d?.has(c)));if(!ok.dpc)down.add('IT');if(ok.wmo)for(const a of A)if(a.w)down.delete(a.c);if(!ok.wmo)down.add('*');if(down.size)console.log('non letti:',[...down].join(' '));
 if(!ok.dpc&&!ok.meteoalarm&&!ok.wmo){console.log('nessuna fonte: file non scritto');process.exit(1)}
 // ultima rete di sicurezza: mai due allerte identiche
 const uniq=new Map();for(const a of A)uniq.set([a.c,a.t,a.l,a.o,a.x,a.n,a.g??a.ad].join('|'),a);if(uniq.size<A.length)console.log('doppioni tolti:',A.length-uniq.size);A.splice(0,A.length,...uniq.values());
 const s=JSON.stringify({generated:new Date().toISOString(),ok,cov:[...cov].sort(),down:[...down],geo,a:A});fs.writeFileSync('data/live/alerts.json',s);console.log('allerte',A.length,'zone',geo.length,Math.round(s.length/1024)+' KB, paesi coperti',cov.size)}
