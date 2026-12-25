import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GHT_NT_BOOKS, type GhtVerse } from '../data/ghtNewTestament';
import {
  getStrongsExternalUrl,
  isFullStrongsDictionaryLoaded,
  loadFullStrongsGreekDictionary,
  lookupStrongsCode,
} from '../data/strongsLexicon';
import { decodeRobinsonParsing } from '../utils/greekMorphology';
import { buildInterlinearTokensFromGreek, type CompactGreekToken } from '../utils/scriptureRefs';
import {
  formatGhtReadablePlainText,
  GhtFormattedText,
  type GhtNotationMode,
} from './GhtFormattedText';

interface ConcordanceBookStat {
  bookId: string;
  bookName: string;
  verseCount: number;
  tokenCount: number;
}

interface ConcordanceGreekForm {
  form: string;
  count: number;
}

interface ConcordanceEssayRef {
  id: string;
  title: string;
  query: string;
  snippet: string;
}

interface ConcordanceOccurrence {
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
}

interface ConcordancePayload {
  ok: boolean;
  code: string;
  totalOccurrences: number;
  totalVerses: number;
  bookFilter: string | null;
  filteredTotal: number;
  shown: number;
  bookBreakdown: ConcordanceBookStat[];
  greekForms: ConcordanceGreekForm[];
  essays: ConcordanceEssayRef[];
  occurrences: ConcordanceOccurrence[];
}

interface StrongsConcordanceModalProps {
  code: string | null;
  initialGreekWord?: string;
  notationMode?: GhtNotationMode;
  isTopmost?: boolean;
  onClose: () => void;
  onOpenEssay?: (articleId: string, searchHint?: string) => void;
  onJumpToVerse: (bookId: string, chapter: number, reference: string) => void;
}

const CONCORDANCE_CACHE = new Map<string, ConcordancePayload>();

