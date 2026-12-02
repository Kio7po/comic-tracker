import { describe, expect, it } from 'vitest';
import type { ReadingState } from '@/services/readingState/types';
import { preferredEntryRequest } from './preferredEntryRequest';

const readingState: ReadingState = {
  id: 1,
  status: 'READING',
  chapters: 42,
  notes: 'Remember the arc in chapter 40',
  preferredEntry: { id: 7, url: 'https://example.com/a' },
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
};

describe('preferredEntryRequest', () => {
  it('changes only the preferred entry and keeps the rest of the reading state', () => {
    expect(preferredEntryRequest(readingState, 9)).toEqual({
      status: 'READING',
      chapters: 42,
      notes: 'Remember the arc in chapter 40',
      preferredEntryId: 9,
    });
  });

  it('clears the preferred entry when given null', () => {
    expect(preferredEntryRequest(readingState, null).preferredEntryId).toBeUndefined();
  });

  it('sends no notes when there are none', () => {
    expect(preferredEntryRequest({ ...readingState, notes: null }, 9).notes).toBeUndefined();
  });
});
