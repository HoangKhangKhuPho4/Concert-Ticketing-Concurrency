package com.concert.ticketing.repository;

import com.concert.ticketing.entity.BlogComment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BlogCommentRepository extends JpaRepository<BlogComment, Long> {
    List<BlogComment> findByPostIdAndStatusOrderByCreatedAtDesc(Long postId, String status);
}