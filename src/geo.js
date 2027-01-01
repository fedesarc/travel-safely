import {feature} from 'topojson-client';
import borders from '../data/borders.json';
import countries from '../data/countries.json';
const R=6371,rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
export const wrapLon=l=>((l+540)%360+360)%360-180;
export function dist(a,b){const p=rad(b[0]-a[0]),l=rad(b[1]-a[1]);const h=Math.sin(p/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(l/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
export function bearing(a,b){const y=Math.sin(rad(b[1]-a[1]))*Math.cos(rad(b[0]));const x=Math.cos(rad(a[0]))*Math.sin(rad(b[0]))-Math.sin(rad(a[0]))*Math.cos(rad(b[0]))*Math.cos(rad(b[1]-a[1]));return(deg(Math.atan2(y,x))+360)%360}
export function dest(a,brg,km){const d=km/R,b=rad(brg),p=rad(a[0]);const q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(b));return[deg(q),wrapLon(a[1]+deg(Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q))))]}
export function greatCircle(a,b,n=64){const d=dist(a,b)/R;if(d<1e-6)return[a,b];const out=[];let prev=null;for(let i=0;i<=n;i++){const f=i/n,A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d);const x=A*Math.cos(rad(a[0]))*Math.cos(rad(a[1]))+B*Math.cos(rad(b[0]))*Math.cos(rad(b[1])),y=A*Math.cos(rad(a[0]))*Math.sin(rad(a[1]))+B*Math.cos(rad(b[0]))*Math.sin(rad(b[1])),z=A*Math.sin(rad(a[0]))+B*Math.sin(rad(b[0]));let lon=deg(Math.atan2(y,x));if(prev!==null){while(lon-prev>180)lon-=360;while(lon-prev<-180)lon+=360}prev=lon;out.push([deg(Math.atan2(z,Math.hypot(x,y))),lon])}return out}
export const lineLen=l=>{let s=0;for(let i=1;i<l.length;i++)s+=dist(l[i-1],l[i]);return s};
// punti a distanza regolare lungo una linea
export function sample(line,n){const L=lineLen(line);if(line.length<2||!L)return[{p:line[0],km:0,i:0}];const step=L/n,out=[];let acc=0,next=0;for(let i=1;i<line.length;i++){const d=dist(line[i-1],line[i]);while(next<=acc+d+1e-9&&out.length<=n){const f=d?(next-acc)/d:0;out.push({p:[line[i-1][0]+(line[i][0]-line[i-1][0])*f,line[i-1][1]+(line[i][1]-line[i-1][1])*f],km:next,i});next+=step}acc+=d}return out}
export function simplify(line,max=400){if(line.length<=max)return line;const k=line.length/max,o=[];for(let i=0;i<max;i++)o.push(line[Math.floor(i*k)]);o.push(line[line.length-1]);return o}
export function segDist(p,a,b){const k=Math.cos(rad(p[0]));const ax=(a[1]-p[1])*k,ay=a[0]-p[0],bx=(b[1]-p[1])*k,by=b[0]-p[0];const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));return Math.hypot(ax+t*dx,ay+t*dy)*111.195}
// ------ paesi
const num2=Object.fromEntries(Object.entries(countries).map(([k,v])=>[v.n,k]));
let polys=null;
function load(){polys=[];for(const f of feature(borders,borders.objects.countries).features){const cc=num2[f.id]||({Kosovo:'XK',Somaliland:'SO','N. Cyprus':'CY'})[f.properties.name];if(!cc||!f.geometry)continue;const ps=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;for(const rings of ps){let b=[999,999,-999,-999];for(const c of rings[0]){b=[Math.min(b[0],c[0]),Math.min(b[1],c[1]),Math.max(b[2],c[0]),Math.max(b[3],c[1])]}polys.push({cc,rings,b})}}}
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
export function countryAt(lat,lon){if(!polys)load();lon=wrapLon(lon);for(const p of polys){if(lon<p.b[0]||lon>p.b[2]||lat<p.b[1]||lat>p.b[3])continue;if(inRing(lon,lat,p.rings[0])&&!p.rings.slice(1).some(r=>inRing(lon,lat,r)))return p.cc}return null}
export function nearestLand(lat,lon){if(!polys)load();let best={km:1e9};for(const p of polys){const cl=Math.max(p.b[1],Math.min(p.b[3],lat)),co=Math.max(p.b[0],Math.min(p.b[2],lon));if(dist([lat,lon],[cl,co])>best.km)continue;for(const c of p.rings[0]){const d=dist([lat,lon],[c[1],c[0]]);if(d<best.km)best={km:d,cc:p.cc,p:[c[1],c[0]]}}}return best}
// "42.75, 13.95" oppure 42°45'0"N 13°57'0"E
export function parseCoords(s){let m=s.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/);if(!m){const c=s.trim().match(/^(-?\d+),(\d+)\s*[; ]\s*(-?\d+),(\d+)$/);if(c)m=[0,c[1]+'.'+c[2],c[3]+'.'+c[4]]}if(m){const a=+m[1],b=+m[2];return Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null}
 const r=[...s.matchAll(/(\d+(?:\.\d+)?)\s*[°º]\s*(?:(\d+(?:\.\d+)?)\s*['′’]\s*)?(?:(\d+(?:\.\d+)?)\s*["″”]\s*)?([NSEWO])/gi)];if(r.length===2){const v=r.map(x=>(+x[1]+(+x[2]||0)/60+(+x[3]||0)/3600)*(/[SWO]/i.test(x[4])?-1:1));return[v[0],v[1]]}return null}
export function dms(lat,lon){const f=(v,p,n)=>{const a=Math.abs(v);let d=Math.floor(a),m=Math.floor((a-d)*60),s=((a-d)*60-m)*60;s=Math.round(s*10)/10;if(s>=60){s=0;m++}if(m>=60){m=0;d++}return`${d}°${String(m).padStart(2,'0')}'${s.toFixed(1).padStart(4,'0')}"${v>=0?p:n}`};return f(lat,'N','S')+' '+f(lon,'E','W')}
export function decodePoly(str,prec=6){let i=0,la=0,lo=0;const o=[],f=10**prec;while(i<str.length){for(const k of[0,1]){let b,s=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5}while(b>=32);const d=r&1?~(r>>1):r>>1;k?lo+=d:la+=d}o.push([la/f,lo/f])}return o}
export {countries};
