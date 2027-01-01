// Generato da scripts/build.mjs: a ogni versione cambia, il browser se ne accorge e aggiorna l'app da solo.
const B='__BUILD__',SHELL='shell-'+B,TILES='tiles-1',FILES=__FILES__,MAX=900;
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('shell-')&&x!==SHELL).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const TILE=/tiles\.openfreemap\.org|waymarkedtrails\.org|openseamap\.org|openrailwaymap\.org|opentopomap\.org|maps\.eox\.at|elevation-tiles-prod/;
async function trim(c){const k=await c.keys();if(k.length>MAX)await Promise.all(k.slice(0,k.length-MAX).map(x=>c.delete(x)))}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.origin===location.origin){if(u.pathname.endsWith('/data/advisories.json')){e.respondWith(fetch(e.request).then(r=>{const k=r.clone();if(r.ok)caches.open(SHELL).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)));return}e.respondWith(caches.open(SHELL).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));return}
 if(TILE.test(u.href))e.respondWith(caches.open(TILES).then(async c=>{const m=await c.match(e.request);const n=fetch(e.request).then(r=>{if(r.ok){c.put(e.request,r.clone()).then(()=>Math.random()<.02&&trim(c)).catch(()=>{})}return r});if(m){n.catch(()=>{});return m}return n}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():self.clients.openWindow('./')))});
