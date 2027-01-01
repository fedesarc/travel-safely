// Aggiorna data/advisories.json dai governi (fonti che un browser non può leggere da solo). Gira da GitHub Actions.
// Se una fonte non risponde o cambia formato, restano i dati precedenti.
import fs from 'fs';import {createRequire} from 'module';const WC=createRequire(import.meta.url)('world-countries');
const F=new URL('../data/advisories.json',import.meta.url),D=JSON.parse(fs.readFileSync(F)),a3=Object.fromEntries(WC.map(c=>[c.cca3,c.cca2]));a3.XKS=a3.XKX='XK';
const get=async u=>{const r=await fetch(u,{headers:{Accept:'application/json','User-Agent':'travel-safely'},signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error(u+' HTTP '+r.status);return r.json()};
const put=async(k,min,f)=>{try{const o=await f();const n=Object.keys(o).length;if(n<min)throw Error('solo '+n+' paesi');D[k]=o;console.log(k,n,'paesi')}catch(e){console.warn(k,'non aggiornato:',e.message)}};
await put('us',150,async()=>{const o={};for(const x of await get('https://cadataapi.state.gov/api/TravelAdvisories')){const c=x.Link?.match(/destination\.(\w{3})\./)?.[1]?.toUpperCase(),l=x.Title?.match(/Level (\d)/)?.[1];if(a3[c]&&l)o[a3[c]]=+l}return o});
await put('ca',150,async()=>{const d=(await get('https://data.international.gc.ca/travel-voyage/index-alpha-eng.json')).data,o={};for(const k in d)if(/^[A-Z]{2}$/.test(k)&&d[k]['advisory-state']>=0&&d[k]['advisory-state']<=3)o[k]=d[k]['advisory-state'];return o});
await put('hom',150,async()=>{const d=(await get('https://api.worldbank.org/v2/country/all/indicator/VC.IHR.PSRC.P5?format=json&per_page=300&mrnev=1'))[1],o={};for(const x of d)if(a3[x.countryiso3code]&&x.value!=null)o[a3[x.countryiso3code]]=+(+x.value).toFixed(1);return o});
D.generated=new Date().toISOString();fs.writeFileSync(F,JSON.stringify(D));
