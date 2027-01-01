# Server delle notizie

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/fedesarc/travel-safely/tree/main/server)

1. Premi il pulsante, entra o registrati su Cloudflare (piano gratuito) e conferma.
2. Apri `https://travel-safely-notizie.<tuo-nome>.workers.dev/prova`: mostra quali fonti rispondono.
3. Scrivi l'indirizzo, senza `/prova`, in `src/config.js` e pubblica una nuova versione dell'app.

In alternativa: su Cloudflare crea un Worker vuoto e incolla il contenuto di `worker.js`.

Risponde solo alle richieste che arrivano dal sito dell'app (`ALLOWED` in `worker.js`). Non salva dati sugli utenti.
