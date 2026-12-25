package com.concert.ticketing.controller;

import com.concert.ticketing.entity.BlogComment;
import com.concert.ticketing.entity.BlogPost;
import com.concert.ticketing.service.BlogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/blogs")
@RequiredArgsConstructor
public class BlogController {

    private final BlogService blogService;

    @GetMapping
    public Page<BlogPost> listPosts(
            @RequestParam(required = false) String sectionType,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return blogService.searchPosts(sectionType, tag, q, PageRequest.of(page, size, Sort.by("publishedAt").descending()));
    }

    @GetMapping("/{slug}")
    public BlogPost getPost(@PathVariable String slug) {
        return blogService.getPostBySlug(slug);
    }

    @GetMapping("/{postId}/comments")
    public List<BlogComment> getComments(@PathVariable Long postId) {
        return blogService.getComments(postId);
    }

    @PostMapping("/{postId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public BlogComment addComment(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long postId,
            @RequestBody CommentRequest request) {
        return blogService.addComment(jwt.getSubject(), postId, request.content());
    }

    public record CommentRequest(String content) {}
}