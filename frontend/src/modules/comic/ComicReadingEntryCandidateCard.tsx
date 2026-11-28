import TruncatedText from '@/common/components/TruncatedText';
import ComicReadingEntryCandidateCover from './ComicReadingEntryCandidateCover';
import type { EntryCandidate } from './searchEntryCandidates';

interface ComicReadingEntryCandidateCardProps {
  candidate: EntryCandidate;
  onSelect: () => void;
}

function ComicReadingEntryCandidateCard({ candidate, onSelect }: Readonly<ComicReadingEntryCandidateCardProps>) {
  return (
    // Narrower on phones so more fit on screen at once and the user can skim: 88px cards show three and a bit across
    // a 360px-wide screen, where 128px ones would show two and a half.
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-22 shrink-0 flex-col gap-2 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-32"
    >
      {/* Brightens on hover like the catalog's cards do, without growing: these sit in a scrolling row. */}
      <ComicReadingEntryCandidateCover
        coverUrl={candidate.coverUrl}
        className="w-full transition-[filter] group-hover:brightness-120"
      />
      <TruncatedText
        text={candidate.title}
        lines={2}
        className="text-xs font-medium text-foreground sm:text-sm"
      />
    </button>
  );
}

export default ComicReadingEntryCandidateCard;
