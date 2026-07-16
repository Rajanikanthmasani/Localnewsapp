package com.localnews.Newsapp.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "categories")
@Data
@NoArgsConstructor
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "category_id")
    private Long id;

    @Column(name = "category_name", nullable = false, unique = true, length = 50)
    private String name;

    // --- UPDATED: Standard setter for database operations ---
    public void setName(String name) {
        this.name = name;
    }

    // --- FRONTEND DATA BRIDGE ---
    @Transient 
    @JsonProperty("categoryName") 
    public String getCategoryName() {
        return this.name;
    }
    
    // NOTE: The manual 'valueOf' method has been removed entirely. 
    // The NewsController now uses categoryRepository.findByName() instead.
}