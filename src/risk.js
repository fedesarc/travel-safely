// Motore di rischio. Ogni motivo è {c:categoria, k:chiave testo, p:parametri, s:punteggio 0-100, n:fonte, u:link}
import {dist,countryAt,nearestLand,countries,wrapLon} from './geo.js';
import {getJSON} from './net.js';
import zonesD from '../data/zones.json';
import seedAdv from '../data/advisories.json';
import airports from '../data/airports.json';
import {lang} from './i18n.js';
import {loadAlerts,alertItems,textOnly,covered,readOK} from './alerts.js';
import {loadSignals,signalItems,signalsOK} from './signals.js';
import {NEWS_SERVER} from './config.js';
export const CATS=['pol','soc','nat','met','air','ter','hea','acc'];
export const level=s=>s==null?0:s<20?1:s<45?2:s<60?3:s<80?4:5;
let adv=seedAdv;
export async function initData(){if(location.protocol==='file:')return;try{const d=await getJSON('data/advisories.json',{ttl:3600});if(d.us&&Object.keys(d.us).length>100)adv=d}catch{}}
const r0=Math.round,UK='https://www.gov.uk/foreign-travel-advice/';
// ---------- avvisi dei governi (per paese)
const usS=[0,5,25,60,90],caS=[5,25,60,92],hom=h=>h<2?4:h<5?12:h<10?25:h<20?38:h<40?55:68;
export function countryItems(cc){const o=[];if(!cc)return o;
 if(adv.us[cc])o.push({c:'pol',k:'f_us',p:{n:adv.us[cc]},s:usS[adv.us[cc]],n:'U.S. Department of State',u:'https://travel.state.gov/en/international-travel/travel-advisories.html'});
 if(adv.ca[cc]!=null)o.push({c:'pol',k:'f_ca',p:{n:adv.ca[cc]+1},s:caS[adv.ca[cc]],n:'Government of Canada',u:'https://travel.gc.ca/travelling/advisories'});
 if(adv.hom[cc]!=null)o.push({c:'soc',k:'f_homicide',p:{n:adv.hom[cc]},s:hom(adv.hom[cc]),n:'UNODC / World Bank',u:'https://data.worldbank.org/indicator/VC.IHR.PSRC.P5'});
 return o}
// argomenti cercati nei testi ufficiali. restr = finisce in "Restrizioni e usanze"
const TOPICS=[['terror','pol',/terroris(ts are (very )?likely|m in )/i,0],['kidnap','pol',/kidnap/i,24],['mines','pol',/landmine|unexploded/i,30],['protest','pol',/protests?|demonstrations?|civil unrest/i,8],['conflict','pol',/armed conflict|airstrikes?|shelling|missile|military activity/i,34],
['crime','soc',/violent crime|armed robbery|muggings?|carjack/i,18],['theft','soc',/pickpocket|petty crime|bag.?snatch/i,8],['spiking','soc',/spiked|drink spiking|sexual assault/i,12],
['quake','nat',/earthquake/i,10],['volcano','nat',/volcan/i,10],['cyclone','nat',/hurricane|typhoon|cyclone/i,14],['flood','nat',/flood/i,10],['wildfire','nat',/wildfire|forest fire|bushfire/i,8],
['malaria','hea',/malaria/i,18],['dengue','hea',/dengue/i,12],['yellow','hea',/yellow fever/i,14],['rabies','hea',/rabies/i,8],['altitude','hea',/altitude sickness/i,10],['medcare','hea',/medical (facilities|care|treatment)[^.]{0,80}(limited|poor|basic|not available|expensive)/i,18],
['religion',0,/religio|blasphem|proselyti|bible|ramadan|islamic|mosque/i],['lgbt',0,/lgbt|same-sex|homosexual/i],['dress',0,/dress (code|modestly|conservatively)|modest dress|cover(ing)? your (face|head|shoulders)|face covering/i],['women',0,/\bwomen\b/i],['ethnic',0,/racis|ethnic|minority|nationalis|skin colour/i],['alcohol',0,/alcohol/i],['drugs',0,/illegal drugs|drug (offences|possession)|possession of drugs/i],['medicine',0,/prescription medic|controlled (drug|medic)|bring(ing)? medic/i],['photo',0,/photograph|taking photos/i],['drones',0,/drones?\b/i],['dual',0,/dual national/i],['animals',0,/wildlife|animals|\bdogs?\b|\bpets?\b/i],['smoke',0,/smok|vap(e|ing)|e-cigarette/i]];
function clean(el){return el.textContent.replace(/\s+/g,' ').trim()}
export function gradeText(id,text){const sen=text.split(/(?<=[.!?:])\s+/);if(id==='kidnap'){const n=sen.filter(x=>/kidnap/i.test(x)).length,strong=/(very high|high|heightened|significant) (threat|risk) of (\w+,? ){0,3}kidnap|kidnap\w* (is|are) (widespread|common)/i.test(text);return!n?0:n>=12?88:strong&&n>=5?68:strong||n>=8?58:n>=4?40:25}
 const n=sen.filter(x=>/armed conflict|air ?strikes?|shelling|missiles?|drone attacks?|ongoing fighting|fighting (between|in|has|occurred)|military (activity|operations?|action)|(?<!home )invasion|hostilities|\bwar\b(?! (memorial|museum|cemeter|grave|crime))/i.test(x)).length;return!n?0:n>=8?88:n>=4?45:10}
