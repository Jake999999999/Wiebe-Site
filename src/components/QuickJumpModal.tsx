import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FileText,
  Loader2,
  Play,
  Search,
  X,
} from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { isSafeExternalUrl } from '../data/archiveData';
import {
  ALL_VIDEO_TEACHINGS,
  FULL_WRITINGS_CATALOG,
  type CatalogArticle,
  type GhtStudyLink,
} from '../data/fullArchiveCatalog';
import { GHT_NT_BOOKS } from '../data/ghtNewTestament';
import {
  getStrongsExternalUrl,
  isFullStrongsDictionaryLoaded,
  loadFullStrongsGreekDictionary,
  lookupStrongsCode,
} from '../data/strongsLexicon';
import { parseReferenceQuery } from '../utils/scriptureRefs';
import { formatGhtReadablePlainText } from './GhtFormattedText';

interface QuickJumpModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToGht: (link: GhtStudyLink) => void;
  onOpenArticle: (article: CatalogArticle, searchHint?: string) => void;
  onOpenConcordance?: (code: string, greekWord?: string) => void;
}

interface QuickJumpItem {
  id: string;
  group: 'Direct Jump' | "Strong's Lexicon" | 'New Testament (GHT)' | 'Archived Essays' | 'Teaching Videos';
  title: string;
  subtitle: string;
  meta?: string;
  externalUrl?: string;
  onSelect: () => void;
}

interface ApiArticleMatch {
  id: string;
  snippet: string;
  matchCount: number;
}

interface ApiGhtMatch {
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  reference: string;
  ght: string;
  web: string;
}

const PRESET_JUMPS: {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  link: GhtStudyLink;
}[] = [
  {
    id: 'preset-eph-2-8',
    title: 'Ephesians 2:8',
    subtitle: 'Grace & persuasion/faith — GHT + Byzantine Koine Greek',
    meta: 'GHT Passage',
    link: { bookId: 'EPH', chapter: 2, query: 'Ephesians 2:8', label: 'Ephesians 2:8' },
  },
  {
    id: 'preset-rom-8-28',
    title: 'Romans 8:28',
    subtitle: 'All things working together — GHT + Regular English',
    meta: 'GHT Passage',
    link: { bookId: 'ROM', chapter: 8, query: 'Romans 8:28', label: 'Romans 8:28' },
  },
  {
    id: 'preset-heb-13-17',
    title: 'Hebrews 13:17',
    subtitle: 'Peitho (G3982) "be persuaded" vs. "obey"',
    meta: 'GHT Passage',
    link: { bookId: 'HEB', chapter: 13, query: 'Hebrews 13:17', label: 'Hebrews 13:17' },
  },
  {
    id: 'preset-jhn-1-1',
    title: 'John 1:1',
    subtitle: 'In beginning was the Word (Logos, G3056)',
    meta: 'GHT Passage',
    link: { bookId: 'JHN', chapter: 1, query: 'John 1:1', label: 'John 1:1' },
  },
];

