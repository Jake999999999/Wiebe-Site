import {
  BUILTIN_GHT_VERSES,
  GHT_NT_BOOKS,
  type GhtInterlinearToken,
  type GhtVerse,
} from '../data/ghtNewTestament';
import {
  getCompactGlossForStrongs,
  loadFullStrongsGreekDictionary,
} from '../data/strongsLexicon';
import { assetUrl } from './assetUrl';
import { decodeRobinsonParsing, transliterateGreek } from './greekMorphology';

export interface LoadedGhtBookChapterVerse {
  v: number;
  ght: string;
  web: string;
}

export interface LoadedGhtBookPayload {
  bookId: string;
  name: string;
  chapterCount: number;
  verseCount: number;
  chapters: Record<string, LoadedGhtBookChapterVerse[]>;
}

/** Compact tuple: [polytonicGreekWord, strongsNumber, robinsonParsingCode] */
export type CompactGreekToken = [string, number, string];

export interface LoadedGreekVerseData {
  g: string;
  t: CompactGreekToken[];
}

export interface LoadedGhtGreekBookPayload {
  bookId: string;
  verseCount: number;
  tokenCount: number;
  chapters: Record<string, Record<string, LoadedGreekVerseData>>;
}

export interface ParsedScriptureRef {
  raw: string;
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  start: number;
  end: number;
}

// Fast lookup map for deep Koine Greek interlinear overlays keyed by `${bookId}:${chapter}:${verse}`
export const BUILTIN_BY_CV = new Map<string, GhtVerse>();
for (const v of BUILTIN_GHT_VERSES) {
  BUILTIN_BY_CV.set(`${v.bookId}:${v.chapter}:${v.verse}`, v);
}

// Shared in-memory cache of fetched /ght/<BOOK_ID>.json payloads across the entire app
export const GHT_BOOK_CACHE = new Map<string, LoadedGhtBookPayload>();
const IN_FLIGHT_BOOK_FETCHES = new Map<string, Promise<LoadedGhtBookPayload>>();

// Shared in-memory cache of fetched /ght-greek/<BOOK_ID>.json payloads (all 27 Byzantine NT books)
export const GHT_GREEK_BOOK_CACHE = new Map<string, LoadedGhtGreekBookPayload>();
const IN_FLIGHT_GREEK_FETCHES = new Map<string, Promise<LoadedGhtGreekBookPayload>>();

export async function loadGhtBook(bookId: string): Promise<LoadedGhtBookPayload> {
  const safeId = bookId.toUpperCase();
  const cached = GHT_BOOK_CACHE.get(safeId);
  if (cached) return cached;

  const existing = IN_FLIGHT_BOOK_FETCHES.get(safeId);
  if (existing) return existing;

  const promise = fetch(assetUrl(`/ght/${encodeURIComponent(safeId)}.json`), {
    headers: { Accept: 'application/json' },
  })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<LoadedGhtBookPayload>;
    })
    .then((data) => {
      GHT_BOOK_CACHE.set(safeId, data);
      IN_FLIGHT_BOOK_FETCHES.delete(safeId);
      return data;
    })
    .catch((err) => {
      IN_FLIGHT_BOOK_FETCHES.delete(safeId);
      throw err;
    });

  IN_FLIGHT_BOOK_FETCHES.set(safeId, promise);
  return promise;
}

export async function loadGhtGreekBook(bookId: string): Promise<LoadedGhtGreekBookPayload> {
  const safeId = bookId.toUpperCase();
  const cached = GHT_GREEK_BOOK_CACHE.get(safeId);
  if (cached) return cached;

  const existing = IN_FLIGHT_GREEK_FETCHES.get(safeId);
  if (existing) return existing;

  const promise = fetch(assetUrl(`/ght-greek/${encodeURIComponent(safeId)}.json`), {
    headers: { Accept: 'application/json' },
  })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<LoadedGhtGreekBookPayload>;
    })
    .then((data) => {
      GHT_GREEK_BOOK_CACHE.set(safeId, data);
      IN_FLIGHT_GREEK_FETCHES.delete(safeId);
      return data;
    })
    .catch((err) => {
      IN_FLIGHT_GREEK_FETCHES.delete(safeId);
      throw err;
    });

  IN_FLIGHT_GREEK_FETCHES.set(safeId, promise);
  return promise;
}

