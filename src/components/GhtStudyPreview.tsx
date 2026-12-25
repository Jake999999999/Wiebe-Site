import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Keyboard,
  Link2,
  Loader2,
  Pause,
  Play,
  Printer,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  READ_ALOUD_RATES,
  type ReadAloudSegment,
  useReadAloud,
} from '../hooks/useReadAloud';
import {
  type ChangeEvent,
  type KeyboardEvent,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BUILTIN_GHT_VERSES,
  GHT_NT_BOOKS,
  type GhtInterlinearToken,
  type GhtVerse,
  type TestamentDivision,
} from '../data/ghtNewTestament';
import {
  getStrongsExternalUrl,
  isFullStrongsDictionaryLoaded,
  loadFullStrongsGreekDictionary,
  lookupStrongsCode,
} from '../data/strongsLexicon';
import type { SavedVerseBookmark } from '../types/studyBookmarks';
import {
  fetchChapterCrossRefs,
  fetchStrongsCrossRefs,
  searchAllGhtVerses,
} from '../utils/staticApiFallback';
import {
  formatGhtReadablePlainText,
  GHT_GRAMMAR_LEGEND,
  GhtFormattedText,
  type GhtGrammarTip,
  type GhtNotationMode,
} from './GhtFormattedText';
import {
  buildGhtVerseFromRaw,
  BUILTIN_BY_CV,
  formatGhtUrlParam,
  GHT_BOOK_CACHE,
  GHT_GREEK_BOOK_CACHE,
  loadGhtBook,
  loadGhtGreekBook,
  type LoadedGhtBookPayload,
  type LoadedGhtGreekBookPayload,
  parseGhtUrlParam,
  parseReferenceQuery,
} from '../utils/scriptureRefs';

type ReaderMode = 'reading' | 'parallel' | 'interlinear' | 'reverse';
type ChapterSelection = 'key' | number;
type GhtTextSize = 'sm' | 'md' | 'lg';

const DIVISIONS: ('All' | TestamentDivision)[] = [
  'All',
  'Gospels',
  'History',
  'Pauline Epistles',
  'General Epistles',
  'Prophecy',
];

export interface GhtJumpRequest {
  bookId: string;
  query?: string;
  chapter?: number;
  nonce: number;
}

interface EssayCrossRefItem {
  id: string;
  title: string;
  query: string;
  snippet: string;
}

const CHAPTER_CROSSREF_CACHE = new Map<string, Record<string, EssayCrossRefItem[]>>();
const STRONGS_CROSSREF_CACHE = new Map<string, EssayCrossRefItem[]>();

interface GhtStudyPreviewProps {
  jumpRequest?: GhtJumpRequest | null;
  onOpenFullGhtText?: () => void;
  onOpenEssay?: (articleId: string, searchHint?: string) => void;
  onOpenConcordance?: (code: string, greekWord?: string) => void;
  savedVerses: SavedVerseBookmark[];
  onToggleVerseBookmark: (verse: GhtVerse) => void;
  onOpenBookmarksModal: () => void;
  onOpenShortcuts?: () => void;
  shortcutsDisabled?: boolean;
  onInsightDrawerChange?: (open: boolean) => void;
}

const GHT_READER_STORAGE_KEY = 'wfa-ght-reader-state';

interface InitialGhtReaderState {
  bookId: string;
  chapter: ChapterSelection;
  readerMode: ReaderMode;
  notationMode: GhtNotationMode;
  textSize: GhtTextSize;
  showRegularEnglish: boolean;
  searchQuery: string;
}

function getInitialGhtReaderState(): InitialGhtReaderState {
  const defaults: InitialGhtReaderState = {
    bookId: 'EPH',
    chapter: 2,
    readerMode: 'reverse',
    notationMode: 'readable',
    textSize: 'md',
    showRegularEnglish: true,
    searchQuery: '',
  };

  if (typeof window === 'undefined') return defaults;

  let persisted = { ...defaults };
  try {
    const raw = window.localStorage.getItem(GHT_READER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InitialGhtReaderState>;
      const bookMeta =
        typeof parsed.bookId === 'string'
          ? GHT_NT_BOOKS.find((b) => b.id === parsed.bookId)
          : undefined;
      if (bookMeta) {
        persisted.bookId = bookMeta.id;
        if (
          parsed.chapter === 'key' &&
          BUILTIN_GHT_VERSES.some((v) => v.bookId === bookMeta.id)
        ) {
          persisted.chapter = 'key';
        } else if (
          typeof parsed.chapter === 'number' &&
          parsed.chapter >= 1 &&
          parsed.chapter <= bookMeta.chapters
        ) {
          persisted.chapter = parsed.chapter;
        } else {
          persisted.chapter = 1;
        }
      }
      if (
        parsed.readerMode === 'reading' ||
        parsed.readerMode === 'parallel' ||
        parsed.readerMode === 'interlinear' ||
        parsed.readerMode === 'reverse'
      ) {
        persisted.readerMode = parsed.readerMode;
      }
      if (
        parsed.notationMode === 'readable' ||
        parsed.notationMode === 'highlights' ||
        parsed.notationMode === 'raw'
      ) {
        persisted.notationMode = parsed.notationMode;
      }
      if (parsed.textSize === 'sm' || parsed.textSize === 'md' || parsed.textSize === 'lg') {
        persisted.textSize = parsed.textSize;
      }
      if (typeof parsed.showRegularEnglish === 'boolean') {
        persisted.showRegularEnglish = parsed.showRegularEnglish;
      }
    }
  } catch {
    // Ignore storage access restrictions
  }

  // Explicit ?ght= URL parameter overrides remembered reading place
  const urlGht = parseGhtUrlParam(new URLSearchParams(window.location.search).get('ght'));
  if (urlGht) {
    return {
      ...persisted,
      bookId: urlGht.bookId,
      chapter: urlGht.chapter,
      searchQuery: urlGht.referenceQuery ?? '',
    };
  }

  return persisted;
}

function normalizeGreekSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

function formatSelectedPassageLabel(verses: GhtVerse[]): string {
  if (verses.length === 0) return '';
  if (verses.length === 1) return verses[0].reference;

  const first = verses[0];
  const sameBookChapter = verses.every(
    (v) => v.bookId === first.bookId && v.chapter === first.chapter,
  );
  if (sameBookChapter) {
    const bookName =
      GHT_NT_BOOKS.find((b) => b.id === first.bookId)?.name ??
      first.reference.replace(/\s+\d+:\d+.*$/, '');
    const nums = Array.from(new Set(verses.map((v) => v.verse))).sort((a, b) => a - b);
    const ranges: string[] = [];
    let start = nums[0];
    let prev = nums[0];
    for (let i = 1; i < nums.length; i++) {
      if (nums[i] === prev + 1) {
        prev = nums[i];
      } else {
        ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
        start = nums[i];
        prev = nums[i];
      }
    }
    ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
    return `${bookName} ${first.chapter}:${ranges.join(', ')}`;
  }

  return `${verses[0].reference} … ${verses[verses.length - 1].reference}`;
}

