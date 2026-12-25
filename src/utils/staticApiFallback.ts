import { GHT_NT_BOOKS } from '../data/ghtNewTestament';
import { assetUrl, IS_STATIC_PAGES_BUILD } from './assetUrl';
import {
  type CompactGreekToken,
  loadGhtBook,
  loadGhtGreekBook,
} from './scriptureRefs';

export interface StaticArticleSearchMatch {
  id: string;
  snippet: string;
  matchCount: number;
}

export interface StaticGhtSearchMatch {
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  reference: string;
  ght: string;
  web: string;
  greek?: string;
  greekTokens?: CompactGreekToken[];
}

export interface StaticEssayCrossRefItem {
  id: string;
  title: string;
  query: string;
  snippet: string;
}

export interface StaticRelatedEssayItem {
  id: string;
  sharedRefs: string[];
}

export interface StaticScriptureBookSummary {
  bookId: string;
  name: string;
  shortName: string;
  testament: 'OT' | 'NT';
  essayCount: number;
  citationCount: number;
}

export interface StaticScriptureIndexSummaryPayload {
  ok: boolean;
  totalBooksCited: number;
  totalEssayLinks: number;
  totalCitations: number;
  books: StaticScriptureBookSummary[];
}

export interface StaticScriptureBookEssayMatch {
  id: string;
  title: string;
  refs: string[];
  refCount: number;
  firstQuery: string;
  snippet: string;
}

export interface StaticScriptureBookDetailPayload {
  ok: boolean;
  book: StaticScriptureBookSummary;
  essays: StaticScriptureBookEssayMatch[];
}

export interface StaticConcordancePayload {
  ok: boolean;
  code: string;
  totalOccurrences: number;
  totalVerses: number;
  bookFilter: string | null;
  filteredTotal: number;
  shown: number;
  bookBreakdown: {
    bookId: string;
    bookName: string;
    verseCount: number;
    tokenCount: number;
  }[];
  greekForms: { form: string; count: number }[];
  essays: StaticEssayCrossRefItem[];
  occurrences: {
    bookId: string;
    bookName: string;
    chapter: number;
    verse: number;
    reference: string;
    ght: string;
    web: string;
    greek: string;
    greekTokens: CompactGreekToken[];
    matchedIndices: number[];
  }[];
}

// Track if /api/* returned 404 once (e.g. static host without VITE_STATIC_PAGES flag)
let apiUnavailableDetected = IS_STATIC_PAGES_BUILD;

function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

function findNormalizedPositionInPlainText(plainText: string, needleNorm: string): number {
  if (!needleNorm) return -1;
  let normBuf = '';
  const origIdx: number[] = [];
  for (let i = 0; i < plainText.length; ) {
    const cp = plainText.codePointAt(i);
    if (cp === undefined) break;
    const ch = String.fromCodePoint(cp);
    const normCh = normalizeForSearch(ch);
    if (normCh) {
      for (let k = 0; k < normCh.length; k++) {
        normBuf += normCh[k];
        origIdx.push(i);
      }
    }
    i += ch.length;
  }
  const pos = normBuf.indexOf(needleNorm);
  return pos !== -1 ? (origIdx[pos] ?? -1) : -1;
}

async function fetchJsonSafe<T>(
  url: string,
  signal?: AbortSignal,
): Promise<{ ok: true; status: number; data: T } | { ok: false; status: number }> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('json')) {
      // Static hosts sometimes return index.html (200 OK) for unknown /api/* routes
      return { ok: false, status: 404 };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return { ok: false, status: 0 };
  }
}

