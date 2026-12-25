import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Cryptographic HMAC key for stateless anti-CSRF & time-trap form tokens.
// Uses configured environment secret if present, otherwise generates an ephemeral key in memory.
const SIGNING_KEY =
  process.env.CONTACT_SIGNING_SECRET && process.env.CONTACT_SIGNING_SECRET.trim().length >= 16
    ? process.env.CONTACT_SIGNING_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface ArchiveManifest {
  articleIds: string[];
  redirects: Record<string, string>;
}

interface SearchDocEntry {
  id: string;
  title: string;
  plainText: string;
}

function loadJsonFile<T>(relPath: string, fallback: T): T {
  try {
    const fullPath = path.resolve(__dirname, relPath);
    if (fs.existsSync(fullPath)) {
      return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
    }
  } catch (err) {
    console.warn(`Warning: failed to load ${relPath}:`, err);
  }
  return fallback;
}

const ARCHIVE_MANIFEST = loadJsonFile<ArchiveManifest>('data/archive-manifest.json', {
  articleIds: [],
  redirects: { '/interest.htm': '/' },
});

function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

interface NormalizedSearchDocEntry extends SearchDocEntry {
  normTitle: string;
  normText: string;
}

const FULL_TEXT_SEARCH_INDEX: NormalizedSearchDocEntry[] = loadJsonFile<SearchDocEntry[]>(
  'data/search-index.json',
  [],
).map((doc) => ({
  ...doc,
  normTitle: normalizeForSearch(doc.title),
  normText: normalizeForSearch(doc.plainText),
}));

const SEARCH_DOC_BY_ID = new Map<string, NormalizedSearchDocEntry>(
  FULL_TEXT_SEARCH_INDEX.map((doc) => [doc.id, doc]),
);

interface GhtIndexFile {
  books: { bookId: string; name: string; chapters: number; verses: number }[];
}

interface GhtBookJsonFile {
  bookId: string;
  name: string;
  chapters: Record<string, { v: number; ght: string; web: string }[]>;
}

interface GhtGreekBookJsonFile {
  bookId: string;
  chapters: Record<string, Record<string, { g: string; t: [string, number, string][] }>>;
}

interface NormalizedGhtVerseEntry {
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  reference: string;
  ght: string;
  web: string;
  greek: string;
  greekTokens?: [string, number, string][];
  normRef: string;
  normGht: string;
  normGhtClean: string;
  normWeb: string;
  normGreek: string;
  strongsTags: string; // e.g. " g3588 g1063 g5485 "
}

function loadAllGhtVerses(): {
  entries: NormalizedGhtVerseEntry[];
  strongsToVerses: Map<number, NormalizedGhtVerseEntry[]>;
  bookIds: Set<string>;
  bookNamesById: Map<string, string>;
  bookChapterCounts: Map<string, number>;
  greekVerses: number;
} {
  const indexData = loadJsonFile<GhtIndexFile>('public/ght/index.json', { books: [] });
  const entries: NormalizedGhtVerseEntry[] = [];
  const strongsToVerses = new Map<number, NormalizedGhtVerseEntry[]>();
  const bookIds = new Set<string>();
  const bookNamesById = new Map<string, string>();
  const bookChapterCounts = new Map<string, number>();
  let greekVerses = 0;

  for (const bookMeta of indexData.books) {
    if (!/^[A-Z0-9]{2,4}$/.test(bookMeta.bookId)) continue;
    bookIds.add(bookMeta.bookId);
    bookNamesById.set(bookMeta.bookId, bookMeta.name);
    bookChapterCounts.set(bookMeta.bookId, bookMeta.chapters);
    const bookData = loadJsonFile<GhtBookJsonFile | null>(`public/ght/${bookMeta.bookId}.json`, null);
    if (!bookData?.chapters) continue;

    const greekBookData = loadJsonFile<GhtGreekBookJsonFile | null>(
      `public/ght-greek/${bookMeta.bookId}.json`,
      null,
    );

    const chapterNums = Object.keys(bookData.chapters)
      .map((n) => parseInt(n, 10))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);

    for (const ch of chapterNums) {
      const verses = bookData.chapters[String(ch)] || [];
      const greekChapter = greekBookData?.chapters?.[String(ch)];
      for (const item of verses) {
        const reference = `${bookData.name} ${ch}:${item.v}`;
        const ght = typeof item.ght === 'string' ? item.ght : '';
        const web = typeof item.web === 'string' ? item.web : '';
        const greekEntry = greekChapter?.[String(item.v)];
        const greek = greekEntry?.g || '';
        const greekTokens = greekEntry?.t;
        if (greekTokens && greekTokens.length > 0) greekVerses++;

        const normGht = normalizeForSearch(ght);
        // Strip GHT ASCII syntax ({ } [ ] / - _) so queries like "fall aside" or "the authority" match naturally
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

        const entry: NormalizedGhtVerseEntry = {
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
        };
        entries.push(entry);

        for (const sNum of strongsNums) {
          let bucket = strongsToVerses.get(sNum);
          if (!bucket) {
            bucket = [];
            strongsToVerses.set(sNum, bucket);
          }
          bucket.push(entry);
        }
      }
    }
  }

  return { entries, strongsToVerses, bookIds, bookNamesById, bookChapterCounts, greekVerses };
}

const {
  entries: ALL_GHT_VERSES_INDEX,
  strongsToVerses: STRONGS_TO_VERSES_INDEX,
  bookIds: VALID_GHT_BOOK_IDS,
  bookNamesById: GHT_BOOK_NAMES_BY_ID,
  bookChapterCounts: GHT_BOOK_CHAPTER_COUNTS,
  greekVerses: TOTAL_GREEK_VERSES,
} = loadAllGhtVerses();

interface EssayCrossRefItem {
  id: string;
  title: string;
  query: string;
  snippet: string;
}

const NT_ALIAS_TO_BOOK_ID: Record<string, string> = {
  matthew: 'MAT', matt: 'MAT', mt: 'MAT',
  mark: 'MRK', mrk: 'MRK', mk: 'MRK',
  luke: 'LUK', luk: 'LUK', lk: 'LUK',
  john: 'JHN', jhn: 'JHN', jn: 'JHN',
  acts: 'ACT', act: 'ACT',
  romans: 'ROM', rom: 'ROM', ro: 'ROM',
  '1corinthians': '1CO', '1cor': '1CO', '1co': '1CO',
  '2corinthians': '2CO', '2cor': '2CO', '2co': '2CO',
  galatians: 'GAL', gal: 'GAL',
  ephesians: 'EPH', eph: 'EPH',
  philippians: 'PHP', phil: 'PHP', php: 'PHP',
  colossians: 'COL', col: 'COL',
  '1thessalonians': '1TH', '1thess': '1TH', '1thes': '1TH', '1th': '1TH',
  '2thessalonians': '2TH', '2thess': '2TH', '2thes': '2TH', '2th': '2TH',
  '1timothy': '1TI', '1tim': '1TI', '1ti': '1TI',
  '2timothy': '2TI', '2tim': '2TI', '2ti': '2TI',
  titus: 'TIT', tit: 'TIT',
  philemon: 'PHM', philem: 'PHM', phlm: 'PHM', phm: 'PHM',
  hebrews: 'HEB', heb: 'HEB',
  james: 'JAS', jas: 'JAS', jam: 'JAS',
  '1peter': '1PE', '1pet': '1PE', '1pe': '1PE',
  '2peter': '2PE', '2pet': '2PE', '2pe': '2PE',
  '1john': '1JN', '1jn': '1JN',
  '2john': '2JN', '2jn': '2JN',
  '3john': '3JN', '3jn': '3JN',
  jude: 'JUD', jud: 'JUD',
  revelation: 'REV', rev: 'REV',
};

const SERVER_NT_REF_REGEX = new RegExp(
  '\\b(' +
    [
      '1\\s*Thessalonians', '2\\s*Thessalonians', 'I\\s+Thessalonians', 'II\\s+Thessalonians',
      '1\\s*Corinthians', '2\\s*Corinthians', 'I\\s+Corinthians', 'II\\s+Corinthians',
      '1\\s*Thess\\.?', '2\\s*Thess\\.?', 'I\\s+Thess\\.?', 'II\\s+Thess\\.?',
      '1\\s*Thes\\.?', '2\\s*Thes\\.?', 'I\\s+Thes\\.?', 'II\\s+Thes\\.?',
      '1\\s*Timothy', '2\\s*Timothy', 'I\\s+Timothy', 'II\\s+Timothy',
      '1\\s*Cor\\.?', '2\\s*Cor\\.?', 'I\\s+Cor\\.?', 'II\\s+Cor\\.?',
      '1\\s*Tim\\.?', '2\\s*Tim\\.?', 'I\\s+Tim\\.?', 'II\\s+Tim\\.?',
      '1\\s*Peter', '2\\s*Peter', 'I\\s+Peter', 'II\\s+Peter',
      '1\\s*Pet\\.?', '2\\s*Pet\\.?', 'I\\s+Pet\\.?', 'II\\s+Pet\\.?',
      '1\\s*John', '2\\s*John', '3\\s*John', 'I\\s+John', 'II\\s+John', 'III\\s+John',
      '1\\s*Jn\\.?', '2\\s*Jn\\.?', '3\\s*Jn\\.?', 'I\\s+Jn\\.?', 'II\\s+Jn\\.?', 'III\\s+Jn\\.?',
      'Philippians', 'Colossians', 'Revelation', 'Ephesians', 'Galatians', 'Philemon',
      'Matthew', 'Hebrews', 'Romans', 'Philem\\.?', 'Phlm\\.?', 'Matt\\.?',
      'Mark', 'Luke', 'John', 'Acts', 'Act\\.?', 'James', 'Titus', 'Jude',
      'Phil\\.?', 'Eph\\.?', 'Rom\\.?', 'Ro\\.?', 'Gal\\.?', 'Col\\.?', 'Heb\\.?', 'Rev\\.?',
      'Jas\\.?', 'Jam\\.?', 'Tit\\.?', 'Jud\\.?',
      '1\\s*Co\\.?', '2\\s*Co\\.?', '1\\s*Th\\.?', '2\\s*Th\\.?',
      '1\\s*Ti\\.?', '2\\s*Ti\\.?', '1\\s*Pe\\.?', '2\\s*Pe\\.?',
      'Phm\\.?', 'Php\\.?', 'Jhn\\.?',
      'Mrk\\.?', 'Luk\\.?', 'Jn\\.?', 'Mt\\.?', 'Mk\\.?', 'Lk\\.?',
    ].join('|') +
    ')\\s+(\\d{1,2}):(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?\\b',
  'g',
);

