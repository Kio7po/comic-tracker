// What the page of a comic is told when the user arrives from suggesting an entry of it, so that it can show that entry
// whatever the filters say. It goes in the navigation's `state` and not in the URL because it's a hint for that one
// arrival: it mustn't survive being shared or reloaded.
export interface SuggestedEntryNavigationState {
  suggestedEntryId: number;
}

export function suggestedEntryNavigationState(entryId: number): SuggestedEntryNavigationState {
  return { suggestedEntryId: entryId };
}

/** The id of the entry the user has just suggested, or null when the state isn't from that arrival. */
export function suggestedEntryIdFrom(state: unknown): number | null {
  if (typeof state !== 'object' || state === null || !('suggestedEntryId' in state)) return null;
  const { suggestedEntryId } = state;
  return typeof suggestedEntryId === 'number' ? suggestedEntryId : null;
}
