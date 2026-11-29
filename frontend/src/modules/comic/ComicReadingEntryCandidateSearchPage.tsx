import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useSearchParams } from 'react-router';
import { ArrowLeft, Search } from 'lucide-react';
import type { Comic } from '@/services/comic/types';
import PageContainer from '@/common/components/PageContainer';
import TruncatedText from '@/common/components/TruncatedText';
import PageTitle from '@/common/components/PageTitle';
import { Button } from '@/common/components/ui/button';
import { Input } from '@/common/components/ui/input';
import { Spinner } from '@/common/components/ui/spinner';
import ComicReadingEntryCandidateDialog from './ComicReadingEntryCandidateDialog';
import ComicReadingEntryCandidateGroup from './ComicReadingEntryCandidateGroup';
import ComicReadingEntryCandidateSearchSummary from './ComicReadingEntryCandidateSearchSummary';
import type { EntryCandidateSelection } from './searchEntryCandidates';
import { useComicReadingEntryCandidateSearch } from './useComicReadingEntryCandidateSearch';

function ComicReadingEntryCandidateSearchPage() {
  const { t } = useTranslation();
  const comic = useLoaderData<Comic>();
  const [searchParams, setSearchParams] = useSearchParams();

  // The searched text lives in the URL so back, reload and sharing recover it. With no text in the URL it searches
  // the comic's own title, so arriving here already starts looking.
  const keywords = searchParams.get('q') ?? comic.title;
  const [selectedCandidate, setSelectedCandidate] = useState<EntryCandidateSelection | null>(null);
  const [inputValue, setInputValue] = useState(keywords);
  const [previousKeywords, setPreviousKeywords] = useState(keywords);
  // If the URL's text changed for some reason other than this form (e.g. the back button), bring the input along.
  // Adjusting state during render avoids the extra pass an effect would add.
  if (keywords !== previousKeywords) {
    setPreviousKeywords(keywords);
    setInputValue(keywords);
  }
  const titles = [comic.title, ...comic.alternativeTitles.filter((title) => title !== comic.title)];

  const {
    isLoadingSources,
    hasSourcesLoadError,
    candidateGroups,
    emptySources,
    failedSources,
    sourcesStillSearching,
    discardedCandidatesCount,
    sourcesToSearchCount,
    sourcesSettledCount,
    isSearching,
  } = useComicReadingEntryCandidateSearch(keywords);

  function search(text: string) {
    const trimmed = text.trim();
    if (trimmed === '') return;
    // `replace` so that going back from here leaves for the comic instead of stepping through earlier searches.
    setSearchParams({ q: trimmed }, { replace: true });
  }

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    search(inputValue);
  }

  function handleTitleClick(title: string) {
    setInputValue(title);
    search(title);
  }

  const candidatesCount = candidateGroups.reduce((total, group) => total + group.candidates.length, 0);

  function renderResults() {
    if (isLoadingSources) {
      return (
        <div className="flex justify-center">
          <Spinner />
        </div>
      );
    }
    if (hasSourcesLoadError) {
      return <p className="text-sm text-muted-foreground">{t('candidateSearch.sourcesLoadError')}</p>;
    }
    if (sourcesToSearchCount === 0) {
      return <p className="text-sm text-muted-foreground">{t('candidateSearch.noSources')}</p>;
    }
    return (
      <div className="flex flex-col gap-6">
        <ComicReadingEntryCandidateSearchSummary
          sourcesSettledCount={sourcesSettledCount}
          sourcesToSearchCount={sourcesToSearchCount}
          candidatesCount={candidatesCount}
          sourcesWithCandidates={candidateGroups.map((group) => group.source)}
          sourcesStillSearching={sourcesStillSearching}
          emptySources={emptySources}
          failedSources={failedSources}
          discardedCandidatesCount={discardedCandidatesCount}
        />
        {candidateGroups.map((group) => (
          <ComicReadingEntryCandidateGroup
            key={group.source.id}
            group={group}
            onSelectCandidate={setSelectedCandidate}
          />
        ))}
        {isSearching && (
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            {t('candidateSearch.searchingMore')}
          </p>
        )}
        {/* With failed sources "nobody has it" would be a guess: some of them never answered. */}
        {!isSearching && candidateGroups.length === 0 && failedSources.length === 0 && (
          <p className="text-sm text-muted-foreground">{t('candidateSearch.noCandidates')}</p>
        )}
      </div>
    );
  }

  return (
    <PageContainer className="max-w-5xl">
      {/* The header is one line, at every width: the link back to the comic is an arrow plus the comic's title, so
          the results start higher. The page title stays for screen readers. */}
      <div className="mb-4">
        <Link
          to={`/comics/${comic.slug}`}
          className="inline-flex max-w-full items-center gap-2 text-base text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-5 shrink-0" />
          <span className="sr-only">{t('candidateSearch.back')}: </span>
          <TruncatedText text={comic.title} className="min-w-0" />
        </Link>
        <PageTitle className="sr-only">{t('candidateSearch.title')}</PageTitle>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          type="search"
          aria-label={t('candidateSearch.searchLabel')}
          placeholder={t('candidateSearch.searchPlaceholder')}
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
        />
        <Button type="submit">
          <Search />
          {t('candidateSearch.search')}
        </Button>
      </form>
      {titles.length > 1 && (
        // A single scrollable line on phones; wraps from `sm` up. The "Titles" label is only for wider screens.
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="hidden text-sm text-muted-foreground sm:inline">{t('candidateSearch.titles')}</span>
          {titles.map((title) => (
            <Button
              key={title}
              className="shrink-0"
              type="button"
              variant={title === keywords ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => handleTitleClick(title)}
            >
              {title}
            </Button>
          ))}
        </div>
      )}
      <div className="mt-4 sm:mt-6">{renderResults()}</div>
      {/* One dialog for the whole list, not one per card; the key gives each candidate a clean state. */}
      {selectedCandidate && (
        <ComicReadingEntryCandidateDialog
          key={`${selectedCandidate.source.id}:${selectedCandidate.candidate.externalId}`}
          comicSlug={comic.slug}
          selection={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}
    </PageContainer>
  );
}

export default ComicReadingEntryCandidateSearchPage;