const SERVER_STRONGS_GREEK_REGEX = /\b(G[1-9]\d{0,3})\b/g;

function extractCrossRefSnippet(plainText: string, index: number, matchLen: number): string {
  const start = Math.max(0, index - 58);
  const end = Math.min(plainText.length, index + matchLen + 105);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < plainText.length ? '…' : '';
  return `${prefix}${plainText.slice(start, end).replace(/\s+/g, ' ').trim()}${suffix}`;
}

function findNormalizedPositionInPlainText(plainText: string, needleNorm: string): number {
  if (!needleNorm) return -1;
  // Walk plainText by Unicode code point accumulating diacritic-stripped characters to locate the exact raw index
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

function buildEssayCrossReferences(): {
  byChapter: Map<string, Record<string, EssayCrossRefItem[]>>;
  byStrongs: Map<string, EssayCrossRefItem[]>;
  totalVerseLinks: number;
} {
  const byChapter = new Map<string, Record<string, EssayCrossRefItem[]>>();
  const byStrongs = new Map<string, EssayCrossRefItem[]>();
  let totalVerseLinks = 0;

  for (const doc of FULL_TEXT_SEARCH_INDEX) {
    // Skip the GHT New Testament text file itself so cross-refs point to Garth's topical essays & word studies
    if (doc.id === 'ght-new-testament') continue;

    // 1. Index every NT Scripture reference cited in this essay
    const seenVerseKeysForDoc = new Set<string>();
    for (const m of doc.plainText.matchAll(SERVER_NT_REF_REGEX)) {
      const rawMatch = m[0];
      const matchIdx = m.index ?? 0;
      const rawBook = m[1]
        .replace(/\./g, '')
        .replace(/^III\s+/i, '3')
        .replace(/^II\s+/i, '2')
        .replace(/^I\s+/i, '1')
        .replace(/\s+/g, '')
        .toLowerCase();
      const bookId = NT_ALIAS_TO_BOOK_ID[rawBook];
      if (!bookId) continue;

      const maxChapters = GHT_BOOK_CHAPTER_COUNTS.get(bookId) ?? 28;
      const ch = parseInt(m[2], 10);
      const startV = parseInt(m[3], 10);
      const endV = m[4] ? Math.min(parseInt(m[4], 10), startV + 8) : startV;
      if (
        !Number.isFinite(ch) ||
        !Number.isFinite(startV) ||
        ch < 1 ||
        ch > maxChapters ||
        startV < 1 ||
        startV > 176 ||
        endV < startV
      ) {
        continue;
      }

      const chapterKey = `${bookId}:${ch}`;
      let chapterMap = byChapter.get(chapterKey);
      if (!chapterMap) {
        chapterMap = {};
        byChapter.set(chapterKey, chapterMap);
      }

      const snippet = extractCrossRefSnippet(doc.plainText, matchIdx, rawMatch.length);
      for (let v = startV; v <= endV; v++) {
        const dedupeKey = `${chapterKey}:${v}`;
        if (seenVerseKeysForDoc.has(dedupeKey)) continue;
        seenVerseKeysForDoc.add(dedupeKey);

        const vKey = String(v);
        if (!chapterMap[vKey]) chapterMap[vKey] = [];
        chapterMap[vKey].push({
          id: doc.id,
          title: doc.title,
          query: rawMatch,
          snippet,
        });
        totalVerseLinks++;
      }
    }

    // 2. Index every explicit Greek Strong's code cited in this essay
    const seenStrongsForDoc = new Set<string>();
    for (const m of doc.plainText.matchAll(SERVER_STRONGS_GREEK_REGEX)) {
      const code = m[1].toUpperCase();
      const num = parseInt(code.slice(1), 10);
      if (num < 1 || num > 5624 || seenStrongsForDoc.has(code)) continue;
      seenStrongsForDoc.add(code);

      let list = byStrongs.get(code);
      if (!list) {
        list = [];
        byStrongs.set(code, list);
      }
      list.push({
        id: doc.id,
        title: doc.title,
        query: code,
        snippet: extractCrossRefSnippet(doc.plainText, m.index ?? 0, code.length),
      });
    }
  }

  return { byChapter, byStrongs, totalVerseLinks };
}

const {
  byChapter: CHAPTER_ESSAY_CROSSREFS,
  byStrongs: STRONGS_ESSAY_CROSSREFS,
  totalVerseLinks: TOTAL_ESSAY_CROSSREFS,
} = buildEssayCrossReferences();

interface BibleBookCatalogEntry {
  bookId: string;
  name: string;
  shortName: string;
  testament: 'OT' | 'NT';
  chapters: number;
  aliases: string[];
}

const CANONICAL_BIBLE_BOOKS: BibleBookCatalogEntry[] = [
  // Old Testament (39)
  { bookId: 'GEN', name: 'Genesis', shortName: 'Gen', testament: 'OT', chapters: 50, aliases: ['Genesis', 'Gen'] },
  { bookId: 'EXO', name: 'Exodus', shortName: 'Exod', testament: 'OT', chapters: 40, aliases: ['Exodus', 'Exod', 'Exo', 'Ex'] },
  { bookId: 'LEV', name: 'Leviticus', shortName: 'Lev', testament: 'OT', chapters: 27, aliases: ['Leviticus', 'Lev'] },
  { bookId: 'NUM', name: 'Numbers', shortName: 'Num', testament: 'OT', chapters: 36, aliases: ['Numbers', 'Num'] },
  { bookId: 'DEU', name: 'Deuteronomy', shortName: 'Deut', testament: 'OT', chapters: 34, aliases: ['Deuteronomy', 'Deut', 'Deu', 'Dt'] },
  { bookId: 'JOS', name: 'Joshua', shortName: 'Josh', testament: 'OT', chapters: 24, aliases: ['Joshua', 'Josh', 'Jos'] },
  { bookId: 'JDG', name: 'Judges', shortName: 'Judg', testament: 'OT', chapters: 21, aliases: ['Judges', 'Judg', 'Jdg'] },
  { bookId: 'RUT', name: 'Ruth', shortName: 'Ruth', testament: 'OT', chapters: 4, aliases: ['Ruth', 'Rut'] },
  { bookId: '1SA', name: '1 Samuel', shortName: '1 Sam', testament: 'OT', chapters: 31, aliases: ['1 Samuel', 'I Samuel', '1 Sam', 'I Sam', '1Sa'] },
  { bookId: '2SA', name: '2 Samuel', shortName: '2 Sam', testament: 'OT', chapters: 24, aliases: ['2 Samuel', 'II Samuel', '2 Sam', 'II Sam', '2Sa'] },
  { bookId: '1KI', name: '1 Kings', shortName: '1 Kgs', testament: 'OT', chapters: 22, aliases: ['1 Kings', 'I Kings', '1 Kgs', 'I Kgs', '1 Ki', 'I Ki'] },
  { bookId: '2KI', name: '2 Kings', shortName: '2 Kgs', testament: 'OT', chapters: 25, aliases: ['2 Kings', 'II Kings', '2 Kgs', 'II Kgs', '2 Ki', 'II Ki'] },
  { bookId: '1CH', name: '1 Chronicles', shortName: '1 Chr', testament: 'OT', chapters: 29, aliases: ['1 Chronicles', 'I Chronicles', '1 Chron', 'I Chron', '1 Chr', 'I Chr'] },
  { bookId: '2CH', name: '2 Chronicles', shortName: '2 Chr', testament: 'OT', chapters: 36, aliases: ['2 Chronicles', 'II Chronicles', '2 Chron', 'II Chron', '2 Chr', 'II Chr'] },
  { bookId: 'EZR', name: 'Ezra', shortName: 'Ezra', testament: 'OT', chapters: 10, aliases: ['Ezra', 'Ezr'] },
  { bookId: 'NEH', name: 'Nehemiah', shortName: 'Neh', testament: 'OT', chapters: 13, aliases: ['Nehemiah', 'Neh'] },
  { bookId: 'EST', name: 'Esther', shortName: 'Esth', testament: 'OT', chapters: 10, aliases: ['Esther', 'Esth', 'Est'] },
  { bookId: 'JOB', name: 'Job', shortName: 'Job', testament: 'OT', chapters: 42, aliases: ['Job'] },
  { bookId: 'PSA', name: 'Psalms', shortName: 'Ps', testament: 'OT', chapters: 150, aliases: ['Psalms', 'Psalm', 'Psa', 'Pss', 'Ps'] },
  { bookId: 'PRO', name: 'Proverbs', shortName: 'Prov', testament: 'OT', chapters: 31, aliases: ['Proverbs', 'Prov', 'Pro', 'Prv', 'Pr'] },
  { bookId: 'ECC', name: 'Ecclesiastes', shortName: 'Eccl', testament: 'OT', chapters: 12, aliases: ['Ecclesiastes', 'Eccles', 'Eccl', 'Ecc'] },
  { bookId: 'SNG', name: 'Song of Solomon', shortName: 'Song', testament: 'OT', chapters: 8, aliases: ['Song of Solomon', 'Song of Songs', 'Canticles', 'Song', 'SoS'] },
  { bookId: 'ISA', name: 'Isaiah', shortName: 'Isa', testament: 'OT', chapters: 66, aliases: ['Isaiah', 'Isa'] },
  { bookId: 'JER', name: 'Jeremiah', shortName: 'Jer', testament: 'OT', chapters: 52, aliases: ['Jeremiah', 'Jer'] },
  { bookId: 'LAM', name: 'Lamentations', shortName: 'Lam', testament: 'OT', chapters: 5, aliases: ['Lamentations', 'Lam'] },
  { bookId: 'EZK', name: 'Ezekiel', shortName: 'Ezek', testament: 'OT', chapters: 48, aliases: ['Ezekiel', 'Ezek', 'Eze'] },
  { bookId: 'DAN', name: 'Daniel', shortName: 'Dan', testament: 'OT', chapters: 12, aliases: ['Daniel', 'Dan'] },
  { bookId: 'HOS', name: 'Hosea', shortName: 'Hos', testament: 'OT', chapters: 14, aliases: ['Hosea', 'Hos'] },
  { bookId: 'JOL', name: 'Joel', shortName: 'Joel', testament: 'OT', chapters: 3, aliases: ['Joel', 'Jol'] },
  { bookId: 'AMO', name: 'Amos', shortName: 'Amos', testament: 'OT', chapters: 9, aliases: ['Amos', 'Amo'] },
  { bookId: 'OBA', name: 'Obadiah', shortName: 'Obad', testament: 'OT', chapters: 1, aliases: ['Obadiah', 'Obad', 'Oba'] },
  { bookId: 'JON', name: 'Jonah', shortName: 'Jonah', testament: 'OT', chapters: 4, aliases: ['Jonah', 'Jon'] },
  { bookId: 'MIC', name: 'Micah', shortName: 'Mic', testament: 'OT', chapters: 7, aliases: ['Micah', 'Mic'] },
  { bookId: 'NAM', name: 'Nahum', shortName: 'Nah', testament: 'OT', chapters: 3, aliases: ['Nahum', 'Nah'] },
  { bookId: 'HAB', name: 'Habakkuk', shortName: 'Hab', testament: 'OT', chapters: 3, aliases: ['Habakkuk', 'Hab'] },
  { bookId: 'ZEP', name: 'Zephaniah', shortName: 'Zeph', testament: 'OT', chapters: 3, aliases: ['Zephaniah', 'Zeph', 'Zep'] },
  { bookId: 'HAG', name: 'Haggai', shortName: 'Hag', testament: 'OT', chapters: 2, aliases: ['Haggai', 'Hag'] },
  { bookId: 'ZEC', name: 'Zechariah', shortName: 'Zech', testament: 'OT', chapters: 14, aliases: ['Zechariah', 'Zech', 'Zec'] },
  { bookId: 'MAL', name: 'Malachi', shortName: 'Mal', testament: 'OT', chapters: 4, aliases: ['Malachi', 'Mal'] },
  // New Testament (27)
  { bookId: 'MAT', name: 'Matthew', shortName: 'Matt', testament: 'NT', chapters: 28, aliases: ['Matthew', 'Matt', 'Mt'] },
  { bookId: 'MRK', name: 'Mark', shortName: 'Mark', testament: 'NT', chapters: 16, aliases: ['Mark', 'Mrk', 'Mk'] },
  { bookId: 'LUK', name: 'Luke', shortName: 'Luke', testament: 'NT', chapters: 24, aliases: ['Luke', 'Luk', 'Lk'] },
  { bookId: 'JHN', name: 'John', shortName: 'John', testament: 'NT', chapters: 21, aliases: ['John', 'Jhn', 'Jn'] },
  { bookId: 'ACT', name: 'Acts', shortName: 'Acts', testament: 'NT', chapters: 28, aliases: ['Acts', 'Act'] },
  { bookId: 'ROM', name: 'Romans', shortName: 'Rom', testament: 'NT', chapters: 16, aliases: ['Romans', 'Rom', 'Ro'] },
  { bookId: '1CO', name: '1 Corinthians', shortName: '1 Cor', testament: 'NT', chapters: 16, aliases: ['1 Corinthians', 'I Corinthians', '1 Cor', 'I Cor', '1 Co'] },
  { bookId: '2CO', name: '2 Corinthians', shortName: '2 Cor', testament: 'NT', chapters: 13, aliases: ['2 Corinthians', 'II Corinthians', '2 Cor', 'II Cor', '2 Co'] },
  { bookId: 'GAL', name: 'Galatians', shortName: 'Gal', testament: 'NT', chapters: 6, aliases: ['Galatians', 'Gal'] },
  { bookId: 'EPH', name: 'Ephesians', shortName: 'Eph', testament: 'NT', chapters: 6, aliases: ['Ephesians', 'Eph'] },
  { bookId: 'PHP', name: 'Philippians', shortName: 'Phil', testament: 'NT', chapters: 4, aliases: ['Philippians', 'Phil', 'Php'] },
  { bookId: 'COL', name: 'Colossians', shortName: 'Col', testament: 'NT', chapters: 4, aliases: ['Colossians', 'Col'] },
  { bookId: '1TH', name: '1 Thessalonians', shortName: '1 Thess', testament: 'NT', chapters: 5, aliases: ['1 Thessalonians', 'I Thessalonians', '1 Thess', 'I Thess', '1 Thes', 'I Thes', '1 Th'] },
  { bookId: '2TH', name: '2 Thessalonians', shortName: '2 Thess', testament: 'NT', chapters: 3, aliases: ['2 Thessalonians', 'II Thessalonians', '2 Thess', 'II Thess', '2 Thes', 'II Thes', '2 Th'] },
  { bookId: '1TI', name: '1 Timothy', shortName: '1 Tim', testament: 'NT', chapters: 6, aliases: ['1 Timothy', 'I Timothy', '1 Tim', 'I Tim', '1 Ti'] },
  { bookId: '2TI', name: '2 Timothy', shortName: '2 Tim', testament: 'NT', chapters: 4, aliases: ['2 Timothy', 'II Timothy', '2 Tim', 'II Tim', '2 Ti'] },
  { bookId: 'TIT', name: 'Titus', shortName: 'Titus', testament: 'NT', chapters: 3, aliases: ['Titus', 'Tit'] },
  { bookId: 'PHM', name: 'Philemon', shortName: 'Phlm', testament: 'NT', chapters: 1, aliases: ['Philemon', 'Philem', 'Phlm', 'Phm'] },
  { bookId: 'HEB', name: 'Hebrews', shortName: 'Heb', testament: 'NT', chapters: 13, aliases: ['Hebrews', 'Heb'] },
  { bookId: 'JAS', name: 'James', shortName: 'Jas', testament: 'NT', chapters: 5, aliases: ['James', 'Jas', 'Jam'] },
  { bookId: '1PE', name: '1 Peter', shortName: '1 Pet', testament: 'NT', chapters: 5, aliases: ['1 Peter', 'I Peter', '1 Pet', 'I Pet', '1 Pe'] },
  { bookId: '2PE', name: '2 Peter', shortName: '2 Pet', testament: 'NT', chapters: 3, aliases: ['2 Peter', 'II Peter', '2 Pet', 'II Pet', '2 Pe'] },
  { bookId: '1JN', name: '1 John', shortName: '1 John', testament: 'NT', chapters: 5, aliases: ['1 John', 'I John', '1 Jn', 'I Jn'] },
  { bookId: '2JN', name: '2 John', shortName: '2 John', testament: 'NT', chapters: 1, aliases: ['2 John', 'II John', '2 Jn', 'II Jn'] },
  { bookId: '3JN', name: '3 John', shortName: '3 John', testament: 'NT', chapters: 1, aliases: ['3 John', 'III John', '3 Jn', 'III Jn'] },
  { bookId: 'JUD', name: 'Jude', shortName: 'Jude', testament: 'NT', chapters: 1, aliases: ['Jude', 'Jud'] },
  { bookId: 'REV', name: 'Revelation', shortName: 'Rev', testament: 'NT', chapters: 22, aliases: ['Revelation', 'Rev'] },
];

interface ScriptureBookEssayMatch {
  id: string;
  title: string;
  refs: string[];
  refCount: number;
  firstQuery: string;
  snippet: string;
}

interface ScriptureBookIndexSummary {
  bookId: string;
  name: string;
  shortName: string;
  testament: 'OT' | 'NT';
  essayCount: number;
  citationCount: number;
}

function normalizeBibleBookKey(raw: string): string {
  return raw
    .replace(/\./g, '')
    .replace(/^III\s+/i, '3')
    .replace(/^II\s+/i, '2')
    .replace(/^I\s+/i, '1')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function buildScriptureEssayIndex(): {
  summary: ScriptureBookIndexSummary[];
  byBookId: Map<string, { meta: ScriptureBookIndexSummary; essays: ScriptureBookEssayMatch[] }>;
  totalBooksCited: number;
  totalEssayLinks: number;
  totalCitations: number;
} {
  const aliasToBook = new Map<string, BibleBookCatalogEntry>();
  const allPatterns: string[] = [];

  for (const book of CANONICAL_BIBLE_BOOKS) {
    for (const alias of book.aliases) {
      aliasToBook.set(normalizeBibleBookKey(alias), book);
      const escaped = alias
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\s+/g, '\\s+');
      // Allow optional trailing period on abbreviations (e.g. Rom., Gen., 1 Cor.)
      allPatterns.push(`${escaped}\\.?`);
    }
  }

  // Sort longest aliases first so "1 John" matches before "John" and "Song of Solomon" before "Song"
  allPatterns.sort((a, b) => b.length - a.length);
  const fullBibleRefRegex = new RegExp(
    `\\b(${allPatterns.join('|')})\\s+(\\d{1,3}):(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?\\b`,
    'g',
  );

  // Per bookId -> docId -> accumulated citations
  const bookDocMap = new Map<
    string,
    Map<
      string,
      {
        id: string;
        title: string;
        refs: string[];
        seenRefs: Set<string>;
        firstQuery: string;
        snippet: string;
      }
    >
  >();

  for (const book of CANONICAL_BIBLE_BOOKS) {
    bookDocMap.set(book.bookId, new Map());
  }

  for (const doc of FULL_TEXT_SEARCH_INDEX) {
    if (doc.id === 'ght-new-testament') continue;

    for (const m of doc.plainText.matchAll(fullBibleRefRegex)) {
      const rawMatch = m[0];
      const matchIdx = m.index ?? 0;
      const book = aliasToBook.get(normalizeBibleBookKey(m[1]));
      if (!book) continue;

      const ch = parseInt(m[2], 10);
      const startV = parseInt(m[3], 10);
      const endV = m[4] ? parseInt(m[4], 10) : startV;
      if (
        !Number.isFinite(ch) ||
        !Number.isFinite(startV) ||
        !Number.isFinite(endV) ||
        ch < 1 ||
        ch > book.chapters ||
        startV < 1 ||
        startV > 176 ||
        endV < startV ||
        endV > 176
      ) {
        continue;
      }

      const displayRef =
        endV > startV
          ? `${book.shortName} ${ch}:${startV}–${endV}`
          : `${book.shortName} ${ch}:${startV}`;

      const docBucket = bookDocMap.get(book.bookId)!;
      let entry = docBucket.get(doc.id);
      if (!entry) {
        entry = {
          id: doc.id,
          title: doc.title,
          refs: [],
          seenRefs: new Set(),
          firstQuery: rawMatch,
          snippet: extractCrossRefSnippet(doc.plainText, matchIdx, rawMatch.length),
        };
        docBucket.set(doc.id, entry);
      }

      if (!entry.seenRefs.has(displayRef)) {
        entry.seenRefs.add(displayRef);
        entry.refs.push(displayRef);
      }
    }
  }

  const summary: ScriptureBookIndexSummary[] = [];
  const byBookId = new Map<
    string,
    { meta: ScriptureBookIndexSummary; essays: ScriptureBookEssayMatch[] }
  >();
  let totalBooksCited = 0;
  let totalEssayLinks = 0;
  let totalCitations = 0;

  for (const book of CANONICAL_BIBLE_BOOKS) {
    const docBucket = bookDocMap.get(book.bookId)!;
    const essays: ScriptureBookEssayMatch[] = Array.from(docBucket.values())
      .map((item) => ({
        id: item.id,
        title: item.title,
        refs: item.refs.slice(0, 8),
        refCount: item.refs.length,
        firstQuery: item.firstQuery,
        snippet: item.snippet,
      }))
      .sort((a, b) => b.refCount - a.refCount || a.title.localeCompare(b.title));

    const citationCount = essays.reduce((acc, item) => acc + item.refCount, 0);
    const meta: ScriptureBookIndexSummary = {
      bookId: book.bookId,
      name: book.name,
      shortName: book.shortName,
      testament: book.testament,
      essayCount: essays.length,
      citationCount,
    };

    if (essays.length > 0) totalBooksCited++;
    totalEssayLinks += essays.length;
    totalCitations += citationCount;

    summary.push(meta);
    byBookId.set(book.bookId, { meta, essays });
  }

  return { summary, byBookId, totalBooksCited, totalEssayLinks, totalCitations };
}

const SCRIPTURE_ESSAY_INDEX = buildScriptureEssayIndex();

interface RelatedEssayRecommendation {
  id: string;
  sharedRefs: string[];
}

const BOOK_ID_TO_DISPLAY: Record<string, string> = {
  MAT: 'Matt', MRK: 'Mark', LUK: 'Luke', JHN: 'John', ACT: 'Acts',
  ROM: 'Rom', '1CO': '1 Cor', '2CO': '2 Cor', GAL: 'Gal', EPH: 'Eph',
  PHP: 'Phil', COL: 'Col', '1TH': '1 Thess', '2TH': '2 Thess',
  '1TI': '1 Tim', '2TI': '2 Tim', TIT: 'Titus', PHM: 'Phlm',
  HEB: 'Heb', JAS: 'Jas', '1PE': '1 Pet', '2PE': '2 Pet',
  '1JN': '1 John', '2JN': '2 John', '3JN': '3 John', JUD: 'Jude', REV: 'Rev',
};

const RELATED_TITLE_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'does', 'about',
  'into', 'over', 'your', 'they', 'their', 'have', 'been', 'will', 'when', 'where',
  'some', 'more', 'than', 'only', 'also', 'very', 'just', 'like', 'most', 'such',
  'garth', 'wiebe', 'notes', 'study', 'essay', 'article', 'biblical', 'bible',
]);

