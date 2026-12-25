import { jsPDF } from 'jspdf';
import { formatGhtReadablePlainText } from '../components/GhtFormattedText';
import type { GhtBook, GhtVerse } from '../data/ghtNewTestament';
import { lookupStrongsCode } from '../data/strongsLexicon';
import type { SavedVerseBookmark } from '../types/studyBookmarks';
import type { BlockNode, InlineNode, VerbatimArticleDocument } from '../types/verbatimArticle';
import { assetUrl } from './assetUrl';

interface LoadedUnicodeFonts {
  serifRegular: string;
  serifBold: string;
  sansRegular: string;
  sansBold: string;
}

let cachedFontsPromise: Promise<LoadedUnicodeFonts | null> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

async function fetchFontBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Font fetch failed: ${url} (${res.status})`);
  }
  return arrayBufferToBase64(await res.arrayBuffer());
}

async function loadUnicodeFonts(): Promise<LoadedUnicodeFonts | null> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchFontBase64(assetUrl('/fonts/DejaVuSerif.ttf')),
      fetchFontBase64(assetUrl('/fonts/DejaVuSerif-Bold.ttf')),
      fetchFontBase64(assetUrl('/fonts/DejaVuSans.ttf')),
      fetchFontBase64(assetUrl('/fonts/DejaVuSans-Bold.ttf')),
    ])
      .then(([serifRegular, serifBold, sansRegular, sansBold]) => ({
        serifRegular,
        serifBold,
        sansRegular,
        sansBold,
      }))
      .catch(() => {
        cachedFontsPromise = null;
        return null;
      });
  }
  return cachedFontsPromise;
}

async function createUnicodePdf(): Promise<{
  doc: jsPDF;
  unicodeReady: boolean;
  serifFont: string;
  sansFont: string;
}> {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const fonts = await loadUnicodeFonts();

  if (fonts) {
    doc.addFileToVFS('DejaVuSerif.ttf', fonts.serifRegular);
    doc.addFont('DejaVuSerif.ttf', 'DejaVuSerif', 'normal');
    doc.addFileToVFS('DejaVuSerif-Bold.ttf', fonts.serifBold);
    doc.addFont('DejaVuSerif-Bold.ttf', 'DejaVuSerif', 'bold');

    doc.addFileToVFS('DejaVuSans.ttf', fonts.sansRegular);
    doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
    doc.addFileToVFS('DejaVuSans-Bold.ttf', fonts.sansBold);
    doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');

    return {
      doc,
      unicodeReady: true,
      serifFont: 'DejaVuSerif',
      sansFont: 'DejaVuSans',
    };
  }

  return {
    doc,
    unicodeReady: false,
    serifFont: 'times',
    sansFont: 'helvetica',
  };
}

// Preserves full Koine Greek, Polytonic Greek, Hebrew, and Unicode punctuation when DejaVu fonts are loaded;
// gracefully falls back to clean ASCII only if font loading is unavailable.
function sanitizePdfText(input: string, unicodeReady: boolean): string {
  const normalized = input
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (unicodeReady) {
    return normalized;
  }

  return normalized
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' - ')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, ' | ')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function inlineNodesToString(nodes: InlineNode[]): string {
  return nodes
    .map((n) => (n.type === 'br' ? '\n' : n.text))
    .join('')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function addFooterPageNumbers(
  doc: jsPDF,
  footerLabel: string,
  sansFont: string,
  unicodeReady: boolean,
): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(214, 211, 204);
    doc.line(50, pageHeight - 44, pageWidth - 50, pageHeight - 44);
    doc.setFont(sansFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 115);
    doc.text(sanitizePdfText(footerLabel, unicodeReady), 50, pageHeight - 30);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 50, pageHeight - 30, { align: 'right' });
  }
}

export async function downloadVerbatimArticlePdf(article: VerbatimArticleDocument): Promise<void> {
  const { doc, unicodeReady, serifFont, sansFont } = await createUnicodePdf();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;
  let y = 60;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 60) {
      doc.addPage();
      y = 58;
    }
  };

  // Masthead metadata
  doc.setFont(sansFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    sanitizePdfText(
      `WIEBE FAMILY ARCHIVE  ·  ${article.accession}  ·  wiebefamily.org/${article.legacyFile}`,
      unicodeReady,
    ),
    margin,
    y,
  );
  y += 22;

  // Title
  doc.setFont(serifFont, 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(24, 24, 27);
  const titleLines = doc.splitTextToSize(sanitizePdfText(article.title, unicodeReady), maxWidth) as string[];
  doc.text(titleLines, margin, y);
  y += titleLines.length * 22 + 6;

  // Byline & public-domain declaration
  doc.setFont(sansFont, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 108);
  doc.text(
    sanitizePdfText(
      `By Garth D. Wiebe  ·  ${article.wordCount.toLocaleString()} words (${article.readTime})  ·  ${article.license}`,
      unicodeReady,
    ),
    margin,
    y,
  );
  y += 12;

  doc.setDrawColor(214, 211, 204);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  const renderTextBlock = (raw: string, indent = 0, muted = false, compact = false) => {
    const safe = sanitizePdfText(raw, unicodeReady);
    if (!safe) return;
    doc.setFont(compact ? sansFont : serifFont, 'normal');
    doc.setFontSize(compact ? 8.5 : 10);
    doc.setTextColor(muted ? 82 : 28, muted ? 82 : 28, muted ? 91 : 32);
    const width = Math.max(120, maxWidth - indent);
    const lines = doc.splitTextToSize(safe, width) as string[];
    const lineHeight = compact ? 12.5 : 14.8;
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
    y += 7;
  };

  const renderBlocks = (blocks: BlockNode[], indent = 0, muted = false) => {
    for (const block of blocks) {
      if (block.type === 'heading') {
        const text = sanitizePdfText(inlineNodesToString(block.children), unicodeReady);
        if (!text) continue;
        ensureSpace(34);
        y += 6;
        doc.setFont(serifFont, 'bold');
        doc.setFontSize(block.level <= 2 ? 12.5 : 11);
        doc.setTextColor(24, 24, 27);
        const hLines = doc.splitTextToSize(text, maxWidth - indent) as string[];
        for (const hLine of hLines) {
          ensureSpace(16);
          doc.text(hLine, margin + indent, y);
          y += 15.5;
        }
        y += 5;
      } else if (block.type === 'paragraph') {
        renderTextBlock(inlineNodesToString(block.children), indent, muted, false);
      } else if (block.type === 'blockquote') {
        const startPage = doc.getNumberOfPages();
        const startY = y;
        renderBlocks(block.children, indent + 16, true);
        const endPage = doc.getNumberOfPages();
        if (endPage === startPage && y > startY + 8) {
          doc.setDrawColor(200, 196, 188);
          doc.line(margin + indent + 6, Math.max(58, startY - 8), margin + indent + 6, y - 6);
        } else if (endPage > startPage && y > 62) {
          doc.setDrawColor(200, 196, 188);
          doc.line(margin + indent + 6, 56, margin + indent + 6, y - 6);
        }
      } else if (block.type === 'list') {
        block.items.forEach((itemBlocks, idx) => {
          const prefix = block.ordered ? `${idx + 1}. ` : '• ';
          const first = itemBlocks[0];
          if (first && first.type === 'paragraph') {
            renderTextBlock(prefix + inlineNodesToString(first.children), indent + 12, muted, false);
            if (itemBlocks.length > 1) {
              renderBlocks(itemBlocks.slice(1), indent + 22, muted);
            }
          } else {
            renderBlocks(itemBlocks, indent + 12, muted);
          }
        });
      } else if (block.type === 'table') {
        for (const row of block.rows) {
          const rowText = row.cells
            .map((c) => inlineNodesToString(c.children))
            .filter(Boolean)
            .join('  |  ');
          renderTextBlock(rowText, indent + 4, false, true);
        }
      } else if (block.type === 'pre') {
        renderTextBlock(block.text, indent + 4, false, true);
      } else if (block.type === 'hr') {
        ensureSpace(16);
        doc.setDrawColor(214, 211, 204);
        doc.line(margin + indent, y, pageWidth - margin, y);
        y += 12;
      }
    }
  };

  renderBlocks(article.blocks);

  addFooterPageNumbers(
    doc,
    `Wiebe Family Archive (wiebefamily.org/${article.legacyFile})  ·  Public Domain Verbatim Edition`,
    sansFont,
    unicodeReady,
  );

  doc.save(`${article.accession.toLowerCase()}-${article.id}.pdf`);
}

export async function downloadGhtHardcopyPdf(
  book: GhtBook,
  verses: GhtVerse[],
  options?: { rawNotation?: boolean; hideBookId?: boolean; filename?: string },
): Promise<void> {
  const rawNotation = options?.rawNotation ?? false;
  const hideBookId = options?.hideBookId ?? false;
  const { doc, unicodeReady, serifFont, sansFont } = await createUnicodePdf();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;
  let y = 60;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 60) {
      doc.addPage();
      y = 58;
    }
  };

  doc.setFont(sansFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    sanitizePdfText("GARTH'S HYPER-LITERAL TRANSLATION (GHT)  ·  COMPARATIVE READING EDITION", unicodeReady),
    margin,
    y,
  );
  y += 22;

  doc.setFont(serifFont, 'bold');
  doc.setFontSize(20);
  doc.setTextColor(24, 24, 27);
  const bookTitleLines = doc.splitTextToSize(
    sanitizePdfText(hideBookId ? book.name : `${book.name} (${book.id})`, unicodeReady),
    maxWidth,
  ) as string[];
  doc.text(bookTitleLines, margin, y);
  y += bookTitleLines.length * 22 + 4;

  doc.setFont(serifFont, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(82, 82, 91);
  const overviewLines = doc.splitTextToSize(sanitizePdfText(book.summary, unicodeReady), maxWidth) as string[];
  doc.text(overviewLines, margin, y);
  y += overviewLines.length * 14 + 12;

  doc.setDrawColor(214, 211, 204);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  for (const verse of verses) {
    ensureSpace(105);
    doc.setFont(sansFont, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 58, 138);
    const verseHeaderLines = doc.splitTextToSize(
      sanitizePdfText(`${verse.reference}  —  ${verse.topic}`, unicodeReady),
      maxWidth,
    ) as string[];
    for (const hLine of verseHeaderLines) {
      ensureSpace(15);
      doc.text(hLine, margin, y);
      y += 14;
    }
    y += 2;

    // GHT Rendering
    doc.setFont(serifFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 92, 100);
    doc.text('GHT Hyper-literal Translation:', margin, y);
    y += 13;

    doc.setFont(serifFont, 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(24, 24, 27);
    const formattedGht = rawNotation
      ? verse.ghtRendering
      : formatGhtReadablePlainText(verse.ghtRendering);
    const ghtLines = doc.splitTextToSize(sanitizePdfText(`"${formattedGht}"`, unicodeReady), maxWidth) as string[];
    for (const line of ghtLines) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 15;
    }
    y += 4;

    // Regular English Translation
    if (verse.standardEnglish) {
      ensureSpace(28);
      doc.setFont(sansFont, 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(92, 92, 100);
      doc.text('Regular English Translation (WEB/KJV):', margin, y);
      y += 12;

      doc.setFont(serifFont, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(63, 63, 70);
      const stdLines = doc.splitTextToSize(
        sanitizePdfText(`"${verse.standardEnglish}"`, unicodeReady),
        maxWidth,
      ) as string[];
      for (const line of stdLines) {
        ensureSpace(14);
        doc.text(line, margin, y);
        y += 13.5;
      }
      y += 4;
    }

    // Koine Greek
    if (verse.greek) {
      ensureSpace(26);
      doc.setFont(serifFont, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 48);
      const grkLines = doc.splitTextToSize(sanitizePdfText(`Greek: ${verse.greek}`, unicodeReady), maxWidth) as string[];
      for (const line of grkLines) {
        ensureSpace(14);
        doc.text(line, margin, y);
        y += 13.5;
      }
      y += 4;
    }

    // Grammar Note (only print when present)
    if (verse.conventionalNote) {
      doc.setFont(sansFont, 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(92, 92, 100);
      const noteLines = doc.splitTextToSize(
        sanitizePdfText(`Grammar Note: ${verse.conventionalNote}`, unicodeReady),
        maxWidth,
      ) as string[];
      for (const line of noteLines) {
        ensureSpace(13);
        doc.text(line, margin, y);
        y += 12.5;
      }
    }
    y += 14;
  }

  addFooterPageNumbers(
    doc,
    `Garth's Hyper-literal Translation (GHT)  ·  ${book.name}  ·  Public Domain (wiebefamily.org/GHT.htm)`,
    sansFont,
    unicodeReady,
  );

  doc.save(options?.filename || `ght-hardcopy-${book.id.toLowerCase()}.pdf`);
}

