package com.localnews.Newsapp.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "authors")
@Data
@NoArgsConstructor
public class Author {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "author_id")
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "about_text", columnDefinition = "TEXT")
    private String about;

    // --- ALIGNMENT METHODS FOR CONTROLLER AND FRONTEND ---

    // Standard setter for the Name (required by your controller)
    public void setName(String name) {
        this.name = name;
    }

    // Standard setter for the Details (aligned with controller)
    public void setDetails(String authorDetails) {
        this.about = authorDetails;
    }

    @Transient 
    @JsonProperty("authorDetails") 
    public String getAuthorDetails() {
        return this.about;
    }

    @Transient
    @JsonProperty("bio") 
    public String getBio() {
        return this.about;
    }
}