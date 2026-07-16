package com.localnews.Newsapp.Repository;

import com.localnews.Newsapp.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    
    // This method is essential for the NewsController to avoid duplicate 
    // categories and correctly map incidents to existing categories.
    Optional<Category> findByName(String name);

    // Case-insensitive lookup to prevent duplicate categories differing only by case
    Optional<Category> findByNameIgnoreCase(String name);
}