package com.concert.ticketing.repository;

import com.concert.ticketing.entity.BlogPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BlogPostRepository extends JpaRepository<BlogPost, Long> {
    Optional<BlogPost> findBySlug(String slug);

    @Query("SELECT p FROM BlogPost p WHERE (:sectionType IS NULL OR p.sectionType = :sectionType) AND (:tag IS NULL OR p.tag = :tag) AND (:keyword IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    Page<BlogPost> searchPosts(@Param("sectionType") String sectionType, @Param("tag") String tag, @Param("keyword") String keyword, Pageable pageable);
}