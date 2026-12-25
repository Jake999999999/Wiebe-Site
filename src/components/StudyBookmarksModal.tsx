import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { FULL_WRITINGS_CATALOG, type CatalogArticle } from '../data/fullArchiveCatalog';
import {
  getStrongsExternalUrl,
  isFullStrongsDictionaryLoaded,
  loadFullStrongsGreekDictionary,
  lookupStrongsCode,
} from '../data/strongsLexicon';
import type { SavedEssayNotesMap, SavedVerseBookmark } from '../types/studyBookmarks';
import { loadVerbatimArticle } from '../utils/articleLoader';
import { findScriptureReferences, type ParsedScriptureRef } from '../utils/scriptureRefs';
import { formatGhtReadablePlainText, GhtFormattedText } from './GhtFormattedText';

function extractStrongsCitations(text: string): string[] {
  if (!text) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of text.matchAll(/\b([GH])(\d{1,4})\b/gi)) {
    const prefix = m[1].toUpperCase();
    const num = parseInt(m[2], 10);
    const max = prefix === 'G' ? 5624 : 8674;
    if (!Number.isFinite(num) || num < 1 || num > max) continue;
    const code = `${prefix}${num}`;
    if (!seen.has(code)) {
      seen.add(code);
      out.push(code);
    }
  }
  return out;
}

interface NoteCitationsStripProps {
  note: string;
  onJumpToReference?: (ref: ParsedScriptureRef) => void;
  onOpenConcordance?: (code: string, greekWord?: string) => void;
}

