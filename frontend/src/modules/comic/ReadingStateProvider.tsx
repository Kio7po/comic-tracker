import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { getByComic } from '@/services/readingState/api/readingState';
import type { ReadingState } from '@/services/readingState/types';
import { useAuth } from '@/common/components/AuthProvider';
import { toast } from '@/common/components/ui/toast';
import { ApiError } from '@/common/api';

interface ReadingStateContextValue {
  // null when the user isn't tracking the comic (or isn't logged in).
  readingState: ReadingState | null;
  isLoading: boolean;
  setReadingState: (readingState: ReadingState | null) => void;
}

const ReadingStateContext = createContext<ReadingStateContextValue | null>(null);

// The logged-in user's reading state for the comic being viewed, loaded once and shared by everything
// on the detail page that shows or changes it (the library button and its dialog, the reading entries
// list), so a change made in one place shows up in the others without a second request.
function ReadingStateProvider({ comicSlug, children }: Readonly<{ comicSlug: string; children: ReactNode }>) {
  const { t } = useTranslation();
  const { user, isLoading: isAuthLoading } = useAuth();

  const [readingState, setReadingState] = useState<ReadingState | null>(null);
  const [isFetching, setIsFetching] = useState(true);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }
    if (!user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsFetching(false);
      return;
    }

    const controller = new AbortController();
    setIsFetching(true);
    getByComic(comicSlug, { signal: controller.signal })
      .then(setReadingState)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setReadingState(null);
          return;
        }
        // Falls back to the same "not tracked" state rather than leaving the page without one, so the
        // user still has something to act on (retry via the Add button) instead of it silently
        // disappearing.
        toast.add({ title: t('errors.actionFailed'), type: 'error' });
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsFetching(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [comicSlug, user, isAuthLoading, t]);

  const isLoading = isAuthLoading || (user !== null && isFetching);

  // setReadingState is a stable reference (useState guarantees it), so it's safe as a dependency.
  const value = useMemo(() => ({ readingState, isLoading, setReadingState }), [readingState, isLoading]);

  return <ReadingStateContext.Provider value={value}>{children}</ReadingStateContext.Provider>;
}

function useReadingState(): ReadingStateContextValue {
  const context = useContext(ReadingStateContext);
  if (!context) {
    throw new Error('useReadingState must be used within a ReadingStateProvider');
  }
  return context;
}

export { ReadingStateProvider, useReadingState };
