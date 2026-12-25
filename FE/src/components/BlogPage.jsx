import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardMedia,
  Chip,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid2 as Grid,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SendIcon from '@mui/icons-material/Send';
import { useLanguage } from '../i18n/LanguageContext';
import { blogApi } from '../api/blog';

export default function BlogPage({ searchQuery, onNotify }) {
  const { t } = useLanguage();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  useEffect(() => {
    loadPosts();
  }, [searchQuery]);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const res = await blogApi.list({ q: searchQuery || undefined });
      setPosts(res.content || []);
    } catch (err) {
      console.error('Failed to load blog posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPost = async (post) => {
    setSelectedPost(post);
    try {
      const resComments = await blogApi.getComments(post.id);
      setComments(resComments || []);
    } catch (err) {
      console.error('Failed to load comments:', err);
      setComments([]);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentInput.trim() || !selectedPost) return;
    try {
      setCommentSubmitting(true);
      const newComment = await blogApi.addComment(selectedPost.id, commentInput.trim());
      setComments((curr) => [newComment, ...curr]);
      setCommentInput('');
      if (onNotify) onNotify('Đã gửi bình luận thành công!');
    } catch (err) {
      if (onNotify) onNotify('Vui lòng đăng nhập để bình luận.');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const heroPosts = posts.filter(p => p.sectionType === 'HERO');
  const goOutPosts = posts.filter(p => p.sectionType === 'GO_OUT');
  const tipsPosts = posts.filter(p => p.sectionType === 'TIPS');

  return (
    <Box sx={{ py: 4, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Container maxWidth="lg">
        <Typography variant="h4" fontWeight={900} mb={1}>
          {t.blogTitle || 'TicketFlow Journal & News'}
        </Typography>
        <Typography variant="body1" color="text.secondary" mb={4}>
          {t.blogSubtitle || 'Cập nhật tin tức âm nhạc, review concert và kinh nghiệm săn vé toàn diện.'}
        </Typography>

        {heroPosts.length > 0 && (
          <Grid container spacing={3} mb={5}>
            {heroPosts.map((post) => (
              <Grid size={{ xs: 12, md: 6 }} key={post.id}>
                <Card
                  onClick={() => handleOpenPost(post)}
                  sx={{
                    borderRadius: '16px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'translateY(-4px)' },
                  }}
                >
                  <CardMedia component="img" height="260" image={post.imageUrl} alt={post.title} />
                  <Box sx={{ p: 3 }}>
                    <Stack direction="row" spacing={1} mb={1.5}>
                      <Chip label={post.tag || post.sectionType} size="small" color="primary" />
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                        <AccessTimeIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          {post.readTimeMinutes} phút đọc
                        </Typography>
                      </Stack>
                    </Stack>
                    <Typography variant="h6" fontWeight={800} gutterBottom>
                      {post.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {post.excerpt}
                    </Typography>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        <Typography variant="h5" fontWeight={800} mb={3}>
          Đi đây trời?
        </Typography>
        <Grid container spacing={3} mb={5}>
          {(goOutPosts.length > 0 ? goOutPosts : posts).map((post) => (
            <Grid size={{ xs: 12, md: 4 }} key={post.id}>
              <Card
                onClick={() => handleOpenPost(post)}
                sx={{
                  borderRadius: '16px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                }}
              >
                <CardMedia component="img" height="180" image={post.imageUrl} alt={post.title} />
                <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                  <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                    {post.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }} mb={2}>
                    {post.excerpt}
                  </Typography>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Chip label={post.tag || 'Bài viết'} size="small" variant="outlined" />
                    <Typography variant="caption" color="text.secondary">
                      {post.readTimeMinutes} phút đọc
                    </Typography>
                  </Stack>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Detail Dialog with Comments */}
        <Dialog
          open={Boolean(selectedPost)}
          onClose={() => setSelectedPost(null)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: { borderRadius: '20px' } }}
        >
          {selectedPost && (
            <>
              <DialogTitle sx={{ m: 0, p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h5" fontWeight={900}>
                  {selectedPost.title}
                </Typography>
                <IconButton onClick={() => setSelectedPost(null)}>
                  <CloseIcon />
                </IconButton>
              </DialogTitle>
              <DialogContent dividers sx={{ p: 3 }}>
                <CardMedia
                  component="img"
                  height="320"
                  image={selectedPost.imageUrl}
                  alt={selectedPost.title}
                  sx={{ borderRadius: '12px', mb: 3 }}
                />
                <Typography variant="body1" paragraph sx={{ lineHeight: 1.8, whiteSpace: 'pre-line' }}>
                  {selectedPost.content}
                </Typography>

                <Divider sx={{ my: 4 }} />

                <Typography variant="h6" fontWeight={800} mb={2}>
                  Bình luận ({comments.length})
                </Typography>

                <Box component="form" onSubmit={handleAddComment} sx={{ mb: 3 }}>
                  <TextField
                    fullWidth
                    placeholder="Viết bình luận của bạn..."
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    multiline
                    rows={2}
                    sx={{ mb: 1 }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={commentSubmitting || !commentInput.trim()}
                    endIcon={<SendIcon />}
                  >
                    Gửi bình luận
                  </Button>
                </Box>

                <Stack spacing={2}>
                  {comments.map((c) => (
                    <Box key={c.id} sx={{ p: 2, bgcolor: '#f1f5f9', borderRadius: '12px' }}>
                      <Stack direction="row" justifyContent="space-between" mb={0.5}>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {c.user?.name || 'Thành viên TicketFlow'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(c.createdAt).toLocaleDateString('vi-VN')}
                        </Typography>
                      </Stack>
                      <Typography variant="body2">{c.content}</Typography>
                    </Box>
                  ))}
                </Stack>
              </DialogContent>
            </>
          )}
        </Dialog>
      </Container>
    </Box>
  );
}