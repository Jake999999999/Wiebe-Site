import { Bookmark, BookOpen, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PWAInstallButton } from './PWAInstallButton';

const NAV_LINKS = [
  { href: '#translations', label: 'Translations' },
  { href: '#writings', label: 'Writings' },
  { href: '#videos', label: 'Videos' },
  { href: '#resources', label: 'Resources' },
  { href: '#about', label: 'About' },
] as const;

export type ArchiveTheme = 'light' | 'sepia' | 'dark';

interface NavbarProps {
  theme: ArchiveTheme;
  onToggleTheme: () => void;
  totalSavedCount: number;
  onOpenStudyList: () => void;
  onOpenQuickJump: () => void;
}

export function Navbar({
  theme,
  onToggleTheme,
  totalSavedCount,
  onOpenStudyList,
  onOpenQuickJump,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const nextThemeLabel =
    theme === 'light' ? 'Warm Sepia' : theme === 'sepia' ? 'Dark' : 'Light';
  const currentThemeLabel =
    theme === 'light' ? 'Light' : theme === 'sepia' ? 'Sepia' : 'Dark';

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (
          document.querySelector(
            '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [data-top-overlay="true"]',
          )
        ) {
          return;
        }
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--color-hairline)] bg-[var(--color-paper)]/95 backdrop-blur-sm transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-[92.5rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 xl:gap-6 xl:px-10">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-serif text-lg font-semibold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent-text)]"
        >
          Wiebe Family Archive
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 text-sm font-medium text-[var(--color-ink-muted)] xl:gap-7 2xl:gap-8"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[var(--color-ink)] hover:underline hover:decoration-[var(--color-accent-text)] hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent-text)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Quick-Jump Search + PWA Install + Study List Bookmarks + Theme Switch + Contact CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenQuickJump();
            }}
            aria-label="Open quick-jump archive search (Ctrl+K)"
            title="Quick-Jump Search (Ctrl+K or /)"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2.5 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors duration-150 hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)] sm:px-3"
          >
            <Search className="h-4 w-4 text-[var(--color-ink-muted)] shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden font-mono text-[10px] text-[var(--color-ink-muted)] xl:inline">
              Ctrl+K
            </kbd>
          </button>
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenStudyList();
            }}
            aria-label={`Open saved verses and essays (${totalSavedCount} saved)`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors duration-150 hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            <Bookmark
              className="h-4 w-4 text-[var(--color-accent-text)] shrink-0"
              fill={totalSavedCount > 0 ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Study List</span>
            <span className="font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums">
              ({totalSavedCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={`Reading theme: ${currentThemeLabel} — click for ${nextThemeLabel}`}
            aria-label={`Reading theme is ${currentThemeLabel}. Switch to ${nextThemeLabel} mode`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--color-ink)]/25 bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-ink)] shadow-xs transition-colors duration-150 hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
            ) : theme === 'sepia' ? (
              <BookOpen className="h-4 w-4 text-amber-800 shrink-0" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
            )}
            <span>{currentThemeLabel}</span>
          </button>

          <a
            href="#contact"
            className="hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            Contact
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-stone-wash)] lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="border-t border-[var(--color-hairline)] bg-[var(--color-paper)] px-4 py-3 lg:hidden"
        >
          <ul className="flex flex-col divide-y divide-[var(--color-hairline)]">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent-text)]"
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li className="pt-3 sm:hidden">
              <a
                href="#contact"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-bg-hover)]"
              >
                Contact
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
