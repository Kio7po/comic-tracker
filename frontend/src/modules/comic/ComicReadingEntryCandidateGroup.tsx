import { useTranslation } from 'react-i18next';
import SourceIcon from '@/common/components/SourceIcon';
import TruncatedText from '@/common/components/TruncatedText';
import ComicReadingEntryCandidateCard from './ComicReadingEntryCandidateCard';
import type { EntryCandidateSelection, SourceSearchOutcome } from './searchEntryCandidates';

type SourceWithCandidates = Extract<SourceSearchOutcome, { kind: 'withCandidates' }>;

interface ComicReadingEntryCandidateGroupProps {
  group: SourceWithCandidates;
  onSelectCandidate: (selection: EntryCandidateSelection) => void;
}

function ComicReadingEntryCandidateGroup({
  group,
  onSelectCandidate,
}: Readonly<ComicReadingEntryCandidateGroupProps>) {
  const { t } = useTranslation();

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2">
        <SourceIcon name={group.source.name} iconUrl={group.source.iconUrl} className="size-6 text-xs" />
        <h2 className="min-w-0 text-lg font-semibold text-foreground">
          <TruncatedText text={group.source.name} />
        </h2>
        <span className="shrink-0 text-sm text-muted-foreground">
          {t('candidateSearch.candidatesCount', { count: group.candidates.length })}
        </span>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-2">
        {group.candidates.map((candidate) => (
          <li key={candidate.externalId} className="shrink-0">
            <ComicReadingEntryCandidateCard
              candidate={candidate}
              onSelect={() => onSelectCandidate({ source: group.source, providerKey: group.providerKey, candidate })}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ComicReadingEntryCandidateGroup;
