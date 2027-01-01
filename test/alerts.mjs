// Prova del raccoglitore di allerte: node test/alerts.mjs
import assert from 'assert';import {parseCAP,kind,slim} from '../scripts/fetch-alerts.mjs';
const cap=(x,h='')=>`<?xml version="1.0"?><cap:alert xmlns:cap="urn"><cap:status>Actual</cap:status><cap:msgType>Alert</cap:msgType><cap:sent>2027-01-01T10:00:00Z</cap:sent>${h}${x}</cap:alert>`;
const info=(l,e,a)=>`<cap:info><cap:language>${l}</cap:language><cap:event>${e}</cap:event><cap:headline>${e} &amp; co</cap:headline><cap:onset>2027-01-01T12:00:00Z</cap:onset><cap:senderName>Servizio</cap:senderName><cap:area><cap:areaDesc>Zona</cap:areaDesc>${a}</cap:area></cap:info>`;
let c=parseCAP(cap(info('ru','Ветер','<cap:polygon>1,2 1,3 2,3 1,2</cap:polygon>')+info('en-GB','Wind','<cap:polygon>10.5,20 10.5,21 11.5,21 10.5,20</cap:polygon>')));
assert.equal(c.head,'Wind & co');assert(c.en);assert.deepEqual(c.rings[0][0],[20,10.5],'da lat,lon a lon,lat');assert.equal(c.who,'Servizio');
c=parseCAP(cap(info('en','Quake','<cap:circle>10,20 50</cap:circle>')));assert.equal(c.rings[0].length,25);assert(Math.abs(c.rings[0][0][0]-20.457)<.01);
assert.equal(parseCAP('<alert><status>Test</status><msgType>Alert</msgType><info></info></alert>'),null);assert.equal(parseCAP('<alert><status>Actual</status><msgType>Cancel</msgType><info></info></alert>'),null);
for(const[t,k]of Object.entries({'TORMENTAS FUERTES':'storm','Flash flood watch':'flood','HeavySnow Advisory':'snow','Strong winds and high seas':'coast','VENT VIOLENT':'wind','Hujan Lebat dan Petir':'storm','Fire Danger Warning':'fire','freezing rain':'snow','Fog':'fog','Altas Temperaturas Extremas':'heat','Yellow Rain Warning':'rain','Tropical Storm':'TC','Tsunami Warning':'tsu','gale-force gusts':'wind','Danger of road icing':'snow','صقيع':'snow','Xyz':'other','Price notice':'other'}))assert.equal(kind(t),k,t+' -> '+kind(t));
const s=slim([[[1,1],[1.001,1],[1.001,1.001],[1,1]]]);assert.equal(s[0].length,5,'zone minuscole restano visibili');console.log('allerte: tutto ok');
