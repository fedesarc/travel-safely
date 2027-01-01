// Percorsi con ogni mezzo. Una tratta è {mode, line:[[lat,lon]], km, h, k, p, steps}
import {dist,dest,bearing,greatCircle,lineLen,sample,simplify,decodePoly,countryAt,segDist} from './geo.js';
import {getJSON} from './net.js';
import {nearAirport,weather,marine,events,light,wxItems,seaItems,zones,level} from './risk.js';
import {loadAlerts} from './alerts.js';
import {loadSignals,bigFires} from './signals.js';
import ports from '../data/ports.json';
import net from '../data/searoutes.json';
import {lang} from './i18n.js';
export const MODES=['foot','bike','moto','car','bus','train','boat','plane','heli'];
const COST={foot:'pedestrian',bike:'bicycle',moto:'motorcycle',car:'auto'},FOSS={foot:'routed-foot',bike:'routed-bike',car:'routed-car',moto:'routed-car'};
const VL={it:'it-IT',en:'en-US',es:'es-ES',fr:'fr-FR',de:'de-DE',pt:'pt-BR',ru:'ru-RU',tr:'tr-TR',ja:'ja-JP',hi:'hi-IN'};
const LIM={foot:120,bike:400,moto:900,car:900};
function fromTrip(t,mode){let line=[],steps=[];t.legs.forEach(l=>{const s=decodePoly(l.shape),o=line.length;l.maneuvers.forEach(m=>steps.push({t:m.instruction,v:m.verbal_pre_transition_instruction||m.instruction,i:m.begin_shape_index+o,km:m.length,ty:m.type}));line=line.concat(s)});return{mode,line,steps,km:t.summary.length,h:t.summary.time/3600}}
export async function road(mode,pts,alts=0){const direct=dist(pts[0],pts[pts.length-1]);
 if(direct<LIM[mode]){try{const b={locations:pts.map((p,i)=>({lat:p[0],lon:p[1],type:i&&i<pts.length-1?'through':'break'})),costing:COST[mode],language:VL[lang().slice(0,2)]||'en-US',...(alts&&pts.length===2?{alternates:alts}:{})};const d=await getJSON('https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(b)),{ttl:1800,timeout:25000});if(d.trip)return[d.trip,...(d.alternates||[]).map(a=>a.trip)].map(t=>fromTrip(t,mode))}catch(e){console.warn('valhalla',e.message)}}
 const d=await getJSON(`https://routing.openstreetmap.de/${FOSS[mode]}/route/v1/driving/${pts.map(p=>p[1].toFixed(5)+','+p[0].toFixed(5)).join(';')}?overview=full&geometries=geojson`,{ttl:1800,timeout:30000});if(d.code!=='Ok')throw Error(d.code||'route');
 return d.routes.map(r=>({mode,line:r.geometry.coordinates.map(c=>[c[1],c[0]]),steps:[],km:r.distance/1000,h:r.duration/3600}))}
// ---- mare
let G=null;function graph(){if(G)return G;G=net.nodes.map(()=>[]);const P=i=>[net.nodes[i][1],net.nodes[i][0]];net.edges.forEach(([a,b])=>{const d=dist(P(a),P(b));G[a].push([b,d]);G[b].push([a,d])});return G}
const P=i=>[net.nodes[i][1],net.nodes[i][0]];
function dryLine(a,b){const n=Math.max(2,Math.min(30,Math.ceil(dist(a,b)/8)));for(let i=1;i<n;i++){const f=i/n;if(countryAt(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f))return false}return true}
function snap(p){const c=net.nodes.map((n,i)=>[dist(p,[n[1],n[0]]),i]).filter(x=>G[x[1]].length).sort((a,b)=>a[0]-b[0]).slice(0,14);return(c.find(x=>dryLine(p,P(x[1])))||c[0])[1]}
export function seaPath(a,b){graph();if(dist(a,b)<400&&Math.abs(a[1]-b[1])<180&&dryLine(a,b))return[a,b];const s=snap(a),t=snap(b),D=new Map([[s,0]]),prev=new Map(),done=new Set(),h=[[0,s]];
 const push=x=>{h.push(x);let i=h.length-1;while(i){const j=(i-1)>>1;if(h[j][0]<=h[i][0])break;[h[i],h[j]]=[h[j],h[i]];i=j}},pop=()=>{const r=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let m=i,c=2*i+1;if(c<h.length&&h[c][0]<h[m][0])m=c;if(c+1<h.length&&h[c+1][0]<h[m][0])m=c+1;if(m===i)break;[h[i],h[m]]=[h[m],h[i]];i=m}}return r};
 while(h.length){const[d,u]=pop();if(u===t)break;if(done.has(u))continue;done.add(u);for(const[v,w]of G[u]){const nd=d+w;if(nd<(D.get(v)??1e12)){D.set(v,nd);prev.set(v,u);push([nd,v])}}}
 if(!D.has(t))return null;let r=[],u=t;while(u!=null){r.push(P(u));u=prev.get(u)}r=[a,...r.reverse(),b];for(let i=1;i<r.length;i++){while(r[i][1]-r[i-1][1]>180)r[i]=[r[i][0],r[i][1]-360];while(r[i][1]-r[i-1][1]<-180)r[i]=[r[i][0],r[i][1]+360]}return r}
export const nearPort=p=>ports.map(x=>({n:x[0],p:[x[1],x[2]],km:dist(p,[x[1],x[2]])})).sort((a,b)=>a.km-b.km)[0];
const leg=(mode,line,kmh,k,p,km)=>{km=km??lineLen(line);return{mode,line,km,h:km/kmh,k,p}};
// avvicinamento via terra a porto o aeroporto
async function access(a,b,k,p){if(dist(a,b)<.6)return[];const mode=dist(a,b)<2?'foot':'car';try{const r=(await road(mode,[a,b]))[0];const end=r.line[r.line.length-1],o=[{...r,k,p}];const g0=dist(a,r.line[0]),g=dist(end,b);if(g0>5)return null;if(g>25)return null;if(g>1)o.push(leg('foot',[end,b],3,'leg_last',{km:+g.toFixed(1)}));return o}catch{return null}}
const ok=legs=>({ok:true,legs,km:legs.reduce((s,l)=>s+l.km,0),h:legs.reduce((s,l)=>s+l.h,0)});
const no=(k,p)=>({ok:false,k,p});
export async function byMode(mode,a,b,opt={}){const A=a.p,B=b.p,d=dist(A,B);
 if(COST[mode]){if(a.sea||b.sea)return no('no_sea');if(mode==='foot'&&d>1200||mode==='bike'&&d>4000)return no('no_far');let rs;try{rs=await road(mode,[A,B],opt.alts?2:0)}catch{return no('no_road')}
  const mk=r=>{const s=dist(A,r.line[0]),e=dist(r.line[r.line.length-1],B),l=[];if(s>40||e>40)return null;if(s>.4)l.push(leg('foot',[A,r.line[0]],3,'leg_last',{km:+s.toFixed(1)}));l.push({...r,k:'leg_'+(mode==='foot'?'walk':'road'),p:{}});if(e>.4)l.push(leg('foot',[r.line[r.line.length-1],B],3,'leg_last',{km:+e.toFixed(1)}));return ok(l)};
  const m=mk(rs[0]);if(!m)return no('no_road');m.alts=rs.slice(1).map(mk).filter(Boolean);return m}
 if(mode==='bus'||mode==='train'){if(a.sea||b.sea)return no('no_sea');return transit(mode,A,B)}
 if(mode==='boat'){if(!a.sea&&!b.sea&&d<2)return no('no_near');const pa=a.sea?{p:A,n:null,km:0}:nearPort(A),pb=b.sea?{p:B,n:null,km:0}:nearPort(B);if(pa.n&&pa.n===pb.n)return no('no_near');if(!a.sea&&!b.sea&&pa.km+pb.km>d*1.5)return no('no_near');if(pa.km>900||pb.km>900)return no('no_near');
  const la=pa.n?await access(A,pa.p,'leg_to',{a:pa.n}):[],lb=pb.n?await access(pb.p,B,'leg_to',{a:b.name}):[];if(!la||!lb)return no('no_road');const s=seaPath(pa.p,pb.p);if(!s)return no('no_near');
  const r=ok([...la,leg('boat',s,20,'leg_sea',{a:pa.n||a.name,b:pb.n||b.name}),...lb]);r.charter=a.sea||b.sea;return r}
 if(mode==='heli'){if(d>550||d<3)return no(d<3?'no_near':'no_range');const r=ok([leg('heli',greatCircle(A,B,24),220,'leg_heli',{})]);r.h+=.5;r.charter=true;return r}
 if(mode==='plane'){const pick=p=>nearAirport(p,12).map(x=>({...x,w:x.km+{3:0,2:45,1:110}[x.a[5]]})).sort((x,y)=>x.w-y.w)[0];const x=pick(A),y=pick(B);if(!x||!y||x.a[0]===y.a[0]||dist([x.a[2],x.a[3]],[y.a[2],y.a[3]])<130)return no('no_near');const px=[x.a[2],x.a[3]],py=[y.a[2],y.a[3]];
  const la=a.sea?null:await access(A,px,'leg_to',{a:x.a[1]+' ('+x.a[0]+')'});let lb=b.sea?null:await access(py,B,'leg_to',{a:b.name});
  const via=async(p,t,nm)=>{const r=await byMode('boat',p,t);return r.ok?r.legs:null};const la2=la||await via(a,{p:px,name:x.a[1]}),lb2=lb||await via({p:py,name:y.a[1]},b);if(!la2||!lb2)return no('no_road');
  const f=leg('plane',greatCircle(px,py),780,'leg_fly',{a:x.a[1]+' ('+x.a[0]+')',b:y.a[1]+' ('+y.a[0]+')'});f.h+=.6;const r=ok([...la2,f,...lb2]);r.h+=2.5;r.charter=!la||!lb;return r}}
async function transit(mode,A,B){const m=mode==='train'?'RAIL,SUBWAY,TRAM':'BUS,COACH';let d;try{d=await getJSON(`https://api.transitous.org/api/v5/plan?fromPlace=${A[0].toFixed(5)},${A[1].toFixed(5)}&toPlace=${B[0].toFixed(5)},${B[1].toFixed(5)}&transitModes=${m}&numItineraries=3&maxPreTransitTime=2700&maxPostTransitTime=2700&searchWindow=28800`,{ttl:120,timeout:30000})}catch{return no('no_timetable')}
 const its=(d.itineraries||[]).filter(i=>i.legs.some(l=>l.mode!=='WALK'));if(!its.length)return no('no_timetable');const it=its.sort((a,b)=>Date.parse(a.endTime)-Date.parse(b.endTime))[0];
 const legs=it.legs.filter(l=>l.mode!=='WALK'||l.duration>120).map(l=>{const line=l.legGeometry?.points?decodePoly(l.legGeometry.points,l.legGeometry.precision??6):[[l.from.lat,l.from.lon],[l.to.lat,l.to.lon]];const w=l.mode==='WALK',nm=x=>x.name==='START'||x.name==='END'?'':x.name;const late=Math.round((Date.parse(l.startTime)-Date.parse(l.scheduledStartTime||l.startTime))/60000);return{mode:w?'foot':mode,line:line.length>1?line:[[l.from.lat,l.from.lon],[l.to.lat,l.to.lon]],km:(l.distance||0)/1000||lineLen(line),h:l.duration/3600,k:w?'leg_walk':'leg_transit',p:w?{}:{r:l.displayName||l.routeShortName||l.tripShortName||'',a:nm(l.from),b:nm(l.to)},dep:l.startTime,arr:l.endTime,late,track:l.from.track,cancelled:l.cancelled,agency:l.agencyName}});
 const r=ok(legs);r.dep=it.startTime;r.arr=it.endTime;r.h=(Date.parse(it.endTime)-Date.parse(it.startTime))/36e5;return r}
// ---- rischio lungo il percorso
const ACCIDENT={foot:6,bike:16,moto:26,car:12,bus:6,train:3,boat:14,plane:3,heli:18};
// aggiunge un punto di controllo dove il percorso passa dentro l'area di un pericolo noto, anche se cade fra due campioni
function dense(line,S,ev){const la=line.map(p=>p[0]),lo=line.map(p=>p[1]),b=[Math.min(...la),Math.min(...lo),Math.max(...la),Math.max(...lo)];const add=[];for(const[y,x,r,s]of[...ev.map(e=>[e.lat,e.lon,e.r,e.base]),...zones.map(z=>[z[1],z[2],z[3],z[5]])]){const m=r/111,mx=m/Math.max(.15,Math.cos(y*Math.PI/180));if(y<b[0]-m||y>b[2]+m||x<b[1]-mx||x>b[3]+mx||s<20)continue;let bd=1e9,bi=0;for(let i=0;i<line.length;i++){const d=dist([y,x],line[i]);if(d<bd){bd=d;bi=i}}if(bd<r&&!S.some(q=>dist(q.p,line[bi])<r*.15))add.push({i:Math.max(1,bi),p:line[bi],w:s*(1-.75*bd/r)})}
 add.sort((x,y)=>y.w-x.w);const pick=add.slice(0,10);if(!pick.length)return S;const cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+dist(line[i-1],line[i]));return[...S,...pick.map(a=>({p:a.p,i:a.i,km:cum[a.i]}))].sort((x,y)=>x.km-y.km)}
