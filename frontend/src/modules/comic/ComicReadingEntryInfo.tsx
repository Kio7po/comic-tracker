import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import type { ComicReadingEntry } from '@/services/source/types';
import LanguageBadge from '@/common/components/LanguageBadge';
import SourceIcon from '@/common/components/SourceIcon';
import TruncatedText from '@/common/components/TruncatedText';
import { formatRelativeTime } from '@/common/lib/formatRelativeTime';
import { Badge } from '@/common/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/common/components/ui/tooltip';

// What identifies a reading entry, shared by every place that lists them so they all show the
// same thing: the comic's title on that site (what tells two entries of the same site apart),
// then the site, language, chapters and last update.
//
// `withTooltips` is turned off inside a select's options, which can't hold anything focusable (a
// tooltip's trigger is) without breaking their keyboard navigation: the pending marker then falls
// back to a plain `title` and a long title is just cut.
function ComicReadingEntryInfo({
  entry,
  withTooltips = true,
}: Readonly<{ entry: ComicReadingEntry; withTooltips?: boolean }>) {
  const { t, i18n } = useTranslation();

  // An entry without a title of its own is still identified by its site; it isn't repeated below.
  const label = entry.title ?? entry.source.name;
  const progress: string[] = [];
  if (entry.availableChapters !== null) progress.push(`${entry.availableChapters} ${t('detail.chapters')}`);
  if (entry.latestChapterAt !== null) {
    progress.push(`${t('detail.updated')} ${formatRelativeTime(entry.latestChapterAt, i18n.language)}`);
  }

  return (
    <span className="flex min-w-0 items-center gap-2">
      <SourceIcon name={entry.source.name} iconUrl={entry.source.iconUrl} />

      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
          {withTooltips ? <TruncatedText text={label} /> : <span className="truncate">{label}</span>}
          <LanguageBadge locale={entry.locale} className="shrink-0" />
          {entry.status === 'REJECTED' && (
            <Badge variant="destructive" className="shrink-0" title={t('detail.rejectedTooltip')}>
              {t('detail.readingState.obsolete')}
            </Badge>
          )}
          {entry.status === 'PENDING' && !withTooltips && (
            <span className="inline-flex shrink-0 text-amber-500" title={t('detail.pendingTooltip')}>
              <TriangleAlert className="size-4" />
            </span>
          )}
          {entry.status === 'PENDING' && withTooltips && (
            <Tooltip>
              <TooltipTrigger render={<span tabIndex={0} className="inline-flex shrink-0 text-amber-500" />}>
                <TriangleAlert className="size-4" />
              </TooltipTrigger>
              <TooltipContent>{t('detail.pendingTooltip')}</TooltipContent>
            </Tooltip>
          )}
        </span>
        {entry.title !== null && <span className="truncate text-xs text-muted-foreground">{entry.source.name}</span>}
        {progress.length > 0 && <span className="truncate text-xs text-muted-foreground">{progress.join(' · ')}</span>}
      </span>
    </span>
  );
}

export default ComicReadingEntryInfo;
