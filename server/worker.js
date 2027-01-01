// Server delle notizie di Travel Safely (Cloudflare Workers, piano gratuito).
// GET /news?name=Giulianova&lang=it  -> {status, source, items:[{title, link, pubDate, source}]}
// GET /prova                         -> dice quali fonti rispondono da questo server
// Prova le fonti in ordine: se una blocca o non trova nulla passa alla successiva.

const ALLOWED = ['https://fedesarc.github.io']; // siti che possono usare il server
const TTL = 1800; // secondi: la stessa ricerca non viene ripetuta per 30 minuti

const WORDS = {
  en: 'danger OR accident OR protest OR storm OR crime OR fire OR closed',
  it: 'incidente OR allerta OR sciopero OR maltempo OR incendio OR rapina OR chiusa',
  es: 'accidente OR alerta OR huelga OR temporal OR incendio OR robo',
  fr: 'accident OR alerte OR grève OR tempête OR incendie OR agression',
  de: 'Unfall OR Warnung OR Streik OR Unwetter OR Brand OR Überfall',
  pt: 'acidente OR alerta OR greve OR temporal OR incêndio OR assalto',
};
const LANGS = ['en', 'it', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'ur', 'hi', 'bn', 'zh', 'ja', 'ko', 'id'];
const REGION = { en: 'US', zh: 'CN', ar: 'AE', hi: 'IN', bn: 'BD', ur: 'PK', ja: 'JP', ko: 'KR', pt: 'BR' };
const GDELT = { en: 'english', it: 'italian', es: 'spanish', fr: 'french', de: 'german', pt: 'portuguese', ru: 'russian', tr: 'turkish', ar: 'arabic', ur: 'urdu', hi: 'hindi', bn: 'bengali', zh: 'chinese', ja: 'japanese', ko: 'korean', id: 'indonesian' };

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const text = s => (s || '').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')
  .replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => {
    if (e[0] !== '#') return ENT[e.toLowerCase()] ?? m;
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  }).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

export function parseRSS(xml) {
  const out = [];
  for (const m of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
    const tag = t => text(m[1].match(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`))?.[1]);
    const d = new Date(tag('pubDate'));
    const link = tag('link');
    if (!tag('title') || !/^https?:\/\//.test(link) || isNaN(d)) continue;
    out.push({ title: tag('title'), link, pubDate: d.toISOString(), source: tag('source') || tag('News:Source') });
    if (out.length === 12) break;
  }
  return out;
}

async function get(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': 'TravelSafely/1.0 (+https://fedesarc.github.io/travel-safely/)', Accept: 'application/rss+xml, application/json, */*' },
    signal: AbortSignal.timeout(8000),
    cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': TTL, '300-599': 0 } },
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

export const SOURCES = {
  async 'Google News'(name, lang) {
    const hl = lang === 'zh' ? 'zh-CN' : lang, gl = REGION[lang] || lang.toUpperCase();
    const q = `"${name}"${WORDS[lang] ? ` (${WORDS[lang]})` : ''} when:7d`;
    return parseRSS(await get(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${hl}&gl=${gl}&ceid=${gl}:${hl}`));
  },
  async 'Bing News'(name, lang) {
    return parseRSS(await get(`https://www.bing.com/news/search?q=${encodeURIComponent(`"${name}"`)}&format=rss&setlang=${lang}&qft=${encodeURIComponent('interval="8"')}`));
  },
  async GDELT(name, lang) {
    const d = JSON.parse(await get(`https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(`"${name}" sourcelang:${GDELT[lang]}`)}&mode=artlist&format=json&maxrecords=12&timespan=7d&sort=datedesc`));
    return (d.articles || []).filter(a => /^https?:\/\//.test(a.url)).map(a => ({
      title: text(a.title), link: a.url, source: a.domain,
      pubDate: a.seendate.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, '$1-$2-$3T$4:$5:$6Z'),
    }));
  },
};

// Una settimana al massimo, più recenti prima, senza doppioni.
export const tidy = l => {
  const seen = new Set(), min = Date.now() - 8 * 864e5;
  return l.filter(i => Date.parse(i.pubDate) > min && !seen.has(i.title) && seen.add(i.title))
    .sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate)).slice(0, 8);
};

const memory = new Map();
export async function news(name, lang) {
  const key = lang + '|' + name.toLowerCase(), hit = memory.get(key);
  if (hit && Date.now() - hit.t < TTL * 1000) return hit.d;
  let replied = false;
  for (const [source, ask] of Object.entries(SOURCES)) {
    try {
      const items = tidy(await ask(name, lang));
      replied = true;
      if (!items.length) continue;
      const d = { status: 'ok', source, items };
      if (memory.size > 500) memory.clear();
      memory.set(key, { t: Date.now(), d });
      return d;
    } catch (e) { console.warn(source, e.message); }
  }
  // "nessuna notizia" solo se almeno una fonte ha davvero risposto
  return replied ? { status: 'ok', source: null, items: [] } : { status: 'error', message: 'no source replied' };
}

export default {
  async fetch(req) {
    const url = new URL(req.url), origin = req.headers.get('Origin');
    const head = { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    if (ALLOWED.includes(origin)) head['Access-Control-Allow-Origin'] = origin;
    const reply = (d, status = 200, cache = 'no-store') => new Response(JSON.stringify(d, null, 1), { status, headers: { ...head, 'Cache-Control': cache } });

    if (req.method !== 'GET') return reply({ status: 'error', message: 'GET only' }, 405);
    if (url.pathname === '/prova') {
      const o = {};
      await Promise.all(Object.entries(SOURCES).map(async ([n, f]) => {
        try { o[n] = (await f('Roma', 'it')).length + ' notizie'; } catch (e) { o[n] = 'non risponde: ' + e.message; }
      }));
      return reply(o, 200, 'public, max-age=300');
    }
    if (url.pathname !== '/news') return reply({ status: 'error', message: 'use /news or /prova' }, 404);
    if (!ALLOWED.includes(origin)) return reply({ status: 'error', message: 'origin not allowed' }, 403);
    const name = (url.searchParams.get('name') || '').replace(/["()\\\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim();
    const lang = url.searchParams.get('lang') || 'en';
    if (name.length < 2 || name.length > 80 || !LANGS.includes(lang)) return reply({ status: 'error', message: 'bad name or lang' }, 400);
    const d = await news(name, lang);
    return d.status === 'ok' ? reply(d, 200, `public, max-age=${TTL}`) : reply(d, 502);
  },
};
