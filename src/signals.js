// Incendi visti dal satellite (NASA FIRMS) e notizie di scontri e proteste (GDELT), preparati da scripts/fetch-signals.mjs
import {getJSON} from './net.js';
import {dist} from './geo.js';
let D=null;const H=36e5;
export async function loadSignals(){const d=await getJSON('data/signals.json',{ttl:900,timeout:25000});return D=d}
export const signalsOK=()=>({fires:!!D&&Date.now()-D.firesT<12*H,ev:!!D&&Date.now()-D.evT<12*H});
const near=(l,i,p,r)=>{const o=[];for(const x of l){if(Math.abs(x[i]-p[0])>r/110)continue;const d=dist(p,[x[i],x[i+1]]);if(d<=r)o.push([d,x])}return o.sort((a,b)=>a[0]-b[0])};
export function signalItems(p){if(!D)return[];const o=[],ok=signalsOK();
 if(ok.fires){const f=near(D.fires,0,p,15);if(f.length){const s=([d,x])=>(x[2]>=300?54:x[2]>=60?40:24)*(1-.7*d/15),b=f.reduce((a,x)=>s(x)>s(a)?x:a);o.push({c:'nat',k:'f_satfire',p:{km:Math.max(1,Math.round(f[0][0]))},s:s(b),n:'NASA FIRMS',u:`https://firms.modaps.eosdis.nasa.gov/map/#d:24hrs;@${p[1].toFixed(2)},${p[0].toFixed(2)},11z`,id:'satfire',at:{lat:b[1][0],lon:b[1][1],r:10}})}}
 // segnale automatico: mai oltre "moderato", così da solo non decide il giudizio né fa scattare avvisi
 if(ok.ev)for(const[k,key,base]of[['c','f_clash',32],['p','f_protest',18]]){const f=near(D.ev.filter(x=>x[0]===k),1,p,25);if(!f.length)continue;const b=f.reduce((a,x)=>x[1][3]>a[1][3]?x:a),n=b[1][3];o.push({c:'pol',k:key,p:{km:Math.max(1,Math.round(b[0])),a:b[1][5],n},s:base*(n>=15?1:n>=7?.85:.65)*(1-.4*b[0]/25),n:'GDELT',u:b[1][6],id:'g'+k+b[1][5]})}
 return o}
export const bigFires=()=>signalsOK().fires?D.fires.filter(x=>x[2]>=60).map(x=>({lat:x[0],lon:x[1],r:10,base:32})):[];
export const signalShapes=()=>{const ok=signalsOK(),pt=(la,lo,p)=>({type:'Feature',properties:p,geometry:{type:'Point',coordinates:[lo,la]}});return[...(ok.fires?D.fires.map(x=>pt(x[0],x[1],{k:'f',f:x[2],t:x[4]})):[]),...(ok.ev?D.ev.map(x=>pt(x[1],x[2],{k:x[0],n:x[3],t:x[4],name:x[5],u:x[6]})):[])]};