function NoteCitationsStrip({
  note,
  onJumpToReference,
  onOpenConcordance,
}: NoteCitationsStripProps) {
  const trimmed = note.trim();
  if (!trimmed) return null;

  const rawRefs = findScriptureReferences(trimmed, { caseInsensitive: true });
  const seenRefs = new Set<string>();
  const uniqueRefs = rawRefs.filter((r) => {
    const key = `${r.bookId}:${r.chapter}:${r.verse}:${r.endVerse ?? ''}`;
    if (seenRefs.has(key)) return false;
    seenRefs.add(key);
    return true;
  });

  const strongsCodes = extractStrongsCitations(trimmed);
  if (uniqueRefs.length === 0 && strongsCodes.length === 0) return null;

  return (
    <div
      aria-label="Detected scripture and Strong's links in note"
      className="mt-2 flex flex-wrap items-center gap-1.5"
    >
      <span className="font-mono text-[10px] text-[var(--color-ink-muted)]">
        Jump to:
      </span>
      {uniqueRefs.map((ref) => {
        const label =
          ref.endVerse && ref.endVerse > ref.verse
            ? `${ref.bookName} ${ref.chapter}:${ref.verse}-${ref.endVerse}`
            : `${ref.bookName} ${ref.chapter}:${ref.verse}`;
        return (
          <button
            key={`nref-${ref.bookId}-${ref.chapter}-${ref.verse}-${ref.endVerse ?? ''}`}
            type="button"
            disabled={!onJumpToReference}
            onClick={() => onJumpToReference?.(ref)}
            className="inline-flex min-h-[26px] items-center gap-1 rounded border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] disabled:cursor-default whitespace-nowrap"
          >
            <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
      {strongsCodes.map((code) => {
        const lex = lookupStrongsCode(code);
        const isGreek = code.startsWith('G');
        if (isGreek && onOpenConcordance) {
          return (
            <button
              key={`nstr-${code}`}
              type="button"
              onClick={() => onOpenConcordance(code, lex?.original)}
              title={
                lex
                  ? `Open Strong's ${code} (${lex.original} — ${lex.ghtGloss}) concordance`
                  : `Open Strong's ${code} concordance`
              }
              className="inline-flex min-h-[26px] items-center gap-1 rounded border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap"
            >
              <span className="font-mono font-semibold text-[var(--color-accent-text)]">{code}</span>
              {lex?.original && (
                <span lang="el" className="font-serif text-[var(--color-ink)]">
                  {lex.original}
                </span>
              )}
            </button>
          );
        }
        return (
          <a
            key={`nstr-${code}`}
            href={getStrongsExternalUrl(code)}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open Strong's ${code} on BibleHub`}
            className="inline-flex min-h-[26px] items-center gap-1 rounded border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] font-mono font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap"
          >
            <span>{code}</span>
            <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}

interface StudyBookmarksModalProps {
  open: boolean;
  isTopmost?: boolean;
  initialTab?: 'verses' | 'essays';
  onClose: () => void;
  savedVerses: SavedVerseBookmark[];
  onRemoveVerse: (verseId: string) => void;
  onUpdateVerseNote: (verseId: string, note: string) => void;
  onUpdateVerseTag: (verseId: string, tag: string) => void;
  onJumpToVerse: (verse: SavedVerseBookmark) => void;
  savedEssayIds: string[];
  essayNotes: SavedEssayNotesMap;
  onUpdateEssayNote: (articleId: string, note: string) => void;
  onRemoveEssay: (articleId: string) => void;
  onOpenEssay: (article: CatalogArticle) => void;
  onImportBackup?: (payload: {
    savedVerses: SavedVerseBookmark[];
    savedEssayIds: string[];
    essayNotes: SavedEssayNotesMap;
  }) => { addedVerses: number; updatedVerses: number; addedEssays: number; updatedNotes: number };
  onJumpToReference?: (ref: ParsedScriptureRef) => void;
  onOpenConcordance?: (code: string, greekWord?: string) => void;
}

const VALID_ESSAY_ID_SET = new Set(FULL_WRITINGS_CATALOG.map((a) => a.id));
const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

function parseStudyBackupJson(rawText: string): {
  savedVerses: SavedVerseBookmark[];
  savedEssayIds: string[];
  essayNotes: SavedEssayNotesMap;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup file must be a Wiebe Family Archive JSON backup object.');
  }

  const obj = parsed as Record<string, unknown>;
  const hasKnownKey =
    Array.isArray(obj.savedVerses) ||
    Array.isArray(obj.savedEssayIds) ||
    (obj.essayNotes && typeof obj.essayNotes === 'object');
  if (!hasKnownKey) {
    throw new Error('This JSON file does not contain Wiebe Family Archive study bookmarks or notes.');
  }

  const cleanStr = (val: unknown, maxLen: number) =>
    typeof val === 'string' ? val.slice(0, maxLen) : '';

  const savedVerses: SavedVerseBookmark[] = [];
  if (Array.isArray(obj.savedVerses)) {
    const seenIds = new Set<string>();
    for (const item of obj.savedVerses.slice(0, 500)) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const v = item as Record<string, unknown>;
      const id = cleanStr(v.id, 120).trim();
      const bookId = cleanStr(v.bookId, 16).trim().toUpperCase();
      const reference = cleanStr(v.reference, 120).trim();
      const ghtRendering = cleanStr(v.ghtRendering, 3000).trim();
      if (!id || !bookId || !reference || !ghtRendering || seenIds.has(id)) continue;
      seenIds.add(id);

      const rawTokens = Array.isArray(v.tokens) ? v.tokens.slice(0, 120) : [];
      const tokens = rawTokens
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object' && !Array.isArray(t)))
        .map((t) => ({
          greek: cleanStr(t.greek, 120),
          transliteration: cleanStr(t.transliteration, 160),
          english: cleanStr(t.english, 240),
          standardEnglish: typeof t.standardEnglish === 'string' ? t.standardEnglish.slice(0, 240) : undefined,
          strongs: cleanStr(t.strongs, 24),
          parsing: cleanStr(t.parsing, 120),
        }))
        .filter((t) => Boolean(t.greek || t.strongs));

      savedVerses.push({
        id,
        bookId,
        reference,
        topic: cleanStr(v.topic, 160) || 'Saved Verse',
        ghtRendering,
        standardEnglish: typeof v.standardEnglish === 'string' ? v.standardEnglish.slice(0, 3000) : undefined,
        greek: cleanStr(v.greek, 2000),
        transliteration: cleanStr(v.transliteration, 2000),
        tokens,
        note: cleanStr(v.note, 4000),
        tag: cleanStr(v.tag, 80),
        savedAt: cleanStr(v.savedAt, 40) || new Date().toISOString(),
      });
    }
  }

  const savedEssayIds: string[] = [];
  if (Array.isArray(obj.savedEssayIds)) {
    const seenEssays = new Set<string>();
    for (const rawId of obj.savedEssayIds.slice(0, 200)) {
      if (typeof rawId === 'string' && VALID_ESSAY_ID_SET.has(rawId) && !seenEssays.has(rawId)) {
        seenEssays.add(rawId);
        savedEssayIds.push(rawId);
      }
    }
  }

  const essayNotes: SavedEssayNotesMap = {};
  if (obj.essayNotes && typeof obj.essayNotes === 'object' && !Array.isArray(obj.essayNotes)) {
    for (const [k, val] of Object.entries(obj.essayNotes as Record<string, unknown>)) {
      if (VALID_ESSAY_ID_SET.has(k) && typeof val === 'string' && val.trim()) {
        essayNotes[k] = val.slice(0, 6000);
      }
    }
  }

  return { savedVerses, savedEssayIds, essayNotes };
}

export function StudyBookmarksModal({
  open,
  isTopmost = true,
  initialTab = 'verses',
  onClose,
  savedVerses,
  onRemoveVerse,
  onUpdateVerseNote,
  onUpdateVerseTag,
  onJumpToVerse,
  savedEssayIds,
  essayNotes,
  onUpdateEssayNote,
  onRemoveEssay,
  onOpenEssay,
  onImportBackup,
  onJumpToReference,
  onOpenConcordance,
}: StudyBookmarksModalProps) {
  const [activeTab, setActiveTab] = useState<'verses' | 'essays'>(initialTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [downloadingEssayId, setDownloadingEssayId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string>('');
  const [backupNotice, setBackupNotice] = useState<string>('');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [expandedTokenVerseIds, setExpandedTokenVerseIds] = useState<Set<string>>(() => new Set());
  const [, setStrongsDictReady] = useState<boolean>(() => isFullStrongsDictionaryLoaded());
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipFocusRestoreRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isTopmostRef = useRef(isTopmost);
  isTopmostRef.current = isTopmost;

  useEffect(() => {
    if (!open) return;
    skipFocusRestoreRef.current = false;
    setExportError('');
    setBackupNotice('');
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    let cancelled = false;
    if (!isFullStrongsDictionaryLoaded()) {
      void loadFullStrongsGreekDictionary().then(() => {
        if (!cancelled && isFullStrongsDictionaryLoaded()) {
          setStrongsDictReady(true);
        }
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTopmostRef.current) {
        if (document.querySelector('[data-top-overlay="true"]')) return;
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
      if (!skipFocusRestoreRef.current) {
        previousFocusRef.current?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const toggleVerseTokens = (verseId: string) => {
    setExpandedTokenVerseIds((prev) => {
      const next = new Set(prev);
      if (next.has(verseId)) next.delete(verseId);
      else next.add(verseId);
      return next;
    });
  };

  if (!open) return null;

  const savedEssays = savedEssayIds
    .map((id) => FULL_WRITINGS_CATALOG.find((a) => a.id === id))
    .filter((a): a is CatalogArticle => Boolean(a));

  const uniqueTags = Array.from(
    new Set(savedVerses.map((v) => v.tag.trim()).filter(Boolean)),
  ).sort();

  const effectiveTagFilter =
    tagFilter === 'All' || uniqueTags.includes(tagFilter) ? tagFilter : 'All';

  const displayedVerses =
    effectiveTagFilter === 'All'
      ? savedVerses
      : savedVerses.filter((v) => v.tag.trim() === effectiveTagFilter);

  const formatVerseCitation = (v: SavedVerseBookmark): string => {
    const cleanGht = formatGhtReadablePlainText(v.ghtRendering);
    const lines = [
      `## ${v.reference} — ${v.topic}${v.tag ? ` [${v.tag}]` : ''}`,
      `- **GHT (Hyper-literal):** "${cleanGht}"`,
    ];
    if (v.standardEnglish) {
      lines.push(`- **Regular English (WEB/KJV):** "${v.standardEnglish}"`);
    }
    if (v.greek) {
      lines.push(`- **Koine Greek:** ${v.greek}`);
    }
    if (v.transliteration) {
      lines.push(`- **Transliteration:** *${v.transliteration}*`);
    }
    if (v.tokens.length > 0) {
      const tokList = v.tokens
        .map((t) => {
          const lex = lookupStrongsCode(t.strongs);
          const std = t.standardEnglish || lex?.englishTranslations || '';
          return `${t.strongs} ${t.greek} (${t.transliteration}) = "${t.english}"${std ? ` [Eng: ${std}]` : ''}`;
        })
        .join('; ');
      lines.push(`- **Greek / Strong's:** ${tokList}`);
    }
    if (v.note.trim()) {
      lines.push(`- **Study Note:** ${v.note.trim()}`);
    }
    return lines.join('\n');
  };

  const handleCopySingleVerse = async (v: SavedVerseBookmark) => {
    try {
      await navigator.clipboard.writeText(formatVerseCitation(v));
      setCopiedId(v.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === v.id ? null : cur));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyAllMarkdown = async () => {
    const content = [
      '# Wiebe Family Archive — Saved Bible Study Notes',
      '',
      ...displayedVerses.map(formatVerseCitation),
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportVersesPdf = async () => {
    if (displayedVerses.length === 0 || exportingPdf) return;
    setExportError('');
    setExportingPdf(true);
    try {
      const { downloadBookmarkedVersesPdf } = await import('../utils/pdfGenerator');
      await downloadBookmarkedVersesPdf(displayedVerses);
    } catch {
      setExportError('Unable to generate the study sheet PDF right now. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadEssayPdf = async (article: CatalogArticle) => {
    if (downloadingEssayId) return;
    setExportError('');
    setDownloadingEssayId(article.id);
    try {
      const [fullDoc, { downloadVerbatimArticlePdf }] = await Promise.all([
        loadVerbatimArticle(article.id),
        import('../utils/pdfGenerator'),
      ]);
      await downloadVerbatimArticlePdf(fullDoc);
    } catch {
      setExportError(`Unable to load "${article.title}" for PDF export. Please check your connection.`);
    } finally {
      setDownloadingEssayId(null);
    }
  };

  const hasAnyStudyData =
    savedVerses.length > 0 ||
    savedEssayIds.length > 0 ||
    Object.values(essayNotes).some((note) => note.trim().length > 0);

  const handleExportBackupJson = () => {
    setExportError('');
    setBackupNotice('');
    try {
      const dateStamp = new Date().toISOString().slice(0, 10);
      const validEssayIds = savedEssayIds.filter((id) => VALID_ESSAY_ID_SET.has(id));
      const cleanEssayNotes: SavedEssayNotesMap = {};
      for (const [id, note] of Object.entries(essayNotes)) {
        if (VALID_ESSAY_ID_SET.has(id) && note.trim()) {
          cleanEssayNotes[id] = note;
        }
      }
      const payload = {
        format: 'wiebe-study-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        source: 'https://www.wiebefamily.org/',
        savedVerses,
        savedEssayIds: validEssayIds,
        essayNotes: cleanEssayNotes,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `wiebe-archive-study-backup-${dateStamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupNotice(
        `Saved backup (${savedVerses.length} ${savedVerses.length === 1 ? 'verse' : 'verses'}, ${validEssayIds.length} ${validEssayIds.length === 1 ? 'essay' : 'essays'}).`,
      );
    } catch {
      setExportError('Unable to export study backup right now. Please try again.');
    }
  };

  const handleImportBackupFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onImportBackup) return;

    setExportError('');
    setBackupNotice('');

    if (file.size > MAX_BACKUP_BYTES) {
      setExportError('Backup file exceeds the 2 MB size limit.');
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseStudyBackupJson(text);
      const stats = onImportBackup(parsed);
      const parts: string[] = [];
      if (stats.addedVerses > 0) {
        parts.push(`${stats.addedVerses} ${stats.addedVerses === 1 ? 'verse' : 'verses'} added`);
      }
      if (stats.updatedVerses > 0) {
        parts.push(`${stats.updatedVerses} verse ${stats.updatedVerses === 1 ? 'note' : 'notes'} merged`);
      }
      if (stats.addedEssays > 0) {
        parts.push(`${stats.addedEssays} ${stats.addedEssays === 1 ? 'essay' : 'essays'} added`);
      }
      if (stats.updatedNotes > 0) {
        parts.push(`${stats.updatedNotes} essay ${stats.updatedNotes === 1 ? 'note' : 'notes'} merged`);
      }
      setBackupNotice(
        parts.length > 0
          ? `Backup restored: ${parts.join(', ')}.`
          : 'Backup read cleanly — all bookmarks and notes in this file are already in your study list.',
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to read that study backup file.',
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-bookmarks-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 dark:bg-black/75 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-7xl flex-col overflow-hidden bg-[var(--color-paper)] sm:max-h-[88vh] sm:rounded-xl sm:border sm:border-[var(--color-hairline)] sm:shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--color-hairline)] px-5 py-4 sm:px-7">
          <div>
            <p className="font-mono text-xs text-[var(--color-ink-muted)]">
              Saved Locally in Your Browser · Study Notebook
            </p>
            <h2
              id="study-bookmarks-title"
              className="mt-1 font-serif text-2xl font-medium text-[var(--color-ink)]"
            >
              Bookmarked Verses &amp; Study Essays
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close study bookmarks"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)] shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/50 px-5 py-3 sm:px-7">
          <div
            role="tablist"
            aria-label="Saved study categories"
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-stone-wash)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'verses'}
              onClick={() => setActiveTab('verses')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'verses'
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              Saved Verses ({savedVerses.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'essays'}
              onClick={() => setActiveTab('essays')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'essays'
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              Saved Essays ({savedEssays.length})
            </button>
          </div>

          {activeTab === 'verses' && displayedVerses.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyAllMarkdown()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper)] whitespace-nowrap"
              >
                {copiedAll ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied Study Notes</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                    <span>Copy All Notes</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleExportVersesPdf()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-accent-bg-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{exportingPdf ? 'Generating PDF...' : 'Export Study Sheet PDF'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {exportError && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
            >
              <span>{exportError}</span>
              <button
                type="button"
                onClick={() => setExportError('')}
                aria-label="Dismiss error"
                className="shrink-0 p-1 hover:opacity-75"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {backupNotice && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <span>{backupNotice}</span>
              <button
                type="button"
                onClick={() => setBackupNotice('')}
                aria-label="Dismiss backup notice"
                className="shrink-0 p-1 hover:opacity-75"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {activeTab === 'verses' ? (
            savedVerses.length === 0 ? (
              <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] px-6 py-12 text-center">
                <Bookmark className="mx-auto h-7 w-7 text-[var(--color-ink-muted)]" aria-hidden="true" />
                <p className="mt-3 font-serif text-lg text-[var(--color-ink)]">
                  No bookmarked Bible verses yet
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-ink-muted)]">
                  Click <strong>Save Verse</strong> on any passage in the 27-Book GHT Study Reader to save its Koine Greek words, Strong&apos;s numbers, GHT literal rendering, regular English comparison, and your own study notes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    skipFocusRestoreRef.current = true;
                    onClose();
                    window.setTimeout(() => {
                      document.getElementById('translations')?.scrollIntoView({ behavior: 'smooth' });
                    }, 60);
                  }}
                  className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-bg-hover)]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Explore 27-Book GHT Reader</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {uniqueTags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-[var(--color-ink-muted)]">Topic Tag:</span>
                    {['All', ...uniqueTags].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTagFilter(tag)}
                        className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                          effectiveTagFilter === tag
                            ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)] text-[var(--color-accent-text)]'
                            : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}

                {displayedVerses.map((verse) => (
                  <article
                    key={verse.id}
                    className="rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-lg font-medium text-[var(--color-ink)]">
                          {verse.reference}
                          <span className="ml-2 font-sans text-xs font-normal text-[var(--color-ink-muted)]">
                            · {verse.topic}
                          </span>
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            skipFocusRestoreRef.current = true;
                            onClose();
                            onJumpToVerse(verse);
                          }}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] hover:border-[var(--color-accent-text)]"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Open in GHT</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopySingleVerse(verse)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]"
                        >
                          {copiedId === verse.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveVerse(verse.id)}
                          aria-label={`Remove ${verse.reference} bookmark`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink-muted)] hover:border-red-400 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-4 border-t border-[var(--color-hairline)] pt-3 md:grid-cols-2">
                      <div>
                        <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                          GHT Hyper-literal
                        </p>
                        <p className="mt-1 font-serif text-sm leading-relaxed text-[var(--color-ink)]">
                          &ldquo;
                          <GhtFormattedText text={verse.ghtRendering} mode="readable" />
                          &rdquo;
                        </p>
                      </div>

                      {verse.standardEnglish && (
                        <div className="md:border-l md:border-[var(--color-hairline)] md:pl-4">
                          <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                            Regular English (WEB/KJV)
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                            &ldquo;{verse.standardEnglish}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>

                    {verse.greek && (
                      <div className="mt-3 border-t border-[var(--color-hairline)]/60 pt-3">
                        <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                          Koine Greek
                        </p>
                        <p lang="el" className="mt-1 font-serif text-sm leading-relaxed text-[var(--color-ink)]">
                          {verse.greek}
                        </p>
                        {verse.transliteration && (
                          <p className="mt-0.5 text-xs italic leading-relaxed text-[var(--color-ink-muted)]">
                            {verse.transliteration}
                          </p>
                        )}
                      </div>
                    )}

                    {verse.tokens.length > 0 && (() => {
                      const isLong = verse.tokens.length > 10;
                      const showTokens = !isLong || expandedTokenVerseIds.has(verse.id);
                      return (
                        <div className="mt-3">
                          {isLong && (
                            <button
                              type="button"
                              onClick={() => toggleVerseTokens(verse.id)}
                              aria-expanded={showTokens}
                              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)]"
                            >
                              {showTokens ? (
                                <>
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Hide Word-by-Word Strong&apos;s ({verse.tokens.length} words)</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Show Word-by-Word Strong&apos;s ({verse.tokens.length} words)</span>
                                </>
                              )}
                            </button>
                          )}
                          {showTokens && (
                            <div className={`${isLong ? 'mt-2.5 ' : ''}flex flex-wrap gap-1.5`}>
                              {verse.tokens.map((tok, i) => {
                                const gMatch = tok.strongs.trim().match(/^G0*(\d{1,4})$/i);
                                const gNum = gMatch ? parseInt(gMatch[1], 10) : 0;
                                const isGreekCode = gNum >= 1 && gNum <= 5624;
                                if (isGreekCode && onOpenConcordance) {
                                  return (
                                    <button
                                      key={`${verse.id}-st-${i}`}
                                      type="button"
                                      onClick={() => {
                                        skipFocusRestoreRef.current = true;
                                        onClose();
                                        onOpenConcordance(tok.strongs.toUpperCase(), tok.greek);
                                      }}
                                      title={`Open Strong's ${tok.strongs} (${tok.greek}) full NT concordance`}
                                      className="inline-flex items-baseline gap-1 rounded border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-accent-text)]"
                                    >
                                      <span className="font-mono font-semibold text-[var(--color-accent-text)]">
                                        {tok.strongs}
                                      </span>
                                      <span lang="el" className="font-serif text-[var(--color-ink)]">
                                        {tok.greek}
                                      </span>
                                      <span className="text-[var(--color-ink-muted)]">
                                        — {tok.english}
                                      </span>
                                    </button>
                                  );
                                }
                                return (
                                  <span
                                    key={`${verse.id}-st-${i}`}
                                    className="inline-flex items-baseline gap-1 rounded border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px]"
                                  >
                                    <span className="font-mono font-semibold text-[var(--color-accent-text)]">
                                      {tok.strongs}
                                    </span>
                                    <span lang="el" className="font-serif text-[var(--color-ink)]">
                                      {tok.greek}
                                    </span>
                                    <span className="text-[var(--color-ink-muted)]">
                                      — {tok.english}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Personal Study Notes & Topic Tag */}
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--color-hairline)] pt-3 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <label
                          htmlFor={`tag-${verse.id}`}
                          className="block font-mono text-[11px] text-[var(--color-ink-muted)]"
                        >
                          Study Tag (optional)
                        </label>
                        <input
                          id={`tag-${verse.id}`}
                          type="text"
                          value={verse.tag}
                          onChange={(e) => onUpdateVerseTag(verse.id, e.target.value)}
                          placeholder="e.g. Grace, Marriage, Healing"
                          className="mt-1 block w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1.5 text-xs text-[var(--color-ink)] focus:border-[var(--color-accent-text)] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-8">
                        <label
                          htmlFor={`note-${verse.id}`}
                          className="block font-mono text-[11px] text-[var(--color-ink-muted)]"
                        >
                          Personal Study Notes
                        </label>
                        <textarea
                          id={`note-${verse.id}`}
                          rows={2}
                          value={verse.note}
                          onChange={(e) => onUpdateVerseNote(verse.id, e.target.value)}
                          placeholder="Add observations or citations like Rom 8:28 or G4102..."
                          className="mt-1 block w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--color-ink)] focus:border-[var(--color-accent-text)] focus:outline-none"
                        />
                        <NoteCitationsStrip
                          note={verse.note}
                          onJumpToReference={
                            onJumpToReference
                              ? (ref) => {
                                  skipFocusRestoreRef.current = true;
                                  onClose();
                                  onJumpToReference(ref);
                                }
                              : undefined
                          }
                          onOpenConcordance={
                            onOpenConcordance
                              ? (code, greekWord) => {
                                  skipFocusRestoreRef.current = true;
                                  onClose();
                                  onOpenConcordance(code, greekWord);
                                }
                              : undefined
                          }
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : savedEssays.length === 0 ? (
            <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] px-6 py-12 text-center">
              <FileText className="mx-auto h-7 w-7 text-[var(--color-ink-muted)]" aria-hidden="true" />
              <p className="mt-3 font-serif text-lg text-[var(--color-ink)]">
                No bookmarked essays yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-ink-muted)]">
                Click the bookmark icon on any of the {FULL_WRITINGS_CATALOG.length} archived essays to save it here along with your study notes.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {savedEssays.map((essay) => (
                <article
                  key={essay.id}
                  className="rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {essay.accession} · {essay.legacyFile} · {essay.wordCount.toLocaleString()} words
                      </p>
                      <h3 className="mt-1 font-serif text-lg font-medium text-[var(--color-ink)]">
                        <button
                          type="button"
                          onClick={() => {
                            skipFocusRestoreRef.current = true;
                            onClose();
                            onOpenEssay(essay);
                          }}
                          className="text-left hover:text-[var(--color-accent-text)]"
                        >
                          {essay.title}
                        </button>
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          skipFocusRestoreRef.current = true;
                          onClose();
                          onOpenEssay(essay);
                        }}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-md bg-[var(--color-accent-bg)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--color-accent-bg-hover)]"
                      >
                        <span>Read Full</span>
                      </button>

                      {essay.wordCount <= 45000 && (
                        <button
                          type="button"
                          disabled={Boolean(downloadingEssayId)}
                          onClick={() => void handleDownloadEssayPdf(essay)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)] disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{downloadingEssayId === essay.id ? '...' : 'PDF'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onRemoveEssay(essay.id)}
                        aria-label={`Remove ${essay.title} bookmark`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink-muted)] hover:border-red-400 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-[var(--color-hairline)] pt-3">
                    <label
                      htmlFor={`saved-essay-note-${essay.id}`}
                      className="block font-mono text-[11px] text-[var(--color-ink-muted)]"
                    >
                      Personal Study Note
                    </label>
                    <textarea
                      id={`saved-essay-note-${essay.id}`}
                      rows={2}
                      value={essayNotes[essay.id] ?? ''}
                      onChange={(e) => onUpdateEssayNote(essay.id, e.target.value)}
                      placeholder="Add personal notes or citations like Eph 2:8 or G5485..."
                      className="mt-1 block w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--color-ink)] focus:border-[var(--color-accent-text)] focus:outline-none"
                    />
                    <NoteCitationsStrip
                      note={essayNotes[essay.id] ?? ''}
                      onJumpToReference={
                        onJumpToReference
                          ? (ref) => {
                              skipFocusRestoreRef.current = true;
                              onClose();
                              onJumpToReference(ref);
                            }
                          : undefined
                      }
                      onOpenConcordance={
                        onOpenConcordance
                          ? (code, greekWord) => {
                              skipFocusRestoreRef.current = true;
                              onClose();
                              onOpenConcordance(code, greekWord);
                            }
                          : undefined
                      }
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Local Backup & Restore Footer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/40 px-5 py-3 sm:px-7">
          <p className="text-xs text-[var(--color-ink-muted)]">
            Stored privately in this browser — export a JSON backup to transfer notes between devices.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={backupFileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportBackupFile(e)}
              className="sr-only"
              aria-label="Import study notes JSON backup"
            />
            {onImportBackup && (
              <button
                type="button"
                onClick={() => backupFileInputRef.current?.click()}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import Backup</span>
              </button>
            )}
            <button
              type="button"
              disabled={!hasAnyStudyData}
              onClick={handleExportBackupJson}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] disabled:opacity-45 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Backup (.json)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
