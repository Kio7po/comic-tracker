import { LANGUAGE_CODES } from './languageCodes';

// Pieces shorter than this don't vote: a title or a label ("Alternative Names") says nothing about the description.
const MIN_SEGMENT_LENGTH = 20;
// TinyLD's score is relative to the other candidates, not a probability, and it isn't comparable between languages
// (a right English sentence scores 0.12 where the same one in Spanish scores 1.00). So a piece isn't asked for a high
// score but for how much it beats its next candidate; this is the floor under which it had nothing to go on.
const MIN_ACCURACY = 0.08;
// A piece without a final stop is a fragment (a title in a list of alternative names), not a sentence of the
// description, so it weighs less.
const FRAGMENT_WEIGHT = 0.3;
// The language that wins needs at least this much weight, and this many times the weight of the next one.
const MIN_WEIGHT = 30;
const MIN_RATIO_TO_NEXT = 1.5;

const SENTENCE_END = /[.!?。！？…]["'”」』)\]»]*$/;
// Where a synopsis changes from one thing to another: line breaks, list bullets, a dash between spaces, a label's colon.
const PIECE_SEPARATOR = /\n+|[•·|]|\s[-–—]\s|:\s|：/u;
const SENTENCE = /[^.!?。！？…]+[.!?。！？…]*["'”」』)\]»]*/gu;

interface LanguageCandidate {
  lang: string;
  accuracy: number;
}

export interface SegmentCandidates {
  text: string;
  /** Ordered from the most to the least likely, as TinyLD returns them. */
  candidates: readonly LanguageCandidate[];
}

/**
 * The pieces of a synopsis that can vote for a language. Real synopses aren't just the description: they carry a
 * rating at the start, a list of the work's titles in other languages (in the middle, at the end or alone) and
 * leftovers of the site. Rather than looking for those by their format, which changes from site to site, the text is
 * cut wherever it changes (see PIECE_SEPARATOR) and into sentences, and the short pieces are dropped.
 */
export function splitIntoSegments(synopsis: string): string[] {
  const segments: string[] = [];
  // Some sites give the line breaks as the two characters "\r\n" instead of as real ones.
  for (const piece of synopsis.replaceAll(/\\[rn]/g, '\n').split(PIECE_SEPARATOR)) {
    const clean = piece.replaceAll(/[*★☆✬]/g, '').trim();
    for (const sentence of clean.match(SENTENCE) ?? []) {
      const segment = sentence.trim();
      if (segment.length >= MIN_SEGMENT_LENGTH) segments.push(segment);
    }
  }
  return segments;
}

/** How much a piece's vote is worth: its length, scaled by how clearly it points at its first candidate. */
function voteWeight({ text, candidates }: SegmentCandidates): number {
  const [best, next] = candidates;
  if (!best || best.accuracy < MIN_ACCURACY) return 0;
  const clarity = next ? 1 - next.accuracy / best.accuracy : 1;
  const kind = SENTENCE_END.test(text) ? 1 : FRAGMENT_WEIGHT;
  return text.length * kind * clarity;
}

/**
 * The code of the language most of the pieces point at, or null when no one of `supported` clearly wins.
 * Each piece votes for its first candidate, and a piece that can't tell (a tie with the next one) doesn't count,
 * so a text where nothing dominates (only a list of titles, a description drowned by them, a bilingual one) is left
 * undecided instead of guessed.
 */
export function chooseLanguage(
  segments: readonly SegmentCandidates[],
  supported: readonly string[] = LANGUAGE_CODES,
): string | null {
  const weights = new Map<string, number>();
  for (const segment of segments) {
    const best = segment.candidates[0];
    const weight = voteWeight(segment);
    if (best && weight > 0 && supported.includes(best.lang)) {
      weights.set(best.lang, (weights.get(best.lang) ?? 0) + weight);
    }
  }

  const [first, second] = [...weights.entries()].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] < MIN_WEIGHT) return null;
  if (second && first[1] < second[1] * MIN_RATIO_TO_NEXT) return null;
  return first[0];
}

/**
 * The language a synopsis is written in as one of `LANGUAGE_CODES`, or null when it can't be told, including when the
 * detector can't be loaded (the page is offline): the caller treats it as "no suggestion", not as a failure.
 * The detector is loaded on first use, so nothing of it ships with the pages that never call this.
 */
export async function detectLanguage(synopsis: string): Promise<string | null> {
  const segments = splitIntoSegments(synopsis);
  if (segments.length === 0) return null;

  try {
    // The `light` build: smaller, but it doesn't cover Vietnamese, Indonesian or Ukrainian.
    const { detectAll } = await import('tinyld/light');
    return chooseLanguage(segments.map((text) => ({ text, candidates: detectAll(text) })));
  } catch {
    return null;
  }
}
