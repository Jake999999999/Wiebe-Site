import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Download,
  FileText,
  Loader2,
  Play,
  Search,
  X,
} from 'lucide-react';
import { Fragment, Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { EditorialImage } from './components/EditorialImage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { type GhtJumpRequest, GhtStudyPreview } from './components/GhtStudyPreview';
import { type ArchiveTheme, Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SecureContactForm } from './components/SecureContactForm';
import {
  ARCHIVE_IMAGES,
  CURATED_LINKS,
  VIDEO_SERIES,
  isSafeExternalUrl,
} from './data/archiveData';
import {
  ALL_VIDEO_TEACHINGS,
  EXTRA_STUDY_FILES,
  FULL_WRITINGS_CATALOG,
  type ArchiveEra,
  type CatalogArticle,
  type GhtStudyLink,
  type WritingCategory,
} from './data/fullArchiveCatalog';
import type { GhtVerse } from './data/ghtNewTestament';
import {
  getStrongsExternalUrl,
  isFullStrongsDictionaryLoaded,
  loadFullStrongsGreekDictionary,
  lookupStrongsCode,
} from './data/strongsLexicon';
import type { SavedEssayNotesMap, SavedVerseBookmark } from './types/studyBookmarks';
import { loadVerbatimArticle } from './utils/articleLoader';
import { assetUrl } from './utils/assetUrl';
import {
  buildInterlinearTokensFromGreek,
  loadGhtGreekBook,
  parseGhtUrlParam,
  parseReferenceQuery,
} from './utils/scriptureRefs';
import { searchAllEssays } from './utils/staticApiFallback';

const ArticleReaderModal = lazy(() =>
  import('./components/ArticleReaderModal').then((m) => ({ default: m.ArticleReaderModal })),
);
const KeyboardShortcutsModal = lazy(() =>
  import('./components/KeyboardShortcutsModal').then((m) => ({
    default: m.KeyboardShortcutsModal,
  })),
);
const QuickJumpModal = lazy(() =>
  import('./components/QuickJumpModal').then((m) => ({ default: m.QuickJumpModal })),
);
const StrongsConcordanceModal = lazy(() =>
  import('./components/StrongsConcordanceModal').then((m) => ({
    default: m.StrongsConcordanceModal,
  })),
);
const StudyBookmarksModal = lazy(() =>
  import('./components/StudyBookmarksModal').then((m) => ({ default: m.StudyBookmarksModal })),
);
const ScriptureIndexModal = lazy(() =>
  import('./components/ScriptureIndexModal').then((m) => ({ default: m.ScriptureIndexModal })),
);

type CatalogFilter = 'All' | WritingCategory | 'Saved';
type EraFilter = 'All Eras' | ArchiveEra;

const CATEGORIES: CatalogFilter[] = [
  'All',
  'Translations & Greek',
  'Theology & Scripture',
  'Critiques & Apologetics',
  'Science, Audio & Civic',
  'Saved',
];

const ERAS: EraFilter[] = [
  'All Eras',
  'GHT & Overview',
  'Pre-2010',
  'Post-2010',
  'Topical & Technical',
  'Events & Audio',
];

const THEME_STORAGE_KEY = 'wfa-theme';
const BOOKMARKS_STORAGE_KEY = 'wfa-saved-essays';
const VERSE_BOOKMARKS_STORAGE_KEY = 'wfa-saved-verses';
const ESSAY_NOTES_STORAGE_KEY = 'wfa-saved-essay-notes';

interface FullTextMatchInfo {
  snippet: string;
  matchCount: number;
  rank: number;
}

function normalizeSnippetChar(ch: string): string {
  return ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

function renderHighlightedSnippet(snippet: string, query: string): React.ReactNode {
  const normTerms = Array.from(
    new Set(
      query
        .trim()
        .split(/\s+/)
        .map((t) => normalizeSnippetChar(t.trim()))
        .filter((t) => t.length >= 2),
    ),
  ).sort((a, b) => b.length - a.length);

  if (normTerms.length === 0) return snippet;

  // Build normalized string with exact 1-to-1 mapping back to raw snippet indices
  let normStr = '';
  const normToRawStart: number[] = [];
  const normToRawEnd: number[] = [];
  for (let i = 0; i < snippet.length; ) {
    const cp = snippet.codePointAt(i)!;
    const rawChar = String.fromCodePoint(cp);
    const charLen = rawChar.length;
    const mapped = normalizeSnippetChar(rawChar);
    for (let k = 0; k < mapped.length; k++) {
      normStr += mapped[k];
      normToRawStart.push(i);
      normToRawEnd.push(i + charLen);
    }
    i += charLen;
  }

  const rawRanges: { start: number; end: number }[] = [];
  let pos = 0;
  while (pos < normStr.length) {
    let matchedLen = 0;
    for (const term of normTerms) {
      if (normStr.startsWith(term, pos)) {
        matchedLen = term.length;
        break;
      }
    }
    if (matchedLen > 0) {
      const start = normToRawStart[pos];
      let end = normToRawEnd[pos + matchedLen - 1];
      while (end < snippet.length && /[\u0300-\u036f]/.test(snippet[end])) {
        end++;
      }
      rawRanges.push({ start, end });
      pos += matchedLen;
    } else {
      pos += 1;
    }
  }

  if (rawRanges.length === 0) return snippet;

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  rawRanges.forEach((range, idx) => {
    if (range.start > cursor) {
      nodes.push(<Fragment key={`t-${idx}`}>{snippet.slice(cursor, range.start)}</Fragment>);
    }
    nodes.push(
      <mark
        key={`m-${idx}`}
        className="rounded-xs bg-amber-200/80 px-0.5 text-zinc-950 dark:bg-amber-400/35 dark:text-amber-100"
      >
        {snippet.slice(range.start, range.end)}
      </mark>,
    );
    cursor = range.end;
  });
  if (cursor < snippet.length) {
    nodes.push(<Fragment key="t-end">{snippet.slice(cursor)}</Fragment>);
  }
  return nodes;
}

function getInitialTheme(): ArchiveTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light' || stored === 'sepia') {
      return stored;
    }
  } catch {
    // Ignore storage access restrictions in embedded previews
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialArticleFromUrl(): CatalogArticle | null {
  if (typeof window === 'undefined') return null;
  const articleId = new URLSearchParams(window.location.search).get('article');
  if (!articleId) return null;
  return FULL_WRITINGS_CATALOG.find((entry) => entry.id === articleId) ?? null;
}

function getInitialBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Ignore storage access restrictions
  }
  return [];
}

function getInitialSavedVerses(): SavedVerseBookmark[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VERSE_BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter(
          (v): v is SavedVerseBookmark =>
            Boolean(
              v &&
                typeof v === 'object' &&
                typeof v.id === 'string' &&
                typeof v.bookId === 'string' &&
                typeof v.reference === 'string' &&
                typeof v.ghtRendering === 'string',
            ),
        )
        .map((v) => ({
          ...v,
          topic: typeof v.topic === 'string' ? v.topic : '',
          greek: typeof v.greek === 'string' ? v.greek : '',
          transliteration: typeof v.transliteration === 'string' ? v.transliteration : '',
          standardEnglish: typeof v.standardEnglish === 'string' ? v.standardEnglish : undefined,
          tokens: Array.isArray(v.tokens) ? v.tokens : [],
          note: typeof v.note === 'string' ? v.note : '',
          tag: typeof v.tag === 'string' ? v.tag : '',
          savedAt: typeof v.savedAt === 'string' ? v.savedAt : new Date().toISOString(),
        }));
    }
  } catch {
    // Ignore storage access restrictions
  }
  return [];
}

function getInitialEssayNotes(): SavedEssayNotesMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ESSAY_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const cleaned: SavedEssayNotesMap = {};
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof value === 'string') {
          cleaned[key] = value;
        }
      }
      return cleaned;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return {};
}

