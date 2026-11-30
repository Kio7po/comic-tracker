import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, CircleAlert, CircleCheck, CircleX, EyeOff, Search, Unlink, X } from 'lucide-react';
import type { ComicReadingSource } from '@/services/source/types';
import SourceIcon from '@/common/components/SourceIcon';
import { cn } from '@/common/lib/utils';
import { Badge, badgeVariants } from '@/common/components/ui/badge';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/common/components/ui/popover';
import { Spinner } from '@/common/components/ui/spinner';

type SummaryChipVariant = 'secondary' | 'outline' | 'destructive';

// Bigger than the Badge's own default (h-5, text-xs, 12px icons), which reads too small as a standalone figure. The
// icon grows (size-4) without the text doing so; the `!` is needed because the Badge itself forces its icons' size.
const SUMMARY_CHIP_SIZE = 'h-6 px-3 text-xs [&>svg]:size-4!';

function SummaryChip({
  variant,
  title,
  children,
}: Readonly<{ variant: SummaryChipVariant; title?: string; children: ReactNode }>) {
  return (
    <Badge render={<li />} variant={variant} title={title} className={SUMMARY_CHIP_SIZE}>
      {children}
    </Badge>
  );
}

interface SourceListChipProps {
  variant: SummaryChipVariant;
  /** Heading of the popover that opens on click, above the source names. */
  sourceListTitle: string;
  /** Icon shown before the popover's heading. */
  sourceListIcon: ReactNode;
  sources: readonly ComicReadingSource[];
  children: ReactNode;
}

// A chip that, when clicked, names the sources it counts. Click rather than hover so it also works on touch screens.
function SourceListChip({ variant, sourceListTitle, sourceListIcon, sources, children }: Readonly<SourceListChipProps>) {
  return (
    <li>
      <Popover>
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(badgeVariants({ variant }), SUMMARY_CHIP_SIZE, 'cursor-pointer hover:opacity-80')}
            />
          }
        >
          {children}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64">
          <PopoverHeader>
            <PopoverTitle className="flex items-center gap-2">
              {sourceListIcon}
              {sourceListTitle}
            </PopoverTitle>
          </PopoverHeader>
          <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
            {sources.map((source) => (
              <li key={source.id} className="flex items-center gap-2">
                <SourceIcon name={source.name} iconUrl={source.iconUrl} className="size-5 rounded-sm text-xs" />
                <span className="min-w-0 break-words">{source.name}</span>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </li>
  );
}

interface ComicReadingEntryCandidateSearchSummaryProps {
  sourcesSettledCount: number;
  sourcesToSearchCount: number;
  candidatesCount: number;
  sourcesWithCandidates: readonly ComicReadingSource[];
  sourcesStillSearching: readonly ComicReadingSource[];
  emptySources: readonly ComicReadingSource[];
  failedSources: readonly ComicReadingSource[];
  discardedCandidatesCount: number;
}

/**
 * Totals of the search so far. Each chip that counts sources names them when clicked.
 */
function ComicReadingEntryCandidateSearchSummary({
  sourcesSettledCount,
  sourcesToSearchCount,
  candidatesCount,
  sourcesWithCandidates,
  sourcesStillSearching,
  emptySources,
  failedSources,
  discardedCandidatesCount,
}: Readonly<ComicReadingEntryCandidateSearchSummaryProps>) {
  const { t } = useTranslation();

  return (
    <ul className="flex flex-wrap gap-2 text-sm text-muted-foreground">
      {sourcesStillSearching.length > 0 && (
        <SourceListChip
          variant="outline"
          sourceListTitle={t('candidateSearch.summary.stillSearchingSourcesTitle')}
          sourceListIcon={<Search className="size-4 shrink-0" />}
          sources={sourcesStillSearching}
        >
          <Spinner data-icon="inline-start" />
          {t('candidateSearch.searching', { settled: sourcesSettledCount, total: sourcesToSearchCount })}
        </SourceListChip>
      )}
      {candidatesCount > 0 && (
        <SourceListChip
          variant="secondary"
          sourceListTitle={t('candidateSearch.summary.sourcesWithCandidatesTitle')}
          sourceListIcon={<Check className="size-4 shrink-0" />}
          sources={sourcesWithCandidates}
        >
          <CircleCheck data-icon="inline-start" />
          {t('candidateSearch.summary.candidates', { count: candidatesCount })}{' '}
          {t('candidateSearch.summary.inSourcesWithCandidates', { count: sourcesWithCandidates.length })}
        </SourceListChip>
      )}
      {emptySources.length > 0 && (
        <SourceListChip
          variant="outline"
          sourceListTitle={t('candidateSearch.summary.emptySourcesTitle')}
          sourceListIcon={<X className="size-4 shrink-0" />}
          sources={emptySources}
        >
          <CircleX data-icon="inline-start" />
          {t('candidateSearch.summary.emptySources', { count: emptySources.length })}
        </SourceListChip>
      )}
      {failedSources.length > 0 && (
        <SourceListChip
          variant="destructive"
          sourceListTitle={t('candidateSearch.summary.failedSourcesTitle')}
          sourceListIcon={<Unlink className="size-4 shrink-0" />}
          sources={failedSources}
        >
          <CircleAlert data-icon="inline-start" />
          {t('candidateSearch.summary.failedSources', { count: failedSources.length })}
        </SourceListChip>
      )}
      {discardedCandidatesCount > 0 && (
        <SummaryChip variant="outline" title={t('candidateSearch.summary.discardedCandidatesExplanation')}>
          <EyeOff data-icon="inline-start" />
          {t('candidateSearch.summary.discardedCandidates', { count: discardedCandidatesCount })}
        </SummaryChip>
      )}
    </ul>
  );
}

export default ComicReadingEntryCandidateSearchSummary;