export async function downloadGhtReverseInterlinearPdf(
  book: GhtBook,
  verses: GhtVerse[],
  options?: { rawNotation?: boolean; filename?: string },
): Promise<void> {
  const rawNotation = options?.rawNotation ?? false;
  const { doc, unicodeReady, serifFont, sansFont } = await createUnicodePdf();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  let y = 58;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 60) {
      doc.addPage();
      y = 56;
    }
  };

  doc.setFont(sansFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    sanitizePdfText("GARTH'S HYPER-LITERAL TRANSLATION (GHT)  ·  REVERSE-INTERLINEAR STUDY EDITION", unicodeReady),
    margin,
    y,
  );
  y += 22;

  doc.setFont(serifFont, 'bold');
  doc.setFontSize(18);
  doc.setTextColor(24, 24, 27);
  const revTitleLines = doc.splitTextToSize(
    sanitizePdfText(`${book.name} — Strong's, Koine Greek, GHT & Regular English`, unicodeReady),
    maxWidth,
  ) as string[];
  doc.text(revTitleLines, margin, y);
  y += revTitleLines.length * 20 + 2;

  doc.setFont(sansFont, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(92, 92, 100);
  doc.text(
    sanitizePdfText('Public Domain Unicode Study Edition · wiebefamily.org/GHT.htm', unicodeReady),
    margin,
    y,
  );
  y += 12;
  doc.setDrawColor(214, 211, 204);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  for (const verse of verses) {
    ensureSpace(120);
    doc.setFont(sansFont, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 58, 138);
    const vHeadLines = doc.splitTextToSize(
      sanitizePdfText(`${verse.reference}  ·  ${verse.topic}`, unicodeReady),
      maxWidth,
    ) as string[];
    for (const hLine of vHeadLines) {
      ensureSpace(14);
      doc.text(hLine, margin, y);
      y += 13.5;
    }
    y += 2;

    doc.setFont(serifFont, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(24, 24, 27);
    const formattedGht = rawNotation
      ? verse.ghtRendering
      : formatGhtReadablePlainText(verse.ghtRendering);
    const ghtLines = doc.splitTextToSize(sanitizePdfText(`GHT: "${formattedGht}"`, unicodeReady), maxWidth) as string[];
    for (const line of ghtLines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13.5;
    }

    if (verse.standardEnglish) {
      doc.setFont(sansFont, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(82, 82, 91);
      const stdLines = doc.splitTextToSize(
        sanitizePdfText(`Regular English: "${verse.standardEnglish}"`, unicodeReady),
        maxWidth,
      ) as string[];
      for (const line of stdLines) {
        ensureSpace(13);
        doc.text(line, margin, y);
        y += 12.5;
      }
    }

    y += 6;

    if (verse.tokens.length > 0) {
      ensureSpace(36);
      // Column headers: # / Strong's | Koine Greek | GHT Gloss | Regular English & Parsing
      doc.setFont(sansFont, 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(82, 82, 91);
      doc.text("STRONG'S", margin, y);
      doc.text('KOINE GREEK', margin + 62, y);
      doc.text('GHT LITERAL', margin + 178, y);
      doc.text('REGULAR ENGLISH & PARSING', margin + 306, y);
      y += 8;
      doc.setDrawColor(225, 222, 215);
      doc.line(margin, y, pageWidth - margin, y);
      y += 12;
    }

    verse.tokens.forEach((token, idx) => {
      const lex = lookupStrongsCode(token.strongs);
      const stdWord = token.standardEnglish || lex?.englishTranslations || '';
      const colStrongs = sanitizePdfText(`#${idx + 1} ${token.strongs}`, unicodeReady);
      const colGreek = sanitizePdfText(`${token.greek} (${token.transliteration})`, unicodeReady);
      const colGht = sanitizePdfText(token.english, unicodeReady);
      const colMeta = sanitizePdfText(
        stdWord ? `${stdWord} — ${token.parsing}` : token.parsing,
        unicodeReady,
      );

      doc.setFont(sansFont, 'normal');
      doc.setFontSize(8);
      const gLines = doc.splitTextToSize(colGreek, 110) as string[];
      const eLines = doc.splitTextToSize(colGht, 120) as string[];
      const mLines = doc.splitTextToSize(colMeta, maxWidth - 306) as string[];
      const rowLines = Math.max(1, gLines.length, eLines.length, mLines.length);
      const rowHeight = rowLines * 11 + 6;
      ensureSpace(rowHeight + 6);

      doc.setFont(sansFont, 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text(colStrongs, margin, y);

      doc.setFont(serifFont, 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(24, 24, 27);
      doc.text(gLines, margin + 62, y);

      doc.setFont(sansFont, 'bold');
      doc.setFontSize(8);
      doc.setTextColor(24, 24, 27);
      doc.text(eLines, margin + 178, y);

      doc.setFont(sansFont, 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(82, 82, 91);
      doc.text(mLines, margin + 306, y);

      y += rowHeight;
    });

    if (verse.variantNote) {
      doc.setFont(sansFont, 'normal');
      doc.setFontSize(8);
      doc.setTextColor(120, 53, 15);
      const varLines = doc.splitTextToSize(
        sanitizePdfText(`Manuscript Variant Note: ${verse.variantNote}`, unicodeReady),
        maxWidth,
      ) as string[];
      y += 2;
      for (const vLine of varLines) {
        ensureSpace(13);
        doc.text(vLine, margin, y);
        y += 11.5;
      }
      y += 6;
    }

    y += 10;
  }

  addFooterPageNumbers(
    doc,
    `GHT Reverse-Interlinear Study PDF  ·  ${book.name}  ·  Public Domain (wiebefamily.org/GHT.htm)`,
    sansFont,
    unicodeReady,
  );

  doc.save(options?.filename || `ght-reverse-interlinear-${book.id.toLowerCase()}.pdf`);
}

export async function downloadBookmarkedVersesPdf(verses: SavedVerseBookmark[]): Promise<void> {
  const { doc, unicodeReady, serifFont, sansFont } = await createUnicodePdf();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 50;
  const maxWidth = pageWidth - margin * 2;
  let y = 58;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 60) {
      doc.addPage();
      y = 56;
    }
  };

  doc.setFont(sansFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    sanitizePdfText('WIEBE FAMILY ARCHIVE  ·  PERSONAL BIBLE STUDY & SAVED VERSES SHEET', unicodeReady),
    margin,
    y,
  );
  y += 22;

  doc.setFont(serifFont, 'bold');
  doc.setFontSize(19);
  doc.setTextColor(24, 24, 27);
  doc.text(
    sanitizePdfText(`Bookmarked Verses & Greek Word Notes (${verses.length})`, unicodeReady),
    margin,
    y,
  );
  y += 18;

  doc.setFont(sansFont, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 108);
  doc.text(
    sanitizePdfText(
      `Exported ${new Date().toLocaleDateString()} · GHT Hyper-literal, Regular English & Koine Greek`,
      unicodeReady,
    ),
    margin,
    y,
  );
  y += 12;
  doc.setDrawColor(214, 211, 204);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  for (const verse of verses) {
    ensureSpace(100);
    doc.setFont(sansFont, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 58, 138);
    const header = verse.tag
      ? `${verse.reference}  ·  ${verse.topic}  [${verse.tag}]`
      : `${verse.reference}  ·  ${verse.topic}`;
    const bmHeadLines = doc.splitTextToSize(sanitizePdfText(header, unicodeReady), maxWidth) as string[];
    for (const hLine of bmHeadLines) {
      ensureSpace(15);
      doc.text(hLine, margin, y);
      y += 14;
    }
    y += 1;

    doc.setFont(serifFont, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(24, 24, 27);
    const cleanBookmarkGht = formatGhtReadablePlainText(verse.ghtRendering);
    const ghtLines = doc.splitTextToSize(sanitizePdfText(`GHT: "${cleanBookmarkGht}"`, unicodeReady), maxWidth) as string[];
    for (const line of ghtLines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 14;
    }

    if (verse.standardEnglish) {
      doc.setFont(sansFont, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(70, 70, 78);
      const stdLines = doc.splitTextToSize(
        sanitizePdfText(`Regular English: "${verse.standardEnglish}"`, unicodeReady),
        maxWidth,
      ) as string[];
      for (const line of stdLines) {
        ensureSpace(13);
        doc.text(line, margin, y);
        y += 13;
      }
    }

    if (verse.greek) {
      doc.setFont(serifFont, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 48);
      const grkLines = doc.splitTextToSize(sanitizePdfText(`Greek: ${verse.greek}`, unicodeReady), maxWidth) as string[];
      for (const line of grkLines) {
        ensureSpace(13.5);
        doc.text(line, margin, y);
        y += 13.5;
      }
      if (verse.transliteration) {
        doc.setFont(sansFont, 'normal');
        doc.setFontSize(8.2);
        doc.setTextColor(96, 96, 104);
        const transLines = doc.splitTextToSize(
          sanitizePdfText(`Transliteration: ${verse.transliteration}`, unicodeReady),
          maxWidth,
        ) as string[];
        for (const line of transLines) {
          ensureSpace(12);
          doc.text(line, margin, y);
          y += 11.8;
        }
      }
    }

    if (verse.tokens.length > 0) {
      y += 4;
      for (const tok of verse.tokens) {
        ensureSpace(16);
        const lex = lookupStrongsCode(tok.strongs);
        const stdWord = tok.standardEnglish || lex?.englishTranslations || '';
        const tokText = sanitizePdfText(
          `• ${tok.strongs}  ${tok.greek} (${tok.transliteration}) — GHT: "${tok.english}"${stdWord ? ` | Regular Eng: ${stdWord}` : ''}`,
          unicodeReady,
        );
        doc.setFont(serifFont, 'normal');
        doc.setFontSize(8.3);
        doc.setTextColor(63, 63, 70);
        const tLines = doc.splitTextToSize(tokText, maxWidth - 10) as string[];
        for (const l of tLines) {
          ensureSpace(12);
          doc.text(l, margin + 8, y);
          y += 11.5;
        }
      }
    }

    if (verse.note.trim()) {
      ensureSpace(24);
      y += 4;
      doc.setFont(sansFont, 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(24, 24, 27);
      doc.text('Personal Study Note:', margin, y);
      y += 12;

      doc.setFont(sansFont, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(55, 55, 62);
      const nLines = doc.splitTextToSize(sanitizePdfText(verse.note, unicodeReady), maxWidth) as string[];
      for (const l of nLines) {
        ensureSpace(13);
        doc.text(l, margin, y);
        y += 12.5;
      }
    }

    y += 12;
    doc.setDrawColor(230, 227, 220);
    doc.line(margin, y - 4, pageWidth - margin, y - 4);
    y += 8;
  }

  addFooterPageNumbers(
    doc,
    'Wiebe Family Archive  ·  Personal Saved Verses Study Sheet  ·  Public Domain GHT',
    sansFont,
    unicodeReady,
  );

  doc.save('wiebe-archive-saved-verses-study-sheet.pdf');
}
