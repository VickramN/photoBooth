package com.example.photoBooth.service.upload;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import javax.imageio.stream.ImageInputStream;

import java.util.List;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ImageReencoderTest {

    private final ImageReencoder reencoder = new ImageReencoder();

    @Test
    void shouldCapDimensionsToMax() throws IOException {
        byte[] original = buildJpeg(500, 300);

        ImageReencoder.EncodedImage result = reencoder.reencodeSizes(original, 100).get(0);

        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(result.bytes()));
        assertEquals(100, Math.max(decoded.getWidth(), decoded.getHeight()));
    }

    @Test
    void shouldNotUpscaleImagesSmallerThanMax() throws IOException {
        byte[] original = buildJpeg(50, 30);

        ImageReencoder.EncodedImage result = reencoder.reencodeSizes(original, 4096).get(0);

        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(result.bytes()));
        assertEquals(50, decoded.getWidth());
        assertEquals(30, decoded.getHeight());
    }

    @Test
    void shouldAlwaysOutputJpegRegardlessOfInputFormat() throws IOException {
        byte[] originalPng = buildPng(40, 40);

        ImageReencoder.EncodedImage result = reencoder.reencodeSizes(originalPng, 4096).get(0);

        assertEquals("JPEG", detectFormat(result.bytes()));
    }

    @Test
    void shouldReturnEachRequestedSizeInOrder() throws IOException {
        byte[] original = buildJpeg(2000, 1000);

        List<ImageReencoder.EncodedImage> sizes = reencoder.reencodeSizes(original, 1600, 640);

        assertEquals(2, sizes.size());
        assertEquals(1600, sizes.get(0).width());
        assertEquals(800, sizes.get(0).height());
        assertEquals(640, sizes.get(1).width());
        assertEquals(320, sizes.get(1).height());
    }

    @Test
    void reportedDimensionsShouldMatchTheEncodedImage() throws IOException {
        byte[] original = buildJpeg(500, 300);

        ImageReencoder.EncodedImage result = reencoder.reencodeSizes(original, 100).get(0);

        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(result.bytes()));
        assertEquals(decoded.getWidth(), result.width());
        assertEquals(decoded.getHeight(), result.height());
    }

    private byte[] buildJpeg(int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "jpg", out);
        return out.toByteArray();
    }

    private byte[] buildPng(int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    private String detectFormat(byte[] bytes) throws IOException {
        try (ImageInputStream iis = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            Iterator<javax.imageio.ImageReader> readers = ImageIO.getImageReaders(iis);
            assertTrue(readers.hasNext());
            return readers.next().getFormatName().toUpperCase();
        }
    }
}