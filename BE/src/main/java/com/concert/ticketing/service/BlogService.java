package com.concert.ticketing.service;

import com.concert.ticketing.entity.BlogComment;
import com.concert.ticketing.entity.BlogPost;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.BlogCommentRepository;
import com.concert.ticketing.repository.BlogPostRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BlogService {

    private final BlogPostRepository blogPostRepository;
    private final BlogCommentRepository blogCommentRepository;
    private final UserRepository userRepository;

    public Page<BlogPost> searchPosts(String sectionType, String tag, String keyword, Pageable pageable) {
        return blogPostRepository.searchPosts(sectionType, tag, keyword, pageable);
    }

    public BlogPost getPostBySlug(String slug) {
        return blogPostRepository.findBySlug(slug)
                .orElseThrow(() -> new BookingNotFoundException("Blog post not found: " + slug));
    }

    public List<BlogComment> getComments(Long postId) {
        return blogCommentRepository.findByPostIdAndStatusOrderByCreatedAtDesc(postId, "VISIBLE");
    }

    @Transactional
    public BlogComment addComment(String userEmail, Long postId, String content) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        BlogPost post = blogPostRepository.findById(postId)
                .orElseThrow(() -> new BookingNotFoundException("Blog post not found"));

        BlogComment comment = BlogComment.builder()
                .post(post)
                .user(user)
                .content(content)
                .status("VISIBLE")
                .build();
        return blogCommentRepository.save(comment);
    }
}