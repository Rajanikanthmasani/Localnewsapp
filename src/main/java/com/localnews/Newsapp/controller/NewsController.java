package com.localnews.Newsapp.controller;

import com.localnews.Newsapp.model.Author;
import com.localnews.Newsapp.model.Category;
import com.localnews.Newsapp.model.News;
import com.localnews.Newsapp.Repository.NewsRepository;
import com.localnews.Newsapp.Repository.CategoryRepository;
import com.localnews.Newsapp.Repository.AuthorRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import jakarta.servlet.http.HttpServletRequest;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.logging.Logger;

@RestController
@RequestMapping("/api/v1/news")
@CrossOrigin(origins = "*")
public class NewsController {

    private static final Logger LOGGER = Logger.getLogger(NewsController.class.getName());
    private final NewsRepository newsRepository;
    private final CategoryRepository categoryRepository;
    private final AuthorRepository authorRepository;
    private final String UPLOAD_DIR = System.getProperty("user.dir") + "/uploads/";

    // Constructor Injection
    public NewsController(NewsRepository newsRepository, CategoryRepository categoryRepository, AuthorRepository authorRepository) {
        this.newsRepository = newsRepository;
        this.categoryRepository = categoryRepository;
        this.authorRepository = authorRepository;
        File dir = new File(UPLOAD_DIR);
        if (!dir.exists())
            dir.mkdirs();
    }

    @GetMapping(value = { "", "/" })
    public ResponseEntity<List<News>> getAllNews() {
        return ResponseEntity.ok(newsRepository.findAllByOrderByPublishedAtDesc());
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadNews(
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("language") String language,
            @RequestParam("categoryName") String categoryName,
            @RequestParam("authorName") String authorName,
            @RequestParam("authorDetails") String authorDetails,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile,
            HttpServletRequest request) {

        try {
            String fileName = null;
            if (imageFile != null && !imageFile.isEmpty()) {
                String originalFileName = Paths.get(imageFile.getOriginalFilename()).getFileName().toString();
                fileName = UUID.randomUUID().toString() + "_" + originalFileName;
                Files.copy(imageFile.getInputStream(), Paths.get(UPLOAD_DIR).resolve(fileName));
            }

            News news = new News();
            news.setTitle(title);
            news.setDescription(description);
            news.setLanguage(language);

            Category category = categoryRepository.findByNameIgnoreCase(categoryName)
                    .orElseGet(() -> {
                        Category newCat = new Category();
                        newCat.setName(categoryName);
                        return categoryRepository.save(newCat);
                    });
            news.setCategory(category);

            Author author = authorRepository.findByNameIgnoreCase(authorName)
                    .orElseGet(() -> {
                        Author newAuthor = new Author();
                        newAuthor.setName(authorName);
                        newAuthor.setDetails(authorDetails);
                        return authorRepository.save(newAuthor);
                    });
            if (author.getAbout() == null || !author.getAbout().equals(authorDetails)) {
                author.setDetails(authorDetails);
                authorRepository.save(author);
            }
            news.setAuthor(author);

            if (fileName != null) {
                String baseUrl = String.format("%s://%s:%d", request.getScheme(), request.getServerName(),
                        request.getServerPort());
                news.setImageUrl(baseUrl + "/uploads/" + fileName);
            }
            news.setPublishedAt(LocalDateTime.now());

            newsRepository.save(news);
            return ResponseEntity.status(HttpStatus.CREATED).body("News published successfully");

        } catch (Exception e) {
            LOGGER.severe("Upload failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error: " + e.getMessage());
        }
    }

    @RequestMapping(value = "/{id}", method = {RequestMethod.PUT, RequestMethod.POST}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateNews(
            @PathVariable("id") Long id,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("language") String language,
            @RequestParam("categoryName") String categoryName,
            @RequestParam("authorName") String authorName,
            @RequestParam("authorDetails") String authorDetails,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile,
            HttpServletRequest request) {

        try {
            Optional<News> existingNewsOpt = newsRepository.findById(id);
            if (existingNewsOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("News item not found");
            }

            News news = existingNewsOpt.get();
            news.setTitle(title);
            news.setDescription(description);
            news.setLanguage(language);

            Category category = categoryRepository.findByNameIgnoreCase(categoryName)
                    .orElseGet(() -> {
                        Category newCat = new Category();
                        newCat.setName(categoryName);
                        return categoryRepository.save(newCat);
                    });
            news.setCategory(category);

            Author author = authorRepository.findByNameIgnoreCase(authorName)
                    .orElseGet(() -> {
                        Author newAuthor = new Author();
                        newAuthor.setName(authorName);
                        newAuthor.setDetails(authorDetails);
                        return authorRepository.save(newAuthor);
                    });
            if (author.getAbout() == null || !author.getAbout().equals(authorDetails)) {
                author.setDetails(authorDetails);
                authorRepository.save(author);
            }
            news.setAuthor(author);

            if (imageFile != null && !imageFile.isEmpty()) {
                String originalFileName = Paths.get(imageFile.getOriginalFilename()).getFileName().toString();
                String fileName = UUID.randomUUID().toString() + "_" + originalFileName;
                Files.copy(imageFile.getInputStream(), Paths.get(UPLOAD_DIR).resolve(fileName));
                String baseUrl = String.format("%s://%s:%d", request.getScheme(), request.getServerName(),
                        request.getServerPort());
                news.setImageUrl(baseUrl + "/uploads/" + fileName);
            }

            newsRepository.save(news);
            return ResponseEntity.ok("News article updated successfully");

        } catch (Exception e) {
            LOGGER.severe("Update failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error: " + e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNews(@PathVariable("id") Long id) {
        try {
            if (!newsRepository.existsById(id)) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("News item not found");
            }
            newsRepository.deleteById(id);
            return ResponseEntity.ok("News article deleted successfully");
        } catch (Exception e) {
            LOGGER.severe("Delete failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error: " + e.getMessage());
        }
    }
}
