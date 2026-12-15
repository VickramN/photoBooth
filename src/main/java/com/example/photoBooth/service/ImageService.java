package com.example.photoBooth.service;

import com.example.photoBooth.api.ImageResponse;
import com.example.photoBooth.config.UploadProperties;
import com.example.photoBooth.entity.Album;
import com.example.photoBooth.entity.Image;
import com.example.photoBooth.event.StorageObjectsDeletedEvent;
import com.example.photoBooth.repository.AlbumRepository;
import com.example.photoBooth.repository.ImageRepository;
import com.example.photoBooth.security.RateLimitedException;
import com.example.photoBooth.service.upload.ClamAvClient;
import com.example.photoBooth.service.upload.ClamAvUnavailableException;
import com.example.photoBooth.service.upload.ContentTypeValidator;
import com.example.photoBooth.service.upload.ImageReencoder;
import com.example.photoBooth.service.upload.PresignedUrlService;
import com.example.photoBooth.service.upload.RateLimiterService;
import com.example.photoBooth.service.upload.UploadReadException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class ImageService {

    private static final Logger logger = LoggerFactory.getLogger(ImageService.class);

    private final ApplicationEventPublisher eventPublisher;

    private final ImageRepository imageRepository;
    private final AlbumRepository albumRepository;
    private final ImageStorageService imageStorageService;
    private final RateLimiterService rateLimiterService;
    private final ContentTypeValidator contentTypeValidator;
    private final ImageReencoder imageReencoder;
    private final ClamAvClient clamAvClient;
    private final PresignedUrlService presignedUrlService;
    private final UploadProperties uploadProperties;

    public ImageService(ImageRepository imageRepository, AlbumRepository albumRepository,
            ImageStorageService imageStorageService, RateLimiterService rateLimiterService,
            ContentTypeValidator contentTypeValidator, ImageReencoder imageReencoder,
            ClamAvClient clamAvClient, PresignedUrlService presignedUrlService,
            UploadProperties uploadProperties, ApplicationEventPublisher eventPublisher) {
        this.imageRepository = imageRepository;
        this.albumRepository = albumRepository;
        this.imageStorageService = imageStorageService;
        this.rateLimiterService = rateLimiterService;
        this.contentTypeValidator = contentTypeValidator;
        this.imageReencoder = imageReencoder;
        this.clamAvClient = clamAvClient;
        this.presignedUrlService = presignedUrlService;
        this.uploadProperties = uploadProperties;
        this.eventPublisher = eventPublisher;
    }

    public Optional<List<Image>> findByAlbumId(UUID albumId, UUID ownerId) {
        if (!isAlbumOwnedBy(albumId, ownerId)) {
            return Optional.empty();
        }
        return Optional.of(imageRepository.findByAlbum_IdOrderByCreatedAtAsc(albumId));
    }

    public Optional<Image> findById(UUID id, UUID ownerId) {
        return imageRepository.findById(id)
                .filter(img -> img.getAlbum() != null && ownerId.equals(img.getAlbum().getOwnerId()));
    }

    public ImageResponse toResponse(Image image) {

        String fullUrl = presignedUrlService.generateGetUrl(image.getObjectKey());

        String mediumUrl = image.getMediumKey() == null ? fullUrl
                : presignedUrlService.generateGetUrl(image.getMediumKey());

        String smallUrl = image.getSmallKey() == null ? mediumUrl
                : presignedUrlService.generateGetUrl(image.getSmallKey());

        return new ImageResponse(image.getId(), image.getAlbumId(), image.getWidth(), image.getHeight(), smallUrl,
                mediumUrl, fullUrl);
    }

    public ImageUploadResult create(UUID albumId, MultipartFile file, UUID ownerId) {
        Optional<Album> optionalAlbum = albumRepository.findByIdAndOwner_Id(albumId, ownerId);
        if (optionalAlbum.isEmpty()) {
            logger.warn("Cannot create image. Album {} not found or not owned by {}", albumId, ownerId);
            return new ImageUploadResult.Failure(UploadError.ALBUM_NOT_FOUND);
        }

        try {
            rateLimiterService.consumeUploadToken(ownerId);
        } catch (RateLimitedException e) {
            logger.warn("Upload rate limit exceeded for owner {}", ownerId);
            throw e;
        }

        byte[] originalBytes;
        try {
            originalBytes = file.getBytes();
        } catch (IOException e) {
            throw new UploadReadException("Failed to read uploaded file", e);
        }

        if (originalBytes.length > uploadProperties.getMaxFileSizeBytes()) {
            logger.warn("Upload rejected, file too large ({} bytes) for owner {}", originalBytes.length, ownerId);
            return new ImageUploadResult.Failure(UploadError.FILE_TOO_LARGE);
        }

        if (!contentTypeValidator.isAllowedImage(originalBytes)) {
            logger.warn("Upload rejected, not a genuine allowed image type for owner {}", ownerId);
            return new ImageUploadResult.Failure(UploadError.INVALID_IMAGE_TYPE);
        }

        // Scan the original bytes, before re-encoding. Re-encoding fully decodes
        // and redraws the image, which would strip any non-pixel payload before
        // ClamAV ever saw it, and would hand a still-unscanned file to the image
        // decoder first -- scanning here protects the decoder too.
        boolean infected;
        try {
            infected = clamAvClient.isInfected(originalBytes);
        } catch (ClamAvUnavailableException e) {
            // Not the user's fault -- give back the token this upload attempt
            // consumed so a scanner outage doesn't burn their hourly quota.
            rateLimiterService.refundUploadToken(ownerId);
            throw e;
        }
        if (infected) {
            logger.warn("Upload rejected, malware detected for owner {}", ownerId);
            return new ImageUploadResult.Failure(UploadError.INFECTED_FILE);
        }

        List<ImageReencoder.EncodedImage> sizes;
        try {
            sizes = imageReencoder.reencodeSizes(originalBytes,
                    uploadProperties.getMaxDimensionPx(),
                    uploadProperties.getMediumDimensionPx(),
                    uploadProperties.getSmallDimensionPx());
        } catch (IOException e) {
            logger.warn("Upload rejected, unable to re-encode image for owner {}", ownerId);
            return new ImageUploadResult.Failure(UploadError.INVALID_IMAGE_TYPE);
        }
        ImageReencoder.EncodedImage full = sizes.get(0);
        ImageReencoder.EncodedImage medium = sizes.get(1);
        ImageReencoder.EncodedImage small = sizes.get(2);

        Album album = optionalAlbum.get();
        UUID storageId = UUID.randomUUID();
        List<String> storedKeys = new ArrayList<>();
        Image savedImage;
        try {
            String fullKey = imageStorageService.upload(ownerId, albumId, storageId, "", full.bytes());
            storedKeys.add(fullKey);
            String mediumKey = imageStorageService.upload(ownerId, albumId, storageId, "-medium", medium.bytes());
            storedKeys.add(mediumKey);
            String smallKey = imageStorageService.upload(ownerId, albumId, storageId, "-small", small.bytes());
            storedKeys.add(smallKey);

            Image image = new Image();
            image.setObjectKey(fullKey);
            image.setMediumKey(mediumKey);
            image.setSmallKey(smallKey);
            image.setWidth(full.width());
            image.setHeight(full.height());
            image.setAlbum(album);
            savedImage = imageRepository.save(image);
        } catch (RuntimeException e) {
            deleteStoredObjectsQuietly(storedKeys);
            throw e;
        }

        logger.info("Image created successfully with id {}", savedImage.getId());

        return new ImageUploadResult.Success(savedImage);
    }

    @Transactional
    public boolean deleteByAlbumIdAndImageId(UUID albumId, UUID imageId, UUID ownerId) {
        if (!isAlbumOwnedBy(albumId, ownerId)) {
            return false;
        }

        Optional<Image> optionalImage = imageRepository.findById(imageId);
        if (optionalImage.isEmpty() || !albumId.equals(optionalImage.get().getAlbumId())) {
            return false;
        }

        Image image = optionalImage.get();
        imageRepository.deleteByAlbum_IdAndId(albumId, imageId);
        eventPublisher.publishEvent(new StorageObjectsDeletedEvent(image.getAllObjectKeys()));

        return true;
    }

    private boolean isAlbumOwnedBy(UUID albumId, UUID ownerId) {
        return albumRepository.existsByIdAndOwner_Id(albumId, ownerId);
    }

    private void deleteStoredObjectsQuietly(List<String> keys) {
        for (String key : keys) {
            try {
                imageStorageService.delete(key);
            } catch (RuntimeException cleanupError) {
                logger.warn("Could not clean up stored object {} after a failed upload", key);
            }
        }
    }
}