export async function routeRisk(r){const line=simplify(r.legs.flatMap(l=>l.line),1500),L=lineLen(line)||.01,n=Math.max(2,Math.min(16,Math.ceil(L/6)));let S=sample(line,n);const ev=await events();await Promise.all([loadAlerts(),loadSignals()].map(x=>x.catch(()=>{})));if(!r.legs.every(l=>l.mode==='plane'))S=dense(line,S,[...ev.list,...bigFires()]);let wx=[],mr=[];const main=r.legs.map(l=>l.mode);
 const pts=S.map(s=>s.p);try{wx=await weather(pts)}catch{}const cc=pts.map(p=>countryAt(...p));const boat=main.includes('boat');if(boat){const si=pts.map((p,i)=>cc[i]?-1:i).filter(i=>i>=0);if(si.length)try{const m=await marine(si.map(i=>pts[i]));si.forEach((i,k)=>mr[i]=m[k])}catch{}}
 // in quota si sorvola: contano partenza, arrivo e spazi aerei, non il meteo al suolo
 let acc=0;const span=r.legs.map(l=>{const s=[acc,acc+l.km];acc+=l.km;return{m:l.mode,s}});const tot=acc||1;
 const at=km=>(span.find(x=>km/L*tot<=x.s[1]+.01)||span[span.length-1]).m;
 const nodes=S.map((s,i)=>{const m=at(s.km),fly=m==='plane';const x=light(s.p,cc[i],fly?null:wx[i],fly?[]:ev.list,mr[i]?seaItems(mr[i]):null,!fly);const its=fly?x.items.filter(k=>k.c==='pol'&&/f_(us|ca)$/.test(k.k)).map(k=>({...k,s:k.s*.5})):x.items;let sc=fly?Math.max(0,...its.map(k=>k.s)):x.score;
  if(/bike|moto|foot/.test(m))sc+=its.filter(k=>/f_(wind|ice|storm|snow|hot|cold)$/.test(k.k)).reduce((a,k)=>a+k.s*.12,0);if(/boat|heli/.test(m))sc+=its.filter(k=>/f_(wind|waves|storm|fog)$/.test(k.k)).reduce((a,k)=>a+k.s*.15,0);return{...s,cc:cc[i],items:its,mode:m,score:Math.min(100,Math.round(sc))}});
 const mx=Math.max(...nodes.map(x=>x.score)),av=nodes.reduce((a,x)=>a+x.score,0)/nodes.length,ac=Math.max(...main.map(m=>ACCIDENT[m]||5));const score=Math.round(Math.min(100,.55*mx+.45*av+ac*(1-mx/130)));
 const h=new Map();nodes.forEach(x=>x.items.forEach(i=>{if(i.s<20)return;const key=i.id||i.k+(i.p?.t||'')+(i.c==='pol'||i.c==='soc'?x.cc:Math.floor(i.s/25));const o=h.get(key);if(!o||o.s<i.s)h.set(key,{...i,cc:x.cc,km:x.km})}));
 return{score,nodes,hazards:[...h.values()].sort((a,b)=>b.s-a.s),countries:[...new Set(cc.filter(Boolean))],line,wxOK:wx.length>0}}
