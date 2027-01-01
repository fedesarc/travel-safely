import sys;sys.path.insert(0,'test');from mock import *
import mock
with sync_playwright() as pw:
    # telefono, arabo, notte
    p=page(pw,390,844,locale='ar-AE',color_scheme='dark',has_touch=True,is_mobile=True,device_scale_factor=2);p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(1500);p.fill('#q','Giulianova');p.press('#q','Enter');p.wait_for_timeout(9000);p.screenshot(path='/tmp/m1.png')
    p.click('#grip');p.wait_for_timeout(500);p.evaluate("document.querySelector('#view').scrollTop=1500");p.wait_for_timeout(200);p.screenshot(path='/tmp/m2.png');print('ar over',p.evaluate("document.documentElement.scrollWidth>innerWidth"),p.errs[:3])
    # impostazioni e livelli, iphone it
    p=page(pw,390,844,is_mobile=True,has_touch=True,device_scale_factor=2);p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(1500);p.click('#b-lay');p.wait_for_timeout(300)
    for v in('contour','slope','radar','ports'):p.check(f'input[value={v}]')
    p.screenshot(path='/tmp/m3.png');p.click('[data-a=close]');p.fill('#q','42.75, 13.95');p.press('#q','Enter');p.wait_for_timeout(3000);p.touchscreen.tap(195,150);p.wait_for_timeout(500);p.locator('.maplibregl-ctrl-zoom-in').click();p.wait_for_timeout(600);p.locator('.maplibregl-ctrl-zoom-in').click();p.wait_for_timeout(600);p.locator('.maplibregl-ctrl-zoom-in').click();p.wait_for_timeout(600);p.locator('.maplibregl-ctrl-zoom-in').click();p.wait_for_timeout(4000);p.screenshot(path='/tmp/m6.png');print('strati',[e for e in p.errs if 'GL Driver' not in e])
    # dal vivo: percorso + GPS che si muove + nuovo pericolo
    p.evaluate("""()=>{localStorage.setItem('stops',JSON.stringify([{p:[42.75,13.95],name:'Giulianova',sea:false},{p:[42.46,14.2],name:'Pescara',sea:false}]));localStorage.setItem('allowed','["car"]')}""");p.reload();p.wait_for_timeout(1500)
    p.click('[data-t=trip]');p.click('[data-a=calc]');p.wait_for_timeout(9000);p.click('[data-a=golive]');p.wait_for_timeout(9000);p.context.set_geolocation({'latitude':42.743,'longitude':13.962});p.wait_for_timeout(3000);p.screenshot(path='/tmp/m4.png')
    print('passo',p.evaluate("[__S.live.step,__S.live.stepKm,__S.live.err]"),'car',p.evaluate("__S.trip.legs[0].opts.map(o=>o.mode+o.risk.score+' safer '+(o.safer&&o.safer.risk.score)+' nodi '+o.risk.nodes.length)"))
    # fonti quasi tutte spente: nessun giudizio
    mock.fail.update(['nominatim','open-meteo','gdacs','eonet','usgs','overpass','gov.uk','terrarium','rss2json'])
    p=page(pw);p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(1000);p.fill('#q','42.75, 13.95');p.press('#q','Enter');p.wait_for_timeout(6000);print('spente: punteggio',p.evaluate('__S.cur.score'));p.screenshot(path='/tmp/m5.png');mock.fail.clear()
    # aggiornamento automatico
    import pathlib
    p=page(pw,sw='allow');p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(4000);f=pathlib.Path('dist/sw.js');a=pathlib.Path('dist/app.js');s,t=f.read_text(),a.read_text()
    f.write_text(s.replace("const B='","const B='NUOVA"));a.write_text(t.replace('"0.0.1"','"0.0.2"').replace("'0.0.1'","'0.0.2'").replace('`0.0.1`','`0.0.2`'))
    with p.expect_navigation(timeout=20000):p.evaluate("navigator.serviceWorker.getRegistration().then(r=>{r.update()})")
    p.wait_for_timeout(2500);print('dopo aggiornamento:',p.evaluate("localStorage.getItem('v')"),p.inner_text('#toast'));f.write_text(s);a.write_text(t)
    # tutte le lingue
    p=page(pw,390,844)
    for l in 'en it es fr de pt ru tr ar ur hi bn zh ja ko id'.split():
        p.goto('http://127.0.0.1:8123/?test');p.evaluate(f"localStorage.setItem('lang','{l}')");p.reload();p.wait_for_timeout(700)
        for t in('place','trip','live','sos'):
            p.click(f'[data-t={t}]');o=p.evaluate("[...document.querySelectorAll('#panel *')].filter(e=>e.offsetWidth&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).length")
            if o:print(l,t,'fuori bordo',o)
    print('fine')
