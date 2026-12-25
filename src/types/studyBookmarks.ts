export interface SavedVerseToken {
  greek: string;
  transliteration: string;
  english: string;
  standardEnglish?: string;
  strongs: string;
  parsing: string;
}

export interface SavedVerseBookmark {
  id: string;
  bookId: string;
  reference: string;
  topic: string;
  ghtRendering: string;
  standardEnglish?: string;
  greek?: string;
  transliteration?: string;
  tokens: SavedVerseToken[];
  note: string;
  tag: string;
  savedAt: string;
}

export type SavedEssayNotesMap = Record<string, string>;