export function StrongsConcordanceModal({
  code,
  initialGreekWord,
  notationMode = 'readable',
  isTopmost = true,
  onClose,
  onOpenEssay,
  onJumpToVerse,
}: StrongsConcordanceModalProps) {
  const [selectedBookId, setSelectedBookId] = useState<string>('ALL');
  const [payload, setPayload] = useState<ConcordancePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [dictReady, setDictReady] = useState<boolean>(() => isFullStrongsDictionaryLoaded());
  const [dictAttempted, setDictAttempted] = useState<boolean>(() => isFullStrongsDictionaryLoaded());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipFocusRestoreRef = useRef<boolean>(false);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isTopmostRef = useRef(isTopmost);
  isTopmostRef.current = isTopmost;

  const normalizedCode = useMemo(() => {
    if (!code) return null;
    const m = code.trim().toUpperCase().match(/^G0*(\d{1,4})$/);
    if (!m) return null;
    const num = parseInt(m[1], 10);
    return Number.isFinite(num) && num >= 1 && num <= 5624 ? `G${num}` : null;
  }, [code]);

  const isOpen = Boolean(normalizedCode);

  const lexicon = useMemo(
    () => (normalizedCode ? lookupStrongsCode(normalizedCode) : null),
    [normalizedCode, dictReady],
  );

  // Capture focus once on open and restore once on close; keep Escape listener via refs
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    skipFocusRestoreRef.current = false;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    if (!isFullStrongsDictionaryLoaded()) {
      void loadFullStrongsGreekDictionary().finally(() => {
        if (cancelled) return;
        if (isFullStrongsDictionaryLoaded()) setDictReady(true);
        setDictAttempted(true);
      });
    } else if (!dictAttempted) {
      setDictAttempted(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTopmostRef.current) {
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
  }, [isOpen]);

  // Reset per-word UI state whenever switching between Strong's numbers
  useEffect(() => {
    if (!normalizedCode) return;
    setSelectedBookId('ALL');
    setError('');
    bodyScrollRef.current?.scrollTo({ top: 0 });
  }, [normalizedCode]);

  const lemmaForApi = lexicon?.original || initialGreekWord || '';

  // Fetch concordance data (all books initially, or per-book for high-frequency words)
  useEffect(() => {
    if (!normalizedCode) {
      setPayload(null);
      return;
    }

    // Wait briefly for the Strong's Greek dictionary if we don't have a lemma yet, preventing a duplicate fetch
    if (!lemmaForApi && !dictAttempted) {
      setPayload((prev) => (prev && prev.code === normalizedCode ? prev : null));
      setLoading(true);
      return;
    }

    const cacheKey = `${normalizedCode}:${selectedBookId}:${lemmaForApi}`;
    const cached = CONCORDANCE_CACHE.get(cacheKey);
    if (cached) {
      setPayload(cached);
      setLoading(false);
      setError('');
      return;
    }

    // If all verses of this Strong's number were already fetched in the ALL view, reuse without a network hit
    const allCacheKey = `${normalizedCode}:ALL:${lemmaForApi}`;
    const allCached = CONCORDANCE_CACHE.get(allCacheKey);
    if (selectedBookId !== 'ALL' && allCached && allCached.shown >= allCached.totalVerses) {
      const filteredOccurrences = allCached.occurrences.filter(
        (occ) => occ.bookId === selectedBookId,
      );
      const derived: ConcordancePayload = {
        ...allCached,
        bookFilter: selectedBookId,
        filteredTotal: filteredOccurrences.length,
        shown: filteredOccurrences.length,
        occurrences: filteredOccurrences,
      };
      CONCORDANCE_CACHE.set(cacheKey, derived);
      setPayload(derived);
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();
    // Clear stale data from a previous Strong's code so it never briefly flashes while loading
    setPayload((prev) => (prev && prev.code === normalizedCode ? prev : null));
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      code: normalizedCode,
      limit: '180',
    });
    if (lemmaForApi) params.set('lemma', lemmaForApi);
    if (selectedBookId !== 'ALL') params.set('book', selectedBookId);

    fetch(`/api/ght/concordance/strongs?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ConcordancePayload>;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!data?.ok) {
          setError('Unable to load Strong’s concordance entries.');
          setLoading(false);
          return;
        }
        CONCORDANCE_CACHE.set(cacheKey, data);
        setPayload(data);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? 'Unable to load the Strong’s concordance right now. Please check your connection.'
            : 'Unable to load the Strong’s concordance.',
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [normalizedCode, selectedBookId, lemmaForApi, dictAttempted]);

  if (!normalizedCode) return null;

  const displayGreek = lexicon?.original || initialGreekWord || normalizedCode;
  const displayTranslit = lexicon?.transliteration || '';
  const activeBookName =
    selectedBookId === 'ALL'
      ? null
      : payload?.bookBreakdown.find((b) => b.bookId === selectedBookId)?.bookName ?? selectedBookId;

  const handleCopyOccurrence = async (occ: ConcordanceOccurrence) => {
    const cleanGht =
      notationMode === 'raw' ? occ.ght : formatGhtReadablePlainText(occ.ght);
    const lines = [
      `${occ.reference} (${normalizedCode} ${displayGreek})`,
      `GHT: "${cleanGht}"`,
    ];
    if (occ.web) lines.push(`Regular English (WEB): "${occ.web}"`);
    if (occ.greek) lines.push(`Koine Greek: ${occ.greek}`);
    lines.push('Source: https://www.wiebefamily.org/GHT.htm');

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      const key = `occ-${occ.reference}`;
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyStudySummary = async () => {
    if (!payload) return;
    const headerLines = [
      `# Strong's ${normalizedCode} — ${displayGreek}${displayTranslit ? ` (${displayTranslit})` : ''}`,
      `- **Occurrences:** ${payload.totalOccurrences} across ${payload.totalVerses} verses in ${payload.bookBreakdown.length} NT books`,
    ];
    if (lexicon?.ghtGloss) headerLines.push(`- **GHT Literal Gloss:** ${lexicon.ghtGloss}`);
    if (lexicon?.englishTranslations) {
      headerLines.push(`- **Regular English (KJV/ESV/NASB):** ${lexicon.englishTranslations}`);
    }
    if (lexicon?.definition) headerLines.push(`- **Lexicon Definition:** ${lexicon.definition}`);
    if (activeBookName) headerLines.push(`- **Filtered Book:** ${activeBookName}`);
    headerLines.push('');

    const verseBlocks = payload.occurrences.map((occ) => {
      const cleanGht = notationMode === 'raw' ? occ.ght : formatGhtReadablePlainText(occ.ght);
      const matchedText = occ.matchedIndices
        .map((idx) => occ.greekTokens[idx]?.[0])
        .filter(Boolean)
        .join(', ');
      return [
        `### ${occ.reference}${matchedText ? ` (${matchedText})` : ''}`,
        `- **GHT:** "${cleanGht}"`,
        occ.web ? `- **WEB:** "${occ.web}"` : '',
        occ.greek ? `- **Greek:** ${occ.greek}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    });

    try {
      await navigator.clipboard.writeText([...headerLines, ...verseBlocks].join('\n\n'));
      setCopiedKey('summary');
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === 'summary' ? null : cur));
      }, 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportPdf = async () => {
    if (!payload || payload.occurrences.length === 0 || exportingPdf) return;
    setExportingPdf(true);
    setError('');
    try {
      const versesForPdf: GhtVerse[] = payload.occurrences.map((occ) => {
        const builtTokens = buildInterlinearTokensFromGreek(occ.greekTokens);
        return {
          id: `conc-${occ.bookId}-${occ.chapter}-${occ.verse}`,
          bookId: occ.bookId,
          chapter: occ.chapter,
          verse: occ.verse,
          reference: occ.reference,
          topic: `Strong's ${normalizedCode} (${displayGreek})`,
          ghtRendering: occ.ght,
          standardEnglish: occ.web,
          conventionalNote: '',
          greek: occ.greek,
          transliteration: builtTokens.map((t) => t.transliteration).join(' '),
          tokens: builtTokens,
        };
      });
      const fallbackBook = GHT_NT_BOOKS[0];
      const summaryParts = [
        `${payload.totalOccurrences.toLocaleString()} occurrences across ${payload.totalVerses.toLocaleString()} verses in ${payload.bookBreakdown.length} NT ${payload.bookBreakdown.length === 1 ? 'book' : 'books'}.`,
      ];
      if (lexicon?.ghtGloss) summaryParts.push(`GHT Literal Gloss: ${lexicon.ghtGloss}.`);
      if (lexicon?.englishTranslations) {
        summaryParts.push(`Regular English (KJV/ESV/NASB): ${lexicon.englishTranslations}.`);
      }
      if (lexicon?.definition) summaryParts.push(lexicon.definition);

      const bookMeta = {
        ...fallbackBook,
        id: `concordance-${normalizedCode.toLowerCase()}`,
        name: activeBookName
          ? `Strong's ${normalizedCode} (${displayGreek}) in ${activeBookName}`
          : `Strong's ${normalizedCode} (${displayGreek}) — GHT Concordance`,
        summary: summaryParts.join(' '),
      };
      const { downloadGhtHardcopyPdf } = await import('../utils/pdfGenerator');
      await downloadGhtHardcopyPdf(bookMeta, versesForPdf, {
        rawNotation: notationMode === 'raw',
        hideBookId: true,
        filename:
          selectedBookId !== 'ALL'
            ? `ght-concordance-${normalizedCode.toLowerCase()}-${selectedBookId.toLowerCase()}.pdf`
            : `ght-concordance-${normalizedCode.toLowerCase()}.pdf`,
      });
    } catch {
      setError('Unable to generate the concordance PDF right now. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="concordance-modal-title"
      className="no-print fixed inset-0 z-[52] flex items-center justify-center bg-black/55 p-0 dark:bg-black/75 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-5xl flex-col overflow-hidden bg-[var(--color-paper)] sm:max-h-[90vh] sm:rounded-xl sm:border sm:border-[var(--color-hairline)] sm:shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-hairline)] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
              <span className="font-semibold text-[var(--color-accent-text)]">
                Strong&apos;s {normalizedCode} · Greek Concordance
              </span>
              {payload && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {payload.totalOccurrences.toLocaleString()} occurrences across{' '}
                    {payload.totalVerses.toLocaleString()} verses in {payload.bookBreakdown.length} NT{' '}
                    {payload.bookBreakdown.length === 1 ? 'book' : 'books'}
                  </span>
                </>
              )}
            </div>

            <h2
              id="concordance-modal-title"
              className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-serif text-2xl font-medium text-[var(--color-ink)] sm:text-3xl"
            >
              <span lang="el">{displayGreek}</span>
              {displayTranslit && (
                <span className="font-mono text-sm font-normal text-[var(--color-ink-muted)]">
                  ({displayTranslit})
                </span>
              )}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close Strong's Greek concordance"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/50 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <a
              href={getStrongsExternalUrl(normalizedCode)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <span>BibleHub Full Lexicon ({normalizedCode})</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {payload && payload.occurrences.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyStudySummary()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper)] whitespace-nowrap"
              >
                {copiedKey === 'summary' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied Word Study</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                    <span>Copy Word Study</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleExportPdf()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--color-accent-bg-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{exportingPdf ? 'Generating PDF...' : 'Export Concordance PDF'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div ref={bodyScrollRef} className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError('')}
                aria-label="Dismiss error"
                className="shrink-0 p-1 hover:opacity-75"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Lexicon Definition Block */}
          {lexicon && (
            <div className="border-b border-[var(--color-hairline)] pb-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                    GHT Hyper-literal Gloss
                  </p>
                  <p className="mt-1 font-serif text-base text-[var(--color-ink)]">
                    {lexicon.ghtGloss}
                  </p>
                </div>
                <div className="md:border-l md:border-[var(--color-hairline)] md:pl-5">
                  <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                    Conventional English (KJV / ESV / NASB)
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink)]">
                    {lexicon.englishTranslations}
                  </p>
                </div>
              </div>
              {lexicon.definition && (
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {lexicon.definition}
                </p>
              )}
            </div>
          )}

          {/* Inflected Byzantine Greek Forms Strip */}
          {payload && payload.greekForms.length > 0 && (
            <div className="border-b border-[var(--color-hairline)] py-4">
              <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                Byzantine Greek Inflected Forms in the New Testament
              </p>
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm text-[var(--color-ink)]">
                {payload.greekForms.map((item, idx) => (
                  <span key={item.form} className="inline-flex items-baseline gap-1">
                    <span lang="el" className="font-serif text-base">
                      {item.form}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                      ({item.count})
                    </span>
                    {idx < payload.greekForms.length - 1 && (
                      <span aria-hidden="true" className="ml-1.5 text-[var(--color-ink-muted)]">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </p>
            </div>
          )}

          {/* Garth's Citing Essays */}
          {onOpenEssay && payload && payload.essays.length > 0 && (
            <div className="border-b border-[var(--color-hairline)] py-4">
              <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                Garth&apos;s Archive Essays Discussing {normalizedCode} / {displayGreek} (
                {payload.essays.length})
              </p>
              <ul className="mt-2.5 divide-y divide-[var(--color-hairline)]/60">
                {payload.essays.map((essayRef) => (
                  <li
                    key={`conc-essay-${essayRef.id}`}
                    className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          skipFocusRestoreRef.current = true;
                          onClose();
                          onOpenEssay(essayRef.id, essayRef.query);
                        }}
                        className="text-left font-serif text-sm font-medium text-[var(--color-ink)] hover:text-[var(--color-accent-text)]"
                      >
                        {essayRef.title}
                      </button>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                        &ldquo;{essayRef.snippet}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        skipFocusRestoreRef.current = true;
                        onClose();
                        onOpenEssay(essayRef.id, essayRef.query);
                      }}
                      className="inline-flex min-h-[30px] shrink-0 items-center gap-1 self-start rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
                    >
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      <span>Read Essay</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Book Distribution Filter */}
          {payload && payload.bookBreakdown.length > 1 && (
            <div className="border-b border-[var(--color-hairline)] py-4">
              <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                Filter Occurrences by New Testament Book
              </p>
              <div
                role="group"
                aria-label="Filter concordance by New Testament book"
                className="mt-2 flex flex-wrap items-center gap-1.5"
              >
                <button
                  type="button"
                  aria-pressed={selectedBookId === 'ALL'}
                  onClick={() => {
                    setSelectedBookId('ALL');
                    bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                    selectedBookId === 'ALL'
                      ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] text-white'
                      : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                  }`}
                >
                  All Books ({payload.totalVerses})
                </button>
                {payload.bookBreakdown.map((stat) => {
                  const active = selectedBookId === stat.bookId;
                  return (
                    <button
                      key={stat.bookId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedBookId(stat.bookId);
                        bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] text-white'
                          : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                      }`}
                    >
                      {stat.bookName} ({stat.verseCount})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Occurrences List */}
          <div className="pt-5">
            {loading && !payload ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
                <p className="font-serif text-base text-[var(--color-ink)]">
                  Building 27-book concordance for {normalizedCode}…
                </p>
              </div>
            ) : payload && payload.occurrences.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-serif text-base text-[var(--color-ink)]">
                  No Byzantine Greek New Testament verses matched Strong&apos;s {normalizedCode}.
                </p>
              </div>
            ) : payload ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                  <p className="font-mono tabular-nums">
                    Showing {payload.occurrences.length} of {payload.filteredTotal.toLocaleString()}{' '}
                    matching {payload.filteredTotal === 1 ? 'verse' : 'verses'}
                    {activeBookName ? ` in ${activeBookName}` : ' across all 27 NT books'}
                  </p>
                  {loading && (
                    <span className="inline-flex items-center gap-1.5 text-[var(--color-accent-text)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Updating…</span>
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[var(--color-hairline)]">
                  {payload.occurrences.map((occ) => {
                    const matchedSet = new Set(occ.matchedIndices);
                    const matchedDetails = occ.matchedIndices
                      .map((idx) => occ.greekTokens[idx])
                      .filter((t): t is CompactGreekToken => Boolean(t));
                    const copyId = `occ-${occ.reference}`;

                    return (
                      <article
                        key={`${occ.bookId}-${occ.chapter}-${occ.verse}`}
                        className="py-4 first:pt-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2 text-xs text-[var(--color-ink-muted)]">
                            <h3 className="font-serif text-base font-medium text-[var(--color-ink)]">
                              {occ.reference}
                            </h3>
                            {matchedDetails.map((tok, i) => {
                              const parsedMorph = decodeRobinsonParsing(tok[2]);
                              return (
                                <span
                                  key={`${occ.reference}-md-${i}`}
                                  className="inline-flex items-baseline gap-1.5"
                                >
                                  <span aria-hidden="true">·</span>
                                  <span lang="el" className="font-serif text-sm font-medium text-[var(--color-accent-text)]">
                                    {tok[0]}
                                  </span>
                                  <span
                                    title={parsedMorph.full}
                                    className="font-mono text-[11px]"
                                  >
                                    {parsedMorph.short}
                                  </span>
                                </span>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                skipFocusRestoreRef.current = true;
                                onClose();
                                onJumpToVerse(occ.bookId, occ.chapter, occ.reference);
                              }}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
                            >
                              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Open in GHT</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopyOccurrence(occ)}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap"
                            >
                              {copiedKey === copyId ? (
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
                          </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                              GHT Hyper-literal
                            </p>
                            <p className="mt-1 font-serif text-sm leading-relaxed text-[var(--color-ink)] sm:text-[15px]">
                              <GhtFormattedText text={occ.ght} mode={notationMode} />
                            </p>
                          </div>
                          {occ.web && (
                            <div className="md:border-l md:border-[var(--color-hairline)] md:pl-4">
                              <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                                Regular English (WEB)
                              </p>
                              <p className="mt-1 font-serif text-sm leading-relaxed text-[var(--color-ink-muted)]">
                                {occ.web}
                              </p>
                            </div>
                          )}
                        </div>

                        {occ.greekTokens.length > 0 && (
                          <p
                            lang="el"
                            className="mt-2 font-serif text-sm leading-relaxed text-[var(--color-ink-muted)]"
                          >
                            {occ.greekTokens.map((tok, idx) => (
                              <span key={`${occ.reference}-gt-${idx}`}>
                                <span
                                  className={
                                    matchedSet.has(idx)
                                      ? 'rounded-xs bg-amber-200/75 px-1 font-medium text-[var(--color-ink)] dark:bg-amber-400/30 dark:text-amber-100'
                                      : ''
                                  }
                                >
                                  {tok[0]}
                                </span>
                                {idx < occ.greekTokens.length - 1 ? ' ' : ''}
                              </span>
                            ))}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                {payload.filteredTotal > payload.occurrences.length && (
                  <p className="mt-4 border-t border-[var(--color-hairline)] pt-3 text-center text-xs text-[var(--color-ink-muted)]">
                    Showing the first {payload.occurrences.length} of{' '}
                    {payload.filteredTotal.toLocaleString()} verses. Select a specific New Testament
                    book above to inspect every occurrence in that book.
                  </p>
                )}
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
