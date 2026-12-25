import { ArrowRight, BookOpen, Loader2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FULL_WRITINGS_CATALOG, type CatalogArticle } from '../data/fullArchiveCatalog';

export interface ScriptureBookSummary {
  bookId: string;
  name: string;
  shortName: string;
  testament: 'OT' | 'NT';
  essayCount: number;
  citationCount: number;
}

interface ScriptureIndexSummaryPayload {
  ok: boolean;
  totalBooksCited: number;
  totalEssayLinks: number;
  totalCitations: number;
  books: ScriptureBookSummary[];
}

interface ScriptureBookEssayMatch {
  id: string;
  title: string;
  refs: string[];
  refCount: number;
  firstQuery: string;
  snippet: string;
}

interface ScriptureBookDetailPayload {
  ok: boolean;
  book: ScriptureBookSummary;
  essays: ScriptureBookEssayMatch[];
}

interface ScriptureIndexModalProps {
  onClose: () => void;
  onOpenArticle: (entry: CatalogArticle, searchHint?: string) => void;
  onJumpToGhtBook: (bookId: string, bookName: string) => void;
}

const CATALOG_BY_ID = new Map<string, CatalogArticle>(
  FULL_WRITINGS_CATALOG.map((entry) => [entry.id, entry]),
);

let cachedSummary: ScriptureIndexSummaryPayload | null = null;
const cachedBookDetails = new Map<string, ScriptureBookDetailPayload>();

