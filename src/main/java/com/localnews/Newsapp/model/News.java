package com.localnews.Newsapp.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "news")
@Data
@NoArgsConstructor
public class News {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "news_id")
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(name = "description_text", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "image_url", length = 512)
    private String imageUrl;

    @Column(nullable = false, length = 15)
    private String language; 

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    /* --- RELATIONAL RELATIONSHIPS --- */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    private Author author;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @PrePersist
    protected void onCreate() {
        this.publishedAt = LocalDateTime.now();
    }

    /* --- 🛠️ FRONTEND FLAT DATA COUPLING BRIDGES --- */
    // These getters intercept JSON serialization to cleanly flatten relational data 
    // for your React Native layout, keeping your database normalized.

    @Transient
    @JsonProperty("authorName")
    public String getAuthorName() {
        return (this.author != null) ? this.author.getName() : "Unknown Author";
    }

    @Transient
    @JsonProperty("authorDetails")
    public String getAuthorDetails() {
        return (this.author != null) ? this.author.getAbout() : "";
    }

    @Transient
    @JsonProperty("bio")
    public String getBio() {
        return (this.author != null) ? this.author.getAbout() : "";
    }

    @Transient
    @JsonProperty("categoryName")
    public String getCategoryName() {
        return (this.category != null) ? this.category.getName() : "General";
    }
}