# Travel Safely 0.0.1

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

## Come nasce il punteggio

Ogni motivo di pericolo ha un punteggio da 0 a 100 ed entra in una di otto categorie. La categoria vale il suo motivo peggiore, più una piccola quota per gli altri. Il totale parte dalla categoria peggiore e sale con le successive. Sotto il 50% di fonti attive non viene dato nessun giudizio. Soglie e pesi sono in `src/risk.js`: sono scelte progettuali, non uno standard ufficiale.

## Limiti d'uso delle fonti

I servizi gratuiti usati (mappe OSM, Valhalla, Overpass, Nominatim, Open-Meteo, rss2json, EOX) vanno bene per uso personale e per prove. Alcuni vietano o limitano l'uso commerciale o intenso: prima di venderla o promuoverla servono piani a pagamento o server propri.
