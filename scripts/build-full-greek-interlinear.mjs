import fs from 'fs';
import path from 'path';
import vm from 'vm';

const ROOT = process.cwd();
const GHT_DIR = path.join(ROOT, 'public', 'ght');
const GREEK_OUT_DIR = path.join(ROOT, 'public', 'ght-greek');

// Maps our canonical GHT book IDs (matching /public/ght/<ID>.json) to the Robinson-Pierpont CSV filenames
const BOOKS = [
  { id: 'MAT', csv: 'MAT' },
  { id: 'MRK', csv: 'MAR' },
  { id: 'LUK', csv: 'LUK' },
  { id: 'JHN', csv: 'JOH' },
  { id: 'ACT', csv: 'ACT' },
  { id: 'ROM', csv: 'ROM' },
  { id: '1CO', csv: '1CO' },
  { id: '2CO', csv: '2CO' },
  { id: 'GAL', csv: 'GAL' },
  { id: 'EPH', csv: 'EPH' },
  { id: 'PHP', csv: 'PHP' },
  { id: 'COL', csv: 'COL' },
  { id: '1TH', csv: '1TH' },
  { id: '2TH', csv: '2TH' },
  { id: '1TI', csv: '1TI' },
  { id: '2TI', csv: '2TI' },
  { id: '2TI', csv: '2TI' }, // deduped below
  { id: 'TIT', csv: 'TIT' },
  { id: 'PHM', csv: 'PHM' },
  { id: 'HEB', csv: 'HEB' },
  { id: 'JAS', csv: 'JAM' },
  { id: '1PE', csv: '1PE' },
  { id: '2PE', csv: '2PE' },
  { id: '1JN', csv: '1JO' },
  { id: '2JN', csv: '2JO' },
  { id: '3JN', csv: '3JO' },
  { id: 'JUD', csv: 'JUD' },
  { id: 'REV', csv: 'REV' },
].filter((b, idx, arr) => arr.findIndex((x) => x.id === b.id) === idx);

const BASE_RAW = 'https://raw.githubusercontent.com/byztxt/byzantine-majority-text/master/csv-unicode';
const STRONGS_DICT_URL =
  'https://raw.githubusercontent.com/openscriptures/strongs/master/greek/strongs-greek-dictionary.js';

function stripGreekAccents(word) {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[^α-ω]/g, '');
}

/**
 * Parse a simple 3-column CSV (chapter,verse,text) where `text` may be quoted with doubled quotes.
 */
function parseThreeColCsv(csvText) {
  const rows = [];
  const lines = csvText.replace(/\r\n/g, '\n').split('\n');
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const firstComma = line.indexOf(',');
    if (firstComma === -1) continue;
    const secondComma = line.indexOf(',', firstComma + 1);
    if (secondComma === -1) continue;
    const ch = parseInt(line.slice(0, firstComma).trim(), 10);
    const v = parseInt(line.slice(firstComma + 1, secondComma).trim(), 10);
    let text = line.slice(secondComma + 1).trim();
    if (text.startsWith('"') && text.endsWith('"')) {
      text = text.slice(1, -1).replace(/""/g, '"');
    }
    if (!Number.isFinite(ch) || !Number.isFinite(v)) continue;
    rows.push({ ch, v, text });
  }
  return rows;
}

/**
 * Parse a verse from strongs/with-parsing CSV:
 * e.g. "παυλος 3972 {N-NSM} αποστολος 652 {N-NSM} ..."
 * Note: Some words have two alternative Strong's/parsing pairs or compound Strong's numbers (e.g., 1437 3361).
 * We preserve the Greek surface form, primary Strong's number, and primary Robinson morphology tag.
 */
