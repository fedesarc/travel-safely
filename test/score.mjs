// Regole del punteggio: node test/score.mjs
import assert from 'assert';import {build} from 'esbuild';
await build({stdin:{contents:"export {combine,weigh,level} from './src/risk.js'",resolveDir:'.',loader:'js'},bundle:true,platform:'node',format:'esm',outfile:'/tmp/score.mjs',logLevel:'error'});
globalThis.location={href:'http://x/',protocol:'http:'};const{combine,weigh,level}=await import('/tmp/score.mjs');
const m=(s,k='f_wind')=>({c:'met',k,s}),one=(...i)=>combine(i).score;
let prev=0;for(let s=0;s<=100;s++){const w=weigh(m(s));assert(w>=prev&&w<=s,'cresce sempre, mai oltre il valore');prev=w}
assert.equal(Math.round(weigh(m(58))),35);assert.equal(weigh(m(88)),88,'meteo estremo a peso pieno');assert.equal(weigh(m(62,'f_waves')),62,'il mare resta a peso pieno');assert.equal(weigh({c:'nat',k:'f_alert',s:58}),58,'alluvioni e valanghe non ridotte');
assert.equal(level(one(m(58))),2);assert.equal(level(one(m(95))),5);assert(one({c:'pol',k:'f_us',s:90})>=80);assert.equal(one(),0);console.log('punteggio: tutto ok');
