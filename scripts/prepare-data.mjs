// Costruisce i file in data/ dalle fonti aperte. Serve solo quando cambiano i dati di base.
// Uso: node scripts/prepare-data.mjs <airports.csv OurAirports> <ne_10m_ports.geojson Natural Earth>
import fs from 'fs';
import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const WC=require('world-countries');
const S=f=>fs.readFileSync(new URL('./'+f,import.meta.url),'utf8').trim();
const out=(f,o)=>fs.writeFileSync(new URL('../data/'+f,import.meta.url),JSON.stringify(o));
const a3={},num={};WC.forEach(c=>{a3[c.cca3]=c.cca2;num[c.ccn3]=c.cca2});a3.XKX=a3.XKS=a3.UNK='XK';
// avvisi
const adv={generated:'2027-01-01',us:{},ca:{},hom:{}};
S('seed-us.txt').split(/\s+/).forEach(x=>{const k=a3[x.slice(0,3).toUpperCase()];if(k)adv.us[k]=+x[3];else console.log('us?',x)});
S('seed-ca.txt').split(/\s+/).forEach(x=>{adv.ca[x.slice(0,2)]=+x[2]});
S('seed-homicide.txt').split(/\s+/).forEach(x=>{const k=a3[x.slice(0,3)];if(k)adv.hom[k]=+x.slice(3);else console.log('hom?',x)});
out('advisories.json',adv);
// paesi: [iso2, numerico, slug gov.uk, [lat,lon], UE]
const slugs=S('slugs.txt').split(',');
const ov={US:'usa',GM:'the-gambia',BS:'the-bahamas',NR:'naoero',CI:'cote-d-ivoire',CG:'congo',CD:'democratic-republic-of-the-congo',FM:'federated-states-of-micronesia',SH:'st-helena-ascension-and-tristan-da-cunha',ST:'sao-tome-and-principe',TR:'turkey',BL:'st-martin-and-st-barthelemy',MF:'st-martin-and-st-barthelemy',PM:'st-pierre-and-miquelon',VC:'st-vincent-and-the-grenadines',KN:'st-kitts-and-nevis',LC:'st-lucia',CV:'cape-verde',CW:'curacao',MO:'macao',BQ:'bonaire-sint-eustatius-saba',GS:'south-georgia-and-south-sandwich-islands',AQ:'antarctica-british-antarctic-territory',IO:'british-indian-ocean-territory',CK:'cook-islands-tokelau-and-niue',TK:'cook-islands-tokelau-and-niue',NU:'cook-islands-tokelau-and-niue',PS:'palestine',RE:'reunion',VA:'italy',PN:'pitcairn-island'};
const kebab=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
const EU='AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
const countries={};
WC.forEach(c=>{let s=ov[c.cca2]||kebab(c.name.common);if(!slugs.includes(s)){if(c.independent&&c.cca2!=='GB')console.log('slug?',c.cca2,s);s=null}
 countries[c.cca2]={n:c.ccn3,s,c:c.latlng,eu:EU.includes(c.cca2)?1:0,e:c.name.common}});
out('countries.json',countries);
// numeri di emergenza
const em={};S('seed-emergency.txt').split(/[;\n]/).forEach(l=>{const p=l.trim().split(' ');if(p.length!==4||!countries[p[0]])console.log('em?',l);em[p[0]]=p.slice(1).map(v=>v==='-'?null:v.split('/'))});
out('emergency.json',em);
// aeroporti con voli di linea
const csv=fs.readFileSync(process.argv[2],'utf8').trim().split('\n');
const parse=l=>{const r=[];l.replace(/("([^"]|"")*"|[^,]*)(,|$)/g,(m,v)=>{r.push(v.replace(/^"|"$/g,'').replace(/""/g,'"'));return''});return r};
const ap=[];csv.slice(1).forEach(l=>{const r=parse(l);if(r[11]==='yes'&&/airport/.test(r[2])&&r[13])ap.push([r[13],r[3],+(+r[4]).toFixed(3),+(+r[5]).toFixed(3),r[8],r[2][0]==='l'?3:r[2][0]==='m'?2:1])});
out('airports.json',ap);
const po=JSON.parse(fs.readFileSync(process.argv[3])).features.map(f=>[f.properties.name,+f.geometry.coordinates[1].toFixed(3),+f.geometry.coordinates[0].toFixed(3)]);
out('ports.json',po);
// rete marittima -> nodi e archi
const mn=require('searoute-js/data/marnet_densified.json');const idx=new Map(),nodes=[],edges=[];
const id=c=>{const k=c[0].toFixed(3)+','+c[1].toFixed(3);if(!idx.has(k)){idx.set(k,nodes.length);nodes.push([+c[0].toFixed(3),+c[1].toFixed(3)])}return idx.get(k)};
mn.features.forEach(f=>{const ls=f.geometry.type==='MultiLineString'?f.geometry.coordinates:[f.geometry.coordinates];ls.forEach(l=>{for(let i=1;i<l.length;i++){const a=id(l[i-1]),b=id(l[i]);if(a!==b)edges.push([a,b])}})});
let w=0;nodes.forEach((n,i)=>{if(n[0]>=179.9)nodes.forEach((m,j)=>{if(m[0]<=-179.9&&Math.abs(m[1]-n[1])<.6){edges.push([i,j]);w++}})});
out('searoutes.json',{nodes,edges});
// confini: 50m
const wa=require('world-atlas/countries-50m.json');wa.objects={countries:wa.objects.countries};out('borders.json',wa);
console.log({ap:ap.length,po:po.length,nodes:nodes.length,edges:edges.length,wrap:w,em:Object.keys(em).length,us:Object.keys(adv.us).length,ca:Object.keys(adv.ca).length});
const miss=WC.filter(c=>c.independent&&!em[c.cca2]).map(c=>c.cca2);console.log('senza numeri',miss.join());
