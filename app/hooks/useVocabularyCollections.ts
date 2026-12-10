import { useEffect, useMemo, useState } from 'react';
import type { VocabularyCollection } from '../models/vocabularyConcepts';
import { compareLabels, mapVocabularyConcepts } from '../utils/vocabularyConcepts';

interface CollectionState {
  options: VocabularyCollection[];
  selected: VocabularyCollection | null;
  loading: boolean;
  error: string;
}

const EMPTY: CollectionState = { options: [], selected: null, loading: false, error: '' };

/**
 * Loads collections and member labels when the collection filter opens.
 * Selects the first collection alphabetically; selection and CSV reuse the loaded data.
 */
export function useVocabularyCollections(vocabulary: string, enabled: boolean) {
  const [state, setState] = useState<CollectionState>(EMPTY);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState(EMPTY);
      return;
    }
    const controller = new AbortController();
    setState({ ...EMPTY, loading: true });
    fetch(`/api/getCollections?vocabulary=${encodeURIComponent(vocabulary)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Could not load collections.');
        const options: VocabularyCollection[] = await response.json();
        if (!controller.signal.aborted) {
          options.sort(compareLabels);
          setState({ ...EMPTY, options, selected: options[0] ?? null });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ ...EMPTY, error: 'Could not load collections. Please try again.' });
        }
      });
    return () => controller.abort();
  }, [vocabulary, enabled, attempt]);

  const concepts = useMemo(() => {
    const labels = Object.fromEntries(Object.entries(state.selected?.conceptLabels ?? {})
      .map(([uri, labels]) => [uri, labels.en || uri]));
    return mapVocabularyConcepts(labels, vocabulary).concepts;
  }, [state.selected, vocabulary]);

  return {
    ...state,
    concepts,
    select: (selected: VocabularyCollection | null) => setState(value => ({ ...value, selected })),
    retry: () => setAttempt(value => value + 1),
  };
}
