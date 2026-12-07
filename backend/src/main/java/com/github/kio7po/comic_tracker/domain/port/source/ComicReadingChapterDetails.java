package com.github.kio7po.comic_tracker.domain.port.source;

import java.math.BigDecimal;
import java.time.Instant;

import org.jspecify.annotations.Nullable;

/**
 * One chapter of a work as the site lists it.
 *
 * @param externalId the chapter's identifier in the provider; unique within the work (the number is not: a site can
 *            list two chapters with the same one).
 * @param number null when the site gives none or it isn't a number. Decimal because sites publish parts like 144.5.
 * @param title null when the site gives only the number.
 * @param url where the chapter can be read; null when the provider can't build one.
 * @param publishedAt null when the site doesn't say.
 */
public record ComicReadingChapterDetails(String externalId, @Nullable BigDecimal number, @Nullable String title,
        @Nullable String url, @Nullable Instant publishedAt) {
}
