package com.github.kio7po.comic_tracker.adapter.source.suwayomi;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import com.github.kio7po.comic_tracker.domain.common.SortDirection;
import com.github.kio7po.comic_tracker.domain.enums.ComicStatus;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingChapterDetails;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingChapterPage;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingCoverLocation;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingEntryDetails;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingEntryCandidate;
import com.github.kio7po.comic_tracker.domain.port.source.ComicReadingSourceDescriptor;

class SuwayomiComicReadingMapperTest {

    private static final SuwayomiMangaDto MANGA = new SuwayomiMangaDto(7, "Solo Leveling",
            "https://www.leercapitulo.co/manga/wj10bv5s3y/solo-leveling/", null, null, null, null);

    @Test
    void toReadingSourceDescriptor_usesTheSourceIdNameAndHomeUrl() {
        SuwayomiSourceDto dto = new SuwayomiSourceDto("5621901596522308538", "LeerCapitulo", "es",
                "https://www.leercapitulo.co");

        ComicReadingSourceDescriptor descriptor = SuwayomiComicReadingMapper.toReadingSourceDescriptor(dto);

        assertThat(descriptor.externalId()).isEqualTo("5621901596522308538");
        assertThat(descriptor.name()).isEqualTo("LeerCapitulo");
        assertThat(descriptor.url()).isEqualTo("https://www.leercapitulo.co");
    }

    @Test
    void toEntryCandidate_usesTheMangaIdAsExternalId() {
        ComicReadingEntryCandidate result = SuwayomiComicReadingMapper.toEntryCandidate(MANGA);

        assertThat(result.externalId()).isEqualTo("7");
        assertThat(result.title()).isEqualTo("Solo Leveling");
        assertThat(result.url()).isEqualTo("https://www.leercapitulo.co/manga/wj10bv5s3y/solo-leveling/");
    }

    @Test
    void toEntryCandidate_leavesTheUrlNullWhenSuwayomiHasNotFetchedTheWorkPage() {
        ComicReadingEntryCandidate result = SuwayomiComicReadingMapper
                .toEntryCandidate(new SuwayomiMangaDto(7, "Solo Leveling", null, null, null, null, null));

        assertThat(result.url()).isNull();
    }

    @Test
    void toEntryCandidate_marksTheCoverAsServedByTheProviderUsingTheWorkId() {
        SuwayomiMangaDto manga = new SuwayomiMangaDto(7, "Solo Leveling", MANGA.realUrl(),
                "/api/v1/manga/7/thumbnail", null, null, null);

        ComicReadingEntryCandidate result = SuwayomiComicReadingMapper.toEntryCandidate(manga);

        assertThat(result.cover()).isEqualTo(new ComicReadingCoverLocation.ServedByProvider("7"));
    }

    @ParameterizedTest(name = "thumbnailUrl: [{0}]")
    @NullAndEmptySource
    @ValueSource(strings = "   ")
    void toEntryCandidate_leavesTheCoverNullWhenSuwayomiGivesNoThumbnail(String thumbnailUrl) {
        SuwayomiMangaDto manga = new SuwayomiMangaDto(7, "Solo Leveling", MANGA.realUrl(), thumbnailUrl, null,
                null, null);

        assertThat(SuwayomiComicReadingMapper.toEntryCandidate(manga).cover()).isNull();
    }

    @Test
    void toReadingEntryDetails_mapsIdUrlTitleChapterCountAndNewestUploadDate() {
        SuwayomiMangaWithChaptersDto dto = new SuwayomiMangaWithChaptersDto(MANGA,
                List.of(chapterUploadedAt("1700000000000"), chapterUploadedAt("1710000000000"),
                        chapterUploadedAt("1705000000000")));

        ComicReadingEntryDetails details = SuwayomiComicReadingMapper.toReadingEntryDetails(dto);

        assertThat(details.externalId()).isEqualTo("7");
        assertThat(details.url()).isEqualTo(MANGA.realUrl());
        assertThat(details.title()).isEqualTo("Solo Leveling");
        assertThat(details.availableChapters()).isEqualTo(3);
        assertThat(details.latestChapterAt()).isEqualTo(Instant.ofEpochMilli(1710000000000L));
    }