export async function ukAdvice(cc){const slug=countries[cc]?.s;if(!slug)return null;
 const d=await getJSON('https://www.gov.uk/api/content/foreign-travel-advice/'+slug,{ttl:1800,timeout:25000});const det=d.details;
 const parts=det.parts.map(p=>({slug:p.slug,doc:new DOMParser().parseFromString(p.body,'text/html')}));
 const topics=[],els=(p,sel='p,li')=>[...p.doc.querySelectorAll(sel)],good=t=>t.length>25&&!/^Find out|general advice for|^see /i.test(t);
 // usanze e leggi: si leggono solo i paragrafi sotto "Laws and cultural differences", per non confonderle con altri avvisi
 const laws=[];for(const p of parts)if(p.slug==='safety-and-security'){let on=false;for(const e of els(p,'h2,p,li')){if(e.tagName==='H2')on=/laws|cultural/i.test(e.textContent);else if(on)laws.push([p,e])}}
 const order=['safety-and-security','health','regional-risks','entry-requirements','warnings-and-insurance'];const all=parts.filter(p=>p.slug!=='getting-help').sort((a,b)=>order.indexOf(a.slug)-order.indexOf(b.slug)).flatMap(p=>els(p).map(e=>[p,e]));
 const text=parts.filter(p=>p.slug!=='getting-help').map(p=>clean(p.doc.body)).join(' ');const grade=id=>gradeText(id,text);
 for(const[id,c,re,s]of TOPICS){let pool=c?all:laws;if(id==='medicine')pool=[...laws,...all.filter(x=>x[0].slug==='health')];const f=pool.find(([,e])=>{const t=clean(e);return good(t)&&re.test(t)&&!(id==='animals'&&/\bmeat|milk\b/i.test(t))});if(!f)continue;const[p,el]=f;let t=clean(el);if(el.tagName==='LI'&&el.parentElement.previousElementSibling?.tagName==='P')t=clean(el.parentElement.previousElementSibling)+' '+t;let sc=s;
  if(id==='terror'){const b=p.doc.body.textContent;if(!/Terrorists are/.test(b))continue;sc=/Terrorists are very likely/.test(b)?45:/Terrorists are likely/.test(b)?24:8}
  if(id==='kidnap'||id==='conflict'){const g=grade(id);if(!g)continue;sc=g}
  topics.push({id,c,s:sc,t:t.length>420?t.slice(0,417)+'…':t,u:UK+slug+'/'+p.slug})}
 const ent=parts.find(p=>p.slug==='entry-requirements');let entry=null;if(ent){const h=[...ent.doc.querySelectorAll('h2,h3')].find(x=>/^visa|visa requirements/i.test(x.textContent.trim()));let e=h?.nextElementSibling,t=[];while(e&&!/^H/.test(e.tagName)&&t.join(' ').length<420){t.push(clean(e));e=e.nextElementSibling}if(t.length)entry={t:t.join(' ').slice(0,600),u:UK+slug+'/entry-requirements'}}
 return{slug,status:det.alert_status||[],change:det.change_description,updated:det.updated_at||d.public_updated_at,parts,topics,entry,u:UK+slug}}
function ukItems(uk,names,cc){const o=[],n='UK FCDO',u=uk.u,s=uk.status.join(' ');
 if(/avoid_all_travel_to_whole/.test(s))o.push({c:'pol',k:'f_uk_all',s:94,n,u});else if(/avoid_all_but_essential_travel_to_whole/.test(s))o.push({c:'pol',k:'f_uk_ess',s:66,n,u});
 if(/to_parts/.test(s)){const hit=names.length&&regionHit(uk,names);o.push(hit?{c:'pol',k:'f_uk_named',p:{a:hit.name},s:hit.all?86:66,n,u:u+'/warnings-and-insurance',q:hit.q}:{c:'pol',k:'f_uk_parts',s:30,n,u:u+'/warnings-and-insurance'})}
 for(const t of uk.topics)if(t.c)o.push({c:t.c,k:'f_topic',p:{t:'@t_'+t.id},s:t.id==='conflict'&&adv.us[cc]===4?Math.max(t.s,72):t.s,n,u:t.u,q:t.t});return o}
function regionHit(uk,names){const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');for(const p of uk.parts){if(p.slug!=='warnings-and-insurance')continue;let ctx='';for(const e of p.doc.body.querySelectorAll('p,li,h2,h3,h4')){const t=clean(e);if(/advises against all/i.test(t))ctx=t;else if(/^(H|P)/.test(e.tagName))ctx='';if(!ctx)continue;
 // si ignorano le parentesi (nomi di strade) e le eccezioni: "tranne la città di..."
 if(/\b(roads?|highways?|routes?|motorways?|railways?|[AB]\d{1,3})\b.*\b(between|from|to|via)\b/i.test(t))continue; // la città è solo un estremo di una strada a rischio
 const bare=t.replace(/\([^)]*\)/g,' ').replace(/\b(except|excluding|apart from|other than)\b.*$/i,' ');for(const nm of names)if(nm.length>3&&new RegExp('\\b'+esc(nm)+'\\b(?! (road|highway|border))','i').test(bare))return{name:nm,all:!/all but essential/i.test(ctx),q:(ctx===t?t:ctx+' '+t).slice(0,420)}}}return null}
