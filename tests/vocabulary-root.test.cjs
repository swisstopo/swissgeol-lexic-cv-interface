const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

test('search skips only the configured vocabulary root without warning', async () => {
  const root = path.resolve(__dirname, '..');
  const vocabulary = 'Chronostratigraphy';
  const uri = 'https://example.test/Chronostratigraphy';
  const term = uri + '/Phanerozoic';
  const unknown = 'https://example.test/Unknown';
  const foreign = 'https://other.test/Chronostratigraphy';
  const warnings = [];
  const context = {
    exports: {},
    console: { log: (message, subject) => warnings.push(subject) },
    process: { cwd: () => root, env: {
      GRAPHDB_BASE_URL: 'https://graphdb.test',
      CHRONOSTRATIGRAPHY_REPO_ID: 'chrono',
      VOCABULARY_PREFIX_URL: 'https://example.test/',
    } },
    require(name) {
      if (name !== '@/app/lib') return require(name);
      return {
        GraphDBClient: class { async getRepositoryIds() { return ['chrono']; } },
        getQueryConfig: () => ({ queryLabelOfAllConcept: 'labels' }),
        QueryExecutor: class {
          async executeSparqlQuery() {
            return [uri, term, unknown, foreign].map(value => ({
              subject: { value }, label: { value: value.split('/').pop() },
            }));
          }
        },
      };
    },
  };
  const source = fs.readFileSync(path.join(root, 'pages/api/getAllConceptMap.tsx'), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText, context);

  let status, body;
  await context.exports.default({ method: 'GET', query: { vocabulary } }, {
    status(code) { status = code; return this; },
    json(value) { body = JSON.parse(JSON.stringify(value)); },
  });
  assert.equal(status, 200);
  assert.deepEqual(body, { allConceptMap: { [term]: 'Phanerozoic' } });
  assert.deepEqual(warnings, [unknown, foreign]);
});
