# Ultima cosa vista, terza persona su di me senza navigare, avvio della navigazione e messaggi del GPS
import sys;sys.path.insert(0,'test');from mock import *
import io;from PIL import Image
b=io.BytesIO();Image.new('RGB',(256,256),(128,60,0)).save(b,'PNG')
with sync_playwright() as pw:
    p=page(pw,390,844,is_mobile=True,has_touch=True);p.route('**/terrarium/**',lambda r:r.fulfill(body=b.getvalue(),content_type='image/png',headers={'Access-Control-Allow-Origin':'*'}))
    C=lambda q:p.evaluate(f"document.querySelector({q!r}).click()");T=lambda:p.inner_text('#toast') if p.evaluate("document.querySelector('#toast').classList.contains('on')") else ''
    st=lambda:p.evaluate("({tab:__S.tab,cur:__S.cur&&__S.cur.p,nm:__S.cur&&__S.cur.nm,trip:__S.trip&&__S.trip.legs.map(l=>l.opts.length),d3:__S.d3,on:__S.live.on,me:!!__S.live.me,av:__av.on,mode:__av.mode,pos:__S.live.pos||null,pitch:Math.round(__map.getPitch()),z:+__map.getZoom().toFixed(1),c:__map.getCenter().toArray()})")
    U='http://127.0.0.1:8123/?test';p.goto(U);p.wait_for_timeout(2500);assert st()['cur'] is None,'prima apertura vuota'
    p.fill('#q','42.46, 14.2');p.press('#q','Enter');p.wait_for_timeout(3000);p.goto(U);p.wait_for_timeout(4500);a=st();print('luogo',a['tab'],a['cur'],a['z']);assert a['tab']=='place' and abs(a['cur'][0]-42.46)<1e-6 and a['z']>8
    p.evaluate("""()=>{localStorage.setItem('stops',JSON.stringify([{p:[42.75,13.95],name:'Giulianova',sea:false},{p:[42.46,14.2],name:'Pescara',sea:false}]));localStorage.setItem('allowed','["car"]')}""");p.goto(U);p.wait_for_timeout(2500)
    C('[data-t=trip]');C('[data-a=calc]');p.wait_for_selector('[data-a=golive]',state='attached',timeout=30000);p.goto(U);p.wait_for_selector('[data-a=golive]',state='attached',timeout=30000);a=st();print('viaggio',a['tab'],a['trip']);assert a['tab']=='trip' and a['trip']==[1]
    # navigazione vera: permesso negato, poi concesso
    p.context.clear_permissions();p.evaluate("()=>{const g=navigator.geolocation;window.__real=g.watchPosition.bind(g);g.watchPosition=(ok,ko)=>{setTimeout(()=>ko({code:1}),200);return 1}}");C('[data-a=golive]');p.wait_for_timeout(1500);print('negato:',T());a=st();assert not a['on'] and not a['d3'] and len(T())>10
    p.evaluate("()=>{navigator.geolocation.watchPosition=(ok,ko)=>{setTimeout(()=>ko({code:3}),300);return 1};navigator.geolocation.getCurrentPosition=(ok)=>{setTimeout(()=>ok({coords:{latitude:42.7501,longitude:13.9501,accuracy:20,speed:0,heading:null}}),2500)}}")
    C('[data-t=trip]');C('[data-a=golive]');p.wait_for_timeout(1300);print('in attesa:',T(),'|',p.inner_text('#pk'));assert 'GPS' in T();p.wait_for_timeout(6000);a=st();print('navigazione',a);assert a['on'] and a['av'] and a['mode']=='car' and a['d3'] and a['pitch']==72 and a['z']>18;p.screenshot(path='/tmp/r1.png')
    C('[data-a=stop]');p.wait_for_timeout(1200);a=st();assert not a['on'] and not a['av'] and not a['d3'] and a['pitch']==0
    # lontano dal percorso
    p.evaluate("()=>{navigator.geolocation.watchPosition=(ok)=>{window.__ok=ok;setTimeout(()=>ok({coords:{latitude:43.6,longitude:13.5,accuracy:20,speed:0,heading:null}}),300);return 1}}");C('[data-t=trip]');C('[data-a=golive]');p.wait_for_timeout(2500);print('lontano:',T());assert 'km' in T();C('[data-a=stop]')
    # solo me
    C('[data-t=place]');p.wait_for_timeout(1200);C('#b-me');p.wait_for_timeout(4000);a=st();print('solo me',a);assert a['me'] and not a['on'] and a['av'] and a['mode']=='foot' and a['pitch']==72 and a['tab']=='place' and abs(a['c'][1]-43.6)<.001;p.screenshot(path='/tmp/r2.png');assert p.evaluate('Math.abs(((__av.hd-__map.getBearing()+540)%360+360)%360-180)')<2,'di spalle'
    p.evaluate("__ok({coords:{latitude:43.6006,longitude:13.5,accuracy:5,speed:1.4,heading:0}})");p.wait_for_timeout(3000);assert abs(st()['c'][1]-43.6006)<.0001
    C('#b-3d');p.wait_for_timeout(1500);a=st();assert a['pitch']==0 and a['me'];C('#b-3d');p.wait_for_timeout(2500);assert st()['pitch']==72
    C('#b-me');p.wait_for_timeout(1500);a=st();print('chiuso',a['me'],a['av']);assert not a['me'] and not a['av']
    assert not [e for e in p.errs if e.startswith('ERR')],p.errs;print('riparti: fine')
