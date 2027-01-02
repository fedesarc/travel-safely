# Travel Safely

Navigatore 2D che valuta la pericolosità di qualsiasi punto della Terra, anche in mare aperto, e confronta i mezzi per arrivarci.

## Pubblicarla

1. Crea su GitHub un repository pubblico `travel-safely` e carica questi file (esclusa `node_modules`).
2. In **Settings > Pages** scegli **Source: GitHub Actions**.
3. L'app compare su `https://<utente>.github.io/travel-safely/`.

Da lì si installa su iPhone, iPad, Android, Mac e Windows. Serve un indirizzo `https`: aprendo il file direttamente dal disco il GPS e l'installazione possono non funzionare.

## Aggiornamenti automatici

A ogni modifica su `main` GitHub ricostruisce e ripubblica l'app. Le copie installate controllano all'apertura e ogni 30 minuti, scaricano la versione nuova e si ricaricano da sole (mai durante il controllo dal vivo).

Per una nuova versione cambia `version` in `package.json`.

## Lingue

Sono 16, un file ciascuna in `i18n/`. **Ogni testo nuovo o modificato va aggiornato in tutte**: `npm run check` lo controlla e la build si ferma se ne manca uno. Il controllo non vede se un testo è cambiato solo nel significato: quello va ritradotto a mano.

## Comandi

- `npm ci` installa le librerie
- `npm run build` crea l'app in `dist/`
- `npm run data` rinnova gli avvisi dei governi
- `python3 test/run.py` prova l'interfaccia con fonti simulate

## Allerte ufficiali e notizie

`.github/workflows/pubblica.yml` raccoglie circa ogni 30 minuti le allerte ufficiali (Protezione Civile, MeteoAlarm, OMM) e ogni 6 ore le notizie di ogni paese. GitHub può ritardare gli orari e sospende le raccolte programmate dopo 60 giorni senza modifiche al repository: in quel caso si riattivano dalla scheda Actions. L'app segnala da sola le allerte più vecchie di 3 ore.

Una volta all'anno controlla se MeteoAlarm ha pubblicato nuovi confini delle zone (`EMMA` in `scripts/fetch-alerts.mjs`).

Prove: `node test/alerts.mjs`, `node test/server.mjs`, `python3 test/run3.py`.

## Come nasce il punteggio

Si parte da 100 e ogni parametro di `PARAMS` in `src/risk.js` toglie punti fino a un suo massimo: avvisi dei governi 95, guerra 92, rapimenti e pirateria 85, contaminazioni 80, disastri naturali 75, luoghi vietati 70, terreno 68, terrorismo 65, mare 65, soccorsi 60, criminalità violenta 60, animali 50, meteo 45 (fino a 85 se estremo), salute 40, aria 30, proteste 25, furti 15. La gravità di ogni parametro (0-100) è elevata al quadrato: i piccoli rischi tolgono poco. Il rischio è la somma dei punti tolti; senza almeno un pericolo estremo si ferma a 79. Sotto il 50% di fonti attive non viene dato nessun giudizio. Pesi e soglie sono scelte progettuali, non uno standard ufficiale.


## Vista 3D

Pulsante 2D/3D sulla mappa. Rilievo da Terrain Tiles (AWS), palazzi da OpenStreetMap via OpenFreeMap: dove manca l'altezza reale è stimata. In "Dal vivo" `follow()` muove la telecamera; il mezzo in terza persona è in `src/avatar.js` (modelli originali, WebGL senza librerie); prova con GPS simulato: `python3 test/guida3d.py`.

Anteprima del viaggio: `src/demo.js` percorre da sola il tragitto scelto, rallentando vicino a svolte, cambi di mezzo e pericoli. Non usa né cambia la posizione vera. Prove: `node test/anteprima.mjs`, `python3 test/anteprima.py`.

## Lingue parlate

`data/languages.json` nasce da `node scripts/prepare-languages.mjs`: quote per paese da Unicode CLDR (licenza Unicode-3.0), lingue ufficiali di 181 regioni da Wikidata (CC0), controllate a mano in `scripts/seed-regions.txt`. Le quote sono stime e valgono per tutto il paese.

## Limiti d'uso delle fonti

I servizi gratuiti usati (mappe OSM, Valhalla, Overpass, Nominatim, Open-Meteo, rss2json, EOX) vanno bene per uso personale e per prove. Alcuni vietano o limitano l'uso commerciale o intenso: prima di venderla o promuoverla servono piani a pagamento o server propri.