// ---------- eventi in corso nel mondo
let evCache={t:0,list:[],ok:{}};
const flat=g=>{let c=g.coordinates;while(Array.isArray(c[0]))c=c[c.length-1];return c};
export async function events(){if(Date.now()-evCache.t<240e3)return evCache;const ok={};const L=[];
 const get=(n,u,o,f)=>getJSON(u,o).then(d=>{ok[n]=true;f(d)}).catch(()=>{ok[n]=false});
 await Promise.all([
  get('GDACS','https://www.gdacs.org/gdacsapi/api/events/geteventlist/events4app',{ttl:240},d=>d.features.forEach(f=>{const p=f.properties;if(p.iscurrent==='false'&&p.alertlevel==='Green')return;const c=flat(f.geometry);L.push({id:'g'+p.eventtype+p.eventid,ty:p.eventtype,lat:c[1],lon:c[0],al:p.alertlevel,name:p.name,d:p.fromdate?.slice(0,10),base:{Green:14,Orange:58,Red:88}[p.alertlevel]||14,r:{EQ:180,TC:500,FL:160,VO:70,WF:45,DR:250}[p.eventtype]||100,n:'GDACS',u:p.url?.report})})),
  get('NASA EONET','https://eonet.gsfc.nasa.gov/api/v3/events/geojson?status=open&days=21&limit=400',{ttl:900,timeout:30000},d=>d.features.forEach(f=>{const p=f.properties,cat=p.categories[0]?.id;if(/prescribed/i.test(p.title))return;const m={wildfires:['WF',46,28],volcanoes:['VO',48,55],severeStorms:['TC',66,450],floods:['FL',48,90],landslides:['LS',50,25],seaLakeIce:['IC',46,90],dustHaze:['DU',36,150],snow:['SN',36,150]}[cat];if(!m)return;const c=flat(f.geometry);L.push({id:'e'+p.id,ty:m[0],lat:c[1],lon:c[0],name:p.title,d:p.date?.slice(0,10),base:m[1],r:m[2],n:'NASA EONET',u:p.sources?.[0]?.url||p.link})})),
  get('USGS','https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson',{ttl:240},d=>d.features.forEach(f=>{const m=f.properties.mag;if(m<4)return;const c=f.geometry.coordinates;const age=(Date.now()-f.properties.time)/864e5;L.push({id:'u'+f.id,ty:'EQ',mag:m,lat:c[1],lon:c[0],name:f.properties.title,d:new Date(f.properties.time).toISOString().slice(0,10),base:Math.min(95,(m-3.4)*25)*(1-age/14),r:Math.min(400,10**(.42*m-.35)),n:'USGS',u:f.properties.url})}))]);
 const seen=new Map();L.forEach(e=>{const o=seen.get(e.id);if(!o||o.d<e.d)seen.set(e.id,e)});
 const list=[...seen.values()].filter(e=>!(e.n==='GDACS'&&e.ty==='EQ'&&L.some(x=>x.n==='USGS'&&dist([x.lat,x.lon],[e.lat,e.lon])<60&&Math.abs(Date.parse(x.d)-Date.parse(e.d))<2*864e5)));
 evCache={t:Object.values(ok).some(Boolean)?Date.now():0,list,ok};return evCache}
export const eventList=()=>evCache.list;
function eventItems(p,list){const o=[];for(const e of list){const d=dist(p,[e.lat,e.lon]);if(d>e.r)continue;const s=e.base*(1-.75*d/e.r);if(s<4)continue;o.push(e.mag?{c:'nat',k:'f_quake',p:{m:+e.mag.toFixed(1),km:r0(d),d:e.d},s,n:e.n,u:e.u,id:e.id,at:e}:{c:'nat',k:e.al?'f_event_al':'f_event',p:{e:'@ev_'+e.ty,km:r0(d),a:'@al_'+e.al},q:e.name,s,n:e.n,u:e.u,id:e.id,at:e})}return o.sort((a,b)=>b.s-a.s).slice(0,6)}
function zoneItems(p){const o=[];for(const z of zonesD.zones){const d=dist(p,[z[1],z[2]]);if(d>z[3])continue;const c={rad:'air',tox:'air',gas:'air',mined:'pol',pirate:'pol',sea:'met',tide:'ter',death:'ter',wild:'acc'}[z[4]]||'acc';o.push({c,k:'f_zone',p:{name:z[0],t:'@z_'+z[4]},s:z[5],n:'Travel Safely',id:'z'+z[0],at:{lat:z[1],lon:z[2],r:z[3]},z:z[4]})}return o}
export const zones=zonesD.zones;
// ---------- meteo
export function wxItems(w,sea){const o=[],c=w.current||{},d=w.daily||{},n='Open-Meteo',u='https://open-meteo.com/',mx=a=>Math.max(...(a||[]).slice(0,2).filter(x=>x!=null)),mn=a=>Math.min(...(a||[]).slice(0,2).filter(x=>x!=null));const A=(k,p,s)=>o.push({c:'met',k,p,s,n,u});
 const hot=mx(d.apparent_temperature_max),cold=mn(d.apparent_temperature_min),g=Math.max(c.wind_gusts_10m||0,mx(d.wind_gusts_10m_max)),rain=mx(d.precipitation_sum),snow=mx(d.snowfall_sum),uv=mx(d.uv_index_max),codes=[c.weather_code,...(d.weather_code||[]).slice(0,2)];
 if(hot>=33)A('f_hot',{n:r0(hot)},hot>=52?88:hot>=45?66:hot>=39?42:22);if(cold<=-8)A('f_cold',{n:r0(cold)},cold<=-45?90:cold<=-30?70:cold<=-18?46:22);
 if(g>=60)A('f_wind',{n:r0(g)},g>=130?88:g>=100?70:g>=80?48:24);if(rain>=30)A('f_rain',{n:r0(rain)},rain>=150?78:rain>=80?56:28);if(snow>=8)A('f_snow',{n:r0(snow)},snow>=50?66:snow>=25?46:26);
 if(codes.some(x=>x>=95))A('f_storm',{},codes.some(x=>x>95)?42:30);if(c.visibility!=null&&c.visibility<1000)A('f_fog',{n:r0(c.visibility)},c.visibility<200?40:24);if(uv>=8)A('f_uv',{n:r0(uv)},uv>=11?28:16);
 if(codes.some(x=>x===66||x===67||x===56||x===57))A('f_ice',{},40);return o}
