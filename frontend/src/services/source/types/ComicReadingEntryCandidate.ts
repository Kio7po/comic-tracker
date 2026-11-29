export interface ComicReadingEntryCandidate {
  externalId: string | null;
  title: string;
  url: string | null;
  coverUrl: string | null;
}

export interface ComicReadingEntryCandidateListing {
  providerKey: string;
  results: ComicReadingEntryCandidate[];
}
