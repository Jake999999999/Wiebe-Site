import type { BlockNode, InlineNode, VerbatimArticleDocument } from '../types/verbatimArticle';

function inlineNodesToPlainText(nodes: InlineNode[]): string {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      out += node.text;
    } else if (node.type === 'br') {
      out += '\n';
    } else if (node.type === 'link') {
      const label = node.text.trim();
      const href = node.href?.trim();
      if (href && /^https?:\/\//i.test(href) && label && label !== href) {
        out += `${label} (${href})`;
      } else {
        out += label || href || '';
      }
    }
  }
  return out;
}

function renderBlocksToPlainText(blocks: BlockNode[], indent = ''): string[] {
  const sections: string[] = [];

  for (const block of blocks) {
    if (block.type === 'heading') {
      const text = inlineNodesToPlainText(block.children).replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const rule =
        block.level <= 2
          ? '='.repeat(Math.min(64, Math.max(12, text.length)))
          : '-'.repeat(Math.min(48, Math.max(8, text.length)));
      sections.push(`${indent}${text}\n${indent}${rule}`);
    } else if (block.type === 'paragraph') {
      const text = inlineNodesToPlainText(block.children).trim();
      if (!text) continue;
      const lines = text.split('\n').map((l) => `${indent}${l.trimEnd()}`);
      sections.push(lines.join('\n'));
    } else if (block.type === 'blockquote') {
      const nested = renderBlocksToPlainText(block.children, `${indent}> `);
      if (nested.length > 0) {
        sections.push(nested.join('\n\n'));
      }
    } else if (block.type === 'list') {
      const renderedItems: string[] = [];
      block.items.forEach((itemBlocks, idx) => {
        const marker = block.ordered ? `${idx + 1}. ` : '- ';
        const first = itemBlocks[0];
        if (first && first.type === 'paragraph') {
          const headText = inlineNodesToPlainText(first.children).trim();
          const rest = itemBlocks.length > 1 ? renderBlocksToPlainText(itemBlocks.slice(1), `${indent}   `) : [];
          renderedItems.push([`${indent}${marker}${headText}`, ...rest].join('\n'));
        } else {
          const sub = renderBlocksToPlainText(itemBlocks, `${indent}   `);
          if (sub.length > 0) renderedItems.push(sub.join('\n'));
        }
      });
      if (renderedItems.length > 0) {
        sections.push(renderedItems.join('\n'));
      }
    } else if (block.type === 'table') {
      const rows = block.rows
        .map((row) =>
          row.cells
            .map((cell) => inlineNodesToPlainText(cell.children).replace(/\s+/g, ' ').trim())
            .join(' | '),
        )
        .filter(Boolean);
      if (rows.length > 0) {
        sections.push(rows.map((r) => `${indent}${r}`).join('\n'));
      }
    } else if (block.type === 'pre') {
      if (block.text.trim()) {
        sections.push(
          block.text
            .split('\n')
            .map((l) => `${indent}${l}`)
            .join('\n'),
        );
      }
    } else if (block.type === 'youtube') {
      const label = block.title ? `${block.title} — ` : '';
      sections.push(`${indent}[Video: ${label}https://www.youtube.com/watch?v=${block.videoId}]`);
    } else if (block.type === 'image') {
      if (block.alt.trim()) {
        sections.push(`${indent}[Illustration: ${block.alt.trim()}]`);
      }
    } else if (block.type === 'hr') {
      sections.push(`${indent}${'-'.repeat(48)}`);
    }
  }

  return sections;
}

export function buildVerbatimArticlePlainText(article: VerbatimArticleDocument): string {
  const headerLines = [
    article.title,
    '='.repeat(Math.min(72, Math.max(24, article.title.length))),
    `Author: Garth D. Wiebe`,
    `Archive: Wiebe Family Archive (${article.accession})`,
    `Original File: https://www.wiebefamily.org/${article.legacyFile}`,
    `Length: ${article.wordCount.toLocaleString()} words (${article.readTime})`,
    `Rights: ${article.license}`,
    '',
    '-'.repeat(72),
    '',
  ];

  const body = renderBlocksToPlainText(article.blocks).join('\n\n');
  const footer = [
    '',
    '-'.repeat(72),
    `Verbatim public-domain edition from the Wiebe Family Archive (wiebefamily.org/${article.legacyFile}).`,
    '',
  ].join('\n');

  return `${headerLines.join('\n')}${body}\n${footer}`;
}

export function downloadVerbatimArticleTxt(article: VerbatimArticleDocument): void {
  const content = buildVerbatimArticlePlainText(article);
  const safeSlug = article.id.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'essay';
  const filename = `wiebe-archive-${safeSlug}.txt`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
