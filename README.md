# Controlled Vocabularies Interface

Interfaccia web Next.js per consultare i vocabolari controllati Swissgeol tramite GraphDB.

## Stack principale

- Node.js 26.13.0 nelle immagini Docker, Next.js 16 con Webpack, React 19 e TypeScript 6.
- Componenti locali Gluestack in `components/ui`, pacchetti Core e Utils 3.x, NativeWind 4 e Tailwind CSS 3.
- Client GraphDB 4 e parser SPARQL XML per le etichette multilingue.

Le versioni esatte sono in [package.json](./package.json) e [package-lock.json](./package-lock.json).

## Avvio con Docker

Entrambe le configurazioni Compose compilano la versione di produzione con
`Dockerfile` e pubblicano l'applicazione su [localhost:3050](http://localhost:3050).
Avviarne una alla volta perché usano la stessa porta.

| Ambiente | Comando | Dati |
| --- | --- | --- |
| Standard | `docker compose up --build` | GraphDB e prefisso URI configurati in `docker-compose.yml` |
| Test CVI | `docker compose -f docker-compose.testCVI.yml up --build` | GraphDB e prefisso URI di sviluppo Swissgeol |

I due file Compose dichiarano i valori del servizio in `environment`. Una modifica a
`.env.local` vale per lo sviluppo locale e non sostituisce quei valori.

### Sviluppo

