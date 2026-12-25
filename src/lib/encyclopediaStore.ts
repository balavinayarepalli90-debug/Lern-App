import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { LanguageMode } from '../types/study';
import type { EncyclopediaSourceEntry } from './encyclopediaCrossCheck';

export interface EncyclopediaBookIndex {
  subjectId: string;
  code: string;
  titleDe: string;
  titleEn: string;
  sourceFile: string;
  pageCount: number;
  cardCount: number;
  file: string;
}

export interface EncyclopediaPageRecord {
  page: number;
  cardIds: string[];
  text: string;
}

export interface EncyclopediaBook extends EncyclopediaBookIndex {
  pages: EncyclopediaPageRecord[];
}

export interface EncyclopediaPageHit {
  subjectId: string;
  titleDe: string;
  titleEn: string;
  page: number;
  cardIds: string[];
  excerpt: string;
  score: number;
}

const SUBJECT_ALIASES: Record<string, string> = {
  bio: 'biology',
  biology: 'biology',
  biologie: 'biology',
  deu: 'german',
  german: 'german',
  deutsch: 'german',
  eng: 'english',
  english: 'english',
  englisch: 'english',
  frz: 'french',
  french: 'french',
  franzoesisch: 'french',
  französisch: 'french',
  geo: 'geography',
  geography: 'geography',
  geografie: 'geography',
  erdkunde: 'geography',
  hist: 'history',
  history: 'history',
  geschichte: 'history',
  ler: 'ler',
  ethik: 'ler',
  ethics: 'ler',
  math: 'math',
  maths: 'math',
  mathematik: 'math',
  pb: 'politische_bildung',
  pol: 'politische_bildung',
  politik: 'politische_bildung',
  politische_bildung: 'politische_bildung',
  phys: 'physics',
  physics: 'physics',
  physik: 'physics',
  wat: 'wat',
  ai: 'ai',
  ki: 'ai',
  'künstliche intelligenz': 'ai',
  'kuenstliche intelligenz': 'ai',
  'artificial intelligence': 'ai',
  ai_foundations: 'ai_foundations',
  ai_learning: 'ai_learning',
  ai_generative: 'ai_generative',
  ai_ethics: 'ai_ethics',
};

const QUERY_SYNONYMS: Record<string, string[]> = {
  photosynthese: ['fotosynthese'],
  photosynthesis: ['fotosynthese', 'photosynthese'],
  fotosynthese: ['photosynthese'],
  glucose: ['glukose', 'glucose'],
  glukose: ['glucose'],
  hallucination: ['halluzination'],
  halluzination: ['hallucination'],
  overfitting: ['überanpassung', 'ueberanpassung'],
  überanpassung: ['overfitting'],
  rag: ['retrieval'],
};

const STOPWORDS = new Set([
  'aber',
  'auch',
  'dass',
  'eine',
  'einem',
  'einen',
  'einer',
  'eines',
  'für',
  'oder',
  'und',
  'von',
  'with',
  'from',
  'that',
  'this',
  'have',
  'what',
  'when',
  'your',
  'meine',
  'dein',
  'deine',
  'nicht',
  'nach',
  'über',
  'bitte',
  'erkläre',
  'explain',
  'notes',
  'notiz',
  'notizen',
]);

const bookCache = new Map<string, EncyclopediaBook | null>();
let indexCache: EncyclopediaBookIndex[] | null = null;

function moduleDir(): string {
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {
    return process.cwd();
  }
}

export function encyclopediaDataDirs(): string[] {
  const here = moduleDir();
  return [
    path.join(process.cwd(), 'data', 'encyclopedias'),
    path.join(process.cwd(), 'dist', 'data', 'encyclopedias'),
    path.join(here, '..', '..', 'data', 'encyclopedias'),
    path.join(here, '..', 'data', 'encyclopedias'),
    path.join(here, 'data', 'encyclopedias'),
  ];
}

function firstExistingDir(): string | null {
  for (const dir of encyclopediaDataDirs()) {
    try {
      if (fs.existsSync(path.join(dir, 'index.json'))) return dir;
    } catch {
      // Ignore unreadable candidate
    }
  }
  return null;
}

export function normalizeEncyclopediaSubjectId(subjectId: string): string {
  const key = (subjectId || '').trim().toLowerCase();
  return SUBJECT_ALIASES[key] || key;
}

export function loadEncyclopediaIndex(): EncyclopediaBookIndex[] {
  if (indexCache) return indexCache;
  const dir = firstExistingDir();
  if (!dir) {
    indexCache = [];
    return indexCache;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
    indexCache = Array.isArray(parsed?.subjects) ? (parsed.subjects as EncyclopediaBookIndex[]) : [];
  } catch {
    indexCache = [];
  }
  return indexCache ?? [];
}

function readBookFile(dir: string, meta: EncyclopediaBookIndex): EncyclopediaBook | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, meta.file), 'utf8')) as EncyclopediaBook;
  } catch {
    return null;
  }
}