/**
 * Hydrate compact Byzantine Greek tokens [word, strongsNum, robinsonCode] into rich GhtInterlinearToken[]
 * using the loaded Strong's lexicon and Robinson morphology decoder.
 */
export function buildInterlinearTokensFromGreek(
  rawTokens: CompactGreekToken[],
): GhtInterlinearToken[] {
  return rawTokens.map(([greek, strongsNum, parsingCode]) => {
    const strongs = strongsNum > 0 ? `G${strongsNum}` : '';
    const { gloss, regEng } = strongs ? getCompactGlossForStrongs(strongs) : { gloss: '', regEng: '' };
    const decoded = decodeRobinsonParsing(parsingCode);
    return {
      greek,
      transliteration: transliterateGreek(greek),
      strongs: strongs || '—',
      english: gloss || transliterateGreek(greek),
      standardEnglish: regEng || undefined,
      parsing: decoded.short || parsingCode,
      note: decoded.full ? `Grammar: ${decoded.full}${parsingCode ? ` (${parsingCode})` : ''}.` : '',
      variant: undefined,
    };
  });
}

export function buildGhtVerseFromRaw(
  bookId: string,
  bookName: string,
  chapter: number,
  item: LoadedGhtBookChapterVerse,
  greekData?: LoadedGreekVerseData | null,
): GhtVerse {
  const key = `${bookId}:${chapter}:${item.v}`;
  const richOverlay = BUILTIN_BY_CV.get(key);
  if (richOverlay) {
    return {
      ...richOverlay,
      ghtRendering: item.ght || richOverlay.ghtRendering,
      standardEnglish: richOverlay.standardEnglish || item.web || undefined,
    };
  }

  if (greekData && greekData.t.length > 0) {
    return {
      id: `${bookId.toLowerCase()}-${chapter}-${item.v}`,
      bookId,
      chapter,
      verse: item.v,
      reference: `${bookName} ${chapter}:${item.v}`,
      topic: `${bookName} · Chapter ${chapter}`,
      ghtRendering: item.ght,
      standardEnglish: item.web || undefined,
      conventionalNote: '',
      greek: greekData.g,
      transliteration: transliterateGreek(greekData.g),
      tokens: buildInterlinearTokensFromGreek(greekData.t),
    };
  }

  return {
    id: `${bookId.toLowerCase()}-${chapter}-${item.v}`,
    bookId,
    chapter,
    verse: item.v,
    reference: `${bookName} ${chapter}:${item.v}`,
    topic: `${bookName} · Chapter ${chapter}`,
    ghtRendering: item.ght,
    standardEnglish: item.web || undefined,
    conventionalNote: '',
    greek: '',
    transliteration: '',
    tokens: [],
  };
}

export async function fetchGhtVersesForRef(ref: {
  bookId: string;
  chapter: number;
  verse: number;
  endVerse?: number;
}): Promise<GhtVerse[]> {
  const [payload, greekPayload] = await Promise.all([
    loadGhtBook(ref.bookId),
    loadGhtGreekBook(ref.bookId).catch(() => null),
    loadFullStrongsGreekDictionary().catch(() => undefined),
  ]);
  const chapterList = payload.chapters[String(ref.chapter)] || [];
  const greekChapter = greekPayload?.chapters?.[String(ref.chapter)];
  const lastVerse =
    ref.endVerse && ref.endVerse >= ref.verse
      ? Math.min(ref.endVerse, ref.verse + 4) // cap preview at 5 verses for readability
      : ref.verse;

  const matched = chapterList.filter((item) => item.v >= ref.verse && item.v <= lastVerse);
  return matched.map((item) =>
    buildGhtVerseFromRaw(
      payload.bookId,
      payload.name,
      ref.chapter,
      item,
      greekChapter?.[String(item.v)] ?? null,
    ),
  );
}

// Book metadata & alias lookup for all 27 New Testament books
const BOOK_META_BY_ID = new Map(GHT_NT_BOOKS.map((b) => [b.id, b]));

export const NT_BOOK_NAME_TO_ID: Record<string, string> = {};
for (const b of GHT_NT_BOOKS) {
  NT_BOOK_NAME_TO_ID[b.id.toLowerCase()] = b.id;
  NT_BOOK_NAME_TO_ID[b.name.toLowerCase()] = b.id;
  NT_BOOK_NAME_TO_ID[b.name.toLowerCase().replace(/\s+/g, '')] = b.id;
  NT_BOOK_NAME_TO_ID[b.shortName.toLowerCase()] = b.id;
  NT_BOOK_NAME_TO_ID[b.shortName.toLowerCase().replace(/\s+/g, '')] = b.id;
}

