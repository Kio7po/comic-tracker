import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Activity, Calendar, ExternalLink as ExternalLinkIcon, Globe, Layers, Users } from 'lucide-react';
import { submitFromCandidate } from '@/services/source/api/readingEntry';
import { findCandidateDetails } from '@/services/source/api/readingSource';
import type { ComicReadingEntryCandidateDetails } from '@/services/source/types';
import { ApiError, ProblemType } from '@/common/api';
import { MOBILE_QUERY, useMediaQuery } from '@/common/hooks/useMediaQuery';
import { detectLanguage } from '@/common/lib/detectLanguage';
import { formatRelativeTime } from '@/common/lib/formatRelativeTime';
import { cn } from '@/common/lib/utils';
import ExternalLink from '@/common/components/ExternalLink';
import LanguageCombobox from '@/common/components/LanguageCombobox';
import { Button, buttonVariants } from '@/common/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/common/components/ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
} from '@/common/components/ui/drawer';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/common/components/ui/field';
import { Spinner } from '@/common/components/ui/spinner';
import { toast } from '@/common/components/ui/toast';
import ComicReadingEntryCandidateCover from './ComicReadingEntryCandidateCover';
import type { EntryCandidateSelection } from './searchEntryCandidates';
import { suggestedEntryNavigationState } from './suggestedEntry';

interface ComicReadingEntryCandidateDialogProps {
  comicSlug: string;
  selection: EntryCandidateSelection;
  onClose: () => void;
}

/**
 * Details of one candidate, and the way to suggest it as an entry of the comic. It opens right away showing only a
 * loader, because these sources are slow and the user should see that they have to wait; closing it meanwhile
 * cancels the request. Mount it with a `key` that identifies the candidate: each one starts from a clean state
 * (details, language, errors) instead of inheriting the last one's.
 */
