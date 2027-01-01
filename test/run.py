import sys;sys.path.insert(0,'test');from mock import *
with sync_playwright() as pw:
    p=page(pw);p.goto('http://127.0.0.1:8123/?test');p.wait_for_timeout(2500);p.screenshot(path='/tmp/1.png')
    p.fill('#q','Giulianova');p.wait_for_selector('#sugg button');p.click('#sugg button');p.wait_for_timeout(9000);p.screenshot(path='/tmp/2.png')
    print('score',p.evaluate("[__S.cur.score,JSON.stringify(__S.cur.cats),JSON.stringify(__S.cur.src),__S.cur.items.map(i=>i.k+':'+Math.round(i.s)).join(' ')].join('\\n')"))
    p.click('[data-a=add]');p.fill('#q','42.46, 14.2');p.press('#q','Enter');p.wait_for_timeout(6000);p.click('[data-a=add]')
    p.click('[data-a=calc]');p.wait_for_timeout(15000);p.screenshot(path='/tmp/3.png')
    print('trip',p.evaluate("__S.trip.legs.map(L=>L.rec+' '+L.opts.map(o=>o.mode+':'+(o.ok?o.risk.score+'/'+o.h.toFixed(1)+'h'+(o.safer?'>safer'+o.safer.risk.score:''):o.k)).join(' ')).join('|')"))
    p.click('details.sel summary');p.wait_for_timeout(800);p.screenshot(path='/tmp/4.png')
    p.click('[data-t=sos]');p.wait_for_timeout(300);p.screenshot(path='/tmp/5.png')
    p.fill('#q','30, -40');p.press('#q','Enter');p.wait_for_timeout(5000);p.screenshot(path='/tmp/6.png');print('atl',p.evaluate("[__S.cur.score,__S.cur.sea,__S.cur.items.map(i=>i.k+':'+Math.round(i.s)).join(' ')].join(' ')"))
    p.click('[data-a=add]');p.click('[data-a=del][data-i="1"]');p.click('[data-a=calc]');p.wait_for_timeout(9000);p.screenshot(path='/tmp/7.png')
    print('sea',p.evaluate("__S.trip.legs.map(L=>L.rec+' '+L.opts.map(o=>o.mode+':'+(o.ok?o.risk.score+'/'+o.h.toFixed(1)+'h':o.k)).join(' ')).join('|')"))
    print('xss',p.evaluate('window.__xss'));print('\n'.join(dict.fromkeys(p.errs)))
