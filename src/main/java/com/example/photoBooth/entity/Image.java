package com.example.photoBooth.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
public class Image {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "object_key", nullable = false)
    private String objectKey;

    @Column(name = "width")
    private Integer width;

    @Column(name = "height")
    private Integer height;

    @Column(name = "medium_key")
    private String mediumKey;

    @Column(name = "small_key")
    private String smallKey;

    @JsonBackReference
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "album_id", nullable = false)
    private Album album;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public Image() {
    }

    public Image(UUID id, String objectKey, Album album) {
        this.id = id;
        this.objectKey = objectKey;
        this.album = album;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    @JsonIgnore
    public String getObjectKey() {
        return objectKey;
    }

    public void setObjectKey(String objectKey) {
        this.objectKey = objectKey;
    }

    public Integer getWidth() {
        return width;
    }

    public void setWidth(Integer width) {
        this.width = width;
    }

    public Integer getHeight() {
        return height;
    }

    public void setHeight(Integer height) {
        this.height = height;
    }

    @JsonIgnore
    public String getMediumKey() {
        return mediumKey;
    }

    public void setMediumKey(String mediumKey) {
        this.mediumKey = mediumKey;
    }

    @JsonIgnore
    public String getSmallKey() {
        return smallKey;
    }

    public void setSmallKey(String smallKey) {
        this.smallKey = smallKey;
    }

    // Every stored size of this image, for deleting them all together.
    @JsonIgnore
    public List<String> getAllObjectKeys() {
        List<String> keys = new ArrayList<>();
        keys.add(objectKey);
        if (mediumKey != null) {
            keys.add(mediumKey);
        }
        if (smallKey != null) {
            keys.add(smallKey);
        }
        return keys;
    }

    public Album getAlbum() {
        return album;
    }

    public void setAlbum(Album album) {
        this.album = album;
    }

    public UUID getAlbumId() {
        return (album != null) ? album.getId() : null;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
