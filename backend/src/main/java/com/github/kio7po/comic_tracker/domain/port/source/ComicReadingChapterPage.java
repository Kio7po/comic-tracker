package com.github.kio7po.comic_tracker.domain.port.source;

import java.util.List;

/**
 * One page of a work's chapters, in the order that was asked for.
 *
 * @param chapters at most {@code pageSize}; empty when the page is past the last one.
 * @param total how many chapters the work has in all, not only in this page.
 * @param pageSize how many chapters a full page holds; every page has that many except the last, which may have
 *            fewer. A provider that has no pages answers everything in one and reports the total as the size.
 */
public record ComicReadingChapterPage(List<ComicReadingChapterDetails> chapters, int total, int pageSize) {
}