// ---------------------------------------------------------------------------
// 1. Scripture Index of Essays (66 books)
// ---------------------------------------------------------------------------
export async function fetchScriptureIndexSummary(
  signal?: AbortSignal,
): Promise<StaticScriptureIndexSummaryPayload> {
  if (!apiUnavailableDetected) {
    const live = await fetchJsonSafe<StaticScriptureIndexSummaryPayload>('/api/scripture-index', signal);
    if (live.ok && live.data?.ok && Array.isArray(live.data.books)) {
      return live.data;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const fallback = await fetchJsonSafe<StaticScriptureIndexSummaryPayload>(
    assetUrl('/static-api/scripture-index.json'),
    signal,
  );
  if (fallback.ok && fallback.data?.ok && Array.isArray(fallback.data.books)) {
    return fallback.data;
  }
  throw new Error('Unable to load the Scripture index.');
}

export async function fetchScriptureIndexBook(
  bookId: string,
  signal?: AbortSignal,
): Promise<StaticScriptureBookDetailPayload> {
  const safeId = bookId.toUpperCase();
  if (!apiUnavailableDetected) {
    const live = await fetchJsonSafe<StaticScriptureBookDetailPayload>(
      `/api/scripture-index/${encodeURIComponent(safeId)}`,
      signal,
    );
    if (live.ok && live.data?.ok && live.data.book) {
      return live.data;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const fallback = await fetchJsonSafe<StaticScriptureBookDetailPayload>(
    assetUrl(`/static-api/scripture-index/${encodeURIComponent(safeId)}.json`),
    signal,
  );
  if (fallback.ok && fallback.data?.ok && fallback.data.book) {
    return fallback.data;
  }
  throw new Error(`Unable to load citations for ${safeId}.`);
}

// ---------------------------------------------------------------------------
// 2. Related Essays
// ---------------------------------------------------------------------------
let relatedEssaysMapPromise: Promise<Record<string, StaticRelatedEssayItem[]>> | null = null;

function loadStaticRelatedMap(): Promise<Record<string, StaticRelatedEssayItem[]>> {
  if (!relatedEssaysMapPromise) {
    relatedEssaysMapPromise = fetchJsonSafe<Record<string, StaticRelatedEssayItem[]>>(
      assetUrl('/static-api/related-essays.json'),
    )
      .then((res) => {
        if (!res.ok || !res.data) {
          relatedEssaysMapPromise = null;
          return {};
        }
        return res.data;
      })
      .catch(() => {
        relatedEssaysMapPromise = null;
        return {};
      });
  }
  return relatedEssaysMapPromise;
}

export async function fetchRelatedEssays(
  articleId: string,
  signal?: AbortSignal,
): Promise<StaticRelatedEssayItem[]> {
  if (!apiUnavailableDetected) {
    const live = await fetchJsonSafe<{ ok?: boolean; related?: StaticRelatedEssayItem[] }>(
      `/api/articles/${encodeURIComponent(articleId)}/related`,
      signal,
    );
    if (live.ok && live.data?.ok && Array.isArray(live.data.related)) {
      return live.data.related;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const map = await loadStaticRelatedMap();
  return Array.isArray(map[articleId]) ? map[articleId] : [];
}

// ---------------------------------------------------------------------------
// 3. GHT Chapter & Strong's Cross-References
// ---------------------------------------------------------------------------
const staticChapterBookCache = new Map<
  string,
  Promise<Record<string, Record<string, StaticEssayCrossRefItem[]>>>
>();

function loadStaticChapterCrossRefsForBook(
  bookId: string,
): Promise<Record<string, Record<string, StaticEssayCrossRefItem[]>>> {
  const safeId = bookId.toUpperCase();
  let pending = staticChapterBookCache.get(safeId);
  if (!pending) {
    pending = fetchJsonSafe<Record<string, Record<string, StaticEssayCrossRefItem[]>>>(
      assetUrl(`/static-api/chapter-crossrefs/${encodeURIComponent(safeId)}.json`),
    )
      .then((res) => {
        if (!res.ok || !res.data) {
          staticChapterBookCache.delete(safeId);
          return {};
        }
        return res.data;
      })
      .catch(() => {
        staticChapterBookCache.delete(safeId);
        return {};
      });
    staticChapterBookCache.set(safeId, pending);
  }
  return pending;
}

export async function fetchChapterCrossRefs(
  bookId: string,
  chapter: number,
  signal?: AbortSignal,
): Promise<Record<string, StaticEssayCrossRefItem[]>> {
  if (!apiUnavailableDetected) {
    const live = await fetchJsonSafe<{
      ok?: boolean;
      verses?: Record<string, StaticEssayCrossRefItem[]>;
    }>(
      `/api/ght/crossrefs/chapter?book=${encodeURIComponent(bookId)}&chapter=${encodeURIComponent(String(chapter))}`,
      signal,
    );
    if (live.ok && live.data?.ok && live.data.verses) {
      return live.data.verses;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const bookChapters = await loadStaticChapterCrossRefsForBook(bookId);
  return bookChapters[String(chapter)] ?? {};
}

let strongsCrossRefsMapPromise: Promise<Record<string, StaticEssayCrossRefItem[]>> | null = null;

function loadStaticStrongsCrossRefs(): Promise<Record<string, StaticEssayCrossRefItem[]>> {
  if (!strongsCrossRefsMapPromise) {
    strongsCrossRefsMapPromise = fetchJsonSafe<Record<string, StaticEssayCrossRefItem[]>>(
      assetUrl('/static-api/strongs-crossrefs.json'),
    )
      .then((res) => {
        if (!res.ok || !res.data) {
          strongsCrossRefsMapPromise = null;
          return {};
        }
        return res.data;
      })
      .catch(() => {
        strongsCrossRefsMapPromise = null;
        return {};
      });
  }
  return strongsCrossRefsMapPromise;
}

export async function fetchStrongsCrossRefs(
  code: string,
  lemma: string,
  signal?: AbortSignal,
): Promise<StaticEssayCrossRefItem[]> {
  const normalizedMatch = code.trim().toUpperCase().match(/^G0*(\d{1,4})$/);
  const strongsNum = normalizedMatch ? parseInt(normalizedMatch[1], 10) : 0;
  if (!normalizedMatch || strongsNum < 1 || strongsNum > 5624) {
    return [];
  }
  const normalizedCode = `G${strongsNum}`;

  if (!apiUnavailableDetected) {
    const params = new URLSearchParams({ code: normalizedCode });
    if (lemma) params.set('lemma', lemma);
    const live = await fetchJsonSafe<{ ok?: boolean; essays?: StaticEssayCrossRefItem[] }>(
      `/api/ght/crossrefs/strongs?${params.toString()}`,
      signal,
    );
    if (live.ok && live.data?.ok && Array.isArray(live.data.essays)) {
      return live.data.essays;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const map = await loadStaticStrongsCrossRefs();
  return (map[normalizedCode] ?? []).slice(0, 12);
}

// ---------------------------------------------------------------------------
// 4. Full-Text Essay Search (101 essays / 452k+ words)
// ---------------------------------------------------------------------------
interface RawSearchDoc {
  id: string;
  title: string;
  plainText: string;
}

interface NormalizedClientSearchDoc extends RawSearchDoc {
  normTitle: string;
  normText: string;
}

let clientSearchIndexPromise: Promise<NormalizedClientSearchDoc[]> | null = null;

function loadStaticEssaySearchIndex(): Promise<NormalizedClientSearchDoc[]> {
  if (!clientSearchIndexPromise) {
    clientSearchIndexPromise = fetchJsonSafe<RawSearchDoc[]>(
      assetUrl('/static-api/search-index.json'),
    )
      .then((res) => {
        if (!res.ok || !Array.isArray(res.data)) {
          clientSearchIndexPromise = null;
          return [];
        }
        return res.data.map((doc) => ({
          ...doc,
          normTitle: normalizeForSearch(doc.title),
          normText: normalizeForSearch(doc.plainText),
        }));
      })
      .catch(() => {
        clientSearchIndexPromise = null;
        return [];
      });
  }
  return clientSearchIndexPromise;
}

export async function searchAllEssays(
  query: string,
  signal?: AbortSignal,
): Promise<StaticArticleSearchMatch[]> {
  const trimmedQ = query.trim().slice(0, 120);
  const normQuery = normalizeForSearch(trimmedQ);
  if (normQuery.length < 2) return [];

  if (!apiUnavailableDetected) {
    const live = await fetchJsonSafe<{ ok?: boolean; matches?: StaticArticleSearchMatch[] }>(
      `/api/articles/search?q=${encodeURIComponent(trimmedQ)}`,
      signal,
    );
    if (live.ok && live.data?.ok && Array.isArray(live.data.matches)) {
      return live.data.matches;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const docs = await loadStaticEssaySearchIndex();
  if (signal?.aborted) return [];

  const rawTerms = normQuery.split(/\s+/).filter((t) => t.length >= 2);
  const terms = rawTerms.length > 0 ? rawTerms : [normQuery];
  const expandedTermVariants = terms.map((term) => {
    if (/^\d{2,4}$/.test(term)) return [term, `g${term}`, `h${term}`];
    if (/^[gh]\d{1,4}$/.test(term)) return [term, term.slice(1)];
    return [term];
  });

  const scored: { id: string; snippet: string; matchCount: number; score: number }[] = [];

  for (const doc of docs) {
    let allTermsFound = true;
    let totalHits = 0;
    let firstMatchPos = -1;
    let firstMatchedVariant = '';

    for (const variants of expandedTermVariants) {
      let termMatched = false;
      let bestVariantPos = -1;
      let bestVariant = '';
      let variantHits = 0;

      for (const variant of variants) {
        const titleHas = doc.normTitle.includes(variant);
        const pos = doc.normText.indexOf(variant);
        if (titleHas || pos !== -1) {
          termMatched = true;
          if (pos !== -1 && (bestVariantPos === -1 || pos < bestVariantPos)) {
            bestVariantPos = pos;
            bestVariant = variant;
          }
          if (pos !== -1) {
            let cursor = pos;
            let count = 0;
            while (cursor !== -1 && count < 999) {
              count++;
              cursor = doc.normText.indexOf(variant, cursor + variant.length);
            }
            variantHits = Math.max(variantHits, count);
          } else if (titleHas) {
            variantHits = Math.max(variantHits, 1);
          }
        }
      }

      if (!termMatched) {
        allTermsFound = false;
        break;
      }
      totalHits += variantHits;
      if (bestVariantPos !== -1 && (firstMatchPos === -1 || bestVariantPos < firstMatchPos)) {
        firstMatchPos = bestVariantPos;
        firstMatchedVariant = bestVariant;
      }
    }

    if (!allTermsFound) continue;

    const exactPhrasePos = doc.normText.indexOf(normQuery);
    const titleExact = doc.normTitle.includes(normQuery);
    const snippetNeedle = exactPhrasePos !== -1 ? normQuery : firstMatchedVariant;

    let snippet = '';
    if (snippetNeedle) {
      const exactPlainPos = findNormalizedPositionInPlainText(doc.plainText, snippetNeedle);
      const safePos =
        exactPlainPos !== -1
          ? exactPlainPos
          : Math.min(doc.plainText.length, Math.max(0, exactPhrasePos !== -1 ? exactPhrasePos : firstMatchPos));
      const start = Math.max(0, safePos - 70);
      const end = Math.min(doc.plainText.length, safePos + snippetNeedle.length + 125);
      snippet = `${start > 0 ? '…' : ''}${doc.plainText.slice(start, end).replace(/\s+/g, ' ').trim()}${
        end < doc.plainText.length ? '…' : ''
      }`;
    } else {
      snippet = `${doc.plainText.slice(0, 185).replace(/\s+/g, ' ').trim()}…`;
    }

    const score =
      (titleExact ? 500 : 0) +
      (exactPhrasePos !== -1 ? 200 : 0) +
      Math.min(totalHits, 150) * 3;

    scored.push({
      id: doc.id,
      snippet,
      matchCount: Math.max(1, totalHits),
      score,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map(({ id, snippet, matchCount }) => ({ id, snippet, matchCount }));
}

// ---------------------------------------------------------------------------
// 5. Full 27-Book GHT Search & Strong's Concordance (Client-Side Static Fallback)
// ---------------------------------------------------------------------------
interface ClientGhtEntry {
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  reference: string;
  ght: string;
  web: string;
  greek: string;
  greekTokens?: CompactGreekToken[];
  normRef: string;
  normGht: string;
  normGhtClean: string;
  normWeb: string;
  normGreek: string;
  strongsTags: string;
}

let allGhtTextPromise: Promise<ClientGhtEntry[]> | null = null;
let allGhtWithGreekPromise: Promise<{
  entries: ClientGhtEntry[];
  strongsToVerses: Map<number, ClientGhtEntry[]>;
}> | null = null;

function buildClientGhtEntries(
  includeGreek: boolean,
): Promise<{ entries: ClientGhtEntry[]; complete: boolean }> {
  return Promise.all(
    GHT_NT_BOOKS.map(async (b) => {
      const [bookData, greekData] = await Promise.all([
        loadGhtBook(b.id).catch(() => null),
        includeGreek ? loadGhtGreekBook(b.id).catch(() => null) : Promise.resolve(null),
      ]);
      if (!bookData?.chapters) return { list: [] as ClientGhtEntry[], ok: false };
      const greekOk = !includeGreek || Boolean(greekData?.chapters);

      const list: ClientGhtEntry[] = [];
      const chapterNums = Object.keys(bookData.chapters)
        .map((n) => parseInt(n, 10))
        .filter((n) => Number.isFinite(n))
        .sort((a, bNum) => a - bNum);

      for (const ch of chapterNums) {
        const verses = bookData.chapters[String(ch)] || [];
        const greekChapter = greekData?.chapters?.[String(ch)];
        for (const item of verses) {
          const reference = `${bookData.name} ${ch}:${item.v}`;
          const ght = typeof item.ght === 'string' ? item.ght : '';
          const web = typeof item.web === 'string' ? item.web : '';
          const gEntry = greekChapter?.[String(item.v)];
          const greek = gEntry?.g || '';
          const greekTokens = gEntry?.t;
          const normGht = normalizeForSearch(ght);
          const normGhtClean = normGht
            .replace(/\b(?:of|to)\{/g, ' ')
            .replace(/[{}\[\]\/_-]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          const strongsNums = greekTokens
            ? Array.from(new Set(greekTokens.map((t) => t[1]).filter((n) => n > 0)))
            : [];
          const strongsTags =
            strongsNums.length > 0 ? ` ${strongsNums.map((n) => `g${n}`).join(' ')} ` : '';

          list.push({
            bookId: bookData.bookId,
            bookName: bookData.name,
            chapter: ch,
            verse: item.v,
            reference,
            ght,
            web,
            greek,
            greekTokens,
            normRef: normalizeForSearch(reference),
            normGht,
            normGhtClean,
            normWeb: normalizeForSearch(web),
            normGreek: greek ? normalizeForSearch(greek) : '',
            strongsTags,
          });
        }
      }
      return { list, ok: greekOk };
    }),
  ).then((chunks) => ({
    entries: chunks.flatMap((c) => c.list),
    complete: chunks.every((c) => c.ok),
  }));
}

function loadAllClientGhtText(): Promise<ClientGhtEntry[]> {
  if (allGhtWithGreekPromise) {
    return allGhtWithGreekPromise.then((res) => res.entries);
  }
  if (!allGhtTextPromise) {
    allGhtTextPromise = buildClientGhtEntries(false)
      .then(({ entries, complete }) => {
        if (!complete) {
          allGhtTextPromise = null;
        }
        return entries;
      })
      .catch(() => {
        allGhtTextPromise = null;
        return [];
      });
  }
  return allGhtTextPromise;
}

function loadAllClientGhtWithGreek(): Promise<{
  entries: ClientGhtEntry[];
  strongsToVerses: Map<number, ClientGhtEntry[]>;
}> {
  if (!allGhtWithGreekPromise) {
    allGhtWithGreekPromise = buildClientGhtEntries(true)
      .then(({ entries, complete }) => {
        if (!complete) {
          allGhtWithGreekPromise = null;
        }
        const strongsToVerses = new Map<number, ClientGhtEntry[]>();
        for (const entry of entries) {
          if (!entry.greekTokens) continue;
          const uniqueNums = new Set(entry.greekTokens.map((t) => t[1]).filter((n) => n > 0));
          for (const sNum of uniqueNums) {
            let bucket = strongsToVerses.get(sNum);
            if (!bucket) {
              bucket = [];
              strongsToVerses.set(sNum, bucket);
            }
            bucket.push(entry);
          }
        }
        return { entries, strongsToVerses };
      })
      .catch(() => {
        allGhtWithGreekPromise = null;
        return { entries: [], strongsToVerses: new Map<number, ClientGhtEntry[]>() };
      });
  }
  return allGhtWithGreekPromise;
}

export async function searchAllGhtVerses(
  query: string,
  limit = 60,
  signal?: AbortSignal,
): Promise<{ total: number; matches: StaticGhtSearchMatch[] }> {
  const trimmedQ = query.trim().slice(0, 120);
  const normQuery = normalizeForSearch(trimmedQ);
  if (normQuery.length < 2) return { total: 0, matches: [] };

  if (!apiUnavailableDetected) {
    const live = await fetchJsonSafe<{
      ok?: boolean;
      total?: number;
      matches?: StaticGhtSearchMatch[];
    }>(`/api/ght/search?q=${encodeURIComponent(trimmedQ)}&limit=${limit}`, signal);
    if (live.ok && live.data?.ok && Array.isArray(live.data.matches)) {
      return {
        total: typeof live.data.total === 'number' ? live.data.total : live.data.matches.length,
        matches: live.data.matches,
      };
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const hasExplicitStrongsPrefix = /^(?:strong'?s?\s+|g)/i.test(normQuery);
  const strongsClean = normQuery.replace(/^strong'?s?\s*/i, '').trim();
  const strongsMatch = strongsClean.match(/^g?0*(\d{1,4})$/i);
  const parsedStrongsNum = strongsMatch ? parseInt(strongsMatch[1], 10) : 0;
  const strongsNeedle =
    parsedStrongsNum >= 1 && parsedStrongsNum <= 5624 ? ` g${parsedStrongsNum} ` : null;
  const needsGreek =
    Boolean(strongsNeedle) ||
    /[\u0370-\u03FF\u1F00-\u1FFF]/.test(trimmedQ) ||
    /\bg0*\d{1,4}\b/i.test(normQuery);

  let entries: ClientGhtEntry[];
  let strongsToVerses: Map<number, ClientGhtEntry[]> | null = null;
  if (needsGreek) {
    const loaded = await loadAllClientGhtWithGreek();
    entries = loaded.entries;
    strongsToVerses = loaded.strongsToVerses;
  } else {
    entries = await loadAllClientGhtText();
  }
  if (signal?.aborted) return { total: 0, matches: [] };

  const terms = normQuery
    .replace(/[-_]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const activeTerms = terms.length > 0 ? terms : [normQuery];

  const scored: { entry: ClientGhtEntry; score: number }[] = [];

  if (strongsNeedle && hasExplicitStrongsPrefix && strongsToVerses) {
    for (const entry of strongsToVerses.get(parsedStrongsNum) ?? []) {
      scored.push({ entry, score: 250 });
    }
  } else {
    for (const entry of entries) {
      if (strongsNeedle && !hasExplicitStrongsPrefix) {
        const strongsHit = entry.strongsTags.includes(strongsNeedle);
        const textHit =
          entry.normGhtClean.includes(strongsClean) || entry.normWeb.includes(strongsClean);
        if (!strongsHit && !textHit) continue;
        scored.push({ entry, score: (textHit ? 260 : 0) + (strongsHit ? 220 : 0) });
        continue;
      }

      let matchedAll = true;
      for (const term of activeTerms) {
        const termStrongs = term.match(/^g0*(\d{1,4})$/i);
        const termStrongsNum = termStrongs ? parseInt(termStrongs[1], 10) : 0;
        const termStrongsNeedle =
          termStrongsNum >= 1 && termStrongsNum <= 5624 ? ` g${termStrongsNum} ` : null;
        if (
          !entry.normGht.includes(term) &&
          !entry.normGhtClean.includes(term) &&
          !entry.normWeb.includes(term) &&
          !entry.normRef.includes(term) &&
          !entry.normGreek.includes(term) &&
          !(termStrongsNeedle && entry.strongsTags.includes(termStrongsNeedle))
        ) {
          matchedAll = false;
          break;
        }
      }
      if (!matchedAll) continue;

      let score = 10;
      if (entry.normRef.includes(normQuery)) score += 300;
      if (entry.normGreek && entry.normGreek.includes(normQuery)) score += 180;
      if (entry.normGhtClean.includes(normQuery) || entry.normGht.includes(normQuery)) score += 120;
      if (entry.normWeb.includes(normQuery)) score += 90;
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const sliced = scored.slice(0, limit);
  return {
    total: scored.length,
    matches: sliced.map(({ entry }) => ({
      bookId: entry.bookId,
      bookName: entry.bookName,
      chapter: entry.chapter,
      verse: entry.verse,
      reference: entry.reference,
      ght: entry.ght,
      web: entry.web,
      greek: entry.greek || undefined,
      greekTokens: entry.greekTokens,
    })),
  };
}

export async function fetchStrongsConcordance(
  code: string,
  lemma: string,
  bookFilter: string,
  limit = 180,
  signal?: AbortSignal,
): Promise<StaticConcordancePayload> {
  const normalizedCode = code.toUpperCase();
  if (!apiUnavailableDetected) {
    const params = new URLSearchParams({ code: normalizedCode, limit: String(limit) });
    if (lemma) params.set('lemma', lemma);
    if (bookFilter && bookFilter !== 'ALL') params.set('book', bookFilter);

    const live = await fetchJsonSafe<StaticConcordancePayload>(
      `/api/ght/concordance/strongs?${params.toString()}`,
      signal,
    );
    if (live.ok && live.data?.ok) {
      return live.data;
    }
    if (live.status === 404) apiUnavailableDetected = true;
  }

  const m = normalizedCode.match(/^G0*(\d{1,4})$/);
  const strongsNum = m ? parseInt(m[1], 10) : 0;
  if (!strongsNum || strongsNum < 1 || strongsNum > 5624) {
    throw new Error('Invalid Strong’s Greek code.');
  }

  const [{ strongsToVerses }, strongsCrossRefs] = await Promise.all([
    loadAllClientGhtWithGreek(),
    loadStaticStrongsCrossRefs(),
  ]);

  let totalOccurrences = 0;
  let totalVerses = 0;
  let filteredTotal = 0;
  const bookCountsMap = new Map<
    string,
    { bookId: string; bookName: string; verseCount: number; tokenCount: number }
  >();
  const formCounts = new Map<string, number>();
  const occurrences: StaticConcordancePayload['occurrences'] = [];

  const activeBook = bookFilter && bookFilter !== 'ALL' ? bookFilter.toUpperCase() : '';
  const matchingVerses = strongsToVerses.get(strongsNum) ?? [];

  for (const entry of matchingVerses) {
    const tokens = entry.greekTokens ?? [];
    const matchedIndices: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i][1] === strongsNum) {
        matchedIndices.push(i);
        const form = tokens[i][0];
        formCounts.set(form, (formCounts.get(form) ?? 0) + 1);
      }
    }
    if (matchedIndices.length === 0) continue;

    totalVerses++;
    totalOccurrences += matchedIndices.length;

    let bookStat = bookCountsMap.get(entry.bookId);
    if (!bookStat) {
      bookStat = {
        bookId: entry.bookId,
        bookName: entry.bookName,
        verseCount: 0,
        tokenCount: 0,
      };
      bookCountsMap.set(entry.bookId, bookStat);
    }
    bookStat.verseCount++;
    bookStat.tokenCount += matchedIndices.length;

    if (activeBook && entry.bookId !== activeBook) continue;
    filteredTotal++;

    if (occurrences.length < limit) {
      occurrences.push({
        bookId: entry.bookId,
        bookName: entry.bookName,
        chapter: entry.chapter,
        verse: entry.verse,
        reference: entry.reference,
        ght: entry.ght,
        web: entry.web,
        greek: entry.greek,
        greekTokens: tokens,
        matchedIndices,
      });
    }
  }

  const greekForms = Array.from(formCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([form, count]) => ({ form, count }));

  return {
    ok: true,
    code: `G${strongsNum}`,
    totalOccurrences,
    totalVerses,
    bookFilter: activeBook || null,
    filteredTotal,
    shown: occurrences.length,
    bookBreakdown: Array.from(bookCountsMap.values()),
    greekForms,
    essays: strongsCrossRefs[`G${strongsNum}`] ?? [],
    occurrences,
  };
}
