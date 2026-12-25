import { Download, Share, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!showIOSGuide) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus({ preventScroll: true });
    };
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Wiebe Family Archive for offline reading"
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors duration-150 hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
      >
        <Download className="h-3.5 w-3.5 text-[var(--color-accent-text)] shrink-0" aria-hidden="true" />
        <span className="hidden xl:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install Wiebe Family Archive on iPhone or iPad"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors duration-150 hover:border-[var(--color-accent-text)] hover:text-[var(--color-accent-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
        >
          <Download className="h-3.5 w-3.5 text-[var(--color-accent-text)] shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Install</span>
        </button>

        {showIOSGuide &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-pwa-guide-title"
              data-top-overlay="true"
              className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
              onClick={() => setShowIOSGuide(false)}
            >
              <div
                className="w-full max-w-sm rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3
                    id="ios-pwa-guide-title"
                    className="font-serif text-lg font-medium text-[var(--color-ink)]"
                  >
                    Install on iPhone or iPad
                  </h3>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="Close installation instructions"
                    className="rounded-md p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-ink)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--color-accent-text)]">1.</span>
                    <span>
                      Tap the <strong className="text-[var(--color-ink)] inline-flex items-center gap-1"><Share className="h-3.5 w-3.5" aria-hidden="true" /> Share</strong> button in Safari&apos;s toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--color-accent-text)]">2.</span>
                    <span>
                      Scroll down and tap <strong className="text-[var(--color-ink)]">Add to Home Screen</strong> for full offline reading.
                    </span>
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="mt-5 min-h-[40px] w-full rounded-md bg-[var(--color-accent-bg)] py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)]"
                >
                  Done
                </button>
              </div>
            </div>,
            document.body,
          )}
      </>
    );
  }

  return null;
}