export default function App() {
  const [theme, setTheme] = useState<ArchiveTheme>(getInitialTheme);
  const [selectedCategory, setSelectedCategory] = useState<CatalogFilter>('All');
  const [selectedEra, setSelectedEra] = useState<EraFilter>('All Eras');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [fullTextMatches, setFullTextMatches] = useState<Record<string, FullTextMatchInfo>>({});
  const [fullTextMatchQuery, setFullTextMatchQuery] = useState<string>('');
  const [isSearchingFullText, setIsSearchingFullText] = useState(false);
  const [videoSearch, setVideoSearch] = useState('');
  const deferredVideoSearch = useDeferredValue(videoSearch);
  const [showAllVideos, setShowAllVideos] = useState(false);

  const [activeArticle, setActiveArticle] = useState<CatalogArticle | null>(getInitialArticleFromUrl);
  const [readerSearchHint, setReaderSearchHint] = useState<string>('');
  const [savedIds, setSavedIds] = useState<string[]>(getInitialBookmarks);
  const [savedVerses, setSavedVerses] = useState<SavedVerseBookmark[]>(getInitialSavedVerses);
  const [essayNotes, setEssayNotes] = useState<SavedEssayNotesMap>(getInitialEssayNotes);
  const [bookmarksModalOpen, setBookmarksModalOpen] = useState(false);
  const [bookmarksModalTab, setBookmarksModalTab] = useState<'verses' | 'essays'>('verses');
  const [ghtJumpRequest, setGhtJumpRequest] = useState<GhtJumpRequest | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [strongsDictReady, setStrongsDictReady] = useState<boolean>(() =>
    isFullStrongsDictionaryLoaded(),
  );
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [scriptureIndexOpen, setScriptureIndexOpen] = useState(false);
  const [ghtInsightOpen, setGhtInsightOpen] = useState(false);
  const [concordanceRequest, setConcordanceRequest] = useState<{
    code: string;
    greekWord?: string;
  } | null>(null);

  // Sync light/sepia/dark classes, mobile browser theme-color, and persist user preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('sepia', theme === 'sepia');
    const themeColor = theme === 'dark' ? '#111215' : theme === 'sepia' ? '#f4ede0' : '#fafaf8';
    const existingThemeMetas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
    for (let i = 1; i < existingThemeMetas.length; i++) {
      existingThemeMetas[i].remove();
    }
    let themeMeta = existingThemeMetas[0] as HTMLMetaElement | undefined;
    if (!themeMeta) {
      themeMeta = document.createElement('meta');
      themeMeta.name = 'theme-color';
      document.head.appendChild(themeMeta);
    }
    themeMeta.removeAttribute('media');
    themeMeta.setAttribute('content', themeColor);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  // Persist bookmarked study essays locally
  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage access restrictions
    }
  }, [savedIds]);

  // Persist bookmarked Bible verses locally
  useEffect(() => {
    try {
      window.localStorage.setItem(VERSE_BOOKMARKS_STORAGE_KEY, JSON.stringify(savedVerses));
    } catch {
      // Ignore storage access restrictions
    }
  }, [savedVerses]);

  // Persist personal essay notes locally
  useEffect(() => {
    try {
      window.localStorage.setItem(ESSAY_NOTES_STORAGE_KEY, JSON.stringify(essayNotes));
    } catch {
      // Ignore storage access restrictions
    }
  }, [essayNotes]);

  // Show quiet Back-to-Top button after scrolling past hero & GHT reader
  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 640);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sync browser Back/Forward buttons with deep-linked essay reader or ?ght= passage links
  useEffect(() => {
    const onPopState = () => {
      setQuickJumpOpen(false);
      setBookmarksModalOpen(false);
      setShortcutsModalOpen(false);
      setScriptureIndexOpen(false);
      setConcordanceRequest(null);
      setActiveArticle(getInitialArticleFromUrl());
      setReaderSearchHint('');
      const ghtParam = parseGhtUrlParam(new URLSearchParams(window.location.search).get('ght'));
      if (ghtParam) {
        setGhtJumpRequest({
          bookId: ghtParam.bookId,
          chapter: ghtParam.chapter,
          query: ghtParam.referenceQuery,
          nonce: Date.now(),
        });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Scroll gently into the 27-Book GHT Reader when landing on a shared ?ght= link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('article') && parseGhtUrlParam(params.get('ght'))) {
      const timer = window.setTimeout(() => {
        document.getElementById('translations')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, []);

  // Global keyboard shortcuts: Ctrl+K/Cmd+K or "/" (Quick Jump), "?" (Shortcuts), "s" (GHT search), "b" (Study Library)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (document.querySelector('[data-top-overlay="true"]')) return;
        e.preventDefault();
        setBookmarksModalOpen(false);
        setShortcutsModalOpen(false);
        setScriptureIndexOpen(false);
        setQuickJumpOpen((prev) => !prev);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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

      if (e.key === '?') {
        if (document.querySelector('[role="alertdialog"][aria-modal="true"], [data-top-overlay="true"]')) {
          return;
        }
        if (shortcutsModalOpen) {
          e.preventDefault();
          setShortcutsModalOpen(false);
          return;
        }
        if (
          activeArticle ||
          bookmarksModalOpen ||
          quickJumpOpen ||
          concordanceRequest ||
          scriptureIndexOpen ||
          document.querySelector('[role="dialog"][aria-modal="true"]')
        ) {
          return;
        }
        e.preventDefault();
        setShortcutsModalOpen(true);
        return;
      }

      if (
        e.shiftKey ||
        activeArticle ||
        bookmarksModalOpen ||
        quickJumpOpen ||
        concordanceRequest ||
        shortcutsModalOpen ||
        scriptureIndexOpen ||
        document.querySelector(
          '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [data-top-overlay="true"]',
        )
      ) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setQuickJumpOpen(true);
      } else if (e.key.toLowerCase() === 's') {
        const ghtSearchInput = document.getElementById('ght-search') as HTMLInputElement | null;
        if (ghtSearchInput) {
          e.preventDefault();
          ghtSearchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          ghtSearchInput.focus({ preventScroll: true });
          ghtSearchInput.select();
        }
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setBookmarksModalTab(savedVerses.length > 0 || savedIds.length === 0 ? 'verses' : 'essays');
        setBookmarksModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeArticle,
    bookmarksModalOpen,
    quickJumpOpen,
    concordanceRequest,
    shortcutsModalOpen,
    scriptureIndexOpen,
    savedVerses.length,
    savedIds.length,
  ]);

  // Centralize body scroll-lock across all modals so stacked open/close never leaks overflow: hidden
  const anyModalOpen = Boolean(
    activeArticle ||
      bookmarksModalOpen ||
      quickJumpOpen ||
      concordanceRequest ||
      shortcutsModalOpen ||
      scriptureIndexOpen,
  );
  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [anyModalOpen]);

  // Full-text search across ALL 101 archived verbatim essays (452,000+ words) via /api/articles/search
  useEffect(() => {
    const q = deferredSearch.trim();
    if (q.length < 2) {
      setFullTextMatches({});
      setFullTextMatchQuery('');
      setIsSearchingFullText(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingFullText(true);
    const timer = window.setTimeout(() => {
      searchAllEssays(q, controller.signal)
        .then((matches) => {
          if (controller.signal.aborted) return;
          const map: Record<string, FullTextMatchInfo> = {};
          matches.forEach((m, index) => {
            map[m.id] = {
              snippet: m.snippet,
              matchCount: m.matchCount ?? 1,
              rank: index,
            };
          });
          setFullTextMatches(map);
          setFullTextMatchQuery(q);
          setIsSearchingFullText(false);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setFullTextMatches({});
            setFullTextMatchQuery(q);
            setIsSearchingFullText(false);
          }
        });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [deferredSearch]);

  // Preload the full 5,523-entry Strong's Greek dictionary when Section 02 search looks like a Strong's code
  useEffect(() => {
    const q = deferredSearch.trim();
    if (!q || strongsDictReady) return;
    if (/^(?:strong'?s?\s*)?[gh]?\d{1,4}$/i.test(q)) {
      loadFullStrongsGreekDictionary().then(() => {
        if (isFullStrongsDictionaryLoaded()) setStrongsDictReady(true);
      });
    }
  }, [deferredSearch, strongsDictReady]);

  // 2026 SEO: Dynamically maintain canonical URL, og:url, and absolute social image URLs
  useEffect(() => {
    const origin = window.location.origin;
    const ghtParam = !activeArticle
      ? new URLSearchParams(window.location.search).get('ght')?.trim() || ''
      : '';
    const validGhtParam = ghtParam && parseGhtUrlParam(ghtParam) ? ghtParam : '';
    const canonicalUrl = `${origin}${window.location.pathname}${
      activeArticle
        ? `?article=${encodeURIComponent(activeArticle.id)}`
        : validGhtParam
          ? `?ght=${encodeURIComponent(validGhtParam)}`
          : ''
    }`;
    const absoluteHeroImage = new URL(assetUrl('/og-card.jpg'), origin).toString();

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    const upsertMeta = (attr: 'property' | 'name', key: string, content: string) => {
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };

    const pageTitle = activeArticle
      ? `${activeArticle.title} — Wiebe Family Archive`
      : 'Wiebe Family Archive — GHT, Writings & Interests';
    const pageDescription = activeArticle
      ? activeArticle.summary
      : "Explore Garth D. Wiebe's public-domain GHT New Testament translation, biblical essays, teaching videos, and curated links—fast and mobile-ready.";

    upsertMeta('name', 'description', pageDescription);
    upsertMeta('property', 'og:type', activeArticle ? 'article' : 'website');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', pageDescription);
    upsertMeta('property', 'og:image', absoluteHeroImage);
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', pageDescription);
    upsertMeta('name', 'twitter:image', absoluteHeroImage);

    document.title = pageTitle;
  }, [activeArticle]);

  const openArticle = (entry: CatalogArticle, replace = false, searchHint?: string) => {
    setQuickJumpOpen(false);
    setBookmarksModalOpen(false);
    setScriptureIndexOpen(false);
    setShortcutsModalOpen(false);
    setConcordanceRequest(null);
    setActiveArticle(entry);
    setReaderSearchHint(typeof searchHint === 'string' ? searchHint : '');
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('article', entry.id);
      if (replace) {
        window.history.replaceState({ articleId: entry.id }, '', nextUrl.toString());
      } else {
        window.history.pushState({ articleId: entry.id }, '', nextUrl.toString());
      }
    } catch {
      // Ignore history API restrictions
    }
  };

  const closeArticle = () => {
    setActiveArticle(null);
    setReaderSearchHint('');
    try {
      const nextUrl = new URL(window.location.href);
      if (nextUrl.searchParams.has('article')) {
        nextUrl.searchParams.delete('article');
        window.history.pushState(null, '', nextUrl.toString());
      }
    } catch {
      // Ignore history API restrictions
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'sepia' : prev === 'sepia' ? 'dark' : 'light'));
  };

  const toggleBookmark = (articleId: string) => {
    setSavedIds((prev) =>
      prev.includes(articleId) ? prev.filter((id) => id !== articleId) : [...prev, articleId],
    );
  };

  const handleUpdateEssayNote = (articleId: string, note: string) => {
    setEssayNotes((prev) => ({ ...prev, [articleId]: note }));
  };

  const handleToggleVerseBookmark = (verse: GhtVerse) => {
    const alreadySaved = savedVerses.some((v) => v.id === verse.id);
    setSavedVerses((prev) => {
      if (prev.some((v) => v.id === verse.id)) {
        return prev.filter((v) => v.id !== verse.id);
      }
      const next: SavedVerseBookmark = {
        id: verse.id,
        bookId: verse.bookId,
        reference: verse.reference,
        topic: verse.topic,
        ghtRendering: verse.ghtRendering,
        standardEnglish: verse.standardEnglish,
        greek: verse.greek,
        transliteration: verse.transliteration,
        tokens: verse.tokens.map((t) => ({
          greek: t.greek,
          transliteration: t.transliteration,
          english: t.english,
          standardEnglish: t.standardEnglish || lookupStrongsCode(t.strongs)?.englishTranslations,
          strongs: t.strongs,
          parsing: t.parsing,
        })),
        note: '',
        tag: '',
        savedAt: new Date().toISOString(),
      };
      return [next, ...prev];
    });

    // If saved while in Hardcopy View (before book Koine Greek loaded), enrich asynchronously
    if (!alreadySaved && (!verse.greek || verse.tokens.length === 0)) {
      Promise.all([loadGhtGreekBook(verse.bookId), loadFullStrongsGreekDictionary()])
        .then(([greekBook]) => {
          const rawGreek = greekBook?.chapters[String(verse.chapter)]?.[String(verse.verse)];
          if (!rawGreek) return;
          const builtTokens = buildInterlinearTokensFromGreek(rawGreek.t);
          const transliteration = builtTokens.map((t) => t.transliteration).join(' ');
          setSavedVerses((prev) =>
            prev.map((item) =>
              item.id === verse.id && (!item.greek || item.tokens.length === 0)
                ? {
                    ...item,
                    greek: rawGreek.g,
                    transliteration,
                    tokens: builtTokens.map((t) => ({
                      greek: t.greek,
                      transliteration: t.transliteration,
                      english: t.english,
                      standardEnglish:
                        t.standardEnglish || lookupStrongsCode(t.strongs)?.englishTranslations,
                      strongs: t.strongs,
                      parsing: t.parsing,
                    })),
                  }
                : item,
            ),
          );
        })
        .catch(() => {
          // Optional enrichment failure does not affect saved bookmark
        });
    }
  };

  const handleRemoveSavedVerse = (verseId: string) => {
    setSavedVerses((prev) => prev.filter((v) => v.id !== verseId));
  };

  const handleUpdateVerseNote = (verseId: string, note: string) => {
    setSavedVerses((prev) => prev.map((v) => (v.id === verseId ? { ...v, note } : v)));
  };

  const handleUpdateVerseTag = (verseId: string, tag: string) => {
    setSavedVerses((prev) => prev.map((v) => (v.id === verseId ? { ...v, tag } : v)));
  };

  const handleImportStudyBackup = (payload: {
    savedVerses: SavedVerseBookmark[];
    savedEssayIds: string[];
    essayNotes: SavedEssayNotesMap;
  }) => {
    const existingVerseIds = new Set(savedVerses.map((v) => v.id));
    const existingEssayIds = new Set(savedIds);
    let addedVerses = 0;
    let updatedVerses = 0;
    let addedEssays = 0;
    let updatedNotes = 0;

    setSavedVerses((prev) => {
      const byId = new Map(prev.map((v) => [v.id, v]));
      const newlyAdded: SavedVerseBookmark[] = [];
      for (const incoming of payload.savedVerses) {
        const cur = byId.get(incoming.id);
        if (!cur) {
          newlyAdded.push(incoming);
        } else {
          const nextNote = incoming.note.trim() && !cur.note.trim() ? incoming.note : cur.note;
          const nextTag = incoming.tag.trim() && !cur.tag.trim() ? incoming.tag : cur.tag;
          if (nextNote !== cur.note || nextTag !== cur.tag) {
            byId.set(incoming.id, { ...cur, note: nextNote, tag: nextTag });
          }
        }
      }
      return [...newlyAdded, ...prev.map((v) => byId.get(v.id) ?? v)];
    });

    for (const incoming of payload.savedVerses) {
      if (!existingVerseIds.has(incoming.id)) {
        addedVerses++;
      } else {
        const cur = savedVerses.find((v) => v.id === incoming.id);
        if (cur && ((incoming.note.trim() && !cur.note.trim()) || (incoming.tag.trim() && !cur.tag.trim()))) {
          updatedVerses++;
        }
      }
    }

    // Ensure any essay that has an imported note is also bookmarked so the note is visible in Saved Essays
    const incomingEssayIdsWithNotes = Array.from(
      new Set([
        ...payload.savedEssayIds,
        ...Object.entries(payload.essayNotes)
          .filter(([, note]) => note.trim().length > 0)
          .map(([id]) => id),
      ]),
    );

    setSavedIds((prev) => {
      const next = [...prev];
      const set = new Set(prev);
      for (const id of incomingEssayIdsWithNotes) {
        if (!set.has(id)) {
          set.add(id);
          next.push(id);
        }
      }
      return next;
    });

    for (const id of incomingEssayIdsWithNotes) {
      if (!existingEssayIds.has(id)) addedEssays++;
    }

    setEssayNotes((prev) => {
      const next = { ...prev };
      for (const [id, note] of Object.entries(payload.essayNotes)) {
        if (note.trim() && !(prev[id] ?? '').trim()) {
          next[id] = note;
        }
      }
      return next;
    });

    for (const [id, note] of Object.entries(payload.essayNotes)) {
      if (note.trim() && !(essayNotes[id] ?? '').trim()) {
        updatedNotes++;
      }
    }

    return { addedVerses, updatedVerses, addedEssays, updatedNotes };
  };

  const handleJumpToGht = (link: GhtStudyLink) => {
    setConcordanceRequest(null);
    setQuickJumpOpen(false);
    setBookmarksModalOpen(false);
    setScriptureIndexOpen(false);
    setShortcutsModalOpen(false);
    closeArticle();
    setGhtJumpRequest({
      bookId: link.bookId,
      chapter: link.chapter,
      query: link.query,
      nonce: Date.now(),
    });
    window.setTimeout(() => {
      document.getElementById('translations')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleJumpToSavedVerse = (verse: SavedVerseBookmark) => {
    const parsedRef = parseReferenceQuery(verse.reference);
    setConcordanceRequest(null);
    setQuickJumpOpen(false);
    setBookmarksModalOpen(false);
    setScriptureIndexOpen(false);
    setShortcutsModalOpen(false);
    if (activeArticle) closeArticle();
    setGhtJumpRequest({
      bookId: verse.bookId,
      chapter: parsedRef?.chapter,
      query: verse.reference,
      nonce: Date.now(),
    });
    window.setTimeout(() => {
      document.getElementById('translations')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleQuickPdfDownload = async (entry: CatalogArticle) => {
    if (downloadingPdfId) return;
    if (entry.id === 'ght-new-testament' || entry.wordCount > 45000) {
      openArticle(entry);
      return;
    }
    setDownloadingPdfId(entry.id);
    try {
      const [fullDoc, { downloadVerbatimArticlePdf }] = await Promise.all([
        loadVerbatimArticle(entry.id),
        import('./utils/pdfGenerator'),
      ]);
      await downloadVerbatimArticlePdf(fullDoc);
    } catch {
      openArticle(entry);
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const totalDirectoryLinks = useMemo(
    () => CURATED_LINKS.reduce((sum, group) => sum + group.links.length, 0),
    [],
  );

  const totalArchiveWords = useMemo(
    () => FULL_WRITINGS_CATALOG.reduce((sum, item) => sum + item.wordCount, 0),
    [],
  );

  const featuredWritings = useMemo(
    () => FULL_WRITINGS_CATALOG.filter((entry) => entry.featured),
    [],
  );

  const activeFullTextMatches = useMemo(
    () => (fullTextMatchQuery === deferredSearch.trim() ? fullTextMatches : {}),
    [fullTextMatchQuery, deferredSearch, fullTextMatches],
  );

  const allSearchMatchedIds = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    if (!query) return null;
    const set = new Set<string>();
    for (const entry of FULL_WRITINGS_CATALOG) {
      const matchesMetadata =
        entry.title.toLowerCase().includes(query) ||
        entry.summary.toLowerCase().includes(query) ||
        entry.legacyFile.toLowerCase().includes(query) ||
        entry.category.toLowerCase().includes(query) ||
        entry.accession.toLowerCase().includes(query);
      if (matchesMetadata || Boolean(activeFullTextMatches[entry.id])) {
        set.add(entry.id);
      }
    }
    return set;
  }, [deferredSearch, activeFullTextMatches]);

  const filteredWritings = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    const list = FULL_WRITINGS_CATALOG.filter((entry) => {
      const matchesCategory =
        selectedCategory === 'All'
          ? true
          : selectedCategory === 'Saved'
            ? savedIds.includes(entry.id)
            : entry.category === selectedCategory;
      if (!matchesCategory) return false;

      const matchesEra = selectedEra === 'All Eras' || entry.era === selectedEra;
      if (!matchesEra) return false;

      if (!query) return true;
      return Boolean(allSearchMatchedIds?.has(entry.id));
    });

    if (query) {
      list.sort((a, b) => {
        const aRank = activeFullTextMatches[a.id]?.rank ?? 9999;
        const bRank = activeFullTextMatches[b.id]?.rank ?? 9999;
        return aRank - bRank;
      });
    }

    return list;
  }, [
    selectedCategory,
    selectedEra,
    deferredSearch,
    savedIds,
    allSearchMatchedIds,
    activeFullTextMatches,
  ]);

  const hiddenByFilterMatchCount =
    allSearchMatchedIds && (selectedCategory !== 'All' || selectedEra !== 'All Eras')
      ? Math.max(0, allSearchMatchedIds.size - filteredWritings.length)
      : 0;

  const section2StrongsMatch = useMemo(() => {
    const q = deferredSearch.trim();
    if (!q) return null;
    const cleaned = q.replace(/^strong'?s?\s*/i, '').trim();
    if (!/^[gh]?\d{1,4}$/i.test(cleaned)) return null;
    const code = /^[gh]/i.test(cleaned) ? cleaned.toUpperCase() : `G${cleaned}`;
    return lookupStrongsCode(code);
  }, [deferredSearch, strongsDictReady]);

  const filteredVideos = useMemo(() => {
    const q = deferredVideoSearch.trim().toLowerCase();
    if (!q) return ALL_VIDEO_TEACHINGS;
    return ALL_VIDEO_TEACHINGS.filter(
      (v) => v.title.toLowerCase().includes(q) || v.note.toLowerCase().includes(q),
    );
  }, [deferredVideoSearch]);

  const displayedVideos =
    deferredVideoSearch.trim() || showAllVideos
      ? filteredVideos
      : filteredVideos.slice(0, 12);

  return (
    <div id="top" className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)] transition-colors duration-200">
      {/* Hide main page shell during print when an individual essay reader modal is open */}
      <div className={activeArticle ? 'print:hidden' : ''}>
        {/* Keyboard Skip Navigation Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[var(--color-accent-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar
          theme={theme}
          onToggleTheme={toggleTheme}
          totalSavedCount={savedVerses.length + savedIds.length}
          onOpenStudyList={() => {
            setBookmarksModalTab(savedVerses.length > 0 || savedIds.length === 0 ? 'verses' : 'essays');
            setBookmarksModalOpen(true);
          }}
          onOpenQuickJump={() => setQuickJumpOpen(true)}
        />

        <main id="main-content">
          {/* Editorial Masthead Hero (2-Column Balanced Split + Operational Archive Ribbon) */}
          <section
            aria-labelledby="hero-heading"
            className="border-b border-[var(--color-hairline)] pt-12 pb-12 sm:pt-16 sm:pb-16"
          >
            <div className="mx-auto max-w-[92.5rem] px-4 sm:px-6 lg:px-8 xl:px-10">
              <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-14">
                {/* Left Column: Masthead Prose & Dominant Focal Action */}
                <div className="flex flex-col justify-between lg:col-span-6 xl:col-span-6">
                  <div>
                    <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
                      Garth D. &amp; BonnieJean P. Wiebe · Maynard, Massachusetts
                    </p>

                    <h1
                      id="hero-heading"
                      className="mt-4 max-w-2xl font-serif text-4xl font-medium leading-[1.12] tracking-tight text-[var(--color-ink)] text-balance sm:text-5xl lg:text-[3.25rem] xl:text-[3.5rem]"
                    >
                      Writings, Hyper-literal Translations &amp; Curated Interests
                    </h1>

                    <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-ink-muted)] sm:text-lg">
                      The complete, verbatim modernization of{' '}
                      <span className="font-mono text-sm text-[var(--color-ink)]">
                        wiebefamily.org/interest.htm
                      </span>{' '}
                      — preserving all {FULL_WRITINGS_CATALOG.length} unabridged public-domain essays (
                      {Math.round(totalArchiveWords / 1000).toLocaleString()}k+ words), Garth&apos;s Hyper-literal
                      Translation (GHT), {ALL_VIDEO_TEACHINGS.length} teaching videos, and family links online since 1996.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <a
                      href="#writings"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[var(--color-accent-bg)] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                    >
                      <span>Browse All {FULL_WRITINGS_CATALOG.length} Full Essays</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => openArticle(FULL_WRITINGS_CATALOG[0])}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-medium text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                    >
                      <BookOpen className="h-4 w-4 text-[var(--color-accent-text)]" aria-hidden="true" />
                      <span>Read Full GHT Text</span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Hero Editorial Visual (LCP-preloaded, explicit dimensions) */}
                <figure className="flex flex-col lg:col-span-6">
                  <EditorialImage
                    src={ARCHIVE_IMAGES.heroManuscript}
                    alt="Open antique Koine Greek New Testament lexicon, fountain pen, brass spectacles, and handwritten notes on an oak study desk by morning window light"
                    aspect="16/9"
                    priority
                    fallbackType="manuscript"
                    fallbackLabel="Fig. 1 — Koine Greek Lexical Apparatus"
                    className="lg:h-full"
                  />
                  <figcaption className="mt-2.5 font-serif text-xs italic text-[var(--color-ink-muted)]">
                    Fig. 1 — Study desk apparatus reflecting Garth D. Wiebe&apos;s verse-by-verse Koine Greek translation workflow.
                  </figcaption>
                </figure>
              </div>

              {/* Full-Width Operational Archival Ribbon */}
              <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-[var(--color-hairline)] pt-7 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-[var(--color-ink-muted)]">Online Archive</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-[var(--color-ink)] tabular-nums">
                    Est. 1996 · Public Domain
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-ink-muted)]">Complete Verbatim Text</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-[var(--color-ink)] tabular-nums">
                    {FULL_WRITINGS_CATALOG.length} Works · {totalArchiveWords.toLocaleString()} Words
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-ink-muted)]">New Testament GHT</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-[var(--color-ink)] tabular-nums">
                    All 27 Books · PDF &amp; USFM
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-ink-muted)]">Videos &amp; Pointers</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-[var(--color-ink)] tabular-nums">
                    {ALL_VIDEO_TEACHINGS.length} Videos · {totalDirectoryLinks} Links
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Section 01: Interactive GHT Study Preview */}
          <GhtStudyPreview
            jumpRequest={ghtJumpRequest}
            onOpenFullGhtText={() => openArticle(FULL_WRITINGS_CATALOG[0])}
            onOpenEssay={(articleId, searchHint) => {
              const target = FULL_WRITINGS_CATALOG.find((entry) => entry.id === articleId);
              if (target) openArticle(target, false, searchHint);
            }}
            onOpenConcordance={(code, greekWord) => {
              setConcordanceRequest({ code, greekWord });
            }}
            savedVerses={savedVerses}
            onToggleVerseBookmark={handleToggleVerseBookmark}
            onOpenBookmarksModal={() => {
              setBookmarksModalTab('verses');
              setBookmarksModalOpen(true);
            }}
            onOpenShortcuts={() => setShortcutsModalOpen(true)}
            shortcutsDisabled={Boolean(
              activeArticle ||
                bookmarksModalOpen ||
                quickJumpOpen ||
                concordanceRequest ||
                shortcutsModalOpen ||
                scriptureIndexOpen,
            )}
            onInsightDrawerChange={setGhtInsightOpen}
          />

          {/* Section 02: Complete 101-Article Verbatim Writings Catalog */}
          <section
            id="writings"
            aria-labelledby="writings-heading"
            className="cv-auto scroll-mt-20 border-b border-[var(--color-hairline)] py-16 sm:py-20"
          >
            <div className="mx-auto max-w-[92.5rem] px-4 sm:px-6 lg:px-8 xl:px-10">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-3xl">
                  <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
                    02. Complete Unabridged Public-Domain Writings ({FULL_WRITINGS_CATALOG.length} Works)
                  </p>
                  <h2
                    id="writings-heading"
                    className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)] sm:text-4xl"
                  >
                    Every Essay, Greek Word Study &amp; Transcript in Full
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-[var(--color-ink-muted)]">
                    All {FULL_WRITINGS_CATALOG.length} articles and video scripts linked on{' '}
                    <span className="font-mono text-sm text-[var(--color-ink)]">interest.htm</span>—loaded
                    on demand in full verbatim form ({totalArchiveWords.toLocaleString()} words total) with
                    in-app cross-linking, full-text search across every essay, bookmarks, and PDF/text export.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setScriptureIndexOpen(true)}
                  className="no-print inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--color-accent-text)]" aria-hidden="true" />
                  <span>Scripture Index of Essays</span>
                </button>
              </div>

              {/* Tier 2 Salience: Featured Flagship Works */}
              <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
                {featuredWritings.map((entry) => (
                  <article
                    key={entry.id}
                    className="flex flex-col justify-between rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-6 transition-colors duration-150 hover:border-[var(--color-ink-muted)]/55"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                        <span className="font-mono tabular-nums">{entry.accession}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.era}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{entry.wordCount.toLocaleString()} words</span>
                      </div>

                      <h3 className="mt-3 font-serif text-xl font-medium leading-snug text-[var(--color-ink)]">
                        <button
                          type="button"
                          onClick={() => openArticle(entry)}
                          className="text-left transition-colors hover:text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                        >
                          {entry.title}
                        </button>
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                        {entry.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 border-t border-[var(--color-hairline)] pt-4">
                      <span className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {entry.legacyFile} · {entry.readTime}
                      </span>
                      <button
                        type="button"
                        onClick={() => openArticle(entry)}
                        className="inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-[var(--color-accent-text)] transition-colors hover:text-[var(--color-accent-text-hover)] whitespace-nowrap shrink-0"
                      >
                        <span>Read Full Text</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Filter & Full-Text Search Toolbar */}
              <div className="no-print mt-14 space-y-4 border-t border-[var(--color-hairline)] pt-10">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div
                    role="group"
                    aria-label="Filter writings by category"
                    className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--color-stone-wash)] p-1"
                  >
                    {CATEGORIES.map((category) => {
                      const active = selectedCategory === category;
                      const label = category === 'Saved' ? `Saved (${savedIds.length})` : category;
                      return (
                        <button
                          key={category}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedCategory(category)}
                          className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                            active
                              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full xl:w-96 xl:shrink-0 2xl:w-[28rem]">
                    <label htmlFor="archive-search" className="sr-only">
                      Full-text search across all {FULL_WRITINGS_CATALOG.length} essays
                    </label>
                    {isSearchingFullText ? (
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
                      id="archive-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Search ${Math.round(totalArchiveWords / 1000)}k+ words, Greek, or Strong's...`}
                      className="block min-h-[42px] w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] py-2 pr-9 pl-9 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 focus:border-[var(--color-accent-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search query"
                        className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Era Filter Strip mirroring interest.htm chronology (Pre-2010, Post-2010, etc.) */}
                <div
                  role="group"
                  aria-label="Filter writings by archive section"
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
                >
                  <span className="font-mono text-[var(--color-ink-muted)]">Section:</span>
                  {ERAS.map((era) => {
                    const active = selectedEra === era;
                    return (
                      <button
                        key={era}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedEra(era)}
                        className={`min-h-[30px] border-b-2 px-1 py-0.5 font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--color-accent-text)] text-[var(--color-accent-text)]'
                            : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {era}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accessible Live Result Counter + Cross-Category Match Helper */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p
                  aria-live="polite"
                  className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums"
                >
                  Showing {filteredWritings.length} of {FULL_WRITINGS_CATALOG.length} complete archived works
                  {selectedCategory !== 'All' ? ` · ${selectedCategory}` : ''}
                  {selectedEra !== 'All Eras' ? ` · ${selectedEra}` : ''}
                  {deferredSearch.trim() ? ` matching "${deferredSearch.trim()}"` : ''}
                </p>

                {hiddenByFilterMatchCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedEra('All Eras');
                    }}
                    className="text-xs font-medium text-[var(--color-accent-text)] hover:underline underline-offset-4"
                  >
                    +{hiddenByFilterMatchCount} more matching essay(s) in other categories — Show all matches
                  </button>
                )}
              </div>

              {/* Strong's Lexicon Match Card when searching a Strong's Greek/Hebrew number in Section 02 */}
              {section2StrongsMatch && (
                <div className="no-print mt-4 rounded-xl border border-[var(--color-accent-text)]/35 bg-[var(--color-surface)] p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--color-accent-text)]">
                          Strong&apos;s {section2StrongsMatch.code} ({section2StrongsMatch.language})
                        </span>
                        <span
                          lang={section2StrongsMatch.language === 'Hebrew' ? 'he' : 'el'}
                          className="font-serif text-lg font-medium text-[var(--color-ink)]"
                        >
                          {section2StrongsMatch.original}
                        </span>
                        <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                          ({section2StrongsMatch.transliteration})
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                        <p className="text-[var(--color-ink)]">
                          <span className="font-semibold text-[var(--color-accent-text)]">
                            GHT Literal:{' '}
                          </span>
                          {section2StrongsMatch.ghtGloss}
                        </p>
                        <p className="text-[var(--color-ink)]">
                          <span className="font-semibold text-[var(--color-ink-muted)]">
                            Regular English (KJV/ESV/NASB):{' '}
                          </span>
                          {section2StrongsMatch.englishTranslations}
                        </p>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                        {section2StrongsMatch.definition}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0">
                      {/^G\d{1,4}$/i.test(section2StrongsMatch.code) && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setConcordanceRequest({
                                code: section2StrongsMatch.code,
                                greekWord: section2StrongsMatch.original,
                              })
                            }
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open Full Concordance</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleJumpToGht({
                                bookId: 'EPH',
                                query: section2StrongsMatch.code,
                                label: `Search ${section2StrongsMatch.code} in GHT Reader`,
                              })
                            }
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] whitespace-nowrap"
                          >
                            <span>Filter {section2StrongsMatch.code} in GHT</span>
                          </button>
                        </>
                      )}
                      <a
                        href={getStrongsExternalUrl(section2StrongsMatch.code)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>BibleHub Lexicon</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Tier 3 Salience: Full Departmental Index List */}
              <div className="mt-3">
                {filteredWritings.length === 0 ? (
                  <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/50 px-6 py-10 text-center">
                    <p className="font-serif text-lg text-[var(--color-ink)]">
                      {selectedCategory === 'Saved' && savedIds.length === 0
                        ? 'You have not saved any essays yet. Click the bookmark icon on any work to build your study list.'
                        : searchQuery.trim()
                          ? `No writings matched "${searchQuery.trim()}" with the active filters.`
                          : 'No writings matched the active category and section filters.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('All');
                        setSelectedEra('All Eras');
                        setSearchQuery('');
                      }}
                      className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--color-hairline)] border-y border-[var(--color-hairline)]">
                    {filteredWritings.map((entry) => {
                      const safeHref = isSafeExternalUrl(entry.sourceUrl)
                        ? entry.sourceUrl
                        : 'https://www.wiebefamily.org/interest.htm';
                      const activeQuery = deferredSearch.trim();
                      const matchInfo =
                        activeQuery.length >= 2 ? activeFullTextMatches[entry.id] : undefined;

                      return (
                        <li
                          key={entry.id}
                          className="group py-4.5 transition-colors hover:bg-[var(--color-stone-wash)]/55 sm:px-3"
                        >
                          <div className="grid grid-cols-1 items-baseline gap-3 md:grid-cols-12 md:gap-6">
                            <div className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums md:col-span-2">
                              <div>{entry.accession}</div>
                              <div className="mt-0.5 truncate text-[11px] opacity-80">{entry.legacyFile}</div>
                            </div>

                            <div className="min-w-0 md:col-span-6 lg:col-span-7 xl:col-span-7">
                              <button
                                type="button"
                                onClick={() => openArticle(entry, false, activeQuery)}
                                className="text-left font-serif text-lg font-medium text-[var(--color-ink)] transition-colors group-hover:text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                              >
                                {entry.title}
                              </button>
                              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
                                {matchInfo ? (
                                  <>
                                    <span className="font-mono text-xs font-medium text-[var(--color-accent-text)] tabular-nums">
                                      {matchInfo.matchCount} {matchInfo.matchCount === 1 ? 'match' : 'matches'}:{' '}
                                    </span>
                                    <span>{renderHighlightedSnippet(matchInfo.snippet, activeQuery)}</span>
                                  </>
                                ) : (
                                  entry.summary
                                )}
                              </p>
                              <p className="mt-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
                                <span>{entry.era}</span>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span>{entry.category}</span>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span>{entry.wordCount.toLocaleString()} words ({entry.readTime})</span>
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 md:col-span-4 md:justify-end lg:col-span-3 xl:col-span-3">
                              <button
                                type="button"
                                onClick={() => toggleBookmark(entry.id)}
                                aria-pressed={savedIds.includes(entry.id)}
                                aria-label={
                                  savedIds.includes(entry.id)
                                    ? `Remove ${entry.title} from saved list`
                                    : `Save ${entry.title} to reading list`
                                }
                                className={`no-print inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] ${
                                  savedIds.includes(entry.id)
                                    ? 'text-[var(--color-accent-text)]'
                                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                                }`}
                              >
                                <Bookmark
                                  className="h-4 w-4"
                                  fill={savedIds.includes(entry.id) ? 'currentColor' : 'none'}
                                  aria-hidden="true"
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => openArticle(entry, false, activeQuery)}
                                className="inline-flex min-h-[38px] items-center gap-1 text-sm font-medium text-[var(--color-accent-text)] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
                              >
                                <span>Read Full</span>
                              </button>

                              <button
                                type="button"
                                disabled={downloadingPdfId !== null}
                                onClick={() => void handleQuickPdfDownload(entry)}
                                aria-label={`Download PDF for ${entry.title}`}
                                className="no-print inline-flex min-h-[38px] items-center gap-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)] disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                {downloadingPdfId === entry.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span>{downloadingPdfId === entry.id ? '...' : 'PDF'}</span>
                              </button>

                              <a
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Visit original page for ${entry.title}`}
                                className="inline-flex min-h-[38px] items-center gap-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] whitespace-nowrap shrink-0"
                              >
                                <span>Original</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Standalone Reference PDF & Greek Alphabet Chart from interest.htm */}
              {EXTRA_STUDY_FILES.length > 0 && (
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--color-hairline)] pt-5 text-xs text-[var(--color-ink-muted)]">
                  <span className="font-mono text-[var(--color-ink)]">Reference Charts &amp; PDFs:</span>
                  {EXTRA_STUDY_FILES.map((file) => {
                    const safeFileHref = file.url.startsWith('/')
                      ? assetUrl(file.url)
                      : isSafeExternalUrl(file.url)
                        ? file.url
                        : 'https://www.wiebefamily.org/interest.htm';
                    return (
                      <a
                        key={file.filename}
                        href={safeFileHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[var(--color-accent-text)] hover:underline underline-offset-4"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {file.title} ({file.kind})
                        </span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Section 03: Short Video Teachings (3 Editorial Plates + Complete 65-Video Index) */}
          <section
            id="videos"
            aria-labelledby="videos-heading"
            className="cv-auto scroll-mt-20 border-b border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/55 py-16 sm:py-20"
          >
            <div className="mx-auto max-w-[92.5rem] px-4 sm:px-6 lg:px-8 xl:px-10">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-3xl">
                  <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
                    03. Short Video Teachings ({ALL_VIDEO_TEACHINGS.length} Individual Videos)
                  </p>
                  <h2
                    id="videos-heading"
                    className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)] sm:text-4xl"
                  >
                    Focused Biblical &amp; Worldview Briefings
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-[var(--color-ink-muted)]">
                    Every teaching video indexed on <span className="font-mono text-sm text-[var(--color-ink)]">interest.htm</span> from
                    Garth D. Wiebe&apos;s YouTube (<span className="font-mono text-sm text-[var(--color-ink)]">@GarthDWiebe</span>) and Vimeo channels,
                    searchable below with exact runtimes and Spanish editions.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <a
                    href="https://www.youtube.com/@GarthDWiebe"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--color-accent-text)] transition-colors hover:text-[var(--color-accent-text-hover)] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    <span>YouTube Channel</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="https://vimeo.com/garthdwiebe"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    <span>Vimeo Mirror</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
                {VIDEO_SERIES.map((series) => {
                  const safeHref = isSafeExternalUrl(series.url)
                    ? series.url
                    : 'https://www.youtube.com/@GarthDWiebe';

                  return (
                    <article
                      key={series.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5"
                    >
                      <div>
                        <EditorialImage
                          src={series.imageUrl}
                          alt={series.imageAlt}
                          aspect="4/3"
                          fallbackType={series.fallbackType}
                          fallbackLabel={`${series.seriesCode} · ${series.topic}`}
                        />

                        <div className="mt-5 flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                          <span className="font-mono">{series.seriesCode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{series.episodeCount}</span>
                        </div>

                        <h3 className="mt-2 font-serif text-xl font-medium text-[var(--color-ink)]">
                          {series.title}
                        </h3>

                        <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                          {series.summary}
                        </p>

                        <ul className="mt-4 space-y-1.5 border-t border-[var(--color-hairline)] pt-4 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                          {series.highlights.map((point) => (
                            <li key={point} className="flex items-start gap-2">
                              <span className="text-[var(--color-accent-text)]" aria-hidden="true">—</span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 border-t border-[var(--color-hairline)] pt-4">
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--color-accent-text)] transition-colors hover:text-[var(--color-accent-text-hover)] hover:underline hover:underline-offset-4 whitespace-nowrap"
                        >
                          <span>Watch Playlist on YouTube</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Complete Searchable 65-Video Index from interest.htm */}
              <div className="mt-12 rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-[var(--color-ink)]">
                      Complete Video Directory ({ALL_VIDEO_TEACHINGS.length} Videos)
                    </h3>
                    <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                      Direct YouTube links for every video listed on interest.htm, including the 18-part Marriage &amp; Divorce series and healing Q&amp;As.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-72 xl:w-80">
                    <label htmlFor="video-search" className="sr-only">
                      Filter teaching videos
                    </label>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="video-search"
                      type="search"
                      value={videoSearch}
                      onChange={(e) => setVideoSearch(e.target.value)}
                      placeholder={`Filter ${ALL_VIDEO_TEACHINGS.length} videos...`}
                      className="block min-h-[38px] w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] py-1.5 pr-8 pl-9 text-xs text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 focus:border-[var(--color-accent-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25"
                    />
                    {videoSearch && (
                      <button
                        type="button"
                        onClick={() => setVideoSearch('')}
                        aria-label="Clear video filter"
                        className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {displayedVideos.length === 0 ? (
                  <div className="mt-5 border-t border-[var(--color-hairline)] py-8 text-center">
                    <p className="text-sm text-[var(--color-ink-muted)]">
                      No teaching videos matched &ldquo;{deferredVideoSearch.trim()}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setVideoSearch('')}
                      className="mt-3 inline-flex min-h-[36px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent-text)]"
                    >
                      Clear Video Filter
                    </button>
                  </div>
                ) : (
                  <ul className="mt-5 grid grid-cols-1 border-t border-[var(--color-hairline)] md:grid-cols-2 md:gap-x-8 2xl:grid-cols-3 2xl:gap-x-8">
                    {displayedVideos.map((video) => {
                      const safeVideoUrl = isSafeExternalUrl(video.url)
                        ? video.url
                        : 'https://www.youtube.com/@GarthDWiebe';
                      const safeSpanishUrl =
                        video.spanishUrl && isSafeExternalUrl(video.spanishUrl)
                          ? video.spanishUrl
                          : null;
                      return (
                        <li
                          key={`${video.index}-${video.url}`}
                          className="flex items-baseline justify-between gap-3 border-b border-[var(--color-hairline)] py-3"
                        >
                          <div className="min-w-0">
                            <a
                              href={safeVideoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group inline-flex items-baseline gap-1.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent-text)]"
                            >
                              <Play className="mt-1 h-3 w-3 shrink-0 text-[var(--color-accent-text)]" aria-hidden="true" />
                              <span>{video.title}</span>
                            </a>
                            {(video.note || safeSpanishUrl) && (
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 pl-4.5 text-[11px] text-[var(--color-ink-muted)]">
                                {video.note && <span>{video.note}</span>}
                                {safeSpanishUrl && (
                                  <a
                                    href={safeSpanishUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[var(--color-accent-text)] hover:underline"
                                  >
                                    Spanish Edition
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                          {video.duration && (
                            <span className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums shrink-0">
                              {video.duration}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {!deferredVideoSearch.trim() && filteredVideos.length > 12 && (
                  <div className="mt-5 pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllVideos((prev) => !prev)}
                      className="inline-flex min-h-[38px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-4 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)]"
                    >
                      {showAllVideos
                        ? 'Show Compact Video List'
                        : `Show All ${filteredVideos.length} Teaching Videos`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 04: Complete Curated External Resources & Internet Pointers Directory */}
          <section
            id="resources"
            aria-labelledby="resources-heading"
            className="cv-auto scroll-mt-20 border-b border-[var(--color-hairline)] py-16 sm:py-20"
          >
            <div className="mx-auto max-w-[92.5rem] px-4 sm:px-6 lg:px-8 xl:px-10">
              <div className="max-w-3xl">
                <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
                  04. Internet Pointers of Interest ({totalDirectoryLinks} Verified Links)
                </p>
                <h2
                  id="resources-heading"
                  className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)] sm:text-4xl"
                >
                  Creation Science, Ministries, Homeschooling &amp; Family Links
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--color-ink-muted)]">
                  Preserving every organization, apologetics ministry, Massachusetts homeschooling group,
                  arts guild, Nathan&apos;s GHT Study Tool, and family link curated on{' '}
                  <span className="font-mono text-sm text-[var(--color-ink)]">interest.htm</span>.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2 2xl:grid-cols-4 2xl:gap-8">
                {CURATED_LINKS.map((group) => (
                  <div
                    key={group.id}
                    className="border-t border-[var(--color-hairline)] pt-6"
                  >
                    <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                      {group.index}. {group.title}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {group.description}
                    </p>

                    <ul className="mt-5 divide-y divide-[var(--color-hairline)]">
                      {group.links.map((link) => {
                        const safeHref = isSafeExternalUrl(link.url)
                          ? link.url
                          : 'https://www.wiebefamily.org/interest.htm';

                        return (
                          <li key={link.title} className="py-3.5">
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group inline-flex items-baseline gap-1.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent-text)]"
                            >
                              <span>{link.title}</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 shrink-0 text-[var(--color-ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--color-accent-text)]"
                                aria-hidden="true"
                              />
                            </a>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                              {link.note}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Provenance & Wiebe Family History Section */}
          <section
            id="about"
            aria-labelledby="about-heading"
            className="cv-auto scroll-mt-20 border-b border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/55 py-16 sm:py-20"
          >
            <div className="mx-auto max-w-[92.5rem] px-4 sm:px-6 lg:px-8 xl:px-10">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 xl:gap-14">
                <div className="lg:col-span-5">
                  <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
                    Wiebe Family Heritage
                  </p>
                  <h2
                    id="about-heading"
                    className="mt-2 max-w-md font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)]"
                  >
                    Online Since 1996, Built for 2026 Web Standards
                  </h2>
                </div>

                <div className="max-w-3xl space-y-4 text-base leading-relaxed text-[var(--color-ink-muted)] lg:col-span-7">
                  <p>
                    Originally launched in 1996 on Ultranet before moving to{' '}
                    <span className="font-mono text-sm text-[var(--color-ink)]">wiebefamily.org</span>,
                    this site has been maintained from Maynard, Massachusetts by{' '}
                    <strong className="font-medium text-[var(--color-ink)]">
                      Garth D. and BonnieJean P. Wiebe
                    </strong>{' '}
                    as both a family home—documenting their six children (Devan, Joel, Nathan, Shelton,
                    Adriel, and Garrett)—and a public-domain library of Garth&apos;s scriptural studies,
                    live sound/music notes, and computer hardware engineering reflections.
                  </p>
                  <p>
                    This modernized archive preserves all 107 legacy{' '}
                    <span className="font-mono text-sm text-[var(--color-ink)]">.htm</span> and{' '}
                    <span className="font-mono text-sm text-[var(--color-ink)]">.txt</span> paths via
                    permanent 301 redirects, serves all {FULL_WRITINGS_CATALOG.length} full verbatim texts
                    on demand without inflating initial load time, and provides full-text search across every
                    word, Strong&apos;s Greek-to-English word matching, saved verses &amp; essays with study notes,
                    and full-Unicode Greek PDF export.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 05: Secure Contact Form */}
          <div className="cv-auto">
            <SecureContactForm />
          </div>
        </main>

        {/* Quiet Archival Footer */}
        <footer className="border-t border-[var(--color-hairline)] bg-[var(--color-paper)] py-10">
          <div className="mx-auto flex max-w-[92.5rem] flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 xl:px-10">
            <div>
              <p className="font-serif text-base font-medium text-[var(--color-ink)]">
                Wiebe Family Archive
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                Garth D. &amp; BonnieJean P. Wiebe · Maynard, Massachusetts · Public-domain writings online since 1996.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[var(--color-ink-muted)]">
              <a href="#translations" className="hover:text-[var(--color-ink)] whitespace-nowrap">
                GHT Translation
              </a>
              <a href="#writings" className="hover:text-[var(--color-ink)] whitespace-nowrap">
                Writings ({FULL_WRITINGS_CATALOG.length})
              </a>
              <a href="#videos" className="hover:text-[var(--color-ink)] whitespace-nowrap">
                Videos ({ALL_VIDEO_TEACHINGS.length})
              </a>
              <a href="#resources" className="hover:text-[var(--color-ink)] whitespace-nowrap">
                Directory
              </a>
              <a href="#contact" className="hover:text-[var(--color-ink)] whitespace-nowrap">
                Contact
              </a>
              <button
                type="button"
                onClick={() => setShortcutsModalOpen(true)}
                className="hover:text-[var(--color-ink)] whitespace-nowrap"
              >
                Shortcuts (?)
              </button>
              <a
                href="https://www.wiebefamily.org/interest.htm"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--color-accent-text)] whitespace-nowrap"
              >
                <span>Original Site</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Quiet Floating Back-to-Top Button (automatically yields when modals or GHT word inspector are open) */}
      {showBackToTop &&
        !activeArticle &&
        !bookmarksModalOpen &&
        !quickJumpOpen &&
        !concordanceRequest &&
        !shortcutsModalOpen &&
        !scriptureIndexOpen &&
        !ghtInsightOpen && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="no-print fixed right-5 bottom-5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-md transition-colors hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

      {/* Lazy-Loaded Study Modals (fetched on demand so initial page load stays light) */}
      <ErrorBoundary
        variant="modal"
        onReset={() => {
          setQuickJumpOpen(false);
          setConcordanceRequest(null);
          setBookmarksModalOpen(false);
          setShortcutsModalOpen(false);
          setScriptureIndexOpen(false);
          if (activeArticle) closeArticle();
        }}
      >
        <Suspense fallback={null}>
          {quickJumpOpen && (
            <QuickJumpModal
              open={quickJumpOpen}
              onClose={() => setQuickJumpOpen(false)}
              onJumpToGht={handleJumpToGht}
              onOpenArticle={(entry, searchHint) => {
                setConcordanceRequest(null);
                openArticle(entry, false, searchHint);
              }}
              onOpenConcordance={(code, greekWord) => setConcordanceRequest({ code, greekWord })}
            />
          )}

          {scriptureIndexOpen && (
            <ScriptureIndexModal
              isTopmost={
                !quickJumpOpen &&
                !shortcutsModalOpen &&
                !concordanceRequest &&
                !activeArticle &&
                !bookmarksModalOpen
              }
              onClose={() => setScriptureIndexOpen(false)}
              onOpenArticle={(entry, searchHint) => openArticle(entry, false, searchHint)}
              onJumpToGhtBook={(bookId, bookName) => {
                handleJumpToGht({
                  bookId,
                  chapter: 1,
                  label: `Read ${bookName} in GHT`,
                });
              }}
            />
          )}

          {concordanceRequest && (
            <StrongsConcordanceModal
              code={concordanceRequest.code}
              initialGreekWord={concordanceRequest.greekWord}
              isTopmost={!quickJumpOpen && !shortcutsModalOpen}
              onClose={() => setConcordanceRequest(null)}
              onOpenEssay={(articleId, searchHint) => {
                const target = FULL_WRITINGS_CATALOG.find((entry) => entry.id === articleId);
                if (target) openArticle(target, false, searchHint);
              }}
              onJumpToVerse={(bookId, chapter, reference) => {
                handleJumpToGht({
                  bookId,
                  chapter,
                  query: reference,
                  label: reference,
                });
              }}
            />
          )}

          {activeArticle && (
            <ArticleReaderModal
              article={activeArticle}
              initialSearchQuery={readerSearchHint}
              theme={theme}
              onCycleTheme={toggleTheme}
              isTopmost={
                !quickJumpOpen &&
                !concordanceRequest &&
                !shortcutsModalOpen &&
                !bookmarksModalOpen &&
                !scriptureIndexOpen
              }
              onClose={closeArticle}
              onSelectArticle={(nextEntry) => openArticle(nextEntry, true)}
              isBookmarked={savedIds.includes(activeArticle.id)}
              onToggleBookmark={toggleBookmark}
              essayNote={essayNotes[activeArticle.id] ?? ''}
              onUpdateEssayNote={handleUpdateEssayNote}
              onJumpToGht={handleJumpToGht}
              onOpenConcordance={(code, greekWord) => setConcordanceRequest({ code, greekWord })}
              savedVerses={savedVerses}
              onToggleVerseBookmark={handleToggleVerseBookmark}
            />
          )}

          {bookmarksModalOpen && (
            <StudyBookmarksModal
              open={bookmarksModalOpen}
              isTopmost={
                !quickJumpOpen &&
                !concordanceRequest &&
                !shortcutsModalOpen &&
                !scriptureIndexOpen &&
                !activeArticle
              }
              initialTab={bookmarksModalTab}
              onClose={() => setBookmarksModalOpen(false)}
              savedVerses={savedVerses}
              onRemoveVerse={handleRemoveSavedVerse}
              onUpdateVerseNote={handleUpdateVerseNote}
              onUpdateVerseTag={handleUpdateVerseTag}
              onJumpToVerse={handleJumpToSavedVerse}
              savedEssayIds={savedIds}
              essayNotes={essayNotes}
              onUpdateEssayNote={handleUpdateEssayNote}
              onRemoveEssay={toggleBookmark}
              onOpenEssay={(entry) => openArticle(entry)}
              onImportBackup={handleImportStudyBackup}
              onJumpToReference={(ref) => {
                const verseSpec =
                  ref.endVerse && ref.endVerse > ref.verse ? `${ref.verse}-${ref.endVerse}` : `${ref.verse}`;
                handleJumpToGht({
                  bookId: ref.bookId,
                  chapter: ref.chapter,
                  query: `${ref.bookName} ${ref.chapter}:${verseSpec}`,
                  label: ref.raw,
                });
              }}
              onOpenConcordance={(code, greekWord) => setConcordanceRequest({ code, greekWord })}
            />
          )}

          {shortcutsModalOpen && (
            <KeyboardShortcutsModal
              open={shortcutsModalOpen}
              isTopmost={!quickJumpOpen}
              onClose={() => setShortcutsModalOpen(false)}
            />
          )}
        </Suspense>
      </ErrorBoundary>

      {/* Non-intrusive PWA Offline Mode Toast */}
      <OfflineIndicator />
    </div>
  );
}
