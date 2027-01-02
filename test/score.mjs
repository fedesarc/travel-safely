// Regole del punteggio: node test/score.mjs
import assert from 'assert';import {build} from 'esbuild';
await build({stdin:{contents:"export {combine,level,PARAMS,paramOf,gradeText,countryItems} from './src/risk.js'",resolveDir:'.',loader:'js'},bundle:true,platform:'node',format:'esm',outfile:'/tmp/score.mjs',logLevel:'error'});
globalThis.location={href:'http://x/',protocol:'http:'};const{combine,level,PARAMS,gradeText,countryItems}=await import('/tmp/score.mjs');
const g=(...s)=>s.map((x,i)=>({c:'pol',k:['f_us','f_ca','f_uk_parts'][i],s:x})),t=(id,s,c='pol')=>({c,k:'f_topic',p:{t:'@t_'+id},s}),w=(s,k='f_wind')=>({c:'met',k,s}),hom=s=>({c:'soc',k:'f_homicide',s});
const R=(n,min,max,...i)=>{const r=combine(i);assert.equal(r.params.reduce((a,p)=>a+p.pts,0),r.score,n+': la somma dei punti fa il rischio');for(const p of r.params)assert(p.pts<=p.max+1,n+' '+p.id+' oltre il massimo');console.log(n.padEnd(26),'sicurezza',100-r.score,r.params.filter(p=>p.pts).map(p=>p.id+'-'+p.pts).join(' '));assert(r.score>=min&&r.score<=max,n+' '+r.score);return r.score};
const it=[...g(25,25),hom(4),t('theft',8,'soc'),t('quake',10,'nat')];
R('niente',0,0);R('Italia tranquilla',4,19,...it);R('Italia, allerta arancione',20,44,...it,w(58),w(58));R('Italia, meteo estremo',60,85,...it,w(88));
const war=R('guerra (Ucraina)',88,99,...g(90,92,30),t('conflict',95),t('mines',30),hom(12)),kid=R('molti rapimenti (Nigeria)',75,97,...g(60,60,30),t('kidnap',92),t('terror',45),hom(38));
R('Giulianova 2 gennaio',20,44,...g(25,25),{c:'nat',k:'f_alert',s:26},t('quake',10,'nat'),{c:'acc',k:'f_mil',s:18},{c:'ter',k:'f_hazard',s:26},t('spiking',12,'soc'),w(58),w(58),w(24));R('tanti rischi medi',60,79,...g(60,60,30),t('kidnap',68),t('terror',45),t('conflict',45),hom(50));R('solo guerra',75,90,t('conflict',95));R('solo rapimenti',65,80,t('kidnap',92));R('solo furti',0,5,t('theft',8,'soc'));R('precipizio vicino',30,60,...it,{c:'ter',k:'f_cliff',s:68});
assert(war>kid);let p=-1;for(let s=0;s<=100;s++){const x=combine([w(s)]).score;assert(x>=p);p=x}
for(let i=1;i<PARAMS.length;i++)assert(PARAMS[i][1]<=PARAMS[i-1][1],'ordine di importanza');
assert.equal(gradeText('kidnap','Lovely place.'),0);assert.equal(gradeText('kidnap','There is a high threat of terrorist kidnap across Kenya.'),58);assert.equal(gradeText('kidnap','Kidnap happens. '.repeat(13)),92);assert.equal(gradeText('conflict','Gunpoint robbery and home invasion can happen. Visit the war memorial.'),0);assert.equal(gradeText('conflict','There is shelling. '.repeat(9)),95);
assert.deepEqual([19,20,44,45,59,60,79,80].map(level),[1,2,2,3,3,4,4,5]);console.log('punteggio: tutto ok');
