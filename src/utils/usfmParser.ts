import type { GhtInterlinearToken, GhtVerse } from '../data/ghtNewTestament';

export interface ParsedUsfmBook {
  bookCode: string;
  bookName: string;
  chapters: number[];
  verses: GhtVerse[];
}

const MAX_USFM_BYTES = 5 * 1024 * 1024; // 5 MB safety bound

const USFM_BOOK_NAMES: Record<string, string> = {
  MAT: 'Matthew',
  MRK: 'Mark',
  LUK: 'Luke',
  JHN: 'John',
  ACT: 'Acts',
  ROM: 'Romans',
  '1CO': '1 Corinthians',
  '2CO': '2 Corinthians',
  GAL: 'Galatians',
  EPH: 'Ephesians',
  PHP: 'Philippians',
  COL: 'Colossians',
  '1TH': '1 Thessalonians',
  '2TH': '2 Thessalonians',
  '1TI': '1 Timothy',
  '2TI': '2 Timothy',
  TIT: 'Titus',
  PHM: 'Philemon',
  HEB: 'Hebrews',
  JAS: 'James',
  '1PE': '1 Peter',
  '2PE': '2 Peter',
  '1JN': '1 John',
  '2JN': '2 John',
  '3JN': '3 John',
  JUD: 'Jude',
  REV: 'Revelation',
};

function stripUsfmFootnotes(raw: string): string {
  return raw
    .replace(/\\f\b[\s\S]*?\\f\*/g, '')
    .replace(/\\x\b[\s\S]*?\\x\*/g, '');
}

function parseWordTokens(verseText: string): { cleanText: string; tokens: GhtInterlinearToken[] } {
  const tokens: GhtInterlinearToken[] = [];
  const wordRegex = /\\w\s+([^|\\]+?)(?:\|([^\\]+?))?\\w\*/g;

  let hasStructuredWords = false;
  const cleanParts: string[] = [];
  let lastIndex = 0;

  let match = wordRegex.exec(verseText);
  while (match !== null) {
    hasStructuredWords = true;
    const before = verseText.slice(lastIndex, match.index);
    if (before) cleanParts.push(before);

    const surface = match[1].trim();
    const attrs = match[2] ?? '';
    cleanParts.push(surface);

    const strongMatch = attrs.match(/(?:strong|x-strong)="?([GH]\d+)"?/i);
    const lemmaMatch = attrs.match(/(?:lemma|x-lemma)="?([^"|\s]+)"?/i);
    const morphMatch = attrs.match(/(?:x-morph|morph)="?([^"|]+)"?/i);

    tokens.push({
      greek: lemmaMatch ? lemmaMatch[1] : '—',
      transliteration: strongMatch ? strongMatch[1].toUpperCase() : '—',
      english: surface,
      strongs: strongMatch ? strongMatch[1].toUpperCase() : 'USFM',
      parsing: morphMatch ? morphMatch[1].trim() : 'Imported USFM Token',
      note: 'Imported directly from user-supplied GHT USFM source file.',
    });

    lastIndex = wordRegex.lastIndex;
    match = wordRegex.exec(verseText);
  }

  if (hasStructuredWords) {
    cleanParts.push(verseText.slice(lastIndex));
  }

  const rawCombined = hasStructuredWords ? cleanParts.join('') : verseText;
  const cleanText = rawCombined
    .replace(/\\add\s+([\s\S]*?)\\add\*/g, '[$1]')
    .replace(/\\[a-z0-9]+\*?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (tokens.length === 0 && cleanText.length > 0) {
    const words = cleanText.split(/\s+/).slice(0, 40);
    for (const word of words) {
      tokens.push({
        greek: '—',
        transliteration: '—',
        english: word,
        strongs: 'GHT',
        parsing: 'Imported USFM Text',
        note: 'Imported from plain USFM verse text without inline Strong’s tags.',
      });
    }
  }

  return { cleanText, tokens };
}