export function loadEncyclopediaBooks(subjectId: string): EncyclopediaBook[] {
  const normalized = normalizeEncyclopediaSubjectId(subjectId);
  const dir = firstExistingDir();
  if (!dir) return [];
  const metas =
    normalized === 'ai'
      ? loadEncyclopediaIndex().filter((entry) => entry.subjectId.startsWith('ai_'))
      : loadEncyclopediaIndex().filter((entry) => entry.subjectId === normalized);
  return metas
    .map((meta) => {
      if (bookCache.has(meta.subjectId)) return bookCache.get(meta.subjectId) ?? null;
      const book = readBookFile(dir, meta);
      bookCache.set(meta.subjectId, book);
      return book;
    })
    .filter((book): book is EncyclopediaBook => Boolean(book));
}

export function loadEncyclopediaBook(subjectId: string): EncyclopediaBook | null {
  const books = loadEncyclopediaBooks(subjectId);
  if (books.length === 0) return null;
  if (books.length === 1) return books[0];
  return {
    subjectId: 'ai',
    code: 'AI',
    titleDe: 'KI-Enzyklopädie',
    titleEn: 'AI Encyclopedia',
    sourceFile: 'AI_Encyclopedia_Original_RAG.md',
    pageCount: books.reduce((sum, book) => sum + book.pageCount, 0),
    cardCount: books.reduce((sum, book) => sum + book.cardCount, 0),
    file: 'ai',
    pages: books.flatMap((book) => book.pages),
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length >= 4 && !STOPWORDS.has(token));
}

function expandQueryTokens(tokens: string[]): string[] {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    for (const synonym of QUERY_SYNONYMS[token] ?? []) {
      expanded.add(synonym);
    }
  }
  return [...expanded];
}

function excerptFromPage(text: string): string {
  const definition = /DEFINITION\s+([\s\S]{40,320}?)(?:\n[A-ZÄÖÜ /-]{4,}|\nPROZESS|$)/.exec(text);
  const source = (definition?.[1] || text).replace(/\s+/g, ' ').trim();
  return source.slice(0, 280);
}

export function searchEncyclopediaPages(params: {
  subjectId: string;
  query: string;
  limit?: number;
}): EncyclopediaPageHit[] {
  const books = loadEncyclopediaBooks(params.subjectId);
  if (books.length === 0) return [];
  const tokens = expandQueryTokens(tokenize(params.query || ''));
  if (tokens.length === 0) return [];

  const hits: EncyclopediaPageHit[] = [];
  for (const book of books) {
    for (const page of book.pages) {
      const hay = page.text.toLowerCase();
      const heading = page.text.split('\n').slice(0, 2).join(' ').toLowerCase();
      const definitionHay = excerptFromPage(page.text).toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (heading.includes(token)) score += 6;
        else if (hay.includes(token)) score += 1;
        if (definitionHay.includes(token)) score += 3;
        const occurrences = hay.split(token).length - 1;
        if (occurrences > 1) score += Math.min(occurrences, 4);
      }
      const atomicCards = page.cardIds.filter((id) => id.split('-').length >= 4);
      if (atomicCards.length > 0) score += 1;
      if (page.cardIds.length === 0) score *= 0.35;
      if (page.cardIds.length > 6) score *= 0.2;
      if (score <= 0) continue;
      hits.push({
        subjectId: book.subjectId,
        titleDe: book.titleDe,
        titleEn: book.titleEn,
        page: page.page,
        cardIds: page.cardIds,
        excerpt: excerptFromPage(page.text),
        score,
      });
    }
  }

  hits.sort((a, b) => b.score - a.score || a.page - b.page);
  return hits.slice(0, params.limit ?? 4);
}

export function encyclopediaHitsToSources(
  hits: EncyclopediaPageHit[],
  languageMode: LanguageMode
): EncyclopediaSourceEntry[] {
  const isDe = languageMode === 'de_only';
  return hits.map((hit) => {
    const title = isDe ? hit.titleDe : hit.titleEn;
    return {
      title: `${title} S. ${hit.page}`,
      provider: title,
      summary: hit.excerpt,
      keyFacts: hit.cardIds,
      live: true,
    };
  });
}

export function encyclopediaContextForPrompt(params: {
  subjectId: string;
  query: string;
  languageMode: LanguageMode;
  limit?: number;
}): string {
  const hits = searchEncyclopediaPages({
    subjectId: params.subjectId,
    query: params.query,
    limit: params.limit ?? 4,
  });
  if (hits.length === 0) return '';
  return hits
    .map((hit) => {
      const title = params.languageMode === 'de_only' ? hit.titleDe : hit.titleEn;
      const cards = hit.cardIds.length > 0 ? ` [${hit.cardIds.join(', ')}]` : '';
      return `${title} S. ${hit.page}${cards}: ${hit.excerpt}`;
    })
    .join('\n');
}
