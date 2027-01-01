// Allerte ufficiali preparate da GitHub Actions (scripts/fetch-alerts.mjs)
import {getJSON} from './net.js';
import {wrapLon} from './geo.js';
let D=null;const TY={fire:'ev_WF',flood:'ev_FL',TC:'ev_TC'},LV=['','al_Yellow','al_Orange','al_Red'],SC=[0,26,58,88],NAT=/fire|flood|TC|aval|hydro|tsu/;
export async function loadAlerts(){const d=await getJSON('data/alerts.json',{ttl:240,timeout:25000});if(d!==D?.raw){const now=Date.now()/1000;D={raw:d,t:Date.parse(d.generated),cov:new Set(d.cov),geo:d.geo.map(r=>{let b=[999,999,-999,-999];for(const p of r)for(const c of p)b=[Math.min(b[0],c[0]),Math.min(b[1],c[1]),Math.max(b[2],c[0]),Math.max(b[3],c[1])];return{r,b}}),a:d.a.filter(a=>a.x>now)}}return D}
// dati più vecchi di tre ore: la raccolta si è fermata, non ci si può fidare del silenzio
export const fresh=()=>!!D&&Date.now()-D.t<3*36e5;
const inR=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[e,f]=r[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c};
const item=a=>({c:NAT.test(a.t)?'nat':'met',k:'f_alert',p:{a:'@'+LV[a.l],t:'@'+(TY[a.t]||'w_'+a.t),o:'#'+a.o,d:'#'+a.x},q:a.h,en:!!a.e,s:SC[a.l],n:a.n,u:a.u,id:['a',a.c,a.t,a.l,a.g??a.ad,new Date(a.o*1000).toISOString().slice(0,10)].join('|')});
// names: nomi inglesi del luogo, per i paesi che indicano la zona solo a parole
export function alertItems(p,cc,names){if(!D)return[];const y=p[0],x=wrapLon(p[1]),now=Date.now()/1000,hit=D.geo.map(g=>x>=g.b[0]&&x<=g.b[2]&&y>=g.b[1]&&y<=g.b[3]&&g.r.some(r=>inR(x,y,r)));const best=new Map();
 for(const a of D.a){if(a.x<now)continue;if(a.g!=null?!hit[a.g]:!(names&&a.c===cc&&named(a.ad,names)))continue;const k=a.n+a.t,o=best.get(k);if(!o||o.l<a.l||o.l===a.l&&o.o>a.o)best.set(k,a)}return[...best.values()].map(item).sort((a,b)=>b.s-a.s).slice(0,8)}
const named=(ad,names)=>names.some(n=>n.length>3&&new RegExp('(^|[^\\p{L}])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^\\p{L}])','iu').test(ad));
export const textOnly=cc=>!!D&&D.a.some(a=>a.c===cc&&a.g==null);
const allDown=()=>D.raw.down?.includes('*');
// true: collegato; false: non collegato; null: non si sa (elenco mondiale non letto)
export const covered=cc=>!D?null:D.cov.has(cc)?true:allDown()?null:false;
export const readOK=cc=>fresh()&&!D.raw.down?.includes(cc)&&!(allDown()&&!D.raw.cov.includes(cc));
export function alertShapes(){if(!D)return[];const now=Date.now()/1000,m=new Map();for(const a of D.a)if(a.g!=null&&a.x>now&&a.o<now+864e2&&(m.get(a.g)||0)<a.l)m.set(a.g,a.l);return[...m].sort((a,b)=>a[1]-b[1]).map(([g,l])=>({l,r:D.geo[g].r}))}
