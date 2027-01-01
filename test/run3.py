# Allerte ufficiali nell'app, con dati simulati
import sys,time,datetime;sys.path.insert(0,'test');from mock import *
import mock
n=int(time.time());iso=lambda h:(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(hours=h)).isoformat()
sq=lambda a,b,c,d:[[[a,c],[b,c],[b,d],[a,d],[a,c]]]
base=lambda h=0,**k:{"generated":iso(h),"ok":{},"cov":["IT","US"],"down":[],"geo":[sq(13.5,14.5,42.3,43),sq(10,11,42.3,43)],"a":[
 {"t":"flood","l":2,"o":n-3600,"x":n+36000,"c":"IT","n":"Dipartimento della Protezione Civile","h":"Bacini Tordino Vomano","g":0,"u":"https://mappe.protezionecivile.gov.it"},
 {"t":"wind","l":1,"o":n-3600,"x":n+36000,"c":"IT","n":"MeteoAlarm","h":"Yellow Wind Warning","e":1,"g":0,"u":"javascript:alert(1)"},
 {"t":"snow","l":3,"o":n-3600,"x":n+36000,"c":"IT","n":"X","h":"altrove","g":1},{"t":"snow","l":3,"o":n-9000,"x":n-60,"c":"IT","n":"X","h":"scaduta","g":0}],**k}
with sync_playwright() as pw:
    for nome,d in[('allerte',base()),('vecchie 5h',base(5)),('Italia non letta',base(down=['IT'])),('nessuna',{**base(),"a":[]}),('non collegata',{**base(),"a":[],"cov":["US"]})]:
        mock.ALERTS=d;p=page(pw);p.goto('http://127.0.0.1:8123/?test');p.fill('#q','Giulianova');p.press('#q','Enter');p.wait_for_function('__S.cur&&__S.cur.done&&__S.cur.news!==undefined',timeout=40000);p.wait_for_timeout(400)
        t=p.inner_text('#view');print('==',nome,p.evaluate("[__S.cur.score,__S.cur.src['@al_src'],__S.cur.cov,__S.cur.items.filter(i=>i.k=='f_alert').map(i=>i.p.t+Math.round(i.s)).join()].join(' | ')"));[print('  ',x) for x in t.split('\n') if 'llert' in x and 'meteo a Giul' not in x][:0]
        for x in t.split('\n'):
            if 'llerta ufficiale' in x or 'llerte ufficiali' in x:print('  ',x)
        if nome=='allerte':p.screenshot(path='/tmp/al.png');assert 'javascript:' not in p.inner_html('#view')
        print('  ',[e for e in p.errs if e.startswith('ERR')])
