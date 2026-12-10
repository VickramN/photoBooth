package com.example.photoBooth.service.upload;

import com.example.photoBooth.config.UploadProperties;
import com.example.photoBooth.security.RateLimitedException;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.BucketConfiguration;
import io.github.bucket4j.ConsumptionProbe;
import io.github.bucket4j.distributed.proxy.ProxyManager;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.UUID;
import java.util.function.Supplier;

@Service
public class RateLimiterService {

    private final ProxyManager<byte[]> proxyManager;
    private final UploadProperties uploadProperties;

    public RateLimiterService(@Lazy ProxyManager<byte[]> proxyManager, UploadProperties uploadProperties) {
        this.proxyManager = proxyManager;
        this.uploadProperties = uploadProperties;
    }

    /**
     * Spends one upload token, or throws with how long to wait if the hourly or
     * daily limit is used up.
     */
    public void consumeUploadToken(UUID userId) {
        ConsumptionProbe probe = bucketFor(userId).tryConsumeAndReturnRemaining(1);
        if (!probe.isConsumed()) {
            throw new RateLimitedException(toSeconds(probe.getNanosToWaitForRefill()));
        }
    }

    // Gives back a token consumed by consumeUploadToken, for failures that
    // are the server's fault (e.g. the AV scanner being unreachable) rather
    // than the user's -- so an infrastructure outage doesn't burn through
    // someone's quota. addTokens won't exceed either limit's capacity.
    public void refundUploadToken(UUID userId) {
        bucketFor(userId).addTokens(1);
    }

    private Bucket bucketFor(UUID userId) {
        byte[] key = ("upload-rate-limit:" + userId).getBytes(StandardCharsets.UTF_8);
        return proxyManager.builder().build(key, configSupplier());
    }

    private Supplier<BucketConfiguration> configSupplier() {
        UploadProperties.RateLimit limits = uploadProperties.getRateLimit();
        return () -> BucketConfiguration.builder()
                .addLimit(Bandwidth.builder()
                        .capacity(limits.getMaxPerHour())
                        .refillIntervally(limits.getMaxPerHour(), Duration.ofHours(1))
                        .build())
                .addLimit(Bandwidth.builder()
                        .capacity(limits.getMaxPerDay())
                        .refillIntervally(limits.getMaxPerDay(), Duration.ofDays(1))
                        .build())
                .build();
    }

    // Round up, so a wait of 0.3 seconds is reported as 1 rather than 0.
    private static long toSeconds(long nanos) {
        return Math.max(1, (nanos + 999_999_999L) / 1_000_000_000L);
    }
}