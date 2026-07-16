package com.localnews.Newsapp.Repository;

import com.localnews.Newsapp.model.News;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NewsRepository extends JpaRepository<News, Long> {
    
    // FEATURE 2: Retrieves ALL news records across the entire platform, sorted by latest timestamp first
    List<News> findAllByOrderByPublishedAtDesc();

    // CUSTOM FILTER: Retrieves news records belonging to a specific language category, sorted by latest timestamp first
    List<News> findByLanguageOrderByPublishedAtDesc(String language);
}