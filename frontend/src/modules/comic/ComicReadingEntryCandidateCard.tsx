import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
import TruncatedText from '@/common/components/TruncatedText';
import type { EntryCandidate } from './searchEntryCandidates';

function ComicReadingEntryCandidateCard({ candidate }: Readonly<{ candidate: EntryCandidate }>) {
  const { t } = useTranslation();
  const [hasCoverFailed, setHasCoverFailed] = useState(false);

  return (
    // Narrower on phones so more fit on screen at once and the user can skim: 88px cards show three and a bit across
    // a 360px-wide screen, where 128px ones would show two and a half.
    <div className="flex w-22 shrink-0 flex-col gap-2 sm:w-32">
      <div className="aspect-2/3 overflow-hidden rounded-md border border-border bg-muted">
        {candidate.coverUrl && !hasCoverFailed ? (
          <img
            src={candidate.coverUrl}
            alt=""
            loading="lazy"
            // The cover can sit on the site's own CDN, which may reject requests that name our page as referrer.
            referrerPolicy="no-referrer"
            className="size-full object-cover"
            onError={() => setHasCoverFailed(true)}
          />
        ) : (
          <div
            className="flex size-full items-center justify-center text-muted-foreground"
            title={t('candidateSearch.coverUnavailable')}
          >
            <ImageOff className="size-6" />
          </div>
        )}
      </div>
      <TruncatedText
        text={candidate.title}
        lines={2}
        className="text-xs font-medium text-foreground sm:text-sm"
      />
    </div>
  );
}

export default ComicReadingEntryCandidateCard;
