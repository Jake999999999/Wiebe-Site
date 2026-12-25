import type { VerbatimArticleDocument } from '../types/verbatimArticle';
import { assetUrl } from './assetUrl';

// Shared in-memory cache so re-opening or exporting any verbatim essay is instant (0ms)
const articleDocCache = new Map<string, VerbatimArticleDocument>();
const inFlightArticleFetches = new Map<string, Promise<VerbatimArticleDocument>>();

export function getCachedVerbatimArticle(articleId: string): VerbatimArticleDocument | undefined {
  return articleDocCache.get(articleId);
}

export async function loadVerbatimArticle(articleId: string): Promise<VerbatimArticleDocument> {
  const cached = articleDocCache.get(articleId);
  if (cached) return cached;

  const existing = inFlightArticleFetches.get(articleId);
  if (existing) return existing;

  const promise = fetch(assetUrl(`/articles/${encodeURIComponent(articleId)}.json`), {
    headers: { Accept: 'application/json' },
  })
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Unable to load archived article (${res.status}).`);
      }
      return res.json() as Promise<VerbatimArticleDocument>;
    })
    .then((doc) => {
      articleDocCache.set(articleId, doc);
      inFlightArticleFetches.delete(articleId);
      return doc;
    })
    .catch((err) => {
      inFlightArticleFetches.delete(articleId);
      throw err;
    });

  inFlightArticleFetches.set(articleId, promise);
  return promise;
}
