package com.example.photoBooth.service.upload;

import net.coobird.thumbnailator.Thumbnails;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@Component
public class ImageReencoder {

    public record EncodedImage(byte[] bytes, int width, int height) {
    }

    /**
     * Decodes the upload once, then writes one JPEG per requested size, in the same
     * order.
     * Each size's longest side is at most that many pixels; smaller images are
     * never enlarged.
     */
    public List<EncodedImage> reencodeSizes(byte[] originalBytes, int... maxDimensionsPx) throws IOException {
        BufferedImage original = decode(originalBytes);
        List<EncodedImage> results = new ArrayList<>();
        for (int maxDimensionPx : maxDimensionsPx) {
            results.add(encode(original, maxDimensionPx));
        }
        return results;
    }

    // Decoding through Thumbnailator (rather than ImageIO.read) applies the EXIF
    // orientation
    // tag, so portrait phone photos come out upright. Re-encoding strips EXIF, so
    // this is the
    // last chance to rotate them correctly.
    private static BufferedImage decode(byte[] bytes) throws IOException {
        BufferedImage image = Thumbnails.of(new ByteArrayInputStream(bytes))
                .scale(1.0)
                .asBufferedImage();
        if (image == null) {
            throw new IOException("Unable to decode image bytes");
        }
        return image;
    }

    private static EncodedImage encode(BufferedImage original, int maxDimensionPx) throws IOException {
        int longestSide = Math.max(original.getWidth(), original.getHeight());
        double scale = longestSide > maxDimensionPx ? (double) maxDimensionPx / longestSide : 1.0;

        BufferedImage resized = Thumbnails.of(original).scale(scale).asBufferedImage();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Thumbnails.of(resized)
                .scale(1.0)
                .outputFormat("jpg")
                .outputQuality(0.9)
                .toOutputStream(out);
        return new EncodedImage(out.toByteArray(), resized.getWidth(), resized.getHeight());
    }
}