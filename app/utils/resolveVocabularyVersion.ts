import { fetchLatestReleaseLine } from '@/app/utils/githubRelease';

/**
 * Returns the release name, falling back to the repository's releases URL
 * when GitHub provides no name. If the repository configuration cannot be
 * loaded, the overview displays an unavailable message for this vocabulary.
 */
export async function resolveVocabularyVersion(vocabulary: 'Chronostratigraphy' | 'TectonicUnits' | 'TectonicStructures' | 'Lithostratigraphy' | 'Lithology' | 'ls_correlations' | 'materialDescription'): Promise<string> {
  try {
    const cfgRes = await fetch(`/api/githubRepo?vocabulary=${encodeURIComponent(vocabulary)}`);
    if (!cfgRes.ok) {
      return `Release: data non presente - ${vocabulary}`;
    }
    const cfg = await cfgRes.json();
    const line = await fetchLatestReleaseLine({ owner: cfg.owner, repo: cfg.repoSlug });
    return line ?? cfg.releasesHtmlUrl;
  } catch {
    return `Release: data non presente - ${vocabulary}`;
  }
}
