# Aggiungere mete dalla mappa: telefono e computer, 2D e 3D
import sys;sys.path.insert(0,'test');from mock import *
with sync_playwright() as pw:
  for ph in (1,0):
   for d3 in (0,1):
    p=page(pw,390,664,is_mobile=True,has_touch=True) if ph else page(pw)
    p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(2500)
    if d3:p.evaluate("document.querySelector('#b-3d').click()");p.wait_for_timeout(1500)
    n=lambda:p.evaluate("[__S.tab,__S.stops.length,__S.stops.map(s=>s.name+':'+s.score)]")
    t=(lambda x,y:p.touchscreen.tap(x,y)) if ph else (lambda x,y:p.mouse.click(x,y))
    P=((200,230),(150,200),(240,160)) if ph else ((800,500),(700,400),(900,450))
    p.evaluate("document.querySelector('[data-t=trip]').click()");p.wait_for_timeout(600)
    t(*P[0]);p.wait_for_timeout(700);t(*P[1]);p.wait_for_timeout(700);a=n();assert a[0]=='trip' and a[1]==2,a
    p.wait_for_timeout(9000);p.screenshot(path=f'/tmp/a{ph}{d3}.png');print('telefono' if ph else 'computer','3D' if d3 else '2D',n())
    p.evaluate("document.querySelector('[data-t=place]').click()");p.wait_for_timeout(500);t(*P[2]);p.wait_for_timeout(1200)
    y=p.evaluate("(r=>[r.top,r.bottom])(document.querySelector('[data-a=add]').getBoundingClientRect())");lim=p.evaluate("document.querySelector('#tabs').getBoundingClientRect().top") if ph else 860
    print('  pulsante',y,'limite',lim);assert y[1]<=lim;p.screenshot(path=f'/tmp/b{ph}{d3}.png')
    (p.tap if ph else p.click)('[data-a=add]');p.wait_for_timeout(500);assert n()[1]==3;assert not [e for e in p.errs if e.startswith('ERR')],p.errs;p.close()
  print('mete: fine')
