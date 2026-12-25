import { request } from './auth';

export const blogApi = {
  list: (params = {}) => {
    const search = new URLSearchParams();
    if (params.sectionType) search.append('sectionType', params.sectionType);
    if (params.tag) search.append('tag', params.tag);
    if (params.q) search.append('q', params.q);
    search.append('page', String(params.page ?? 0));
    search.append('size', String(params.size ?? 12));
    return request(`/api/v1/blogs?${search.toString()}`);
  },
  getBySlug: (slug) => request(`/api/v1/blogs/${slug}`),
  getComments: (postId) => request(`/api/v1/blogs/${postId}/comments`),
  addComment: (postId, content) =>
    request(`/api/v1/blogs/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
};