package com.example.photoBooth.api;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record AlbumSummaryResponse(
        UUID id,
        String albumName,
        String cityName,
        String regionName,
        String regionCode,
        String countryName,
        Double lat,
        Double lang,
        LocalDate tripStartDate,
        LocalDate tripEndDate,
        Instant createdAt,
        int imageCount,
        String coverUrl) {

}
