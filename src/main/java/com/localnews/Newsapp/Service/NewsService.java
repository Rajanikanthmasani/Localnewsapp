package com.localnews.Newsapp.Service;

import com.localnews.Newsapp.model.News;
import com.localnews.Newsapp.Repository.NewsRepository;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Objects;

@Service
public class NewsService {

    private NewsRepository newsRepository;

    public NewsService(NewsRepository newsRepository) {
        this.newsRepository = newsRepository;
    }

    public @NonNull News saveNews(@NonNull News news) {
        News savedNews = newsRepository.save(news);
        return Objects.requireNonNull(savedNews, "Saved news must not be null");
    }

    public List<News> getAllNews() {
        return newsRepository.findAll();
    }

    public List<News> getNewsByLanguage(String language) {
        return newsRepository.findByLanguageOrderByPublishedAtDesc(language.toLowerCase());
    }
}