export function GhtStudyPreview({
  jumpRequest,
  onOpenFullGhtText,
  onOpenEssay,
  onOpenConcordance,
  savedVerses,
  onToggleVerseBookmark,
  onOpenBookmarksModal,
  onOpenShortcuts,
  shortcutsDisabled = false,
  onInsightDrawerChange,
}: GhtStudyPreviewProps) {
  const initialReaderState = useMemo(() => getInitialGhtReaderState(), []);
  const [selectedDivision, setSelectedDivision] = useState<'All' | TestamentDivision>('All');
  const [selectedBookId, setSelectedBookId] = useState<string>(initialReaderState.bookId);
  const [selectedChapter, setSelectedChapter] = useState<ChapterSelection>(
    initialReaderState.chapter,
  );
  const [readerMode, setReaderMode] = useState<ReaderMode>(initialReaderState.readerMode);
  const [notationMode, setNotationMode] = useState<GhtNotationMode>(
    initialReaderState.notationMode,
  );
  const [textSize, setTextSize] = useState<GhtTextSize>(initialReaderState.textSize);
  const [activeGrammarTip, setActiveGrammarTip] = useState<GhtGrammarTip | null>(null);
  const [showRegularEnglish, setShowRegularEnglish] = useState<boolean>(
    initialReaderState.showRegularEnglish,
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialReaderState.searchQuery);
  const deferredSearch = useDeferredValue(searchQuery);

  const [loadedBook, setLoadedBook] = useState<LoadedGhtBookPayload | null>(
    () => GHT_BOOK_CACHE.get(initialReaderState.bookId) ?? null,
  );
  const [loadedGreekBook, setLoadedGreekBook] = useState<LoadedGhtGreekBookPayload | null>(
    () => GHT_GREEK_BOOK_CACHE.get(initialReaderState.bookId) ?? null,
  );
  const [strongsDictLoaded, setStrongsDictLoaded] = useState<boolean>(() =>
    isFullStrongsDictionaryLoaded(),
  );
  const [loadingBook, setLoadingBook] = useState<boolean>(
    () => !GHT_BOOK_CACHE.has(initialReaderState.bookId),
  );
  const [loadingGreek, setLoadingGreek] = useState<boolean>(false);
  const [bookLoadError, setBookLoadError] = useState<string>('');
  const [expandAllChapterTiles, setExpandAllChapterTiles] = useState<boolean>(false);
  const [expandedTileVerseIds, setExpandedTileVerseIds] = useState<Set<string>>(() => new Set());

  // Full 27-book / 7,956-verse server search state
  const [serverSearchResults, setServerSearchResults] = useState<GhtVerse[]>([]);
  const [serverSearchQuery, setServerSearchQuery] = useState<string>('');
  const [serverSearchTotal, setServerSearchTotal] = useState<number>(0);
  const [searchingAllNt, setSearchingAllNt] = useState<boolean>(false);

  const [importedByBook, setImportedByBook] = useState<Record<string, GhtVerse[]>>({});
  const [importNotice, setImportNotice] = useState<string>('');
  const [importError, setImportError] = useState<string>('');
  const [selectedToken, setSelectedToken] = useState<{
    verseRef: string;
    tokenIndex: number;
    token: GhtInterlinearToken;
  } | null>(null);
  const [copiedVerseId, setCopiedVerseId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState<'hardcopy' | 'reverse' | 'selection' | null>(null);
  const [selectedVerseIds, setSelectedVerseIds] = useState<Set<string>>(() => new Set());
  const [lastSelectedVerseId, setLastSelectedVerseId] = useState<string | null>(null);
  const [copiedSelectionKind, setCopiedSelectionKind] = useState<'ght' | 'parallel' | null>(null);
  const [chapterCrossRefs, setChapterCrossRefs] = useState<
    Record<string, Record<string, EssayCrossRefItem[]>>
  >({});
  const [expandedCrossRefVerseIds, setExpandedCrossRefVerseIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [strongsEssays, setStrongsEssays] = useState<EssayCrossRefItem[]>([]);
  const [showStickyChapterBar, setShowStickyChapterBar] = useState<boolean>(false);
  const [isWidescreenDocked, setIsWidescreenDocked] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1440px)').matches
      : false,
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const chapterStripRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modeTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const printCleanupRef = useRef<(() => void) | null>(null);
  const railScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      printCleanupRef.current?.();
    };
  }, []);

  const handleSelectGrammarTip = (tip: GhtGrammarTip) => {
    setSelectedToken(null);
    setActiveGrammarTip(tip);
  };

  const handleSelectToken = (next: {
    verseRef: string;
    tokenIndex: number;
    token: GhtInterlinearToken;
  }) => {
    setActiveGrammarTip(null);
    setSelectedToken(next);
  };

  // Persist remembered GHT reading place & display preferences locally
  useEffect(() => {
    try {
      window.localStorage.setItem(
        GHT_READER_STORAGE_KEY,
        JSON.stringify({
          bookId: selectedBookId,
          chapter: selectedChapter,
          readerMode,
          notationMode,
          textSize,
          showRegularEnglish,
        }),
      );
    } catch {
      // Ignore storage access restrictions
    }
  }, [selectedBookId, selectedChapter, readerMode, notationMode, textSize, showRegularEnglish]);

  const onInsightDrawerChangeRef = useRef(onInsightDrawerChange);
  onInsightDrawerChangeRef.current = onInsightDrawerChange;
  const hasOnOpenEssay = Boolean(onOpenEssay);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1440px)');
    const onChange = (event: MediaQueryListEvent) => setIsWidescreenDocked(event.matches);
    setIsWidescreenDocked(mq.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(onChange);
      return () => mq.removeListener(onChange);
    }
    return undefined;
  }, []);

  // Reset docked widescreen inspector scroll position when switching words, grammar notes, or chapters
  useEffect(() => {
    if (railScrollRef.current) {
      railScrollRef.current.scrollTop = 0;
    }
  }, [selectedToken, activeGrammarTip, selectedBookId, selectedChapter]);

  // Notify parent when floating bottom inspector or passage selection bar opens or closes (avoids Back-to-Top overlap below 1440px)
  useEffect(() => {
    onInsightDrawerChangeRef.current?.(
      !isWidescreenDocked && Boolean(activeGrammarTip || selectedToken || selectedVerseIds.size > 0),
    );
    return () => {
      onInsightDrawerChangeRef.current?.(false);
    };
  }, [isWidescreenDocked, activeGrammarTip, selectedToken, selectedVerseIds.size]);

  // Allow dismissing the docked bottom insight drawer or verse selection with Escape (only when no modal dialog or top overlay is open above it)
  useEffect(() => {
    if (!activeGrammarTip && !selectedToken && selectedVerseIds.size === 0) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[role="dialog"][aria-modal="true"], [data-top-overlay="true"]')) return;
        if (activeGrammarTip || selectedToken) {
          setActiveGrammarTip(null);
          setSelectedToken(null);
        } else if (selectedVerseIds.size > 0) {
          setSelectedVerseIds(new Set());
          setLastSelectedVerseId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGrammarTip, selectedToken, selectedVerseIds.size]);

  // Clear multi-verse passage selection when navigating to another book, chapter, or search query
  useEffect(() => {
    setSelectedVerseIds(new Set());
    setLastSelectedVerseId(null);
  }, [selectedBookId, selectedChapter, deferredSearch]);

  // Handle jump requests from essays / bookmarks
  useEffect(() => {
    if (!jumpRequest) return;
    setSelectedDivision('All');
    setSelectedBookId(jumpRequest.bookId);
    if (jumpRequest.chapter && jumpRequest.query) {
      setSelectedChapter(jumpRequest.chapter);
      setSearchQuery(jumpRequest.query);
    } else if (jumpRequest.chapter) {
      setSelectedChapter(jumpRequest.chapter);
      setSearchQuery('');
    } else if (jumpRequest.query) {
      const hasKeyVerses = BUILTIN_GHT_VERSES.some((v) => v.bookId === jumpRequest.bookId);
      setSelectedChapter(hasKeyVerses ? 'key' : 1);
      setSearchQuery(jumpRequest.query);
    } else {
      setSelectedChapter(1);
      setSearchQuery('');
    }
    setSelectedToken(null);
    setActiveGrammarTip(null);
    setReaderMode((prev) => (prev === 'reading' && jumpRequest.query ? 'reverse' : prev));
  }, [jumpRequest]);

  // Lazy-load the complete 5,523-entry public-domain Strong's Greek dictionary once
  useEffect(() => {
    if (strongsDictLoaded) return;
    let cancelled = false;
    loadFullStrongsGreekDictionary().then(() => {
      if (!cancelled && isFullStrongsDictionaryLoaded()) {
        setStrongsDictLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [strongsDictLoaded]);

  // Lazy-load the selected book's full GHT + WEB JSON from /ght/<BOOK_ID>.json (shared cache)
  useEffect(() => {
    let cancelled = false;
    const cached = GHT_BOOK_CACHE.get(selectedBookId);
    if (cached) {
      setLoadedBook(cached);
      setLoadingBook(false);
      setBookLoadError('');
      return;
    }

    setLoadingBook(true);
    setBookLoadError('');
    loadGhtBook(selectedBookId)
      .then((data) => {
        if (cancelled) return;
        setLoadedBook(data);
        setLoadingBook(false);
      })
      .catch(() => {
        if (cancelled) return;
        setBookLoadError('Could not load full chapter text right now. Key interlinear verses remain available.');
        setLoadingBook(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBookId]);

  // Lazy-load the selected book's Byzantine Koine Greek + Strong's + Robinson morphology tokens
  useEffect(() => {
    if (readerMode === 'reading' || readerMode === 'parallel') return;
    let cancelled = false;
    const cached = GHT_GREEK_BOOK_CACHE.get(selectedBookId);
    if (cached) {
      setLoadedGreekBook(cached);
      setLoadingGreek(false);
      return;
    }

    setLoadingGreek(true);
    loadGhtGreekBook(selectedBookId)
      .then((data) => {
        if (cancelled) return;
        setLoadedGreekBook(data);
        setLoadingGreek(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadingGreek(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBookId, readerMode]);

  // Reset per-verse expanded tile set when switching books or chapters
  useEffect(() => {
    setExpandedTileVerseIds(new Set());
  }, [selectedBookId, selectedChapter]);

  // If user types a specific verse reference like "John 3:16", auto-switch book & chapter immediately (using live searchQuery so clearing search never lags behind book switches!)
  const parsedRefQuery = useMemo(() => parseReferenceQuery(searchQuery), [searchQuery]);

  useEffect(() => {
    if (!parsedRefQuery) return;
    setSelectedDivision('All');
    setSelectedBookId(parsedRefQuery.bookId);
    setSelectedChapter(parsedRefQuery.chapter);
  }, [parsedRefQuery]);

  // Full 27-book / 7,956-verse server search when typing any non-reference query (2+ chars)
  useEffect(() => {
    const q = deferredSearch.trim();
    if (q.length < 2 || parsedRefQuery) {
      setServerSearchResults([]);
      setServerSearchQuery('');
      setServerSearchTotal(0);
      setSearchingAllNt(false);
      return;
    }

    const controller = new AbortController();
    setSearchingAllNt(true);
    const timer = window.setTimeout(() => {
      searchAllGhtVerses(q, 80, controller.signal)
        .then(({ total, matches }) => {
          if (controller.signal.aborted) return;
          const verses = matches.map((m) =>
            buildGhtVerseFromRaw(
              m.bookId,
              m.bookName,
              m.chapter,
              {
                v: m.verse,
                ght: m.ght,
                web: m.web,
              },
              m.greek && m.greekTokens ? { g: m.greek, t: m.greekTokens } : null,
            ),
          );
          setServerSearchResults(verses);
          setServerSearchQuery(q);
          setServerSearchTotal(total);
          setSearchingAllNt(false);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setServerSearchResults([]);
            setServerSearchQuery(q);
            setServerSearchTotal(0);
            setSearchingAllNt(false);
          }
        });
    }, 130);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [deferredSearch, parsedRefQuery]);

  const savedVerseIdSet = useMemo(
    () => new Set(savedVerses.map((v) => v.id)),
    [savedVerses],
  );

  const visibleBooks = useMemo(() => {
    if (selectedDivision === 'All') return GHT_NT_BOOKS;
    return GHT_NT_BOOKS.filter((book) => book.division === selectedDivision);
  }, [selectedDivision]);

  const activeBook = useMemo(
    () => GHT_NT_BOOKS.find((book) => book.id === selectedBookId) ?? GHT_NT_BOOKS[9],
    [selectedBookId],
  );

  // Hydrate Byzantine Greek + Strong's tokens only for the active chapter (avoids hydrating 1,000+ unseen verses in Matthew/Luke/Acts on book switch)
  const activeHydratedChapter = parsedRefQuery
    ? parsedRefQuery.chapter
    : typeof selectedChapter === 'number'
      ? selectedChapter
      : null;

  // Convert full loaded book chapters into GhtVerse[] (merging Garth's 34 curated overlays AND active-chapter Byzantine Greek + Strong's tokens)
  const fullLoadedBookVerses = useMemo((): GhtVerse[] => {
    if (!loadedBook || loadedBook.bookId !== activeBook.id) return [];
    const activeGreekBook =
      loadedGreekBook && loadedGreekBook.bookId === activeBook.id ? loadedGreekBook : null;
    const out: GhtVerse[] = [];
    const chapNums = Object.keys(loadedBook.chapters)
      .map((n) => parseInt(n, 10))
      .sort((a, b) => a - b);

    for (const cNum of chapNums) {
      const list = loadedBook.chapters[String(cNum)] || [];
      const greekChapter =
        activeHydratedChapter === cNum ? activeGreekBook?.chapters?.[String(cNum)] : undefined;
      for (const item of list) {
        const greekEntry = greekChapter?.[String(item.v)] ?? null;
        out.push(buildGhtVerseFromRaw(activeBook.id, activeBook.name, cNum, item, greekEntry));
      }
    }
    return out;
  }, [loadedBook, loadedGreekBook, activeBook, activeHydratedChapter, strongsDictLoaded]);

  const allSearchableVerses = useMemo(() => {
    const byId = new Map<string, GhtVerse>();
    // Start with all 34 built-in interlinear verses across all 27 books
    for (const v of BUILTIN_GHT_VERSES) byId.set(v.id, v);
    // Merge all verses from the currently loaded full book (so searching within a book searches every verse!)
    for (const v of fullLoadedBookVerses) {
      const cvKey = `${v.bookId}:${v.chapter}:${v.verse}`;
      const existing = BUILTIN_BY_CV.get(cvKey);
      byId.set(existing ? existing.id : v.id, v);
    }
    // Merge any user-imported USFM verses
    for (const verses of Object.values(importedByBook)) {
      for (const v of verses) byId.set(v.id, v);
    }
    return Array.from(byId.values());
  }, [fullLoadedBookVerses, importedByBook]);

  const trimmedQuery = deferredSearch.trim();
  const normQuery = normalizeGreekSearch(trimmedQuery);

  // Instant Strong's number lexicon match whenever user enters e.g. "4102", "G4102", "G3982", "H3722"
  const strongsDirectMatch = useMemo(() => {
    if (!trimmedQuery) return null;
    if (/^(?:strong'?s?\s*)?[gh]?\d{1,4}$/i.test(trimmedQuery)) {
      return lookupStrongsCode(trimmedQuery);
    }
    return null;
  }, [trimmedQuery, strongsDictLoaded]);

  const displayedVerses = useMemo(() => {
    // 1. Direct verse or verse-range reference lookup like "John 3:16", "Eph 2:8-10", or "Rom 8"
    if (parsedRefQuery) {
      const targetVerses = fullLoadedBookVerses.filter((v) => {
        if (v.bookId !== parsedRefQuery.bookId || v.chapter !== parsedRefQuery.chapter) return false;
        if (parsedRefQuery.verse !== undefined) {
          if (parsedRefQuery.endVerse !== undefined) {
            return v.verse >= parsedRefQuery.verse && v.verse <= parsedRefQuery.endVerse;
          }
          return v.verse === parsedRefQuery.verse;
        }
        return true;
      });
      if (
        targetVerses.length > 0 ||
        (fullLoadedBookVerses.length > 0 && fullLoadedBookVerses[0].bookId === parsedRefQuery.bookId)
      ) {
        return targetVerses;
      }
    }

    // 2. Keyword / Strong's / Greek / Regular English search across ALL 27 books (7,956 verses) + interlinear index
    if (normQuery) {
      const exactStrongsCode = /^g?0*(\d{1,4})$/i.exec(normQuery);
      const normalizedExactStrongs = exactStrongsCode ? `g${Number(exactStrongsCode[1])}` : null;
      const localMatches = allSearchableVerses.filter((v) => {
        if (
          normalizeGreekSearch(v.reference).includes(normQuery) ||
          normalizeGreekSearch(v.topic).includes(normQuery) ||
          normalizeGreekSearch(v.ghtRendering).includes(normQuery) ||
          normalizeGreekSearch(v.standardEnglish ?? '').includes(normQuery) ||
          normalizeGreekSearch(v.greek).includes(normQuery) ||
          normalizeGreekSearch(v.transliteration).includes(normQuery)
        ) {
          return true;
        }
        return v.tokens.some((t) => {
          const lex = lookupStrongsCode(t.strongs);
          const stdWord = t.standardEnglish || lex?.englishTranslations || '';
          const tStrongs = t.strongs.toLowerCase();
          return (
            (normalizedExactStrongs ? tStrongs === normalizedExactStrongs : tStrongs.includes(normQuery)) ||
            normalizeGreekSearch(t.english).includes(normQuery) ||
            normalizeGreekSearch(stdWord).includes(normQuery) ||
            normalizeGreekSearch(t.greek).includes(normQuery) ||
            normalizeGreekSearch(t.transliteration).includes(normQuery) ||
            normalizeGreekSearch(t.parsing).includes(normQuery)
          );
        });
      });

      // Merge: deep interlinear / Strong's matches first, followed by all 27-book server search matches (deduped by bookId:chapter:verse; upgrade non-hydrated local hits with server Greek tokens)
      const merged: GhtVerse[] = [];
      const indexByKey = new Map<string, number>();
      for (const v of localMatches) {
        const key = `${v.bookId}:${v.chapter}:${v.verse}`;
        if (!indexByKey.has(key)) {
          indexByKey.set(key, merged.length);
          merged.push(v);
        }
      }
      const activeServerResults = serverSearchQuery === trimmedQuery ? serverSearchResults : [];
      for (const v of activeServerResults) {
        const key = `${v.bookId}:${v.chapter}:${v.verse}`;
        const existingIdx = indexByKey.get(key);
        if (existingIdx === undefined) {
          indexByKey.set(key, merged.length);
          merged.push(v);
        } else if (merged[existingIdx].tokens.length === 0 && v.tokens.length > 0) {
          merged[existingIdx] = v;
        }
      }
      return merged;
    }

    // 3. Key Interlinear View for current book
    if (selectedChapter === 'key') {
      const imported = importedByBook[activeBook.id] || [];
      const builtin = BUILTIN_GHT_VERSES.filter((v) => v.bookId === activeBook.id);
      return imported.length > 0 ? [...imported, ...builtin] : builtin;
    }

    // 4. Full Chapter View (all verses of activeBook, selectedChapter)
    const chapterVerses = fullLoadedBookVerses.filter((v) => v.chapter === selectedChapter);
    if (chapterVerses.length > 0) return chapterVerses;

    // Fallback while loading
    return BUILTIN_GHT_VERSES.filter((v) => v.bookId === activeBook.id);
  }, [
    parsedRefQuery,
    normQuery,
    trimmedQuery,
    allSearchableVerses,
    serverSearchResults,
    serverSearchQuery,
    selectedChapter,
    importedByBook,
    activeBook.id,
    fullLoadedBookVerses,
  ]);

  const importedBookCount = Object.keys(importedByBook).length;
  const chapterNumbers = useMemo(
    () => Array.from({ length: activeBook.chapters }, (_, i) => i + 1),
    [activeBook.chapters],
  );
  const bookKeyVerseCount = useMemo(
    () => BUILTIN_GHT_VERSES.filter((v) => v.bookId === activeBook.id).length,
    [activeBook.id],
  );
  const activeBookImportedCount = importedByBook[activeBook.id]?.length ?? 0;

  const handleSelectBook = (bookId: string) => {
    setSelectedBookId(bookId);
    setSelectedChapter(1);
    setSearchQuery('');
    setSelectedToken(null);
    setActiveGrammarTip(null);
  };

  const handlePrevChapter = (scrollToTop = false) => {
    if (typeof selectedChapter === 'number' && selectedChapter > 1) {
      setSelectedChapter(selectedChapter - 1);
      setSelectedToken(null);
      setActiveGrammarTip(null);
      if (scrollToTop) {
        chapterStripRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleNextChapter = (scrollToTop = false) => {
    if (typeof selectedChapter === 'number' && selectedChapter < activeBook.chapters) {
      setSelectedChapter(selectedChapter + 1);
      setSelectedToken(null);
      setActiveGrammarTip(null);
      if (scrollToTop) {
        chapterStripRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleModeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const modes: ReaderMode[] = ['reading', 'parallel', 'interlinear', 'reverse'];
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % modes.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + modes.length) % modes.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = modes.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      setReaderMode(modes[nextIndex]);
      modeTabRefs.current[nextIndex]?.focus();
    }
  };

  const visibleVerses = useMemo(() => displayedVerses.slice(0, 120), [displayedVerses]);

  const selectedVersesList = useMemo(() => {
    if (selectedVerseIds.size === 0) return [];
    return visibleVerses.filter((v) => selectedVerseIds.has(v.id));
  }, [visibleVerses, selectedVerseIds]);

  const selectedPassageLabel = useMemo(
    () => formatSelectedPassageLabel(selectedVersesList),
    [selectedVersesList],
  );

  const activeChapterCrossRefKey =
    typeof selectedChapter === 'number' ? `${activeBook.id}:${selectedChapter}` : null;
  const isChapterCrossRefsLoaded =
    activeChapterCrossRefKey !== null &&
    Object.prototype.hasOwnProperty.call(chapterCrossRefs, activeChapterCrossRefKey);

  const activeChapterEssays = useMemo(() => {
    if (!activeChapterCrossRefKey) return [];
    const activeChMap = chapterCrossRefs[activeChapterCrossRefKey];
    if (!activeChMap) return [];
    const chapterEssayMap = new Map<
      string,
      { id: string; title: string; query: string; snippet: string; verses: number[] }
    >();
    for (const [vStr, refs] of Object.entries(activeChMap)) {
      const vNum = Number(vStr);
      for (const item of refs) {
        const existing = chapterEssayMap.get(item.id);
        if (existing) {
          if (Number.isFinite(vNum) && !existing.verses.includes(vNum)) {
            existing.verses.push(vNum);
          }
        } else {
          chapterEssayMap.set(item.id, {
            id: item.id,
            title: item.title,
            query: item.query,
            snippet: item.snippet,
            verses: Number.isFinite(vNum) ? [vNum] : [],
          });
        }
      }
    }
    return Array.from(chapterEssayMap.values())
      .map((entry) => ({
        ...entry,
        verses: [...entry.verses].sort((a, b) => a - b),
      }))
      .sort((a, b) => b.verses.length - a.verses.length || (a.verses[0] ?? 999) - (b.verses[0] ?? 999));
  }, [chapterCrossRefs, activeChapterCrossRefKey]);

  const isStickyChapterBarVisible =
    showStickyChapterBar && typeof selectedChapter === 'number' && !normQuery;

  const handleToggleSelectVerse = (verse: GhtVerse, shiftKey: boolean) => {
    setActiveGrammarTip(null);
    setSelectedToken(null);
    setSelectedVerseIds((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastSelectedVerseId) {
        const startIdx = visibleVerses.findIndex((v) => v.id === lastSelectedVerseId);
        const endIdx = visibleVerses.findIndex((v) => v.id === verse.id);
        if (startIdx !== -1 && endIdx !== -1) {
          const lo = Math.min(startIdx, endIdx);
          const hi = Math.max(startIdx, endIdx);
          for (let i = lo; i <= hi; i++) {
            next.add(visibleVerses[i].id);
          }
          return next;
        }
      }
      if (next.has(verse.id)) {
        next.delete(verse.id);
      } else {
        next.add(verse.id);
      }
      return next;
    });
    setLastSelectedVerseId(verse.id);
  };

  const handleCopySelectedPassage = async (mode: 'ght' | 'parallel') => {
    if (selectedVersesList.length === 0) return;
    const header = `${selectedPassageLabel} — Garth's Hyper-literal Translation (GHT, Public Domain)`;
    const lines: string[] = [header, ''];

    if (mode === 'ght') {
      const joined = selectedVersesList
        .map((v) => {
          const text =
            notationMode === 'raw' ? v.ghtRendering : formatGhtReadablePlainText(v.ghtRendering);
          return `[${v.verse}] ${text}`;
        })
        .join(' ');
      lines.push(joined);
    } else {
      for (const v of selectedVersesList) {
        const ghtText =
          notationMode === 'raw' ? v.ghtRendering : formatGhtReadablePlainText(v.ghtRendering);
        lines.push(`${v.reference}`);
        lines.push(`  GHT: ${ghtText}`);
        if (v.standardEnglish) {
          lines.push(`  WEB: ${v.standardEnglish}`);
        }
      }
    }

    lines.push('', 'Source: https://www.wiebefamily.org/GHT.htm');
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSelectionKind(mode);
      window.setTimeout(() => {
        setCopiedSelectionKind((cur) => (cur === mode ? null : cur));
      }, 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportSelectedPdf = async () => {
    if (selectedVersesList.length === 0 || exportingPdf) return;
    setExportingPdf('selection');
    setBookLoadError('');
    try {
      const bookLabel = {
        ...activeBook,
        id: 'passage-selection',
        name: selectedPassageLabel || activeBook.name,
        summary: `Custom passage selection (${selectedVersesList.length} ${selectedVersesList.length === 1 ? 'verse' : 'verses'}) exported from Garth's Hyper-literal Translation (GHT).`,
      };
      const safeSlug = (selectedPassageLabel || activeBook.id)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
      const { downloadGhtHardcopyPdf } = await import('../utils/pdfGenerator');
      await downloadGhtHardcopyPdf(bookLabel, selectedVersesList, {
        rawNotation: notationMode === 'raw',
        hideBookId: true,
        filename: `ght-passage-${safeSlug || 'selection'}.pdf`,
      });
    } catch {
      setBookLoadError('Unable to generate passage PDF right now. Please try again.');
    } finally {
      setExportingPdf(null);
    }
  };

  const allSelectedSaved =
    selectedVersesList.length > 0 &&
    selectedVersesList.every((v) => savedVerseIdSet.has(v.id));

  const handleSaveSelectedVerses = () => {
    for (const v of selectedVersesList) {
      if (!savedVerseIdSet.has(v.id)) {
        onToggleVerseBookmark(v);
      }
    }
  };

  const handleUsfmFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    setImportNotice('');
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { parseUsfmContent } = await import('../utils/usfmParser');
      const parsed = parseUsfmContent(text, file.name);
      setImportedByBook((prev) => ({
        ...prev,
        [parsed.bookCode]: parsed.verses,
      }));
      setSelectedDivision('All');
      setSelectedBookId(parsed.bookCode);
      setSelectedChapter('key');
      setSearchQuery('');
      setImportNotice(
        `Loaded ${parsed.verses.length} verse(s) across ${parsed.chapters.length} chapter(s) into ${parsed.bookName} locally in your browser.`,
      );
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Unable to parse this file as valid USFM text.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleCopyVerse = async (verse: GhtVerse) => {
    const formattedGht =
      notationMode === 'raw'
        ? verse.ghtRendering
        : formatGhtReadablePlainText(verse.ghtRendering);
    const lines = [
      `${verse.reference} — Garth's Hyper-literal Translation (GHT, Public Domain)`,
      `GHT: "${formattedGht}"`,
    ];
    if (verse.standardEnglish) {
      lines.push(`Regular English (WEB): "${verse.standardEnglish}"`);
    }
    if (verse.greek) {
      lines.push(`Koine Greek: ${verse.greek}`);
    }
    if (verse.tokens.length > 0) {
      lines.push(
        `Strong's / Greek: ${verse.tokens
          .map((t) => `${t.strongs} ${t.greek} (${t.transliteration}) = "${t.english}"`)
          .join('; ')}`,
      );
    }
    lines.push('Source: https://www.wiebefamily.org/GHT.htm');

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedVerseId(verse.id);
      window.setTimeout(() => {
        setCopiedVerseId((cur) => (cur === verse.id ? null : cur));
      }, 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Offline Read Aloud for visible GHT chapter / passage
  const readAloud = useReadAloud();
  const stopReadAloudRef = useRef(readAloud.stop);
  stopReadAloudRef.current = readAloud.stop;

  useEffect(() => {
    stopReadAloudRef.current();
  }, [selectedBookId, selectedChapter, normQuery]);

  const ghtSpeechSegments = useMemo<ReadAloudSegment[]>(() => {
    return displayedVerses.slice(0, 120).map((verse) => {
      const cleanGht = formatGhtReadablePlainText(verse.ghtRendering);
      return {
        id: verse.id,
        label: verse.reference,
        text: `Verse ${verse.verse}. ${cleanGht}`,
      };
    });
  }, [displayedVerses]);

  const handleExportPdf = async (kind: 'hardcopy' | 'reverse') => {
    if (exportingPdf || loadingBook || searchingAllNt || displayedVerses.length === 0) return;
    setExportingPdf(kind);
    setBookLoadError('');
    try {
      const isSearchExport = Boolean(normQuery && !parsedRefQuery);
      const bookLabel = isSearchExport
        ? {
            ...activeBook,
            id: 'nt-search',
            name: `NT Search — "${trimmedQuery}"`,
            summary: `Matching verses across the 27 books of Garth's Hyper-literal Translation (GHT) for "${trimmedQuery}".`,
          }
        : typeof selectedChapter === 'number'
          ? { ...activeBook, name: `${activeBook.name} — Chapter ${selectedChapter}` }
          : activeBook;

      const fileSlug = isSearchExport
        ? `search-${trimmedQuery
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 36) || 'results'}`
        : typeof selectedChapter === 'number'
          ? `${activeBook.id.toLowerCase()}-ch${selectedChapter}`
          : activeBook.id.toLowerCase();

      let exportVerses = displayedVerses;
      // When exporting a Reverse-Interlinear Study Sheet from Hardcopy or Parallel mode,
      // hydrate Koine Greek + Strong's tokens on demand so the interlinear tables are populated.
      if (kind === 'reverse' && displayedVerses.some((v) => v.tokens.length === 0 && !v.isImported)) {
        const missingBookIds = Array.from(
          new Set(displayedVerses.filter((v) => v.tokens.length === 0 && !v.isImported).map((v) => v.bookId)),
        );
        const [, ...loadedGreekBooks] = await Promise.all([
          loadFullStrongsGreekDictionary().catch(() => null),
          ...missingBookIds.map((bid) => loadGhtGreekBook(bid).catch(() => null)),
        ]);
        const greekByBook = new Map<string, LoadedGhtGreekBookPayload>();
        missingBookIds.forEach((bid, idx) => {
          const payload = loadedGreekBooks[idx];
          if (payload) greekByBook.set(bid, payload);
        });
        exportVerses = displayedVerses.map((v) => {
          if (v.tokens.length > 0 || v.isImported) return v;
          const greekBook = greekByBook.get(v.bookId);
          const rawGreek = greekBook?.chapters[String(v.chapter)]?.[String(v.verse)];
          if (!rawGreek) return v;
          const bMeta = GHT_NT_BOOKS.find((b) => b.id === v.bookId);
          return buildGhtVerseFromRaw(
            v.bookId,
            bMeta?.name || v.bookId,
            v.chapter,
            {
              v: v.verse,
              ght: v.ghtRendering,
              web: v.standardEnglish || '',
            },
            rawGreek,
          );
        });
      }

      const { downloadGhtHardcopyPdf, downloadGhtReverseInterlinearPdf } = await import(
        '../utils/pdfGenerator'
      );
      if (kind === 'hardcopy') {
        await downloadGhtHardcopyPdf(bookLabel, exportVerses, {
          rawNotation: notationMode === 'raw',
          hideBookId: isSearchExport,
          filename: `ght-hardcopy-${fileSlug}.pdf`,
        });
      } else {
        await downloadGhtReverseInterlinearPdf(bookLabel, exportVerses, {
          rawNotation: notationMode === 'raw',
          filename: `ght-study-sheet-${fileSlug}.pdf`,
        });
      }
    } catch {
      setBookLoadError('Unable to generate PDF right now. Please try again.');
    } finally {
      setExportingPdf(null);
    }
  };

  const inspectedLexicon = selectedToken ? lookupStrongsCode(selectedToken.token.strongs) : null;

  // Compute unique (bookId, chapter) keys visible in current verse list (capped at 6 for fast search)
  const visibleChapterKeys = useMemo(() => {
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const v of displayedVerses.slice(0, 120)) {
      const key = `${v.bookId}:${v.chapter}`;
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
        if (keys.length >= 6) break;
      }
    }
    return keys;
  }, [displayedVerses]);

  const visibleChapterKeySignature = visibleChapterKeys.join(',');

  // Fetch Garth's essay cross-references for visible chapters
  useEffect(() => {
    if (!hasOnOpenEssay || visibleChapterKeys.length === 0) return;

    const toFetch: string[] = [];
    const immediateUpdates: Record<string, Record<string, EssayCrossRefItem[]>> = {};

    for (const key of visibleChapterKeys) {
      const cached = CHAPTER_CROSSREF_CACHE.get(key);
      if (cached) {
        immediateUpdates[key] = cached;
      } else {
        toFetch.push(key);
      }
    }

    if (Object.keys(immediateUpdates).length > 0) {
      setChapterCrossRefs((prev) => {
        let changed = false;
        for (const key of Object.keys(immediateUpdates)) {
          if (prev[key] !== immediateUpdates[key]) {
            changed = true;
            break;
          }
        }
        return changed ? { ...prev, ...immediateUpdates } : prev;
      });
    }

    if (toFetch.length === 0) return;
    const controller = new AbortController();

    Promise.all(
      toFetch.map(async (key) => {
        const [bookId, ch] = key.split(':');
        const chNum = parseInt(ch, 10);
        try {
          const verses = await fetchChapterCrossRefs(bookId, chNum, controller.signal);
          CHAPTER_CROSSREF_CACHE.set(key, verses);
          return [key, verses] as const;
        } catch {
          return [key, {}] as const;
        }
      }),
    ).then((entries) => {
      if (controller.signal.aborted) return;
      setChapterCrossRefs((prev) => {
        const next = { ...prev };
        for (const [k, map] of entries) {
          next[k] = map;
        }
        return next;
      });
    });

    return () => {
      controller.abort();
    };
  }, [hasOnOpenEssay, visibleChapterKeySignature]);

  // Fetch Garth's essays citing the inspected Strong's Greek code or lemma
  const selectedStrongsCode = selectedToken?.token.strongs ?? '';
  const selectedStrongsLemma = inspectedLexicon?.original || selectedToken?.token.greek || '';

  useEffect(() => {
    const strongsMatch = /^G(\d{1,4})$/i.exec(selectedStrongsCode);
    const strongsNum = strongsMatch ? parseInt(strongsMatch[1], 10) : 0;
    if (!hasOnOpenEssay || !strongsMatch || strongsNum < 1 || strongsNum > 5624) {
      setStrongsEssays([]);
      return;
    }

    const cacheKey = `${selectedStrongsCode.toUpperCase()}:${selectedStrongsLemma}`;
    const cached = STRONGS_CROSSREF_CACHE.get(cacheKey);
    if (cached) {
      setStrongsEssays(cached);
      return;
    }

    const controller = new AbortController();
    setStrongsEssays([]);

    fetchStrongsCrossRefs(selectedStrongsCode, selectedStrongsLemma, controller.signal)
      .then((essays) => {
        if (controller.signal.aborted) return;
        STRONGS_CROSSREF_CACHE.set(cacheKey, essays);
        setStrongsEssays(essays);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStrongsEssays([]);
      });

    return () => {
      controller.abort();
    };
  }, [hasOnOpenEssay, selectedStrongsCode, selectedStrongsLemma]);

  const toggleVerseCrossRefs = (verseId: string) => {
    setExpandedCrossRefVerseIds((prev) => {
      const next = new Set(prev);
      if (next.has(verseId)) next.delete(verseId);
      else next.add(verseId);
      return next;
    });
  };

  const handleCopyShareLink = async (
    bookId: string,
    chapter: number,
    verse?: number,
    linkKey?: string,
  ) => {
    const param = formatGhtUrlParam(bookId, chapter, verse);
    const shareUrl = `${window.location.origin}${window.location.pathname}?ght=${encodeURIComponent(param)}#translations`;
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('article');
      nextUrl.searchParams.set('ght', param);
      window.history.replaceState(null, '', nextUrl.toString());
    } catch {
      // Ignore history API restrictions
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      const id = linkKey || param;
      setCopiedLinkId(id);
      window.setTimeout(() => {
        setCopiedLinkId((cur) => (cur === id ? null : cur));
      }, 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handlePrintChapter = () => {
    if (typeof window === 'undefined' || displayedVerses.length === 0) return;
    printCleanupRef.current?.();
    const root = document.documentElement;
    root.classList.add('print-ght-only');
    const mql = typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;
    const cleanup = () => {
      root.classList.remove('print-ght-only');
      window.removeEventListener('afterprint', cleanup);
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', onMediaChange);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(onMediaChange);
        }
      }
      if (printCleanupRef.current === cleanup) {
        printCleanupRef.current = null;
      }
    };
    const onMediaChange = (e: MediaQueryListEvent) => {
      if (!e.matches) cleanup();
    };
    printCleanupRef.current = cleanup;
    window.addEventListener('afterprint', cleanup, { once: true });
    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onMediaChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(onMediaChange);
      }
    }
    window.print();
  };

  // Keyboard shortcuts: "[" / "]" or Alt+ArrowLeft / Alt+ArrowRight for chapter navigation
  useEffect(() => {
    if (shortcutsDisabled || typeof selectedChapter !== 'number' || normQuery) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (
        document.querySelector(
          '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [data-top-overlay="true"]',
        )
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const isPrev = (!e.altKey && e.key === '[') || (e.altKey && e.key === 'ArrowLeft');
      const isNext = (!e.altKey && e.key === ']') || (e.altKey && e.key === 'ArrowRight');
      if (isPrev && selectedChapter > 1) {
        e.preventDefault();
        setSelectedChapter(selectedChapter - 1);
        setSelectedToken(null);
        setActiveGrammarTip(null);
        if (showStickyChapterBar) {
          chapterStripRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (isNext && selectedChapter < activeBook.chapters) {
        e.preventDefault();
        setSelectedChapter(selectedChapter + 1);
        setSelectedToken(null);
        setActiveGrammarTip(null);
        if (showStickyChapterBar) {
          chapterStripRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutsDisabled, selectedChapter, activeBook.chapters, normQuery, showStickyChapterBar]);

  // Show slim sticky Book/Chapter breadcrumb bar on tablet/desktop while reading deep inside a long chapter
  useEffect(() => {
    if (typeof selectedChapter !== 'number' || normQuery || displayedVerses.length <= 6) {
      setShowStickyChapterBar(false);
      return;
    }

    const updateStickyVisibility = () => {
      const stripEl = chapterStripRef.current;
      const secEl = sectionRef.current;
      if (!stripEl || !secEl) {
        setShowStickyChapterBar(false);
        return;
      }
      const stripBottom = stripEl.getBoundingClientRect().bottom;
      const secBottom = secEl.getBoundingClientRect().bottom;
      setShowStickyChapterBar(stripBottom < 68 && secBottom > 180);
    };

    updateStickyVisibility();
    window.addEventListener('scroll', updateStickyVisibility, { passive: true });
    window.addEventListener('resize', updateStickyVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateStickyVisibility);
      window.removeEventListener('resize', updateStickyVisibility);
    };
  }, [selectedChapter, normQuery, displayedVerses.length]);

  const chapterShareKey =
    typeof selectedChapter === 'number' ? `ch-${activeBook.id}-${selectedChapter}` : '';

  const primaryVerseTextClass =
    textSize === 'sm'
      ? 'text-sm leading-[1.76] sm:text-[15px]'
      : textSize === 'lg'
        ? 'text-lg leading-[1.9] sm:text-[1.28rem]'
        : 'text-base leading-[1.85] sm:text-lg';

  const secondaryVerseTextClass =
    textSize === 'sm'
      ? 'text-[13px] leading-[1.72] sm:text-sm'
      : textSize === 'lg'
        ? 'text-base leading-[1.86] sm:text-lg'
        : 'text-base leading-[1.8]';

  const parallelPrimaryTextClass =
    textSize === 'sm'
      ? 'text-sm leading-[1.74]'
      : textSize === 'lg'
        ? 'text-base leading-[1.88] sm:text-lg'
        : 'text-[15px] leading-[1.82] sm:text-base';

  const parallelSecondaryTextClass =
    textSize === 'sm'
      ? 'text-[13px] leading-[1.72]'
      : textSize === 'lg'
        ? 'text-base leading-[1.84]'
        : 'text-[15px] leading-[1.78]';

  const companionColumnTextClass =
    textSize === 'sm'
      ? 'text-sm leading-[1.76]'
      : textSize === 'lg'
        ? 'text-lg leading-[1.9]'
        : 'text-base leading-[1.85]';

  return (
    <section
      ref={sectionRef}
      id="translations"
      aria-labelledby="translations-heading"
      className="scroll-mt-20 border-b border-[var(--color-hairline)] py-16 sm:py-20"
    >
      {/* Slim Sticky Chapter Breadcrumb Bar (visible on tablet/desktop while scrolled inside long chapters) */}
      {showStickyChapterBar && typeof selectedChapter === 'number' && !normQuery && (
        <div
          role="region"
          aria-label="Current GHT chapter quick navigation"
          className="no-print fixed top-16 right-0 left-0 z-30 hidden border-b border-[var(--color-hairline)] bg-[var(--color-paper)]/95 backdrop-blur-sm sm:block"
        >
          <div className="mx-auto flex max-w-[92.5rem] items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8 xl:px-10">
            <div className="flex min-w-0 items-center gap-2.5 text-xs">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />
              <span className="truncate font-serif text-sm font-medium text-[var(--color-ink)]">
                {activeBook.name} {selectedChapter}
              </span>
              <span aria-hidden="true" className="text-[var(--color-ink-muted)]">·</span>
              <span className="font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums whitespace-nowrap">
                Chapter {selectedChapter} of {activeBook.chapters} · {displayedVerses.length} verses
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeBook.chapters > 1 && (
                <>
                  <button
                    type="button"
                    disabled={selectedChapter <= 1}
                    onClick={() => handlePrevChapter(true)}
                    title="Previous chapter ([)"
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40 whitespace-nowrap"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedChapter >= activeBook.chapters}
                    onClick={() => handleNextChapter(true)}
                    title="Next chapter (])"
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  void handleCopyShareLink(activeBook.id, selectedChapter, undefined, chapterShareKey)
                }
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] whitespace-nowrap"
              >
                {copiedLinkId === chapterShareKey ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handlePrintChapter}
                title="Print current chapter"
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  chapterStripRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] whitespace-nowrap"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chapters</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-[92.5rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Section Header */}
        <div className="ght-screen-header flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0 max-w-3xl">
            <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
              01. Garth&apos;s Hyper-literal Translation (GHT) · All 27 Books · 260 Chapters · 7,956 Verses · Full Byzantine Koine Greek
            </p>
            <h2
              id="translations-heading"
              className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)] sm:text-4xl"
            >
              Complete 27-Book New Testament Reader &amp; Greek Interlinear
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--color-ink-muted)]">
              Read all 260 chapters of Garth&apos;s hyper-literal translation alongside public-domain
              Regular English (WEB) and the full Robinson-Pierpont Byzantine Koine Greek text with
              Strong&apos;s numbers and morphology on every verse.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenBookmarksModal}
              className="no-print inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0"
            >
              <Bookmark
                className="h-3.5 w-3.5 text-[var(--color-accent-text)]"
                fill={savedVerses.length > 0 ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>Saved Verses ({savedVerses.length})</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".usfm,.sfm,.txt"
              onChange={(e) => void handleUsfmFileChange(e)}
              className="sr-only"
              aria-label="Import GHT USFM book file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="no-print inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import .USFM</span>
            </button>

            {onOpenFullGhtText && (
              <button
                type="button"
                onClick={onOpenFullGhtText}
                className="no-print inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap shrink-0"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>GHT Intro &amp; Notes</span>
              </button>
            )}
          </div>
        </div>

        {/* Official GHT Distribution Strip */}
        <div className="no-print mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[var(--color-hairline)] py-3 text-xs text-[var(--color-ink-muted)]">
          <span className="font-mono text-[var(--color-ink)]">Official GHT Editions:</span>
          <a
            href="https://ghukek.com/ght-i.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Nathan&apos;s GHT Study Tool</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.ghukek.com/GHT.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Full Hardcopy PDF (ghukek.com)</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.ghukek.com/GHT-RevInt.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Full Reverse-Interlinear PDF</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.amazon.com/dp/B0GFX7BBNT"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Amazon Hardcopy GHT</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.amazon.com/dp/B0GJRVNW7L"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Amazon Reverse-Interlinear</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.youtube.com/playlist?list=PL7QiqIl3Qy8ivF2sALVY3Acs-esSwELxL"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Study Tool Video Tutorials</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        {/* USFM Import Feedback Banners */}
        {importNotice && (
          <div
            role="status"
            className="no-print mt-5 flex items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            <span>{importNotice}</span>
            <button
              type="button"
              onClick={() => setImportNotice('')}
              aria-label="Dismiss notice"
              className="shrink-0 p-1 hover:opacity-75"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {importError && (
          <div
            role="alert"
            className="no-print mt-5 flex items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{importError}</span>
            </span>
            <button
              type="button"
              onClick={() => setImportError('')}
              aria-label="Dismiss error"
              className="shrink-0 p-1 hover:opacity-75"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Top Study Controls: Division Filter + Global Reference / Strong's / Word Search */}
        <div className="no-print mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter New Testament books by division"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--color-stone-wash)] p-1"
          >
            {DIVISIONS.map((division) => {
              const active = selectedDivision === division;
              return (
                <button
                  key={division}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDivision(division)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                    active
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {division}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:min-w-[22rem] lg:max-w-[28rem] lg:flex-1 xl:max-w-[32rem]">
            <label htmlFor="ght-search" className="sr-only">
              Jump to a verse (e.g. John 3:16), Strong&apos;s number (G4102 / 3982), Greek, or English word
            </label>
            {searchingAllNt ? (
              <Loader2
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--color-accent-text)]"
                aria-hidden="true"
              />
            ) : (
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                aria-hidden="true"
              />
            )}
            <input
              id="ght-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 7,956 verses, John 3:16, or G4102..."
              className="block min-h-[40px] w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] py-2 pr-9 pl-9 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 focus:border-[var(--color-accent-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear GHT search"
                className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* 27-Book Selector Strip */}
        <div
          aria-label="New Testament 27-book index"
          className="no-print mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6 md:grid-cols-9"
        >
          {visibleBooks.map((book) => {
            const isSelected = (!normQuery || Boolean(parsedRefQuery)) && book.id === activeBook.id;
            const hasImported = Boolean(importedByBook[book.id]?.length);
            return (
              <button
                key={book.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectBook(book.id)}
                className={`min-h-[38px] rounded-md border px-2 py-1.5 text-center text-xs font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                  isSelected
                    ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] text-white'
                    : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                }`}
                title={`${book.name} (${book.chapters} chapters${hasImported ? ' · USFM loaded' : ''})`}
              >
                {book.shortName}
                {hasImported ? ' *' : ''}
              </button>
            );
          })}
        </div>

        {/* Active Study Workspace Panel */}
        <div className="ght-print-workspace mt-6 overflow-x-clip rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 sm:p-8">
          {/* Archival Print Colophon (visible only when printing a GHT chapter) */}
          <p className="hidden pb-3 font-mono text-[10px] tracking-wide text-zinc-600 print:block">
            Garth&apos;s Hyper-literal Translation (GHT) · Wiebe Family Archive (wiebefamily.org) · Public Domain
          </p>

          {/* Tier 1: Book Title & Summary + Compact 4-Mode View Switcher */}
          <div className="border-b border-[var(--color-hairline)] pb-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-ink-muted)]">
                  <span className="font-mono tabular-nums">
                    {normQuery && !parsedRefQuery
                      ? searchingAllNt
                        ? 'Searching all 27 books (7,956 verses)…'
                        : (() => {
                            const totalMatches = Math.max(
                              displayedVerses.length,
                              serverSearchQuery === trimmedQuery ? serverSearchTotal : 0,
                            );
                            return `All 27 Books · ${totalMatches.toLocaleString()} match(es)${
                              totalMatches > visibleVerses.length
                                ? ` (showing top ${visibleVerses.length})`
                                : ''
                            }`;
                          })()
                      : `Book ${activeBook.order} of 27 · ${activeBook.id} · ${activeBook.chapters} Chapters`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{normQuery && !parsedRefQuery ? 'Full 7,956-Verse NT + Greek Index' : activeBook.division}</span>
                  {(!normQuery || parsedRefQuery) && loadedBook && loadedBook.bookId === activeBook.id && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[var(--color-accent-text)] tabular-nums">
                        {loadedBook.verseCount.toLocaleString()} verses loaded
                      </span>
                    </>
                  )}
                  {importedBookCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[var(--color-accent-text)]">
                        {importedBookCount} USFM imported
                      </span>
                    </>
                  )}
                </div>

                <h3 className="mt-2 font-serif text-2xl font-medium tracking-tight text-[var(--color-ink)] sm:text-[1.75rem]">
                  {normQuery && !parsedRefQuery
                    ? `Search Results for "${trimmedQuery}"`
                    : typeof selectedChapter === 'number'
                      ? `${activeBook.name} — Chapter ${selectedChapter}`
                      : `${activeBook.name} — Key Interlinear Study`}
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {normQuery && !parsedRefQuery
                    ? 'Searching all 27 New Testament books across Garth’s GHT hyper-literal renderings, Regular English (WEB), Koine Greek, and Strong’s numbers.'
                    : activeBook.summary}
                </p>
              </div>

              {/* View Mode Segmented Tabs */}
              <div className="no-print min-w-0 shrink-0">
                <div
                  role="tablist"
                  aria-label="Choose GHT display format"
                  className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-[var(--color-stone-wash)] p-1"
                >
                  {(
                    [
                      { id: 'reading', label: 'Hardcopy View' },
                      { id: 'parallel', label: 'Parallel Columns' },
                      { id: 'interlinear', label: 'Interlinear' },
                      { id: 'reverse', label: 'Reverse Interlinear' },
                    ] as const
                  ).map((mode, index) => {
                    const selected = readerMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        ref={(el) => {
                          modeTabRefs.current[index] = el;
                        }}
                        role="tab"
                        type="button"
                        tabIndex={selected ? 0 : -1}
                        aria-selected={selected}
                        onClick={() => setReaderMode(mode.id)}
                        onKeyDown={(e) => handleModeKeyDown(e, index)}
                        className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                          selected
                            ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tier 2: Full-Width Reading Controls & Export Toolbar */}
            <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--color-hairline)]/75 pt-4">
              {/* Left Group: Notation Style + Font Size + Regular English Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="GHT notation display style"
                  className="inline-flex flex-wrap items-center gap-0.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] p-0.5"
                >
                  {(
                    [
                      { id: 'readable', label: 'Readable Study' },
                      { id: 'highlights', label: 'Grammar Highlights' },
                      { id: 'raw', label: 'Raw GHT' },
                    ] as const
                  ).map((opt) => {
                    const active = notationMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setNotationMode(opt.id);
                          if (opt.id === 'raw') setActiveGrammarTip(null);
                        }}
                        className={`min-h-[30px] rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[var(--color-accent-bg)] text-white'
                            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* GHT Reading Text Size (Small / Medium / Large) */}
                <div
                  role="group"
                  aria-label="GHT reading text size"
                  className="inline-flex items-center gap-0.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] p-0.5"
                >
                  {(
                    [
                      { id: 'sm', label: 'A-', title: 'Small reading text' },
                      { id: 'md', label: 'A', title: 'Medium reading text' },
                      { id: 'lg', label: 'A+', title: 'Large reading text' },
                    ] as const
                  ).map((opt) => {
                    const active = textSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        title={opt.title}
                        onClick={() => setTextSize(opt.id)}
                        className={`min-h-[30px] min-w-[30px] rounded px-2 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[var(--color-accent-bg)] text-white'
                            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {readerMode !== 'parallel' && (
                  <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-2 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={showRegularEnglish}
                      onChange={(e) => setShowRegularEnglish(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--color-accent-bg)]"
                    />
                    <span>Regular English (WEB)</span>
                  </label>
                )}
              </div>

              {/* Right Group: Audio, Print, Unicode PDF Downloads & Shortcuts */}
              <div className="flex flex-wrap items-center gap-2">
                {displayedVerses.length > 0 && (
                  <>
                    {readAloud.supported && (
                      <button
                        type="button"
                        disabled={loadingBook || searchingAllNt}
                        onClick={() => readAloud.togglePlayPause(ghtSpeechSegments)}
                        aria-pressed={readAloud.status !== 'idle'}
                        title="Listen to this chapter read aloud offline"
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 ${
                          readAloud.status !== 'idle'
                            ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)] text-[var(--color-accent-text)]'
                            : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)]'
                        }`}
                      >
                        {readAloud.status === 'playing' ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {readAloud.status === 'playing'
                            ? 'Pause'
                            : readAloud.status === 'paused'
                              ? 'Resume'
                              : 'Listen'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePrintChapter}
                      title="Print this chapter cleanly without page navigation"
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Print Chapter</span>
                    </button>

                    <button
                      type="button"
                      disabled={exportingPdf !== null || loadingBook || searchingAllNt}
                      onClick={() => void handleExportPdf('hardcopy')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {exportingPdf === 'hardcopy' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Chapter PDF</span>
                    </button>

                    <button
                      type="button"
                      disabled={exportingPdf !== null || loadingBook || searchingAllNt}
                      onClick={() => void handleExportPdf('reverse')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {exportingPdf === 'reverse' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Study Sheet PDF</span>
                    </button>
                  </>
                )}

                {onOpenShortcuts && (
                  <button
                    type="button"
                    onClick={onOpenShortcuts}
                    aria-label="Open keyboard shortcuts guide"
                    title="Keyboard shortcuts (?)"
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-ink)] whitespace-nowrap shrink-0"
                  >
                    <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-mono">?</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Offline Read Aloud Control Bar (visible when listening to GHT chapter) */}
          {readAloud.supported && readAloud.status !== 'idle' && (
            <div
              role="region"
              aria-label="GHT chapter audio playback controls"
              className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-accent-text)]/40 bg-[var(--color-stone-wash)]/75 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Volume2 className="h-4 w-4 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />
                <span className="truncate text-xs font-medium text-[var(--color-ink)]">
                  {readAloud.status === 'playing' ? 'Reading' : 'Paused'}:{' '}
                  <span className="font-mono text-[var(--color-accent-text)]">
                    {readAloud.currentLabel || activeBook.name}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums shrink-0">
                  ({readAloud.currentSegmentIdx + 1} of {readAloud.totalSegments})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={readAloud.currentSegmentIdx <= 0}
                  onClick={() => readAloud.skipSegment(-1)}
                  aria-label="Previous verse"
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)] disabled:opacity-40"
                >
                  <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => readAloud.togglePlayPause(ghtSpeechSegments)}
                  aria-label={readAloud.status === 'playing' ? 'Pause chapter reading' : 'Resume chapter reading'}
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
                  aria-label="Next verse"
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

          {/* Quiet Interactive Study Guide Strip */}
          {notationMode !== 'raw' && (
            <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-xs text-[var(--color-ink-muted)]">
              <span>
                Click or hover any word below to inspect alternate Greek meanings &amp; grammar notes.
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {(
                  [
                    {
                      kind: 'dual-gloss' as const,
                      visual: (
                        <span className="border-b border-dotted border-[var(--color-accent-text)]/65 text-[var(--color-ink)]">
                          Extra nuances
                        </span>
                      ),
                    },
                    {
                      kind: 'implied' as const,
                      visual: <em className="italic text-[var(--color-ink)]/80">Implied word</em>,
                    },
                    ...(notationMode === 'highlights'
                      ? [
                          {
                            kind: 'genitive' as const,
                            visual: (
                              <span className="rounded-xs border-b border-amber-500/50 bg-amber-500/[0.09] px-1 text-[var(--color-ink)] dark:bg-amber-400/[0.12]">
                                Source (of)
                              </span>
                            ),
                          },
                          {
                            kind: 'dative' as const,
                            visual: (
                              <span className="rounded-xs border-b border-teal-500/50 bg-teal-500/[0.09] px-1 text-[var(--color-ink)] dark:bg-teal-400/[0.12]">
                                Recipient (to/in)
                              </span>
                            ),
                          },
                          {
                            kind: 'compound' as const,
                            visual: (
                              <span className="rounded-xs bg-[var(--color-stone-wash)] px-1 text-[var(--color-ink)]">
                                1 Greek word
                              </span>
                            ),
                          },
                        ]
                      : []),
                  ] as const
                ).map((item) => {
                  const meta = GHT_GRAMMAR_LEGEND[item.kind];
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => {
                        setSelectedToken(null);
                        setActiveGrammarTip((prev) =>
                          prev?.kind === item.kind && prev.rawSample === meta.sample
                            ? null
                            : {
                                kind: item.kind,
                                title: meta.title,
                                plainSummary: meta.plainSummary,
                                rawSample: meta.sample,
                              },
                        );
                      }}
                      className="rounded px-1 py-0.5 transition-colors hover:bg-[var(--color-stone-wash)]"
                    >
                      {item.visual}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full 260-Chapter Selector Strip */}
          {(!normQuery || parsedRefQuery) && (
            <div
              ref={chapterStripRef}
              className="no-print mt-5 flex flex-col gap-3 border-b border-[var(--color-hairline)] pb-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--color-accent-text)]" aria-hidden="true" />
                  <span className="font-mono">
                    {activeBook.name} Chapters (1–{activeBook.chapters})
                  </span>
                </div>

                {typeof selectedChapter === 'number' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyShareLink(
                          activeBook.id,
                          selectedChapter,
                          undefined,
                          chapterShareKey,
                        )
                      }
                      aria-label={`Copy shareable link to ${activeBook.name} chapter ${selectedChapter}`}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] whitespace-nowrap"
                    >
                      {copiedLinkId === chapterShareKey ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                          <span>Share Chapter</span>
                        </>
                      )}
                    </button>
                    {activeBook.chapters > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={selectedChapter <= 1}
                          onClick={() => handlePrevChapter()}
                          title="Previous chapter (keyboard: [)"
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Prev</span>
                        </button>
                        <button
                          type="button"
                          disabled={selectedChapter >= activeBook.chapters}
                          onClick={() => handleNextChapter()}
                          title="Next chapter (keyboard: ])"
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40"
                        >
                          <span>Next</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Select chapter in ${activeBook.name}`}>
                {(bookKeyVerseCount > 0 || activeBookImportedCount > 0) && (
                  <button
                    type="button"
                    aria-pressed={selectedChapter === 'key'}
                    onClick={() => {
                      setSelectedChapter('key');
                      setSearchQuery('');
                      setSelectedToken(null);
                      setActiveGrammarTip(null);
                    }}
                    className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selectedChapter === 'key'
                        ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] text-white'
                        : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-accent-text)] hover:border-[var(--color-accent-text)]'
                    }`}
                  >
                    {bookKeyVerseCount === 0 && activeBookImportedCount > 0
                      ? `Imported USFM (${activeBookImportedCount})`
                      : `Greek Interlinear (${bookKeyVerseCount + activeBookImportedCount})`}
                  </button>
                )}

                {chapterNumbers.map((ch) => {
                  const isActive = selectedChapter === ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setSelectedChapter(ch);
                        setSearchQuery('');
                        setSelectedToken(null);
                        setActiveGrammarTip(null);
                      }}
                      className={`min-h-[32px] min-w-[34px] rounded-md border px-2 py-1 font-mono text-xs tabular-nums transition-colors ${
                        isActive
                          ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] font-semibold text-white'
                          : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Book & Greek Loading / Error Status */}
          {(loadingBook || loadingGreek) && (
            <div className="no-print mt-5 flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
              <span>
                {loadingBook
                  ? `Loading all ${activeBook.chapters} chapter(s) of ${activeBook.name}…`
                  : `Loading Byzantine Koine Greek + Strong's morphology for ${activeBook.name}…`}
              </span>
            </div>
          )}

          {bookLoadError && (
            <div
              role="alert"
              className="no-print mt-5 flex items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>{bookLoadError}</span>
              <button
                type="button"
                onClick={() => setBookLoadError('')}
                aria-label="Dismiss message"
                className="shrink-0 rounded p-0.5 hover:opacity-75"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Full-Chapter Word-by-Word Tile Controls when viewing a full chapter in Interlinear / Reverse mode */}
          {(readerMode === 'interlinear' || readerMode === 'reverse') && displayedVerses.length > 8 && (
            <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-xs text-[var(--color-ink-muted)]">
              <span>
                Click any Greek word directly in a verse for instant Strong&apos;s &amp; grammar parsing, or expand word-by-word tiles below.
              </span>
              <button
                type="button"
                aria-pressed={expandAllChapterTiles}
                onClick={() => setExpandAllChapterTiles((prev) => !prev)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  expandAllChapterTiles
                    ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] text-white'
                    : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                }`}
              >
                {expandAllChapterTiles ? 'Collapse Chapter Word Tiles' : 'Expand All Chapter Word Tiles'}
              </button>
            </div>
          )}

          {/* Direct Strong's Number Lexicon Match Card */}
          {strongsDirectMatch && (
            <div
              role="region"
              aria-label={`Strong's ${strongsDirectMatch.code} lexicon match`}
              className="mt-5 rounded-lg border border-[var(--color-accent-text)]/40 bg-[var(--color-stone-wash)]/70 p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--color-accent-text)]">
                    Strong&apos;s {strongsDirectMatch.code} ({strongsDirectMatch.language})
                  </span>
                  <span aria-hidden="true" className="text-[var(--color-ink-muted)]">·</span>
                  <span
                    lang={strongsDirectMatch.language === 'Hebrew' ? 'he' : 'el'}
                    className="font-serif text-xl font-medium text-[var(--color-ink)]"
                  >
                    {strongsDirectMatch.original}
                  </span>
                  <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                    ({strongsDirectMatch.transliteration})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {onOpenConcordance && /^G\d{1,4}$/i.test(strongsDirectMatch.code) && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenConcordance(strongsDirectMatch.code, strongsDirectMatch.original)
                      }
                      className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Full Concordance</span>
                    </button>
                  )}
                  <a
                    href={getStrongsExternalUrl(strongsDirectMatch.code)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>BibleHub Lexicon</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <p className="text-[var(--color-ink)]">
                  <span className="font-semibold text-[var(--color-accent-text)]">GHT Literal Gloss: </span>
                  {strongsDirectMatch.ghtGloss}
                </p>
                <p className="text-[var(--color-ink)]">
                  <span className="font-semibold text-[var(--color-ink-muted)]">Regular English (KJV/ESV/NASB): </span>
                  {strongsDirectMatch.englishTranslations}
                </p>
              </div>
              <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                {strongsDirectMatch.definition}
              </p>
            </div>
          )}

          {/* Verses Output + Widescreen Sticky Greek & Study Inspector Rail */}
          <div className="min-[1440px]:grid min-[1440px]:grid-cols-12 min-[1440px]:items-start min-[1440px]:gap-7 print:block">
            <div className="min-w-0 min-[1440px]:col-span-9 print:w-full">
          {displayedVerses.length === 0 ? (
            loadingBook ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--color-accent-text)]" aria-hidden="true" />
                <p className="font-serif text-base text-[var(--color-ink)]">
                  Loading {activeBook.name}…
                </p>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="font-serif text-lg text-[var(--color-ink)]">
                  {searchingAllNt
                    ? `Searching all 7,956 New Testament verses for "${trimmedQuery}"…`
                    : strongsDirectMatch
                      ? `Strong's ${strongsDirectMatch.code} (${strongsDirectMatch.original}) matched in the lexicon above.`
                      : trimmedQuery
                        ? `No New Testament verses matched "${trimmedQuery}".`
                        : `Select a chapter of ${activeBook.name} above to read all verses.`}
                </p>
                {trimmedQuery && (
                  <p className="mx-auto mt-2 max-w-md text-xs text-[var(--color-ink-muted)]">
                    Tip: Try jumping to a reference like &ldquo;John 3:16&rdquo; or &ldquo;Rom 8:28&rdquo;, or search &ldquo;{trimmedQuery}&rdquo; in Section 02 below across all 101 essays.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    if (selectedChapter === 'key' && bookKeyVerseCount === 0) {
                      setSelectedChapter(1);
                    }
                  }}
                  className="mt-4 inline-flex min-h-[38px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]"
                >
                  {trimmedQuery ? 'Clear Search' : `Open ${activeBook.name} Chapter 1`}
                </button>
              </div>
            )
          ) : readerMode === 'parallel' ? (
            <div className="mt-6">
              {/* Parallel Two-Column Editorial Spread Header */}
              <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-hairline)] pb-3 text-xs text-[var(--color-ink-muted)]">
                <span>
                  Click any verse number to select passages (Shift+Click for a range like{' '}
                  <span className="font-mono text-[var(--color-ink)]">v. 8–10</span>).
                </span>
                {selectedVerseIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVerseIds(new Set());
                      setLastSelectedVerseId(null);
                    }}
                    className="font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                  >
                    Clear selection ({selectedVerseIds.size})
                  </button>
                )}
              </div>

              <div className="hidden border-b border-[var(--color-hairline)] bg-[var(--color-paper)]/70 py-2.5 md:grid md:grid-cols-2 md:gap-8 print:grid print:grid-cols-2 print:gap-6 print:bg-transparent">
                <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                  GHT Hyper-literal Translation
                </p>
                <p className="border-l border-[var(--color-hairline)] pl-6 font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                  Regular English (World English Bible)
                </p>
              </div>

              <div className="divide-y divide-[var(--color-hairline)]/80">
                {visibleVerses.map((verse) => {
                  const isSaved = savedVerseIdSet.has(verse.id);
                  const isSelected = selectedVerseIds.has(verse.id);
                  const verseEssays =
                    chapterCrossRefs[`${verse.bookId}:${verse.chapter}`]?.[String(verse.verse)] ?? [];
                  const isCrossRefOpen = expandedCrossRefVerseIds.has(verse.id);

                  return (
                    <article
                      key={verse.id}
                      className={`group transition-colors ${
                        isSelected ? 'bg-[var(--color-stone-wash)]/75' : ''
                      }`}
                    >
                      <div className="grid grid-cols-1 gap-3 px-2 py-3.5 md:grid-cols-2 md:gap-8 print:grid-cols-2 print:gap-6 print:px-0">
                        {/* Left Column: Verse Number + GHT Hyper-literal */}
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`${isSelected ? 'Deselect' : 'Select'} ${verse.reference} (Shift+Click for range)`}
                            title="Click to select verse; Shift+Click to select a verse range"
                            onClick={(e) => handleToggleSelectVerse(verse, e.shiftKey)}
                            className={`mt-1 inline-flex min-h-[26px] min-w-[28px] shrink-0 items-center justify-center rounded border px-1.5 font-mono text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] print:min-h-0 print:min-w-[20px] print:border-0 print:bg-transparent print:p-0 print:font-semibold print:text-black ${
                              isSelected
                                ? 'border-[var(--color-accent-bg)] bg-[var(--color-accent-bg)] font-semibold text-white'
                                : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink-muted)] hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)]'
                            }`}
                          >
                            {normQuery && !parsedRefQuery
                              ? `${verse.bookId} ${verse.chapter}:${verse.verse}`
                              : selectedChapter === 'key'
                                ? `${verse.chapter}:${verse.verse}`
                                : verse.verse}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p className={`font-serif ${parallelPrimaryTextClass} text-[var(--color-ink)]`}>
                              <GhtFormattedText
                                text={verse.ghtRendering}
                                mode={notationMode}
                                onSelectTip={notationMode !== 'raw' ? handleSelectGrammarTip : undefined}
                              />
                            </p>
                          </div>
                        </div>

                        {/* Right Column: Regular English (WEB) + Quiet Row Controls */}
                        <div className="flex flex-col justify-between gap-2 pl-10 md:border-l md:border-[var(--color-hairline)] md:pl-6 print:border-l print:border-zinc-300 print:pl-5">
                          <p className={`font-serif ${parallelSecondaryTextClass} text-[var(--color-ink-muted)]`}>
                            {verse.standardEnglish || '—'}
                          </p>

                          <div className="no-print flex flex-wrap items-center justify-end gap-2 opacity-90 sm:opacity-65 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            {onOpenEssay && verseEssays.length > 0 && (
                              <button
                                type="button"
                                onClick={() => toggleVerseCrossRefs(verse.id)}
                                aria-expanded={isCrossRefOpen}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
                              >
                                <FileText className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {verseEssays.length} {verseEssays.length === 1 ? 'Essay' : 'Essays'}
                                </span>
                              </button>
                            )}
                            {normQuery && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDivision('All');
                                  setSelectedBookId(verse.bookId);
                                  setSelectedChapter(verse.chapter);
                                  setSearchQuery('');
                                  setSelectedToken(null);
                                  setActiveGrammarTip(null);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
                              >
                                <BookOpen className="h-3 w-3" aria-hidden="true" />
                                <span>Chapter</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onToggleVerseBookmark(verse)}
                              aria-pressed={isSaved}
                              className={`inline-flex items-center gap-1 text-[11px] font-medium hover:underline underline-offset-4 whitespace-nowrap ${
                                isSaved ? 'text-[var(--color-accent-text)]' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                              }`}
                            >
                              <Bookmark
                                className="h-3 w-3"
                                fill={isSaved ? 'currentColor' : 'none'}
                                aria-hidden="true"
                              />
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopyVerse(verse)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                            >
                              {copiedVerseId === verse.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyShareLink(
                                  verse.bookId,
                                  verse.chapter,
                                  verse.verse,
                                  verse.id,
                                )
                              }
                              aria-label={`Copy shareable link to ${verse.reference}`}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                            >
                              {copiedLinkId === verse.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                  <span>Linked</span>
                                </>
                              ) : (
                                <>
                                  <Link2 className="h-3 w-3" aria-hidden="true" />
                                  <span>Link</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {onOpenEssay && isCrossRefOpen && verseEssays.length > 0 && (
                        <div className="no-print mx-2 mb-3 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-paper)] p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                              Garth&apos;s Archive Essays Citing {verse.reference} ({verseEssays.length})
                            </p>
                            <button
                              type="button"
                              onClick={() => toggleVerseCrossRefs(verse.id)}
                              aria-label={`Hide essays citing ${verse.reference}`}
                              className="rounded p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <ul className="mt-2 divide-y divide-[var(--color-hairline)]/70">
                            {verseEssays.map((essayRef) => (
                              <li
                                key={`${verse.id}-pxref-${essayRef.id}`}
                                className="flex flex-col gap-2 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                              >
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onOpenEssay(essayRef.id, essayRef.query)}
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
                                  onClick={() => onOpenEssay(essayRef.id, essayRef.query)}
                                  className="inline-flex min-h-[28px] shrink-0 items-center gap-1 self-start rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
                                >
                                  <FileText className="h-3 w-3" aria-hidden="true" />
                                  <span>Read Essay</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Bottom Chapter Navigation Bar (Parallel Mode) */}
              {typeof selectedChapter === 'number' && !normQuery && activeBook.chapters > 1 && (
                <div className="no-print flex items-center justify-between border-t border-[var(--color-hairline)] pt-6">
                  <button
                    type="button"
                    disabled={selectedChapter <= 1}
                    onClick={() => handlePrevChapter(true)}
                    title="Previous chapter (keyboard: [)"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {selectedChapter > 1
                        ? `${activeBook.shortName} ${selectedChapter - 1}`
                        : 'Start of Book'}
                    </span>
                  </button>

                  <span className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                    Chapter {selectedChapter} of {activeBook.chapters}
                  </span>

                  <button
                    type="button"
                    disabled={selectedChapter >= activeBook.chapters}
                    onClick={() => handleNextChapter(true)}
                    title="Next chapter (keyboard: ])"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40"
                  >
                    <span>
                      {selectedChapter < activeBook.chapters
                        ? `${activeBook.shortName} ${selectedChapter + 1}`
                        : 'End of Book'}
                    </span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 divide-y divide-[var(--color-hairline)]">
              {visibleVerses.map((verse) => {
                const isSaved = savedVerseIdSet.has(verse.id);
                const isSelected = selectedVerseIds.has(verse.id);
                const hasInterlinear = Boolean(verse.greek || verse.tokens.length > 0);
                const useSimpleSplitView = readerMode === 'reading' || !hasInterlinear;
                const isCuratedVerse = BUILTIN_BY_CV.has(`${verse.bookId}:${verse.chapter}:${verse.verse}`);
                const showTilesByDefault = displayedVerses.length <= 8;
                const tilesVisible =
                  showTilesByDefault || expandAllChapterTiles || expandedTileVerseIds.has(verse.id);
                const verseEssays =
                  chapterCrossRefs[`${verse.bookId}:${verse.chapter}`]?.[String(verse.verse)] ?? [];
                const isCrossRefOpen = expandedCrossRefVerseIds.has(verse.id);

                const renderClickableGreekLine = () => {
                  if (verse.tokens.length === 0) return verse.greek;
                  return (
                    <span className="inline">
                      {verse.tokens.map((tok, idx) => {
                        const isInspected =
                          selectedToken?.verseRef === verse.reference &&
                          selectedToken?.tokenIndex === idx;
                        return (
                          <span key={`${verse.id}-gw-${idx}`}>
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectToken({
                                  verseRef: verse.reference,
                                  tokenIndex: idx,
                                  token: tok,
                                })
                              }
                              title={`${tok.strongs} · ${tok.transliteration} — ${tok.english} (${tok.parsing})`}
                              className={`inline rounded-xs px-0.5 transition-colors hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-accent-text)] ${
                                isInspected
                                  ? 'bg-[var(--color-accent-bg)] text-white hover:bg-[var(--color-accent-bg)] hover:text-white'
                                  : ''
                              }`}
                            >
                              {tok.greek}
                            </button>
                            {idx < verse.tokens.length - 1 ? ' ' : ''}
                          </span>
                        );
                      })}
                    </span>
                  );
                };

                return (
                  <article
                    key={verse.id}
                    className={`py-5 first:pt-1 last:pb-1 transition-colors ${
                      isSelected ? 'rounded-lg bg-[var(--color-stone-wash)]/55 px-3 -mx-3' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`${isSelected ? 'Deselect' : 'Select'} ${verse.reference} for multi-verse copy or export (Shift+Click for range)`}
                          title="Select verse for passage copy/export (Shift+Click for range)"
                          onClick={(e) => handleToggleSelectVerse(verse, e.shiftKey)}
                          className={`no-print inline-flex h-6 w-6 items-center justify-center rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                            isSelected
                              ? 'text-[var(--color-accent-text)]'
                              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <span className="font-serif text-base font-medium text-[var(--color-ink)]">
                          {verse.reference}
                        </span>
                        {verse.topic && !verse.topic.endsWith(`Chapter ${verse.chapter}`) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{verse.topic}</span>
                          </>
                        )}
                        {hasInterlinear && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] text-[var(--color-accent-text)]">
                              {isCuratedVerse ? 'Featured GHT + Koine Greek' : 'Byzantine Greek + Strong’s'}
                            </span>
                          </>
                        )}
                        {verse.isImported && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[var(--color-accent-text)]">USFM Imported</span>
                          </>
                        )}
                      </div>

                      <div className="no-print flex flex-wrap items-center gap-2">
                        {onOpenEssay && verseEssays.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleVerseCrossRefs(verse.id)}
                            aria-expanded={isCrossRefOpen}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                              isCrossRefOpen
                                ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)] text-[var(--color-accent-text)]'
                                : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-accent-text)] hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)]'
                            }`}
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {verseEssays.length} {verseEssays.length === 1 ? 'Essay' : 'Essays'}
                            </span>
                          </button>
                        )}
                        {normQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDivision('All');
                              setSelectedBookId(verse.bookId);
                              setSelectedChapter(verse.chapter);
                              setSearchQuery('');
                              setSelectedToken(null);
                              setActiveGrammarTip(null);
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open Chapter</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleVerseBookmark(verse)}
                          aria-pressed={isSaved}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                            isSaved
                              ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)] text-[var(--color-accent-text)]'
                              : 'border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:border-[var(--color-accent-text)]'
                          }`}
                        >
                          <Bookmark
                            className="h-3.5 w-3.5"
                            fill={isSaved ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                          <span>{isSaved ? 'Saved' : 'Save Verse'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopyVerse(verse)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0"
                        >
                          {copiedVerseId === verse.id ? (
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
                          onClick={() =>
                            void handleCopyShareLink(
                              verse.bookId,
                              verse.chapter,
                              verse.verse,
                              verse.id,
                            )
                          }
                          aria-label={`Copy shareable link to ${verse.reference}`}
                          title={`Copy direct link to ${verse.reference}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0"
                        >
                          {copiedLinkId === verse.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              <span>Linked</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                              <span className="hidden sm:inline">Link</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Side-by-Side Hardcopy GHT + Regular English (WEB) */}
                    {useSimpleSplitView && (
                      <div className="mt-3 space-y-2.5">
                        <div className={showRegularEnglish && verse.standardEnglish ? 'grid grid-cols-1 gap-5 lg:grid-cols-2' : ''}>
                          <div>
                            <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                              GHT Hyper-literal Translation
                            </p>
                            <p className={`mt-1.5 max-w-prose font-serif ${primaryVerseTextClass} text-[var(--color-ink)]`}>
                              <GhtFormattedText
                                text={verse.ghtRendering}
                                mode={notationMode}
                                onSelectTip={notationMode !== 'raw' ? handleSelectGrammarTip : undefined}
                              />
                            </p>
                          </div>

                          {showRegularEnglish && verse.standardEnglish && (
                            <div className="lg:border-l lg:border-[var(--color-hairline)] lg:pl-5">
                              <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                                Regular English (World English Bible)
                              </p>
                              <p className={`mt-1.5 max-w-prose font-serif ${secondaryVerseTextClass} text-[var(--color-ink-muted)]`}>
                                {verse.standardEnglish}
                              </p>
                            </div>
                          )}
                        </div>
                        {verse.conventionalNote && (
                          <p className="max-w-prose text-sm leading-relaxed text-[var(--color-ink-muted)]">
                            {verse.conventionalNote}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Full Interlinear / Reverse-Interlinear Mode (all 27 books / 7,949 Byzantine Greek verses) */}
                    {!useSimpleSplitView && (
                      <div className="mt-4 space-y-4">
                        <div
                          className={`grid grid-cols-1 gap-5 ${
                            showRegularEnglish && verse.standardEnglish
                              ? 'lg:grid-cols-3'
                              : 'lg:grid-cols-2'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                              {readerMode === 'interlinear'
                                ? 'Koine Greek Text (click any word)'
                                : 'GHT Hyper-literal English'}
                            </p>
                            <p
                              lang={readerMode === 'interlinear' ? 'el' : 'en'}
                              className={`mt-1.5 font-serif ${primaryVerseTextClass} text-[var(--color-ink)]`}
                            >
                              {readerMode === 'interlinear' ? (
                                renderClickableGreekLine()
                              ) : (
                                <>
                                  &ldquo;
                                  <GhtFormattedText
                                    text={verse.ghtRendering}
                                    mode={notationMode}
                                    onSelectTip={notationMode !== 'raw' ? handleSelectGrammarTip : undefined}
                                  />
                                  &rdquo;
                                </>
                              )}
                            </p>
                          </div>

                          {showRegularEnglish && verse.standardEnglish && (
                            <div className="min-w-0 lg:border-l lg:border-[var(--color-hairline)] lg:pl-5">
                              <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                                Regular English (WEB / KJV)
                              </p>
                              <p className={`mt-1.5 font-serif ${secondaryVerseTextClass} text-[var(--color-ink-muted)]`}>
                                &ldquo;{verse.standardEnglish}&rdquo;
                              </p>
                            </div>
                          )}

                          <div className="min-w-0 lg:border-l lg:border-[var(--color-hairline)] lg:pl-5">
                            <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                              {readerMode === 'interlinear'
                                ? 'GHT Hyper-literal English'
                                : 'Koine Greek (click any word) & Transliteration'}
                            </p>
                            <p
                              lang={readerMode === 'interlinear' ? 'en' : 'el'}
                              className={`mt-1.5 font-serif ${companionColumnTextClass} text-[var(--color-ink)]`}
                            >
                              {readerMode === 'interlinear' ? (
                                <>
                                  &ldquo;
                                  <GhtFormattedText
                                    text={verse.ghtRendering}
                                    mode={notationMode}
                                    onSelectTip={notationMode !== 'raw' ? handleSelectGrammarTip : undefined}
                                  />
                                  &rdquo;
                                </>
                              ) : (
                                renderClickableGreekLine()
                              )}
                            </p>
                            {readerMode === 'reverse' && verse.transliteration && (
                              <p className="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">
                                {verse.transliteration}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Numbered Strong's ↔ Greek ↔ GHT ↔ Regular English Alignment Tiles */}
                        {verse.tokens.length > 0 && (
                          <div>
                            {!showTilesByDefault && !expandAllChapterTiles && (
                              <button
                                type="button"
                                aria-expanded={tilesVisible}
                                onClick={() =>
                                  setExpandedTileVerseIds((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(verse.id)) next.delete(verse.id);
                                    else next.add(verse.id);
                                    return next;
                                  })
                                }
                                className="no-print inline-flex items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)]"
                              >
                                <span>
                                  {tilesVisible
                                    ? `Hide Word-by-Word Tiles (${verse.tokens.length} Greek words)`
                                    : `Show Word-by-Word Greek + Strong's Tiles (${verse.tokens.length} words)`}
                                </span>
                              </button>
                            )}

                            {tilesVisible && (
                              <>
                                {(showTilesByDefault || expandAllChapterTiles) && (
                                  <p className="text-xs text-[var(--color-ink-muted)]">
                                    Word-by-word Strong&apos;s &amp; Robinson grammar — select any tile to inspect or search all NT occurrences:
                                  </p>
                                )}
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                  {verse.tokens.map((token, idx) => {
                                    const isInspected =
                                      selectedToken?.verseRef === verse.reference &&
                                      selectedToken?.tokenIndex === idx;
                                    const lex = lookupStrongsCode(token.strongs);
                                    const regEng =
                                      token.standardEnglish ||
                                      (lex ? lex.englishTranslations.split(',').slice(0, 2).join(', ') : '');

                                    return (
                                      <button
                                        key={`${verse.id}-tok-${idx}`}
                                        type="button"
                                        onClick={() =>
                                          handleSelectToken({
                                            verseRef: verse.reference,
                                            tokenIndex: idx,
                                            token,
                                          })
                                        }
                                        className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                                          isInspected
                                            ? 'border-[var(--color-accent-text)] bg-[var(--color-stone-wash)]'
                                            : token.variant
                                              ? 'border-amber-400/70 bg-amber-50/40 hover:border-amber-500 dark:border-amber-700 dark:bg-amber-950/30'
                                              : 'border-[var(--color-hairline)] bg-[var(--color-paper)] hover:border-[var(--color-accent-text)]'
                                        }`}
                                      >
                                        <span className="font-mono text-[11px] font-semibold text-[var(--color-accent-text)] tabular-nums">
                                          #{idx + 1} · {token.strongs}
                                        </span>

                                        {readerMode === 'reverse' ? (
                                          <>
                                            <span className="mt-0.5 text-sm font-medium text-[var(--color-ink)]">
                                              {token.english}
                                            </span>
                                            <span lang="el" className="font-serif text-xs text-[var(--color-ink-muted)]">
                                              {token.greek} ({token.transliteration})
                                            </span>
                                          </>
                                        ) : (
                                          <>
                                            <span lang="el" className="mt-0.5 font-serif text-sm font-medium text-[var(--color-ink)]">
                                              {token.greek}
                                            </span>
                                            <span className="text-xs text-[var(--color-ink-muted)]">
                                              {token.english}
                                            </span>
                                          </>
                                        )}

                                        {regEng && (
                                          <span className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                            Reg: {regEng}
                                          </span>
                                        )}

                                        <span className="mt-0.5 font-mono text-[10px] text-[var(--color-ink-muted)]/80">
                                          {token.parsing}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        {verse.conventionalNote && (
                          <p className="max-w-prose text-xs leading-relaxed text-[var(--color-ink-muted)]">
                            {verse.conventionalNote}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Bi-Directional Cross-Reference Panel: Garth's Essays Citing This Verse */}
                    {onOpenEssay && isCrossRefOpen && verseEssays.length > 0 && (
                      <div className="no-print mt-4 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-paper)] p-3.5">
                        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-hairline)] pb-2">
                          <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                            Garth&apos;s Essays Citing {verse.reference} ({verseEssays.length})
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleVerseCrossRefs(verse.id)}
                            aria-label={`Hide essays citing ${verse.reference}`}
                            className="rounded p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <ul className="mt-2.5 divide-y divide-[var(--color-hairline)]/70">
                          {verseEssays.map((essayRef) => (
                            <li
                              key={`${verse.id}-xref-${essayRef.id}`}
                              className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                            >
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenEssay(essayRef.id, essayRef.query)}
                                  className="text-left font-serif text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent-text)]"
                                >
                                  {essayRef.title}
                                </button>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                                  &ldquo;{essayRef.snippet}&rdquo;
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenEssay(essayRef.id, essayRef.query)}
                                className="inline-flex min-h-[30px] items-center gap-1 self-start rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0"
                              >
                                <FileText className="h-3 w-3" aria-hidden="true" />
                                <span>Read Essay</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Bottom Chapter Navigation Bar */}
              {typeof selectedChapter === 'number' && !normQuery && activeBook.chapters > 1 && (
                <div className="no-print flex items-center justify-between pt-6">
                  <button
                    type="button"
                    disabled={selectedChapter <= 1}
                    onClick={() => handlePrevChapter(true)}
                    title="Previous chapter (keyboard: [)"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {selectedChapter > 1
                        ? `${activeBook.shortName} ${selectedChapter - 1}`
                        : 'Start of Book'}
                    </span>
                  </button>

                  <span className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                    Chapter {selectedChapter} of {activeBook.chapters}
                  </span>

                  <button
                    type="button"
                    disabled={selectedChapter >= activeBook.chapters}
                    onClick={() => handleNextChapter(true)}
                    title="Next chapter (keyboard: ])"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] disabled:opacity-40"
                  >
                    <span>
                      {selectedChapter < activeBook.chapters
                        ? `${activeBook.shortName} ${selectedChapter + 1}`
                        : 'End of Book'}
                    </span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}
            </div>

            {/* Widescreen Persistent Docked Greek, Grammar & Chapter Study Inspector Rail (>= 1440px) */}
            <aside
              aria-label="Greek lexicon and chapter study inspector"
              className={`no-print hidden min-[1440px]:col-span-3 min-[1440px]:mt-6 min-[1440px]:block min-[1440px]:sticky transition-[top] duration-150 ${
                isStickyChapterBarVisible ? 'min-[1440px]:top-[7.25rem]' : 'min-[1440px]:top-20'
              }`}
            >
              <div
                ref={railScrollRef}
                className={`${
                  isStickyChapterBarVisible
                    ? 'max-h-[calc(100vh-8.75rem)]'
                    : 'max-h-[calc(100vh-6.25rem)]'
                } space-y-4 overflow-y-auto rounded-xl border border-[var(--color-hairline)] bg-[var(--color-paper)] p-4`}
              >
                {selectedToken ? (
                  <div className="space-y-3" aria-live="polite">
                    <div className="flex items-start justify-between gap-2 border-b border-[var(--color-hairline)] pb-2.5">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)] tabular-nums">
                          {selectedToken.verseRef} · Word #{selectedToken.tokenIndex + 1}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                          Strong&apos;s {selectedToken.token.strongs} · {selectedToken.token.parsing}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedToken(null)}
                        aria-label="Close word inspector"
                        className="rounded-md p-1 text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)] shrink-0"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div>
                      <p className="font-serif text-xl font-medium text-[var(--color-ink)]">
                        <span lang="el">{selectedToken.token.greek}</span>
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[var(--color-ink-muted)]">
                        {selectedToken.token.transliteration}
                        {inspectedLexicon && inspectedLexicon.original !== selectedToken.token.greek && (
                          <span lang="el" className="ml-1.5 font-serif text-[var(--color-ink)]">
                            · lemma: {inspectedLexicon.original}
                          </span>
                        )}
                      </p>
                      <p className="mt-2 text-xs text-[var(--color-ink)]">
                        <span className="font-semibold text-[var(--color-accent-text)]">GHT Gloss: </span>
                        &ldquo;{selectedToken.token.english}&rdquo;
                      </p>
                      {(selectedToken.token.standardEnglish || inspectedLexicon?.englishTranslations) && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink)]">
                          <span className="font-semibold text-[var(--color-ink-muted)]">
                            Regular English (KJV/ESV/NASB):{' '}
                          </span>
                          {selectedToken.token.standardEnglish || inspectedLexicon?.englishTranslations}
                        </p>
                      )}
                      {inspectedLexicon?.definition &&
                        inspectedLexicon.definition !== selectedToken.token.note && (
                          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                            {inspectedLexicon.definition}
                          </p>
                        )}
                      {selectedToken.token.note && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                          {selectedToken.token.note}
                        </p>
                      )}
                    </div>

                    {onOpenEssay && strongsEssays.length > 0 && (
                      <div className="space-y-1.5 border-t border-[var(--color-hairline)] pt-3">
                        <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums">
                          Garth&apos;s Essays ({strongsEssays.length})
                        </p>
                        <ul className="space-y-1.5">
                          {strongsEssays.slice(0, 5).map((essayRef) => (
                            <li key={`rail-xref-${essayRef.id}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedToken(null);
                                  onOpenEssay(essayRef.id, essayRef.query);
                                }}
                                title={essayRef.snippet}
                                className="inline-flex max-w-full items-start gap-1.5 text-left text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                              >
                                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="line-clamp-2">{essayRef.title}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 border-t border-[var(--color-hairline)] pt-3">
                      {onOpenConcordance && /^G\d{1,4}$/i.test(selectedToken.token.strongs) && (
                        <button
                          type="button"
                          onClick={() => {
                            const code = selectedToken.token.strongs;
                            const lemma = inspectedLexicon?.original || selectedToken.token.greek;
                            setSelectedToken(null);
                            onOpenConcordance(code, lemma);
                          }}
                          className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Full Concordance ({selectedToken.token.strongs})</span>
                        </button>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {/^G\d{1,4}$/i.test(selectedToken.token.strongs) && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery(selectedToken.token.strongs);
                              setSelectedToken(null);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            <Search className="h-3 w-3" aria-hidden="true" />
                            <span>Filter in Reader</span>
                          </button>
                        )}
                        <a
                          href={getStrongsExternalUrl(selectedToken.token.strongs)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          <span>BibleHub ({selectedToken.token.strongs})</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                ) : activeGrammarTip ? (
                  <div className="space-y-2.5" aria-live="polite">
                    <div className="flex items-start justify-between gap-2 border-b border-[var(--color-hairline)] pb-2.5">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                          GHT Nuance &amp; Grammar
                        </p>
                        <p className="mt-0.5 font-serif text-base font-semibold text-[var(--color-ink)]">
                          {activeGrammarTip.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveGrammarTip(null)}
                        aria-label="Close grammar insight"
                        className="rounded-md p-1 text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)] shrink-0"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                      GHT: <span className="text-[var(--color-ink)]">{activeGrammarTip.rawSample}</span>
                    </p>
                    {activeGrammarTip.alternates && activeGrammarTip.alternates.length > 0 && (
                      <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                        <span className="font-medium text-[var(--color-accent-text)]">Also translated as: </span>
                        <span className="italic">{activeGrammarTip.alternates.join(', ')}</span>
                      </p>
                    )}
                    {activeGrammarTip.suffixNote && (
                      <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                        <span className="font-medium text-[var(--color-accent-text)]">Greek ending: </span>
                        {activeGrammarTip.suffixNote}
                      </p>
                    )}
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {activeGrammarTip.plainSummary}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="border-b border-[var(--color-hairline)] pb-3">
                      <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)]">
                        Greek &amp; Study Inspector
                      </p>
                      <p className="mt-1 font-serif text-base font-medium text-[var(--color-ink)]">
                        {normQuery && !parsedRefQuery
                          ? 'Search Results Companion'
                          : typeof selectedChapter === 'number'
                            ? `${activeBook.name} · Chapter ${selectedChapter}`
                            : `${activeBook.name} · Key Study Verses`}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                        Click any Koine Greek word or underlined GHT phrase in a verse to inspect
                        Strong&apos;s definitions, Robinson parsing, and cross-referenced essays here.
                      </p>
                    </div>

                    {onOpenEssay && typeof selectedChapter === 'number' && !normQuery && (
                      <div className="space-y-2 border-b border-[var(--color-hairline)] pb-3.5">
                        <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums">
                          Garth&apos;s Essays Citing {activeBook.shortName} {selectedChapter}
                          {isChapterCrossRefsLoaded ? ` (${activeChapterEssays.length})` : ''}
                        </p>
                        {!isChapterCrossRefsLoaded ? (
                          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                            Checking essay cross-references…
                          </p>
                        ) : activeChapterEssays.length > 0 ? (
                          <ul className="space-y-2">
                            {activeChapterEssays.slice(0, 6).map((essay) => (
                              <li key={`companion-${essay.id}`} className="text-xs">
                                <button
                                  type="button"
                                  onClick={() => onOpenEssay(essay.id, essay.query)}
                                  title={essay.snippet}
                                  className="inline-flex max-w-full items-start gap-1.5 text-left font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                                >
                                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span className="line-clamp-2">{essay.title}</span>
                                </button>
                                {essay.verses.length > 0 && (
                                  <p className="mt-0.5 pl-5 font-mono text-[10px] text-[var(--color-ink-muted)] tabular-nums">
                                    v. {essay.verses.slice(0, 5).join(', ')}
                                    {essay.verses.length > 5 ? ` +${essay.verses.length - 5}` : ''}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                            No direct essay citations indexed for {activeBook.shortName} {selectedChapter}.
                            Click any Greek word to find essays discussing that Strong&apos;s root.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                        GHT Notation Key
                      </p>
                      <dl className="space-y-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                        <div>
                          <dt className="font-medium text-[var(--color-ink)]">
                            <span className="underline decoration-dotted underline-offset-4 decoration-[var(--color-accent-text)]">
                              Underlined phrase
                            </span>
                          </dt>
                          <dd className="mt-0.5">
                            Click for alternate Greek meanings and grammar notes.
                          </dd>
                        </div>
                        <div>
                          <dt className="font-serif italic text-[var(--color-ink)]">Italicized word</dt>
                          <dd className="mt-0.5">
                            Implied in English for clarity; not explicitly written in Greek.
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[11px] text-[var(--color-ink)]">[Bracketed] / Raw GHT</dt>
                          <dd className="mt-0.5">
                            Switch above to Grammar Highlights or Raw GHT for full source syntax.
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                )}

                {selectedVersesList.length > 0 && (
                  <div className="space-y-2.5 border-t border-[var(--color-hairline)] pt-3.5" aria-live="polite">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-medium text-[var(--color-accent-text)] tabular-nums">
                          Passage Selection · {selectedVersesList.length}{' '}
                          {selectedVersesList.length === 1 ? 'verse' : 'verses'}
                        </p>
                        <p className="mt-0.5 font-serif text-sm font-semibold text-[var(--color-ink)]">
                          {selectedPassageLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVerseIds(new Set());
                          setLastSelectedVerseId(null);
                        }}
                        aria-label="Clear selected verses"
                        className="rounded-md p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)] shrink-0"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopySelectedPassage('ght')}
                        className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
                      >
                        {copiedSelectionKind === 'ght' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span>Copied GHT</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                            <span>Copy GHT</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopySelectedPassage('parallel')}
                        className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
                      >
                        {copiedSelectionKind === 'parallel' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                            <span>Parallel</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={exportingPdf !== null}
                        onClick={() => void handleExportSelectedPdf()}
                        className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)] disabled:opacity-50 whitespace-nowrap"
                      >
                        {exportingPdf === 'selection' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                        )}
                        <span>Passage PDF</span>
                      </button>
                      <button
                        type="button"
                        disabled={allSelectedSaved}
                        onClick={handleSaveSelectedVerses}
                        className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                          allSelectedSaved
                            ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'bg-[var(--color-accent-bg)] text-white hover:bg-[var(--color-accent-bg-hover)]'
                        }`}
                      >
                        {allSelectedSaved ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>All Saved</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Save All</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* Fixed Bottom Docked Word & Grammar Insight Drawer (viewports < 1440px; >= 1440px uses the persistent right study rail) */}
      {(activeGrammarTip || selectedToken) && (
        <div
          role="region"
          aria-live="polite"
          aria-label={activeGrammarTip ? 'Greek word and grammar insight' : 'Selected Greek word and English translation match'}
          className="no-print fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-4xl rounded-xl border border-[var(--color-accent-text)]/45 bg-[var(--color-surface)]/95 px-5 py-4 shadow-2xl backdrop-blur-md min-[1440px]:hidden"
        >
          {activeGrammarTip && (
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className="font-serif text-sm font-semibold text-[var(--color-ink)]">
                    {activeGrammarTip.title}
                  </p>
                  <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                    GHT: <span className="text-[var(--color-ink)]">{activeGrammarTip.rawSample}</span>
                  </span>
                </div>
                {activeGrammarTip.alternates && activeGrammarTip.alternates.length > 0 && (
                  <p className="text-xs text-[var(--color-ink)]">
                    <span className="font-medium text-[var(--color-accent-text)]">Also translated as: </span>
                    <span className="italic">{activeGrammarTip.alternates.join(', ')}</span>
                  </p>
                )}
                {activeGrammarTip.suffixNote && (
                  <p className="text-xs text-[var(--color-ink)]">
                    <span className="font-medium text-[var(--color-accent-text)]">Greek ending: </span>
                    {activeGrammarTip.suffixNote}
                  </p>
                )}
                <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                  {activeGrammarTip.plainSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveGrammarTip(null)}
                aria-label="Close insight drawer"
                className="rounded-md p-1.5 text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)] shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {selectedToken && (
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-xs text-[var(--color-accent-text)] tabular-nums">
                  {selectedToken.verseRef} · Word #{selectedToken.tokenIndex + 1} · Strong&apos;s{' '}
                  {selectedToken.token.strongs} · {selectedToken.token.parsing}
                </p>
                <p className="font-serif text-base font-medium text-[var(--color-ink)] sm:text-lg">
                  <span lang="el">{selectedToken.token.greek}</span>{' '}
                  <span className="font-mono text-xs font-normal text-[var(--color-ink-muted)]">
                    ({selectedToken.token.transliteration})
                  </span>
                  {inspectedLexicon && inspectedLexicon.original !== selectedToken.token.greek && (
                    <span lang="el" className="ml-2 text-sm font-normal text-[var(--color-ink-muted)]">
                      lemma: {inspectedLexicon.original}
                    </span>
                  )}{' '}
                  — Gloss: &ldquo;{selectedToken.token.english}&rdquo;
                </p>
                {(selectedToken.token.standardEnglish || inspectedLexicon?.englishTranslations) && (
                  <p className="text-xs text-[var(--color-ink)]">
                    <span className="font-semibold text-[var(--color-ink-muted)]">
                      Regular English (KJV/ESV/NASB):{' '}
                    </span>
                    {selectedToken.token.standardEnglish || inspectedLexicon?.englishTranslations}
                  </p>
                )}
                {inspectedLexicon?.definition &&
                  inspectedLexicon.definition !== selectedToken.token.note && (
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {inspectedLexicon.definition}
                    </p>
                  )}
                {selectedToken.token.note && (
                  <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    {selectedToken.token.note}
                  </p>
                )}
                {onOpenEssay && strongsEssays.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[var(--color-hairline)]/70 pt-2">
                    <span className="font-mono text-[11px] font-medium text-[var(--color-ink-muted)]">
                      Garth&apos;s Essays ({strongsEssays.length}):
                    </span>
                    {strongsEssays.slice(0, 4).map((essayRef) => (
                      <button
                        key={`inspector-xref-${essayRef.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedToken(null);
                          onOpenEssay(essayRef.id, essayRef.query);
                        }}
                        title={essayRef.snippet}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                      >
                        <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="max-w-[220px] truncate">{essayRef.title}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {onOpenConcordance && /^G\d{1,4}$/i.test(selectedToken.token.strongs) && (
                    <button
                      type="button"
                      onClick={() => {
                        const code = selectedToken.token.strongs;
                        const lemma = inspectedLexicon?.original || selectedToken.token.greek;
                        setSelectedToken(null);
                        onOpenConcordance(code, lemma);
                      }}
                      className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Full Concordance ({selectedToken.token.strongs})</span>
                    </button>
                  )}
                  {/^G\d{1,4}$/i.test(selectedToken.token.strongs) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery(selectedToken.token.strongs);
                        setSelectedToken(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <Search className="h-3 w-3" aria-hidden="true" />
                      <span>Filter in Reader</span>
                    </button>
                  )}
                  <a
                    href={getStrongsExternalUrl(selectedToken.token.strongs)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>BibleHub Lexicon ({selectedToken.token.strongs})</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedToken(null)}
                aria-label="Close word inspector"
                className="rounded-md p-1.5 text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)] shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Docked Multi-Verse Passage Selection Bar (viewports < 1440px; >= 1440px uses the right study rail) */}
      {selectedVersesList.length > 0 && !activeGrammarTip && !selectedToken && (
        <div
          role="region"
          aria-live="polite"
          aria-label="Selected passage actions"
          className="no-print fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-4xl rounded-xl border border-[var(--color-accent-text)]/45 bg-[var(--color-surface)]/95 px-4 py-3 shadow-2xl backdrop-blur-md sm:px-5 min-[1440px]:hidden"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-serif text-sm font-semibold text-[var(--color-ink)]">
                {selectedPassageLabel}
                <span className="ml-2 font-mono text-xs font-normal text-[var(--color-ink-muted)] tabular-nums">
                  · {selectedVersesList.length}{' '}
                  {selectedVersesList.length === 1 ? 'verse' : 'verses'} selected
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                Tip: Hold Shift and click another verse to select a contiguous passage range.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopySelectedPassage('ght')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
              >
                {copiedSelectionKind === 'ght' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied GHT</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                    <span>Copy GHT</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCopySelectedPassage('parallel')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)] whitespace-nowrap"
              >
                {copiedSelectionKind === 'parallel' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied Parallel</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                    <span>Copy Parallel</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={exportingPdf !== null}
                onClick={() => void handleExportSelectedPdf()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)] disabled:opacity-50 whitespace-nowrap"
              >
                {exportingPdf === 'selection' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden="true" />
                )}
                <span>Passage PDF</span>
              </button>

              <button
                type="button"
                disabled={allSelectedSaved}
                onClick={handleSaveSelectedVerses}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  allSelectedSaved
                    ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'bg-[var(--color-accent-bg)] text-white hover:bg-[var(--color-accent-bg-hover)]'
                }`}
              >
                {allSelectedSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>All Saved</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save All</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedVerseIds(new Set());
                  setLastSelectedVerseId(null);
                }}
                aria-label="Clear selected verses"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
