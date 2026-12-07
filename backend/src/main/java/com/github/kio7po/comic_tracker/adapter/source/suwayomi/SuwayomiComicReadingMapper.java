package com.github.kio7po.comic_tracker.adapter.source.suwayomi;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.OptionalLong;

import com.github.kio7po.comic_tracker.domain.common.SortDirection;
import com.github.kio7po.comic_tracker.domain.enums.ComicStatus;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingChapterDetails;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingChapterPage;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingCoverLocation;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingEntryDetails;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingEntryCandidate;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingSourceDescriptor;

final class SuwayomiComicReadingMapper {

    private SuwayomiComicReadingMapper() {
    }

    static ComicReadingSourceDescriptor toReadingSourceDescriptor(SuwayomiSourceDto suwayomiSource) {
        return new ComicReadingSourceDescriptor(suwayomiSource.id(), suwayomiSource.name(),
                suwayomiSource.homeUrl());
    }

    static ComicReadingEntryCandidate toEntryCandidate(SuwayomiMangaDto suwayomiManga) {
        return new ComicReadingEntryCandidate(toExternalComicId(suwayomiManga), suwayomiManga.title(),
                suwayomiManga.realUrl(), toCoverLocation(suwayomiManga));
    }

    // Suwayomi no da la dirección original de la imagen, solo una ruta propia: la portada solo se puede servir a
    // través de él. Sus portadas son por obra, así que el id de la portada es el id de la obra.
    private static ComicReadingCoverLocation toCoverLocation(SuwayomiMangaDto suwayomiManga) {
        String thumbnailUrl = suwayomiManga.thumbnailUrl();
        return thumbnailUrl == null || thumbnailUrl.isBlank() ? null
                : new ComicReadingCoverLocation.ServedByProvider(toExternalComicId(suwayomiManga));
    }

    static String toExternalComicId(SuwayomiMangaDto suwayomiManga) {
        return suwayomiManga.id().toString();
    }

    static ComicReadingEntryDetails toReadingEntryDetails(SuwayomiMangaWithChaptersDto suwayomiMangaWithChapters) {
        SuwayomiMangaDto suwayomiManga = suwayomiMangaWithChapters.manga();
        List<SuwayomiChapterDto> chapters = suwayomiMangaWithChapters.chapters();
        return new ComicReadingEntryDetails(toExternalComicId(suwayomiManga), suwayomiManga.realUrl(),
                suwayomiManga.title(), chapters.size(), latestChapterAt(chapters),
                nullIfBlank(suwayomiManga.author()), toComicStatus(suwayomiManga.status()),
                nullIfBlank(suwayomiManga.description()));
    }

    // Suwayomi da todos los capítulos de una vez, así que es una única página del tamaño del total; en descendente se
    // invierte la lista, que se ordena por sourceOrder (1 = el más antiguo) en vez de fiarse del orden de la respuesta.
    static ComicReadingChapterPage toChapterPage(List<SuwayomiChapterDto> chapters, SortDirection direction) {
        List<SuwayomiChapterDto> ascending = chapters.stream()
                .sorted(Comparator.comparing(SuwayomiChapterDto::sourceOrder))
                .toList();
        List<SuwayomiChapterDto> ordered = direction == SortDirection.ASC ? ascending : ascending.reversed();
        return new ComicReadingChapterPage(ordered.stream().map(SuwayomiComicReadingMapper::toChapterDetails).toList(),
                chapters.size(), Math.max(chapters.size(), 1));
    }

    private static ComicReadingChapterDetails toChapterDetails(SuwayomiChapterDto chapter) {
        return new ComicReadingChapterDetails(chapter.id().toString(), toChapterNumber(chapter.chapterNumber()),
                nullIfBlank(chapter.name()), nullIfBlank(chapter.realUrl()), toInstant(chapter.uploadDate()));
    }

    // Un número negativo es lo que Suwayomi usa para "el sitio no da número".
    private static BigDecimal toChapterNumber(Double chapterNumber) {
        return chapterNumber == null || chapterNumber < 0 ? null : BigDecimal.valueOf(chapterNumber);
    }

    private static Instant toInstant(String uploadDate) {
        if (uploadDate == null) {
            return null;
        }
        long millis = Long.parseLong(uploadDate);
        return millis > 0 ? Instant.ofEpochMilli(millis) : null;
    }

    // "UNKNOWN" y lo que no reconocemos quedan en null: no se sabe. OTHER es solo para un estado que Suwayomi sí
    // informa y que no tiene equivalente en el nuestro.
    static ComicStatus toComicStatus(String suwayomiStatus) {
        if (suwayomiStatus == null) {
            return null;
        }
        return switch (suwayomiStatus) {
            case "ONGOING" -> ComicStatus.ONGOING;
            case "COMPLETED" -> ComicStatus.COMPLETED;
            case "ON_HIATUS" -> ComicStatus.HIATUS;
            case "CANCELLED" -> ComicStatus.CANCELLED;
            case "LICENSED", "PUBLISHING_FINISHED" -> ComicStatus.OTHER;
            default -> null;
        };
    }

    private static String nullIfBlank(String text) {
        return text == null || text.isBlank() ? null : text;
    }

    // Suwayomi sends "0" when the site gives no upload date for a chapter.
    private static Instant latestChapterAt(List<SuwayomiChapterDto> chapters) {
        OptionalLong latest = chapters.stream()
                .map(SuwayomiChapterDto::uploadDate)
                .filter(Objects::nonNull)
                .mapToLong(Long::parseLong)
                .filter(millis -> millis > 0)
                .max();
        return latest.isPresent() ? Instant.ofEpochMilli(latest.getAsLong()) : null;
    }
}