export function ScriptureIndexModal({
  onClose,
  onOpenArticle,
  onJumpToGhtBook,
}: ScriptureIndexModalProps) {
  const [summary, setSummary] = useState<ScriptureIndexSummaryPayload | null>(cachedSummary);
  const [summaryLoading, setSummaryLoading] = useState(!cachedSummary);
  const [summaryError, setSummaryError] = useState('');
  const [summaryRetry, setSummaryRetry] = useState(0);

  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [bookQuery, setBookQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<string>('');

  const [bookDetail, setBookDetail] = useState<ScriptureBookDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailRetry, setDetailRetry] = useState(0);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const skipFocusRestoreRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (!skipFocusRestoreRef.current) {
        previouslyFocused?.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    if (cachedSummary) {
      setSummary(cachedSummary);
      setSummaryLoading(false);
      return;
    }

    const controller = new AbortController();
    setSummaryLoading(true);
    setSummaryError('');

    fetch('/api/scripture-index', {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ScriptureIndexSummaryPayload>;
      })
      .then((data) => {
        if (!data.ok || !Array.isArray(data.books)) {
          throw new Error('Unexpected Scripture index response.');
        }
        cachedSummary = data;
        setSummary(data);
        setSummaryLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSummaryError('Unable to load the Scripture index right now. Reconnect to browse citations by Bible book.');
        setSummaryLoading(false);
      });

    return () => controller.abort();
  }, [summaryRetry]);

  // Pick a meaningful default book once summary arrives (prefer Romans if cited, else most-cited book)
  useEffect(() => {
    if (!summary || selectedBookId) return;
    const romans = summary.books.find((b) => b.bookId === 'ROM' && b.essayCount > 0);
    if (romans) {
      setSelectedBookId(romans.bookId);
      return;
    }
    const mostCited = [...summary.books].sort((a, b) => b.essayCount - a.essayCount)[0];
    if (mostCited) {
      setSelectedBookId(mostCited.bookId);
    }
  }, [summary, selectedBookId]);

  useEffect(() => {
    if (!selectedBookId) return;

    const cached = cachedBookDetails.get(selectedBookId);
    if (cached) {
      setBookDetail(cached);
      setDetailLoading(false);
      setDetailError('');
      if (detailScrollRef.current) detailScrollRef.current.scrollTop = 0;
      return;
    }

    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError('');

    fetch(`/api/scripture-index/${encodeURIComponent(selectedBookId)}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ScriptureBookDetailPayload>;
      })
      .then((data) => {
        if (!data.ok || !data.book) throw new Error('Invalid book index response.');
        cachedBookDetails.set(selectedBookId, data);
        setBookDetail(data);
        setDetailLoading(false);
        if (detailScrollRef.current) detailScrollRef.current.scrollTop = 0;
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setDetailError('Could not load essay citations for this Bible book.');
        setDetailLoading(false);
      });

    return () => controller.abort();
  }, [selectedBookId, detailRetry]);

  const filteredBooks = useMemo(() => {
    if (!summary) return { ot: [] as ScriptureBookSummary[], nt: [] as ScriptureBookSummary[] };
    const q = bookQuery.trim().toLowerCase();
    const matches = summary.books.filter((book) => {
      if (testamentFilter !== 'ALL' && book.testament !== testamentFilter) return false;
      if (!q) return true;
      return (
        book.name.toLowerCase().includes(q) ||
        book.shortName.toLowerCase().includes(q) ||
        book.bookId.toLowerCase().includes(q)
      );
    });
    return {
      ot: matches.filter((b) => b.testament === 'OT'),
      nt: matches.filter((b) => b.testament === 'NT'),
    };
  }, [summary, testamentFilter, bookQuery]);

  const selectedBookSummary = useMemo(
    () => summary?.books.find((b) => b.bookId === selectedBookId) ?? null,
    [summary, selectedBookId],
  );

  const handleOpenEssay = (essayId: string, searchHint?: string) => {
    const entry = CATALOG_BY_ID.get(essayId);
    if (!entry) return;
    skipFocusRestoreRef.current = true;
    onClose();
    onOpenArticle(entry, searchHint);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scripture-index-heading"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-0 dark:bg-black/75 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden bg-[var(--color-paper)] sm:max-h-[90vh] sm:rounded-xl sm:border sm:border-[var(--color-hairline)] sm:shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-hairline)] bg-[var(--color-surface)] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2
              id="scripture-index-heading"
              className="font-serif text-xl font-medium tracking-tight text-[var(--color-ink)] sm:text-2xl"
            >
              Scripture Index of Essays
            </h2>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)] tabular-nums">
              {summary ? (
                <>
                  <span>{summary.totalBooksCited} of 66 Bible books cited</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{summary.totalCitations.toLocaleString()} distinct passage references</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Old &amp; New Testament</span>
                </>
              ) : (
                <span>Browse Garth&apos;s 100 essays &amp; scripts by cited Bible book</span>
              )}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Scripture Index"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {summaryLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-sm text-[var(--color-ink-muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
            <span>Indexing Scripture references across the archive...</span>
          </div>
        ) : summaryError ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <p className="max-w-md font-serif text-base text-[var(--color-ink)]">{summaryError}</p>
            <button
              type="button"
              onClick={() => setSummaryRetry((n) => n + 1)}
              className="inline-flex min-h-[38px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)]"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Canonical Book Grid */}
            <div className="flex min-h-0 flex-col border-b border-[var(--color-hairline)] bg-[var(--color-paper)] lg:col-span-5 lg:border-r lg:border-b-0">
              <div className="space-y-3 border-b border-[var(--color-hairline)] p-4">
                <div
                  role="group"
                  aria-label="Filter by testament"
                  className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--color-stone-wash)] p-1"
                >
                  {(
                    [
                      { id: 'ALL', label: 'All (66)' },
                      { id: 'OT', label: 'Old Test.' },
                      { id: 'NT', label: 'New Test.' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={testamentFilter === tab.id}
                      onClick={() => setTestamentFilter(tab.id)}
                      className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        testamentFilter === tab.id
                          ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <label htmlFor="scripture-book-filter" className="sr-only">
                    Filter Bible books
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="scripture-book-filter"
                    type="search"
                    value={bookQuery}
                    onChange={(e) => setBookQuery(e.target.value)}
                    placeholder="Filter book (e.g. Romans, Isaiah, Psalms)..."
                    className="block min-h-[38px] w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--color-ink)] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:border-[var(--color-accent-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25"
                  />
                </div>
              </div>

              <div className="max-h-56 flex-1 overflow-y-auto p-4 lg:max-h-none">
                {filteredBooks.ot.length === 0 && filteredBooks.nt.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--color-ink-muted)]">
                    No Bible book matched &ldquo;{bookQuery.trim()}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {filteredBooks.nt.length > 0 && (
                      <div>
                        <p className="font-mono text-[11px] font-medium tracking-wide text-[var(--color-ink-muted)]">
                          New Testament ({filteredBooks.nt.length})
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                          {filteredBooks.nt.map((book) => {
                            const active = book.bookId === selectedBookId;
                            const hasCitations = book.essayCount > 0;
                            return (
                              <button
                                key={book.bookId}
                                type="button"
                                onClick={() => setSelectedBookId(book.bookId)}
                                aria-pressed={active}
                                className={`flex min-h-[38px] items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-accent-text)] ${
                                  active
                                    ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] font-medium text-white'
                                    : hasCitations
                                      ? 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                                      : 'border-transparent bg-transparent text-[var(--color-ink-muted)] opacity-55 hover:border-[var(--color-hairline)]'
                                }`}
                              >
                                <span className="truncate">{book.name}</span>
                                <span
                                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                    active ? 'text-white/85' : 'text-[var(--color-ink-muted)]'
                                  }`}
                                >
                                  {book.essayCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {filteredBooks.ot.length > 0 && (
                      <div>
                        <p className="font-mono text-[11px] font-medium tracking-wide text-[var(--color-ink-muted)]">
                          Old Testament ({filteredBooks.ot.length})
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                          {filteredBooks.ot.map((book) => {
                            const active = book.bookId === selectedBookId;
                            const hasCitations = book.essayCount > 0;
                            return (
                              <button
                                key={book.bookId}
                                type="button"
                                onClick={() => setSelectedBookId(book.bookId)}
                                aria-pressed={active}
                                className={`flex min-h-[38px] items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-accent-text)] ${
                                  active
                                    ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] font-medium text-white'
                                    : hasCitations
                                      ? 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                                      : 'border-transparent bg-transparent text-[var(--color-ink-muted)] opacity-55 hover:border-[var(--color-hairline)]'
                                }`}
                              >
                                <span className="truncate">{book.name}</span>
                                <span
                                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                    active ? 'text-white/85' : 'text-[var(--color-ink-muted)]'
                                  }`}
                                >
                                  {book.essayCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Essays Citing Selected Book */}
            <div ref={detailScrollRef} className="min-h-0 flex-1 overflow-y-auto bg-[var(--color-surface)] p-5 sm:p-6 lg:col-span-7">
              {selectedBookSummary && (
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-hairline)] pb-4">
                  <div>
                    <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                      {selectedBookSummary.testament === 'NT' ? 'New Testament' : 'Old Testament'}
                    </p>
                    <h3 className="mt-0.5 font-serif text-2xl font-medium text-[var(--color-ink)]">
                      {selectedBookSummary.name}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--color-ink-muted)] tabular-nums">
                      {selectedBookSummary.essayCount === 0
                        ? 'No direct chapter:verse citations found in the essays.'
                        : `Cited in ${selectedBookSummary.essayCount} ${
                            selectedBookSummary.essayCount === 1 ? 'essay' : 'essays'
                          } · ${selectedBookSummary.citationCount} distinct ${
                            selectedBookSummary.citationCount === 1 ? 'passage' : 'passages'
                          }`}
                    </p>
                  </div>

                  {selectedBookSummary.testament === 'NT' && (
                    <button
                      type="button"
                      onClick={() => {
                        skipFocusRestoreRef.current = true;
                        onClose();
                        onJumpToGhtBook(selectedBookSummary.bookId, selectedBookSummary.name);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--color-accent-text)] bg-[var(--color-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-accent-text)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Read {selectedBookSummary.name} in GHT</span>
                    </button>
                  )}
                </div>
              )}

              {detailLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--color-ink-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
                  <span>Loading essays citing {selectedBookSummary?.name}...</span>
                </div>
              ) : detailError ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                  <p className="text-sm text-[var(--color-ink-muted)]">{detailError}</p>
                  <button
                    type="button"
                    onClick={() => setDetailRetry((n) => n + 1)}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)]"
                  >
                    Retry
                  </button>
                </div>
              ) : bookDetail && bookDetail.essays.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-serif text-base text-[var(--color-ink)]">
                    None of Garth&apos;s archived essays cite {bookDetail.book.name} by chapter and verse.
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                    Select any book with a non-zero count on the left to inspect its essays.
                  </p>
                </div>
              ) : bookDetail ? (
                <ul className="mt-2 divide-y divide-[var(--color-hairline)]">
                  {bookDetail.essays.map((item) => {
                    const catalogMeta = CATALOG_BY_ID.get(item.id);
                    return (
                      <li key={item.id} className="py-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEssay(item.id, item.firstQuery)}
                            className="text-left font-serif text-base font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                          >
                            {item.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEssay(item.id, item.firstQuery)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                          >
                            <span>Open Essay</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        {catalogMeta && (
                          <p className="mt-1 text-xs text-[var(--color-ink-muted)] tabular-nums">
                            <span>{catalogMeta.accession}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{catalogMeta.category}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{catalogMeta.readTime}</span>
                          </p>
                        )}

                        <p className="mt-2 font-mono text-xs text-[var(--color-accent-text)] tabular-nums">
                          {item.refs.join(' · ')}
                          {item.refCount > item.refs.length
                            ? ` · +${item.refCount - item.refs.length} more`
                            : ''}
                        </p>

                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                          {item.snippet}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
