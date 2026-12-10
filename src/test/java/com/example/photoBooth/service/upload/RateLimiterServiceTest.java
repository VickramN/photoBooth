package com.example.photoBooth.service.upload;

import com.example.photoBooth.config.UploadProperties;
import com.example.photoBooth.security.RateLimitedException;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.BucketConfiguration;
import io.github.bucket4j.ConsumptionProbe;
import io.github.bucket4j.distributed.BucketProxy;
import io.github.bucket4j.distributed.proxy.ProxyManager;
import io.github.bucket4j.distributed.proxy.RemoteBucketBuilder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RateLimiterServiceTest {

    @Mock
    private ProxyManager<byte[]> proxyManager;

    @Mock
    private RemoteBucketBuilder<byte[]> bucketBuilder;

    @Mock
    private BucketProxy bucket;

    @Mock
    private ConsumptionProbe probe;

    @Captor
    private ArgumentCaptor<Supplier<BucketConfiguration>> configCaptor;

    private RateLimiterService rateLimiterService;

    @BeforeEach
    void setUp() {
        UploadProperties properties = new UploadProperties();
        properties.getRateLimit().setMaxPerHour(20);
        properties.getRateLimit().setMaxPerDay(50);
        rateLimiterService = new RateLimiterService(proxyManager, properties);
    }

    @Test
    void consumeShouldPassWhenBucketHasTokens() {
        when(proxyManager.builder()).thenReturn(bucketBuilder);
        when(bucketBuilder.build(any(byte[].class), any(Supplier.class))).thenReturn(bucket);
        when(bucket.tryConsumeAndReturnRemaining(1)).thenReturn(probe);
        when(probe.isConsumed()).thenReturn(true);

        assertDoesNotThrow(() -> rateLimiterService.consumeUploadToken(UUID.randomUUID()));
    }

    @Test
    void consumeShouldThrowWithRetryAfterWhenExhausted() {
        when(proxyManager.builder()).thenReturn(bucketBuilder);
        when(bucketBuilder.build(any(byte[].class), any(Supplier.class))).thenReturn(bucket);
        when(bucket.tryConsumeAndReturnRemaining(1)).thenReturn(probe);
        when(probe.isConsumed()).thenReturn(false);
        when(probe.getNanosToWaitForRefill()).thenReturn(90_000_000_000L);

        RateLimitedException e = assertThrows(RateLimitedException.class,
                () -> rateLimiterService.consumeUploadToken(UUID.randomUUID()));
        assertEquals(90, e.getRetryAfterSeconds());
    }

    @Test
    void bucketShouldHaveHourlyAndDailyLimits() {
        when(proxyManager.builder()).thenReturn(bucketBuilder);
        when(bucketBuilder.build(any(byte[].class), configCaptor.capture())).thenReturn(bucket);
        when(bucket.tryConsumeAndReturnRemaining(1)).thenReturn(probe);
        when(probe.isConsumed()).thenReturn(true);

        rateLimiterService.consumeUploadToken(UUID.randomUUID());

        Bandwidth[] limits = configCaptor.getValue().get().getBandwidths();
        assertEquals(2, limits.length);
        Map<Long, Long> capacityByPeriod = Arrays.stream(limits)
                .collect(Collectors.toMap(Bandwidth::getRefillPeriodNanos, Bandwidth::getCapacity));
        assertEquals(20L, capacityByPeriod.get(Duration.ofHours(1).toNanos()));
        assertEquals(50L, capacityByPeriod.get(Duration.ofDays(1).toNanos()));
    }

    @Test
    void refundUploadTokenShouldAddTokenBackToBucket() {
        when(proxyManager.builder()).thenReturn(bucketBuilder);
        when(bucketBuilder.build(any(byte[].class), any(Supplier.class))).thenReturn(bucket);

        rateLimiterService.refundUploadToken(UUID.randomUUID());

        verify(bucket).addTokens(1);
    }
}