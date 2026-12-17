import type { NextApiRequest, NextApiResponse } from 'next';
import { vocabularyIds } from '@/app/data/vocabularies';
import { GraphDBClient, QueryExecutor, getQueryConfig } from '@/app/lib';

/**
 * GET accepts a vocabulary ID and a local term name. The skos:narrower+
 * query returns descendant URIs at any depth. The overview adds the
 * selected term and resolves display labels from its existing data.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { vocabulary, term } = req.query;
    if (typeof vocabulary !== 'string' || !vocabularyIds.some(id => id === vocabulary)) {
        return res.status(400).json({ error: 'Unsupported vocabulary' });
    }
    if (typeof term !== 'string' || !/^[a-zA-Z0-9._-]{1,100}$/.test(term)) {
        return res.status(400).json({ error: 'Invalid term parameter' });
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
        // Leading dots or hyphens and trailing dots must be escaped in a SPARQL prefixed name.
        const termName = term.replace(/^[-.]|\.$/g, '\\$&');
        const query = getQueryConfig(vocabulary).queryRecursiveNarrowers.replace('${term}', termName);
        const rows: { concept: { value: string } }[] = await executor.executeSparqlQuery(query);
        return res.status(200).json(rows.map(({ concept }) => concept.value));
    } catch (error) {
        console.error('Error fetching recursive narrowers:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}