export function QuickJumpModal({
  open,
  onClose,
  onJumpToGht,
  onOpenArticle,
  onOpenConcordance,
}: QuickJumpModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipFocusRestoreRef = useRef(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [strongsReady, setStrongsReady] = useState(() => isFullStrongsDictionaryLoaded());
  const [articleHits, setArticleHits] = useState<ApiArticleMatch[]>([]);
  const [ghtHits, setGhtHits] = useState<ApiGhtMatch[]>([]);
  const [remoteHitsQuery, setRemoteHitsQuery] = useState('');
  const [loadingRemote, setLoadingRemote] = useState(false);

  // Focus input and preload full 5,523-entry Strong's dictionary on open (body scroll-lock handled centrally in App)
  useEffect(() => {
    if (!open) {
      setQuery('');
      setSelectedIndex(0);
      setArticleHits([]);
      setGhtHits([]);
      setRemoteHitsQuery('');
      return;
    }

    let cancelled = false;
    skipFocusRestoreRef.current = false;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 15);

    if (!isFullStrongsDictionaryLoaded()) {
      void loadFullStrongsGreekDictionary().then(() => {
        if (!cancelled && isFullStrongsDictionaryLoaded()) setStrongsReady(true);
      });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(focusTimer);
      if (!skipFocusRestoreRef.current) {
        previousFocusRef.current?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const trimmed = deferredQuery.trim();
  const parsedRef = useMemo(() => (trimmed ? parseReferenceQuery(trimmed) : null), [trimmed]);

  // Live remote search across 101 essays + 7,956 NT verses
  useEffect(() => {
    if (!open || trimmed.length < 2) {
      setArticleHits([]);
      setGhtHits([]);
      setRemoteHitsQuery('');
      setLoadingRemote(false);
      return;
    }

    const controller = new AbortController();
    setLoadingRemote(true);

    const timer = window.setTimeout(() => {
      const articlePromise = fetch(`/api/articles/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { ok?: boolean; matches?: ApiArticleMatch[] } | null) =>
          d?.ok && Array.isArray(d.matches) ? d.matches.slice(0, 6) : [],
        )
        .catch(() => []);

      const ghtPromise = parsedRef
        ? Promise.resolve<ApiGhtMatch[]>([])
        : fetch(`/api/ght/search?q=${encodeURIComponent(trimmed)}&limit=6`, {
            signal: controller.signal,
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((d: { ok?: boolean; matches?: ApiGhtMatch[] } | null) =>
              d?.ok && Array.isArray(d.matches) ? d.matches.slice(0, 6) : [],
            )
            .catch(() => []);

      Promise.all([articlePromise, ghtPromise]).then(([aMatches, gMatches]) => {
        if (controller.signal.aborted) return;
        setArticleHits(aMatches);
        setGhtHits(gMatches);
        setRemoteHitsQuery(trimmed);
        setLoadingRemote(false);
      });
    }, 130);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, trimmed, parsedRef]);

  const items = useMemo<QuickJumpItem[]>(() => {
    const out: QuickJumpItem[] = [];

    // Empty state: curated quick jumps + flagship essays
    if (!trimmed) {
      for (const preset of PRESET_JUMPS) {
        out.push({
          id: preset.id,
          group: 'Direct Jump',
          title: preset.title,
          subtitle: preset.subtitle,
          meta: preset.meta,
          onSelect: () => {
            skipFocusRestoreRef.current = true;
            onClose();
            onJumpToGht(preset.link);
          },
        });
      }
      for (const article of FULL_WRITINGS_CATALOG.filter((a) => a.featured).slice(0, 4)) {
        out.push({
          id: `feat-${article.id}`,
          group: 'Archived Essays',
          title: article.title,
          subtitle: article.summary,
          meta: `${article.accession} · ${article.readTime}`,
          onSelect: () => {
            skipFocusRestoreRef.current = true;
            onClose();
            onOpenArticle(article);
          },
        });
      }
      return out;
    }

    const lower = trimmed.toLowerCase();

    // 1. Direct NT reference jump (e.g., "Rom 8:28", "Eph 2:8-10", or "Eph 2")
    if (parsedRef) {
      const bookMeta = GHT_NT_BOOKS.find((b) => b.id === parsedRef.bookId);
      if (bookMeta) {
        const verseDisplay =
          parsedRef.verse !== undefined
            ? parsedRef.endVerse !== undefined
              ? `${parsedRef.verse}–${parsedRef.endVerse}`
              : `${parsedRef.verse}`
            : null;
        const verseQuerySpec =
          parsedRef.verse !== undefined
            ? parsedRef.endVerse !== undefined
              ? `${parsedRef.verse}-${parsedRef.endVerse}`
              : `${parsedRef.verse}`
            : null;
        const refLabel =
          verseDisplay !== null
            ? `${bookMeta.name} ${parsedRef.chapter}:${verseDisplay}`
            : `${bookMeta.name} Chapter ${parsedRef.chapter}`;
        out.push({
          id: `direct-ref-${parsedRef.bookId}-${parsedRef.chapter}-${parsedRef.verse ?? 0}-${parsedRef.endVerse ?? 0}`,
          group: 'Direct Jump',
          title: refLabel,
          subtitle: 'Open directly in the 27-Book GHT Reader & Byzantine Greek Interlinear',
          meta: `${bookMeta.id} · ${bookMeta.division}`,
          onSelect: () => {
            skipFocusRestoreRef.current = true;
            onClose();
            onJumpToGht({
              bookId: bookMeta.id,
              chapter: parsedRef.chapter,
              query:
                verseQuerySpec !== null
                  ? `${bookMeta.name} ${parsedRef.chapter}:${verseQuerySpec}`
                  : undefined,
              label: refLabel,
            });
          },
        });
      }
    }

    // 2. Strong's Greek / Hebrew code match
    const strongsClean = trimmed.replace(/^strong'?s?\s*/i, '').trim();
    if (/^[gh]?\d{1,4}$/i.test(strongsClean)) {
      const code = /^[gh]/i.test(strongsClean) ? strongsClean.toUpperCase() : `G${strongsClean}`;
      const entry = lookupStrongsCode(code);
      if (entry) {
        const gMatch = entry.code.match(/^G0*(\d{1,4})$/i);
        const gNum = gMatch ? parseInt(gMatch[1], 10) : 0;
        const isGreekNtCode = gNum >= 1 && gNum <= 5624;
        const canOpenConcordance = Boolean(onOpenConcordance && isGreekNtCode);
        out.push({
          id: `strongs-${entry.code}`,
          group: "Strong's Lexicon",
          title: `${entry.code} · ${entry.original} (${entry.transliteration})`,
          subtitle: `GHT: ${entry.ghtGloss} · Regular Eng: ${entry.englishTranslations}`,
          meta: canOpenConcordance
            ? `${entry.language} · Open 27-book Concordance`
            : isGreekNtCode
              ? `${entry.language} · Search all NT occurrences`
              : `${entry.language} · BibleHub Lexicon`,
          externalUrl: isGreekNtCode ? undefined : getStrongsExternalUrl(entry.code),
          onSelect: () => {
            skipFocusRestoreRef.current = true;
            onClose();
            if (canOpenConcordance && onOpenConcordance) {
              onOpenConcordance(entry.code, entry.original);
            } else if (isGreekNtCode) {
              onJumpToGht({
                bookId: 'EPH',
                query: entry.code,
                label: `Search ${entry.code}`,
              });
            }
          },
        });
      }
    }

    // 3. Matching NT Book names (e.g. "Ephesians", "Hebrews", "Revelation")
    if (!parsedRef && lower.length >= 2) {
      const matchedBooks = GHT_NT_BOOKS.filter(
        (b) =>
          b.name.toLowerCase().includes(lower) ||
          b.shortName.toLowerCase() === lower ||
          b.id.toLowerCase() === lower,
      ).slice(0, 3);
      for (const book of matchedBooks) {
        out.push({
          id: `book-${book.id}`,
          group: 'Direct Jump',
          title: `${book.name} (Chapter 1–${book.chapters})`,
          subtitle: book.summary,
          meta: `${book.id} · ${book.division}`,
          onSelect: () => {
            skipFocusRestoreRef.current = true;
            onClose();
            onJumpToGht({ bookId: book.id, chapter: 1, label: book.name });
          },
        });
      }
    }

    // 4. Archived Essays (combine local title/summary hits + live server full-text hits for current query)
    const activeArticleHits = remoteHitsQuery === trimmed ? articleHits : [];
    const activeGhtHits = remoteHitsQuery === trimmed ? ghtHits : [];

    const seenEssayIds = new Set<string>();
    const localEssays = FULL_WRITINGS_CATALOG.filter(
      (a) =>
        a.title.toLowerCase().includes(lower) ||
        a.summary.toLowerCase().includes(lower) ||
        a.legacyFile.toLowerCase().includes(lower) ||
        a.accession.toLowerCase().includes(lower),
    ).slice(0, 5);

    for (const essay of localEssays) {
      seenEssayIds.add(essay.id);
      const apiHit = activeArticleHits.find((h) => h.id === essay.id);
      out.push({
        id: `essay-${essay.id}`,
        group: 'Archived Essays',
        title: essay.title,
        subtitle: apiHit ? apiHit.snippet : essay.summary,
        meta: apiHit
          ? `${essay.accession} · ${apiHit.matchCount} ${apiHit.matchCount === 1 ? 'match' : 'matches'}`
          : `${essay.accession} · ${essay.readTime}`,
        onSelect: () => {
          skipFocusRestoreRef.current = true;
          onClose();
          onOpenArticle(essay, trimmed);
        },
      });
    }

    for (const hit of activeArticleHits) {
      if (seenEssayIds.has(hit.id)) continue;
      const essay = FULL_WRITINGS_CATALOG.find((a) => a.id === hit.id);
      if (!essay) continue;
      seenEssayIds.add(essay.id);
      out.push({
        id: `essay-ft-${essay.id}`,
        group: 'Archived Essays',
        title: essay.title,
        subtitle: hit.snippet,
        meta: `${essay.accession} · ${hit.matchCount} ${hit.matchCount === 1 ? 'match' : 'matches'}`,
        onSelect: () => {
          skipFocusRestoreRef.current = true;
          onClose();
          onOpenArticle(essay, trimmed);
        },
      });
      if (seenEssayIds.size >= 6) break;
    }

    // 5. GHT New Testament verse matches from server
    for (const v of activeGhtHits.slice(0, 5)) {
      out.push({
        id: `ght-${v.bookId}-${v.chapter}-${v.verse}`,
        group: 'New Testament (GHT)',
        title: v.reference,
        subtitle: v.web || formatGhtReadablePlainText(v.ght),
        meta: 'Open in GHT Reader',
        onSelect: () => {
          skipFocusRestoreRef.current = true;
          onClose();
          onJumpToGht({
            bookId: v.bookId,
            chapter: v.chapter,
            query: v.reference,
            label: v.reference,
          });
        },
      });
    }

    // 6. Teaching Videos (65 videos)
    const videoHits = ALL_VIDEO_TEACHINGS.filter(
      (v) => v.title.toLowerCase().includes(lower) || v.note.toLowerCase().includes(lower),
    ).slice(0, 4);

    for (const video of videoHits) {
      const safeUrl = isSafeExternalUrl(video.url)
        ? video.url
        : 'https://www.youtube.com/@GarthDWiebe';
      out.push({
        id: `video-${video.index}`,
        group: 'Teaching Videos',
        title: video.title,
        subtitle: video.note || 'YouTube teaching video by Garth D. Wiebe',
        meta: video.duration ? `${video.duration} · YouTube` : 'YouTube',
        externalUrl: safeUrl,
        onSelect: () => {
          onClose();
        },
      });
    }

    return out;
  }, [
    trimmed,
    parsedRef,
    strongsReady,
    articleHits,
    ghtHits,
    remoteHitsQuery,
    onClose,
    onJumpToGht,
    onOpenArticle,
    onOpenConcordance,
  ]);

  // Reset active highlight when item list changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [trimmed, items.length]);

  // Keyboard navigation inside Quick-Jump modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (items.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % items.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
      } else if (e.key === 'Enter') {
        const activeEl = document.activeElement as HTMLElement | null;
        if (
          activeEl &&
          activeEl !== inputRef.current &&
          (activeEl.tagName === 'BUTTON' || activeEl.tagName === 'A') &&
          !activeEl.hasAttribute('data-qj-idx')
        ) {
          return;
        }
        const chosen = items[selectedIndex];
        if (!chosen) return;
        e.preventDefault();
        if (chosen.externalUrl) {
          const anchor = listRef.current?.querySelector<HTMLAnchorElement>(
            `a[data-qj-idx="${selectedIndex}"]`,
          );
          if (anchor) {
            anchor.click();
          } else {
            onClose();
          }
        } else {
          chosen.onSelect();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, selectedIndex, onClose]);

  // Keep active keyboard selection scrolled into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-qj-idx="${selectedIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [open, selectedIndex]);

  if (!open) return null;

  // Group items while preserving flat index for keyboard navigation
  const groupedSections: { group: QuickJumpItem['group']; entries: { item: QuickJumpItem; flatIndex: number }[] }[] = [];
  items.forEach((item, flatIndex) => {
    const existing = groupedSections.find((g) => g.group === item.group);
    if (existing) {
      existing.entries.push({ item, flatIndex });
    } else {
      groupedSections.push({ group: item.group, entries: [{ item, flatIndex }] });
    }
  });

  const renderIcon = (group: QuickJumpItem['group']) => {
    if (group === 'Archived Essays') {
      return <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />;
    }
    if (group === 'Teaching Videos') {
      return <Play className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />;
    }
    return <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick-jump archive search"
      className="no-print fixed inset-0 z-[55] flex items-start justify-center bg-black/50 px-3 pt-12 pb-6 dark:bg-black/75 sm:px-6 sm:pt-20"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--color-hairline)] bg-[var(--color-paper)] shadow-2xl">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-3.5">
          {loadingRemote ? (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-[var(--color-accent-text)]"
              aria-hidden="true"
            />
          ) : (
            <Search
              className="h-4 w-4 shrink-0 text-[var(--color-ink-muted)]"
              aria-hidden="true"
            />
          )}
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a verse (Rom 8:28), Strong's (G4102), essay, or video..."
            aria-label="Search across all Bible verses, Strong's Greek words, essays, and videos"
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--color-ink)] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none sm:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear quick-jump search"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick-jump palette"
            className="inline-flex min-h-[32px] items-center rounded border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2 font-mono text-[11px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            Esc
          </button>
        </div>

        {/* Results Canvas */}
        <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 sm:px-4">
          {groupedSections.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-serif text-base text-[var(--color-ink)]">
                {loadingRemote
                  ? `Searching across 7,956 verses and ${FULL_WRITINGS_CATALOG.length} essays for "${trimmed}"…`
                  : `No verses, Strong's entries, essays, or videos matched "${trimmed}".`}
              </p>
              <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                Try a Scripture reference (e.g. &ldquo;Heb 13:17&rdquo;), a Strong&apos;s number (&ldquo;G3982&rdquo;), or a topic (&ldquo;marriage&rdquo;, &ldquo;healing&rdquo;).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groupedSections.map((section) => (
                <div key={section.group}>
                  <p className="px-2.5 pb-1.5 font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                    {section.group}
                  </p>
                  <ul className="space-y-0.5">
                    {section.entries.map(({ item, flatIndex }) => {
                      const active = flatIndex === selectedIndex;
                      const rowClass = `flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[var(--color-stone-wash)] text-[var(--color-ink)]'
                          : 'text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]/60'
                      }`;

                      if (item.externalUrl) {
                        return (
                          <li key={item.id}>
                            <a
                              data-qj-idx={flatIndex}
                              href={item.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onMouseEnter={() => setSelectedIndex(flatIndex)}
                              onClick={item.onSelect}
                              className={rowClass}
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                {renderIcon(item.group)}
                                <div className="min-w-0">
                                  <p className="truncate font-serif text-sm font-medium text-[var(--color-ink)]">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                                {item.meta && (
                                  <span className="hidden font-mono text-[11px] text-[var(--color-ink-muted)] sm:inline tabular-nums">
                                    {item.meta}
                                  </span>
                                )}
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 text-[var(--color-ink-muted)]"
                                  aria-hidden="true"
                                />
                              </div>
                            </a>
                          </li>
                        );
                      }

                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            data-qj-idx={flatIndex}
                            onMouseEnter={() => setSelectedIndex(flatIndex)}
                            onClick={item.onSelect}
                            className={rowClass}
                          >
                            <div className="flex min-w-0 items-start gap-2.5">
                              {renderIcon(item.group)}
                              <div className="min-w-0">
                                <p className="truncate font-serif text-sm font-medium text-[var(--color-ink)]">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                                  {item.subtitle}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                              {item.meta && (
                                <span className="hidden font-mono text-[11px] text-[var(--color-ink-muted)] sm:inline tabular-nums">
                                  {item.meta}
                                </span>
                              )}
                              <ArrowRight
                                className={`h-3.5 w-3.5 transition-opacity ${
                                  active
                                    ? 'text-[var(--color-accent-text)] opacity-100'
                                    : 'text-[var(--color-ink-muted)] opacity-50'
                                }`}
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quiet Footer Keyboard Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-2 text-[11px] text-[var(--color-ink-muted)]">
          <span>
            27 NT books · 5,523 Strong&apos;s Greek entries · {FULL_WRITINGS_CATALOG.length} essays ·{' '}
            {ALL_VIDEO_TEACHINGS.length} videos
          </span>
          <span className="hidden font-mono sm:inline">↑↓ Navigate · Enter Open · Esc Close</span>
        </div>
      </div>
    </div>
  );
}
