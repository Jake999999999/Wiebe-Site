import { Fragment, type ReactNode } from 'react';

export type GhtNotationMode = 'readable' | 'highlights' | 'raw';

export type GhtGrammarKind =
  | 'genitive'
  | 'dative'
  | 'implied'
  | 'grammar-tag'
  | 'clarification'
  | 'compound'
  | 'dual-gloss'
  | 'negation';

export interface GhtGrammarTip {
  kind: GhtGrammarKind;
  title: string;
  plainSummary: string;
  alternates?: string[];
  suffixNote?: string;
  rawSample: string;
}

export const GHT_GRAMMAR_LEGEND: Record<
  'genitive' | 'dative' | 'implied' | 'compound' | 'dual-gloss',
  {
    label: string;
    title: string;
    plainSummary: string;
    sample: string;
  }
> = {
  genitive: {
    label: 'Source / "of"',
    title: 'Source or Possession (Greek Genitive)',
    plainSummary:
      'Shows belonging, source, or description ("of" or "from"). Hover or click any phrase to see its exact Greek case boundary.',
    sample: 'of{the authority}',
  },
  dative: {
    label: 'Recipient / "in, to"',
    title: 'Recipient, Place, or Means (Greek Dative)',
    plainSummary:
      'Shows who receives an action, where it happens, or the means used ("to", "in", or "by").',
    sample: 'in to{the sons}',
  },
  implied: {
    label: 'Implied word',
    title: 'Supplied English Word (Italics)',
    plainSummary:
      'Just like classic study Bibles, words in italics are not separate Greek words—they are implied by Greek grammar so English reads naturally.',
    sample: '[the] / [is]',
  },
  compound: {
    label: '1 Greek word',
    title: 'Single Greek Word Phrase',
    plainSummary:
      'Multiple English words that highlight together translate ONE single inflected or compound Greek word (preserving its exact tense, voice, and prefix).',
    sample: 'having-been-saved',
  },
  'dual-gloss': {
    label: 'Extra nuance',
    title: 'Richer Greek Word Nuances',
    plainSummary:
      'Words with a subtle dotted underline carry multiple English shades of meaning or a Greek ending (-ia, -sis). Click or hover to see all alternate translations.',
    sample: 'chief/ruler',
  },
};

type AstNode =
  | {
      type: 'case';
      caseKind: 'genitive' | 'dative';
      prefix: string;
      omitPrefixInReadable: boolean;
      children: AstNode[];
      raw: string;
    }
  | {
      type: 'bracket';
      subKind: 'implied' | 'grammar-tag' | 'clarification';
      content: string;
      raw: string;
    }
  | { type: 'text'; text: string };

// English prepositions after which Garth's literal case marker ("of{" or "to{") reads awkwardly when doubled
// (e.g., "in to{the sons}" -> "in the sons", "through of{faith}" -> "through faith").
// Notably excludes "out" so "out of{you}" stays "out of you"!
const REDUNDANT_OF_PREPOSITIONS =
  /\b(through|from|before|about|after|over|under|upon|without|apart-from|alongside|against|between|toward|into|until|for-the-sake|concerning)\s+$/i;
const REDUNDANT_TO_PREPOSITIONS = /\b(in|with|on|at|by|for)\s+$/i;