    @Test
    void toReadingEntryDetails_ignoresChaptersWithoutUploadDateWhenLookingForTheNewest() {
        SuwayomiMangaWithChaptersDto dto = new SuwayomiMangaWithChaptersDto(MANGA,
                List.of(chapterUploadedAt("0"), chapterUploadedAt("1700000000000")));

        ComicReadingEntryDetails details = SuwayomiComicReadingMapper.toReadingEntryDetails(dto);

        assertThat(details.availableChapters()).isEqualTo(2);
        assertThat(details.latestChapterAt()).isEqualTo(Instant.ofEpochMilli(1700000000000L));
    }

    @Test
    void toReadingEntryDetails_leavesLatestChapterAtNullWhenNoChapterHasAnUploadDate() {
        SuwayomiMangaWithChaptersDto dto = new SuwayomiMangaWithChaptersDto(MANGA,
                List.of(chapterUploadedAt("0")));

        assertThat(SuwayomiComicReadingMapper.toReadingEntryDetails(dto).latestChapterAt()).isNull();
    }

    private static SuwayomiChapterDto chapterUploadedAt(String uploadDate) {
        return new SuwayomiChapterDto(1, "Capitulo 1", 1.0, 1, "https://www.leercapitulo.co/leer/x/1/", uploadDate);
    }

    private static SuwayomiChapterDto chapter(int id, double number, int sourceOrder) {
        return new SuwayomiChapterDto(id, "Capitulo " + number, number,
                sourceOrder, "https://www.leercapitulo.co/leer/x/" + number + "/", "1700000000000");
    }

    @Test
    void toChapterPage_listsTheOldestFirstInAscendingOrderWhateverOrderTheResponseHad() {
        List<SuwayomiChapterDto> inResponseOrder = List.of(chapter(12, 3.0, 3), chapter(10, 1.0, 1),
                chapter(11, 2.0, 2));

        ComicReadingChapterPage page = SuwayomiComicReadingMapper.toChapterPage(inResponseOrder, SortDirection.ASC);

        assertThat(page.chapters()).extracting(ComicReadingChapterDetails::externalId)
                .containsExactly("10", "11", "12");
    }

    @Test
    void toChapterPage_listsTheNewestFirstInDescendingOrder() {
        List<SuwayomiChapterDto> chapters = List.of(chapter(10, 1.0, 1), chapter(11, 2.0, 2), chapter(12, 3.0, 3));

        ComicReadingChapterPage page = SuwayomiComicReadingMapper.toChapterPage(chapters, SortDirection.DESC);

        assertThat(page.chapters()).extracting(ComicReadingChapterDetails::externalId)
                .containsExactly("12", "11", "10");
    }

    @Test
    void toChapterPage_isASinglePageHoldingEveryChapter() {
        List<SuwayomiChapterDto> chapters = List.of(chapter(10, 1.0, 1), chapter(11, 2.0, 2));

        ComicReadingChapterPage page = SuwayomiComicReadingMapper.toChapterPage(chapters, SortDirection.ASC);

        assertThat(page.total()).isEqualTo(2);
        assertThat(page.pageSize()).isEqualTo(2);
    }

    @Test
    void toChapterPage_keepsAPositivePageSizeWhenThereAreNoChapters() {
        ComicReadingChapterPage page = SuwayomiComicReadingMapper.toChapterPage(List.of(), SortDirection.ASC);

        assertThat(page.chapters()).isEmpty();
        assertThat(page.total()).isZero();
        assertThat(page.pageSize()).isEqualTo(1);
    }

