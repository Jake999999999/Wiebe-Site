import type { ArchiveEra, GhtStudyLink, WritingCategory } from '../data/fullArchiveCatalog';

export type InlineNode =
  | {
      type: 'text';
      text: string;
      bold?: boolean;
      italic?: boolean;
      underline?: boolean;
      strike?: boolean;
      code?: boolean;
      sup?: boolean;
      sub?: boolean;
    }
  | {
      type: 'link';
      text: string;
      href: string;
      internalSlug?: string;
      anchor?: string;
      bold?: boolean;
      italic?: boolean;
    }
  | { type: 'br' };

export interface TableCellNode {
  header?: boolean;
  colSpan?: number;
  rowSpan?: number;
  children: InlineNode[];
}

export interface TableRowNode {
  cells: TableCellNode[];
}

export type BlockNode =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; id?: string; anchors?: string[]; children: InlineNode[] }
  | { type: 'paragraph'; id?: string; anchors?: string[]; children: InlineNode[] }
  | { type: 'blockquote'; anchors?: string[]; children: BlockNode[] }
  | { type: 'list'; ordered: boolean; anchors?: string[]; items: BlockNode[][] }
  | { type: 'table'; anchors?: string[]; rows: TableRowNode[] }
  | { type: 'pre'; anchors?: string[]; text: string }
  | { type: 'hr'; anchors?: string[] }
  | { type: 'youtube'; anchors?: string[]; videoId: string; title?: string }
  | { type: 'image'; anchors?: string[]; src: string; alt: string };

export interface VerbatimArticleDocument {
  id: string;
  accession: string;
  legacyFile: string;
  sourceUrl: string;
  title: string;
  era: ArchiveEra;
  category: WritingCategory;
  updatedNote: string;
  wordCount: number;
  readTime: string;
  license: string;
  ghtStudyLink?: GhtStudyLink;
  toc: { id: string; text: string; level: number }[];
  blocks: BlockNode[];
}