function buildRelatedEssaysMap(): Map<string, RelatedEssayRecommendation[]> {
  const versesByDoc = new Map<string, Set<string>>();
  const chaptersByDoc = new Map<string, Set<string>>();
  const strongsByDoc = new Map<string, Set<string>>();
  const keywordsByDoc = new Map<string, Set<string>>();

  for (const doc of FULL_TEXT_SEARCH_INDEX) {
    versesByDoc.set(doc.id, new Set());
    chaptersByDoc.set(doc.id, new Set());
    strongsByDoc.set(doc.id, new Set());
    const words = doc.normTitle
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !RELATED_TITLE_STOPWORDS.has(w));
    keywordsByDoc.set(doc.id, new Set(words));
  }

  for (const [chapterKey, verseMap] of CHAPTER_ESSAY_CROSSREFS.entries()) {
    for (const [vStr, items] of Object.entries(verseMap)) {
      const fullKey = `${chapterKey}:${vStr}`;
      for (const item of items) {
        versesByDoc.get(item.id)?.add(fullKey);
        chaptersByDoc.get(item.id)?.add(chapterKey);
      }
    }
  }

  for (const [code, items] of STRONGS_ESSAY_CROSSREFS.entries()) {
    for (const item of items) {
      strongsByDoc.get(item.id)?.add(code);
    }
  }

  const formatVerseKey = (key: string): string => {
    const [bookId, ch, v] = key.split(':');
    return `${BOOK_ID_TO_DISPLAY[bookId] ?? bookId} ${ch}:${v}`;
  };

  const result = new Map<string, RelatedEssayRecommendation[]>();
  const docIds = FULL_TEXT_SEARCH_INDEX.map((d) => d.id);

  for (const sourceId of docIds) {
    const srcVerses = versesByDoc.get(sourceId) ?? new Set<string>();
    const srcChapters = chaptersByDoc.get(sourceId) ?? new Set<string>();
    const srcStrongs = strongsByDoc.get(sourceId) ?? new Set<string>();
    const srcKeywords = keywordsByDoc.get(sourceId) ?? new Set<string>();

    const candidates: { id: string; score: number; sharedRefs: string[] }[] = [];

    for (const targetId of docIds) {
      if (targetId === sourceId || targetId === 'ght-new-testament') continue;
      let score = 0;
      const sharedRefs: string[] = [];

      const tgtVerses = versesByDoc.get(targetId);
      if (tgtVerses && srcVerses.size > 0) {
        for (const vKey of srcVerses) {
          if (tgtVerses.has(vKey)) {
            score += 4;
            if (sharedRefs.length < 3) {
              sharedRefs.push(formatVerseKey(vKey));
            }
          }
        }
      }

      const tgtStrongs = strongsByDoc.get(targetId);
      if (tgtStrongs && srcStrongs.size > 0) {
        for (const code of srcStrongs) {
          if (tgtStrongs.has(code)) {
            score += 3;
            if (sharedRefs.length < 3) {
              sharedRefs.push(code);
            }
          }
        }
      }

      const tgtChapters = chaptersByDoc.get(targetId);
      if (tgtChapters && srcChapters.size > 0) {
        for (const chKey of srcChapters) {
          if (tgtChapters.has(chKey)) {
            score += 1;
          }
        }
      }

      const tgtKeywords = keywordsByDoc.get(targetId);
      if (tgtKeywords && srcKeywords.size > 0) {
        for (const kw of srcKeywords) {
          if (tgtKeywords.has(kw)) {
            score += 3.5;
          }
        }
      }

      if (score > 0) {
        candidates.push({ id: targetId, score, sharedRefs });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    result.set(
      sourceId,
      candidates.slice(0, 4).map(({ id, sharedRefs }) => ({ id, sharedRefs })),
    );
  }

  return result;
}

const RELATED_ESSAYS_BY_ID = buildRelatedEssaysMap();

const LOWERCASE_REDIRECTS = new Map<string, string>(
  Object.entries(ARCHIVE_MANIFEST.redirects).map(([k, v]) => [k.toLowerCase(), v]),
);

const ALLOWED_TOPICS = new Set([
  'GHT New Testament Translation',
  'Biblical & Theological Writings',
  'Short Teaching Videos',
  'Science, Audio & Civic Commentary',
  'General Wiebe Family Inquiry',
]);

interface ContactRecord {
  referenceId: string;
  receivedAt: string;
  name: string;
  email: string;
  topic: string;
  subject: string;
  message: string;
}

// Bounded in-memory intake log (never exposed via any unauthenticated route).
const MAX_STORED_RECORDS = 200;
const contactInbox: ContactRecord[] = [];

// Sliding-window rate limiter (per IP: max 5 submissions per 15 minutes).
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateLimitMap = new Map<string, number[]>();

// Replay protection for submitted form tokens (bounded to prevent memory growth).
const usedNonces = new Map<string, number>();
const TOKEN_TTL_MS = 30 * 60 * 1000;
const MIN_HUMAN_DWELL_MS = 1500;

function cleanupTransientMaps(now: number): void {
  for (const [ip, timestamps] of rateLimitMap.entries()) {
    const fresh = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
    if (fresh.length === 0) {
      rateLimitMap.delete(ip);
    } else {
      rateLimitMap.set(ip, fresh);
    }
  }

  for (const [nonce, expiresAt] of usedNonces.entries()) {
    if (now > expiresAt) {
      usedNonces.delete(nonce);
    }
  }
}

function getClientIp(req: Request): string {
  // Relies on Express `trust proxy: 1` so spoofed leftmost X-Forwarded-For values cannot bypass rate limits.
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function createSignedToken(): { token: string; issuedAt: number } {
  const issuedAt = Date.now();
  const payload = JSON.stringify({
    iat: issuedAt,
    nonce: crypto.randomBytes(12).toString('hex'),
  });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return {
    token: `${encodedPayload}.${signature}`,
    issuedAt,
  };
}

function verifySignedToken(
  token: string,
): { ok: true; nonce: string } | { ok: false; reason: string; refreshToken: boolean } {
  if (typeof token !== 'string' || !token.includes('.')) {
    return {
      ok: false,
      reason: 'Invalid security token. Please refresh the form and try again.',
      refreshToken: true,
    };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return {
      ok: false,
      reason: 'Malformed security token. Please refresh the form and try again.',
      refreshToken: true,
    };
  }

  const [encodedPayload, receivedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(receivedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return {
      ok: false,
      reason: 'Security verification failed. A fresh session has been initialized — please try again.',
      refreshToken: true,
    };
  }

  let parsed: { iat?: unknown; nonce?: unknown };
  try {
    parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      iat?: unknown;
      nonce?: unknown;
    };
  } catch {
    return {
      ok: false,
      reason: 'Corrupted security token. A fresh session has been initialized.',
      refreshToken: true,
    };
  }

  if (typeof parsed.iat !== 'number' || typeof parsed.nonce !== 'string') {
    return {
      ok: false,
      reason: 'Incomplete security token. A fresh session has been initialized.',
      refreshToken: true,
    };
  }

  const now = Date.now();
  const age = now - parsed.iat;

  if (age < 0 || age > TOKEN_TTL_MS) {
    return {
      ok: false,
      reason: 'Your form session expired. A fresh session has been requested — please click send again.',
      refreshToken: true,
    };
  }

  if (age < MIN_HUMAN_DWELL_MS) {
    return {
      ok: false,
      reason: 'Submission arrived very quickly. Please pause a second and click send again.',
      refreshToken: false,
    };
  }

  if (usedNonces.has(parsed.nonce)) {
    return {
      ok: false,
      reason: 'This submission was already processed. A fresh session is ready if you wish to send another note.',
      refreshToken: true,
    };
  }

  return { ok: true, nonce: parsed.nonce };
}

function stripControlChars(value: string, allowNewlines: boolean): string {
  const withoutNullAndControls = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (!allowNewlines) {
    return withoutNullAndControls.replace(/[\r\n]+/g, ' ').trim();
  }
  return withoutNullAndControls.replace(/\r\n/g, '\n').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  if (email.length > 120 || email.length < 5) return false;
  if (/[\r\n\s]/.test(email)) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email);
}

function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim().toLowerCase()
        : '';
    const directHost = (req.headers.host || '').toLowerCase();
    return originHost === forwardedHost || originHost === directHost;
  } catch {
    return false;
  }
}

