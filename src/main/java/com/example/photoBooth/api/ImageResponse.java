package com.example.photoBooth.api;

import java.util.UUID;

public record ImageResponse(UUID id, UUID albumId, Integer width, Integer height, String smallUrl, String mediumUrl,
        String fullUrl) {
}
