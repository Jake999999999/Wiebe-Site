import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Link2,
  Loader2,
  Moon,
  Pause,
  Play,
  Printer,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Sun,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  READ_ALOUD_RATES,
  type ReadAloudSegment,
  useReadAloud,
} from '../hooks/useReadAloud';
import { isSafeExternalUrl } from '../data/archiveData';
import {
  FULL_WRITINGS_CATALOG,
  type CatalogArticle,
  type GhtStudyLink,
} from '../data/fullArchiveCatalog';
import type { GhtVerse } from '../data/ghtNewTestament';
import { fetchRelatedEssays } from '../utils/staticApiFallback';
import {
  getStrongsExternalUrl,
  isFullStrongsDictionaryLoaded,
  loadFullStrongsGreekDictionary,
  lookupStrongsCode,
  type StrongsLexiconEntry,
} from '../data/strongsLexicon';
import type { SavedVerseBookmark } from '../types/studyBookmarks';
import type { BlockNode, InlineNode, VerbatimArticleDocument } from '../types/verbatimArticle';
import { getCachedVerbatimArticle, loadVerbatimArticle } from '../utils/articleLoader';
import { fetchGhtVersesForRef, type ParsedScriptureRef } from '../utils/scriptureRefs';
import { GhtFormattedText } from './GhtFormattedText';
import {
  type ArticleFontStyle,
  type ArticleTextSize,
  deriveEssayOutline,
  normalizeAnchorId,
  VerbatimArticleRenderer,
} from './VerbatimArticleRenderer';

import type { ArchiveTheme } from './Navbar';

interface ArticleReaderModalProps {
  article: CatalogArticle | null;
  initialSearchQuery?: string;
  theme?: ArchiveTheme;
  onCycleTheme?: () => void;
  isTopmost?: boolean;
  onClose: () => void;
  onSelectArticle: (entry: CatalogArticle) => void;
  isBookmarked: boolean;
  onToggleBookmark: (articleId: string) => void;
  essayNote: string;
  onUpdateEssayNote: (articleId: string, note: string) => void;
  onJumpToGht: (link: GhtStudyLink) => void;
  onOpenConcordance?: (code: string, greekWord?: string) => void;
  savedVerses: SavedVerseBookmark[];
  onToggleVerseBookmark: (verse: GhtVerse) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface RelatedEssayEntry {
  article: CatalogArticle;
  sharedRefs: string[];
}

const RELATED_ESSAYS_CACHE = new Map<string, { id: string; sharedRefs: string[] }[]>();

function computeOfflineFallbackRelated(article: CatalogArticle): RelatedEssayEntry[] {
  const stop = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'does', 'about', 'biblical', 'bible']);
  const tokens = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !stop.has(w)),
    );
  const srcTokens = tokens(`${article.title} ${article.summary}`);

  return FULL_WRITINGS_CATALOG.filter(
    (item) => item.id !== article.id && item.id !== 'ght-new-testament',
  )
    .map((item) => {
      let score = item.category === article.category ? 3 : 0;
      const tTokens = tokens(`${item.title} ${item.summary}`);
      for (const kw of srcTokens) {
        if (tTokens.has(kw)) score += 2;
      }
      return { article: item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ article: item }) => ({ article: item, sharedRefs: [] }));
}

