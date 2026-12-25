import { ArrowUpRight, Maximize2, Play, X } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { isSafeExternalUrl } from '../data/archiveData';
import type { BlockNode, InlineNode, VerbatimArticleDocument } from '../types/verbatimArticle';
import { assetUrl } from '../utils/assetUrl';
import { findScriptureReferences, type ParsedScriptureRef } from '../utils/scriptureRefs';

type EssayTocItem = VerbatimArticleDocument['toc'][number];

export type ArticleFontStyle = 'serif' | 'sans';
export type ArticleTextSize = 'sm' | 'md' | 'lg';

interface VerbatimArticleRendererProps {
  blocks: BlockNode[];
  fontStyle?: ArticleFontStyle;
  textSize?: ArticleTextSize;
  /** Backwards-compatible alias if caller passes boolean largeText */
  largeText?: boolean;
  hasExplicitToc?: boolean;
  highlightQuery?: string;
  activeAnchor?: string | null;
  onOpenInternalSlug: (slug: string, anchor?: string) => void;
  onScrollToAnchor: (anchor: string) => void;
  onInspectStrongs: (code: string) => void;
  onInspectScripture?: (ref: ParsedScriptureRef) => void;
}

export function normalizeAnchorId(rawAnchor: string): string {
  const cleaned = rawAnchor.replace(/^#/, '').trim().toLowerCase();
  return `wfa-anchor-${encodeURIComponent(cleaned)}`;
}

function isSafeLocalAssetPath(url: string): boolean {
  return /^\/(?:media|downloads)\/[A-Za-z0-9._-]+$/.test(url);
}

function isSafeAssetOrLinkUrl(url: string): boolean {
  return isSafeLocalAssetPath(url) || isSafeExternalUrl(url);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getPlainBlockText(children: InlineNode[]): string {
  return children
    .map((n) => (n.type === 'text' ? n.text : n.type === 'link' ? n.text : ' '))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Detect legacy 1996 standalone bold/underlined section headers inside essays that lacked HTML <h1>-<h3> tags.
 */
function isDerivedSectionHeadingBlock(block: BlockNode, idx: number, totalBlocks: number): boolean {
  if (block.type !== 'paragraph' || totalBlocks < 10) return false;
  if (idx === 0) return false;
  const text = getPlainBlockText(block.children);
  if (text.length < 4 || text.length > 92) return false;
  if (/^\(\s*Garth/i.test(text) || /^By Garth/i.test(text)) return false;
  if (/^I grant this work/i.test(text)) return false;
  // Reject full sentences ending in period (except numbered headings like "1. Introduction")
  if (/[.!?]$/.test(text) && !/^(?:Part|Section|Point|Chapter|Question|Step)\s+\d+/i.test(text)) {
    return false;
  }

  const meaningfulNodes = block.children.filter(
    (c) => c.type !== 'br' && !(c.type === 'text' && c.text.trim() === ''),
  );
  if (meaningfulNodes.length === 0) return false;

  const allEmphasized = meaningfulNodes.every(
    (c) => (c.type === 'text' && Boolean(c.bold || c.underline)) || (c.type === 'link' && Boolean(c.bold)),
  );
  if (allEmphasized) return true;

  // Also detect clear explicit section labels (e.g. "Conclusion:", "Summary:", "Part 2 - ...")
  if (/^(?:Part\s+[0-9IVX]+|Section\s+[0-9IVX]+|Conclusion|Summary|Appendix|Introduction|Background)\s*[:–—-]/i.test(text)) {
    return true;
  }
  return false;
}

/**
 * Derive an outline for any essay. Returns the explicit HTML TOC when present,
 * or detects clean section headers in long legacy essays that omitted <h1>-<h3> tags.
 */
export function deriveEssayOutline(
  blocks: BlockNode[],
  existingToc: EssayTocItem[],
): EssayTocItem[] {
  if (existingToc && existingToc.length > 0) return existingToc;
  const derived: EssayTocItem[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (isDerivedSectionHeadingBlock(block, i, blocks.length)) {
      const text = getPlainBlockText((block as Extract<BlockNode, { type: 'paragraph' }>).children);
      derived.push({
        id: `derived-sec-${i}`,
        level: 2,
        text: text.replace(/:$/, ''),
      });
    }
  }
  return derived.length >= 2 ? derived : [];
}

/**
 * Detect Garth's archival byline / revision-history paragraph at the top of an essay
 * (e.g., "(Garth D. Wiebe, March 2015, added Android app links Nov. 2016...)").
 */
function isAuthorRevisionByline(block: BlockNode, idx: number): boolean {
  if (block.type !== 'paragraph' || idx > 2) return false;
  const text = getPlainBlockText(block.children);
  if (text.length < 15 || text.length > 900) return false;
  if (/^\(\s*(?:By\s+)?Garth\b/i.test(text) && text.endsWith(')')) return true;
  if (/^By\s+Garth\s+D\.?\s+Wiebe\b/i.test(text) && text.length < 220) return true;
  if (/^I grant this work to the public domain\./i.test(text)) return true;
  return false;
}

/**
 * Detect the single legacy floating "Top" button artifact from GHT.htm.
 */
function isLegacyTopButtonArtifact(block: BlockNode, idx: number): boolean {
  if (idx > 1 || block.type !== 'paragraph') return false;
  const text = getPlainBlockText(block.children);
  return text === 'Top' && Boolean(block.anchors?.includes('top_button'));
}

const STRONGS_TOKEN_REGEX = /\b([GH][1-9]\d{0,3})\b/g;
const RAW_URL_REGEX = /\bhttps?:\/\/[^\s<>"')\]]+/gi;

function normalizeCharForHighlight(ch: string): string {
  return ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

function highlightTextSegment(text: string, terms: string[], keyPrefix: string): React.ReactNode {
  if (!terms.length || !text) return text;

  const normTerms = Array.from(
    new Set(
      terms
        .map((t) => normalizeCharForHighlight(t).trim())
        .filter((t) => t.length >= 2),
    ),
  ).sort((a, b) => b.length - a.length);

  if (normTerms.length === 0) return text;

  // Build normalized string alongside exact character index mapping back to original `text`
  // so polytonic Greek diacritics and final sigma (ς/σ) highlight cleanly without altering Garth's text.
  let normStr = '';
  const normToOrigStart: number[] = [];
  const normToOrigEnd: number[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const normCh = normalizeCharForHighlight(ch);
    if (!normCh) {
      // Combining mark attached to the preceding base character: extend its original end span
      if (normToOrigEnd.length > 0) {
        normToOrigEnd[normToOrigEnd.length - 1] = i + 1;
      }
      continue;
    }
    for (let k = 0; k < normCh.length; k++) {
      normStr += normCh[k];
      normToOrigStart.push(i);
      normToOrigEnd.push(i + 1);
    }
  }

  const pattern = new RegExp(normTerms.map(escapeRegExp).join('|'), 'g');
  const ranges: { start: number; end: number }[] = [];
  let match: RegExpExecArray | null = null;

  while ((match = pattern.exec(normStr)) !== null) {
    if (!match[0]) break;
    const origStart = normToOrigStart[match.index];
    const origEnd = normToOrigEnd[match.index + match[0].length - 1];
    if (origStart !== undefined && origEnd !== undefined && origEnd > origStart) {
      ranges.push({ start: origStart, end: origEnd });
    }
  }

  if (ranges.length === 0) return text;

  const out: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach((r, idx) => {
    if (r.start < cursor) return;
    if (r.start > cursor) {
      out.push(<Fragment key={`${keyPrefix}-t-${idx}`}>{text.slice(cursor, r.start)}</Fragment>);
    }
    out.push(
      <mark
        key={`${keyPrefix}-m-${idx}`}
        data-search-hit="true"
        className="rounded-xs bg-amber-200/85 px-0.5 text-zinc-950 dark:bg-amber-400/35 dark:text-amber-100"
      >
        {text.slice(r.start, r.end)}
      </mark>,
    );
    cursor = r.end;
  });
  if (cursor < text.length) {
    out.push(<Fragment key={`${keyPrefix}-tail`}>{text.slice(cursor)}</Fragment>);
  }
  return out;
}

type InlineTokenSpan =
  | { kind: 'url'; start: number; end: number; url: string }
  | { kind: 'strongs'; start: number; end: number; code: string }
  | { kind: 'scripture'; start: number; end: number; ref: ParsedScriptureRef };

function renderRichTextWithStrongsAndHighlight(
  rawText: string,
  highlightTerms: string[],
  onInspectStrongs: (code: string) => void,
  onInspectScripture: ((ref: ParsedScriptureRef) => void) | undefined,
  keyPrefix: string,
): React.ReactNode {
  if (!rawText) return null;

  // Gracefully neutralize legacy 1996 non-functional JS toggle text without altering Garth's real prose
  const text = rawText.replace(/click here to show\/hide/gi, '(included below)');

  const spans: InlineTokenSpan[] = [];

  // 1. Auto-linkify safe raw https:// URLs in plain text
  if (text.includes('http://') || text.includes('https://')) {
    for (const match of text.matchAll(RAW_URL_REGEX)) {
      const rawUrl = match[0].replace(/[.,;:!?]+$/, '');
      if (isSafeExternalUrl(rawUrl)) {
        const start = match.index ?? 0;
        spans.push({ kind: 'url', start, end: start + rawUrl.length, url: rawUrl });
      }
    }
  }

  // 2. Interactive Strong's Greek & Hebrew numbers (G1-G5624, H1-H8674)
  for (const match of text.matchAll(STRONGS_TOKEN_REGEX)) {
    const code = match[1];
    const start = match.index ?? 0;
    const num = parseInt(code.slice(1), 10);
    const validRange =
      (code.startsWith('G') && num >= 1 && num <= 5624) ||
      (code.startsWith('H') && num >= 1 && num <= 8674);
    if (validRange) {
      spans.push({ kind: 'strongs', start, end: start + code.length, code });
    }
  }

  // 3. Interactive New Testament Scripture references (Eph 2:8, 1 Cor 12:9-10, John 3:16, etc.)
  if (onInspectScripture && text.includes(':')) {
    for (const ref of findScriptureReferences(text)) {
      spans.push({ kind: 'scripture', start: ref.start, end: ref.end, ref });
    }
  }

  if (spans.length === 0) {
    return highlightTextSegment(text, highlightTerms, keyPrefix);
  }

  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const out: React.ReactNode[] = [];
  let lastIndex = 0;

  spans.forEach((span, idx) => {
    if (span.start < lastIndex) return; // skip overlapping span

    if (span.start > lastIndex) {
      out.push(
        <Fragment key={`${keyPrefix}-pre-${idx}`}>
          {highlightTextSegment(text.slice(lastIndex, span.start), highlightTerms, `${keyPrefix}-p-${idx}`)}
        </Fragment>,
      );
    }

    if (span.kind === 'url') {
      out.push(
        <a
          key={`${keyPrefix}-url-${idx}`}
          href={span.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--color-accent-text)] underline decoration-[var(--color-accent-text)]/45 underline-offset-2 transition-colors hover:text-[var(--color-accent-text-hover)] break-all"
        >
          {highlightTextSegment(span.url, highlightTerms, `${keyPrefix}-u-${idx}`)}
        </a>,
      );
    } else if (span.kind === 'strongs') {
      out.push(
        <button
          key={`${keyPrefix}-str-${idx}`}
          type="button"
          onClick={() => onInspectStrongs(span.code)}
          title={`Inspect Strong's ${span.code} — Greek/Hebrew word & English translations`}
          className="mx-0.5 inline-flex items-baseline rounded border border-[var(--color-accent-text)]/35 bg-[var(--color-stone-wash)] px-1 py-0 font-mono text-[0.82em] font-medium text-[var(--color-accent-text)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-accent-bg)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-accent-text)]"
        >
          {highlightTextSegment(span.code, highlightTerms, `${keyPrefix}-sc-${idx}`)}
        </button>,
      );
    } else if (onInspectScripture) {
      out.push(
        <button
          key={`${keyPrefix}-ref-${idx}`}
          type="button"
          onClick={() => onInspectScripture(span.ref)}
          title={`Preview ${span.ref.bookName} ${span.ref.chapter}:${span.ref.verse}${span.ref.endVerse ? `-${span.ref.endVerse}` : ''} in GHT & Regular English`}
          className="inline rounded-xs border-b border-dotted border-[var(--color-accent-text)]/65 text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent-text)] hover:bg-[var(--color-stone-wash)] hover:text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-accent-text)]"
        >
          {highlightTextSegment(span.ref.raw, highlightTerms, `${keyPrefix}-rf-${idx}`)}
        </button>,
      );
    }

    lastIndex = span.end;
  });

  if (lastIndex < text.length) {
    out.push(
      <Fragment key={`${keyPrefix}-tail`}>
        {highlightTextSegment(text.slice(lastIndex), highlightTerms, `${keyPrefix}-tail`)}
      </Fragment>,
    );
  }

  return out;
}

function YouTubeClickCard({ videoId }: { videoId: string }) {
  const [loaded, setLoaded] = useState(false);
  const safeId = /^[a-zA-Z0-9_-]{6,20}$/.test(videoId) ? videoId : '';
  if (!safeId) return null;

  const watchUrl = `https://www.youtube.com/watch?v=${safeId}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1&rel=0`;

  if (loaded) {
    return (
      <div className="no-print my-6 overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-black aspect-video">
        <iframe
          src={embedUrl}
          title="Garth D. Wiebe Teaching Video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  return (
    <div className="no-print my-6 flex flex-col gap-3 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setLoaded(true)}
          aria-label="Play embedded teaching video"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-bg)] text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
        >
          <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
        </button>
        <div>
          <p className="text-sm font-medium text-[var(--color-ink)]">
            Companion Teaching Video
          </p>
          <p className="font-mono text-xs text-[var(--color-ink-muted)]">
            Click play to load YouTube embed (privacy-enhanced mode)
          </p>
        </div>
      </div>

      <a
        href={watchUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[var(--color-accent-text)] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
      >
        <span>Watch on YouTube</span>
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
}

interface RenderCtx {
  proseClass: string;
  highlightTerms: string[];
  activeAnchor: string | null;
  derivedHeadingSet: Set<number>;
  onOpenInternalSlug: (slug: string, anchor?: string) => void;
  onScrollToAnchor: (anchor: string) => void;
  onInspectStrongs: (code: string) => void;
  onInspectScripture?: (ref: ParsedScriptureRef) => void;
  onOpenLightbox: (img: { src: string; alt: string }) => void;
}

function renderInlineNodes(nodes: InlineNode[], ctx: RenderCtx, keyPrefix: string) {
  return nodes.map((node, idx) => {
    if (node.type === 'br') {
      return <br key={idx} />;
    }

    if (node.type === 'link') {
      if (node.internalSlug === '__unavailable_legacy__') {
        return (
          <span
            key={idx}
            title="This legacy page was already unavailable (HTTP 404) on the original wiebefamily.org archive."
            className="inline-flex items-baseline gap-1 text-[var(--color-ink-muted)]"
          >
            <span className="line-through decoration-[var(--color-hairline)]">
              {highlightTextSegment(node.text, ctx.highlightTerms, `${keyPrefix}-ul-${idx}`)}
            </span>
            <span className="font-mono text-[11px] opacity-80">(unavailable in legacy archive)</span>
          </span>
        );
      }

      if (node.internalSlug) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => ctx.onOpenInternalSlug(node.internalSlug!, node.anchor)}
            className={`inline text-left text-[var(--color-accent-text)] underline decoration-[var(--color-accent-text)]/45 underline-offset-2 transition-colors hover:text-[var(--color-accent-text-hover)] hover:decoration-[var(--color-accent-text-hover)] ${
              node.bold ? 'font-semibold' : ''
            } ${node.italic ? 'italic' : ''}`}
          >
            {highlightTextSegment(node.text, ctx.highlightTerms, `${keyPrefix}-il-${idx}`)}
          </button>
        );
      }

      if (node.href.startsWith('#') || node.anchor) {
        const targetAnchor = node.anchor || node.href.slice(1);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => ctx.onScrollToAnchor(targetAnchor)}
            className={`inline text-left text-[var(--color-accent-text)] underline decoration-[var(--color-accent-text)]/45 underline-offset-2 transition-colors hover:text-[var(--color-accent-text-hover)] ${
              node.bold ? 'font-semibold' : ''
            } ${node.italic ? 'italic' : ''}`}
          >
            {highlightTextSegment(node.text, ctx.highlightTerms, `${keyPrefix}-al-${idx}`)}
          </button>
        );
      }

      if (!isSafeAssetOrLinkUrl(node.href)) {
        return (
          <Fragment key={idx}>
            {highlightTextSegment(node.text, ctx.highlightTerms, `${keyPrefix}-tx-${idx}`)}
          </Fragment>
        );
      }

      return (
        <a
          key={idx}
          href={assetUrl(node.href)}
          target="_blank"
          rel="noopener noreferrer"
          className={`text-[var(--color-accent-text)] underline decoration-[var(--color-accent-text)]/45 underline-offset-2 transition-colors hover:text-[var(--color-accent-text-hover)] break-words ${
            node.bold ? 'font-semibold' : ''
          } ${node.italic ? 'italic' : ''}`}
        >
          {highlightTextSegment(node.text, ctx.highlightTerms, `${keyPrefix}-el-${idx}`)}
        </a>
      );
    }

    let content: React.ReactNode = renderRichTextWithStrongsAndHighlight(
      node.text,
      ctx.highlightTerms,
      ctx.onInspectStrongs,
      ctx.onInspectScripture,
      `${keyPrefix}-n-${idx}`,
    );

    if (node.code) {
      content = (
        <code className="rounded bg-[var(--color-stone-wash)] px-1.5 py-0.5 font-mono text-[0.88em]">
          {content}
        </code>
      );
    }
    if (node.underline) content = <span className="underline decoration-[var(--color-ink)]/40 underline-offset-2">{content}</span>;
    if (node.strike) content = <span className="line-through opacity-75">{content}</span>;
    if (node.italic) content = <em>{content}</em>;
    if (node.bold) content = <strong className="font-semibold text-[var(--color-ink)]">{content}</strong>;
    if (node.sup) content = <sup>{content}</sup>;
    if (node.sub) content = <sub>{content}</sub>;

    return <Fragment key={idx}>{content}</Fragment>;
  });
}

function renderAnchorMarkers(anchors?: string[]) {
  if (!anchors || anchors.length === 0) return null;
  return anchors.map((anchor) => (
    <span
      key={anchor}
      id={normalizeAnchorId(anchor)}
      data-raw-anchor={anchor.toLowerCase()}
      aria-hidden="true"
      className="pointer-events-none block h-0 scroll-mt-10"
    />
  ));
}

function isBlockTargetedByAnchor(
  block: BlockNode,
  activeAnchor: string | null,
  derivedId?: string,
): boolean {
  if (!activeAnchor) return false;
  const target = activeAnchor.replace(/^#/, '').trim().toLowerCase();
  if (!target) return false;
  if (derivedId && derivedId.toLowerCase() === target) return true;
  if ('id' in block && block.id && block.id.toLowerCase() === target) return true;
  if (block.anchors?.some((a) => a.trim().toLowerCase() === target)) return true;
  return false;
}

function renderBlock(
  block: BlockNode,
  key: string | number,
  ctx: RenderCtx,
  topLevelIndex?: number,
): React.ReactNode {
  if (typeof topLevelIndex === 'number' && isLegacyTopButtonArtifact(block, topLevelIndex)) {
    return null;
  }

  const isDerivedHeading =
    typeof topLevelIndex === 'number' && ctx.derivedHeadingSet.has(topLevelIndex);
  const derivedId = isDerivedHeading ? `derived-sec-${topLevelIndex}` : undefined;

  const targeted = isBlockTargetedByAnchor(block, ctx.activeAnchor, derivedId);
  const targetHighlightClass = targeted
    ? 'rounded-md bg-amber-100/70 px-2.5 py-1.5 ring-1 ring-amber-400/60 transition-colors dark:bg-amber-900/25 dark:ring-amber-600/50'
    : '';

  const anchorSpans = renderAnchorMarkers(block.anchors);

  switch (block.type) {
    case 'heading': {
      const content = renderInlineNodes(block.children, ctx, `h-${key}`);
      if (block.level === 1 || block.level === 2) {
        return (
          <Fragment key={key}>
            {anchorSpans}
            <h3
              id={block.id}
              className={`scroll-mt-10 border-t border-[var(--color-hairline)]/60 pt-6 first:border-t-0 first:pt-0 font-serif text-xl font-medium leading-snug tracking-tight text-[var(--color-ink)] sm:text-2xl ${targetHighlightClass}`}
            >
              {content}
            </h3>
          </Fragment>
        );
      }
      if (block.level === 3) {
        return (
          <Fragment key={key}>
            {anchorSpans}
            <h4
              id={block.id}
              className={`scroll-mt-10 pt-4 font-serif text-lg font-medium leading-snug text-[var(--color-ink)] sm:text-xl ${targetHighlightClass}`}
            >
              {content}
            </h4>
          </Fragment>
        );
      }
      return (
        <Fragment key={key}>
          {anchorSpans}
          <h5
            id={block.id}
            className={`scroll-mt-10 pt-3 text-base font-semibold text-[var(--color-ink)] ${targetHighlightClass}`}
          >
            {content}
          </h5>
        </Fragment>
      );
    }

    case 'paragraph': {
      // Archival revision-history byline at the top of Garth's essays
      if (typeof topLevelIndex === 'number' && isAuthorRevisionByline(block, topLevelIndex)) {
        return (
          <Fragment key={key}>
            {anchorSpans}
            <div
              id={block.id}
              className={`my-4 max-w-[68ch] print:max-w-none rounded-r-lg border-l-2 border-[var(--color-accent-text)]/50 bg-[var(--color-stone-wash)]/55 px-4 py-3 text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-[13px] ${targetHighlightClass}`}
            >
              {renderInlineNodes(block.children, ctx, `p-${key}`)}
            </div>
          </Fragment>
        );
      }

      // Detected standalone bold/underlined section subheading inside essays without legacy <h2>/<h3> tags
      if (isDerivedHeading) {
        return (
          <Fragment key={key}>
            {anchorSpans}
            <h4
              id={derivedId || block.id}
              className={`scroll-mt-10 border-t border-[var(--color-hairline)]/50 pt-6 font-serif text-lg font-medium leading-snug text-[var(--color-ink)] sm:text-xl ${targetHighlightClass}`}
            >
              {renderInlineNodes(block.children, ctx, `p-${key}`)}
            </h4>
          </Fragment>
        );
      }

      return (
        <Fragment key={key}>
          {anchorSpans}
          <p
            id={block.id}
            className={`max-w-[68ch] print:max-w-none text-[var(--color-ink)] break-words ${ctx.proseClass} ${targetHighlightClass}`}
          >
            {renderInlineNodes(block.children, ctx, `p-${key}`)}
          </p>
        </Fragment>
      );
    }

    case 'blockquote':
      return (
        <Fragment key={key}>
          {anchorSpans}
          <blockquote
            className={`my-5 max-w-[66ch] print:max-w-none space-y-3 rounded-r-lg border-l-2 border-[var(--color-accent-text)]/50 bg-[var(--color-stone-wash)]/45 py-3.5 pr-5 pl-5 font-serif text-[var(--color-ink)]/90 ${targetHighlightClass}`}
          >
            {block.children.map((child, idx) => renderBlock(child, `${key}-bq-${idx}`, ctx))}
          </blockquote>
        </Fragment>
      );

    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Fragment key={key}>
          {anchorSpans}
          <Tag
            className={`max-w-[68ch] print:max-w-none space-y-2.5 pl-6 text-[var(--color-ink)] marker:text-[var(--color-ink-muted)] ${
              block.ordered ? 'list-decimal' : 'list-disc'
            } ${ctx.proseClass} ${targetHighlightClass}`}
          >
            {block.items.map((itemBlocks, itemIdx) => (
              <li key={`${key}-li-${itemIdx}`} className="space-y-2 pl-1">
                {itemBlocks.map((child, cIdx) =>
                  renderBlock(child, `${key}-li-${itemIdx}-${cIdx}`, ctx),
                )}
              </li>
            ))}
          </Tag>
        </Fragment>
      );
    }

    case 'table': {
      // Detect whether row 0 acts as a visual header row (either explicit <th> or all non-empty cells bold)
      const firstRow = block.rows[0];
      const firstRowLooksLikeHeader =
        Boolean(firstRow) &&
        firstRow.cells.some((c) => c.children.length > 0) &&
        firstRow.cells.every(
          (c) =>
            c.header ||
            c.children.length === 0 ||
            c.children.every((n) => (n.type === 'text' ? Boolean(n.bold) || n.text.trim() === '' : true)),
        );

      return (
        <Fragment key={key}>
          {anchorSpans}
          <div
            className={`my-6 overflow-x-auto rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xs ${targetHighlightClass}`}
          >
            <table className="min-w-full border-collapse text-left text-xs leading-relaxed sm:text-sm">
              <tbody>
                {block.rows.map((row, rIdx) => {
                  const isHeaderRow = rIdx === 0 && firstRowLooksLikeHeader;
                  return (
                    <tr
                      key={`${key}-tr-${rIdx}`}
                      className={`border-b border-[var(--color-hairline)] last:border-b-0 ${
                        isHeaderRow
                          ? 'bg-[var(--color-stone-wash)]'
                          : 'even:bg-[var(--color-paper)]/65'
                      }`}
                    >
                      {row.cells.map((cell, cIdx) => {
                        const isHeaderCell = cell.header || isHeaderRow;
                        const CellTag = isHeaderCell ? 'th' : 'td';
                        return (
                          <CellTag
                            key={`${key}-td-${rIdx}-${cIdx}`}
                            scope={isHeaderRow ? 'col' : undefined}
                            colSpan={cell.colSpan}
                            rowSpan={cell.rowSpan}
                            className={`border-r border-[var(--color-hairline)] px-3.5 py-2.5 align-top last:border-r-0 ${
                              isHeaderCell
                                ? 'bg-[var(--color-stone-wash)] font-semibold text-[var(--color-ink)]'
                                : 'text-[var(--color-ink)]'
                            }`}
                          >
                            {renderInlineNodes(cell.children, ctx, `t-${key}-${rIdx}-${cIdx}`)}
                          </CellTag>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Fragment>
      );
    }

    case 'pre':
      return (
        <Fragment key={key}>
          {anchorSpans}
          <div
            className={`my-5 overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] ${targetHighlightClass}`}
          >
            <div className="border-b border-[var(--color-hairline)] bg-[var(--color-stone-wash)]/75 px-3.5 py-1.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
              Structured Chart / Original Layout
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--color-ink)] sm:text-[13px]">
              {renderRichTextWithStrongsAndHighlight(
                block.text,
                ctx.highlightTerms,
                ctx.onInspectStrongs,
                ctx.onInspectScripture,
                `pre-${key}`,
              )}
            </pre>
          </div>
        </Fragment>
      );

    case 'hr':
      return (
        <Fragment key={key}>
          {anchorSpans}
          <hr className="my-8 border-t border-[var(--color-hairline)]" />
        </Fragment>
      );

    case 'youtube':
      return (
        <Fragment key={key}>
          {anchorSpans}
          <YouTubeClickCard videoId={block.videoId} />
        </Fragment>
      );

    case 'image': {
      if (!isSafeAssetOrLinkUrl(block.src)) return null;
      const resolvedSrc = assetUrl(block.src);
      const caption =
        block.alt && block.alt !== 'Archived diagram from wiebefamily.org' ? block.alt : '';
      return (
        <Fragment key={key}>
          {anchorSpans}
          <figure className="my-6 max-w-2xl">
            <button
              type="button"
              onClick={() => ctx.onOpenLightbox({ src: resolvedSrc, alt: block.alt })}
              aria-label={`Enlarge figure: ${caption || 'Archived diagram'}`}
              className="group relative block overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-white p-1.5 text-left transition-colors hover:border-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
            >
              <img
                src={resolvedSrc}
                alt={block.alt}
                loading="lazy"
                decoding="async"
                className="max-h-[480px] max-w-full rounded object-contain"
              />
              <span className="no-print pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded bg-zinc-900/75 px-2 py-1 font-mono text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span>Zoom</span>
              </span>
            </button>
            {caption && (
              <figcaption className="mt-2 font-serif text-xs italic text-[var(--color-ink-muted)]">
                {caption}
              </figcaption>
            )}
          </figure>
        </Fragment>
      );
    }

    default:
      return null;
  }
}

export function VerbatimArticleRenderer({
  blocks,
  fontStyle = 'serif',
  textSize,
  largeText = false,
  hasExplicitToc = false,
  highlightQuery,
  activeAnchor,
  onOpenInternalSlug,
  onScrollToAnchor,
  onInspectStrongs,
  onInspectScripture,
}: VerbatimArticleRendererProps) {
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);
  const lightboxPreviousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setLightboxImage(null);
  }, [blocks]);

  useEffect(() => {
    if (!lightboxImage) return;
    lightboxPreviousFocusRef.current = document.activeElement as HTMLElement | null;
    lightboxCloseRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      lightboxPreviousFocusRef.current?.focus({ preventScroll: true });
    };
  }, [lightboxImage]);

  const effectiveSize: ArticleTextSize = textSize ?? (largeText ? 'lg' : 'md');
  const sizeClass =
    effectiveSize === 'lg'
      ? 'text-[18px] sm:text-[19px] leading-[1.9]'
      : effectiveSize === 'sm'
        ? 'text-[15px] leading-[1.75]'
        : 'text-[16.5px] sm:text-[17px] leading-[1.85]';

  const familyClass = fontStyle === 'serif' ? 'font-serif' : 'font-sans';
  const proseClass = `${familyClass} ${sizeClass}`;

  const derivedHeadingSet = useMemo(() => {
    const set = new Set<number>();
    if (hasExplicitToc) return set;
    for (let i = 0; i < blocks.length; i++) {
      if (isDerivedSectionHeadingBlock(blocks[i], i, blocks.length)) {
        set.add(i);
      }
    }
    return set.size >= 2 ? set : new Set<number>();
  }, [blocks, hasExplicitToc]);

  const trimmedQ = (highlightQuery || '').trim();
  const highlightTerms =
    trimmedQ.length >= 2
      ? Array.from(
          new Set(
            trimmedQ
              .split(/\s+/)
              .map((t) => t.trim())
              .filter((t) => t.length >= 2),
          ),
        )
      : [];

  const ctx: RenderCtx = {
    proseClass,
    highlightTerms,
    activeAnchor: activeAnchor ?? null,
    derivedHeadingSet,
    onOpenInternalSlug,
    onScrollToAnchor,
    onInspectStrongs,
    onInspectScripture,
    onOpenLightbox: setLightboxImage,
  };

  return (
    <>
      <div className="space-y-4">
        {blocks.map((block, idx) => renderBlock(block, idx, ctx, idx))}
      </div>

      {/* High-Contrast In-Place Diagram & Figure Zoom Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged diagram view"
          data-top-overlay="true"
          onClick={() => setLightboxImage(null)}
          className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-5xl overflow-auto rounded-xl border border-zinc-700 bg-white p-3 shadow-2xl"
          >
            <button
              ref={lightboxCloseRef}
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close enlarged diagram"
              className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-300 bg-white/95 text-zinc-900 shadow-sm transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[80vh] max-w-full rounded object-contain"
            />
            {lightboxImage.alt && lightboxImage.alt !== 'Archived diagram from wiebefamily.org' && (
              <p className="mt-2 px-1 font-serif text-xs italic text-zinc-700">
                {lightboxImage.alt}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