function parseGhtAst(input: string): AstNode[] {
  let i = 0;
  const len = input.length;

  function parseSegment(stopChar: string | null): AstNode[] {
    const nodes: AstNode[] = [];
    let buf = '';

    const flushBuf = () => {
      if (buf) {
        nodes.push({ type: 'text', text: buf });
        buf = '';
      }
    };

    while (i < len) {
      const ch = input[i];

      if (stopChar && ch === stopChar) {
        i++;
        break;
      }

      // Skip orphaned closing '}' when a Greek case phrase spans across a verse boundary
      // (e.g. Acts 15:25-26, 2 Cor 2:15-16, Gal 1:3-4, Rev 1:10-11)
      if (!stopChar && ch === '}') {
        i++;
        continue;
      }

      // Case markers: of{...}, Of{...}, to{...}, To{...}
      if (
        (ch === 'o' || ch === 'O' || ch === 't' || ch === 'T') &&
        i + 2 < len &&
        input[i + 2] === '{'
      ) {
        const two = input.slice(i, i + 2);
        const lower = two.toLowerCase();
        const prevChar = i > 0 ? input[i - 1] : ' ';
        const isWordBoundary = !/[A-Za-z]/.test(prevChar);

        if (isWordBoundary && (lower === 'of' || lower === 'to')) {
          const omitPrefixInReadable =
            lower === 'of'
              ? REDUNDANT_OF_PREPOSITIONS.test(buf)
              : REDUNDANT_TO_PREPOSITIONS.test(buf);

          flushBuf();
          const startIdx = i;
          i += 3;
          const children = parseSegment('}');
          const raw = input.slice(startIdx, i);
          nodes.push({
            type: 'case',
            caseKind: lower === 'of' ? 'genitive' : 'dative',
            prefix: two,
            omitPrefixInReadable,
            children,
            raw,
          });
          continue;
        }
      }

      // Bracketed markers: [...]
      if (ch === '[') {
        const closeIdx = input.indexOf(']', i + 1);
        if (closeIdx !== -1) {
          flushBuf();
          const inner = input.slice(i + 1, closeIdx);
          const raw = input.slice(i, closeIdx + 1);
          let subKind: 'implied' | 'grammar-tag' | 'clarification' = 'implied';
          const trimmedInner = inner.trim();
          if (
            /^(?:i\.e\.|e\.g\.|(?:greek|hebrew|latin)\s+translit\.?|translit\.?)/i.test(trimmedInner) ||
            trimmedInner.startsWith('/')
          ) {
            subKind = 'clarification';
          } else if (
            /^(?:plural|singular|feminine|masculine|neuter|latin|noun|adjective|adverb|verb|conjunction|participle|accusative|vocative|one|ing|ize|s|ed|er|ly|ness|(?:masculine|feminine|neuter|noun|adjective)\s+(?:plural|singular)|verb\s+(?:participle|imperative))$/i.test(
              trimmedInner,
            )
          ) {
            subKind = 'grammar-tag';
          }
          nodes.push({ type: 'bracket', subKind, content: inner, raw });
          i = closeIdx + 1;
          continue;
        }
      }

      buf += ch;
      i++;
    }

    flushBuf();
    return nodes;
  }

  return parseSegment(null);
}

/**
 * Detect Greek morphological endings Garth preserves (e.g. -ia, -ias, -sis, -effect)
 * and return a human-friendly word + learning explanation.
 */
function analyzeGreekSuffix(word: string): { display: string; suffixNote?: string } {
  if (/-ias?$/i.test(word)) {
    const stem = word.replace(/-ias?$/i, '');
    return {
      display: stem.replace(/-/g, ' '),
      suffixNote: 'Greek "-ia" ending: denotes an ongoing state, quality, or condition.',
    };
  }
  if (/-sis$/i.test(word)) {
    const stem = word.replace(/-sis$/i, '');
    return {
      display: stem.replace(/-/g, ' '),
      suffixNote: 'Greek "-sis" ending: denotes an active process or state of becoming.',
    };
  }
  if (/-effects?$/i.test(word)) {
    const isPlural = /s$/i.test(word);
    return {
      display: word.replace(/-/g, ' '),
      suffixNote: `Greek "-ma" ending${isPlural ? ' (plural)' : ''}: denotes the concrete result or effect of an action.`,
    };
  }
  return { display: word.replace(/-/g, ' ') };
}

interface RenderOpts {
  mode: GhtNotationMode;
  onSelectTip?: (tip: GhtGrammarTip) => void;
}

function renderInteractiveToken(
  key: string,
  content: ReactNode,
  tip: GhtGrammarTip,
  className: string,
  opts: RenderOpts,
): ReactNode {
  const tooltipText = tip.alternates?.length
    ? `${tip.title} — Also: ${tip.alternates.join(', ')}`
    : `${tip.title}: ${tip.plainSummary}`;

  if (!opts.onSelectTip) {
    return (
      <span key={key} title={tooltipText} className={className}>
        {content}
      </span>
    );
  }

  return (
    <span
      key={key}
      role="button"
      tabIndex={0}
      title={tooltipText}
      onClick={(e) => {
        e.stopPropagation();
        opts.onSelectTip?.(tip);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          opts.onSelectTip?.(tip);
        }
      }}
      className={`cursor-pointer transition-colors ${className}`}
    >
      {content}
    </span>
  );
}