function inlineNodesToSpeech(nodes: InlineNode[]): string {
  return nodes
    .map((n) => (n.type === 'br' ? ' ' : n.text))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSpeechSegmentsFromArticle(
  title: string,
  blocks: BlockNode[],
): ReadAloudSegment[] {
  const segments: ReadAloudSegment[] = [
    { id: 'title', label: 'Title', text: `${title}. By Garth D. Wiebe.` },
  ];
  let idx = 0;

  const visit = (list: BlockNode[]) => {
    for (const block of list) {
      if (block.type === 'heading') {
        const txt = inlineNodesToSpeech(block.children);
        if (txt) {
          idx += 1;
          segments.push({ id: `h-${idx}`, label: txt.slice(0, 44), text: txt });
        }
      } else if (block.type === 'paragraph') {
        const txt = inlineNodesToSpeech(block.children);
        if (txt && txt.length >= 2) {
          idx += 1;
          segments.push({ id: `p-${idx}`, label: `Paragraph ${idx}`, text: txt });
        }
      } else if (block.type === 'blockquote') {
        visit(block.children);
      } else if (block.type === 'list') {
        for (const itemBlocks of block.items) {
          visit(itemBlocks);
        }
      }
    }
  };

  visit(blocks);
  return segments;
}

export function ArticleReaderModal({
  article,
  initialSearchQuery,
  theme = 'light',
  onCycleTheme,
  isTopmost = true,
  onClose,
  onSelectArticle,
  isBookmarked,
  onToggleBookmark,
  essayNote,
  onUpdateEssayNote,
  onJumpToGht,
  onOpenConcordance,
  savedVerses,
  onToggleVerseBookmark,
}: ArticleReaderModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipFocusRestoreRef = useRef(false);
  const findInputRef = useRef<HTMLInputElement | null>(null);

  const [progress, setProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [fontStyle, setFontStyle] = useState<ArticleFontStyle>(() => {
    try {
      return localStorage.getItem('wfa_reader_font') === 'sans' ? 'sans' : 'serif';
    } catch {
      return 'serif';
    }
  });
  const [textSize, setTextSize] = useState<ArticleTextSize>(() => {
    try {
      const saved = localStorage.getItem('wfa_reader_size');
      return saved === 'sm' || saved === 'lg' ? saved : 'md';
    } catch {
      return 'md';
    }
  });
  const [doc, setDoc] = useState<VerbatimArticleDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [pdfError, setPdfError] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [historyStack, setHistoryStack] = useState<CatalogArticle[]>([]);

  // Anchor navigation state (works for both same-essay #anchors and cross-essay slug#anchor)
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<string | null>(null);
  const [activeTocId, setActiveTocId] = useState<string | null>(null);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  // In-essay find state
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [currentMatchIdx, setCurrentMatchIdx] = useState(0);

  // Interactive Strong's Greek/Hebrew inspector inside any essay
  const [inspectedStrongs, setInspectedStrongs] = useState<{
    code: string;
    entry: StrongsLexiconEntry | null;
  } | null>(null);

  // Interactive NT Bible verse preview bar inside any essay
  const [inspectedScripture, setInspectedScripture] = useState<{
    ref: ParsedScriptureRef;
    verses: GhtVerse[];
    loading: boolean;
    error: string;
  } | null>(null);

  // Cross-referenced Related Essays
  const [relatedEssays, setRelatedEssays] = useState<RelatedEssayEntry[]>([]);

  // Offline Read Aloud (Web Speech API)
  const readAloud = useReadAloud();
  const stopReadAloudRef = useRef(readAloud.stop);
  stopReadAloudRef.current = readAloud.stop;

  const inspectedStrongsRef = useRef(inspectedStrongs);
  inspectedStrongsRef.current = inspectedStrongs;
  const inspectedScriptureRef = useRef(inspectedScripture);
  inspectedScriptureRef.current = inspectedScripture;
  const findOpenRef = useRef(findOpen);
  findOpenRef.current = findOpen;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isOpen = Boolean(article);

  // Persist reading typography preferences locally
  useEffect(() => {
    try {
      localStorage.setItem('wfa_reader_font', fontStyle);
      localStorage.setItem('wfa_reader_size', textSize);
    } catch {
      // Ignore storage restrictions
    }
  }, [fontStyle, textSize]);

  // Preload complete 5,523-entry Strong's Greek dictionary whenever an essay is opened
  useEffect(() => {
    if (!isOpen || isFullStrongsDictionaryLoaded()) return;
    void loadFullStrongsGreekDictionary();
  }, [isOpen]);

  // Compute outline: prefer explicit HTML TOC, otherwise derive clean section headings from long essays
  const essayOutline = useMemo(() => {
    if (!doc) return [];
    return deriveEssayOutline(doc.blocks, doc.toc);
  }, [doc]);

  // Highlight the first outline heading immediately when a document loads
  useEffect(() => {
    setActiveTocId(essayOutline[0]?.id ?? null);
  }, [essayOutline]);

  // Sync initial search query when opening an essay or navigating to another essay
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = (initialSearchQuery || '').trim();
    if (trimmed.length >= 2) {
      setFindQuery(trimmed);
      setFindOpen(true);
    } else {
      setFindQuery('');
      setFindOpen(false);
    }
  }, [isOpen, article?.id, initialSearchQuery]);

  // Track latest callbacks/topmost state via refs so re-renders (e.g. typing in Study Notes) never re-run focus capture/restore
  const isTopmostRef = useRef(isTopmost);
  isTopmostRef.current = isTopmost;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Capture triggering element once when modal opens, restore focus when modal closes (body scroll-lock handled centrally in App)
  useEffect(() => {
    if (!isOpen) {
      setHistoryStack([]);
      setInspectedStrongs(null);
      setInspectedScripture(null);
      setPendingAnchor(null);
      setActiveAnchor(null);
      setActiveTocId(null);
      setMobileTocOpen(false);
      setPdfError('');
      return;
    }

    skipFocusRestoreRef.current = false;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopmostRef.current) return;
      if (document.querySelector('[data-top-overlay="true"]')) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        if (inspectedScriptureRef.current || inspectedStrongsRef.current) {
          setInspectedScripture(null);
          setInspectedStrongs(null);
          return;
        }
        if (findOpenRef.current) {
          setFindQuery('');
          setFindOpen(false);
          return;
        }
        onCloseRef.current();
        return;
      }

      // Open in-essay Find on Ctrl+F / Cmd+F while reading
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setFindOpen(true);
        window.setTimeout(() => findInputRef.current?.focus(), 20);
        return;
      }

      // WCAG 2.2 modal keyboard focus trap
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (!skipFocusRestoreRef.current) {
        previousFocusRef.current?.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  const scrollToAnchor = useCallback((rawAnchor: string) => {
    const cleaned = rawAnchor.replace(/^#/, '').trim();
    if (!cleaned || !scrollRef.current) return;

    const container = scrollRef.current;
    const normalizedDomId = normalizeAnchorId(cleaned);
    let targetEl =
      container.querySelector<HTMLElement>(`#${CSS.escape(normalizedDomId)}`) ||
      container.querySelector<HTMLElement>(`#${CSS.escape(cleaned)}`) ||
      container.querySelector<HTMLElement>(
        `[data-raw-anchor="${CSS.escape(cleaned.toLowerCase())}"]`,
      );

    // Fallback: match heading id containing the anchor string (e.g. "0." or "top")
    if (!targetEl && /^top$/i.test(cleaned)) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!targetEl) {
      const slugPart = cleaned.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (slugPart) {
        targetEl =
          container.querySelector<HTMLElement>(`[id*="${CSS.escape(slugPart)}"]`) || null;
      }
    }

    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveAnchor(cleaned);
      window.setTimeout(() => {
        setActiveAnchor((cur) => (cur === cleaned ? null : cur));
      }, 2600);
    }
  }, []);

  // Fetch full verbatim article JSON whenever active article changes
  useEffect(() => {
    if (!article) {
      setDoc(null);
      return;
    }

    let cancelled = false;
    setProgress(0);
    setCopiedLink(false);
    setLoadError('');
    setPdfError('');
    setInspectedStrongs(null);
    setInspectedScripture(null);
    setActiveTocId(null);
    setMobileTocOpen(false);

    if (scrollRef.current && !pendingAnchor) {
      scrollRef.current.scrollTop = 0;
    }

    const cached = getCachedVerbatimArticle(article.id);
    if (cached) {
      setDoc(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    setDoc(null);

    loadVerbatimArticle(article.id)
      .then((loadedDoc) => {
        if (!cancelled) {
          setDoc(loadedDoc);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load article text.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [article?.id]);

  // Execute pending cross-essay anchor jump once target essay finishes rendering
  useEffect(() => {
    if (!doc || loading || !pendingAnchor) return;
    const anchorToJump = pendingAnchor;
    setPendingAnchor(null);
    const timer = window.setTimeout(() => scrollToAnchor(anchorToJump), 80);
    return () => window.clearTimeout(timer);
  }, [doc, loading, pendingAnchor, scrollToAnchor]);

  // Count and jump to highlighted search matches inside the essay
  useEffect(() => {
    if (!doc || loading || !scrollRef.current) {
      setMatchCount(0);
      setCurrentMatchIdx(0);
      return;
    }

    const q = findQuery.trim();
    if (q.length < 2) {
      setMatchCount(0);
      setCurrentMatchIdx(0);
      return;
    }

    const timer = window.setTimeout(() => {
      const container = scrollRef.current;
      if (!container) return;
      const hits = Array.from(container.querySelectorAll<HTMLElement>('mark[data-search-hit="true"]'));
      setMatchCount(hits.length);
      if (hits.length > 0) {
        setCurrentMatchIdx(0);
        hits[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        setCurrentMatchIdx(0);
      }
    }, 60);

    return () => window.clearTimeout(timer);
  }, [doc, loading, findQuery]);

  // Stop Read Aloud cleanly whenever switching essays or closing the reader
  useEffect(() => {
    stopReadAloudRef.current();
  }, [article?.id]);

  // Load cross-referenced Related Essays (with instant offline category/keyword fallback)
  useEffect(() => {
    if (!article) {
      setRelatedEssays([]);
      return;
    }
    const resolveEntries = (raw: { id: string; sharedRefs: string[] }[]): RelatedEssayEntry[] => {
      const resolved: RelatedEssayEntry[] = [];
      for (const item of raw) {
        const found = FULL_WRITINGS_CATALOG.find((a) => a.id === item.id);
        if (found && found.id !== article.id) {
          resolved.push({ article: found, sharedRefs: item.sharedRefs });
        }
      }
      if (resolved.length >= 2) return resolved.slice(0, 4);
      const fallback = computeOfflineFallbackRelated(article);
      const seen = new Set(resolved.map((r) => r.article.id));
      for (const fb of fallback) {
        if (!seen.has(fb.article.id) && resolved.length < 4) {
          seen.add(fb.article.id);
          resolved.push(fb);
        }
      }
      return resolved;
    };

    const cached = RELATED_ESSAYS_CACHE.get(article.id);
    if (cached) {
      setRelatedEssays(resolveEntries(cached));
      return;
    }

    // Immediate offline-safe fallback while server cross-ref query completes
    setRelatedEssays(computeOfflineFallbackRelated(article));

    const controller = new AbortController();
    fetchRelatedEssays(article.id, controller.signal)
      .then((related) => {
        if (controller.signal.aborted || !Array.isArray(related)) return;
        RELATED_ESSAYS_CACHE.set(article.id, related);
        setRelatedEssays(resolveEntries(related));
      })
      .catch(() => {
        // Offline fallback already displayed
      });

    return () => {
      controller.abort();
    };
  }, [article]);

  const essaySpeechSegments = useMemo(() => {
    if (!article || !doc || article.id === 'ght-new-testament' || article.wordCount > 45000) {
      return [];
    }
    return extractSpeechSegmentsFromArticle(article.title, doc.blocks);
  }, [article, doc]);

  if (!article) return null;

  const currentIndex = FULL_WRITINGS_CATALOG.findIndex((item) => item.id === article.id);
  const previousArticle = currentIndex > 0 ? FULL_WRITINGS_CATALOG[currentIndex - 1] : null;
  const nextArticle =
    currentIndex >= 0 && currentIndex < FULL_WRITINGS_CATALOG.length - 1
      ? FULL_WRITINGS_CATALOG[currentIndex + 1]
      : null;

  const isVeryLargeBook = article.id === 'ght-new-testament' || article.wordCount > 45000;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setProgress(100);
    } else {
      setProgress(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
    }

    // Lightweight scroll-spy for "In This Essay" TOC (scoped strictly to the modal scroll container)
    if (essayOutline.length > 0) {
      const containerTop = el.getBoundingClientRect().top;
      let currentId: string | null = essayOutline[0].id;
      for (const item of essayOutline) {
        const headingEl =
          el.querySelector<HTMLElement>(`#${CSS.escape(item.id)}`) ||
          el.querySelector<HTMLElement>(`#${CSS.escape(normalizeAnchorId(item.id))}`);
        if (!headingEl) continue;
        if (headingEl.getBoundingClientRect().top - containerTop <= 112) {
          currentId = item.id;
        } else {
          break;
        }
      }
      if (currentId !== activeTocId) {
        setActiveTocId(currentId);
      }
    }
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}?article=${encodeURIComponent(article.id)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const handleOpenInternalSlug = (slug: string, anchor?: string) => {
    if (slug === '__archive_home__') {
      skipFocusRestoreRef.current = true;
      onClose();
      window.setTimeout(() => {
        document.getElementById('writings')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    const target = FULL_WRITINGS_CATALOG.find((item) => item.id === slug);
    if (!target) return;
    if (target.id === article.id) {
      if (anchor) scrollToAnchor(anchor);
      return;
    }
    setHistoryStack((prev) => [...prev, article]);
    if (anchor) {
      setPendingAnchor(anchor);
    } else {
      setPendingAnchor(null);
    }
    onSelectArticle(target);
  };

  const handleHistoryBack = () => {
    if (historyStack.length === 0) return;
    const prevArticle = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    setPendingAnchor(null);
    onSelectArticle(prevArticle);
  };

  const handleJumpMatch = (direction: 1 | -1) => {
    const container = scrollRef.current;
    if (!container || matchCount === 0) return;
    const hits = Array.from(container.querySelectorAll<HTMLElement>('mark[data-search-hit="true"]'));
    if (hits.length === 0) return;
    const nextIdx = (currentMatchIdx + direction + hits.length) % hits.length;
    setCurrentMatchIdx(nextIdx);
    hits[nextIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleInspectStrongs = (code: string) => {
    const normalized = code.trim().toUpperCase();
    setInspectedScripture(null);
    const immediate = lookupStrongsCode(normalized);
    setInspectedStrongs({
      code: normalized,
      entry: immediate,
    });
    if (!immediate && normalized.startsWith('G') && !isFullStrongsDictionaryLoaded()) {
      void loadFullStrongsGreekDictionary().then(() => {
        if (!mountedRef.current) return;
        const resolved = lookupStrongsCode(normalized);
        if (resolved) {
          setInspectedStrongs((cur) =>
            cur && cur.code === normalized ? { code: normalized, entry: resolved } : cur,
          );
        }
      });
    }
  };

  const handleInspectScripture = (ref: ParsedScriptureRef) => {
    setInspectedStrongs(null);
    setInspectedScripture({ ref, verses: [], loading: true, error: '' });
    fetchGhtVersesForRef(ref)
      .then((verses) => {
        if (!mountedRef.current) return;
        setInspectedScripture((cur) => {
          if (!cur || cur.ref.raw !== ref.raw) return cur;
          if (verses.length === 0) {
            return {
              ref,
              verses: [],
              loading: false,
              error: `Verse ${ref.bookName} ${ref.chapter}:${ref.verse} was not found in the GHT chapter index.`,
            };
          }
          return { ref, verses, loading: false, error: '' };
        });
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setInspectedScripture((cur) =>
          cur && cur.ref.raw === ref.raw
            ? { ref, verses: [], loading: false, error: 'Could not load GHT verse right now.' }
            : cur,
        );
      });
  };

  const handleDownloadPdf = async () => {
    if (!doc || generatingPdf) return;
    setGeneratingPdf(true);
    setPdfError('');
    try {
      const { downloadVerbatimArticlePdf } = await import('../utils/pdfGenerator');
      await downloadVerbatimArticlePdf(doc);
    } catch {
      if (mountedRef.current) {
        setPdfError('Unable to generate the PDF right now. Please try again.');
      }
    } finally {
      if (mountedRef.current) {
        setGeneratingPdf(false);
      }
    }
  };

  const handleDownloadTxt = async () => {
    if (!doc) return;
    try {
      const { downloadVerbatimArticleTxt } = await import('../utils/essayExport');
      downloadVerbatimArticleTxt(doc);
    } catch {
      if (mountedRef.current) {
        setPdfError('Unable to download the plain-text file right now. Please try again.');
      }
    }
  };

  const safeHref = isSafeExternalUrl(article.sourceUrl)
    ? article.sourceUrl
    : 'https://www.wiebefamily.org/interest.htm';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-article-title"
      className="article-reader-print-root fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 dark:bg-black/75 sm:p-6 print:static print:inset-auto print:block print:bg-white print:p-0"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="relative flex h-full w-full max-w-[85rem] flex-col overflow-hidden bg-[var(--color-paper)] sm:max-h-[92vh] sm:rounded-xl sm:border sm:border-[var(--color-hairline)] sm:shadow-2xl print:block print:h-auto print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:bg-white print:shadow-none"
      >
        {/* Top Modal Header + Reading Progress Bar */}
        <div className="no-print relative border-b border-[var(--color-hairline)] bg-[var(--color-paper)]">
          {/* Row 1: Provenance Metadata + Primary Actions (Save, PDF, Close) */}
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 sm:px-7">
            <div className="flex min-w-0 items-center gap-2">
              {historyStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleHistoryBack}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back ({historyStack.length})</span>
                </button>
              )}
              <p className="truncate font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                {article.accession} · {article.legacyFile} · {article.wordCount.toLocaleString()} words
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleBookmark(article.id)}
                aria-pressed={isBookmarked}
                aria-label={isBookmarked ? 'Remove essay from saved study list' : 'Save essay to study list'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                  isBookmarked
                    ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)] text-[var(--color-accent-text)]'
                    : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]'
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={isBookmarked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>

              {isVeryLargeBook ? (
                <a
                  href="https://www.ghukek.com/GHT.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Official GHT PDF</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={!doc || generatingPdf}
                  onClick={() => void handleDownloadPdf()}
                  aria-label="Download full verbatim essay as Unicode PDF"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                >
                  {generatingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {generatingPdf ? 'PDF...' : 'Download PDF'}
                  </span>
                  <span className="sm:hidden">{generatingPdf ? '...' : 'PDF'}</span>
                </button>
              )}

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close article reader"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Row 2: Clean Full-Width Reading Controls Toolbar (never crowds Close button on narrow viewports) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-hairline)]/70 bg-[var(--color-stone-wash)]/45 px-4 py-2 sm:px-7">
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label="Reading typography controls"
                className="inline-flex items-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={fontStyle === 'serif'}
                  onClick={() => setFontStyle((prev) => (prev === 'serif' ? 'sans' : 'serif'))}
                  title={fontStyle === 'serif' ? 'Switch to Clean Sans typeface' : 'Switch to Editorial Serif typeface'}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded px-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap"
                >
                  <Type className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                  <span>{fontStyle === 'serif' ? 'Serif' : 'Sans'}</span>
                </button>
                <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[var(--color-hairline)]" />
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={textSize === sz}
                    aria-label={`Text size ${sz === 'sm' ? 'compact' : sz === 'md' ? 'standard' : 'large'}`}
                    onClick={() => setTextSize(sz)}
                    className={`min-h-[28px] rounded px-1.5 font-mono text-[11px] font-medium transition-colors ${
                      textSize === sz
                        ? 'bg-[var(--color-accent-bg)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                  </button>
                ))}
              </div>

              {onCycleTheme && (
                <button
                  type="button"
                  onClick={onCycleTheme}
                  title={`Reading theme: ${theme === 'sepia' ? 'Warm Sepia' : theme === 'dark' ? 'Dark' : 'Light'} — click for ${theme === 'light' ? 'Warm Sepia' : theme === 'sepia' ? 'Dark' : 'Light'}`}
                  aria-label={`Reading theme: ${theme === 'sepia' ? 'Warm Sepia' : theme === 'dark' ? 'Dark' : 'Light'}. Switch to ${theme === 'light' ? 'Warm Sepia' : theme === 'sepia' ? 'Dark' : 'Light'}`}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                >
                  {theme === 'dark' ? (
                    <Moon className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  ) : theme === 'sepia' ? (
                    <BookOpen className="h-3.5 w-3.5 text-amber-800 shrink-0" aria-hidden="true" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                  )}
                  <span>{theme === 'sepia' ? 'Sepia' : theme === 'dark' ? 'Dark' : 'Light'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setFindOpen((prev) => {
                    const next = !prev;
                    if (next) window.setTimeout(() => findInputRef.current?.focus(), 20);
                    return next;
                  });
                }}
                aria-pressed={findOpen}
                aria-label="Find text inside this essay"
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                  findOpen
                    ? 'border-[var(--color-accent-text)] bg-[var(--color-surface)] text-[var(--color-accent-text)]'
                    : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]'
                }`}
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Find</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {readAloud.supported && !isVeryLargeBook && (
                <button
                  type="button"
                  disabled={!doc || loading || essaySpeechSegments.length === 0}
                  onClick={() => readAloud.togglePlayPause(essaySpeechSegments)}
                  aria-pressed={readAloud.status !== 'idle'}
                  aria-label={readAloud.status === 'playing' ? 'Pause audio reading' : 'Listen to essay aloud'}
                  title="Listen to this essay aloud (works offline)"
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                    readAloud.status !== 'idle'
                      ? 'border-[var(--color-accent-text)] bg-[var(--color-surface)] text-[var(--color-accent-text)]'
                      : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]'
                  }`}
                >
                  {readAloud.status === 'playing' ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                  )}
                  <span>
                    {readAloud.status === 'playing' ? 'Pause' : readAloud.status === 'paused' ? 'Resume' : 'Listen'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopyLink()}
                aria-label="Copy shareable link to essay"
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                    <span>Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print essay"
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
              >
                <Printer className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Subtle reading progress indicator */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[var(--color-accent-text)] transition-transform duration-150"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>

        {/* Offline Read Aloud Control Bar (shown only while playing or paused) */}
        {readAloud.supported && readAloud.status !== 'idle' && (
          <div
            role="region"
            aria-label="Essay audio playback controls"
            className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-accent-text)]/35 bg-[var(--color-stone-wash)]/80 px-4 py-2 sm:px-7"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />
              <span className="truncate text-xs font-medium text-[var(--color-ink)]">
                {readAloud.status === 'playing' ? 'Reading' : 'Paused'}:{' '}
                <span className="font-mono text-[var(--color-accent-text)]">
                  {readAloud.currentLabel || `Section ${readAloud.currentSegmentIdx + 1}`}
                </span>
              </span>
              <span className="font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums shrink-0">
                · {readAloud.progressPercent}%
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={readAloud.currentSegmentIdx <= 0}
                onClick={() => readAloud.skipSegment(-1)}
                aria-label="Previous paragraph"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)] disabled:opacity-40"
              >
                <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => readAloud.togglePlayPause(essaySpeechSegments)}
                aria-label={readAloud.status === 'playing' ? 'Pause reading' : 'Resume reading'}
                className="inline-flex h-7 items-center gap-1 rounded bg-[var(--color-accent-bg)] px-2.5 text-xs font-medium text-white hover:bg-[var(--color-accent-bg-hover)]"
              >
                {readAloud.status === 'playing' ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Resume</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={readAloud.currentSegmentIdx >= readAloud.totalSegments - 1}
                onClick={() => readAloud.skipSegment(1)}
                aria-label="Next paragraph"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)] disabled:opacity-40"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div
                role="group"
                aria-label="Playback speed"
                className="ml-1 inline-flex items-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] p-0.5"
              >
                {READ_ALOUD_RATES.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    aria-pressed={readAloud.rate === spd}
                    onClick={() => readAloud.setRate(spd)}
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                      readAloud.rate === spd
                        ? 'bg-[var(--color-accent-bg)] text-white'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={readAloud.stop}
                aria-label="Stop audio reading"
                className="inline-flex h-7 items-center gap-1 rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Stop</span>
              </button>
            </div>
          </div>
        )}

        {/* In-Essay Search Bar (auto-opened from full-text search or via Find / Ctrl+F) */}
        {findOpen && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/70 px-4 py-2 sm:px-7">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-ink-muted)]"
                aria-hidden="true"
              />
              <input
                ref={findInputRef}
                type="search"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleJumpMatch(e.shiftKey ? -1 : 1);
                  }
                }}
                placeholder="Find word, phrase, or Strong's number in this essay..."
                className="block min-h-[34px] w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] py-1 pr-3 pl-8 text-xs text-[var(--color-ink)] focus:border-[var(--color-accent-text)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                {findQuery.trim().length < 2
                  ? 'Type 2+ chars'
                  : matchCount > 0
                    ? `Match ${currentMatchIdx + 1} of ${matchCount}`
                    : 'No matches'}
              </span>
              <button
                type="button"
                disabled={matchCount === 0}
                onClick={() => handleJumpMatch(-1)}
                aria-label="Previous match"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-paper)] disabled:opacity-40"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={matchCount === 0}
                onClick={() => handleJumpMatch(1)}
                aria-label="Next match"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-paper)] disabled:opacity-40"
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFindQuery('');
                  setFindOpen(false);
                }}
                aria-label="Close find bar"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Interactive Strong's Greek/Hebrew ↔ Regular English Inspector Bar */}
        {inspectedStrongs && (
          <div
            role="region"
            aria-label={`Strong's ${inspectedStrongs.code} Greek and English comparison`}
            className="no-print border-b border-[var(--color-accent-text)]/35 bg-[var(--color-surface)] px-4 py-3 sm:px-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-[var(--color-accent-text)]">
                    Strong&apos;s {inspectedStrongs.code}
                  </span>
                  {inspectedStrongs.entry ? (
                    <>
                      <span aria-hidden="true" className="text-[var(--color-ink-muted)]">·</span>
                      <span
                        lang={inspectedStrongs.entry.language === 'Hebrew' ? 'he' : 'el'}
                        className="font-serif text-base font-medium text-[var(--color-ink)]"
                      >
                        {inspectedStrongs.entry.original}
                      </span>
                      <span className="font-mono text-[var(--color-ink-muted)]">
                        ({inspectedStrongs.entry.transliteration})
                      </span>
                    </>
                  ) : (
                    <span className="text-[var(--color-ink-muted)]">
                      External Strong&apos;s Lexicon Entry
                    </span>
                  )}
                </div>

                {(() => {
                  const gMatch = inspectedStrongs.code.match(/^G0*(\d{1,4})$/i);
                  const gNum = gMatch ? parseInt(gMatch[1], 10) : 0;
                  const isGreekNtCode = gNum >= 1 && gNum <= 5624;
                  return (
                    <>
                      {inspectedStrongs.entry ? (
                        <div className="grid grid-cols-1 gap-x-6 gap-y-1 pt-0.5 sm:grid-cols-2">
                          <p className="text-[var(--color-ink)]">
                            <span className="font-semibold text-[var(--color-accent-text)]">GHT Literal: </span>
                            {inspectedStrongs.entry.ghtGloss}
                          </p>
                          <p className="text-[var(--color-ink)]">
                            <span className="font-semibold text-[var(--color-ink-muted)]">Regular English (KJV/ESV/NASB): </span>
                            {inspectedStrongs.entry.englishTranslations}
                          </p>
                          <p className="text-[var(--color-ink-muted)] sm:col-span-2">
                            {inspectedStrongs.entry.definition}
                          </p>
                        </div>
                      ) : (
                        <p className="text-[var(--color-ink-muted)]">
                          {isGreekNtCode
                            ? `Open the complete Strong's ${inspectedStrongs.code} Greek lexicon entry or search this number in the 27-Book GHT Reader.`
                            : `Open the complete Strong's ${inspectedStrongs.code} Old Testament Hebrew lexicon entry on BibleHub.`}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        {onOpenConcordance && isGreekNtCode && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenConcordance(
                                inspectedStrongs.code,
                                inspectedStrongs.entry?.original,
                              )
                            }
                            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open Full Concordance ({inspectedStrongs.code})</span>
                          </button>
                        )}
                        {isGreekNtCode && (
                          <button
                            type="button"
                            onClick={() => {
                              skipFocusRestoreRef.current = true;
                              onJumpToGht({
                                bookId: 'EPH',
                                query: inspectedStrongs.code,
                                label: `Search ${inspectedStrongs.code} in GHT Reader`,
                              });
                            }}
                            className="inline-flex items-center gap-1 font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Match in 27-Book GHT Reader</span>
                          </button>
                        )}
                        <a
                          href={getStrongsExternalUrl(inspectedStrongs.code)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline underline-offset-4"
                        >
                          <span>Full BibleHub Lexicon ({inspectedStrongs.code})</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </>
                  );
                })()}
              </div>

              <button
                type="button"
                onClick={() => setInspectedStrongs(null)}
                aria-label="Close Strong's lexicon inspector"
                className="rounded p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Interactive NT Bible Verse Preview Bar (GHT + Regular English + 1-click Save & Jump) */}
        {inspectedScripture && (
          <div
            role="region"
            aria-label={`Scripture preview for ${inspectedScripture.ref.bookName} ${inspectedScripture.ref.chapter}:${inspectedScripture.ref.verse}`}
            className="no-print max-h-64 overflow-y-auto border-b border-[var(--color-accent-text)]/35 bg-[var(--color-surface)] px-4 py-3 sm:px-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-serif text-sm font-semibold text-[var(--color-ink)]">
                      {inspectedScripture.ref.bookName} {inspectedScripture.ref.chapter}:
                      {inspectedScripture.ref.verse}
                      {inspectedScripture.ref.endVerse ? `–${inspectedScripture.ref.endVerse}` : ''}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--color-accent-text)]">
                      GHT &amp; Regular English (WEB)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      skipFocusRestoreRef.current = true;
                      const verseSpec = inspectedScripture.ref.endVerse
                        ? `${inspectedScripture.ref.verse}-${inspectedScripture.ref.endVerse}`
                        : `${inspectedScripture.ref.verse}`;
                      onJumpToGht({
                        bookId: inspectedScripture.ref.bookId,
                        chapter: inspectedScripture.ref.chapter,
                        query: `${inspectedScripture.ref.bookName} ${inspectedScripture.ref.chapter}:${verseSpec}`,
                        label: `Open ${inspectedScripture.ref.bookName} ${inspectedScripture.ref.chapter}:${verseSpec} in GHT Reader`,
                      });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Chapter in GHT Reader</span>
                  </button>
                </div>

                {inspectedScripture.loading && (
                  <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
                    <span>Loading verse from 27-book GHT archive…</span>
                  </div>
                )}

                {inspectedScripture.error && (
                  <p className="text-xs text-[var(--color-ink-muted)]">{inspectedScripture.error}</p>
                )}

                {!inspectedScripture.loading && inspectedScripture.verses.length > 0 && (
                  <div className="space-y-2.5 divide-y divide-[var(--color-hairline)]">
                    {inspectedScripture.verses.map((v) => {
                      const isSaved = savedVerses.some((sv) => sv.id === v.id);
                      return (
                        <div key={v.id} className="pt-2 first:pt-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[var(--color-ink-muted)]">
                              {v.reference}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleVerseBookmark(v)}
                              aria-pressed={isSaved}
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                isSaved
                                  ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)] text-[var(--color-accent-text)]'
                                  : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                              }`}
                            >
                              <Bookmark
                                className="h-3 w-3"
                                fill={isSaved ? 'currentColor' : 'none'}
                                aria-hidden="true"
                              />
                              <span>{isSaved ? 'Saved' : 'Save Verse'}</span>
                            </button>
                          </div>

                          <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <p className="font-mono text-[10px] text-[var(--color-accent-text)]">
                                GHT Hyper-literal
                              </p>
                              <p className="mt-0.5 font-serif text-sm leading-relaxed text-[var(--color-ink)]">
                                <GhtFormattedText text={v.ghtRendering} mode="readable" />
                              </p>
                            </div>
                            {v.standardEnglish && (
                              <div className="sm:border-l sm:border-[var(--color-hairline)] sm:pl-3">
                                <p className="font-mono text-[10px] text-[var(--color-ink-muted)]">
                                  Regular English (WEB)
                                </p>
                                <p className="mt-0.5 font-serif text-sm leading-relaxed text-[var(--color-ink-muted)]">
                                  {v.standardEnglish}
                                </p>
                              </div>
                            )}
                          </div>
                          {v.greek && (
                            <p
                              lang="el"
                              className="mt-1.5 border-t border-[var(--color-hairline)]/60 pt-1.5 font-serif text-xs leading-relaxed text-[var(--color-ink-muted)]"
                            >
                              {v.greek}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setInspectedScripture(null)}
                aria-label="Close scripture preview"
                className="rounded p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)] shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {pdfError && (
          <div
            role="alert"
            className="no-print flex items-center justify-between gap-3 border-b border-red-300 bg-red-50 px-4 py-2 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200 sm:px-7"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{pdfError}</span>
            </span>
            <button
              type="button"
              onClick={() => setPdfError('')}
              aria-label="Dismiss PDF error"
              className="rounded p-0.5 hover:opacity-75"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Scrollable Asymmetric Reading Canvas */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-5 py-8 sm:px-10 sm:py-10 print:overflow-visible print:px-0 print:py-0"
        >
          <div className="mx-auto max-w-[76rem]">
            <header className="border-b border-[var(--color-hairline)] pb-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                <span className="font-mono tabular-nums">{article.accession}</span>
                <span aria-hidden="true">·</span>
                <span>Garth D. Wiebe</span>
                <span aria-hidden="true">·</span>
                <span>{article.era}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{article.wordCount.toLocaleString()} words</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{article.readTime}</span>
                <span aria-hidden="true">·</span>
                <span>{article.license}</span>
              </div>

              <h2
                id="reader-article-title"
                className="mt-3 font-serif text-3xl font-medium leading-tight tracking-tight text-[var(--color-ink)] sm:text-4xl"
              >
                {article.title}
              </h2>
              <p className="mt-2 font-mono text-xs text-[var(--color-ink-muted)]">
                Complete unabridged public-domain text archived verbatim from wiebefamily.org/{article.legacyFile} · Click any Strong&apos;s number (e.g. G3982) or NT verse reference (e.g. Eph 2:8) for instant GHT &amp; English lookup
              </p>
            </header>

            {/* Mobile & Tablet Collapsible In-Essay Jump Menu (< lg) */}
            {doc && !loading && essayOutline.length > 0 && (
              <div className="no-print mt-6 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileTocOpen((prev) => !prev)}
                  aria-expanded={mobileTocOpen}
                  className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3.5 py-2 text-left text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)]"
                >
                  <span className="font-mono text-[var(--color-ink-muted)]">
                    In This Essay ({essayOutline.length} sections)
                  </span>
                  {mobileTocOpen ? (
                    <ChevronUp className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden="true" />
                  )}
                </button>
                {mobileTocOpen && (
                  <nav
                    aria-label="Essay sections mobile jump menu"
                    className="mt-2 max-h-60 overflow-y-auto rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] p-3"
                  >
                    <ul className="space-y-1.5">
                      {essayOutline.map((heading) => {
                        const isActive =
                          activeTocId === heading.id || activeAnchor === heading.id;
                        return (
                          <li key={`mobile-toc-${heading.id}`} className={heading.level === 3 ? 'pl-3' : ''}>
                            <button
                              type="button"
                              onClick={() => {
                                setMobileTocOpen(false);
                                scrollToAnchor(heading.id);
                              }}
                              className={`w-full rounded px-2 py-1 text-left text-xs leading-snug transition-colors ${
                                isActive
                                  ? 'bg-[var(--color-stone-wash)] font-semibold text-[var(--color-accent-text)]'
                                  : 'font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-accent-text)]'
                              }`}
                            >
                              {heading.text}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                )}
              </div>
            )}

            {/* Asymmetric 70/30 reading grid with In-Essay TOC + Archival Metadata + Personal Study Note */}
            <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 xl:gap-12 print:block">
              <article className="lg:col-span-8">
                {loading && (
                  <div className="flex items-center gap-3 py-12 text-sm text-[var(--color-ink-muted)]">
                    <Loader2 className="h-5 w-5 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
                    <span>Loading complete verbatim text ({article.wordCount.toLocaleString()} words)...</span>
                  </div>
                )}

                {loadError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <p>{loadError}</p>
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 underline"
                      >
                        <span>Open original page on wiebefamily.org</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}

                {doc && !loading && (
                  <VerbatimArticleRenderer
                    blocks={doc.blocks}
                    fontStyle={fontStyle}
                    textSize={textSize}
                    hasExplicitToc={doc.toc.length > 0}
                    highlightQuery={findQuery}
                    activeAnchor={activeAnchor}
                    onOpenInternalSlug={handleOpenInternalSlug}
                    onScrollToAnchor={scrollToAnchor}
                    onInspectStrongs={handleInspectStrongs}
                    onInspectScripture={handleInspectScripture}
                  />
                )}
              </article>

              <aside className="space-y-6 lg:col-span-4 lg:border-l lg:border-[var(--color-hairline)] lg:pl-7 xl:pl-8 print:mt-8 print:border-t print:border-l-0 print:pt-6 print:pl-0">
                {/* Personal Study Note for Bookmarked Essay */}
                <div className="no-print rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="essay-study-note"
                      className="font-mono text-xs font-medium text-[var(--color-ink)]"
                    >
                      Study Note
                    </label>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(article.id)}
                      className="text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                    >
                      {isBookmarked ? 'Saved in Study List' : 'Save Essay'}
                    </button>
                  </div>
                  <textarea
                    id="essay-study-note"
                    rows={3}
                    value={essayNote}
                    onChange={(e) => {
                      if (!isBookmarked && e.target.value.trim().length > 0) {
                        onToggleBookmark(article.id);
                      }
                      onUpdateEssayNote(article.id, e.target.value);
                    }}
                    placeholder="Jot down personal notes or Scripture references for this essay (stored locally in your browser)..."
                    className="mt-2 block w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-2 text-xs leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 focus:border-[var(--color-accent-text)] focus:outline-none"
                  />
                </div>

                <div>
                  <h3 className="font-mono text-xs font-medium text-[var(--color-ink-muted)]">
                    Archival Provenance
                  </h3>
                  <dl className="mt-4 space-y-4">
                    <div className="border-t border-[var(--color-hairline)] pt-3">
                      <dt className="text-xs font-semibold text-[var(--color-ink)]">Source File</dt>
                      <dd className="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">
                        wiebefamily.org/{article.legacyFile}
                      </dd>
                    </div>
                    <div className="border-t border-[var(--color-hairline)] pt-3">
                      <dt className="text-xs font-semibold text-[var(--color-ink)]">Classification</dt>
                      <dd className="mt-1 text-xs text-[var(--color-ink-muted)]">
                        {article.category} · {article.era}
                      </dd>
                    </div>
                    <div className="border-t border-[var(--color-hairline)] pt-3">
                      <dt className="text-xs font-semibold text-[var(--color-ink)]">Length &amp; Rights</dt>
                      <dd className="mt-1 text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {article.wordCount.toLocaleString()} words ({article.readTime}) · Public Domain
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="no-print space-y-2.5 border-t border-[var(--color-hairline)] pt-5">
                  {article.ghtStudyLink && (
                    <button
                      type="button"
                      onClick={() => {
                        skipFocusRestoreRef.current = true;
                        onJumpToGht(article.ghtStudyLink!);
                      }}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md border border-[var(--color-accent-text)] bg-[var(--color-stone-wash)]/70 px-4 py-2 text-xs font-medium text-[var(--color-accent-text)] transition-colors hover:bg-[var(--color-stone-wash)]"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{article.ghtStudyLink.label}</span>
                    </button>
                  )}

                  {isVeryLargeBook ? (
                    <a
                      href="https://www.ghukek.com/GHT.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download Official GHT PDF</span>
                    </a>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!doc || generatingPdf}
                        onClick={() => void handleDownloadPdf()}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] disabled:opacity-50 whitespace-nowrap"
                      >
                        {generatingPdf ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{generatingPdf ? 'Generating Unicode PDF...' : 'Download Full Essay PDF'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={!doc}
                        onClick={() => void handleDownloadTxt()}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] disabled:opacity-50 whitespace-nowrap"
                      >
                        <FileText className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden="true" />
                        <span>Download Plain Text (.txt)</span>
                      </button>
                    </>
                  )}

                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap"
                  >
                    <span>Open on wiebefamily.org</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>

                {/* In-Essay Table of Contents placed last in sidebar so sticky positioning never overlaps Provenance or Download buttons */}
                {doc && essayOutline.length > 0 && (
                  <nav
                    aria-label="Essay sections"
                    className="no-print hidden border-t border-[var(--color-hairline)] pt-5 lg:block lg:sticky lg:top-6"
                  >
                    <h3 className="font-mono text-xs font-medium text-[var(--color-ink-muted)]">
                      In This Essay ({essayOutline.length})
                    </h3>
                    <ul className="mt-3 max-h-[52vh] space-y-1.5 overflow-y-auto border-t border-[var(--color-hairline)] pt-3 pr-1">
                      {essayOutline.map((heading) => {
                        const isActive =
                          activeTocId === heading.id || activeAnchor === heading.id;
                        return (
                          <li key={heading.id} className={heading.level === 3 ? 'pl-3' : ''}>
                            <button
                              type="button"
                              aria-current={isActive ? 'location' : undefined}
                              onClick={() => {
                                setActiveTocId(heading.id);
                                scrollToAnchor(heading.id);
                              }}
                              className={`block w-full border-l-2 py-0.5 pl-2.5 text-left text-xs leading-snug transition-colors ${
                                isActive
                                  ? 'border-[var(--color-accent-text)] font-semibold text-[var(--color-accent-text)]'
                                  : 'border-transparent font-medium text-[var(--color-ink-muted)] hover:border-[var(--color-hairline)] hover:text-[var(--color-accent-text)]'
                              }`}
                            >
                              {heading.text}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                )}
              </aside>
            </div>

            {/* Cross-Referenced Related Essays in the Archive */}
            {relatedEssays.length > 0 && (
              <section
                aria-labelledby="related-essays-heading"
                className="no-print mt-12 border-t border-[var(--color-hairline)] pt-7"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    id="related-essays-heading"
                    className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
                  >
                    Related Essays in the Archive
                  </h3>
                  <span className="text-xs text-[var(--color-ink-muted)]">
                    Matched by shared Scripture citations &amp; themes
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {relatedEssays.map(({ article: rel, sharedRefs }) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => {
                        setHistoryStack((prev) => [...prev, article]);
                        setPendingAnchor(null);
                        onSelectArticle(rel);
                      }}
                      className="group flex flex-col items-start justify-between rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 text-left transition-colors hover:border-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                    >
                      <div className="w-full">
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--color-ink-muted)]">
                          <span>{rel.accession} · {rel.category}</span>
                          <span className="shrink-0 tabular-nums">{rel.readTime}</span>
                        </div>
                        <p className="mt-1.5 font-serif text-sm font-medium leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-accent-text)]">
                          {rel.title}
                        </p>
                      </div>
                      {sharedRefs.length > 0 && (
                        <p className="mt-2 font-mono text-[11px] text-[var(--color-accent-text)]">
                          Also cites {sharedRefs.join(', ')}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Previous / Next Essay Navigation */}
            <nav
              aria-label="Adjacent archived essays"
              className="no-print mt-10 grid grid-cols-1 gap-4 border-t border-[var(--color-hairline)] pt-6 sm:grid-cols-2"
            >
              <div>
                {previousArticle && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingAnchor(null);
                      onSelectArticle(previousArticle);
                    }}
                    className="group flex w-full flex-col items-start rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 text-left transition-colors hover:border-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-ink-muted)]">
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Previous · {previousArticle.accession}</span>
                    </span>
                    <span className="mt-1.5 font-serif text-sm font-medium text-[var(--color-ink)] group-hover:text-[var(--color-accent-text)]">
                      {previousArticle.title}
                    </span>
                  </button>
                )}
              </div>

              <div>
                {nextArticle && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingAnchor(null);
                      onSelectArticle(nextArticle);
                    }}
                    className="group flex w-full flex-col items-end rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 text-right transition-colors hover:border-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-ink-muted)]">
                      <span>Next · {nextArticle.accession}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="mt-1.5 font-serif text-sm font-medium text-[var(--color-ink)] group-hover:text-[var(--color-accent-text)]">
                      {nextArticle.title}
                    </span>
                  </button>
                )}
              </div>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
