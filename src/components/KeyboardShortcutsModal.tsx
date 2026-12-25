import { Keyboard, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface KeyboardShortcutsModalProps {
  open: boolean;
  isTopmost?: boolean;
  onClose: () => void;
}

interface ShortcutRow {
  keys: string[];
  description: string;
}

interface ShortcutGroup {
  heading: string;
  items: ShortcutRow[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    heading: 'Navigation & Search',
    items: [
      { keys: ['⌘K', 'Ctrl+K'], description: 'Open Quick Jump (verses, Strong’s codes, & all 101 essays)' },
      { keys: ['/'], description: 'Open Quick Jump palette from anywhere on the page' },
      { keys: ['S'], description: 'Focus the 27-book GHT New Testament search box' },
      { keys: ['B'], description: 'Open Saved Study Library (bookmarked verses & essays)' },
      { keys: ['?'], description: 'Show or hide this keyboard shortcuts guide' },
    ],
  },
  {
    heading: 'GHT New Testament Reader',
    items: [
      { keys: ['['], description: 'Go to previous chapter in the current book' },
      { keys: [']'], description: 'Go to next chapter in the current book' },
      { keys: ['Alt+←', 'Alt+→'], description: 'Step backward or forward by chapter' },
      { keys: ['Shift+Click'], description: 'Select a contiguous multi-verse passage range' },
      { keys: ['Esc'], description: 'Close word inspector, passage selection bar, or open dialog' },
    ],
  },
  {
    heading: 'Verbatim Essay Reader',
    items: [
      { keys: ['⌘F', 'Ctrl+F'], description: 'Find words or phrases inside the open essay' },
      { keys: ['Enter', 'Shift+Enter'], description: 'Jump to next or previous search match in essay' },
      { keys: ['Esc'], description: 'Close verse/Strong’s preview, find bar, or reader modal' },
    ],
  },
];

export function KeyboardShortcutsModal({
  open,
  isTopmost = true,
  onClose,
}: KeyboardShortcutsModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isTopmostRef = useRef(isTopmost);
  isTopmostRef.current = isTopmost;

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTopmostRef.current) {
        if (document.querySelector('[data-top-overlay="true"]')) return;
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
      className="no-print fixed inset-0 z-[54] flex items-center justify-center bg-black/50 p-4 dark:bg-black/75 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--color-hairline)] bg-[var(--color-paper)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--color-hairline)] px-5 py-4 sm:px-7">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-xs text-[var(--color-ink-muted)]">
              <Keyboard className="h-3.5 w-3.5 text-[var(--color-accent-text)]" aria-hidden="true" />
              <span>Archive Study Controls</span>
            </p>
            <h2
              id="keyboard-shortcuts-title"
              className="mt-1 font-serif text-2xl font-medium text-[var(--color-ink)]"
            >
              Keyboard Shortcuts
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.heading} aria-label={group.heading}>
              <h3 className="font-mono text-xs font-medium text-[var(--color-accent-text)]">
                {group.heading}
              </h3>
              <dl className="mt-2.5 divide-y divide-[var(--color-hairline)] border-t border-b border-[var(--color-hairline)]">
                {group.items.map((item) => (
                  <div
                    key={`${group.heading}-${item.keys.join('-')}`}
                    className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <dt className="text-sm text-[var(--color-ink)]">{item.description}</dt>
                    <dd className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {item.keys.map((keyLabel, idx) => (
                        <span key={keyLabel} className="inline-flex items-center gap-1.5">
                          {idx > 0 && (
                            <span className="text-xs text-[var(--color-ink-muted)]">or</span>
                          )}
                          <kbd className="inline-flex min-h-[26px] min-w-[26px] items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--color-ink)] shadow-2xs whitespace-nowrap">
                            {keyLabel}
                          </kbd>
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            Single-key shortcuts pause automatically whenever you are typing inside a search field or personal study note.
          </p>
        </div>
      </div>
    </div>
  );
}