Copiare [`.env.example`](./.env.example) in `.env.local` se il file non esiste
e configurare l'ambiente desiderato. Per avviare il server di sviluppo su
[localhost:3000](http://localhost:3000) con il codice incluso nell'immagine, eseguire

```bash
docker build -f Dockerfile.dev -t cvi-dev .
docker run --rm --env-file .env.local -p 3000:3000 cvi-dev
```

Per lo sviluppo diretto con Node.js, `npm ci` installa le versioni del lockfile
e `npm run dev` avvia Next.js sulla stessa porta.

## Configurazione dei vocabolari

Gli identificativi rispettano maiuscole e minuscole. Usare l'ID nella rotta
`/<vocabulary>` e nel parametro `vocabulary` delle API. Per ogni vocabolario
configurare il repository GraphDB e lo slug del repository GitHub delle release.

| Vocabolario | ID | Repository GraphDB | Repository GitHub |
| --- | --- | --- | --- |
| Chronostratigraphy | `Chronostratigraphy` | `CHRONOSTRATIGRAPHY_REPO_ID` | `CHRONOSTRATIGRAPHY_REPO_SLUG` |
| Tectonic Units | `TectonicUnits` | `TECTONICUNITS_REPO_ID` | `TECTONICUNITS_REPO_SLUG` |
| Tectonic Structures | `TectonicStructures` | `TECTONICSTRUCTURES_REPO_ID` | `TECTONICSTRUCTURES_REPO_SLUG` |
| Lithostratigraphic Correlations | `ls_correlations` | `LS_CORRELATIONS_REPO_ID` | `LS_CORRELATIONS_REPO_SLUG` |
| Lithostratigraphy | `Lithostratigraphy` | `LITHOSTRATIGRAPHY_REPO_ID` | `LITHOSTRATIGRAPHY_REPO_SLUG` |
| Lithology | `Lithology` | `LITHOLOGY_REPO_ID` | `LITHOLOGY_REPO_SLUG` |
| Material Description | `materialDescription` | `MATERIALDESCRIPTION_REPO_ID` | `MATERIALDESCRIPTION_REPO_SLUG` |

### GraphDB

- `GRAPHDB_BASE_URL` indica il server. Compilare `GRAPHDB_USERNAME` e `GRAPHDB_PASSWORD` se è richiesta l'autenticazione.
- `VOCABULARY_PREFIX_URL` è il prefisso degli URI dei vocabolari, senza slash finale. Deve corrispondere ai dati dei repository scelti.
- La ricerca globale interroga tutti i vocabolari definiti in [dbConfig.json](./dbConfig.json). Se manca un `*_REPO_ID`, la richiesta globale fallisce.

`dbConfig.json` contiene anche i modelli delle query SPARQL e l'ordine delle lingue.
`app/lib/getConfigQuery.js` seleziona le query del vocabolario e sostituisce
`{{PREFIX_BASE_URL}}` con il prefisso configurato. Le query condivise
`prefLabelsForExport` e `collectionConcepts` recuperano le traduzioni per
l'elenco dei concetti e per le collection.

### Release e Analytics

`GITHUB_OWNER` identifica l'organizzazione GitHub e ha come valore predefinito
`swisstopo`. Il browser usa lo slug del vocabolario per leggere il nome della
prima release restituita da GitHub. Se il nome manca o GitHub non risponde,
la pagina mostra l'URL delle release. Se manca la configurazione del repository,
mostra un messaggio di versione non disponibile.

`GOOGLE_ANALYTICS_ID` viene letto sul server a ogni richiesta a `/api/ga-id`.
Lasciarlo vuoto per disabilitare Analytics.

## API interne

Le pagine usano richieste GET. I parametri elencati sono obbligatori salvo dove indicato.

| Endpoint | Parametri | Risultato |
| --- | --- | --- |
| `/api/getAllConceptMap` | `vocabulary` e `includeTranslations` facoltativi | Mappa URI → etichetta per la ricerca globale o per un vocabolario. Con `includeTranslations=true` include anche `conceptLabels` in DE, FR, IT ed EN. |
| `/api/dbQueryTerms` | `vocabulary`, `term` | Dettagli, relazioni e percorso di navigazione del termine. |
| `/api/getRecursiveNarrowers` | `vocabulary`, `term` | URI dei discendenti a ogni livello. La pagina aggiunge il termine selezionato. |
| `/api/getCollections` | `vocabulary` | Collection con nomi e traduzioni dei concetti associati direttamente. |
| `/api/githubRepo` | `vocabulary` | Organizzazione, slug GitHub e URL delle release. |
| `/api/ga-id` | Nessuno | `gaId` oppure `null` se Analytics è disabilitato. |

Per `term` usare l'identificativo locale, ad esempio `Phanerozoic` per
`Chronostratigraphy`.

## Pagine vocabolario

Il pulsante **Overview** nelle card della home apre `/<vocabulary>` (per esempio
`/Chronostratigraphy`). Le pagine termine mantengono le rotte `/<vocabulary>/<term>`.

Nome, traduzioni, descrizione e Top Concepts sono definiti in
`app/data/vocabularies.ts`, condivisi con la home e selezionati tramite l'ID nella rotta.

**Explore Concepts** carica le etichette in quattro lingue con
`/api/getAllConceptMap` e `includeTranslations=true`. La pagina mostra un indice
alfabetico in inglese con collegamenti alle pagine dei termini.

- **All concepts** ripristina l'elenco completo del vocabolario.
- **Narrowers of a term** mostra il termine selezionato e tutti i suoi discendenti.
- **Concepts in a collection** seleziona inizialmente la prima collection in ordine alfabetico.
  La query legge solo i concetti collegati direttamente tramite `skos:member`.
  La lista è piatta, senza duplicati e ordinata per etichetta inglese.
  Se manca il nome inglese della collection, viene usato l'identificativo finale dell'URI.

### Esportazione CSV

**Export CSV** usa i concetti già caricati, nell'ordine visualizzato. Il file
UTF-8 con BOM contiene le colonne `concept URI`, `concept DE`, `concept FR`,
`concept IT` e `concept EN`. Le traduzioni mancanti restano vuote.

| Filtro | Nome del file |
| --- | --- |
| All concepts | `<vocabolario>.csv` |
| Narrowers of a term | `<vocabolario>_<termine>_narrowers.csv` |
| Concepts in a collection | `<vocabolario>_<collection>.csv` |

I nomi derivano dalle etichette normalizzate in minuscolo, senza accenti né
spazi. Sono ammessi lettere ASCII, cifre, trattini e trattini bassi.
Ad esempio, la collection **Collection Color** di **Material Description**
genera `materialdescription_collectioncolor.csv`.

## Verifiche in Docker

Eseguire i comandi dalla radice del progetto. L'immagine di sviluppo include
TypeScript e i test. I test delle collection simulano GraphDB e possono essere
eseguiti senza un server attivo.

```bash
docker build -f Dockerfile.dev -t cvi-dev .
docker run --rm cvi-dev sh -c 'node --test tests/*.test.cjs'
docker run --rm cvi-dev ./node_modules/.bin/tsc --noEmit --incremental false
docker build -t cvi-prod .
```

L'ultimo comando esegue `npm run build` e prepara l'immagine di produzione
con l'output standalone di Next.js.

## Manutenzione della UI

La migrazione da Gluestack v1 a v2 ha introdotto i componenti locali in
`components/ui`. Oggi usano `@gluestack-ui/core` e `@gluestack-ui/utils` 3.x.
`app/providers.tsx` carica il provider da `components/ui/gluestack-ui-provider`.

Gli script `dev` e `build` selezionano Webpack. In `next.config.js`
l'adapter Gluestack viene configurato rimuovendo le opzioni incompatibili.
`.npmrc` imposta `legacy-peer-deps=true` per questo stack. Prima di cambiare
Tailwind, verificare anche NativeWind e `react-native-css-interop`, che nella
versione installata richiede Tailwind 3.

Evitare nuovi import da `@gluestack-ui/themed`, `@gluestack-ui/config` e
`@gluestack-style/react`. Alcuni stili restano in Tailwind o negli oggetti
di stile React per preservare la resa grafica.

`.gluestack/` è un artefatto della migrazione da v1 a v2. Prima di rimuoverlo,
verificare build, Docker e interfaccia. I documenti e gli script interni
di migrazione restano esterni al repository applicativo.
