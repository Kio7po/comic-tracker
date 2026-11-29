import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
import { cn } from '@/common/lib/utils';

interface ComicReadingEntryCandidateCoverProps {
  coverUrl: string | null;
  /** Size and placement; the cover only fixes its proportion (2:3). */
  className?: string;
}

/** A candidate's cover, or a broken-image placeholder when it has none or it fails to load. */
function ComicReadingEntryCandidateCover({ coverUrl, className }: Readonly<ComicReadingEntryCandidateCoverProps>) {
  const { t } = useTranslation();
  const [hasCoverFailed, setHasCoverFailed] = useState(false);

  return (
    <div className={cn('aspect-2/3 overflow-hidden rounded-md border border-border bg-muted', className)}>
      {coverUrl && !hasCoverFailed ? (
        <img
          src={coverUrl}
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
  );
}

export default ComicReadingEntryCandidateCover;