function getContactEmailConfig(): {
  apiKey: string;
  toEmail: string;
  fromEmail: string;
} | null {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || '';
  if (!apiKey || !isValidEmail(toEmail)) return null;

  const rawFrom = stripControlChars(process.env.CONTACT_FROM_EMAIL || '', false);
  let fromEmail = 'Wiebe Family Archive <onboarding@resend.dev>';
  if (rawFrom) {
    const formattedMatch = rawFrom.match(/^([^<>]{1,64})\s*<([^<>\s]+)>$/);
    if (formattedMatch && isValidEmail(formattedMatch[2])) {
      const displayName = formattedMatch[1].trim().replace(/["\\]/g, '');
      fromEmail = displayName ? `${displayName} <${formattedMatch[2]}>` : formattedMatch[2];
    } else if (isValidEmail(rawFrom)) {
      fromEmail = `Wiebe Family Archive <${rawFrom}>`;
    }
  }

  return { apiKey, toEmail, fromEmail };
}

async function sendContactEmailViaResend(
  config: { apiKey: string; toEmail: string; fromEmail: string },
  payload: {
    referenceId: string;
    receivedAt: string;
    name: string;
    email: string;
    topic: string;
    subject: string;
    message: string;
  },
): Promise<{ ok: true } | { ok: false; status: number }> {
  const safeNameHtml = escapeHtml(payload.name);
  const safeEmailHtml = escapeHtml(payload.email);
  const safeTopicHtml = escapeHtml(payload.topic);
  const safeSubjectHtml = escapeHtml(payload.subject);
  const safeMessageHtml = escapeHtml(payload.message).replace(/\n/g, '<br />');

  const textBody = [
    `New correspondence from the Wiebe Family Archive`,
    `Reference: ${payload.referenceId}`,
    `Received: ${payload.receivedAt}`,
    `Topic: ${payload.topic}`,
    `From: ${payload.name} <${payload.email}>`,
    `Subject: ${payload.subject}`,
    ``,
    `------------------------------------------------------------`,
    payload.message,
    `------------------------------------------------------------`,
    `Reply directly to this email to respond to ${payload.name}.`,
  ].join('\n');

  const htmlBody = `<!doctype html>
<html>
  <body style="font-family: Georgia, serif; color: #1c1917; background: #fbf9f5; padding: 24px;">
    <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border: 1px solid #e7e5e4; border-radius: 8px; padding: 24px;">
      <p style="font-family: monospace; font-size: 12px; color: #78716c; margin: 0 0 8px;">
        WIEBE FAMILY ARCHIVE · ${escapeHtml(payload.referenceId)}
      </p>
      <h2 style="margin: 0 0 16px; font-size: 20px; color: #1c1917;">${safeSubjectHtml}</h2>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 13px; margin-bottom: 18px;">
        <tr><td style="padding: 4px 0; color: #78716c; width: 90px;">From</td><td style="padding: 4px 0;"><strong>${safeNameHtml}</strong> (${safeEmailHtml})</td></tr>
        <tr><td style="padding: 4px 0; color: #78716c;">Topic</td><td style="padding: 4px 0;">${safeTopicHtml}</td></tr>
        <tr><td style="padding: 4px 0; color: #78716c;">Received</td><td style="padding: 4px 0; font-family: monospace;">${escapeHtml(payload.receivedAt)}</td></tr>
      </table>
      <div style="border-top: 1px solid #e7e5e4; padding-top: 16px; line-height: 1.65; font-size: 15px;">
        ${safeMessageHtml}
      </div>
    </div>
  </body>
</html>`;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.fromEmail,
        to: [config.toEmail],
        reply_to: payload.email,
        subject: `[Wiebe Family Archive · ${payload.topic}] ${payload.subject}`.slice(0, 180),
        text: textBody,
        html: htmlBody,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return { ok: false, status: response.status };
    }
    return { ok: true };
  } catch {
    return { ok: false, status: 0 };
  }
}

