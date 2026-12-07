package com.github.kio7po.comic_tracker.domain.port.source;

import java.util.List;
import java.util.Optional;

import com.github.kio7po.comic_tracker.domain.common.SortDirection;

public interface ComicReadingProvider {

    /**
     * Stable identifier of this provider, persisted in the source and entry references.
     */
    String key();

    /**
     * @param url must already be a well-formed URL.
     * @throws RuntimeException if it can't tell, e.g. the service it relies on is unreachable.
     */
    boolean supports(String url);

    /**
     * The sites this provider can serve.
     */
    List<ComicReadingSourceDescriptor> discoverSources();

    /**
     * @return empty only when the site answered that the work doesn't exist.
     * @throws RuntimeException if it couldn't find out.
     */
    Optional<ComicReadingEntryDetails> fetch(ComicReadingSourceTarget source, ComicReadingEntryTarget entry);

    List<ComicReadingEntryCandidate> search(ComicReadingSourceTarget source, String keywords);

    /**
     * One page of the work's chapters.
     *
     * @param page starting at 1. A page past the last one is answered with an empty page, not an error.
     * @param direction {@link SortDirection#ASC} lists the oldest chapter first and {@link SortDirection#DESC} the
     *            newest first, over the same chapters; the pages of one direction don't line up with the other's.
     * @throws RuntimeException if it couldn't find out, including when the site says the work no longer exists.
     */
    ComicReadingChapterPage fetchChapters(ComicReadingSourceTarget source, ComicReadingEntryTarget entry, int page,
            SortDirection direction);
}
