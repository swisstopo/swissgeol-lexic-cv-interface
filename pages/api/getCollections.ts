import type { NextApiRequest, NextApiResponse } from 'next';
import { vocabularyIds } from '@/app/data/vocabularies';
import { GraphDBClient, QueryExecutor, getQueryConfig } from '@/app/lib';
import type { VocabularyCollection } from '@/app/models/vocabularyConcepts';

type Binding = { value: string };
type CollectionRow = {
    collection: Binding;
    collectionName: Binding;
    concept?: Binding;
    de?: Binding;
    fr?: Binding;
    it?: Binding;
    en?: Binding;
};

/**
 * Runs the configured collections query in the selected vocabulary's repository.
 * Groups member labels by collection for the selector and CSV; SPARQL handles membership traversal.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { vocabulary } = req.query;
    if (typeof vocabulary !== 'string' || !vocabularyIds.some(id => id === vocabulary)) {
        return res.status(400).json({ error: 'Unsupported vocabulary' });
    }
    const url = process.env.GRAPHDB_BASE_URL;
    const repositoryId = process.env[`${vocabulary.toUpperCase()}_REPO_ID`];
    if (!url || !repositoryId) {
        return res.status(500).json({ error: 'GraphDB repository is not configured' });
    }

    try {
        const username = process.env.GRAPHDB_USERNAME || '';
        const password = process.env.GRAPHDB_PASSWORD || '';
        const client = new GraphDBClient(url, username, password);
        const executor = new QueryExecutor(client, repositoryId, url, username, password, `${url}/repositories/${repositoryId}`);
        const rows: CollectionRow[] = await executor.executeSparqlQuery(getQueryConfig(vocabulary).queryCollections);
        const collections = new Map<string, VocabularyCollection>();

        // Empty collections have no concept binding; repeated concepts share one label entry.
        for (const row of rows) {
            const uri = row.collection.value;
            let collection = collections.get(uri);
            if (!collection) {
                collection = { uri, label: row.collectionName.value, conceptLabels: Object.create(null) };
                collections.set(uri, collection);
            }
            if (row.concept) {
                const labels = collection.conceptLabels[row.concept.value] ??= {};
                for (const language of ['de', 'fr', 'it', 'en'] as const) {
                    if (row[language]) labels[language] = row[language].value;
                }
            }
        }
        return res.status(200).json([...collections.values()]);
    } catch (error) {
        console.error('Error fetching collections:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}
