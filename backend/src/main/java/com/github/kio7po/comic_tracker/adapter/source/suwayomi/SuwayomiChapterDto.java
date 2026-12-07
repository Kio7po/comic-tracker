package com.github.kio7po.comic_tracker.adapter.source.suwayomi;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * @param id Suwayomi's own id of the chapter, not ours.
 * @param chapterNumber negative when the site gives no number.
 * @param sourceOrder position in the site's list, starting at 1 for the oldest chapter.
 * @param uploadDate epoch milliseconds, sent as a string (GraphQL {@code LongString}); "0" when the site gives none.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
record SuwayomiChapterDto(Integer id, String name, Double chapterNumber, Integer sourceOrder, String realUrl,
        String uploadDate) {
}