function resolvePublicBaseUrl(req: Request): string {
  for (const envCandidate of [process.env.CANONICAL_ORIGIN, process.env.APP_URL]) {
    const configured = envCandidate?.trim();
    if (configured && configured !== 'MY_APP_URL') {
      try {
        const parsed = new URL(configured);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return `${parsed.protocol}//${parsed.host}`;
        }
      } catch {
        // Ignore malformed env var and continue to next candidate
      }
    }
  }
  const forwardedHost =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : '';
  const candidateHost = forwardedHost || req.get('host') || 'www.wiebefamily.org';
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(candidateHost)
    ? candidateHost
    : 'www.wiebefamily.org';
  const forwardedProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim().toLowerCase()
      : req.protocol.toLowerCase();
  const safeProto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : 'https';
  return `${safeProto}://${safeHost}`;
}

async function startServer(): Promise<void> {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers (omits X-Frame-Options so iframe preview embeds cleanly).
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });

  app.use(express.json({ limit: '16kb', strict: true }));

  // Malformed JSON error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      res.status(400).json({ ok: false, error: 'Invalid JSON request payload.' });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
      res.status(413).json({ ok: false, error: 'Message payload exceeds the 16 KB limit.' });
      return;
    }
    next(err);
  });

  // 2026 Google SEO: Preserve ALL 98 legacy .htm & .txt URLs via permanent 301 redirects
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const target = LOWERCASE_REDIRECTS.get(req.path.toLowerCase());
      if (target) {
        res.redirect(301, target);
        return;
      }
    }
    next();
  });

  // Search Engine Crawlability: robots.txt & dynamic XML sitemap covering all 92 verbatim articles
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res.type('text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const safeBaseUrl = escapeHtml(resolvePublicBaseUrl(req));
    const today = new Date().toISOString().split('T')[0];
    const urlEntries = [
      `  <url>\n    <loc>${safeBaseUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      ...Array.from(VALID_GHT_BOOK_IDS).map(
        (bookId) =>
          `  <url>\n    <loc>${safeBaseUrl}/?ght=${encodeURIComponent(bookId)}.1</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.85</priority>\n  </url>`,
      ),
      ...ARCHIVE_MANIFEST.articleIds.map(
        (id) =>
          `  <url>\n    <loc>${safeBaseUrl}/?article=${encodeURIComponent(id)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      ),
    ].join('\n');

    res.type('application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`,
    );
  });

  // Cross-referenced related essays based on shared NT verses, Strong's codes, and topical keywords
  app.get('/api/articles/:id/related', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const id = typeof req.params.id === 'string' ? stripControlChars(req.params.id, false).slice(0, 120) : '';
    const related = RELATED_ESSAYS_BY_ID.get(id) ?? [];
    res.json({ ok: true, id, related });
  });

  // Full 66-book Scripture Index of Essays (Old Testament & New Testament citations across all 100 essays)
  app.get('/api/scripture-index', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      ok: true,
      totalBooksCited: SCRIPTURE_ESSAY_INDEX.totalBooksCited,
      totalEssayLinks: SCRIPTURE_ESSAY_INDEX.totalEssayLinks,
      totalCitations: SCRIPTURE_ESSAY_INDEX.totalCitations,
      books: SCRIPTURE_ESSAY_INDEX.summary,
    });
  });

  app.get('/api/scripture-index/:bookId', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const rawBook =
      typeof req.params.bookId === 'string'
        ? stripControlChars(req.params.bookId, false).toUpperCase().slice(0, 8)
        : '';
    const entry = SCRIPTURE_ESSAY_INDEX.byBookId.get(rawBook);
    if (!entry) {
      res.status(404).json({ ok: false, error: 'Unknown Bible book identifier.' });
      return;
    }
    res.json({
      ok: true,
      book: entry.meta,
      essays: entry.essays,
    });
  });

  // Full-text search across ALL 101 verbatim essays (452,000+ words) with Greek/diacritic normalization,
  // multi-word AND matching, Strong's number support, match counts, and relevance ranking.
  app.get('/api/articles/search', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=180');
    const rawQ = typeof req.query.q === 'string' ? stripControlChars(req.query.q, false) : '';
    const trimmedQ = rawQ.slice(0, 120).trim();
    const normQuery = normalizeForSearch(trimmedQ);

    if (normQuery.length < 2) {
      res.json({ ok: true, query: trimmedQ, total: 0, matches: [] });
      return;
    }

    const rawTerms = normQuery.split(/\s+/).filter((t) => t.length >= 2);
    const terms = rawTerms.length > 0 ? rawTerms : [normQuery];
    // If user typed a pure Strong's number like "4102", also allow matching "g4102" / "h4102"
    const expandedTermVariants = terms.map((term) => {
      if (/^\d{2,4}$/.test(term)) {
        return [term, `g${term}`, `h${term}`];
      }
      if (/^[gh]\d{1,4}$/.test(term)) {
        return [term, term.slice(1)];
      }
      return [term];
    });

    const scoredMatches: {
      id: string;
      snippet: string;
      matchCount: number;
      score: number;
    }[] = [];

    for (const doc of FULL_TEXT_SEARCH_INDEX) {
      const docNormTitle = doc.normTitle;
      const docNormText = doc.normText;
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
          const titleHas = docNormTitle.includes(variant);
          const pos = docNormText.indexOf(variant);
          if (titleHas || pos !== -1) {
            termMatched = true;
            if (pos !== -1 && (bestVariantPos === -1 || pos < bestVariantPos)) {
              bestVariantPos = pos;
              bestVariant = variant;
            }
            if (pos !== -1) {
              // Count occurrences (capped at 999 for speed)
              let cursor = pos;
              let count = 0;
              while (cursor !== -1 && count < 999) {
                count++;
                cursor = docNormText.indexOf(variant, cursor + variant.length);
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

      const exactPhrasePos = docNormText.indexOf(normQuery);
      const titleExact = docNormTitle.includes(normQuery);
      const snippetNeedle = exactPhrasePos !== -1 ? normQuery : firstMatchedVariant;

      let snippet = '';
      if (snippetNeedle) {
        // Compute exact raw offset in plainText so polytonic Greek diacritics never drift snippet boundaries
        const exactPlainPos = findNormalizedPositionInPlainText(doc.plainText, snippetNeedle);
        const safePos = exactPlainPos !== -1 ? exactPlainPos : Math.min(doc.plainText.length, Math.max(0, exactPhrasePos !== -1 ? exactPhrasePos : firstMatchPos));
        const start = Math.max(0, safePos - 70);
        const end = Math.min(doc.plainText.length, safePos + snippetNeedle.length + 125);
        const prefix = start > 0 ? '…' : '';
        const suffix = end < doc.plainText.length ? '…' : '';
        snippet = `${prefix}${doc.plainText.slice(start, end).replace(/\s+/g, ' ').trim()}${suffix}`;
      } else {
        snippet = doc.plainText.slice(0, 185).replace(/\s+/g, ' ').trim() + '…';
      }

      const score =
        (titleExact ? 500 : 0) +
        (exactPhrasePos !== -1 ? 200 : 0) +
        Math.min(totalHits, 150) * 3;

      scoredMatches.push({
        id: doc.id,
        snippet,
        matchCount: Math.max(1, totalHits),
        score,
      });
    }

    scoredMatches.sort((a, b) => b.score - a.score);

    res.json({
      ok: true,
      query: trimmedQ,
      total: scoredMatches.length,
      matches: scoredMatches.map(({ id, snippet, matchCount }) => ({
        id,
        snippet,
        matchCount,
      })),
    });
  });

  // Full 27-book / 7,956-verse New Testament search across GHT hyper-literal & Regular English (WEB).
  app.get('/api/ght/search', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=180');
    const rawQ = typeof req.query.q === 'string' ? stripControlChars(req.query.q, false) : '';
    const trimmedQ = rawQ.slice(0, 120).trim();
    const normQuery = normalizeForSearch(trimmedQ);

    const rawBook =
      typeof req.query.book === 'string' ? stripControlChars(req.query.book, false).toUpperCase() : '';
    const bookFilter = rawBook && VALID_GHT_BOOK_IDS.has(rawBook) ? rawBook : '';

    const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 60;
    const limit = Number.isFinite(rawLimit) ? Math.min(120, Math.max(1, rawLimit)) : 60;

    if (normQuery.length < 2) {
      res.json({
        ok: true,
        query: trimmedQ,
        total: 0,
        shown: 0,
        totalIndexed: ALL_GHT_VERSES_INDEX.length,
        matches: [],
      });
      return;
    }

    const terms = normQuery
      .replace(/[-_]+/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const activeTerms = terms.length > 0 ? terms : [normQuery];

    // Check if query is a Strong's Greek concordance lookup (e.g., "G4102", "4102", "strongs g26")
    const hasExplicitStrongsPrefix = /^(?:strong'?s?\s+|g)/i.test(normQuery);
    const strongsClean = normQuery.replace(/^strong'?s?\s*/i, '').trim();
    const strongsMatch = strongsClean.match(/^g?0*(\d{1,4})$/i);
    const parsedStrongsNum = strongsMatch ? parseInt(strongsMatch[1], 10) : 0;
    const strongsNeedle =
      parsedStrongsNum >= 1 && parsedStrongsNum <= 5624 ? ` g${parsedStrongsNum} ` : null;
    const normGreekQuery = normQuery;

    const scored: { entry: NormalizedGhtVerseEntry; score: number }[] = [];

    if (strongsNeedle && hasExplicitStrongsPrefix) {
      const bucket = STRONGS_TO_VERSES_INDEX.get(parsedStrongsNum) ?? [];
      for (const entry of bucket) {
        if (bookFilter && entry.bookId !== bookFilter) continue;
        scored.push({ entry, score: 250 });
      }
    } else {
      for (const entry of ALL_GHT_VERSES_INDEX) {
        if (bookFilter && entry.bookId !== bookFilter) continue;

        if (strongsNeedle && !hasExplicitStrongsPrefix) {
          // Bare number (e.g. "4102", "666", "1000"): match both Strong's G-codes AND literal numbers in verses
          const strongsHit = entry.strongsTags.includes(strongsNeedle);
          const textHit =
            entry.normGhtClean.includes(strongsClean) ||
            entry.normWeb.includes(strongsClean);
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
        if (entry.normGreek && entry.normGreek.includes(normGreekQuery)) score += 180;
        if (entry.normGhtClean.includes(normQuery) || entry.normGht.includes(normQuery)) score += 120;
        if (entry.normWeb.includes(normQuery)) score += 90;

        scored.push({ entry, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const sliced = scored.slice(0, limit);

    res.json({
      ok: true,
      query: trimmedQ,
      total: scored.length,
      shown: sliced.length,
      totalIndexed: ALL_GHT_VERSES_INDEX.length,
      matches: sliced.map(({ entry }) => ({
        bookId: entry.bookId,
        bookName: entry.bookName,
        chapter: entry.chapter,
        verse: entry.verse,
        reference: entry.reference,
        ght: entry.ght,
        web: entry.web,
        greek: entry.greek,
        greekTokens: entry.greekTokens,
      })),
    });
  });

  // Cross-reference lookup: which of Garth's 100 essays discuss verses in a given NT chapter
  app.get('/api/ght/crossrefs/chapter', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    const rawBook =
      typeof req.query.book === 'string' ? stripControlChars(req.query.book, false).toUpperCase() : '';
    const ch = typeof req.query.chapter === 'string' ? parseInt(req.query.chapter, 10) : NaN;

    if (!rawBook || !VALID_GHT_BOOK_IDS.has(rawBook) || !Number.isFinite(ch) || ch < 1 || ch > 28) {
      res.json({ ok: true, bookId: rawBook, chapter: Number.isFinite(ch) ? ch : 0, verses: {} });
      return;
    }

    const verses = CHAPTER_ESSAY_CROSSREFS.get(`${rawBook}:${ch}`) ?? {};
    res.json({
      ok: true,
      bookId: rawBook,
      chapter: ch,
      verses,
    });
  });

  const findEssaysForStrongs = (code: string, rawLemma: string): EssayCrossRefItem[] => {
    const combined: EssayCrossRefItem[] = [...(STRONGS_ESSAY_CROSSREFS.get(code) ?? [])];
    const seenIds = new Set(combined.map((item) => item.id));

    // Also match Garth's essays that quote the Greek lemma directly (for non-trivial words >= 4 chars),
    // scanning doc.plainText directly so polytonic Greek diacritics never skew snippet offsets or Find highlights.
    const normLemma = normalizeForSearch(rawLemma).replace(/[^α-ω]/g, '');
    if (normLemma.length >= 4) {
      const greekWordRegex = /[\u0370-\u03FF\u1F00-\u1FFF]+/g;
      for (const doc of FULL_TEXT_SEARCH_INDEX) {
        if (doc.id === 'ght-new-testament' || seenIds.has(doc.id)) continue;
        // Fast pre-check against pre-normalized text before scanning plainText
        if (!doc.normText.includes(normLemma)) continue;

        greekWordRegex.lastIndex = 0;
        let match: RegExpExecArray | null = null;
        let matchedIndex = -1;
        let matchedWord = rawLemma;
        while ((match = greekWordRegex.exec(doc.plainText)) !== null) {
          const normWord = normalizeForSearch(match[0]).replace(/[^α-ω]/g, '');
          if (normWord.includes(normLemma)) {
            matchedIndex = match.index;
            matchedWord = match[0];
            break;
          }
        }

        if (matchedIndex !== -1) {
          seenIds.add(doc.id);
          combined.push({
            id: doc.id,
            title: doc.title,
            query: matchedWord,
            snippet: extractCrossRefSnippet(doc.plainText, matchedIndex, matchedWord.length),
          });
          if (combined.length >= 16) break;
        }
      }
    }

    return combined.slice(0, 16);
  };

  // Cross-reference lookup: which of Garth's 100 essays discuss a given Strong's Greek code (or its Greek lemma)
  app.get('/api/ght/crossrefs/strongs', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    const rawCode =
      typeof req.query.code === 'string' ? stripControlChars(req.query.code, false).toUpperCase() : '';
    const codeMatch = rawCode.match(/^G0*(\d{1,4})$/);
    const crossrefNum = codeMatch ? parseInt(codeMatch[1], 10) : 0;
    if (!codeMatch || crossrefNum < 1 || crossrefNum > 5624) {
      res.json({ ok: true, code: rawCode, essays: [] });
      return;
    }

    const code = `G${crossrefNum}`;
    const rawLemma =
      typeof req.query.lemma === 'string' ? stripControlChars(req.query.lemma, false).trim() : '';

    res.json({
      ok: true,
      code,
      essays: findEssaysForStrongs(code, rawLemma).slice(0, 12),
    });
  });

  // Full 27-book Strong's Greek Concordance & Word Study endpoint
  app.get('/api/ght/concordance/strongs', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    const rawCode =
      typeof req.query.code === 'string' ? stripControlChars(req.query.code, false).toUpperCase() : '';
    const codeMatch = rawCode.match(/^G0*(\d{1,4})$/);
    const strongsNum = codeMatch ? parseInt(codeMatch[1], 10) : 0;
    if (!codeMatch || strongsNum < 1 || strongsNum > 5624) {
      res.status(400).json({ ok: false, error: 'Invalid Strong\'s Greek code.' });
      return;
    }

    const code = `G${strongsNum}`;
    const rawLemma =
      typeof req.query.lemma === 'string' ? stripControlChars(req.query.lemma, false).trim() : '';
    const rawBook =
      typeof req.query.book === 'string' ? stripControlChars(req.query.book, false).toUpperCase() : '';
    const bookFilter = rawBook && VALID_GHT_BOOK_IDS.has(rawBook) ? rawBook : '';
    const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 150;
    const limit = Number.isFinite(rawLimit) ? Math.min(300, Math.max(1, rawLimit)) : 150;

    let totalOccurrences = 0;
    let totalVerses = 0;
    let filteredTotal = 0;

    const bookCountsMap = new Map<
      string,
      { bookId: string; bookName: string; verseCount: number; tokenCount: number }
    >();
    const formCounts = new Map<string, number>();
    const occurrences: {
      bookId: string;
      bookName: string;
      chapter: number;
      verse: number;
      reference: string;
      ght: string;
      web: string;
      greek: string;
      greekTokens: [string, number, string][];
      matchedIndices: number[];
    }[] = [];

    const matchingVerses = STRONGS_TO_VERSES_INDEX.get(strongsNum) ?? [];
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

      if (bookFilter && entry.bookId !== bookFilter) continue;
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

    res.json({
      ok: true,
      code,
      totalOccurrences,
      totalVerses,
      bookFilter: bookFilter || null,
      filteredTotal,
      shown: occurrences.length,
      bookBreakdown: Array.from(bookCountsMap.values()),
      greekForms,
      essays: findEssaysForStrongs(code, rawLemma),
      occurrences,
    });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      articles: ARCHIVE_MANIFEST.articleIds.length,
      ghtVerses: ALL_GHT_VERSES_INDEX.length,
      greekVerses: TOTAL_GREEK_VERSES,
      essayCrossRefs: TOTAL_ESSAY_CROSSREFS,
      scriptureBooksCited: SCRIPTURE_ESSAY_INDEX.totalBooksCited,
      scriptureCitations: SCRIPTURE_ESSAY_INDEX.totalCitations,
      legacyRedirects: LOWERCASE_REDIRECTS.size,
      emailDeliveryActive: Boolean(getContactEmailConfig()),
    });
  });

  // Issues a fresh HMAC-signed anti-CSRF & dwell-time token for the contact form.
  app.get('/api/contact/token', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const { token } = createSignedToken();
    res.json({
      ok: true,
      token,
      emailDeliveryActive: Boolean(getContactEmailConfig()),
    });
  });

  // Hardened contact submission endpoint (delivers via Resend when configured, otherwise records verified preview receipt).
  app.post('/api/contact', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    if (req.headers['x-requested-with'] !== 'XMLHttpRequest' || !verifySameOrigin(req)) {
      res.status(403).json({
        ok: false,
        error: 'Request origin check failed. Please submit directly from this page.',
      });
      return;
    }

    const now = Date.now();
    cleanupTransientMaps(now);

    const clientIp = getClientIp(req);
    const history = rateLimitMap.get(clientIp) ?? [];
    const recent = history.filter((t) => now - t < RATE_WINDOW_MS);

    if (recent.length >= RATE_MAX_REQUESTS) {
      const oldestRecent = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldestRecent)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `Too many messages sent recently. Please wait ${Math.ceil(retryAfterSec / 60)} minute(s) before trying again.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ ok: false, error: 'Missing form submission data.' });
      return;
    }

    // Honeypot check (hidden field that legitimate users never fill).
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ ok: false, error: 'Automated submission rejected.' });
      return;
    }

    const tokenCheck = verifySignedToken(typeof body.token === 'string' ? body.token : '');
    if (!tokenCheck.ok) {
      res.status(400).json({
        ok: false,
        error: tokenCheck.reason,
        refreshToken: tokenCheck.refreshToken,
      });
      return;
    }

    const fieldErrors: Record<string, string> = {};

    const rawName = typeof body.name === 'string' ? stripControlChars(body.name, false) : '';
    const rawEmail = typeof body.email === 'string' ? stripControlChars(body.email, false).toLowerCase() : '';
    const rawTopic = typeof body.topic === 'string' ? stripControlChars(body.topic, false) : '';
    const rawSubject = typeof body.subject === 'string' ? stripControlChars(body.subject, false) : '';
    const rawMessage = typeof body.message === 'string' ? stripControlChars(body.message, true) : '';

    if (rawName.length < 2 || rawName.length > 80) {
      fieldErrors.name = 'Please enter your name (2 to 80 characters).';
    }
    if (!isValidEmail(rawEmail)) {
      fieldErrors.email = 'Please provide a valid email address.';
    }
    if (!ALLOWED_TOPICS.has(rawTopic)) {
      fieldErrors.topic = 'Please choose a valid inquiry topic.';
    }
    if (rawSubject.length < 3 || rawSubject.length > 140) {
      fieldErrors.subject = 'Please include a clear subject (3 to 140 characters).';
    }
    if (rawMessage.length < 15 || rawMessage.length > 3000) {
      fieldErrors.message = 'Please enter a message between 15 and 3,000 characters.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(422).json({
        ok: false,
        error: 'Please review the highlighted fields before sending.',
        fieldErrors,
      });
      return;
    }

    // Consume nonce and record rate-limit timestamp before outbound network calls to prevent replay/amplification.
    usedNonces.set(tokenCheck.nonce, now + TOKEN_TTL_MS);
    recent.push(now);
    rateLimitMap.set(clientIp, recent);

    const referenceId = `WFA-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const receivedAt = new Date().toISOString();

    try {
      const emailConfig = getContactEmailConfig();
      let deliveredViaEmail = false;

      if (emailConfig) {
        const sendResult = await sendContactEmailViaResend(emailConfig, {
          referenceId,
          receivedAt,
          name: rawName,
          email: rawEmail,
          topic: rawTopic,
          subject: rawSubject,
          message: rawMessage,
        });
        if (!sendResult.ok) {
          console.warn(`Contact email delivery failed (upstream status ${sendResult.status}).`);
          res.status(502).json({
            ok: false,
            error: 'Could not forward your message to email right now. Please try again in a moment.',
            refreshToken: true,
          });
          return;
        }
        deliveredViaEmail = true;
      }

      const sanitizedRecord: ContactRecord = {
        referenceId,
        receivedAt,
        name: escapeHtml(rawName),
        email: escapeHtml(rawEmail),
        topic: rawTopic,
        subject: escapeHtml(rawSubject),
        message: escapeHtml(rawMessage),
      };

      contactInbox.push(sanitizedRecord);
      if (contactInbox.length > MAX_STORED_RECORDS) {
        contactInbox.shift();
      }

      res.status(201).json({
        ok: true,
        referenceId,
        receivedAt,
        topic: rawTopic,
        deliveredViaEmail,
        summary: deliveredViaEmail
          ? 'Your message was validated and emailed directly to the Wiebe Family Archive.'
          : 'Your message passed all security checks and was logged in preview mode. Live email forwarding activates automatically once the site owner adds delivery credentials.',
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'An unexpected error occurred while processing your message. Please try again.',
        refreshToken: true,
      });
    }
  });

  // Clean JSON 404 for unknown API routes (never falls through to HTML SPA)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      }),
    );
    app.use(
      '/src/assets',
      express.static(path.join(distDir, 'src/assets'), {
        maxAge: '30d',
      }),
    );
    app.use(
      express.static(distDir, {
        maxAge: '1d',
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    const indexPath = path.join(distDir, 'index.html');
    const cachedProdHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';

    app.get('*', (req: Request, res: Response) => {
      if (!cachedProdHtml) {
        res.status(404).send('Build output not found. Run npm run build first.');
        return;
      }

      const baseUrl = resolvePublicBaseUrl(req);
      const articleParam =
        typeof req.query.article === 'string' ? stripControlChars(req.query.article, false).slice(0, 120) : '';
      const matchedDoc = articleParam ? SEARCH_DOC_BY_ID.get(articleParam) : undefined;

      const rawGhtParam =
        !matchedDoc && typeof req.query.ght === 'string'
          ? stripControlChars(req.query.ght, false).slice(0, 40)
          : '';
      const ghtMatch = rawGhtParam.match(/^([A-Z0-9]{2,4})(?:\.(\d{1,3})(?::(\d{1,3}))?)?$/i);
      const ghtBookId = ghtMatch && VALID_GHT_BOOK_IDS.has(ghtMatch[1].toUpperCase()) ? ghtMatch[1].toUpperCase() : '';
      const ghtMaxCh = ghtBookId ? (GHT_BOOK_CHAPTER_COUNTS.get(ghtBookId) ?? 1) : 0;
      const ghtChRaw = ghtMatch?.[2] ? parseInt(ghtMatch[2], 10) : null;
      const ghtChapter = ghtChRaw && ghtChRaw >= 1 && ghtChRaw <= ghtMaxCh ? ghtChRaw : null;
      const ghtVerseRaw = ghtMatch?.[3] ? parseInt(ghtMatch[3], 10) : null;
      const ghtVerse = ghtVerseRaw && ghtVerseRaw >= 1 && ghtVerseRaw <= 176 ? ghtVerseRaw : null;

      const normalizedGhtParam = ghtBookId
        ? `${ghtBookId}${ghtChapter ? `.${ghtChapter}${ghtVerse ? `:${ghtVerse}` : ''}` : ''}`
        : '';

      const canonicalUrl = matchedDoc
        ? `${baseUrl}/?article=${encodeURIComponent(matchedDoc.id)}`
        : normalizedGhtParam
          ? `${baseUrl}/?ght=${encodeURIComponent(normalizedGhtParam)}`
          : `${baseUrl}/`;
      const ogImageUrl = `${baseUrl}/og-card.jpg`;

      const safeCanonical = escapeHtml(canonicalUrl);
      const safeOgImage = escapeHtml(ogImageUrl);

      let html = cachedProdHtml
        .replace(
          /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
          () => `<link rel="canonical" href="${safeCanonical}" />`,
        )
        .replace(
          /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:url" content="${safeCanonical}" />`,
        )
        .replace(
          /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:image" content="${safeOgImage}" />`,
        )
        .replace(
          /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="twitter:image" content="${safeOgImage}" />`,
        );

      let customTitle = '';
      let customDesc = '';
      let customOgType = '';

      if (matchedDoc) {
        customTitle = `${matchedDoc.title} — Wiebe Family Archive`;
        const excerpt = matchedDoc.plainText.replace(/\s+/g, ' ').trim().slice(0, 155);
        customDesc = excerpt.length >= 155 ? `${excerpt.replace(/\s+\S*$/, '')}…` : excerpt;
        customOgType = 'article';
      } else if (ghtBookId) {
        const bookName = GHT_BOOK_NAMES_BY_ID.get(ghtBookId) ?? ghtBookId;
        const refLabel = ghtChapter
          ? `${bookName} ${ghtChapter}${ghtVerse ? `:${ghtVerse}` : ''}`
          : bookName;
        customTitle = `${refLabel} — GHT New Testament | Wiebe Family Archive`;
        customDesc = `Read ${refLabel} in Garth's Hyper-literal Translation (GHT) side-by-side with Regular English (WEB), Byzantine Koine Greek, Strong's numbers, and grammar parsing.`;
      }

      if (customTitle && customDesc) {
        const safeTitle = escapeHtml(customTitle);
        const safeDesc = escapeHtml(customDesc);
        html = html
          .replace(/<title>[^<]*<\/title>/, () => `<title>${safeTitle}</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
            () => `<meta name="description" content="${safeDesc}" />`,
          )
          .replace(
            /<meta property="og:title" content="[^"]*"\s*\/?>/,
            () => `<meta property="og:title" content="${safeTitle}" />`,
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
            () => `<meta property="og:description" content="${safeDesc}" />`,
          )
          .replace(
            /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
            () => `<meta name="twitter:title" content="${safeTitle}" />`,
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
            () => `<meta name="twitter:description" content="${safeDesc}" />`,
          );
        if (customOgType) {
          html = html.replace(
            /<meta property="og:type" content="[^"]*"\s*\/?>/,
            () => `<meta property="og:type" content="${customOgType}" />`,
          );
        }
      }

      res.type('text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(html);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Wiebe Family Archive server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