export function seaItems(m){const o=[],w=Math.max(m.current?.wave_height||0,...(m.daily?.wave_height_max||[]).slice(0,2).map(x=>x||0)),t=m.current?.sea_surface_temperature,v=m.current?.ocean_current_velocity,n='Open-Meteo Marine',u='https://open-meteo.com/en/docs/marine-weather-api';if(w>=1.5)o.push({c:'met',k:'f_waves',p:{n:+w.toFixed(1)},s:w>=9?94:w>=6?80:w>=4?62:w>=2.5?40:20,n,u});if(t!=null&&t<15)o.push({c:'met',k:'f_seacold',p:{n:r0(t)},s:t<5?62:t<10?46:30,n,u});if(v>=4)o.push({c:'met',k:'f_current',p:{n:+v.toFixed(1)},s:v>=7?46:26,n,u});return o}
const WX='current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,visibility&daily=apparent_temperature_max,apparent_temperature_min,precipitation_sum,snowfall_sum,wind_gusts_10m_max,uv_index_max,weather_code&forecast_days=3&timezone=auto';
const SEA='current=wave_height,sea_surface_temperature,ocean_current_velocity&daily=wave_height_max&forecast_days=3&timezone=auto';
const q=ps=>'latitude='+ps.map(p=>p[0].toFixed(3)).join()+'&longitude='+ps.map(p=>wrapLon(p[1]).toFixed(3)).join();
const arr=d=>Array.isArray(d)?d:[d];
export const weather=ps=>getJSON(`https://api.open-meteo.com/v1/forecast?${q(ps)}&${WX}`,{ttl:600}).then(arr);
export const marine=ps=>getJSON(`https://marine-api.open-meteo.com/v1/marine?${q(ps)}&${SEA}`,{ttl:600}).then(arr);
// ---------- rilievo: pendenza e salti dal modello digitale (circa 10-30 m)
const Z=13;
export async function relief(lat,lon){const n=2**Z,x=(wrapLon(lon)+180)/360*n,ys=Math.asinh(Math.tan(lat*Math.PI/180)),y=(1-ys/Math.PI)/2*n;const tx=Math.floor(x),ty=Math.floor(y);if(ty<0||ty>=n)throw Error('polar');
 const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);if(!r.ok)throw Error('HTTP '+r.status);const bm=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const cv=new OffscreenCanvas(256,256),g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);const px=g.getImageData(0,0,256,256).data;
 const H=(i,j)=>{const k=(j*256+i)*4;return px[k]*256+px[k+1]+px[k+2]/256-32768},res=40075016*Math.cos(lat*Math.PI/180)/n/256,ci=Math.min(255,Math.floor((x-tx)*256)),cj=Math.min(255,Math.floor((y-ty)*256)),alt=H(ci,cj);
 const R=Math.round(250/res);let slope=0,drop=0,dd=0;for(let j=Math.max(1,cj-R);j<=Math.min(254,cj+R);j++)for(let i=Math.max(1,ci-R);i<=Math.min(254,ci+R);i++){const gx=(H(i+1,j)-H(i-1,j))/(2*res),gy=(H(i,j+1)-H(i,j-1))/(2*res);const s=Math.atan(Math.hypot(gx,gy))*180/Math.PI;if(s>slope)slope=s;const h=alt-Math.max(0,H(i,j));if(h>drop){drop=h;dd=Math.hypot(i-ci,j-cj)*res}}
 return{alt,slope,drop,dd}}
