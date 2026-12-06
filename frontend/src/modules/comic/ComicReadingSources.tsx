import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigationType } from 'react-router';
import { Search } from 'lucide-react';
import { update } from '@/services/readingState/api/readingState';
import { findByComic } from '@/services/source/api/readingEntry';
import type { ComicReadingEntry } from '@/services/source/types';
import { ApiError, ProblemType } from '@/common/api';
import { useAuth } from '@/common/components/AuthProvider';
import { toast } from '@/common/components/ui/toast';
import { appendFromParam } from '@/common/lib/authRedirect';
import { createLanguageNameFormatter } from '@/common/lib/languageName';
import { cn } from '@/common/lib/utils';
import { useLocalStorage } from '@/common/hooks/useLocalStorage';
import { buttonVariants } from '@/common/components/ui/button';
import { Card, CardContent } from '@/common/components/ui/card';
import { Checkbox } from '@/common/components/ui/checkbox';
import { Label } from '@/common/components/ui/label';
import { Spinner } from '@/common/components/ui/spinner';
import ComicReadingEntryRow from './ComicReadingEntryRow';
import { preferredEntryRequest } from './preferredEntryRequest';
import { suggestedEntryIdFrom } from './suggestedEntry';
import { useReadingState } from './ReadingStateProvider';
import ReadingSourceLocaleFilter from './ReadingSourceLocaleFilter';
import SuggestReadingSourceDialog from './SuggestReadingSourceDialog';