function renderTextSegment(text: string, keyPrefix: string, opts: RenderOpts): ReactNode {
  if (!text) return null;
  const tokens = text.split(/(\s+)/);

  return tokens.map((tok, idx) => {
    if (!tok || /^\s+$/.test(tok)) {
      return <Fragment key={`${keyPrefix}-sp-${idx}`}>{tok}</Fragment>;
    }

    // Separate leading/trailing punctuation cleanly so NO extra space ever leaks before commas or periods
    const m = tok.match(/^([("'“‘«]*)(.+?)([)"'”’»,.;:!?]*)$/);
    if (!m) return <Fragment key={`${keyPrefix}-t-${idx}`}>{tok}</Fragment>;
    const [, lead, core, trail] = m;

    // 1. Bound Greek negation with underscores (e.g. does_not_take-according-to, he-is_not_being-enabled/empowered)
    if (core.includes('_')) {
      const hasSlash = core.includes('/') && !/^https?:/i.test(core) && !/^\d+\/\d+$/.test(core);
      const rawAlts = hasSlash ? core.split('/').filter(Boolean) : [core];
      const primaryAnalyzed = analyzeGreekSuffix(rawAlts[0].replace(/_/g, '-'));
      const lastAnalyzed =
        rawAlts.length >= 2 ? analyzeGreekSuffix(rawAlts[rawAlts.length - 1].replace(/_/g, '-')) : primaryAnalyzed;
      const alternates =
        rawAlts.length >= 2
          ? rawAlts
              .slice(1)
              .map((alt) => analyzeGreekSuffix(alt.replace(/_/g, '-')).display)
              .filter(Boolean)
          : undefined;
      const suffixNote = primaryAnalyzed.suffixNote || lastAnalyzed.suffixNote;

      const tip: GhtGrammarTip = {
        kind: 'negation',
        title: alternates?.length
          ? `Bound Greek Negation — "${primaryAnalyzed.display}"`
          : 'Bound Greek Negation',
        plainSummary:
          'In Koine Greek, the negative particle is tightly bound to this exact verb phrase rather than the rest of the sentence.',
        alternates,
        suffixNote,
        rawSample: core,
      };
      const cls =
        opts.mode === 'highlights'
          ? 'rounded-xs bg-rose-500/10 px-0.5 border-b border-dotted border-rose-500/50 dark:bg-rose-400/15'
          : 'rounded-xs border-b border-dotted border-rose-500/45 hover:bg-rose-500/10';
      return (
        <Fragment key={`${keyPrefix}-neg-${idx}`}>
          {lead}
          {renderInteractiveToken(`${keyPrefix}-negi-${idx}`, primaryAnalyzed.display, tip, cls, opts)}
          {trail}
        </Fragment>
      );
    }

    // 2. Dual / Multi-nuance Greek gloss (e.g. chief/ruler, unpersuade/stubborn/noncompliant-ia, grace/favor)
    if (core.includes('/') && !/^https?:/i.test(core) && !/^\d+\/\d+$/.test(core)) {
      const rawAlts = core.split('/').filter(Boolean);
      if (rawAlts.length >= 2) {
        // Check if the final part carries a Greek suffix like -ia or -sis that applies to the word
        const lastAnalyzed = analyzeGreekSuffix(rawAlts[rawAlts.length - 1]);
        const primaryAnalyzed = analyzeGreekSuffix(rawAlts[0]);
        const alternates = rawAlts
          .slice(1)
          .map((alt) => analyzeGreekSuffix(alt).display)
          .filter(Boolean);
        const suffixNote = primaryAnalyzed.suffixNote || lastAnalyzed.suffixNote;

        const tip: GhtGrammarTip = {
          kind: 'dual-gloss',
          title: `Greek Word Nuances — "${primaryAnalyzed.display}"`,
          plainSummary:
            'No single English word captures the full range of this Greek term. Garth lists its core shades of meaning so you can grasp the full idea.',
          alternates,
          suffixNote,
          rawSample: core,
        };

        const cls =
          opts.mode === 'highlights'
            ? 'rounded-xs border-b border-dotted border-[var(--color-accent-text)]/70 bg-[var(--color-stone-wash)]/70 px-0.5 hover:bg-[var(--color-stone-wash)]'
            : 'rounded-xs border-b border-dotted border-[var(--color-accent-text)]/55 hover:bg-[var(--color-stone-wash)]';

        return (
          <Fragment key={`${keyPrefix}-dg-${idx}`}>
            {lead}
            {renderInteractiveToken(
              `${keyPrefix}-dgi-${idx}`,
              primaryAnalyzed.display,
              tip,
              cls,
              opts,
            )}
            {trail}
          </Fragment>
        );
      }
    }

    // 3. Single inflected or compound Greek word (e.g. fall-aside-effects, walk-around, desire-upon-ias)
    if (core.includes('-') && core.length > 2 && !/^-+$/.test(core)) {
      const analyzed = analyzeGreekSuffix(core);
      const tip: GhtGrammarTip = {
        kind: 'compound',
        title: `One Greek Word — "${analyzed.display}"`,
        plainSummary:
          'All of these English words translate a single Koine Greek word, preserving its exact prefix, tense, or voice.',
        suffixNote: analyzed.suffixNote,
        rawSample: core,
      };

      // In Readable Study mode: ultra-clean normal text that softly groups on hover (or subtle dotted cue if it has a Greek -ia/-sis suffix).
      // In Grammar Highlights mode: soft subtle tint grouping the single Greek word cleanly.
      const cls =
        opts.mode === 'highlights'
          ? 'rounded-xs bg-[var(--color-stone-wash)]/80 px-0.5 border-b border-[var(--color-hairline)] hover:border-[var(--color-accent-text)]/60'
          : analyzed.suffixNote
            ? 'rounded-xs border-b border-dotted border-[var(--color-ink-muted)]/45 hover:bg-[var(--color-stone-wash)]'
            : 'rounded-xs hover:bg-[var(--color-stone-wash)]/85';

      return (
        <Fragment key={`${keyPrefix}-cmp-${idx}`}>
          {lead}
          {renderInteractiveToken(`${keyPrefix}-cmpi-${idx}`, analyzed.display, tip, cls, opts)}
          {trail}
        </Fragment>
      );
    }

    return <Fragment key={`${keyPrefix}-w-${idx}`}>{tok}</Fragment>;
  });
}

function renderAstNodes(nodes: AstNode[], keyPrefix: string, opts: RenderOpts): ReactNode {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;

    if (node.type === 'text') {
      return <Fragment key={key}>{renderTextSegment(node.text, key, opts)}</Fragment>;
    }

    if (node.type === 'bracket') {
      const trimmed = node.content.trim();

      // Question marker [?]
      if (trimmed === '?') {
        return <Fragment key={key}>?</Fragment>;
      }

      // Suffixes like [ing], [ize], [one], [s], [ed], [er], [ly], [ness] and grammatical tags like [plural], [neuter plural], [noun]
      if (node.subKind === 'grammar-tag') {
        const lower = trimmed.toLowerCase();
        if (
          lower === 'ing' ||
          lower === 'ize' ||
          lower === 'one' ||
          lower === 's' ||
          lower === 'ed' ||
          lower === 'er' ||
          lower === 'ly' ||
          lower === 'ness'
        ) {
          const tip: GhtGrammarTip = {
            kind: 'grammar-tag',
            title: 'Greek Participle / Substantive Form',
            plainSummary: `Greek expresses this as a participle, derived form, or descriptive substantive (${node.raw}).`,
            rawSample: node.raw,
          };
          return renderInteractiveToken(
            key,
            <em className="italic text-[var(--color-ink)]/85">
              {lower === 'one' ? ' one' : lower}
            </em>,
            tip,
            'hover:bg-[var(--color-stone-wash)] rounded-xs',
            opts,
          );
        }

        // Pure grammar tag like [plural], [feminine], [neuter plural], [noun], [adjective]:
        // Hide in Readable Study mode (zero visual clutter!); show ultra-subtle muted cue ONLY in Grammar Highlights mode
        if (opts.mode === 'readable') {
          return null;
        }
        const compactMap: Record<string, string> = {
          plural: 'pl',
          singular: 'sg',
          feminine: 'f',
          masculine: 'm',
          neuter: 'n',
          'neuter plural': 'n.pl',
          'neuter singular': 'n.sg',
          'masculine plural': 'm.pl',
          'masculine singular': 'm.sg',
          'feminine plural': 'f.pl',
          'feminine singular': 'f.sg',
          noun: 'n',
          'noun plural': 'n.pl',
          adjective: 'adj',
          'adjective plural': 'adj.pl',
          adverb: 'adv',
          verb: 'v',
          'verb participle': 'ptcp',
          'verb imperative': 'impv',
          participle: 'ptcp',
          conjunction: 'conj',
          accusative: 'acc',
          vocative: 'voc',
          latin: 'Lat',
        };
        const compact = compactMap[lower] ?? lower;
        const tip: GhtGrammarTip = {
          kind: 'grammar-tag',
          title: `Greek Form: ${trimmed}`,
          plainSummary: `The preceding Greek word is explicitly ${trimmed} in the original manuscript—a nuance English often hides.`,
          rawSample: node.raw,
        };
        return renderInteractiveToken(
          key,
          <sup className="ml-0.5 font-mono text-[0.6em] text-[var(--color-ink-muted)]">
            {compact}
          </sup>,
          tip,
          'hover:text-[var(--color-accent-text)]',
          opts,
        );
      }

      // Translator clarification [i.e. state of resurrection] or [/Zealot]
      if (node.subKind === 'clarification') {
        const cleanGloss = trimmed.replace(/^i\.e\.\s*/i, '').replace(/^\//, '');
        const tip: GhtGrammarTip = {
          kind: 'clarification',
          title: 'Translator Meaning Note',
          plainSummary: `Garth explains the literal Greek root here as "${cleanGloss}".`,
          rawSample: node.raw,
        };
        return renderInteractiveToken(
          key,
          <span className="ml-1 text-[0.86em] italic text-[var(--color-ink-muted)]">
            ({cleanGloss})
          </span>,
          tip,
          'rounded-xs hover:text-[var(--color-ink)]',
          opts,
        );
      }

      // Implied / supplied English words like [the], [a], [is], [of-] -> classic universal Bible italics!
      const cleanedImplied = trimmed.replace(/-$/, ' ');
      const tip: GhtGrammarTip = {
        kind: 'implied',
        title: `Implied English Word — "${cleanedImplied.trim()}"`,
        plainSummary:
          'Not written as a separate word in Greek, but implied by the grammar and italicized just like standard study Bibles.',
        rawSample: node.raw,
      };
      return renderInteractiveToken(
        key,
        <em className="italic text-[var(--color-ink)]/80">{cleanedImplied}</em>,
        tip,
        'rounded-xs hover:bg-[var(--color-stone-wash)]',
        opts,
      );
    }

    // Greek Case Wrapper: Genitive of{...} or Dative to{...}
    if (node.type === 'case') {
      const innerRendered = renderAstNodes(node.children, `${key}-in`, opts);
      const isGenitive = node.caseKind === 'genitive';

      const tip: GhtGrammarTip = isGenitive
        ? {
            kind: 'genitive',
            title: 'Source or Possession (Greek Genitive)',
            plainSummary:
              'This phrase is in the Greek Genitive case—expressing belonging, origin, or description ("of" / "from").',
            rawSample: node.raw,
          }
        : {
            kind: 'dative',
            title: 'Recipient, Place, or Means (Greek Dative)',
            plainSummary:
              'This phrase is in the Greek Dative case—expressing the recipient, location, or instrument ("to", "in", or "by").',
            rawSample: node.raw,
          };

      const showPrefix = !node.omitPrefixInReadable;

      // In Readable Study mode: ZERO bright underlines, ZERO GEN/DAT tags! Just calm, natural text that subtly highlights on hover/click.
      // In Grammar Highlights mode: soft, quiet scholarly pastel tint (warm amber for Genitive, cool teal for Dative) — still zero noisy superscripts!
      const cls =
        opts.mode === 'highlights'
          ? isGenitive
            ? 'rounded-xs border-b border-amber-500/45 bg-amber-500/[0.07] px-0.5 hover:bg-amber-500/15 dark:border-amber-400/45 dark:bg-amber-400/[0.08]'
            : 'rounded-xs border-b border-teal-500/45 bg-teal-500/[0.07] px-0.5 hover:bg-teal-500/15 dark:border-teal-400/45 dark:bg-teal-400/[0.08]'
          : isGenitive
            ? 'rounded-xs hover:bg-amber-500/10 dark:hover:bg-amber-400/12'
            : 'rounded-xs hover:bg-teal-500/10 dark:hover:bg-teal-400/12';

      return renderInteractiveToken(
        key,
        <>
          {showPrefix && (
            <span
              className={
                opts.mode === 'highlights'
                  ? isGenitive
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-teal-800 dark:text-teal-300'
                  : 'text-[var(--color-ink)]/85'
              }
            >
              {node.prefix}{' '}
            </span>
          )}
          {innerRendered}
        </>,
        tip,
        cls,
        opts,
      );
    }

    return null;
  });
}

function formatTextSegmentPlain(text: string): string {
  if (!text) return '';
  return text
    .split(/(\s+)/)
    .map((tok) => {
      if (!tok || /^\s+$/.test(tok)) return tok;
      const m = tok.match(/^([("'“‘«]*)(.+?)([)"'”’»,.;:!?]*)$/);
      if (!m) return tok;
      const [, lead, core, trail] = m;

      if (core.includes('_')) {
        const hasSlash = core.includes('/') && !/^https?:/i.test(core) && !/^\d+\/\d+$/.test(core);
        const primary = hasSlash ? core.split('/').filter(Boolean)[0] || core : core;
        return `${lead}${analyzeGreekSuffix(primary.replace(/_/g, '-')).display}${trail}`;
      }
      if (core.includes('/') && !/^https?:/i.test(core) && !/^\d+\/\d+$/.test(core)) {
        const rawAlts = core.split('/').filter(Boolean);
        if (rawAlts.length >= 2) {
          return `${lead}${analyzeGreekSuffix(rawAlts[0]).display}${trail}`;
        }
      }
      if (core.includes('-') && core.length > 2 && !/^-+$/.test(core)) {
        return `${lead}${analyzeGreekSuffix(core).display}${trail}`;
      }
      return tok;
    })
    .join('');
}

function formatAstNodesPlain(nodes: AstNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') {
        return formatTextSegmentPlain(node.text);
      }
      if (node.type === 'bracket') {
        const trimmed = node.content.trim();
        if (trimmed === '?') return '?';
        if (node.subKind === 'grammar-tag') {
          const lower = trimmed.toLowerCase();
          if (
            lower === 'ing' ||
            lower === 'ize' ||
            lower === 's' ||
            lower === 'ed' ||
            lower === 'er' ||
            lower === 'ly' ||
            lower === 'ness'
          ) {
            return lower;
          }
          if (lower === 'one') return ' one';
          return '';
        }
        if (node.subKind === 'clarification') {
          const cleanGloss = trimmed.replace(/^i\.e\.\s*/i, '').replace(/^\//, '');
          return ` (${cleanGloss})`;
        }
        return trimmed.replace(/-$/, ' ');
      }
      if (node.type === 'case') {
        const inner = formatAstNodesPlain(node.children);
        return node.omitPrefixInReadable ? inner : `${node.prefix} ${inner}`;
      }
      return '';
    })
    .join('');
}

/**
 * Converts Garth's ASCII GHT notation into clean, natural reading prose
 * matching Readable Study mode (used for PDF exports and clean clipboard copy).
 */
export function formatGhtReadablePlainText(text: string): string {
  if (!text) return '';
  const ast = parseGhtAst(text);
  return formatAstNodesPlain(ast)
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

interface GhtFormattedTextProps {
  text: string;
  mode: GhtNotationMode;
  onSelectTip?: (tip: GhtGrammarTip) => void;
}

export function GhtFormattedText({ text, mode, onSelectTip }: GhtFormattedTextProps) {
  if (mode === 'raw') {
    return <>{text}</>;
  }

  const ast = parseGhtAst(text);
  return <>{renderAstNodes(ast, 'ght', { mode, onSelectTip })}</>;
}