function terItems(r,sea){const o=[],n='Terrain Tiles (SRTM, EU-DEM…)',u='https://registry.opendata.aws/terrain-tiles/',A=(k,p,s)=>o.push({c:'ter',k,p,s,n,u});if(sea)return o;
 if(r.alt>=5500)A('f_alt2',{n:r0(r.alt)},r.alt>=7500?95:78);else if(r.alt>=2500)A('f_alt1',{n:r0(r.alt)},r.alt>=4000?46:24);
 if(r.slope>=30)A('f_slope',{n:r0(r.slope)},r.slope>=50?62:r.slope>=40?48:30);if(r.drop>=80&&r.drop/Math.max(r.dd,1)>.6)A('f_drop',{n:r0(r.drop),d:r0(r.dd)},r.drop>=200?60:42);return o}
// ---------- OpenStreetMap intorno al punto
const HZ=v=>/flood/.test(v)?'@ev_FL':/rock|slide|avalanche|erosion/.test(v)?'@ev_LS':/animal|shark|croc|snake|bear/.test(v)?'@z_wild':/gas/.test(v)?'@z_gas':/tide|current|rip/.test(v)?'@z_sea':/quake/.test(v)?'@ev_EQ':/volcan/.test(v)?'@ev_VO':/fire/.test(v)?'@ev_WF':v.replace(/_/g,' ');
const SAC={mountain_hiking:['T2',14],demanding_mountain_hiking:['T3',28],alpine_hiking:['T4',46],demanding_alpine_hiking:['T5',60],difficult_alpine_hiking:['T6',72]};
// Server mondiale principale, poi la riserva. Chi rifiuta non viene richiamato per 15 minuti: insistere fa bloccare l'utente.
// Mai server che coprono un solo paese: risponderebbero "nessun ospedale". Le risposte valgono 7 giorni.
const resting={};
async function overpass(ql){let err=Error('in pausa');for(const host of['overpass-api.de','overpass.private.coffee']){if(resting[host]>Date.now())continue;try{const d=await getJSON(`https://${host}/api/interpreter`,{ttl:604800,store:true,timeout:28000,body:'data='+encodeURIComponent(ql)});if(d.remark&&/error|timed out/i.test(d.remark))throw Error(d.remark);return d}catch(e){resting[host]=Date.now()+9e5;err=e}}throw err}
export async function osm(lat,lon,sea){const a=`${lat.toFixed(5)},${lon.toFixed(5)}`;if(sea)return{items:[],hosp:null,sea:true};
 const ql=`[out:json][timeout:25];way(around:400,${a})[natural=cliff];out tags geom 25;is_in(${a})->.i;(area.i[landuse=military];area.i[military];area.i[boundary=aboriginal_lands];area.i[access~"^(no|private)$"];area.i[hazard];);out tags 10;(nwr(around:3000,${a})[landuse=military];nwr(around:3000,${a})[military~"^(danger_area|range|base|training_area|nuclear_explosion_site|trench|bunker)$"];nwr(around:3000,${a})[hazard];nwr(around:1500,${a})[man_made~"^(mineshaft|adit)$"];nwr(around:1500,${a})[natural~"^(glacier|sinkhole|tidalflat)$"];way(around:800,${a})[highway][sac_scale];way(around:800,${a})[highway][trail_visibility];nwr(around:30000,${a})["plant:source"=nuclear];);out tags center 90;nwr(around:30000,${a})[amenity=hospital];out tags center 40;way(around:3000,${a})[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|track|living_street)$"];out ids center 1;`;
 const d=await overpass(ql);
 const o=[],n='OpenStreetMap',el=d.elements,P=[lat,lon],U=e=>`https://www.openstreetmap.org/${e.type}/${e.id}`,D=e=>{const c=e.center||e;return c.lat!=null?dist(P,[c.lat,c.lon]):0},A=(c,k,p,s,e)=>o.push({c,k,p,s,n,u:e&&e.type!=='area'?U(e):'https://www.openstreetmap.org/copyright',id:e&&'o'+e.id});
 let cl=null;el.filter(e=>e.geometry).forEach(e=>e.geometry.forEach(g=>{if(!g)return;const k=dist(P,[g.lat,g.lon]);if(!cl||k<cl.k)cl={k,e}}));if(cl)A('ter','f_cliff',{n:Math.max(1,r0(cl.k*1000))},cl.k<.06?68:cl.k<.15?54:36,cl.e);
 const T=f=>el.filter(e=>e.tags&&f(e.tags,e)).sort((a,b)=>D(a)-D(b));
 const inMil=T((t,e)=>e.type==='area'&&(t.military||t.landuse==='military'))[0];if(inMil)A('acc','f_mil_in',{name:inMil.tags.name||''},62);else{const m=T((t,e)=>e.type!=='area'&&!/bunker|trench/.test(t.military||'')&&(t.military||t.landuse==='military'))[0];if(m)A('acc','f_mil',{name:m.tags.name||'',km:+D(m).toFixed(1)},/danger|range/.test(m.tags.military||'')?40:18,m)}
 const hz=T(t=>t.hazard);const mine=hz.find(e=>/mine|unexploded|uxo/i.test(e.tags.hazard+(e.tags.military||'')));if(mine)A('pol','f_mines',{km:+D(mine).toFixed(1)},D(mine)<1?92:70,mine);const hr=hz.find(e=>/nuclear|radiation|contamin/i.test(e.tags.hazard));if(hr)A('air','f_contam',{km:+D(hr).toFixed(1)},64,hr);const h2=hz.filter(e=>e!==mine&&e!==hr)[0];if(h2)A('ter','f_hazard',{t:HZ(h2.tags.hazard),km:+D(h2).toFixed(1)},26,h2);
 const abo=T(t=>t.boundary==='aboriginal_lands')[0];if(abo)A('acc','f_zone',{name:abo.tags.name||'',t:'@z_permit'},22);const pr=T((t,e)=>e.type==='area'&&/no|private/.test(t.access||'')&&!t.military)[0];if(pr)A('acc','f_private',{},30);
 const sh=T(t=>/mineshaft|adit/.test(t.man_made||''))[0];if(sh)A('ter','f_shaft',{n:r0(D(sh)*1000)},D(sh)<.3?46:28,sh);
 const nat=k=>T(t=>t.natural===k)[0];if(nat('glacier'))A('ter','f_glacier',{},46,nat('glacier'));if(nat('sinkhole'))A('ter','f_sink',{},30,nat('sinkhole'));if(nat('tidalflat'))A('ter','f_tide',{},30,nat('tidalflat'));
 const tr=T(t=>SAC[t.sac_scale]).sort((a,b)=>SAC[b.tags.sac_scale][1]-SAC[a.tags.sac_scale][1])[0];if(tr)A('ter','f_trail',{s:SAC[tr.tags.sac_scale][0],name:tr.tags.name||''},SAC[tr.tags.sac_scale][1],tr);const tv=T(t=>/bad|horrible|^no$/.test(t.trail_visibility||''))[0];if(tv)A('ter','f_trailvis',{},36,tv);
 const nk=T(t=>t['plant:source']==='nuclear')[0];if(nk)A('air','f_nuke',{name:nk.tags.name||'',km:r0(D(nk))},14,nk);
 const hs=T(t=>t.amenity==='hospital')[0];if(hs){const k=D(hs);if(k>10)A('hea','f_hosp',{km:r0(k)},k>20?30:16,hs)}else A('hea','f_nohosp',{km:30},48);
 if(!el.some(e=>!e.tags&&e.type==='way'))A('acc','f_noroad',{km:3},46);
 return{items:o,hosp:hs?{name:hs.tags.name||'',km:D(hs),phone:hs.tags.phone||hs.tags['contact:phone'],p:hs.center?[hs.center.lat,hs.center.lon]:[hs.lat,hs.lon]}:null}}