function ComicReadingEntryCandidateDialog({
  comicSlug,
  selection,
  onClose,
}: Readonly<ComicReadingEntryCandidateDialogProps>) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const { source, providerKey, candidate } = selection;

  const [details, setDetails] = useState<ComicReadingEntryCandidateDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);
  // The language of the content, not of the interface. It starts as what the synopsis says it is, and empty
  // when that can't be told, so that the user has to pick one instead of letting a default go through.
  const [locale, setLocale] = useState('');
  const [suggestedLocale, setSuggestedLocale] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    // The detection is part of the wait: the form only shows once the language is settled, so it doesn't appear
    // empty and fill itself in a moment later.
    findCandidateDetails(source.id, providerKey, candidate.externalId, { signal: controller.signal })
      .then(async (fetchedDetails) => {
        const detected = fetchedDetails.synopsis ? await detectLanguage(fetchedDetails.synopsis) : null;
        if (controller.signal.aborted) return;
        setDetails(fetchedDetails);
        setSuggestedLocale(detected);
        setLocale(detected ?? '');
      })
      .catch(() => {
        // Left as null: the candidate still shows up and can be suggested, saying the details didn't load.
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingDetails(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [source.id, providerKey, candidate.externalId]);

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const entry = await submitFromCandidate(comicSlug, {
        sourceId: source.id,
        providerKey,
        externalId: candidate.externalId,
        locale,
      });
      toast.add({ title: t('candidateSearch.dialog.success'), type: 'success' });
      // The new entry is pending, which the comic's page hides by default: it's told which one it is so that it shows it.
      void navigate(`/comics/${comicSlug}`, { state: suggestedEntryNavigationState(entry.id) });
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.type === ProblemType.DUPLICATE_READING_ENTRY || error.type === ProblemType.DATA_INTEGRITY_CONFLICT)
      ) {
        // Nothing left to do with this candidate: tell the user and let them carry on with the search.
        toast.add({ title: t('candidateSearch.dialog.errors.duplicate'), type: 'info' });
        onClose();
        return;
      }
      const isProviderFailure = error instanceof ApiError && error.type === ProblemType.READING_PROVIDER_FAILED;
      setSubmitError(
        isProviderFailure ? t('candidateSearch.dialog.errors.providerFailed') : t('candidateSearch.dialog.errors.generic'),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const siteUrl = details?.url ?? candidate.url;

  // The dialog's and the drawer's titles are different components, so the choice can't be a variable.
  function renderTitle(className: string) {
    if (isMobile) return <DrawerTitle className={className}>{candidate.title}</DrawerTitle>;
    return <DialogTitle className={className}>{candidate.title}</DialogTitle>;
  }

  function renderSourceDescription() {
    // Read by screen readers only: the source is also one of the visible fields.
    if (isMobile) return <DrawerDescription className="sr-only">{source.name}</DrawerDescription>;
    return <DialogDescription className="sr-only">{source.name}</DialogDescription>;
  }

  function renderField(icon: ReactNode, label: string, value: string) {
    return (
      <p className="flex items-start gap-2">
        <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
        <span className="min-w-0">
          <span className="text-muted-foreground">{label}: </span>
          {value}
        </span>
      </p>
    );
  }

  function renderFields() {
    if (details === null) {
      return <p className="text-sm text-muted-foreground">{t('candidateSearch.dialog.detailsError')}</p>;
    }
    return (
      <div className="flex flex-col gap-1 text-sm">
        {renderField(<Globe className="size-4" />, t('candidateSearch.dialog.source'), source.name)}
        {details.author && renderField(<Users className="size-4" />, t('candidateSearch.dialog.author'), details.author)}
        {details.status &&
          renderField(
            <Activity className="size-4" />,
            t('candidateSearch.dialog.status'),
            t(`catalog.status.${details.status}`),
          )}
        {details.availableChapters !== null &&
          renderField(<Layers className="size-4" />, t('detail.chapters'), String(details.availableChapters))}
        {details.latestChapterAt !== null &&
          renderField(
            <Calendar className="size-4" />,
            t('detail.updated'),
            formatRelativeTime(details.latestChapterAt, i18n.language),
          )}
      </div>
    );
  }

  function renderSynopsis() {
    // Without details we don't know whether there's a synopsis; the fields already say the details didn't load.
    if (details === null) return null;
    return (
      // On a phone it's what gives way first when the drawer runs out of height (min-h-0 lets it shrink below its
      // text), so that the rest doesn't have to scroll.
      <p className="max-h-40 min-h-0 shrink overflow-y-auto text-sm text-muted-foreground">
        {details.synopsis ?? t('detail.noSynopsis')}
      </p>
    );
  }

  // What the candidate is: cover, data and synopsis. The part of the drawer that can scroll.
  function renderDetails() {
    return (
      <>
        <div className="flex items-start gap-4">
          <ComicReadingEntryCandidateCover coverUrl={candidate.coverUrl} className="w-28 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {renderTitle('text-xl font-semibold wrap-break-word')}
            {renderSourceDescription()}
            {renderFields()}
          </div>
        </div>
        {renderSynopsis()}
      </>
    );
  }

  // What the user has to do. In the drawer it stays out of the scrolling part, so it can't end up hidden below it.
  function renderLanguageField() {
    return (
      <>
        <Field>
          <FieldLabel htmlFor="candidate-entry-locale">{t('candidateSearch.dialog.locale')}</FieldLabel>
          <LanguageCombobox
            id="candidate-entry-locale"
            value={locale}
            onValueChange={setLocale}
            placeholder={t('candidateSearch.dialog.localePlaceholder')}
            emptyMessage={t('candidateSearch.dialog.noLanguagesFound')}
          />
          {suggestedLocale !== null && locale === suggestedLocale && (
            // Closer to the picker than the gap between fields, since it's about that picker.
            <FieldDescription className="last:-mt-1.5">{t('candidateSearch.dialog.localeSuggested')}</FieldDescription>
          )}
        </Field>
        <div className="min-h-4">
          <FieldError className="text-xs">{submitError}</FieldError>
        </div>
      </>
    );
  }

  function renderBody() {
    return (
      <div className="flex flex-col gap-4">
        {renderDetails()}
        {renderLanguageField()}
      </div>
    );
  }

  // Next to the submit button because checking the work on its site is the step right before suggesting it. Without
  // a URL (a result can come without one) there's nothing to open.
  function renderOpenSiteButton() {
    if (!siteUrl) return null;
    return (
      <ExternalLink
        href={siteUrl}
        className={buttonVariants({ variant: 'outline', size: isMobile ? 'lg' : 'default' })}
      >
        <ExternalLinkIcon />
        {t('candidateSearch.dialog.openSite')}
      </ExternalLink>
    );
  }

  function renderSubmitButton() {
    return (
      <Button type="submit" size={isMobile ? 'lg' : 'default'} disabled={isSubmitting || locale === ''}>
        {isSubmitting && <Spinner />}
        {isSubmitting ? t('candidateSearch.dialog.suggesting') : t('candidateSearch.dialog.suggest')}
      </Button>
    );
  }

  // While the details load, nothing but a centered loader: the dialog still needs a title for screen readers. On
  // desktop the dialog keeps the width and about the height it will have with the content, so it doesn't resize (and
  // squeeze the content for an instant) when the details arrive.
  function renderLoader() {
    return (
      <div className={cn('flex items-center justify-center', isMobile ? 'min-h-24' : 'min-h-72')}>
        {renderTitle('sr-only')}
        <Spinner className="size-8" />
      </div>
    );
  }

  function handleOpenChange(open: boolean) {
    if (!open) onClose();
  }

  // A language Combobox inside a Dialog is fine on desktop; on phones a Drawer gives it more room and matches the
  // other mobile dialogs of the app.
  if (isMobile) {
    return (
      <Drawer open onOpenChange={handleOpenChange}>
        <DrawerContent>
          {isLoadingDetails ? (
            <div className="p-8">{renderLoader()}</div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
              {/* Only the details scroll, and only when even the synopsis, which shrinks first, isn't enough. */}
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4">{renderDetails()}</div>
              <div className="flex flex-col gap-4 px-4 pt-4">{renderLanguageField()}</div>
              <DrawerFooter>
                {renderSubmitButton()}
                {renderOpenSiteButton()}
                <DrawerClose render={<Button type="button" size="sm" variant="ghost" />}>
                  {t('common.cancel')}
                </DrawerClose>
              </DrawerFooter>
            </form>
          )}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {isLoadingDetails ? (
          renderLoader()
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {renderBody()}
            <DialogFooter>
              {renderOpenSiteButton()}
              {renderSubmitButton()}
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ComicReadingEntryCandidateDialog;