export function parseUsfmContent(content: string, fallbackFileName = ''): ParsedUsfmBook {
  if (content.length > MAX_USFM_BYTES) {
    throw new Error('USFM file exceeds the 5 MB browser import limit.');
  }

  const normalized = stripUsfmFootnotes(content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'));
  const idMatch = normalized.match(/^\\id\s+([A-Z0-9]{3})/im);
  const headerMatch = normalized.match(/^\\h\s+(.+)$/im);

  const fileCodeTokens = fallbackFileName
    .toUpperCase()
    .replace(/\.[^.]+$/, '')
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const fileInferredCode = fileCodeTokens.find((tok) => Boolean(USFM_BOOK_NAMES[tok])) || '';
  const inferredCode = idMatch?.[1]?.toUpperCase() || fileInferredCode;
  const bookCode = USFM_BOOK_NAMES[inferredCode] ? inferredCode : 'EPH';
  const bookName = headerMatch?.[1]?.trim() || USFM_BOOK_NAMES[bookCode] || bookCode;

  const lines = normalized.split('\n');
  let currentChapter = 1;
  const chaptersSet = new Set<number>();
  const verses: GhtVerse[] = [];

  let activeVerseNum: number | null = null;
  let activeBuffer: string[] = [];

  const flushVerse = () => {
    if (activeVerseNum === null) return;
    const rawVerse = activeBuffer.join(' ').trim();
    if (!rawVerse) return;
    const { cleanText, tokens } = parseWordTokens(rawVerse);
    if (!cleanText) return;

    chaptersSet.add(currentChapter);
    verses.push({
      id: `${bookCode.toLowerCase()}-${currentChapter}-${activeVerseNum}-usfm`,
      bookId: bookCode,
      chapter: currentChapter,
      verse: activeVerseNum,
      reference: `${bookName} ${currentChapter}:${activeVerseNum}`,
      topic: 'Imported USFM Verse',
      greek: tokens.some((t) => t.greek !== '—')
        ? tokens.map((t) => t.greek).filter((g) => g !== '—').join(' ')
        : 'Greek lemma layer not embedded in this USFM file (see Reverse Interlinear tags).',
      transliteration: 'Imported directly from USFM source.',
      ghtRendering: cleanText,
      conventionalNote:
        'Loaded locally in your browser from an imported USFM file. No files are uploaded to any server.',
      tokens,
      isImported: true,
    });
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const chapMatch = trimmed.match(/^\\c\s+(\d+)/);
    if (chapMatch) {
      flushVerse();
      activeVerseNum = null;
      activeBuffer = [];
      currentChapter = Number(chapMatch[1]) || 1;
      continue;
    }

    const verseMatch = trimmed.match(/^(?:\\(?:p|m|nb|q\d*|pi\d*|li\d*)\s+)?\\v\s+(\d+)(?:-\d+)?(?:\s+(.*))?$/);
    if (verseMatch) {
      flushVerse();
      const parsedVerse = Number(verseMatch[1]);
      if (parsedVerse >= 1) {
        activeVerseNum = parsedVerse;
        activeBuffer = verseMatch[2] ? [verseMatch[2]] : [];
      } else {
        activeVerseNum = null;
        activeBuffer = [];
      }
      continue;
    }

    if (
      activeVerseNum !== null &&
      !/^\\(?:id|h|mt\d*|s\d*|toc\d*|r|rem|mr|ms\d*|cl|cp|ca|d)\b/i.test(trimmed)
    ) {
      activeBuffer.push(trimmed);
    }
  }

  flushVerse();

  if (verses.length === 0) {
    throw new Error(
      'No USFM chapters or verses (\\c / \\v) were found in this file. Please select a valid .usfm or .sfm Bible text file.',
    );
  }

  return {
    bookCode,
    bookName,
    chapters: Array.from(chaptersSet).sort((a, b) => a - b),
    verses,
  };
}