// ---------- combinazione
// ---------- punteggio di sicurezza
// Si parte da 100. Ogni parametro toglie punti fino al suo massimo, in ordine di importanza: [sigla, massimo, testo, fonti necessarie].
// La gravità (0-100) pesa più che in proporzione: i piccoli rischi tolgono poco, quelli seri quasi tutto il loro massimo.
export const PARAMS=[['gov',95,'par_gov'],['war',92,'t_conflict',['UK FCDO']],['kid',85,'t_kidnap',['UK FCDO']],['rad',80,'par_rad',['OpenStreetMap']],['nat',75,'c_nat',['GDACS','USGS','@al_src']],['forb',70,'z_forb',['OpenStreetMap']],['ter',68,'c_ter',['Terrain','OpenStreetMap']],['terr',65,'t_terror',['UK FCDO']],['sea',65,'par_sea',['Open-Meteo Marine']],['resc',60,'par_resc',['OpenStreetMap']],['crime',60,'t_crime'],['wild',50,'z_wild'],['wx',45,'par_wx',['Open-Meteo']],['hea',40,'c_hea',['UK FCDO']],['air',30,'par_air',['Open-Meteo Air']],['prot',25,'t_protest',['UK FCDO']],['theft',15,'t_theft',['UK FCDO']]];
const TP={conflict:'war',mines:'war',kidnap:'kid',terror:'terr',protest:'prot',crime:'crime',spiking:'crime',theft:'theft'},ZP={mined:'war',pirate:'kid',rad:'rad',tox:'rad',gas:'rad',sea:'sea',tide:'ter',death:'ter',wild:'wild',forb:'forb',permit:'forb',muslim:'forb',women:'forb',sacred:'forb'},KP={f_clash:'war',f_mines:'war',f_protest:'prot',f_homicide:'crime',f_contam:'rad',f_nuke:'rad',f_waves:'sea',f_seacold:'sea',f_current:'sea',f_aqi:'air',f_mil:'forb',f_mil_in:'forb',f_private:'forb',f_hosp:'resc',f_nohosp:'resc'};
export function paramOf(i){if(/^f_(us|ca|uk_\w+)$/.test(i.k))return'gov';if(i.z)return ZP[i.z]||'resc';if(i.k==='f_zone')return'forb';if(i.k==='f_topic'){const t=TP[(i.p?.t||'').slice(3)];if(t)return t}if(i.p?.t==='@w_coast')return'sea';return KP[i.k]||{pol:'war',soc:'crime',nat:'nat',met:'wx',air:'air',ter:'ter',hea:'hea',acc:'resc'}[i.c]}
// Il meteo passa in fretta e si può evitare aspettando: massimo 45 punti, che salgono fino a 85 quando è estremo.
const maxOf=(id,max,sev)=>id==='wx'?max+40*Math.max(0,Math.min(1,(sev-60)/25)):max;
function severity(id,l){if(!l.length)return 0;if(id==='gov'){const g=l.map(i=>i.s);return .6*Math.max(...g)+.4*g.reduce((a,b)=>a+b)/g.length}const s=l[0].s,rest=l.slice(1).reduce((a,i)=>a+i.s,0);return Math.min(100,s+(100-s)*Math.min(.15,rest/1200))}
export function combine(items){const cats={},by={};for(const i of items)(by[paramOf(i)]??=[]).push(i);
 const P=PARAMS.map(([id,max,name,need])=>{const l=(by[id]||[]).sort((a,b)=>b.s-a.s),sev=severity(id,l),m=maxOf(id,max,sev);return{id,name,need,max:Math.round(m),sev:Math.round(sev),l,x:Math.min(.999,m/100*(sev/100)**1.5)}});
 // "estremo" solo se almeno un pericolo è estremo da solo: tanti rischi medi si fermano a 79
 // i punti tolti si dividono in proporzione e la somma fa esattamente 100 - sicurezza
 const L=P.reduce((a,p)=>a-Math.log(1-p.x),0),score=Math.min(items.some(i=>i.s>=80)?100:79,Math.round(100*(1-Math.exp(-L))));for(const p of P)p.raw=L?score*-Math.log(1-p.x)/L:0;let left=score-P.reduce((a,p)=>a+(p.pts=Math.floor(p.raw)),0);[...P].sort((a,b)=>b.raw%1-a.raw%1).forEach(p=>{if(left>0&&p.raw>0){p.pts++;left--}});
 for(const c of CATS){const l=items.filter(i=>i.c===c).map(i=>i.s*(c==='met'&&paramOf(i)==='wx'?maxOf('wx',45,i.s)/75:1));cats[c]=Math.round(Math.min(100,Math.max(0,...l)))}
 return{cats,params:P,score}}
