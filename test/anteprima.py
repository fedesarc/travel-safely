# Anteprima del viaggio: avvio, pausa, velocità, cursore, mano sulla mappa, chiusura, fine
import sys;sys.path.insert(0,'test');from mock import *
import io;from PIL import Image
b=io.BytesIO();Image.new('RGB',(256,256),(128,60,0)).save(b,'PNG')
with sync_playwright() as pw:
  for ph in (1,0):
    p=page(pw,390,844,is_mobile=True,has_touch=True) if ph else page(pw);p.route('**/terrarium/**',lambda r:r.fulfill(body=b.getvalue(),content_type='image/png',headers={'Access-Control-Allow-Origin':'*'}))
    p.goto('http://127.0.0.1:8123/?test');p.evaluate("""()=>{localStorage.setItem('stops',JSON.stringify([{p:[42.75,13.95],name:'Giulianova',sea:false},{p:[42.46,14.2],name:'Pescara',sea:false}]));localStorage.setItem('allowed','["car"]')}""");p.reload();p.wait_for_timeout(1500)
    C=lambda q:p.evaluate(f"document.querySelector({q!r}).click()")
    st=lambda:p.evaluate("(r=>({vis:!document.querySelector('#demo').hidden,t:document.querySelector('#d-s')?.textContent,r:document.querySelector('#d-r')?.textContent,m:+(document.querySelector('#d-m')?.value||0),v:document.querySelector('#d-v')?.textContent,play:document.querySelector('#d-p')?.dataset.v,pos:__av.p&&[...__av.p],on:__av.on,mode:__av.mode,d3:__S.d3,pitch:Math.round(__map.getPitch()),live:__S.live.pos||null,box:[r.left,r.right,r.bottom],c:__av.p&&__map.project([__av.p[1],__av.p[0]])}))(document.querySelector('#demo').getBoundingClientRect())")
    C('[data-t=trip]');C('[data-a=calc]');p.wait_for_selector('[data-a=demo]',timeout=30000);C('[data-a=demo]');p.wait_for_timeout(9000);a=st();print(a);assert a['vis'] and a['on'] and a['mode']=='car' and a['d3'] and a['live'] is None and a['m']>0
    w=390 if ph else 1280;assert a['box'][0]>=0 and a['box'][1]<=w;p.screenshot(path=f'/tmp/d{ph}.png')
    C('#d-p');p.wait_for_timeout(600);x=st();p.wait_for_timeout(1500);y=st();assert x['play']=='false' and x['pos']==y['pos'],'pausa'
    p.evaluate("(r=>{r.value=500;r.dispatchEvent(new Event('input'))})(document.querySelector('#d-m'))");p.wait_for_timeout(800);y=st();assert abs(y['m']-500)<5 and y['pos']!=x['pos'];assert 0<y['c']['x']<w;print('metà',y['t'],'|',y['r'])
    C('#d-v');C('#d-v');C('#d-p');p.wait_for_timeout(2500);z=st();assert z['v']=='4×' and z['m']>500
    if not ph:
        p.mouse.move(900,500);p.mouse.down();p.mouse.move(700,560,steps=6);p.mouse.up();p.wait_for_timeout(1500);q=p.evaluate("JSON.stringify(__map.getCenter())");p.wait_for_timeout(1000);assert q==p.evaluate("JSON.stringify(__map.getCenter())"),'la mano ferma la telecamera';C('#b-loc');p.wait_for_timeout(1500);assert q!=p.evaluate("JSON.stringify(__map.getCenter())")
    p.evaluate("(r=>{r.value=997;r.dispatchEvent(new Event('input'))})(document.querySelector('#d-m'))")
    if st()['play']=='false':C('#d-p')
    p.wait_for_function("document.querySelector('#d-m').value>=1000&&document.querySelector('#d-p').dataset.v=='false'",timeout=40000);p.wait_for_timeout(300);e=st();print('fine',e['t'],e['pos']);assert abs(e['pos'][0]-42.46)<.02
    C('#d-p');p.wait_for_timeout(1500);assert st()['m']<200,'riparte da capo'
    C('#d-x');p.wait_for_timeout(1800);f=st();assert not f['vis'] and not f['on'] and not f['d3'] and f['pitch']==0,f
    C('[data-a=demo]');p.wait_for_timeout(1200);C('[data-a=golive]');p.wait_for_timeout(1500);f=st();assert not f['vis'] and p.evaluate('__S.live.on'),'il viaggio vero chiude l anteprima'
    assert not [e for e in p.errs if e.startswith('ERR')],p.errs;print('anteprima','telefono' if ph else 'computer','ok');p.close()
