import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Bookmark, ExternalLink as ExternalLinkIcon } from 'lucide-react';
import type { ComicReadingEntry } from '@/services/source/types';
import ExternalLink from '@/common/components/ExternalLink';
import { cn } from '@/common/lib/utils';
import { Button } from '@/common/components/ui/button';
import { Spinner } from '@/common/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/common/components/ui/tooltip';
import ComicReadingEntryInfo from './ComicReadingEntryInfo';

interface ComicReadingEntryRowProps {
  entry: ComicReadingEntry;
  isPreferred: boolean;
  // The entry the user has just suggested: marked, and brought into view when the row appears.
  isHighlighted?: boolean;
  // Undefined when the preference can't be changed from here (the comic isn't in the library).
  onTogglePreferred?: (entry: ComicReadingEntry) => void;
  isSaving: boolean;
}

function ComicReadingEntryRow({
  entry,
  isPreferred,
  isHighlighted = false,
  onTogglePreferred,
  isSaving,
}: Readonly<ComicReadingEntryRowProps>) {
  const { t } = useTranslation();
  const rowRef = useRef<HTMLDivElement>(null);
  const toggleLabel = isPreferred ? t('detail.unsetPreferredEntry') : t('detail.setPreferredEntry');

  useEffect(() => {
    if (isHighlighted) rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [isHighlighted]);

  return (
    <div
      ref={rowRef}
      className={cn(
        'flex items-center gap-1 rounded-md border border-border text-sm transition-colors',
        isPreferred && 'border-primary',
        isHighlighted && 'bg-primary/5 ring-2 ring-primary/40',
      )}
    >
      {/* The button can't live inside the link (a button inside an <a> isn't valid HTML), so the
          row is a container with the link taking the room and the button next to it. */}
      <ExternalLink
        href={entry.url}
        title={entry.url}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md px-3 py-2 hover:bg-muted"
      >
        <ComicReadingEntryInfo entry={entry} />
        <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" />
      </ExternalLink>
      {onTogglePreferred && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mr-1 shrink-0"
                aria-label={toggleLabel}
                aria-pressed={isPreferred}
                disabled={isSaving}
                onClick={() => onTogglePreferred(entry)}
              />
            }
          >
            {isSaving ? <Spinner /> : <Bookmark className={cn('size-5', isPreferred && 'fill-primary text-primary')} />}
          </TooltipTrigger>
          <TooltipContent>{toggleLabel}</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

export default ComicReadingEntryRow;