function ComicReadingSources({ comicSlug }: Readonly<{ comicSlug: string }>) {
  const { t, i18n } = useTranslation();
  const { user, isLoading: isAuthLoading } = useAuth();
  const location = useLocation();

  const [entries, setEntries] = useState<ComicReadingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { readingState, setReadingState } = useReadingState();
  const preferredEntryId = readingState?.preferredEntry?.id ?? null;
  const [savingEntryId, setSavingEntryId] = useState<number | null>(null);
  // The entry the user has just suggested, when this page was reached by suggesting it. Only on a PUSH: a reload, or
  // going back to this page, keeps the navigation's state but isn't that arrival any more.
  const navigationType = useNavigationType();
  const [suggestedEntryId] = useState(() =>
    navigationType === 'PUSH' ? suggestedEntryIdFrom(location.state) : null,
  );
  const [showPending, setShowPending] = useLocalStorage('showPendingReadingSources', false);
  // Defaults to the user's preferred reading locale so the list opens
  // already narrowed to it; empty means "no filter, show every language".
  // If auth is still resolving at mount, this just misses the default and starts
  // unfiltered instead, safe direction to fail in, since it shows more, not less.
  const [selectedLocaleCodes, setSelectedLocaleCodes] = useState<string[]>(() =>
    user?.locale ? [user.locale] : [],
  );

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    setHasError(false);
    findByComic(comicSlug, undefined, { signal: controller.signal })
      .then(setEntries)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setHasError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [comicSlug]);

  // Only offers languages actually present among this comic's sources - showing the full
  // curated language list (see SuggestReadingSourceDialog) would let the user pick one that
  // filters everything out.
  const localeOptions = useMemo(() => {
    const nameOf = createLanguageNameFormatter(i18n.language);
    const distinctLocales = Array.from(new Set(entries.map((entry) => entry.locale)));
    return distinctLocales
      .map((code) => ({ value: code, label: nameOf(code) }))
      .sort((a, b) => a.label.localeCompare(b.label, i18n.language));
  }, [entries, i18n.language]);
  // selectedLocaleCodes can hold a code that isn't (or no longer is) one of localeOptions - e.g.
  // the user's default locale has no source in it. Everything (the chips shown, the filtering
  // applied, the reset button) has to agree on the same effective selection, the intersection
  // with what's actually available, or they drift out of sync with each other, like the chips
  // showing "nothing selected" while entries are still being filtered down to zero.
  const selectedLocaleOptions = localeOptions.filter((option) => selectedLocaleCodes.includes(option.value));
  const effectiveLocaleCodes = selectedLocaleOptions.map((option) => option.value);
  const defaultLocaleCodes =
    user?.locale && localeOptions.some((option) => option.value === user.locale) ? [user.locale] : [];
  const isLocaleFilterAtDefault =
    effectiveLocaleCodes.length === defaultLocaleCodes.length &&
    defaultLocaleCodes.every((code) => effectiveLocaleCodes.includes(code));

  // The preferred entry always shows, even when the filters (or it being rejected) would hide it:
  // otherwise the user would see "no preference" while having one. The same goes for the one just suggested, which is
  // pending and so hidden by default: it's what the user came back to use.
  const visibleEntries = entries.filter(
    (entry) =>
      entry.id === preferredEntryId ||
      entry.id === suggestedEntryId ||
      ((entry.status === 'APPROVED' || (showPending && entry.status === 'PENDING')) &&
        (effectiveLocaleCodes.length === 0 || effectiveLocaleCodes.includes(entry.locale))),
  );

  async function handleTogglePreferred(entry: ComicReadingEntry) {
    if (!readingState) return;
    setSavingEntryId(entry.id);
    try {
      const newPreferredId = entry.id === preferredEntryId ? null : entry.id;
      setReadingState(await update(comicSlug, preferredEntryRequest(readingState, newPreferredId)));
    } catch (error) {
      if (error instanceof ApiError && error.type === ProblemType.READING_STATE_NOT_FOUND) {
        // Removed elsewhere (another tab, the library...): nothing left to set a preference on.
        toast.add({ title: t('detail.readingState.errors.alreadyRemoved'), type: 'info' });
        setReadingState(null);
      } else {
        toast.add({ title: t('errors.actionFailed'), type: 'error' });
      }
    } finally {
      setSavingEntryId(null);
    }
  }

  function renderList() {
    if (isLoading) {
      return (
        <div className="mt-4 flex justify-center">
          <Spinner />
        </div>
      );
    }
    if (hasError) {
      return <p className="mt-2 text-sm text-muted-foreground">{t('detail.readingSourcesError')}</p>;
    }
    if (visibleEntries.length === 0) {
      const emptyMessage = entries.length > 0 ? t('detail.readingSourcesFilteredEmpty') : t('detail.readingSourcesEmpty');
      return <p className="mt-2 text-sm text-muted-foreground">{emptyMessage}</p>;
    }
    return (
      <ul className="mt-2 flex flex-col gap-2">
        {visibleEntries.map((entry) => (
          <li key={entry.id}>
            <ComicReadingEntryRow
              entry={entry}
              isPreferred={entry.id === preferredEntryId}
              isHighlighted={entry.id === suggestedEntryId}
              onTogglePreferred={readingState ? handleTogglePreferred : undefined}
              isSaving={savingEntryId === entry.id}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Card>
      <CardContent>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-foreground">{t('detail.readingSources')}</h2>
          {!isAuthLoading &&
            (user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={`/comics/${comicSlug}/find-sources`}
                  title={t('candidateSearch.trigger')}
                  // Only the magnifier on phones, where the label doesn't fit next to the section's title; the text
                  // stays for screen readers.
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'max-sm:size-8 max-sm:px-0')}
                >
                  <Search />
                  <span className="sr-only sm:not-sr-only">{t('candidateSearch.trigger')}</span>
                </Link>
                <SuggestReadingSourceDialog
                  comicSlug={comicSlug}
                  onEntrySubmitted={(entry) => setEntries((previous) => [...previous, entry])}
                />
              </div>
            ) : (
              <Link
                to={appendFromParam('/login', location.pathname + location.search)}
                className="text-sm text-primary underline-offset-4 hover:underline"
              >
                {t('detail.suggestSource.loginPrompt')}
              </Link>
            ))}
        </div>
        {localeOptions.length > 1 && (
          <ReadingSourceLocaleFilter
            options={localeOptions}
            selectedOptions={selectedLocaleOptions}
            onSelectedOptionsChange={(options) => setSelectedLocaleCodes(options.map((option) => option.value))}
            isAtDefault={isLocaleFilterAtDefault}
            onReset={() => setSelectedLocaleCodes(defaultLocaleCodes)}
          />
        )}
        <div className="mt-4 mb-6 flex items-center gap-2.5">
          <Checkbox
            id="show-pending-sources"
            checked={showPending}
            onCheckedChange={(checked) => setShowPending(checked === true)}
          />
          <Label htmlFor="show-pending-sources" className="text-sm font-normal text-muted-foreground">
            {t('detail.showPendingSources')}
          </Label>
        </div>
        {renderList()}
      </CardContent>
    </Card>
  );
}

export default ComicReadingSources;