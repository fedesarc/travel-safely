# Prova dell'interfaccia con risposte simulate, nella stessa forma di quelle vere.
import json,sys,re,io,struct,zlib,math,http.server,threading,functools,urllib.parse as U
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='dist',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
def png(fn):
    raw=b''.join(b'\0'+b''.join(bytes(fn(x,y)) for x in range(256)) for y in range(256))
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',256,256,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b'')
def terr(x,y):
    hh=1200+900*math.sin(x/20)*math.cos(y/25)+32768;return (int(hh)//256,int(hh)%256,0)
TER=png(terr);TILE=png(lambda x,y:(220,232,236))
def enc(pts):
    o='';pl=[0,0]
    for p in pts:
        for k in(0,1):
            v=round(p[k]*1e6);d=v-pl[k];pl[k]=v;d=~(d<<1) if d<0 else d<<1
            while d>=32:o+=chr((32|(d&31))+63);d>>=5
            o+=chr(d+63)
    return o
fail=set();ALERTS=None
UK=lambda st:{"public_updated_at":"2026-12-20T10:00:00Z","details":{"alert_status":st,"change_description":"x","parts":[
 {"slug":"warnings-and-insurance","title":"W","body":"<h2>Areas where FCDO advises against travel</h2><p>FCDO advises against all travel to:</p><ul><li>the A4 road between Teramo and Pescara</li><li>within 10km of the border in Abruzzo</li></ul>"},
 {"slug":"entry-requirements","title":"E","body":"<h2>Visa requirements</h2><p>You can travel without a visa to the Schengen area for up to 90 days in any 180-day period.</p><h2>x</h2>"},
 {"slug":"safety-and-security","title":"S","body":"<h2>Terrorism</h2><p>Terrorists are likely to try to carry out attacks in Italy.</p><h2>Crime</h2><p>Be careful with your belongings: pickpockets are common in tourist areas and on public transport.</p><h2>Laws and cultural differences</h2><p>You may be fined if you sit on monuments or drink alcohol near tourist sites.</p><p>Same-sex relationships are legal and LGBT+ travellers are generally well received in cities.</p><p>Italy has many active volcanoes and earthquakes are common in the Apennines.</p><script>window.__xss=1</script>"},
 {"slug":"health","title":"H","body":"<p>There is a risk of tick-borne diseases, rabies and altitude sickness in some parts of the country.</p>"}]}}
def handle(r):
    u=r.request.url;h=U.urlparse(u).netloc;q=U.parse_qs(U.urlparse(u).query)
    if 'data/alerts.json' in u and ALERTS is not None:return r.fulfill(status=200,headers={'content-type':'application/json'},body=json.dumps(ALERTS))
    if h.startswith('127.0.0.1'):return r.continue_()
    J=lambda d,s=200:r.fulfill(status=s,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=json.dumps(d))
    I=lambda b:r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'image/png'},body=b)
    if any(f in u for f in fail):return r.abort()
    if 'openfreemap' in h and 'styles' in u:return J({"version":8,"sources":{},"layers":[{"id":"bg","type":"background","paint":{"background-color":"#cfe3ea" if 'liberty' in u else '#14303b'}}],"glyphs":"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf"})
    if 'nominatim' in h:
        la,lo=float(q['lat'][0]),float(q['lon'][0])
        if lo<-15:return J({"error":"Unable to geocode"})
        return J({"name":"Giulianova","addresstype":"town","display_name":"Giulianova, Teramo, Abruzzo, Italia","address":{"town":"Giulianova","county":"Teramo","state":"Abruzzo","country":"Italia","country_code":"it"}})
    if 'photon' in h:return J({"features":[{"properties":{"name":"Giulianova","state":"Abruzzo","countrycode":"IT"},"geometry":{"coordinates":[13.95,42.75]}},{"properties":{"name":"<img src=x onerror=window.__xss=1>","countrycode":"IT"},"geometry":{"coordinates":[13.9,42.7]}}]})
    if 'marine-api' in h:
        n=len(q['latitude'][0].split(','));o={"current":{"wave_height":4.4,"sea_surface_temperature":19,"ocean_current_velocity":1.2},"daily":{"wave_height_max":[5.1,4,3]}};return J([o]*n if n>1 else o)
    if 'air-quality' in h:return J({"current":{"european_aqi":62,"pm2_5":31,"pm10":40,"dust":1}})
    if h=='api.open-meteo.com':
        n=len(q['latitude'][0].split(','));o=lambda i:{"current":{"temperature_2m":6.1,"apparent_temperature":5.8,"weather_code":0,"wind_speed_10m":20,"wind_gusts_10m":13,"visibility":43060},"daily":{"apparent_temperature_max":[11,14,9],"apparent_temperature_min":[2,2,1],"precipitation_sum":[0,0,1],"snowfall_sum":[0,30 if i%5==2 else 0,0],"wind_gusts_10m_max":[30,85 if i%5==2 else 30,30],"uv_index_max":[1,1,1],"weather_code":[0,1,1]}};return J([o(i) for i in range(n)] if n>1 else o(0))
    if 'terrarium' in u:return I(TER)
    if 'gdacs' in h:return J({"features":[{"geometry":{"type":"Point","coordinates":[13.6,42.6]},"properties":{"eventtype":"FL","eventid":1,"name":"Flood in Italy","alertlevel":"Orange","iscurrent":"true","fromdate":"2027-01-01T00:00:00","url":{"report":"https://www.gdacs.org/x"}}}]})
    if 'eonet' in h:return J({"features":[{"properties":{"id":"EONET_1","title":"Wildfire X","date":"2026-12-29T00:00:00Z","categories":[{"id":"wildfires"}],"sources":[{"url":"https://x.org"}]},"geometry":{"type":"Polygon","coordinates":[[[14.2,42.3],[14.3,42.3],[14.2,42.3]]]}}]})
    if 'earthquake.usgs' in h:return J({"features":[{"id":"a","properties":{"mag":4.9,"time":1798700000000,"title":"M 4.9","url":"https://earthquake.usgs.gov/a"},"geometry":{"coordinates":[13.4,42.5,10]}}]})
    if 'gov.uk' in h:return J(UK(["avoid_all_travel_to_parts"]))
    if 'overpass' in h:return J({"elements":[{"type":"way","id":1,"tags":{"natural":"cliff"},"geometry":[{"lat":42.7508,"lon":13.9501}]},{"type":"way","id":2,"center":{"lat":42.752,"lon":13.951},"tags":{"highway":"path","sac_scale":"alpine_hiking","name":"Sentiero X"}},{"type":"node","id":3,"lat":42.76,"lon":13.96,"tags":{"amenity":"hospital","name":"Ospedale Maria SS. dello Splendore","phone":"+39 085 80201"}},{"type":"way","id":9,"center":{"lat":42.75,"lon":13.95}}]})
    if 'rss2json' in h:return J({"status":"ok","items":[{"title":"Allerta meteo a Giulianova","link":"https://news.google.com/a","pubDate":"2027-01-01 10:00:00"},{"title":"bad","link":"javascript:alert(1)","pubDate":"2027-01-01 09:00:00"}]})
    if 'valhalla' in h:
        b=json.loads(q['json'][0]);L=[(x['lat'],x['lon']) for x in b['locations']];pts=[]
        for a,c in zip(L,L[1:]):pts+=[(a[0]+(c[0]-a[0])*i/40,a[1]+(c[1]-a[1])*i/40+.02*math.sin(i/4)) for i in range(41)]
        pts[0]=L[0];pts[-1]=L[-1]
        t=lambda k:{"legs":[{"shape":enc([(p[0],p[1]+k*.05*math.sin(i/40*3.14)) for i,p in enumerate(pts)]),"maneuvers":[{"instruction":"Guida verso nord.","begin_shape_index":0,"length":1,"type":1},{"instruction":"Svolta a destra.","verbal_pre_transition_instruction":"Svolta a destra.","begin_shape_index":9,"length":20,"type":9},{"instruction":"Sei arrivato.","begin_shape_index":len(pts)-1,"length":0,"type":4}]}],"summary":{"length":49+k*9,"time":2900+k*900}}
        return J({"trip":t(0),"alternates":[{"trip":t(1)}]})
    if 'routing.openstreetmap' in h:
        c=[[float(v) for v in p.split(',')] for p in u.split('driving/')[1].split('?')[0].split(';')];return J({"code":"Ok","routes":[{"geometry":{"coordinates":c},"distance":300000,"duration":9000}]})
    if 'transitous' in h:
        if 'RAIL' not in u:return J({"itineraries":[]})
        return J({"itineraries":[{"startTime":"2027-01-01T18:00:00Z","endTime":"2027-01-01T18:50:00Z","legs":[{"mode":"REGIONAL_RAIL","from":{"name":"GIULIANOVA","lat":42.75,"lon":13.95,"track":"2"},"to":{"name":"PESCARA","lat":42.46,"lon":14.2},"duration":3000,"startTime":"2027-01-01T18:06:00Z","endTime":"2027-01-01T18:50:00Z","scheduledStartTime":"2027-01-01T18:00:00Z","displayName":"R 12079","legGeometry":{"points":enc([(42.75,13.95),(42.6,14.1),(42.46,14.2)]),"precision":6}}]}]})
    if h=='api.rainviewer.com':return J({"host":"https://tilecache.rainviewer.com","radar":{"past":[{"path":"/v2/radar/x"}]}})
    if 'mymemory' in h:return J({"responseStatus":200,"responseData":{"translatedText":"Testo tradotto."}})
    if re.search(r'tile|eox',h):return I(TILE)
    print('NON SIMULATO',u[:120]);return r.abort()
def page(pw,w=1280,ht=860,**k):
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':w,'height':ht},locale=k.pop('locale','it-IT'),timezone_id='Europe/Rome',service_workers=k.pop('sw','block'),geolocation={'latitude':42.75,'longitude':13.95},permissions=['geolocation'],**k)
    c.route('**/*',handle);p=c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append('ERR '+str(e)[:400]));p.on('console',lambda m:p.errs.append(m.type+' '+m.text[:250]) if m.type in('error','warning') else None);return p
