import type { ReadingState, ReadingStateRequest } from '@/services/readingState/types';

// The update call replaces the whole reading state, so changing only the preferred entry means
// sending everything else back as it is. `null` clears the preference.
export function preferredEntryRequest(readingState: ReadingState, preferredEntryId: number | null): ReadingStateRequest {
  return {
    status: readingState.status,
    chapters: readingState.chapters,
    notes: readingState.notes ?? undefined,
    preferredEntryId: preferredEntryId ?? undefined,
  };
}
