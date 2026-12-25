import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

interface ArchiveManifest {
  articleIds: string[];
  redirects: Record<string, string>;
}

interface SearchDocEntry {
  id: string;
  title: string;
  plainText: string;
}

interface NormalizedSearchDocEntry extends SearchDocEntry {
  normTitle: string;
  normText: string;
}

interface GhtIndexFile {
  books: { bookId: string; name: string; chapters: number; verses: number }[];
}

interface EssayCrossRefItem {
  id: string;
  title: string;
  query: string;
  snippet: string;
}

interface RelatedEssayRecommendation {
  id: string;
  sharedRefs: string[];
}

interface BibleBookCatalogEntry {
  bookId: string;
  name: string;
  shortName: string;
  testament: 'OT' | 'NT';
  chapters: number;
  aliases: string[];
}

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

function normalizeBasePath(raw?: string): string {
  const trimmed = (raw || '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function normalizeSiteOrigin(raw?: string): string {
  const fallback = 'https://www.wiebefamily.org';
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }
  return fallback;
}

function normalizeCustomDomain(raw?: string): string {
  const trimmed = (raw || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  if (!trimmed) return '';
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function resolveCustomDomain(rootDir: string): string {
  const fromEnv = normalizeCustomDomain(process.env.CUSTOM_DOMAIN);
  if (fromEnv) return fromEnv;
  const cnamePath = path.resolve(rootDir, 'CNAME');
  if (fs.existsSync(cnamePath)) {
    const firstLine = fs.readFileSync(cnamePath, 'utf8').split(/\r?\n/)[0];
    return normalizeCustomDomain(firstLine);
  }
  return '';
}

function loadJsonFile<T>(relPath: string, fallback: T): T {
  const fullPath = path.resolve(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) return fallback;
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
}

function writeJsonFile(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

function extractCrossRefSnippet(plainText: string, index: number, matchLen: number): string {
  const start = Math.max(0, index - 58);
  const end = Math.min(plainText.length, index + matchLen + 105);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < plainText.length ? '…' : '';
  return `${prefix}${plainText.slice(start, end).replace(/\s+/g, ' ').trim()}${suffix}`;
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

const CANONICAL_BIBLE_BOOKS: BibleBookCatalogEntry[] = [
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

function resolveTargetWithBase(target: string, basePath: string): string {
  const cleanTarget = target.startsWith('/') ? target.slice(1) : target;
  return `${basePath}${cleanTarget}`;
}

function buildRedirectStubHtml(targetUrl: string): string {
  const safeAttr = escapeHtml(targetUrl);
  const safeJs = JSON.stringify(targetUrl);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting — Wiebe Family Archive</title>
    <meta http-equiv="refresh" content="0; url=${safeAttr}" />
    <link rel="canonical" href="${safeAttr}" />
    <script>
      window.location.replace(${safeJs});
    </script>
  </head>
  <body style="font-family: Georgia, serif; padding: 2rem; color: #1a1a1a; background: #fafaf8;">
    <p>Redirecting to the Wiebe Family Archive… <a href="${safeAttr}">Continue here</a>.</p>
  </body>
</html>
`;
}

function buildSmart404Html(basePath: string, redirects: Record<string, string>): string {
  const lowerMap: Record<string, string> = {};
  for (const [legacyPath, target] of Object.entries(redirects)) {
    lowerMap[legacyPath.toLowerCase()] = target;
  }
  const safeBase = escapeHtml(basePath);
  const serializedMap = JSON.stringify(lowerMap).replace(/</g, '\\u003c');
  const serializedBase = JSON.stringify(basePath);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting — Wiebe Family Archive</title>
    <script>
      (function () {
        var base = ${serializedBase};
        var map = ${serializedMap};
        var pathname = window.location.pathname || '/';
        try {
          pathname = decodeURIComponent(pathname);
        } catch (e) {}
        var rel = pathname;
        if (base !== '/' && rel.toLowerCase().indexOf(base.toLowerCase()) === 0) {
          rel = '/' + rel.slice(base.length);
        }
        var key = rel.toLowerCase();
        var target = map[key] || map[key.replace(/\\/+$/, '')];
        if (target) {
          var clean = target.charAt(0) === '/' ? target.slice(1) : target;
          window.location.replace(base + clean);
        } else {
          window.location.replace(base);
        }
      })();
    </script>
    <meta http-equiv="refresh" content="2; url=${safeBase}" />
  </head>
  <body style="font-family: Georgia, serif; padding: 2rem; color: #1a1a1a; background: #fafaf8;">
    <p>Returning to the Wiebe Family Archive… <a href="${safeBase}">Open the archive</a>.</p>
  </body>
</html>
`;
}

function main(): void {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory not found. Run Vite build before build-pages-static.ts.');
  }

  const customDomain = resolveCustomDomain(ROOT_DIR);
  const basePath = customDomain ? '/' : normalizeBasePath(process.env.VITE_BASE_PATH);
  const siteOrigin = customDomain
    ? `https://${customDomain}`
    : normalizeSiteOrigin(process.env.SITE_ORIGIN || process.env.CANONICAL_ORIGIN);
  const publicBaseUrl = `${siteOrigin}${basePath}`.replace(/\/+$/, '');

  const manifest = loadJsonFile<ArchiveManifest>('data/archive-manifest.json', {
    articleIds: [],
    redirects: {},
  });
  const searchDocsRaw = loadJsonFile<SearchDocEntry[]>('data/search-index.json', []);
  const ghtIndex = loadJsonFile<GhtIndexFile>('public/ght/index.json', { books: [] });

  const searchDocs: NormalizedSearchDocEntry[] = searchDocsRaw.map((doc) => ({
    ...doc,
    normTitle: normalizeForSearch(doc.title),
    normText: normalizeForSearch(doc.plainText),
  }));

  const ghtChapterCounts = new Map<string, number>(
    ghtIndex.books.map((b) => [b.bookId, b.chapters]),
  );

  // 1. Copy search-index.json into dist/static-api/search-index.json
  const staticApiDir = path.join(DIST_DIR, 'static-api');
  fs.mkdirSync(staticApiDir, { recursive: true });
  writeJsonFile(path.join(staticApiDir, 'search-index.json'), searchDocsRaw);

  // 2. Build Chapter & Strong's Cross-References
  const byChapter = new Map<string, Record<string, EssayCrossRefItem[]>>();
  const byStrongs = new Map<string, EssayCrossRefItem[]>();

  for (const doc of searchDocs) {
    if (doc.id === 'ght-new-testament') continue;

    const seenVerseKeysForDoc = new Set<string>();
    for (const m of doc.plainText.matchAll(SERVER_NT_REF_REGEX)) {
      const rawMatch = m[0];
      const matchIdx = m.index ?? 0;
      const rawBook = normalizeBibleBookKey(m[1]);
      const bookId = NT_ALIAS_TO_BOOK_ID[rawBook];
      if (!bookId) continue;

      const maxChapters = ghtChapterCounts.get(bookId) ?? 28;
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
      }
    }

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

  // Write per-book chapter cross-refs (dist/static-api/chapter-crossrefs/<BOOK>.json)
  const chapterRefsDir = path.join(staticApiDir, 'chapter-crossrefs');
  fs.mkdirSync(chapterRefsDir, { recursive: true });
  for (const book of ghtIndex.books) {
    const bookChapters: Record<string, Record<string, EssayCrossRefItem[]>> = {};
    for (let ch = 1; ch <= book.chapters; ch++) {
      const chData = byChapter.get(`${book.bookId}:${ch}`);
      if (chData && Object.keys(chData).length > 0) {
        bookChapters[String(ch)] = chData;
      }
    }
    writeJsonFile(path.join(chapterRefsDir, `${book.bookId}.json`), bookChapters);
  }

  // Write Strong's cross-refs (dist/static-api/strongs-crossrefs.json), including both
  // explicit G#### citations and Greek lemma quotes (>= 4 Greek letters) for parity with server.ts
  const fullGreekDict = loadJsonFile<Record<string, [string, string, string, string]>>(
    'public/ght/strongs-greek.json',
    {},
  );
  const docsWithGreek = searchDocs.filter(
    (doc) => doc.id !== 'ght-new-testament' && /[\u0370-\u03FF\u1F00-\u1FFF]/.test(doc.plainText),
  );
  const greekWordRegex = /[\u0370-\u03FF\u1F00-\u1FFF]+/g;

  const strongsCrossRefsObj: Record<string, EssayCrossRefItem[]> = {};
  const allStrongsKeys = new Set<string>([
    ...byStrongs.keys(),
    ...Object.keys(fullGreekDict),
  ]);

  for (const rawKey of allStrongsKeys) {
    const code = rawKey.toUpperCase();
    const combined: EssayCrossRefItem[] = [...(byStrongs.get(code) ?? [])];
    const seenIds = new Set(combined.map((item) => item.id));

    const rawLemma = fullGreekDict[code]?.[0] ?? '';
    const normLemma = normalizeForSearch(rawLemma).replace(/[^α-ω]/g, '');
    if (normLemma.length >= 4 && combined.length < 16) {
      for (const doc of docsWithGreek) {
        if (seenIds.has(doc.id)) continue;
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

    if (combined.length > 0) {
      strongsCrossRefsObj[code] = combined.slice(0, 16);
    }
  }
  writeJsonFile(path.join(staticApiDir, 'strongs-crossrefs.json'), strongsCrossRefsObj);

  // 3. Build 66-book Scripture Index of Essays
  const aliasToBook = new Map<string, BibleBookCatalogEntry>();
  const allPatterns: string[] = [];
  for (const book of CANONICAL_BIBLE_BOOKS) {
    for (const alias of book.aliases) {
      aliasToBook.set(normalizeBibleBookKey(alias), book);
      const escaped = alias
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\s+/g, '\\s+');
      allPatterns.push(`${escaped}\\.?`);
    }
  }
  allPatterns.sort((a, b) => b.length - a.length);
  const fullBibleRefRegex = new RegExp(
    `\\b(${allPatterns.join('|')})\\s+(\\d{1,3}):(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?\\b`,
    'g',
  );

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

  for (const doc of searchDocs) {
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

  const scriptureIndexDir = path.join(staticApiDir, 'scripture-index');
  fs.mkdirSync(scriptureIndexDir, { recursive: true });
  const summary: ScriptureBookIndexSummary[] = [];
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

    writeJsonFile(path.join(scriptureIndexDir, `${book.bookId}.json`), {
      ok: true,
      book: meta,
      essays,
    });
  }

  writeJsonFile(path.join(staticApiDir, 'scripture-index.json'), {
    ok: true,
    totalBooksCited,
    totalEssayLinks,
    totalCitations,
    books: summary,
  });

  // 4. Build Related Essays Map
  const versesByDoc = new Map<string, Set<string>>();
  const chaptersByDoc = new Map<string, Set<string>>();
  const strongsByDoc = new Map<string, Set<string>>();
  const keywordsByDoc = new Map<string, Set<string>>();

  for (const doc of searchDocs) {
    versesByDoc.set(doc.id, new Set());
    chaptersByDoc.set(doc.id, new Set());
    strongsByDoc.set(doc.id, new Set());
    const words = doc.normTitle
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !RELATED_TITLE_STOPWORDS.has(w));
    keywordsByDoc.set(doc.id, new Set(words));
  }

  for (const [chapterKey, verseMap] of byChapter.entries()) {
    for (const [vStr, items] of Object.entries(verseMap)) {
      const fullKey = `${chapterKey}:${vStr}`;
      for (const item of items) {
        versesByDoc.get(item.id)?.add(fullKey);
        chaptersByDoc.get(item.id)?.add(chapterKey);
      }
    }
  }

  for (const [code, items] of byStrongs.entries()) {
    for (const item of items) {
      strongsByDoc.get(item.id)?.add(code);
    }
  }

  const formatVerseKey = (key: string): string => {
    const [bookId, ch, v] = key.split(':');
    return `${BOOK_ID_TO_DISPLAY[bookId] ?? bookId} ${ch}:${v}`;
  };

  const relatedEssaysObj: Record<string, RelatedEssayRecommendation[]> = {};
  const docIds = searchDocs.map((d) => d.id);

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
            if (sharedRefs.length < 3) sharedRefs.push(formatVerseKey(vKey));
          }
        }
      }

      const tgtStrongs = strongsByDoc.get(targetId);
      if (tgtStrongs && srcStrongs.size > 0) {
        for (const code of srcStrongs) {
          if (tgtStrongs.has(code)) {
            score += 3;
            if (sharedRefs.length < 3) sharedRefs.push(code);
          }
        }
      }

      const tgtChapters = chaptersByDoc.get(targetId);
      if (tgtChapters && srcChapters.size > 0) {
        for (const chKey of srcChapters) {
          if (tgtChapters.has(chKey)) score += 1;
        }
      }

      const tgtKeywords = keywordsByDoc.get(targetId);
      if (tgtKeywords && srcKeywords.size > 0) {
        for (const kw of srcKeywords) {
          if (tgtKeywords.has(kw)) score += 3.5;
        }
      }

      if (score > 0) {
        candidates.push({ id: targetId, score, sharedRefs });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    relatedEssaysObj[sourceId] = candidates
      .slice(0, 4)
      .map(({ id, sharedRefs }) => ({ id, sharedRefs }));
  }

  writeJsonFile(path.join(staticApiDir, 'related-essays.json'), relatedEssaysObj);

  // 5. Generate dist/.nojekyll so GitHub Pages serves everything untouched
  fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  // 5b. Emit dist/CNAME when CUSTOM_DOMAIN (or root CNAME) is configured
  const distCnamePath = path.join(DIST_DIR, 'CNAME');
  if (customDomain) {
    fs.writeFileSync(distCnamePath, `${customDomain}\n`, 'utf8');
  } else if (fs.existsSync(distCnamePath)) {
    fs.rmSync(distCnamePath, { force: true });
  }

  // 6. Generate static robots.txt & sitemap.xml
  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${publicBaseUrl}/sitemap.xml`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  const today = new Date().toISOString().slice(0, 10);
  const sitemapUrls: { loc: string; priority: string; changefreq: string }[] = [
    { loc: `${publicBaseUrl}/`, priority: '1.0', changefreq: 'weekly' },
  ];
  for (const id of manifest.articleIds) {
    sitemapUrls.push({
      loc: `${publicBaseUrl}/?article=${encodeURIComponent(id)}`,
      priority: '0.8',
      changefreq: 'monthly',
    });
  }
  for (const b of ghtIndex.books) {
    sitemapUrls.push({
      loc: `${publicBaseUrl}/?ght=${encodeURIComponent(`${b.bookId}.1`)}`,
      priority: '0.7',
      changefreq: 'monthly',
    });
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // 7. Generate HTML redirect stubs for legacy .htm/.html URLs
  // Note: legacy .txt URLs (e.g. candle.txt, baptizo.txt) are intentionally NOT written as .txt files
  // because GitHub Pages serves .txt with Content-Type: text/plain; instead they fall through cleanly
  // to dist/404.html (served as text/html), which immediately redirects them via its embedded lookup map.
  let redirectCount = 0;
  for (const [legacyPath, target] of Object.entries(manifest.redirects)) {
    const cleanRel = legacyPath.replace(/^\/+/, '');
    if (
      !cleanRel ||
      cleanRel.includes('..') ||
      cleanRel.toLowerCase() === 'index.html' ||
      !/\.html?$/i.test(cleanRel)
    ) {
      continue;
    }
    const stubFile = path.resolve(DIST_DIR, cleanRel);
    if (!stubFile.startsWith(DIST_DIR + path.sep)) continue;
    fs.mkdirSync(path.dirname(stubFile), { recursive: true });
    const resolvedTarget = resolveTargetWithBase(target, basePath);
    fs.writeFileSync(stubFile, buildRedirectStubHtml(resolvedTarget), 'utf8');
    redirectCount++;
  }

  // 8. Generate smart case-insensitive 404.html fallback
  fs.writeFileSync(
    path.join(DIST_DIR, '404.html'),
    buildSmart404Html(basePath, manifest.redirects),
    'utf8',
  );

  // 9. Rewrite root-relative icon & social meta URLs in dist/index.html for subpath & custom-domain safety
  const distIndexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(distIndexPath)) {
    const safeCanonical = escapeHtml(`${publicBaseUrl}/`);
    const safeOgImage = escapeHtml(`${publicBaseUrl}/og-card.jpg`);
    let html = fs.readFileSync(distIndexPath, 'utf8');

    html = html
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
      )
      .replace(
        /href="\/(apple-touch-icon\.png|icon\.svg|pwa-192x192\.png)"/g,
        (_m, file: string) => `href="${escapeHtml(`${basePath}${file}`)}"`,
      );

    fs.writeFileSync(distIndexPath, html, 'utf8');
  }

  const cnameNote = customDomain ? `, CNAME="${customDomain}"` : '';
  console.log(
    `GitHub Pages static bundle ready (base="${basePath}", origin="${siteOrigin}"${cnameNote}): ` +
      `${totalBooksCited} cited Bible books, ${Object.keys(relatedEssaysObj).length} related maps, ` +
      `${redirectCount} legacy redirect stubs, 404.html, robots.txt, and sitemap.xml.`,
  );
}

main();
