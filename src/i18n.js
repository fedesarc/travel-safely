import en from '../i18n/en.json';import it from '../i18n/it.json';import es from '../i18n/es.json';import fr from '../i18n/fr.json';import de from '../i18n/de.json';import pt from '../i18n/pt.json';import ru from '../i18n/ru.json';import tr from '../i18n/tr.json';import ar from '../i18n/ar.json';import ur from '../i18n/ur.json';import hi from '../i18n/hi.json';import bn from '../i18n/bn.json';import zh from '../i18n/zh.json';import ja from '../i18n/ja.json';import ko from '../i18n/ko.json';import id from '../i18n/id.json';
export const D={en,it,es,fr,de,pt,ru,tr,ar,ur,hi,bn,zh,ja,ko,id};
export const NAMES={it:'Italiano',en:'English',es:'Español',fr:'Français',de:'Deutsch',pt:'Português',ru:'Русский',tr:'Türkçe',ar:'العربية',ur:'اردو',hi:'हिन्दी',bn:'বাংলা',zh:'中文',ja:'日本語',ko:'한국어',id:'Bahasa Indonesia'};
let L='en';
export const lang=()=>L;
export function detect(){let s;try{s=localStorage.getItem('lang')}catch{}if(D[s])return s;for(const x of navigator.languages||[navigator.language||'en']){const k=x.slice(0,2).toLowerCase();if(D[k])return k}return'en'}
export function setLang(l){L=D[l]?l:'en';try{localStorage.setItem('lang',L)}catch{}document.documentElement.lang=L;document.documentElement.dir=L==='ar'||L==='ur'?'rtl':'ltr'}
export const num=(n,o)=>n.toLocaleString(L,o);
export function T(k,p){let s=D[L][k]??en[k]??(k==='f_zone'?'{name}: {t}':k);if(p)s=s.replace(/\{(\w+)\}/g,(m,x)=>{const v=p[x];if(v==null)return'';if(typeof v==='number')return num(v);return v[0]==='@'?T(v.slice(1)):v[0]==='#'?new Date(v.slice(1)*1000).toLocaleString(L,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):v});return s.replace(/\s+([.。۔।])?$/,'$1').trim()}
let dn={};export function country(cc){if(!cc)return'';try{dn[L]??=new Intl.DisplayNames([L],{type:'region'});return dn[L].of(cc)}catch{return cc}}
