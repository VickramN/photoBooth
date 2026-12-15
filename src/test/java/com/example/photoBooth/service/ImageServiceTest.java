package com.example.photoBooth.service;

import com.example.photoBooth.api.ImageResponse;
import com.example.photoBooth.entity.Album;
import com.example.photoBooth.entity.Image;
import com.example.photoBooth.entity.User;
import com.example.photoBooth.event.StorageObjectsDeletedEvent;
import com.example.photoBooth.config.UploadProperties;
import com.example.photoBooth.repository.AlbumRepository;
import com.example.photoBooth.repository.ImageRepository;
import com.example.photoBooth.security.RateLimitedException;
import com.example.photoBooth.service.upload.ClamAvClient;
import com.example.photoBooth.service.upload.ClamAvUnavailableException;
import com.example.photoBooth.service.upload.ContentTypeValidator;
import com.example.photoBooth.service.upload.ImageReencoder;
import com.example.photoBooth.service.upload.PresignedUrlService;
import com.example.photoBooth.service.upload.RateLimiterService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ImageServiceTest {

    private static final UUID OWNER_ID = UUID.randomUUID();
    private static final UUID OTHER_OWNER_ID = UUID.randomUUID();
    private static final UUID ALBUM_ID = UUID.randomUUID();
    private static final UUID MISSING_ALBUM_ID = UUID.randomUUID();
    private static final UUID IMAGE_ID = UUID.randomUUID();
    private static final UUID MISSING_IMAGE_ID = UUID.randomUUID();

    @Mock
    private ImageRepository imageRepository;
    @Mock
    private AlbumRepository albumRepository;
    @Mock
    private ImageStorageService imageStorageService;
    @Mock
    private RateLimiterService rateLimiterService;
    @Mock
    private ContentTypeValidator contentTypeValidator;
    @Mock
    private ImageReencoder imageReencoder;
    @Mock
    private ClamAvClient clamAvClient;
    @Mock
    private PresignedUrlService presignedUrlService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private ImageService imageService;

    @BeforeEach
    void setUp() {
        UploadProperties uploadProperties = new UploadProperties();
        imageService = new ImageService(imageRepository, albumRepository, imageStorageService,
                rateLimiterService, contentTypeValidator, imageReencoder, clamAvClient,
                presignedUrlService, uploadProperties, eventPublisher);
    }

    private User owner(UUID ownerId) {
        User owner = new User();
        owner.setId(ownerId);
        return owner;
    }

    private Album ownedAlbum(UUID albumId, UUID ownerId) {
        Album album = new Album();
        album.setId(albumId);
        album.setOwner(owner(ownerId));
        return album;
    }

    private void stubHappyPathUpToContentType(byte[] originalBytes) {
        when(contentTypeValidator.isAllowedImage(originalBytes)).thenReturn(true);
    }

    @Test
    void createShouldStoreAllThreeSizesAndDimensions() throws Exception {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        byte[] originalBytes = "original-bytes".getBytes();
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", originalBytes);

        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));
        stubHappyPathUpToContentType(originalBytes);
        when(clamAvClient.isInfected(originalBytes)).thenReturn(false);
        when(imageReencoder.reencodeSizes(eq(originalBytes), anyInt(), anyInt(), anyInt())).thenReturn(List.of(
                new ImageReencoder.EncodedImage("full".getBytes(), 4000, 3000),
                new ImageReencoder.EncodedImage("medium".getBytes(), 1600, 1200),
                new ImageReencoder.EncodedImage("small".getBytes(), 640, 480)));
        when(imageStorageService.upload(eq(OWNER_ID), eq(ALBUM_ID), any(UUID.class), anyString(), any(byte[].class)))
                .thenAnswer(invocation -> "key" + invocation.getArgument(3) + ".jpg");
        when(imageRepository.save(any(Image.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ImageUploadResult result = imageService.create(ALBUM_ID, file, OWNER_ID);

        Image saved = ((ImageUploadResult.Success) result).image();
        assertEquals("key.jpg", saved.getObjectKey());
        assertEquals("key-medium.jpg", saved.getMediumKey());
        assertEquals("key-small.jpg", saved.getSmallKey());
        assertEquals(4000, saved.getWidth());
        assertEquals(3000, saved.getHeight());
    }

    @Test
    void createShouldDeleteStoredSizesWhenALaterUploadFails() throws Exception {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        byte[] originalBytes = "original-bytes".getBytes();
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", originalBytes);

        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));
        stubHappyPathUpToContentType(originalBytes);
        when(clamAvClient.isInfected(originalBytes)).thenReturn(false);
        when(imageReencoder.reencodeSizes(eq(originalBytes), anyInt(), anyInt(), anyInt())).thenReturn(List.of(
                new ImageReencoder.EncodedImage("full".getBytes(), 4000, 3000),
                new ImageReencoder.EncodedImage("medium".getBytes(), 1600, 1200),
                new ImageReencoder.EncodedImage("small".getBytes(), 640, 480)));
        when(imageStorageService.upload(eq(OWNER_ID), eq(ALBUM_ID), any(UUID.class), anyString(), any(byte[].class)))
                .thenReturn("key.jpg")
                .thenThrow(new RuntimeException("R2 unavailable"));

        assertThrows(RuntimeException.class, () -> imageService.create(ALBUM_ID, file, OWNER_ID));

        verify(imageStorageService).delete("key.jpg");
        verify(imageRepository, never()).save(any());
    }

    @Test
    void createShouldFailWithAlbumNotFoundWhenAlbumMissing() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "bytes".getBytes());
        when(albumRepository.findByIdAndOwner_Id(MISSING_ALBUM_ID, OWNER_ID)).thenReturn(Optional.empty());

        ImageUploadResult result = imageService.create(MISSING_ALBUM_ID, file, OWNER_ID);

        assertEquals(new ImageUploadResult.Failure(UploadError.ALBUM_NOT_FOUND), result);
        verifyNoInteractions(rateLimiterService, contentTypeValidator, imageReencoder, clamAvClient,
                imageStorageService);
    }

    @Test
    void createShouldFailWithAlbumNotFoundWhenNotOwned() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "bytes".getBytes());
        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.empty());

        ImageUploadResult result = imageService.create(ALBUM_ID, file, OWNER_ID);

        assertEquals(new ImageUploadResult.Failure(UploadError.ALBUM_NOT_FOUND), result);
    }

    @Test
    void createShouldThrowRateLimitedWhenLimiterDenies() {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "bytes".getBytes());
        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));
        doThrow(new RateLimitedException(120)).when(rateLimiterService).consumeUploadToken(OWNER_ID);

        assertThrows(RateLimitedException.class, () -> imageService.create(ALBUM_ID, file, OWNER_ID));
        verifyNoInteractions(contentTypeValidator, imageReencoder, clamAvClient, imageStorageService);
    }

    @Test
    void createShouldFailWithFileTooLargeWhenOverLimit() throws Exception {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        byte[] oversized = new byte[11];
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", oversized);
        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));

        UploadProperties tinyLimitProperties = new UploadProperties();
        tinyLimitProperties.setMaxFileSizeBytes(10L);
        imageService = new ImageService(imageRepository, albumRepository, imageStorageService,
                rateLimiterService, contentTypeValidator, imageReencoder, clamAvClient,
                presignedUrlService, tinyLimitProperties, eventPublisher);

        ImageUploadResult result = imageService.create(ALBUM_ID, file, OWNER_ID);

        assertEquals(new ImageUploadResult.Failure(UploadError.FILE_TOO_LARGE), result);
        verifyNoInteractions(contentTypeValidator, imageReencoder, clamAvClient, imageStorageService);
    }

    @Test
    void createShouldFailWithInvalidImageTypeWhenNotAGenuineImage() throws Exception {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        byte[] originalBytes = "not-an-image".getBytes();
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", originalBytes);
        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));
        when(contentTypeValidator.isAllowedImage(originalBytes)).thenReturn(false);

        ImageUploadResult result = imageService.create(ALBUM_ID, file, OWNER_ID);

        assertEquals(new ImageUploadResult.Failure(UploadError.INVALID_IMAGE_TYPE), result);
        verifyNoInteractions(imageReencoder, clamAvClient, imageStorageService);
    }

    @Test
    void createShouldFailWithInfectedFileWhenClamAvFlagsIt() throws Exception {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        byte[] originalBytes = "original-bytes".getBytes();
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", originalBytes);
        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));
        stubHappyPathUpToContentType(originalBytes);
        when(clamAvClient.isInfected(originalBytes)).thenReturn(true);

        ImageUploadResult result = imageService.create(ALBUM_ID, file, OWNER_ID);

        assertEquals(new ImageUploadResult.Failure(UploadError.INFECTED_FILE), result);
        // The scan now runs on originalBytes before re-encoding, so a flagged
        // upload should never reach the re-encoder or storage.
        verifyNoInteractions(imageReencoder, imageStorageService);
    }

    @Test
    void createShouldRefundRateLimitTokenAndRethrowWhenClamAvUnavailable() throws Exception {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        byte[] originalBytes = "original-bytes".getBytes();
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", originalBytes);
        when(albumRepository.findByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(Optional.of(album));
        stubHappyPathUpToContentType(originalBytes);
        when(clamAvClient.isInfected(originalBytes)).thenThrow(new ClamAvUnavailableException("clamd unreachable"));

        assertThrows(ClamAvUnavailableException.class, () -> imageService.create(ALBUM_ID, file, OWNER_ID));

        // A scanner outage isn't the user's fault -- the token this attempt
        // consumed should be handed back, not just discarded.
        verify(rateLimiterService).refundUploadToken(OWNER_ID);
        verifyNoInteractions(imageReencoder, imageStorageService);
    }

    @Test
    void findByAlbumIdShouldReturnImagesWhenOwned() {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        Image image = new Image();
        image.setId(IMAGE_ID);
        image.setObjectKey("key");
        image.setAlbum(album);

        when(albumRepository.existsByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(true);
        when(imageRepository.findByAlbum_IdOrderByCreatedAtAsc(ALBUM_ID)).thenReturn(List.of(image));

        Optional<List<Image>> result = imageService.findByAlbumId(ALBUM_ID, OWNER_ID);

        assertTrue(result.isPresent());
        assertEquals(1, result.get().size());
    }

    @Test
    void findByAlbumIdShouldReturnEmptyOptionalWhenAlbumNotFound() {
        when(albumRepository.existsByIdAndOwner_Id(MISSING_ALBUM_ID, OWNER_ID)).thenReturn(false);

        Optional<List<Image>> result = imageService.findByAlbumId(MISSING_ALBUM_ID, OWNER_ID);

        assertTrue(result.isEmpty());
    }

    @Test
    void toResponseShouldIncludePresignedUrl() {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        Image image = new Image();
        image.setId(IMAGE_ID);
        image.setObjectKey("users/x/albums/y/z.jpg");
        image.setAlbum(album);
        when(presignedUrlService.generateGetUrl("users/x/albums/y/z.jpg"))
                .thenReturn("https://presigned.example/z.jpg");

        ImageResponse response = imageService.toResponse(image);

        assertEquals(IMAGE_ID, response.id());
        assertEquals(ALBUM_ID, response.albumId());
        assertEquals("https://presigned.example/z.jpg", response.fullUrl());
    }

    @Test
    void deleteByAlbumIdAndImageIdShouldReturnTrueWhenOwned() {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        Image image = new Image();
        image.setId(IMAGE_ID);
        image.setObjectKey("users/x/albums/y/z.jpg");
        image.setAlbum(album);

        when(albumRepository.existsByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(true);
        when(imageRepository.findById(IMAGE_ID)).thenReturn(Optional.of(image));

        boolean result = imageService.deleteByAlbumIdAndImageId(ALBUM_ID, IMAGE_ID, OWNER_ID);

        assertTrue(result);
        verify(eventPublisher).publishEvent(new StorageObjectsDeletedEvent(List.of("users/x/albums/y/z.jpg")));
        verifyNoInteractions(imageStorageService);
        verify(imageRepository).deleteByAlbum_IdAndId(ALBUM_ID, IMAGE_ID);
    }

    @Test
    void deleteByAlbumIdAndImageIdShouldReturnFalseWhenAlbumNotOwned() {
        when(albumRepository.existsByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(false);

        boolean result = imageService.deleteByAlbumIdAndImageId(ALBUM_ID, IMAGE_ID, OWNER_ID);

        assertFalse(result);
        verifyNoInteractions(imageStorageService);
    }

    @Test
    void deleteByAlbumIdAndImageIdShouldReturnFalseWhenImageMissing() {
        when(albumRepository.existsByIdAndOwner_Id(ALBUM_ID, OTHER_OWNER_ID)).thenReturn(true);
        when(imageRepository.findById(MISSING_IMAGE_ID)).thenReturn(Optional.empty());

        boolean result = imageService.deleteByAlbumIdAndImageId(ALBUM_ID, MISSING_IMAGE_ID, OTHER_OWNER_ID);

        assertFalse(result);
        verify(imageRepository, never()).deleteByAlbum_IdAndId(any(), any());
        verifyNoInteractions(eventPublisher, imageStorageService);

    }

    @Test
    void toResponseShouldIncludeEverySizeAndDimensions() {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        Image image = new Image();
        image.setId(IMAGE_ID);
        image.setObjectKey("z.jpg");
        image.setMediumKey("z-medium.jpg");
        image.setSmallKey("z-small.jpg");
        image.setWidth(4000);
        image.setHeight(3000);
        image.setAlbum(album);
        when(presignedUrlService.generateGetUrl("z.jpg")).thenReturn("https://presigned.example/z.jpg");
        when(presignedUrlService.generateGetUrl("z-medium.jpg")).thenReturn("https://presigned.example/z-medium.jpg");
        when(presignedUrlService.generateGetUrl("z-small.jpg")).thenReturn("https://presigned.example/z-small.jpg");

        ImageResponse response = imageService.toResponse(image);

        assertEquals("https://presigned.example/z.jpg", response.fullUrl());
        assertEquals("https://presigned.example/z-medium.jpg", response.mediumUrl());
        assertEquals("https://presigned.example/z-small.jpg", response.smallUrl());
        assertEquals(4000, response.width());
        assertEquals(3000, response.height());
    }

    @Test
    void deleteByAlbumIdAndImageIdShouldDeleteEverySize() {
        Album album = ownedAlbum(ALBUM_ID, OWNER_ID);
        Image image = new Image();
        image.setId(IMAGE_ID);
        image.setObjectKey("z.jpg");
        image.setMediumKey("z-medium.jpg");
        image.setSmallKey("z-small.jpg");
        image.setAlbum(album);

        when(albumRepository.existsByIdAndOwner_Id(ALBUM_ID, OWNER_ID)).thenReturn(true);
        when(imageRepository.findById(IMAGE_ID)).thenReturn(Optional.of(image));

        imageService.deleteByAlbumIdAndImageId(ALBUM_ID, IMAGE_ID, OWNER_ID);

        verify(eventPublisher).publishEvent(
                new StorageObjectsDeletedEvent(List.of("z.jpg", "z-medium.jpg", "z-small.jpg")));
    }
}