const EXTRA_ALIASES: Record<string, string> = {
  matt: 'MAT',
  mt: 'MAT',
  mk: 'MRK',
  mrk: 'MRK',
  lk: 'LUK',
  luk: 'LUK',
  jn: 'JHN',
  jhn: 'JHN',
  act: 'ACT',
  rom: 'ROM',
  ro: 'ROM',
  '1cor': '1CO',
  '1co': '1CO',
  icor: '1CO',
  '2cor': '2CO',
  '2co': '2CO',
  iicor: '2CO',
  gal: 'GAL',
  eph: 'EPH',
  phil: 'PHP',
  php: 'PHP',
  col: 'COL',
  '1thess': '1TH',
  '1thes': '1TH',
  '1th': '1TH',
  ithess: '1TH',
  '2thess': '2TH',
  '2thes': '2TH',
  '2th': '2TH',
  iithess: '2TH',
  '1tim': '1TI',
  '1ti': '1TI',
  itim: '1TI',
  '2tim': '2TI',
  '2ti': '2TI',
  iitim: '2TI',
  tit: 'TIT',
  phlm: 'PHM',
  philem: 'PHM',
  phm: 'PHM',
  heb: 'HEB',
  jas: 'JAS',
  jam: 'JAS',
  '1pet': '1PE',
  '1pe': '1PE',
  ipet: '1PE',
  '2pet': '2PE',
  '2pe': '2PE',
  iipet: '2PE',
  '1john': '1JN',
  '1jn': '1JN',
  ijohn: '1JN',
  '2john': '2JN',
  '2jn': '2JN',
  iijohn: '2JN',
  '3john': '3JN',
  '3jn': '3JN',
  iiijohn: '3JN',
  jud: 'JUD',
  rev: 'REV',
};

for (const [alias, id] of Object.entries(EXTRA_ALIASES)) {
  NT_BOOK_NAME_TO_ID[alias] = id;
}

export function parseReferenceQuery(
  raw: string,
): { bookId: string; chapter: number; verse?: number; endVerse?: number } | null {
  const m = raw
    .trim()
    .match(
      /^([1-3]|I{1,3})?\s*([A-Za-z]+)\.?\s+(\d{1,3})(?:[:.](\d{1,3}))?(?:\s*[-–—]\s*(\d{1,3}))?$/i,
    );
  if (!m) return null;
  const prefixRaw = (m[1] || '').toUpperCase();
  const numPrefix =
    prefixRaw === 'I' ? '1' : prefixRaw === 'II' ? '2' : prefixRaw === 'III' ? '3' : prefixRaw;
  const bookKey = `${numPrefix}${m[2]}`.toLowerCase();
  const bookId = NT_BOOK_NAME_TO_ID[bookKey];
  if (!bookId) return null;
  const meta = BOOK_META_BY_ID.get(bookId);
  if (!meta) return null;

  const firstNum = parseInt(m[3], 10);
  const explicitVerse = m[4] ? parseInt(m[4], 10) : undefined;
  const rangeEnd = m[5] ? parseInt(m[5], 10) : undefined;

  // Single-chapter NT books (Philemon, 2 John, 3 John, Jude): treat "Jude 14" or "Jude 3-4" as chapter 1, verse(s)
  if (meta.chapters === 1 && explicitVerse === undefined) {
    if (rangeEnd !== undefined) {
      if (firstNum < 1 || firstNum > 176 || rangeEnd < firstNum || rangeEnd > 176) return null;
      return { bookId, chapter: 1, verse: firstNum, endVerse: rangeEnd };
    }
    if (firstNum > 1 && firstNum <= 176) {
      return { bookId, chapter: 1, verse: firstNum };
    }
    if (firstNum === 1) {
      return { bookId, chapter: 1 };
    }
    return null;
  }

  // Multi-chapter books: reject chapter-only ranges like "John 3-4" (require explicit verse before range)
  if (explicitVerse === undefined && rangeEnd !== undefined) return null;

  const chapter = firstNum;
  if (chapter < 1 || chapter > meta.chapters) return null;
  const verse = explicitVerse;
  if (verse !== undefined && (verse < 1 || verse > 176)) return null;
  const endVerse = rangeEnd;
  if (endVerse !== undefined && (verse === undefined || endVerse < verse || endVerse > 176)) {
    return null;
  }
  return { bookId, chapter, verse, endVerse };
}

