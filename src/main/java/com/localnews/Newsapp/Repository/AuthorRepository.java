package com.localnews.Newsapp.Repository;

import com.localnews.Newsapp.model.Author;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AuthorRepository extends JpaRepository<Author, Long> {
    // Required by NewsController to look up existing authors by name
    Optional<Author> findByName(String name);

    // Case-insensitive author lookup to prevent duplicate author entries
    Optional<Author> findByNameIgnoreCase(String name);
}