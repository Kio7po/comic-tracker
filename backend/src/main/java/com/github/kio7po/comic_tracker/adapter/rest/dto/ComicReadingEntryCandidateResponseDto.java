package com.github.kio7po.comic_tracker.adapter.rest.dto;

public record ComicReadingEntryCandidateResponseDto(
        String externalId,
        String title,
        String url,
        String coverUrl) {
}
