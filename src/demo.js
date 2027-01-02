// Anteprima del viaggio: percorre da sola il tragitto scelto in terza persona. Non tocca la posizione vera (S.live), usata da SOS e avvisi.
import {dist,bearing} from './geo.js';
const V0={foot:5,bike:10,car:18,moto:18,bus:18,train:30,boat:12,heli:40,plane:150}; // metri al secondo vicino ai punti che contano
// legs: [{from,to,route}] -> un'unica traccia con distanze progressive e punti dove rallentare
export function buildPath(legs){const pts=[],cum=[],seg=[],slow=[0];let m=0;
 for(const[li,L]of legs.entries()){const m0=m,nd=L.route.risk.nodes,nk=nd.at(-1)?.km||1;
  for(const l of L.route.legs){const a=m,i0=pts.length;l.line.forEach((p,i)=>{if(pts.length){const d=dist(pts.at(-1),p)*1000;if(d<.05&&i)m+=0;else m+=d}pts.push(p);cum.push(m)});
   const steps=(l.steps||[]).filter(s=>s.i>0).map(s=>({m:cum[Math.min(pts.length-1,i0+s.i)],t:s.t}));seg.push({a:cum[i0],b:m,mode:l.mode,steps,l,li});slow.push(m)}
  L.m0=m0;L.m1=m;L.nodes=nd.map(n=>({m:m0+(m-m0)*Math.min(1,n.km/nk),score:n.score,items:n.items}))}
 const hot=legs.flatMap(L=>L.nodes).filter(n=>n.score>=45).sort((a,b)=>b.score-a.score);for(const n of hot){if(slow.length>seg.length+6)break;if(!slow.some(x=>Math.abs(x-n.m)<m/12))slow.push(n.m)}
 if(m<15000)for(const s of seg)for(const x of s.steps.slice(0,15))slow.push(x.m);
 const P={total:m,pts,cum,seg,slow:slow.sort((a,b)=>a-b),legs};
 const idx=s=>{let a=1,b=cum.length-1;while(a<b){const c=(a+b)>>1;cum[c]<s?a=c+1:b=c}return a};
 P.at=s=>{s=Math.max(0,Math.min(m,s));const i=idx(s),d=cum[i]-cum[i-1],k=d?(s-cum[i-1])/d:0,a=pts[i-1],b=pts[i];let dl=b[1]-a[1];if(dl>180)dl-=360;if(dl<-180)dl+=360;let lo=a[1]+dl*k;if(lo>180)lo-=360;if(lo<-180)lo+=360;return[a[0]+(b[0]-a[0])*k,lo]};
 P.seg1=s=>seg.find(x=>s<x.b)||seg.at(-1);
 P.node=s=>{const L=legs.find(x=>s<=x.m1)||legs.at(-1);return L.nodes.reduce((a,b)=>Math.abs(b.m-s)<Math.abs(a.m-s)?b:a)};
 P.speed=s=>{const v=V0[P.seg1(s).mode]||18,near=Math.min(...slow.map(x=>Math.abs(x-s)));return Math.max(v,Math.min(Math.max(v,m/50),v+near/2))};
 return P}
export const zoomFor=(v,lat)=>Math.max(10,Math.min(19.3,Math.log2(40075016.7*Math.cos(lat*Math.PI/180)/512/(v/180))));
// ride(p, direzione, zoom, mezzo, dt, salto); show(stato) aggiorna i testi
export function makeDemo({ride,show,end}){let P=null,s=0,x=1,play=false,raf=0,last=0,hd=null,z=null,shown=0,jump=true;
 const draw=dt=>{const g=P.seg1(s),v=P.speed(s),p=P.at(s),look=Math.max(12,v*.7),q=P.at(s+look),b=dist(p,q)*1000>1?bearing(p,q):hd??0,k=jump?1:1-Math.exp(-dt/.45);hd=hd==null||jump?b:hd+(((b-hd+540)%360+360)%360-180)*k;const zt=zoomFor(v*(play?x:1),p[0]);z=z==null||jump?zt:z+(zt-z)*(1-Math.exp(-dt/.8));ride(p,hd,z,g.mode,jump);jump=false};
 const info=()=>{const g=P.seg1(s),st=g.steps.find(t=>t.m>s+2);show({m:s,total:P.total,play,x,done:s>=P.total,seg:g,step:st,left:(st?st.m:g.b)-s,node:P.node(s)})};
 const tick=t=>{raf=requestAnimationFrame(tick);const dt=Math.min(.5,(t-last)/1000);last=t;s=Math.min(P.total,s+P.speed(s)*x*dt);if(s>=P.total){play=false;cancelAnimationFrame(raf);raf=0;draw(dt);return info()}draw(dt);if(t-shown>250){shown=t;info()}};
 const go=()=>{if(raf||!P)return;if(s>=P.total){s=0;jump=true}play=true;last=performance.now();raf=requestAnimationFrame(tick);info()},halt=()=>{cancelAnimationFrame(raf);raf=0;play=false;if(P)info()};
 return{get on(){return!!P},get m(){return s},start(path){P=path;s=0;x=1;hd=z=null;jump=true;draw(0);go()},toggle(){play?halt():go()},rate(){x=x===4?1:x*2;info()},seek(v){s=v;jump=true;draw(0);info()},again(){if(P){jump=true;draw(0)}},stop(){if(!P)return;cancelAnimationFrame(raf);raf=0;play=false;P=null;end()}}}