export function formatGhtUrlParam(
  bookId: string,
  chapter: number,
  verse?: number,
  endVerse?: number,
): string {
  const safeBook = bookId.toUpperCase();
  if (verse !== undefined) {
    return endVerse !== undefined && endVerse > verse
      ? `${safeBook}.${chapter}:${verse}-${endVerse}`
      : `${safeBook}.${chapter}:${verse}`;
  }
  return `${safeBook}.${chapter}`;
}

export function parseGhtUrlParam(
  raw: string | null | undefined,
): { bookId: string; chapter: number; verse?: number; endVerse?: number; referenceQuery?: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Compact share format: EPH.2:8, EPH.2:8-10, EPH.2, 1CO.13:4, EPH-2-8
  const compact = trimmed.match(
    /^([1-3]?[A-Za-z]{2,4})[.\-_ ](\d{1,3})(?:[:.\-_](\d{1,3})(?:[-–](\d{1,3}))?)?$/,
  );
  if (compact) {
    const bookId = NT_BOOK_NAME_TO_ID[compact[1].toLowerCase()];
    const meta = bookId ? BOOK_META_BY_ID.get(bookId) : undefined;
    const chapter = parseInt(compact[2], 10);
    const verse = compact[3] ? parseInt(compact[3], 10) : undefined;
    const endVerse = compact[4] ? parseInt(compact[4], 10) : undefined;
    const validEnd =
      endVerse === undefined || (verse !== undefined && endVerse >= verse && endVerse <= 176);
    if (
      meta &&
      chapter >= 1 &&
      chapter <= meta.chapters &&
      (verse === undefined || (verse >= 1 && verse <= 176)) &&
      validEnd
    ) {
      const verseSpec =
        verse !== undefined
          ? endVerse !== undefined && endVerse > verse
            ? `${verse}-${endVerse}`
            : `${verse}`
          : null;
      return {
        bookId: meta.id,
        chapter,
        verse,
        endVerse,
        referenceQuery: verseSpec !== null ? `${meta.name} ${chapter}:${verseSpec}` : undefined,
      };
    }
  }

  // Fallback to natural reference format (e.g. "Rom 8:28", "Eph 2:8-10")
  const natural = parseReferenceQuery(trimmed);
  if (natural) {
    const meta = BOOK_META_BY_ID.get(natural.bookId);
    const verseSpec =
      natural.verse !== undefined
        ? natural.endVerse !== undefined && natural.endVerse > natural.verse
          ? `${natural.verse}-${natural.endVerse}`
          : `${natural.verse}`
        : null;
    return {
      bookId: natural.bookId,
      chapter: natural.chapter,
      verse: natural.verse,
      endVerse: natural.endVerse,
      referenceQuery:
        verseSpec !== null && meta ? `${meta.name} ${natural.chapter}:${verseSpec}` : undefined,
    };
  }

  return null;
}