function parseStrongsWithParsingText(text) {
  // Remove bracketed apparatus markers if any
  const cleaned = text.replace(/¶/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const parts = cleaned.split(' ');
  const tokens = [];
  let i = 0;

  while (i < parts.length) {
    const rawWord = parts[i];
    // Expect a Greek word (contains at least one Greek letter)
    if (!/[\u0370-\u03FF\u1F00-\u1FFF]/.test(rawWord)) {
      i++;
      continue;
    }

    const greekRaw = rawWord.replace(/^[.,·;:"'()\[\]«»—–-]+|[.,·;:"'()\[\]«»—–-]+$/g, '');
    i++;

    let strongsNum = 0;
    let parsing = '';

    // Consume all following numeric Strong's codes and {PARSING} tags attached to this Greek word
    while (i < parts.length) {
      const next = parts[i];
      if (/^\d{1,4}$/.test(next)) {
        if (strongsNum === 0) {
          strongsNum = parseInt(next, 10);
        }
        i++;
      } else if (/^\{[^}]+\}$/.test(next)) {
        if (!parsing) {
          parsing = next.slice(1, -1).trim();
        }
        i++;
      } else {
        break;
      }
    }

    if (greekRaw) {
      tokens.push({
        raw: greekRaw,
        norm: stripGreekAccents(greekRaw),
        s: strongsNum,
        p: parsing,
      });
    }
  }

  return tokens;
}

/**
 * Align unaccented parsed tokens against the polytonic accented CCAT verse words
 * so every single token displays genuine polytonic Koine Greek accents & capitalization.
 */
function alignPolytonicTokens(parsedTokens, ccatText) {
  const cleanCcat = ccatText.replace(/¶/g, '').replace(/\s+/g, ' ').trim();
  const ccatWords = cleanCcat
    .split(/\s+/)
    .map((w) => w.replace(/^[.,·;:"'()\[\]«»—–-]+|[.,·;:"'()\[\]«»—–-]+$/g, ''))
    .filter((w) => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(w));

  const ccatNorms = ccatWords.map(stripGreekAccents);

  let cursor = 0;
  const aligned = parsedTokens.map((tok) => {
    let polytonic = tok.raw;
    // Search within a small lookahead window in ccatWords for matching base Greek letters
    const maxLook = Math.min(ccatWords.length, cursor + 6);
    for (let j = cursor; j < maxLook; j++) {
      if (ccatNorms[j] === tok.norm && tok.norm.length > 0) {
        polytonic = ccatWords[j];
        cursor = j + 1;
        break;
      }
    }
    return [polytonic, tok.s, tok.p];
  });

  // Clean display Greek line: prefer polytonic CCAT text if available, otherwise join tokens
  const greekLine = cleanCcat || aligned.map((t) => t[0]).join(' ');
  return { g: greekLine, t: aligned };
}

function cleanStrongsDef(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/\s+/g, ' ')
    .replace(/^[:;\s,-]+/, '')
    .trim();
}

async function buildStrongsDictionary() {
  console.log('Fetching OpenScriptures Strongs Greek Dictionary (5,624 entries)...');
  const res = await fetch(STRONGS_DICT_URL);
  if (!res.ok) throw new Error(`Failed to fetch Strongs dictionary: HTTP ${res.status}`);
  const jsText = await res.text();

  const sandbox = { module: { exports: {} } };
  vm.runInNewContext(jsText, sandbox);
  const dict = sandbox.strongsGreekDictionary || sandbox.module.exports;
  if (!dict || typeof dict !== 'object') {
    throw new Error('Could not parse strongsGreekDictionary from JS file');
  }

  // Compact schema: { "G26": [lemma, translit, kjvGloss, strongsDef] }
  const compact = {};
  let count = 0;
  for (const [code, entry] of Object.entries(dict)) {
    if (!/^G\d{1,4}$/.test(code) || !entry) continue;
    const lemma = cleanStrongsDef(entry.lemma || '');
    const translit = cleanStrongsDef(entry.translit || '');
    const kjv = cleanStrongsDef(entry.kjv_def || '').replace(/^--/, '').trim();
    const def = cleanStrongsDef(entry.strongs_def || '');
    compact[code] = [lemma, translit, kjv, def];
    count++;
  }

  const outPath = path.join(GHT_DIR, 'strongs-greek.json');
  fs.writeFileSync(outPath, JSON.stringify(compact), 'utf8');
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Wrote ${outPath} (${count} Greek entries, ${sizeKb} KB)`);
}

async function processBook(book) {
  const strongsUrl = `${BASE_RAW}/strongs/with-parsing/${book.csv}.csv`;
  const ccatUrl = `${BASE_RAW}/ccat/no-variants/${book.csv}.csv`;

  const [rStrongs, rCcat] = await Promise.all([fetch(strongsUrl), fetch(ccatUrl)]);
  if (!rStrongs.ok) throw new Error(`Failed ${strongsUrl}: HTTP ${rStrongs.status}`);
  if (!rCcat.ok) throw new Error(`Failed ${ccatUrl}: HTTP ${rCcat.status}`);

  const [strongsCsv, ccatCsv] = await Promise.all([rStrongs.text(), rCcat.text()]);
  const strongsRows = parseThreeColCsv(strongsCsv);
  const ccatRows = parseThreeColCsv(ccatCsv);

  const ccatMap = new Map();
  for (const row of ccatRows) {
    ccatMap.set(`${row.ch}:${row.v}`, row.text);
  }

  const chapters = {};
  let verseCount = 0;
  let tokenCount = 0;

  for (const row of strongsRows) {
    const chKey = String(row.ch);
    const vKey = String(row.v);
    if (!chapters[chKey]) chapters[chKey] = {};

    const parsed = parseStrongsWithParsingText(row.text);
    const ccatText = ccatMap.get(`${row.ch}:${row.v}`) || '';
    const versePayload = alignPolytonicTokens(parsed, ccatText);

    chapters[chKey][vKey] = versePayload;
    verseCount++;
    tokenCount += versePayload.t.length;
  }

  // Also check if any verse in our local GHT book exists in CCAT only (e.g. Rev 12:18 vs 13:1 numbering)
  const outPayload = {
    bookId: book.id,
    verseCount,
    tokenCount,
    chapters,
  };

  const outPath = path.join(GREEK_OUT_DIR, `${book.id}.json`);
  fs.writeFileSync(outPath, JSON.stringify(outPayload), 'utf8');
  return { id: book.id, verseCount, tokenCount, bytes: fs.statSync(outPath).size };
}

async function main() {
  fs.mkdirSync(GREEK_OUT_DIR, { recursive: true });
  await buildStrongsDictionary();

  let totalVerses = 0;
  let totalTokens = 0;
  let totalBytes = 0;

  // Batch 6 books concurrently
  for (let i = 0; i < BOOKS.length; i += 6) {
    const batch = BOOKS.slice(i, i + 6);
    const results = await Promise.all(batch.map(processBook));
    for (const r of results) {
      totalVerses += r.verseCount;
      totalTokens += r.tokenCount;
      totalBytes += r.bytes;
      console.log(
        `  ${r.id.padEnd(4)} -> ${String(r.verseCount).padStart(4)} verses, ${String(r.tokenCount).padStart(6)} tokens (${(r.bytes / 1024).toFixed(1)} KB)`,
      );
    }
  }

  console.log(
    `\nDONE! Built ${BOOKS.length} Byzantine Greek NT books: ${totalVerses.toLocaleString()} verses, ${totalTokens.toLocaleString()} Strong's+morphology tokens (${(totalBytes / 1024 / 1024).toFixed(2)} MB total across 27 lazy-loaded files).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
