# Guida in 3D con GPS simulato: telecamera, direzione, trascinamento, ricentra, 2D/3D, cambio sfondo
import sys;sys.path.insert(0,'test');from mock import *
with sync_playwright() as pw:
    p=page(pw,390,844,is_mobile=True,has_touch=True,device_scale_factor=1);p.context.grant_permissions(['geolocation'])
    G=lambda la,lo:(p.context.set_geolocation({'latitude':la,'longitude':lo,'accuracy':8}),p.wait_for_timeout(1500))
    st=lambda:p.evaluate("(m=>({pitch:Math.round(m.getPitch()),b:Math.round(m.getBearing()),z:+m.getZoom().toFixed(1),t:!!m.getTerrain(),c:m.project([__S.live.pos?__S.live.pos[1]:0,__S.live.pos?__S.live.pos[0]:0]),max:m.getMaxPitch(),f:__S.live.follow,hd:__S.live.hd==null?null:Math.round(__S.live.hd),dir:!!document.querySelector('.me[data-dir]')}))(__map)")
    import io;from PIL import Image
    b=io.BytesIO();Image.new('RGB',(256,256),(128,60,0)).save(b,'PNG');p.context.route('**/terrarium/**',lambda r:r.fulfill(body=b.getvalue(),content_type='image/png',headers={'Access-Control-Allow-Origin':'*'}));p.route('**/terrarium/**',lambda r:r.fulfill(body=b.getvalue(),content_type='image/png',headers={'Access-Control-Allow-Origin':'*'}))
    p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(2500)
    a=st();assert a['pitch']==0 and not a['t'] and a['max']==0
    G(42.7500,13.9500);p.tap('#b-3d');p.wait_for_timeout(1500);a=st();print('3D',a);assert a['t'] and a['pitch']==60
    p.tap('[data-t=live]');p.wait_for_timeout(400);p.tap('[data-a=live]');p.wait_for_timeout(2500)
    for i in range(1,5):G(42.7500+i*.0006,13.9500)
    a=st();print('verso nord',a);assert abs(a['b'])<5 and a['dir'] and a['f'] and a['pitch']==72
    for i in range(1,5):G(42.7524,13.9500+i*.0008)
    p.wait_for_timeout(3000);a=st();print('verso est',a,p.evaluate('[__av.mode,__av.on,__av.drawn,Math.round(__av.hd)]'));assert abs(a['b']-90)<6;assert 0<a['c']['x']<390 and 250<a['c']['y']<740 and p.evaluate('__av.on&&__av.drawn>0')
    c=p.context.new_cdp_session(p);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':200,'y':180}]})
    for i in range(1,9):c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':200-i*12,'y':180+i*8}]});p.wait_for_timeout(20)
    c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(700);G(42.7524,13.9540);a=st();print('trascinata',a);assert not a['f']
    p.evaluate("window.fr=0;__map.on('render',()=>fr++)");p.wait_for_timeout(3000);f=p.evaluate('[fr,document.querySelector("#panel").dataset.s,__map.isMoving()]');print('fotogrammi da fermo in 3 s',f);assert f[0]<20;p.evaluate("document.querySelector('#b-loc').click()");p.wait_for_timeout(3000);a=st();print('ricentrata',a);assert a['f'] and 0<a['c']['x']<390
    p.evaluate("document.querySelector('#b-lay').click()");p.wait_for_timeout(300);p.evaluate("document.querySelector('input[value=sat]').click()");p.wait_for_timeout(2500);a=st();print('satellite',a,p.evaluate("__map.getStyle().layers.map(l=>l.id).join()"));assert a['t']
    p.evaluate("document.querySelector('[data-a=close]').click()");p.wait_for_timeout(300);p.evaluate("document.querySelector('#b-3d').click()");p.wait_for_timeout(1600);a=st();print('2D',a);assert a['pitch']==0 and a['b']==0 and not a['t']
    p.evaluate("document.querySelector('#b-3d').click()");p.wait_for_timeout(1500);a=st();print('di nuovo 3D',a);assert a['pitch']>50 and a['t']
    p.screenshot(path='/tmp/g3.png');p.evaluate("document.querySelector('#b-3d').click()");p.wait_for_timeout(1500);assert not p.evaluate("!!__map.getLayer('avatar')") and p.evaluate('__map.getVerticalFieldOfView()')<37;p.evaluate("document.querySelector('#b-3d').click()");p.wait_for_timeout(2000);assert p.evaluate("!!__map.getLayer('avatar')");p.evaluate("document.querySelector('[data-a=stop]').click()");p.wait_for_timeout(500);assert not p.evaluate("!!__map.getLayer('avatar')");print([e for e in p.errs if e.startswith('ERR') or 'rror' in e and '404' not in e][:6]);assert not [e for e in p.errs if e.startswith('ERR')];print('guida 3D: fine')