// Careful regex for inline NT Scripture references inside essays (e.g., "Eph 2:8", "1 Cor. 12:9-10", "John 3:16", "Hebrews 13:17")
// Uses explicit book-name alternation (longest first) to guarantee zero false positives on ordinary prose.
const NT_BOOK_PATTERN = [
  '1\\s*Thessalonians',
  '2\\s*Thessalonians',
  'I\\s+Thessalonians',
  'II\\s+Thessalonians',
  '1\\s*Corinthians',
  '2\\s*Corinthians',
  'I\\s+Corinthians',
  'II\\s+Corinthians',
  '1\\s*Thess\\.?',
  '2\\s*Thess\\.?',
  'I\\s+Thess\\.?',
  'II\\s+Thess\\.?',
  '1\\s*Thes\\.?',
  '2\\s*Thes\\.?',
  'I\\s+Thes\\.?',
  'II\\s+Thes\\.?',
  '1\\s*Timothy',
  '2\\s*Timothy',
  'I\\s+Timothy',
  'II\\s+Timothy',
  '1\\s*Cor\\.?',
  '2\\s*Cor\\.?',
  'I\\s+Cor\\.?',
  'II\\s+Cor\\.?',
  '1\\s*Tim\\.?',
  '2\\s*Tim\\.?',
  'I\\s+Tim\\.?',
  'II\\s+Tim\\.?',
  '1\\s*Peter',
  '2\\s*Peter',
  'I\\s+Peter',
  'II\\s+Peter',
  '1\\s*Pet\\.?',
  '2\\s*Pet\\.?',
  'I\\s+Pet\\.?',
  'II\\s+Pet\\.?',
  '1\\s*John',
  '2\\s*John',
  '3\\s*John',
  'I\\s+John',
  'II\\s+John',
  'III\\s+John',
  '1\\s*Jn\\.?',
  '2\\s*Jn\\.?',
  '3\\s*Jn\\.?',
  'I\\s+Jn\\.?',
  'II\\s+Jn\\.?',
  'III\\s+Jn\\.?',
  'Philippians',
  'Colossians',
  'Revelation',
  'Ephesians',
  'Galatians',
  'Philemon',
  'Matthew',
  'Hebrews',
  'Romans',
  'Philem\\.?',
  'Phlm\\.?',
  'Matt\\.?',
  'Mark',
  'Luke',
  'John',
  'Acts',
  'Act\\.?',
  'James',
  'Titus',
  'Jude',
  'Phil\\.?',
  'Eph\\.?',
  'Rom\\.?',
  'Ro\\.?',
  'Gal\\.?',
  'Col\\.?',
  'Heb\\.?',
  'Rev\\.?',
  'Jas\\.?',
  'Jam\\.?',
  'Tit\\.?',
  'Jud\\.?',
  '1\\s*Co\\.?',
  '2\\s*Co\\.?',
  '1\\s*Th\\.?',
  '2\\s*Th\\.?',
  '1\\s*Ti\\.?',
  '2\\s*Ti\\.?',
  '1\\s*Pe\\.?',
  '2\\s*Pe\\.?',
  'Phm\\.?',
  'Php\\.?',
  'Jhn\\.?',
  'Mrk\\.?',
  'Luk\\.?',
  'Jn\\.?',
  'Mt\\.?',
  'Mk\\.?',
  'Lk\\.?',
].join('|');

const INLINE_SCRIPTURE_REGEX = new RegExp(
  `\\b(${NT_BOOK_PATTERN})\\s+(\\d{1,2}):(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?\\b`,
  'g',
);

const INLINE_SCRIPTURE_CI_REGEX = new RegExp(
  `\\b(${NT_BOOK_PATTERN})\\s+(\\d{1,2}):(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?\\b`,
  'gi',
);

export function findScriptureReferences(
  text: string,
  options?: { caseInsensitive?: boolean },
): ParsedScriptureRef[] {
  if (!text || !text.includes(':')) return [];
  const results: ParsedScriptureRef[] = [];
  const regex = options?.caseInsensitive ? INLINE_SCRIPTURE_CI_REGEX : INLINE_SCRIPTURE_REGEX;

  for (const m of text.matchAll(regex)) {
    const start = m.index ?? 0;
    const raw = m[0];
    const rawBook = m[1].replace(/\./g, '').trim();
    const chapter = parseInt(m[2], 10);
    const verse = parseInt(m[3], 10);
    const endVerse = m[4] ? parseInt(m[4], 10) : undefined;

    // Normalize Roman numeral prefix if present ("I Cor" -> "1cor")
    const normalizedBookKey = rawBook
      .replace(/^III\s+/i, '3')
      .replace(/^II\s+/i, '2')
      .replace(/^I\s+/i, '1')
      .replace(/\s+/g, '')
      .toLowerCase();

    const bookId = NT_BOOK_NAME_TO_ID[normalizedBookKey];
    if (!bookId) continue;
    const meta = BOOK_META_BY_ID.get(bookId);
    if (!meta) continue;
    if (chapter < 1 || chapter > meta.chapters) continue;
    if (verse < 1 || verse > 176) continue;
    if (endVerse !== undefined && (endVerse < verse || endVerse > 176)) continue;

    results.push({
      raw,
      bookId,
      bookName: meta.name,
      chapter,
      verse,
      endVerse,
      start,
      end: start + raw.length,
    });
  }

  return results;
}