    @Test
    void toChapterPage_mapsTheChapterFields() {
        SuwayomiChapterDto chapter = new SuwayomiChapterDto(11, "Capitulo 200.5", 200.5, 208,
                "https://www.leercapitulo.co/leer/x/200.5/", "1700000000000");

        ComicReadingChapterDetails details = SuwayomiComicReadingMapper
                .toChapterPage(List.of(chapter), SortDirection.ASC).chapters().get(0);

        assertThat(details).isEqualTo(new ComicReadingChapterDetails("11", new BigDecimal("200.5"), "Capitulo 200.5",
                "https://www.leercapitulo.co/leer/x/200.5/", Instant.ofEpochMilli(1700000000000L)));
    }

    @Test
    void toChapterPage_leavesTheNumberDateAndUrlNullWhenSuwayomiGivesNone() {
        SuwayomiChapterDto chapter = new SuwayomiChapterDto(11, "  ", -1.0, 1, null, "0");

        ComicReadingChapterDetails details = SuwayomiComicReadingMapper
                .toChapterPage(List.of(chapter), SortDirection.ASC).chapters().get(0);

        assertThat(details.number()).isNull();
        assertThat(details.title()).isNull();
        assertThat(details.url()).isNull();
        assertThat(details.publishedAt()).isNull();
    }

    @Test
    void toReadingEntryDetails_mapsAuthorSynopsisAndStatus() {
        SuwayomiMangaDto manga = new SuwayomiMangaDto(7, "Solo Leveling", MANGA.realUrl(), null, "Chugong",
                "A hunter story", "ONGOING");

        ComicReadingEntryDetails details = SuwayomiComicReadingMapper
                .toReadingEntryDetails(new SuwayomiMangaWithChaptersDto(manga, List.of()));

        assertThat(details.author()).isEqualTo("Chugong");
        assertThat(details.synopsis()).isEqualTo("A hunter story");
        assertThat(details.status()).isEqualTo(ComicStatus.ONGOING);
    }

    @Test
    void toReadingEntryDetails_leavesAuthorAndSynopsisNullWhenTheyAreBlank() {
        SuwayomiMangaDto manga = new SuwayomiMangaDto(7, "Solo Leveling", MANGA.realUrl(), null, "  ", "", "UNKNOWN");

        ComicReadingEntryDetails details = SuwayomiComicReadingMapper
                .toReadingEntryDetails(new SuwayomiMangaWithChaptersDto(manga, List.of()));

        assertThat(details.author()).isNull();
        assertThat(details.synopsis()).isNull();
        assertThat(details.status()).isNull();
    }

    // Una celda vacía en @CsvSource llega como null, que es lo que se espera de lo que no se sabe mapear.
    @ParameterizedTest(name = "{0} -> {1}")
    @CsvSource({ "ONGOING,ONGOING", "COMPLETED,COMPLETED", "ON_HIATUS,HIATUS", "CANCELLED,CANCELLED",
            "LICENSED,OTHER", "PUBLISHING_FINISHED,OTHER", "UNKNOWN,", "A_STATUS_WE_DONT_KNOW," })
    void toComicStatus_mapsEachSuwayomiStatusAndLeavesUnknownOnesNull(String suwayomiStatus,
            ComicStatus expected) {
        assertThat(SuwayomiComicReadingMapper.toComicStatus(suwayomiStatus)).isEqualTo(expected);
    }

    @Test
    void toComicStatus_isNullWhenSuwayomiGivesNoStatus() {
        assertThat(SuwayomiComicReadingMapper.toComicStatus(null)).isNull();
    }

    @Test
    void toReadingEntryDetails_reportsZeroChaptersAndNoDateForAWorkWithoutChapters() {
        ComicReadingEntryDetails details = SuwayomiComicReadingMapper
                .toReadingEntryDetails(new SuwayomiMangaWithChaptersDto(MANGA, List.of()));

        assertThat(details.availableChapters()).isZero();
        assertThat(details.latestChapterAt()).isNull();
    }
}
