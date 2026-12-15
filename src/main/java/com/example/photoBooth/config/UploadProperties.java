package com.example.photoBooth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "upload")
public class UploadProperties {

    private long maxFileSizeBytes = 20_971_520L;
    private int maxDimensionPx = 4096;
    private int mediumDimensionPx = 1600;
    private int smallDimensionPx = 640;
    private final RateLimit rateLimit = new RateLimit();
    private final PresignedUrl presignedUrl = new PresignedUrl();

    public long getMaxFileSizeBytes() {
        return maxFileSizeBytes;
    }

    public void setMaxFileSizeBytes(long maxFileSizeBytes) {
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    public int getMaxDimensionPx() {
        return maxDimensionPx;
    }

    public void setMaxDimensionPx(int maxDimensionPx) {
        this.maxDimensionPx = maxDimensionPx;
    }

    public int getMediumDimensionPx() {
        return mediumDimensionPx;
    }

    public void setMediumDimensionPx(int mediumDimensionPx) {
        this.mediumDimensionPx = mediumDimensionPx;
    }

    public int getSmallDimensionPx() {
        return smallDimensionPx;
    }

    public void setSmallDimensionPx(int smallDimensionPx) {
        this.smallDimensionPx = smallDimensionPx;
    }

    public RateLimit getRateLimit() {
        return rateLimit;
    }

    public PresignedUrl getPresignedUrl() {
        return presignedUrl;
    }

    public static class RateLimit {
        private int maxPerHour = 500;
        private int maxPerDay = 2000;

        public int getMaxPerHour() {
            return maxPerHour;
        }

        public void setMaxPerHour(int maxPerHour) {
            this.maxPerHour = maxPerHour;
        }

        public int getMaxPerDay() {
            return maxPerDay;
        }

        public void setMaxPerDay(int maxPerDay) {
            this.maxPerDay = maxPerDay;
        }
    }

    public static class PresignedUrl {
        private int expiryMinutes = 15;
        private int cacheMinutes = 10;

        public int getExpiryMinutes() {
            return expiryMinutes;
        }

        public void setExpiryMinutes(int expiryMinutes) {
            this.expiryMinutes = expiryMinutes;
        }

        public int getCacheMinutes() {
            return cacheMinutes;
        }

        public void setCacheMinutes(int cacheMinutes) {
            this.cacheMinutes = cacheMinutes;
        }
    }

}
