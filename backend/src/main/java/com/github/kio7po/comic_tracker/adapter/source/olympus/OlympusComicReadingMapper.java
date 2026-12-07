package com.github.kio7po.comic_tracker.adapter.source.olympus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.List;

import com.github.kio7po.comic_tracker.domain.enums.ComicStatus;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingChapterDetails;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingChapterPage;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingCoverLocation;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingEntryCandidate;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingEntryDetails;

final class OlympusComicReadingMapper {

    private OlympusComicReadingMapper() {
    }

    static ComicReadingEntryCandidate toEntryCandidate(OlympusMangaDto dto, String baseUrl) {
        return new ComicReadingEntryCandidate(externalId(dto), dto.name(), mangaUrl(baseUrl, dto.slug()),
                toCoverLocation(dto.cover()));
    }

    // La portada de Olympus es una URL pública de su CDN, así que se entrega tal cual.
    private static ComicReadingCoverLocation toCoverLocation(String cover) {
        return cover == null || cover.isBlank() ? null : new ComicReadingCoverLocation.PublicUrl(cover);
    }

    static String externalId(OlympusMangaDto dto) {
        return dto.id() == null ? null : dto.id().toString();
    }

    static String mangaUrl(String baseUrl, String slug) {
        return "%s/series/comic-%s".formatted(baseUrl, slug);
    }

    static ComicReadingEntryDetails toDetails(OlympusMangaDto manga, OlympusChapterListResponseDto chapters,
            String baseUrl) {
        Integer availableChapters = chapters == null || chapters.meta() == null ? null : chapters.meta().total();
        Instant latestChapterAt = latestChapterAt(chapters == null ? null : chapters.data());
        // Olympus no da autor de la obra: solo el equipo de scanlation que la publica.
        return new ComicReadingEntryDetails(externalId(manga), mangaUrl(baseUrl, manga.slug()), manga.name(),
                availableChapters, latestChapterAt, null, toComicStatus(manga.status()),
                manga.summary() == null || manga.summary().isBlank() ? null : manga.summary());
    }

    static ComicReadingChapterPage toChapterPage(OlympusChapterListResponseDto response, String baseUrl, String slug) {
        List<ComicReadingChapterDetails> chapters = response.data().stream()
                .map(dto -> toChapterDetails(dto, baseUrl, slug))
                .toList();
        return new ComicReadingChapterPage(chapters, response.meta().total(), response.meta().perPage());
    }

    // Olympus da el id del capítulo pero no su dirección: /capitulo/{id}/comic-{slug} redirige a la página del
    // capítulo y vale también cuando dos capítulos comparten número, algo que /series/.../capitulo/{número} no resuelve.
    private static ComicReadingChapterDetails toChapterDetails(OlympusChapterDto dto, String baseUrl, String slug) {
        String url = "%s/capitulo/%d/comic-%s".formatted(baseUrl, dto.id(), slug);
        return new ComicReadingChapterDetails(dto.id().toString(), toChapterNumber(dto.name()), null, url,
                toInstant(dto.publishedAt()));
    }

    private static BigDecimal toChapterNumber(String name) {
        try {
            return new BigDecimal(name.trim());
        } catch (NumberFormatException | NullPointerException e) {
            return null;
        }
    }

    private static Instant toInstant(String value) {
        try {
            return Instant.parse(value);
        } catch (DateTimeParseException | NullPointerException e) {
            return null;
        }
    }

    // Se mapea por id y no por la etiqueta en español, que puede cambiar. Los ids vistos en Olympus son 1 Activo,
    // 3 Pausado por el autor (Hiatus), 4 Finalizado, 5 Cancelado por el autor y 7 Abandonado por el scan, que es un
    // estado conocido sin equivalente exacto. Un id que no está aquí es un estado que no se conoce: null.
    static ComicStatus toComicStatus(OlympusMangaStatusDto status) {
        if (status == null || status.id() == null) {
            return null;
        }
        return switch (status.id()) {
            case 1 -> ComicStatus.ONGOING;
            case 3 -> ComicStatus.HIATUS;
            case 4 -> ComicStatus.COMPLETED;
            case 5 -> ComicStatus.CANCELLED;
            case 7 -> ComicStatus.OTHER;
            default -> null;
        };
    }

    private static Instant latestChapterAt(List<OlympusChapterDto> chapterList) {
        if (chapterList == null || chapterList.isEmpty()) {
            return null;
        }
        return toInstant(chapterList.get(0).publishedAt());
    }
}
