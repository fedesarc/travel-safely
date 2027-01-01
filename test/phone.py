# Interfaccia da telefono: pannello, bordi dello schermo, trascinamento
import sys;sys.path.insert(0,'test');from mock import *
with sync_playwright() as pw:
    p=page(pw,390,844,is_mobile=True,has_touch=True,device_scale_factor=2)
    safe="document.documentElement.style.setProperty('--sat','47px');document.documentElement.style.setProperty('--sab','34px');dispatchEvent(new Event('resize'))"
    p.goto('http://127.0.0.1:8123/?test');p.evaluate(safe);p.wait_for_timeout(1800);p.screenshot(path='/tmp/p1.png')
    st=lambda:p.evaluate("[document.querySelector('#panel').dataset.s,document.querySelector('#panel').offsetHeight]")
    print('avvio',st());m=p.evaluate("(r=>[r.top,r.height,innerHeight])(document.querySelector('#map').getBoundingClientRect())");print('mappa',m);assert m[0]==0 and m[1]>=m[2]
    p.fill('#q','Giulianova');p.press('#q','Enter');p.wait_for_function('__S.cur&&__S.cur.done',timeout=40000);p.wait_for_timeout(1200);p.wait_for_timeout(4500);p.screenshot(path='/tmp/p2.png');q=p.evaluate("[document.querySelector('.pin').getBoundingClientRect().bottom,document.querySelector('#panel').getBoundingClientRect().top]");print('segnaposto',q);assert q[0]<q[1]-20;print('scelto',st())
    c=p.context.new_cdp_session(p)
    def swipe(x,y0,y1,n=8):
        c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y0}]})
        for i in range(1,n+1):c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y0+(y1-y0)*i/n}]});p.wait_for_timeout(16)
        c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(450)
    swipe(195,650,250);print('su dal testo',st());assert st()[0]=='full';p.screenshot(path='/tmp/p3.png')
    swipe(195,650,400);sc=p.evaluate("document.querySelector('#view').scrollTop");print('scorre il testo',sc,st());assert sc>50 and st()[0]=='full'
    p.evaluate("document.querySelector('#view').scrollTop=0");swipe(195,300,420);print('giu',st());assert st()[0]!='full'
    g=p.evaluate("document.querySelector('#grip').getBoundingClientRect().top+20");swipe(195,g,780);print('maniglia giu',st());assert st()[0]=='peek'
    p.tap('#grip');p.wait_for_timeout(400);print('tocco maniglia',st());assert st()[0]=='half'
    swipe(195,200,300);print('sposto la mappa',st());assert st()[0]=='peek';p.screenshot(path='/tmp/p4.png')
    for t in('trip','live','sos'):
        p.tap(f'[data-t={t}]');p.wait_for_timeout(450);print(t,st())
    p.screenshot(path='/tmp/p5.png');p.tap('#tabs [data-t=sos]');p.wait_for_timeout(400);print('ritocco scheda',st());assert st()[0]=='peek'
    p.tap('#b-lay');p.wait_for_timeout(300);p.screenshot(path='/tmp/p6.png');print([e for e in p.errs if e.startswith('ERR')])
    for l in 'en it es fr de pt ru tr ar ur hi bn zh ja ko id'.split():
        p.evaluate(f"localStorage.setItem('lang','{l}')");p.reload();p.evaluate(safe);p.wait_for_timeout(500)
        o=p.evaluate("[...document.querySelectorAll('#tabs span,#pk b')].filter(e=>e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'||e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1).length")
        if o:print(l,'fuori bordo',o)
    print('telefono: fine')
