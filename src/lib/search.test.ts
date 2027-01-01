import { describe, expect, it } from 'vitest';

import { groupResultsByType, searchIndex, tokenize } from './search';
import type { SearchDocument, SearchIndex } from './search';

function doc(overrides: Partial<SearchDocument>): SearchDocument {
  return {
    id: '1',
    type: 'post',
    title: '',
    description: '',
    content: '',
    href: '/',
    date: '2027-01-01',
    tags: [],
    category: '',
    ...overrides,
  };
}

function index(...documents: SearchDocument[]): SearchIndex {
  return { generatedAt: '2027-01-01T00:00:00+08:00', count: documents.length, documents };
}

describe('tokenize', () => {
  it('emits Chinese unigrams and bigrams', () => {
    expect(tokenize('樱花')).toEqual(['樱', '樱花', '花']);
  });

  it('lowercases and splits English and numbers', () => {
    expect(tokenize('Hello, World 2027!')).toEqual(['hello', 'world', '2027']);
  });

  it('ignores separators', () => {
    expect(tokenize('  ')).toEqual([]);
  });
});

describe('searchIndex', () => {
  const documents = [
    doc({ id: 'a', title: '樱花', content: '东京的樱花', type: 'post' }),
    doc({ id: 'b', title: '东京', content: '城市指南', type: 'doc' }),
    doc({ id: 'c', title: '无关', content: '天气', type: 'note' }),
  ];

  it('returns matches ranked by relevance', () => {
    const results = searchIndex(index(...documents), '樱花');
    expect(results.map((item) => item.document.id)).toEqual(['a']);
    expect(results[0].score).toBeGreaterThan(0);
  });

  it('filters by document type', () => {
    const results = searchIndex(index(...documents), '东京', { types: ['doc'] });
    expect(results.map((item) => item.document.id)).toEqual(['b']);
  });

  it('returns no results for empty queries', () => {
    expect(searchIndex(index(...documents), '   ')).toEqual([]);
  });
});

describe('groupResultsByType', () => {
  it('groups by type and keeps empty buckets', () => {
    const results = searchIndex(index(doc({ id: 'a', type: 'doc', title: '东京' })), '东京');
    const groups = groupResultsByType(results);
    expect(groups.doc).toHaveLength(1);
    expect(groups.post).toEqual([]);
    expect(groups.recipe).toEqual([]);
  });
});
