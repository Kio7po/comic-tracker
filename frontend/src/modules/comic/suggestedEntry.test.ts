import { describe, expect, it } from 'vitest';
import { suggestedEntryIdFrom, suggestedEntryNavigationState } from './suggestedEntry';

describe('suggestedEntryIdFrom', () => {
  it('reads back the id that was put in the state', () => {
    expect(suggestedEntryIdFrom(suggestedEntryNavigationState(42))).toBe(42);
  });

  it.each([
    ['no state', null],
    ['an undefined state', undefined],
    ['a state of something else', { from: '/library' }],
    ['an id that is not a number', { suggestedEntryId: '42' }],
    ['a state that is not an object', 'suggested'],
  ])('returns null for %s', (_name, state) => {
    expect(suggestedEntryIdFrom(state)).toBeNull();
  });
});