export function light(p,cc,wx,ev,sea,al){const it=[...(al?[...alertItems(p),...signalItems(p)]:[]),...countryItems(cc),...zoneItems(p),...eventItems(p,ev),...(wx?wxItems(wx):[]),...(sea||[])];return{items:it,...combine(it)}}
export async function place(lat,lon){const d=await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(5)}&lon=${wrapLon(lon).toFixed(5)}&zoom=14&accept-language=${lang()}`,{ttl:86400,store:true});return d}
const namesEn=async(lat,lon)=>{const d=await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(5)}&lon=${wrapLon(lon).toFixed(5)}&zoom=10&accept-language=en`,{ttl:86400,store:true});const a=d.address||{};const o=[];for(const k of['state','region','province','state_district','county','district','city','town','municipality'])if(a[k]){o.push(a[k],a[k].replace(/\s+(Region|Province|State|Governorate|District|County|Oblast|Prefecture|Zone|Department)$/i,''))}return[...new Set(o)]};
// ---------- valutazione completa di un punto
export async function assess(lat,lon,onPart){lon=wrapLon(lon);const P=[lat,lon],src={},items=[];const A={p:P,items,src,t:Date.now(),cc:countryAt(lat,lon)};
 const run=(n,pr,f)=>pr.then(d=>{src[n]=true;f&&f(d)}).catch(e=>{src[n]=false;console.warn(n,e.message)}).then(()=>{Object.assign(A,combine(items));onPart&&onPart(A)});
 const pl=run('OpenStreetMap Nominatim',place(lat,lon),d=>{A.place=d;const c=d.address?.country_code?.toUpperCase();if(!A.cc&&c&&!/^(country|ocean|sea)$/.test(d.addresstype||''))A.cc=c});
 await pl;A.sea=!A.cc;if(A.sea)A.coast=nearestLand(lat,lon);const cc=A.cc;
 items.push(...countryItems(cc),...zoneItems(P));if(cc)src['U.S. / Canada / UNODC']=true;
 if(A.sea)items.push({c:'acc',k:'f_sea',p:{km:r0(A.coast.km)},s:Math.min(78,30+A.coast.km/12),n:'Natural Earth',u:'https://www.naturalearthdata.com/'});if(Math.abs(lat)>66)items.push({c:'acc',k:'f_polar',p:{},s:Math.abs(lat)>78?64:34,n:'Travel Safely'});
 const ap=nearAirport(P,1)[0];if(ap&&ap.km>250)items.push({c:'acc',k:'f_far',p:{km:r0(ap.km)},s:Math.min(50,ap.km/20),n:'OurAirports',u:'https://ourairports.com/'});
 const jobs=[events().then(e=>{Object.assign(src,e.ok);items.push(...eventItems(P,e.list));Object.assign(A,combine(items));onPart&&onPart(A)}),
  run('Open-Meteo',weather([P]),d=>{A.wx=d[0];items.push(...wxItems(d[0]))}),
  run('Open-Meteo Air',getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?${q([P])}&current=european_aqi,pm2_5,pm10,dust`,{ttl:900}),d=>{const a=d.current?.european_aqi;A.aqi=a;if(a>=40)items.push({c:'air',k:'f_aqi',p:{n:r0(a),pm:r0(d.current.pm2_5)},s:a>=150?84:a>=100?64:a>=80?46:a>=60?30:16,n:'Copernicus / Open-Meteo',u:'https://open-meteo.com/en/docs/air-quality-api'})}),
  run('Terrain',relief(lat,lon),d=>{A.alt=d.alt;items.push(...terItems(d,A.sea))})];
 jobs.push((async()=>{try{await loadSignals()}catch{}const ok=signalsOK();src['NASA FIRMS']=ok.fires;src.GDELT=ok.ev;items.push(...signalItems(P));Object.assign(A,combine(items));onPart&&onPart(A)})());
 jobs.push((async()=>{const n='@al_src';try{const d=await loadAlerts();let nm=null;if(textOnly(cc))nm=await namesEn(lat,lon).catch(()=>null);const l=alertItems(P,cc,nm);items.push(...l);A.alerts=l.length;A.alertsT=d.t;A.cov=cc?covered(cc):null;src[n]=readOK(cc)}catch{src[n]=false}Object.assign(A,combine(items));onPart&&onPart(A)})());
 if(A.sea||A.coastNear)jobs.push(run('Open-Meteo Marine',marine([P]),d=>{A.marine=d[0];items.push(...seaItems(d[0]))}));
 if(!A.sea)jobs.push(run('OpenStreetMap',osm(lat,lon),d=>{A.hosp=d.hosp;items.push(...d.items)}));
 if(cc==='US')jobs.push(run('NWS',getJSON(`https://api.weather.gov/alerts/active?point=${lat.toFixed(3)},${lon.toFixed(3)}`,{ttl:300}),d=>(d.features||[]).slice(0,4).forEach(f=>items.push({c:'met',k:'f_official',p:{t:f.properties.event},q:f.properties.headline,s:{Extreme:85,Severe:62,Moderate:36}[f.properties.severity]||16,n:'US National Weather Service',u:'https://www.weather.gov/'}))));
 if(countries[cc]?.s)jobs.push(run('UK FCDO',(async()=>{const uk=await ukAdvice(cc);let nm=[];if(/to_parts/.test(uk.status.join()))nm=await namesEn(lat,lon).catch(()=>[]);return{uk,nm}})(),({uk,nm})=>{A.uk=uk;items.push(...ukItems(uk,nm,cc))}));
 await Promise.all(jobs);Object.assign(A,combine(items));const v=Object.values(src);A.okN=v.filter(Boolean).length;A.allN=v.length;
 // con troppo pochi dati non si dà un giudizio: meglio nessun numero che un falso "sicuro"
 if(A.okN/A.allN<.5)A.score=null;A.done=true;onPart&&onPart(A);return A}
export function nearAirport(p,n=1,min=1){return airports.filter(a=>a[5]>=min&&Math.abs(a[2]-p[0])<25).map(a=>({a,km:dist(p,[a[2],a[3]])})).sort((x,y)=>x.km-y.km).slice(0,n)}
// ---------- notizie
const WORDS={en:'danger OR accident OR protest OR storm OR crime OR fire OR closed',it:'incidente OR allerta OR sciopero OR maltempo OR incendio OR rapina OR chiusa',es:'accidente OR alerta OR huelga OR temporal OR incendio OR robo',fr:'accident OR alerte OR grève OR tempête OR incendie OR agression',de:'Unfall OR Warnung OR Streik OR Unwetter OR Brand OR Überfall',pt:'acidente OR alerta OR greve OR temporal OR incêndio OR assalto'};
// notizie del paese preparate da GitHub Actions: in italiano, in inglese per le altre lingue
export async function countryNews(cc){const d=await getJSON(`data/news-${lang()==='it'?'it':'en'}.json`,{ttl:1800});const min=Date.now()-8*864e5;return(d.c?.[cc]?.i||[]).filter(i=>Date.parse(i.d)>min)}
export async function news(name,linkOnly){const l=lang().slice(0,2),L=lang()==='zh'?'zh-CN':l,g={en:'US',zh:'CN',ar:'AE',hi:'IN',bn:'BD',ur:'PK',ja:'JP',ko:'KR',pt:'BR'}[l]||l.toUpperCase();const site=`https://news.google.com/search?q=${encodeURIComponent(name+' when:7d')}&hl=${L}&gl=${g}&ceid=${g}:${L}`;if(linkOnly)return site;const rss=`https://news.google.com/rss/search?q=${encodeURIComponent(`"${name}"${WORDS[l]?` (${WORDS[l]})`:''} when:7d`)}&hl=${L}&gl=${g}&ceid=${g}:${L}`;const out=d=>d.items.slice(0,8).map(i=>({t:i.title,u:i.link,d:i.pubDate})).sort((a,b)=>a.d<b.d?1:-1);
 if(NEWS_SERVER)try{const d=await getJSON(`${NEWS_SERVER}/news?name=${encodeURIComponent(name.slice(0,80))}&lang=${l}`,{ttl:1800,store:true,timeout:28000});if(d.status==='ok')return out(d)}catch(e){console.warn('notizie',e.message)}
 const ask=()=>getJSON('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(rss),{ttl:1800,store:true,timeout:15000});const d=await ask();if(d.status!=='ok')throw Error('news');return out(d)}
