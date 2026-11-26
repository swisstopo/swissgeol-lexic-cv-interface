const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { mapVocabularyConcepts, groupConcepts } = require('../app/utils/vocabularyConcepts.ts');
const { createVocabularyCsv, createVocabularyCsvFilename } = require('../app/utils/vocabularyCsv.ts');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'pages/api/getCollections.ts'), 'utf8');
const query = JSON.parse(fs.readFileSync(path.join(root, 'dbConfig.json'), 'utf8')).queries.collectionConcepts;
const binding = value => ({ value });

async function request({ vocabulary = 'materialDescription', method = 'GET', rows = [], failure = false, configured = true } = {}) {
  const calls = [];
  const context = {
    exports: {},
    console: { error() {} },
    process: { env: configured ? { GRAPHDB_BASE_URL: 'https://example.test', MATERIALDESCRIPTION_REPO_ID: 'material' } : {} },
    require(name) {
      if (name === '@/app/data/vocabularies') return require('../app/data/vocabularies.ts');
      if (name !== '@/app/lib') return require(name);
      return {
        GraphDBClient: class {},
        QueryExecutor: class {
          constructor(client, repository) { this.repository = repository; }
          async executeSparqlQuery(sparql) {
            calls.push({ repository: this.repository, sparql });
            if (failure) throw new Error('GraphDB unavailable');
            return rows;
          }
        },
        getQueryConfig() { return { queryCollections: query }; },
      };
    },
  };
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText, context);
  let status, body;
  const res = { status(code) { status = code; return this; }, json(value) { body = JSON.parse(JSON.stringify(value)); } };
  await context.exports.default({ method, query: { vocabulary } }, res);
  return { status, body, calls };
}

test('groups collection members once, merges available translations and retains empty collections', async () => {
  const color = 'https://example.test/materialDescription/CollectionColor';
  const empty = 'https://example.test/materialDescription/Empty';
  const red = 'https://example.test/materialDescription/Red';
  const blue = 'https://example.test/materialDescription/Blue';
  const collection = { collection: binding(color), collectionName: binding('CollectionColor') };
  const result = await request({ rows: [
    { ...collection, concept: binding(red), en: binding('Red'), de: binding('Rot') },
    { ...collection, concept: binding(red), en: binding('Red'), fr: binding('Rouge') },
    { ...collection, concept: binding(blue), en: binding('Blue') },
    { collection: binding(empty), collectionName: binding('Empty') },
  ] });
  assert.equal(result.status, 200);
  assert.deepEqual(result.calls, [{ repository: 'material', sparql: query }]);
  assert.deepEqual(result.body, [
    { uri: color, label: 'CollectionColor', conceptLabels: { [red]: { en: 'Red', de: 'Rot', fr: 'Rouge' }, [blue]: { en: 'Blue' } } },
    { uri: empty, label: 'Empty', conceptLabels: {} },
  ]);
  const selected = result.body[0];
  const concepts = mapVocabularyConcepts(Object.fromEntries(Object.entries(selected.conceptLabels).map(([uri, labels]) => [uri, labels.en])), 'materialDescription').concepts;
  const displayed = groupConcepts(concepts).flatMap(([, entries]) => entries);
  assert.deepEqual(displayed.map(concept => concept.label), ['Blue', 'Red']);
  assert.equal(createVocabularyCsvFilename('Material Description', { view: 'collection', collectionName: selected.label }), 'materialdescription_collectioncolor.csv');
  assert.equal(createVocabularyCsv(displayed, selected.conceptLabels), '\uFEFFconcept URI,concept DE,concept FR,concept IT,concept EN\r\n' + blue + ',,,,Blue\r\n' + red + ',Rot,Rouge,,Red\r\n');
});

test('returns an empty selector for a vocabulary without collections', async () => {
  assert.deepEqual((await request()).body, []);
});

test('rejects unknown or repeated vocabulary parameters and non-GET methods before querying', async () => {
  for (const options of [{ vocabulary: '../materialDescription' }, { vocabulary: ['materialDescription'] }, { method: 'POST' }]) {
    const result = await request(options);
    assert.equal(result.status, options.method ? 405 : 400);
    assert.deepEqual(result.calls, []);
  }
});

test('a missing repository or failed query returns an error, not an empty successful result', async () => {
  assert.equal((await request({ configured: false })).status, 500);
  assert.equal((await request({ failure: true })).status, 500);
});
