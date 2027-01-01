// Prova del server notizie con fonti simulate: node test/server.mjs
import assert from 'assert';
let mode={};const now=new Date().toUTCString(),old=new Date(Date.now()-30*864e5).toUTCString();
const rss=(...i)=>`<?xml version="1.0"?><rss><channel><title>x</title>${i.map(([t,l,d])=>`<item><title>${t}</title><link>${l}</link><guid>1</guid><pubDate>${d}</pubDate><source url="https://a.it">Il Centro</source></item>`).join('')}</channel></rss>`;
let calls=[];
globalThis.fetch=async u=>{calls.push(u);const k=/google/.test(u)?'g':/bing/.test(u)?'b':'d';const v=mode[k];if(typeof v==='number')return new Response('x',{status:v});return new Response(v)};
const w=(await import('../server/worker.js')).default;
const O='https://fedesarc.github.io',ask=(p,o=O,m='GET')=>w.fetch(new Request('https://s.dev'+p,{method:m,headers:o?{Origin:o}:{}}));
const J=async r=>[r.status,await r.json(),r.headers];
mode={g:rss(['Allerta &amp; maltempo &#8211; <b>Teramo</b>','https://n.com/1',now],['Vecchia','https://n.com/2',old],['Cattiva','javascript:alert(1)',now],['<![CDATA[Incendio & fumo]]>','https://n.com/3',now]),b:500,d:500};
let [s,d,h]=await J(await ask('/news?name=Teramo&lang=it'));
assert.equal(s,200);assert.deepEqual(d.items.map(i=>i.title),['Allerta & maltempo – Teramo','Incendio & fumo']);assert.equal(d.source,'Google News');assert.equal(h.get('access-control-allow-origin'),O);
calls=[];await ask('/news?name=teramo&lang=it');assert.equal(calls.length,0,'seconda richiesta dalla memoria');
mode={g:503,b:rss(['Da Bing','https://b.com/1',now]),d:500};[s,d]=await J(await ask('/news?name=Pescara&lang=it'));assert.equal(d.source,'Bing News');
const z=new Date().toISOString().replace(/[-:]|\.\d+/g,'');mode={g:503,b:429,d:JSON.stringify({articles:[{title:'Da GDELT',url:'https://g.com/1',domain:'g.com',seendate:z}]})};[s,d]=await J(await ask('/news?name=Chieti&lang=it'));assert.equal(d.source,'GDELT');assert(!isNaN(Date.parse(d.items[0].pubDate)));
mode={g:503,b:429,d:'{}'};[s,d]=await J(await ask('/news?name=Atri&lang=it'));assert.equal(s,200);assert.equal(d.items.length,0);
mode={g:503,b:429,d:'limite superato'};[s,d]=await J(await ask('/news?name=Silvi&lang=it'));assert.equal(s,502,'tutte ferme: errore, non "nessuna notizia"');
assert.equal((await ask('/news?name=Roma&lang=it','https://altro.com')).status,403);assert.equal((await ask('/news?name=Roma&lang=it',null)).status,403);assert.equal((await ask('/news?name=R&lang=it')).status,400);assert.equal((await ask('/news?name=Roma&lang=xx')).status,400);assert.equal((await ask('/news?name=Roma&lang=it',O,'POST')).status,405);assert.equal((await ask('/')).status,404);
[s,d]=await J(await ask('/prova',null));console.log(d);console.log('server: tutto ok');
