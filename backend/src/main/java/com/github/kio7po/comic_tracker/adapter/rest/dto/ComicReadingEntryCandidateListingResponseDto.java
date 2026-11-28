package com.github.kio7po.comic_tracker.adapter.rest.dto;

import java.util.List;

public record ComicReadingEntryCandidateListingResponseDto(
        String providerKey,
        List<ComicReadingEntryCandidateResponseDto> results) {
}
