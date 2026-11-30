import { useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { getBySlug } from '@/services/comic/api/comic';
import { ApiError } from '@/common/api/ApiError';
import PageContainer from '@/common/components/PageContainer';
import ComicCoverPanel from './ComicCoverPanel';
import ComicHeader from './ComicHeader';
import ComicMobileHeader from './ComicMobileHeader';
import ComicSynopsis from './ComicSynopsis';
import ComicReadingSources from './ComicReadingSources';
import ComicSidebarInfo from './ComicSidebarInfo';
import { ReadingStateProvider } from './ReadingStateProvider';
import type { Comic } from '@/services/comic/types';

export async function comicDetailLoader({ params, request }: LoaderFunctionArgs): Promise<Comic> {
  try {
    return await getBySlug(params.slug!, { signal: request.signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new Response('Not Found', { status: 404 });
    }
    throw error;
  }
}

function ComicDetailPage() {
  const comic = useLoaderData<typeof comicDetailLoader>();

  return (
    <PageContainer className="max-w-7xl">
      {/* key: going from one comic to another reuses this page, so the state must start over. */}
      <ReadingStateProvider key={comic.slug} comicSlug={comic.slug}>
        <ComicMobileHeader comic={comic} />
        <div className="flex flex-col gap-8 lg:flex-row">
          <ComicCoverPanel comic={comic} />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <div className="hidden lg:block">
              <ComicHeader comic={comic} />
            </div>
            <div className="flex flex-col gap-6 lg:flex-row">
              <div className="flex min-w-0 flex-1 flex-col gap-6">
                <ComicSynopsis synopsis={comic.synopsis} />
                <ComicReadingSources comicSlug={comic.slug} />
              </div>
              <ComicSidebarInfo comic={comic} />
            </div>
          </div>
        </div>
      </ReadingStateProvider>
    </PageContainer>
  );
}

export default ComicDetailPage;
