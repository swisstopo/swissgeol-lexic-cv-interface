# Controlled Vocabularies Interface

Interfaccia web Next.js per consultare i vocabolari controllati Swissgeol tramite GraphDB.

## Stack principale

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Gluestack UI v2 con componenti locali in `components/ui`
- GraphDB client
- Docker per build e runtime di produzione

## Avvio con Docker

Il percorso Docker e quello da considerare prioritario per test e produzione.

```bash
docker compose up --build
```

L'applicazione viene esposta su:

```text
http://localhost:3050
```

Per l'ambiente di test CVI:

```bash
docker compose -f docker-compose.testCVI.yml up --build
```

## Avvio locale

```bash
npm install
npm run dev
```

L'applicazione locale viene esposta da Next.js su:

```text
http://localhost:3000
```

Per verificare la build:

```bash
npm run build
```

## Variabili ambiente

Le variabili principali sono documentate in `.env.example`.

I file `docker-compose.yml` e `docker-compose.testCVI.yml` definiscono gia i valori usati dagli ambienti Docker. In locale, usare `.env.local` o variabili ambiente equivalenti.

Variabili principali:

- `GRAPHDB_BASE_URL`
- `GRAPHDB_USERNAME`
- `GRAPHDB_PASSWORD`
- `CHRONOSTRATIGRAPHY_REPO_ID`
- `TECTONICUNITS_REPO_ID`
- `LITHOSTRATIGRAPHY_REPO_ID`
- `LITHOLOGY_REPO_ID`
- `LS_CORRELATIONS_REPO_ID`
- `VOCABULARY_PREFIX_URL`
- `GOOGLE_ANALYTICS_ID`
- `GITHUB_OWNER`
- `CHRONOSTRATIGRAPHY_REPO_SLUG`
- `TECTONICUNITS_REPO_SLUG`
- `LITHOSTRATIGRAPHY_REPO_SLUG`
- `LITHOLOGY_REPO_SLUG`
- `LS_CORRELATIONS_REPO_SLUG`

## Struttura UI

La UI e stata migrata da Gluestack v1 a Gluestack v2.

I componenti Gluestack attivi sono componenti locali sotto `components/ui`. Il provider attivo e `components/ui/gluestack-ui-provider`, usato da `app/providers.tsx`.

Non usare nuovi import da:

- `@gluestack-ui/themed`
- `@gluestack-ui/config`
- `@gluestack-style/react`

Per preservare il risultato grafico, alcuni stili restano intenzionalmente in Tailwind o React style object. Questo aiuta anche a ridurre gradualmente la dipendenza da Gluestack.

## Note di manutenzione

### Pagine vocabolario

Il pulsante **Overview** nelle card della home apre `/<vocabulary>` (per esempio
`/Chronostratigraphy`). Le pagine termine mantengono le rotte `/<vocabulary>/<term>`.

Nome, traduzioni, descrizione e Top Concepts sono hardcoded in
`app/data/vocabularies.ts`, condivisi con la home e selezionati tramite l'ID nella rotta.

**Explore Concepts** riutilizza l'API `/api/getAllConceptMap`, già usata dalla ricerca,
passando `vocabulary` e `includeTranslations=true`: carica URI e nomi DE, FR, IT,
EN dal repository richiesto, mostrando le etichette inglesi nella lista.
La pagina mostra l'indice in ordine alfabetico con relativi collegamenti alle pagine termine.
Il filtro **Narrowers of a term** permette di cercare tra i concetti del vocabolario
e usa `/api/getRecursiveNarrowers` per mostrare il termine selezionato e tutti i suoi discendenti,
con le etichette inglesi. **All concepts** ripristina l'elenco completo;
**Concepts in a collection** carica le collection del vocabolario in un selettore cercabile.
La query condivisa `queries.collectionConcepts` in `dbConfig.json` legge solo i concetti
collegati direttamente alla collection tramite `skos:member`.
La collection selezionata mostra i propri concetti in una lista piatta, senza duplicati,
ordinata per etichetta inglese. Il nome della collection usa l'etichetta inglese,
oppure l'identificatore finale dell'URI quando l'etichetta manca.

**Export CSV** genera il download nel browser dai dati già caricati.
Tutti i filtri usano le colonne `concept URI`, `concept DE`, `concept FR`,
`concept IT`, `concept EN`; le traduzioni mancanti restano vuote.
**All concepts** esporta l'elenco completo; **Narrowers of a term** esporta
il termine selezionato e tutti i suoi discendenti, in un'unica tabella.
**Concepts in a collection** esporta i concetti della collection selezionata, già caricati,
con nome `<vocabulary_name>_<collection_name>.csv` (es. `materialdescription_collectioncolor.csv`).

### UI e dipendenze

- `.npmrc` contiene `legacy-peer-deps=true` per compatibilita con lo stack Gluestack.
- `.gluestack/` e un artefatto della migrazione v1 -> v2. Non rimuoverlo senza una verifica dedicata di build, Docker e UI.
- I documenti e gli script interni di migrazione non fanno parte del repository applicativo.