export function pick(list){const o=list.filter(x=>x.ok&&x.risk);if(!o.length)return null;const pen={foot:0,bike:2,moto:6,car:0,bus:3,train:-3,boat:12,plane:2,heli:20};const ground=Math.min(...o.filter(x=>/car|moto|train|bus/.test(x.mode)).map(x=>x.h),1e9);
 // volare non conviene se via terra si arriva prima
 const cost=x=>{let c=x.risk.score+16*Math.log2(1+x.h)+pen[x.mode];if(/plane|heli/.test(x.mode)&&ground<=x.h*1.3)c+=30;if(x.mode==='foot'&&x.h>2)c+=x.h*4;if(x.mode==='bike'&&x.h>3)c+=x.h*3;if((x.mode==='car'||x.mode==='moto')&&x.h>10)c+=(x.h-10)*1.5;return c};return o.sort((a,b)=>cost(a)-cost(b))[0]}
// ---- variazioni: alternative del navigatore + punti di passaggio fuori dall'area di pericolo
export async function safer(mode,a,b,base){if(!COST[mode]||!base.ok)return null;const c=[...(base.alts||[])];
 const sp=[];for(const h of base.risk.hazards){if(!h.at||h.s<28)continue;const r=h.at.r||40;if(r>150)continue;const ctr=[h.at.lat,h.at.lon];if(dist(ctr,a.p)<r||dist(ctr,b.p)<r)continue;sp.push({ctr,r,s:h.s})}
 const br=bearing(a.p,b.p);for(const s of sp.slice(0,2))for(const side of[90,-90]){const v=dest(s.ctr,br+side,s.r*1.15);if(!countryAt(...v))continue;try{const r=(await road(mode,[a.p,v,b.p]))[0];if(dist(r.line[r.line.length-1],b.p)<5)c.push({...ok([{...r,k:mode==='foot'?'leg_walk':'leg_road',p:{}}]),mode})}catch{}}
 let best=null;for(const r of c){if(r.h>base.h*2.2+1)continue;r.mode=mode;r.risk=await routeRisk(r);if(r.risk.score<=base.risk.score-2&&(!best||r.risk.score<best.risk.score))best=r}return best}
export function nearestOn(line,p){let b={d:1e9,i:0};for(let i=1;i<line.length;i++){const d=segDist(p,line[i-1],line[i]);if(d<b.d)b={d,i}}return b}
export function toGPX(name,stops,lines){const e=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));return`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Travel Safely" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${e(name)}</name></metadata>${stops.map(s=>`<wpt lat="${s.p[0]}" lon="${s.p[1]}"><name>${e(s.name)}</name></wpt>`).join('')}${lines.map(l=>`<trk><trkseg>${l.map(p=>`<trkpt lat="${p[0].toFixed(6)}" lon="${p[1].toFixed(6)}"/>`).join('')}</trkseg></trk>`).join('')}</gpx>`}
